from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..common import STAGE_ORDER, ok
from ..db import get_db
from ..models import BgmTrack, BreathingPattern, Consent, HabitProfile, PreMeditationAlert, User, UserSettings
from ..security import current_user

router = APIRouter(prefix="/me", tags=["첫 설정·내 설정"])
REQUIRED = {"AGE_19", "TERMS", "PRIVACY", "MEDIA_STORAGE"}


class ConsentItem(BaseModel):
    type: str
    agreed: bool


class ConsentIn(BaseModel):
    items: list[ConsentItem]


class HabitIn(BaseModel):
    daily_avg: int = Field(ge=0, le=80)
    product_type: str = "CIGARETTE"
    usual_times: list[str] = []
    intent: str = "REDUCE"


class SettingsPatch(BaseModel):
    meditation_mode: str | None = None
    default_duration_sec: int | None = Field(default=None, ge=60, le=3600)
    pattern_code: str | None = None
    voice_on: bool | None = None
    voice_speed: float | None = None
    bgm_breath_sync: bool | None = None
    location_consent: bool | None = None
    bgm_track_id: int | None = None
    pre_alert_lead_min: int | None = Field(default=None, ge=5, le=60)


def _settings(db: Session, u: User) -> UserSettings:
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    if not st:
        st = UserSettings(user_id=u.id)
        db.add(st)
        db.flush()
    return st


def settings_view(db: Session, u: User) -> dict:
    st = _settings(db, u)
    pat = db.get(BreathingPattern, st.pattern_id) if st.pattern_id else None
    habit = db.scalar(select(HabitProfile).where(HabitProfile.user_id == u.id))
    return {
        "user_id": u.id, "nickname": u.nickname, "email": u.email, "is_demo": u.is_demo,
        "current_stage": st.current_stage,
        "default_meditation": {"mode": st.meditation_mode, "duration_sec": st.default_duration_sec,
                               "pattern_code": pat.code if pat else "T33", "bgm_track_id": st.bgm_track_id,
                               "bgm_breath_sync": st.bgm_breath_sync},
        "voice": {"on": st.voice_on, "speed": float(st.voice_speed)},
        "location_consent": st.location_consent,
        "habit": None if not habit else {"daily_avg": habit.daily_avg, "product_type": habit.product_type,
                                         "usual_times": (habit.usual_times or "").split(",") if habit.usual_times else [],
                                         "intent": habit.intent},
        "setup_done": habit is not None,
        "bgm_title": (db.get(BgmTrack, st.bgm_track_id).title if st.bgm_track_id and db.get(BgmTrack, st.bgm_track_id) else None),
        "pre_alert_lead_min": db.scalar(select(PreMeditationAlert.lead_min).where(PreMeditationAlert.user_id == u.id).limit(1)),
        "notification": bool(db.scalar(select(Consent.agreed).where(Consent.user_id == u.id, Consent.type == "NOTIFICATION"))),
    }


@router.get("", summary="내 정보")
def me(u: User = Depends(current_user), db: Session = Depends(get_db)):
    return ok(settings_view(db, u))


@router.delete("", summary="탈퇴 (기록과 사진을 모두 지움)")
def withdraw(u: User = Depends(current_user), db: Session = Depends(get_db)):
    if u.email == "demo@example.com":
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "시연 계정은 탈퇴할 수 없어요"})
    db.delete(u)
    db.commit()
    return ok({"deleted": True})


@router.post("/consents", status_code=201, summary="약관 동의 (FR-C02)")
def consents(body: ConsentIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    agreed = {i.type for i in body.items if i.agreed}
    had = {c.type for c in db.scalars(select(Consent).where(Consent.user_id == u.id, Consent.agreed.is_(True)))}
    # 처음 동의할 때는 필수 4개가 모두 있어야 한다. 뒤에 알림 등 일부만 바꿀 때는 그 항목만 바꾼다
    if not REQUIRED <= (agreed | (had - {i.type for i in body.items})):
        raise HTTPException(400, detail={"code": "VALIDATION_ERROR", "message": "필수 항목에 모두 동의해 주세요"})
    db.execute(delete(Consent).where(Consent.user_id == u.id, Consent.type.in_([i.type for i in body.items])))
    for i in body.items:
        db.add(Consent(user_id=u.id, type=i.type, agreed=i.agreed))
    db.commit()
    return ok({"saved": len(body.items)})


@router.put("/habit", summary="흡연 습관 저장 (FR-C03)")
def habit(body: HabitIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    h = db.scalar(select(HabitProfile).where(HabitProfile.user_id == u.id)) or HabitProfile(user_id=u.id)
    h.daily_avg, h.product_type, h.intent = body.daily_avg, body.product_type, body.intent
    h.usual_times = ",".join(body.usual_times)
    db.add(h)
    db.commit()
    return ok(settings_view(db, u))


@router.get("/settings", summary="내 설정 조회")
def get_settings(u: User = Depends(current_user), db: Session = Depends(get_db)):
    return ok(settings_view(db, u))


@router.patch("/settings", summary="내 설정 수정 (FR-302·304)")
def patch_settings(body: SettingsPatch, u: User = Depends(current_user), db: Session = Depends(get_db)):
    st = _settings(db, u)
    if body.pattern_code:
        pat = db.scalar(select(BreathingPattern).where(BreathingPattern.code == body.pattern_code))
        if not pat:
            raise HTTPException(404, detail={"code": "NOT_FOUND", "message": "없는 호흡 길이예요"})
        if STAGE_ORDER.index(pat.unlock_stage) > STAGE_ORDER.index(st.current_stage):
            raise HTTPException(423, detail={"code": "TEMPO_LOCKED", "message": "단계가 오르면 열려요"})
        st.pattern_id = pat.id
    for k in ("meditation_mode", "default_duration_sec", "voice_on", "bgm_breath_sync", "location_consent"):
        v = getattr(body, k)
        if v is not None:
            setattr(st, k, v)
    if body.voice_speed is not None:
        st.voice_speed = Decimal(str(body.voice_speed))
    if body.bgm_track_id is not None:
        st.bgm_track_id = body.bgm_track_id or None
    if body.pre_alert_lead_min is not None:
        _set_pre_alerts(db, u, body.pre_alert_lead_min)
    db.commit()
    return ok(settings_view(db, u))


# 첫 설정에서 고른 '주로 피우는 때'를 시각으로 바꿔 미리 숨 고르기 알림의 첫 값으로 쓴다(기록이 쌓이면 다시 계산)
USUAL_TIME_AT = {"MORNING": [(8, 0)], "AFTER_MEAL": [(12, 40), (18, 50)], "BREAK": [(15, 0)], "DRINKING": [(20, 30)],
                 "DRIVING": [(18, 0)], "BEFORE_SLEEP": [(22, 30)]}


def _set_pre_alerts(db: Session, u: User, lead: int) -> None:
    from datetime import time as dtime

    from ..common import today_kst
    from ..models import PreMeditationAlert
    rows = list(db.scalars(select(PreMeditationAlert).where(PreMeditationAlert.user_id == u.id)))
    if rows:
        for r in rows:
            r.lead_min = lead
        return
    h = db.scalar(select(HabitProfile).where(HabitProfile.user_id == u.id))
    times = (h.usual_times or "").split(",") if h else []
    slots = sorted({t for c in times for t in USUAL_TIME_AT.get(c.strip(), [])}) or [(12, 40)]
    for hh, mm in slots:
        db.add(PreMeditationAlert(user_id=u.id, time_of_day=dtime(hh, mm), lead_min=lead, meditation_min=3,
                                  computed_from=today_kst(), computed_to=today_kst()))
