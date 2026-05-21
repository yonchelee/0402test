---
name: cardnews
description: 주제/키워드를 입력하면 인스타그램용 카드뉴스(4:5, 1080x1350)를 자동 생성한다. Claude가 슬라이드 텍스트를 작성하고, HTML/CSS 템플릿에 주입한 뒤 Playwright로 PNG 이미지를 캡처한다. "카드뉴스 만들어줘", "인스타 카드뉴스", "OO 주제로 카드뉴스" 같은 요청에 사용.
---

# 카드뉴스 자동 생성 스킬

키워드 한 줄로 인스타그램 캐러셀용 카드뉴스 이미지를 만든다.
디자인 톤: 비비드·감성 (파스텔 그라데이션). 규격: 1080×1350 (4:5).

## 워크플로우

사용자가 주제/키워드를 주면 아래 순서로 진행한다.

### 1. 슬라이드 텍스트 작성 → content.json
- 출력 경로: `out/<YYYYMMDD>_<주제슬러그>/content.json`
- 구성: `표지(cover) 1장 → 본문(body) 3~6장 → 마무리(cta) 1장` (총 5~8장)
- 작성 규칙:
  - **표지**: 스크롤을 멈추게 하는 후킹 카피. 제목은 짧고 강하게(최대 2줄), 줄바꿈은 `\n`.
  - **본문**: 한 카드 = 하나의 핵심 메시지. heading은 2~6자 핵심 키워드, text는 3~6줄.
  - **마무리**: 저장·팔로우를 유도하는 CTA + 핸들(@계정).
  - 문장은 짧게 끊고, 어려운 용어는 풀어쓴다. 과한 이모지는 피한다.
  - 긴 줄은 `\n`으로 직접 줄바꿈해 레이아웃이 깨지지 않게 한다.

content.json 스키마:
```json
{
  "topic": "주제명 (본문 하단 표기)",
  "footer": "@계정핸들",
  "slides": [
    { "type": "cover", "tag": "카테고리", "title": "제목\n두줄", "subtitle": "부제 설명" },
    { "type": "body", "index": "01", "heading": "핵심\n키워드", "text": "본문\n여러 줄" },
    { "type": "cta", "title": "행동\n유도", "text": "보조 카피", "handle": "@계정핸들" }
  ]
}
```
- `index`(본문 번호)와 `page`(n/총장수)는 자동/수동 모두 가능. page는 렌더러가 자동 계산한다.

### 2. 이미지 렌더링
```bash
node .claude/skills/cardnews/scripts/render.mjs <content.json 경로> <출력 폴더>
```
- 결과: `01_cover.png`, `02_body.png`, ... 가 출력 폴더에 생성된다.
- deviceScaleFactor=2 로 고해상도(2160×2700) 캡처 후 인스타 규격으로 사용.

### 3. 확인 및 수정
- 생성된 PNG를 Read로 열어 디자인을 점검한다.
- 텍스트 넘침/줄바꿈 문제가 있으면 content.json의 `\n` 위치나 문구 길이를 조정해 다시 렌더한다.
- 색·폰트·간격 등 디자인 자체를 바꾸려면 `templates/style.css`의 `:root` 변수를 수정한다.

## 디자인 커스터마이징
- `templates/style.css` — 팔레트(`--grad-*`), 폰트, 여백(`--pad`)을 한 곳에서 제어.
- `templates/cover.html` / `body.html` / `cta.html` — 레이아웃 구조. `{{key}}` 플레이스홀더가 content.json 값으로 치환된다.

## 환경 메모
- Playwright 사용. 시스템에 사전설치된 chromium이 있으면 자동 사용
  (`/opt/pw-browsers/chromium-*/chrome-linux/chrome`).
  다른 경로면 환경변수 `CHROMIUM_PATH`로 지정.
- 폰트는 Google Fonts(Black Han Sans, Noto Sans KR)를 사용하며 네트워크가 막히면 시스템 sans-serif로 폴백된다.

## (향후) 인스타그램 자동 업로드
`scripts/upload.py` (Instagram Graph API) 연동 예정 — 비즈니스 계정·페이지 연결·액세스 토큰·공개 이미지 URL 필요.
