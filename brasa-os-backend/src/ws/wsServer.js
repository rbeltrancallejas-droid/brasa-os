import { WebSocketServer } from 'ws';
import { pool } from '../config/db.js';

let wss = null;

export function initWebSocket(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (socket, req) => {
    socket.authorized = false;
    void (async () => {
      try {
        const url = new URL(req.url, 'http://localhost');
        const token = url.searchParams.get('token');
        if (!token) throw new Error('Sin token');

        const { rows } = await pool.query(
          `SELECT u.id, u.name, u.role
           FROM user_sessions s
           JOIN staff u ON u.id = s.staff_id
           WHERE s.id = $1 AND s.expires_at > NOW() AND u.active = TRUE`,
          [token]
        );
        if (!rows[0]) {
          socket.close(4001, 'Unauthorized');
          return;
        }

        socket.user = rows[0];
        socket.sessionId = token;
        socket.authorized = true;
      } catch (error) {
        console.error('[WebSocket auth error]', error);
        socket.close(4001, 'Unauthorized');
      }
    })();

    socket.on('error', (error) => {
      console.error('[WebSocket error]', error);
    });
  });
}

export function broadcastMessage(payload) {
  if (!wss) return;
  const data = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.authorized && client.readyState === 1) {
      client.send(data, (error) => {
        if (error) console.error('[WebSocket broadcast error]', error);
      });
    }
  }
}

export function signOutSession(sessionId) {
  if (!wss) return;
  for (const client of wss.clients) {
    if (client.authorized && client.sessionId === sessionId && client.readyState === 1) {
      client.send(JSON.stringify({ kind: 'sign-out', from: 'server' }));
    }
  }
}

export function signOutOtherSessions(staffId, exceptSessionId) {
  if (!wss) return;
  for (const client of wss.clients) {
    if (
      client.authorized &&
      client.user?.id === staffId &&
      client.sessionId !== exceptSessionId &&
      client.readyState === 1
    ) {
      client.send(JSON.stringify({ kind: 'sign-out', from: 'server' }));
    }
  }
}
