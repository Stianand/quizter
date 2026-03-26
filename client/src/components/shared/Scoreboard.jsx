import { useEffect, useState } from 'react';

const ROW_HEIGHT = 60; // px per rad inkl. gap

export default function Scoreboard({ players, prevPlayers, title = 'Poengtavle', maxShow = 10 }) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    setAnimated(false);
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimated(true))
    );
    return () => cancelAnimationFrame(id);
  }, []);

  const sorted = [...(players || [])].sort((a, b) => b.score - a.score).slice(0, maxShow);

  const prevRankMap = {};
  if (prevPlayers) {
    [...prevPlayers].sort((a, b) => b.score - a.score).forEach((p, i) => {
      prevRankMap[p.socketId || p.name] = { rank: i, score: p.score };
    });
  }

  const rankEmoji = ['🥇', '🥈', '🥉'];
  const rankBg = [
    'bg-yellow-500/20 border-yellow-500/40',
    'bg-gray-400/10 border-gray-400/20',
    'bg-amber-700/15 border-amber-600/25',
  ];
  const rankColor = ['text-yellow-400', 'text-gray-300', 'text-amber-400'];

  return (
    <div className="w-full max-w-xl mx-auto">
      {title && <h2 className="text-2xl font-black text-white text-center mb-6">{title}</h2>}
      <div className="space-y-2">
        {sorted.map((player, index) => {
          const id = player.socketId || player.name;
          const prev = prevRankMap[id];
          const rankChange = prev !== undefined ? prev.rank - index : null;
          const pointsGained = prev ? player.score - prev.score : null;

          // FLIP-animasjon: start fra forrige visuell posisjon, glid til ny
          const capped = rankChange !== null ? Math.max(-6, Math.min(6, rankChange)) : 0;
          const startY = capped * ROW_HEIGHT;

          return (
            <div
              key={id}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${
                index < 3 ? rankBg[index] : 'bg-white/5 border-white/10'
              }`}
              style={{
                transform: animated ? 'translateY(0px)' : `translateY(${startY}px)`,
                opacity: animated ? 1 : (prev !== undefined ? 0.4 : 0),
                transition: animated
                  ? `transform 0.55s cubic-bezier(0.34,1.25,0.64,1) ${index * 0.04}s, opacity 0.35s ease ${index * 0.04}s`
                  : 'none',
              }}
            >
              {/* Plass */}
              <span className={`font-black w-7 text-center flex-shrink-0 ${
                index < 3 ? `text-xl ${rankColor[index]}` : 'text-base text-gray-500'
              }`}>
                {index < 3 ? rankEmoji[index] : index + 1}
              </span>

              {/* Avatar */}
              {player.avatar && (
                <span className="text-xl flex-shrink-0">{player.avatar}</span>
              )}

              {/* Navn */}
              <span className="flex-1 font-bold text-white truncate min-w-0">{player.name}</span>

              {/* Streak */}
              {player.streak >= 3 && (
                <span className="text-orange-400 text-xs font-bold">🔥{player.streak}</span>
              )}

              {/* Poeng vunnet denne runden */}
              {pointsGained !== null && pointsGained > 0 && (
                <span className="text-emerald-400 text-sm font-bold tabular-nums">
                  +{pointsGained.toLocaleString()}
                </span>
              )}

              {/* Rangendring */}
              {rankChange !== null && rankChange !== 0 && (
                <span className={`text-xs font-black ${rankChange > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {rankChange > 0 ? '↑' : '↓'}{Math.abs(rankChange)}
                </span>
              )}

              {/* Totalscore */}
              <span className={`font-black text-base tabular-nums min-w-[56px] text-right ${
                index < 3 ? rankColor[index] : 'text-white'
              }`}>
                {player.score.toLocaleString()}
              </span>
            </div>
          );
        })}

        {sorted.length === 0 && (
          <div className="text-center text-gray-500 py-8">Ingen spillere ennå</div>
        )}
      </div>
    </div>
  );
}
