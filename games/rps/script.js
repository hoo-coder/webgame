const CHOICES = Object.freeze(['가위', '바위', '보']);

const CHOICE_DISPLAY = Object.freeze({
  가위: '✌️ 가위',
  바위: '✊ 바위',
  보: '✋ 보',
});

const WIN_AGAINST = Object.freeze({
  가위: '보',
  바위: '가위',
  보: '바위',
});

const STATES = Object.freeze({
  READY: 'ready',
  CHOOSING: 'choosing',
  JUDGING: 'judging',
  REVIEW: 'review',
  FINISHED: 'finished',
});

const MAX_ROUNDS = 5;

/**
 * 한 라운드의 승패를 판정한다. (R03)
 * 유효하지 않은 입력이면 null을 반환해 무시한다.
 * @param {string} playerChoice
 * @param {string} computerChoice
 * @returns {'승리' | '패배' | '무승부' | null}
 */
function judgeRound(playerChoice, computerChoice) {
  const isValidPlayer = Object.prototype.hasOwnProperty.call(WIN_AGAINST, playerChoice);
  const isValidComputer = Object.prototype.hasOwnProperty.call(WIN_AGAINST, computerChoice);

  if (!isValidPlayer || !isValidComputer) {
    return null;
  }

  if (playerChoice === computerChoice) {
    return '무승부';
  }

  return WIN_AGAINST[playerChoice] === computerChoice ? '승리' : '패배';
}

/**
 * 5라운드 종료 후 승수와 패수를 비교해 최종 결과를 판정한다. (R06)
 * 유효하지 않은 숫자면 null을 반환한다.
 * @param {number} wins
 * @param {number} losses
 * @returns {'승리' | '패배' | '무승부' | null}
 */
function judgeFinal(wins, losses) {
  if (!Number.isInteger(wins) || wins < 0 || !Number.isInteger(losses) || losses < 0) {
    return null;
  }

  if (wins > losses) {
    return '승리';
  }

  if (wins < losses) {
    return '패배';
  }

  return '무승부';
}

/**
 * 컴퓨터의 선택을 동일 확률로 반환한다. (R02)
 * @returns {'가위' | '바위' | '보'}
 */
function getComputerChoice() {
  const index = Math.floor(Math.random() * CHOICES.length);
  return CHOICES[index];
}

function initGame() {
  const readyScreen = document.getElementById('ready-screen');
  const gameBoard = document.getElementById('game-board');
  const roundDisplay = document.getElementById('round-display');
  const winsCount = document.getElementById('wins-count');
  const lossesCount = document.getElementById('losses-count');
  const drawsCount = document.getElementById('draws-count');
  const finalResultEl = document.getElementById('final-result');
  const playerChoiceEl = document.getElementById('player-choice');
  const computerChoiceEl = document.getElementById('computer-choice');
  const resultMessageEl = document.getElementById('result-message');
  const startBtn = document.getElementById('start-btn');
  const nextRoundBtn = document.getElementById('next-round-btn');
  const restartBtn = document.getElementById('restart-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const endGameBtn = document.getElementById('end-game-btn');
  const choiceButtons = Array.from(document.querySelectorAll('.choice-btn'));

  const game = {
    state: STATES.READY,
    isPaused: false,
    round: 1,
    wins: 0,
    losses: 0,
    draws: 0,
    playerChoice: null,
    computerChoice: null,
    result: '',
    finalResult: '',
  };

  function resetMatchData() {
    game.isPaused = false;
    game.round = 1;
    game.wins = 0;
    game.losses = 0;
    game.draws = 0;
    game.playerChoice = null;
    game.computerChoice = null;
    game.result = '';
    game.finalResult = '';
  }

  function render() {
    const isReady = game.state === STATES.READY;
    const isChoosing = game.state === STATES.CHOOSING;
    const isReview = game.state === STATES.REVIEW;
    const isFinished = game.state === STATES.FINISHED;

    readyScreen.hidden = !isReady;
    gameBoard.hidden = isReady;

    roundDisplay.textContent = `${game.round} / ${MAX_ROUNDS}`;
    winsCount.textContent = String(game.wins);
    lossesCount.textContent = String(game.losses);
    drawsCount.textContent = String(game.draws);

    playerChoiceEl.textContent = game.playerChoice ? CHOICE_DISPLAY[game.playerChoice] : '?';
    computerChoiceEl.textContent = game.computerChoice ? CHOICE_DISPLAY[game.computerChoice] : '?';

    if (game.isPaused) {
      resultMessageEl.textContent = '일시정지됨 (재개 버튼을 누르세요)';
      resultMessageEl.dataset.result = '';
      resultMessageEl.dataset.paused = 'true';
    } else if (game.result) {
      resultMessageEl.textContent = `이번 라운드: ${game.result}`;
      resultMessageEl.dataset.result = game.result;
      resultMessageEl.dataset.paused = '';
    } else {
      resultMessageEl.textContent = '가위, 바위, 보를 선택!';
      resultMessageEl.dataset.result = '';
      resultMessageEl.dataset.paused = '';
    }

    finalResultEl.hidden = !isFinished;
    if (isFinished) {
      finalResultEl.textContent = `최종 결과: ${game.finalResult}!`;
      finalResultEl.dataset.result = game.finalResult;
    } else {
      finalResultEl.textContent = '';
      finalResultEl.dataset.result = '';
    }

    const canPause = isChoosing || isReview;
    choiceButtons.forEach((btn) => {
      btn.disabled = !isChoosing || game.isPaused;
    });
    nextRoundBtn.disabled = !isReview || game.isPaused;
    restartBtn.disabled = !isFinished;
    pauseBtn.disabled = !canPause;
    pauseBtn.textContent = game.isPaused ? '재개' : '중지';
    pauseBtn.setAttribute('aria-pressed', String(game.isPaused));
    endGameBtn.disabled = !canPause;
  }

  function handleStart() {
    if (game.state !== STATES.READY) {
      return;
    }
    resetMatchData();
    game.state = STATES.CHOOSING;
    render();
  }

  function handleChoice(choice) {
    if (game.isPaused || game.state !== STATES.CHOOSING) {
      return;
    }

    game.state = STATES.JUDGING;
    render();

    const computer = getComputerChoice();
    const roundResult = judgeRound(choice, computer);
    if (!roundResult) {
      game.state = STATES.CHOOSING;
      render();
      return;
    }

    game.playerChoice = choice;
    game.computerChoice = computer;
    game.result = roundResult;

    if (roundResult === '승리') {
      game.wins += 1;
    } else if (roundResult === '패배') {
      game.losses += 1;
    } else {
      game.draws += 1;
    }

    if (game.round < MAX_ROUNDS) {
      game.state = STATES.REVIEW;
    } else {
      game.finalResult = judgeFinal(game.wins, game.losses);
      game.state = STATES.FINISHED;
    }

    render();
  }

  function handleNextRound() {
    if (game.isPaused || game.state !== STATES.REVIEW || game.round >= MAX_ROUNDS) {
      return;
    }
    game.round += 1;
    game.playerChoice = null;
    game.computerChoice = null;
    game.result = '';
    game.state = STATES.CHOOSING;
    render();
  }

  function handleRestart() {
    if (game.state !== STATES.FINISHED) {
      return;
    }
    resetMatchData();
    game.state = STATES.CHOOSING;
    render();
  }

  function handlePauseToggle() {
    if (game.state !== STATES.CHOOSING && game.state !== STATES.REVIEW) {
      return;
    }
    game.isPaused = !game.isPaused;
    render();
  }

  function handleEndGame() {
    if (game.state !== STATES.CHOOSING && game.state !== STATES.REVIEW) {
      return;
    }
    game.isPaused = false;
    game.finalResult = judgeFinal(game.wins, game.losses);
    game.state = STATES.FINISHED;
    render();
  }

  startBtn.addEventListener('click', handleStart);
  choiceButtons.forEach((btn) => {
    btn.addEventListener('click', () => handleChoice(btn.dataset.choice));
  });
  nextRoundBtn.addEventListener('click', handleNextRound);
  restartBtn.addEventListener('click', handleRestart);
  pauseBtn.addEventListener('click', handlePauseToggle);
  endGameBtn.addEventListener('click', handleEndGame);

  render();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CHOICES, STATES, judgeRound, judgeFinal, getComputerChoice };
}
