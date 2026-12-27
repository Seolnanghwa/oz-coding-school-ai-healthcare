# 숨 한모금 — 금연 명상 뇌과학

오즈코딩스쿨 파이널 프로젝트 (제출용 v1.3)

| 폴더 | 내용 |
|---|---|
| `docs/` | 01 요구사항 정의서 · 02 ERD · 03 API 명세서 · 04 와이어프레임 (제출용 v1.3) |
| `backend/` | FastAPI 서버 (Python) — `/docs` 에서 API 문서 확인 |
| `app/` | Expo 앱 (웹 · iOS · Android 하나의 코드) |

화면 시안(UX 캔버스): 숨한모금_금연 명상 뇌과학 제출용 UX 초안

## 로컬 실행

```bash
# 서버
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload            # http://localhost:8000/docs

# 앱 (다른 터미널)
cd app
npm install
cp .env.example .env
npx expo start --web                     # http://localhost:8081
```

## 시연 계정 (가상 데이터)

| 계정 | 내용 |
|---|---|
| demo@example.com / sum1234! | 시연 계정 · Ⅲ 명상 대체 단계 · 지난 30일 기록 |
| v01@example.com ~ v47@example.com / sum1234! | 가상 사용자 47명 (Ⅰ 15 · Ⅱ 14 · Ⅲ 12 · Ⅳ 6) |

- 서버가 처음 켜질 때 가상 사용자가 없으면 자동으로 만든다(`SEED_ON_START=1`). 오늘 날짜를 기준으로 지난 14~30일치.
- 시연 날 날짜를 맞추려면: `POST /api/v1/admin/seed` (헤더 `X-Admin-Key: <ADMIN_KEY>`) → 가상 계정만 지우고 다시 만든다.
- 로컬: `python -m app.seed` (가상 사용자만 새로) / `python -m app.seed --reset` (모든 표 새로)

## AI 기능 — 1주 돌아보기 한마디

- `GET /api/v1/records/ai-review` · 서버가 지난 1주 **숫자만**(피움·넣어 둠·3분 더·명상 분·자주 피운 시각) Claude Haiku에 보내 한마디 + 제안 한 가지를 받는다.
- 도구 사용(tool use)으로 정해 둔 JSON 형식으로 받고, 사용자마다 **하루 1번만** 만들어 `reports` 표에 저장(비용 절약).
- 키는 서버 환경 변수 `ANTHROPIC_API_KEY` 에만. 키가 없거나 호출이 실패하면 규칙으로 만든 문장으로 대신한다.
- 이름 · 이메일 · 장소 · 함께한 사람 이름은 보내지 않는다.

## 배포

| 대상 | 서비스 | 설정 |
|---|---|---|
| DB | Neon (PostgreSQL, 싱가포르) | 연결 주소를 서버의 `DATABASE_URL` 에 넣음 |
| 서버 | Render (싱가포르) | 저장소 루트의 `render.yaml` (Blueprint). 직접 넣을 값: `DATABASE_URL`, `CORS_ORIGINS`. `JWT_SECRET` · `ADMIN_KEY` 는 Render가 자동 생성 |
| 앱 웹 | Vercel | Root Directory `final-project/app`, 환경 변수 `EXPO_PUBLIC_API_URL` = 서버 주소 |
| (대안) EC2 | Docker Compose: Nginx + FastAPI + PostgreSQL | `deploy/README.md` (과정 가이드 6장과 같은 구성) |

## 화면 (앱)

| 탭 | 화면 |
|---|---|
| 로그인 · 가입 | 이메일 로그인, 시연 계정 버튼, 가입 + 약관 동의, 첫 설정(흡연 습관) |
| 홈 | 마지막 흡연 후 시간, 상황 카드 4장, 오늘 요약, 모은 도장 |
| ● 숨 한모금 | 피우고 싶으신가요 → 깊은 심호흡 3번 → 3분 더 → 명상 → 마음 → 피움/넣어 둠 → 꽁초 → 도장 |
| 흡연 기록 | 요약(기간 · 비교 · 날마다 그래프 · 자주 피운 때) · 기록(날짜별) · 자세히 |
| 명상 | 내 기본 명상, 네 가지 명상, 호흡 길이(단계별 잠금), 지난 명상 |
| 나 | 나의 단계(①~⑱, 단계 올리기), 금연 도전(연속 일수 · 도장), 로그아웃 |

촬영(담뱃갑 · 한 개비 · 꽁초)은 화면 흐름만 있고 카메라 연결은 다음 단계.

## 보안 원칙

- API 키·비밀번호·DB 주소는 `.env` 또는 배포 서비스의 환경 변수에만 둡니다. `.env` 는 저장소에 올리지 않습니다.
- 앱(`EXPO_PUBLIC_*`)에는 공개해도 되는 값(서버 주소)만 넣습니다.

## 진행 단계

1. 뼈대 배포 — 앱 → 서버 → DB 연결 확인 ✅
2. 이메일 가입·로그인, 약관, 첫 설정 ✅
3. 가운데 숨 한모금 흐름 (심호흡 3번 → 3분 더 → 명상 → 도장) ✅
4. 명상 탭 (호흡 원 · 호흡 길이 잠금) ✅ — 주파수 소리 · 세부 기법은 다음 단계
5. 흡연 기록 탭 · 단계 · 금연 도전 · 가상 데이터 47명 ✅
6. 촬영 흐름 (담뱃갑 · 한 개비 · 꽁초)
7. 소셜 로그인 (카카오 · Google)
