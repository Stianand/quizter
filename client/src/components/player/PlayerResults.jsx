export default function PlayerResults({ finalScores, playerName, onPlayAgain }) {
  const sorted = [...(finalScores || [])].sort((a, b) => b.score - a.score);
  const playerData = sorted.find((p) => p.name === playerName);
  const rank = sorted.findIndex((p) => p.name === playerName) + 1;

  const rankEmoji = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🎯';
  const rankText = rank === 1 ? 'Du vant!' : rank === 2 ? '2. plass!' : rank === 3 ? '3. plass!' : `${rank}. plass`;

  const rankColors = {
    1: 'from-yellow-600 to-yellow-500 border-yellow-400/50',
    2: 'from-gray-500 to-gray-400 border-gray-300/50',
    3: 'from-amber-700 to-amber-600 border-amber-500/50',
  };
  const cardGradient = rankColors[rank] || 'from-purple-900 to-indigo-900 border-purple-500/30';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        {/* Player result card */}
        <div className={`bg-gradient-to-br ${cardGradient} border rounded-3xl p-8 text-center mb-6 fade-in shadow-2xl`}>
          <div className="text-6xl mb-3 float">{rankEmoji}</div>
          <h2 className="text-3xl font-black text-white mb-1">{rankText}</h2>
          <p className="text-gray-300 text-lg mb-4">{playerName}</p>
          {playerData && (
            <>
              <div className="bg-black/20 rounded-2xl px-6 py-3 mb-3">
                <p className="text-gray-300 text-sm uppercase tracking-wider mb-1">Poengsum</p>
                <p className="text-white text-4xl font-black tabular-nums">
                  {playerData.score.toLocaleString()}
                </p>
              </div>
              {playerData.streak >= 3 && (
                <div className="text-orange-400 font-bold text-sm">
                  🔥 Beste streak: {playerData.streak} på rad!
                </div>
              )}
            </>
          )}
        </div>

        {/* Full leaderboard */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 fade-in" style={{ animationDelay: '0.2s' }}>
          <h3 className="text-gray-400 text-sm uppercase tracking-wider mb-3 text-center">Alle resultater</h3>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {sorted.map((p, i) => (
              <div
                key={p.name}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-colors ${
                  p.name === playerName ? 'bg-purple-600/30 border border-purple-500/40' : 'hover:bg-white/5'
                }`}
              >
                <span className="text-gray-500 font-bold w-5 text-sm text-center">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                </span>
                <span className={`flex-1 text-sm font-semibold truncate ${p.name === playerName ? 'text-purple-300' : 'text-white'}`}>
                  {p.name}
                  {p.name === playerName && ' (deg)'}
                </span>
                <span className="text-gray-300 font-bold text-sm tabular-nums">{p.score.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Play again */}
        <button
          onClick={onPlayAgain}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-lg rounded-2xl shadow-xl transition-all hover:scale-[1.02] fade-in"
          style={{ animationDelay: '0.3s' }}
        >
          🎮 Spill igjen
        </button>
      </div>
    </div>
  );
}
