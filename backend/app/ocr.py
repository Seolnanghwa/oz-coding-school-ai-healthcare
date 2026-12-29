"""사진 기록: 담뱃갑·영수증 사진 → CLOVA OCR(글자 읽기) → Claude Haiku(브랜드·가격·개수로 정리).

가이드 3장 방식: OCR 은 글자만 뽑고, 정리는 Claude 의 도구 사용(tool use)으로 정해 둔 JSON 을 받는다.
- 개인정보(전화번호·카드번호 등)는 지운 뒤 보낸다.
- 키가 없거나 호출이 실패하면 규칙(제품 이름·가격 찾기)으로 대신한다.
"""
import base64
import json
import logging
import re
import time
import uuid

import httpx

from .config import settings

log = logging.getLogger("ocr")


def mask_pii(text: str) -> str:
    text = re.sub(r"\d{6}-?[1-4]\d{6}", "[주민번호]", text)
    text = re.sub(r"01[016789]-?\d{3,4}-?\d{4}", "[전화번호]", text)
    text = re.sub(r"\d{4}[- ]?\d{2,4}\*{0,6}[- ]?\*{0,4}\d{0,4}[- ]?\d{4}", "[카드번호]", text)
    text = re.sub(r"\d{3}-\d{2}-\d{5}", "[사업자번호]", text)
    return text


def clova_ocr(data: bytes, ext: str) -> str:
    if not (settings.clova_ocr_url and settings.clova_ocr_secret):
        raise RuntimeError("OCR 키 없음")
    body = {"version": "V2", "requestId": str(uuid.uuid4()), "timestamp": int(time.time() * 1000),
            "images": [{"format": ext, "name": "img", "data": base64.b64encode(data).decode()}]}
    r = httpx.post(settings.clova_ocr_url, headers={"X-OCR-SECRET": settings.clova_ocr_secret, "Content-Type": "application/json"},
                   content=json.dumps(body), timeout=30)
    r.raise_for_status()
    fields = r.json()["images"][0].get("fields", [])
    return " ".join(f["inferText"] for f in fields)


TOOL = {
    "name": "save_cigarette",
    "description": "담뱃갑 또는 담배 영수증 OCR 텍스트에서 담배 정보를 뽑아 저장한다",
    "input_schema": {
        "type": "object",
        "properties": {
            "brand": {"type": "string", "description": "담배 브랜드 (예: 에쎄, 레종, 말보로). 없으면 빈 문자열"},
            "name": {"type": "string", "description": "제품 이름 (예: 체인지, 블루). 없으면 빈 문자열"},
            "price": {"type": "integer", "description": "한 갑 가격(원). 없으면 0"},
            "quantity": {"type": "integer", "description": "갑 수. 없으면 1"},
        },
        "required": ["brand", "name", "price", "quantity"],
    },
}


def structure(text: str, products: list[dict]) -> dict:
    """OCR 텍스트 → {brand, name, price, quantity}. Claude 가 없으면 규칙으로."""
    if settings.anthropic_api_key and text.strip():
        try:
            import anthropic
            client = anthropic.Anthropic(api_key=settings.anthropic_api_key, timeout=20.0)
            catalog = ", ".join(f"{p['brand']} {p['name']}" for p in products)
            resp = client.messages.create(
                model=settings.anthropic_model, max_tokens=300,
                system=("담뱃갑·영수증 OCR 텍스트에서 담배 정보만 뽑는다. 텍스트에 없는 값은 추측하지 않는다. "
                        f"브랜드와 제품은 가능하면 이 목록의 이름으로 맞춘다: {catalog}"),
                tools=[TOOL], tool_choice={"type": "tool", "name": "save_cigarette"},
                messages=[{"role": "user", "content": text[:3000]}],
            )
            out = next(b for b in resp.content if b.type == "tool_use").input
            return {"brand": out.get("brand", ""), "name": out.get("name", ""), "price": int(out.get("price") or 0),
                    "quantity": int(out.get("quantity") or 1), "source": "claude"}
        except Exception as e:  # noqa: BLE001
            log.warning("structure fallback: %s", e)
    return rule_structure(text, products)


def rule_structure(text: str, products: list[dict]) -> dict:
    t = text.replace(" ", "")
    brand = name = ""
    for p in products:
        if p["brand"] in t:
            brand = p["brand"]
            if p["name"].replace(" ", "") in t:
                name = p["name"]
                break
    prices = [int(x.replace(",", "")) for x in re.findall(r"(\d{1,2},?\d{3})\s*원?", text)]
    prices = [x for x in prices if 3000 <= x <= 9000]
    return {"brand": brand, "name": name, "price": prices[0] if prices else 0, "quantity": 1, "source": "rule"}


def match_product(res: dict, products: list[dict]) -> dict | None:
    if not res.get("brand"):
        return None
    cands = [p for p in products if p["brand"] == res["brand"]]
    if res.get("name"):
        exact = [p for p in cands if p["name"] == res["name"] or res["name"] in p["name"]]
        if exact:
            return exact[0]
    return cands[0] if cands else None
