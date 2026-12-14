# DOM과 이벤트, 버튼 계산기

## 1. DOM이란?

**DOM**은 HTML 문서를 JavaScript가 다룰 수 있도록 **객체(Object)의 나무 구조(Tree)** 로 바꿔놓은 것이다.

브라우저는 HTML 파일을 읽으면서 태그 하나하나를 **노드(Node)** 라는 객체로 만들고, 부모-자식 관계에 따라 나무 모양으로 연결한다. JavaScript는 이 나무에 접근해서 내용을 읽고, 바꾸고, 추가하고, 지울 수 있다.

```html
<html>
  <body>
    <h1>계산기</h1>
    <div class="calculator">
      <input id="display" value="0">
      <button>7</button>
    </div>
  </body>
</html>
```

위 HTML은 브라우저 안에서 아래처럼 나무 구조가 된다.

```
document
 └─ html
     └─ body
         ├─ h1  ("계산기")
         └─ div.calculator
             ├─ input#display
             └─ button ("7")
```

### 핵심 포인트

- **HTML 파일 자체 ≠ DOM**
  - HTML은 글자로 된 설계도이고, DOM은 브라우저가 그 설계도로 만든 "살아있는 객체"다.
  - JS로 DOM을 바꾸면 화면은 바뀌지만 HTML 파일은 그대로다.
- **`document`** 객체가 DOM 나무의 맨 꼭대기(시작점)다. 모든 요소는 `document`에서부터 찾아 들어간다.
- DOM 덕분에 **새로고침 없이** 화면 내용을 바꿀 수 있다. (예: 계산기 버튼을 누르면 결과창 숫자만 바뀜)

### DOM으로 할 수 있는 일

| 하는 일 | 예시 |
| --- | --- |
| 요소 찾기 | `document.querySelector("#display")` |
| 내용 바꾸기 | `display.value = "0"` |
| 스타일 바꾸기 | `button.style.color = "red"` |
| 클래스 넣고 빼기 | `button.classList.toggle("on")` |
| 요소 만들기/지우기 | `document.createElement("li")`, `item.remove()` |
| 사용자 행동에 반응하기 | `button.addEventListener("click", ...)` |

---

## 2. DOM 선택하기

화면의 요소를 바꾸려면 먼저 그 요소를 **찾아서 변수에 담아야** 한다.

| 메서드 | 찾는 기준 | 반환 | 없으면 |
| --- | --- | --- | --- |
| `document.getElementById("text")` | id (`#` 없이) | 요소 1개 | `null` |
| `document.querySelector("#text")` | CSS 선택자 | **첫 번째** 요소 1개 | `null` |
| `document.querySelectorAll(".item")` | CSS 선택자 | 요소 **여러 개** (NodeList) | 빈 NodeList |

```html
<h1 id="text">Hello</h1>
```

```js
const el = document.getElementById("text");
console.log(el.textContent);   // "Hello"
```

`querySelector`는 CSS에서 쓰던 선택자를 그대로 쓴다.

```js
document.querySelector("#text");      // id
document.querySelector(".item");      // class (첫 번째 것만)
document.querySelector("p");          // 태그 (첫 번째 것만)
document.querySelector(".box > p");   // 자식 선택자도 가능
```

여러 개를 모두 다루려면 `querySelectorAll` + `forEach`를 쓴다.

```js
const items = document.querySelectorAll(".item");
items.forEach(el => {
    console.log(el.textContent);
});
```

> 선택 결과가 `null`인데 그 뒤에 `.textContent` 같은 걸 쓰면 `Cannot read properties of null` 에러가 난다. 선택자 철자, `#`·`.` 빠짐, 스크립트 위치(요소보다 먼저 실행됐는지)를 확인한다.

```js
// CSS처럼 조합도 가능
const operatorInCalc = document.querySelectorAll(".calculator .operator");
```

---

## 3. DOM 내용 · 스타일 · 속성 변경

### 내용 바꾸기

| 속성 | 동작 |
| --- | --- |
| `textContent` | **글자만** 바꾸기. 태그를 넣어도 글자로 보임 |
| `innerHTML` | **HTML 포함**해서 바꾸기. 태그가 실제로 만들어짐 |

```js
el.textContent = "Hello JavaScript";
el.innerHTML = "<strong>Hello</strong>";   // 굵은 글씨로 보임
```

> 사용자가 입력한 값을 넣을 때는 `textContent`를 쓴다. `innerHTML`에 입력값을 넣으면 그 안의 태그나 스크립트가 실행될 수 있다.

### 입력값 읽기 · 쓰기 — `value`

`<input>`에 입력된 글자는 `textContent`가 아니라 **`value`** 로 다룬다.

```js
const input = document.querySelector("#name-input");

console.log(input.value);   // 입력된 글자 읽기
input.value = "";           // 입력칸 비우기
```

> `value`는 숫자를 입력해도 항상 **문자열**이다. 숫자로 계산하려면 `Number(input.value)`로 바꾼다.

### 스타일 바꾸기 — `style`

CSS 속성 이름의 `-`를 빼고 다음 글자를 대문자로 씁니다(카멜 표기법).

```js
el.style.color = "red";
el.style.fontSize = "20px";          // font-size
el.style.backgroundColor = "orange"; // background-color
```

### 클래스 바꾸기 — `classList`

스타일을 JS에 직접 쓰는 대신, CSS에 클래스를 만들어 두고 JS로 클래스만 넣었다 뺐다 하는 방법이 더 깔끔한다.

| 메서드 | 동작 |
| --- | --- |
| `classList.add("on")` | 클래스 추가 |
| `classList.remove("on")` | 클래스 제거 |
| `classList.toggle("on")` | 없으면 추가, 있으면 제거 |
| `classList.contains("on")` | 있는지 확인 → `true` / `false` |

```js
powerBtn.classList.toggle("on");   // 계산기 ON/OFF 버튼에서 사용
```

### 속성 바꾸기

```js
const link = document.querySelector("a");
link.href = "https://google.com";

const img = document.querySelector("img");
img.src = "./사진경로.jpg";
```

`setAttribute` / `getAttribute`로도 속성을 다룰 수 있다.

```js
display.setAttribute("placeholder", "숫자 입력");
display.getAttribute("id");             // "display"
```

---

## 4. 요소 만들고 넣기

### 새로 만들기 — `createElement`

```js
const p = document.createElement("p");   // <p></p>
p.textContent = "3초가 지났습니다";        // <p>3초가 지났습니다</p>
```

만들기만 하면 화면에 안 나온다. **어디에 넣을지** 정해야 한다.

### 넣는 위치

| 메서드 | 넣는 위치 |
| --- | --- |
| `부모.appendChild(새요소)` | 부모 **안의 맨 끝** |
| `부모.prepend(새요소)` | 부모 **안의 맨 앞** |
| `기준.after(새요소)` | 기준 요소 **바로 다음** |
| `기준.before(새요소)` | 기준 요소 **바로 앞** |

```js
document.body.appendChild(p);   // 페이지 맨 아래에 붙음
btn.after(p);                   // 버튼 바로 밑에 붙음
btn.parentElement.appendChild(p); // 버튼이 들어 있는 div 안 맨 끝
```

### 새로 만들기 vs. 이미 있는 자리에 글자 넣기

| 방법 | 여러 번 실행하면 | 언제 |
| --- | --- | --- |
| `createElement` + `appendChild`/`after` | 요소가 **하나씩 늘어남** | 메시지를 쌓아 보여 줄 때 |
| HTML에 자리를 미리 만들고 `textContent`만 변경 | 한 개가 **글자만 바뀜** | 결과 한 줄만 보여 줄 때 |

```html
<p>이름 : <span class="name_t"></span></p>
```

```js
const name_t = document.querySelector(".name_t");
name_t.textContent = input.value;   // "이름 : 홍길동"
```

> 같은 `<p>`를 한 번만 만들어 두고 여러 번 `appendChild`하면 새로 생기지 않고 **자리만 옮겨진다.** 매번 새 줄이 필요하면 `createElement`를 이벤트 함수 **안**에서 실행한다.

### 비우기

```js
result.innerHTML = "";   // 안에 있던 요소를 모두 지우기
```

지울 때는 `요소.remove()`를 쓴다.

---

## 5. 이벤트(Event)

**Event(이벤트)** 는 웹 페이지에서 **일어나는 일(사건)** 이다. 사용자가 클릭하거나, 키보드를 누르거나, 페이지가 다 로딩되는 것 모두 이벤트다.

브라우저는 이런 일이 생길 때마다 "지금 click이 일어났어!"라고 신호를 보내고, JavaScript는 그 신호를 받아서 원하는 동작을 실행할 수 있다.

### 자주 쓰는 이벤트

| 분류 | 이벤트 | 언제 일어나나 |
| --- | --- | --- |
| 마우스 | `click` | 클릭했을 때 |
| | `dblclick` | 더블 클릭했을 때 |
| | `mouseover` / `mouseout` | 마우스가 요소 위로 올라갔을 때 / 벗어났을 때 |
| | `mousemove` | 마우스가 움직일 때 |
| 키보드 | `keydown` / `keyup` | 키를 눌렀을 때 / 뗐을 때 |
| 입력·폼 | `input` | 입력창 값이 바뀔 때마다 |
| | `change` | 입력이 끝나고 값이 확정됐을 때 |
| | `submit` | 폼을 제출할 때 |
| 문서·창 | `DOMContentLoaded` | HTML을 다 읽어 DOM이 준비됐을 때 |
| | `load` | 이미지 등 모든 자원까지 다 로딩됐을 때 |
| | `scroll` / `resize` | 스크롤할 때 / 창 크기가 바뀔 때 |

---

## 6. 이벤트 리스너(EventListener)

### EventListener란?

**EventListener(이벤트 리스너)** 는 특정 요소에서 특정 이벤트가 일어나는지 **귀 기울이고(listen) 있다가**, 일어나면 **정해둔 함수를 실행**하는 장치다.

> "이 버튼에서(**요소**) 클릭이 일어나면(**이벤트**) 이 함수를 실행해(**함수**)"

여기서 실행되는 함수를 **이벤트 핸들러(Event Handler)** 또는 **콜백 함수**라고 부른다.

### EventListener를 사용하는 목적, 이유

이벤트에 반응하는 방법은 크게 세 가지가 있다.

```html
<!-- ① HTML 속성에 직접 쓰기 -->
<button onclick="appendNumber('7')">7</button>
```

```js
// ② 요소의 속성에 함수 넣기
button.onclick = function () { ... };

// ③ addEventListener 쓰기
button.addEventListener("click", function () { ... });
```

`addEventListener`(③)를 쓰는 이유는 다음과 같다.

1. **HTML과 JS를 분리할 수 있다**
   ①번처럼 HTML 안에 JS 코드를 섞지 않아도 된다. 구조(HTML), 모양(CSS), 동작(JS)이 각자 파일에 있어서 고치고 관리하기 쉽다.
2. **한 요소에 여러 개를 붙일 수 있다**
   ②번은 새로 넣으면 이전 함수를 덮어써 버리지만, `addEventListener`는 여러 개를 등록하면 전부 실행된다.
3. **나중에 뗄 수 있다**
   `removeEventListener`로 등록한 리스너를 제거할 수 있다.
4. **세부 옵션을 줄 수 있다**
   `{ once: true }`(한 번만 실행) 같은 옵션을 쓸 수 있다.
5. **여러 요소에 반복문으로 한 번에 붙일 수 있다**
   `querySelectorAll` + `forEach`와 함께 쓰면 버튼 20개에 일일이 `onclick`을 적지 않아도 된다.

### EventListener 정의하기

```js
요소.addEventListener("이벤트 이름", 실행할 함수);
```

| 부분 | 설명 | 예시 |
| --- | --- | --- |
| 요소 | 어디서 일어나는 이벤트를 들을지 | `button`, `document` |
| 이벤트 이름 | 어떤 일을 들을지 (`on` 없이 씀) | `"click"`, `"keydown"` |
| 실행할 함수 | 그 일이 일어나면 무엇을 할지 | `togglePower`, `() => {...}` |

#### 방법 ① 미리 만든 함수 이름을 넘기기

```js
const powerBtn = document.querySelector(".on-off");

function togglePower() {
  powerBtn.classList.toggle("on");
}

powerBtn.addEventListener("click", togglePower);     // ✅ 이름만 넘김
// powerBtn.addEventListener("click", togglePower()); // ❌ 괄호를 쓰면 바로 실행돼 버림
```

> **괄호 주의**: `togglePower()`처럼 괄호를 붙이면 "클릭될 때 실행해"가 아니라 "**지금 당장** 실행하고 그 결과를 넘겨"가 된다. 함수는 페이지가 열리자마자 한 번 실행되고, 정작 클릭하면 아무 일도 안 일어난다.

#### 방법 ② 그 자리에서 함수 만들기 (익명 함수 / 화살표 함수)

```js
powerBtn.addEventListener("click", function () {
  powerBtn.classList.toggle("on");
});

powerBtn.addEventListener("click", () => {
  powerBtn.classList.toggle("on");
});
```

#### 방법 ③ 인자가 필요한 함수는 감싸서 넘기기

```js
// appendNumber("7")처럼 값을 넘겨야 할 때 → 함수로 한 번 감싼다
sevenBtn.addEventListener("click", () => appendNumber("7"));
```

### EventListener 응용

#### ① 이벤트 객체(`event`) 활용하기

리스너 함수는 첫 번째 매개변수로 **이벤트에 대한 정보가 담긴 객체**를 받는다. 보통 `event` 또는 `e`라고 이름 붙인다.

```js
button.addEventListener("click", (event) => {
  console.log(event.type);    // "click" (무슨 이벤트인지)
  console.log(event.target);  // 실제로 클릭된 요소
});

document.addEventListener("keydown", (event) => {
  console.log(event.key);     // 누른 키 이름 ("7", "Enter", "Escape" ...)
});
```

#### ② 여러 버튼에 한 번에 붙이기 (`querySelectorAll` + `forEach`)

```js
const numberBtns = document.querySelectorAll(".number");

numberBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    appendNumber(btn.textContent);   // 버튼에 적힌 글자("7")를 그대로 사용
  });
});
```

#### ③ 브라우저 기본 동작 막기 (`preventDefault`)

```js
// 폼 제출 시 페이지가 새로고침되는 것 막기
form.addEventListener("submit", (event) => {
  event.preventDefault();
});

// 버튼에 포커스가 있을 때 Enter를 누르면 그 버튼이 한 번 더 눌리는 것 막기
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    performCalculate();
  }
});
```

#### ④ 키보드로 계산기 조작하기

```js
document.addEventListener("keydown", (event) => {
  const key = event.key;

  if ("0123456789.".includes(key)) {
    appendNumber(key);
  } else if ("+-*/".includes(key)) {
    event.preventDefault();
    appendOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    performCalculate();
  } else if (key === "Escape") {
    clearDisplay();
  }
});
```

#### ⑤ 이벤트 위임 (Event Delegation)

버튼마다 리스너를 붙이는 대신 **부모에 하나만** 붙이고, `event.target`으로 어떤 자식이 눌렸는지 구분하는 방법이다. 이벤트는 클릭된 요소에서 부모 쪽으로 차례차례 전달되기(**버블링**) 때문에 가능하다.

```js
const buttonsBox = document.querySelector(".buttons");

buttonsBox.addEventListener("click", (event) => {
  const btn = event.target;
  if (btn.tagName !== "BUTTON") return;   // 버튼 사이 빈 공간 클릭은 무시

  if (btn.classList.contains("number")) {
    appendNumber(btn.textContent);
  } else if (btn.classList.contains("operator")) {
    appendOperator(btn.textContent);
  }
});
```

> 리스너가 1개뿐이라 가볍고, 나중에 버튼이 새로 추가돼도 따로 붙일 필요가 없다.

#### ⑥ 리스너 제거하기 / 한 번만 실행하기

```js
function sayHi() {
  console.log("안녕!");
}

button.addEventListener("click", sayHi);
button.removeEventListener("click", sayHi);   // 같은 함수 "이름"을 넘겨야 제거됨

// 한 번 실행되고 나면 자동으로 제거
button.addEventListener("click", sayHi, { once: true });
```

> 익명 함수나 화살표 함수로 바로 등록한 리스너는 이름이 없어서 `removeEventListener`로 지울 수 없다. 나중에 지울 리스너라면 함수를 따로 만들어 이름으로 등록한다.

#### ⑦ 입력값 처리 + 조건문

사용자 입력에 따라 화면과 동작을 다르게 처리한다.

```js
button.addEventListener("click", function () {
    if (input.value.trim() === "") {   // trim(): 앞뒤 공백 제거 → 띄어쓰기만 입력한 경우도 막음
        alert("이름을 입력하세요");
        return;                        // 함수 끝내기
    }

    const p = document.createElement("p");
    p.textContent = "환영합니다, " + input.value + " 님";
    result.appendChild(p);
});
```

---

## 7. 마우스 감지

**마우스 감지**는 마우스 이벤트를 이용해서 사용자가 마우스로 **무엇을, 어디서** 하는지 알아내는 것이다. 클릭 여부뿐 아니라 마우스가 요소 위에 올라왔는지, 지금 화면의 어느 좌표에 있는지까지 알 수 있다.

### 마우스 이벤트 종류

| 이벤트 | 언제 일어나나 |
| --- | --- |
| `click` | 누르고 뗐을 때 (한 번 클릭) |
| `dblclick` | 더블 클릭 |
| `mousedown` / `mouseup` | 버튼을 누르는 순간 / 떼는 순간 |
| `mouseover` / `mouseout` | 요소 위로 들어옴 / 나감 (자식 요소에서도 일어남) |
| `mouseenter` / `mouseleave` | 요소 위로 들어옴 / 나감 (자식 요소에서는 안 일어남) |
| `mousemove` | 요소 위에서 움직일 때마다 계속 |
| `contextmenu` | 오른쪽 클릭 (메뉴가 뜨기 직전) |

### 이벤트 객체로 알 수 있는 정보

| 속성 | 뜻 |
| --- | --- |
| `event.clientX`, `event.clientY` | 지금 보이는 **브라우저 창 기준** 좌표 |
| `event.pageX`, `event.pageY` | 스크롤까지 포함한 **문서 전체 기준** 좌표 |
| `event.offsetX`, `event.offsetY` | 이벤트가 일어난 **요소 기준** 좌표 |
| `event.button` | 어떤 버튼인지 (0: 왼쪽, 1: 가운데, 2: 오른쪽) |

### 마우스 감지 사용

#### ① 마우스를 올리면 색 바꾸기

```js
const title = document.querySelector("h1");

title.addEventListener("mouseenter", () => {
  title.style.color = "tomato";
});

title.addEventListener("mouseleave", () => {
  title.style.color = "";      // 원래 CSS 색으로 돌아감
});
```

> 단순히 색만 바꾸는 거라면 CSS의 `:hover`로도 충분하다. JS 마우스 감지는 **색 말고 다른 동작**(글자 바꾸기, 데이터 불러오기, 카운트 등)이 필요할 때 쓴다.

#### ② 마우스 좌표 실시간으로 보여주기

```js
const info = document.querySelector("#info");

document.addEventListener("mousemove", (event) => {
  info.textContent = `X: ${event.clientX}, Y: ${event.clientY}`;
});
```

#### ③ 오른쪽 클릭 감지하기

```js
document.addEventListener("contextmenu", (event) => {
  event.preventDefault();       // 브라우저 기본 메뉴 막기
  console.log("오른쪽 클릭!", event.clientX, event.clientY);
});
```

#### ④ 클릭한 횟수 세기

```js
const button = document.querySelector("button");
let count = 0;

button.addEventListener("click", () => {
  count++;
  button.textContent = `${count}번 클릭`;
});
```

---

## 8. 화살표 함수

**화살표 함수(Arrow Function)** 는 `function` 키워드 대신 **`=>`(화살표)** 로 함수를 더 짧게 쓰는 문법이다.

### 기본 형태 비교

```js
// 일반 함수 선언
function add(a, b) {
  return a + b;
}

// 함수 표현식
const add2 = function (a, b) {
  return a + b;
};

// 화살표 함수
const add3 = (a, b) => {
  return a + b;
};
```

### 더 짧게 줄이는 규칙

```js
// ① 실행할 문장이 return 한 줄뿐이면 → { }와 return 생략 가능
const add = (a, b) => a + b;

// ② 매개변수가 딱 1개면 → ( ) 생략 가능
const double = n => n * 2;

// ③ 매개변수가 없으면 → ( ) 꼭 써야 함
const sayHi = () => console.log("안녕!");

// ④ 객체를 바로 return할 때는 → ( )로 감싸야 함 ({ }를 함수 몸통으로 착각하기 때문)
const makeUser = (name) => ({ name: name, age: 20 });
```

### 일반 함수와 다른 점

| | 일반 함수 (`function`) | 화살표 함수 (`=>`) |
| --- | --- | --- |
| 문법 | 길다 | 짧다 |
| `this` | 호출한 대상에 따라 달라짐 | **자기만의 `this`가 없음** (바깥의 `this`를 그대로 씀) |
| 선언 전에 호출 | 함수 선언문은 가능 (호이스팅) | 불가능 (변수에 담기 때문) |
| `arguments` 객체 | 있음 | 없음 |

> **이벤트 리스너에서 주의할 점**: 일반 함수로 쓴 리스너 안의 `this`는 이벤트가 붙은 요소를 가리키지만, 화살표 함수에서는 그렇지 않다. 화살표 함수에서 요소가 필요하면 `this` 대신 `event.currentTarget`(리스너를 붙인 요소)이나 바깥 변수를 쓴다.

```js
button.addEventListener("click", function () {
  console.log(this);                  // button
});

button.addEventListener("click", (event) => {
  console.log(this);                  // button이 아님 (바깥의 this)
  console.log(event.currentTarget);   // button ✅
});
```

### 화살표 함수 사용

#### ① 이벤트 리스너

```js
powerBtn.addEventListener("click", () => {
  powerBtn.classList.toggle("on");
});
```

#### ② 인자를 넘겨야 하는 함수 감싸기

```js
sevenBtn.addEventListener("click", () => appendNumber("7"));
```

#### ③ 배열 메서드 (`forEach`, `map`, `filter`)

```js
const numberBtns = document.querySelectorAll(".number");
numberBtns.forEach((btn) => {
  btn.addEventListener("click", () => appendNumber(btn.textContent));
});

const nums = [1, 2, 3, 4, 5];
const doubled = nums.map((n) => n * 2);         // [2, 4, 6, 8, 10]
const evens = nums.filter((n) => n % 2 === 0);  // [2, 4]
```

#### ④ 짧은 계산 함수

```js
const add = (a, b) => a + b;
const subtract = (a, b) => a - b;
const multiply = (a, b) => a * b;
const divide = (a, b) => a / b;

console.log(add(3, 5));   // 8
```

#### ⑤ 인자가 필요한 함수 연결하기

```js
function changeColor(color) {
    span_hover.style.backgroundColor = color;
}

span_hover.addEventListener("mouseover", () => changeColor("#003c82"));
span_hover.addEventListener("mouseout",  () => changeColor("#880f7e"));
```

`changeColor("#003c82")`를 바로 넘기면 앞의 괄호 주의처럼 즉시 실행돼 버린다. 그래서 `() =>`로 한 번 감싸서 "**이벤트가 나면** 이걸 실행해"라고 넘긴다.

---

## 9. 호이스팅

코드를 실행하기 전에 전체를 한 번 훑어서 **선언(변수 · 함수)을 먼저 처리**하는 동작 방식이다.

```js
span_hover.addEventListener("mouseover", () => changeColor("skyblue"));   // 아래에 있는 함수를 씀

function changeColor(color) {   // ← 아래에 선언해도 됨
    span_hover.style.backgroundColor = color;
}
```

- `function` 선언은 통째로 끌어올려져서 **위에서 호출해도** 된다.
- `const` / `let`으로 만든 변수(화살표 함수 포함)는 선언 줄 **이전에 쓰면 에러**가 난다.

```js
sayHi();                   // ✓ 동작
function sayHi() { console.log("hi"); }

sayBye();                  // ✗ ReferenceError
const sayBye = () => console.log("bye");
```

---

## 10. setTimeout · setInterval

브라우저가 제공하는 **타이머 Web API**이다.

| 함수 | 동작 | 멈추기 |
| --- | --- | --- |
| `setTimeout(함수, 밀리초)` | 지정한 시간 뒤 **한 번** 실행 | `clearTimeout(id)` |
| `setInterval(함수, 밀리초)` | 지정한 시간마다 **반복** 실행 | `clearInterval(id)` |

시간 단위는 밀리초이다. `1000` = 1초.

```js
setTimeout(() => {
    console.log("3초 후 실행");
}, 3000);

const timerId = setInterval(() => {
    console.log("1초마다 실행");
}, 1000);

clearInterval(timerId);   // 반복 멈추기
```

`setTimeout` / `setInterval`은 타이머를 구분하는 번호(**timerId**)를 돌려준다. 이 번호로 타이머를 멈추거나, 버튼을 여러 번 눌러도 타이머가 하나만 돌게 막을 수 있다.

**예제 — 5초 카운트다운**

```html
<button id="start">카운트다운 시작</button>
<p id="result"></p>
```

```js
const startBtn = document.querySelector("#start");
const timeEl = document.querySelector("#result");
let time = 5;
let timerId = null;

startBtn.addEventListener("click", function () {
    if (timerId !== null) return;   // 이미 돌고 있으면 또 시작하지 않음
    timeEl.textContent = time;

    timerId = setInterval(function () {
        time--;
        if (time === 0) {
            timeEl.textContent = "끝";
            clearInterval(timerId);
            timerId = null;
        } else {
            timeEl.textContent = time;
        }
    }, 1000);
});
```

---

## 11. 실습 : 이벤트 예제 4가지

네 가지 이벤트 예제를 한 페이지에 만든다.

### 3초 후 메시지 노출 — `click` + `setTimeout` + `after`

```html
<button type="button" class="btn_g">눌러보세요</button>
```

```js
const btn = document.querySelector(".btn_g");

btn.addEventListener("click", () => {
    // setTimeout : 일정 시간이 지난 후에, 어떤 함수를 실행하는 함수
    setTimeout(() => {
        const p = document.createElement("p");
        p.textContent = "3초가 지났습니다";
        p.style.color = "red";
        btn.after(p);   // btn 바로 뒤에 p를 넣기
    }, 3000);
});
```

- 클릭할 때마다 3초 뒤에 빨간 문장이 버튼 밑에 하나씩 쌓이다.
- `document.body.appendChild(p)`였을 때는 페이지 맨 아래에 붙었는데, `btn.after(p)`로 바꿔서 버튼 바로 밑에 나온다.

### 이름 입력 — `click` + `value` + `textContent`

```html
<input type="text" id="name-input">
<button type="button" class="btn_check">확인</button>
<p>이름 : <span class="name_t"></span></p>
```

```js
const input = document.querySelector("#name-input");
const btn_check = document.querySelector(".btn_check");
const name_t = document.querySelector(".name_t");

btn_check.addEventListener("click", () => {
    if (input.value === "") {
        alert("이름을 입력하세요.");
        return;
    }

    name_t.textContent = input.value;   // span 안 글자를 입력값으로 바꾸기
    input.value = "";                   // 입력칸 비우기
});
```

- 빈칸이면 `alert`로 알리고 `return`으로 멈춘다.
- 미리 만들어 둔 `<span>`에 글자만 넣어서, 여러 번 입력해도 줄이 늘지 않고 이름만 바뀐다.

### 비밀번호 검사 — `input` 이벤트

```html
<input type="password" id="pw-input" placeholder="비밀번호 입력">
<p id="txt_help"></p>
```

```js
const inp_pw = document.querySelector("#pw-input");
const txt_help = document.querySelector("#txt_help");

inp_pw.addEventListener("input", () => {   // 글자를 입력하거나 지울 때마다 실행
    if (inp_pw.value.length < 4) {
        txt_help.textContent = "4자리 이상 입력하세요.";
        txt_help.style.color = "red";
    } else {
        txt_help.textContent = "사용 가능한 비밀번호 이다.";
        txt_help.style.color = "green";
    }
});
```

- `click`이 아니라 `input` 이벤트라서 버튼 없이 **치는 순간마다** 검사한다.
- `.length`는 문자열의 글자 수이다.

### 마우스 이벤트 — `mouseover` / `mouseout`

```html
<span class="evt_hover">마우스를 올려보세요.</span>
```

```js
const span_hover = document.querySelector(".evt_hover");

function changeColor(color) {
    span_hover.style.backgroundColor = color;
}

span_hover.addEventListener("mouseover", () => changeColor("#003c82"));
span_hover.addEventListener("mouseout",  () => changeColor("#880f7e"));
```

- 올리면 파란색, 벗어나면 원래 보라색으로 돌아온다.
- 같은 동작을 하는 코드를 `changeColor` 함수 하나로 묶고, 색만 다르게 넘겼다.

---

## 12. 실습 : 버튼 계산기 v2

콘솔 계산기(Day2)의 계산 로직을 그대로 쓰고, 화면 버튼과 DOM으로 입력·출력을 바꾼 계산기이다. 마우스 클릭과 키보드 입력을 모두 받는다.

### 버튼과 함수 연결

```html
<div class="calculator">
    <input type="text" id="display" readonly value="0">
    <div class="buttons">
        <button class="on-off" onclick="togglePower()">ON/OFF</button>
        <button class="clear" onclick="clearDisplay()">C</button>
        <button class="operator" onclick="appendOperator('/')">/</button>
        <button class="number" onclick="appendNumber('7')">7</button>
        <!-- ... 8, 9, *, 4, 5, 6, -, 1, 2, 3, +, ., 0 ... -->
        <button class="enter" onclick="performCalculate()">Enter</button>
    </div>
</div>
<script src="calculator_v2.js"></script>
```

| 버튼 | 함수 | 동작 |
| --- | --- | --- |
| `0`~`9`, `.` | `appendNumber(num)` | 화면에 숫자 붙이기 |
| `+ - * /` | `appendOperator(op)` | 화면에 기호 붙이기 |
| `C` | `clearDisplay()` | 화면을 `0`으로 |
| `Enter` | `performCalculate()` | 계산해서 결과 표시 |
| `ON/OFF` | `togglePower()` | 전원 켜고 끄기 |

화면이 `<input readonly>`라서 글자는 `display.value`로 읽고 쓴다.

### 전체 코드

```js
// -------- 요소 선택하기 --------
// 결과창
const display = document.querySelector("#display");
// on/off 버튼
const powerButton = document.querySelector(".on-off");

// -------- 상태 --------
// 전원 상태 (켜진 채로 시작)
let isOn = true;
// enter로 계산을 마쳤는지
let isCalculated = false;

// 켜진 채로 시작하니까 버튼도 초록색으로 맞춰두기
powerButton.classList.add("on");

// -------- 계산 로직(2일차 과제 재활동) --------
// 계산에 성공하면 숫자를 보여주고 실패하면 에러 문장을 보여주기
function calculate(expression) {
    // 결과가 음수라서 "-"로 시작하면 앞에 0 붙이기
    if (expression.startsWith("-")) {
        expression = "0" + expression;
    }

    // 연산자 기준으로 분할(연산자도 배열에 남겨야 함)
    const tokens = expression.split(/([+\-*/])/);

    // 짝수 칸은 무조건 숫자여야 함
    for (let i = 0; i < tokens.length; i += 2) {
        if (!/^\d+(\.\d*)?$/.test(tokens[i])) {
            return "계산식이 올바르지 않습니다.";
        }
    }

    // 곱셉/나눗셈 먼저 계산하기
    const numbers = [Number(tokens[0])];
    const operators = [];

    for (let i = 1; i < tokens.length; i += 2) {
        const op = tokens[i];
        const next = Number(tokens[i + 1]);

        if (op === "*") {
            numbers.push(numbers.pop() * next);
        } else if (op === "/") {
            if (next === 0) {
                return "0으로 나눌 수 없다."
            }
            numbers.push(numbers.pop() / next);
        } else {
            operators.push(op);
            numbers.push(next);
        }
    }

    // 나머지 덧셈/뺄셈 순서대로 계산
    let result = numbers[0];
    for (let i = 0; i < operators.length; i++) {
        if (operators[i] === "+") {
            result = result + numbers[i + 1];
        } else {
            result = result - numbers[i + 1];
        }
    }

    // 0.1 + 0.2 = 0.3000... 같은 소수 오차 없애기
    return Number(result.toFixed(10));
}

// -------- 버튼 함수 --------
// 숫자 또는 소수점
function appendNumber(num) {
    if (!isOn) return;

    // 계산 직후거나 Error 상태면 새로 시작하기
    if (isCalculated || display.value === "Error") {
        display.value = "0";
        isCalculated = false;
    }

    // 지금 입력 중인 숫자 (마지막 연산자 뒤의 부분)
    const currentNumber = display.value.split(/[+\-*/]/).at(-1);

    if (num === ".") {
        if (currentNumber.includes(".")) return;
        if (currentNumber === "") {
            display.value += "0.";
            return;
        }
        display.value += ".";
        return;
    }

    if (currentNumber === "0") {
        display.value = display.value.slice(0, -1) + num;
    } else {
        display.value += num;
    }
}

function appendOperator(op) {
    if (!isOn) return;

    if (display.value === "Error") {
        display.value = "0";
    }
    isCalculated = false;

    const lastChar = display.value.at(-1);

    if ("+-*/".includes(lastChar)) {
        display.value = display.value.slice(0, -1) + op;
    } else {
        display.value += op;
    }
}

// Enter
function performCalculate() {
    if (!isOn || display.value === "Error") return;

    if ("+-*/".includes(display.value.at(-1))) return;

    const result = calculate(display.value);

    if (typeof result === "string") {
        console.log(`에러 발생: ${result}`);
        display.value = "Error";
    } else {
        display.value = result;
    }
    isCalculated = true;
}

// C 버튼
function clearDisplay() {
    if (!isOn) return;
    display.value = "0";
    isCalculated = false;
}

// on/off
function togglePower() {
    isOn = !isOn;
    powerButton.classList.toggle("on");
    display.value = isOn ? "0" : "";
    isCalculated = false;
}

// addEventListner -> 키보드 입력 인식
document.addEventListener("keydown", (event) => {
    const key = event.key;

    if ("0123456789.".includes(key)) {
        appendNumber(key);
    } else if ("+-*/".includes(key)) {
        event.preventDefault();             // 브라우저에서 "/" 키가 페이지 검색창을 여는 단축키일 수 있어서
        appendOperator(key);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        performCalculate();
    } else if (key === "Escape") {
        clearDisplay();
    }
});
```

### 입력 규칙

| 상황 | 처리 | 쓴 문법 |
| --- | --- | --- |
| 지금 숫자가 `0`일 때 숫자 | `0`을 지우고 숫자로 **바꾸기** | `currentNumber === "0"`, `slice(0, -1)` |
| 연산자 바로 뒤에 `.` | `0.`으로 붙이기 | `currentNumber === ""` |
| 지금 숫자에 이미 `.`이 있을 때 `.` | 무시 | `split(/[+\-*/]/).at(-1).includes(".")` |
| 마지막 글자가 기호일 때 기호 | 마지막 기호를 **바꾸기** | `"+-*/".includes(lastChar)`, `slice(0, -1)` |
| 계산 직후나 `Error`일 때 숫자 | `0`으로 돌리고 새로 시작 | `isCalculated`, `display.value === "Error"` |
| 기호로 끝난 상태에서 Enter | 계산하지 않음 | `"+-*/".includes(display.value.at(-1))` |
| 전원이 꺼져 있을 때 | 모든 버튼 무시 | 함수 첫 줄 `if (!isOn) return;` |

> `if (!isOn) return;`은 반드시 함수 **첫 줄**에 둔다. 맨 아래에 두면 이미 입력·계산을 다 한 뒤에 끝나서 아무것도 막지 못한다.

| 코드 | 의미 |
| --- | --- |
| `문자열.at(-1)` | 마지막 글자 |
| `문자열.slice(0, -1)` | 마지막 글자를 뺀 나머지 |
| `조건 ? A : B` | 삼항 연산자. 조건이 참이면 A, 거짓이면 B |
| `typeof result === "string"` | 계산 함수가 에러 문장(문자열)을 돌려줬는지 확인 |
| `event.preventDefault()` | `/` 키가 브라우저 검색 단축키로 동작하는 것을 막음 |

### 확인 결과

| 누른 순서 | 화면 |
| --- | --- |
| `1` `+` `2` `*` `3` Enter | `7` |
| `8` `/` `2` `*` `4` Enter | `16` |
| `6` `7` `.` `8` `.` | `67.8` |
| `5` `+` `*` `3` Enter | `15` |
| `5` `/` `0` Enter | `Error` |
| `Error` 다음 `7` | `7` |
| 끈 상태에서 아무 버튼 | 빈 화면 그대로 |

---

## 13. 자주 하는 실수

실습하면서 실제로 겪은 것들이다.

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| 비밀번호를 쳐도 반응이 없음 | 이벤트를 `"click"`으로 등록 | 입력할 때마다면 `"input"` |
| 비밀번호 칸인데 다른 칸 글자 수로 검사됨 | 2번 섹션의 `input` 변수를 씀 | 해당 칸 변수(`inp_pw`)로 |
| 2번의 이름이 1번 버튼 밑에 생김 | 2번에서 `btn.after(p)` — `btn`은 1번 버튼 | `btn_check.after(p)` |
| 버튼을 눌러도 아무 일 없음, 콘솔에 404 | `<script src>` 파일 이름 오타 (`calculatorv2.js`) | 실제 파일 이름과 맞추기 |
| `Cannot read properties of null` | 선택자가 요소를 못 찾음 / 요소보다 스크립트가 먼저 실행 | 선택자 확인, `<script>`를 `</body>` 앞에 두거나 `defer` |
| 처음 `0`이 안 지워짐 | `display.value === 0` (숫자와 비교) | `display.value`는 문자열 → `=== "0"` |

> 한 페이지 안의 `<script>`들은 **변수를 같이 쓴다.** 2번 스크립트에서 1번의 `btn`, `input`이 그대로 보여서 에러 없이 엉뚱한 요소를 집는다. 섹션마다 `btn_timer`, `btn_check`처럼 **구분되는 이름**을 쓰면 실수했을 때 바로 에러로 알 수 있다.

---

## 14. 핵심 요약

- **DOM**은 HTML을 JS가 다룰 수 있게 만든 객체 나무이고, `document`가 그 시작점이다. JS로 바꾼 화면은 새로고침하면 사라진다.
- `querySelector`(첫 번째 하나), `querySelectorAll`(전부)로 요소를 찾고, `textContent`, `value`, `style`, `classList`, `setAttribute`로 조작한다.
- `createElement`로 만든 요소는 `appendChild`, `prepend`, `after`, `before`로 넣어야 화면에 나온다.
- **이벤트 리스너**는 `addEventListener("이벤트", 함수)`로 등록하며, 함수는 **괄호 없이 이름만** 넘기고 인자가 필요하면 **화살표 함수로 감싼다**.
- 이벤트 객체(`event.target`, `event.key`, `clientX`)로 무엇이 어디서 일어났는지 알 수 있고, `preventDefault`로 기본 동작을 막는다.
- 이벤트 위임은 부모에 리스너 하나만 붙이고 `event.target`으로 자식을 구분하는 방법이다.
- 화살표 함수는 짧게 쓰는 문법이며 자기만의 `this`가 없고, `const`에 담기 때문에 선언 전에 호출할 수 없다. (`function` 선언은 호이스팅됨)
- `setTimeout`은 한 번, `setInterval`은 반복 실행하며, 돌려받은 timerId로 멈춘다.
- 버튼 계산기는 상태 변수(`isOn`, `isCalculated`)와 Early Return으로 입력 규칙을 지키고, 키보드 입력도 `keydown`으로 받는다.
