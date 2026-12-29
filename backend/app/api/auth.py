from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..common import ok
from ..db import get_db
from ..models import User, UserIdentity, UserSettings
from ..security import create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["공통·인증"])


class SignupIn(BaseModel):
    email: str = Field(min_length=5, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=72)
    nickname: str = Field(min_length=1, max_length=50)
    birth_year: int = Field(ge=1900, le=2100)


class LoginIn(BaseModel):
    email: str
    password: str


def _auth_payload(u: User, is_new: bool = False):
    return {"access_token": create_token(u.id), "token_type": "bearer", "user_id": u.id, "nickname": u.nickname, "is_new": is_new}


@router.post("/signup", status_code=201, summary="이메일 가입 (FR-C01)")
def signup(body: SignupIn, db: Session = Depends(get_db)):
    if date.today().year - body.birth_year < 19:
        raise HTTPException(403, detail={"code": "AGE_RESTRICTED", "message": "만 19세 이상만 가입할 수 있어요"})
    email = body.email.strip().lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, detail={"code": "EMAIL_EXISTS", "message": "이미 가입된 이메일이에요"})
    u = User(email=email, password_hash=hash_password(body.password), nickname=body.nickname.strip(), birth_year=body.birth_year)
    db.add(u)
    db.flush()
    db.add(UserSettings(user_id=u.id))
    db.add(UserIdentity(user_id=u.id, provider="EMAIL", provider_uid=email))
    db.commit()
    return ok(_auth_payload(u, is_new=True))


@router.post("/login", summary="이메일 로그인 (FR-C01)")
def login(body: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == body.email.strip().lower()))
    if not u or not verify_password(body.password, u.password_hash):
        raise HTTPException(401, detail={"code": "UNAUTHORIZED", "message": "이메일 또는 비밀번호가 맞지 않아요"})
    return ok(_auth_payload(u))


@router.post("/logout", status_code=204, summary="로그아웃 (FR-C09)")
def logout(_: User = Depends(current_user)):
    return None
