# 블랙잭 (Blackjack) 진행 상황

## 목표
- `docs/b_plan.md`, `docs/b_spec.md` 기준 교육용 블랙잭 CSS 스타일링 및 JavaScript 게임 로직(FR-01~FR-12) 구현

## 할 일 목록
- [x] HTML 기본 구조 작성
- [x] CSS 스타일링
- [x] JavaScript 게임 로직 구현
- [ ] 테스트 및 마무리

## 완료 항목 및 변경 파일
- `games/blackjack/style.css`: 다크 네온 아케이드(`#0B0E17`, `#1E293B`), 카드 앞면/비공개 뒷면 스타일, 승/무/패 색상, 48px 조작 버튼 및 `disabled`/포커스 스타일, 모바일(`320~899px`)·PC(`900px 이상`) 반응형 레이아웃 적용
- `games/blackjack/script.js`: 52장 덱 생성·Fisher-Yates 셔플·15장 이하 자동 리셔플(FR-01~03), A 가변/소프트/블랙잭/버스트 계산(FR-04~06), 초기 2장 배분·Hit·Stand(S17 딜러 AI)·승패 판정·승/무/패 누적·상태별 버튼 잠금(FR-07~12) 구현

## 테스트 결과
- 미실행 (Node.js 미설치 환경 및 브라우저 동작 테스트 미진행)

## 다음 작업
- 브라우저에서 `games/blackjack/index.html`을 열어 A 가변 계산, 버스트, S17 딜러 AI, 15장 이하 리셔플, `320~1024px` 반응형 테스트 및 결과 기록
