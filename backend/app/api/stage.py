from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..common import STAGE_LABEL, STAGE_ORDER, STEPS, STREAK_DAYS, now_utc, ok, today_kst
from ..db import get_db
from ..models import StreakMilestone, User, UserSettings, UserStageHistory, UserStamp, UserStreak
from ..security import current_user
from ..stats import stage_progress, stamp_total

router = APIRouter(tags=["단계·금연 도전"])

# 단계가 오른 이유 (방금 마친 단계 기준, {n} = 채운 횟수)
REASONS = {"RECORD": "꺼낸 담배 {n}번을 끝까지 빠짐없이 기록했어요.", "DELAY": "심호흡 3번과 '3분 더'를 {n}번 이어 갔어요.",
           "MEDITATE": "명상 뒤 담배를 넣어 둔 날이 {n}번 쌓였어요."}
UNLOCKS = {"DELAY": ["호흡 길이 4·4 · 4·5 열림", "꺼내면 심호흡 3번이 기본"], "MEDITATE": ["호흡 길이 5·5 · 5·7 열림", "3분 더 대신 내 기본 명상"],
           "QUIT": ["호흡 길이 6·6 · 6·8 열림", "금연 도전과 도장"]}


class StageIn(BaseModel):
    stage: str


@router.get("/me/stage", summary="나의 단계 (FR-401)")
def my_stage(u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = stage_progress(db, u.id)
    p["stage_label"] = STAGE_LABEL[p["stage"]]
    p["steps"] = [{"no": n, "stage": s, "label": lbl, "done": n < p["step"], "current": n == p["step"]} for n, s, lbl in STEPS]
    return ok(p)


@router.post("/me/stage/ack", summary="단계 오름 확인 (FR-402)")
def stage_up(u: User = Depends(current_user), db: Session = Depends(get_db)):
    p = stage_progress(db, u.id)
    if not p["ready_to_move_up"]:
        raise HTTPException(409, detail={"code": "NOT_READY", "message": "아직 다음 단계 조건을 채우지 않았어요", "progress": p["progress"]})
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    nxt = STAGE_ORDER[STAGE_ORDER.index(st.current_stage) + 1]
    st.current_stage, st.period_started_at = nxt, now_utc()
    first = next(n for n, s, _ in STEPS if s == nxt)
    db.add(UserStageHistory(user_id=u.id, stage=nxt, step=first, is_auto=True))
    s = UserStamp(user_id=u.id, kind="STAGE_UP", stage=nxt)
    db.add(s)
    db.commit()
    prev = STAGE_ORDER[STAGE_ORDER.index(nxt) - 1]
    return ok({"stage": nxt, "stage_label": STAGE_LABEL[nxt], "stamp": {"kind": "STAGE_UP", "stamp_id": s.id},
               "reason": REASONS[prev].format(n=p["progress"]["done"]), "changes": UNLOCKS.get(nxt, [])})


@router.post("/me/stage/back", summary="이전 단계로 돌아가기 (FR-401)")
def stage_back(body: StageIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    if body.stage not in STAGE_ORDER or STAGE_ORDER.index(body.stage) >= STAGE_ORDER.index(st.current_stage):
        raise HTTPException(400, detail={"code": "VALIDATION_ERROR", "message": "지금보다 앞 단계만 고를 수 있어요"})
    # 예전에 머물렀던 단계로 돌아가면 그 단계를 처음 시작한 때부터의 기록을 다시 센다(이미 채운 조건이 사라지지 않게)
    started = db.scalar(select(UserStageHistory.changed_at).where(UserStageHistory.user_id == u.id, UserStageHistory.stage == body.stage)
                        .order_by(UserStageHistory.changed_at.asc()).limit(1))
    st.current_stage, st.period_started_at = body.stage, started or now_utc()
    db.add(UserStageHistory(user_id=u.id, stage=body.stage, step=next(n for n, s, _ in STEPS if s == body.stage), is_auto=False))
    db.commit()
    return ok({"stage": body.stage})


def _streak_stamps(db: Session, uid: int) -> int:
    return len(list(db.scalars(select(UserStamp.id).where(UserStamp.user_id == uid, UserStamp.kind == "STREAK"))))


def _challenge_view(db: Session, u: User, sk: UserStreak) -> dict:
    nxt = next((d for d in STREAK_DAYS if d > sk.current_days), sk.current_days + 30)
    return {"started_on": sk.started_on.isoformat(), "current_days": sk.current_days, "best_days": sk.best_days,
            "restart_count": sk.restart_count, "next_stamp_day": nxt, "days_left": nxt - sk.current_days,
            "stamps_total": _streak_stamps(db, u.id), "checked_today": sk.last_checked_on == today_kst(), "stamp_days": STREAK_DAYS}


@router.get("/challenge", summary="금연 도전 현황 (FR-403·404)")
def challenge(u: User = Depends(current_user), db: Session = Depends(get_db)):
    sk = db.scalar(select(UserStreak).where(UserStreak.user_id == u.id))
    if not sk:
        return ok({"started": False, "stamps_total": _streak_stamps(db, u.id), "stamp_days": STREAK_DAYS})
    return ok({"started": True, **_challenge_view(db, u, sk)})


@router.post("/challenge/start", status_code=201, summary="금연 도전 시작 (FR-403)")
def challenge_start(u: User = Depends(current_user), db: Session = Depends(get_db)):
    if db.scalar(select(UserStreak).where(UserStreak.user_id == u.id)):
        raise HTTPException(409, detail={"code": "ALREADY_STARTED", "message": "이미 도전 중이에요"})
    sk = UserStreak(user_id=u.id, started_on=today_kst(), current_days=0, best_days=0)
    db.add(sk)
    db.commit()
    return ok(_challenge_view(db, u, sk))


@router.post("/challenge/check-in", summary="오늘도 피우지 않았어요 (FR-405)")
def check_in(u: User = Depends(current_user), db: Session = Depends(get_db)):
    sk = db.scalar(select(UserStreak).where(UserStreak.user_id == u.id))
    if not sk:
        raise HTTPException(404, detail={"code": "NOT_STARTED", "message": "금연 도전을 먼저 시작해 주세요"})
    if sk.last_checked_on == today_kst():
        raise HTTPException(409, detail={"code": "ALREADY_CHECKED_TODAY", "message": "오늘은 이미 체크했어요"})
    sk.current_days += 1
    sk.best_days = max(sk.best_days, sk.current_days)
    sk.last_checked_on = today_kst()
    stamp = None
    if sk.current_days in STREAK_DAYS:
        ms = db.scalar(select(StreakMilestone).where(StreakMilestone.day == sk.current_days))
        s = UserStamp(user_id=u.id, kind="STREAK", milestone_id=ms.id if ms else None)
        db.add(s)
        db.flush()
        stamp = {"kind": "STREAK", "day": sk.current_days, "stamp_id": s.id}
    db.commit()
    return ok({**_challenge_view(db, u, sk), "stamp": stamp})


@router.post("/challenge/restart", summary="다시 시작 (FR-405)")
def restart(u: User = Depends(current_user), db: Session = Depends(get_db)):
    sk = db.scalar(select(UserStreak).where(UserStreak.user_id == u.id))
    if not sk:
        raise HTTPException(404, detail={"code": "NOT_STARTED", "message": "금연 도전을 먼저 시작해 주세요"})
    sk.current_days, sk.started_on, sk.restart_count = 0, today_kst(), sk.restart_count + 1
    db.commit()
    return ok(_challenge_view(db, u, sk))


@router.get("/stamps", summary="받은 도장 목록")
def stamps(u: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = list(db.scalars(select(UserStamp).where(UserStamp.user_id == u.id).order_by(UserStamp.stamped_at.desc())))
    by = {}
    for r in rows:
        by[r.kind] = by.get(r.kind, 0) + 1
    return ok({"total": len(rows), "by_kind": by, "items": [{"id": r.id, "kind": r.kind, "stamped_at": r.stamped_at.isoformat()} for r in rows[:50]]})
