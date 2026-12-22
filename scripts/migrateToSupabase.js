import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isSupabaseConfigured,
  getSupabaseClient,
  transferAllDataToSupabase
} from '../services/supabaseStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadJsonIfExists(relPath) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) return {};
  const raw = fs.readFileSync(fullPath, 'utf8');
  return raw.trim() ? JSON.parse(raw) : {};
}

async function verifyCounts(client) {
  const tables = [
    'subcenter_master',
    'villages_master',
    'employee_master',
    'transfer_history',
    'month_master',
    'bs_data_entry',
    'village_details',
    'dengue_chikungunya_entries',
    'app_config',
    'nwbdcp_water_sources',
    'nwbdcp_sample_dispatches',
    'nwbdcp_retests',
    'nwbdcp_audit_logs'
  ];

  console.log('\n📊 Verifying row counts in Supabase:');
  for (const table of tables) {
    const { count, error } = await client
      .from(table)
      .select('*', { count: 'exact', head: true });
    if (error) {
      console.error(`  ❌ ${table}: ${error.message}`);
    } else {
      console.log(`  ✅ ${table}: ${count} rows`);
    }
  }
}

async function main() {
  if (!isSupabaseConfigured()) {
    console.error('❌ SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set before running migration.');
    console.error('   Example: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run migrate:supabase');
    process.exit(1);
  }

  console.log('📖 Reading legacy snapshot files for one-time migration...');
  const nvbdcp = loadJsonIfExists('data/db.json');
  const nwbdcp = loadJsonIfExists('data/nwbdcp_db.json');

  const payload = {
    subcenterMaster: nvbdcp.subcenterMaster || [],
    villagesMaster: nvbdcp.villagesMaster || [],
    employeeMaster: nvbdcp.employeeMaster || [],
    transferHistory: nvbdcp.transferHistory || [],
    monthMaster: nvbdcp.monthMaster || [],
    bsDataEntry: nvbdcp.bsDataEntry || [],
    villageDetails: nvbdcp.villageDetails || [],
    dengueChikungunyaEntries: nvbdcp.dengueChikungunyaEntries || [],
    googleSheetConfig: nvbdcp.googleSheetConfig || null,
    waterSources: nwbdcp.waterSources || [],
    sampleDispatches: nwbdcp.sampleDispatches || [],
    retests: nwbdcp.retests || [],
    auditLogs: nwbdcp.auditLogs || []
  };

  console.log('🚀 Transferring all records to Supabase PostgreSQL...');
  const res = await transferAllDataToSupabase(payload);
  if (!res.success) {
    console.error('❌ Migration failed:', res.error);
    process.exit(1);
  }

  console.log('\n✅ Migration completed successfully!');
  console.log(JSON.stringify(res.results, null, 2));

  const client = getSupabaseClient();
  await verifyCounts(client);
  console.log('\nℹ️  After confirming row counts match your data, you may delete data/db.json and data/nwbdcp_db.json.');
}

main().catch(err => {
  console.error('❌ Unexpected migration error:', err);
  process.exit(1);
});
