import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db.js';
import { signOutOtherSessions, signOutSession } from '../../ws/wsServer.js';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 horas

function toPublicStaff(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    email: row.email,
  };
}

async function createSession(staffId) {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await pool.query(
    `INSERT INTO user_sessions (id, staff_id, expires_at)
     VALUES ($1, $2, $3)`,
    [sessionId, staffId, expiresAt]
  );

  return sessionId;
}

function extractBearerSessionId(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

export async function pinLogin(req, res, next) {
  try {
    const { pin } = req.body || {};
    if (typeof pin !== 'string' || !/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({ message: 'El PIN debe contener entre 4 y 6 dígitos.' });
    }

    const { rows } = await pool.query('SELECT * FROM staff WHERE active = TRUE');
    for (const user of rows) {
      const ok = await bcrypt.compare(String(pin), user.pin_hash);
      if (ok) {
        const sessionId = await createSession(user.id);
        return res.json({
          token: sessionId,
          sessionId,
          staff: toPublicStaff(user),
        });
      }
    }

    return res.status(401).json({ message: 'PIN inválido o usuario inactivo.' });
  } catch (err) {
    next(err);
  }
}

export async function emailLogin(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Correo y contraseña son requeridos.' });
    }
    const { rows } = await pool.query(
      'SELECT * FROM staff WHERE email = $1 AND active = TRUE',
      [email]
    );
    const user = rows[0];
    if (!user || !user.password_hash) {
      return res.status(401).json({ message: 'Credenciales inválidas.' });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Credenciales inválidas.' });

    const sessionId = await createSession(user.id);
    return res.json({
      token: sessionId,
      sessionId,
      staff: toPublicStaff(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyAdminPin(req, res, next) {
  try {
    const { pin } = req.body || {};
    if (typeof pin !== 'string' || !/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({ message: 'El PIN debe contener entre 4 y 6 dígitos.' });
    }
    const { rows } = await pool.query(
      "SELECT * FROM staff WHERE role = 'ADMIN' AND active = TRUE"
    );
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      return res.status(503).json({ message: 'JWT_SECRET debe tener al menos 32 caracteres.' });
    }

    for (const admin of rows) {
      const ok = await bcrypt.compare(String(pin), admin.pin_hash);
      if (ok) {
        const authorizationToken = jwt.sign(
          {
            purpose: 'admin-approval',
            adminId: admin.id,
            adminName: admin.name,
            requesterSessionId: req.sessionId,
          },
          process.env.JWT_SECRET,
          { expiresIn: '5m' }
        );
        return res.json({ authorized: true, adminName: admin.name, authorizationToken });
      }
    }

    return res.status(403).json({ message: 'PIN de administrador inválido.' });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    const sessionId = req.sessionId || extractBearerSessionId(req);
    if (sessionId) {
      await pool.query('DELETE FROM user_sessions WHERE id = $1', [sessionId]);
      signOutSession(sessionId);
    }
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function signOutOthers(req, res, next) {
  try {
    const currentSessionId = req.sessionId || extractBearerSessionId(req);
    if (req.user?.id && currentSessionId) {
      await pool.query(
        'DELETE FROM user_sessions WHERE staff_id = $1 AND id <> $2',
        [req.user.id, currentSessionId]
      );
    } else if (req.user?.id) {
      await pool.query('DELETE FROM user_sessions WHERE staff_id = $1', [req.user.id]);
    }

    signOutOtherSessions(req.user.id, currentSessionId);
    return res.status(204).send();
  } catch (err) {
    next(err);
  }
}