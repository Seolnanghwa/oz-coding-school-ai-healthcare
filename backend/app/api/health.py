from datetime import datetime, timezone

from fastapi import APIRouter

from ..config import settings
from ..db import db_ok

router = APIRouter(tags=["공통"])


@router.get("/health", summary="서버·DB 연결 확인")
def health():
    return {
        "success": True,
        "data": {
            "app": settings.app_name,
            "server": "ok",
            "db": "ok" if db_ok() else "error",
            "time": datetime.now(timezone.utc).isoformat(),
        },
    }
