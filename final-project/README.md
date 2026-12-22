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

## 배포

| 대상 | 서비스 | 설정 |
|---|---|---|
| DB | Neon (PostgreSQL) | 연결 주소를 서버의 `DATABASE_URL` 에 넣음 |
| 서버 | Render | 저장소 루트의 `render.yaml` (Blueprint). 환경 변수 `DATABASE_URL`, `CORS_ORIGINS` |
| 앱 웹 | Vercel | Root Directory `final-project/app`, 환경 변수 `EXPO_PUBLIC_API_URL` = 서버 주소 |

## 보안 원칙

- API 키·비밀번호·DB 주소는 `.env` 또는 배포 서비스의 환경 변수에만 둡니다. `.env` 는 저장소에 올리지 않습니다.
- 앱(`EXPO_PUBLIC_*`)에는 공개해도 되는 값(서버 주소)만 넣습니다.

## 진행 단계

1. 뼈대 배포 — 앱 → 서버 → DB 연결 확인 ✅ (현재)
2. 이메일 가입·로그인, 약관, 첫 설정
3. 가운데 숨 한모금 흐름 (심호흡 3번 → 3분 더 → 명상 → 도장)
4. 명상 탭 4종
5. 흡연 기록 탭
6. 촬영 흐름 (담뱃갑 · 한 개비 · 꽁초)
7. 소셜 로그인 (카카오 · Google)
