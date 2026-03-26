import { useState } from 'react';

const CATEGORIES = [
  'Geografi', 'Historie', 'Vitenskap', 'Sport',
  'Musikk', 'Film/TV', 'Mat', 'Teknologi',
  'Natur', 'Allmennkunnskap',
];

const QUESTION_COUNTS = [5, 10, 15, 20];
const DIFFICULTIES = ['Lett', 'Medium', 'Vanskelig'];
const TARGET_AGES = ['Barn 8-12', 'Ungdom 13-17', 'Voksen 18+', 'Familie'];
const TIME_LIMITS = [10, 15, 20, 30];

export default function QuizSetup({ onBack, onCreated }) {
  const [title, setTitle] = useState('');
  const [count, setCount] = useState(10);
  const [categories, setCategories] = useState(['Allmennkunnskap']);
  const [difficulty, setDifficulty] = useState('Medium');
  const [targetAge, setTargetAge] = useState('Voksen 18+');
  const [timeLimit, setTimeLimit] = useState(20);
  const [familyAgeFrom, setFamilyAgeFrom] = useState(6);
  const [familyAgeTo, setFamilyAgeTo] = useState(80);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualQuestions, setManualQuestions] = useState([
    { question: '', options: ['', '', '', ''], correctIndex: 0, category: 'Allmennkunnskap', explanation: '' },
  ]);

  const toggleCategory = (cat) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleGenerate = async () => {
    if (categories.length === 0) {
      setError('Velg minst én kategori');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count, categories, difficulty, timeLimit,
          targetAge: targetAge === 'Familie'
            ? `Familie (aldersblanding ${familyAgeFrom}–${familyAgeTo} år)`
            : targetAge,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generering feilet');
      onCreated({
        title: title || `${difficulty} Quiz – ${categories.slice(0, 2).join(', ')}`,
        questions: data.questions,
        timeLimit,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        const questions = Array.isArray(data) ? data : data.questions;
        if (!Array.isArray(questions)) throw new Error('Ugyldig format');
        onCreated({
          title: data.title || title || 'Opplastet Quiz',
          questions,
          timeLimit,
        });
      } catch (err) {
        setError('Ugyldig JSON-fil: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const addManualQuestion = () => {
    setManualQuestions((prev) => [
      ...prev,
      { question: '', options: ['', '', '', ''], correctIndex: 0, category: 'Allmennkunnskap', explanation: '' },
    ]);
  };

  const removeManualQuestion = (index) => {
    setManualQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const updateManualQuestion = (index, field, value) => {
    setManualQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const updateManualOption = (qIndex, optIndex, value) => {
    setManualQuestions((prev) => {
      const updated = [...prev];
      const opts = [...updated[qIndex].options];
      opts[optIndex] = value;
      updated[qIndex] = { ...updated[qIndex], options: opts };
      return updated;
    });
  };

  const handleManualSubmit = () => {
    const valid = manualQuestions.every(
      (q) => q.question.trim() && q.options.every((o) => o.trim())
    );
    if (!valid) {
      setError('Fyll inn alle spørsmål og svar');
      return;
    }
    onCreated({
      title: title || 'Manuell Quiz',
      questions: manualQuestions,
      timeLimit,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950 to-gray-950 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={onBack}
            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-xl"
          >
            ← Tilbake
          </button>
          <h1 className="text-3xl font-black text-white">Sett opp quiz</h1>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 rounded-xl px-4 py-3 mb-6 text-sm shake">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Title */}
          <Card title="Quiz-tittel (valgfri)">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="F.eks. Fredagsquiz på jobben"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </Card>

          {/* Number of questions */}
          <Card title="Antall spørsmål">
            <div className="flex gap-3 flex-wrap">
              {QUESTION_COUNTS.map((n) => (
                <RadioButton key={n} selected={count === n} onClick={() => setCount(n)} label={String(n)} />
              ))}
            </div>
          </Card>

          {/* Categories */}
          <Card title="Kategorier">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    categories.includes(cat)
                      ? 'bg-purple-600 text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </Card>

          {/* Difficulty */}
          <Card title="Vanskelighetsgrad">
            <div className="flex gap-3 flex-wrap">
              {DIFFICULTIES.map((d) => (
                <RadioButton key={d} selected={difficulty === d} onClick={() => setDifficulty(d)} label={d} />
              ))}
            </div>
          </Card>

          {/* Target age */}
          <Card title="Målgruppe">
            <div className="flex gap-3 flex-wrap">
              {TARGET_AGES.map((age) => (
                <RadioButton key={age} selected={targetAge === age} onClick={() => setTargetAge(age)} label={age} />
              ))}
            </div>
            {targetAge === 'Familie' && (
              <div className="mt-4 flex items-center gap-3">
                <span className="text-sm text-gray-400">Alder fra</span>
                <input
                  type="number"
                  min={3} max={99}
                  value={familyAgeFrom}
                  onChange={(e) => setFamilyAgeFrom(Number(e.target.value))}
                  className="w-16 bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white text-sm text-center focus:outline-none focus:border-purple-500"
                />
                <span className="text-sm text-gray-400">til</span>
                <input
                  type="number"
                  min={3} max={99}
                  value={familyAgeTo}
                  onChange={(e) => setFamilyAgeTo(Number(e.target.value))}
                  className="w-16 bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white text-sm text-center focus:outline-none focus:border-purple-500"
                />
                <span className="text-sm text-gray-400">år</span>
              </div>
            )}
          </Card>

          {/* Time per question */}
          <Card title="Tid per spørsmål">
            <div className="flex gap-3 flex-wrap">
              {TIME_LIMITS.map((t) => (
                <RadioButton key={t} selected={timeLimit === t} onClick={() => setTimeLimit(t)} label={`${t} sek`} />
              ))}
            </div>
          </Card>

          {/* Generate AI */}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-base font-semibold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-6 h-6" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Genererer...
              </>
            ) : (
              <>Generer quiz</>
            )}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-gray-500 text-sm">eller</span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Upload JSON */}
          <label className="block w-full py-3.5 bg-white/5 hover:bg-white/10 border border-white/15 text-gray-300 hover:text-white font-medium rounded-xl text-center cursor-pointer transition-all text-sm">
            Last opp JSON-quiz
            <input type="file" accept=".json" className="hidden" onChange={handleUpload} />
          </label>

          {/* Manual creation */}
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <button
              onClick={() => setManualOpen((v) => !v)}
              className="w-full px-5 py-4 text-left font-medium text-gray-300 flex items-center justify-between hover:bg-white/5 transition-colors text-sm"
            >
              <span>Lag quiz manuelt</span>
              <span className="text-gray-400">{manualOpen ? '▲' : '▼'}</span>
            </button>
            {manualOpen && (
              <div className="px-5 pb-5 space-y-4">
                {manualQuestions.map((q, qi) => (
                  <div key={qi} className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-purple-300">Spørsmål {qi + 1}</span>
                      {manualQuestions.length > 1 && (
                        <button
                          onClick={() => removeManualQuestion(qi)}
                          className="text-red-400 hover:text-red-300 text-sm"
                        >
                          Fjern
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => updateManualQuestion(qi, 'question', e.target.value)}
                      placeholder="Spørsmålstekst"
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-purple-500"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => {
                        const colors = ['bg-red-900/40 border-red-700/50', 'bg-blue-900/40 border-blue-700/50', 'bg-green-900/40 border-green-700/50', 'bg-yellow-900/40 border-yellow-700/50'];
                        const labels = ['A', 'B', 'C', 'D'];
                        return (
                          <div key={oi} className="flex items-center gap-2">
                            <button
                              onClick={() => updateManualQuestion(qi, 'correctIndex', oi)}
                              className={`w-6 h-6 rounded-full border-2 flex-shrink-0 transition-all ${
                                q.correctIndex === oi ? 'bg-green-500 border-green-500' : 'border-gray-600 hover:border-gray-400'
                              }`}
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => updateManualOption(qi, oi, e.target.value)}
                              placeholder={`Alternativ ${labels[oi]}`}
                              className={`flex-1 border rounded-lg px-2 py-1.5 text-white placeholder-gray-500 text-xs focus:outline-none ${colors[oi]}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      value={q.explanation}
                      onChange={(e) => updateManualQuestion(qi, 'explanation', e.target.value)}
                      placeholder="Forklaring (valgfri)"
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-gray-300 placeholder-gray-600 text-xs focus:outline-none focus:border-purple-500"
                    />
                  </div>
                ))}
                <button
                  onClick={addManualQuestion}
                  className="w-full py-2 border border-dashed border-white/30 rounded-xl text-gray-400 hover:text-white hover:border-white/50 transition-colors text-sm"
                >
                  + Legg til spørsmål
                </button>
                <button
                  onClick={handleManualSubmit}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors"
                >
                  Bruk disse spørsmålene
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
      <h3 className="text-sm font-semibold text-purple-300 uppercase tracking-wider mb-3">{title}</h3>
      {children}
    </div>
  );
}

function RadioButton({ selected, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
        selected
          ? 'bg-purple-600 text-white'
          : 'bg-white/10 text-gray-300 hover:bg-white/15'
      }`}
    >
      {label}
    </button>
  );
}
