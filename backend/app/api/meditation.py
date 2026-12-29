from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..common import STAGE_ORDER, bgm_url, now_utc, ok
from ..db import get_db
from ..models import BgmTrack, BreathingPattern, FreqSequence, MeditationSession, SmokingEvent, User, UserSettings
from ..security import current_user

router = APIRouter(tags=["명상"])


class SessionIn(BaseModel):
    client_id: str | None = Field(default=None, max_length=40)
    trigger_type: str = "MANUAL"
    mode: str = "BREATHING"
    pattern_code: str | None = None
    bgm_track_id: int | None = None
    freq_sequence_id: int | None = None
    smoking_event_id: int | None = None
    planned_sec: int = Field(default=180, ge=10, le=3600)
    craving_before: int | None = Field(default=None, ge=0, le=10)


class SessionEnd(BaseModel):
    actual_sec: int = Field(ge=0, le=7200)
    is_completed: bool = True
    breath_count: int | None = None
    counting_rounds: int | None = None
    after_mood: str | None = None  # CALM / SAME / WANT_MORE
    craving_after: int | None = Field(default=None, ge=0, le=10)


def _stage(db, u):
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    return st.current_stage if st else "RECORD"


def _pattern_view(p: BreathingPattern, stage: str) -> dict:
    return {"code": p.code, "label": p.name, "inhale_ms": p.inhale_ms, "hold_top_ms": p.hold_top_ms, "exhale_ms": p.exhale_ms,
            "hold_bottom_ms": p.hold_bottom_ms, "cycle_ms": p.inhale_ms + p.hold_top_ms + p.exhale_ms + p.hold_bottom_ms,
            "is_deep_breath": p.is_deep_breath, "unlock_stage": p.unlock_stage,
            "locked": STAGE_ORDER.index(p.unlock_stage) > STAGE_ORDER.index(stage)}


@router.get("/breathing-patterns", summary="호흡 길이 목록 · 잠금 (FR-302~304)")
def patterns(u: User = Depends(current_user), db: Session = Depends(get_db)):
    stage = _stage(db, u)
    ps = db.scalars(select(BreathingPattern).order_by(BreathingPattern.sort_order))
    return ok({"items": [_pattern_view(p, stage) for p in ps]})


@router.get("/meditation/home", summary="명상 탭 요약 (FR-301)")
def med_home(u: User = Depends(current_user), db: Session = Depends(get_db)):
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    pat = db.get(BreathingPattern, st.pattern_id) if st and st.pattern_id else None
    recent = db.scalars(select(MeditationSession).where(MeditationSession.user_id == u.id, MeditationSession.is_completed.is_(True))
                        .order_by(MeditationSession.started_at.desc()).limit(5))
    from datetime import timedelta

    from ..common import kst_day_range, today_kst
    from ..models import BgmTrack
    ws, we = kst_day_range(today_kst() - timedelta(days=today_kst().weekday()))
    week = list(db.scalars(select(MeditationSession).where(MeditationSession.user_id == u.id, MeditationSession.is_completed.is_(True),
                                                           MeditationSession.started_at >= ws)))
    bgm = db.get(BgmTrack, st.bgm_track_id) if st and st.bgm_track_id else None
    return ok({
        "default": {"mode": st.meditation_mode if st else "BREATHING", "duration_sec": st.default_duration_sec if st else 300,
                    "pattern_code": pat.code if pat else "T33", "inhale_sec": round((pat.inhale_ms + pat.hold_top_ms) / 1000) if pat else 3,
                    "exhale_sec": round((pat.exhale_ms + pat.hold_bottom_ms) / 1000) if pat else 3,
                    "bgm_title": bgm.title if bgm else None, "bgm_url": bgm_url(bgm.title) if bgm and bgm.user_id is None else None, "voice_on": st.voice_on if st else True, "bgm_breath_sync": st.bgm_breath_sync if st else True},
        "week": {"count": len(week), "min": round(sum((m.actual_sec or 0) for m in week) / 60)},
        "modes": ["DEEP_BREATH", "BREATHING", "COUNTING", "FREQUENCY"],
        "recent": [{"session_id": s.id, "mode": s.mode, "sec": s.actual_sec, "at": s.started_at.isoformat(), "after_mood": s.after_mood} for s in recent],
    })


@router.post("/meditation-sessions", status_code=201, summary="명상 시작")
def start_session(body: SessionIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.client_id:
        old = db.scalar(select(MeditationSession).where(MeditationSession.client_id == body.client_id))
        if old:
            return ok({"session_id": old.id, "duplicate": True})
    pat = None
    if body.pattern_code:
        pat = db.scalar(select(BreathingPattern).where(BreathingPattern.code == body.pattern_code))
        if pat and STAGE_ORDER.index(pat.unlock_stage) > STAGE_ORDER.index(_stage(db, u)):
            raise HTTPException(423, detail={"code": "TEMPO_LOCKED", "message": "단계가 오르면 열려요"})
    ev = None
    if body.smoking_event_id:
        ev = db.get(SmokingEvent, body.smoking_event_id)
        if not ev or ev.user_id != u.id:
            raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "흡연 기록을 찾을 수 없어요"})
    s = MeditationSession(user_id=u.id, trigger_type=body.trigger_type, mode=body.mode, pattern_id=pat.id if pat else None,
                          bgm_track_id=body.bgm_track_id, freq_sequence_id=body.freq_sequence_id, smoking_event_id=ev.id if ev else None,
                          planned_sec=body.planned_sec, craving_before=body.craving_before, client_id=body.client_id, started_at=now_utc())
    db.add(s)
    db.flush()
    if ev and body.trigger_type == "CRAVING_FLOW":
        ev.meditation_session_id = s.id
    db.commit()
    return ok({"session_id": s.id})


@router.patch("/meditation-sessions/{sid}", summary="명상 종료 (FR-308)")
def end_session(sid: int, body: SessionEnd, u: User = Depends(current_user), db: Session = Depends(get_db)):
    s = db.get(MeditationSession, sid)
    if not s or s.user_id != u.id:
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "명상 기록을 찾을 수 없어요"})
    for k in ("actual_sec", "is_completed", "breath_count", "counting_rounds", "after_mood", "craving_after"):
        v = getattr(body, k)
        if v is not None:
            setattr(s, k, v)
    s.ended_at = now_utc()
    if s.smoking_event_id and s.after_mood:
        ev = db.get(SmokingEvent, s.smoking_event_id)
        ev.after_mood = s.after_mood
    db.commit()
    nxt = "SMOKE_OK" if s.trigger_type == "CRAVING_FLOW" else "DONE"
    return ok({"session_id": s.id, "next": nxt})


@router.get("/meditation-sessions", summary="지난 명상 목록")
def list_sessions(limit: int = 30, u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(MeditationSession).where(MeditationSession.user_id == u.id).order_by(MeditationSession.started_at.desc()).limit(min(limit, 100))
    return ok({"items": [{"id": s.id, "mode": s.mode, "trigger_type": s.trigger_type, "actual_sec": s.actual_sec, "breath_count": s.breath_count,
                          "after_mood": s.after_mood, "at": s.started_at.isoformat()} for s in db.scalars(q)]})


@router.get("/bgm-tracks", summary="배경음악 목록 (FR-307)")
def bgm(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(BgmTrack).where((BgmTrack.user_id.is_(None)) | (BgmTrack.user_id == u.id))
    q = q.order_by(BgmTrack.id)
    return ok({"items": [{"id": b.id, "genre": b.genre, "title": b.title, "mine": b.user_id is not None,
                          "url": bgm_url(b.title) if b.user_id is None else None} for b in db.scalars(q)]})


@router.get("/freq-sequences", summary="주파수 곡선 목록 (FR-F01)")
def freq_list(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(FreqSequence).where((FreqSequence.user_id.is_(None)) | (FreqSequence.user_id == u.id))
    return ok({"items": [{"id": f.id, "title": f.title, "duration_sec": f.duration_sec, "wave_mode": f.wave_mode,
                          "carrier_hz": f.carrier_hz, "mine": f.user_id is not None} for f in db.scalars(q)]})


@router.get("/freq-sequences/{fid}", summary="주파수 곡선 하나 (FR-F02)")
def freq_one(fid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    f = db.scalar(select(FreqSequence).where(FreqSequence.id == fid).options(selectinload(FreqSequence.points)))
    if not f or (f.user_id and f.user_id != u.id):
        raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "곡선을 찾을 수 없어요"})
    return ok({"id": f.id, "title": f.title, "duration_sec": f.duration_sec, "wave_mode": f.wave_mode, "carrier_hz": f.carrier_hz,
               "noise_type": f.noise_type, "guide_mode": f.guide_mode,
               "points": [{"time_sec": p.time_sec, "beat_hz": float(p.beat_hz), "phase_label": p.phase_label} for p in f.points]})
