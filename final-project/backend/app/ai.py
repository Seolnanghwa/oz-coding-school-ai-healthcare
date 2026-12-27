"""AI 1주 돌아보기 한마디 — Claude Haiku.

- 보내는 것: 지난 1주 기록 숫자와 단계뿐(이름·이메일·장소·함께한 사람 이름은 보내지 않음).
- 받는 것: 도구 사용(tool use)으로 정해 둔 JSON {comment, suggestion}.
- 사용자마다 하루 1번만 만들어 reports 표에 저장(가이드 '비용 팁').
- 키가 없거나 호출이 실패하면 규칙으로 만든 문장으로 대신한다(화면이 멈추지 않게).
"""
import json
import logging

from .config import settings

log = logging.getLogger("ai")

SYSTEM = """너는 금연 보조 앱 '숨 한모금'의 돌아보기 도우미다.
- 사용자를 다그치거나 부끄럽게 하지 않는다. 피운 것도 기록했다는 점을 인정한다.
- 의학적 진단·치료 효과·수치 약속을 말하지 않는다.
- 숫자는 받은 값만 쓴다. 지어내지 않는다.
- 제안은 앱 안에서 바로 할 수 있는 것 하나만: 깊은 심호흡 3번, 3분 더 이어가기, 내 기본 명상, 넣어 두기, 미리 숨 고르기 알림, 금연 도전 체크.
- 한국어, 존댓말, comment는 2문장 이내, suggestion은 1문장."""

TOOL = {
    "name": "save_review",
    "description": "1주 돌아보기 한마디를 저장한다",
    "input_schema": {
        "type": "object",
        "properties": {
            "comment": {"type": "string", "description": "지난 1주를 돌아보는 따뜻한 한두 문장"},
            "suggestion": {"type": "string", "description": "이번 주에 해 볼 것 한 가지"},
        },
        "required": ["comment", "suggestion"],
    },
}


def rule_review(w: dict, stage_label: str) -> dict:
    sm, kept = w["smoked"], w["kept"]
    if kept["now"] > kept["prev"]:
        c = f"지난주보다 넣어 둔 개비가 {kept['now'] - kept['prev']}개 늘었어요. 멈추는 연습이 자리 잡고 있어요."
    elif sm["now"] < sm["prev"]:
        c = f"지난주보다 피운 개비가 {sm['prev'] - sm['now']}개 줄었어요. 기록을 이어 온 힘이에요."
    else:
        c = "이번 주도 빠짐없이 기록했어요. 기록이 쌓여야 나에게 맞는 방법이 보여요."
    hours = w.get("top_hours") or []
    s = (f"자주 피운 {hours[0]}시 15분 전에 '미리 숨 고르기' 알림을 켜 보세요." if hours
         else "담배를 꺼내면 먼저 깊은 심호흡 3번부터 해 보세요.")
    return {"comment": c, "suggestion": s, "source": "rule", "stage": stage_label}


def ai_review(w: dict, stage_label: str) -> dict:
    if not settings.anthropic_api_key:
        return rule_review(w, stage_label)
    payload = {"단계": stage_label, "피운 개비(이번 주/지난주)": [w["smoked"]["now"], w["smoked"]["prev"]],
               "넣어 둔 개비": [w["kept"]["now"], w["kept"]["prev"]], "3분 더 이어간 횟수": [w["extend_count"]["now"], w["extend_count"]["prev"]],
               "명상 분": [w["meditation_min"]["now"], w["meditation_min"]["prev"]], "꽁초 남긴 비율 평균": w.get("butt_left_avg"),
               "자주 피운 시각": w.get("top_hours")}
    try:
        import anthropic
        client = anthropic.Anthropic(api_key=settings.anthropic_api_key, timeout=15.0)
        resp = client.messages.create(
            model=settings.anthropic_model, max_tokens=300, system=SYSTEM, tools=[TOOL],
            tool_choice={"type": "tool", "name": "save_review"},
            messages=[{"role": "user", "content": "지난 1주 기록입니다.\n" + json.dumps(payload, ensure_ascii=False)}],
        )
        block = next(b for b in resp.content if b.type == "tool_use")
        out = dict(block.input)
        log.info("ai_review usage in=%s out=%s", resp.usage.input_tokens, resp.usage.output_tokens)
        return {"comment": out["comment"][:200], "suggestion": out["suggestion"][:120], "source": "ai", "stage": stage_label,
                "usage": {"input_tokens": resp.usage.input_tokens, "output_tokens": resp.usage.output_tokens}}
    except Exception as e:  # noqa: BLE001
        log.warning("ai_review fallback: %s", e)
        return rule_review(w, stage_label)
