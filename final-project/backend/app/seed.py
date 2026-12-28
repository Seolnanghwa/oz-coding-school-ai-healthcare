"""가상 데이터 만들기: 기준 데이터 + 가상 사용자 47명 + 시연 계정 1개.

    python -m app.seed        # 기준 데이터 넣고, 가상 사용자(is_demo)를 지우고 새로 만든다
    python -m app.seed --reset # 모든 표를 지우고 새로 만든다(주의)

같은 값으로 언제든 다시 만들 수 있다(random 시드 고정). 오늘 날짜를 기준으로 지난 14~30일치를 만든다.
모든 가상 계정의 비밀번호는 환경 변수 DEMO_PASSWORD(기본 sum1234!).
"""
import random
import sys
from datetime import date, datetime, time, timedelta
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .common import BGM, KST, STEPS, STREAK_DAYS, today_kst
from .config import settings
from .db import Base, SessionLocal, engine
from .models import (MediaFile, BgmTrack, BreathingPattern, CigaretteProduct, Companion, Consent, FreqSequence, FreqSequencePoint,
                        HabitProfile, MeditationSession, PreMeditationAlert, Purchase, QuitAttempt, ReceivedCigarette,
                        SmokingEvent, Store, StreakMilestone, User, UserIdentity, UserSettings, UserStageHistory, UserStamp,
                        UserStreak)
from .security import hash_password

N_USERS = 47
STAGE_PLAN = ["RECORD"] * 15 + ["DELAY"] * 14 + ["MEDITATE"] * 12 + ["QUIT"] * 6  # 47명 단계 분포

# ---------- 기준 데이터 ----------
PATTERNS = [  # code, 이름, 들숨ms, 위 멈춤, 날숨ms, 아래 멈춤, 열리는 단계, 깊은 심호흡
    ("T33", "3·3", 2500, 500, 2500, 500, "RECORD", False),
    ("T34", "3·4", 2500, 500, 3500, 500, "RECORD", False),
    ("T44", "4·4", 3500, 500, 3500, 500, "DELAY", False),
    ("T45", "4·5", 3500, 500, 4500, 500, "DELAY", False),
    ("T55", "5·5", 4500, 500, 4500, 500, "MEDITATE", False),
    ("T57", "5·7", 4500, 500, 6500, 500, "MEDITATE", False),
    ("T66", "6·6", 5500, 500, 5500, 500, "QUIT", False),
    ("T68", "6·8", 5500, 500, 7500, 500, "QUIT", False),
    ("DEEP", "깊은 심호흡", 2500, 1000, 5000, 1500, "RECORD", True),
]
PRODUCTS = [
    ("8801116000011", "에쎄", "체인지", "CIGARETTE", 4500), ("8801116000028", "에쎄", "스페셜 골드", "CIGARETTE", 4500),
    ("8801116000035", "디스", "플러스", "CIGARETTE", 4500), ("8801116000042", "레종", "블루", "CIGARETTE", 4500),
    ("8801116000059", "말보로", "레드", "CIGARETTE", 4500), ("8801116000066", "던힐", "6mg", "CIGARETTE", 4500),
    ("8801116000073", "핏", "체인지", "HEATED", 4500), ("8801116000080", "테리아", "앰버", "HEATED", 4800),
]
FREQ_POINTS = [(0, 40, "깨어 있기"), (180, 14, "긴장 풀기"), (360, 10, "편안하게"), (600, 6, "생각 가라앉히기"), (900, 3, "깊이 쉬기"), (1200, 3, None)]

PLACES = ["회사 앞", "흡연구역", "집 베란다", "편의점 앞", "주차장", "카페 테라스", "건물 뒤편"]
NICKS = ["새출발", "숨쉬는곰", "느린걸음", "맑은하늘", "오늘도", "작은숨", "바람결", "한걸음", "고요", "푸른솔", "햇살", "느긋이"]
COMP_POOL = [("김과장", "COWORKER"), ("박대리", "COWORKER"), ("동기 지훈", "COWORKER"), ("친구 민수", "FRIEND"),
             ("고향 친구", "FRIEND"), ("형", "FAMILY"), ("룸메이트", "FRIEND")]
MOODS = ["STUFFY", "BORED", "ANXIOUS", "STRESS", "HABIT", "GOOD_MOOD"]
SLOTS = [(7, 50, 2), (10, 20, 3), (12, 50, 4), (15, 10, 4), (18, 40, 3), (21, 30, 3), (23, 10, 1)]  # 시, 분, 가중치


def sync_bgm(db: Session) -> None:
    """기본 배경음악 목록을 BGM과 맞춘다. 이미 있는 줄은 번호를 그대로 두고 제목만 고쳐(사용자 설정이 깨지지 않게) 모자라면 더한다."""
    for g in dict.fromkeys(gg for gg, _, _ in BGM):
        want = [(t, sec) for gg, t, sec in BGM if gg == g]
        have = list(db.scalars(select(BgmTrack).where(BgmTrack.user_id.is_(None), BgmTrack.genre == g).order_by(BgmTrack.id)))
        for i, (t, sec) in enumerate(want):
            if i < len(have):
                have[i].title, have[i].loop_sec = t, sec
            else:
                db.add(BgmTrack(genre=g, title=t, loop_sec=sec))
    db.commit()


def kst_dt(d: date, h: int, m: int) -> datetime:
    return datetime.combine(d, time(h % 24, m % 60), tzinfo=KST)


def reference(db):
    if not db.scalar(select(BreathingPattern.id).limit(1)):
        for i, (code, name, ih, ht, ex, hb, st, deep) in enumerate(PATTERNS):
            db.add(BreathingPattern(code=code, name=name, inhale_sec=round(ih / 1000), exhale_sec=round(ex / 1000), inhale_ms=ih,
                                    exhale_ms=ex, hold_top_ms=ht, hold_bottom_ms=hb, unlock_stage=st, is_deep_breath=deep, sort_order=i))
    if not db.scalar(select(CigaretteProduct.id).limit(1)):
        for bc, brand, name, pt, price in PRODUCTS:
            db.add(CigaretteProduct(barcode=bc, brand=brand, name=name, product_type=pt, standard_price=price, stick_length_mm=84))
    if not db.scalar(select(Store.id).limit(1)):
        for nm, lat, lng in [("편의점 황남점", 35.8355, 129.2133), ("편의점 성건점", 35.8481, 129.2047), ("편의점 동천점", 35.8573, 129.2251)]:
            db.add(Store(name=nm, address="경상북도 경주시", lat=Decimal(str(lat)), lng=Decimal(str(lng))))
    sync_bgm(db)
    if not db.scalar(select(FreqSequence.id).limit(1)):
        fs = FreqSequence(title="기본 20분 · 감마에서 델타로", duration_sec=1200, wave_mode="BINAURAL", carrier_hz=160)
        fs.points = [FreqSequencePoint(time_sec=t, beat_hz=Decimal(str(b)), phase_label=lbl) for t, b, lbl in FREQ_POINTS]
        db.add(fs)
    if not db.scalar(select(StreakMilestone.id).limit(1)):
        for d in STREAK_DAYS:
            db.add(StreakMilestone(day=d))
    db.commit()


def pick_slot(rng):
    h, m, _ = rng.choices(SLOTS, weights=[w for *_, w in SLOTS])[0]
    return h, m + rng.randint(-25, 25)


def _photo(db, uid: int, kind: str, at: datetime) -> int:
    """앨범용 사진 자리(실제 파일 없이 회색 자리 그림으로 보인다)."""
    m = MediaFile(user_id=uid, type="PHOTO", kind=kind, storage_key=f"placeholder/{kind.lower()}", mime_type="image/png",
                  size_bytes=0, width=600, height=600, memo="가상 데이터", created_at=at)
    db.add(m)
    db.flush()
    return m.id


def make_user(db, idx: int, stage: str, rng: random.Random, now: datetime, pw_hash: str, demo_login: bool = False):
    today = now.date()
    n_days = 30 if demo_login else rng.randint(14, 30)
    start = today - timedelta(days=n_days - 1)
    if demo_login:
        email, nick = "demo@example.com", "시연"
    else:
        email, nick = f"v{idx:02d}@example.com", f"{rng.choice(NICKS)}{idx:02d}"
    u = User(email=email, password_hash=pw_hash, nickname=nick, birth_year=rng.randint(1968, 2003), is_demo=True)
    db.add(u)
    db.flush()
    daily_avg = rng.randint(5, 25)
    intent = {"RECORD": rng.choice(["KNOW", "REDUCE"]), "DELAY": "REDUCE", "MEDITATE": rng.choice(["REDUCE", "QUIT"]), "QUIT": "QUIT"}[stage]
    db.add(HabitProfile(user_id=u.id, daily_avg=daily_avg, product_type=rng.choice(["CIGARETTE"] * 4 + ["HEATED"]),
                        usual_times="MORNING,AFTER_MEAL,BREAK" if rng.random() < .6 else "BREAK,EVENING,DRINKING", intent=intent))
    db.add(UserIdentity(user_id=u.id, provider="EMAIL", provider_uid=email))
    for t in ("AGE_19", "TERMS", "PRIVACY", "MEDIA_STORAGE", "NOTIFICATION"):
        db.add(Consent(user_id=u.id, type=t, agreed=t != "NOTIFICATION" or rng.random() < .7))
    pats = {p.code: p for p in db.scalars(select(BreathingPattern))}
    comps = [Companion(user_id=u.id, nickname=n, relation=r) for n, r in rng.sample(COMP_POOL, rng.randint(2, 3))]
    db.add_all(comps)
    db.flush()

    # 단계 일정: 마지막 단계에 머문 기간을 정하고 앞 단계들을 그 앞에 배치
    order = ["RECORD", "DELAY", "MEDITATE", "QUIT"][: ["RECORD", "DELAY", "MEDITATE", "QUIT"].index(stage) + 1]
    seg = max(3, n_days // len(order))
    stage_start = {s: start + timedelta(days=i * seg) for i, s in enumerate(order)}
    for s in order:
        first = next(n for n, st, _ in STEPS if st == s)
        db.add(UserStageHistory(user_id=u.id, stage=s, step=first, is_auto=True, changed_at=kst_dt(stage_start[s], 9, 0)))
        if s != "RECORD":
            db.add(UserStamp(user_id=u.id, kind="STAGE_UP", stage=s, stamped_at=kst_dt(stage_start[s], 9, 1)))
    st = UserSettings(user_id=u.id, current_stage=stage, period_started_at=kst_dt(stage_start[stage], 0, 0),
                      meditation_mode=rng.choice(["BREATHING", "COUNTING", "BREATHING"]), default_duration_sec=rng.choice([180, 300]),
                      pattern_id=pats["T33" if rng.random() < .6 else "T34"].id, voice_on=True)
    db.add(st)

    streak_start = stage_start.get("QUIT")
    events = sessions = 0
    d = start
    while d <= today:
        cur = [s for s in order if stage_start[s] <= d][-1]
        days_in = (d - stage_start[cur]).days
        if cur == "QUIT":
            n = 1 if rng.random() < .12 else 0  # 도전 중에는 가끔 다시 피움
        else:
            factor = {"RECORD": 1.0, "DELAY": .85 - .01 * days_in, "MEDITATE": .7 - .015 * days_in}[cur]
            n = max(1, round(daily_avg * max(factor, .35) * rng.uniform(.8, 1.15)))
        for _ in range(n):
            h, m = pick_slot(rng)
            t = kst_dt(d, h, m) + timedelta(minutes=rng.randint(0, 9))
            if t > now:
                continue
            ev = SmokingEvent(user_id=u.id, stage=cur, taken_out_at=t, place=rng.choice(PLACES[:4] if rng.random() < .7 else PLACES),
                              entry_type=rng.choice(["TAKEN_OUT"] * 5 + ["NOT_YET", "CENTER_BUTTON"]), mood=rng.choice(MOODS),
                              companion_context="ALONE")
            if rng.random() < .45:
                ev.companion_context = "WITH_OTHERS"
                ev.companions = rng.sample(comps, rng.randint(1, min(2, len(comps))))
            kept = False
            if cur == "RECORD":
                kept = rng.random() < .05
            elif cur == "DELAY":
                ev.wants_to_smoke = rng.random() < .85
                ev.deep_breath_done = rng.random() < .92
                ev.extended = ev.deep_breath_done and rng.random() < .55 + .015 * days_in
                kept = rng.random() < (.18 + .012 * days_in + (.12 if ev.extended else 0))
                ev.delay_planned_sec = 180 if ev.extended else None
            elif cur in ("MEDITATE", "QUIT"):
                ev.wants_to_smoke = True
                ev.deep_breath_done = True
                ev.extended = rng.random() < .78
                kept = cur == "MEDITATE" and rng.random() < (.32 + .02 * days_in + (.1 if ev.extended else 0))
            db.add(ev)
            db.flush()
            events += 1
            if demo_login:  # 시연 계정에는 앨범을 채울 사진 자리를 단다
                if ev.entry_type != "CENTER_BUTTON":
                    ev.pack_photo_id = _photo(db, u.id, "PACK", t)
                    ev.before_photo_id = _photo(db, u.id, "SINGLE", t + timedelta(seconds=40))
            if ev.extended and cur in ("MEDITATE", "QUIT"):
                dur = rng.choice([180, 180, 300])
                ms = MeditationSession(user_id=u.id, trigger_type="CRAVING_FLOW", mode=st.meditation_mode, pattern_id=st.pattern_id,
                                       smoking_event_id=ev.id, planned_sec=dur, actual_sec=dur - rng.randint(0, 20), is_completed=True,
                                       breath_count=dur // 6, counting_rounds=(dur // 6) // 10 if st.meditation_mode == "COUNTING" else None,
                                       after_mood="CALM" if kept else rng.choice(["SAME", "WANT_MORE", "CALM"]),
                                       craving_before=rng.randint(5, 9), craving_after=rng.randint(1, 5) if kept else rng.randint(4, 8),
                                       started_at=t + timedelta(minutes=1), ended_at=t + timedelta(minutes=1, seconds=dur))
                db.add(ms)
                db.flush()
                ev.meditation_session_id = ms.id
                ev.after_mood = ms.after_mood
                sessions += 1
            if kept:
                ev.outcome = "NOT_SMOKED"
                db.add(UserStamp(user_id=u.id, kind="HELD_BACK", smoking_event_id=ev.id, stage=cur, stamped_at=t + timedelta(minutes=5)))
            else:
                ev.outcome = "SMOKED"
                ev.lit_at = t + timedelta(minutes=(4 if ev.extended else 1))
                ev.delay_actual_sec = int((ev.lit_at - t).total_seconds())
                ev.finish_type = "STUBBED" if rng.random() < {"RECORD": .1, "DELAY": .3, "MEDITATE": .45, "QUIT": .5}[cur] else "DONE"
                ev.smoked_ratio = "FULL" if ev.finish_type == "DONE" else rng.choice(["TWO_THIRDS", "TWO_THIRDS", "ONE_THIRD"])
                ev.ratio_auto = True
                if demo_login and ev.entry_type != "CENTER_BUTTON":
                    ev.after_photo_id = _photo(db, u.id, "BUTT", ev.lit_at + timedelta(minutes=6))
                if rng.random() < .8:
                    db.add(UserStamp(user_id=u.id, kind="WELL_DONE", smoking_event_id=ev.id, stage=cur, stamped_at=ev.lit_at + timedelta(minutes=6)))
        # 따로 한 명상(직접 시작·미리 숨 고르기)
        if cur != "RECORD" and rng.random() < .45:
            h, m = pick_slot(rng)
            t = kst_dt(d, h, m)
            if t < now:
                dur = rng.choice([180, 300, 600])
                db.add(MeditationSession(user_id=u.id, trigger_type=rng.choice(["MANUAL", "MANUAL", "PRE_ALERT"]),
                                         mode=rng.choice(["BREATHING", "COUNTING", "FREQUENCY", "DEEP_BREATH"]), pattern_id=st.pattern_id,
                                         planned_sec=dur, actual_sec=dur, is_completed=True, breath_count=dur // 6, after_mood="CALM",
                                         started_at=t, ended_at=t + timedelta(seconds=dur)))
                sessions += 1
        # 샀음 · 받음
        if rng.random() < min(.9, daily_avg / 20):
            t = kst_dt(d, rng.choice([8, 12, 19]), rng.randint(0, 59))
            if t < now:
                db.add(Purchase(user_id=u.id, product_id=rng.randint(1, len(PRODUCTS)), store_id=rng.randint(1, 3), input_method="PHOTO",
                                price=4500, quantity=1, purchased_at=t, mood=rng.choice(MOODS),
                                photo_id=_photo(db, u.id, "PURCHASE", t) if demo_login else None))
        if rng.random() < .15:
            c = rng.choice(comps)
            t = kst_dt(d, rng.choice([10, 15, 21]), rng.randint(0, 59))
            if t < now:
                db.add(ReceivedCigarette(user_id=u.id, giver_companion_id=c.id, giver_name=c.nickname, place=rng.choice(PLACES), received_at=t,
                                         mood=rng.choice(["RELAXED", "AWKWARD", "TIRED"]), purpose=rng.choice(["OFFERED", "BREAK_TOGETHER"])))
        d += timedelta(days=1)

    if stage == "QUIT":
        cur_days = (today - streak_start).days
        relapses = [e for e in db.scalars(select(SmokingEvent).where(SmokingEvent.user_id == u.id, SmokingEvent.stage == "QUIT",
                                                                    SmokingEvent.outcome == "SMOKED"))]
        last_relapse = max((e.taken_out_at.astimezone(KST).date() for e in relapses), default=None)
        sk_start = last_relapse + timedelta(days=1) if last_relapse else streak_start
        current = max(0, (today - sk_start).days)
        db.add(UserStreak(user_id=u.id, started_on=sk_start, current_days=current, best_days=max(current, cur_days // 2),
                          restart_count=len(relapses), last_checked_on=today - timedelta(days=1) if current else None))
        db.add(QuitAttempt(user_id=u.id, attempt_no=1, started_at=kst_dt(streak_start, 9, 0), status="ONGOING"))
        mss = {m.day: m.id for m in db.scalars(select(StreakMilestone))}
        for dd in STREAK_DAYS:
            if dd <= current:
                db.add(UserStamp(user_id=u.id, kind="STREAK", milestone_id=mss.get(dd), stamped_at=kst_dt(sk_start + timedelta(days=dd), 9, 0)))
        for hh, mm in [(10, 5), (15, 0)]:
            db.add(PreMeditationAlert(user_id=u.id, time_of_day=time(hh, mm), lead_min=15, meditation_min=3,
                                      computed_from=today - timedelta(days=10), computed_to=today))
    elif demo_login:
        # 시연 계정: 금연 도전 7일째(어제까지 7번 체크) · 1·3·7일 도장
        sk_start = today - timedelta(days=7)
        db.add(UserStreak(user_id=u.id, started_on=sk_start, current_days=7, best_days=7, restart_count=0,
                          last_checked_on=today - timedelta(days=1)))
        mss = {m.day: m.id for m in db.scalars(select(StreakMilestone))}
        for dd in (1, 3, 7):
            db.add(UserStamp(user_id=u.id, kind="STREAK", milestone_id=mss.get(dd), stamped_at=kst_dt(sk_start + timedelta(days=dd), 9, 0)))
    db.commit()
    return events, sessions


def main(reset: bool = False) -> str:
    if reset:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()
    reference(db)
    old = list(db.scalars(select(User).where(User.is_demo.is_(True))))
    for u in old:
        db.delete(u)
    db.commit()
    rng0 = random.Random(20261229)
    now = datetime.now(KST)
    pw = hash_password(settings.demo_password)
    plan = STAGE_PLAN[:]
    rng0.shuffle(plan)
    total_e = total_s = 0
    e, s = make_user(db, 0, "MEDITATE", random.Random(7), now, pw, demo_login=True)  # 시연 계정
    total_e += e
    total_s += s
    for i, stage in enumerate(plan, start=1):
        e, s = make_user(db, i, stage, random.Random(1000 + i), now, pw)
        total_e += e
        total_s += s
    msg = f"가상 사용자 {len(plan)}명 + 시연 계정 1개 · 흡연 기록 {total_e}건 · 명상 {total_s}회 (기준일 {today_kst()})"
    print(msg)
    print("시연 계정: demo@example.com / 가상 계정: v01@example.com ~ v47@example.com (비밀번호: DEMO_PASSWORD)")
    db.close()
    return msg


if __name__ == "__main__":
    main(reset="--reset" in sys.argv)
