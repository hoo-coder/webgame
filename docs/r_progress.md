# 가위바위보 (RPS) 진행 상황

## 목표
- `docs/r_spec.md` 기준 캠퍼스 가위바위보 CSS 스타일링 및 JavaScript 게임 진행(`R01~R08`) 구현

## 할 일 목록
- [x] HTML 기본 구조 작성
- [x] CSS 스타일링
- [x] JavaScript 게임 로직 구현
- [ ] 테스트 및 마무리

## 완료 항목 및 변경 파일
- `games/rps/index.html`: `.flow-controls`에 `중지` 버튼(`#pause-btn`)·`게임 종료` 버튼(`#end-game-btn`) 추가 및 선택 버튼 이모지(`✌️ 가위`, `✊ 바위`, `✋ 보`) 적용
- `games/rps/style.css`: 다크 테마(`#0F172A`, `#1E293B`), 승/패/무 색상(`#4ADE80`/`#FB7185`/`#FBBF24`), 일시정지 안내 색상(`#38BDF8`), 강조형 종료 버튼(`.danger-btn`, `#E11D48`), 선택 카드 글자 크기(`28px`), 버튼 최소 높이 44px 및 비활성/포커스 스타일, 모바일(`320~899px`)·PC(`900px 이상`, 최대 폭 800px) 반응형 레이아웃 적용
- `games/rps/script.js`: 기존 판정 함수(`judgeRound`, `judgeFinal`) 유지, `CHOICE_DISPLAY` 이모지 매핑, `getComputerChoice` 및 상태 머신(`ready`→`choosing`→`judging`→`review`/`finished`), `isPaused` 일시정지/재개 토글, `handleEndGame` 즉시 종료 및 최종 판정, 5라운드 진행·재시작 로직 구현

## 테스트 결과
- 미실행 (브라우저 실제 클릭·화면 폭별 렌더링 테스트 필요)

## 다음 작업
- 브라우저에서 `games/rps/index.html`을 열어 `docs/r_spec.md` 6절 체크리스트(5라운드 진행, 연타 방어, 재시작, `320~1024px` 반응형, 키보드 조작) 테스트 및 결과 기록
