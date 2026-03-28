import QRCode from 'qrcode';

const games = new Map(); // roomCode -> gameState

function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getUniqueRoomCode() {
  let code;
  do {
    code = generateRoomCode();
  } while (games.has(code));
  return code;
}

function getPlayersArray(game) {
  return Array.from(game.players.values()).map((p) => ({
    name: p.name,
    avatar: p.avatar,
    score: p.score,
    streak: p.streak,
    socketId: p.socketId,
  }));
}

function getSortedPlayers(game) {
  return getPlayersArray(game).sort((a, b) => b.score - a.score);
}

export function setupGameManager(io) {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // HOST: Create a new game room
    socket.on('host:create', async ({ quiz }) => {
      try {
        const roomCode = getUniqueRoomCode();
        const appUrl = process.env.APP_URL || `http://${process.env.HOST_IP || 'localhost'}:5173`;
        const qrUrl = await QRCode.toDataURL(`${appUrl}?room=${roomCode}`);

        const gameState = {
          roomCode,
          hostSocketId: socket.id,
          players: new Map(),
          quiz: quiz || { title: 'Quiz', questions: [] },
          status: 'lobby',
          currentQuestion: 0,
          questionTimer: null,
          answerCount: 0,
          questionStartTime: null,
          timeLimit: quiz?.timeLimit || 20,
        };

        games.set(roomCode, gameState);
        socket.join(roomCode);
        socket.join(`${roomCode}:host`);

        socket.emit('game:created', { roomCode, qrUrl });
        console.log(`Game created: ${roomCode}`);
      } catch (err) {
        console.error('Error creating game:', err);
        socket.emit('error', { message: 'Failed to create game' });
      }
    });

    // HOST: Start the quiz
    socket.on('host:start', ({ roomCode }) => {
      const game = games.get(roomCode);
      if (!game) return socket.emit('error', { message: 'Game not found' });
      if (game.hostSocketId !== socket.id) return socket.emit('error', { message: 'Not the host' });
      if (game.players.size === 0) return socket.emit('error', { message: 'No players yet' });
      if (game.status !== 'lobby') return socket.emit('error', { message: 'Game already started' });

      game.status = 'countdown';
      game.currentQuestion = 0;
      io.to(roomCode).emit('game:started');
      io.to(roomCode).emit('game:countdown', { seconds: 5 });

      game.questionTimer = setTimeout(() => {
        sendQuestion(io, game, roomCode);
      }, 5000);
    });

    // HOST: Next question
    socket.on('host:next', ({ roomCode }) => {
      const game = games.get(roomCode);
      if (!game) return socket.emit('error', { message: 'Game not found' });
      if (game.hostSocketId !== socket.id) return socket.emit('error', { message: 'Not the host' });

      if (game.questionTimer) {
        clearTimeout(game.questionTimer);
        game.questionTimer = null;
      }

      game.currentQuestion++;
      if (game.currentQuestion >= game.quiz.questions.length) {
        endGame(io, game, roomCode);
      } else {
        sendQuestion(io, game, roomCode);
      }
    });

    // PLAYER: Join a game
    socket.on('player:join', ({ roomCode, name, avatar }) => {
      const game = games.get(roomCode);
      if (!game) return socket.emit('error', { message: 'Spillet ble ikke funnet. Sjekk koden.' });
      if (game.status !== 'lobby') return socket.emit('error', { message: 'Spillet er allerede i gang.' });

      const trimmedName = String(name || '').trim().slice(0, 20);
      if (!trimmedName) return socket.emit('error', { message: 'Skriv inn et navn.' });

      // Check name uniqueness
      const nameExists = Array.from(game.players.values()).some(
        (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (nameExists) return socket.emit('error', { message: 'Det navnet er allerede tatt.' });

      const player = {
        socketId: socket.id,
        name: trimmedName,
        avatar: avatar || '🎮',
        score: 0,
        streak: 0,
        answered: false,
        lastAnswerCorrect: false,
      };

      game.players.set(socket.id, player);
      socket.join(roomCode);
      socket.join(`${roomCode}:players`);

      socket.emit('game:joined', { name: trimmedName, avatar: player.avatar, roomCode });
      io.to(`${roomCode}:host`).emit('game:playerJoined', { players: getPlayersArray(game) });

      console.log(`Player ${trimmedName} joined ${roomCode}`);
    });

    // PLAYER: Submit answer
    socket.on('player:answer', ({ roomCode, answerIndex }) => {
      const game = games.get(roomCode);
      if (!game) return;
      if (game.status !== 'question') return;

      const player = game.players.get(socket.id);
      if (!player) return;
      if (player.answered) return; // already answered

      player.answered = true;
      game.answerCount++;
      game.answerVotes[answerIndex] = (game.answerVotes[answerIndex] || 0) + 1;

      const question = game.quiz.questions[game.currentQuestion];
      const isCorrect = answerIndex === question.correctIndex;
      const elapsed = (Date.now() - game.questionStartTime) / 1000;
      const remaining = Math.max(0, game.timeLimit - elapsed);

      let pointsEarned = 0;
      if (isCorrect) {
        pointsEarned = Math.round(1000 * (remaining / game.timeLimit));
        player.streak = (player.streak || 0) + 1;
        if (player.streak >= 3) {
          pointsEarned += (player.streak - 2) * 100;
        }
        player.score += pointsEarned;
      } else {
        player.streak = 0;
      }

      player.lastAnswerCorrect = isCorrect;
      player.lastPointsEarned = pointsEarned;

      socket.emit('player:answerResult', {
        isCorrect,
        pointsEarned,
        totalScore: player.score,
        streak: player.streak,
      });

      io.to(`${roomCode}:host`).emit('game:answerCount', {
        count: game.answerCount,
        total: game.players.size,
      });

      // Auto-reveal if all players answered
      if (game.answerCount >= game.players.size) {
        if (game.questionTimer) {
          clearTimeout(game.questionTimer);
          game.questionTimer = null;
        }
        revealAnswer(io, game, roomCode, 'all_answered');
      }
    });

    // Handle disconnects
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);

      for (const [roomCode, game] of games.entries()) {
        if (game.hostSocketId === socket.id) {
          // Host disconnected - notify players and clean up
          io.to(roomCode).emit('error', { message: 'Hosten koblet fra. Spillet er avsluttet.' });
          if (game.questionTimer) clearTimeout(game.questionTimer);
          games.delete(roomCode);
          console.log(`Game ${roomCode} ended (host disconnect)`);
          break;
        }

        if (game.players.has(socket.id)) {
          const player = game.players.get(socket.id);
          game.players.delete(socket.id);
          io.to(`${roomCode}:host`).emit('game:playerJoined', { players: getPlayersArray(game) });
          console.log(`Player ${player.name} left ${roomCode}`);
          break;
        }
      }
    });
  });
}

function sendQuestion(io, game, roomCode) {
  const question = game.quiz.questions[game.currentQuestion];
  game.status = 'question';
  game.answerCount = 0;
  game.answerVotes = new Array(question.options.length).fill(0);
  game.questionStartTime = Date.now();

  // Reset answered state for all players
  for (const player of game.players.values()) {
    player.answered = false;
    player.lastAnswerCorrect = false;
    player.lastPointsEarned = 0;
  }

  // Host gets full question
  io.to(`${roomCode}:host`).emit('game:question', {
    question: question.question,
    options: question.options,
    category: question.category,
    timeLimit: game.timeLimit,
    questionNumber: game.currentQuestion + 1,
    totalQuestions: game.quiz.questions.length,
  });

  // Players get question text + timer info
  io.to(`${roomCode}:players`).emit('game:question:player', {
    question: question.question,
    options: question.options,
    timeLimit: game.timeLimit,
    questionNumber: game.currentQuestion + 1,
    totalQuestions: game.quiz.questions.length,
  });

  // Auto-reveal after timeLimit
  game.questionTimer = setTimeout(() => {
    revealAnswer(io, game, roomCode, 'timeout');
  }, game.timeLimit * 1000);
}

function revealAnswer(io, game, roomCode, reason = 'timeout') {
  if (game.status !== 'question') return;
  game.status = 'answer';

  const question = game.quiz.questions[game.currentQuestion];
  const sorted = getSortedPlayers(game);

  io.to(roomCode).emit('game:answerReveal', {
    correctIndex: question.correctIndex,
    options: question.options,
    explanation: question.explanation,
    scores: sorted,
    reason,
    answerVotes: game.answerVotes || new Array(question.options.length).fill(0),
  });

  // After 3 seconds show scoreboard — host must then manually click "Neste spørsmål"
  game.questionTimer = setTimeout(() => {
    io.to(roomCode).emit('game:scoreboard', { players: sorted });
  }, 3000);
}

function endGame(io, game, roomCode) {
  game.status = 'finished';
  if (game.questionTimer) {
    clearTimeout(game.questionTimer);
    game.questionTimer = null;
  }
  const finalScores = getSortedPlayers(game);
  io.to(roomCode).emit('game:finished', { finalScores });
  console.log(`Game ${roomCode} finished`);
}
