import express from 'express';
import cors from 'cors';
import { pool } from './config/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import bootstrapRoutes from './modules/bootstrap/bootstrap.routes.js';
import eventsRoutes from './modules/events/events.routes.js';
import { errorMiddleware } from './middlewares/error.middleware.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT NOW()');
    res.json({ status: 'ok', dbTime: rows[0].now });
  } catch (err) {
    next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/bootstrap', bootstrapRoutes);
app.use('/api/events', eventsRoutes);

app.use(errorMiddleware);

export default app;