# PDF · 사이트 · CV · 프로필 반영

덱이 원본이다. 사이트와 CV는 덱의 문구와 사실을 그대로 따른다. 덱에 없는 주장을 사이트에 새로 쓰지 않는다.

## 사이트 구성 (정적 사이트 기준)

| 부분 | 내용 |
|---|---|
| 문구 파일(예: `content.mjs`) | 첫 화면과 CV의 문구: 사람, 일하는 방식, 프로젝트 카드(목차의 문제·결과 문구), 경력, 수상, 기술, 그 밖의 작업 |
| 쪽 데이터(예: `deck.json`) | 덱 쪽마다 제목 조각(강조 여부), 리드, 본문 범위(bodyTop, bodyBottom), 첫 장의 이름·부제·메타·링크 |
| 미디어 스크립트 | 덱 PDF에서 쪽 본문(bodyTop − 36 ~ bodyBottom + 36)을 잘라 webp로 만들고, 공유 이미지를 만들고, portfolio.pdf를 복사 |
| 빌드 스크립트 | 첫 화면, 프로젝트 페이지, CV 페이지 HTML 생성 |
| CV 인쇄 | Chrome headless `--print-to-pdf --no-pdf-header-footer`로 CV 페이지를 A4 PDF로 |

- 덱 쪽 데이터를 맞출 때는 `scripts/export-deck.js` 결과와 비교해 바뀐 title, lead, bodyTop, bodyBottom만 옮긴다. 첫 장은 텍스트 순서를 보고 손으로 맞춘다. 쪽이 늘거나 줄면 번호와 카드의 첫 장 번호도 바꾼다.
- 문구만 바꿨다면 빌드와 CV 인쇄만 다시 하면 된다.

## 확인

- 로컬 서버를 띄우고 데스크톱(1440)과 폰(390) 폭에서 본다.
  - `node scripts/site/shots.cjs <base_url> <out_dir>`로 전체를 캡처한다. `PAGES=,cv/,projects/a/`로 일부만 찍을 수 있다.
  - `node scripts/site/overflow.cjs <url> 390`로 가로 넘침을 찾는다. 출력의 `sw`가 `W`보다 크면 넘친다.
  - `node scripts/site/mobile_check.cjs <url> <out.png>`로 폰에서 쪽 이미지를 본다.
  - Playwright를 못 찾으면 `PLAYWRIGHT=<경로>`로 위치를 준다.
- 캡처는 직접 열어 본다.
- CV는 한 쪽인지, 아래 여백이 위보다 크게 남지 않는지 본다.
- 금지 문구가 남지 않았는지 grep으로 찾는다. 옛 직함, 쪽 수, 틀린 팀 인원처럼 고친 표기가 대상이다.
- PDF 쪽 링크(`portfolio.pdf#page=N`)의 N이 실제 쪽 번호와 맞는지, 인쇄된 외부 링크가 열리는지(GET/HEAD) 본다.

## 배포 (주인이 승인한 뒤)

1. 작업 브랜치에 커밋한다.
2. `git fetch` 후 main 위로 rebase한다. 봇이 커밋을 올리는 저장소라면 충돌을 확인한다.
3. 푸시한다.
4. GitHub Pages라면 `gh api repos/<owner>/<repo>/pages/builds/latest`가 `built`가 되고 커밋이 최신인지 확인한다.
5. 공개 주소에 캐시 우회 쿼리(`?v=<시각>`)를 붙여 바뀐 문구가 보이는지 확인한다.

## GitHub 프로필 README

- 넣을 것: 배너, 한 문단 소개(현재 직함과 하는 일), 사이트·포트폴리오 PDF·CV·이메일 링크, 프로젝트 표(목차와 같은 "발견한 문제 / 해결과 결과" 문구, 프로젝트 페이지 링크), 기술 한 줄.
- 배너: HTML로 만들어 Chrome headless로 찍는다. 진한 강조색 바탕에 이름, 직함, 태그라인을 넣는다.
  ```sh
  chrome --headless=new --hide-scrollbars --force-device-scale-factor=2 --window-size=1280,480 --screenshot=out.png file:///.../banner.html
  ```
- 프로필 소개(bio) 수정에는 `gh auth refresh -h github.com -s user` 권한이 필요하다. 주인이 직접 실행하게 한다.
