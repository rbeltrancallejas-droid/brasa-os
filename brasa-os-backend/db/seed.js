import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const staffData = [
      { id: 'st-admin',  name: 'Admin General', role: 'ADMIN',  pin: '1111', email: 'admin@brasaos.mx', pass: 'brasa123' },
      { id: 'st-mesero', name: 'Carlos Mesero', role: 'MESERO', pin: '2222', email: null, pass: null },
      { id: 'st-cajero', name: 'Sofía Caja',    role: 'CAJERO', pin: '3333', email: null, pass: null },
      { id: 'st-cocina', name: 'Luis Parrilla', role: 'COCINA', pin: '4444', email: null, pass: null },
      { id: 'st-barra',  name: 'Elena Barra',   role: 'BARMAN', pin: '5555', email: null, pass: null },
      { id: 'st-hostess', name: 'María Hostess', role: 'HOSTESS', pin: '6666', email: null, pass: null },
      { id: 'st-inventario', name: 'Sofía Almacén', role: 'INVENTARIO', pin: '7777', email: 'almacen@brasaos.mx', pass: 'brasa123' },
    ];

    for (const s of staffData) {
      const pinHash = await bcrypt.hash(s.pin, 10);
      const passHash = s.pass ? await bcrypt.hash(s.pass, 10) : null;
      await client.query(
        `INSERT INTO staff (id, name, role, pin_hash, email, password_hash, active)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name,
             role = EXCLUDED.role,
             pin_hash = EXCLUDED.pin_hash,
             email = EXCLUDED.email,
             password_hash = EXCLUDED.password_hash`,
        [s.id, s.name, s.role, pinHash, s.email, passHash]
      );
    }

    const tables = [
      ['t-1', 'Mesa 1', 'Salón', 4],
      ['t-2', 'Mesa 2', 'Salón', 4],
      ['t-3', 'Mesa 3', 'Terraza', 6],
      ['t-4', 'Barra 1', 'Barra', 2],
      ['t-5', 'VIP 1', 'VIP', 8],
    ];
    for (const [id, name, zone, seats] of tables) {
      await client.query(
        `INSERT INTO dining_tables (id, name, zone, seats, status)
         VALUES ($1, $2, $3, $4, 'LIBRE')
         ON CONFLICT (id) DO NOTHING`,
        [id, name, zone, seats]
      );
    }

    const ingredients = [
      ['ing-ribeye', 'Rib Eye Prime', 'g', 'kg', 1000, 3000, 1000, 0.45],
      ['ing-mezcal', 'Mezcal Espadín', 'ml', 'botella', 750, 1500, 500, 0.35],
    ];
    for (const [id, name, unit, pUnit, factor, min, critical, cost] of ingredients) {
      await client.query(
        `INSERT INTO ingredients (id, name, unit, purchase_unit, factor, min, critical, cost)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [id, name, unit, pUnit, factor, min, critical, cost]
      );
    }

    await client.query(
      `INSERT INTO ingredient_lots (id, ingredient_id, qty, expires) VALUES
        ('lot-1', 'ing-ribeye', 5000, '2026-12-20'),
        ('lot-2', 'ing-mezcal', 2250, '2027-06-01')
       ON CONFLICT (id) DO NOTHING`
    );

    await client.query(
      `INSERT INTO menu_items (id, name, category, price, station, course, doneness, removable, extras, spec) VALUES
        ('m-ribeye', 'Rib Eye 400g', 'Cortes', 520, 'COCINA', 2, TRUE, '["Sal gruesa"]'::jsonb, '[{"name":"Tuétano","price":95}]'::jsonb, NULL),
        ('m-mezcalita', 'Mezcalita Jamaica', 'Coctelería', 165, 'BARRA', 0, FALSE, '["Escarchado"]'::jsonb, '[]'::jsonb, '{"glass":"Old Fashioned","measures":["60ml Mezcal","40ml Jamaica"],"garnish":"Rodaja de naranja"}'::jsonb)
       ON CONFLICT (id) DO NOTHING`
    );

    await client.query(
      `INSERT INTO menu_item_recipes (menu_item_id, ingredient_id, qty) VALUES
        ('m-ribeye', 'ing-ribeye', 400),
        ('m-mezcalita', 'ing-mezcal', 60)
       ON CONFLICT DO NOTHING`
    );

    await client.query('COMMIT');
    console.log('Seed ejecutado correctamente.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en seed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();