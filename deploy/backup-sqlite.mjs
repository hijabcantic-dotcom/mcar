import { mkdir, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

function parseArgs(argv) {
  const opts = {
    source: null,
    outDir: '/var/backups/mcar-lead',
    keep: 14,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source') opts.source = argv[++i];
    else if (arg === '--out-dir') opts.outDir = argv[++i];
    else if (arg === '--keep') opts.keep = Number(argv[++i]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  const envUrl = process.env.CRM_DATABASE_URL || process.env.TURSO_DATABASE_URL || '';
  if (!opts.source && envUrl.startsWith('file:')) {
    opts.source = envUrl.slice('file:'.length);
  }
  if (!opts.source) {
    throw new Error('Provide --source <path.sqlite> or set CRM_DATABASE_URL=file:<path.sqlite>.');
  }
  if (!Number.isSafeInteger(opts.keep) || opts.keep < 1) {
    throw new Error('--keep must be a positive integer.');
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  await mkdir(opts.outDir, { recursive: true });

  const stamp = new Date().toISOString().replaceAll(':', '-').replace(/\.\d+Z$/, 'Z');
  const dest = path.resolve(opts.outDir, `mcar-lead-${stamp}.sqlite`);

  // Online WAL-safe consistent snapshot via SQLite VACUUM INTO.
  const db = new DatabaseSync(opts.source, { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const escaped = dest.replaceAll("'", "''");
    db.exec(`VACUUM INTO '${escaped}'`);
  } finally {
    db.close();
  }

  // Verify snapshot integrity immediately.
  const verify = new DatabaseSync(dest, { readOnly: true });
  try {
    const check = verify.prepare('PRAGMA integrity_check').get();
    if (!check || check.integrity_check !== 'ok') {
      throw new Error(`Backup integrity check failed: ${JSON.stringify(check)}`);
    }
  } finally {
    verify.close();
  }

  // Prune old backups beyond retention count.
  const files = (await readdir(opts.outDir))
    .filter(name => /^mcar-lead-\d{4}-\d{2}-\d{2}T.+\.sqlite$/.test(name))
    .sort()
    .reverse();
  for (const old of files.slice(opts.keep)) {
    await unlink(path.join(opts.outDir, old));
  }

  console.log(JSON.stringify({ ok: true, backup: dest, retained: Math.min(files.length, opts.keep) }));
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
