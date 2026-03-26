import { useState, useEffect, useRef } from 'react';
import { socket } from '../../socket';
import { sounds } from '../../soundManager';

const BUTTONS = [
  { index: 0, label: 'A', bg: 'bg-rose-600',   activeBg: 'bg-rose-700',   shadow: 'shadow-rose-900/60' },
  { index: 1, label: 'B', bg: 'bg-violet-600', activeBg: 'bg-violet-700', shadow: 'shadow-violet-900/60' },
  { index: 2, label: 'C', bg: 'bg-teal-600',   activeBg: 'bg-teal-700',   shadow: 'shadow-teal-900/60' },
  { index: 3, label: 'D', bg: 'bg-amber-500',  activeBg: 'bg-amber-600',  shadow: 'shadow-amber-900/60' },
];

export default function AnswerButtons({ roomCode, currentQuestion, answerReveal, answerResult, playerName }) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    if (currentQuestion) {
      setSelectedIndex(null);
      setAnswered(false);
      setTimeLeft(currentQuestion.timeLimit);

      const start = Date.now();
      const interval = setInterval(() => {
        const elapsed = (Date.now() - start) / 1000;
        const remaining = Math.max(0, currentQuestion.timeLimit - elapsed);
        setTimeLeft(remaining);
        if (remaining <= 0) clearInterval(interval);
      }, 100);

      return () => clearInterval(interval);
    }
  }, [currentQuestion?.questionNumber]);

  const revealSoundPlayed = useRef(false);
  useEffect(() => {
    if (answerReveal && !revealSoundPlayed.current) {
      revealSoundPlayed.current = true;
      if (selectedIndex !== null) {
        selectedIndex === answerReveal.correctIndex ? sounds.correct() : sounds.wrong();
      }
    }
    if (!answerReveal) revealSoundPlayed.current = false;
  }, [answerReveal]);

  const handleAnswer = (index) => {
    if (answered || answerReveal) return;
    setSelectedIndex(index);
    setAnswered(true);
    sounds.answerSubmit();
    socket.emit('player:answer', { roomCode, answerIndex: index });
  };

  const progress = currentQuestion ? (timeLeft / currentQuestion.timeLimit) : 1;
  let barColor = 'bg-emerald-500';
  if (progress < 0.5) barColor = 'bg-amber-500';
  if (progress < 0.25) barColor = 'bg-rose-500';

  // Finn spillerens plassering fra answerReveal hvis tilgjengelig
  const playerRank = answerReveal?.scores
    ? answerReveal.scores.findIndex(p => p.name === playerName) + 1
    : null;

  return (
    <div className="h-screen bg-gray-950 flex flex-col select-none overflow-hidden">
      {/* Timer-linje */}
      <div className="h-1.5 bg-gray-800 flex-shrink-0">
        <div
          className={`h-full ${barColor} transition-all duration-100`}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* Spørsmålsinfo */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-900 flex-shrink-0">
        <span className="text-gray-400 text-sm font-medium">
          Spørsmål {currentQuestion?.questionNumber || '?'} / {currentQuestion?.totalQuestions || '?'}
        </span>
        <span className="text-white font-black text-lg tabular-nums">
          {Math.ceil(timeLeft || 0)}s
        </span>
      </div>

      {/* Svarknapper – 2×2 fullskjerm */}
      <div className="flex-1 grid grid-cols-2 gap-2 p-2">
        {BUTTONS.map((btn) => {
          const isSelected = selectedIndex === btn.index;
          const isCorrect = answerReveal && btn.index === answerReveal.correctIndex;
          const isWrong = answerReveal && isSelected && btn.index !== answerReveal.correctIndex;

          let btnClass = btn.bg;
          if (answerReveal) {
            btnClass = isCorrect
              ? 'bg-emerald-500'
              : isSelected
              ? 'bg-gray-700'
              : 'bg-gray-800 opacity-30';
          } else if (isSelected) {
            btnClass = btn.activeBg;
          }

          return (
            <button
              key={btn.index}
              onClick={() => handleAnswer(btn.index)}
              disabled={answered || !!answerReveal}
              className={`relative rounded-2xl flex flex-col items-center justify-center gap-3 transition-all duration-150 shadow-2xl ${btn.shadow} ${btnClass} ${
                !answered && !answerReveal ? 'active:scale-95' : ''
              }`}
            >
              {/* Bokstav i sirkel */}
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-black/25 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-3xl md:text-4xl font-black leading-none">
                  {btn.label}
                </span>
              </div>

              {isCorrect && (
                <span className="absolute top-3 right-3 text-2xl">✓</span>
              )}
              {isWrong && (
                <span className="absolute top-3 right-3 text-2xl opacity-60">✗</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Venter-overlay */}
      {answered && !answerReveal && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-gray-900/90 border border-white/20 rounded-3xl px-10 py-6 text-center pop-in shadow-2xl">
            <span className="text-5xl mb-2 block">✅</span>
            <p className="text-white text-xl font-black">Svar registrert!</p>
            <p className="text-gray-400 text-sm mt-1">Venter på resultatet...</p>
          </div>
        </div>
      )}

      {/* Resultat-overlay etter avsløring */}
      {answerReveal && answerResult && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={`border rounded-3xl px-10 py-6 text-center pop-in shadow-2xl ${
            answerResult.isCorrect
              ? 'bg-emerald-900/90 border-emerald-500/50'
              : 'bg-red-900/90 border-red-500/50'
          }`}>
            <span className="text-5xl mb-3 block">{answerResult.isCorrect ? '🎉' : '😬'}</span>
            <p className="text-white text-2xl font-black">
              {answerResult.isCorrect ? 'Riktig!' : 'Feil!'}
            </p>
            {answerResult.isCorrect && (
              <p className="text-yellow-300 text-lg font-bold mt-1">
                +{answerResult.pointsEarned.toLocaleString()} poeng
              </p>
            )}
            {answerResult.streak >= 3 && (
              <p className="text-orange-400 text-sm mt-1">🔥 {answerResult.streak} på rad!</p>
            )}
            <p className="text-gray-300 text-sm mt-2">
              Totalt: <span className="font-bold text-white">{answerResult.totalScore.toLocaleString()}</span>
            </p>
            {playerRank && (
              <p className="text-purple-300 text-sm mt-1">
                Plass <span className="font-black text-white">#{playerRank}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
