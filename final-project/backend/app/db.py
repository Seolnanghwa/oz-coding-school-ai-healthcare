from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import settings

# Neon 의 pooler(-pooler) 주소도 쓸 수 있도록 서버 쪽 prepared statement 를 끈다
_connect_args = {"prepare_threshold": None} if settings.sqlalchemy_url.startswith("postgresql+psycopg") else {}
engine = create_engine(settings.sqlalchemy_url, pool_pre_ping=True, pool_recycle=300, connect_args=_connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def db_ok() -> bool:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
