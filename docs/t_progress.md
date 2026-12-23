# 테트리스 (Tetris) 진행 상황

## 목표
- `docs/t_plan.md`, `docs/t_spec.md` 기준 테트리스 1:1 AI 대전 CSS 스타일링 및 JavaScript 게임 엔진 구현

## 할 일 목록
- [x] HTML 기본 구조 작성
- [x] CSS 스타일링
- [x] JavaScript 게임 로직 구현
- [ ] 테스트 및 마무리

## 완료 항목 및 변경 파일
- `games/tetris/style.css`: 다크 네온 아케이드(`#0B0E17`, `#1E293B`), PC(`900px 이상`) 3단 가로 배치·키보드 안내, 모바일(`899px 이하`) 세로 배치·48px 터치 패드(`touch-action: manipulation`, `user-select: none`) 적용
- `games/tetris/script.js`: 10×20 보드(상단 버퍼 2줄), 7종 블록 및 `7-Bag` 생성기, 월 킥 회전, 고스트 피스, 1회 고정당 1회 홀드, 공격/콤보/상쇄/방해 줄 삽입, 3단계 AI 휴리스틱(`easy`/`normal`/`hard`), 일시정지·키보드/터치·Web Audio(`try/catch` 보호), `delta` 100ms 상한·단일 종료 처리(`checkMatchEnd`)·`blur`/`visibilitychange` 터치 타이머 해제, 점수 기반 동적 난이도(`getScoreLevel`, `getDynamicDifficulty`) 및 `Lv.` 상태 표시 구현

## 테스트 결과
- 미실행 (Node.js 미설치 환경 및 브라우저 실동작·반응형 테스트 미진행)

## 다음 작업
- 브라우저에서 `games/tetris/index.html`을 열어 7-Bag, 홀드, 월 킥, 공격 상쇄/방해 줄, 난이도별 AI, 일시정지, `320~1024px` 반응형 테스트 및 결과 기록
