// Web Audio API sound manager — no external files needed

let _ctx = null;
let _muted = localStorage.getItem('quizter_muted') === 'true';
let _bgTimeout = null;
let _bgStep = 0;

function getCtx() {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (_ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

function tone(freq, startDelay, duration, { type = 'sine', vol = 0.3 } = {}) {
  if (_muted || freq <= 0) return;
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + startDelay);
  gain.gain.setValueAtTime(vol, c.currentTime + startDelay);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startDelay + duration);
  osc.start(c.currentTime + startDelay);
  osc.stop(c.currentTime + startDelay + duration + 0.05);
}

export const sounds = {
  // Quiet tick every second during countdown
  tick() {
    tone(880, 0, 0.04, { type: 'sine', vol: 0.06 });
  },

  // Urgent tick in last 5 seconds — higher and sharper
  tickUrgent() {
    tone(1200, 0, 0.05, { type: 'square', vol: 0.13 });
  },

  // Pre-game countdown beep (each second)
  countdownBeep() {
    tone(880, 0, 0.08, { type: 'sine', vol: 0.22 });
  },

  // Pre-game "GO!" sound
  countdownGo() {
    tone(1047, 0.00, 0.08, { vol: 0.35 });
    tone(1319, 0.09, 0.08, { vol: 0.38 });
    tone(1568, 0.18, 0.30, { vol: 0.42 });
  },

  // Time ran out — descending tones
  timeUp() {
    tone(494, 0.00, 0.15, { vol: 0.35 }); // B4
    tone(440, 0.15, 0.15, { vol: 0.35 }); // A4
    tone(392, 0.30, 0.15, { vol: 0.35 }); // G4
    tone(349, 0.45, 0.45, { vol: 0.40 }); // F4
  },

  // All players answered — cheerful chime
  allAnswered() {
    tone(784,  0.00, 0.10, { vol: 0.22 }); // G5
    tone(880,  0.10, 0.12, { vol: 0.22 }); // A5
    tone(1047, 0.22, 0.28, { vol: 0.28 }); // C6
  },

  // New question appears
  questionStart() {
    tone(523, 0.00, 0.08, { vol: 0.18 }); // C5
    tone(784, 0.10, 0.12, { vol: 0.22 }); // G5
  },

  // Player taps an answer button
  answerSubmit() {
    tone(1047, 0, 0.06, { vol: 0.14 }); // C6
  },

  // Correct answer revealed
  correct() {
    tone(523,  0.00, 0.10, { vol: 0.28 }); // C5
    tone(659,  0.10, 0.10, { vol: 0.28 }); // E5
    tone(784,  0.20, 0.10, { vol: 0.28 }); // G5
    tone(1047, 0.30, 0.35, { vol: 0.32 }); // C6
  },

  // Wrong answer revealed
  wrong() {
    tone(220, 0.00, 0.12, { type: 'square', vol: 0.22 }); // A3
    tone(196, 0.12, 0.28, { type: 'square', vol: 0.18 }); // G3
  },

  // Scoreboard appears between questions
  scoreboard() {
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(f, i * 0.11, 0.14, { vol: 0.22 });
    });
  },

  // Final game-over victory fanfare
  gameEnd() {
    const seq = [
      [523, 0.00, 0.14, 0.38],
      [523, 0.14, 0.14, 0.38],
      [523, 0.28, 0.14, 0.38],
      [659, 0.42, 0.28, 0.42],
      [523, 0.70, 0.14, 0.35],
      [659, 0.84, 0.14, 0.35],
      [784, 0.98, 0.55, 0.50],
    ];
    seq.forEach(([f, t, d, v]) => tone(f, t, d, { vol: v }));
  },
};

// ── Background music ─────────────────────────────────────────────────────────
// A simple quiz-show loop: bass + melody alternating

const BG_SEQUENCE = [
  // [bassFreq, melodyFreq, stepDuration ms]
  [130, 523, 400],  // C3 + C5
  [130, 659, 200],  // C3 + E5
  [196, 784, 400],  // G3 + G5
  [196, 659, 200],  // G3 + E5
  [174, 523, 400],  // F3 + C5
  [174, 698, 200],  // F3 + F5
  [220, 880, 400],  // A3 + A5
  [196, 784, 600],  // G3 + G5
];

function scheduleBgStep() {
  if (_muted) return;
  const [bass, melody, duration] = BG_SEQUENCE[_bgStep % BG_SEQUENCE.length];
  tone(bass,   0, duration / 1000 * 0.7, { type: 'sine',     vol: 0.07 });
  tone(melody, 0, duration / 1000 * 0.5, { type: 'triangle', vol: 0.06 });
  _bgStep++;
  _bgTimeout = setTimeout(scheduleBgStep, duration);
}

export function startBackgroundMusic() {
  stopBackgroundMusic();
  _bgStep = 0;
  scheduleBgStep();
}

export function stopBackgroundMusic() {
  if (_bgTimeout) {
    clearTimeout(_bgTimeout);
    _bgTimeout = null;
  }
}

// ── Mute control ─────────────────────────────────────────────────────────────

export function toggleMute() {
  _muted = !_muted;
  localStorage.setItem('quizter_muted', _muted);
  if (_muted) stopBackgroundMusic();
  return _muted;
}

export function isMuted() {
  return _muted;
}

// Must be called on a user gesture to unlock AudioContext on iOS/Safari
export function initAudio() {
  getCtx();
}
