import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { generateQuiz } from './aiService.js';
import { setupGameManager } from './gameManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: '*' }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Generate AI quiz
app.post('/api/quiz/generate', async (req, res) => {
  try {
    const {
      count = 10,
      categories = ['Allmennkunnskap'],
      difficulty = 'Medium',
      targetAge = 'Voksen 18+',
      timeLimit = 20,
    } = req.body;

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(400).json({
        error: 'ANTHROPIC_API_KEY is not configured. Please add it to server/.env',
      });
    }

    const questions = await generateQuiz({ count, categories, difficulty, targetAge, timeLimit });
    res.json({ questions });
  } catch (err) {
    console.error('Quiz generation error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate quiz' });
  }
});

// Serve static files in production
const clientDist = join(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  res.sendFile(join(clientDist, 'index.html'));
});

// Setup Socket.io game manager
setupGameManager(io);

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`QuizMaster server running on http://localhost:${PORT}`);
  console.log(`ANTHROPIC_API_KEY: ${process.env.ANTHROPIC_API_KEY ? 'configured' : 'NOT SET'}`);
});
