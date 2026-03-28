import { useState, useEffect, useRef } from 'react';
import { socket } from './socket';
import { sounds, startBackgroundMusic, stopBackgroundMusic, toggleMute, isMuted, initAudio } from './soundManager';
import QuizSetup from './components/host/QuizSetup';
import Lobby from './components/host/Lobby';
import GameView from './components/host/GameView';
import ResultsView from './components/host/ResultsView';
import JoinGame from './components/player/JoinGame';
import WaitingLobby from './components/player/WaitingLobby';
import AnswerButtons from './components/player/AnswerButtons';
import PlayerResults from './components/player/PlayerResults';

const VIEWS = {
  HOME: 'home',
  HOST_SETUP: 'host-setup',
  HOST_LOBBY: 'host-lobby',
  HOST_GAME: 'host-game',
  HOST_RESULTS: 'host-results',
  JOIN: 'join',
  PLAYER_LOBBY: 'player-lobby',
  PLAYER_GAME: 'player-game',
  PLAYER_RESULTS: 'player-results',
};

export default function App() {
  const [view, setView] = useState(VIEWS.HOME);
  const [gameData, setGameData] = useState({
    roomCode: null,
    qrUrl: null,
    players: [],
    quiz: null,
    currentQuestion: null,
    answerReveal: null,
    finalScores: null,
    playerName: null,
    playerAvatar: null,
    answerResult: null,
    answerCount: { count: 0, total: 0 },
    scoreboard: null,
  });
  const [socketError, setSocketError] = useState(null);
  const [muted, setMuted] = useState(isMuted());
  const [countdown, setCountdown] = useState(null);
  const countdownIntervalRef = useRef(null);

  // Check URL params for room code (QR code scan)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    if (room) {
      setGameData((d) => ({ ...d, prefillRoom: room.toUpperCase() }));
      setView(VIEWS.JOIN);
    }
  }, []);

  useEffect(() => {
    socket.on('connect', () => setSocketError(null));
    socket.on('connect_error', () => setSocketError('Kan ikke koble til server'));

    socket.on('game:created', ({ roomCode, qrUrl }) => {
      setGameData((d) => ({ ...d, roomCode, qrUrl }));
      setView(VIEWS.HOST_LOBBY);
    });

    socket.on('game:playerJoined', ({ players }) => {
      setGameData((d) => ({ ...d, players }));
    });

    socket.on('game:started', () => {
      stopBackgroundMusic();
      setView((v) => {
        if (v === VIEWS.HOST_LOBBY) return VIEWS.HOST_GAME;
        if (v === VIEWS.PLAYER_LOBBY) return VIEWS.PLAYER_GAME;
        return v;
      });
    });

    socket.on('game:countdown', ({ seconds }) => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      setCountdown(seconds);
      sounds.countdownBeep();
      let count = seconds - 1;
      countdownIntervalRef.current = setInterval(() => {
        if (count <= 0) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
          setCountdown(null);
          sounds.countdownGo();
        } else {
          sounds.countdownBeep();
          setCountdown(count);
          count--;
        }
      }, 1000);
    });

    socket.on('game:question', (data) => {
      sounds.questionStart();
      setGameData((d) => ({
        ...d,
        currentQuestion: data,
        answerReveal: null,
        answerCount: { count: 0, total: d.players.length },
      }));
    });

    socket.on('game:question:player', (data) => {
      setGameData((d) => ({
        ...d,
        currentQuestion: data,
        answerReveal: null,
        answerResult: null,
      }));
    });

    socket.on('game:answerCount', ({ count, total }) => {
      setGameData((d) => ({ ...d, answerCount: { count, total } }));
    });

    socket.on('game:answerReveal', (data) => {
      if (data.reason === 'all_answered') sounds.allAnswered();
      else sounds.timeUp();
      setGameData((d) => ({ ...d, answerReveal: data }));
    });

    socket.on('game:scoreboard', ({ players }) => {
      sounds.scoreboard();
      setGameData((d) => ({ ...d, scoreboard: players }));
    });

    socket.on('game:finished', ({ finalScores }) => {
      sounds.gameEnd();
      setGameData((d) => ({ ...d, finalScores }));
      setView((v) => {
        if (v === VIEWS.HOST_GAME) return VIEWS.HOST_RESULTS;
        if (v === VIEWS.PLAYER_GAME) return VIEWS.PLAYER_RESULTS;
        return v;
      });
    });

    socket.on('game:joined', ({ name, roomCode, avatar }) => {
      setGameData((d) => ({ ...d, playerName: name, playerAvatar: avatar, roomCode }));
      setView(VIEWS.PLAYER_LOBBY);
    });

    socket.on('player:answerResult', (result) => {
      setGameData((d) => ({ ...d, answerResult: result }));
    });

    socket.on('error', ({ message }) => {
      setSocketError(message);
      setTimeout(() => setSocketError(null), 4000);
    });

    return () => {
      socket.off('connect');
      socket.off('connect_error');
      socket.off('game:created');
      socket.off('game:playerJoined');
      socket.off('game:started');
      socket.off('game:countdown');
      socket.off('game:question');
      socket.off('game:question:player');
      socket.off('game:answerCount');
      socket.off('game:answerReveal');
      socket.off('game:scoreboard');
      socket.off('game:finished');
      socket.off('game:joined');
      socket.off('player:answerResult');
      socket.off('error');
    };
  }, []);

  const resetGame = () => {
    setGameData({
      roomCode: null,
      qrUrl: null,
      players: [],
      quiz: null,
      currentQuestion: null,
      answerReveal: null,
      finalScores: null,
      playerName: null,
      answerResult: null,
      answerCount: { count: 0, total: 0 },
      scoreboard: null,
    });
    setView(VIEWS.HOME);
  };

  const handleToggleMute = () => {
    setMuted(toggleMute());
  };

  const showMuteButton = [
    VIEWS.HOST_LOBBY, VIEWS.HOST_GAME, VIEWS.HOST_RESULTS,
    VIEWS.PLAYER_LOBBY, VIEWS.PLAYER_GAME, VIEWS.PLAYER_RESULTS,
  ].includes(view);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Mute button */}
      {showMuteButton && (
        <button
          onClick={handleToggleMute}
          className="fixed bottom-4 right-4 z-50 w-10 h-10 rounded-full bg-gray-800/80 border border-white/10 hover:bg-gray-700 transition-colors flex items-center justify-center text-lg"
          title={muted ? 'Skru på lyd' : 'Skru av lyd'}
        >
          {muted ? '🔇' : '🔊'}
        </button>
      )}

      {/* Global error toast */}
      {socketError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-3 rounded-xl shadow-2xl font-semibold text-sm pop-in">
          {socketError}
        </div>
      )}

      {view === VIEWS.HOME && <HomeScreen onHost={() => setView(VIEWS.HOST_SETUP)} onJoin={() => setView(VIEWS.JOIN)} />}
      {view === VIEWS.HOST_SETUP && (
        <QuizSetup
          onBack={() => setView(VIEWS.HOME)}
          onCreated={(quiz) => {
            setGameData((d) => ({ ...d, quiz }));
            socket.emit('host:create', { quiz });
          }}
        />
      )}
      {view === VIEWS.HOST_LOBBY && (
        <Lobby
          roomCode={gameData.roomCode}
          qrUrl={gameData.qrUrl}
          players={gameData.players}
          onStart={() => socket.emit('host:start', { roomCode: gameData.roomCode })}
          onMounted={() => startBackgroundMusic()}
        />
      )}
      {view === VIEWS.HOST_GAME && (
        <GameView
          roomCode={gameData.roomCode}
          currentQuestion={gameData.currentQuestion}
          answerReveal={gameData.answerReveal}
          answerCount={gameData.answerCount}
          players={gameData.players}
          scoreboard={gameData.scoreboard}
          countdown={countdown}
          onNext={() => socket.emit('host:next', { roomCode: gameData.roomCode })}
        />
      )}
      {view === VIEWS.HOST_RESULTS && (
        <ResultsView
          finalScores={gameData.finalScores}
          onPlayAgain={() => {
            socket.emit('host:create', { quiz: gameData.quiz });
          }}
          onNewQuiz={resetGame}
        />
      )}
      {view === VIEWS.JOIN && (
        <JoinGame
          prefillRoom={gameData.prefillRoom}
          onBack={() => setView(VIEWS.HOME)}
        />
      )}
      {view === VIEWS.PLAYER_LOBBY && (
        <WaitingLobby playerName={gameData.playerName} playerAvatar={gameData.playerAvatar} roomCode={gameData.roomCode} />
      )}
      {view === VIEWS.PLAYER_GAME && (
        <AnswerButtons
          roomCode={gameData.roomCode}
          currentQuestion={gameData.currentQuestion}
          answerReveal={gameData.answerReveal}
          answerResult={gameData.answerResult}
          playerName={gameData.playerName}
          countdown={countdown}
        />
      )}
      {view === VIEWS.PLAYER_RESULTS && (
        <PlayerResults
          finalScores={gameData.finalScores}
          playerName={gameData.playerName}
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
}

function HomeScreen({ onHost, onJoin }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 relative overflow-hidden">
      {/* Background: grid + glows */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Grid */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
        {/* Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-purple-700/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-indigo-700/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-violet-700/15 rounded-full blur-3xl" />
      </div>

      {/* Answer color accents — top corners */}
      <div className="absolute top-8 left-8 w-3 h-3 rounded-full bg-red-500/60" />
      <div className="absolute top-8 right-8 w-3 h-3 rounded-full bg-blue-500/60" />
      <div className="absolute top-16 left-16 w-2 h-2 rounded-full bg-yellow-500/40" />
      <div className="absolute top-16 right-16 w-2 h-2 rounded-full bg-green-500/40" />

      <div className="relative z-10 text-center px-4">
        {/* Logo mark */}
        <div className="fade-in mb-8">
          <div className="inline-grid grid-cols-2 gap-1.5 mb-6">
            <div className="w-5 h-5 rounded-md bg-red-500" />
            <div className="w-5 h-5 rounded-md bg-blue-500" />
            <div className="w-5 h-5 rounded-md bg-green-500" />
            <div className="w-5 h-5 rounded-md bg-yellow-400" />
          </div>
          <h1 className="text-6xl md:text-8xl font-black tracking-tight text-white">
            Quiz<span className="bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">ter</span>
          </h1>
        </div>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-12 fade-in" style={{ animationDelay: '0.15s' }}>
          <button
            onClick={() => { initAudio(); onHost(); }}
            className="px-12 py-4 bg-purple-600 hover:bg-purple-500 text-white text-lg font-semibold rounded-xl shadow-lg shadow-purple-900/40 transition-colors duration-150"
          >
            Host Quiz
          </button>
          <button
            onClick={() => { initAudio(); onJoin(); }}
            className="px-12 py-4 bg-white/8 hover:bg-white/12 border border-white/15 hover:border-white/25 text-white text-lg font-semibold rounded-xl transition-colors duration-150"
          >
            Bli med
          </button>
        </div>
      </div>
    </div>
  );
}
