from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..ai import ai_review
from ..common import MOOD_LABEL, RATIO_LABEL, STAGE_LABEL, kst, kst_day_range, ok, today_kst
from ..db import get_db
from ..models import Purchase, ReceivedCigarette, Report, SmokingEvent, User, UserSettings
from ..security import current_user
from ..stats import counts, events_between, sessions_between, summary

router = APIRouter(prefix="/records", tags=["흡연 기록"])


@router.get("/summary", summary="기간 요약 (FR-502~504)")
def records_summary(period: str = "WEEK", start: date | None = Query(None, alias="from"), end: date | None = Query(None, alias="to"),
                    u: User = Depends(current_user), db: Session = Depends(get_db)):
    return ok(summary(db, u.id, period, start, end))


def _ev_row(ev: SmokingEvent) -> dict:
    t = kst(ev.taken_out_at)
    if ev.outcome == "NOT_SMOKED":
        typ, result = "KEPT", "넣어 둠"
    elif ev.outcome == "SMOKED":
        typ, result = "SMOKED", "피움" + (f" · {RATIO_LABEL[ev.smoked_ratio]}" if ev.smoked_ratio else "")
    else:
        typ, result = "TAKEN_OUT", "꺼냄"
    with_ = ", ".join(c.nickname for c in ev.companions) or ("혼자" if ev.companion_context == "ALONE" else None)
    extra = []
    if ev.deep_breath_done:
        extra.append("심호흡")
    if ev.meditation_session_id:
        extra.append("명상")
    return {"type": typ, "event_id": ev.id, "date": t.date().isoformat(), "time": t.strftime("%H:%M"), "place": ev.place,
            "with": with_, "result": result, "practice": extra, "mood": MOOD_LABEL.get(ev.mood or "")}


@router.get("", summary="날짜별 기록 목록 (FR-505)")
def records_list(type: str = "ALL", days: int = Query(14, ge=1, le=90), u: User = Depends(current_user), db: Session = Depends(get_db)):
    _, e = kst_day_range(today_kst())
    s = e - timedelta(days=days)
    rows = []
    if type in ("ALL", "TAKEN_OUT", "SMOKED", "KEPT"):
        for ev in events_between(db, u.id, s, e):
            r = _ev_row(ev)
            if type == "ALL" or type == r["type"] or type == "TAKEN_OUT":
                rows.append(r)
    if type in ("ALL", "PURCHASED"):
        for p in db.scalars(select(Purchase).where(Purchase.user_id == u.id, Purchase.purchased_at >= s, Purchase.purchased_at < e)):
            t = kst(p.purchased_at)
            rows.append({"type": "PURCHASED", "date": t.date().isoformat(), "time": t.strftime("%H:%M"), "place": None,
                         "with": None, "result": f"샀음 · {p.price:,}원", "practice": [], "mood": MOOD_LABEL.get(p.mood or "")})
    if type in ("ALL", "RECEIVED"):
        for r_ in db.scalars(select(ReceivedCigarette).where(ReceivedCigarette.user_id == u.id, ReceivedCigarette.received_at >= s,
                                                             ReceivedCigarette.received_at < e)):
            t = kst(r_.received_at)
            rows.append({"type": "RECEIVED", "date": t.date().isoformat(), "time": t.strftime("%H:%M"), "place": r_.place,
                         "with": r_.giver_name, "result": "받음", "practice": [], "mood": MOOD_LABEL.get(r_.mood or "")})
    rows.sort(key=lambda r: (r["date"], r["time"]), reverse=True)
    days_out: dict[str, list] = {}
    for r in rows:
        days_out.setdefault(r["date"], []).append(r)
    return ok({"days": [{"date": d, "items": items} for d, items in days_out.items()]})


def weekly_data(db: Session, u: User) -> dict:
    _, e = kst_day_range(today_kst())
    s = e - timedelta(days=7)
    now = counts(events_between(db, u.id, s, e), sessions_between(db, u.id, s, e))
    prev = counts(events_between(db, u.id, s - timedelta(days=7), s), sessions_between(db, u.id, s - timedelta(days=7), s))
    evs = [x for x in events_between(db, u.id, s, e) if x.smoked_ratio]
    left = {"ONE_THIRD": 2 / 3, "TWO_THIRDS": 1 / 3, "FULL": 0.0}
    sm = summary(db, u.id, "WEEK")
    return {"smoked": {"now": now["smoked"], "prev": prev["smoked"]}, "kept": {"now": now["kept"], "prev": prev["kept"]},
            "extend_count": {"now": now["extended"], "prev": prev["extended"]},
            "meditation_min": {"now": now["meditation_min"], "prev": prev["meditation_min"]},
            "butt_left_avg": round(sum(left[x.smoked_ratio] for x in evs) / len(evs), 2) if evs else None,
            "top_hours": sm["top_hours"], "alert_suggested": bool(sm["top_hours"])}


@router.get("/weekly-review", summary="1주 돌아보기 (FR-509)")
def weekly(u: User = Depends(current_user), db: Session = Depends(get_db)):
    return ok(weekly_data(db, u))


@router.get("/ai-review", summary="AI 1주 돌아보기 한마디 (Claude Haiku, 하루 1번 생성·저장)")
def ai_weekly(refresh: bool = False, u: User = Depends(current_user), db: Session = Depends(get_db)):
    start, end = kst_day_range(today_kst())
    rep = db.scalar(select(Report).where(Report.user_id == u.id, Report.period_type == "AI_DAILY", Report.period_start == start))
    if rep and not refresh:
        return ok({**rep.summary_json, "cached": True, "generated_at": kst(rep.period_start).date().isoformat()})
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    data = ai_review(weekly_data(db, u), STAGE_LABEL[st.current_stage if st else "RECORD"])
    if rep:
        rep.summary_json = data
    else:
        db.add(Report(user_id=u.id, period_type="AI_DAILY", period_start=start, period_end=end, summary_json=data))
    db.commit()
    return ok({**data, "cached": False, "generated_at": today_kst().isoformat()})


@router.get("/butts", summary="꽁초 모아 보기 (FR-508)")
def butts(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = (select(SmokingEvent).where(SmokingEvent.user_id == u.id, SmokingEvent.smoked_ratio.is_not(None))
         .order_by(SmokingEvent.taken_out_at.desc()).limit(60))
    return ok({"items": [{"event_id": x.id, "date": kst(x.taken_out_at).date().isoformat(), "smoked_ratio": x.smoked_ratio,
                          "label": RATIO_LABEL[x.smoked_ratio], "thumb_url": None} for x in db.scalars(q)]})
