# 숨 한모금 — 금연 명상 뇌과학

오즈코딩스쿨 AI 헬스케어 7기 파이널 프로젝트 · 박종부 (개인 프로젝트)

담배를 꺼내는 순간을 깊은 호흡과 명상으로 바꾸는 금연 보조 웹앱

| 바로 가기 | 주소 |
|---|---|
| 웹앱 | https://sum-hanmogeum.vercel.app |
| 서버 API 문서 | https://sum-hanmogeum-api.onrender.com/docs |
| 시연 계정 | demo@example.com / sum1234! |

| 폴더 | 내용 |
|---|---|
| `app/` | Expo 앱 (웹 · iOS · Android 하나의 코드) — 배포는 웹 |
| `backend/` | FastAPI 서버 (Python) · PostgreSQL |
| `docs/` | 01 요구사항 정의서 · 02 ERD · 03 API 명세서 · 04 와이어프레임 (제출용 v1.4) |
| `deploy/` | (대안) EC2 Docker Compose 배포 구성 |
| `발표자료/` | 결과보고서(PPT) · 시연 영상(7분 41초) · 제출 링크 PDF |

개발 기록(커밋 이력)은 원래 저장소 [Seolnanghwa/oz-coding-school-ai-healthcare](https://github.com/Seolnanghwa/oz-coding-school-ai-healthcare/tree/final-project) 의 `final-project` 폴더에 있습니다. 배포 중인 웹 · 서버는 그 저장소에 연결되어 있어, 배포 설정의 경로가 `final-project/app` 처럼 적혀 있습니다.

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

## 사진 기록 — CLOVA OCR + Claude

- `POST /api/v1/ocr/scan` (사진 파일, kind=PACK|RECEIPT) → 담뱃갑·영수증 글자를 CLOVA OCR로 읽고, Claude Haiku가 도구 사용(tool use)으로 브랜드·제품·가격·개수 JSON으로 정리 → 제품 목록과 맞춰 기록 칸을 채운다.
- 흐름 화면의 담뱃갑 촬영은 그 흡연 기록에 제품을 붙이고, '담배를 샀어요' 화면은 브랜드·가격을 채운다.
- 전화번호·카드번호 등은 지운 뒤 보낸다. 같은 사진은 다시 부르지 않도록 결과를 `ocr_scans` 표에 저장한다.
- 키는 서버 환경 변수(`CLOVA_OCR_URL`, `CLOVA_OCR_SECRET`, `ANTHROPIC_API_KEY`)에만. 키가 없으면 목록에서 직접 고른다.

## 배포

| 대상 | 서비스 | 설정 |
|---|---|---|
| DB | Neon (PostgreSQL, 싱가포르) | 연결 주소를 Render 의 `DATABASE_URL` 에 직접 넣음 |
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

촬영: 담뱃갑 · 영수증은 사진 → 글자 읽기 → 기록까지 연결. 한 개비 · 꽁초 사진은 찍기만 하고 저장·길이 판정은 다음 단계.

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
