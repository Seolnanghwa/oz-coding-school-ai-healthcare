# Grid와 이력서 페이지 완성

## 1. 이력서 페이지 구조

이력서 페이지는 지금까지 배운 HTML 태그와 CSS를 한 화면에 모아 만든다.

```text
nav (고정 메뉴)
└ #resume (가운데 종이 박스)
   ├ header : 이름, 직함, 연락처
   ├ main
   │  ├ section#about       자기소개
   │  ├ section#experience  경력
   │  ├ section#education   교육
   │  ├ section#projects    프로젝트 (Grid 카드 + 모달)
   │  └ section#skills      기술 스택
   └ footer : Copyright
#to-top (맨 위로 버튼)
```

| 사용한 개념 | 적용한 곳 |
| --- | --- |
| 선택자 · 상속 · 박스 모델 · 외부 CSS | 전체 글꼴, 색, 여백, 종이 박스 |
| Flexbox | navbar, 연락처 줄, 경력 제목·날짜, 기술 스택 |
| Position | 고정 navbar, 맨 위로 버튼 |
| Media Query | 휴대폰 화면 배치 |
| **Grid** | 프로젝트 카드 배치 |
| **:not(:hover)** | 카드 흐리게 효과 |
| **popover 모달** | 프로젝트 상세 설명 창 |

---

## 2. HTML 태그 활용

### 2.1 head에 외부 리소스 연결

```html
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="./resume_style.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.0.1/css/all.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&display=swap" rel="stylesheet">
```

- `preconnect` : 폰트 서버에 미리 연결해 글꼴을 빨리 불러온다.
- Google Fonts는 아이콘(Material Symbols)도 제공한다. `<span class="material-symbols-outlined">favorite</span>`처럼 글자 이름을 넣으면 아이콘으로 보인다.

### 2.2 table (표)

기본 정보나 경력처럼 행과 열로 보여줄 내용은 `<table>`로 만든다.

```html
<table border="1">
    <thead>
        <tr>
            <th>회사명</th>
            <th>기간</th>
            <th>직급</th>
            <th>업무 사항</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td>회사 이름</td>
            <td>2022.03 ~ 2025.05</td>
            <td>직급</td>
            <td>담당 업무</td>
        </tr>
    </tbody>
</table>
```

| 태그 | 의미 |
| --- | --- |
| `<table>` | 표 전체 |
| `<thead>` / `<tbody>` | 머리글 영역 / 본문 영역 |
| `<tr>` | 행(table row) |
| `<th>` | 머리글 칸. 굵게, 가운데 정렬 |
| `<td>` | 일반 칸(table data) |

- `border="1"`은 HTML 속성으로 테두리를 주는 옛 방식이다. 보통은 CSS `border`로 준다.
- 칸 안의 줄바꿈은 `<br>`을 쓴다.

### 2.3 ol 목록 번호 모양

```html
<ol type="i">
    <li>취미</li>
    <li>좋아하는 음식</li>
</ol>
```

- `type` : `1`(기본), `a`, `A`, `i`(로마 숫자 소문자), `I`

### 2.4 form (지원서 보내기)

```html
<form action="">
    <label for="email">담당자 이메일:</label>
    <input id="email" type="email" name="Email" placeholder="a@example.com">
    <label for="company">회사명:</label>
    <input id="company" type="text" name="companyName" placeholder="(주)Paper Company">
    <button>이력서 전송하기</button>
</form>
```

- `label`의 `for`와 `input`의 `id`를 맞추면 글자를 눌러도 입력칸이 선택된다.
- `name`이 있어야 서버로 값이 전송된다.

### 2.5 시맨틱 태그와 페이지 안 이동

```html
<ul id="navbar__menu">
    <li><a href="#about">자기소개</a></li>
    <li><a href="#projects">프로젝트</a></li>
</ul>

<section id="about">...</section>
<article class="card">...</article>
```

- `href="#id"` : 같은 페이지의 그 id 위치로 이동한다.
- `<section>`은 주제별 구역, `<article>`은 독립적인 카드 하나에 쓴다.

---

## 3. CSS 레이아웃 활용

### 3.1 고정 navbar (position: fixed + flex)

```css
#navbar {
    position: fixed;      /* 스크롤해도 화면 맨 위에 붙어 있음 */
    top: 0;
    left: 0;
    right: 0;
    z-index: 10;          /* 다른 요소들보다 위에 보이게 */
    background-color: white;
}

#navbar__inner {
    max-width: 870px;
    margin: 0 auto;
    height: 3.4rem;
    display: flex;
    justify-content: space-between;   /* 로고는 왼쪽, 메뉴는 오른쪽 끝 */
    align-items: center;
}

body {
    padding-top: 3.4rem;  /* 고정된 navbar 높이만큼 본문을 내려줌 */
}
```

- fixed 요소는 흐름에서 빠지므로 본문이 navbar 밑에 깔린다. `body`에 navbar 높이만큼 `padding-top`을 준다.

### 3.2 메뉴 이동을 부드럽게

```css
html {
    scroll-behavior: smooth;   /* 메뉴를 누르면 부드럽게 스크롤 */
}

section {
    scroll-margin-top: 4.5rem; /* 이동했을 때 고정 navbar에 제목이 가려지지 않게 */
}
```

### 3.3 가운데 종이 박스

```css
#resume {
    max-width: 870px;
    min-height: 100vh;
    margin: 0 auto;            /* 좌우 auto → 가운데 정렬 */
    background-color: white;
}
```

- `max-width` : 화면이 넓어도 이 이상 커지지 않고, 좁으면 같이 줄어든다.

### 3.4 Flexbox로 한 줄 배치

```css
#contact-row {
    display: flex;
    flex-wrap: wrap;           /* 좁으면 다음 줄로 */
    gap: 0.4rem 1.4rem;        /* 위아래 0.4rem, 좌우 1.4rem */
}

.item-head {
    display: flex;
    justify-content: space-between;   /* 제목은 왼쪽, 날짜는 오른쪽 끝 */
    align-items: baseline;            /* 글자 크기가 달라도 글자 밑선을 맞춤 */
}

.item-date {
    white-space: nowrap;              /* 날짜가 중간에 줄바꿈되지 않게 */
}

#introduce {
    display: flex;
    justify-content: center;
    gap: 5rem;                        /* 사진과 기본 정보 표를 나란히 */
}
```

- `gap`에 값을 두 개 쓰면 `행 간격 열 간격` 순서다.

---

## 4. Grid로 프로젝트 카드 배치

### 4.1 grid-template-areas

```html
<div class="project-grid">
    <article class="card p-xray">...</article>
    <article class="card p-ulcer">...</article>
    <article class="card p-screen">...</article>
    <article class="card p-ivf">...</article>
    <article class="card p-smoke">...</article>
</div>
```

```css
.project-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;   /* 1:1 두 칸 */
    gap: 1rem;
    grid-template-areas:
        "xray   xray"
        "ulcer  screen"
        "ivf    smoke";
}

.p-xray   { grid-area: xray; }
.p-ulcer  { grid-area: ulcer; }
.p-screen { grid-area: screen; }
.p-ivf    { grid-area: ivf; }
.p-smoke  { grid-area: smoke; }
```

```text
┌───────────────────────┐
│         xray          │   ← 대표 프로젝트는 두 칸을 차지
├───────────┬───────────┤
│   ulcer   │  screen   │
├───────────┼───────────┤
│    ivf    │   smoke   │
└───────────┴───────────┘
```

- 같은 이름을 여러 칸에 쓰면 그 칸들을 합친 영역이 된다.
- 영역 이름은 따옴표 한 줄이 한 행이다.

### 4.2 카드 안은 Flexbox

```css
.card {
    display: flex;
    flex-direction: column;
    padding: 1.1rem 1.2rem;
    border: 1px solid #e1e6ec;
    border-radius: 0.5rem;
    transition: opacity 0.2s, filter 0.2s;
}

.card ul {
    flex: 1;                   /* 남는 세로 공간을 목록이 차지 → 버튼이 아래로 */
}

.card-btn {
    align-self: flex-start;    /* 버튼은 왼쪽에 내용 크기만큼만 */
    cursor: pointer;
}
```

- Grid는 카드 배치, Flex는 카드 안쪽 배치처럼 함께 쓴다.
- 카드마다 내용 길이가 달라도 버튼이 항상 맨 아래에 줄을 맞춘다.

### 4.3 :not(:hover) 흐리게 효과

```css
.project-grid:hover .card:not(:hover) {
    opacity: 0.55;
    filter: grayscale(1);
}
```

- 그리드에 마우스가 올라가 있을 때, 마우스가 올라가 있지 **않은** 카드만 흐리게 만든다.
- `transition`을 주면 바뀌는 모습이 부드럽게 보인다.

---

## 5. popover로 모달 띄우기

### 5.1 HTML

```html
<button class="card-btn" popovertarget="modal-xray">자세히 보기</button>

<div class="modal" id="modal-xray" popover>
    <div class="modal-head">
        <p class="modal-title">프로젝트 이름</p>
        <button class="modal-close" popovertarget="modal-xray" popovertargetaction="hide">✕</button>
    </div>
    <ul>
        <li>상세 내용</li>
    </ul>
</div>
```

- `popover` 속성을 가진 요소는 처음에 숨겨져 있다.
- 버튼의 `popovertarget`에 그 id를 적으면 버튼을 눌렀을 때 창이 뜬다. JavaScript 없이 동작한다.
- `popovertargetaction="hide"` : 닫기 버튼. 바깥을 클릭하거나 Esc를 눌러도 닫힌다.

### 5.2 CSS

```css
.modal {
    width: min(640px, 90vw);   /* 640px과 화면 너비 90% 중 작은 값 */
    max-height: 80vh;
    border: none;
    border-radius: 0.6rem;
}

.modal::backdrop {
    background-color: rgba(65, 79, 94, 0.45);   /* 모달 뒤 화면을 어둡게 */
}
```

- `min()` : 넓은 화면에서는 640px, 휴대폰에서는 화면의 90%가 된다.
- `::backdrop` : 모달 뒤를 덮는 가상 요소
- `rgba(빨강, 초록, 파랑, 투명도)` : 마지막 값이 0이면 투명, 1이면 불투명

---

## 6. 맨 위로 버튼

```html
<a href="#" id="to-top" aria-label="맨 위로"><i class="fa-solid fa-arrow-up"></i></a>
```

```css
#to-top {
    position: fixed;
    right: 1.5rem;
    bottom: 1.5rem;
    width: 2.6rem;
    height: 2.6rem;
    display: flex;             /* 화살표를 정가운데에 */
    justify-content: center;
    align-items: center;
    border-radius: 50%;        /* 동그라미 */
}
```

- `href="#"`은 페이지 맨 위로 이동한다.
- `aria-label` : 글자가 없는 버튼을 화면 낭독기가 읽을 수 있게 설명을 붙인다.

---

## 7. Media Query로 휴대폰 화면 맞추기

```css
@media (max-width: 640px) {
    #navbar__logo {
        display: none;               /* 좁은 화면에서는 로고 숨기고 메뉴만 */
    }

    #navbar__menu {
        width: 100%;
        justify-content: space-between;
    }

    .item-head {
        flex-direction: column;      /* 제목과 날짜를 위아래로 */
    }

    .project-grid {
        grid-template-columns: 1fr;  /* 카드 한 줄에 하나씩 */
        grid-template-areas:
            "xray"
            "ulcer"
            "screen"
            "ivf"
            "smoke";
    }
}
```

- Grid는 `grid-template-areas`만 바꾸면 HTML을 건드리지 않고 배치를 통째로 바꿀 수 있다.

---

## 8. 자주 쓴 선택자와 속성

| 코드 | 의미 |
| --- | --- |
| `a[href]` | href 속성을 가진 a만 선택 (속성 선택자) |
| `color: inherit` | 부모 글자색을 그대로 사용 |
| `.item li ul` | li 안에 들어 있는 ul만 선택 (한 단계 들여쓴 목록) |
| `.fa-solid.fa-briefcase` | 두 class를 **모두** 가진 요소 (띄어쓰기 없음) |
| `line-height: 1.75` | 줄 간격을 글자 크기의 1.75배로 |
| `letter-spacing` | 글자 사이 간격 |
| `border-radius: 50%` | 정사각형을 동그라미로 |
| `cursor: pointer` | 마우스를 올리면 손가락 모양 |
| `transition` | 값이 바뀔 때 부드럽게 변하게 |

---

## 9. 핵심 요약

- 이력서 페이지는 시맨틱 태그(nav, header, main, section, article, footer)로 구조를 나누고, 표는 table, 입력은 form으로 만든다.
- 고정 navbar는 `position: fixed` + `z-index`로 띄우고, 본문에 navbar 높이만큼 `padding-top`을 준다.
- `scroll-behavior: smooth`와 `scroll-margin-top`으로 메뉴 이동을 부드럽게 하고 제목이 가려지지 않게 한다.
- Grid의 `grid-template-areas`로 카드 배치를 그림처럼 정하고, 카드 안쪽은 Flex로 배치한다.
- `.부모:hover .자식:not(:hover)`로 마우스를 올린 것만 남기고 나머지를 흐리게 만든다.
- `popover`와 `popovertarget`을 쓰면 JavaScript 없이 모달을 띄울 수 있고, `::backdrop`으로 뒤 배경을 어둡게 한다.
- Media Query에서 `grid-template-areas`만 바꿔 휴대폰 화면에서는 카드를 한 줄씩 쌓는다.
