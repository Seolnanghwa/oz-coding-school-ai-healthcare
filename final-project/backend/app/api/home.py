from datetime import timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..common import STAGE_LABEL, aware, kst, now_utc, ok
from ..db import get_db
from ..models import User, UserSettings
from ..security import current_user
from ..stats import last_smoked_at, stage_progress, stamp_total, summary

router = APIRouter(tags=["홈"])


@router.get("/home", summary="홈 요약 (FR-101)")
def home(u: User = Depends(current_user), db: Session = Depends(get_db)):
    st = db.scalar(select(UserSettings).where(UserSettings.user_id == u.id))
    today = summary(db, u.id, "TODAY")
    last = last_smoked_at(db, u.id)
    now = now_utc()
    gap = int((now - aware(last)).total_seconds() // 60) if last else None
    # 어제 같은 시각에는 마지막 흡연 뒤 몇 분째였는지 → 오늘과 비교
    y = now - timedelta(days=1)
    ylast = last_smoked_at(db, u.id, before=y)
    ygap = int((y - aware(ylast)).total_seconds() // 60) if ylast else None
    p = stage_progress(db, u.id)
    return ok({
        "nickname": u.nickname, "today_date": kst(now_utc()).date().isoformat(),
        "stage": p["stage"], "stage_label": STAGE_LABEL[p["stage"]], "step": p["step"],
        "minutes_since_last_smoke": gap,
        "vs_yesterday_min": (gap - ygap) if gap is not None and ygap is not None else None,
        "today": {"smoked": today["cigarettes"]["smoked"], "kept": today["cigarettes"]["kept"], "stubbed": today["practice"]["stubbed"],
                  "meditation_count": today["practice"]["meditation_count"], "taken_out": today["cigarettes"]["taken_out"]},
        "stamps_total": stamp_total(db, u.id),
        "default_meditation": {"mode": st.meditation_mode if st else "BREATHING", "duration_sec": st.default_duration_sec if st else 300},
    })
