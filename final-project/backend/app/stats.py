"""기록 집계: 홈 요약 · 흡연 기록 요약 · 1주 돌아보기 · 단계 진행률이 같은 계산을 쓴다."""
from collections import Counter
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .common import STEPS, STREAK_DAYS, kst, kst_day_range, today_kst
from .models import MeditationSession, SmokingEvent, UserSettings, UserStamp, UserStreak

PERIOD_DAYS = {"TODAY": 1, "DAYS_3": 3, "WEEK": 7, "WEEKS_2": 14, "MONTH": 30, "MONTHS_2": 60}


def period_range(period: str, start: date | None = None, end: date | None = None) -> tuple[datetime, datetime, int]:
    if period == "CUSTOM" and start and end:
        days = (end - start).days + 1
        s, _ = kst_day_range(start)
        _, e = kst_day_range(end)
        return s, e, days
    days = PERIOD_DAYS.get(period, 7)
    _, e = kst_day_range(today_kst())
    return e - timedelta(days=days), e, days


def events_between(db: Session, uid: int, s: datetime, e: datetime) -> list[SmokingEvent]:
    q = (select(SmokingEvent).where(SmokingEvent.user_id == uid, SmokingEvent.taken_out_at >= s, SmokingEvent.taken_out_at < e)
         .options(selectinload(SmokingEvent.companions)).order_by(SmokingEvent.taken_out_at))
    return list(db.scalars(q))


def sessions_between(db: Session, uid: int, s: datetime, e: datetime) -> list[MeditationSession]:
    q = select(MeditationSession).where(MeditationSession.user_id == uid, MeditationSession.started_at >= s, MeditationSession.started_at < e)
    return list(db.scalars(q))


def counts(evs: list[SmokingEvent], sess: list[MeditationSession]) -> dict:
    return {
        "taken_out": len(evs),
        "smoked": sum(1 for x in evs if x.outcome == "SMOKED"),
        "kept": sum(1 for x in evs if x.outcome == "NOT_SMOKED"),
        "stubbed": sum(1 for x in evs if x.finish_type == "STUBBED"),
        "deep_breath": sum(1 for x in evs if x.deep_breath_done),
        "extended": sum(1 for x in evs if x.extended),
        "meditation_count": sum(1 for x in sess if x.is_completed),
        "meditation_min": round(sum((x.actual_sec or 0) for x in sess) / 60),
    }


def summary(db: Session, uid: int, period: str, start: date | None = None, end: date | None = None) -> dict:
    s, e, days = period_range(period, start, end)
    evs, sess = events_between(db, uid, s, e), sessions_between(db, uid, s, e)
    pevs, psess = events_between(db, uid, s - timedelta(days=days), s), sessions_between(db, uid, s - timedelta(days=days), s)
    now, prev = counts(evs, sess), counts(pevs, psess)
    daily = []
    for i in range(days):
        d = (s + timedelta(days=i)).astimezone(kst(s).tzinfo).date()
        day_evs = [x for x in evs if kst(x.taken_out_at).date() == d]
        daily.append({"date": d.isoformat(), "smoked": sum(1 for x in day_evs if x.outcome == "SMOKED"),
                      "kept": sum(1 for x in day_evs if x.outcome == "NOT_SMOKED")})
    smoked = [x for x in evs if x.outcome == "SMOKED"]
    hours = Counter(kst(x.taken_out_at).hour for x in smoked)
    places = Counter(x.place for x in smoked if x.place)
    comps = Counter(c.nickname for x in smoked for c in x.companions)
    return {
        "period": period, "from": kst(s).date().isoformat(), "to": (kst(e) - timedelta(days=1)).date().isoformat(), "days": days,
        "cigarettes": {k: now[k] for k in ("taken_out", "smoked", "kept")},
        "practice": {k: now[k] for k in ("stubbed", "deep_breath", "extended", "meditation_count", "meditation_min")},
        "compare": {k: now[k] - prev[k] for k in now},
        "daily": daily,
        "top_hours": [h for h, _ in hours.most_common(3)],
        "top_places": [p for p, _ in places.most_common(3)],
        "top_companions": [c for c, _ in comps.most_common(3)],
    }


def last_smoked_at(db: Session, uid: int, before=None):
    q = select(SmokingEvent.taken_out_at).where(SmokingEvent.user_id == uid, SmokingEvent.outcome == "SMOKED")
    if before is not None:
        q = q.where(SmokingEvent.taken_out_at <= before)
    return db.scalar(q.order_by(SmokingEvent.taken_out_at.desc()).limit(1))


# ---- 단계 진행률 ----
STAGE_NEED = {"RECORD": 14, "DELAY": 10, "MEDITATE": 12}
STAGE_TODO = {
    "RECORD": "꺼낼 때마다 담뱃갑 · 한 개비 · 꽁초를 기록하기",
    "DELAY": "꺼내면 심호흡 3번, 그리고 3분 더 이어가기",
    "MEDITATE": "3분 더 대신 내 기본 명상, 명상 뒤 넣어 두기",
    "QUIT": "오늘도 피우지 않았어요 — 연속 일수 이어가기",
}


def stage_progress(db: Session, uid: int) -> dict:
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == uid))
    stage = st.current_stage if st else "RECORD"
    since = st.period_started_at if st and st.period_started_at else None
    q = select(SmokingEvent).where(SmokingEvent.user_id == uid)
    if since:
        q = q.where(SmokingEvent.taken_out_at >= since)
    evs = list(db.scalars(q))
    if stage == "RECORD":
        done = sum(1 for x in evs if x.outcome)
    elif stage == "DELAY":
        done = sum(1 for x in evs if x.deep_breath_done and x.extended)
    elif stage == "MEDITATE":
        done = sum(1 for x in evs if x.meditation_session_id and x.outcome == "NOT_SMOKED")
    else:
        sk = db.scalar(select(UserStreak).where(UserStreak.user_id == uid))
        done = sk.current_days if sk else 0
    if stage == "QUIT":
        nxt = next((d for d in STREAK_DAYS if d > done), done + 30)
        need = nxt
    else:
        need = STAGE_NEED[stage]
    stage_steps = [n for n, s, _ in STEPS if s == stage]
    frac = min(done / need, 0.999) if need else 0
    step = stage_steps[int(frac * len(stage_steps))]
    return {"stage": stage, "step": step, "todo": STAGE_TODO[stage], "progress": {"done": min(done, need), "need": need},
            "ready_to_move_up": stage != "QUIT" and done >= need}


def stamp_total(db: Session, uid: int) -> int:
    return len(list(db.scalars(select(UserStamp.id).where(UserStamp.user_id == uid))))
