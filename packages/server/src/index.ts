import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { apiKeyAuth } from './middleware/auth.js';
import chatRouter from './routes/chat.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// API routes with auth
app.use('/api/chat', apiKeyAuth, chatRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
