const SUITS = Object.freeze(['SPADE', 'HEART', 'DIAMOND', 'CLUB']);
const RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);

const SUIT_SYMBOLS = Object.freeze({
  SPADE: '♠',
  HEART: '♥',
  DIAMOND: '♦',
  CLUB: '♣',
});

const GAME_STATES = Object.freeze({
  IDLE: 'IDLE',
  PLAYER_TURN: 'PLAYER_TURN',
  DEALER_TURN: 'DEALER_TURN',
  ROUND_OVER: 'ROUND_OVER',
});

const RESHUFFLE_THRESHOLD = 15;

/**
 * 표준 52장 단일 덱을 생성한다. (FR-01)
 */
function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      let baseValue = Number(rank);
      if (rank === 'A') {
        baseValue = 11;
      } else if (rank === 'J' || rank === 'Q' || rank === 'K') {
        baseValue = 10;
      }
      deck.push({
        id: `${suit}_${rank}`,
        suit,
        rank,
        baseValue,
        isAce: rank === 'A',
      });
    }
  }
  return deck;
}

/**
 * 원본 배열을 훼손하지 않고 Fisher-Yates 알고리즘으로 덱을 섞는다. (FR-02)
 */
function shuffleDeck(deck) {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 핸드 점수와 소프트/블랙잭/버스트 여부를 계산한다. (FR-04~FR-06)
 */
function evaluateHand(hand) {
  let total = 0;
  let aceCount = 0;

  for (const card of hand) {
    total += card.baseValue;
    if (card.isAce) {
      aceCount += 1;
    }
  }

  while (total > 21 && aceCount > 0) {
    total -= 10;
    aceCount -= 1;
  }

  return {
    total,
    isSoft: aceCount > 0,
    isBlackjack: hand.length === 2 && total === 21,
    isBust: total > 21,
  };
}

/**
 * 버스트 -> 내추럴 블랙잭 -> 점수 비교 순으로 승패를 판정한다. (FR-10)
 */
function determineOutcome(playerHand, dealerHand) {
  const playerEval = evaluateHand(playerHand);
  const dealerEval = evaluateHand(dealerHand);

  if (playerEval.isBust) {
    return {
      code: 'DEALER_WIN',
      message: `플레이어 버스트 (${playerEval.total}점) — 딜러 승리`,
      tone: 'lose',
    };
  }

  if (dealerEval.isBust) {
    return {
      code: 'PLAYER_WIN',
      message: `딜러 버스트 (${dealerEval.total}점) — 플레이어 승리`,
      tone: 'win',
    };
  }

  if (playerEval.isBlackjack && dealerEval.isBlackjack) {
    return { code: 'PUSH', message: '무승부 (양쪽 블랙잭)', tone: 'push' };
  }

  if (playerEval.isBlackjack) {
    return { code: 'PLAYER_WIN', message: '플레이어 블랙잭 승리', tone: 'win' };
  }

  if (dealerEval.isBlackjack) {
    return { code: 'DEALER_WIN', message: '딜러 블랙잭 승리', tone: 'lose' };
  }

  if (playerEval.total > dealerEval.total) {
    return {
      code: 'PLAYER_WIN',
      message: `플레이어 승리 (${playerEval.total} vs ${dealerEval.total})`,
      tone: 'win',
    };
  }

  if (playerEval.total < dealerEval.total) {
    return {
      code: 'DEALER_WIN',
      message: `딜러 승리 (${playerEval.total} vs ${dealerEval.total})`,
      tone: 'lose',
    };
  }

  return {
    code: 'PUSH',
    message: `무승부 (동점 ${playerEval.total}점)`,
    tone: 'push',
  };
}

function initBlackjack() {
  const winsCount = document.getElementById('wins-count');
  const drawsCount = document.getElementById('draws-count');
  const lossesCount = document.getElementById('losses-count');
  const statusMessage = document.getElementById('status-message');
  const dealerScoreEl = document.getElementById('dealer-score');
  const dealerCardsEl = document.getElementById('dealer-cards');
  const playerScoreEl = document.getElementById('player-score');
  const playerHandTypeEl = document.getElementById('player-hand-type');
  const playerCardsEl = document.getElementById('player-cards');
  const hitBtn = document.getElementById('hit-btn');
  const standBtn = document.getElementById('stand-btn');
  const newGameBtn = document.getElementById('new-game-btn');

  const state = {
    deck: shuffleDeck(createDeck()),
    playerHand: [],
    dealerHand: [],
    dealerHoleCardHidden: true,
    gameState: GAME_STATES.IDLE,
    wins: 0,
    draws: 0,
    losses: 0,
    message: 'New Game 버튼을 눌러 게임을 시작하세요.',
    tone: '',
  };

  function drawCard() {
    if (state.deck.length === 0) {
      state.deck = shuffleDeck(createDeck());
    }
    return state.deck.pop();
  }

  function createCardElement(card, hidden) {
    const cardEl = document.createElement('div');
    if (hidden) {
      cardEl.className = 'card card-back';
      cardEl.setAttribute('aria-label', '비공개 카드');
      cardEl.textContent = '?';
      return cardEl;
    }

    const isRed = card.suit === 'HEART' || card.suit === 'DIAMOND';
    cardEl.className = isRed ? 'card card--red' : 'card';
    cardEl.setAttribute('aria-label', `${card.suit} ${card.rank}`);

    const rankEl = document.createElement('span');
    rankEl.className = 'card-rank';
    rankEl.textContent = card.rank;

    const suitEl = document.createElement('span');
    suitEl.className = 'card-suit';
    suitEl.textContent = SUIT_SYMBOLS[card.suit];

    cardEl.append(rankEl, suitEl);
    return cardEl;
  }

  function renderCards(container, hand, hideSecondCard) {
    container.replaceChildren();
    hand.forEach((card, index) => {
      const hidden = hideSecondCard && index === 1;
      container.appendChild(createCardElement(card, hidden));
    });
  }

  function render() {
    winsCount.textContent = String(state.wins);
    drawsCount.textContent = String(state.draws);
    lossesCount.textContent = String(state.losses);

    statusMessage.textContent = state.message;
    statusMessage.dataset.tone = state.tone;

    renderCards(dealerCardsEl, state.dealerHand, state.dealerHoleCardHidden);
    renderCards(playerCardsEl, state.playerHand, false);

    if (state.dealerHand.length === 0) {
      dealerScoreEl.textContent = '점수: -';
    } else if (state.dealerHoleCardHidden) {
      dealerScoreEl.textContent = `공개 점수: ${state.dealerHand[0].baseValue}`;
    } else {
      const dealerEval = evaluateHand(state.dealerHand);
      dealerScoreEl.textContent = `점수: ${dealerEval.total}`;
    }

    if (state.playerHand.length === 0) {
      playerScoreEl.textContent = '점수: -';
      playerHandTypeEl.textContent = '';
    } else {
      const playerEval = evaluateHand(state.playerHand);
      playerScoreEl.textContent = `점수: ${playerEval.total}`;
      if (playerEval.isBlackjack) {
        playerHandTypeEl.textContent = '블랙잭';
      } else if (playerEval.isBust) {
        playerHandTypeEl.textContent = '버스트';
      } else {
        playerHandTypeEl.textContent = playerEval.isSoft ? '소프트' : '하드';
      }
    }

    const isPlayerTurn = state.gameState === GAME_STATES.PLAYER_TURN;
    const canStartNew = state.gameState === GAME_STATES.IDLE || state.gameState === GAME_STATES.ROUND_OVER;

    hitBtn.disabled = !isPlayerTurn;
    standBtn.disabled = !isPlayerTurn;
    newGameBtn.disabled = !canStartNew;
  }

  function finishRound() {
    state.gameState = GAME_STATES.ROUND_OVER;
    const outcome = determineOutcome(state.playerHand, state.dealerHand);

    if (outcome.code === 'PLAYER_WIN') {
      state.wins += 1;
    } else if (outcome.code === 'DEALER_WIN') {
      state.losses += 1;
    } else {
      state.draws += 1;
    }

    state.message = outcome.message;
    state.tone = outcome.tone;
    render();
  }

  function startNewGame() {
    if (state.gameState !== GAME_STATES.IDLE && state.gameState !== GAME_STATES.ROUND_OVER) {
      return;
    }

    let notice = '';
    if (state.deck.length <= RESHUFFLE_THRESHOLD) {
      state.deck = shuffleDeck(createDeck());
      notice = '카드가 부족해 덱을 새로 섞었습니다. ';
    }

    state.playerHand = [];
    state.dealerHand = [];
    state.dealerHoleCardHidden = true;

    state.playerHand.push(drawCard());
    state.dealerHand.push(drawCard());
    state.playerHand.push(drawCard());
    state.dealerHand.push(drawCard());

    const playerEval = evaluateHand(state.playerHand);
    const dealerEval = evaluateHand(state.dealerHand);

    if (playerEval.isBlackjack || dealerEval.isBlackjack) {
      state.dealerHoleCardHidden = false;
      finishRound();
      if (notice) {
        state.message = `${notice}${state.message}`;
        render();
      }
      return;
    }

    state.gameState = GAME_STATES.PLAYER_TURN;
    state.message = notice
      ? `${notice}Hit 또는 Stand를 선택하세요.`
      : 'Hit 또는 Stand를 선택하세요.';
    state.tone = notice ? 'notice' : '';
    render();
  }

  function handleHit() {
    if (state.gameState !== GAME_STATES.PLAYER_TURN) {
      return;
    }

    state.playerHand.push(drawCard());
    const playerEval = evaluateHand(state.playerHand);

    if (playerEval.isBust) {
      finishRound();
      return;
    }

    state.message = 'Hit 또는 Stand를 선택하세요.';
    state.tone = '';
    render();
  }

  function handleStand() {
    if (state.gameState !== GAME_STATES.PLAYER_TURN) {
      return;
    }

    state.gameState = GAME_STATES.DEALER_TURN;
    state.dealerHoleCardHidden = false;
    render();

    while (evaluateHand(state.dealerHand).total < 17) {
      state.dealerHand.push(drawCard());
    }

    finishRound();
  }

  hitBtn.addEventListener('click', handleHit);
  standBtn.addEventListener('click', handleStand);
  newGameBtn.addEventListener('click', startNewGame);

  render();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBlackjack);
  } else {
    initBlackjack();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GAME_STATES,
    createDeck,
    shuffleDeck,
    evaluateHand,
    determineOutcome,
  };
}
