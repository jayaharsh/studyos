import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { aiRouter } from './routes/ai.js';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    methods: ['GET', 'POST'],
  })
);
app.use(express.json());

app.use('/api/ai', aiRouter);

app.get('/health', (_req, res) => res.json({ ok: true, model: process.env.AI_MODEL }));

app.listen(PORT, () => {
  console.log(`StudyOS server running on port ${PORT}`);
  console.log(`Model: ${process.env.AI_MODEL ?? 'claude-haiku-4-5-20251001'}`);
});
