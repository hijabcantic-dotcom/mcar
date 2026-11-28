import { createClient } from '@libsql/client';
import {
  SECRET_TABLES,
  TABLES,
  auditIntegrity,
  loadLibsqlTables,
  loadSourceTables,
  summarizeWorkspaceBilling,
  tableDigest,
} from './migration-schema.mjs';

function parseArgs(argv) {
  const opts = {
    sourceJson: null,
    sourceSqlite: null,
    targetOnly: false,
    rekeyClearedSecrets: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source-json') opts.sourceJson = argv[++i];
    else if (arg === '--source-sqlite') opts.sourceSqlite = argv[++i];
    else if (arg === '--target-only') opts.targetOnly = true;
    else if (arg === '--rekey-cleared-secrets') opts.rekeyClearedSecrets = true;
    else if (arg === '--json') opts.json = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

function summarizeWorkspaces(tables) {
  const out = {};
  for (const ws of tables.crm_workspaces || []) {
    let data = null;
    try { data = JSON.parse(ws.data); } catch { data = null; }
    out[ws.id] = {
      revision: ws.revision,
      lastMutation: ws.last_mutation,
      billing: data ? summarizeWorkspaceBilling(data) : null,
    };
  }
  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const url = process.env.CRM_DATABASE_URL || process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error('Set CRM_DATABASE_URL (or TURSO_DATABASE_URL) for the target database.');

  const client = createClient({ url, authToken: process.env.CRM_DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN });
  let targetTables;
  try {
    targetTables = await loadLibsqlTables(client);
  } finally {
    client.close();
  }

  const targetAudit = auditIntegrity(targetTables);
  const targetWorkspaces = summarizeWorkspaces(targetTables);
  const mismatches = [];
  const tableReport = {};

  if (!opts.targetOnly) {
    const sourceTables = await loadSourceTables(opts);
    const sourceAudit = auditIntegrity(sourceTables);
    if (sourceAudit.errors.length) {
      mismatches.push(...sourceAudit.errors.map(e => `source: ${e}`));
    }

    for (const def of TABLES) {
      const srcRows = sourceTables[def.name] || [];
      const dstRows = targetTables[def.name] || [];
      const expectCleared = opts.rekeyClearedSecrets && SECRET_TABLES.has(def.name);

      if (expectCleared) {
        const ok = dstRows.length === 0;
        tableReport[def.name] = {
          sourceCount: srcRows.length,
          targetCount: dstRows.length,
          status: ok ? 'cleared_expected' : 'mismatch',
        };
        if (!ok) {
          mismatches.push(`Table ${def.name}: expected 0 rows (--rekey-cleared-secrets), found ${dstRows.length}`);
        }
        continue;
      }

      const srcDigest = tableDigest(def, srcRows);
      const dstDigest = tableDigest(def, dstRows);
      const countOk = srcRows.length === dstRows.length;
      const digestOk = srcDigest === dstDigest;
      tableReport[def.name] = {
        sourceCount: srcRows.length,
        targetCount: dstRows.length,
        digestMatch: digestOk,
        status: countOk && digestOk ? 'match' : 'mismatch',
      };
      if (!countOk) {
        mismatches.push(`Table ${def.name}: row count mismatch (source=${srcRows.length}, target=${dstRows.length})`);
      } else if (!digestOk) {
        mismatches.push(`Table ${def.name}: content digest mismatch (${srcRows.length} rows)`);
      }
    }

    const sourceWorkspaces = summarizeWorkspaces(sourceTables);
    if (JSON.stringify(sourceWorkspaces) !== JSON.stringify(targetWorkspaces)) {
      mismatches.push('Workspace customer/billing reconciliation summary differs between source and target');
    }
  } else {
    for (const def of TABLES) {
      const dstRows = targetTables[def.name] || [];
      tableReport[def.name] = {
        targetCount: dstRows.length,
        digest: tableDigest(def, dstRows),
      };
    }
  }

  for (const err of targetAudit.errors) {
    mismatches.push(`target: ${err}`);
  }

  const report = {
    ok: mismatches.length === 0,
    mode: opts.targetOnly ? 'target-only' : 'compare',
    rekeyClearedSecrets: opts.rekeyClearedSecrets,
    tablesChecked: TABLES.length,
    mismatches,
    warnings: targetAudit.warnings,
    workspaces: targetWorkspaces,
    tables: tableReport,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Verification ${report.ok ? 'PASSED' : 'FAILED'} (${report.mode}, ${TABLES.length} tables)`);
    for (const [wsId, ws] of Object.entries(targetWorkspaces)) {
      console.log(`Workspace ${wsId}: revision=${ws.revision}, leads=${ws.billing?.leadCount ?? 'N/A'}, invoices=${ws.billing?.invoiceCount ?? 'N/A'}, sampleMode=${ws.billing?.sampleMode}`);
      for (const p of Object.values(ws.billing?.periods || {})) {
        console.log(`  Period ${p.period}: leads=${p.leadCount} (platform=${p.platformCount}, own=${p.ownCount}, accepted=${p.acceptedCount}, disputed=${p.disputedCount}), sub=${p.subscription}, leadFee=${p.leadTotal}, total=${p.total}, locked=${p.locked}`);
      }
    }
    for (const w of report.warnings) console.log(`WARN: ${w}`);
    for (const m of report.mismatches) console.error(`ERROR: ${m}`);
  }

  if (!report.ok) process.exitCode = 1;
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
