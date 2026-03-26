import { useEffect, useState } from 'react';

export default function ResultsView({ finalScores, onPlayAgain, onNewQuiz }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const sorted = [...(finalScores || [])].sort((a, b) => b.score - a.score);
  const top3 = sorted.slice(0, 3);
  const rest = sorted.slice(3);

  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const podiumHeights = ['h-32', 'h-44', 'h-24'];
  const podiumPositions = [2, 1, 3]; // rank numbers for [1]=0, [0]=1, [2]=2

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      {/* Confetti particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-3 h-3 rounded-sm"
            style={{
              left: `${Math.random() * 100}%`,
              background: ['#a855f7', '#ec4899', '#3b82f6', '#22c55e', '#eab308', '#ef4444'][i % 6],
              animation: `drift ${3 + Math.random() * 4}s ${Math.random() * 3}s linear infinite`,
              opacity: 0,
            }}
          />
        ))}
      </div>

      <div className={`w-full max-w-2xl transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <h1 className="text-4xl md:text-6xl font-black text-white text-center mb-2 text-shadow">
          🏆 Spillet er over!
        </h1>
        <p className="text-gray-400 text-center mb-10 text-lg">Her er resultatene</p>

        {/* Podium */}
        {top3.length > 0 && (
          <div className="flex items-end justify-center gap-2 mb-10 px-4">
            {podiumOrder.map((player, i) => {
              if (!player) return <div key={i} className="w-1/3" />;
              const rank = podiumPositions[i];
              const heightClass = podiumHeights[i];
              const bgClass = rank === 1
                ? 'bg-gradient-to-t from-yellow-600 to-yellow-500'
                : rank === 2
                ? 'bg-gradient-to-t from-gray-500 to-gray-400'
                : 'bg-gradient-to-t from-amber-700 to-amber-600';
              const emoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';

              return (
                <div key={player.name} className="flex flex-col items-center w-1/3">
                  <div className="text-3xl mb-1 float">{emoji}</div>
                  <div className="text-white font-bold text-sm text-center truncate max-w-full px-1 mb-2">
                    {player.name}
                  </div>
                  <div className="text-yellow-300 font-black text-sm mb-2">
                    {player.score.toLocaleString()} pts
                  </div>
                  <div className={`w-full ${heightClass} ${bgClass} rounded-t-xl flex items-end justify-center pb-2`}>
                    <span className="text-white font-black text-2xl">{rank}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Rest of leaderboard */}
        {rest.length > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-8 space-y-2">
            {rest.map((player, i) => (
              <div key={player.name} className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5">
                <span className="text-gray-500 font-bold w-6 text-center">{i + 4}</span>
                <span className="flex-1 text-white font-semibold truncate">{player.name}</span>
                <span className="text-gray-300 font-bold tabular-nums">{player.score.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onPlayAgain}
            className="px-10 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-lg font-bold rounded-2xl shadow-xl transition-all hover:scale-105"
          >
            🔄 Spill igjen
          </button>
          <button
            onClick={onNewQuiz}
            className="px-10 py-4 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-lg font-bold rounded-2xl transition-all hover:scale-105"
          >
            🏠 Ny quiz
          </button>
        </div>
      </div>
    </div>
  );
}
