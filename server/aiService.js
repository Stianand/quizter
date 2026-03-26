import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateQuiz({ count, categories, difficulty, targetAge, timeLimit }) {
  const prompt = `Generer ${count} quiz-spørsmål på norsk.
Kategorier: ${categories.join(', ')}
Vanskelighetsgrad: ${difficulty}
Målgruppe: ${targetAge}

Returner KUN som JSON-array, ingen annen tekst:
[
  {
    "question": "Spørsmålstekst",
    "options": ["Alt A", "Alt B", "Alt C", "Alt D"],
    "correctIndex": 0,
    "category": "Kategori",
    "explanation": "Kort forklaring av svaret"
  }
]

Regler:
- Nøyaktig 4 alternativer per spørsmål
- Kun ett riktig svar
- Alternativer skal være plausible men tydelig forskjellige
- Tilpass språk og referanser til målgruppen
- Varier spørsmålstyper (fakta, "hvem sa", "hvilket år", etc.)`;

  let fullText = '';

  const stream = await client.messages.stream({
    model: 'claude-opus-4-6',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  for await (const chunk of stream) {
    if (
      chunk.type === 'content_block_delta' &&
      chunk.delta.type === 'text_delta'
    ) {
      fullText += chunk.delta.text;
    }
  }

  // Extract JSON from response
  const jsonMatch = fullText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('Could not parse JSON from AI response');
  }

  const questions = JSON.parse(jsonMatch[0]);

  // Validate and sanitize
  if (!Array.isArray(questions)) {
    throw new Error('AI response is not an array');
  }

  const validated = questions.map((q, i) => {
    if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error(`Invalid question at index ${i}`);
    }
    if (typeof q.correctIndex !== 'number' || q.correctIndex < 0 || q.correctIndex > 3) {
      throw new Error(`Invalid correctIndex at index ${i}`);
    }
    return {
      question: String(q.question),
      options: q.options.map(String),
      correctIndex: Number(q.correctIndex),
      category: String(q.category || categories[0] || 'Allmennkunnskap'),
      explanation: String(q.explanation || ''),
    };
  });

  return validated;
}
