import { useState, useEffect, useRef } from 'react';
import Timer from '../shared/Timer';
import Scoreboard from '../shared/Scoreboard';

const OPTION_STYLES = [
  { label: 'A', bg: 'bg-rose-600', border: 'border-rose-500' },
  { label: 'B', bg: 'bg-violet-600', border: 'border-violet-500' },
  { label: 'C', bg: 'bg-teal-600', border: 'border-teal-500' },
  { label: 'D', bg: 'bg-amber-500', border: 'border-amber-400' },
];

export default function GameView({ roomCode, currentQuestion, answerReveal, answerCount, players, scoreboard, onNext }) {
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [scoreboardData, setScoreboardData] = useState({ current: null, prev: null, key: 0 });
  const prevScoreboardRef = useRef(null);

  useEffect(() => {
    if (scoreboard) {
      setScoreboardData({
        current: scoreboard,
        prev: prevScoreboardRef.current,
        key: Date.now(),
      });
      prevScoreboardRef.current = scoreboard;
      setShowScoreboard(true);
      const t = setTimeout(() => setShowScoreboard(false), 4000);
      return () => clearTimeout(t);
    }
  }, [scoreboard]);

  useEffect(() => {
    if (currentQuestion) setShowScoreboard(false);
  }, [currentQuestion]);

  if (showScoreboard && scoreboardData.current) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-xl">
          <Scoreboard
            key={scoreboardData.key}
            players={scoreboardData.current}
            prevPlayers={scoreboardData.prev}
            title="Stilling"
          />
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="text-white text-xl">Starter spillet...</div>
      </div>
    );
  }

  const isReveal = !!answerReveal;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex flex-col">
      {/* Topplinje */}
      <div className="flex items-center justify-between px-6 py-4 bg-black/30 border-b border-white/10">
        <div>
          <span className="text-purple-300 text-sm font-semibold uppercase tracking-wider">
            {currentQuestion.category || 'Quiz'}
          </span>
          <h2 className="text-white font-bold">
            Spørsmål {currentQuestion.questionNumber} / {currentQuestion.totalQuestions}
          </h2>
        </div>
        {!isReveal && (
          <div className="flex items-center gap-3">
            <span className="text-gray-400 text-sm">
              {answerCount.count}/{answerCount.total} svart
            </span>
            <Timer
              key={currentQuestion.questionNumber}
              timeLimit={currentQuestion.timeLimit}
              running={!isReveal}
              size={72}
            />
          </div>
        )}
        {isReveal && (
          <div className="text-gray-400 text-sm">
            {answerCount.count}/{answerCount.total} svarte
          </div>
        )}
      </div>

      {/* Spørsmål */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex items-center justify-center px-8 py-6">
          <h1 className="text-3xl md:text-5xl font-black text-white text-center leading-tight max-w-4xl fade-in">
            {currentQuestion.question}
          </h1>
        </div>

        {/* Svaralternativer */}
        <div className="grid grid-cols-2 gap-3 px-4 pb-4 md:gap-4 md:px-6 md:pb-6">
          {(currentQuestion.options || []).map((option, index) => {
            const style = OPTION_STYLES[index];
            const isCorrect = isReveal && index === answerReveal.correctIndex;
            const isWrong = isReveal && index !== answerReveal.correctIndex;

            return (
              <div
                key={index}
                className={`relative rounded-2xl p-4 md:p-5 flex items-center gap-4 transition-all duration-300 ${
                  isReveal
                    ? isCorrect
                      ? 'bg-emerald-600 ring-2 ring-emerald-400 ring-offset-1 ring-offset-transparent'
                      : 'bg-gray-800/50 opacity-50'
                    : style.bg
                }`}
              >
                {/* Bokstav-badge */}
                <span className="w-9 h-9 rounded-full bg-black/30 flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                  {style.label}
                </span>
                <span className="text-white font-bold text-base md:text-xl flex-1 leading-tight">
                  {option}
                </span>
                {isCorrect && <span className="text-xl ml-auto">✓</span>}
                {isWrong && <span className="text-lg ml-auto opacity-40">✗</span>}
              </div>
            );
          })}
        </div>

        {/* Avsløring info */}
        {isReveal && (
          <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-3 fade-in">
            {answerReveal.explanation && (
              <div className="bg-white/10 border border-white/20 rounded-2xl px-5 py-4 text-gray-200 text-sm md:text-base text-center">
                💡 {answerReveal.explanation}
              </div>
            )}
            <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl px-5 py-3">
              <div className="text-gray-400 text-sm">
                Neste spørsmål om 5 sekunder...
              </div>
              <button
                onClick={onNext}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-colors text-sm"
              >
                Neste →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
