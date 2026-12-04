import jwt from 'jsonwebtoken';
import { pool } from '../../config/db.js';
import { handleFloorEvent } from './handlers/floor.handler.js';
import { handleInventoryEvent } from './handlers/inventory.handler.js';
import { broadcastMessage } from '../../ws/wsServer.js';

const EVENT_TYPES = new Set([
  'table/seat', 'table/status', 'table/waiter', 'table/merge', 'table/unmerge',
  'table/reserve', 'table/transferAll', 'tab/open', 'order/addItem',
  'order/removeItem', 'order/send', 'order/fireNext', 'item/done',
  'station/bump', 'order/deliver', 'order/requestBill', 'order/discount',
  'order/pay', 'order/void', 'shift/open', 'shift/movement', 'shift/close',
  'inv/waste', 'inv/receive', 'po/create', 'po/send', 'po/discard',
  'notice/readAll', 'audit/log',
]);

const EVENT_ROLES = {
  'table/': ['ADMIN', 'MESERO', 'HOSTESS'],
  'tab/open': ['ADMIN', 'BARMAN'],
  'order/addItem': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/removeItem': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/send': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/fireNext': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/deliver': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/requestBill': ['ADMIN', 'MESERO', 'BARMAN'],
  'order/discount': ['ADMIN', 'CAJERO'],
  'order/pay': ['ADMIN', 'CAJERO'],
  'order/void': ['ADMIN', 'CAJERO'],
  'item/done': ['ADMIN', 'COCINA', 'BARMAN'],
  'station/bump': ['ADMIN', 'COCINA', 'BARMAN'],
  'shift/': ['ADMIN', 'CAJERO'],
  'inv/': ['ADMIN', 'INVENTARIO'],
  'po/': ['ADMIN', 'INVENTARIO'],
};

function allowedRoles(type) {
  if (EVENT_ROLES[type]) return EVENT_ROLES[type];
  const prefix = Object.keys(EVENT_ROLES).find((key) => key.endsWith('/') && type.startsWith(key));
  if (prefix) return EVENT_ROLES[prefix];
  return null;
}

async function verifyAdminApproval(client, event, sessionId) {
  if (!event.authorizationToken) {
    const error = new Error('La acción requiere autorización de administrador.');
    error.status = 403;
    throw error;
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    const error = new Error('JWT_SECRET debe tener al menos 32 caracteres.');
    error.status = 500;
    throw error;
  }

  let approval;
  try {
    approval = jwt.verify(event.authorizationToken, process.env.JWT_SECRET);
  } catch {
    const error = new Error('La autorización de administrador expiró o no es válida.');
    error.status = 403;
    throw error;
  }
  if (
    typeof approval !== 'object' ||
    approval.purpose !== 'admin-approval' ||
    approval.requesterSessionId !== sessionId
  ) {
    const error = new Error('La autorización no corresponde a esta sesión.');
    error.status = 403;
    throw error;
  }

  const { rows } = await client.query(
    "SELECT name FROM staff WHERE id = $1 AND role = 'ADMIN' AND active = TRUE",
    [approval.adminId]
  );
  if (!rows[0]) {
    const error = new Error('La cuenta administradora ya no está activa.');
    error.status = 403;
    throw error;
  }
  return rows[0].name;
}

export async function postEvent(req, res, next) {
  const { from, event } = req.body || {};
  if (
    !event ||
    typeof event.id !== 'string' ||
    event.id.length === 0 ||
    event.id.length > 64 ||
    typeof event.type !== 'string' ||
    !Number.isSafeInteger(event.at) ||
    !EVENT_TYPES.has(event.type)
  ) {
    return res.status(400).json({ message: 'Evento inválido o tipo no soportado.' });
  }

  const roles = allowedRoles(event.type);
  if (roles && !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Tu rol no tiene permiso para esta acción.' });
  }

  const persistedEvent = { ...event, by: req.user.id };
  if (persistedEvent.type === 'shift/open') persistedEvent.cashierId = req.user.id;
  if (persistedEvent.type === 'notice/readAll') persistedEvent.staffId = req.user.id;
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');

    const dup = await client.query(
      `INSERT INTO processed_events (event_id, event_type, processed_at)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING event_id`,
      [event.id, event.type, event.at ?? Date.now()]
    );

    if (dup.rowCount === 0) {
      const { rows } = await client.query('SELECT version FROM system_meta WHERE id = 1');
      await client.query('COMMIT');
      return res.json({ ok: true, version: rows[0].version });
    }

    if (persistedEvent.type === 'order/discount' || persistedEvent.type === 'order/void') {
      persistedEvent.authorizedBy = await verifyAdminApproval(
        client,
        persistedEvent,
        req.sessionId
      );
    }
    delete persistedEvent.authorizationToken;

    if (
      persistedEvent.type.startsWith('table/') ||
      persistedEvent.type.startsWith('tab/') ||
      persistedEvent.type.startsWith('order/') ||
      persistedEvent.type.startsWith('item/') ||
      persistedEvent.type.startsWith('station/') ||
      persistedEvent.type.startsWith('shift/') ||
      persistedEvent.type.startsWith('notice/')
    ) {
      await handleFloorEvent(client, persistedEvent);
    } else if (persistedEvent.type.startsWith('inv/') || persistedEvent.type.startsWith('po/')) {
      await handleInventoryEvent(client, persistedEvent);
    } else if (persistedEvent.type === 'audit/log') {
      await client.query(
        'INSERT INTO audit_logs (id, at, by, kind, detail) VALUES ($1, $2, $3, $4, $5)',
        [`a-${persistedEvent.id}`, persistedEvent.at, persistedEvent.by, persistedEvent.kind, persistedEvent.detail]
      );
    }

    const { rows } = await client.query(
      'UPDATE system_meta SET version = version + 1 WHERE id = 1 RETURNING version'
    );
    const version = rows[0].version;

    await client.query('COMMIT');

    broadcastMessage({
      kind: 'event',
      from: typeof from === 'string' ? from : 'server',
      event: persistedEvent,
    });
    return res.json({ ok: true, version });
  } catch (err) {
    if (client) await client.query('ROLLBACK');
    next(err);
  } finally {
    client?.release();
  }
}