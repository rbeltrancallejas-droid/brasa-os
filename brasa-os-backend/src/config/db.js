import pg from 'pg';
import 'dotenv/config';

// Convierte BIGINT y NUMERIC de PostgreSQL a Number en JS
pg.types.setTypeParser(20, (val) => parseInt(val, 10));
pg.types.setTypeParser(1700, (val) => parseFloat(val));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});