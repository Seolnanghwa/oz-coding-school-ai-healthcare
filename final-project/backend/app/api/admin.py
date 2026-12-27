"""관리자: 가상 데이터 다시 만들기(시연 당일 날짜에 맞추기). ADMIN_KEY 가 없으면 꺼져 있다."""
import threading

from fastapi import APIRouter, Header, HTTPException

from ..common import ok
from ..config import settings

router = APIRouter(prefix="/admin", tags=["관리자"], include_in_schema=False)
_state = {"running": False, "last": None}


def run_seed():
    from ..seed import main as seed_main
    _state["running"] = True
    try:
        _state["last"] = seed_main()
    except Exception as e:  # noqa: BLE001
        _state["last"] = f"실패: {e}"
    finally:
        _state["running"] = False


@router.post("/seed")
def reseed(x_admin_key: str = Header(default="")):
    if not settings.admin_key or x_admin_key != settings.admin_key:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "관리자 키가 맞지 않아요"})
    if _state["running"]:
        return ok({"status": "running"})
    threading.Thread(target=run_seed, daemon=True).start()
    return ok({"status": "started"})


@router.get("/seed")
def seed_status(x_admin_key: str = Header(default="")):
    if not settings.admin_key or x_admin_key != settings.admin_key:
        raise HTTPException(403, detail={"code": "FORBIDDEN", "message": "관리자 키가 맞지 않아요"})
    return ok(_state)
