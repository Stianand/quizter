# QuizMaster 🧠

A Kahoot-like real-time quiz game with AI-generated questions in Norwegian. Built with Node.js + Express + Socket.io + React + Tailwind CSS.

## Prerequisites

- Node.js 18+
- An Anthropic API key (for AI question generation)

## Setup

### 1. Install server dependencies
```bash
cd server
npm install
```

### 2. Configure environment
```bash
cp server/.env.example server/.env
# Edit server/.env and add your ANTHROPIC_API_KEY
```

### 3. Install client dependencies
```bash
cd client
npm install
```

## Running in Development

Open two terminals:

**Terminal 1 - Server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Client:**
```bash
cd client
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3001

## How to Play

1. **Host** opens http://localhost:5173 and clicks "Host Quiz"
2. Configure quiz settings and click "Generer AI-quiz" (or upload JSON / create manually)
3. Share the 4-letter room code or QR code with players
4. **Players** open http://localhost:5173 on their phones and click "Bli med"
5. Players enter the room code and their name
6. Host clicks "Start quiz"
7. Questions appear on the host screen — players tap the colored button on their phones
8. Scores update after each question based on speed and accuracy

## Scoring

- **Base score**: 1000 × (remaining time / time limit)
- **Streak bonus**: +100 per consecutive correct answer after 2 in a row (3rd = +100, 4th = +200, etc.)

## Quiz JSON Format (for upload)

```json
{
  "title": "Min Quiz",
  "questions": [
    {
      "question": "Hva er hovedstaden i Norge?",
      "options": ["Bergen", "Oslo", "Trondheim", "Stavanger"],
      "correctIndex": 1,
      "category": "Geografi",
      "explanation": "Oslo er Norges hovedstad og største by."
    }
  ]
}
```

## Project Structure

```
server/
  index.js        - Express + Socket.io server
  gameManager.js  - Game state and Socket.io event handlers
  aiService.js    - Claude API integration for question generation

client/src/
  App.jsx                       - Main router and socket event handler
  components/host/
    QuizSetup.jsx               - Quiz configuration form
    Lobby.jsx                   - Waiting room with QR code
    GameView.jsx                - Host game screen (shows questions)
    ResultsView.jsx             - Final podium and leaderboard
  components/player/
    JoinGame.jsx                - Join form (mobile-optimized)
    WaitingLobby.jsx            - Waiting for host to start
    AnswerButtons.jsx           - 4 colored answer buttons (no text)
    PlayerResults.jsx           - Player's final results
  components/shared/
    Timer.jsx                   - Circular countdown timer
    Scoreboard.jsx              - Animated leaderboard
```
