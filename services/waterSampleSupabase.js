/**
 * Independent Supabase Repository — Dual Water Sample Testing Workflow
 *
 * STRICT ISOLATION:
 *   - Writes ONLY to the 4 independent Water Sample Workflow tables:
 *       public.water_sample_workflow
 *       public.water_sample_examinations
 *       public.water_sample_reports
 *       public.water_sample_activity_log
 *   - Reads existing Subcenters and Water Sources strictly READ-ONLY.
 *   - Never alters, writes to, or deletes from any NVBDCP or legacy NWBDCP table.
 */

import { createClient } from '@supabase/supabase-js';

export const WATER_SAMPLE_TABLES = Object.freeze({
  workflow: 'water_sample_workflow',
  examinations: 'water_sample_examinations',
  reports: 'water_sample_reports',
  activityLog: 'water_sample_activity_log'
});

export const CHEMICAL_RESULTS_TABLE = 'water_sample_chemical_results';

const READ_ONLY_SUBCENTER_TABLES = ['NVBDCP_Subcenters', 'subcenter_master'];
const READ_ONLY_WATER_SOURCE_TABLES = ['NWBDCP_WaterSources', 'nwbdcp_water_sources'];

let cachedClient = null;
let cachedKey = '';

export function isWaterSampleSupabaseConfigured() {
  return Boolean(
    String(process.env.SUPABASE_URL || '').trim() &&
    String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
  );
}

export function isTableMissingError(err) {
  const text = `${err?.code || ''} ${err?.message || ''}`;
  return /PGRST205|42P01|Could not find the table|relation .* does not exist/i.test(text);
}

function makeRepoError(message, code = 'SUPABASE_ERROR', statusCode = 500) {
  const err = new Error(message);
  err.code = code;
  err.statusCode = statusCode;
  return err;
}

export function getWaterSampleSupabaseClient() {
  const url = String(process.env.SUPABASE_URL || '').trim();
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key) {
    throw makeRepoError(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.',
      'SUPABASE_NOT_CONFIGURED',
      503
    );
  }
  const cacheSig = `${url}::${key.slice(-8)}`;
  if (!cachedClient || cachedKey !== cacheSig) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    cachedKey = cacheSig;
  }
  return cachedClient;
}

function wrapDbError(err, tableName) {
  if (isTableMissingError(err)) {
    return makeRepoError(
      `Table '${tableName}' does not exist yet. Review and execute 0003_water_sample_workflow.sql and 0004_dual_water_testing.sql in Supabase SQL Editor.`,
      'MIGRATION_REQUIRED',
      503
    );
  }
  if (err?.code === '23505') {
    return makeRepoError(
      `Duplicate record rejected by database constraint (${err.message}).`,
      'DUPLICATE_RECORD',
      409
    );
  }
  return makeRepoError(err?.message || `Database error on ${tableName}`, err?.code || 'DB_ERROR', 500);
}

export async function checkWaterSampleMigrationStatus() {
  if (!isWaterSampleSupabaseConfigured()) {
    return {
      supabaseConfigured: false,
      migrationApplied: false,
      missingTables: Object.values(WATER_SAMPLE_TABLES),
      message: 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server environment variables.'
    };
  }
  const client = getWaterSampleSupabaseClient();
  const missingTables = [];
  for (const tbl of Object.values(WATER_SAMPLE_TABLES)) {
    const { error } = await client.from(tbl).select('id').limit(1);
    if (error && isTableMissingError(error)) {
      missingTables.push(tbl);
    } else if (error) {
      return {
        supabaseConfigured: true,
        migrationApplied: false,
        missingTables,
        message: error.message
      };
    }
  }
  const chemCheck = await client.from(CHEMICAL_RESULTS_TABLE).select('id').limit(1);
  const chemicalTableReady = !chemCheck.error;
  if (chemCheck.error && isTableMissingError(chemCheck.error)) {
    missingTables.push(CHEMICAL_RESULTS_TABLE);
  }
  return {
    supabaseConfigured: true,
    migrationApplied: missingTables.filter((t) => t !== CHEMICAL_RESULTS_TABLE).length === 0,
    chemicalTableReady,
    missingTables,
    message: missingTables.length === 0
      ? 'All Dual Water Testing & Chemical Results tables are ready.'
      : `Run pending SQL migrations (0003/0004/0005) to create: ${missingTables.join(', ')}`
  };
}

export async function fetchReadOnlySubcenters() {
  const client = getWaterSampleSupabaseClient();
  for (const table of READ_ONLY_SUBCENTER_TABLES) {
    const { data, error } = await client.from(table).select('*').order('name', { ascending: true });
    if (!error) {
      return (data || []).map((row) => ({
        id: String(row.id || ''),
        name: String(row.name || ''),
        headquarter: String(row.headquarter || ''),
        contactPerson: String(row.contact_person || ''),
        contactPhone: String(row.contact_phone || ''),
        villages: Array.isArray(row.villages) ? row.villages : []
      }));
    }
    if (!isTableMissingError(error)) throw wrapDbError(error, table);
  }
  return [];
}

export async function fetchReadOnlyWaterSources({ subcenter = '' } = {}) {
  const client = getWaterSampleSupabaseClient();
  const cleanSub = String(subcenter || '').trim();
  for (const table of READ_ONLY_WATER_SOURCE_TABLES) {
    let query = client.from(table).select('*').order('village', { ascending: true });
    if (cleanSub) query = query.ilike('subcenter', cleanSub);
    const { data, error } = await query;
    if (!error) {
      return (data || []).map((row) => ({
        id: String(row.id || ''),
        sourceCode: String(row.source_code || row.source_id || ''),
        sourceId: String(row.source_id || row.source_code || ''),
        subcenter: String(row.subcenter || ''),
        village: String(row.village || ''),
        sourceName: String(row.source_name || ''),
        sourceType: String(row.source_type || ''),
        ownership: String(row.ownership || ''),
        status: String(row.status || 'Active'),
        location: String(row.location || '')
      }));
    }
    if (!isTableMissingError(error)) throw wrapDbError(error, table);
  }
  return [];
}

export async function listWorkflowSamples(filters = {}) {
  const client = getWaterSampleSupabaseClient();
  let query = client.from(WATER_SAMPLE_TABLES.workflow).select('*').order('created_at', { ascending: false });
  if (filters.subcenterId) query = query.eq('subcenter_id', String(filters.subcenterId).trim());
  if (filters.status) query = query.eq('status', String(filters.status).trim());
  if (filters.fromDate) query = query.gte('collection_date', String(filters.fromDate).trim());
  if (filters.toDate) query = query.lte('collection_date', String(filters.toDate).trim());
  const { data, error } = await query;
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.workflow);
  return data || [];
}

export async function getWorkflowSampleById(sampleId) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.workflow)
    .select('*')
    .eq('sample_id', String(sampleId || '').trim())
    .maybeSingle();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.workflow);
  return data || null;
}

export async function insertWorkflowSamples(records) {
  if (!Array.isArray(records) || records.length === 0) return [];
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client.from(WATER_SAMPLE_TABLES.workflow).insert(records).select('*');
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.workflow);
  return data || [];
}

export async function updateWorkflowSample(sampleId, patch) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.workflow)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('sample_id', String(sampleId || '').trim())
    .select('*')
    .single();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.workflow);
  return data;
}

// --- Independent Examinations CRUD ---
export async function listExaminations({ sampleId = '', examinationType = '', status = '' } = {}) {
  const client = getWaterSampleSupabaseClient();
  let query = client.from(WATER_SAMPLE_TABLES.examinations).select('*').order('examination_id', { ascending: true });
  if (sampleId) query = query.eq('sample_id', String(sampleId).trim());
  if (examinationType) query = query.eq('examination_type', String(examinationType).trim());
  if (status) query = query.eq('status', String(status).trim());
  const { data, error } = await query;
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.examinations);
  return data || [];
}

export async function getExaminationById(examinationId) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.examinations)
    .select('*')
    .eq('examination_id', String(examinationId || '').trim())
    .maybeSingle();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.examinations);
  return data || null;
}

export async function getExaminationsByIds(examIds) {
  const ids = [...new Set((examIds || []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (ids.length === 0) return [];
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.examinations)
    .select('*')
    .in('examination_id', ids)
    .order('examination_id', { ascending: true });
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.examinations);
  return data || [];
}

export async function insertExaminations(records) {
  if (!Array.isArray(records) || records.length === 0) return [];
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client.from(WATER_SAMPLE_TABLES.examinations).insert(records).select('*');
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.examinations);
  return data || [];
}

export async function updateExamination(examinationId, patch) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.examinations)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('examination_id', String(examinationId || '').trim())
    .select('*')
    .single();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.examinations);
  return data;
}

// --- Reports Metadata CRUD (No Base64) ---
export async function getActiveReportByExaminationId(examinationId) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.reports)
    .select('*')
    .eq('examination_id', String(examinationId || '').trim())
    .eq('is_active', true)
    .maybeSingle();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
  return data || null;
}

export async function getReportByDriveFileId(driveFileId) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.reports)
    .select('*')
    .eq('drive_file_id', String(driveFileId || '').trim())
    .maybeSingle();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
  return data || null;
}

export async function listWorkflowReports({ sampleId = '', examinationId = '', examinationType = '', activeOnly = true } = {}) {
  const client = getWaterSampleSupabaseClient();
  let query = client.from(WATER_SAMPLE_TABLES.reports).select('*').order('upload_date', { ascending: false });
  if (sampleId) query = query.eq('sample_id', String(sampleId).trim());
  if (examinationId) query = query.eq('examination_id', String(examinationId).trim());
  if (examinationType) query = query.eq('examination_type', String(examinationType).trim());
  if (activeOnly) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
  return data || [];
}

export async function insertWorkflowReportMetadata(record) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client.from(WATER_SAMPLE_TABLES.reports).insert(record).select('*').single();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
  return data;
}

export async function deactivateActiveReportsForExamination(examinationId, actor, reason = '') {
  const client = getWaterSampleSupabaseClient();
  const { error } = await client
    .from(WATER_SAMPLE_TABLES.reports)
    .update({
      is_active: false,
      replacement_reason: String(reason || 'Replaced by newer report'),
      deleted_by: String(actor || 'PHC Staff'),
      updated_at: new Date().toISOString()
    })
    .eq('examination_id', String(examinationId || '').trim())
    .eq('is_active', true);
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
}

export async function markReportDeleted(driveFileId, actor) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.reports)
    .update({
      is_active: false,
      deleted_at: new Date().toISOString(),
      deleted_by: String(actor || 'Admin'),
      updated_at: new Date().toISOString()
    })
    .eq('drive_file_id', String(driveFileId || '').trim())
    .select('*')
    .single();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.reports);
  return data;
}

export async function appendActivityLog(entry) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(WATER_SAMPLE_TABLES.activityLog)
    .insert({
      sample_id: String(entry.sampleId || ''),
      examination_id: String(entry.examinationId || ''),
      examination_type: String(entry.examinationType || ''),
      status_from: String(entry.statusFrom || ''),
      status_to: String(entry.statusTo || ''),
      action: String(entry.action || ''),
      details: String(entry.details || ''),
      metadata: entry.metadata && typeof entry.metadata === 'object' ? entry.metadata : {},
      actor: String(entry.actor || 'PHC Staff')
    })
    .select('*')
    .single();
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.activityLog);
  return data;
}

export async function listActivityLog({ sampleId = '', examinationId = '', limit = 150 } = {}) {
  const client = getWaterSampleSupabaseClient();
  let query = client
    .from(WATER_SAMPLE_TABLES.activityLog)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));
  if (sampleId) query = query.eq('sample_id', String(sampleId).trim());
  if (examinationId) query = query.eq('examination_id', String(examinationId).trim());
  const { data, error } = await query;
  if (error) throw wrapDbError(error, WATER_SAMPLE_TABLES.activityLog);
  return data || [];
}

// --- Structured Chemical Lab Results (BIS 10500:2012 / DPHL Latur) ---
export async function getChemicalResultByExamId(examinationId) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(CHEMICAL_RESULTS_TABLE)
    .select('*')
    .eq('examination_id', String(examinationId || '').trim())
    .maybeSingle();
  if (error) throw wrapDbError(error, CHEMICAL_RESULTS_TABLE);
  return data || null;
}

export async function listChemicalResults() {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(CHEMICAL_RESULTS_TABLE)
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw wrapDbError(error, CHEMICAL_RESULTS_TABLE);
  return data || [];
}

export async function upsertChemicalResult(record) {
  const client = getWaterSampleSupabaseClient();
  const { data, error } = await client
    .from(CHEMICAL_RESULTS_TABLE)
    .upsert({ ...record, updated_at: new Date().toISOString() }, { onConflict: 'examination_id' })
    .select('*')
    .single();
  if (error) throw wrapDbError(error, CHEMICAL_RESULTS_TABLE);
  return data;
}
