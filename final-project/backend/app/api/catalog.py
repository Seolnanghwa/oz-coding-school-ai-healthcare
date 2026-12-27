from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..common import now_utc, ok
from ..db import get_db
from ..models import CigaretteProduct, Companion, Purchase, ReceivedCigarette, SmokingEventCompanion, User
from ..security import current_user

router = APIRouter(tags=["샀음·받음·함께한 사람"])


class CompanionIn(BaseModel):
    nickname: str = Field(min_length=1, max_length=20)
    relation: str = "OTHER"


class PurchaseIn(BaseModel):
    client_id: str | None = Field(default=None, max_length=40)
    product_id: int
    price: int = Field(ge=0)
    quantity: int = Field(default=1, ge=1, le=20)
    purchased_at: datetime | None = None
    mood: str | None = None
    mood_other: str | None = None


class ReceivedIn(BaseModel):
    client_id: str | None = Field(default=None, max_length=40)
    giver_companion_id: int | None = None
    giver_name: str | None = Field(default=None, max_length=20)
    place: str | None = None
    received_at: datetime | None = None
    mood: str | None = None
    mood_other: str | None = None
    purpose: str | None = None
    purpose_other: str | None = None


@router.get("/companions", summary="함께한 사람 목록 (FR-C08)")
def companions(u: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Companion).where(Companion.user_id == u.id, Companion.is_active.is_(True)).order_by(Companion.id)
    out = []
    for c in db.scalars(q):
        n = db.scalar(select(func.count()).select_from(SmokingEventCompanion).where(SmokingEventCompanion.companion_id == c.id))
        r = db.scalar(select(func.count()).select_from(ReceivedCigarette).where(ReceivedCigarette.giver_companion_id == c.id))
        out.append({"id": c.id, "nickname": c.nickname, "relation": c.relation, "count_total": n, "received_total": r})
    return ok({"items": out})


@router.post("/companions", status_code=201, summary="함께한 사람 등록")
def add_companion(body: CompanionIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    c = Companion(user_id=u.id, nickname=body.nickname, relation=body.relation)
    db.add(c)
    db.commit()
    return ok({"id": c.id, "nickname": c.nickname})


@router.get("/products/search", summary="제품 검색 (FR-104)")
def products(q: str = "", db: Session = Depends(get_db), _: User = Depends(current_user)):
    stmt = select(CigaretteProduct)
    if q:
        stmt = stmt.where((CigaretteProduct.brand.contains(q)) | (CigaretteProduct.name.contains(q)))
    return ok({"items": [{"id": p.id, "brand": p.brand, "name": p.name, "product_type": p.product_type, "standard_price": p.standard_price}
                         for p in db.scalars(stmt.limit(30))]})


@router.post("/purchases", status_code=201, summary="샀음 기록 (FR-104)")
def purchase(body: PurchaseIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.client_id and (old := db.scalar(select(Purchase).where(Purchase.client_id == body.client_id))):
        return ok({"purchase_id": old.id, "duplicate": True})
    if not db.get(CigaretteProduct, body.product_id):
        raise HTTPException(404, detail={"code": "PRODUCT_NOT_FOUND", "message": "제품을 찾을 수 없어요"})
    p = Purchase(user_id=u.id, product_id=body.product_id, price=body.price, quantity=body.quantity, input_method="PHOTO",
                 purchased_at=body.purchased_at or now_utc(), mood=body.mood, mood_other=body.mood_other, client_id=body.client_id)
    db.add(p)
    db.commit()
    return ok({"purchase_id": p.id})


@router.post("/received", status_code=201, summary="받음 기록 (FR-105)")
def received(body: ReceivedIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.client_id and (old := db.scalar(select(ReceivedCigarette).where(ReceivedCigarette.client_id == body.client_id))):
        return ok({"received_id": old.id, "duplicate": True})
    r = ReceivedCigarette(user_id=u.id, received_at=body.received_at or now_utc(), **body.model_dump(exclude={"received_at"}))
    db.add(r)
    db.flush()
    total = db.scalar(select(func.count()).select_from(ReceivedCigarette).where(
        ReceivedCigarette.user_id == u.id,
        (ReceivedCigarette.giver_companion_id == body.giver_companion_id) if body.giver_companion_id else (ReceivedCigarette.giver_name == body.giver_name)))
    db.commit()
    return ok({"received_id": r.id, "giver_total": total})
