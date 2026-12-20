import { dirname, resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export interface SqlConnection {
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, any>[] }>;
}
export interface Database extends SqlConnection {
  embedded: boolean;
  transaction<T>(fn: (connection: SqlConnection) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export async function openDatabase(): Promise<Database> {
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    return {
      embedded: false,
      query: (sql, values) => pool.query(sql, values),
      async transaction(fn) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn({ query: (sql, values) => client.query(sql, values) });
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end(),
    };
  }
  const path = process.env.DEMO_DATABASE_PATH || resolve('.data/postgres');
  if (path !== 'memory://') await mkdir(dirname(path), { recursive: true });
  const db = new PGlite(path);
  await db.waitReady;
  return {
    embedded: true,
    query: (sql, values) => db.query(sql, values),
    transaction: (fn) => db.transaction((tx) => fn({ query: (sql, values) => tx.query(sql, values) })),
    close: () => db.close(),
  };
}
