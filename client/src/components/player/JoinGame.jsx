import { useState } from 'react';
import { socket } from '../../socket';

const AVATARS = [
  '🦊', '🐼', '🦁', '🐯', '🐸', '🦄',
  '🐺', '🐨', '🦋', '🐬', '🦅', '🐙',
  '🤖', '👻', '🧙', '🥷', '👽', '🦸',
  '🍕', '🌮', '🎃', '💀', '🧟', '🎭',
];

export default function JoinGame({ prefillRoom, onBack }) {
  const [roomCode, setRoomCode] = useState(prefillRoom || '');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleJoin = () => {
    const code = roomCode.trim().toUpperCase();
    const trimName = name.trim();
    if (code.length !== 4 || !trimName || !avatar) return;

    setLoading(true);
    socket.emit('player:join', { roomCode: code, name: trimName, avatar });
    const onError = () => setLoading(false);
    socket.once('error', onError);
    socket.once('game:joined', () => socket.off('error', onError));
  };

  const canJoin = roomCode.length === 4 && name.trim() && avatar;

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center px-4 py-8">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-72 bg-emerald-900/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm">
        <button
          onClick={onBack}
          className="text-gray-500 hover:text-gray-300 mb-6 flex items-center gap-2 text-sm transition-colors"
        >
          ← Tilbake
        </button>

        <h1 className="text-3xl font-black text-white mb-8 fade-in">Bli med</h1>

        <div className="space-y-6 fade-in" style={{ animationDelay: '0.1s' }}>

          {/* Room code */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Spillkode
            </label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 4))}
              placeholder="ABCD"
              maxLength={4}
              className="w-full bg-gray-800 border border-gray-600 focus:border-emerald-500 rounded-xl px-5 py-4 text-white text-center text-3xl font-black tracking-[0.5em] uppercase placeholder-gray-600 focus:outline-none transition-colors"
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Kallenavn
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 20))}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              placeholder="Ditt navn"
              maxLength={20}
              className="w-full bg-gray-800 border border-gray-600 focus:border-emerald-500 rounded-xl px-4 py-3.5 text-white text-lg font-semibold placeholder-gray-600 focus:outline-none transition-colors"
            />
          </div>

          {/* Avatar picker */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Velg avatar
            </label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  onClick={() => setAvatar(a)}
                  className={`aspect-square rounded-xl text-2xl flex items-center justify-center transition-all duration-100 ${
                    avatar === a
                      ? 'bg-emerald-600 scale-110 shadow-lg shadow-emerald-700/40'
                      : 'bg-white/8 hover:bg-white/15'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
            {!avatar && (
              <p className="text-gray-600 text-xs mt-2 text-center">Velg en avatar for å fortsette</p>
            )}
          </div>

          <button
            onClick={handleJoin}
            disabled={!canJoin || loading}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-lg font-semibold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-3 mt-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Kobler til...
              </>
            ) : (
              <>
                {avatar && <span>{avatar}</span>}
                Bli med
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
