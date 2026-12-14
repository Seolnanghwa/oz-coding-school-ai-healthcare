# Git과 GitHub

## 1. Git / GitHub

### 1.1 Git & GitHub를 사용해야 하는 이유

**버전 관리(Version Control)** 란 파일이나 코드의 변경 이력을 체계적으로 기록하고 관리하는 것이다.  
언제, 누가, 무엇을 바꿨는지 알 수 있고, 필요하면 과거 상태로 되돌릴 수 있다.

| 이유 | 설명 |
| --- | --- |
| **버전 관리** | 코드의 변경 이력을 기록·추적. 특정 버그가 언제 생겼는지 찾을 수 있고, 잘못 수정했더라도 이전 정상 버전으로 바로 되돌릴 수 있다. |
| **안전한 실험** | 브랜치를 만들어 기존 코드를 건드리지 않고 새 기능을 개발할 수 있다. |
| **협업** | 여러 명이 각자의 브랜치에서 동시에 작업한 뒤 병합(merge)한다. 누가 무엇을 바꿨는지 확인하고 충돌을 해결할 수 있다. |
| **코드 리뷰** (GitHub) | Pull Request로 변경 내용을 검토한 뒤 반영한다. |
| **백업·중앙 저장소** (GitHub) | 클라우드에 코드가 저장되어 언제 어디서든 접근할 수 있고, 내 컴퓨터가 고장 나도 데이터가 남아 있다. |
| **오픈 소스·포트폴리오** (GitHub) | 오픈 소스 프로젝트에 기여하거나, 내 프로젝트를 공개해 다른 사람에게 보여줄 수 있다. |

**파일 복사 방식과 비교**

| 파일 복사 방식 | Git 사용 |
| --- | --- |
| `final.py`, `final_v2.py`, `진짜최종.py`처럼 파일이 늘어남 | 변경 내용이 커밋 단위로 기록됨 |
| 변경 이유와 내용이 남지 않음 | 언제든 특정 시점으로 되돌릴 수 있음 |
| 어떤 파일이 최신인지 알기 어려움 | 여러 사람이 동시에 작업 가능 |
| | 변경 이력과 책임이 명확함 |

### 1.2 Git과 GitHub의 차이

| | Git | GitHub |
| --- | --- | --- |
| 정체 | 버전 관리를 위한 **도구(프로그램)** | Git 저장소를 올려두는 **웹 서비스** |
| 동작 위치 | 내 컴퓨터(로컬). 인터넷 없이도 사용 가능 | 인터넷(원격 서버) |
| 역할 | 변경 이력 기록, 브랜치, 병합 | 코드 공유·백업, 협업 플랫폼 |
| 주요 기능 | commit, branch, merge 등 | Pull Request, Issue, Code Review |

> **Git은 버전 관리 엔진, GitHub는 협업과 공유를 위한 서비스**  
> Git은 GitHub 없이도 쓸 수 있지만, GitHub는 Git 저장소를 전제로 한다. GitHub 외에도 GitLab, Bitbucket 같은 서비스가 있다.

### 1.3 Repository(레포지토리)

파일과 그 변경 이력을 함께 관리하는 **저장소**. 줄여서 repo라고 부르며, 프로젝트 전체와 모든 버전 기록이 들어 있다.

- **로컬 저장소(Local Repository)** : 내 컴퓨터에 있는 저장소
  - 프로젝트 폴더로 이동한 뒤 `git init`을 실행하면 그 폴더가 Git 레포지토리가 된다.
- **원격 저장소(Remote Repository)** : GitHub 같은 서버에 있는 저장소
  - GitHub에서 새 Repository를 만들고 `git clone`으로 내 컴퓨터에 복사
  - 여러 사람이 같은 코드를 공유하는 협업의 기준점이자 백업 역할을 한다.

로컬 저장소에서 작업한 뒤 원격 저장소에 올리고(push), 원격 저장소의 변경 사항을 로컬로 가져오는(pull) 방식으로 작업한다.

```bash
git remote add origin 원격주소      # 로컬 저장소에 원격 저장소 연결
git remote -v                     # 연결된 원격 저장소 확인
```

**작업 공간 3단계**

```text
Working Directory  ──git add──▶  Staging Area  ──git commit──▶  Repository
 (파일을 수정하는 곳)            (커밋할 변경을 모으는 곳)        (버전이 기록되는 곳)
```

- **Working Directory** : 실제로 파일을 수정하는 공간. 아직 Git에 기록되지 않은 변경이 있는 상태
- **Staging Area** : 다음 커밋에 포함할 변경 사항을 미리 골라 모아두는 공간
- **Repository** : 커밋된 버전이 저장되는 공간
- **HEAD** : 현재 내가 작업 중인 위치를 가리키는 포인터. 보통 현재 브랜치의 최신 커밋을 가리킨다.

### 1.4 Commit(커밋)

변경 사항을 하나의 기록으로 저장하는 단위, 즉 **하나의 버전**이다. 게임의 세이브 포인트와 비슷하다.

- "무엇을 왜 바꿨는지"를 메시지로 남김
- 특정 시점의 프로젝트 상태를 저장
- 되돌아갈 수 있는 기준점 역할

각 커밋에 담기는 정보

- 고유 ID (해시값, 예: `a1b2c3d`)
- 작성자
- 작성 시간
- 커밋 메시지

```bash
git commit -m "회원가입 기능 추가"
```

**커밋 메시지 작성 규칙** — 무엇을 했는지 한눈에 알 수 있어야 한다.

- 명확하고 간결하게 작성
- 동사로 시작 (예: `Add login API`, `Fix password validation bug`, `Refactor user service`)
- 한 커밋 = 한 작업. 여러 기능을 한 커밋에 넣으면 나중에 문제를 찾거나 되돌리기 어렵다.
- 작업 종류를 앞에 붙이는 방식도 많이 쓴다.

```text
feat: 로그인 기능 추가
fix: 회원가입 시 이메일 중복 확인 오류 수정
docs: README 설치 방법 추가
chore: 연습 파일 추적 해제
```

### 1.5 Branch(브랜치)

기존 작업과 분리되어 **독립적으로 작업할 수 있는 공간**

- 기존 코드를 건드리지 않고 기능을 개발할 수 있다.
- 여러 사람이 각자 브랜치에서 동시에 작업할 수 있다.
- 작업이 끝나면 main 브랜치에 병합(merge)한다.

```text
main     ●───●───●───────────●
                  \         /
feature            ●───●───●
```

```bash
git branch feature/login    # 브랜치 생성
git switch feature/login    # 브랜치 전환
```

---

## 2. git 기본 명령어

**전체 흐름**

```text
git config → git init → (파일 수정) → git status → git add → git commit → git push
                                                                        ↑
                                                         git pull (원격 변경 받아오기)
```

### 2.1 git config

Git의 기본 동작을 설정하는 명령어로, 커밋에 기록될 작성자 정보를 가장 먼저 설정한다.

```bash
# 전역 설정: 내 컴퓨터의 모든 저장소에 적용
git config --global user.name "홍길동"
git config --global user.email "hong@example.com"

# 로컬 설정: 현재 저장소에만 적용 (회사/개인 프로젝트 계정을 구분할 때)
git config user.name "홍길동"
git config user.email "hong@example.com"

# 설정 확인
git config --list             # 전체 설정 출력
git config --get user.name    # 특정 항목만 출력

# 기본 브랜치 이름을 main으로
git config --global init.defaultBranch main
```

### 2.2 git init

현재 폴더를 Git 레포지토리로 초기화한다.

```bash
git init
```

- 숨김 폴더인 `.git`이 생성된다. 버전 기록이 모두 이 안에 저장되므로, `.git` 폴더를 지우면 Git 기록이 모두 사라진다.
- 현재 폴더를 기준으로 버전 관리 시작
- 이미 GitHub에 있는 저장소를 가져올 때는 `git init` 대신 `git clone [원격저장소 URL]`을 사용

### 2.3 git status

현재 레포지토리의 상태를 확인한다. 작업 중 상태가 헷갈릴 때 가장 먼저 사용하는 명령어다.

```bash
git status       # 저장소의 현재 상태 출력
git status -s    # 간략하게 표시
```

확인할 수 있는 내용

- 현재 브랜치
- 수정되었지만 아직 add하지 않은 파일
- add되어 커밋을 기다리는 파일
- Git이 아직 추적하지 않는 새 파일(Untracked files)

### 2.4 git add

변경된 파일을 **Staging Area**로 올린다. 커밋에 포함할 변경을 선택하는 단계이며, 아직 커밋이 만들어진 것은 아니다. add하지 않은 파일은 커밋에 포함되지 않는다.

```bash
git add 파일명             # 특정 파일만 스테이징
git add 디렉토리명          # 해당 디렉토리의 변경 파일 전체 스테이징
git add .                # 현재 폴더 아래의 변경 파일 전체 스테이징
```

> `.gitignore` 파일에 적은 대상(`.env`, `__pycache__/`, `*.log` 등)은 `git add`에서 제외된다. 자세한 내용은 6장 참고.

### 2.5 git commit

Staging Area에 있는 변경 사항을 하나의 버전으로 기록한다.

```bash
git commit -m "커밋 메시지"            # 메시지와 함께 커밋
git commit -am "커밋 메시지"           # 이미 추적 중인 파일의 add + commit을 한 번에
git commit --amend                  # 마지막 커밋 수정 (메시지·파일)
git commit --amend --no-edit        # 메시지는 그대로 두고 마지막 커밋 수정
```

커밋 이력은 `git log`로 확인한다.

```bash
git log                     # 커밋 이력 출력
git log --oneline           # 한 줄씩 간단히 보기
git log --oneline --graph   # 한 줄 + 그래프 형태로 출력
```

### 2.6 git push

**로컬 커밋을 원격 저장소로 올리는** 명령어

```bash
git push -u origin main     # 처음 올릴 때: origin의 main과 연결(-u)하며 업로드
git push                    # 이후에는 이것만으로 충분
git push origin feature/ui  # 특정 브랜치 올리기
```

- `origin` : 원격 저장소 주소에 붙인 별명. 정해진 단어는 아니지만 관례적으로 많이 쓴다.
- `-u` : 현재 브랜치와 원격 브랜치를 연결. 이후에는 `git push`만 입력해도 된다.

### 2.7 git pull

**원격 저장소의 변경 사항을 내려받아 로컬에 반영하는** 명령어 (내려받기 `fetch` + 병합 `merge`)

```bash
git pull                    # 연결된 원격 브랜치의 변경 사항 받기
git pull origin main        # origin의 main을 받아 현재 브랜치에 병합
```

> 다른 사람이 원격 저장소를 먼저 변경했다면 `git push`가 거절된다. 협업할 때는 작업을 시작하기 전에 `git pull`로 최신 상태를 맞춘다.

### 2.8 기본 작업 흐름

```bash
git pull                          # 최신 상태 가져오기
# 파일 수정
git status                        # 변경 사항 확인
git add .                         # 커밋할 파일 올리기
git commit -m "커밋 메시지"        # 버전 저장
git push                          # GitHub에 올리기
```

---

## 3. Branch

### 3.1 git branch 명령어

| 명령어 | 설명 |
| --- | --- |
| `git branch` | 로컬 브랜치 목록 확인 (현재 브랜치에 `*` 표시) |
| `git branch -a` | 원격 브랜치까지 모두 보기 |
| `git branch [이름]` | 브랜치 생성 |
| `git switch [이름]` | 브랜치 전환 |
| `git switch -c [이름]` | 브랜치 생성과 동시에 전환 |
| `git branch -m [이름] [새 이름]` | 브랜치 이름 변경 |
| `git branch -d [이름]` | 병합된 브랜치 삭제 |
| `git branch -D [이름]` | 병합 여부와 상관없이 강제 삭제 |
| `git merge [이름]` | 해당 브랜치의 작업 내용을 **현재 브랜치**로 병합 |
| `git push origin [이름]` | 브랜치를 원격 저장소에 올리기 |
| `git checkout [이름]` | 브랜치 전환 (예전 방식) |
| `git checkout -b [이름]` | 브랜치 생성과 동시에 전환 (예전 방식) |

```bash
git branch feature/ui     # 생성
git switch feature/ui     # 전환
# ... 작업 후 커밋 ...
git switch main           # 병합 대상 브랜치(main)로 먼저 이동한 뒤
git merge feature/ui      # feature/ui를 main에 병합
```

**브랜치 삭제 시 주의**

- `-d`는 merge되지 않은 브랜치를 지우려고 하면 작업이 사라질 수 있어 거절한다.
- merge되지 않은 브랜치는 `-D`로 강제 삭제해야 하며, 그 브랜치의 작업 내용이 필요 없을 때만 사용한다.

### 3.2 브랜치 관리 전략 (main, develop, feature, hotfix, release)

브랜치 관리 전략은 **어떻게 브랜치를 나누고 병합할지에 대한 팀의 약속**이며, 협업과 안정적인 배포를 위해 필요하다. 대표적인 방식이 **Git Flow**이다.

| 브랜치 | 역할 | 분기 출발점 | 병합 대상 |
| --- | --- | --- | --- |
| `main` | 배포 가능한 **안정 버전**. 직접 수정하지 않고, 배포 시점마다 버전 태그(예: `v1.0.0`)를 붙인다 | — | — |
| `develop` (`dev`) | 개발 중인 기능을 모아 테스트하는 버전 | `main` | `release` → `main` |
| `feature/*` | 기능 하나를 개발 (예: `feature/login`) | `develop` | `develop` |
| `release/*` | 배포 직전 최종 점검·버그 수정 (예: `release/1.2.0`) | `develop` | `main`, `develop` |
| `hotfix/*` | 배포된 버전의 **긴급 수정** (예: `hotfix/login-error`) | `main` | `main`, `develop` |

```text
main     ●───────────────────────●───────────●   (배포)
          \                     /  \         /
hotfix     \                   /    ●───────●     (긴급 수정)
            \                 /              \
release      \           ●───●                \
              \         /     \                \
develop        ●───●───●───────●────────────────●
                    \     /
feature              ●───●                        (기능 개발)
```

> Git Flow는 체계적이지만 브랜치가 많아 복잡하다. 작은 프로젝트에서는 main과 feature 브랜치만 쓰는 **GitHub Flow**처럼 단순한 방식을 쓰기도 한다.

### 3.3 Fast-forward

**브랜치가 직선으로 이어질 때** 일어나는 병합. `main`에서 브랜치를 만든 뒤 `main`에 새 커밋이 없었다면, `main`의 포인터만 앞으로 옮기면 된다. **병합 커밋이 생기지 않는다.**

merge 전

```text
main      A───B
               \
feature         C───D
```

merge 후 (Fast-forward)

```text
          A───B───C───D
                      ↑
                main, feature
```

`main`이 가리키는 위치가 B에서 D로 이동할 뿐, 새로운 커밋은 생기지 않아 기록이 한 줄로 유지된다.

```text
$ git merge feature
업데이트 중 d0bee2f..d16cece
Fast-forward
 test.txt | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

### 3.4 3-way merge

**브랜치가 갈라졌다가 다시 병합될 때** 일어나는 병합.  
브랜치를 만든 뒤 양쪽 모두에 새 커밋이 생긴 경우이며, ① 공통 조상 ② `main`의 최신 커밋 ③ `feature`의 최신 커밋 세 지점을 비교해 병합하고 **병합 커밋(merge commit)이 새로 생성된다.**

```text
main      A───B───E───M      (M = 병합 커밋)
               \     /
feature         C───D
```

> **분기가 없으면 Fast-forward, 분기가 있으면 3-way merge**

| | Fast-forward | 3-way merge |
| --- | --- | --- |
| 상황 | 브랜치가 직선으로 이어짐 | 브랜치가 갈라졌다가 다시 만남 |
| 동작 | 커밋 포인터만 이동 | 세 지점을 비교해 병합 |
| 병합 커밋 | 생성되지 않음 | 생성됨 |
| 충돌 가능성 | 없음 | 있음 |

관련 옵션

```bash
git merge --ff [브랜치]       # fast-forward가 가능하면 포인터만 이동 (기본값)
git merge --no-ff [브랜치]    # fast-forward가 가능해도 병합 커밋을 생성 (작업 흔적을 기록에 남김)
git merge --squash [브랜치]   # 브랜치의 변경을 하나로 묶어 스테이징 (커밋은 직접 생성)
```

**그 밖의 병합 방식**

- **rebase** : feature의 커밋을 떼어 main의 최신 커밋 뒤에 다시 붙이는 방식. 병합 커밋 없이 기록이 한 줄이 된다. 커밋을 새로 만드는 것이라 이미 다른 사람과 공유한 브랜치에는 사용하지 않는다.
- **squash merge** : 브랜치의 여러 커밋을 하나로 묶어 반영하는 방식. GitHub에서 PR을 merge할 때 옵션으로 고를 수 있다.

> `Already up to date.` : 병합하려는 브랜치의 내용이 이미 현재 브랜치에 모두 들어 있다는 뜻으로, 아무 일도 일어나지 않는다.

### 3.5 Merge conflict

**같은 파일의 같은 부분을 서로 다르게 수정**하면 충돌이 발생한다.  
Git은 자동 병합을 먼저 시도하고, 어느 쪽을 남길지 정하지 못하는 경우에만 merge를 멈추고 충돌로 알려 준다.

**해결 방법**

1. 충돌 파일 확인 (`git status`)
2. 충돌 코드 직접 수정
3. add 후 새로운 커밋 생성

**실습**

```bash
# 1) 레포지토리 초기화
git init
echo "hello" > test.txt
git add .
git commit -m "first commit"

# 2) feature 브랜치에서 같은 파일 수정
git branch feature
git switch feature
echo "hello from feature" > test.txt
git add .
git commit -m "update from feature"

# 3) main에서도 같은 파일 수정
git switch main
echo "hello from main" > test.txt
git commit -am "update from main"

# 4) 병합 시도 → 충돌 발생
git merge feature
```

```text
자동 병합: test.txt
충돌 (내용): test.txt에 병합 충돌
자동 병합이 실패했습니다. 충돌을 바로잡고 결과물을 커밋하십시오.
```

충돌이 난 파일을 열면(`cat test.txt`) 충돌 지점이 표시되어 있다.

```text
<<<<<<< HEAD
hello from main
=======
hello from feature
>>>>>>> feature
```

- `<<<<<<< HEAD` ~ `=======` : 현재 브랜치(`main`)의 내용
- `=======` ~ `>>>>>>> feature` : 병합하려는 브랜치(`feature`)의 내용

남길 내용으로 파일을 고치고 표시(`<<<<<<<`, `=======`, `>>>>>>>`)를 지운 뒤 커밋한다.

```bash
vi test.txt                               # 충돌 코드 직접 수정
git commit -am "resolve merge conflict"   # 병합 커밋 생성
git log --oneline --graph                 # 결과 확인
```

```text
*   3e2b2bb resolve merge conflict
|\
| * d16cece update from feature
* | 61aed9a update from main
|/
* d0bee2f first commit
```

> 병합을 그만두고 충돌 전 상태로 돌아가려면 `git merge --abort`를 실행한다.

---

## 4. 원격 저장소와 협업

### 4.1 원격 저장소 만들고 연결 및 Push 하기

**원격 저장소에 올리는 이유**

- 코드와 Git 사용 내역(커밋 이력)을 공유할 수 있다.
- 오픈 소스 개발에 참여하거나 내 프로젝트를 공개할 수 있다.
- 내 컴퓨터가 고장 나도 코드가 남아 있다. (백업)

> 내가 커밋한 내용은 push하기 전까지 내 컴퓨터의 `.git` 폴더 안에만 있다. 커밋을 했는데 GitHub에서 보이지 않는다면 아직 원격 저장소와 연결하지 않았거나 push를 하지 않은 것이다.

**순서**

1. GitHub에서 레포지토리를 생성한다.
   - 오른쪽 위 `+` > `New repository` 클릭
   - Repository name 입력, Public / Private 선택 후 `Create repository` 클릭
2. `Quick setup`에 표시된 주소를 복사한다. (`https://github.com/계정/저장소.git`)
3. 터미널에서 연결하고 push 한다.

```bash
git switch main                                # main 브랜치로 이동
git remote add origin 복사한_Quick_setup_주소   # 원격 저장소 연결
git remote -v                                  # 연결 확인
git push -u origin main                        # 로컬 커밋 업로드
```

`git remote -v`를 실행하면 주소가 두 줄 나온다. 아무것도 나오지 않으면 아직 연결되지 않은 상태다.

| 구분 | 방향 | 의미 |
| --- | --- | --- |
| `fetch` | 원격 저장소 → 내 컴퓨터 | Download |
| `push` | 내 컴퓨터 → 원격 저장소 | Upload |

4. GitHub에 가서 업로드한 내용을 확인한다.

**처음 push할 때 주의할 점**

- 로컬에 이미 커밋이 있다면 Add README, Add .gitignore, Add license를 선택하지 않는다. 원격에 내 컴퓨터에는 없는 커밋이 먼저 생겨 첫 push가 거절된다. .gitignore가 필요하면 로컬에서 만들어 커밋한 뒤 push한다.
- push는 **브랜치 단위**로 이루어진다. `git push -u origin main`은 main만 올리며, 다른 브랜치는 `git push origin 브랜치이름`으로 따로 올린다. 이미 main에 merge된 브랜치의 커밋은 main 기록 안에 포함되어 함께 올라간다.
- GitHub는 계정 비밀번호로 push할 수 없다. VS Code에서 GitHub 계정으로 로그인하거나, Personal Access Token을 만들어 비밀번호 대신 입력한다.
- GitHub에서 저장소 이름을 바꿨다면 `git remote set-url origin 새_주소`로 로컬에 저장된 주소를 수정한다.

### 4.2 기본 브랜치를 main으로 설정하는 법

Git을 설치한 환경에 따라 기본 브랜치가 `master`로 만들어질 수 있다. GitHub의 기본 브랜치는 `main`이므로 이름을 맞춰 준다.

```bash
git branch -m master main                    # 현재 저장소의 master 브랜치 이름을 main으로 변경
git config --global init.defaultBranch main  # 앞으로 git init 할 때 기본 브랜치를 main으로 생성
```

### 4.3 git fetch와 git pull

| 명령어 | 방향 | 동작 |
| --- | --- | --- |
| `git push` | 내 컴퓨터 → 원격 저장소 | 로컬 커밋을 업로드 |
| `git fetch` | 원격 저장소 → 내 컴퓨터 | 새 변경 사항을 가져와 확인만 하고, 내 작업 파일에는 병합하지 않음 |
| `git pull` | 원격 저장소 → 내 컴퓨터 | 가져온 변경 사항을 내 브랜치에 병합까지 함 |

```bash
git fetch origin
git pull origin main
```

- 다른 사람의 작업을 가져올 때는 보통 `git pull`을 쓴다.
- `git fetch`는 바로 병합하지 않고 어떤 변경 사항이 올라왔는지 먼저 확인하고 싶을 때 사용한다.
- VS Code가 "periodically run git fetch?"라고 묻는 것은 주기적으로 원격 저장소를 확인할지 묻는 것이다. fetch는 확인만 하므로 켜두어도 내 코드가 바뀌지 않으며, 원격에 새 커밋이 있으면 하단 상태바에 `↓1` 같은 표시로 알려준다.

### 4.4 README 만들고 로컬에 반영하기

`README.md`는 저장소 첫 화면에 표시되는 소개 문서이다. 파일이 없는 경우 GitHub에서 바로 만들 수 있다.

1. 저장소 화면에서 `Add a README` 클릭
2. 내용 작성 (마크다운 형식) → `Commit changes` 클릭
3. 로컬 저장소에 반영

```bash
git pull origin main    # 로컬에 새 커밋이 없으면 Fast-forward로 반영된다
```

4. 로컬에서 README 반영 내용 확인

> GitHub 웹에서 파일을 수정하면 GitHub에만 새 커밋이 생긴다. 로컬에서 다음 작업을 하기 전에 `git pull`부터 한다. 건너뛰고 push 하면 거절(`rejected`)된다.

### 4.5 현업 협업 흐름

팀으로 작업할 때는 main에 바로 반영하지 않고 브랜치와 Pull Request를 거친다.

```text
브랜치 생성 → 작업·커밋 → 브랜치 push → Pull Request → 리뷰·승인 → merge → 로컬 main pull
```

```bash
git switch -c feature/login             # 1) 새 브랜치 생성
git add .
git commit -m "feat: 로그인 기능 추가"    # 2) 작업 후 커밋
git push origin feature/login           # 3) 브랜치를 원격에 올리기
# 4) GitHub 웹에서 PR 생성 → 리뷰·승인 → merge
git switch main                         # 5) 내 컴퓨터를 최신 상태로
git pull origin main
```

브랜치는 로컬에서 `git switch -c`로 만들고, `git push origin 브랜치이름`은 이미 만든 브랜치를 원격에 올리는 명령어다.

### 4.6 Issue 생성 및 처리

Issue는 할 일, 버그 리포트, 기능 요청 등을 관리하는 기능이다. Issue → 브랜치 → Pull Request → 코드 리뷰 → Merge 순서로 작업한다.

**1) Issue 생성**

- `Issues` 탭 > `New issue` 클릭
- 예) "README 내용 보완" 이슈 생성 → `#1` 번호가 부여된다.
- 담당자(Assignees), 라벨(Labels) 등을 지정한다.

**2) 브랜치에서 작업 후 push**

```bash
git switch -c docs              # 브랜치 생성 + 만든 브랜치로 바로 이동
git add README.md
git commit -m "README Update"
git push origin docs
```

이 시점에는 변경 내용이 `docs` 브랜치에만 있고 `main`에는 아직 반영되지 않았다.

**3) Pull Request 생성**

- `Code` 탭(main)에 나타난 `Compare & pull request` 버튼 클릭
- 제목과 설명을 작성한다. (base: `main` ← compare: `docs`)
- 설명에 `fix: #1`을 적으면 PR이 병합될 때 #1 이슈가 자동으로 종료된다. (`close`, `fix`, `resolve` 계열 키워드 + 이슈 번호)
- `Create pull request` 클릭

**4) 코드 리뷰**

- `Files changed` 탭에서 변경 내용을 확인한다.
- 코드 줄에 코멘트를 남긴다.
- `Review changes` > `Submit review` 클릭

**5) Merge**

- `Merge pull request` > `Confirm merge` 클릭 → `docs`의 내용이 `main`에 병합된다.
- #1 이슈가 종료(Closed)되었는지 확인한다.

**6) 로컬 main 동기화**

```bash
git switch main
git pull origin main
git branch -d docs      # 병합이 끝난 브랜치 삭제
```

### 4.7 Clone, Fork, Pull Request

| | Clone | Fork |
| --- | --- | --- |
| 복사 위치 | 내 컴퓨터 | 내 GitHub 계정 |
| 사용 상황 | 그 저장소에 push 권한이 있을 때 (팀 내부 협업) | 원본에 push 권한이 없을 때 (오픈 소스 기여) |

```text
원본 저장소 ──fork──→ 내 GitHub 저장소 ──clone──→ 내 컴퓨터
     ↑                                              │
     └──────────── Pull Request ←──── push ─────────┘
```

**Pull Request(PR)** 는 내 변경 사항을 원본 저장소(또는 main 브랜치)에 반영해 달라고 요청하는 기능이다.

- 변경 내용 설명 : 무엇을, 왜 바꿨는지 작성
- 리뷰 요청 : 팀원이 코드를 확인하고 의견을 남김
- 병합 전 검증 : 승인과 테스트를 거친 뒤 merge

### 4.8 다른 레포지토리 가져오기 (Clone)

`git clone`은 원격 저장소를 커밋 이력까지 그대로 내 컴퓨터로 복사한다.

1. 내려받을 폴더를 만들고 이동한다.

```bash
mkdir clone
cd clone
```

2. 내려받을 레포지토리 페이지에서 주소를 복사한다.
   - 초록색 `<> Code` 버튼 클릭 > `HTTPS` 탭의 주소 복사
3. 복사한 주소로 clone 한다.

```bash
git clone https://github.com/fastapi/fastapi.git
```

4. 내려받은 내용을 확인한다.

```bash
ls                      # 저장소 이름과 같은 fastapi 폴더가 생긴다
cd fastapi
git log --oneline -5    # 커밋 이력까지 함께 받아졌는지 확인
git remote -v           # origin이 자동으로 연결되어 있다
```

- 원격 저장소가 `origin`으로 자동 연결되므로 `git init`, `git remote add`를 할 필요가 없다.
- 기존 Git 저장소 폴더 안에서 clone 하면 저장소가 중첩되므로 별도 폴더에서 실행한다.

---

## 5. Git 동작 원리

### 5.1 브랜치를 이동하면 파일은 어떻게 될까

브랜치를 바꿀 때 파일이 어디론가 옮겨지는 것은 아니다.

- 모든 커밋(모든 브랜치의 버전)은 `.git` 폴더 안에 함께 저장되어 있다.
- 내가 보고 편집하는 폴더(Working Directory)에는 한 번에 한 버전만 꺼내져 있다.
- `git switch`를 하면 Git이 `.git`에서 해당 브랜치의 버전을 꺼내 작업 폴더의 파일을 그 내용으로 덮어쓴다.
- 그래서 브랜치를 바꾸면 에디터의 파일 내용이 바뀌고, 한쪽 브랜치에만 있는 파일은 사라졌다가 다시 나타난다.

> 브랜치 이동 전에는 커밋을 먼저 해두는 것이 좋다. 커밋하지 않은 수정 사항이 있으면 Git이 이동을 막거나, 수정 사항이 다른 브랜치로 그대로 따라간다.

### 5.2 커밋은 어떻게 저장될까 (증분 저장)

커밋할 때마다 프로젝트 전체를 복사하지 않는다.

- 바뀐 파일만 새로 저장한다.
- 바뀌지 않은 파일은 이전에 저장된 것을 그대로 가리킨다.
- 예 : A, B, C 중 B만 수정해서 커밋하면, 새로 저장되는 것은 B뿐이다.

정확히는 커밋마다 그 시점의 전체 모습을 기록하되, 바뀌지 않은 부분은 재사용하는 방식이다. 그래서 커밋을 많이 해도 용량이 크게 늘지 않고, 브랜치를 만드는 것도 "여기서 갈라짐"이라는 표시 하나를 만드는 것이라 가볍다.

---

## 6. .gitignore와 연습 파일 관리

### 6.1 .gitignore

Git이 추적하지 않을 파일이나 폴더를 적어두는 파일이다.

```text
.env
__pycache__/
*.log
scratch/
.DS_Store
```

- 폴더 이름 끝에 `/`를 붙이면 그 폴더 전체를 무시한다.
- `.DS_Store`는 맥이 자동으로 만드는 파일로, 보통 무시 목록에 넣는다.
- .gitignore에 넣은 대상은 add, commit 자체가 되지 않는다.
- 이미 커밋한 파일은 나중에 .gitignore에 추가해도 계속 추적된다.

### 6.2 이미 올라간 파일 추적 해제

```bash
git rm -r --cached scratch/
git commit -m "chore: 연습 파일 추적 해제"
git push
```

- `--cached` : 내 컴퓨터의 파일은 그대로 두고 Git 추적에서만 뺀다.
- push하면 GitHub 레포 화면에서는 사라진다.
- 단, 예전 커밋 기록에는 남아 있다. 기록에서까지 지우려면 히스토리를 다시 써야 해서 복잡하고 위험하므로, 비밀번호나 개인정보를 올린 경우가 아니면 하지 않는다.

### 6.3 커밋 연습용 저장소 따로 만들기

커밋 연습용 파일은 커밋이 되어야 하므로 .gitignore로는 해결할 수 없다. 대신 원격 저장소와 연결하지 않은 별도 저장소를 만든다.

```bash
mkdir ~/git-scratch
cd ~/git-scratch
git init
```

remote를 연결하지 않았으므로 커밋, 브랜치, merge 연습은 자유롭게 할 수 있고 GitHub에는 올라가지 않는다.

---

## 7. 핵심 요약

- Git은 내 컴퓨터에서 버전을 관리하는 도구이고, GitHub는 Git 저장소를 올려 공유하고 협업하는 서비스다.
- 파일은 Working Directory → Staging Area(add) → Repository(commit) 순서로 관리되고, push와 pull로 원격 저장소와 주고받는다.
- 커밋은 push하기 전까지 내 컴퓨터에만 있다. `git remote -v`로 연결 상태를 확인하고, push는 브랜치 단위로 한다.
- 브랜치는 독립적인 작업 공간이며, 협업 시 main, develop, feature, release, hotfix처럼 역할을 나눠 관리한다.
- 분기가 없으면 Fast-forward(포인터 이동), 분기가 있으면 3-way merge(병합 커밋 생성)가 일어나고, 같은 줄을 다르게 수정하면 충돌을 직접 해결해야 한다.
- fetch는 원격의 변경 사항을 확인만 하고, pull은 내 브랜치에 병합까지 한다.
- 협업은 Issue → 브랜치 → push → Pull Request → 리뷰 → merge → pull 순서로 진행한다.
- Clone은 내 컴퓨터로, Fork는 내 GitHub 계정으로 저장소를 복사하는 것이다.
- 브랜치를 이동하면 `.git`에 저장된 버전으로 작업 폴더의 파일이 바뀌며, 커밋은 바뀐 파일만 새로 저장한다.
- .gitignore는 추적하지 않을 파일을 지정하고, 이미 추적 중인 파일은 `git rm --cached`로 뺀다.
