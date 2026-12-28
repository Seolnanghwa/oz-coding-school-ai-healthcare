"""흡연 흐름: 꺼냄 → 피우고 싶은지 → 심호흡 3번 → 3분 더 → (명상) → 피움/넣어 둠 → 꽁초 → 도장."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..common import MOOD_LABEL, RATIO_LABEL, STAGE_LABEL, aware, kst, now_utc, ok, today_kst
from ..db import get_db
from ..models import (BreathingPattern, CigaretteProduct, Companion, MediaFile, MeditationSession, SmokingEvent, User, UserSettings, UserStamp,
                      UserStreak)
from ..security import current_user

router = APIRouter(prefix="/smoking-events", tags=["흡연 흐름"])
DEEP = {"inhale_ms": 2500, "hold_top_ms": 1000, "exhale_ms": 5000, "hold_bottom_ms": 1500, "count": 3}


class StartIn(BaseModel):
    client_id: str | None = Field(default=None, max_length=40)
    entry_type: str = "TAKEN_OUT"  # TAKEN_OUT / NOT_YET / CENTER_BUTTON
    taken_out_at: datetime | None = None
    place: str | None = Field(default=None, max_length=60)
    mood: str | None = None
    from_pre_alert: bool = False


class CompanionsIn(BaseModel):
    companion_context: str = "ALONE"
    companion_ids: list[int] = []
    others_count: int = 0


class CravingIn(BaseModel):
    wants_to_smoke: bool | None = None
    deep_breath_done: bool = True


class ExtendIn(BaseModel):
    extended: bool


class OutcomeIn(BaseModel):
    outcome: str  # SMOKED / NOT_SMOKED


class ButtIn(BaseModel):
    finish_type: str = "DONE"  # DONE / STUBBED
    smoked_ratio: str | None = None  # 사진 판정 결과(촬영 연결 뒤). 없으면 끝낸 방식으로 추정


class OneMoreIn(BaseModel):
    one_more: bool
    duration_sec: int = 180


def _get(db: Session, u: User, eid: int) -> SmokingEvent:
    ev = db.get(SmokingEvent, eid)
    if not ev:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "기록을 찾을 수 없어요"})
    if ev.user_id != u.id:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "내 기록만 볼 수 있어요"})
    return ev


def _stamp(db: Session, u: User, kind: str, ev: SmokingEvent | None = None) -> dict:
    s = UserStamp(user_id=u.id, kind=kind, smoking_event_id=ev.id if ev else None, stage=ev.stage if ev else None)
    db.add(s)
    db.flush()
    return {"kind": kind, "stamp_id": s.id}


@router.post("", status_code=201, summary="흡연 흐름 시작 (FR-101·102)")
def start(body: StartIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.client_id:
        old = db.scalar(select(SmokingEvent).where(SmokingEvent.client_id == body.client_id))
        if old:
            return ok({"event_id": old.id, "stage": old.stage, "next": "ASK_WANT", "deep_breath": DEEP, "duplicate": True})
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    ev = SmokingEvent(user_id=u.id, stage=st.current_stage if st else "RECORD", entry_type=body.entry_type,
                      taken_out_at=body.taken_out_at or now_utc(), place=body.place, mood=body.mood,
                      from_pre_alert=body.from_pre_alert, client_id=body.client_id)
    db.add(ev)
    db.commit()
    return ok({"event_id": ev.id, "stage": ev.stage, "next": "ASK_WANT", "deep_breath": DEEP,
               "default_meditation": {"mode": st.meditation_mode if st else "BREATHING", "duration_sec": 180}})


@router.patch("/{eid}/companions", summary="누구와 기록 (FR-C07)")
def companions(eid: int, body: CompanionsIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    comps = list(db.scalars(select(Companion).where(Companion.id.in_(body.companion_ids), Companion.user_id == u.id))) if body.companion_ids else []
    ev.companions = comps
    ev.companion_context = body.companion_context
    ev.others_count = body.others_count
    db.commit()
    return ok({"event_id": ev.id, "companions": [c.nickname for c in comps]})


@router.patch("/{eid}/craving", summary="피우고 싶은지 · 심호흡 3번 (FR-201·202)")
def craving(eid: int, body: CravingIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    ev.wants_to_smoke, ev.deep_breath_done = body.wants_to_smoke, body.deep_breath_done
    db.commit()
    return ok({"next": "ASK_EXTEND"})


@router.patch("/{eid}/extend", summary="3분 더 이어가기 (FR-203·204)")
def extend(eid: int, body: ExtendIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    ev.extended = body.extended
    if body.extended:
        ev.delay_planned_sec = 180
    db.commit()
    return ok({"next": "MEDITATION" if body.extended else "CHOOSE"})


@router.patch("/{eid}/lit", summary="불 붙임 (FR-205)")
def lit(eid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    ev.lit_at = now_utc()
    ev.outcome = "SMOKED"
    ev.delay_actual_sec = int((ev.lit_at - aware(ev.taken_out_at)).total_seconds())
    _relapse_if_challenge(db, u)
    db.commit()
    return ok({"next": "SMOKING", "lit_at": ev.lit_at.isoformat()})


def _relapse_if_challenge(db: Session, u: User):
    sk = db.scalar(select(UserStreak).where(UserStreak.user_id == u.id))
    if sk and sk.current_days > 0:
        sk.current_days = 0
        sk.started_on = today_kst()
        sk.restart_count += 1


@router.patch("/{eid}/outcome", summary="피움 / 넣어 둠 (FR-103·207)")
def outcome(eid: int, body: OutcomeIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    if body.outcome not in ("SMOKED", "NOT_SMOKED"):
        raise HTTPException(400, detail={"code": "VALIDATION_ERROR", "message": "SMOKED 또는 NOT_SMOKED"})
    ev.outcome = body.outcome
    stamp = None
    if body.outcome == "NOT_SMOKED":
        stamp = _stamp(db, u, "HELD_BACK", ev)
        nxt = "ASK_ONE_MORE"
    else:
        _relapse_if_challenge(db, u)
        nxt = "SMOKING"
    db.commit()
    return ok({"event_id": ev.id, "outcome": ev.outcome, "stamp": stamp, "next": nxt})


@router.post("/{eid}/butt", summary="꽁초 기록 → 남은 길이 (FR-107·206)")
def butt(eid: int, body: ButtIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    ev.finish_type = body.finish_type
    if body.smoked_ratio:
        ev.smoked_ratio, ev.ratio_auto = body.smoked_ratio, True
    else:  # 촬영 연결 전: 끝낸 방식으로 추정
        ev.smoked_ratio, ev.ratio_auto = ("FULL" if body.finish_type == "DONE" else "TWO_THIRDS"), False
    if not ev.outcome:
        ev.outcome = "SMOKED"
    stamp = _stamp(db, u, "WELL_DONE", ev)
    db.commit()
    return ok({"smoked_ratio": ev.smoked_ratio, "label": RATIO_LABEL[ev.smoked_ratio], "ratio_auto": ev.ratio_auto, "stamp": stamp, "next": "DONE"})


@router.patch("/{eid}/one-more", summary="숨 한모금 한 번 더 (FR-207)")
def one_more(eid: int, body: OneMoreIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = _get(db, u, eid)
    if body.one_more:
        pat = db.scalar(select(BreathingPattern).where(BreathingPattern.code == "DEEP"))
        s = MeditationSession(user_id=u.id, trigger_type="ONE_MORE", mode="DEEP_BREATH", pattern_id=pat.id if pat else None,
                              smoking_event_id=ev.id, planned_sec=body.duration_sec, started_at=now_utc())
        db.add(s)
        db.commit()
        return ok({"session_id": s.id, "next": "MEDITATION"})
    stamp = _stamp(db, u, "WELL_DONE", ev)
    db.commit()
    return ok({"stamp": stamp, "next": "DONE"})


@router.get("/{eid}", summary="흡연 기록 하나 자세히 (FR-506)")
def detail(eid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    ev = db.scalar(select(SmokingEvent).where(SmokingEvent.id == eid).options(selectinload(SmokingEvent.companions)))
    if not ev or ev.user_id != u.id:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "기록을 찾을 수 없어요"})
    sess = db.get(MeditationSession, ev.meditation_session_id) if ev.meditation_session_id else None
    t = kst(ev.taken_out_at)
    timeline = [{"step": "TAKEN_OUT", "label": "꺼냄", "at": t.strftime("%H:%M")}]
    if ev.deep_breath_done:
        timeline.append({"step": "DEEP_BREATH", "label": "심호흡 3번"})
    if ev.extended:
        timeline.append({"step": "EXTEND", "label": "3분 더"})
    if sess:
        timeline.append({"step": "MEDITATION", "label": f"명상 {round((sess.actual_sec or 0) / 60)}분", "after_mood": sess.after_mood})
    if ev.outcome == "NOT_SMOKED":
        timeline.append({"step": "KEPT", "label": "넣어 둠"})
    elif ev.outcome == "SMOKED":
        timeline.append({"step": "SMOKED", "label": "피움" + (f" · {RATIO_LABEL[ev.smoked_ratio]}" if ev.smoked_ratio else "")})
    return ok({
        "id": ev.id, "at": t.isoformat(), "date": t.date().isoformat(), "time": t.strftime("%H:%M"),
        "stage": ev.stage, "stage_label": STAGE_LABEL[ev.stage], "place": ev.place,
        "companions": [c.nickname for c in ev.companions], "companion_context": ev.companion_context,
        "product": (lambda p: f"{p.brand} {p.name}" if p else None)(db.get(CigaretteProduct, ev.product_id) if ev.product_id else None),
        "mood": ev.mood, "mood_label": MOOD_LABEL.get(ev.mood or "", None), "outcome": ev.outcome,
        "finish_type": ev.finish_type, "smoked_ratio": ev.smoked_ratio,
        "photos": [k for k, v in (("담뱃갑 사진", ev.pack_photo_id), ("한 개비 사진", ev.before_photo_id), ("꽁초 사진", ev.after_photo_id)) if v],
        "timeline": timeline,
        # 시연 계정의 가상 데이터 사진(파일 없이 자리만 있는 것): 앱이 그림으로 채운다
        "is_demo": any(m and m.storage_key.startswith("placeholder/") for m in
                       (db.get(MediaFile, i) for i in (ev.pack_photo_id, ev.before_photo_id, ev.after_photo_id) if i)),
    })
