import { createClient } from '@libsql/client';
import {
  LINE_DEPENDENT_TABLES,
  SECRET_TABLES,
  TABLES,
  auditIntegrity,
  loadSourceTables,
} from './migration-schema.mjs';

function parseArgs(argv) {
  const opts = {
    sourceJson: null,
    sourceSqlite: null,
    dryRun: false,
    replace: false,
    rekeyClearSecrets: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source-json') opts.sourceJson = argv[++i];
    else if (arg === '--source-sqlite') opts.sourceSqlite = argv[++i];
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--replace') opts.replace = true;
    else if (arg === '--rekey-clear-secrets') opts.rekeyClearSecrets = true;
    else if (arg === '--json') opts.json = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tables = await loadSourceTables(opts);

  const skippedTables = new Set();
  if (opts.rekeyClearSecrets) {
    for (const name of SECRET_TABLES) skippedTables.add(name);
    if ((tables.crm_line_connections || []).length > 0) {
      for (const name of LINE_DEPENDENT_TABLES) {
        if ((tables[name] || []).length > 0) {
          throw new Error(
            `Cannot --rekey-clear-secrets when ${name} has rows referencing crm_line_connections. ` +
            'Migrate original CRM_MAIL_SETTINGS_KEY or clear LINE tables intentionally first.',
          );
        }
        skippedTables.add(name);
      }
    }
  }

  // Validate source integrity before touching the target database.
  const sourceAudit = auditIntegrity(tables);
  if (sourceAudit.errors.length) {
    throw new Error(`Source integrity failed:\n- ${sourceAudit.errors.join('\n- ')}`);
  }

  const planCounts = {};
  for (const def of TABLES) {
    planCounts[def.name] = skippedTables.has(def.name) ? 0 : tables[def.name].length;
  }

  if (opts.dryRun) {
    const out = {
      dryRun: true,
      rekeyClearSecrets: opts.rekeyClearSecrets,
      skippedTables: [...skippedTables],
      plannedRows: planCounts,
      warnings: sourceAudit.warnings,
    };
    console.log(opts.json ? JSON.stringify(out, null, 2) : `Dry run valid. Total tables: ${TABLES.length}, skipped secret tables: ${skippedTables.size}`);
    return;
  }

  const url = process.env.CRM_DATABASE_URL || process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error('Set CRM_DATABASE_URL (or TURSO_DATABASE_URL) for the target database.');
  const client = createClient({ url, authToken: process.env.CRM_DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN });

  try {
    const existingRes = await client.execute("SELECT name FROM sqlite_master WHERE type='table'");
    const existingTables = new Set(existingRes.rows.map(r => String(r.name)));
    const missing = TABLES.map(t => t.name).filter(name => !existingTables.has(name));
    if (missing.length) {
      throw new Error(`Target database is missing table(s): ${missing.join(', ')}. Run npm run db:migrate first.`);
    }

    if (!opts.replace) {
      const nonEmpty = [];
      for (const def of TABLES) {
        const countRes = await client.execute(`SELECT count(*) AS n FROM \`${def.name}\``);
        if (Number(countRes.rows[0].n) > 0) nonEmpty.push(`${def.name}(${countRes.rows[0].n})`);
      }
      if (nonEmpty.length) {
        throw new Error(`Target database is not empty: ${nonEmpty.join(', ')}. Pass --replace to overwrite an isolated target.`);
      }
    }

    const tx = await client.transaction('write');
    try {
      await tx.execute('PRAGMA foreign_keys = ON');
      if (opts.replace) {
        for (const def of [...TABLES].reverse()) {
          await tx.execute(`DELETE FROM \`${def.name}\``);
        }
      }
      for (const def of TABLES) {
        if (skippedTables.has(def.name)) continue;
        const rows = tables[def.name];
        if (!rows.length) continue;
        const colSql = def.columns.map(c => `\`${c}\``).join(', ');
        const placeholders = def.columns.map(() => '?').join(', ');
        const sql = `INSERT INTO \`${def.name}\` (${colSql}) VALUES (${placeholders})`;
        for (const row of rows) {
          await tx.execute({ sql, args: def.columns.map(c => row[c]) });
        }
      }
      const fkRes = await tx.execute('PRAGMA foreign_key_check');
      if (fkRes.rows.length) {
        throw new Error(`Foreign key check failed with ${fkRes.rows.length} violation(s).`);
      }
      await tx.commit();
    } catch (error) {
      await tx.rollback().catch(() => {});
      throw error;
    } finally {
      tx.close();
    }

    const summary = {
      ok: true,
      rekeyClearSecrets: opts.rekeyClearSecrets,
      skippedTables: [...skippedTables],
      importedRows: planCounts,
      warnings: sourceAudit.warnings,
      reconfigureRequired: opts.rekeyClearSecrets
        ? ['CRM_MAIL_SETTINGS_KEY (new)', 'RESEND_API_KEY + CRM_EMAIL_FROM (or re-save in Settings)', 'GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET (or re-save in Settings)']
        : [],
    };
    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      const totalRows = Object.values(planCounts).reduce((a, b) => a + b, 0);
      console.log(`Imported ${totalRows} rows across ${TABLES.length - skippedTables.size} tables.`);
      if (skippedTables.size) {
        console.log(`Cleared/skipped secret tables (--rekey-clear-secrets): ${[...skippedTables].join(', ')}`);
      }
      for (const warning of sourceAudit.warnings) console.log(`WARN: ${warning}`);
    }
  } finally {
    client.close();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
