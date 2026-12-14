# Flexbox, Grid, Bootstrap과 JavaScript 이력서

## 1. CSS Flexbox와 Grid

### 1.1 레이아웃 도구 비교

아무 레이아웃 속성도 주지 않으면 요소는 **Normal Flow**(Inline은 왼쪽→오른쪽, Block은 위→아래)로 배치된다. Normal Flow만으로는 가로 정렬, 가운데 정렬, 간격 맞추기가 어렵기 때문에 아래 도구를 사용한다.

| 도구 | 차원 | 용도 |
| --- | --- | --- |
| `position` | - | 특정 요소의 위치 조정. 배치 제어는 되지만 레이아웃용은 아님 |
| Flexbox | 1차원 (가로 **또는** 세로) | 한 방향으로 늘어선 요소들의 정렬과 간격 |
| Grid | 2차원 (가로 **와** 세로) | 행과 열로 이루어진 페이지 구조 자체를 설계 |

### 1.2 Flexbox 기본

**Flexbox(Flexible Box Layout)** 는 여러 박스를 한 방향으로 유연하게 배치하기 위한 레이아웃 시스템이다.

- 요소들을 가로 또는 세로 중 **한 방향**으로 정렬
- 요소의 크기와 간격을 유연하게 조절하고, 남은 공간을 원하는 비율로 분배
- 부모가 자식의 배치와 정렬을 제어
- 반응형 디자인을 구현하는 데 매우 유용

`display: flex`를 주면 부모는 **flex container**, 직계 자식은 **flex item**이 된다.

```html
<div class="container">
    <div class="item">A</div>
    <div class="item">B</div>
    <div class="item">C</div>
</div>
```

```css
.container {
    display: flex;
    gap: 10px;          /* 아이템 사이 간격 */
}
.item {
    width: 80px;
    height: 80px;
    background: skyblue;
}
```

#### 주축과 교차축

Flexbox는 두 개의 축을 기준으로 요소를 배치하고 정렬한다.

| 축 | 의미 | 정렬 속성 |
| --- | --- | --- |
| 주축 (Main Axis) | 요소들이 배치되는 기본 방향 | `justify-content` |
| 교차축 (Cross Axis) | 주축에 수직인 방향 | `align-items` |

```text
flex-direction: row (기본값)           flex-direction: column

  주축 ──────────────▶                   교차축 ──────▶
  ┌───┐ ┌───┐ ┌───┐                     ┌───────────┐  주
  │ A │ │ B │ │ C │  │ 교차축            │     A     │  축
  └───┘ └───┘ └───┘  ▼                   ├───────────┤  │
                                         │     B     │  │
                                         ├───────────┤  ▼
                                         │     C     │
                                         └───────────┘
```

- 요소들이 **가로**로 배치되면 주축은 가로, 교차축은 세로
- 요소들이 **세로**로 배치되면 주축은 세로, 교차축은 가로

`flex-direction`을 `column`으로 바꾸면 `justify-content`와 `align-items`가 담당하는 방향도 함께 바뀐다.

#### 정렬 순서

정렬할 때는 이 순서로 생각한다.

1. **주축 방향 결정** — `flex-direction` (기본값 `row`)
2. **주축 정렬 결정** — `justify-content` (기본값 `flex-start`)
3. **교차축 정렬 결정** — `align-items` (기본값 `stretch`)

### 1.3 Flex Container 속성

부모(`display: flex`가 적용된 요소)에 쓰는 속성이다.

#### flex-direction — 주축 방향

| 값 | 방향 |
| --- | --- |
| `row` (기본값) | 가로, 왼쪽 → 오른쪽 |
| `row-reverse` | 가로, 오른쪽 → 왼쪽 |
| `column` | 세로, 위 → 아래 |
| `column-reverse` | 세로, 아래 → 위 |

#### justify-content — 주축 정렬

| 값 | 정렬 |
| --- | --- |
| `flex-start` (기본값) | 시작점에 모음 |
| `center` | 가운데에 모음 |
| `flex-end` | 끝점에 모음 |
| `space-between` | 요소 사이 간격 균일, 양 끝에는 간격 없음 |
| `space-around` | 요소마다 양옆에 같은 간격 (양 끝 간격은 사이 간격의 절반) |
| `space-evenly` | 양 끝과 요소 사이 간격이 모두 같음 |

```text
flex-start     [A][B][C]
center               [A][B][C]
flex-end                   [A][B][C]
space-between  [A]        [B]        [C]
space-around     [A]     [B]     [C]
space-evenly      [A]    [B]    [C]
```

#### align-items — 교차축 정렬

| 값 | 정렬 |
| --- | --- |
| `stretch` (기본값) | 교차축 방향으로 컨테이너를 꽉 채움 (높이를 지정하지 않았을 때) |
| `flex-start` | 교차축의 시작점 (row일 때 위) |
| `center` | 교차축의 가운데 |
| `flex-end` | 교차축의 끝점 (row일 때 아래) |

`justify-content: center` + `align-items: center` 조합이 가장 많이 쓰는 **가운데 정렬**이다.

```css
.item {
    display: flex;
    justify-content: center;   /* 가로 가운데 */
    align-items: center;       /* 세로 가운데 */
}
```

#### flex-wrap — 줄바꿈

| 값 | 동작 |
| --- | --- |
| `nowrap` (기본값) | 넘쳐도 한 줄에 배치 (아이템이 줄어듦) |
| `wrap` | 컨테이너를 넘치면 다음 줄로 줄바꿈 |
| `wrap-reverse` | 줄바꿈하되 줄 순서를 거꾸로 |

#### flex-flow — 단축 속성

`flex-direction`과 `flex-wrap`을 한 번에 설정한다.

```css
.box { flex-flow: row wrap; }   /* flex-direction: row; flex-wrap: wrap; */
```

#### align-content — 여러 줄 사이 간격

`flex-wrap: wrap`으로 **줄이 여러 개**일 때, 줄들을 교차축 방향으로 어떻게 배치할지 정한다. 한 줄일 때는 효과가 없다.

| 값 | 배치 |
| --- | --- |
| `flex-start` | 줄들을 컨테이너의 꼭대기에 정렬 |
| `flex-end` | 줄들을 컨테이너의 바닥에 정렬 |
| `center` | 줄들을 가운데에 정렬 |
| `space-between` | 줄들 사이에 동일한 간격 |
| `space-around` | 줄들 주위에 동일한 간격 |
| `stretch` (기본값) | 줄들을 컨테이너에 맞도록 늘림 |

> `align-items`는 **한 줄 안에서** 아이템을 정렬하고, `align-content`는 **줄 덩어리 전체**를 정렬한다.

#### gap — 아이템 사이 간격

```css
.container { gap: 10px; }          /* 가로·세로 간격 모두 10px */
.container { gap: 20px 10px; }     /* 행 간격 20px, 열 간격 10px */
```

### 1.4 Flex Item 속성

자식(flex item)에 쓰는 속성이다.

#### flex — 비율 조절

남은 공간을 숫자 비율대로 나눠 갖는다.

```css
.a { flex: 1; }
.b { flex: 2; }   /* .a의 두 배 */
.c { }            /* flex 값 없음 → 자기 크기만 차지 */
```

- `flex: 1` = 남은 공간을 다 차지하기
- flex 값이 없는 아이템이 있으면, 그 아이템을 뺀 남은 공간을 flex 값이 있는 아이템끼리 비율대로 나눈다.

#### align-self — 하나만 따로 정렬

교차축을 따라 **특정 아이템 하나**의 정렬을 지정한다. 부모의 `align-items`보다 우선한다.

| 값 | 정렬 |
| --- | --- |
| `flex-start` | 시작점 |
| `center` | 가운데 |
| `flex-end` | 끝점 |

```css
.container { display: flex; align-items: flex-start; }
.item-special { align-self: flex-end; }   /* 이 아이템만 아래로 */
```

#### order — 보이는 순서 바꾸기

HTML 순서는 그대로 두고 화면에 보이는 순서만 바꾼다.

- 기본값 `0`, 숫자가 작을수록 앞에 배치
- 양의 정수, 음의 정수, 0 모두 가능 (예: `-1`, `0`, `5`)

```css
.item-last { order: -1; }   /* 맨 앞으로 */
```

### 1.5 Flexbox 활용 예제

#### 연락처 한 줄로 배치

```html
<div class="contact-row">
    <span>seol.ditto@gmail.com</span>
    <span class="divider">|</span>
    <span>010-1111-2222</span>
    <span class="divider">|</span>
    <a class="github-link" href="https://github.com/seol-ditto">
        <i class="fa-brands fa-github"></i>GitHub
    </a>
</div>
```

```css
.contact-row {
    display: flex;
    gap: 4px;
    font-size: 0.9rem;
    justify-content: center;
    margin: 16px;
}
```

#### footer를 화면 아래에 붙이기

`main`이 남은 높이를 모두 가져가서 `footer`가 화면 아래로 밀려난다.

```css
body {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}
main {
    flex: 1;
}
```

#### 커머스 페이지 레이아웃

프로젝트 규모가 커질수록 페이지 구조를 먼저 구상하는 것이 중요한다.

```text
┌──────────────────────────────────────────────┐
│ header : 로고(h1)              nav(ul > li)    │
├──────────────────────────────────────────────┤
│ main   : 카테고리 필터                         │
│          [상품] [상품] [상품] [상품]            │
├──────────────────────────────────────────────┤
│ footer : 서비스 정보   |   연락처(address)      │
└──────────────────────────────────────────────┘
```

```css
/* 헤더: 로고는 왼쪽, 내비게이션은 오른쪽 */
header {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

/* 내비게이션: 복합 선택자로 ul만 가로 배치 */
nav ul {
    display: flex;
    list-style: none;
    gap: 20px;
}

/* 카테고리 필터 */
.category-container {
    display: flex;
    align-items: center;
}

/* 상품 목록: 카드를 가로로 */
.product-list {
    display: flex;
    gap: 20px;
}

/* 버튼 */
.product-button {
    background-color: blue;
    color: white;
    border-radius: 5px;
    cursor: pointer;   /* 클릭 가능함을 표시 */
}
```

- 푸터의 연락처는 시맨틱 태그 `<address>`로 감싸고, 이메일 링크는 `href="mailto:주소"`로 작성한다.

#### 반응형 Navigation Bar

화면이 좁아지면 `flex-direction`을 `column`으로 바꿔 세로로 쌓는다.

```css
.navbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

@media (max-width: 400px) {
    .navbar {
        flex-direction: column;
        align-items: flex-start;
    }
}
```

### 1.6 Grid 기본

**Grid**는 행(row)과 열(column)을 동시에 제어하는 **2차원** 레이아웃 시스템이다. 화면 전체 구조를 만들 때 사용한다.

- **Grid Container**: `display: grid`가 적용된 부모
- **Grid Item**: container의 직계 자식 요소
- 배치는 container(부모) 기준으로 결정된다.

```html
<div class="container">
    <div class="item">A</div>
    <div class="item">B</div>
    <div class="item">C</div>
    <div class="item">D</div>
    <div class="item">E</div>
    <div class="item">F</div>
</div>
```

```css
.container {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
}
.item {
    height: 80px;
    border: 1px solid black;
    display: flex;              /* 칸 안의 글자는 flex로 가운데 정렬 */
    align-items: center;
    justify-content: center;
}
```

> Grid로 큰 틀을 나누고, 칸 안의 정렬은 Flexbox로 하는 조합을 자주 쓴다.

### 1.7 Grid 열과 행 만들기

#### 열 — grid-template-columns

```css
grid-template-columns: 25% 25% 25% 25%;   /* 4열, 각 25% */
grid-template-columns: repeat(4, 25%);    /* 위와 같은 뜻 */
grid-template-columns: 1fr 2fr 1fr;       /* 남은 공간을 1:2:1 비율로 */
```

- `repeat(횟수, 크기)`: 같은 크기를 반복할 때
- `fr` (fraction): 남은 공간을 나눠 갖는 비율 단위. `%`와 달리 `gap`을 뺀 나머지를 나누기 때문에 넘치지 않는다.

#### 행 — grid-template-rows / grid-auto-rows

```css
grid-template-rows: 80px 80px;   /* 1행, 2행 높이를 직접 지정 */
grid-auto-rows: 80px;            /* 지정하지 않은 행이 자동으로 생길 때의 높이 */
```

#### gap

```css
gap: 10px;   /* 칸 사이 간격 */
```

> 같은 속성을 여러 번 쓰면 **마지막 줄**이 적용된다. 여러 값을 비교해 볼 때는 쓰지 않을 줄을 주석으로 막아 두면 헷갈리지 않는다.

### 1.8 grid-template-areas

칸마다 이름을 붙여 **지도를 그리듯** 레이아웃을 설계한다.

1. 부모에 `grid-template-areas`로 칸 배치를 문자열로 적는다. 따옴표 한 줄이 한 행이다.
2. 자식에 `grid-area`로 자기가 들어갈 이름을 지정한다.
3. 같은 이름이 여러 칸에 걸쳐 있으면 그 칸들을 합쳐서 차지한다. (직사각형 모양이어야 함)

```css
.container {
    display: grid;
    gap: 10px;
    grid-template-columns: 1fr 1fr 1fr;
    grid-template-rows: repeat(4, 200px);
    grid-template-areas:
        "img1 img3 img3"
        "img1 img4 img6"
        "img2 img2 img6"
        "img5 img5 img5";
}

.img1 { grid-area: img1; }
.img2 { grid-area: img2; }
.img3 { grid-area: img3; }
.img4 { grid-area: img4; }
.img5 { grid-area: img5; }
.img6 { grid-area: img6; }
```

```text
┌──────┬──────────────┐
│      │     img3     │
│ img1 ├──────┬───────┤
│      │ img4 │       │
├──────┴──────┤ img6  │
│    img2     │       │
├─────────────┴───────┤
│        img5         │
└─────────────────────┘
```

#### 갤러리 꾸미기

```css
/* 이미지가 칸을 꽉 채우도록 */
.container .item img {
    width: 100%;
    height: 100%;
    object-fit: cover;     /* 비율을 유지하면서 칸을 채우고 넘치는 부분은 잘라냄 */
    transition: 0.5s;
    border-radius: 10px;
}

/* 마우스를 올린 이미지만 남기고 나머지는 흐리게 */
.container:hover .item img:not(:hover) {
    filter: grayscale(1);
    opacity: 0.5;
}
```

갤러리 HTML은 Emmet으로 한 번에 만들 수 있다.

```text
.container>.item.img$*6>img[src="" alt="Img$"]
```

### 1.9 갤러리 실습

`img2`를 세로로 3칸 길게 쓴 배치이다. 사진 칸(`src`)은 비워 두었으니 내 사진 경로를 넣어 쓴다.

```html
<div class="container">
    <div class="item img1"><img src="" alt="사진 1"></div>
    <div class="item img2"><img src="" alt="사진 2"></div>
    <div class="item img3"><img src="" alt="사진 3"></div>
    <div class="item img4"><img src="" alt="사진 4"></div>
    <div class="item img5"><img src="" alt="사진 5"></div>
    <div class="item img6"><img src="" alt="사진 6"></div>
</div>
```

```css
.container {
    display: grid;
    gap: 0.8rem;
    padding: 10%;
    grid-template-columns: 1fr 1fr 1fr;
    grid-template-rows: repeat(4, 200px);
    grid-template-areas:
        "img1 img2 img3"
        "img1 img2 img6"
        "img4 img2 img6"
        "img4 img5 img5";
}
.container:hover img:not(:hover) { filter: grayscale(1); opacity: 0.5; }
img { width: 100%; height: 100%; object-fit: cover; border-radius: .6rem; }
.img1 { grid-area: img1; }
.img2 { grid-area: img2; }
.img3 { grid-area: img3; }
.img4 { grid-area: img4; }
.img5 { grid-area: img5; }
.img6 { grid-area: img6; }
```

```text
┌──────┬──────┬──────┐
│ img1 │      │ img3 │
│      │      ├──────┤
├──────┤ img2 │      │
│      │      │ img6 │
│ img4 ├──────┴──────┤
│      │    img5     │
└──────┴─────────────┘
```

> `alt`에는 사진 설명을 적는다. 사진이 안 뜰 때 대신 보이고, 화면 낭독기가 읽어 준다.

### 1.10 연습 사이트

| 주제 | 사이트 |
| --- | --- |
| Flexbox | [Flexbox Froggy](https://flexboxfroggy.com/#ko) |
| Grid | [Grid Garden](https://cssgridgarden.com/#ko) |

---

## 2. Bootstrap

### 2.1 부트스트랩이란?

- CSS & JavaScript UI 프레임워크
- 반응형 웹을 빠르게 만들기 위한 도구
- 미리 정의된 **Grid, Component, Utility class** 제공 → 클래스 이름만으로 레이아웃 구성
- 일정한 UI 품질 유지

> "CSS를 직접 안 만들어도 된다"

공식 사이트: https://getbootstrap.com/

### 2.2 설치 (CDN)

`<head>`에 CSS를, 모달·내비게이션 접기처럼 동작이 필요한 컴포넌트를 쓰려면 JS도 함께 넣는다.

```html
<!-- CSS -->
<link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css"
      rel="stylesheet"
      integrity="sha384-sRIl4kxILFvY47J16cr9ZwB07vP4J8+LH7qKQnuqkuIAvNWLzeN8tE5YBujZqJLB"
      crossorigin="anonymous">

<!-- JS (</body> 바로 앞 또는 head) -->
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"></script>
```

- 부트스트랩 JS를 넣으면 별도 JS 코드 없이 정해진 마크업과 `data-bs-*` 속성만으로 UI 동작이 완성된다.
- 내 CSS로 부트스트랩 스타일을 덮어쓰려면 내 `<link rel="stylesheet">`를 부트스트랩 **뒤에** 둔다. (같은 우선순위면 나중 코드가 이김)

### 2.3 Flex 유틸리티

CSS를 쓰지 않고 클래스만으로 Flexbox를 적용한다.

```html
<div class="d-flex justify-content-center">
    <div>알림</div>
    <div class="badge bg-danger">5</div>
</div>
```

| 클래스 | 같은 CSS |
| --- | --- |
| `d-flex` | `display: flex` |
| `justify-content-center` | `justify-content: center` |
| `align-items-center` | `align-items: center` |
| `flex-column` | `flex-direction: column` |

### 2.4 Button

```html
<button class="btn btn-primary">확인</button>
<button class="btn btn-danger">취소</button>
<button class="btn btn-info">보류</button>
```

`btn` 기본 클래스에 색상 클래스(`btn-primary`, `btn-secondary`, `btn-danger`, `btn-info` 등)를 붙이다.

### 2.5 Card

```html
<div class="card" style="width: 18rem;">
    <div class="card-body">
        <h5 class="card-title">제목</h5>
        <p class="card-text">설명 텍스트</p>
        <a href="#" class="btn btn-primary">이동</a>
    </div>
</div>
```

카드 위에 이미지를 넣을 때는 `card-body` 앞에 `<img class="card-img-top">`을 둔다.

### 2.6 Grid 시스템

- 한 줄을 **12칸**으로 나눠서 사용
- `container` → `row` → `col` 구조

```html
<div class="container">
    <div class="row">
        <div class="col-6 bg-primary">왼쪽</div>
        <div class="col-6 bg-secondary">오른쪽</div>
    </div>
</div>
```

| 클래스 | 의미 |
| --- | --- |
| `col-6` | 12칸 중 6칸 (절반) |
| `col-4` | 12칸 중 4칸 (1/3) |
| `col-md-4` | 화면이 md(768px) 이상일 때만 4칸, 그보다 좁으면 한 줄 전체 |

`col-md-*`처럼 화면 크기를 붙이면 Media Query를 직접 쓰지 않아도 반응형이 된다.

> CSS의 `display: grid`와는 다른 개념이다. 부트스트랩 Grid는 Flexbox로 만든 12칸 열 시스템이다.

### 2.7 실습 1. 기본 레이아웃

목표: 카드 3개를 한 줄에 배치

```html
<div class="container mt-5">
    <div class="row">
        <div class="col-md-4">
            <div class="card p-3">카드 1</div>
        </div>
        <div class="col-md-4">
            <div class="card p-3">카드 2</div>
        </div>
        <div class="col-md-4">
            <div class="card p-3">카드 3</div>
        </div>
    </div>
</div>
```

- `mt-5`: margin-top, `p-3`: padding (여백 유틸리티. 숫자가 클수록 넓음)
- 화면이 좁아지면 `col-md-4`가 한 줄씩 세로로 쌓이다.

### 2.8 실습 2. Navbar

```html
<nav class="navbar navbar-expand-lg navbar-dark bg-dark">
    <div class="container">
        <a class="navbar-brand text-white" href="#">MySite</a>

        <!-- 좁은 화면에서 나타나는 햄버거 버튼 -->
        <button class="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#navMenu">
            <span class="navbar-toggler-icon"></span>
        </button>

        <!-- 버튼으로 접고 펼치는 메뉴 -->
        <div class="collapse navbar-collapse" id="navMenu">
            <ul class="navbar-nav">
                <li class="nav-item"><a class="nav-link active" href="#">Home</a></li>
                <li class="nav-item"><a class="nav-link" href="#">About</a></li>
                <li class="nav-item"><a class="nav-link" href="#">Contact</a></li>
            </ul>
        </div>
    </div>
</nav>
```

- `navbar-expand-lg`: lg(992px) 이상에서는 메뉴를 펼쳐 보여 주고, 그보다 좁으면 햄버거 버튼으로 접힘
- `data-bs-toggle="collapse"` + `data-bs-target="#navMenu"`: 버튼을 누르면 `id="navMenu"` 영역을 접고 펼침 (부트스트랩 JS 필요)

### 2.9 실습 3. Modal

```html
<!-- 모달을 여는 버튼 -->
<div class="container mt-5 text-center">
    <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#exampleModal">
        모달 열기
    </button>
</div>

<!-- 모달 -->
<div class="modal fade" id="exampleModal" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">확인</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
                정말로 삭제하시겠습니까?
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">취소</button>
                <button class="btn btn-danger">삭제</button>
            </div>
        </div>
    </div>
</div>
```

| 속성 | 역할 |
| --- | --- |
| `data-bs-toggle="modal"` | 클릭하면 모달을 연다 |
| `data-bs-target="#exampleModal"` | 열 모달의 id |
| `data-bs-dismiss="modal"` | 클릭하면 모달을 닫는다 |
| `modal fade` | 열고 닫을 때 서서히 나타나는 효과 |
| `modal-dialog-centered` | 화면 세로 가운데에 표시 |

### 2.10 v5와 v6의 차이

강의 예제는 **v5.3.8** 기준이다. **v6.0.0-alpha.1**에서는 클래스 이름과 모달 구조가 바뀌었다.

| 항목 | v5.3.8 | v6.0.0-alpha.1 |
| --- | --- | --- |
| 버튼 | `btn btn-primary` | `btn-solid theme-primary` |
| 모달 요소 | `<div class="modal">` 안에 `modal-dialog` → `modal-content` | 브라우저 기본 `<dialog class="dialog">` |
| 모달 영역 | `modal-header` / `modal-body` / `modal-footer` | `dialog-header` / `dialog-body` / `dialog-footer` |
| 열기 / 닫기 | `data-bs-toggle="modal"` / `data-bs-dismiss="modal"` | `data-bs-toggle="dialog"` / `data-bs-dismiss="dialog"` |
| JS 불러오기 | `<script src="...">` | `<script type="module" src="...">` |

v6 모달 코드

```html
<button type="button" class="btn-solid theme-primary" data-bs-toggle="dialog" data-bs-target="#exampleDialog">
    Open dialog
</button>

<dialog class="dialog" id="exampleDialog">
    <div class="dialog-header">
        <h1 class="dialog-title">Dialog title</h1>
        <button type="button" class="btn-close" data-bs-dismiss="dialog" aria-label="Close"></button>
    </div>
    <div class="dialog-body">
        <p>This is a native dialog element.</p>
    </div>
    <div class="dialog-footer">
        <button type="button" class="btn-solid theme-secondary" data-bs-dismiss="dialog">Close</button>
        <button type="button" class="btn-solid theme-primary">Save changes</button>
    </div>
</dialog>
```

> v6는 아직 alpha(정식 출시 전) 버전이라 이후 클래스 이름이 다시 바뀔 수 있다. 공식 문서를 볼 때 버전을 꼭 맞춰서 확인한다.

### 2.11 사용 시 주의점

- 클래스를 남용하면 HTML 가독성이 떨어짐
- 커스텀 디자인에 한계가 있음
- 실서비스에서는 일부만 사용하거나 Tailwind로 전환하는 경우가 많음

---

## 3. JavaScript로 이력서에 동작 넣기

HTML은 구조, CSS는 디자인, JavaScript는 **동작**을 맡는다. JS는 HTML 파일을 직접 고치는 것이 아니라, 브라우저가 만든 **DOM**을 바꿔서 화면을 바꾼다.

```html
<script src="./resume_app.js"></script>   <!-- </body> 바로 앞에서 불러오기 -->
```

| 기능 | 사용한 개념 |
| --- | --- |
| 프로젝트 카드·모달 만들기 | 배열 · 객체 · for...of · 함수 · createElement · appendChild |
| 다크 모드 | click 이벤트 · if/else · localStorage |
| 스크롤 따라 메뉴 표시 | scroll 이벤트 · 반복문 · 조건문 |
| GitHub 저장소 불러오기 | fetch · .then (비동기) · slice · Sliding Window |
| 연락하기 폼 | input 이벤트 · 입력 검사 · Early Return · setTimeout |

### 3.1 배열과 객체로 데이터 관리

프로젝트를 배열 안의 객체로 관리하면, 프로젝트를 추가할 때 HTML을 복사할 필요 없이 객체 하나만 추가하면 된다.

```js
const projects = [
    {
        id: "xray",
        title: "프로젝트 이름",
        label: "기간 · 대회/과정 · 역할",
        summary: ["카드에 보일 요약 1", "카드에 보일 요약 2"],
        details: ["모달에 보일 상세 1", "모달에 보일 상세 2"],
        tech: "사용 기술",
    },
    // 객체를 추가하면 카드가 하나 더 생김
];
```

- 배열(Array) `[ ]` : 순서가 있는 여러 값
- 객체(Object) `{ 키: 값 }` : 이름이 붙은 값들의 묶음. `project.title`처럼 꺼낸다.
- `const` : 다시 대입하지 않는 변수, `let` : 값이 바뀌는 변수

### 3.2 함수로 DOM 요소 만들기

```js
// 문장 배열을 받아서 <ul><li>...</li></ul> 을 만들어 돌려주는 함수
function makeList(items) {
    const ul = document.createElement("ul");
    for (const text of items) {
        const li = document.createElement("li");
        li.textContent = text;
        ul.appendChild(li);
    }
    return ul;   // return을 안 쓰면 undefined
}

function createCard(project) {
    const card = document.createElement("article");
    card.className = "card p-" + project.id;      // CSS grid-area 이름과 연결

    const button = document.createElement("button");
    button.className = "card-btn";
    button.textContent = "자세히 보기";
    button.setAttribute("popovertarget", "modal-" + project.id);

    card.appendChild(makeList(project.summary));
    card.appendChild(button);
    return card;
}

// 배열을 돌면서 화면에 붙이기
const projectGrid = document.querySelector("#project-grid");
for (const project of projects) {
    projectGrid.appendChild(createCard(project));
}
```

| 코드 | 의미 |
| --- | --- |
| `document.querySelector("#id")` | CSS 선택자로 요소 하나 찾기 |
| `document.querySelectorAll("선택자")` | 조건에 맞는 요소 전부 찾기 |
| `document.createElement("태그")` | 새 요소 만들기 |
| `요소.textContent = "글자"` | 안의 글자 바꾸기 |
| `요소.className = "이름"` | class 지정 |
| `요소.setAttribute("속성", "값")` | 속성 추가 |
| `부모.appendChild(자식)` | 부모 안에 자식 붙이기 |
| `for (const x of 배열)` | 배열 값을 하나씩 꺼내 반복 |

> `if (project.tech)` : 빈 문자열 `""`은 false로 취급되어, 기술 스택이 없는 프로젝트는 그 줄을 만들지 않는다.

### 3.3 다크 모드 (click 이벤트 + localStorage)

```js
const themeBtn = document.querySelector("#theme-toggle");

function applyTheme(theme) {
    if (theme === "dark") {
        document.body.classList.add("dark");
    } else {
        document.body.classList.remove("dark");
    }
}

applyTheme(localStorage.getItem("theme"));   // 저장된 값이 없으면 null → 라이트 모드

themeBtn.addEventListener("click", () => {
    let nextTheme = "dark";
    if (document.body.classList.contains("dark")) {
        nextTheme = "light";
    }
    applyTheme(nextTheme);
    localStorage.setItem("theme", nextTheme);   // 새로고침해도 유지
});
```

- `addEventListener("이벤트", 함수)` : 이벤트가 일어나면 함수를 실행한다.
- `classList.add / remove / contains` : class 붙이기 / 떼기 / 있는지 확인
- `localStorage` : 브라우저에 값을 저장해 두는 공간. 페이지를 닫았다 열어도 남는다.
- `===` : 값과 타입이 모두 같은지 비교

### 3.4 스크롤 따라 메뉴 강조

```js
const sections = document.querySelectorAll("main section");
const menuLinks = document.querySelectorAll("#navbar__menu a");

function onScroll() {
    let current = "";
    for (const section of sections) {
        if (window.scrollY >= section.offsetTop - 120) {
            current = section.id;           // 이미 지나간 섹션 중 마지막 것
        }
    }
    for (const link of menuLinks) {
        if (link.getAttribute("href") === "#" + current) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    }
}

window.addEventListener("scroll", onScroll);
onScroll();   // 처음 한 번 실행해서 시작 상태 맞추기
```

- `window.scrollY` : 지금까지 내려온 거리, `section.offsetTop` : 섹션이 시작하는 위치
- 300px 이상 내려갔을 때만 맨 위로 버튼에 `show` class를 붙이는 것도 같은 방식이다.

### 3.5 GitHub 저장소 불러오기 (fetch, 비동기)

서버 응답이 언제 올지 모르니 `.then`으로 "응답이 오면 그 다음에" 처리한다.

```js
let repos = [];
let start = 0;
let end = 3;

function showNextRepos() {
    for (const repo of repos.slice(start, end)) {   // start ~ end-1 만 꺼내기
        repoList.appendChild(createRepoItem(repo));
    }
    start += 3;
    end += 3;                                        // 다음엔 그 다음 3개 (Sliding Window)
    if (start >= repos.length) {
        repoMoreBtn.disabled = true;                 // 더 없으면 버튼 끄기
    }
}

fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=100")
    .then(response => response.json())
    .then(data => {
        if (!Array.isArray(data) || data.length === 0) {
            repoStatus.textContent = "공개 저장소를 불러오지 못했습니다.";
            return;                                  // Early Return
        }
        repos = data;
        showNextRepos();
    })
    .catch(() => {
        repoStatus.textContent = "네트워크 문제로 저장소를 불러오지 못했습니다.";
    });

repoMoreBtn.addEventListener("click", showNextRepos);   // ()를 붙이면 바로 실행되어 버림
```

- 페이지가 열릴 때 한 번만 요청하고, "더 보기"는 받아 둔 배열에서 꺼내 쓴다. (요청 낭비 방지)
- `repo["description"] || "설명이 없는 저장소입니다."` : 앞의 값이 null이면 뒤의 값을 쓴다.
- `"2026-10-20T12:34:56Z".slice(0, 10)` → `"2026-10-20"`

### 3.6 연락하기 폼 (입력 검사 + Early Return + setTimeout)

```js
function checkContact() {
    if (nameInput.value.trim() === "") {
        return "이름을 입력해 주세요.";
    }
    if (messageInput.value.trim().length < 10) {
        return "메시지를 10자 이상 입력해 주세요.";
    }
    return "";                              // 문제가 없으면 빈 문자열
}

nameInput.addEventListener("input", updateHelp);   // 입력할 때마다 안내 문구 갱신

function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3000);   // 3초 뒤 사라짐
}

contactBtn.addEventListener("click", () => {
    const problem = checkContact();
    if (problem) {
        messageInput.focus();
        return;                             // 검사를 통과하지 못하면 여기서 끝
    }
    const subject = encodeURIComponent("[이력서 문의] " + nameInput.value.trim());
    const body = encodeURIComponent(messageInput.value.trim());
    window.location.href = "mailto:이메일주소?subject=" + subject + "&body=" + body;
    showToast("메일 앱을 여는 중입니다.");
});
```

- `.value` : 입력칸에 적힌 값, `.trim()` : 앞뒤 공백 제거
- **Early Return** : 조건에 맞지 않으면 함수를 일찍 끝내서, 아래 코드는 정상인 경우만 다루게 한다.
- `encodeURIComponent` : 한글·띄어쓰기·줄바꿈을 주소에 넣을 수 있는 형태로 바꾼다.
- `mailto:` 주소로 이동하면 메일 앱이 제목과 본문이 채워진 채로 열린다.

---

## 4. 핵심 요약

- Flexbox는 1차원(한 방향) 정렬, Grid는 2차원(행과 열) 구조 설계에 쓰며, Grid로 큰 틀을 나누고 칸 안은 Flex로 정렬하는 조합을 자주 쓴다.
- Flex container에는 `flex-direction`, `justify-content`, `align-items`, `flex-wrap`, `align-content`, `gap`을, item에는 `flex`, `align-self`, `order`를 준다.
- Grid는 `grid-template-columns`(fr, repeat), `grid-template-rows`, `grid-template-areas` + `grid-area`로 배치한다.
- Bootstrap은 클래스 이름만으로 Flex, Button, Card, 12칸 Grid, Navbar, Modal을 만들 수 있는 CSS & JS 프레임워크이다.
- JavaScript는 DOM을 찾고(querySelector), 만들고(createElement), 붙이고(appendChild), 이벤트(addEventListener)에 반응해 화면을 바꾼다.
- 데이터는 배열과 객체로 관리하고, 반복되는 작업은 함수로 묶는다.
- localStorage로 설정을 저장하고, fetch와 .then으로 서버 데이터를 비동기로 받아 온다.
- Early Return으로 잘못된 입력을 먼저 걸러 내면 코드가 단순해진다.
