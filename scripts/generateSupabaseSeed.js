import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  mapSubcenterToDb,
  mapVillageMasterToDb,
  mapEmployeeToDb,
  mapTransferToDb,
  mapMonthToDb,
  mapBsRowToDb,
  mapVillageDetailToDb,
  mapDengueToDb,
  mapWaterSourceToDb,
  mapSampleDispatchToDb,
  mapRetestToDb,
  mapAuditLogToDb
} from '../services/supabaseStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function sqlLit(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : '0';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'object') {
    const json = JSON.stringify(val).replace(/'/g, "''");
    return `'${json}'::jsonb`;
  }
  return `'${String(val).replace(/'/g, "''")}'`;
}

function buildInsertStatements(table, rows, conflictCol, chunkSize = 200) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const colList = cols.map(c => `"${c}"`).join(', ');
  const updateCols = cols
    .filter(c => c !== conflictCol)
    .map(c => `"${c}" = EXCLUDED."${c}"`)
    .join(', ');

  const parts = [`\n-- ${table} (${rows.length} rows)`];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const values = chunk
      .map(r => `  (${cols.map(c => sqlLit(r[c])).join(', ')})`)
      .join(',\n');
    parts.push(
      `INSERT INTO public.${table} (${colList})\nVALUES\n${values}\nON CONFLICT ("${conflictCol}") DO UPDATE SET ${updateCols};`
    );
  }
  return parts.join('\n') + '\n';
}

function loadJson(rel) {
  const full = path.join(rootDir, rel);
  if (!fs.existsSync(full)) return {};
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function dedupeBy(rows, keyFn) {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (k) map.set(k, r);
  }
  return Array.from(map.values());
}

const nvbdcp = loadJson('data/db.json');
const nwbdcp = loadJson('data/nwbdcp_db.json');

const subcenters = dedupeBy((nvbdcp.subcenterMaster || []).map(mapSubcenterToDb), r => r.id);
const villages = dedupeBy((nvbdcp.villagesMaster || []).map(mapVillageMasterToDb), r => r.id);
const employees = dedupeBy((nvbdcp.employeeMaster || []).map(mapEmployeeToDb), r => r.id);
const transfers = dedupeBy((nvbdcp.transferHistory || []).map(mapTransferToDb), r => r.id);
const months = dedupeBy((nvbdcp.monthMaster || []).map((m, i) => mapMonthToDb(m, i)), r => r.id);
const bsEntries = dedupeBy(
  (nvbdcp.bsDataEntry || []).filter(r => Array.isArray(r) && r[0]).map(mapBsRowToDb),
  r => r.id
);
const villageDetails = dedupeBy(
  (nvbdcp.villageDetails || []).filter(r => Array.isArray(r) && r[0]).map(mapVillageDetailToDb),
  r => r.row_key
);
const dengue = dedupeBy((nvbdcp.dengueChikungunyaEntries || []).map(mapDengueToDb), r => r.id);
const waterSources = dedupeBy((nwbdcp.waterSources || []).map(mapWaterSourceToDb), r => r.id);
const dispatches = dedupeBy((nwbdcp.sampleDispatches || []).map(mapSampleDispatchToDb), r => r.sample_id);
const retests = dedupeBy((nwbdcp.retests || []).map(mapRetestToDb), r => r.retest_id);
const auditLogs = dedupeBy((nwbdcp.auditLogs || []).map(mapAuditLogToDb), r => r.id);
const configs = nvbdcp.googleSheetConfig
  ? [{ config_key: 'googleSheetConfig', config_value: nvbdcp.googleSheetConfig, updated_at: new Date().toISOString() }]
  : [];

let sql = `-- =========================================================================\n`;
sql += `-- PHC Bhada NVBDCP & NWBDCP — Complete Supabase Seed Data SQL\n`;
sql += `-- Generated from data/db.json and data/nwbdcp_db.json\n`;
sql += `-- Run AFTER supabase/migrations/0001_initial_schema.sql\n`;
sql += `-- =========================================================================\n`;
sql += `BEGIN;\n`;
sql += buildInsertStatements('subcenter_master', subcenters, 'id');
sql += buildInsertStatements('villages_master', villages, 'id');
sql += buildInsertStatements('employee_master', employees, 'id');
sql += buildInsertStatements('transfer_history', transfers, 'id');
sql += buildInsertStatements('month_master', months, 'id');
sql += buildInsertStatements('bs_data_entry', bsEntries, 'id');
sql += buildInsertStatements('village_details', villageDetails, 'row_key');
sql += buildInsertStatements('dengue_chikungunya_entries', dengue, 'id');
sql += buildInsertStatements('app_config', configs, 'config_key');
sql += buildInsertStatements('nwbdcp_water_sources', waterSources, 'id');
sql += buildInsertStatements('nwbdcp_sample_dispatches', dispatches, 'sample_id');
sql += buildInsertStatements('nwbdcp_retests', retests, 'retest_id');
sql += buildInsertStatements('nwbdcp_audit_logs', auditLogs, 'id');
sql += `\nCOMMIT;\n`;

const outDir = path.join(rootDir, 'supabase');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, '0002_seed_data.sql');
fs.writeFileSync(outPath, sql, 'utf8');

console.log('✅ Generated supabase/0002_seed_data.sql');
console.log({
  subcenters: subcenters.length,
  villages: villages.length,
  employees: employees.length,
  transfers: transfers.length,
  months: months.length,
  bsEntries: bsEntries.length,
  villageDetails: villageDetails.length,
  dengue: dengue.length,
  configs: configs.length,
  waterSources: waterSources.length,
  dispatches: dispatches.length,
  retests: retests.length,
  auditLogs: auditLogs.length,
  bytes: Buffer.byteLength(sql, 'utf8')
});
