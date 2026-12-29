import hashlib

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..common import ok
from ..db import get_db
from ..models import CigaretteProduct, OcrScan, SmokingEvent, User
from ..ocr import clova_ocr, mask_pii, match_product, structure
from ..security import current_user

router = APIRouter(prefix="/ocr", tags=["사진 기록"])
MAX_BYTES = 6 * 1024 * 1024


@router.post("/scan", summary="담뱃갑·영수증 사진 → 브랜드·가격 (CLOVA OCR + Claude)")
async def scan(file: UploadFile = File(...), kind: str = Form("PACK"), smoking_event_id: int | None = Form(None),
               u: User = Depends(current_user), db: Session = Depends(get_db)):
    data = await file.read()
    if not data:
        raise HTTPException(400, detail={"code": "VALIDATION_ERROR", "message": "사진이 비어 있어요"})
    if len(data) > MAX_BYTES:
        raise HTTPException(413, detail={"code": "TOO_LARGE", "message": "사진이 너무 커요 (6MB 이하)"})
    ext = (file.filename or "img.jpg").rsplit(".", 1)[-1].lower()
    ext = {"jpeg": "jpg", "heic": "jpg"}.get(ext, ext) if ext in ("jpg", "jpeg", "png", "heic") else "jpg"
    sha = hashlib.sha256(data).hexdigest()
    products = [{"id": p.id, "brand": p.brand, "name": p.name, "standard_price": p.standard_price} for p in db.scalars(select(CigaretteProduct))]

    old = db.scalar(select(OcrScan).where(OcrScan.user_id == u.id, OcrScan.image_sha256 == sha))
    if old and "ocr_error" in (old.result_json or {}):  # 실패한 결과는 다시 시도
        db.delete(old)
        db.flush()
        old = None
    if old:  # 같은 사진은 다시 부르지 않음
        res, text = old.result_json, old.text_masked or ""
    else:
        try:
            text = mask_pii(clova_ocr(data, ext))
        except Exception as e:  # noqa: BLE001
            text = ""
            ocr_err = str(e)
        else:
            ocr_err = None
        res = structure(text, products)
        if ocr_err:
            res["ocr_error"] = "글자를 읽지 못했어요" if "키 없음" not in ocr_err else "OCR 키가 아직 없어요"
    prod = match_product(res, products)
    scan_row = old or OcrScan(user_id=u.id, kind=kind, image_sha256=sha, text_masked=text[:4000], result_json=res)
    scan_row.product_id = prod["id"] if prod else None
    if smoking_event_id:
        ev = db.get(SmokingEvent, smoking_event_id)
        if ev and ev.user_id == u.id and prod:
            ev.product_id = prod["id"]
            scan_row.smoking_event_id = ev.id
    db.add(scan_row)
    db.commit()
    return ok({"scan_id": scan_row.id, "kind": kind, "matched": bool(prod), "product": prod,
               "brand": res.get("brand"), "name": res.get("name"),
               "price": res.get("price") or (prod["standard_price"] if prod else 0), "quantity": res.get("quantity") or 1,
               "message": res.get("ocr_error") or (f"{prod['brand']} {prod['name']}" if prod else "제품을 찾지 못했어요. 목록에서 골라 주세요")})
