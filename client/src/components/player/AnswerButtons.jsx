import { useState, useEffect, useRef } from 'react';
import { socket } from '../../socket';
import { sounds } from '../../soundManager';

const BUTTONS = [
  { index: 0, label: 'A', bg: 'bg-rose-600',   activeBg: 'bg-rose-700',   shadow: 'shadow-rose-900/60' },
  { index: 1, label: 'B', bg: 'bg-violet-600', activeBg: 'bg-violet-700', shadow: 'shadow-violet-900/60' },
  { index: 2, label: 'C', bg: 'bg-teal-600',   activeBg: 'bg-teal-700',   shadow: 'shadow-teal-900/60' },
  { index: 3, label: 'D', bg: 'bg-amber-500',  activeBg: 'bg-amber-600',  shadow: 'shadow-amber-900/60' },
];

export default function AnswerButtons({ roomCode, currentQuestion, answerReveal, answerResult, playerName, countdown }) {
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

  const playerRank = answerReveal?.scores
    ? answerReveal.scores.findIndex(p => p.name === playerName) + 1
    : null;

  const totalVotes = answerReveal?.answerVotes?.reduce((s, v) => s + v, 0) || 0;

  // Countdown / waiting screen before first question
  if (!currentQuestion) {
    return (
      <div className="h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex flex-col items-center justify-center select-none">
        {countdown ? (
          <>
            <div
              key={countdown}
              className="text-[8rem] font-black text-white leading-none pop-in"
              style={{ textShadow: '0 0 50px rgba(168,85,247,0.6)' }}
            >
              {countdown}
            </div>
            <p className="text-purple-300 text-xl font-bold mt-4">Gjør deg klar!</p>
          </>
        ) : (
          <p className="text-white text-xl font-bold">Starter spillet...</p>
        )}
      </div>
    );
  }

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

      {/* Spørsmålstekst */}
      {currentQuestion?.question && (
        <div className="px-4 py-3 bg-gray-900/60 border-b border-white/5 flex-shrink-0">
          <p className="text-white font-bold text-sm md:text-base text-center leading-snug">
            {currentQuestion.question}
          </p>
        </div>
      )}

      {/* Svarknapper – 2×2 */}
      <div className="flex-1 grid grid-cols-2 gap-2 p-2">
        {BUTTONS.map((btn) => {
          const isSelected = selectedIndex === btn.index;
          const isCorrect = answerReveal && btn.index === answerReveal.correctIndex;
          const isWrong = answerReveal && isSelected && btn.index !== answerReveal.correctIndex;
          const voteCount = answerReveal?.answerVotes ? answerReveal.answerVotes[btn.index] : null;
          const votePct = totalVotes > 0 && voteCount !== null ? Math.round((voteCount / totalVotes) * 100) : 0;

          let btnClass = btn.bg;
          if (answerReveal) {
            btnClass = isCorrect
              ? 'bg-emerald-500'
              : isSelected
              ? 'bg-gray-700'
              : 'bg-gray-800 opacity-40';
          } else if (isSelected) {
            btnClass = btn.activeBg;
          }

          return (
            <button
              key={btn.index}
              onClick={() => handleAnswer(btn.index)}
              disabled={answered || !!answerReveal}
              className={`relative rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-150 shadow-2xl ${btn.shadow} ${btnClass} overflow-hidden ${
                !answered && !answerReveal ? 'active:scale-95' : ''
              }`}
            >
              {/* Vote bar */}
              {answerReveal && voteCount !== null && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-white/15 transition-all duration-500"
                  style={{ height: `${votePct}%` }}
                />
              )}

              {/* Bokstav i sirkel */}
              <div className="relative w-14 h-14 md:w-18 md:h-18 rounded-full bg-black/25 flex items-center justify-center flex-shrink-0">
                <span className="text-white text-2xl md:text-3xl font-black leading-none">
                  {btn.label}
                </span>
              </div>

              {/* Vote count */}
              {answerReveal && voteCount !== null && (
                <div className="relative flex flex-col items-center pop-in">
                  <span className="text-white font-black text-xl tabular-nums">{voteCount}</span>
                  <span className="text-white/70 text-xs">{votePct}%</span>
                </div>
              )}

              {isCorrect && (
                <span className="absolute top-2 right-2 text-xl">✓</span>
              )}
              {isWrong && (
                <span className="absolute top-2 right-2 text-xl opacity-60">✗</span>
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
        <div className="absolute inset-0 flex items-end justify-center pointer-events-none pb-6">
          <div className={`border rounded-3xl px-8 py-5 text-center pop-in shadow-2xl ${
            answerResult.isCorrect
              ? 'bg-emerald-900/95 border-emerald-500/50'
              : 'bg-red-900/95 border-red-500/50'
          }`}>
            <span className="text-4xl mb-2 block">{answerResult.isCorrect ? '🎉' : '😬'}</span>
            <p className="text-white text-xl font-black">
              {answerResult.isCorrect ? 'Riktig!' : 'Feil!'}
            </p>
            {answerResult.isCorrect && (
              <p className="text-yellow-300 text-base font-bold mt-1">
                +{answerResult.pointsEarned.toLocaleString()} poeng
              </p>
            )}
            {answerResult.streak >= 3 && (
              <p className="text-orange-400 text-sm mt-1">🔥 {answerResult.streak} på rad!</p>
            )}
            <p className="text-gray-300 text-sm mt-1">
              Totalt: <span className="font-bold text-white">{answerResult.totalScore.toLocaleString()}</span>
            </p>
            {playerRank && (
              <p className="text-purple-300 text-sm mt-0.5">
                Plass <span className="font-black text-white">#{playerRank}</span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
