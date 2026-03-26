export default function WaitingLobby({ playerName, playerAvatar, roomCode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-emerald-950 to-gray-950 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-emerald-600/15 rounded-full blur-3xl float" />
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-teal-600/15 rounded-full blur-3xl float" style={{ animationDelay: '2s' }} />
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-20"
            style={{
              width: `${20 + i * 15}px`,
              height: `${20 + i * 15}px`,
              left: `${10 + i * 15}%`,
              top: `${20 + (i % 3) * 25}%`,
              background: ['#a855f7', '#22c55e', '#3b82f6', '#ec4899', '#eab308', '#14b8a6'][i],
              animation: `float ${2 + i * 0.5}s ease-in-out infinite`,
              animationDelay: `${i * 0.3}s`,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 text-center max-w-sm w-full">
        {/* Connected badge */}
        <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/40 rounded-full px-4 py-2 mb-8 fade-in">
          <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-emerald-300 text-sm font-semibold">Koblet til!</span>
        </div>

        {/* Player identity */}
        <div className="bg-white/8 border border-white/15 rounded-2xl px-8 py-6 mb-8 fade-in" style={{ animationDelay: '0.1s' }}>
          <p className="text-gray-500 text-xs uppercase tracking-wider mb-3">Du spiller som</p>
          {playerAvatar && (
            <div className="text-6xl mb-2">{playerAvatar}</div>
          )}
          <h2 className="text-3xl font-black text-white">{playerName}</h2>
        </div>

        {/* Room code */}
        <div className="mb-8 fade-in" style={{ animationDelay: '0.2s' }}>
          <p className="text-gray-500 text-sm mb-1">Romkode</p>
          <span className="text-2xl font-black tracking-widest text-purple-400">{roomCode}</span>
        </div>

        {/* Waiting animation */}
        <div className="fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="dot-1 w-4 h-4 bg-emerald-500 rounded-full inline-block" />
            <span className="dot-2 w-4 h-4 bg-emerald-500 rounded-full inline-block" />
            <span className="dot-3 w-4 h-4 bg-emerald-500 rounded-full inline-block" />
          </div>
          <p className="text-gray-400 text-lg font-medium">
            Venter på at host starter spillet...
          </p>
          <p className="text-gray-600 text-sm mt-2">Hold deg klar! 🎯</p>
        </div>
      </div>
    </div>
  );
}
