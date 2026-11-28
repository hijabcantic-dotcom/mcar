import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error('Set TURSO_DATABASE_URL for the target database.');

const directory = new URL('../drizzle/', import.meta.url);
const files = (await readdir(directory)).filter(file => /^\d+_.+\.sql$/.test(file)).sort();
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
try {
  await client.execute('CREATE TABLE IF NOT EXISTS mcar_schema_migrations (name TEXT PRIMARY KEY, digest TEXT NOT NULL)');
  for (const file of files) {
    const text = await readFile(new URL(file, directory), 'utf8');
    const digest = createHash('sha256').update(text).digest('hex');
    const transaction = await client.transaction('write');
    try {
      const { rows } = await transaction.execute({
        sql: 'SELECT digest FROM mcar_schema_migrations WHERE name = ?',
        args: [file],
      });
      if (rows.length) {
        if (rows[0].digest !== digest) throw new Error(`Applied migration differs from ${file}.`);
      } else {
        for (const sql of text.split('--> statement-breakpoint').map(statement => statement.trim()).filter(Boolean)) {
          await transaction.execute(sql);
        }
        await transaction.execute({
          sql: 'INSERT INTO mcar_schema_migrations (name, digest) VALUES (?, ?)',
          args: [file, digest],
        });
        console.log(`Applied ${file}`);
      }
      await transaction.commit();
    } finally {
      transaction.close();
    }
  }
  console.log('Database schema is current.');
} finally {
  client.close();
}
