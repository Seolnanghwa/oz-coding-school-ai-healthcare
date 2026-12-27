from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (표 등록)
from .api import admin, auth, catalog, flow, health, home, me, meditation, ocr, records, stage
from .config import settings
from .db import Base, engine

@asynccontextmanager
async def lifespan(_: FastAPI):
    # 표 30개를 만든다(없을 때만). 가상 데이터는 SEED_ON_START=1 이면 자동으로 넣는다
    Base.metadata.create_all(bind=engine)
    if settings.seed_on_start:
        from sqlalchemy import select

        from .db import SessionLocal
        from .models import User
        with SessionLocal() as db:
            has_demo = db.scalar(select(User.id).where(User.is_demo.is_(True)).limit(1))
        if not has_demo:
            import threading

            from .api.admin import run_seed
            threading.Thread(target=run_seed, daemon=True).start()
    yield


app = FastAPI(
    lifespan=lifespan,
    title=settings.app_name,
    description="숨한모금_금연 명상 뇌과학 — 제출용 v1.3 API. 명세: docs/03 API 명세서 제출용 v1.3.xlsx",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (health, auth, me, home, flow, meditation, records, stage, catalog, ocr, admin):
    app.include_router(r.router, prefix="/api/v1")


@app.exception_handler(HTTPException)
async def http_error(_: Request, exc: HTTPException):
    d = exc.detail if isinstance(exc.detail, dict) else {"code": "ERROR", "message": str(exc.detail)}
    return JSONResponse(status_code=exc.status_code, content={"success": False, "error": d})


@app.exception_handler(RequestValidationError)
async def validation_error(_: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"success": False, "error": {"code": "VALIDATION_ERROR", "message": "입력값을 확인해 주세요",
                                                                             "fields": [".".join(map(str, e["loc"][1:])) for e in exc.errors()]}})


@app.get("/", include_in_schema=False)
def root():
    return {"app": settings.app_name, "docs": "/docs", "health": "/api/v1/health"}
