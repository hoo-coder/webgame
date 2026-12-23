const COLS = 10;
const VISIBLE_ROWS = 20;
const BUFFER_ROWS = 2;
const TOTAL_ROWS = VISIBLE_ROWS + BUFFER_ROWS;

const PIECE_TYPES = Object.freeze(['I', 'O', 'T', 'S', 'Z', 'J', 'L']);

const PIECE_DATA = Object.freeze({
  I: {
    color: '#22D3EE',
    matrix: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  O: {
    color: '#FACC15',
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  T: {
    color: '#C084FC',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  S: {
    color: '#4ADE80',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
  },
  Z: {
    color: '#FB7185',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
  },
  J: {
    color: '#60A5FA',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
  L: {
    color: '#FB923C',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
  },
});

const GARBAGE_COLOR = '#64748B';

const DIFFICULTY_CONFIG = Object.freeze({
  easy: { delayMs: 650, mistakeRate: 0.35, label: '쉬움' },
  normal: { delayMs: 320, mistakeRate: 0.12, label: '보통' },
  hard: { delayMs: 130, mistakeRate: 0.0, label: '어려움' },
});

function getScoreLevel(score) {
  const safeScore = Math.max(0, Number(score) || 0);
  return Math.floor(safeScore / 1000) + 1;
}

function getDynamicDifficulty(score, baseKey) {
  const base = DIFFICULTY_CONFIG[baseKey] ?? DIFFICULTY_CONFIG.normal;
  const level = getScoreLevel(score);
  const levelOffset = level - 1;
  return {
    level,
    label: base.label,
    playerDropInterval: Math.max(140, 750 - levelOffset * 55),
    delayMs: Math.max(95, base.delayMs - levelOffset * 25),
    mistakeRate: Math.max(0, Number((base.mistakeRate - levelOffset * 0.03).toFixed(3))),
  };
}

const WALL_KICKS = Object.freeze([
  [0, 0],
  [-1, 0],
  [1, 0],
  [-2, 0],
  [2, 0],
  [0, -1],
]);

function createEmptyBoard() {
  return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(null));
}

function createBag() {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function cloneMatrix(matrix) {
  return matrix.map((row) => [...row]);
}

function rotateMatrix(matrix) {
  const size = matrix.length;
  const rotated = Array.from({ length: size }, () => Array(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      rotated[x][size - 1 - y] = matrix[y][x];
    }
  }
  return rotated;
}

function isValidPosition(board, matrix, offsetX, offsetY) {
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) {
        continue;
      }
      const boardX = offsetX + x;
      const boardY = offsetY + y;
      if (boardX < 0 || boardX >= COLS || boardY >= TOTAL_ROWS) {
        return false;
      }
      if (boardY >= 0 && board[boardY][boardX] !== null) {
        return false;
      }
    }
  }
  return true;
}

function calculateAttack(clearedLines, combo) {
  if (clearedLines <= 0) {
    return 0;
  }
  const baseTable = [0, 0, 1, 2, 4];
  const base = baseTable[clearedLines] ?? 4;
  let comboBonus = 0;
  if (combo >= 6) {
    comboBonus = 3;
  } else if (combo >= 4) {
    comboBonus = 2;
  } else if (combo >= 2) {
    comboBonus = 1;
  }
  return base + comboBonus;
}

function resolveGarbage(attack, incomingGarbage) {
  const cancel = Math.min(attack, incomingGarbage);
  return {
    cancel,
    remainingAttack: attack - cancel,
    nextIncoming: incomingGarbage - cancel,
  };
}

function applyGarbageLines(board, count) {
  if (count <= 0) {
    return false;
  }
  const holeCol = Math.floor(Math.random() * COLS);
  let toppedOut = false;

  for (let i = 0; i < count; i += 1) {
    const removed = board.shift();
    if (removed.some((cell) => cell !== null)) {
      toppedOut = true;
    }
    const garbageRow = Array.from({ length: COLS }, (_, col) => (col === holeCol ? null : 'G'));
    board.push(garbageRow);
  }
  return toppedOut;
}

function clearCompletedLines(board) {
  let cleared = 0;
  for (let y = TOTAL_ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== null)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(null));
      cleared += 1;
      y += 1;
    }
  }
  return cleared;
}

function createBoardState() {
  const state = {
    board: createEmptyBoard(),
    bag: createBag(),
    queue: [],
    holdType: null,
    holdUsed: false,
    active: null,
    score: 0,
    lines: 0,
    combo: 0,
    incomingGarbage: 0,
    alive: true,
  };

  function pullType() {
    if (state.bag.length === 0) {
      state.bag = createBag();
    }
    return state.bag.pop();
  }

  while (state.queue.length < 4) {
    state.queue.push(pullType());
  }

  state.spawn = function spawn(forcedType = null) {
    const type = forcedType ?? state.queue.shift();
    while (state.queue.length < 4) {
      state.queue.push(pullType());
    }
    const matrix = cloneMatrix(PIECE_DATA[type].matrix);
    const x = Math.floor((COLS - matrix[0].length) / 2);
    const y = BUFFER_ROWS - 1;

    if (!isValidPosition(state.board, matrix, x, y)) {
      state.alive = false;
      state.active = null;
      return false;
    }

    state.active = { type, matrix, x, y };
    if (!forcedType) {
      state.holdUsed = false;
    }
    return true;
  };

  state.spawn();
  return state;
}

function getGhostY(board, active) {
  let ghostY = active.y;
  while (isValidPosition(board, active.matrix, active.x, ghostY + 1)) {
    ghostY += 1;
  }
  return ghostY;
}

function evaluateBoardHeuristic(board, clearedLines) {
  let aggregateHeight = 0;
  let holes = 0;
  let bumpiness = 0;
  const heights = Array(COLS).fill(0);

  for (let x = 0; x < COLS; x += 1) {
    let foundBlock = false;
    for (let y = 0; y < TOTAL_ROWS; y += 1) {
      if (board[y][x] !== null) {
        if (!foundBlock) {
          heights[x] = TOTAL_ROWS - y;
          aggregateHeight += heights[x];
          foundBlock = true;
        }
      } else if (foundBlock) {
        holes += 1;
      }
    }
  }

  for (let x = 0; x < COLS - 1; x += 1) {
    bumpiness += Math.abs(heights[x] - heights[x + 1]);
  }

  return 3.2 * clearedLines - 0.51 * aggregateHeight - 0.76 * holes - 0.18 * bumpiness;
}

function chooseAiPlacement(aiState, mistakeRate) {
  if (!aiState.active) {
    return null;
  }
  const candidates = [];
  let matrix = cloneMatrix(aiState.active.matrix);

  for (let rot = 0; rot < 4; rot += 1) {
    for (let x = -2; x < COLS + 2; x += 1) {
      if (!isValidPosition(aiState.board, matrix, x, 0)) {
        continue;
      }
      let y = 0;
      while (isValidPosition(aiState.board, matrix, x, y + 1)) {
        y += 1;
      }
      const simBoard = aiState.board.map((row) => [...row]);
      for (let py = 0; py < matrix.length; py += 1) {
        for (let px = 0; px < matrix[py].length; px += 1) {
          if (matrix[py][px] && y + py >= 0) {
            simBoard[y + py][x + px] = aiState.active.type;
          }
        }
      }
      const cleared = clearCompletedLines(simBoard);
      const score = evaluateBoardHeuristic(simBoard, cleared);
      candidates.push({ matrix: cloneMatrix(matrix), x, y, score });
    }
    matrix = rotateMatrix(matrix);
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => b.score - a.score);
  if (candidates.length > 1 && Math.random() < mistakeRate) {
    const idx = Math.min(candidates.length - 1, 1 + Math.floor(Math.random() * 2));
    return candidates[idx];
  }
  return candidates[0];
}

function initTetris() {
  const difficultySelect = document.getElementById('difficulty-select');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const startBtn = document.getElementById('start-btn');
  const gameStatusEl = document.getElementById('game-status');
  const scoreValueEl = document.getElementById('score-value');
  const linesValueEl = document.getElementById('lines-value');
  const comboValueEl = document.getElementById('combo-value');
  const garbageBarEl = document.getElementById('garbage-bar');
  const garbageCountEl = document.getElementById('garbage-count');
  const aiStatusEl = document.getElementById('ai-status');

  const playerCanvas = document.getElementById('player-canvas');
  const holdCanvas = document.getElementById('hold-canvas');
  const nextCanvas = document.getElementById('next-canvas');
  const aiCanvas = document.getElementById('ai-canvas');

  const playerCtx = playerCanvas.getContext('2d');
  const holdCtx = holdCanvas.getContext('2d');
  const nextCtx = nextCanvas.getContext('2d');
  const aiCtx = aiCanvas.getContext('2d');

  const touchButtons = Array.from(document.querySelectorAll('.touch-btn'));

  let playerState = createBoardState();
  let aiState = createBoardState();
  let isRunning = false;
  let isPaused = false;
  let soundEnabled = true;
  let audioCtx = null;
  let lastFrameTime = 0;
  let playerDropAcc = 0;
  let aiActionAcc = 0;
  let rafId = null;

  function playTone(freq, durationSec = 0.06, type = 'triangle') {
    try {
      if (!soundEnabled) {
        return;
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + durationSec);
    } catch {
      // Ignore Web Audio API errors so gameplay never stalls.
    }
  }

  function lockActivePiece(actor, opponent, isPlayer) {
    const { active } = actor;
    if (!active) {
      return;
    }

    for (let y = 0; y < active.matrix.length; y += 1) {
      for (let x = 0; x < active.matrix[y].length; x += 1) {
        if (!active.matrix[y][x]) {
          continue;
        }
        const boardY = active.y + y;
        const boardX = active.x + x;
        if (boardY < 0) {
          actor.alive = false;
          return;
        }
        actor.board[boardY][boardX] = active.type;
      }
    }

    const cleared = clearCompletedLines(actor.board);
    if (cleared > 0) {
      actor.combo += 1;
      actor.lines += cleared;
      const lineScores = [0, 100, 300, 500, 800];
      actor.score += (lineScores[cleared] ?? 800) + actor.combo * 50;

      const attack = calculateAttack(cleared, actor.combo);
      const resolved = resolveGarbage(attack, actor.incomingGarbage);
      actor.incomingGarbage = resolved.nextIncoming;
      if (resolved.remainingAttack > 0) {
        opponent.incomingGarbage += resolved.remainingAttack;
      }
      if (isPlayer) {
        playTone(520 + cleared * 90, 0.1, 'sine');
      }
    } else {
      actor.combo = 0;
      if (actor.incomingGarbage > 0) {
        const topped = applyGarbageLines(actor.board, actor.incomingGarbage);
        actor.incomingGarbage = 0;
        if (topped) {
          actor.alive = false;
          return;
        }
      }
      if (isPlayer) {
        playTone(180, 0.04, 'triangle');
      }
    }

    actor.spawn();
  }

  function endMatch(playerWon) {
    isRunning = false;
    isPaused = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = '일시정지';
    startBtn.textContent = '재시작';

    if (playerWon) {
      gameStatusEl.textContent = '승리! AI 보드가 가득 찼습니다.';
      gameStatusEl.dataset.tone = 'win';
      aiStatusEl.textContent = '패배 (KO)';
      playTone(660, 0.25, 'sine');
    } else {
      gameStatusEl.textContent = '패배! 플레이어 보드가 가득 찼습니다.';
      gameStatusEl.dataset.tone = 'lose';
      aiStatusEl.textContent = '승리';
      playTone(140, 0.25, 'sawtooth');
    }
  }

  function movePlayer(dx, dy) {
    if (!isRunning || isPaused || !playerState.active) {
      return false;
    }
    const { matrix, x, y } = playerState.active;
    if (isValidPosition(playerState.board, matrix, x + dx, y + dy)) {
      playerState.active.x += dx;
      playerState.active.y += dy;
      return true;
    }
    return false;
  }

  function rotatePlayer() {
    if (!isRunning || isPaused || !playerState.active) {
      return;
    }
    const rotated = rotateMatrix(playerState.active.matrix);
    for (const [kx, ky] of WALL_KICKS) {
      if (isValidPosition(playerState.board, rotated, playerState.active.x + kx, playerState.active.y + ky)) {
        playerState.active.matrix = rotated;
        playerState.active.x += kx;
        playerState.active.y += ky;
        playTone(360, 0.04);
        return;
      }
    }
  }

  function checkMatchEnd() {
    if (!isRunning) {
      return false;
    }
    if (!playerState.alive) {
      endMatch(false);
      return true;
    }
    if (!aiState.alive) {
      endMatch(true);
      return true;
    }
    return false;
  }

  function updateRunningStatus(dynDiff) {
    gameStatusEl.textContent = `대전 중 · Lv.${dynDiff.level} (AI 난이도: ${dynDiff.label})`;
    gameStatusEl.dataset.tone = '';
  }

  function hardDropPlayer() {
    if (!isRunning || isPaused || !playerState.active) {
      return;
    }
    const dropY = getGhostY(playerState.board, playerState.active);
    playerState.score += (dropY - playerState.active.y) * 2;
    playerState.active.y = dropY;
    lockActivePiece(playerState, aiState, true);
    playerDropAcc = 0;
  }

  function holdPlayer() {
    if (!isRunning || isPaused || !playerState.active || playerState.holdUsed) {
      return;
    }
    const currentType = playerState.active.type;
    const prevHold = playerState.holdType;
    playerState.holdType = currentType;
    playerState.holdUsed = true;
    playerState.spawn(prevHold);
    playTone(280, 0.05);
  }

  function stepAi(mistakeRate) {
    if (!isRunning || isPaused || !aiState.alive || !aiState.active) {
      return;
    }
    const placement = chooseAiPlacement(aiState, mistakeRate);
    if (!placement) {
      aiState.alive = false;
      return;
    }

    aiState.active.matrix = placement.matrix;
    aiState.active.x = placement.x;
    aiState.active.y = placement.y;
    lockActivePiece(aiState, playerState, false);
  }

  function drawCell(ctx, x, y, size, color, ghost = false) {
    if (ghost) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x * size + 2, y * size + 2, size - 4, size - 4);
      return;
    }
    ctx.fillStyle = color;
    ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  }

  function renderBoardCanvas(ctx, state, cellSize, showGhost) {
    ctx.clearRect(0, 0, COLS * cellSize, VISIBLE_ROWS * cellSize);

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, VISIBLE_ROWS * cellSize);
      ctx.stroke();
    }
    for (let y = 1; y < VISIBLE_ROWS; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(COLS * cellSize, y * cellSize);
      ctx.stroke();
    }

    for (let y = BUFFER_ROWS; y < TOTAL_ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const cell = state.board[y][x];
        if (cell) {
          const color = cell === 'G' ? GARBAGE_COLOR : PIECE_DATA[cell].color;
          drawCell(ctx, x, y - BUFFER_ROWS, cellSize, color);
        }
      }
    }

    if (state.active) {
      const color = PIECE_DATA[state.active.type].color;
      if (showGhost) {
        const ghostY = getGhostY(state.board, state.active);
        for (let py = 0; py < state.active.matrix.length; py += 1) {
          for (let px = 0; px < state.active.matrix[py].length; px += 1) {
            const drawY = ghostY + py - BUFFER_ROWS;
            if (state.active.matrix[py][px] && drawY >= 0) {
              drawCell(ctx, state.active.x + px, drawY, cellSize, color, true);
            }
          }
        }
      }
      for (let py = 0; py < state.active.matrix.length; py += 1) {
        for (let px = 0; px < state.active.matrix[py].length; px += 1) {
          const drawY = state.active.y + py - BUFFER_ROWS;
          if (state.active.matrix[py][px] && drawY >= 0) {
            drawCell(ctx, state.active.x + px, drawY, cellSize, color);
          }
        }
      }
    }
  }

  function renderPreviewPiece(ctx, type, offsetY, boxSize) {
    if (!type) {
      return;
    }
    const { matrix, color } = PIECE_DATA[type];
    const cell = 18;
    const width = matrix[0].length * cell;
    const startX = Math.floor((boxSize - width) / 2);

    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix[y].length; x += 1) {
        if (matrix[y][x]) {
          ctx.fillStyle = color;
          ctx.fillRect(startX + x * cell + 1, offsetY + y * cell + 1, cell - 2, cell - 2);
        }
      }
    }
  }

  function renderAll() {
    renderBoardCanvas(playerCtx, playerState, 30, true);
    renderBoardCanvas(aiCtx, aiState, 15, false);

    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    renderPreviewPiece(holdCtx, playerState.holdType, 20, holdCanvas.width);

    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    playerState.queue.slice(0, 3).forEach((type, idx) => {
      renderPreviewPiece(nextCtx, type, 14 + idx * 76, nextCanvas.width);
    });

    scoreValueEl.textContent = playerState.score.toLocaleString('ko-KR');
    linesValueEl.textContent = String(playerState.lines);
    comboValueEl.textContent = String(playerState.combo);

    const pct = Math.min(100, playerState.incomingGarbage * 10);
    garbageBarEl.style.height = `${pct}%`;
    garbageCountEl.textContent = `방해 ${playerState.incomingGarbage}`;
  }

  function loop(timestamp) {
    if (!lastFrameTime) {
      lastFrameTime = timestamp;
    }
    const delta = Math.min(100, Math.max(0, timestamp - lastFrameTime));
    lastFrameTime = timestamp;

    if (isRunning && !isPaused) {
      playerDropAcc += delta;
      aiActionAcc += delta;

      const dynDiff = getDynamicDifficulty(playerState.score, difficultySelect.value);
      if (playerDropAcc >= dynDiff.playerDropInterval) {
        playerDropAcc = 0;
        if (!movePlayer(0, 1)) {
          lockActivePiece(playerState, aiState, true);
        }
      }

      if (aiActionAcc >= dynDiff.delayMs) {
        aiActionAcc = 0;
        stepAi(dynDiff.mistakeRate);
      }

      if (!checkMatchEnd()) {
        updateRunningStatus(dynDiff);
      }
    }

    renderAll();
    rafId = requestAnimationFrame(loop);
  }

  function startMatch() {
    playerState = createBoardState();
    aiState = createBoardState();
    isRunning = true;
    isPaused = false;
    playerDropAcc = 0;
    aiActionAcc = 0;
    lastFrameTime = 0;

    const dynDiff = getDynamicDifficulty(playerState.score, difficultySelect.value);
    updateRunningStatus(dynDiff);
    aiStatusEl.textContent = `가동 중 (${dynDiff.label})`;
    pauseBtn.disabled = false;
    pauseBtn.textContent = '일시정지';
    startBtn.textContent = '재시작';

    if (!rafId) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function togglePause() {
    if (!isRunning) {
      return;
    }
    isPaused = !isPaused;
    pauseBtn.textContent = isPaused ? '재개' : '일시정지';
    if (isPaused) {
      gameStatusEl.textContent = '일시정지됨';
      aiStatusEl.textContent = '일시정지';
    } else {
      const dynDiff = getDynamicDifficulty(playerState.score, difficultySelect.value);
      updateRunningStatus(dynDiff);
      aiStatusEl.textContent = `가동 중 (${dynDiff.label})`;
    }
  }

  function handleAction(action) {
    if (action === 'left') {
      movePlayer(-1, 0);
    } else if (action === 'right') {
      movePlayer(1, 0);
    } else if (action === 'soft-drop') {
      if (movePlayer(0, 1)) {
        playerState.score += 1;
        playerDropAcc = 0;
      }
    } else if (action === 'rotate') {
      rotatePlayer();
    } else if (action === 'hard-drop') {
      hardDropPlayer();
    } else if (action === 'hold') {
      holdPlayer();
    }
    checkMatchEnd();
    renderAll();
  }

  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyP' || event.code === 'Escape') {
      togglePause();
      return;
    }
    if (!isRunning || isPaused) {
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'ArrowLeft') {
      handleAction('left');
    } else if (event.code === 'ArrowRight') {
      handleAction('right');
    } else if (event.code === 'ArrowUp' || event.code === 'KeyX') {
      handleAction('rotate');
    } else if (event.code === 'ArrowDown') {
      handleAction('soft-drop');
    } else if (event.code === 'Space') {
      handleAction('hard-drop');
    } else if (event.code === 'KeyC' || event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      handleAction('hold');
    }
  });

  const clearRepeatHandlers = [];

  touchButtons.forEach((btn) => {
    const action = btn.dataset.action;
    let repeatDelayTimer = null;
    let repeatIntervalTimer = null;

    function clearRepeat() {
      clearTimeout(repeatDelayTimer);
      clearInterval(repeatIntervalTimer);
      repeatDelayTimer = null;
      repeatIntervalTimer = null;
    }

    clearRepeatHandlers.push(clearRepeat);

    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      handleAction(action);
      if (action === 'left' || action === 'right' || action === 'soft-drop') {
        clearRepeat();
        repeatDelayTimer = setTimeout(() => {
          repeatIntervalTimer = setInterval(() => handleAction(action), 110);
        }, 180);
      }
    });

    btn.addEventListener('pointerup', clearRepeat);
    btn.addEventListener('pointercancel', clearRepeat);
    btn.addEventListener('pointerleave', clearRepeat);
  });

  function clearAllTouchRepeats() {
    clearRepeatHandlers.forEach((clearFn) => clearFn());
  }

  window.addEventListener('blur', clearAllTouchRepeats);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearAllTouchRepeats();
    }
  });

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.setAttribute('aria-pressed', String(soundEnabled));
    soundToggleBtn.textContent = soundEnabled ? '사운드 켜짐' : '사운드 꺼짐';
  });

  pauseBtn.addEventListener('click', togglePause);
  startBtn.addEventListener('click', startMatch);

  renderAll();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTetris);
  } else {
    initTetris();
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    COLS,
    VISIBLE_ROWS,
    createEmptyBoard,
    createBag,
    rotateMatrix,
    isValidPosition,
    calculateAttack,
    resolveGarbage,
    applyGarbageLines,
    clearCompletedLines,
    getScoreLevel,
    getDynamicDifficulty,
  };
}
