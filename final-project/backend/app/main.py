from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import health
from .config import settings
from .db import Base, engine

@asynccontextmanager
async def lifespan(_: FastAPI):
    # 뼈대 단계: 표가 생기면 여기서 만든다(이후 Alembic으로 교체 예정)
    Base.metadata.create_all(bind=engine)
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

app.include_router(health.router, prefix="/api/v1")


@app.get("/", include_in_schema=False)
def root():
    return {"app": settings.app_name, "docs": "/docs", "health": "/api/v1/health"}
