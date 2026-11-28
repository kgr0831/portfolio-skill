# Figma 작업

## 시작

1. Figma MCP의 `figma-use` 스킬을 먼저 읽는다(use_figma 전에 필수).
2. 작업마다 `create_session`으로 새 세션을 만든다.
3. 덱 전용 페이지를 하나 두고 그 페이지만 고친다. 이전 시안 페이지는 지우지 말고 이름에 "보관"을 붙여 둔다.

## 파일 준비 (새로 시작할 때 한 번)

- 변수 컬렉션의 `v4/*` 색 변수: bg, surface, surface-2, ink, ink-2, ink-3, line, accent, accent-text, accent-deep, accent-soft, on-accent, on-accent-2, on-deep, on-deep-2. 값은 `design.md`를 본다.
- 텍스트 스타일 `V4/*`: Display/XL, Display/L, Heading/1~4, Numeral/XL, Numeral/L, Lead, Body/L·M·S, Label/L·M·S. 모두 한 서체 패밀리로 만든다.
- 이름 접두사(`v4/`, `V4/`)를 바꾸려면 `deck-lib.js`의 V·S 읽는 부분도 같이 바꾼다.

## 구조

- 섹션은 "00 도입", "01 <프로젝트>", … "NN 마무리"로 만든다. 섹션 행은 y = 행 × 1560에, 프레임은 x = 120 + i × 2040, y = 200에 둔다.
- 프레임 이름은 "NN 프로젝트 · 쪽 이름", 크기는 1920×1080이다.
- 쪽 번호가 바뀌면 다음을 모두 함께 바꾼다.
  - 프레임 이름
  - 바닥글 번호
  - 목차의 쪽 번호
  - 사이트의 쪽 데이터
- 노드 id는 다시 지으면 바뀐다. id 대신 `pick('NN')`으로 찾는다.

## 빌더 (`scripts/deck-lib.js`)

use_figma 코드 맨 위에 파일 전체를 붙인다. `PAGE_ID`를 정하고 그 호출에서 쓸 아이콘과 이미지만 정의한 뒤 짓는다.

```js
// (deck-lib.js 전체, PAGE_ID 설정)
const ICONS = { 'mail': '<path …/>' };                 // icons.json에서 필요한 이름만
const IMGS = { 'app-home': ['<imageHash>', 1440, 900] };
const f = await slide(5, '05 Project · 문제 정의', { sec: '01 Project', row: 1, i: 1, foot: ['Project', '문제 정의'] });
const top = await head(f, '결론 문장 첫 줄\n[[핵심 구절]]이 둘째 줄', '리드 문장…');
const b1 = B(f); await table(b1, 0, 0, [300, 700, 640], ['머리1', '머리2', '머리3'], rows, { hi: 1 });
const b2 = B(f); IMG(b2, 'app-home', { x: 0, y: 0, w: 1000 }); await cap(b2, '실제 화면 캡션', 0, 0);
spread(f, [b1, b2], top, 956);
done(); return { created, warn };
```

- `T(parent, str, style, o)`: `**굵게**`와 `[[강조색]]`을 쓸 수 있다. `o.w`를 주면 단어 경계에서 줄을 나눈다.
- 배치: 블록을 `B()`로 만들고 `spread(f, blocks, top, 956)`로 늘어놓는다.
- 쪽 틀:
  - 첫 장은 `opener(f, d)`를 쓴다.
  - 진한 바탕 쪽은 `slide(…, { bg: 'accent-deep' })`로 만든다.
- 부품:
  - 표와 목록: `table`, `olist`(번호 목록), `vlist`, `facts`
  - 도해: `node`, `flow`, `conn`, `elbow`, `outline`
  - 그 밖: `IMG`(`zoom: true`면 강조색 테두리), `ICON`, `links`, `cap`
- 고치기: `pick('NN')`, `retext(f, 찾을 글, 바꿀 글이나 함수, { style, exact })`, `headTop(f)`, `NB`.
- `slide()`는 같은 섹션에서 번호가 같은 프레임을 지우고 새로 만든다. 다시 짓기 전에 기존 문구를 읽어 두거나 스크린샷을 남긴다.
- 돌아온 `warn`은 꼭 읽는다.
  - `free`가 음수면 내용이 넘친다.
  - `gap`이 100을 넘으면 구멍이 생긴다. 36보다 작으면 빽빽하다.
  - `retext`가 0건 또는 2건 이상 찾으면 대상이 잘못된 것이다.

## 알게 된 함정

1. Figma에서 글자를 직접 고치면 wrapStr가 넣은 줄바꿈이 그대로 남아 줄이 엉킨다. 문구는 `retext()`로 바꿔 노드를 새로 만든다.
2. `T()`의 순서(characters → resize → append → wrap → 색)를 바꾸면 줄 나눔이나 폭이 틀어진다.
3. 변수에 묶인 paint에 나중에 opacity를 얹으면 사라진다. `P(name, opacity)`처럼 paint를 만들 때 넣는다.
4. BASELINE 정렬 행은 글자를 넣은 뒤 MIN에서 BASELINE으로 다시 지정해야 맞는다. T가 이 처리를 한다.
5. 스타일이 섞인 글 노드에 `retext`를 쓸 때는 `{ style: 'Body/S' }`처럼 스타일을 직접 준다. 주지 않으면 오류가 난다.
6. `vlist`의 `o.py || 22`는 0을 무시한다. 여백 0으로 재려면 값을 직접 넣는다.
7. PDF는 섹션 단위로 받지 않는다. 섹션 PDF를 잘라 쓰면 쪽마다 보이지 않는 글자가 섞인다. 반드시 프레임 단위로 받는다.

## 이미지 올리기

1. 화면을 원본에서 자르고 개인정보를 흐리게 처리해 파일로 만든다(PIL).
2. `upload_assets`(fileKey, count, currentPageId)로 업로드 id를 받는다.
3. 파일마다 아래처럼 올린다. 응답의 `imageHash`와 `placedOnNodeId`를 기록한다.
   ```sh
   curl -s -X POST -F "file=@<경로>;type=image/jpeg" "https://mcp.figma.com/mcp/upload/<id>/submit?scaleMode=FILL&currentPageId=<페이지 id, 콜론은 %3A>"
   ```
4. 페이지에 생긴 임시 노드는 해시를 기록한 뒤 지운다. 해시와 크기는 IMGS에 넣어 쓴다.

지금 쓰고 있는 이미지 목록(읽기 전용):

```js
const page = await figma.getNodeByIdAsync('<PAGE_ID>'); const m = {};
for (const n of page.findAll(n => n.name.startsWith('img/') && Array.isArray(n.fills) && n.fills[0] && n.fills[0].type === 'IMAGE')) m[n.name.slice(4)] = [n.fills[0].imageHash, Math.round(n.width), Math.round(n.height)];
return m;
```

## 확인과 내보내기

- 고친 쪽은 `get_screenshot`으로 보거나 PDF로 받아 렌더한다.
  ```sh
  python -I scripts/deckqa.py split <deck.pdf> <qa_dir>
  python -I scripts/deckqa.py zoom <deck.pdf> <qa_dir> <쪽> <x> <y> <w> <h> [배율]
  python -I scripts/deckqa.py contact <deck.pdf> <qa_dir> <첫 쪽> <끝 쪽>
  ```
  만든 이미지는 직접 열어 본다.
- 내보내기
  1. 프레임마다 `download_assets`(nodeId=프레임, defaultFormat `pdf`)를 부른다.
  2. 돌려받은 URL을 `curl -sf -L -o NN.pdf <url>`로 받는다.
  3. 바뀐 쪽만 다시 받아도 된다. 나머지는 `python -I scripts/build_pdf.py split <이전 deck.pdf> <dir>`로 되살린다.
- 병합
  ```sh
  DECK_TITLE="…" DECK_AUTHOR="…" python -I scripts/build_pdf.py <dir> <out.pdf> <쪽 수>
  ```
  쪽 수, 링크 수, 서체, 글이 없는 쪽이 출력된다. 링크가 줄었거나 빈 쪽이 있으면 살핀다.
- 사이트용 데이터: `scripts/export-deck.js`를 따로 실행해 돌아온 JSON을 사이트의 쪽 데이터와 비교한다.
