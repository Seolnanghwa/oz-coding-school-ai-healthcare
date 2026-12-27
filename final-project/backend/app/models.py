"""DB 표 30개 — docs/02 ERD 제출용 v1.3 과 같은 구조.

Enum 값은 DB에 문자열로 저장한다(PostgreSQL·SQLite 모두 동작, 값 추가가 쉬움).
"""
from __future__ import annotations

from datetime import date, datetime, time
from decimal import Decimal

from sqlalchemy import (
    JSON, BigInteger, Boolean, Date, DateTime, ForeignKey, Index, Integer, Numeric,
    SmallInteger, String, Text, Time, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base

# ---- Enum 값 (문자열) ----
STAGES = ("RECORD", "DELAY", "MEDITATE", "QUIT")
MED_MODES = ("BREATHING", "COUNTING", "DEEP_BREATH", "FREQUENCY")
MED_TRIGGERS = ("MANUAL", "BEFORE_SMOKING", "PRE_ALERT", "CRAVING_FLOW", "ONE_MORE")
STAMP_KINDS = ("HELD_BACK", "WELL_DONE", "STAGE_UP", "STREAK")

PK = lambda: mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)  # noqa: E731
FK = lambda target, nullable=False, **kw: mapped_column(  # noqa: E731
    BigInteger().with_variant(Integer, "sqlite"), ForeignKey(target, ondelete="CASCADE" if not nullable else "SET NULL", **kw),
    nullable=nullable, index=True,
)
NOW = lambda: mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())  # noqa: E731
LATLNG = lambda: mapped_column(Numeric(10, 7), nullable=True)  # noqa: E731


# ===== 공통 =====
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = PK()
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    nickname: Mapped[str] = mapped_column(String(50), nullable=False)
    birth_year: Mapped[int] = mapped_column(Integer, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default="false")  # 가상 데이터 표시
    created_at: Mapped[datetime] = NOW()

    settings: Mapped["UserSettings"] = relationship(back_populates="user", uselist=False, cascade="all, delete-orphan")


class UserSettings(Base):
    __tablename__ = "user_settings"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    current_stage: Mapped[str] = mapped_column(String(10), nullable=False, default="RECORD")
    current_step: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1)  # 세부 단계 ①~⑱
    delay_min: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    period_days: Mapped[int | None] = mapped_column(Integer)
    period_started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    meditation_min: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    meditation_mode: Mapped[str] = mapped_column(String(12), nullable=False, default="BREATHING")
    pattern_id: Mapped[int | None] = FK("breathing_patterns.id", nullable=True)
    frequency_preset_id: Mapped[int | None] = FK("frequency_presets.id", nullable=True)
    default_duration_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=300)
    freq_sequence_id: Mapped[int | None] = FK("freq_sequences.id", nullable=True)
    bgm_track_id: Mapped[int | None] = FK("bgm_tracks.id", nullable=True)
    bgm_breath_sync: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    voice_on: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    voice_speed: Mapped[Decimal] = mapped_column(Numeric(3, 1), nullable=False, default=Decimal("2.0"))
    location_consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    user: Mapped[User] = relationship(back_populates="settings")


class MediaFile(Base):
    __tablename__ = "media_files"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    type: Mapped[str] = mapped_column(String(10), nullable=False)  # PHOTO / VIDEO / AUDIO
    kind: Mapped[str | None] = mapped_column(String(12))  # PACK / SINGLE / BUTT / PURCHASE / RECEIVED
    storage_key: Mapped[str] = mapped_column(String(500), nullable=False)
    thumbnail_key: Mapped[str | None] = mapped_column(String(500))
    mime_type: Mapped[str] = mapped_column(String(50), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    width: Mapped[int | None] = mapped_column(SmallInteger)
    height: Mapped[int | None] = mapped_column(SmallInteger)
    duration_sec: Mapped[int | None] = mapped_column(Integer)
    memo: Mapped[str | None] = mapped_column(String(200))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = NOW()


class PushSubscription(Base):
    __tablename__ = "push_subscriptions"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    endpoint: Mapped[str] = mapped_column(String(1000), nullable=False)
    p256dh: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    auth: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    created_at: Mapped[datetime] = NOW()


# ===== Ⅰ 기록 =====
class CigaretteProduct(Base):
    __tablename__ = "cigarette_products"
    id: Mapped[int] = PK()
    barcode: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    product_type: Mapped[str] = mapped_column(String(10), nullable=False)  # CIGARETTE / HEATED / LIQUID
    standard_price: Mapped[int] = mapped_column(Integer, nullable=False)
    stick_length_mm: Mapped[int | None] = mapped_column(Integer)


class Store(Base):
    __tablename__ = "stores"
    id: Mapped[int] = PK()
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    address: Mapped[str | None] = mapped_column(String(255))
    lat: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    lng: Mapped[Decimal] = mapped_column(Numeric(10, 7), nullable=False)
    external_place_id: Mapped[str | None] = mapped_column(String(100))


class VoiceNote(Base):
    __tablename__ = "voice_notes"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    context: Mapped[str] = mapped_column(String(20), nullable=False)  # PURCHASE_REASON / EFFECT_COMPARE
    audio_file_id: Mapped[int] = FK("media_files.id")
    transcript: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = NOW()


class Purchase(Base):
    __tablename__ = "purchases"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    product_id: Mapped[int] = FK("cigarette_products.id")
    store_id: Mapped[int | None] = FK("stores.id", nullable=True)
    input_method: Mapped[str] = mapped_column(String(10), nullable=False, default="PHOTO")
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    purchased_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    lat: Mapped[Decimal | None] = LATLNG()
    lng: Mapped[Decimal | None] = LATLNG()
    photo_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    reason_note_id: Mapped[int | None] = FK("voice_notes.id", nullable=True)
    mood: Mapped[str | None] = mapped_column(String(30))
    mood_other: Mapped[str | None] = mapped_column(String(100))
    client_id: Mapped[str | None] = mapped_column(String(40), unique=True)
    created_at: Mapped[datetime] = NOW()


class NoteCategory(Base):
    __tablename__ = "note_categories"
    __table_args__ = (UniqueConstraint("context", "code"),)
    id: Mapped[int] = PK()
    context: Mapped[str] = mapped_column(String(20), nullable=False)
    code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    polarity: Mapped[str | None] = mapped_column(String(20))


class VoiceNoteCategory(Base):
    __tablename__ = "voice_note_categories"
    voice_note_id: Mapped[int] = mapped_column(ForeignKey("voice_notes.id", ondelete="CASCADE"), primary_key=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("note_categories.id", ondelete="CASCADE"), primary_key=True)
    confidence: Mapped[Decimal | None] = mapped_column(Numeric(4, 3))


# ===== 흡연 흐름 =====
class SmokingEvent(Base):
    __tablename__ = "smoking_events"
    __table_args__ = (Index("ix_se_user_time", "user_id", "taken_out_at"), Index("ix_se_user_outcome", "user_id", "outcome"))
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    stage: Mapped[str] = mapped_column(String(10), nullable=False)
    step: Mapped[int | None] = mapped_column(SmallInteger)
    taken_out_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    lat: Mapped[Decimal | None] = LATLNG()
    lng: Mapped[Decimal | None] = LATLNG()
    place: Mapped[str | None] = mapped_column(String(60))
    entry_type: Mapped[str] = mapped_column(String(15), nullable=False, default="TAKEN_OUT")
    pack_photo_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    product_id: Mapped[int | None] = FK("cigarette_products.id", nullable=True)  # 담뱃갑 사진으로 알아낸 제품
    before_photo_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    wants_to_smoke: Mapped[bool | None] = mapped_column(Boolean)
    deep_breath_done: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    extended: Mapped[bool | None] = mapped_column(Boolean)
    lit_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    finish_type: Mapped[str | None] = mapped_column(String(10))
    after_mood: Mapped[str | None] = mapped_column(String(30))
    mood: Mapped[str | None] = mapped_column(String(30))  # 그때 마음
    video_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    delay_planned_sec: Mapped[int | None] = mapped_column(Integer)
    delay_actual_sec: Mapped[int | None] = mapped_column(Integer)
    meditation_session_id: Mapped[int | None] = mapped_column(
        ForeignKey("meditation_sessions.id", ondelete="SET NULL", use_alter=True, name="fk_se_med"), nullable=True)
    outcome: Mapped[str | None] = mapped_column(String(12))  # SMOKED / NOT_SMOKED
    after_photo_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    smoked_ratio: Mapped[str | None] = mapped_column(String(12))  # ONE_THIRD / TWO_THIRDS / FULL
    ratio_auto: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    quit_attempt_id: Mapped[int | None] = FK("quit_attempts.id", nullable=True)
    effect_note_id: Mapped[int | None] = FK("voice_notes.id", nullable=True)
    from_pre_alert: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    companion_context: Mapped[str | None] = mapped_column(String(12))
    others_count: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=0)
    client_id: Mapped[str | None] = mapped_column(String(40), unique=True)
    created_at: Mapped[datetime] = NOW()

    companions: Mapped[list["Companion"]] = relationship(secondary="smoking_event_companions")


class Companion(Base):
    __tablename__ = "companions"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    nickname: Mapped[str] = mapped_column(String(20), nullable=False)
    relation: Mapped[str] = mapped_column(String(10), nullable=False, default="OTHER")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = NOW()


class SmokingEventCompanion(Base):
    __tablename__ = "smoking_event_companions"
    smoking_event_id: Mapped[int] = mapped_column(ForeignKey("smoking_events.id", ondelete="CASCADE"), primary_key=True)
    companion_id: Mapped[int] = mapped_column(ForeignKey("companions.id", ondelete="CASCADE"), primary_key=True)


# ===== 명상 =====
class BreathingPattern(Base):
    __tablename__ = "breathing_patterns"
    id: Mapped[int] = PK()
    code: Mapped[str] = mapped_column(String(10), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    inhale_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    exhale_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    hold_sec: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    inhale_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    exhale_ms: Mapped[int] = mapped_column(Integer, nullable=False)
    hold_top_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=500)
    hold_bottom_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=500)
    unlock_stage: Mapped[str] = mapped_column(String(10), nullable=False, default="RECORD")
    is_deep_breath: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False)


class FrequencyPreset(Base):
    __tablename__ = "frequency_presets"
    id: Mapped[int] = PK()
    user_id: Mapped[int | None] = FK("users.id", nullable=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    frequency_hz: Mapped[Decimal] = mapped_column(Numeric(8, 2), nullable=False)
    volume: Mapped[int] = mapped_column(Integer, nullable=False, default=60)
    background_sound: Mapped[str | None] = mapped_column(String(50))
    created_at: Mapped[datetime] = NOW()


class BgmTrack(Base):
    __tablename__ = "bgm_tracks"
    id: Mapped[int] = PK()
    user_id: Mapped[int | None] = FK("users.id", nullable=True)
    genre: Mapped[str] = mapped_column(String(30), nullable=False)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    file_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    loop_sec: Mapped[int | None] = mapped_column(Integer)


class FreqSequence(Base):
    __tablename__ = "freq_sequences"
    id: Mapped[int] = PK()
    user_id: Mapped[int | None] = FK("users.id", nullable=True)
    title: Mapped[str] = mapped_column(String(50), nullable=False)
    duration_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    wave_mode: Mapped[str] = mapped_column(String(12), nullable=False, default="BINAURAL")
    carrier_hz: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=160)
    noise_type: Mapped[str] = mapped_column(String(6), nullable=False, default="PINK")
    noise_volume: Mapped[Decimal] = mapped_column(Numeric(3, 2), nullable=False, default=Decimal("0.35"))
    guide_mode: Mapped[str] = mapped_column(String(6), nullable=False, default="LIGHT")
    created_at: Mapped[datetime] = NOW()

    points: Mapped[list["FreqSequencePoint"]] = relationship(order_by="FreqSequencePoint.time_sec", cascade="all, delete-orphan")


class FreqSequencePoint(Base):
    __tablename__ = "freq_sequence_points"
    __table_args__ = (UniqueConstraint("sequence_id", "time_sec"),)
    id: Mapped[int] = PK()
    sequence_id: Mapped[int] = FK("freq_sequences.id")
    time_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    beat_hz: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    phase_label: Mapped[str | None] = mapped_column(String(50))


class MeditationSession(Base):
    __tablename__ = "meditation_sessions"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    trigger_type: Mapped[str] = mapped_column(String(15), nullable=False)
    mode: Mapped[str] = mapped_column(String(12), nullable=False)
    pattern_id: Mapped[int | None] = FK("breathing_patterns.id", nullable=True)
    frequency_preset_id: Mapped[int | None] = FK("frequency_presets.id", nullable=True)
    freq_sequence_id: Mapped[int | None] = FK("freq_sequences.id", nullable=True)
    bgm_track_id: Mapped[int | None] = FK("bgm_tracks.id", nullable=True)
    smoking_event_id: Mapped[int | None] = FK("smoking_events.id", nullable=True)
    after_mood: Mapped[str | None] = mapped_column(String(30))
    planned_sec: Mapped[int] = mapped_column(Integer, nullable=False)
    actual_sec: Mapped[int | None] = mapped_column(Integer)
    is_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    breath_count: Mapped[int | None] = mapped_column(Integer)
    counting_rounds: Mapped[int | None] = mapped_column(Integer)
    craving_before: Mapped[int | None] = mapped_column(SmallInteger)
    craving_after: Mapped[int | None] = mapped_column(SmallInteger)
    client_id: Mapped[str | None] = mapped_column(String(40), unique=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# ===== Ⅳ 금연 시도 · 알림 · 리포트 =====
class QuitAttempt(Base):
    __tablename__ = "quit_attempts"
    __table_args__ = (UniqueConstraint("user_id", "attempt_no"),)
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    attempt_no: Mapped[int] = mapped_column(Integer, nullable=False)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    relapsed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    duration_sec: Mapped[int | None] = mapped_column(BigInteger)
    status: Mapped[str] = mapped_column(String(10), nullable=False, default="ONGOING")


class PreMeditationAlert(Base):
    __tablename__ = "pre_meditation_alerts"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    time_of_day: Mapped[time] = mapped_column(Time, nullable=False)
    lead_min: Mapped[int] = mapped_column(Integer, nullable=False)
    meditation_min: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    computed_from: Mapped[date] = mapped_column(Date, nullable=False)
    computed_to: Mapped[date] = mapped_column(Date, nullable=False)


class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (UniqueConstraint("user_id", "period_type", "period_start"),)
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    period_type: Mapped[str] = mapped_column(String(10), nullable=False)
    period_start: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    period_end: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    summary_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


# ===== 가입 · 첫 설정 =====
class UserIdentity(Base):
    __tablename__ = "user_identities"
    __table_args__ = (UniqueConstraint("provider", "provider_uid"),)
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    provider: Mapped[str] = mapped_column(String(10), nullable=False)
    provider_uid: Mapped[str] = mapped_column(String(191), nullable=False)
    created_at: Mapped[datetime] = NOW()


class Consent(Base):
    __tablename__ = "consents"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    type: Mapped[str] = mapped_column(String(15), nullable=False)
    agreed: Mapped[bool] = mapped_column(Boolean, nullable=False)
    agreed_at: Mapped[datetime] = NOW()
    version: Mapped[str] = mapped_column(String(20), nullable=False, default="v1")


class HabitProfile(Base):
    __tablename__ = "habit_profiles"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    daily_avg: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    product_type: Mapped[str] = mapped_column(String(10), nullable=False)
    usual_times: Mapped[str | None] = mapped_column(String(200))
    intent: Mapped[str] = mapped_column(String(10), nullable=False)  # KNOW / REDUCE / QUIT
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class ReceivedCigarette(Base):
    __tablename__ = "received_cigarettes"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    giver_companion_id: Mapped[int | None] = FK("companions.id", nullable=True)
    giver_name: Mapped[str | None] = mapped_column(String(20))
    place: Mapped[str | None] = mapped_column(String(100))
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    mood: Mapped[str | None] = mapped_column(String(30))
    mood_other: Mapped[str | None] = mapped_column(String(100))
    purpose: Mapped[str | None] = mapped_column(String(30))
    purpose_other: Mapped[str | None] = mapped_column(String(100))
    photo_id: Mapped[int | None] = FK("media_files.id", nullable=True)
    client_id: Mapped[str | None] = mapped_column(String(40), unique=True)
    created_at: Mapped[datetime] = NOW()


# ===== 단계 · 금연 도전 · 도장 =====
class UserStageHistory(Base):
    __tablename__ = "user_stage_history"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    stage: Mapped[str] = mapped_column(String(10), nullable=False)
    step: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    is_auto: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    changed_at: Mapped[datetime] = NOW()


class UserStreak(Base):
    __tablename__ = "user_streaks"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    started_on: Mapped[date] = mapped_column(Date, nullable=False)
    current_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    best_days: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    restart_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_checked_on: Mapped[date | None] = mapped_column(Date)


class StreakMilestone(Base):
    __tablename__ = "streak_milestones"
    id: Mapped[int] = PK()
    day: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)


class UserStamp(Base):
    __tablename__ = "user_stamps"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    kind: Mapped[str] = mapped_column(String(10), nullable=False)
    milestone_id: Mapped[int | None] = FK("streak_milestones.id", nullable=True)
    smoking_event_id: Mapped[int | None] = FK("smoking_events.id", nullable=True)
    stage: Mapped[str | None] = mapped_column(String(10))
    stamped_at: Mapped[datetime] = NOW()


class OcrScan(Base):
    """사진 글자 읽기(CLOVA OCR) 결과 — 같은 사진을 다시 부르지 않도록 저장(가이드 '주의할 점')."""
    __tablename__ = "ocr_scans"
    id: Mapped[int] = PK()
    user_id: Mapped[int] = FK("users.id")
    kind: Mapped[str] = mapped_column(String(10), nullable=False)  # PACK / RECEIPT
    image_sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    text_masked: Mapped[str | None] = mapped_column(Text)
    result_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    product_id: Mapped[int | None] = FK("cigarette_products.id", nullable=True)
    smoking_event_id: Mapped[int | None] = FK("smoking_events.id", nullable=True)
    created_at: Mapped[datetime] = NOW()
