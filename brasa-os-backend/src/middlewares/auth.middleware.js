import { pool } from '../config/db.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const sessionId = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!sessionId) {
      return res.status(401).json({ message: 'Sesión requerida.' });
    }

    const { rows } = await pool.query(
      `SELECT s.id AS session_id,
              s.expires_at,
              u.id,
              u.name,
              u.role,
              u.email,
              u.active
       FROM user_sessions s
       JOIN staff u ON u.id = s.staff_id
       WHERE s.id = $1
         AND s.expires_at > NOW()
         AND u.active = TRUE`,
      [sessionId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Sesión inválida o expirada.' });
    }

    req.user = {
      id: rows[0].id,
      name: rows[0].name,
      role: rows[0].role,
      email: rows[0].email,
    };
    req.sessionId = rows[0].session_id;

    return next();
  } catch (err) {
    return next(err);
  }
}