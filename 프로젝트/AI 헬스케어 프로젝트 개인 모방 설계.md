# AI 헬스케어 프로젝트 개인 모방 설계

X-Ray 이미지로 폐렴 여부를 예측하는 백오피스 웹 서비스입니다. 사내 의료진, 연구진, 개발진이 환자와 진료기록을 관리하고, 진료기록에 올린 흉부 X-Ray로 AI 예측을 수행합니다.

| 항목 | 내용 |
|---|---|
| 백엔드 | FastAPI, SQLAlchemy 2.0 (비동기, `asyncmy`), Pydantic |
| DB | MySQL 8.0 (Docker), alembic 마이그레이션 |
| 프론트엔드 | 과정 템플릿의 `static/` (HTML, JS) |
| AI 모델 | PyTorch 이미지 분류 모델 (정상 / 폐렴) |
| 패키지 관리 | uv |

## 목차

1. [팀 규칙](#1-팀-규칙)
2. [Git 브랜치 전략](#2-git-브랜치-전략)
3. [실습 API (회원 관리 5종)](#3-실습-api-회원-관리-5종)
4. [프로젝트 구조](#4-프로젝트-구조)
5. [DB 모델과 마이그레이션](#5-db-모델과-마이그레이션)
6. [API 공통 설계](#6-api-공통-설계)
7. [User API](#7-user-api)
8. [환자·진료기록 API](#8-환자진료기록-api)
9. [AI 폐렴 예측 API](#9-ai-폐렴-예측-api)
10. [프론트 연결과 앱 실행 화면](#10-프론트-연결과-앱-실행-화면)
11. [Docker](#11-docker)
12. [동시성 문제와 Redis](#12-동시성-문제와-redis)
13. [AWS 배포](#13-aws-배포)
14. [응용: LLM 건강 위험도 예측 API](#14-응용-llm-건강-위험도-예측-api)
15. [요구사항과 다르게 결정한 부분](#15-요구사항과-다르게-결정한-부분)
16. [프로젝트 과정 총정리](#16-프로젝트-과정-총정리)

---

## 1. 팀 규칙

### 팀원

| 이름 | GitHub | 역할 |
|---|---|---|
| 설낭화 | [@Seolnanghwa](https://github.com/Seolnanghwa) | 설계, 백엔드 API, AI 모델 연결, 문서 |

### 프로젝트 체크리스트

- [x] Public Repository 생성
- [x] 팀원 GitHub 아이디를 Contributor로 등록 (Settings → Collaborators)
- [x] 과정 템플릿을 clone 받아 새 저장소의 `main` 브랜치에 push
- [x] 팀 규칙 작성

### 팀 규칙

1. 코어 타임: 오후 강의가 끝난 뒤 1시간 동안 그날 작업을 정리하고 커밋합니다.
2. 1일 1커밋: 작업 브랜치에서 하루 1커밋 이상 하고 원격 저장소에 push합니다. 작업이 끝나지 않아도 작은 단위로 자주 커밋합니다.
3. 존중하는 말투: 존댓말과 쿠션어를 쓰고, 호칭은 `OO님`으로 통일합니다.
4. 일정 공유: 결석, 조퇴, 외출처럼 작업에 영향을 주는 일정은 미리 공유합니다.
5. 막히면 공유: 30분 이상 해결이 안 되면 에러 메시지와 시도한 방법을 함께 적어 질문합니다.
6. 회의: 회의 중에는 마이크를 켜고 의견을 적극적으로 말합니다. 회의 내용은 `docs/meeting-notes/YYMMDD.md`로 남깁니다.
7. 메시지 확인: 호출받은 메시지는 이모지로 확인 표시를 남깁니다.

### 커밋 메시지 규칙

`타입: 내용` 형식으로 무엇을 했는지 한눈에 보이게 씁니다.

| 타입 | 의미 | 예시 |
|---|---|---|
| `feat` | 새 기능 추가 | `feat: 회원가입 API 추가` |
| `fix` | 버그 수정 | `fix: 로그인 실패 시 500 에러 수정` |
| `docs` | 문서 수정 | `docs: 환자 API 명세 추가` |
| `refactor` | 동작 변화 없는 코드 구조 개선 | `refactor: 토큰 발급 함수 분리` |
| `style` | 코드 포맷 수정 (들여쓰기, 띄어쓰기) | `style: import 순서 정리` |
| `chore` | 설정, 패키지 등 기타 작업 | `chore: .gitignore에 media 추가` |

> 결과가 달라졌으면 `fix`, 결과는 같고 코드만 정리했으면 `refactor` 또는 `style`을 씁니다. `style`은 CSS 디자인이 아니라 코드 포맷 수정입니다.

### Pull Request 규칙

- PR 제목은 커밋 메시지 규칙과 같은 형식으로 씁니다.
- 본문에는 무엇을, 왜, 어떻게 확인했는지 적고, Swagger 캡처가 있으면 첨부합니다.
- Assignee는 본인, Reviewer는 다른 팀원 1명 이상 지정합니다. 리뷰 요청은 24시간 안에 확인합니다.
- 관련 이슈가 있으면 본문에 `close #이슈번호`를 적어 merge할 때 이슈가 닫히게 합니다.
- merge가 끝난 작업 브랜치는 삭제합니다. `main`과 `develop`은 삭제하지 않습니다.
- 충돌이 나면 해당 코드를 작성한 사람과 함께 확인합니다. `git push --force`는 쓰지 않습니다.

### 코드·환경 규칙

- Python 버전과 패키지는 `uv`로 맞춥니다. 새 패키지는 `uv add 패키지명`으로 추가합니다.
- 코드 작성 순서는 **schemas → repositories → services → apis**입니다.
- import 순서는 표준 라이브러리 → 외부 라이브러리 → 프로젝트 모듈입니다.
- DB 모델을 바꾸면 alembic 마이그레이션 파일을 같이 커밋합니다.
- API 키, DB 비밀번호, JWT 비밀키는 `.env`에만 쓰고 커밋하지 않습니다. 필요한 항목은 `.env.example`에 공유합니다.
- 모델 가중치(`*.pt`, `*.pth`), 가상환경(`.venv`), 업로드 이미지(`media/`)는 `.gitignore`로 제외합니다.

### PR 올리기 전 체크리스트

- [ ] `uv run fastapi dev app/main.py`로 서버가 실행되는지 확인
- [ ] `/docs`(Swagger)에서 만든 API를 직접 호출해 확인
- [ ] 불필요한 `print`, 주석 처리된 코드 정리
- [ ] `git status`로 `.env`나 개인 파일이 섞이지 않았는지 확인

---

## 2. Git 브랜치 전략

### 브랜치 전략이 필요한 이유

여러 명이 한 저장소에서 동시에 작업하면 서로의 코드를 덮어쓰거나 충돌이 나기 쉽습니다. 브랜치 전략은 언제, 어디서 브랜치를 만들고, 어디로 병합할지를 미리 정해 두는 약속입니다.

### Git Flow

| 브랜치 | 역할 | 생성 위치 | 병합 대상 |
|---|---|---|---|
| `main` | 배포(출시)된 코드 | - | - |
| `develop` | 다음 출시를 위해 개발 중인 코드 | `main` | `release` |
| `feature/*` | 기능 하나 개발 | `develop` | `develop` |
| `release/*` | 출시 전 테스트, 버그 수정 | `develop` | `main`, `develop` |
| `hotfix/*` | 배포 후 긴급 버그 수정 | `main` | `main`, `develop` |

- 장점: 개발 코드와 배포 코드가 분리되어 안정적이고, 버전 관리와 되돌리기가 체계적입니다.
- 단점: 브랜치 종류와 절차가 많아 작은 팀이나 잦은 배포에는 부담이 됩니다.

### GitHub Flow

| 브랜치 | 역할 | 생성 위치 | 병합 대상 |
|---|---|---|---|
| `main` | 항상 배포 가능한 코드 | - | - |
| `feature/*` | 기능 개발, 버그 수정 등 모든 작업 | `main` | `main` |

- 장점: 구조가 단순해 배우기 쉽고, 빠르게 자주 배포할 수 있습니다.
- 단점: 검증 단계 없이 `main`에 바로 들어가서, 리뷰와 테스트가 부족하면 버그가 섞일 수 있습니다.

### 비교

| 구분 | Git Flow | GitHub Flow |
|---|---|---|
| 브랜치 수 | 많음 (5종) | 적음 (`main` + 작업 브랜치) |
| 기준 브랜치 | `develop` | `main` |
| 배포 방식 | `release`를 거쳐 단계적으로 | `main` 병합 즉시 |
| 적합한 상황 | 대규모, 정기 버전 출시 | 소규모, 잦은 배포 |

### 선택: 간소화한 Git Flow

| 브랜치 | 사용 방법 |
|---|---|
| `main` | 과제 제출용. 최종 결과물만 병합 |
| `develop` | 개발 기준 브랜치. 직접 push하지 않고 PR로만 병합 |
| `feature/기능명_YYMMDD` | 기능 개발 (예: `feature/user-signup_261214`) |
| `fix/버그명_YYMMDD` | 버그 수정 |
| `docs/내용_YYMMDD` | 문서 작업 (예: `docs/api-spec_261214`) |

- `main`을 제출용으로 깨끗하게 유지하고, 작업 중인 코드는 `develop`에서 먼저 모아 확인합니다.
- 프로젝트 기간이 짧고 실제 서비스를 출시하지 않으므로 `release`, `hotfix`는 쓰지 않습니다. 출시 준비는 `develop → main` PR로, 긴급 수정은 일반 `fix` 브랜치로 대신합니다.

```mermaid
gitGraph
   commit id: "템플릿"
   branch develop
   checkout develop
   commit id: "팀 규칙"
   branch feature/user-signup
   checkout feature/user-signup
   commit id: "feat: 회원가입 API"
   checkout develop
   merge feature/user-signup id: "PR 리뷰 후 병합"
   checkout main
   merge develop tag: "제출"
```

### 작업 순서

```bash
# 1. develop을 최신으로 받고 새 브랜치 만들기
git switch develop
git pull origin develop
git switch -c feature/기능명_YYMMDD

# 2. 작업 중 develop이 바뀌었으면 내 브랜치에 반영
git switch develop
git pull origin develop
git switch feature/기능명_YYMMDD
git merge develop

# 3. 커밋하지 않은 작업이 있을 때는 잠시 보관했다가 다시 꺼내기
git stash
git stash pop

# 4. push 후 develop으로 PR
git push origin feature/기능명_YYMMDD

# 5. merge 후 정리
git fetch --prune
git branch -d feature/기능명_YYMMDD
```

---

## 3. 실습 API (회원 관리 5종)

본 과제 전에 Git 브랜치 전략을 직접 써 보기 위한 실습입니다. DB 없이 메모리의 `user_list`로 회원 관리 API 5개를 만들고, 기능마다 브랜치를 나눠 PR로 합칩니다.

### 진행 순서

**1. 브랜치 전략 공부 문서 만들기**

1. `develop`에서 `docs/branch-strategy_YYMMDD` 브랜치를 만듭니다.
2. Git Flow와 GitHub Flow를 공부해 md 파일로 정리합니다 (2장 내용).
3. 커밋 후 `develop`으로 PR을 올려 리뷰를 받고 merge합니다.

**2. 실습 API를 브랜치로 나눠 개발하기**

1. 공통 뼈대를 먼저 만들어 merge합니다: `user_list`, 공통 검증 함수, `find_user`, 응답 스키마, 라우터 등록, 회원 목록 조회 API.
2. 뼈대가 merge된 `develop`을 받아서 나머지 API를 기능별 브랜치에서 하나씩 만듭니다.
   - `feature/practice-user-detail-delete_YYMMDD`: 회원 상세 조회, 회원 삭제
   - `feature/practice-user-create_YYMMDD`: 회원 생성
   - `feature/practice-user-update_YYMMDD`: 회원 정보 수정
3. 각 브랜치에서 서버를 켜고 Swagger(`/docs`)에서 API가 보이는지, 테스트가 맞게 동작하는지 확인합니다.
4. 기능별로 `develop`에 PR을 올리고, 리뷰 승인 후 merge합니다.
5. 5개가 모두 모이면 `develop → main` PR로 반영합니다.

| PR | 브랜치 → 대상 | 내용 |
|---|---|---|
| `feat: 실습 API 뼈대 및 회원 목록 조회 API 추가` | `feature/practice-api-base` → `develop` | 공통 뼈대, `GET /practice_api/users`, `main.py` 라우터 등록 |
| `feat: 회원 상세 조회 및 삭제 API 추가` | `feature/practice-user-detail-delete` → `develop` | `GET`, `DELETE /practice_api/users/{user_id}` |
| `feat: 회원 생성 API 추가` | `feature/practice-user-create` → `develop` | `POST /practice_api/users` |
| `feat: 회원 정보 수정 API 추가` | `feature/practice-user-update` → `develop` | `PATCH /practice_api/users/{user_id}` |
| `feat: Day02 회원 관리 API 5종 main 반영` | `develop` → `main` | 5개 API 최종 반영 |

> 뼈대를 먼저 merge하는 이유: 모든 API가 같은 파일(`practice_apis.py`)과 같은 검증 함수를 쓰기 때문에, 뼈대 없이 각자 시작하면 같은 코드를 따로 만들고 충돌이 납니다. 각 API 자리는 `# 회원 생성 - POST ""`처럼 주석으로 미리 비워 둡니다.

### API 목록

Base URL: `/practice_api/users`

| # | 기능 | Method | Endpoint | 요청 | 성공 | 실패 |
|---|---|---|---|---|---|---|
| 1 | 회원 목록 조회 | GET | `` | - | 200 회원 목록 | - |
| 2 | 회원 상세 조회 | GET | `/{user_id}` | 경로: `user_id` | 200 회원 정보 | 404 |
| 3 | 회원 생성 | POST | `` | 본문: name, age, email, password (모두 필수) | 201 생성된 회원 | 409, 422 |
| 4 | 회원 정보 수정 | PATCH | `/{user_id}` | 경로: `user_id`, 본문: age, email, password (보낸 것만 수정) | 200 수정된 회원 | 400, 404, 409, 422 |
| 5 | 회원 삭제 | DELETE | `/{user_id}` | 경로: `user_id` | 204 본문 없음 | 404 |

- 응답에는 `password`를 넣지 않습니다 (`UserResponse`: id, name, age, email).
- 수정은 일부 항목만 바꾸므로 `PUT`이 아니라 `PATCH`를 씁니다.

### 입력값 규칙

| 항목 | 규칙 | 위반 시 |
|---|---|---|
| name | 2~10자 | 422 |
| age | 14 이상 | 422 |
| email | 최대 30자, `아이디@도메인.최상위도메인` 형식, 중복 불가 | 422, 중복은 409 |
| password | 8~20자, 대문자 1개 이상, 특수문자 1개 이상 | 422 |
| 수정 본문 | 하나 이상 입력 | 400 `수정할 항목을 하나 이상 입력해주세요.` |

이메일 정규표현식 `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$` 읽는 법:

| 기호 | 뜻 |
|---|---|
| `[abc]` | a, b, c 중 한 글자 |
| `[a-z]+` | a부터 z까지 한 글자 이상 |
| `{2,}` | 앞의 것이 2개 이상 (`{2,4}`는 2~4개, `{3}`은 정확히 3개) |
| `^`, `$` | 문자열의 시작과 끝. 없으면 `안녕gildong@test.com하세요`처럼 중간에 섞여 있어도 통과 |
| `\.` | 점(.) 글자 그대로 |
| `r"..."` | 역슬래시를 글자 그대로 두라는 뜻 (raw string) |

### 상태 코드

| 코드 | 뜻 | 쓰는 곳 |
|---|---|---|
| 200 OK | 성공 | 조회, 수정 |
| 201 Created | 생성 성공 | 회원 생성 |
| 204 No Content | 성공, 돌려줄 본문 없음 | 회원 삭제 |
| 400 Bad Request | 요청 자체가 잘못됨 | 수정 본문이 비어 있음 |
| 404 Not Found | 대상이 없음 | 없는 `user_id` |
| 409 Conflict | 이미 있는 데이터와 충돌 | 이메일 중복 |
| 422 Unprocessable Content | 형식은 맞는데 값이 규칙을 어김 | 이름 길이, 나이, 이메일 형식, 비밀번호 규칙 |

### 코드 (`app/apis/practice_apis.py`)

```python
import re
from typing import Annotated

from fastapi import APIRouter, HTTPException, Response, status
from pydantic import AfterValidator, BaseModel, Field

practice_router = APIRouter(prefix="/practice_api/users", tags=["Practice"])

# 실습용 회원 목록 (DB 대신 메모리에 저장, 서버를 다시 켜면 처음 상태로 돌아감)
user_list = [
    {"id": 1, "name": "홍길동", "age": 24, "email": "gildong24@example.com", "password": "Password1234!!"},
    {"id": 2, "name": "장문복", "age": 21, "email": "moonluck12@example.com", "password": "Check1321!"},
    {"id": 3, "name": "임우진", "age": 31, "email": "limousine33@example.com", "password": "lwsPAssword12@"},
]


# ===== 공통 검증 =====

# 이메일 형식: 아이디@도메인.최상위도메인(2글자 이상)
EMAIL_PATTERN = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")


def validate_email(value: str) -> str:
    if not EMAIL_PATTERN.match(value):
        raise ValueError("올바른 이메일 형식이 아닙니다.")
    return value


def validate_password(value: str) -> str:
    if not 8 <= len(value) <= 20:
        raise ValueError("비밀번호는 8자 이상 20자 이하여야 합니다.")
    if not re.search(r"[A-Z]", value):
        raise ValueError("비밀번호에 대문자가 1개 이상 포함되어야 합니다.")
    if not re.search(r"[^a-zA-Z0-9]", value):
        raise ValueError("비밀번호에 특수문자가 1개 이상 포함되어야 합니다.")
    return value


# 생성·수정 요청에서 같이 쓰는 타입
NameType = Annotated[str, Field(min_length=2, max_length=10)]
AgeType = Annotated[int, Field(ge=14)]
EmailType = Annotated[str, Field(max_length=30), AfterValidator(validate_email)]
PasswordType = Annotated[str, AfterValidator(validate_password)]


def find_user(user_id: int) -> dict:
    user = next((user for user in user_list if user["id"] == user_id), None)
    if user is None:
        raise HTTPException(status_code=404, detail="회원을 찾을 수 없습니다.")
    return user


def check_email_duplicate(email: str, exclude_id: int | None = None) -> None:
    for user in user_list:
        if user["email"] == email and user["id"] != exclude_id:
            raise HTTPException(status_code=409, detail="이미 등록된 이메일입니다.")


# ===== 스키마 =====

class UserResponse(BaseModel):
    # 응답에는 password를 넣지 않음
    id: int
    name: str
    age: int
    email: str


class UserCreateRequest(BaseModel):
    # 모든 항목 필수
    name: NameType
    age: AgeType
    email: EmailType
    password: PasswordType


class UserUpdateRequest(BaseModel):
    # 바꾸고 싶은 항목만 보내도 되도록 모두 선택
    age: AgeType | None = None
    email: EmailType | None = None
    password: PasswordType | None = None


# ===== API =====

# 1. 회원 목록 조회
@practice_router.get("", status_code=status.HTTP_200_OK)
async def get_user_list() -> list[UserResponse]:
    return [UserResponse.model_validate(user) for user in user_list]


# 2. 회원 상세 조회
@practice_router.get("/{user_id}", status_code=status.HTTP_200_OK)
async def get_user(user_id: int) -> UserResponse:
    return UserResponse.model_validate(find_user(user_id))


# 3. 회원 생성
@practice_router.post("", status_code=status.HTTP_201_CREATED)
async def create_user(data: UserCreateRequest) -> UserResponse:
    check_email_duplicate(data.email)

    new_id = max((user["id"] for user in user_list), default=0) + 1
    new_user = {"id": new_id, **data.model_dump()}
    user_list.append(new_user)
    return UserResponse.model_validate(new_user)


# 4. 회원 정보 수정
@practice_router.patch("/{user_id}", status_code=status.HTTP_200_OK)
async def update_user(user_id: int, data: UserUpdateRequest) -> UserResponse:
    user = find_user(user_id)

    # 보낸 항목만 꺼내기
    update_data = data.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="수정할 항목을 하나 이상 입력해주세요.")

    if "email" in update_data:
        check_email_duplicate(update_data["email"], exclude_id=user_id)

    user.update(update_data)
    return UserResponse.model_validate(user)


# 5. 회원 삭제
@practice_router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: int) -> Response:
    user = find_user(user_id)
    user_list.remove(user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
```

- 검증 규칙은 `Annotated` 타입(`NameType`, `EmailType` 등)으로 한 번만 만들고 생성·수정 스키마가 함께 씁니다. 규칙을 바꿀 때 한 곳만 고치면 됩니다.
- `AfterValidator`의 함수가 `ValueError`를 내면 FastAPI가 자동으로 422 응답을 만듭니다.
- 수정은 `model_dump(exclude_none=True)`로 보낸 항목만 꺼내 `user.update()`로 반영합니다.
- 이메일을 수정할 때는 본인을 빼고 중복을 검사합니다 (`exclude_id`).

### 라우터 등록 (`app/main.py`)

```python
from app.apis.practice_apis import practice_router

app = FastAPI()

# 실습 API 라우터 등록 (아래 catch_all 라우트보다 먼저 등록해야 함)
app.include_router(practice_router)
```

- 템플릿의 `main.py` 맨 아래에는 모든 주소를 받아 `index.html`을 돌려주는 `catch_all`이 있습니다. 라우터를 그보다 뒤에 등록하면 `catch_all`이 먼저 잡아서 실습 API가 동작하지 않습니다.

### 확인 결과

`TestClient`로 각 API를 호출해 확인했습니다.

| 요청 | 결과 |
|---|---|
| `GET /practice_api/users` | 200, 회원 3명 (password 없음) |
| `GET /practice_api/users/99` | 404 `회원을 찾을 수 없습니다.` |
| `POST` 새 회원 | 201, id 4로 생성 |
| `POST` 같은 이메일로 한 번 더 | 409 `이미 등록된 이메일입니다.` |
| `POST` 대문자 없는 비밀번호 | 422 `비밀번호에 대문자가 1개 이상 포함되어야 합니다.` |
| `PATCH` 빈 본문 `{}` | 400 `수정할 항목을 하나 이상 입력해주세요.` |
| `PATCH` `{"age": 30}` | 200, 나이만 바뀜 |
| `PATCH` 다른 회원의 이메일로 | 409 |
| `DELETE /practice_api/users/2` | 204, 다시 삭제하면 404 |

### 진행하며 알게 된 점

- 저장소를 처음 만들면 기본 브랜치가 `main`이라, PR이 `main`으로 merge되는 실수가 생길 수 있습니다. Settings → General → Default branch를 `develop`으로 바꿔 둡니다.
- 브랜치 이름은 자세할수록 좋지만 너무 길면 `git switch`할 때 불편합니다. `feature/기능명_YYMMDD` 정도로 짧게 씁니다.
- PR 리뷰 제출 방식 세 가지

| 방식 | 뜻 | 언제 |
|---|---|---|
| Comment | 의견만 남기고 승인·거절은 하지 않음 | 궁금한 점이 있거나 확신이 없을 때 |
| Approve | merge해도 된다고 승인 | 코드를 확인했고 문제가 없을 때 |
| Request changes | 고쳐야 merge할 수 있음 | merge 전에 꼭 수정할 부분이 있을 때 |

---

## 4. 프로젝트 구조

### 전체 구조

```
ai-health-web
├── README.md
├── alembic/                 # DB 마이그레이션 (스키마 변경 이력)
│   ├── env.py
│   └── versions/
├── alembic.ini              # alembic 설정
├── app/
│   ├── core/                # 설정, DB 연결 등 공통 모듈
│   │   ├── config.py
│   │   └── db/
│   │       ├── databases.py # DB 엔진, 세션, Base
│   │       └── models.py    # 공통 컬럼 Mixin
│   ├── apis/                # 라우터 (엔드포인트)
│   ├── schemas/             # 요청·응답 형식 (Pydantic)
│   ├── services/            # 비즈니스 로직
│   ├── repositories/        # DB 조회·저장
│   ├── models/              # DB 테이블 (SQLAlchemy ORM)
│   ├── main.py              # FastAPI 앱 시작점
│   └── Dockerfile
├── static/                  # 프론트 파일 (HTML, JS, CSS)
├── media/                   # 업로드 파일 (X-Ray, 히트맵)
├── docker-compose.yml       # FastAPI + MySQL 컨테이너
├── .env                     # DB 접속 정보 (직접 생성, 커밋 금지)
├── pyproject.toml
└── uv.lock
```

템플릿은 역할별로 계층을 나누는 **레이어드 아키텍처**입니다. 요청은 `apis → services → repositories → models(DB)` 순서로 내려가고, 결과는 거꾸로 올라옵니다. 계층을 나누면 한 계층을 고쳐도 다른 계층에 영향이 적고, 여러 명이 같은 파일을 고칠 일이 줄어 충돌도 덜 납니다.

### 디렉터리별 역할

| 디렉터리 | 역할 | 작성할 내용 |
|---|---|---|
| `app/core/` | 프로젝트 전체가 쓰는 공통 모듈 | 환경 설정(`config.py`), DB 연결(`db/databases.py`), 공통 컬럼(`db/models.py`), 권한 확인(`dependencies.py`), 보안(`security.py`) |
| `app/models/` | DB 테이블과 1:1로 대응하는 SQLAlchemy 모델. 클래스 하나가 테이블 하나 | `users.py`, `patients.py`, `medical_records.py`, `xray_images.py`, `ai_analysis_results.py`, `enums.py`, `__init__.py` |
| `app/repositories/` | DB에 직접 접근하는 계층 | 모델로 조회·생성·수정·삭제하는 함수 (`select`, `add`, `commit`) |
| `app/schemas/` | API 요청·응답 형식을 정하는 Pydantic 모델 | `UserCreateRequest`, `UserResponse` 같은 클래스와 입력값 검증 규칙 |
| `app/services/` | 비즈니스 로직 | 이메일 중복 확인, 비밀번호 해싱, 이미지를 `media/`에 저장하고 경로를 DB에 기록하는 일. DB는 repository를 통해서만 접근 |
| `app/apis/` | 요청을 받는 라우터 | `APIRouter`, 엔드포인트(경로·메서드·상태 코드), service 호출 |

**models와 schemas의 차이**

| | models | schemas |
|---|---|---|
| 라이브러리 | SQLAlchemy | Pydantic |
| 대상 | DB 테이블 | API로 주고받는 데이터 |
| 예시 | `users` 테이블에는 `hashed_password` 컬럼이 있음 | 응답 스키마에는 비밀번호를 넣지 않음 |

같은 "회원"이라도 DB에 저장하는 모양과 API로 주고받는 모양이 달라서 둘을 나눕니다.

**services와 repositories를 나누는 이유**

- repository는 "DB에서 어떻게 꺼내고 넣는가"만 맡습니다.
- service는 "무엇을 해야 하는가"(규칙)를 맡습니다.
- DB를 다른 종류로 바꿔도 repository만 고치면 되고, service와 api는 그대로 쓸 수 있습니다.

### 파일별 역할

| 파일 | 역할 |
|---|---|
| `app/main.py` | FastAPI 앱 객체(`app`)를 만드는 시작점. 라우터 등록(`include_router`), `static`·`media` 폴더 연결, 헬스체크(`/healthcheck`), 프론트 페이지(`index.html`) 반환 |
| `app/core/config.py` | `pydantic-settings`의 `BaseSettings`로 환경 설정을 관리. `.env`를 읽어 값을 채우고, 없으면 기본값을 씀. 코드에 비밀번호를 직접 쓰지 않기 위함 |
| `pyproject.toml` | 프로젝트 이름, 파이썬 버전(3.13 이상), 필요한 패키지 목록. pip의 `requirements.txt` 역할 |
| `uv.lock` | 실제로 설치되는 패키지의 정확한 버전과 하위 의존성까지 기록. `uv sync`를 하면 모두 같은 버전이 설치되어 "내 컴퓨터에서는 되는데" 문제를 막음. 직접 고치지 않고 `uv add`로 패키지를 추가하면 자동 갱신 |

> `main.py` 맨 아래의 `catch_all`은 모든 경로를 받아 `index.html`을 돌려줍니다. API 라우터는 반드시 `catch_all`보다 위에서 등록해야 합니다.

### DB 연결 설정 (`app/core/db/databases.py`)

```python
DATABASE_PREFIX = "mysql+asyncmy://"
DATABASE_URI = f"{settings.DB_USER}:{settings.DB_PASSWORD}@{settings.DB_HOST}:{settings.DB_PORT}/{settings.DB_NAME}"
DATABASE_URL = f"{DATABASE_PREFIX}{DATABASE_URI}"

async_engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(bind=async_engine, autoflush=False, expire_on_commit=False)
Base = declarative_base()

async def async_get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as db:
        yield db
```

| 구성 요소 | 역할 |
|---|---|
| `DATABASE_URL` | DB 접속 주소. `mysql+asyncmy`는 MySQL을 비동기 드라이버(asyncmy)로 연결한다는 뜻. 접속 정보는 `config.py`(`.env`)에서 가져옴 |
| `async_engine` | DB와 실제로 연결을 맺고 관리하는 엔진. 비동기라서 DB 응답을 기다리는 동안 다른 요청을 처리할 수 있음 |
| `AsyncSessionLocal` | 세션(DB 작업 단위)을 만드는 공장. `expire_on_commit=False`는 commit 후에도 객체 값을 다시 조회하지 않고 쓸 수 있게 함 (비동기에서는 자동 재조회가 안 되기 때문) |
| `Base` | 모든 모델이 상속하는 부모 클래스. 모델 정보가 `Base.metadata`에 모이고, alembic이 이것을 보고 테이블을 만듦 |
| `async_get_db()` | 요청마다 세션을 열고, 요청이 끝나면 자동으로 닫음. 라우터에서 `Depends(async_get_db)`로 받아 씀 |

**`.env` 파일**: `.env.example`을 복사해서 만들고, `.gitignore`에 있어 커밋되지 않습니다. 없으면 기본값으로 접속을 시도해 연결이 실패합니다.

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=ozcoding
DB_PASSWORD=pw1234
DB_ROOT_PASSWORD=Password123@!
DB_NAME=ai_health
```

**공통 컬럼 Mixin (`app/core/db/models.py`)**: 여러 테이블에 반복되는 컬럼을 미리 만들어 두고 상속만 합니다.

| Mixin | 추가되는 컬럼 |
|---|---|
| `UUIDMixin` | `uuid` (UUID7) |
| `TimestampMixin` | `created_at`, `updated_at` |
| `SoftDeleteMixin` | `is_deleted`, `deleted_at` (실제로 지우지 않고 삭제 표시만) |

### API 구현 흐름

```mermaid
sequenceDiagram
    participant C as Client
    participant A as apis
    participant S as services
    participant R as repositories
    participant D as DB
    C->>A: HTTP 요청 (JSON)
    A->>A: schemas로 요청 검증
    A->>S: service 호출
    S->>R: 필요한 데이터 요청
    R->>D: SQL 실행 (models)
    D-->>R: 결과
    R-->>S: 모델 객체
    S-->>A: 처리 결과
    A-->>C: schemas로 응답 변환 (JSON)
```

**새 API를 만들 때 작성 순서**

1. **models**: 필요한 테이블이 없으면 모델 작성 → alembic 마이그레이션
2. **schemas**: 요청(`~Request`)·응답(`~Response`) 클래스 작성
3. **repositories**: DB 조회·저장 함수 작성
4. **services**: 검증, 중복 확인 같은 규칙 작성, repository 호출
5. **apis**: 엔드포인트 작성, service 호출
6. **main.py**: 새 라우터면 `include_router`로 등록 (`catch_all`보다 위)
7. Swagger(`/docs`)에서 테스트

**예시: X-Ray 업로드가 포함된 진료기록 등록**

1. 클라이언트가 `POST /api/v1/medical-records`로 환자 ID, 증상, 이미지를 보냅니다.
2. `apis/`의 라우터가 요청을 받고 `schemas/`의 형식으로 값을 검증합니다.
3. 라우터가 `services/`의 등록 함수를 부릅니다.
4. service가 `repositories/`로 환자가 있는지 확인하고, 이미지를 `media/xray/`에 저장합니다.
5. service가 `MedicalRecord`, `XrayImage` 객체를 만들어 repository로 DB에 저장합니다.
6. 저장 결과를 `schemas/`의 응답 형식으로 바꿔 돌려줍니다.

**3장 실습 API와 비교**

| | 실습 API (`practice_apis.py`) | 본 프로젝트 (계층 구조) |
|---|---|---|
| 데이터 | 파이썬 리스트(`user_list`) | MySQL DB |
| 코드 위치 | 한 파일에 스키마·로직·라우터 모두 | schemas / services / repositories / apis로 분리 |
| 서버 재시작 시 | 데이터 초기화 | 데이터 유지 |

---

## 5. DB 모델과 마이그레이션

### DBMS 선택: MySQL (Docker)

| 항목 | 내용 |
|---|---|
| Database | MySQL 8.0 (Docker 컨테이너), DB 이름 `ai_health` |
| ORM | SQLAlchemy 2.0 (비동기, `asyncmy` 드라이버) |
| 마이그레이션 | alembic |
| DB Viewer | DBeaver Community |

- 템플릿의 `databases.py`가 `mysql+asyncmy`로, `docker-compose.yml`이 MySQL 8.0으로 이미 작성되어 있어 코드를 고치지 않고 쓸 수 있습니다.
- SQLite는 서버 없이 실행되는 장점이 있지만, 템플릿이 MySQL을 가정하고 있어 `BigInteger` 같은 설정을 여러 군데 바꿔야 합니다.
- Docker로 띄우면 같은 버전의 DB를 같은 방법으로 실행할 수 있고, 이후 Docker 배포 과제와도 바로 이어집니다.

### 테이블

| 테이블 | 파일 | 설명 |
|---|---|---|
| `users` | `app/models/users.py` | 백오피스 사용자 (의료진, 연구진, 개발진) |
| `patients` | `app/models/patients.py` | 환자 정보 |
| `medical_records` | `app/models/medical_records.py` | 환자별 진료기록 |
| `xray_images` | `app/models/xray_images.py` | 진료기록에 연결된 X-Ray 이미지 |
| `ai_analysis_results` | `app/models/ai_analysis_results.py` | X-Ray 폐렴 예측 결과 |

```mermaid
erDiagram
    patients ||--o{ medical_records : "patient_id"
    medical_records ||--o{ xray_images : "record_id"
    medical_records ||--o{ ai_analysis_results : "record_id"
    users ||--o{ xray_images : "uploader_id"
```

- Enum(`Gender`, `Department`, `UserRole`)은 `app/models/enums.py`에 모읍니다. 값을 객관식 보기처럼 미리 정해 두어 같은 뜻을 다르게 쓰거나 오타가 들어가는 것을 막습니다.
- `created_at`, `updated_at`은 `TimestampMixin`, `is_deleted`, `deleted_at`은 `SoftDeleteMixin`을 상속해 넣습니다.
- `ai_analysis_results.confidence`는 0~100 범위로 `CheckConstraint`를 겁니다.
- `medical_records.chart_number`는 중복 불가(`unique`)입니다.

### 모델 작성

```python
# app/models/users.py
from sqlalchemy import BigInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db.databases import Base
from app.core.db.models import SoftDeleteMixin, TimestampMixin


class User(Base, TimestampMixin, SoftDeleteMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    name: Mapped[str] = mapped_column(String(20))
```

- `Base`를 상속하면 테이블로 인식됩니다.
- `Mapped[타입]`과 `mapped_column()`으로 컬럼을 정의합니다 (SQLAlchemy 2.0 방식).
- 다른 테이블을 참조할 때는 `ForeignKey("테이블.컬럼", ondelete=...)`, 객체로 오갈 때는 `relationship()`을 씁니다.

**모델 등록 (중요)**: `alembic/env.py`가 `from app import models`로 모델을 불러오므로, `app/models/__init__.py`에 모든 모델을 import해야 합니다. 빠뜨린 모델은 `--autogenerate`를 해도 마이그레이션 파일에 생기지 않습니다.

```python
# app/models/__init__.py
from .users import User
from .patients import Patient
from .medical_records import MedicalRecord
from .xray_images import XrayImage
from .ai_analysis_results import AIAnalysisResult
```

### 삭제 정책

| 대상 | 방식 | 이유 |
|---|---|---|
| 회원 | 삭제 표시 + 개인정보 즉시 삭제 | X-Ray를 누가 올렸는지 기록을 남기기 위해 (15장) |
| 환자와 진료기록, X-Ray, AI 결과 | 영구 삭제 | 요구사항에 "영구 삭제"가 명시됨 (8장) |

- FK 삭제 동작은 `RESTRICT`로 둡니다. 실수로 부모를 지워 자식이 함께 사라지는 일을 DB가 막고, 환자 삭제는 service가 자식부터 순서대로 지웁니다.
- 조회할 때는 `is_deleted = False` 조건을 겁니다.

### 마이그레이션

alembic은 DB 스키마 변경을 git처럼 버전으로 관리하는 도구입니다.

| 순서 | 명령어 | 설명 |
|---|---|---|
| 1 | `docker compose up -d mysql` | MySQL 실행 (Docker Desktop이 켜져 있어야 함) |
| 2 | `cp .env.example .env` | 환경변수 파일 (없을 때만) |
| 3 | `uv sync` | 패키지 설치 |
| 4 | `uv run alembic revision --autogenerate -m "create initial tables"` | 모델과 DB를 비교해 `alembic/versions/`에 마이그레이션 파일 생성 |
| 5 | 생성된 파일 확인 | 아래 체크리스트 |
| 6 | `uv run alembic upgrade head` | 최신 버전까지 DB에 반영 |
| 7 | `uv run alembic current` | 버전 번호 옆에 `(head)`가 있으면 최신 |
| - | `uv run alembic downgrade -1` | 한 단계 되돌리기 |
| - | `uv run alembic history` | 변경 이력 확인 |

**마이그레이션 파일 확인 체크리스트**

- [ ] 테이블 5개의 `create_table`이 모두 있는지
- [ ] FK에 정한 `ondelete` 규칙이 들어 있는지
- [ ] `unique`, `nullable`이 ERD와 같은지
- [ ] `CheckConstraint`가 빠지지 않았는지 (autogenerate가 감지하지 못함)
- [ ] `downgrade()`가 `upgrade()`를 정확히 되돌리는지

- `alembic.ini`의 DB 주소는 비워 두고, `env.py`에서 `DATABASE_URL`로 덮어씁니다. 그래서 `.env`만 맞추면 됩니다.
- `Base.metadata.create_all()`로 테이블을 직접 만들지 않습니다. alembic과 섞으면 버전 기록이 어긋납니다.
- 이미 반영한 마이그레이션 파일은 고치지 않고, 바꿀 내용은 새 마이그레이션으로 추가합니다. 마이그레이션 파일은 커밋해서 공유하고, 받은 쪽은 `upgrade head`만 하면 같은 스키마가 됩니다.

### DBeaver로 확인

접속 정보: `localhost` / `3306` / DB `ai_health` / 사용자 `ozcoding` / 비밀번호 `pw1234`

- ER 다이어그램에서 테이블 5개와 관계선이 ERD와 같은지 확인합니다.
- 테이블별 Columns 탭에서 타입, NOT NULL, 기본값을 확인합니다.
- 버전 기록용 `alembic_version` 테이블이 함께 생겼는지 확인합니다.

| 테스트 | 기대 결과 |
|---|---|
| 테이블 5개에 샘플 데이터 저장 | 성공, `role` 기본값 `pending`, `is_deleted` 기본값 `False` |
| `confidence`에 150 저장 | 거부 (0~100 CheckConstraint) |
| 같은 `chart_number` 두 번 저장 | 거부 (unique) |
| 진료기록이 있는 환자를 바로 `DELETE` | 거부 (`RESTRICT`) |
| `downgrade -1` 후 `upgrade head` | 정상으로 되돌렸다가 다시 적용 |

### 주의할 점

| 문제 | 원인 | 해결 |
|---|---|---|
| FK를 만들 수 없음 | `users.id`(integer)와 `xray_images.uploader_id`(bigint)의 타입이 다름 | 참조하는 쪽과 같은 `BigInteger`로 맞춤 |
| `created_at`이 모두 같은 시각 | `default=datetime.now(UTC)`는 서버 시작 시 한 번만 계산됨 | `default=lambda: datetime.now(UTC)`처럼 함수를 넘김 |
| CheckConstraint가 마이그레이션에 없음 | autogenerate는 컬럼 안의 체크 제약을 감지하지 못함 | 마이그레이션 파일에 `sa.CheckConstraint(...)` 직접 추가 |
| downgrade 시 인덱스 삭제 오류 | MySQL은 FK가 쓰는 인덱스를 먼저 지울 수 없음 | `drop_index`를 빼고 `drop_table`만 남김 |
| FK 이름이 `None`으로 생성됨 | 모델에 FK 이름을 지정하지 않음 | 이름을 직접 지정 (예: `테이블_ibfk_1`) |
| `asyncmy` 설치 실패 | Python 3.14에서 빌드가 안 됨 | Python 3.13으로 환경을 다시 만듦 |
| 터미널에서 `docker`를 못 찾음 | Docker Desktop이 꺼져 있음 | Docker Desktop을 켜고 Engine running 확인 후 터미널을 새로 엶 |
| DBeaver `Public Key Retrieval is not allowed` | MySQL 8 인증 방식 | Driver properties에서 `allowPublicKeyRetrieval`을 `true`로 |

> autogenerate 결과는 반드시 파일을 열어 직접 확인합니다.

### 진행하며 알게 된 점

- 작업을 시작하기 전에 항상 `git pull origin develop`으로 최신 상태를 받습니다.
- VS Code는 git 저장소와 연결된 폴더(프로젝트 루트)로 엽니다. 다른 폴더로 열면 git과 uv가 프로젝트를 찾지 못합니다.
- 패키지를 추가하면 `pyproject.toml`과 `uv.lock`이 함께 바뀌었는지 `git status`로 확인하고 둘 다 커밋합니다.
- 아직 합치지 않은 작업이 `develop`에 있으면 `develop → main` PR에 같이 올라가므로, 정리를 먼저 끝내고 `main`으로 올립니다.

---

## 6. API 공통 설계

API 주소와 요청 형식은 템플릿 프론트엔드(`static/apis.js`, `static/pages.js`)가 호출하는 형식에 맞춥니다.

- Base URL: `/api/v1`
- 성능: 모든 API는 3초 이내에 응답합니다 (NFR-USER-003, NFR-PTNT-001, NFR-MDR-001, NFR-PRED-002).
- 비밀번호는 어떤 응답에도 넣지 않습니다.

### 인증 (NFR-USER-001)

| 구분 | 만료 | 전달 방법 | 페이로드 |
|---|---|---|---|
| 액세스 토큰 | 30분 | 응답 본문 → `Authorization: Bearer <token>` 헤더 | `sub`(user_id), `type`("access"), `exp` |
| 리프레시 토큰 | 7일 | HttpOnly 쿠키 `refresh_token` | `sub`(user_id), `type`("refresh"), `exp` |

- 페이로드에는 식별 정보인 user_id만 담습니다. `type`은 액세스 자리에 리프레시 토큰을 넣는 것을 막는 구분값입니다.
- 액세스 토큰이 만료되어 401이 오면 프론트가 `/users/refresh`를 호출하고, 리프레시 토큰도 만료됐으면 로그인 페이지로 이동합니다.
- 비밀번호는 Argon2로 해싱해 저장합니다.
- 비밀번호 입력 칸은 마스킹하고, 보기 아이콘을 누를 때만 보여줍니다 (NFR-USER-002, 화면 처리).

### 권한

| 권한 | 값 | 접근 범위 |
|---|---|---|
| 대기자 | `pending` | 마이페이지(내 정보 조회·수정, 비밀번호 변경, 탈퇴)만. 가입 직후 기본값 |
| 스태프 | `staff` | 흉부 X-Ray 관련 조회·등록·수정·삭제 |
| 어드민 | `admin` | 모든 데이터 + 회원 관리 |

| 의존성 | 위치 | 조건 | 실패 |
|---|---|---|---|
| `CurrentUser` | `app/core/dependencies.py` | 로그인한 회원 | 401 토큰 없음·만료·위조, 탈퇴 회원 / 403 비활성 회원 |
| `StaffUser` | 〃 | 대기자가 아닌 회원 | 403 `관리자 승인 후 이용할 수 있습니다.` |
| `MedicalUser` | 〃 | `StaffUser` 중 부서가 `medical`인 회원, 또는 어드민 | 403 `의료진만 이용할 수 있습니다.` |
| `AdminUser` | 〃 | 어드민 | 403 `관리자 권한이 필요합니다.` |

### 입력값 규칙

| 항목 | 규칙 |
|---|---|
| email | 이메일 형식, 최대 255자, 중복 불가 |
| password | 8-20자, 대문자·소문자·숫자·특수문자 각 1개 이상 |
| name | 회원 2-20자, 환자 2-30자 |
| department | `developer` / `medical` / `researcher` |
| gender | `male` / `female` |
| phone_number | 하이픈 없이 `010`으로 시작하는 11자리. 회원은 중복 불가, 환자는 가족이 같은 번호를 쓸 수 있어 중복 허용 |
| age | 0-150 정수 |
| chart_number | 1-50자, 중복 불가 |
| xray_image | png, jpeg만, 10MB 이하 |

> department·gender 값은 프론트 `<option value>`와 같게 맞춥니다.

### 공통 에러 응답

에러 본문은 `{"detail": "메시지"}` 형식입니다.

| 상태 코드 | 상황 | 예시 |
|---|---|---|
| 400 Bad Request | 업무 규칙 위반 | `수정할 항목을 하나 이상 입력해주세요.` |
| 401 Unauthorized | 토큰 없음·만료·위조, 로그인 실패 | `유효하지 않거나 만료된 토큰입니다.` |
| 403 Forbidden | 권한 부족, 비활성 회원 | `관리자 권한이 필요합니다.` |
| 404 Not Found | 대상 없음 | `환자를 찾을 수 없습니다.` |
| 409 Conflict | 중복 | `이미 사용 중인 이메일입니다.` |
| 422 Unprocessable Entity | 필수 값 누락, 형식 오류 | FastAPI 기본 형식 (아래) |
| 503 Service Unavailable | AI 모델을 불러오지 못함 | `AI 모델이 준비되지 않았습니다.` |

```json
{
  "detail": [
    { "type": "missing", "loc": ["body", "email"], "msg": "Field required", "input": {} }
  ]
}
```

| 필드명 | 타입 | 설명 |
|---|---|---|
| detail[].type | string | 오류 종류 |
| detail[].loc | array | 오류가 난 위치 |
| detail[].msg | string | 오류 메시지 |
| detail[].input | any | 입력된 값 |

### 코드 구조

```
app/
├── core/
│   ├── config.py          # 환경변수, JWT 설정
│   ├── security.py        # 비밀번호 해싱, JWT 발급·검증, 리프레시 쿠키
│   ├── dependencies.py    # CurrentUser, StaffUser, MedicalUser, AdminUser
│   └── files.py           # X-Ray·히트맵 파일 저장, 삭제
├── models/                # SQLAlchemy 모델
├── schemas/               # 요청·응답 Pydantic 모델, 입력값 검증
├── repositories/          # DB 조회·저장
├── services/              # 비즈니스 로직
└── apis/
    ├── users.py           # /api/v1/users
    ├── admin.py           # /api/v1/admin
    ├── patients.py        # /api/v1/patients
    ├── medical_records.py # /api/v1/medical-records
    └── ai_analyses.py     # /api/v1/medical-records/{id}/predict, /analyses
worker/
├── model.py               # load_model(), predict(), make_heatmap(), MODEL_NAME
└── models/                # 모델 가중치 (.gitignore)
```

### 전체 API 목록

| # | 기능 | Method | Endpoint | 권한 | 요구사항 |
|---|---|---|---|---|---|
| 1 | 회원가입 | POST | `/users/signup` | 없음 | REQ-USER-001 |
| 2 | 로그인 | POST | `/users/login` | 없음 | REQ-USER-002 |
| 3 | 토큰 재발급 | POST | `/users/refresh` | 리프레시 쿠키 | NFR-USER-001 |
| 4 | 로그아웃 | POST | `/users/logout` | 없음 | REQ-USER-003 |
| 5 | 내 정보 조회 | GET | `/users/me` | 로그인 | REQ-USER-006 |
| 6 | 내 정보 수정 | PATCH | `/users/me` | 로그인 | REQ-USER-007 |
| 7 | 비밀번호 변경 | PATCH | `/users/me/password` | 로그인 | REQ-USER-008 |
| 8 | 회원 탈퇴 | DELETE | `/users/me` | 로그인 | REQ-USER-009 |
| 9 | 회원 목록 조회 | GET | `/admin/users` | 어드민 | REQ-USER-004 |
| 10 | 회원 권한 변경 | PATCH | `/admin/users/role` | 어드민 | REQ-USER-005 |
| 11 | 환자 등록 | POST | `/patients` | 의료진 | REQ-PTNT-001 |
| 12 | 환자 목록 조회 | GET | `/patients` | 스태프 | REQ-PTNT-002 |
| 13 | 환자 상세 조회 | GET | `/patients/{patient_id}` | 스태프 | REQ-PTNT-003 |
| 14 | 환자 정보 수정 | PATCH | `/patients/{patient_id}` | 스태프 | REQ-PTNT-004 |
| 15 | 환자 정보 삭제 | DELETE | `/patients/{patient_id}` | 스태프 | REQ-PTNT-005 |
| 16 | 진료기록 등록 | POST | `/medical-records` | 의료진 | REQ-MDR-001 |
| 17 | 환자별 진료기록 목록 | GET | `/patients/{patient_id}/medical-records` | 스태프 | REQ-MDR-002 |
| 18 | 진료기록 상세 조회 | GET | `/medical-records/{record_id}` | 스태프 | REQ-MDR-003 |
| 19 | AI 폐렴 예측 | POST | `/medical-records/{record_id}/predict` | 스태프 | REQ-PRED-001 |
| 20 | AI 예측 결과 목록 | GET | `/medical-records/{record_id}/analyses` | 스태프 | REQ-PRED-002 |

---

## 7. User API

### 회원 정보 응답 (`UserResponse`)

```json
{
  "id": 1,
  "email": "doctor@example.com",
  "name": "김의사",
  "department": "medical",
  "gender": "female",
  "phone_number": "01012345678",
  "role": "pending",
  "is_active": true
}
```

### 토큰 응답 (`TokenResponse`)

```json
{ "access_token": "eyJhbGciOiJIUzI1NiIs...", "token_type": "bearer", "expires_in": 1800 }
```

### API 1. 회원가입

| 항목 | 내용 |
|---|---|
| 설명 | 사내 의료진, 연구진, 개발진이 회원가입을 한다 (REQ-USER-001) |
| 요청 | `POST /api/v1/users/signup`, `application/json` |
| 성공 | 201 `UserResponse` |

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| email | string | Y | 이메일 (중복 불가) |
| password | string | Y | 비밀번호 규칙 참고 |
| name | string | Y | 2-20자 |
| department | string | Y | `developer` / `medical` / `researcher` |
| gender | string | Y | `male` / `female` |
| phone_number | string | Y | 하이픈 없는 11자리 (중복 불가) |

| 실패 | 응답 |
|---|---|
| 409 | `이미 사용 중인 이메일입니다.` / `이미 사용 중인 휴대폰 번호입니다.` |
| 422 | 필수 값 누락, 형식 오류 |

- 가입 직후 권한은 `pending`입니다. 어드민이 `staff`로 바꿔야 마이페이지 외 기능을 쓸 수 있습니다.

### API 2. 로그인

| 항목 | 내용 |
|---|---|
| 설명 | 이메일과 비밀번호로 로그인하고 토큰을 받는다 (REQ-USER-002) |
| 요청 | `POST /api/v1/users/login`, form 데이터 (`OAuth2PasswordRequestForm`) |
| 성공 | 200 `TokenResponse` + `Set-Cookie: refresh_token=<JWT>; HttpOnly; Max-Age=604800; Path=/api/v1/users; SameSite=lax` |

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| username | string | Y | 이메일 (OAuth2 규격상 이름이 `username`) |
| password | string | Y | 비밀번호 |

| 실패 | 응답 |
|---|---|
| 401 | `이메일 또는 비밀번호가 일치하지 않습니다.` |
| 403 | `비활성화된 사용자입니다.` |

- 이메일과 비밀번호 중 어느 쪽이 틀렸는지 알려주지 않습니다 (계정 존재 여부 노출 방지).
- 대기자도 마이페이지를 써야 하므로 로그인할 수 있습니다.
- 회원 정보는 프론트가 로그인 직후 `/users/me`로 따로 받으므로 응답에 넣지 않습니다.
- 로컬은 http라 쿠키에 `Secure`를 빼고, https로 배포할 때 `secure=True`로 바꿉니다.

### API 3. 토큰 재발급

| 항목 | 내용 |
|---|---|
| 설명 | 쿠키의 리프레시 토큰으로 새 액세스 토큰을 받는다 (NFR-USER-001) |
| 요청 | `POST /api/v1/users/refresh`, 브라우저가 `refresh_token` 쿠키를 자동 전송 |
| 성공 | 200 `TokenResponse` |
| 실패 | 401 `다시 로그인해주세요.` (쿠키 없음, 만료, 위조, 탈퇴 회원) / 403 비활성 회원 |

### API 4. 로그아웃

| 항목 | 내용 |
|---|---|
| 설명 | 로그인한 사용자가 로그아웃한다 (REQ-USER-003) |
| 요청 | `POST /api/v1/users/logout` |
| 성공 | 200 `{"message": "로그아웃되었습니다."}` + 리프레시 쿠키 삭제 (`Max-Age=0`) |
| 실패 | 없음. 토큰이 없거나 만료돼도 항상 200 |

- 액세스 토큰은 서버에 저장하지 않으므로 프론트가 지웁니다.
- 로그아웃은 내 브라우저의 쿠키만 지우는 동작이라 인증을 요구하지 않습니다. 인증을 요구하면 회원 탈퇴 직후 로그아웃 호출이 401 → 재발급 실패 → 로그아웃으로 반복될 수 있습니다.

### API 5. 내 정보 조회

| 항목 | 내용 |
|---|---|
| 설명 | 마이페이지에서 본인 정보를 조회한다 (REQ-USER-006) |
| 요청 | `GET /api/v1/users/me` |
| 성공 | 200 `UserResponse` |
| 실패 | 401 토큰 없음·만료 / 403 비활성 회원 |

### API 6. 내 정보 수정

| 항목 | 내용 |
|---|---|
| 설명 | 본인의 부서, 휴대폰 번호를 수정한다 (REQ-USER-007) |
| 요청 | `PATCH /api/v1/users/me`, `{"department": "researcher", "phone_number": "01098765432"}` |
| 성공 | 200 수정된 `UserResponse` |

| 실패 | 응답 |
|---|---|
| 400 | `수정할 항목을 하나 이상 입력해주세요.` |
| 409 | `이미 사용 중인 휴대폰 번호입니다.` |

- 보낸 항목만 수정합니다 (`model_dump(exclude_none=True)`). 요청 스키마에는 부서와 휴대폰 번호만 둡니다.

### API 7. 비밀번호 변경

| 항목 | 내용 |
|---|---|
| 설명 | 기존 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다 (REQ-USER-008) |
| 요청 | `PATCH /api/v1/users/me/password`, `{"current_password": "Abcdefg1!", "new_password": "Newpass1!"}` |
| 성공 | 200 `{"message": "비밀번호가 변경되었습니다."}` |

| 실패 | 응답 |
|---|---|
| 400 | `기존 비밀번호가 일치하지 않습니다.` |
| 400 | `새 비밀번호가 기존 비밀번호와 같습니다.` |
| 422 | 새 비밀번호 규칙 위반 |

- 필드 이름은 프론트(`static/pages.js`)가 보내는 `current_password`에 맞춥니다.

### API 8. 회원 탈퇴

| 항목 | 내용 |
|---|---|
| 설명 | 본인 계정을 탈퇴한다 (REQ-USER-009) |
| 요청 | `DELETE /api/v1/users/me` |
| 성공 | 204 본문 없음 + 리프레시 쿠키 삭제 |

- 행은 지우지 않고 삭제 표시합니다: `is_deleted = True`, `deleted_at = 현재 시각`, `is_active = False`
- 개인정보는 바로 지웁니다: `email = deleted_<id>@deleted.local`, `phone_number = deleted_<id>`, `name = 탈퇴회원`, 비밀번호 해시 삭제
- 탈퇴 후 같은 토큰으로 요청하면 401입니다. 같은 이메일로 다시 가입할 수 있습니다.

### API 9. 회원 목록 조회

| 항목 | 내용 |
|---|---|
| 설명 | 어드민이 전체 회원을 검색·필터링해 조회한다 (REQ-USER-004) |
| 요청 | `GET /api/v1/admin/users?query=김&department=medical` |
| 성공 | 200 `list[UserResponse]` |
| 실패 | 403 `관리자 권한이 필요합니다.` / 422 department 값 오류 |

| 쿼리 | 타입 | 필수 | 설명 |
|---|---|---|---|
| query | string | N | 이메일 또는 이름에 포함된 문자열 |
| department | string | N | 부서 필터 |

- 조건은 값이 있을 때만 붙이고, 탈퇴 회원은 목록에서 뺍니다.

### API 10. 회원 권한 변경

| 항목 | 내용 |
|---|---|
| 설명 | 어드민이 회원의 권한을 바꾼다 (REQ-USER-005) |
| 요청 | `PATCH /api/v1/admin/users/role`, `{"user_id": 2, "role": "staff"}` |
| 성공 | 200 변경된 `UserResponse` |

| 실패 | 응답 |
|---|---|
| 400 | `본인의 권한은 변경할 수 없습니다.` |
| 403 | `관리자 권한이 필요합니다.` |
| 404 | `회원을 찾을 수 없습니다.` (없는 회원, 탈퇴 회원) |
| 422 | role 값 오류 |

- 본인 권한 변경을 막아, 마지막 어드민이 실수로 권한을 내려 관리자가 사라지는 일을 막습니다.

### 진행 순서

**1. 설계 문서 만들기**

1. `docs/user-api-template_YYMMDD` 브랜치에서 설계 문서의 뼈대(공통 사항, API 10개 제목과 빈 표)를 먼저 만들어 `develop`에 merge합니다.
2. 뼈대가 들어간 `develop`을 받아 API별로 내용을 채웁니다. 작성 전에 공통 사항(필드 이름, 값 표기, 에러 형식)을 먼저 확인합니다.
3. 채운 문서를 PR로 `develop`에 merge합니다.

**2. 공통 코드(뼈대) 만들기**

`feature/user-api-base_YYMMDD` 브랜치에서 모든 API가 함께 쓰는 코드를 먼저 만들어 merge합니다.

| 파일 | 내용 |
|---|---|
| `app/models/enums.py` | 권한, 부서, 성별 값 (명세서와 같은 소문자) |
| `app/core/config.py` | `SECRET_KEY`, `REFRESH_SECRET_KEY`, `JWT_ALGORITHM`, 만료 시간 |
| `app/core/security.py` | 비밀번호 해싱, 토큰 발급·해석, 리프레시 쿠키 함수 |
| `app/core/dependencies.py` | `CurrentUser`, `StaffUser`, `AdminUser`, `DBSession` |
| `app/schemas/users.py` | 공통 검증 타입, `UserResponse`, `TokenResponse`, `MessageResponse` |
| `app/apis/users.py`, `app/apis/admin.py` | 빈 라우터 파일 |
| `app/main.py` | 라우터 등록 (`catch_all`보다 위) |
| `.env.example` | `SECRET_KEY`, `REFRESH_SECRET_KEY` 항목 (값은 비워 둠) |

**3. API를 기능별로 나눠 만들기**

| 브랜치 | API |
|---|---|
| `feature/user-auth_YYMMDD` | 회원가입, 로그인, 토큰 재발급, 로그아웃 |
| `feature/user-mypage_YYMMDD` | 내 정보 조회·수정, 비밀번호 변경, 회원 탈퇴 |
| `feature/user-admin_YYMMDD` | 회원 목록 조회(검색 조건 포함), 회원 권한 변경 |

**4. 통합 테스트 후 `develop → main` PR로 반영합니다.**

### 작업 전 준비

```bash
git switch develop
git pull origin develop
uv add "pwdlib[argon2]" pyjwt       # 처음 추가할 때만. 받는 쪽은 uv sync
uv sync

# JWT 비밀키 만들기: 두 번 실행해서 각각 .env에 넣기
uv run python -c "import secrets; print(secrets.token_hex(32))"
```

```
# .env
SECRET_KEY=첫 번째로 나온 값
REFRESH_SECRET_KEY=두 번째로 나온 값
```

- 비밀키는 `.env`에만 넣고 커밋하지 않습니다. 액세스 토큰과 리프레시 토큰의 키를 따로 두면, 한쪽 토큰을 다른 자리에 넣어도 서명 검증에서 걸러집니다.

### 공통 코드

**`app/core/security.py`**

| 함수 | 역할 |
|---|---|
| `hash_password`, `verify_password` | `pwdlib`의 Argon2로 비밀번호 해싱, 확인 |
| `create_access_token`, `create_refresh_token` | `pyjwt`로 토큰 발급 (액세스 30분, 리프레시 7일). 페이로드는 `sub`(user_id), `type`, `exp` |
| `decode_token` | 서명 오류, 만료, 토큰 종류 불일치를 모두 `None`으로 돌려줌 |
| `set_refresh_cookie`, `delete_refresh_cookie` | 리프레시 쿠키 심기, 지우기. 쿠키 이름과 `path`를 한 곳에서 관리해 로그인·재발급·로그아웃·탈퇴가 어긋나지 않게 함 |

**`app/core/dependencies.py`**

```python
CurrentUser = Annotated[User, Depends(get_current_user)]
StaffUser = Annotated[User, Depends(get_current_staff)]
AdminUser = Annotated[User, Depends(get_current_admin)]
DBSession = Annotated[AsyncSession, Depends(async_get_db)]


@admin_router.get("/users")
async def get_users(admin: AdminUser, db: DBSession):
    ...
```

- `OAuth2PasswordBearer(tokenUrl="/api/v1/users/login")`로 만들어 Swagger의 Authorize 버튼과 연결됩니다.
- `Annotated`로 만든 의존성은 타입 자리에 바로 씁니다. `Depends(AdminUser)`처럼 한 번 더 감싸면 관리자 확인을 건너뛰고 엉뚱한 파라미터를 요구합니다.

**repository 조회 규칙**

- 일반 조회는 탈퇴 회원(`is_deleted = True`)을 뺍니다.
- 이메일·휴대폰 번호 중복 확인은 탈퇴 회원까지 포함합니다. DB에 `unique`가 걸려 있어서 빼면 저장할 때 에러가 납니다. 탈퇴할 때 이메일과 번호를 `deleted_<id>`로 바꾸므로 같은 정보로 다시 가입할 수 있습니다.

### 테스트

**Swagger 단위 확인**

| 테스트 | 결과 |
|---|---|
| 정상 회원가입 | 201, 권한 `pending`, 응답에 비밀번호 없음 |
| 이메일 중복 / 휴대폰 번호 중복 | 409 / 409 |
| 이메일·비밀번호·이름·휴대폰·부서·성별 형식 위반 | 모두 422 |
| DB 저장값 | 비밀번호가 `$argon2id$...`로 해싱되어 저장 |
| 리프레시 토큰을 액세스 자리에 넣음 | 401 |
| 토큰 없음 / 위조 토큰 | 401 / 401 |
| 대기자로 스태프·어드민 전용 API | 403 / 403 |
| 탈퇴한 회원의 토큰 / 비활성 회원의 토큰 | 401 / 403 |
| 토큰 재발급: 정상 쿠키 / 쿠키 없음 / 액세스 토큰을 쿠키에 | 200 / 401 / 401 |
| 권한 변경: 본인 / 없는 회원 / 없는 권한 값 | 400 / 404 / 422 |

**pytest 자동 테스트 (`tests/test_user_login_logout.py`)**

- 로그인 실패 경우(없는 이메일, 틀린 비밀번호, 비활성 회원)를 매번 Swagger로 확인하지 않도록 자동 테스트로 만듭니다.
- DB 대신 `AsyncMock`으로 repository를 바꿔 끼워 service만 테스트합니다.
- `uv add --dev pytest pytest-asyncio`로 추가하고, `pyproject.toml`에 `pythonpath = ["."]`를 넣어야 `uv run pytest`에서 `No module named 'app'` 에러가 나지 않습니다.

**프론트 통합 테스트 (`/` 화면)**

| 화면 | 테스트 | 기대 결과 |
|---|---|---|
| 회원가입 | 가입 후 로그인 | 대기자라 "관리자의 승인을 기다리는 중입니다." 화면 |
| 회원 관리 | 이름·이메일 검색, 부서 필터 | 조건에 맞는 회원만 표시, 탈퇴 회원 제외 |
| 회원 관리 | 권한 변경, 내 계정 권한 | 변경 반영 / 내 계정은 드롭다운 잠김 |
| 마이페이지 | 부서 수정 | 상단 표시까지 반영 |
| 마이페이지 | 비밀번호 변경 후 새 비밀번호로 로그인 | 성공 |
| 마이페이지 | 회원 탈퇴 | DB에 `is_deleted = True`, 이메일 `deleted_<id>@deleted.local` |
| Swagger | 로그인 → 재발급 → 로그아웃 → 재발급 | 200 → 200 → 200 → 401 |

### 통합 테스트에서 찾기 쉬운 문제

| 증상 | 원인 | 해결 |
|---|---|---|
| 비밀번호 변경 시 "필수 입력 항목입니다." | 프론트(`static/pages.js`)는 `current_password`로 보내는데 서버는 `old_password`를 기다림 (422) | 서버 스키마와 설계 문서를 프론트에 맞춰 `current_password`로 통일 |
| 회원 탈퇴 후 화면이 멈춤 | 탈퇴 후 프론트가 로그아웃을 부르는데, 로그아웃이 로그인 확인을 요구해 401 → 재발급 실패 → 다시 로그아웃을 무한 반복 | 로그아웃에서 로그인 확인을 뺌 (쿠키만 지우는 동작이라 안전) |
| 회원 목록, 권한 변경이 500 | `Depends(AdminUser)`로 의존성을 한 번 더 감쌈 | `admin: AdminUser`로 타입 자리에 바로 씀 |
| 권한 변경이 500 | service 함수 끝에 `return`이 빠져 `None`이 돌아가고, 다음 줄 `model_validate`에서 에러 | 수정한 회원을 `return` |
| 실패할 때만 500 | `status.HTTP_401_CONFLICT`처럼 숫자와 이름이 안 맞는 상태 코드는 없어서 `AttributeError` | 401 `UNAUTHORIZED`, 403 `FORBIDDEN`, 409 `CONFLICT`처럼 짝을 맞춤. 실패 경우까지 테스트해야 드러남 |

### 프론트 수정 (요구사항에 맞추기)

| 항목 | 템플릿 동작 | 요구사항 | 수정 |
|---|---|---|---|
| 대기자 마이페이지 | 대기자를 비로그인처럼 처리해 마이페이지까지 막음 | 대기자는 "마이페이지 외" 접근 불가 (REQ-USER-005) | `static/app.js`에 `pendingAllowedPaths = [...publicPaths, '/my-page']`를 따로 만들어 대기자에게 마이페이지만 허용 |
| 비밀번호 보기 | 항상 가려져 있음 | 보기 아이콘을 누를 때만 확인 (NFR-USER-002) | `utils.togglePassword(button)`로 입력칸 `type`을 `password` ↔ `text`로 바꾸고, 로그인·회원가입·마이페이지 비밀번호 칸 4곳에 눈 모양 버튼 추가 |

- `publicPaths`는 그대로 두어 비로그인 사용자는 여전히 마이페이지에 못 들어갑니다.
- 요구사항과 템플릿 동작이 다르면 혼자 정하지 않고 강사·조교에게 확인한 뒤 고치고, 확인한 내용을 문서에 남깁니다.

### 진행하며 알게 된 점

- 설계 문서만 보고 만들면 프론트와 어긋날 수 있습니다. API 주소(`static/apis.js`)뿐 아니라 실제로 보내는 데이터(`static/pages.js`)까지 확인합니다. Swagger 테스트로는 잡히지 않고 프론트 통합 테스트에서만 드러납니다.
- 내 컴퓨터의 파이썬이 3.14라 돌아가도, 프로젝트 설정은 `>=3.13`이라 3.13 환경에서는 서버가 안 켜질 수 있습니다. import를 빠뜨린 타입 힌트가 대표적입니다.
- PR을 올리기 전에 최신 `develop`을 내 브랜치에 merge하면 충돌을 미리 풀 수 있습니다. 오래된 브랜치에서 충돌이 크면 최신 `develop` 위에서 새 PR을 만들고 이전 PR은 닫습니다.
- 파일 끝에 줄바꿈이 없으면, 다음 사람이 아래에 코드를 추가할 때 원래 마지막 줄까지 바뀐 것처럼 diff에 나옵니다.
- 기능(`feat`)과 코드 정리(`style`)는 커밋을 나눕니다.

**Request changes를 받았을 때 흐름**

1. 작성자가 같은 브랜치에 수정 커밋을 push하면 PR에 자동으로 반영됩니다.
2. 각 코멘트에 "수정했습니다"처럼 답글을 달고 Resolve conversation을 누릅니다.
3. 리뷰어 옆 🔁 버튼으로 리뷰를 다시 요청합니다.
4. 리뷰어는 "View reviewed changes"로 바뀐 부분만 확인하고, 다 고쳐졌으면 Approve, 부족하면 다시 Request changes를 남깁니다.
5. 리뷰 내용에 동의하지 않으면 코멘트로 이유를 설명하고 합의합니다.

---

## 8. 환자·진료기록 API

### 환자 응답 (`PatientResponse`)

```json
{
  "id": 1,
  "name": "홍길동",
  "age": 45,
  "gender": "male",
  "phone_number": "01012345678",
  "created_at": "2026-12-14T10:00:00",
  "updated_at": "2026-12-14T10:00:00"
}
```

> DB 컬럼은 ERD대로 `phone`이고, 프론트가 `phone_number`로 보내고 읽으므로 스키마에서만 이름을 바꿉니다 (`Field(validation_alias="phone")`).

### 진료기록 응답

```json
// 목록 한 줄 (MedicalRecordListResponse)
{ "id": 3, "chart_number": "CH-20261214-001", "symptoms": "기침과 발열이 3일째 지속되며...", "created_at": "2026-12-14T10:30:00" }

// 상세 (MedicalRecordResponse)
{
  "id": 3,
  "patient_id": 1,
  "chart_number": "CH-20261214-001",
  "symptoms": "기침과 발열이 3일째 지속되며 숨이 차다.",
  "xray_image_url": "/media/xray/0f8e2c4a.png",
  "created_at": "2026-12-14T10:30:00"
}
```

- 목록의 `symptoms`는 100자를 넘으면 앞 100자 + `…`로 서버에서 자릅니다. 상세는 전체를 줍니다.
- `patient_id`는 상세 화면의 "환자에게 돌아가기" 버튼에 씁니다.

### X-Ray 이미지 저장

- 서버 로컬 `media/xray/{uuid}.{확장자}`에 저장하고, DB `xray_images.image_url`에는 `/media/xray/...` 주소를 저장합니다.
- `app/main.py`가 `media` 폴더를 `/media`로 열어 두어서 `<img src>`에 주소를 바로 넣을 수 있습니다.
- 파일 이름이 겹치지 않도록 원래 이름 대신 uuid를 씁니다. `media/`는 `.gitignore`에 넣습니다.

### API 11. 환자 등록

| 항목 | 내용 |
|---|---|
| 설명 | 의료진이 환자를 새로 등록한다 (REQ-PTNT-001) |
| 요청 | `POST /api/v1/patients`, `{"name": "홍길동", "age": 45, "gender": "male", "phone_number": "01012345678"}` |
| 권한 | `MedicalUser` |
| 성공 | 201 `PatientResponse` |
| 실패 | 403 `의료진만 이용할 수 있습니다.` / 422 형식 오류 |

### API 12. 환자 목록 조회

| 항목 | 내용 |
|---|---|
| 설명 | 환자를 이름으로 검색하고 성별·나이로 필터링한다 (REQ-PTNT-002) |
| 요청 | `GET /api/v1/patients?name=홍&gender=male&min_age=30&max_age=60` |
| 성공 | 200 `list[PatientResponse]`, id 순 |
| 실패 | 400 `최소 나이는 최대 나이보다 클 수 없습니다.` / 403 대기자 |

- 조건이 없으면 전체 목록을 줍니다. 이름은 포함 검색입니다.

### API 13. 환자 상세 조회

| 항목 | 내용 |
|---|---|
| 설명 | 환자 한 명의 정보를 조회한다 (REQ-PTNT-003) |
| 요청 | `GET /api/v1/patients/{patient_id}` |
| 성공 | 200 `PatientResponse` |
| 실패 | 404 `환자를 찾을 수 없습니다.` |

### API 14. 환자 정보 수정

| 항목 | 내용 |
|---|---|
| 설명 | 환자의 이름과 연락처를 수정한다 (REQ-PTNT-004) |
| 요청 | `PATCH /api/v1/patients/{patient_id}`, `{"name": "홍길동", "phone_number": "01098765432"}` |
| 성공 | 200 `PatientResponse` (`updated_at` 갱신) |
| 실패 | 400 `수정할 항목을 하나 이상 입력해주세요.` / 404 환자 없음 |

- 나이·성별은 요구사항상 수정 대상이 아니라 요청 스키마에 넣지 않습니다.

### API 15. 환자 정보 삭제

| 항목 | 내용 |
|---|---|
| 설명 | 환자와 관련 진료기록, X-Ray 이미지, AI 결과를 함께 영구 삭제한다 (REQ-PTNT-005) |
| 요청 | `DELETE /api/v1/patients/{patient_id}` |
| 성공 | 200 `{"message": "환자 정보와 관련 데이터가 모두 삭제되었습니다."}` |
| 실패 | 404 환자 없음 |

- 자식부터 지웁니다: AI 분석 결과 → X-Ray 이미지 → 진료기록 → 환자. 한 트랜잭션으로 처리해 중간에 실패하면 모두 되돌립니다.
- DB 삭제가 끝난 뒤 `media/xray/`, `media/heatmap/` 파일도 지웁니다. 파일이 이미 없으면 넘어갑니다.

### API 16. 진료기록 등록

| 항목 | 내용 |
|---|---|
| 설명 | 의료진이 X-Ray 사진을 포함한 진료기록을 등록한다 (REQ-MDR-001) |
| 요청 | `POST /api/v1/medical-records`, `multipart/form-data` |
| 권한 | `MedicalUser` |
| 성공 | 201 `MedicalRecordResponse` |

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| patient_id | integer | Y | 환자 ID |
| chart_number | string | N | 1-50자, 중복 불가. 비우면 `CH-YYYYMMDD-0001`(한국 날짜 + 4자리 순번)으로 자동 발급 |
| symptoms | string | Y | 증상 |
| xray_image | file | Y | png, jpeg, 10MB 이하 |

| 실패 | 응답 |
|---|---|
| 400 | `png 또는 jpeg 이미지만 업로드할 수 있습니다.` / `이미지는 10MB 이하만 업로드할 수 있습니다.` |
| 403 | `의료진만 이용할 수 있습니다.` |
| 404 | `환자를 찾을 수 없습니다.` |
| 409 | `이미 등록된 진료 차트 넘버입니다.` |

- `medical_records`와 `xray_images` 두 테이블에 저장합니다. `uploader_id`는 요청으로 받지 않고 로그인한 회원 id를 넣습니다.
- `shooting_datetime`(촬영일시)은 프론트에 입력 칸이 없어 업로드 시각으로 저장합니다.
- 파일을 먼저 저장하고 DB 저장이 실패하면 저장한 파일을 지웁니다.

### API 17. 환자별 진료기록 목록

| 항목 | 내용 |
|---|---|
| 설명 | 환자 상세 페이지에서 그 환자의 진료기록을 조회한다 (REQ-MDR-002) |
| 요청 | `GET /api/v1/patients/{patient_id}/medical-records` |
| 성공 | 200 `list[MedicalRecordListResponse]`, 최신순 |
| 실패 | 404 환자 없음 |

- 환자는 있는데 진료기록이 없으면 빈 배열 `[]`을 줍니다.

### API 18. 진료기록 상세 조회

| 항목 | 내용 |
|---|---|
| 설명 | 진료기록 한 건과 X-Ray 이미지를 조회한다 (REQ-MDR-003) |
| 요청 | `GET /api/v1/medical-records/{record_id}` |
| 성공 | 200 `MedicalRecordResponse` |
| 실패 | 404 `진료 기록을 찾을 수 없습니다.` |

- `selectinload(MedicalRecord.xray_images)`로 이미지를 함께 불러와 쿼리를 한 번에 끝냅니다.

### 진행 순서

1. `docs/patient-api-template_YYMMDD` 브랜치에서 설계 문서와 코드 뼈대를 함께 만들어 `develop`에 merge합니다.
   - 설계 문서: 공통 사항(엔드포인트, 필드 이름, 권한, X-Ray 규칙, 삭제 규칙)과 API 8개의 빈 칸
   - 코드: `MedicalUser`, 응답 스키마, 공통 조회 함수, 빈 라우터 파일, `main.py` 라우터 등록
2. 뼈대가 들어간 `develop`을 받아 기능별 브랜치에서 API를 만듭니다.

| 브랜치 | API |
|---|---|
| `feature/patient-create-list_YYMMDD` | 환자 등록, 환자 목록 조회 (검색·필터) |
| `feature/patient-detail-update_YYMMDD` | 환자 상세 조회, 환자 정보 수정 |
| `feature/patient-delete_YYMMDD` | 환자 정보 삭제 |
| `feature/medical-record-create_YYMMDD` | 진료기록 등록 |
| `feature/medical-record-read_YYMMDD` | 환자별 진료기록 목록, 진료기록 상세 조회 |

3. 아래 통합 테스트 시나리오대로 프론트 화면에서 확인한 뒤 `develop → main` PR로 반영합니다.

### 코드 구조

```
app/
├── core/
│   ├── dependencies.py          # + MedicalUser (의료진 확인)
│   └── files.py                 # X-Ray 파일 저장·삭제
├── schemas/
│   ├── patients.py              # 환자 요청·응답
│   └── medical_records.py       # 진료기록 요청·응답
├── repositories/
│   ├── patients.py              # 환자 조회·저장·삭제
│   └── medical_records.py       # 진료기록·X-Ray 조회·저장
├── services/
│   ├── patients.py
│   └── medical_records.py
└── apis/
    ├── patients.py              # /api/v1/patients (+ /{patient_id}/medical-records)
    └── medical_records.py       # /api/v1/medical-records
```

| 공통 코드 | 위치 | 용도 |
|---|---|---|
| `MedicalUser` | `app/core/dependencies.py` | 부서가 `medical`인 스태프 또는 어드민만 통과. 환자 등록, 진료기록 등록에 사용 |
| `PatientResponse` | `app/schemas/patients.py` | 환자 응답 |
| `MedicalRecordListResponse`, `MedicalRecordResponse` | `app/schemas/medical_records.py` | 진료기록 목록 한 줄, 상세 |
| `get_patient_by_id` | `app/repositories/patients.py` | 환자 한 명 조회 (삭제 표시된 환자 제외). 상세·수정·삭제·진료기록 등록·목록에서 공통 사용 |
| `get_patient_or_404` | `app/services/patients.py` | 환자가 없으면 404 `환자를 찾을 수 없습니다.` |
| `save_xray_image`, `delete_media_file` | `app/core/files.py` | `media/xray/{uuid}.{확장자}`로 저장, 삭제 (파일이 없으면 넘어감) |

- 작성 순서는 **schemas → repositories → services → apis**입니다.
- 의존성은 타입 자리에 바로 씁니다: `user: StaffUser` (O), `Depends(StaffUser)` (X)
- 프론트가 보내는 필드 이름은 `static/pages.js`에서 확인합니다. 환자 연락처는 DB 컬럼이 `phone`, API 필드가 `phone_number`라 헷갈리기 쉽습니다.

**파일 업로드 받기 (진료기록 등록)**

```python
@medical_record_router.post("", status_code=status.HTTP_201_CREATED)
async def create_medical_record(
    user: MedicalUser,
    db: DBSession,
    patient_id: Annotated[int, Form()],
    symptoms: Annotated[str, Form(min_length=1)],
    xray_image: Annotated[UploadFile, File()],
    chart_number: Annotated[str | None, Form(max_length=50)] = None,
) -> MedicalRecordResponse:
    ...
```

- 파일과 함께 보내는 값은 JSON 본문이 아니라 `Form()`으로 받습니다. `python-multipart` 패키지가 필요합니다 (`fastapi[standard]`에 포함).
- `xray_image.content_type`으로 형식(`image/png`, `image/jpeg`)을, 읽은 바이트 길이로 크기(10MB)를 확인합니다.

### 통합 테스트 시나리오

프론트 화면에서 실제 사용자 흐름대로 확인합니다.

**0단계. 준비**

```bash
git switch develop
git pull origin develop
uv run fastapi dev app/main.py
```

1. 부서를 **의료진**으로 회원가입합니다 (예: `doctor.test@example.com`).
2. 어드민 계정의 회원 관리에서 권한을 `staff`로 바꿉니다. 또는 DBeaver SQL 에디터에서:
   ```sql
   UPDATE users SET role = 'staff' WHERE email = 'doctor.test@example.com';
   ```
3. 의료진 계정으로 로그인해 환자 관리 페이지가 뜨면 준비 완료입니다.
4. 테스트용 사진: png 또는 jpg 1~2장, 실패 확인용으로 10MB 넘는 사진 1장과 png·jpg가 아닌 파일 1개를 준비합니다.

**1단계. 환자 등록·목록 (REQ-PTNT-001, 002)**

| # | 할 일 | 기대 결과 |
|---|---|---|
| 1-1 | 환자 등록: 홍길동 / 45 / 남성 / 010-1234-5678 | "환자가 등록되었습니다." → 목록에 표시 |
| 1-2 | 김영희 / 30 / 여성, 홍영수 / 70 / 남성 추가 등록 | 목록에 3명 |
| 1-3 | 목록의 연락처 | `010-1234-5678`처럼 하이픈이 붙어 표시 |
| 1-4 | 나이 `0`, `150`으로 등록 | 등록됨 (경계값) |
| 1-5 | 나이 `200`으로 등록 | "나이는 0세 이상 150세 이하여야 합니다." |
| 1-6 | 이름 1자로 등록 | "이름은 2자 이상 30자 이하여야 합니다." |
| 1-7 | 이름 검색 `홍` → Enter | 홍길동, 홍영수 |
| 1-8 | 성별 `여성` 선택 → 검색 버튼 | 김영희 |
| 1-9 | 최소 나이 `40`, 최대 나이 `60` → Enter | 홍길동 |
| 1-10 | 최소 나이 `60`, 최대 나이 `30` → 검색 | "최소 나이는 최대 나이보다 클 수 없습니다." |
| 1-11 | 초기화 | 전체 목록 |

**2단계. 환자 상세·수정 (REQ-PTNT-003, 004)**

| # | 할 일 | 기대 결과 |
|---|---|---|
| 2-1 | 홍길동 상세보기 | 이름(성별), 나이·연락처 표시. 진료기록 목록은 비어 있음 |
| 2-2 | 정보 수정 → 이름 `홍길순`, 번호 `010-9876-5432` | "수정되었습니다." → 상세에 바로 반영 |
| 2-3 | 목록으로 | 목록에도 바뀐 이름·번호 |

**3단계. 진료기록 등록 (REQ-MDR-001)**

| # | 할 일 | 기대 결과 |
|---|---|---|
| 3-1 | 홍길순 상세 → 진료 기록 등록 | 입력 페이지. 차트 번호 예시와 `(png, jpg, 10MB 이하)` 안내 |
| 3-2 | 파일 선택 창 열기 | png·jpg만 고를 수 있음 |
| 3-3 | 사진 선택 | 미리보기 표시 |
| 3-4 | 차트 번호 `CH-20261214-001`, 증상 짧게 → 등록 | "진료 기록이 등록되었습니다." → 목록에 표시 |
| 3-5 | `CH-20261214-002`, 증상 100자 넘게 → 등록 | 등록됨 |
| 3-6 | `CH-20261214-001`로 다시 등록 | "이미 등록된 진료 차트 넘버입니다." |
| 3-7 | 10MB 넘는 사진 | "이미지는 10MB 이하만 업로드할 수 있습니다." |
| 3-8 | png·jpg가 아닌 파일 ("모든 파일"로 바꿔서 선택) | "png 또는 jpeg 이미지만 업로드할 수 있습니다." |
| 3-9 | `media/xray/` 폴더 열기 | 성공한 사진 2장만 uuid 이름으로 저장 (실패한 요청의 사진은 없음) |

**4단계. 진료기록 목록·상세 (REQ-MDR-002, 003)**

| # | 할 일 | 기대 결과 |
|---|---|---|
| 4-1 | 홍길순 상세의 진료기록 순서 | 최신순 (`-002`가 위) |
| 4-2 | 100자 넘는 증상 | 목록에서 `…`로 잘려 표시 |
| 4-3 | 진료기록 상세보기 | AI 예측 API가 생기기 전에는 "Not Found" 알림 |
| 4-4 | Swagger `GET /api/v1/medical-records/{record_id}` | 200, 증상 전체 + `xray_image_url` |
| 4-5 | `xray_image_url`을 브라우저 주소창에 입력 | 업로드한 사진이 열림 |

> 4-3이 Not Found인 이유: 프론트는 진료기록 상세와 AI 예측 결과(`/analyses`)를 연달아 부르는데, 예측 API가 아직 없어 404가 나면 화면을 그리기 전에 멈춥니다. 진료기록 상세 API 자체는 Swagger로 확인하고, 화면은 9장 AI 예측 API를 만든 뒤 확인합니다.

**5단계. 환자 삭제 (REQ-PTNT-005)**

| # | 할 일 | 기대 결과 |
|---|---|---|
| 5-1 | 홍길순 상세 → 삭제 | "관련 데이터가 모두 삭제됨" 경고 팝업 |
| 5-2 | 확인했습니다. | "삭제되었습니다." → 목록에서 사라짐 |
| 5-3 | `media/xray/` 폴더 다시 보기 | 홍길순의 사진 2장이 삭제됨 |
| 5-4 | 주소창에 `/patients/(홍길순 id)` 직접 입력 | 환자를 찾을 수 없다는 오류 |
| 5-5 | 진료기록이 없는 환자 삭제 | 정상 삭제 |

**6단계. 권한**

| # | 계정 | 할 일 | 기대 결과 |
|---|---|---|---|
| 6-1 | 스태프 (개발·연구 부서) | 환자 등록, 진료기록 등록 | "의료진만 이용할 수 있습니다." |
| 6-2 | 스태프 (개발·연구 부서) | 환자 목록·상세·수정·삭제 | 모두 가능 |
| 6-3 | 대기자 | `/patients` 접속 | 홈으로 이동 |
| 6-4 | 로그아웃 상태 | `/patients` 접속 | 로그인 화면으로 이동 |

**정리**

- 남은 환자는 화면의 삭제 버튼으로 지웁니다 (사진도 같이 삭제).
- 테스트 계정은 DBeaver에서 지웁니다: `DELETE FROM users WHERE email = 'doctor.test@example.com';`

### Git 충돌(Conflict)이 나는 기준

Git은 합칠 때 세 버전을 비교합니다: 갈라지기 전의 원래 버전, 내 브랜치 버전, 상대 브랜치 버전. 한쪽만 바꾼 부분은 자동으로 반영하고, 양쪽이 같은 부분을 고쳤을 때만 멈추고 충돌을 냅니다.

| 충돌이 나는 경우 | 예시 |
|---|---|
| 같은 줄을 둘 다 다르게 고침 | 둘 다 맨 위 `from fastapi import ...` 줄에 필요한 것을 추가 |
| 붙어 있는 줄을 각자 고침 | 바뀐 곳 사이에 안 바뀐 줄이 하나도 없으면 같은 덩어리로 봄 → 담당 구역 사이에 빈 줄 2~3줄을 두는 이유 |
| 같은 위치에 둘 다 새 줄을 넣음 | 같은 구역 제목 바로 아래에 둘 다 코드를 넣으면 어느 쪽을 먼저 둘지 모름 |
| 한쪽은 고치고 한쪽은 삭제 | `modify/delete` 충돌 |
| 이미지 같은 바이너리 파일을 둘 다 바꿈 | 줄 단위 비교가 안 돼서 조금만 달라도 충돌 |

- 공백도 변경으로 봅니다. 들여쓰기, 줄 끝 공백, 빈 줄 하나만 달라도 충돌할 수 있습니다.
- 충돌이 안 났다고 코드가 맞는 것은 아닙니다. 다른 줄에 같은 함수를 넣으면 충돌 없이 함수가 두 개가 됩니다.

**충돌을 줄이는 방법**

1. 자주 `git pull origin develop`으로 최신 파일을 받습니다.
2. 뼈대 파일에서는 내 구역만 작성하고, 다른 구역의 주석이나 빈 줄을 지우지 않습니다. 커밋 전에 `git diff`로 내 구역만 바뀌었는지 확인합니다.
3. `import` 줄처럼 함께 고치는 곳에서 충돌이 나면 `Accept Both Changes` 후 중복만 지웁니다.
4. PR을 오래 열어 두지 않습니다. 리뷰 요청이 오면 바로 확인합니다.

---

## 9. AI 폐렴 예측 API

### 예측 결과 응답 (`AIAnalysisResponse`)

```json
{
  "id": 1,
  "record_id": 3,
  "is_pneumonia": true,
  "confidence": 93.25,
  "heatmap_url": "/media/heatmap/3b1f9c.png",
  "ai_model": "resnet18_v1",
  "created_at": "2026-12-14T11:00:00"
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| is_pneumonia | boolean | 폐렴 여부 |
| confidence | number | 예측한 쪽의 확률(%), 0~100, 소수 둘째 자리 |
| heatmap_url | string \| null | Grad-CAM 히트맵 주소 (선택 기능) |
| ai_model | string | 사용한 모델 이름. 결과 재사용 기준 |

- `confidence`는 DB에서 `Decimal`이라 그대로 두면 JSON에 문자열로 나가므로 스키마에서 `float`로 받습니다.
- 폐렴 확률 0.93 → `is_pneumonia: true`, `confidence: 93.0` / 폐렴 확률 0.20 → `is_pneumonia: false`, `confidence: 80.0`

### AI 모델 (`worker/model.py`)

| 함수 | 역할 |
|---|---|
| `load_model()` | 서버가 켜질 때 `app/main.py`의 lifespan에서 한 번만 모델을 메모리에 올림 |
| `predict(path)` | 이미지 경로를 받아 폐렴 여부와 confidence 반환 |
| `make_heatmap(path)` | Grad-CAM 히트맵 이미지 반환 |
| `MODEL_NAME` | DB `ai_model`에 저장할 이름. 모델을 바꾸면 이름도 바꿔야 새로 예측함 |

- 요청마다 모델 파일을 읽으면 3초 안에 응답하기 어려워서, 서버 시작 시 한 번만 불러옵니다.
- 가중치만 저장한 파일(`state_dict`)을 쓰고, `torch.load(..., map_location="cpu", weights_only=True)`로 불러옵니다. `weights_only=True`는 파일 안의 코드가 실행되지 않게 합니다.
- 전처리(크기, 흑백/컬러, 정규화)는 학습 때와 똑같이 맞춥니다. 다르면 결과가 틀어집니다.
- 출력 2개를 `softmax`한 뒤 1번 값을 폐렴 확률로 보고, 기준값 0.5 이상이면 폐렴으로 판정합니다.

### 모델 평가 기준 (NFR-PRED-001)

| 지표 | 기준 | 계산식 |
|---|---|---|
| Recall (민감도) | 0.90 이상 (필수) | TP / (TP + FN) |
| Accuracy | 0.80 이상 (보조) | (TP + TN) / 전체 |

- 폐렴 환자를 정상으로 판정하는 FN이 가장 위험해서 Recall을 우선으로 봅니다.
- 학습에 쓰지 않은 검증 데이터로 혼동행렬을 만들어 두 지표를 계산합니다.

### API 19. AI 폐렴 예측

| 항목 | 내용 |
|---|---|
| 설명 | 진료기록에 저장된 X-Ray 이미지로 폐렴 여부를 예측한다 (REQ-PRED-001) |
| 요청 | `POST /api/v1/medical-records/{record_id}/predict`, 본문 없음 |
| 권한 | `StaffUser` |
| 성공 | 201 새로 예측해서 저장 / 200 같은 진료기록 + 같은 모델의 저장된 결과를 그대로 반환 |

| 실패 | 응답 |
|---|---|
| 403 | `관리자 승인 후 이용할 수 있습니다.` |
| 404 | `진료 기록을 찾을 수 없습니다.` / `X-Ray 이미지 파일을 찾을 수 없습니다.` |
| 503 | `AI 모델이 준비되지 않았습니다.` |

처리 순서:

1. 진료기록과 X-Ray 이미지를 조회합니다.
2. `record_id` + `ai_model == MODEL_NAME`인 결과가 있으면 추론하지 않고 200으로 돌려줍니다.
3. 없으면 이미지 경로를 구해 `predict()`를 호출합니다.
4. `make_heatmap()`으로 히트맵을 만들어 `media/heatmap/{uuid}.png`로 저장합니다.
5. `ai_analysis_results`에 저장하고 201로 응답합니다. DB 저장이 실패하면 히트맵 파일을 지웁니다.

- `predict()`는 CPU를 쓰는 일반 함수라 그대로 부르면 그동안 서버 전체가 멈춥니다. `await run_in_threadpool(predict, path)`로 따로 돌립니다.
- 200과 201은 `Response` 매개변수의 `status_code`를 바꿔서 구분합니다.

### API 20. AI 예측 결과 목록

| 항목 | 내용 |
|---|---|
| 설명 | 진료기록에 대해 수행된 예측 결과를 목록으로 조회한다 (REQ-PRED-002) |
| 요청 | `GET /api/v1/medical-records/{record_id}/analyses` |
| 성공 | 200 `list[AIAnalysisResponse]`, 최신순 |
| 실패 | 404 `진료 기록을 찾을 수 없습니다.` |

- 진료기록은 있는데 결과가 없으면 `[]`을 주고, 프론트는 "저장된 예측 결과가 없습니다."를 보여줍니다.
- 이 API가 없으면 진료기록 상세 화면이 "Not Found" 알림과 함께 제대로 그려지지 않습니다.

### 진행 순서

1. `feature/ai-predict-base_YYMMDD` 브랜치에서 설계 문서와 뼈대를 만들어 `develop`에 merge합니다.
   - `AIAnalysisResponse` 스키마, 빈 apis·services·repositories 파일
   - `worker/model.py`의 `predict()` 입력·출력(`PredictionResult`)을 먼저 정해, 모델 코드가 끝나기 전에도 API를 만들 수 있게 함
   - 마이그레이션: `heatmap_url`을 NULL 허용으로 변경 (히트맵이 선택 사항이라)
2. 뼈대를 받은 뒤 준비합니다.
   ```bash
   git pull origin develop
   uv add torch torchvision pillow   # 처음 추가할 때만. 받는 쪽은 uv sync
   uv sync
   uv run alembic upgrade head
   ```
   모델 가중치 파일(`.pt`)은 드라이브에서 받아 `worker/models/`에 넣습니다. `.gitignore`에 있어 커밋되지 않고, GitHub는 100MB가 넘는 파일을 막습니다.
3. 기능별 브랜치에서 작업합니다.

| 브랜치 | 내용 |
|---|---|
| `feature/ai-model_YYMMDD` | `worker/model.py` 모델 불러오기, 예측, 사용할 모델 결정 |
| `feature/ai-heatmap_YYMMDD` | Grad-CAM 히트맵 생성·저장, 환자 삭제 시 히트맵 파일 삭제 |
| `feature/ai-analyses-list_YYMMDD` | 예측 결과 목록 `GET /analyses` |
| `feature/ai-predict_YYMMDD` | 폐렴 예측 `POST /predict` + 히트맵 연결 |
| `feature/ai-front-test_YYMMDD` | 프론트 결과 표에 ID·히트맵 열 추가, 자동 테스트 |

4. 진료기록 상세 화면에서 `AI 예측 결과보기` → 결과 목록까지 확인한 뒤 `develop → main` PR로 반영합니다.

### 코드 구조

```
worker/
├── model.py                       # load_model, predict, make_heatmap, MODEL_NAME
└── models/                        # 모델 가중치 (.pt), 커밋 안 함
app/
├── main.py                        # + lifespan에서 load_model(), ai_analysis_router 등록
├── core/files.py                  # + media_url_to_path, save_heatmap_image
├── models/ai_analysis_results.py  # heatmap_url NULL 허용
├── schemas/ai_analyses.py         # AIAnalysisResponse
├── repositories/ai_analyses.py    # 저장된 결과 조회·저장, 목록 조회
├── services/ai_analyses.py        # 예측, 목록
└── apis/ai_analyses.py            # /medical-records/{record_id}/predict, /analyses
static/pages.js                    # 예측 결과 표에 ID·히트맵 열 추가
tests/test_ai_analyses.py          # 자동 테스트
```

- 주소는 진료기록 아래(`/medical-records/...`)지만 파일은 `ai_analyses.py`로 따로 둡니다. 진료기록 코드와 한 파일에 몰리지 않게 하기 위함입니다.

**서버 시작 시 모델 불러오기 (`app/main.py`)**

```python
from contextlib import asynccontextmanager

from worker.model import load_model


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_model()     # 서버가 켜질 때 한 번만
    yield


app = FastAPI(lifespan=lifespan)
```

- 모델 파일이 없어도 서버는 켜지고, 예측 요청만 503 `AI 모델이 준비되지 않았습니다.`로 응답합니다.

**`worker/model.py` 함수**

| 함수 | 하는 일 |
|---|---|
| `build_model()` | 학습 때와 같은 구조를 만들고 마지막 층을 출력 2개로 교체. `weights=None`으로 사전학습 가중치는 받지 않음 |
| `load_model()` | `.pt` 파일을 CPU로 불러와 `eval()` 후 전역 변수에 저장 |
| 전처리 | 학습 노트북의 `transforms.Compose([...])`와 똑같이 (크기, 채널 수, 정규화) |
| `predict(image_path)` | 폐렴 확률을 구해 기준값 0.5 이상이면 폐렴 |
| `make_heatmap(image_path)` | Grad-CAM 히트맵 이미지 반환 |

### 모델 고르기

| 기준 | 내용 |
|---|---|
| 성능 | Recall 0.90 이상, Accuracy 0.80 이상 (NFR-PRED-001) |
| 속도 | CPU에서 사진 1장 예측 + 히트맵 + 저장까지 3초 안 (NFR-PRED-002) |
| 서버 적용 | 가중치 파일이 있고, PyTorch로 불러올 수 있는지 (Keras 모델은 TensorFlow가 따로 필요) |
| 크기 | 파일 크기와 메모리 |

- 비교 점수는 모두 같은 test 데이터로 채점된 공식 점수(리더보드)를 기준으로 봅니다.
- 검증 점수는 나누는 방법에 따라 부풀려집니다. 같은 환자의 사진이 학습과 검증에 섞이면 검증이 쉬워집니다.
- 여러 모델·여러 fold를 앙상블하면 점수는 조금 오르지만 CPU에서 3초를 넘을 수 있습니다. 예측 시간을 직접 재고, 정확도를 거의 잃지 않는 선에서 모델 수를 줄입니다.
- 구성을 바꾸면 `MODEL_NAME`도 바꿔야 새 모델로 다시 예측됩니다 (예: `resnet18_v1` → `resnet18_v2`).

### 히트맵 (Grad-CAM)

모델이 사진의 어디를 보고 판단했는지 보여주는 이미지입니다.

1. 마지막 합성곱 블록에 훅(hook)을 걸어 특징맵과 기울기를 꺼냅니다.
2. 예측한 쪽 점수로 `backward()`를 합니다.
3. 기울기 평균 × 특징맵으로 작은 지도를 만들고, 224×224로 키워 사진 위에 빨간색으로 겹칩니다.
4. `save_heatmap_image`로 `media/heatmap/{uuid}.png`에 저장하고 주소를 `heatmap_url`에 넣습니다.

| 결정 | 이유 |
|---|---|
| 모델이 본 224×224 사진 위에 그림 | 전처리(자르기·늘리기)를 원본 좌표로 되돌리기 복잡함 |
| `threading.Lock`으로 한 번에 하나씩 | 같은 모델에 훅이 겹쳐 걸리면 값이 섞임 |
| 훅 제거는 `try/finally` | 중간에 에러가 나도 훅이 남지 않게 |
| 예측은 `no_grad`, 히트맵은 `enable_grad` | 예측에는 기울기가 필요 없고, Grad-CAM은 기울기가 필요 |
| 환자 삭제 시 히트맵 파일도 삭제 | 파일을 만드는 기능을 추가하면 지우는 곳도 같이 고쳐야 서버에 사진이 남지 않음 |

### 테스트

**자동 테스트 (`tests/test_ai_analyses.py`)**

실제 MySQL, 모델 파일, 파일 저장은 가짜(mock)로 바꾸고, API → 인증 의존성 → 서비스 → 응답 스키마 흐름을 검사합니다. DB 없이 돌아가서 나중에 CI에도 쓸 수 있습니다.

```bash
uv run pytest -q tests/test_ai_analyses.py   # AI 예측 테스트만
uv run pytest -q                             # 전체
```

| # | 시나리오 | 기대 결과 |
|---|---|---|
| 1 | 저장된 결과가 없는 진료기록 예측 | 201, 결과 필드·모델명·히트맵 URL·confidence, 예측과 히트맵 생성 1회 |
| 2 | 예측 직후 같은 기록의 결과 목록 | 200, 방금 저장한 결과 포함 |
| 3 | 같은 기록을 같은 모델로 다시 예측 | 200, 기존 결과 반환, 추론과 DB 저장은 다시 하지 않음 |
| 4 | 인증 없이 목록 조회 | 401 |
| 5 | 대기자가 목록 조회 | 403 `관리자 승인 후 이용할 수 있습니다.` |
| 6 | 없는 진료기록 예측 | 404 `진료 기록을 찾을 수 없습니다.` |
| 7 | X-Ray 기록이나 실제 파일이 없음 | 404 `X-Ray 이미지 파일을 찾을 수 없습니다.` |
| 8 | 모델이 준비되지 않음 | 503 `AI 모델이 준비되지 않았습니다.` |
| 9 | 결과가 아직 없는 진료기록의 목록 | 200 `[]` |
| 10 | 없는 진료기록의 목록 | 404 |

**화면 수동 확인 (실제 모델 사용)**

1. `uv run fastapi dev app/main.py`로 서버를 켜고 승인된 회원으로 로그인합니다.
2. 진료기록에 png·jpeg X-Ray가 등록되어 있는지 확인합니다.
3. 진료기록 상세 페이지에서 AI 예측을 요청합니다.
4. 첫 요청은 201, 같은 기록을 다시 요청하면 200(같은 결과 ID)인지 확인합니다.
5. 폐렴 여부, confidence(0~100), 모델 이름, 히트맵 썸네일을 확인합니다. 썸네일을 누르면 새 탭에서 원본이 열립니다.
6. 결과 목록이 최신순인지 확인합니다.
7. 환자를 삭제하면 DB 결과, X-Ray, 히트맵 파일이 모두 지워지는지 확인합니다.

> 실제 모델의 출력은 사진과 가중치에 따라 다릅니다. 정답 판정이 아니라 응답 형식, 상태 코드, 저장과 재사용 동작을 확인합니다.

| 추가로 확인할 것 | 기대 결과 |
|---|---|
| 응답 시간 | 새 예측 약 1초, 재사용은 추론이 없어 수십 ms |
| 동시에 여러 번 예측 | 모두 성공, 훅이 남지 않음 |
| 삭제 표시된 결과만 있을 때 예측 | 재사용하지 않고 201로 새로 예측 (조회 조건에 `is_deleted.is_(False)`) |
| DB 저장 실패 | 방금 만든 히트맵 파일이 남지 않음 |

### 통합 테스트 후 개선

| 문제 | 해결 |
|---|---|
| 화면 시각이 9시간 이르게 보임 | 응답의 `created_at`, `updated_at`을 `...Z`(UTC 표시)로 내보내면 브라우저가 한국 시각으로 바꿔 보여줌. `app/schemas/common.py`의 `UTCDatetime` 타입을 응답 스키마에 적용 |
| pull 후 히트맵 칸이 안 보임 | 브라우저가 예전 JS를 캐시함. `index.html`의 JS·CSS 주소에 `?v=7`처럼 버전을 붙이고, 프론트를 고칠 때마다 숫자를 올림 |
| 차트 번호가 겹치거나 형식이 제각각 | 비우면 서버가 `CH-YYYYMMDD-0001`(한국 날짜 + 4자리 순번)로 발급. UTC로 만들면 오전 0~9시 등록이 전날 번호를 받음 |
| pytest 경고 | `declarative_base`를 `sqlalchemy.orm`에서 import |
| 이전 버튼 이름이 모호함 | `환자 목록으로`, `진료 기록 목록으로`처럼 어디로 가는지 드러나게 |
| macOS의 `.DS_Store`가 미추적 파일로 보임 | `.gitignore`에 추가 |

### 진행하며 알게 된 점

- `.pt`, `.pth`는 학습이 끝난 모델의 가중치를 저장한 파일입니다. `state_dict`로 저장하면 구조 코드가 따로 있어야 하고, 학습 때와 구조가 한 줄이라도 다르면 `load_state_dict`에서 에러가 납니다.
- 서버의 전처리는 학습 때와 똑같아야 합니다. 정규화를 하나만 더 넣어도 정확도가 크게 떨어집니다.
- 노트북 점수와 서버 조건은 다릅니다. 서버에서는 응답 시간, 파일 크기, 메모리도 기준입니다.
- 학습 노트북을 통째로 옮기지 않습니다. 서버에는 모델 구조, 전처리, 예측만 필요합니다.
- CPU를 많이 쓰는 함수는 `async` 서버를 멈추게 합니다. `run_in_threadpool`로 따로 돌립니다.
- 모델은 배운 것 밖의 질문에도 답을 냅니다. 결과 화면에 "참고용" 안내를 두는 것이 좋습니다.
- 커밋 메시지는 한글로, `feat: ` 뒤 띄어쓰기를 맞춥니다. 반환 타입을 적었으면 `response_model=`은 중복이라 빼서 한 가지 방식으로 통일합니다.

---

## 10. 프론트 연결과 앱 실행 화면

### 진행 순서

1. AI Agent(Claude Code 등)로 `static/apis.js`가 부르는 주소·메서드 20개와 `app/apis/*.py` 라우트를 하나씩 대조합니다.
2. `fastapi run app/main.py`로 앱을 실행하고, 화면에서 20개 API를 직접 호출해 확인합니다.
3. 확인 중 발견한 문제를 고쳐 `develop`에 merge합니다.
4. API별 실행 화면을 캡처해 `docs/images/day07/`에 넣고 실행 화면 문서를 씁니다.
5. `develop → main` PR로 반영합니다.

> `fastapi dev`는 개발 모드라 코드를 바꾸면 자동으로 다시 시작하고, `fastapi run`은 운영 모드라 다시 시작하지 않습니다. 개발 중에는 `dev`, 확인·제출용 실행은 `run`을 씁니다.

### API 연결 구조

```
templates/*.html (버튼·폼)
  → static/pages.js (입력값 읽기, 결과를 화면에 그리기)
    → static/apis.js (fetch로 /api/v1/... 요청, Authorization 헤더에 액세스 토큰)
      → app/apis/*.py (라우터) → services → repositories → DB
```

- `apis.request()`가 모든 요청의 공통 통로입니다. 401이 오면 `/users/refresh`로 토큰을 다시 받고 원래 요청을 다시 보냅니다.
- 처음부터 `apis.js`의 주소·요청 필드·응답 필드에 맞춰 API를 설계했기 때문에, 이 단계에서는 프론트 코드를 거의 고치지 않고 연결됩니다.
  - 예: 환자 응답은 DB 컬럼 `phone`을 프론트가 읽는 `phone_number`로 이름만 바꿔 내보냅니다.
  - 예: 진료기록 등록은 프론트가 `FormData`로 파일과 함께 보내서 서버도 `Form()`, `UploadFile`로 받습니다.

### 연결하면서 맞춘 것

| 내용 | 맞춘 쪽 |
|---|---|
| 비밀번호 변경 요청 필드 이름을 `current_password`로 | 서버 |
| 로그아웃에서 로그인 확인 제거 (토큰 만료 후에도 로그아웃 가능) | 서버 |
| 대기자도 마이페이지 접근, 비밀번호 보기 아이콘 | 프론트 |
| 환자·진료기록 오류 문구를 한글로, 검색 방식 정리 | 서버·프론트 |
| AI 예측 결과 표에 ID·히트맵 열 추가 | 프론트 |
| 차트 번호 자동 발급 (입력칸을 선택 입력으로) | 서버·프론트 |
| 시각을 한국 시간으로 표시(UTC 표시), 휴대폰 번호 `010` 규칙, 버튼 이름, JS·CSS 캐시 버전 | 서버·프론트 |

### API별 실행 화면 확인

| # | 기능 | 화면에서 하는 일 | 기대 결과 | 연결 |
|---|---|---|---|---|
| 1 | 회원가입 | 상단 메뉴 → 회원가입, 정보 입력 후 "가입하기" | 201, "회원가입이 완료되었습니다." 후 로그인 화면. 권한 `pending` | `signup.html` → `pages.handleSignup` → `apis.signup()` |
| 2 | 로그인 | 이메일·비밀번호 입력 후 "로그인" | 200, 액세스 토큰은 `localStorage`, 리프레시 토큰은 쿠키. 상단에 `이름(부서)` 표시, 관리자는 "회원 관리" 메뉴 | `login.html` → `pages.handleLogin` → `apis.login()` |
| 3 | 토큰 재발급 | 버튼 없음. `localStorage` 토큰을 틀린 값으로 바꾼 뒤 환자 목록으로 이동 | 401 → `/users/refresh` 200 → 재요청 200. 로그아웃되지 않고 화면 정상 | `apis.request()` (401 처리) |
| 4 | 로그아웃 | 상단 오른쪽 "로그아웃" | 200, 쿠키·토큰 삭제 후 로그인 화면 | `app.js` `logout()` → `apis.logout()` |
| 5 | 내 정보 조회 | 상단 `이름(부서)` 클릭 | 200, 이메일·이름·부서·성별·휴대폰 번호·권한 | `my-page.html` → `pages.renderMyPage` → `apis.getMe()` |
| 6 | 내 정보 수정 | 마이페이지 "정보 수정"에서 부서·번호 변경 | 200, 내 정보와 상단 `이름(부서)` 갱신 | `pages.handleUpdateMe` → `apis.updateMe()` |
| 7 | 비밀번호 변경 | 현재·새 비밀번호 입력 | 200, "비밀번호가 변경되었습니다." 규칙 위반이면 오류 문구 | `pages.handleUpdatePassword` → `apis.updatePassword()` |
| 8 | 회원 탈퇴 | "회원 탈퇴" → 확인 | 204, 로그아웃 후 로그인 화면 | `pages.handleDeleteMe` → `apis.deleteMe()` |
| 9 | 회원 목록 | 관리자 → "회원 관리", 검색·부서 필터 | 200, 검색어는 `?query=`로 요청. 내 계정 권한 칸은 잠김 | `admin-users.html` → `pages.renderAdminUsers` → `apis.adminGetUsers()` |
| 10 | 권한 변경 | 권한 드롭다운에서 `승인대기` → `일반회원` | 200, 목록 새로 고침. 승인된 회원은 환자 관리 사용 가능 | `pages.handleRoleUpdate` → `apis.adminUpdateUserRole()` |
| 11 | 환자 등록 | 환자 관리 → "환자 등록" (의료진만) | 201, "환자가 등록되었습니다." 후 목록 | `patient-create.html` → `pages.handlePatientCreate` → `apis.createPatient()` |
| 12 | 환자 목록 | 이름 검색, 성별·나이 필터 | 200, 검색어는 `?name=`으로 요청 | `patients.html` → `pages.renderPatients` → `apis.getPatients()` |
| 13 | 환자 상세 | "상세보기" | 200, 이름·성별·나이·연락처와 진료기록 목록 | `patient-detail.html` → `pages.renderPatientDetail` → `apis.getPatient()` |
| 14 | 환자 수정 | "정보 수정" 창에서 연락처 변경 | 200, 바뀐 값으로 갱신 (나이·성별은 수정 불가) | `pages.handlePatientUpdate` → `apis.updatePatient()` |
| 15 | 환자 삭제 | "삭제" → "확인했습니다." | 200, 진료기록·AI 결과와 X-Ray·히트맵 파일까지 삭제 후 목록 | `pages.handlePatientDelete` → `apis.deletePatient()` |
| 16 | 환자별 진료기록 목록 | 환자 상세 아래 "진료 기록 목록" | 200, ID·차트 번호·증상·등록일 (한국 시각) | `pages.renderPatientDetail` → `apis.getPatientMedicalRecords()` |
| 17 | 진료기록 등록 | "진료 기록 등록", 증상 입력, X-Ray 선택(미리보기), 차트 번호는 비움 | 201, 차트 번호 `CH-YYYYMMDD-0001` 자동 발급 | `record-create.html` → `pages.handleRecordCreate` → `apis.createMedicalRecord()` (`FormData`) |
| 18 | 진료기록 상세 | 진료기록 "상세보기" | 200, 차트 번호·증상·등록일과 X-Ray 이미지 | `record-detail.html` → `pages.renderRecordDetail` → `apis.getMedicalRecord()` |
| 19 | AI 폐렴 예측 | "AI 예측 결과보기" | 201, "AI 예측이 완료되었습니다." 약 2초 안. 다시 누르면 200으로 재사용 (표 1줄 그대로) | `pages.handlePredict` → `apis.predictPneumonia()` → `worker/model.py` |
| 20 | AI 예측 결과 목록 | 진료기록 상세를 열 때마다 자동 | 200, ID·수행 일시·폐렴 여부·Confidence·히트맵 썸네일·모델. Positive는 빨간 줄로 강조 | `pages.renderRecordDetail` → `apis.getMedicalRecordAnalyses()` |

### 캡처 방법

- 입력 → 결과 두 장이 필요한 화면(가입, 로그인, 환자 등록·수정·삭제, 진료기록 등록, 예측·재예측)은 2장을 찍습니다.
- 같은 창 크기(예: 1280×860)로 찍고 아래쪽 빈 여백은 잘라냅니다.
- 토큰 재발급은 화면에 보이지 않는 기능이라, 만료된 토큰을 넣고 요청 순서(401 → refresh 200 → 재요청 200)를 함께 보여줍니다.
- 파일 이름은 `번호_기능_상태.png` (예: `01_signup_form.png`, `01_signup_done.png`)로 맞춥니다.

### 테스트 데이터와 개인정보

- 캡처 전용 계정(관리자, 일반회원)과 테스트 환자를 따로 만들어 씁니다.
- 비밀번호 칸은 가린 상태로만 캡처하고, 이름·연락처는 `010-0000-07xx` 같은 테스트 값만 씁니다.
- 캡처가 끝나면 계정, 환자, 진료기록, AI 결과와 X-Ray·히트맵 파일까지 모두 지웁니다.

### 브랜치 정리

merge가 끝나고 더 작업하지 않을 브랜치는 정리합니다.

**GitHub에서**

1. 저장소의 `Branches` 메뉴를 엽니다.
2. merge된(보라색 아이콘) 내 브랜치만 휴지통 아이콘으로 지웁니다.
3. 잘못 지웠으면 새로고침 전까지 되돌릴 수 있습니다. PR이 있던 브랜치는 PR 페이지 아래 `Restore branch`로도 살릴 수 있습니다.

**로컬에서**

```bash
git status                       # 지울 브랜치에 커밋 안 한 파일이 없는지 확인
git switch develop
git pull origin develop
git branch -d feature/기능명_YYMMDD
git fetch --prune                # 원격에서 지운 브랜치를 로컬 목록에서도 정리
```

### 진행하며 알게 된 점

- API를 프론트 기준으로 설계하면 연결 단계가 가벼워집니다. 처음부터 `apis.js`의 주소·필드에 맞춘 덕분에 프론트 코드를 고치지 않고 실행 확인만으로 끝납니다.
- 화면에 안 보이는 기능(토큰 재발급)은 확인 방법을 따로 만들어야 합니다.
- 캡처 문서도 개인정보를 신경 씁니다. 실제 계정 대신 캡처 전용 계정을 만들고 끝나면 지웁니다.
- AI가 코드를 써 줘도 내가 이해하고 있어야 리뷰를 하거나 받을 수 있습니다.
- 사소한 지적(이름, 공백, 주석)은 Approve + 코멘트로 넘기고, 동작이나 요구사항에 영향이 있는 것만 Request changes로 남기면 리뷰가 빨라집니다.

---

## 11. Docker

### Docker란

팀 프로젝트를 하다 보면 내 컴퓨터에서는 문제없이 돌아가는데, 윈도우 노트북을 쓰는 팀원 컴퓨터에서는 안 돌아가는 일이 생깁니다. Docker는 실행 환경 자체를 통째로 담아서 어디서든 똑같이 실행할 수 있게 도와주는 도구입니다.

### 핵심 개념

| 개념 | 설명 |
|---|---|
| 이미지 | 컨테이너를 만들기 위한 설계도. 코드, 라이브러리, 설정이 모두 들어 있음. 한 번 만들면 내용이 바뀌지 않아서, 코드나 설정을 바꾸면 이미지도 다시 만들어야 함 |
| 컨테이너 | 이미지를 실제로 실행한 것. 이미지 하나로 컨테이너를 여러 개 띄울 수 있음. 컨테이너를 삭제하면 안에서 생긴 데이터도 모두 삭제됨 |
| Dockerfile | 이미지를 어떻게 만들지 적어 두는 파일. 요리 레시피 같은 개념 |
| Docker Hub | 이미지를 올리고 내려받는 저장소. 허깅페이스와 비슷한 느낌 |
| 포트 연결 | 컨테이너는 내 컴퓨터와 격리된 공간이라 바로 접속할 수 없음. 내 컴퓨터 포트와 컨테이너 포트를 연결해야 브라우저에서 접속 가능 |
| 볼륨 | 컨테이너 밖에 데이터를 두는 저장 공간. 컨테이너를 지워도 DB 데이터 같은 것을 유지할 때 씀 |

### Dockerfile

이미지 만드는 순서를 한 줄씩 적은 파일입니다. 확장자 없이 `Dockerfile`이라고 만들면 알아서 인식합니다.

```dockerfile
# 어떤 이미지를 기반으로 시작할지
FROM python:3.13-slim

# 컨테이너 안에서 작업할 폴더 지정
WORKDIR /app

# 현재 폴더의 파일을 컨테이너 작업 폴더로 모두 복사
COPY . .

# 이미지를 만들 때 실행할 명령 (빌드할 때 한 번만 실행됨)
RUN pip install "fastapi[standard]" sqlalchemy pymysql cryptography

# 컨테이너를 켤 때 실행할 명령 (RUN과 달리 켤 때마다 실행됨)
# 호스트를 0.0.0.0으로 해야 컨테이너 밖에서 접속 가능
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

| 명령 | 언제 실행 | 하는 일 |
|---|---|---|
| `FROM` | 빌드 | 기반 이미지 선택 |
| `WORKDIR` | 빌드 | 작업 폴더 지정 (없으면 만듦) |
| `COPY` | 빌드 | 내 컴퓨터 파일을 이미지 안으로 복사 |
| `RUN` | 빌드 | 패키지 설치 같은 명령을 한 번 실행 |
| `EXPOSE` | 빌드 | 이 컨테이너가 쓰는 포트를 표시 (실제 연결은 `-p`) |
| `CMD` | 컨테이너 켤 때마다 | 앱 실행 명령 |

> `CMD`의 목록은 항목마다 쉼표로 구분합니다. `"main:app" "--host"`처럼 쉼표가 빠지면 두 글자가 하나로 붙어서 실행이 안 됩니다.

### 이미지 빌드와 실행

```bash
docker build -t fastapi .
```

- 현재 폴더(`.`)에서 Dockerfile을 찾아 `fastapi`라는 태그를 단 이미지를 만듭니다.
- `docker images`에서 REPOSITORY 열에 `fastapi`가 보이면 빌드 성공입니다.

```bash
docker run -p 8000:8000 fastapi
```

- `fastapi` 이미지를 컨테이너로 실행합니다.
- `-p <내 컴퓨터 포트>:<컨테이너 포트>`로 포트를 연결합니다.
- `--name 이름`을 붙이면 컨테이너 이름을 정할 수 있고, 안 붙이면 Docker가 이름을 랜덤으로 짓습니다.

**컨테이너 관리 명령어**

| 명령어 | 하는 일 |
|---|---|
| `docker images` | 만든 이미지 목록 |
| `docker ps` | 지금 실행 중인 컨테이너만 |
| `docker ps -a` | 멈춘 것까지 전부 |
| `docker stop 컨테이너ID` | 실행 중인 컨테이너 멈추기 |
| `docker rm 컨테이너ID` | 컨테이너 삭제. ID는 `docker ps -a`에서 확인. 실행 중이면 `docker stop` 먼저 |
| `docker logs 컨테이너ID` | 컨테이너 출력(로그) 보기 |

### Docker Compose

컨테이너 여러 개를 한 번에 관리하는 도구입니다. `docker-compose.yml`에 적어 두고 명령어 한 줄로 켜고 끌 수 있습니다.

```yaml
services:
  api:
    build: .            # 현재 폴더의 Dockerfile로 이미지 만들기
    ports:
      - 9000:8000       # 내 컴퓨터 9000 → 컨테이너 8000

  db:
    image: mysql:8.0    # Docker Hub의 이미지를 그대로 사용
    environment:
      MYSQL_ROOT_PASSWORD: pw1234
      MYSQL_DATABASE: fastapi
```

- 같은 compose 안의 컨테이너끼리는 서비스 이름만으로 접속할 수 있습니다. 위 예시에서 api는 DB 주소를 `localhost`가 아니라 `db`로 씁니다.

| 명령어 | 하는 일 |
|---|---|
| `docker compose up -d` | 파일에 적힌 컨테이너 전부 실행 (`-d`: 백그라운드) |
| `docker compose up -d --build` | 코드가 바뀌어 이미지를 다시 빌드해야 할 때 |
| `docker compose ps` | compose로 띄운 컨테이너 상태 |
| `docker compose logs -f 서비스이름` | 서비스 로그를 계속 보기 |
| `docker compose down` | 컨테이너를 멈추고 삭제 (`-v`를 붙이면 볼륨 데이터까지 삭제) |

**실행 중인 컨테이너 안에 들어가기**

```bash
docker exec -it docker-db-1 bash
mysql -u root -p        # 안에서 MySQL 접속
exit                    # 나오기
```

- 컨테이너 이름은 `폴더이름-서비스이름-번호`로 자동으로 붙습니다. `docker` 폴더에서 compose를 실행했다면 db 서비스는 `docker-db-1`입니다.

### 프로젝트에 적용하기

**`app/Dockerfile`**

```dockerfile
FROM python:3.13-slim

# asyncmy 컴파일용 gcc (slim 이미지에는 없음)
RUN apt-get update && apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*
RUN pip install uv

WORKDIR /app

# 의존성 먼저 설치: 코드만 바뀌면 이 단계는 캐시를 씀
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .

EXPOSE 8000
CMD ["uv", "run", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- 앱이 `app/`뿐 아니라 `worker/`(AI 모델), `static/`(프론트)도 쓰므로 빌드는 프로젝트 루트에서 합니다: `docker build -f app/Dockerfile -t ai-health .`
- `pyproject.toml`과 `uv.lock`을 먼저 복사해 설치하면, 코드만 바꿨을 때 패키지 설치 단계를 다시 하지 않아 빌드가 빨라집니다.
- 리눅스에서 기본으로 받는 torch는 GPU(CUDA)용이라 이미지가 매우 커집니다. CPU 전용 torch를 쓰도록 `pyproject.toml`에 설정하면 크기가 크게 줄어듭니다.

**`.dockerignore` (프로젝트 루트)**

빌드할 때 이미지에 넣지 않을 파일입니다. 빌드 기준 폴더가 루트라서 루트에 둡니다.

```
.env
.env.*
!.env.example
.venv
__pycache__
*.pyc
.pytest_cache
.git
.gitignore
.vscode
.idea
.DS_Store
docs
tests
media
*.pt
*.pth
Dockerfile*
docker-compose*.yml
```

| 제외 대상 | 이유 |
|---|---|
| `.env` | 비밀 값이 이미지에 들어가지 않게. 실행할 때 `--env-file .env`로 전달 |
| `.venv`, 캐시 | 내 컴퓨터용 가상환경은 컨테이너에서 쓸 수 없음 |
| `*.pt`, `*.pth` | AI 모델 파일은 실행할 때 볼륨으로 연결 |
| `media` | 업로드 파일은 볼륨으로 연결 |
| `docs`, `tests`, `.git` | 실행에 필요 없음 |

**컨테이너 하나로 실행**

```bash
docker run --rm -p 8000:8000 --env-file .env \
  -v "$PWD/worker/models:/app/worker/models:ro" ai-health
```

- 모델 파일은 이미지에 없으므로 `-v`로 로컬 `worker/models`를 연결합니다. 없으면 예측 API가 503입니다.

**`docker-compose.yml` (FastAPI + MySQL)**

```yaml
services:
  fastapi:
    build:
      context: .
      dockerfile: app/Dockerfile
    command: sh -c "uv run --no-dev alembic upgrade head && uv run --no-dev uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
    ports:
      - "8000:8000"
    env_file: .env
    environment:
      DB_HOST: mysql          # compose 안에서는 서비스 이름으로 접속
      DB_PORT: 3306
    volumes:
      - ./app:/app/app
      - ./alembic:/app/alembic
      - ./worker:/app/worker
      - ./static:/app/static
      - ./media:/app/media
      - venv_volume:/app/.venv
    depends_on:
      mysql:
        condition: service_healthy

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD:?}
      MYSQL_DATABASE: ${DB_NAME}
      MYSQL_USER: ${DB_USER}
      MYSQL_PASSWORD: ${DB_PASSWORD:?}
    ports:
      - "3306:3306"
    volumes:
      - mysql_volume:/var/lib/mysql
    healthcheck:
      test: ["CMD-SHELL", "mysqladmin ping -h localhost -p$$MYSQL_ROOT_PASSWORD"]
      interval: 5s
      retries: 10

volumes:
  mysql_volume:
  venv_volume:
```

| 설정 | 이유 |
|---|---|
| `command`에서 `alembic upgrade head` 먼저 | 켤 때마다 마이그레이션을 자동 적용 |
| `environment`로 `DB_HOST`만 덮어씀 | 로컬 `.env`(`localhost`)를 그대로 쓰면서 compose 안에서는 `mysql`로 접속 |
| 폴더별 볼륨 (`./app:/app/app`) | `./app:/app`으로 연결하면 `/app` 바로 아래에 `main.py`가 놓여 `app.main`을 못 찾음 |
| `venv_volume:/app/.venv` | `.dockerignore`는 빌드에만 적용됨. 볼륨으로 연결한 로컬 `.venv`가 컨테이너 것을 덮어쓰지 않게 막음 |
| `depends_on` + `service_healthy` | MySQL이 준비된 뒤에 FastAPI를 켬 |
| `${DB_PASSWORD:?}` | `.env`에 값이 없으면 바로 에러를 내서 빈 비밀번호로 켜지는 일을 막음 |
| `mysql_volume` | 컨테이너를 지워도 DB 데이터 유지 |
| healthcheck의 `$$` | compose가 아니라 컨테이너 안의 환경변수를 쓰라는 뜻 |

```bash
docker compose up --build      # 처음 실행, 또는 Dockerfile·패키지가 바뀌었을 때
docker compose ps              # 두 컨테이너 모두 healthy인지 확인
```

- 브라우저에서 `http://localhost:8000`(화면), `http://localhost:8000/docs`(Swagger)로 확인합니다.
- `--reload`와 볼륨 연결 덕분에 코드를 고치면 컨테이너를 다시 빌드하지 않아도 바로 반영됩니다.

---

## 12. 동시성 문제와 Redis

### 도커 볼륨 다시 보기

컨테이너를 지우면 안에서 생긴 데이터도 함께 지워집니다. 볼륨은 데이터를 컨테이너 밖에 두어서 이 문제를 막습니다. 쓰는 곳은 크게 두 가지입니다.

| 용도 | 연결 | 설명 |
|---|---|---|
| DB 데이터 유지 | `db_data:/var/lib/mysql` | MySQL이 데이터를 쓰는 폴더를 이름 있는 볼륨에 연결. 컨테이너를 지우고 다시 띄워도 테이블과 데이터가 남음 |
| 코드 동기화 | `.:/app` | 내 컴퓨터의 프로젝트 폴더를 컨테이너의 `/app`에 연결. 로컬에서 코드를 고치면 컨테이너 안 코드도 바로 바뀜 |

```yaml
services:
  api:
    build: .
    command: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
    volumes:
      - .:/app            # 코드 동기화
  db:
    image: mysql:8.0
    volumes:
      - db_data:/var/lib/mysql   # DB 데이터 유지

volumes:
  db_data:
```

- 코드 동기화는 `--reload`와 함께 써야 효과가 있습니다. 파일이 바뀌면 서버가 알아서 다시 켜져서 이미지를 다시 빌드하지 않아도 됩니다.
- 이 프로젝트처럼 패키지 구조가 `app/` 아래에 있으면 `./app:/app/app`처럼 폴더 단위로 연결합니다 (11장).

### 동시성 문제

지금까지의 예측 API는 요청을 받은 FastAPI가 직접 모델을 돌리고, 결과가 나올 때까지 기다렸다가 응답합니다. 혼자 테스트할 때는 문제가 없지만, 여러 사람이 동시에 예측을 누르면 문제가 생깁니다.

햄버거 가게로 비유하면, 계산대 직원이 주문을 받자마자 직접 주방에 들어가 햄버거를 만드는 구조입니다. 손님이 몰리면 계산대가 멈춥니다. 보통은 계산대가 주문서만 주방에 넘기고, 주방은 들어온 순서대로 만들고, 손님은 번호표를 받고 기다립니다.

| 문제 | 설명 |
|---|---|
| 무거운 추론이 API 안에서 실행 | 추론이 CPU를 오래 차지해 다른 API(로그인, 목록 조회)까지 느려짐 |
| 중복 저장 | 같은 진료기록에 두 요청이 동시에 오면 둘 다 "저장된 결과 없음"을 보고 각자 추론해 결과가 두 번 저장됨 (확인과 저장 사이의 경쟁 상태) |
| 동시 추론 개수 제한 없음 | 요청 수만큼 모델이 동시에 돌아 메모리가 부족해질 수 있음 |
| 긴 HTTP 대기 | 추론이 끝날 때까지 연결을 붙잡고 있어 타임아웃이 나기 쉬움 |
| API와 모델이 묶여 있음 | 모델을 바꾸거나 늘리려면 API 서버 전체를 다시 띄워야 함 |

### 큐로 해결하기

API는 일을 직접 하지 않고 큐에 넣기만 하고, 별도의 추론 워커가 큐에서 하나씩 꺼내 처리합니다.

```
FastAPI ──enqueue──▶ [Task1][Task2][Task3] ──dequeue──▶ Inference Worker
```

- 큐에 넣는 것을 enqueue, 꺼내는 것을 dequeue라고 합니다.
- 워커 수만큼만 추론이 동시에 돌아서 메모리 사용이 일정해집니다.
- API는 큐에 넣고 바로 다음 요청을 받을 수 있습니다.

이렇게 "무슨 일이 생겼다"는 신호(이벤트)를 중심으로 서비스끼리 주고받는 방식을 이벤트 기반 아키텍처(EDA)라고 합니다.

| 용어 | 이 프로젝트에서 |
|---|---|
| 이벤트 | "이 진료기록을 예측해 주세요"라는 요청 |
| 프로듀서 (생산자) | 이벤트를 만들어 큐에 넣는 FastAPI |
| 컨슈머 (소비자) | 큐에서 꺼내 처리하는 추론 워커 |
| 브로커 | 큐를 보관하고 전달하는 Redis |
| 작업 큐 | 처리를 기다리는 작업이 줄 서 있는 곳 |

| 비교 | 동기 방식 | 이벤트 방식 |
|---|---|---|
| 추론 위치 | API 서버 안 | 별도 워커 |
| API 응답 | 추론이 끝난 뒤 | 큐에 넣은 직후 |
| 동시 추론 수 | 요청 수만큼 | 워커 수만큼 |
| 확장 | API 서버 통째로 | 워커만 늘림 |
| 복잡도 | 낮음 | 브로커, 워커, 상태 관리가 더 필요 |

### 요청과 응답은 어떻게 짝을 맞출까

큐를 쓰면 질문이 하나 생깁니다. FastAPI의 코루틴 여러 개가 각자 작업을 큐에 넣었는데, 워커가 처리한 결과를 어떤 코루틴에게 돌려줘야 하는지 어떻게 알까요?

답은 작업마다 고유한 ID(`task_id`)를 붙이는 것입니다. 결과를 받는 방법은 두 가지입니다.

| 방법 | 흐름 | 특징 |
|---|---|---|
| 202 + 폴링 | API가 `task_id`와 함께 202 Accepted를 바로 응답 → 프론트가 상태 조회 API를 주기적으로 호출 → DONE이면 결과 표시 | HTTP 연결을 오래 붙잡지 않음. 프론트 수정이 필요 |
| Pub/Sub 대기 | API 코루틴이 `task_id` 채널을 구독한 뒤 큐에 넣음 → 워커가 끝나면 그 채널에 결과를 발행 → 코루틴이 결과를 받아 응답 | 기존 API 응답 형식(201/200)을 그대로 유지. 일정 시간 안에 결과가 없으면 504 |

FastAPI의 `BackgroundTasks`도 응답 뒤에 일을 처리할 수 있지만, 같은 서버 프로세스 안에서 돌아서 추론처럼 무거운 일에는 맞지 않습니다. 서버가 꺼지면 작업도 사라집니다.

### Redis란

Redis는 Remote Dictionary Server의 줄임말입니다. 이름 그대로 원격에 있는 딕셔너리, 즉 키-값 저장소입니다.

| 특징 | 설명 |
|---|---|
| 메모리 기반 | 데이터를 메모리에 두어 매우 빠름 |
| 키-값 구조 | 파이썬 딕셔너리처럼 키로 값을 저장하고 꺼냄 |
| 별도 서버 | 여러 프로세스(API, 워커)가 같은 Redis에 접속해 데이터를 공유 |
| 다양한 자료구조 | 문자열, 리스트, 해시, Pub/Sub, 스트림 등 |

왜 파이썬 딕셔너리나 `asyncio.Queue`가 아니라 Redis일까요? 파이썬 변수는 그 프로세스 메모리 안에만 있어서, API 서버와 워커처럼 서로 다른 프로세스(컨테이너)는 같은 큐를 볼 수 없습니다. 여러 프로세스가 함께 쓰는 메모리가 필요하고, 그 역할을 Redis가 합니다.

| Redis 자료구조 | 명령 | 쓰는 곳 |
|---|---|---|
| 리스트 | `LPUSH` / `BRPOP` | 작업 큐. 왼쪽에 넣고 오른쪽에서 꺼내서 먼저 들어온 순서대로 처리. `BRPOP`은 큐가 비어 있으면 들어올 때까지 기다림 |
| 해시 | `HSET` / `HGETALL` | 작업 상태 (`status`, `record_id`, 결과) 저장 |
| 문자열 | `SET key value NX EX 300` | 중복 요청을 막는 락. 키가 없을 때만 저장(NX)하고 300초 뒤 자동 삭제(EX) |
| Pub/Sub | `SUBSCRIBE` / `PUBLISH` | 작업이 끝났다는 알림 전달 |
| 스트림 | `XADD` / `XREADGROUP` | 메시지 기록이 남는 큐. 재처리가 필요할 때 |

### Pub/Sub

Pub/Sub은 발행(Publish)과 구독(Subscribe)으로 메시지를 주고받는 방식입니다. 라디오 방송처럼 채널을 듣고 있는 쪽에만 메시지가 전달됩니다.

| 동작 | 설명 |
|---|---|
| `SUBSCRIBE 채널` | 그 채널에 메시지가 올 때까지 기다림 |
| `PUBLISH 채널 메시지` | 채널에 메시지를 보냄. 반환값은 메시지를 받은 구독자 수 |

```bash
# 터미널 1
redis-cli SUBSCRIBE news
# 터미널 2
redis-cli PUBLISH news "hello"   # (integer) 1  ← 구독자 1명이 받음
```

- 이 프로젝트에서는 API 코루틴이 구독자, 워커가 발행자입니다.
- 구독하기 전에 발행된 메시지는 받을 수 없습니다. 그래서 API는 큐에 넣기 전에 먼저 구독해야 결과를 놓치지 않습니다.
- Pub/Sub 메시지는 저장되지 않습니다. 기록이 필요하면 해시나 스트림을 함께 씁니다.

| 브로커 비교 | 특징 |
|---|---|
| Redis | 설정이 간단하고 빠름. 큐, 락, 상태 저장을 한 곳에서 처리 |
| RabbitMQ | 메시지 전달 보장, 라우팅 기능이 풍부한 전용 메시지 브로커 |
| Kafka | 대용량 이벤트를 기록으로 남기고 여러 소비자가 다시 읽을 수 있음 |
| Celery, RQ, arq | 브로커 위에서 작업 큐를 쉽게 쓰게 해 주는 파이썬 라이브러리 |

이 프로젝트 규모에서는 Redis 하나로 큐, 락, 상태, 알림을 모두 처리할 수 있어서 Redis를 고릅니다.

### 이 프로젝트에 적용하기

#### 구성 요소

| 구성 요소 | 역할 |
|---|---|
| nginx | 요청을 받아 FastAPI로 전달, 정적 파일 제공 |
| FastAPI | 요청 검증, 저장된 결과 확인, 작업 등록 (프로듀서) |
| Redis | 작업 큐, 작업 상태, 락, 결과 알림 (브로커) |
| AI 워커 | 모델을 한 번 불러 두고 큐에서 작업을 꺼내 추론 (컨슈머) |
| MySQL | 진료기록, X-Ray, 예측 결과 저장 |
| 공유 볼륨 | 업로드한 X-Ray와 히트맵 파일을 API와 워커가 함께 사용 |

#### Redis 키 설계

| 키 | 자료구조 | 내용 |
|---|---|---|
| `ai:predict:queue` | 리스트 | 대기 중인 `task_id` |
| `ai:task:{task_id}` | 해시 | `status`, `record_id`, `model`, 결과, 에러 메시지. 끝나면 1시간 뒤 삭제 |
| `ai:lock:{record_id}:{model}` | 문자열 | 같은 진료기록·같은 모델의 중복 요청 방지. TTL 300초 |
| `ai:predict:result:{task_id}` | Pub/Sub 채널 | 작업 완료 알림 (Pub/Sub 대기 방식일 때) |

작업 상태는 `PENDING → PROCESSING → DONE` 또는 `FAILED`로 바뀝니다.

#### 처리 순서

1. 프론트가 예측 API를 호출한다.
2. FastAPI가 권한과 진료기록을 확인한다.
3. 같은 진료기록·같은 모델로 저장된 결과가 있으면 바로 돌려준다 (재사용).
4. `SET NX EX`로 락을 잡는다. 이미 락이 있으면 진행 중인 `task_id`를 돌려준다.
5. 작업 해시를 `PENDING`으로 만들고 `task_id`를 큐에 넣는다.
6. 202와 `task_id`를 응답한다. (Pub/Sub 대기 방식이면 결과 채널을 기다린다.)
7. 워커가 `BRPOP`으로 작업을 꺼내 상태를 `PROCESSING`으로 바꾼다.
8. 워커가 추론하고 히트맵을 공유 볼륨에 저장한다.
9. 결과를 저장하고 상태를 `DONE`(실패하면 `FAILED`)으로 바꾼 뒤 락을 지운다.
10. 프론트가 상태 조회로 결과를 받아 화면에 보여준다.

#### 프로듀서 (FastAPI)

```python
import uuid
import redis.asyncio as redis

r = redis.from_url("redis://redis:6379/0", decode_responses=True)

async def enqueue_predict(record_id: int, model: str) -> str:
    lock_key = f"ai:lock:{record_id}:{model}"
    task_id = str(uuid.uuid4())

    # 락이 없을 때만 잡는다. 이미 있으면 진행 중인 작업을 돌려준다.
    if not await r.set(lock_key, task_id, nx=True, ex=300):
        return await r.get(lock_key)

    await r.hset(f"ai:task:{task_id}", mapping={
        "status": "PENDING",
        "record_id": record_id,
        "model": model,
    })
    await r.lpush("ai:predict:queue", task_id)
    return task_id
```

#### 워커

```python
import redis

r = redis.from_url("redis://redis:6379/0", decode_responses=True)
model = load_model()   # 워커가 켜질 때 한 번만

while True:
    _, task_id = r.brpop("ai:predict:queue")   # 작업이 올 때까지 대기
    key = f"ai:task:{task_id}"
    task = r.hgetall(key)
    r.hset(key, "status", "PROCESSING")
    try:
        result = predict(model, int(task["record_id"]))
        save_result(result)
        r.hset(key, mapping={"status": "DONE", "result_id": result.id})
    except Exception as e:
        r.hset(key, mapping={"status": "FAILED", "error": str(e)})
    finally:
        r.delete(f"ai:lock:{task['record_id']}:{task['model']}")
        r.expire(key, 3600)
```

Pub/Sub 대기 방식이라면 워커가 마지막에 `r.publish(f"ai:predict:result:{task_id}", "DONE")`을 보내고, API는 큐에 넣기 전에 이 채널을 구독해 두었다가 결과를 받아 응답합니다.

#### docker-compose 추가

```yaml
services:
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes   # 재시작해도 큐 유지
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      retries: 10

  ai-worker:
    build: ./ai_worker
    command: python worker.py
    depends_on:
      redis:
        condition: service_healthy
      mysql:
        condition: service_healthy
    volumes:
      - media_volume:/app/media

volumes:
  redis_data:
  media_volume:
```

FastAPI 서비스에는 `REDIS_URL=redis://redis:6379/0` 환경변수와 같은 `media_volume`을 연결합니다.

### 비동기를 쓰는 조건

`async`는 아무 곳에나 쓴다고 빨라지지 않습니다. 아래 두 조건이 모두 맞을 때 효과가 있습니다.

| 조건 | 설명 |
|---|---|
| 대기를 발생시키는 작업 (I/O 작업) | DB 조회, Redis 통신, 네트워크 요청처럼 기다리는 시간이 긴 작업 |
| 여러 작업을 처리할 때 | 한 작업이 기다리는 동안 다른 작업을 처리할 수 있어야 의미가 있음 |

- api 컨테이너는 여러 요청을 받고 DB·Redis를 기다리므로 두 조건을 모두 만족합니다. 그래서 비동기(`async`)로 작성합니다.
- LLM(추론) 워커는 큐에서 작업을 하나씩 꺼내 처리합니다. 여러 작업을 동시에 처리하지 않아서 두 번째 조건이 맞지 않습니다. 그래서 동기식(sync)으로 작성합니다.
- 추론은 CPU·GPU를 쓰는 계산이라 `await`로 양보할 대기 시간도 없습니다.

### 컨테이너 간 의존성 (depends_on)

`docker-compose.yml`에서 `depends_on`으로 의존 관계를 적으면, Docker가 의존 대상(db, redis)을 먼저 실행해 두고 실행 순서를 알아서 맞춰 줍니다.

| 관계 | 설명 |
|---|---|
| api → db | api가 db에 의존 |
| api → redis | api가 redis에 의존 |
| llm → redis | llm 워커도 redis에 의존 |
| api ↔ llm | 직접적인 의존성 없음. 둘은 Redis를 사이에 두고만 주고받음 |

```yaml
services:
  api:
    build: ./api
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
  llm:
    build: ./llm
    depends_on:
      redis:
        condition: service_healthy
```

- api와 llm 워커가 서로를 몰라도 되기 때문에, 워커를 따로 늘리거나 다시 띄워도 api는 영향을 받지 않습니다.
- `depends_on`만 쓰면 "컨테이너가 켜졌는지"까지만 기다립니다. 실제로 접속할 준비가 됐는지는 `condition: service_healthy`와 healthcheck로 확인합니다.

### LLM 스트리밍 응답 (/generate)

예측 API는 결과가 한 번에 나오지만, LLM은 글자(토큰)를 조금씩 만들어 냅니다. 다 만들어질 때까지 기다리지 않고 만들어지는 대로 보내 주려면 Pub/Sub과 스트리밍 응답을 함께 씁니다.

#### 전체 흐름

```
클라이언트 → api (subscribe(채널), lpush(queue, task))
                       ↓
                 Redis 큐 (queue)
                       ↓ brpop
              llm worker (추론, stream)
                       ↓ publish(채널, 토큰)
               Redis Pub/Sub (채널)
                       ↓ listen
     api (StreamingResponse로 토큰 전달) → 클라이언트
```

#### api 처리 순서

1. `uuid.uuid4()`로 요청마다 고유한 채널 이름을 만들고 `pubsub.subscribe(channel)`로 구독한다 (결과를 받을 준비).
2. `task(user_input, channel)`를 `json.dumps`로 문자열로 만들어 `lpush("queue", ...)`로 큐에 넣는다.
3. `event_generator()`에서 `pubsub.listen()`으로 채널 메시지를 기다린다.
   - `message["type"] == "message"`인 것만 처리한다 (구독 확인 메시지 등은 건너뜀).
   - 끝 신호로 정한 `"[DONE!!!]"`를 만나면 멈춘다.
   - 나머지 토큰은 `yield`로 클라이언트에 흘려보낸다.
4. 끝나면 `unsubscribe`, `aclose()`로 정리한다.
5. `StreamingResponse(event_generator(), media_type="text/event-stream")`으로 응답한다.

```python
import json
import uuid

import redis.asyncio as redis
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()
r = redis.from_url("redis://redis:6379/0", decode_responses=True)
DONE = "[DONE!!!]"


@app.post("/generate")
async def generate(user_input: str):
    channel = f"result:{uuid.uuid4()}"
    pubsub = r.pubsub()
    await pubsub.subscribe(channel)          # 1. 먼저 구독

    task = {"user_input": user_input, "channel": channel}
    await r.lpush("queue", json.dumps(task))  # 2. 그다음 큐에 넣기

    async def event_generator():
        try:
            async for message in pubsub.listen():   # 3. 메시지 대기
                if message["type"] != "message":
                    continue
                if message["data"] == DONE:
                    break
                yield message["data"]
        finally:
            await pubsub.unsubscribe(channel)       # 4. 정리
            await pubsub.aclose()

    return StreamingResponse(event_generator(), media_type="text/event-stream")
```

#### llm 워커 (동기)

```python
import json

import redis

r = redis.from_url("redis://redis:6379/0", decode_responses=True)
DONE = "[DONE!!!]"

while True:
    _, raw = r.brpop("queue")                 # 작업이 올 때까지 대기
    task = json.loads(raw)
    for token in llm_stream(task["user_input"]):   # 토큰이 만들어지는 대로
        r.publish(task["channel"], token)
    r.publish(task["channel"], DONE)          # 끝 신호
```

#### 구독을 lpush보다 먼저 하는 이유

Redis Pub/Sub은 메시지를 저장해 두지 않습니다. 큐에 먼저 넣고 나중에 구독하면, 워커가 빨리 결과를 발행했을 때 구독 전에 보낸 메시지를 놓치게 됩니다. 그래서 반드시 구독 → lpush 순서로 씁니다.

### 알아 둘 개념

| 개념 | 설명 |
|---|---|
| 경쟁 상태 (race condition) | 여러 요청이 같은 데이터를 동시에 다뤄 순서에 따라 결과가 달라지는 상태 |
| 원자성 (atomicity) | 중간에 끼어들 수 없이 한 번에 끝나는 동작. `SET NX`는 확인과 저장을 한 번에 함 |
| 분산 락 | 여러 프로세스가 공유하는 락. Redis 키 하나로 구현 |
| 멱등성 (idempotency) | 같은 요청을 여러 번 보내도 결과가 한 번 보낸 것과 같음. 락과 결과 재사용으로 보장 |
| 백프레셔 (backpressure) | 처리 속도보다 요청이 많을 때 큐 길이로 속도를 조절하는 것 |

### 고려할 점

- 워커가 작업 도중 꺼지면 `BRPOP`으로 꺼낸 작업이 사라집니다. `BLMOVE`로 처리 중 목록에 옮겨 두고 끝나면 지우면, 워커가 다시 켜졌을 때 남은 작업을 복구할 수 있습니다.
- 실패한 작업은 재시도 횟수를 정해 두고, 넘으면 `FAILED`로 남깁니다.
- 락의 TTL(300초)은 추론 시간보다 넉넉하게 잡아, 워커가 죽어도 락이 영원히 남지 않게 합니다.
- Redis는 메모리 저장소라 재시작하면 데이터가 사라질 수 있습니다. AOF(`--appendonly yes`)로 디스크에 기록하고, 끝난 작업 해시는 TTL로 지워 메모리를 아낍니다.
- 결과의 원본은 MySQL입니다. Redis는 전달과 상태 확인에만 씁니다.

---

## 13. AWS 배포

로컬에서 Docker Compose로 띄운 서비스를 AWS EC2 서버 한 대에 그대로 올리는 과정입니다. 이 장의 배포는 AI 모델을 FastAPI 안에서 불러오는 구조(nginx + fastapi + mysql)를 기준으로 하고, 12장의 Redis·워커 분리 구조는 다음 단계로 둡니다.

### 배포에 쓰이는 도구

```
사용자 ──http──▶ Nginx(80) ──▶ Uvicorn(8000) ──▶ FastAPI ──▶ MySQL
          └──────────── Docker Compose로 한 번에 실행 ────────────┘
          └──────────────────── AWS EC2 (가상 서버) ──────────────────┘
```

| 도구 | 하는 일 | 이 프로젝트에서 |
|---|---|---|
| Nginx | 요청을 가장 먼저 받는 웹 서버. 리버스 프록시, HTTPS, 요청 크기 제한, 부하 분산, 정적 파일 응답 | `nginx` 컨테이너가 80번 포트로 받아 FastAPI로 넘김 |
| Uvicorn | FastAPI를 실행하는 ASGI 서버 | `uvicorn app.main:app` |
| Docker Compose | 여러 컨테이너를 파일 하나로 정의하고 한 번에 실행 | `docker-compose.prod.yml` |
| AWS | 쓴 만큼 요금을 내는 클라우드 플랫폼 | 서버를 빌리는 곳 |
| EC2 | AWS에서 빌리는 가상 서버 | t3.micro(Ubuntu) 1대 |

**ASGI와 WSGI**

Nginx는 파이썬 앱과 직접 대화하지 못해서 중간에 통역사가 필요합니다. 그 규칙이 ASGI이고, Uvicorn이 ASGI 서버입니다.

| 구분 | WSGI | ASGI |
|---|---|---|
| 처리 방식 | 동기 | 비동기 |
| 동작 | 요청 하나가 끝나야 다음 요청 처리 | 기다리는 동안 다른 요청 처리 |
| 예 | Flask, Django(기본) | FastAPI |

### 배포 순서

| 단계 | 할 일 | 핵심 |
|---|---|---|
| 1 | AWS 계정 만들기 | 루트 계정에 MFA 설정, 리전은 서울(ap-northeast-2) |
| 2 | EC2 인스턴스 생성 | AMI, 인스턴스 유형, 키 페어, 보안 그룹, 스토리지 |
| 3 | 도커 엔진·컴포즈 설치 | SSH 접속 후 공식 저장소로 설치, Docker Hub 로그인 |
| 4 | 스왑 메모리 설정 | RAM 1GiB를 디스크로 보충 |
| 5 | 이미지 빌드·푸시 | 서버 CPU에 맞는 이미지를 Docker Hub에 올림 |
| 6 | 배포 파일 작성·복사 | 서버용 compose, nginx 설정, 서버용 env를 scp로 복사 |
| 7 | 서버 실행·테스트 | `docker compose up -d`, 외부 접속, 기능 테스트 |
| 8 | 리소스 정리 | 과제가 끝나면 인스턴스와 키, 토큰 삭제 |

### EC2 인스턴스 설정

| 항목 | 값 | 이유 |
|---|---|---|
| AMI | Ubuntu Server 24.04 LTS | 기본값은 최신 버전. 설치 가이드와 자료가 24.04 기준이라 바꿈 |
| 아키텍처 | 64비트(x86) | t3.micro가 x86. 이미지도 amd64로 만들어야 함 |
| 인스턴스 유형 | t3.micro (2 vCPU, 1GiB) | 프리 티어 |
| 키 페어 | RSA `.pem` 새로 생성 | SSH 접속용. 만들 때 딱 한 번만 내려받을 수 있음 |
| 보안 그룹 | SSH 22는 내 IP만, HTTP 80은 전체 | 서버 관리는 나만, 웹 접속은 누구나. DB 3306은 열지 않음 |
| 스토리지 | 30GiB gp3 | 기본 8GiB로는 이미지(약 2GB) + MySQL + 스왑 4GB가 부족 |

```bash
# 키 파일은 저장소 밖에 두고 나만 읽을 수 있게
chmod 400 ~/aws-key/my-key.pem
ssh -i ~/aws-key/my-key.pem ubuntu@<EC2_IP>
```

- 키 파일 권한이 넓으면 SSH가 `UNPROTECTED PRIVATE KEY FILE` 에러를 냅니다.
- 처음 접속할 때 나오는 질문에는 `y`가 아니라 `yes`를 끝까지 입력합니다.
- 접속 화면에 새 OS 버전 안내가 나와도 `do-release-upgrade`는 하지 않습니다. 설치한 것들이 꼬일 수 있습니다.
- AWS 콘솔의 기본값(최신 AMI, SSH 전체 허용, 8GiB)은 과제에 맞지 않는 경우가 많아서 시작 전 요약 칸을 한 번 더 확인합니다.

### 도커 설치와 Docker Hub 로그인

```bash
# 도커 공식 저장소를 등록하고 엔진 + compose 플러그인 설치
sudo apt-get update && sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker run hello-world        # 출력의 (amd64)로 서버 CPU도 확인

# sudo 없이 docker 쓰기
sudo usermod -aG docker ubuntu
exit                               # 다시 접속해야 그룹 변경이 적용됨
```

- 다시 접속한 뒤 `docker ps`가 `sudo` 없이 되는지 확인합니다. 확인 전에 프롬프트가 `ubuntu@...`인지 보지 않으면 내 컴퓨터에서 명령을 치는 실수를 하기 쉽습니다.
- EC2에서는 Docker Hub 비밀번호 대신 PAT(개인 액세스 토큰)로 로그인합니다. 만료일은 과제 기간(30일)으로, 권한은 필요한 만큼(Read & Write)만 줍니다.
- 토큰은 만들 때 한 번만 보이고, 캡처·메모·깃·채팅 어디에도 남기지 않습니다.
- 내 컴퓨터는 `docker login`의 웹 로그인으로 같은 계정에 로그인할 수 있습니다.

### 스왑 메모리

t3.micro는 RAM이 1GiB뿐인데 MySQL(약 400MB)과 torch + AI 모델(700MB 이상)을 함께 올려야 합니다. RAM이 가득 차면 OOM Killer가 컨테이너를 강제로 종료하므로, 디스크 일부를 메모리처럼 쓰는 스왑으로 버팁니다.

```bash
sudo fallocate -l 4G /swapfile      # 4GB 빈 파일 생성
sudo chmod 600 /swapfile            # root만 접근
sudo mkswap /swapfile               # 스왑 형식으로 준비
sudo swapon /swapfile               # 스왑 켜기
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab   # 재부팅 후에도 유지
free -h                             # Swap: 4.0Gi 확인
```

- 스왑은 서버가 죽지 않게 하는 안전장치일 뿐 RAM을 대신하지 못합니다. 디스크는 느려서 첫 AI 예측이 오래 걸릴 수 있습니다.
- 실제 서비스라면 메모리가 큰 인스턴스를 씁니다.

### 이미지 빌드와 푸시

이미지는 빌드한 컴퓨터의 CPU 구조를 따라갑니다. M칩 맥(ARM)에서 그냥 빌드하면 x86 서버에서 `exec format error`로 실행되지 않습니다.

```bash
docker buildx build --platform linux/amd64 \
  -f app/Dockerfile -t <DockerHub아이디>/oz-backoffice:latest --push .
```

| 옵션 | 뜻 |
|---|---|
| `--platform linux/amd64` | x86 서버용으로 빌드 (ARM 맥에서는 에뮬레이션이라 오래 걸림) |
| `-f app/Dockerfile` | 11장의 Dockerfile 사용, 빌드 기준 폴더는 루트(`.`) |
| `-t 아이디/저장소:태그` | Docker Hub에 올라갈 이름 |
| `--push` | 빌드가 끝나면 바로 업로드 |

- compose 파일에 `platform: linux/amd64`를 넣는 방법도 있지만, 로컬 개발까지 느려져서 빌드 명령에서만 지정합니다.
- 공개 저장소에 올린 이미지는 직접 받아서 열어 보고 `.env`, 모델 파일, 키가 들어 있지 않은지 확인합니다.

```bash
docker buildx imagetools inspect <DockerHub아이디>/oz-backoffice:latest   # Platform: linux/amd64
docker run --rm --entrypoint sh <DockerHub아이디>/oz-backoffice:latest -c 'ls -A /app; uname -m'
```

### 서버용 배포 파일

| 파일 | 역할 | 커밋 |
|---|---|---|
| `docker-compose.prod.yml` | 서버에서 nginx + fastapi + mysql 실행 | O |
| `nginx/default.conf` | 80번으로 받은 요청을 fastapi로 전달 | O |
| `.prod.env` | 서버용 DB 비밀번호, SECRET_KEY | X (`.gitignore`) |

**로컬 compose와 서버 compose의 차이**

| 항목 | 로컬 | 서버 | 이유 |
|---|---|---|---|
| fastapi 이미지 | `build:` | `image: 아이디/oz-backoffice:latest` | Docker Hub에서 받아옴 |
| `--reload` | 있음 | 없음 | 서버에서는 코드가 바뀌지 않음 |
| fastapi 포트 `8000:8000` | 있음 | 없음 | 밖에서는 nginx로만 들어옴. 컨테이너끼리는 서비스 이름으로 통신 |
| 코드 폴더 마운트 | 있음 | 없음 | 코드는 이미지 안에 있음 |
| 모델 폴더 | 이미지 밖 | `./models:/app/worker/models` | `.dockerignore`로 뺀 모델을 서버 폴더에서 연결 |
| 업로드 폴더 | 로컬 | `./media:/app/media` | 컨테이너를 다시 만들어도 사진·히트맵 유지 |
| mysql 포트 `3306:3306` | 있음 | 없음 | DB는 외부에 열지 않음 |
| `restart: unless-stopped` | 없음 | 세 서비스 모두 | 서버가 재부팅돼도 다시 켜짐 |
| nginx | 없음 | 추가 | 서버의 유일한 입구 |

```yaml
  fastapi:
    image: <DockerHub아이디>/oz-backoffice:latest
    restart: unless-stopped
    env_file: .env
    volumes:
      - ./models:/app/worker/models
      - ./media:/app/media
    healthcheck:
      # slim 이미지에는 curl이 없어서 파이썬으로 요청
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/healthcheck')"]
      interval: 5s
      timeout: 5s
      retries: 3
      start_period: 120s        # 처음 2분은 실패해도 세지 않음 (마이그레이션·모델 로딩)

  nginx:
    image: nginx:stable-alpine
    restart: unless-stopped
    ports:
      - "80:80"
    depends_on:
      fastapi:
        condition: service_healthy
    volumes:
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
```

```nginx
upstream fastapi {
    server fastapi:8000;              # compose 서비스 이름:포트
}

server {
    listen 80;
    client_max_body_size 10M;         # 기본 1MB면 X-Ray 업로드가 413

    location / {
        proxy_pass http://fastapi;    # upstream 이름 앞에도 http:// 필요
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;      # 느린 AI 예측에서 504 방지
    }
}
```

- 이 프로젝트는 FastAPI가 `/static`, `/media`를 직접 서빙하므로, nginx가 정적 파일을 응답하는 블록은 두지 않고 모든 요청을 FastAPI로 넘깁니다.
- `.prod.env`의 `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `SECRET_KEY`는 예시 값을 쓰지 않고 서로 다른 랜덤 값으로 새로 만듭니다. 예시 파일은 공개되어 있어서 누구나 값을 알 수 있습니다.
- DB 비밀번호는 MySQL을 처음 켜기 전에 정합니다. 한 번 띄우면 볼륨에 저장된 비밀번호가 계속 쓰입니다.

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"   # 랜덤 값 생성

# 문법 검사 (비밀번호가 출력되지 않게 --quiet)
docker compose -f docker-compose.prod.yml --env-file .prod.env config --quiet && echo OK
docker run --rm -v "$PWD/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro" \
  --add-host fastapi:127.0.0.1 nginx:stable-alpine nginx -t
```

**서버로 복사**

```bash
ssh -i my-key.pem ubuntu@<EC2_IP> "mkdir -p ~/ai_project/nginx ~/ai_project/models"
scp -i my-key.pem docker-compose.prod.yml ubuntu@<EC2_IP>:~/ai_project/docker-compose.yml
scp -i my-key.pem .prod.env               ubuntu@<EC2_IP>:~/ai_project/.env
scp -i my-key.pem nginx/default.conf      ubuntu@<EC2_IP>:~/ai_project/nginx/default.conf
scp -i my-key.pem worker/models/*.pt      ubuntu@<EC2_IP>:~/ai_project/models/
```

```
~/ai_project/
├── docker-compose.yml   ← docker-compose.prod.yml
├── .env                 ← .prod.env (chmod 600)
├── nginx/default.conf
├── models/              ← AI 모델 .pt
└── media/               ← 업로드 사진·히트맵 (자동 생성)
```

- 서버에서는 이름을 `docker-compose.yml`, `.env`로 바꿔 두어 `docker compose up`만 치면 되게 합니다.
- 복사한 뒤 양쪽 파일의 `md5sum`을 비교해 내용이 같은지 확인합니다.

**막혔던 부분**

| 증상 | 원인 | 해결 |
|---|---|---|
| `dependency cycle detected: nginx -> nginx` | nginx의 `depends_on`에 자기 자신을 씀 | 기다릴 대상을 fastapi로 |
| nginx 설정이 적용되지 않음 | 볼륨에 컨테이너 경로만 써서 빈 볼륨이 생김 | `서버경로:컨테이너경로` 형식 |
| `required variable DB_PASSWORD is missing a value` | env 파일을 다른 예시로 덮어써서 키가 사라짐 | 프로젝트에 필요한 키로 다시 정리 |
| `invalid URL prefix` | `proxy_pass fastapi;` | `proxy_pass http://fastapi;` |

### 서버 실행과 확인

```bash
cd ~/ai_project
docker compose up -d
docker ps -a
```

처음 실행하면 fastapi가 unhealthy로 판정되고 nginx가 켜지지 않을 수 있습니다. 로그를 보면 고장이 아니라 준비 시간이 부족한 것입니다.

```bash
docker logs --tail 40 ai_project-fastapi-1
```

| 순서 | 일어난 일 |
|---|---|
| 1 | 빈 DB에 alembic 마이그레이션 적용 |
| 2 | AI 모델 불러오기 (작은 서버 + 스왑이라 오래 걸림) |
| 3 | healthcheck가 약 15초 만에 unhealthy로 판정 |
| 4 | compose가 nginx를 켜지 않고 멈춤 |
| 5 | 잠시 뒤 fastapi는 준비를 마치고 healthy가 됨 |

- 다시 `docker compose up -d`를 하면 nginx도 켜집니다.
- 근본 해결은 healthcheck에 `start_period: 120s`를 넣어 준비 시간을 기다려 주는 것입니다.
- `unhealthy`가 나오면 고치기 전에 `docker logs`부터 확인합니다.

**외부 접속 확인 (내 컴퓨터에서)**

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://<EC2_IP>/
curl -sI http://<EC2_IP>/ | grep Server      # Server: nginx
```

| 확인 | 기대 결과 |
|---|---|
| `/` 홈, `/docs`, `/healthcheck` | 200 |
| 응답 헤더 `Server` | `nginx` (nginx를 거쳐 들어옴) |
| DB 포트 3306 | 접속 안 됨 |
| `free -h` | 스왑 사용량이 0보다 큼 (스왑이 없었으면 OOM) |

- 첫 가입 계정은 승인 대기라서 서버 DB에서 직접 관리자로 바꿉니다. 그 뒤 가입자는 화면의 회원 관리에서 승인합니다.

```bash
docker compose exec mysql sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" \
  -e "UPDATE users SET role=\"ADMIN\" WHERE email=\"가입한이메일\";"'
```

### 배포 후 기능 테스트

8장과 9장의 통합 테스트 시나리오를 배포 주소에서 다시 실행합니다.

| 기능 | 확인 내용 |
|---|---|
| 회원가입·로그인 | 가입 완료 알림, 관리자 승인 후 로그인 |
| 회원 관리 (관리자) | 회원 목록, 권한 변경, 부서 필터 |
| 환자 등록 | 등록 성공, 이름 길이 검증 메시지 |
| 환자 목록·검색 | 이름 검색, 성별 필터 |
| 환자 수정·삭제 | 전화번호 수정, 삭제 후 목록에서 사라짐 |
| 진료기록 등록 | X-Ray 미리보기, 차트 번호 자동 발급 (`CH-YYYYMMDD-0001`) |
| AI 예측 | 예측 완료 메시지, 결과와 확률, 히트맵, 모델 이름 |

- 작은 서버에서는 AI 예측을 한 번에 한 명씩 하는 것이 안전합니다. 여러 명이 동시에 쓰려면 12장의 큐·워커 구조가 필요합니다.
- HTTPS를 설정하지 않았으면 `http://`로만 접속되므로 테스트용 계정만 씁니다.

### 제출 양식

| 항목 | 내용 |
|---|---|
| 배포 주소 | `http://<EC2_IP>/` |
| 서버 정보 | 리전, OS, 인스턴스 유형, 스왑 크기, 외부에 열린 포트 |
| 구성 | nginx, fastapi(이미지 이름), mysql, 배포 파일 이름 |
| 컨테이너 실행 확인 | `docker compose up -d && docker ps -a` 결과 (세 컨테이너 Running/Healthy, 열린 포트는 80 하나) |
| 기능 테스트 결과 | 위 표의 기능별 확인 내용과 결과 |
| 기능 테스트 화면 | 기능별 캡처 (개인정보와 실제 X-Ray는 가림) |

### 리소스 정리

AWS는 켜 둔 만큼 요금이 나가므로 과제가 끝나면 반드시 정리합니다.

- [ ] 최종 캡처와 테스트 결과 문서화 (정리하면 다시 볼 수 없음)
- [ ] EC2 인스턴스 종료(Terminate)
- [ ] EBS 볼륨이 남아 있지 않은지 확인
- [ ] 탄력적 IP를 할당했다면 해제
- [ ] 키 페어, 보안 그룹 삭제
- [ ] Docker Hub PAT 토큰 삭제
- [ ] 결제 대시보드에서 예상 요금 확인

### 주의할 점

- `.pem` 키, 서버용 env, Docker Hub 토큰, AWS 비밀번호와 액세스 키는 절대 커밋하지 않습니다.
- 로컬 compose는 "코드 수정 즉시 반영", 서버 compose는 "안정적인 실행과 최소한의 포트 공개"가 목표라서 내용이 다릅니다.
- 가이드 예시가 다른 구조(Redis, 워커 분리, nginx 정적 파일)를 기준으로 하면 프로젝트에 맞는 부분만 가져옵니다.
- 외부에 열린 포트를 nginx 80번 하나로 줄이면 공격받을 수 있는 입구도 줄어듭니다.

---

## 14. 응용: LLM 건강 위험도 예측 API

X-Ray 이미지 모델 대신 LLM(OpenAI)을 써서, 사용자의 건강 정보로 당뇨·고혈압 위험도를 예측하는 작은 API입니다. 지금까지 쓴 인증, 비동기 DB, 응답 스키마를 그대로 쓰고, 외부 AI API를 부르는 방법이 새로 들어갑니다.

### 기능과 API

| Method | Path | 설명 | 인증 |
|---|---|---|---|
| POST | `/users` | 회원가입 | - |
| POST | `/users/login` | 로그인, JWT 발급 | - |
| POST | `/health-profiles` | 건강 프로필 생성 (회원당 1개) | Bearer 토큰 |
| POST | `/predictions` | 당뇨·고혈압 위험도 예측 (24시간에 1번) | Bearer 토큰 |

기술 스택은 FastAPI, SQLAlchemy 2(async), SQLite(aiosqlite), Pydantic, bcrypt, PyJWT, OpenAI입니다.

### 전체 흐름

```
[건강 프로필] 토큰 → user_id → 이미 있으면 409 → 저장 → 201
[위험도 예측] 토큰 → user_id
            → 프로필 조회 (없으면 404)
            → 24시간 안의 예측 조회 (있으면 409)
            → OpenAI 호출 (당뇨·고혈압 확률)
            → 예측 결과 저장 → 201
```

```
risk_predict/
├── main.py
├── user/
│   ├── model.py         # User, UserHealthProfile
│   ├── response.py
│   └── router.py        # 회원가입, 로그인, 건강 프로필
└── prediction/
    ├── model.py         # HealthRiskPrediction
    ├── response.py
    ├── llm.py           # OpenAI 호출
    └── router.py        # POST /predictions
```

### 건강 프로필 저장

```python
# 회원당 1개: 이미 있으면 409
stmt = select(UserHealthProfile).where(UserHealthProfile.user_id == user_id)
if (await session.execute(stmt)).scalar():
    raise HTTPException(status_code=409, detail="이미 건강 프로필이 존재합니다.")

profile = UserHealthProfile(user_id=user_id, **body.model_dump())
session.add(profile)
await session.commit()
await session.refresh(profile)
return profile
```

- `user_id`는 본문이 아니라 토큰에서 꺼냅니다. 다른 사람 이름으로 저장하는 것을 막습니다.
- `**body.model_dump()`는 `age=30, height_cm=170.0, ...`을 하나씩 적은 것과 같습니다. 요청 필드 이름과 모델 컬럼 이름이 같아야 쓸 수 있습니다.
- 응답 스키마에 `ConfigDict(from_attributes=True)`가 있어야 ORM 객체를 응답으로 바꿀 수 있습니다.

### 예측 결과 테이블

```python
class HealthRiskPrediction(Base):
    __tablename__ = "health_risk_prediction"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("user.id"))   # unique 없음, 1:N
    diabetes_probability: Mapped[float]
    hypertension_probability: Mapped[float]
    model_version: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
```

| 비교 | 건강 프로필 | 예측 결과 |
|---|---|---|
| 회원당 개수 | 1개 (`unique=True`) | 여러 개 |
| 의미 | 현재 상태 | 예측할 때마다 쌓이는 이력 |

- 같은 입력이라도 모델마다 확률이 다르게 나옵니다. 결과를 비교하거나 이상한 값을 추적하려면 어떤 모델이 낸 값인지 `model_version`으로 남깁니다. X-Ray 예측에서 `ai_model`을 남긴 것과 같은 이유입니다.

### OpenAI 구조화된 출력

```python
client = AsyncOpenAI(api_key=settings.openai_api_key)   # 키는 .env에서만

class RiskPredictionResult(BaseModel):
    diabetes_probability: float = Field(..., ge=0, le=1, description="당뇨 위험도")
    hypertension_probability: float = Field(..., ge=0, le=1, description="고혈압 위험도")

async def predict_health_risk(profile, model_version: str) -> RiskPredictionResult:
    prompt = f"""
    다음 건강 정보로 당뇨와 고혈압 위험도를 0과 1 사이 값으로 계산하라.
    age: {profile.age}
    height_cm: {profile.height_cm}
    ...
    """
    response = await client.responses.parse(
        model=model_version,
        input=prompt,
        text_format=RiskPredictionResult,   # 이 형식으로만 답하게 함
    )
    return response.output_parsed
```

- 구조화된 출력을 쓰면 "당뇨 위험은 약 6%입니다" 같은 문장 대신 정해진 필드로 답을 받습니다. 문자열을 잘라 숫자를 꺼낼 필요가 없습니다.
- `description`은 모델에게 필드의 뜻을 알려 주는 힌트로도 쓰입니다.
- `ge=0, le=1`로 확률 범위를 한 번 더 검사합니다.
- API 키는 코드에 적지 않고 설정 파일이 `.env`에서 읽은 값을 씁니다.

### async def와 def 고르기

| 코드 | 선택 | 이유 |
|---|---|---|
| OpenAI 호출 | `async def` + `await` | 응답을 몇 초 기다리는 I/O. 기다리는 동안 다른 요청을 처리 |
| BMI 계산 같은 순수 계산 | `def` | 기다릴 것이 없어서 async를 붙여도 빨라지지 않음 |
| `HealthRiskPrediction(...)` 객체 생성 | `await` 없음 | 파이썬 객체를 만들 뿐 DB와 통신하지 않음 |
| `commit`, `refresh`, `execute` | `await` | DB와 실제로 주고받는 작업 |

기준은 하나입니다. 안에서 `await`할 일이 있으면 `async def`, 없으면 `def`입니다. 12장에서 정리한 비동기를 쓰는 조건과 같은 이야기입니다.

### 위험도 예측 API

```python
@router.post("/predictions", status_code=201, response_model=HealthRiskPredictionResponse)
async def predict_health_risk_handler(
    model_version: Literal["gpt-5-mini", "gpt-6-luna"] = Body("gpt-5-mini", embed=True),
    session: AsyncSession = Depends(get_session),
    user_id: int = Depends(verify_user),
):
    profile = ...   # 없으면 404

    # 비싼 LLM 호출 전에 싼 검사(DB 조회)부터
    before_24h = datetime.now(timezone.utc) - timedelta(hours=24)
    stmt = select(HealthRiskPrediction).where(
        HealthRiskPrediction.user_id == user_id,
        HealthRiskPrediction.created_at >= before_24h,
    )
    if (await session.execute(stmt)).scalar():
        raise HTTPException(status_code=409, detail="24시간 내에 예측한 결과가 존재합니다.")

    result = await predict_health_risk(profile=profile, model_version=model_version)

    prediction = HealthRiskPrediction(
        user_id=user_id,
        diabetes_probability=result.diabetes_probability,
        hypertension_probability=result.hypertension_probability,
        model_version=model_version,
    )
    session.add(prediction)
    await session.commit()
    await session.refresh(prediction)   # DB가 채운 id, created_at 읽기
    return prediction
```

- 프로필이 그대로면 몇 번을 물어도 같은 질문인데, OpenAI는 부를 때마다 요금이 나갑니다. 그래서 하루 안의 재요청은 LLM을 부르기 전에 409로 막습니다. X-Ray 예측에서 저장된 결과를 재사용한 것과 같은 생각입니다.

| 코드 | 보내야 하는 본문 |
|---|---|
| `Body("gpt-5-mini")` | `"gpt-5-mini"` (문자열 하나) |
| `Body("gpt-5-mini", embed=True)` | `{"model_version": "gpt-5-mini"}` |

- 본문 값이 하나뿐이면 FastAPI는 그 값을 그대로 받습니다. `embed=True`를 주면 파라미터 이름을 키로 한 JSON으로 감싸서, 나중에 필드가 늘어도 형태가 같습니다.
- `Literal[...]`은 정한 값만 허용합니다. Swagger에서 드롭다운으로 보이고, 다른 값이면 422입니다.

### Swagger로 확인

1. `POST /users/login`으로 `access_token`을 받는다.
2. 오른쪽 위 Authorize에 토큰을 넣는다.
3. 프로필이 없으면 `POST /health-profiles`로 먼저 만든다.
4. `POST /predictions`에 `{"model_version": "gpt-5-mini"}`를 보내면 201.
5. 한 번 더 보내면 409 "24시간 내에 예측한 결과가 존재합니다."

```json
{
  "id": 1,
  "user_id": 1,
  "diabetes_probability": 0.06,
  "hypertension_probability": 0.1,
  "model_version": "gpt-5-mini",
  "created_at": "2026-11-05T05:36:58"
}
```

### 막혔던 부분

| 증상 | 원인 | 해결 |
|---|---|---|
| 서버 reload 실패 | `responses_model` 오타 | `response_model` |
| `no such column: user_health_profile.model_version` | 컬럼을 프로필 모델에 넣음. `create_all`은 이미 있는 테이블을 고치지 않음 | 예측 모델로 옮기고 테이블을 다시 생성 |
| `SyntaxError` | `Body(...)` 뒤 쉼표 누락 | 쉼표 추가 |
| `unexpected keyword argument 'imput'` | 인자 이름 오타 | `input` |
| `TypeError` (객체를 await) | `await HealthRiskPrediction(...)` | 객체 생성에서 `await` 빼기 |
| 프로필이 있는데 404 | 지운 계정의 옛날 토큰으로 Authorize. JWT는 서명과 만료만 검사해서 통과됨 | 다시 로그인해 새 토큰 사용. `verify_user`에서 사용자가 DB에 있는지까지 확인하면 401로 원인이 바로 보임 |

### 정리

- `user_id`는 토큰에서 꺼내고, 나머지 필드는 `model_dump()`와 `**`로 한 번에 넣는다.
- 프로필은 회원당 1개(현재 상태), 예측은 여러 개(이력)이며 `model_version`을 함께 남긴다.
- `responses.parse(text_format=...)`로 LLM 답을 정해진 필드로 받는다.
- `await`할 일이 있으면 `async def`, 객체 생성에는 `await`를 붙이지 않는다.
- 비싼 호출 앞에 싼 중복 검사를 먼저 둔다.

---

## 15. 요구사항과 다르게 결정한 부분

| 항목 | 요구사항 | 결정 | 이유 |
|---|---|---|---|
| 회원 탈퇴 | DB에서 회원 정보 즉시 삭제 (REQ-USER-009) | 삭제 표시 + 개인정보 즉시 삭제 | `xray_images.uploader_id`가 회원을 참조해 행을 지우면 X-Ray를 누가 올렸는지 기록이 사라짐. 이메일·전화번호·이름·비밀번호를 지워 요구사항 취지를 지킴 |
| 환자 삭제 | 관련 데이터 함께 영구 삭제 (REQ-PTNT-005) | 요구사항대로 행과 파일 모두 삭제 | 요구사항에 "영구 삭제"가 명시되어 있고, 환자 정보와 X-Ray는 민감한 의료 개인정보 |
| 사내 의료인 | "사내 의료인 역할을 가진 유저" | 부서가 `medical`인 스태프, 또는 어드민 | 권한(role)에는 의료인이 없어서 부서로 판단 |
| 환자 연락처 이름 | ERD 컬럼 `phone` | API에서는 `phone_number` | 프론트가 `phone_number`로 보내고 읽음 |
| X-Ray 촬영일시 | DB 필수 값 | 업로드 시각으로 저장 | 프론트에 입력 칸이 없음 |
| X-Ray 파일 제한 | 형식·크기 제한 없음 | png·jpeg, 10MB 이하 | 큰 파일은 디스크를 채우고 3초 응답을 어렵게 함. 원본 DICOM은 과제 범위 밖 |
| 예측 결과 재사용 | 같은 모델로 저장된 결과가 있으면 재사용 | `record_id` + `ai_model`이 같으면 재사용 | 모델을 바꿀 때 `MODEL_NAME`도 바꾸면 새로 예측됨 |
| 히트맵 | 선택 사항 | Grad-CAM으로 생성 | 모델이 판단할 때 본 위치를 보여줘 결과를 해석하기 쉬움 |

### 한계

- 모델은 "정상 / 폐렴" 두 가지로만 답하도록 학습되어, 사진이 흉부 X-Ray인지는 판단하지 못합니다. X-Ray가 아닌 사진을 올려도 높은 confidence로 판정할 수 있습니다.
- confidence는 "두 답 중 어느 쪽에 더 가까운가"이지 "판단을 얼마나 믿어도 되는가"가 아닙니다.
- 실제 서비스라면 X-Ray 여부를 먼저 거르는 모델이나, 업로드 단계의 검증이 더 필요합니다.

---

## 16. 프로젝트 과정 총정리

마지막 과제(Final Step)는 지금까지의 과정을 단계별로 정리해 README.md에 쓰고 `main`에 병합하는 것입니다. 이 장은 README에 그대로 옮길 수 있게 단계별로 요약한 것입니다.

### 단계별 요약

| 번호 | 단계 | 이 문서 | 산출물 |
|---|---|---|---|
| 1 | Team Rule 정의 | 1장 | `docs/day01_team_rules.md` |
| 2 | 사용자 요구사항 정의 | 6~9장의 요구사항 ID, 15장 | API 설계 문서의 요구사항 ID 표 |
| 3 | API 명세서 작성 | 6~9장 | User, 환자·진료기록, AI 예측 API 설계 문서 |
| 4 | Git & GitHub 브랜치 전략 | 2장, 3장 | `docs/day02_git_branch_전략.md` |
| 5 | 프로젝트 세팅 | 4장, 5장 | 프로젝트 구조 정리, DB 마이그레이션 |
| 6 | API·AI 워커 코드 작성과 병합 | 7~9장 | API 20개, `worker/model.py` |
| 7 | 아키텍처 설계와 화면 연결 | 4장, 10장 | 레이어드 아키텍처, 앱 실행 화면 |
| 8 | 도커 인프라 파일 작성 | 11장 | `app/Dockerfile`, `.dockerignore`, `docker-compose.yml` |
| 9 | 동시성 문제 해결 설계 | 12장 | Redis 큐·워커 아키텍처 설계 |
| 10 | AWS 배포 | 13장 | `docker-compose.prod.yml`, `nginx/default.conf`, 배포 주소 |
| 11 | 응용 (LLM 예측 API) | 14장 | 건강 위험도 예측 API |
| 12 | QA | 7~9장의 테스트, 8장 통합 테스트 시나리오 | 통합 테스트 시나리오와 결과 |

### 단계별로 한 일

**1. Team Rule 정의**

- 규칙을 팀 규칙, Git & GitHub 규칙, 코드·환경 규칙 세 가지로 나눠 정했다.
- 진행하면서 필요한 규칙을 더했다: 공용 파일은 담당 구역 주석으로 나누고 구역 사이 빈 줄은 지우지 않기, AI가 써 준 코드는 복붙하지 않고 이해하며 직접 쓰기, 요구사항에 없는 필드는 회의로 정하고 이유를 비고에 적기.
- 소통 채널을 나눴다: 급한 일은 메신저, 공지·PR 알림·질문 기록은 디스코드, 코어 타임 회의는 화상회의.

**2. 사용자 요구사항 정의**

- 제공된 요구사항 문서를 읽고 기능마다 요구사항 ID(`REQ-USER-*`, `REQ-PTNT-*`, `REQ-MDR-*`, `REQ-PRED-*`)를 API에 연결했다.
- 비기능 요구사항(3초 응답, Recall 0.90 이상)도 설계 근거로 썼다. 인증 요구사항(NFR-USER-001)에서 토큰 재발급 API가 필요하다는 것을 찾았다.
- 애매한 부분(대기자 마이페이지, 회원 탈퇴 방식, 차트 번호 발급)은 강사·조교에게 확인하고 근거를 문서에 남겼다.

**3. API 명세서 작성**

- User API 명세에서 "개요 → 요청 → 성공·실패 응답 → 비고" 양식을 정하고, 환자·진료기록, AI 예측 API에도 같은 양식을 썼다.
- 필드 이름은 `snake_case`, Enum 값은 소문자, 에러는 `{"detail": "..."}`로 통일했다.
- 템플릿 프론트(`static/apis.js`)의 호출 형식에 맞춰 설계해서 화면 연결 단계에서 프론트 수정이 거의 없었다.

**4. Git & GitHub 브랜치 전략**

- Git Flow와 GitHub Flow를 비교한 뒤 `main`과 `develop`을 두는 간소화한 Git Flow를 골랐다.
- `main`, `develop`은 직접 push를 막고 PR로만 merge했다. 작업 브랜치는 최신 `develop`에서 만들고 merge 후 지웠다.
- 디스코드 채널에 GitHub 웹훅을 연결해 PR 생성과 리뷰 알림을 받았다.

**5. 프로젝트 세팅**

- 템플릿을 저장소의 `main`에 올리고 `develop` 브랜치를 만들었다.
- `uv sync`로 같은 환경을 맞추고, `.env`에 DB 접속 정보와 서로 다른 `SECRET_KEY`, `REFRESH_SECRET_KEY`를 넣었다.
- ERD로 모델 5개를 만들고 alembic으로 같은 DB 구조를 적용했다.
- 첫 관리자 계정은 화면에서 권한을 바꿀 수 없어서 DBeaver에서 `role`을 직접 바꿨다.

**6. API·AI 워커 코드 작성과 병합**

- 단계마다 "설계 문서 + 뼈대 PR → 기능별 브랜치에서 구현 → 리뷰 후 merge → 프론트 통합 테스트 → 개선 PR" 순서로 진행했다.
- 결과: User API 10개, 환자·진료기록 API 8개, AI 예측 API 2개 (총 20개). 같은 진료기록·같은 모델이면 추론하지 않고 저장된 결과를 재사용한다.
- 모델은 성능뿐 아니라 CPU 응답 시간(3초)까지 재서 골랐다.

**7. 아키텍처와 화면 연결**

- 템플릿의 레이어드 아키텍처를 따랐다.
  ```
  Client → apis(라우터) → services(비즈니스 로직) → repositories(DB) → models
              ↑ schemas(요청·응답 검증)                 worker(AI 모델 추론)
  ```
- 모델은 서버가 켜질 때 `lifespan`에서 한 번만 불러온다.
- `fastapi run`으로 실행해 API 20개가 화면에서 동작하는 것을 확인했다.

**8. 도커 인프라 파일 작성**

- `app/Dockerfile`은 의존성 파일을 먼저 복사해 빌드 캐시를 활용했다.
- `.dockerignore`로 `.env`, 캐시, 모델 파일을 이미지에서 뺐다.
- `docker-compose.yml`로 FastAPI와 MySQL을 함께 띄우고, MySQL이 준비된 뒤 FastAPI가 켜지면서 alembic을 자동 적용하게 했다.

**9. 동시성 문제 해결 설계**

- 여러 사용자가 동시에 예측을 요청하면 추론이 API를 막고 결과가 중복 저장될 수 있다는 것을 정리했다.
- FastAPI는 작업을 Redis 큐에 넣기만 하고, 별도 워커가 꺼내 추론하는 구조를 설계했다.
- `SET NX EX` 락으로 같은 진료기록의 중복 추론을 막고, `task_id`로 요청과 결과를 짝지었다.
- LLM처럼 결과가 조금씩 나오는 경우는 Pub/Sub과 `StreamingResponse`로 토큰을 바로 흘려보내는 방식을 익혔다.

**10. AWS 배포**

- EC2(t3.micro) 한 대에 Docker Compose로 nginx, fastapi, mysql을 띄웠다. 외부에 열린 포트는 nginx 80번 하나다.
- RAM이 1GiB라 스왑 4GB를 설정했고, ARM 맥에서는 `--platform linux/amd64`로 이미지를 빌드해 Docker Hub에 올렸다.
- 첫 실행의 unhealthy는 준비 시간 부족이 원인이라 healthcheck에 `start_period`를 넣었다.
- 배포 주소에서 통합 테스트 시나리오를 다시 실행해 모든 기능을 확인했다.

**11. 응용 (LLM 예측 API)**

- OpenAI 구조화된 출력으로 당뇨·고혈압 위험도를 받는 API를 만들었다.
- 비싼 LLM 호출 앞에 24시간 중복 검사를 두어 요금을 아꼈다.

**12. QA**

- 단계마다 Swagger 확인, pytest 자동 테스트, 프론트 화면 통합 테스트 시나리오를 만들어 확인했다.
- 통합 테스트에서 찾은 문제(필드 이름 불일치, 탈퇴 후 로그아웃 반복, 9시간 차이 나는 시각, 브라우저 캐시)를 고쳤다.

### README 작성 방법

1. README 틀(목차와 단계별 칸)을 먼저 PR로 올려 `develop`에 merge한다.
2. `docs/readme-내용_YYMMDD` 브랜치에서 칸별로 작성한다. 공용 파일이면 담당 구역 주석 사이에만 쓴다.
3. docs 문서를 복붙하지 않고 "어떻게 진행했는지"를 요약하고 링크를 단다.
4. 다른 프로젝트 README에 붙여도 말이 되는 일반적인 문장 대신, 숫자·결정한 이유가 들어간 이 프로젝트의 이야기로 쓴다.
5. 전체 검수 후 `develop → main` PR로 반영하고, merge가 끝난 브랜치는 정리한다.

### 문서 양식 기준

- 말투는 한 가지로 통일한다 (예: "~한다/했다").
- 동작 설명은 문장마다 한 줄씩 나눠 쓴다.
- 화면 경로는 주소 대신 클릭 순서로, API 주소는 `{patient_id}`, `{record_id}`처럼 쓴다.
- 캡처는 `docs/images/dayXX/`에 저장하고, 이미지 설명 글은 "API 이름 + 성공/실패"로 쓴다.
- 발표·공개용 자료에서는 데이터셋의 실제 X-Ray 사진이나 개인정보를 빼고 그림으로 대체한다.

### 돌아보며

- 규칙과 설계를 문서로 먼저 남겨 두니 헷갈릴 때 바로 확인할 수 있었다.
- 뼈대를 먼저 merge하고 구역을 나눠 작업하니 충돌이 크게 줄었다.
- 설계 문서만 보지 않고 프론트가 실제로 보내는 데이터까지 확인해야 한다는 것을 통합 테스트에서 배웠다.
- 정확도와 응답 속도를 함께 봐야 서버에서 쓸 수 있는 모델이 된다.
- AI가 코드를 써 줘도 내가 이해하고 있어야 리뷰를 하고 받을 수 있다.
