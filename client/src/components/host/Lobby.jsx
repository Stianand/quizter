const AVATAR_COLORS = [
  'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
  'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-orange-500',
  'bg-teal-500', 'bg-cyan-500',
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

import { useEffect } from 'react';

export default function Lobby({ roomCode, qrUrl, players, onStart, onMounted }) {
  const joinUrl = `${window.location.origin}?room=${roomCode}`;

  useEffect(() => {
    onMounted?.();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8 fade-in">
          <p className="text-purple-300 font-semibold uppercase tracking-widest text-sm mb-2">Room Code</p>
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/20 rounded-3xl px-8 py-4 glow-pulse">
            <span className="text-7xl md:text-9xl font-black tracking-[0.2em] bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              {roomCode}
            </span>
          </div>
          <p className="text-gray-400 mt-3 text-sm">
            Gå til <span className="text-purple-300 font-mono font-semibold">localhost:5173</span> og skriv inn koden
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* QR Code */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col items-center fade-in" style={{ animationDelay: '0.1s' }}>
            <p className="text-gray-300 font-semibold mb-4 text-sm uppercase tracking-wider">Skann for å bli med</p>
            {qrUrl ? (
              <img src={qrUrl} alt="QR Code" className="w-48 h-48 rounded-xl bg-white p-2" />
            ) : (
              <div className="w-48 h-48 bg-white/10 rounded-xl animate-pulse" />
            )}
            <p className="text-gray-500 text-xs mt-3 font-mono truncate max-w-full">{joinUrl}</p>
          </div>

          {/* Players */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-gray-300 font-semibold text-sm uppercase tracking-wider">Spillere</p>
              <span className="bg-purple-600/30 text-purple-300 text-xs font-bold px-3 py-1 rounded-full">
                {players.length} påmeldt
              </span>
            </div>

            <div className="min-h-32 max-h-64 overflow-y-auto space-y-2">
              {players.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 text-gray-600">
                  <div className="flex gap-2 mb-2">
                    <span className="dot-1 w-3 h-3 bg-gray-600 rounded-full inline-block" />
                    <span className="dot-2 w-3 h-3 bg-gray-600 rounded-full inline-block" />
                    <span className="dot-3 w-3 h-3 bg-gray-600 rounded-full inline-block" />
                  </div>
                  <p className="text-sm">Venter på spillere...</p>
                </div>
              ) : (
                players.map((p) => (
                  <div
                    key={p.socketId || p.name}
                    className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2 pop-in"
                  >
                    <div className={`w-10 h-10 rounded-xl ${getAvatarColor(p.name)} flex items-center justify-center text-2xl flex-shrink-0`}>
                      {p.avatar || p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-white font-semibold">{p.name}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Start Button */}
        <div className="mt-8 text-center fade-in" style={{ animationDelay: '0.3s' }}>
          <button
            onClick={onStart}
            disabled={players.length === 0}
            className="px-16 py-5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-2xl font-black rounded-2xl shadow-2xl shadow-emerald-600/30 transition-all hover:scale-105 disabled:hover:scale-100"
          >
            {players.length === 0 ? 'Vent på spillere...' : `Start quiz med ${players.length} spiller${players.length !== 1 ? 'e' : ''}!`}
          </button>
        </div>
      </div>
    </div>
  );
}
