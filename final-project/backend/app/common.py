"""공통 도우미: 응답 모양, 한국 시간, 단계 이름."""
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

KST = ZoneInfo("Asia/Seoul")


def ok(data=None):
    return {"success": True, "data": data}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def aware(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def kst(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(KST)


def today_kst() -> date:
    return datetime.now(KST).date()


def kst_day_range(d: date) -> tuple[datetime, datetime]:
    start = datetime(d.year, d.month, d.day, tzinfo=KST)
    return start, start + timedelta(days=1)


STAGE_LABEL = {"RECORD": "Ⅰ 기록", "DELAY": "Ⅱ 지연", "MEDITATE": "Ⅲ 명상 대체", "QUIT": "Ⅳ 금연 도전"}
STAGE_ORDER = ["RECORD", "DELAY", "MEDITATE", "QUIT"]

STEPS = [
    (1, "RECORD", "사거나 건네받으면 사진과 함께 기록"),
    (2, "RECORD", "그때 기분·분위기 기록"),
    (3, "RECORD", "담뱃갑과 한 개비를 촬영하고 피움"),
    (4, "RECORD", "다 피운 뒤 꽁초 촬영"),
    (5, "DELAY", "꺼낼 때 심호흡 3번"),
    (6, "DELAY", "3분 더 이어가기"),
    (7, "DELAY", "기다린 뒤 피움"),
    (8, "DELAY", "기다린 뒤 피우지 않고 다시 넣음"),
    (9, "DELAY", "꽁초 남은 길이 자동 판정"),
    (10, "MEDITATE", "3분 더 → 내 기본 명상 → 피움"),
    (11, "MEDITATE", "명상 뒤 마음 기록"),
    (12, "MEDITATE", "명상 뒤 넣어 둠"),
    (13, "MEDITATE", "명상 뒤 피움"),
    (14, "MEDITATE", "흡연 간격 추이 확인"),
    (15, "QUIT", "금연 도전 시작"),
    (16, "QUIT", "다시 피우면 연속 일수만 새로 시작"),
    (17, "QUIT", "자주 피우는 때 미리 숨 고르기"),
    (18, "QUIT", "고비 날마다 도장"),
]

STREAK_DAYS = [1, 3, 7, 10, 14, 21, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 180, 210]

MOOD_LABEL = {
    "STUFFY": "답답해서", "BORED": "심심해서", "ANXIOUS": "불안해서", "STRESS": "스트레스", "HABIT": "습관처럼",
    "GOOD_MOOD": "기분 좋아서", "OTHER": "기타", "RELAXED": "편안함", "AWKWARD": "어색함", "TIRED": "피곤함", "EXCITED": "들뜸",
}
RATIO_LABEL = {"ONE_THIRD": "1/3", "TWO_THIRDS": "2/3", "FULL": "다 피움"}


# 기본 배경음악: (장르, 제목, 길이 초). 음원은 웹 앱의 /bgm/<파일>.mp3 (반복 재생용으로 끝과 처음이 이어지게 만듦)
BGM = [("CLASSIC", "고요한 현악", 150), ("CLASSIC", "현악 아다지오", 150), ("CLASSIC", "새벽 현악과 하프", 150),
       ("PIANO", "잔잔한 피아노", 150), ("PIANO", "빗방울 피아노", 150), ("PIANO", "저녁 피아노", 150),
       ("NATURE", "숲속 바람", 150), ("NATURE", "빗소리", 150), ("NATURE", "잔잔한 파도", 150),
       ("AMBIENT", "깊은 숨", 180), ("AMBIENT", "싱잉볼과 숨결", 180), ("AMBIENT", "별빛 드론", 150),
       ("MODERN", "느린 신스", 150), ("MODERN", "물결 아르페지오", 150), ("MODERN", "로파이 저녁", 150)]
_BGM_FILE = {t: f"{g.lower()}_{i % 3 + 1}" for i, (g, t, _) in enumerate(BGM)}


def bgm_url(title: str | None) -> str | None:
    """기본 곡이면 음원 주소(웹 앱 기준 경로), 사용자가 올린 곡 등 파일이 없으면 None"""
    return f"/bgm/{_BGM_FILE[title]}.mp3" if title in _BGM_FILE else None
