import { createClient } from '@supabase/supabase-js';

const MARATHI_MONTHS = [
  'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
  'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
];

const DEFAULT_STORAGE_BUCKET = 'nwbdcp-reports';
const PAGE_SIZE = 1000;
const UPSERT_CHUNK_SIZE = 400;

// Exact table names in the user's Supabase PostgreSQL project
export const SUPABASE_TABLES = {
  subcenters: 'NVBDCP_Subcenters',
  villages: 'NVBDCP_Villages',
  employees: 'NVBDCP_Employees',
  monthMaster: 'NVBDCP_MonthMaster',
  bsDataEntry: 'NVBDCP_BsDataEntry',
  villageDetails: 'NVBDCP_VillageDetails',
  dengue: 'NVBDCP_DengueChikungunya',
  transferHistory: 'NVBDCP_TransferHistory',
  waterSources: 'NWBDCP_WaterSources',
  sampleDispatches: 'NWBDCP_DispatchedSamples',
  sampleResults: 'NWBDCP_SampleResults',
  retests: 'NWBDCP_Retests',
  auditLogs: 'NWBDCP_AuditLogs',
  files: 'nwbdcp_files',
  fileAuditLogs: 'nwbdcp_file_audit_logs'
};

let cachedClient = null;
let cachedConfigKey = '';

export function classifySupabaseKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return 'missing';
  if (key.startsWith('sb_publishable_')) return 'publishable';
  if (key.startsWith('sb_secret_')) return 'secret';
  if (key.startsWith('eyJ')) return 'jwt';
  return 'unknown';
}

export function isSchemaMissingError(errOrMessage) {
  const msg = typeof errOrMessage === 'string'
    ? errOrMessage
    : `${errOrMessage?.code || ''} ${errOrMessage?.message || ''}`;
  return /PGRST205|Could not find the table|relation .* does not exist/i.test(msg);
}

export function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const storageBucket = String(process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_STORAGE_BUCKET).trim() || DEFAULT_STORAGE_BUCKET;
  return { url, serviceRoleKey, storageBucket, keyType: classifySupabaseKey(serviceRoleKey) };
}

export function isSupabaseConfigured() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  return Boolean(url && serviceRoleKey);
}

export function getSupabaseClient() {
  const { url, serviceRoleKey } = getSupabaseConfig();
  if (!url || !serviceRoleKey) {
    return null;
  }
  const key = `${url}::${serviceRoleKey.slice(-8)}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    cachedConfigKey = key;
  }
  return cachedClient;
}

export function assertSupabaseConfigured() {
  const client = getSupabaseClient();
  if (!client) {
    const err = new Error(
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.'
    );
    err.code = 'SUPABASE_NOT_CONFIGURED';
    err.statusCode = 503;
    throw err;
  }
  return client;
}

export async function verifySupabaseSchema() {
  const client = assertSupabaseConfigured();
  const { error } = await client.from(SUPABASE_TABLES.subcenters).select('id').limit(1);
  if (error) {
    if (isSchemaMissingError(error)) {
      const err = new Error(
        `Supabase table '${SUPABASE_TABLES.subcenters}' is missing (PGRST205). Verify the NVBDCP/NWBDCP tables exist in your Supabase database.`
      );
      err.code = 'SUPABASE_SCHEMA_MISSING';
      err.statusCode = 503;
      throw err;
    }
    throw new Error(`Supabase schema check failed: ${error.message}`);
  }
  return true;
}

// =========================================================================
// PURE HELPERS & LOSSLESS ROW MAPPERS (Tested with node:test)
// =========================================================================

export function toIsoString(val, fallback = null) {
  if (!val) return fallback;
  if (val instanceof Date) return isNaN(val.getTime()) ? fallback : val.toISOString();
  const str = String(val).trim();
  if (!str) return fallback;
  const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (mIso) {
    const d = new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0);
    return isNaN(d.getTime()) ? fallback : d.toISOString();
  }
  const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (mDmy) {
    const d = new Date(parseInt(mDmy[3], 10), parseInt(mDmy[2], 10) - 1, parseInt(mDmy[1], 10), 12, 0, 0);
    return isNaN(d.getTime()) ? fallback : d.toISOString();
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

export function toInt(val, fallback = 0) {
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? fallback : n;
}

export function deriveEmployeeCategory(designation = '', explicit = '') {
  if (explicit) return String(explicit);
  const d = String(designation || '');
  const low = d.toLowerCase();
  if (d.includes('आशा') || low.includes('asha')) return 'ASHA';
  if (d.includes('सेविका') || low.includes('anm')) return 'ANM';
  if (d.includes('वैद्यकीय') || d.includes('प्रा.आ.केंद्र') || low.includes('opd') || low.includes('mo')) return 'MO';
  return 'MPW';
}

function toAsciiYearStr(val) {
  const dev = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val || '').replace(/[०-९]/g, d => {
    const idx = dev.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function getMonthDocId(monthNameOrIdx) {
  if (typeof monthNameOrIdx === 'number' && monthNameOrIdx >= 0 && monthNameOrIdx < 12) {
    return `MONTH_2026_${String(monthNameOrIdx + 1).padStart(2, '0')}`;
  }
  const str = String(monthNameOrIdx || '');
  if (/^MONTH_\d{4}_\d{2}$/i.test(str.trim())) {
    return str.trim().toUpperCase();
  }
  const ascii = toAsciiYearStr(str);
  const yearMatch = ascii.match(/\b(20\d{2})\b/);
  const yr = yearMatch ? yearMatch[1] : '2026';
  for (let i = 0; i < MARATHI_MONTHS.length; i++) {
    if (str.includes(MARATHI_MONTHS[i])) {
      return `MONTH_${yr}_${String(i + 1).padStart(2, '0')}`;
    }
  }
  return `MONTH_${str.replace(/\s+/g, '_').slice(0, 48)}`;
}

export function getMonthSortOrder(monthNameOrIdx) {
  if (typeof monthNameOrIdx === 'number' && monthNameOrIdx >= 0 && monthNameOrIdx < 12) {
    return monthNameOrIdx + 1;
  }
  const str = String(monthNameOrIdx || '');
  for (let i = 0; i < MARATHI_MONTHS.length; i++) {
    if (str.includes(MARATHI_MONTHS[i])) {
      return i + 1;
    }
  }
  const match = str.match(/(\d{2})$/);
  return match ? toInt(match[1], 0) : 0;
}

export function getMonthChronologicalOrder(monthName) {
  const str = String(monthName || '');
  const ascii = toAsciiYearStr(str);
  const yearMatch = ascii.match(/\b(20\d{2})\b/);
  const yr = yearMatch ? parseInt(yearMatch[1], 10) : 2026;
  const idx = getMonthSortOrder(str);
  return (yr * 100) + idx;
}

export function makeVillageDetailKey(v) {
  if (!Array.isArray(v)) return '';
  const bsId = String(v[0] || '').trim();
  const village = String(v[3] || '').trim();
  return `${bsId}__${village}`;
}

export function mapBsRowToDb(row) {
  return {
    id: String(row[0] || '').trim(),
    date: toIsoString(row[1], new Date().toISOString()),
    upkendra: String(row[2] || ''),
    employee_name: String(row[3] || ''),
    designation: String(row[4] || ''),
    bs_code: String(row[5] || ''),
    bundle_number: String(row[6] || ''),
    pasun: toInt(row[7], 0),
    paraynt: toInt(row[8], 0),
    total: toInt(row[9], 0),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToBsRow(d) {
  return [
    d.id,
    d.date,
    d.upkendra || '',
    d.employee_name || '',
    d.designation || '',
    d.bs_code || '',
    d.bundle_number || '',
    toInt(d.pasun, 0),
    toInt(d.paraynt, 0),
    toInt(d.total, 0)
  ];
}

export function mapVillageDetailToDb(v) {
  return {
    id: makeVillageDetailKey(v),
    bs_id: String(v[0] || '').trim(),
    employee_name: String(v[1] || ''),
    date: toIsoString(v[2], new Date().toISOString()),
    village_name: String(v[3] || ''),
    sample_count: toInt(v[4], 0),
    male_count: toInt(v[5], 0),
    female_count: toInt(v[6], 0),
    upkendra: String(v[7] || ''),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToVillageDetail(d) {
  return [
    d.bs_id,
    d.employee_name || '',
    d.date,
    d.village_name || '',
    toInt(d.sample_count, 0),
    toInt(d.male_count, 0),
    toInt(d.female_count, 0),
    d.upkendra || ''
  ];
}

export function mapSubcenterToDb(sc) {
  return {
    id: String(sc.id || `SC_${sc.name || Date.now()}`),
    name: String(sc.name || ''),
    headquarter: String(sc.headquarter || ''),
    contact_person: String(sc.contactPerson || ''),
    contact_phone: String(sc.contactPhone || ''),
    population: toInt(sc.population, 0),
    houses: toInt(sc.houses, 0),
    villages: Array.isArray(sc.villages) ? sc.villages : [],
    updated_at: new Date().toISOString()
  };
}

export function mapDbToSubcenter(d) {
  return {
    id: d.id,
    name: d.name || '',
    headquarter: d.headquarter || '',
    contactPerson: d.contact_person || '',
    contactPhone: d.contact_phone || '',
    population: toInt(d.population, 0),
    houses: toInt(d.houses, 0),
    villages: Array.isArray(d.villages) ? d.villages : [],
    updatedAt: d.updated_at || null
  };
}

export function mapVillageMasterToDb(v) {
  const pop = toInt(v.population, 0);
  const houses = toInt(v.houses != null ? v.houses : v.households, pop > 0 ? Math.round(pop / 5) : 0);
  const target = toInt(v.annualSmearTarget != null ? v.annualSmearTarget : v.target, Math.round(pop * 0.1));
  return {
    id: String(v.id || `VIL_${v.villageName || Date.now()}`),
    subcenter: String(v.subcenter || ''),
    gram_panchayat: String(v.gramPanchayat || v.grampanchayat || v.gram_panchayat || '').trim(),
    village_name: String(v.villageName || v.name || ''),
    population: pop,
    houses,
    households: houses,
    annual_smear_target: target,
    asha_name: String(v.ashaName || v.ashaWorker || ''),
    assigned_employees: Array.isArray(v.assignedEmployees) ? v.assignedEmployees : [],
    updated_at: new Date().toISOString()
  };
}

export function mapDbToVillageMaster(d) {
  const pop = toInt(d.population, 0);
  const houses = toInt(d.houses != null ? d.houses : d.households, pop > 0 ? Math.round(pop / 5) : 0);
  return {
    id: d.id,
    subcenter: d.subcenter || '',
    gramPanchayat: d.gram_panchayat || '',
    villageName: d.village_name || '',
    population: pop,
    houses,
    households: houses,
    annualSmearTarget: toInt(d.annual_smear_target, Math.round(pop * 0.1)),
    ashaName: d.asha_name || '',
    assignedEmployees: Array.isArray(d.assigned_employees) ? d.assigned_employees : [],
    updatedAt: d.updated_at || null
  };
}

export function mapEmployeeToDb(emp) {
  return {
    id: String(emp.id || `EMP_${emp.bsCode || emp.employeeName || Date.now()}`),
    upkendra: String(emp.upkendra || ''),
    employee_name: String(emp.employeeName || ''),
    designation: String(emp.designation || ''),
    bs_code: String(emp.bsCode || ''),
    mobile: String(emp.mobile || ''),
    village_list: Array.isArray(emp.villageList) ? emp.villageList : [],
    updated_at: new Date().toISOString()
  };
}

export function mapDbToEmployee(d) {
  return {
    id: d.id,
    upkendra: d.upkendra || '',
    employeeName: d.employee_name || '',
    designation: d.designation || '',
    category: deriveEmployeeCategory(d.designation, d.category),
    bsCode: d.bs_code || '',
    mobile: d.mobile || '',
    villageList: Array.isArray(d.village_list) ? d.village_list : [],
    updatedAt: d.updated_at || null
  };
}

export function mapMonthToDb(m) {
  return {
    name: String(m.name || ''),
    f1_start: toIsoString(m.f1Start),
    f1_end: toIsoString(m.f1End),
    f2_start: toIsoString(m.f2Start),
    f2_end: toIsoString(m.f2End),
    new_opd: toInt(m.newOpd, 0),
    prog_new_opd: toInt(m.progNewOpd, 0),
    mpw_fn1: toInt(m.mpwFn1, 0),
    mpw_fn2: toInt(m.mpwFn2, 0),
    mpw_home_visits: toInt(m.mpwHomeVisits, 0),
    prog_mpw_fn1: toInt(m.progMpwFn1, 0),
    prog_mpw_fn2: toInt(m.progMpwFn2, 0),
    prog_mpw_home_visits: toInt(m.progMpwHomeVisits, 0),
    anm_fn1: toInt(m.anmFn1, 0),
    anm_fn2: toInt(m.anmFn2, 0),
    anm_home_visits: toInt(m.anmHomeVisits, 0),
    prog_anm_fn1: toInt(m.progAnmFn1, 0),
    prog_anm_fn2: toInt(m.progAnmFn2, 0),
    prog_anm_home_visits: toInt(m.progAnmHomeVisits, 0),
    asha_home_visits: toInt(m.ashaHomeVisits, 0),
    prog_asha_home_visits: toInt(m.progAshaHomeVisits, 0),
    fever_cases: toInt(m.feverCases, 0),
    prog_fever_cases: toInt(m.progFeverCases, 0),
    blood_smears: toInt(m.bloodSmears, 0),
    prog_blood_smears: toInt(m.progBloodSmears, 0),
    blood_smears_manual: Boolean(m.bloodSmearsManual),
    treated_cases: toInt(m.treatedCases, 0),
    prog_treated_cases: toInt(m.progTreatedCases, 0),
    chloroquine_spent: toInt(m.chloroquineSpent, 0),
    prog_chloroquine_spent: toInt(m.progChloroquineSpent, 0),
    prior_opd_sum: toInt(m.priorOpdSum, 0),
    prior_fever_sum: toInt(m.priorFeverSum, 0),
    prior_smears_sum: toInt(m.priorSmearsSum, 0),
    prior_treated_sum: toInt(m.priorTreatedSum, 0),
    prior_cq_sum: toInt(m.priorCqSum, 0),
    prior_mpw_fn1_sum: toInt(m.priorMpwFn1Sum, 0),
    prior_mpw_fn2_sum: toInt(m.priorMpwFn2Sum, 0),
    prior_mpw_sum: toInt(m.priorMpwSum, 0),
    prior_anm_fn1_sum: toInt(m.priorAnmFn1Sum, 0),
    prior_anm_fn2_sum: toInt(m.priorAnmFn2Sum, 0),
    prior_anm_sum: toInt(m.priorAnmSum, 0),
    prior_asha_sum: toInt(m.priorAshaSum, 0),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToMonth(d) {
  return {
    id: getMonthDocId(d.name),
    sortOrder: getMonthSortOrder(d.name),
    name: d.name || '',
    f1Start: d.f1_start || null,
    f1End: d.f1_end || null,
    f2Start: d.f2_start || null,
    f2End: d.f2_end || null,
    newOpd: toInt(d.new_opd, 0),
    progNewOpd: toInt(d.prog_new_opd, 0),
    mpwFn1: toInt(d.mpw_fn1, 0),
    mpwFn2: toInt(d.mpw_fn2, 0),
    mpwHomeVisits: toInt(d.mpw_home_visits, 0),
    progMpwFn1: toInt(d.prog_mpw_fn1, 0),
    progMpwFn2: toInt(d.prog_mpw_fn2, 0),
    progMpwHomeVisits: toInt(d.prog_mpw_home_visits, 0),
    anmFn1: toInt(d.anm_fn1, 0),
    anmFn2: toInt(d.anm_fn2, 0),
    anmHomeVisits: toInt(d.anm_home_visits, 0),
    progAnmFn1: toInt(d.prog_anm_fn1, 0),
    progAnmFn2: toInt(d.prog_anm_fn2, 0),
    progAnmHomeVisits: toInt(d.prog_anm_home_visits, 0),
    ashaHomeVisits: toInt(d.asha_home_visits, 0),
    progAshaHomeVisits: toInt(d.prog_asha_home_visits, 0),
    feverCases: toInt(d.fever_cases, 0),
    progFeverCases: toInt(d.prog_fever_cases, 0),
    bloodSmears: toInt(d.blood_smears, 0),
    progBloodSmears: toInt(d.prog_blood_smears, 0),
    bloodSmearsManual: Boolean(d.blood_smears_manual),
    treatedCases: toInt(d.treated_cases, 0),
    progTreatedCases: toInt(d.prog_treated_cases, 0),
    chloroquineSpent: toInt(d.chloroquine_spent, 0),
    progChloroquineSpent: toInt(d.prog_chloroquine_spent, 0),
    priorOpdSum: toInt(d.prior_opd_sum, 0),
    priorFeverSum: toInt(d.prior_fever_sum, 0),
    priorSmearsSum: toInt(d.prior_smears_sum, 0),
    priorTreatedSum: toInt(d.prior_treated_sum, 0),
    priorCqSum: toInt(d.prior_cq_sum, 0),
    priorMpwFn1Sum: toInt(d.prior_mpw_fn1_sum, 0),
    priorMpwFn2Sum: toInt(d.prior_mpw_fn2_sum, 0),
    priorMpwSum: toInt(d.prior_mpw_sum, 0),
    priorAnmFn1Sum: toInt(d.prior_anm_fn1_sum, 0),
    priorAnmFn2Sum: toInt(d.prior_anm_fn2_sum, 0),
    priorAnmSum: toInt(d.prior_anm_sum, 0),
    priorAshaSum: toInt(d.prior_asha_sum, 0)
  };
}

// Lossless encoding of all clinical & lab report fields inside NVBDCP_DengueChikungunya.lab_result
export function mapDengueToDb(entry) {
  const payload = {};
  for (const [k, v] of Object.entries(entry || {})) {
    if (v !== undefined && k !== '_docId') payload[k] = v;
  }
  const dengueRes = String(entry.dengueResult || 'Pending');
  const chikRes = String(entry.chikungunyaResult || 'Pending');
  return {
    id: String(entry.id || `DENGUE_${Date.now()}`),
    patient_name: String(entry.patientName || ''),
    age: toInt(entry.age, 0),
    gender: String(entry.sex || entry.gender || ''),
    village: String(entry.village || ''),
    upkendra: String(entry.upkendra || ''),
    date_collection: String(entry.dateCollection || entry.collectionDate || ''),
    date_reporting: String(entry.dengueReportDate || entry.chikungunyaReportDate || ''),
    disease_type: `Dengue: ${dengueRes} | Chikungunya: ${chikRes}`,
    lab_result: JSON.stringify(payload),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToDengue(d) {
  let base = {};
  const raw = String(d.lab_result || '').trim();
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') base = parsed;
    } catch {
      base = {};
    }
  }
  return {
    ...base,
    id: d.id,
    patientName: d.patient_name || base.patientName || '',
    age: toInt(d.age, base.age || 0),
    sex: d.gender || base.sex || '',
    village: d.village || base.village || '',
    upkendra: d.upkendra || base.upkendra || '',
    dateCollection: d.date_collection || base.dateCollection || '',
    dengueReportDate: base.dengueReportDate || d.date_reporting || '',
    chikungunyaReportDate: base.chikungunyaReportDate || d.date_reporting || '',
    dengueResult: base.dengueResult || (!raw.startsWith('{') && raw ? raw : 'Pending'),
    chikungunyaResult: base.chikungunyaResult || 'Pending',
    testResult: base.testResult || (!raw.startsWith('{') && raw ? raw : 'Pending'),
    updatedAt: d.updated_at || base.updatedAt || null
  };
}

export function mapTransferToDb(t) {
  return {
    id: String(t.id || `TR_${Date.now()}`),
    employee_id: String(t.employeeId || ''),
    employee_name: String(t.employeeName || ''),
    old_upkendra: String(t.fromUpkendra || t.oldUpkendra || ''),
    new_upkendra: String(t.toUpkendra || t.newUpkendra || ''),
    old_villages: Array.isArray(t.previousVillages) ? t.previousVillages : [],
    new_villages: Array.isArray(t.newVillages) ? t.newVillages : [],
    old_bscode: String(t.oldBsCode || t.bsCode || ''),
    new_bscode: String(t.bsCode || t.newBsCode || ''),
    order_no: String(t.orderNo || ''),
    reason: String(t.reason || ''),
    transfer_date: toIsoString(t.date || t.transferDate)
  };
}

export function mapDbToTransfer(d) {
  return {
    id: d.id,
    date: d.transfer_date || null,
    employeeId: d.employee_id || '',
    employeeName: d.employee_name || '',
    fromUpkendra: d.old_upkendra || '',
    toUpkendra: d.new_upkendra || '',
    previousVillages: Array.isArray(d.old_villages) ? d.old_villages : [],
    newVillages: Array.isArray(d.new_villages) ? d.new_villages : [],
    oldBsCode: d.old_bscode || '',
    bsCode: d.new_bscode || '',
    orderNo: d.order_no || '',
    reason: d.reason || ''
  };
}

export function mapWaterSourceToDb(s) {
  return {
    id: String(s.id || `SRC_${Date.now()}`),
    source_code: String(s.sourceCode || s.sourceId || ''),
    source_id: String(s.sourceId || s.sourceCode || ''),
    subcenter: String(s.subcenter || ''),
    gram_panchayat: String(s.gramPanchayat || ''),
    village: String(s.village || ''),
    source_name: String(s.sourceName || ''),
    source_type: String(s.sourceType || ''),
    ownership: String(s.ownership || 'शासकीय'),
    status: String(s.status || 'Active'),
    location: String(s.location || ''),
    created_date: String(s.createdDate || ''),
    updated_date: String(s.updatedDate || ''),
    created_by: String(s.createdBy || ''),
    updated_by: String(s.updatedBy || ''),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToWaterSource(d) {
  return {
    id: d.id,
    sourceCode: d.source_code || d.source_id || '',
    sourceId: d.source_id || d.source_code || '',
    subcenter: d.subcenter || '',
    gramPanchayat: d.gram_panchayat || '',
    village: d.village || '',
    sourceName: d.source_name || '',
    sourceType: d.source_type || '',
    ownership: d.ownership || 'शासकीय',
    status: d.status || 'Active',
    location: d.location || '',
    createdDate: d.created_date || '',
    updatedDate: d.updated_date || '',
    createdBy: d.created_by || '',
    updatedBy: d.updated_by || ''
  };
}

export function mapSampleDispatchToDb(s) {
  const sampleId = String(s.sampleId || s.id || '');
  const rawHistory = Array.isArray(s.history)
    ? s.history.map(h => (h && typeof h === 'object' ? { ...h } : h))
    : [];
  const srNum = parseInt(s.dispatchSrNo, 10);
  if (!isNaN(srNum) && srNum > 0) {
    const hasMeta = rawHistory.some(h => h && typeof h === 'object' && parseInt(h.dispatchSrNo, 10) > 0);
    if (!hasMeta) {
      if (rawHistory[0] && typeof rawHistory[0] === 'object') {
        rawHistory[0].dispatchSrNo = srNum;
      } else {
        rawHistory.unshift({ action: 'DISPATCH_META', dispatchSrNo: srNum });
      }
    }
  }
  return {
    id: sampleId,
    sample_id: sampleId,
    source_id: String(s.sourceId || ''),
    source_code: String(s.sourceCode || ''),
    subcenter: String(s.subcenter || ''),
    gram_panchayat: String(s.gramPanchayat || ''),
    village: String(s.village || ''),
    source_name: String(s.sourceName || ''),
    source_type: String(s.sourceType || ''),
    ownership: String(s.ownership || 'शासकीय'),
    location: String(s.location || ''),
    collection_date: String(s.collectionDate || ''),
    dispatch_date: String(s.dispatchDate || ''),
    lab_name: String(s.labName || ''),
    dispatched_by: String(s.dispatchedBy || ''),
    remarks: String(s.remarks || ''),
    status: String(s.status || 'पाठविलेले'),
    result: String(s.result || 'अहवाल अप्राप्त'),
    report_received_date: String(s.reportReceivedDate || ''),
    lab_ref_no: String(s.labRefNo || ''),
    lab_remarks: String(s.labRemarks || ''),
    report_file_name: String(s.reportFileName || ''),
    report_file_url: String(s.reportFileUrl || ''),
    report_file_type: String(s.reportFileType || ''),
    report_file_size: String(s.reportFileSize || ''),
    report_uploaded_at: String(s.reportUploadedAt || ''),
    created_date: toIsoString(s.createdDate, new Date().toISOString()),
    created_by: String(s.createdBy || ''),
    history: rawHistory,
    updated_at: new Date().toISOString()
  };
}

export function mapDbToSampleDispatch(d) {
  const sampleId = d.sample_id || d.id || '';
  let history = [];
  if (Array.isArray(d.history)) {
    history = d.history;
  } else if (typeof d.history === 'string' && d.history.trim().startsWith('[')) {
    try { history = JSON.parse(d.history) || []; } catch { history = []; }
  }
  const upperSampleId = String(sampleId).toUpperCase();
  const testType = upperSampleId.startsWith('BP-')
    ? 'BP'
    : (upperSampleId.startsWith('CHEM-') ? 'CHEM' : 'BIO');
  let dispatchSrNo = parseInt(d.dispatch_sr_no, 10);
  if (isNaN(dispatchSrNo) || dispatchSrNo <= 0) dispatchSrNo = 0;
  let chemicalData = null;
  let bleachingData = null;
  for (let i = 0; i < history.length; i++) {
    const h = history[i];
    if (!dispatchSrNo && h && typeof h === 'object') {
      const hSr = parseInt(h.dispatchSrNo, 10);
      if (!isNaN(hSr) && hSr > 0) dispatchSrNo = hSr;
    }
    if (h && h.chemicalData && typeof h.chemicalData === 'object') {
      chemicalData = { ...(chemicalData || {}), ...h.chemicalData };
    }
    if (h && h.bleachingData && typeof h.bleachingData === 'object') {
      bleachingData = { ...(bleachingData || {}), ...h.bleachingData };
    }
  }
  if (!dispatchSrNo && sampleId) {
    const idParts = String(sampleId).split('-');
    const tailSeq = idParts.length >= 3 ? parseInt(idParts[idParts.length - 1], 10) : NaN;
    if (!isNaN(tailSeq) && tailSeq > 0) dispatchSrNo = tailSeq;
  }
  if (d.bleaching_data && typeof d.bleaching_data === 'object') {
    bleachingData = { ...(bleachingData || {}), ...d.bleaching_data };
  }
  if (testType === 'BP') {
    bleachingData = { ...(bleachingData || {}) };
    if (!bleachingData.batchNo && d.source_code) bleachingData.batchNo = String(d.source_code);
    if (!bleachingData.mfdDate && bleachingData.mfd) bleachingData.mfdDate = String(bleachingData.mfd);
    if (!bleachingData.expDate && bleachingData.exp) bleachingData.expDate = String(bleachingData.exp);
    if (!bleachingData.gramPanchayat && d.gram_panchayat) bleachingData.gramPanchayat = String(d.gram_panchayat);
  }
  return {
    sampleId,
    testType,
    dispatchSrNo,
    chemicalData,
    bleachingData,
    sourceId: d.source_id || '',
    sourceCode: d.source_code || '',
    subcenter: d.subcenter || '',
    gramPanchayat: d.gram_panchayat || (bleachingData && bleachingData.gramPanchayat) || '',
    village: d.village || '',
    sourceName: d.source_name || '',
    sourceType: d.source_type || '',
    ownership: d.ownership || 'शासकीय',
    location: d.location || '',
    collectionDate: d.collection_date || '',
    dispatchDate: d.dispatch_date || '',
    labName: d.lab_name || '',
    dispatchedBy: d.dispatched_by || '',
    remarks: d.remarks || '',
    status: d.status || 'पाठविलेले',
    result: d.result || 'अहवाल अप्राप्त',
    reportReceivedDate: d.report_received_date || '',
    labRefNo: d.lab_ref_no || '',
    labRemarks: d.lab_remarks || '',
    reportFileName: d.report_file_name || '',
    reportFileUrl: d.report_file_url || '',
    reportFileType: d.report_file_type || '',
    reportFileSize: d.report_file_size || '',
    reportUploadedAt: d.report_uploaded_at || '',
    createdDate: d.created_date || '',
    createdBy: d.created_by || '',
    history
  };
}

export function mapRetestToDb(rt) {
  const id = String(rt.retestId || rt.id || `RET_${Date.now()}`);
  return {
    id,
    retest_id: id,
    original_sample_id: String(rt.originalSampleId || ''),
    source_id: String(rt.sourceId || ''),
    retest_sample_id: String(rt.retestSampleId || id),
    retest_date: String(rt.retestDispatchDate || rt.retestDate || ''),
    retest_result: String(rt.retestResult || 'अहवाल अप्राप्त'),
    retest_status: String(rt.retestStatus || 'पुनर्तपासणी पाठविली'),
    corrective_action: JSON.stringify({
      testType: rt.testType || (String(rt.originalSampleId || '').toUpperCase().startsWith('CHEM-') ? 'CHEM' : 'BIO'),
      actionTaken: rt.actionTaken || '',
      subcenter: rt.subcenter || '',
      village: rt.village || '',
      sourceName: rt.sourceName || '',
      sourceType: rt.sourceType || '',
      ownership: rt.ownership || 'शासकीय',
      originalResult: rt.originalResult || '',
      retestCollectionDate: rt.retestCollectionDate || '',
      labName: rt.labName || '',
      remarks: rt.remarks || '',
      retestReportReceivedDate: rt.retestReportReceivedDate || '',
      retestLabRefNo: rt.retestLabRefNo || '',
      labRemarks: rt.labRemarks || ''
    }),
    created_by: String(rt.createdBy || ''),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToRetest(d) {
  let extra = {};
  const raw = String(d.corrective_action || '').trim();
  if (raw.startsWith('{')) {
    try { extra = JSON.parse(raw) || {}; } catch { extra = {}; }
  }
  return {
    retestId: d.retest_id || d.id,
    testType: extra.testType || (String(d.original_sample_id || '').toUpperCase().startsWith('CHEM-') ? 'CHEM' : 'BIO'),
    originalSampleId: d.original_sample_id || '',
    sourceId: d.source_id || '',
    retestSampleId: d.retest_sample_id || '',
    retestDispatchDate: d.retest_date || '',
    retestResult: d.retest_result || 'अहवाल अप्राप्त',
    retestStatus: d.retest_status || '',
    actionTaken: extra.actionTaken || (!raw.startsWith('{') ? raw : ''),
    subcenter: extra.subcenter || '',
    village: extra.village || '',
    sourceName: extra.sourceName || '',
    sourceType: extra.sourceType || '',
    ownership: extra.ownership || 'शासकीय',
    originalResult: extra.originalResult || '',
    retestCollectionDate: extra.retestCollectionDate || '',
    labName: extra.labName || '',
    remarks: extra.remarks || '',
    retestReportReceivedDate: extra.retestReportReceivedDate || '',
    retestLabRefNo: extra.retestLabRefNo || '',
    labRemarks: extra.labRemarks || '',
    createdBy: d.created_by || ''
  };
}

export function mapAuditLogToDb(log) {
  return {
    id: String(log.id || `LOG_${Date.now()}`),
    action: String(log.action || ''),
    details: String(log.details || ''),
    user_name: String(log.user || log.userName || log.actor || 'System'),
    timestamp: toIsoString(log.timestamp, new Date().toISOString())
  };
}

export function mapDbToAuditLog(d) {
  return {
    id: d.id,
    action: d.action || '',
    details: d.details || '',
    user: d.user_name || 'System',
    timestamp: d.timestamp || new Date().toISOString()
  };
}

// =========================================================================
// GENERIC PAGINATED READ & CHUNKED UPSERT
// =========================================================================

async function fetchAllRows(client, tableName, orderBy = null) {
  const all = [];
  let from = 0;
  while (true) {
    let q = client.from(tableName).select('*').range(from, from + PAGE_SIZE - 1);
    if (orderBy) {
      q = q.order(orderBy.column, { ascending: orderBy.ascending !== false });
    }
    const { data, error } = await q;
    if (error) {
      const wrapped = new Error(`Supabase read failed on ${tableName}: ${error.message}`);
      if (isSchemaMissingError(error)) {
        wrapped.code = 'SUPABASE_SCHEMA_MISSING';
        wrapped.statusCode = 503;
      }
      throw wrapped;
    }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return all;
}

async function upsertInChunks(client, tableName, rows, onConflict) {
  if (!Array.isArray(rows) || rows.length === 0) return { success: true, count: 0 };
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK_SIZE) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK_SIZE);
    const { error } = await client.from(tableName).upsert(chunk, { onConflict });
    if (error) {
      const wrapped = new Error(`Supabase upsert failed on ${tableName}: ${error.message}`);
      if (isSchemaMissingError(error)) {
        wrapped.code = 'SUPABASE_SCHEMA_MISSING';
        wrapped.statusCode = 503;
      }
      throw wrapped;
    }
  }
  return { success: true, count: rows.length };
}

// =========================================================================
// NVBDCP OPERATIONS
// =========================================================================

export async function fetchAllDataFromSupabase() {
  try {
    const client = assertSupabaseConfigured();
    const [bsRows, vilRows, dengueRows, monthRows, subRows, empRows, vilMasterRows, transferRows] =
      await Promise.all([
        fetchAllRows(client, SUPABASE_TABLES.bsDataEntry, { column: 'date', ascending: true }),
        fetchAllRows(client, SUPABASE_TABLES.villageDetails, { column: 'date', ascending: true }),
        fetchAllRows(client, SUPABASE_TABLES.dengue, { column: 'updated_at', ascending: false }),
        fetchAllRows(client, SUPABASE_TABLES.monthMaster),
        fetchAllRows(client, SUPABASE_TABLES.subcenters, { column: 'id', ascending: true }),
        fetchAllRows(client, SUPABASE_TABLES.employees, { column: 'id', ascending: true }),
        fetchAllRows(client, SUPABASE_TABLES.villages, { column: 'id', ascending: true }),
        fetchAllRows(client, SUPABASE_TABLES.transferHistory, { column: 'transfer_date', ascending: false })
      ]);

    const monthList = monthRows
      .map(mapDbToMonth)
      .sort((a, b) => getMonthChronologicalOrder(a.name) - getMonthChronologicalOrder(b.name));

    const transferList = transferRows.map(mapDbToTransfer);
    const employeeList = empRows.map(mapDbToEmployee);
    employeeList.forEach(emp => {
      const joinRec = transferList.find(t =>
        (String(t.orderNo || '').toUpperCase() === 'JOINING' || String(t.id || '').startsWith('JOIN_')) &&
        (String(t.employeeId || '') === String(emp.id) || String(t.employeeName || '').trim() === String(emp.employeeName || '').trim())
      );
      if (joinRec && joinRec.date) {
        const iso = String(joinRec.date).slice(0, 10);
        if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) emp.startDate = iso;
      }
    });

    return {
      success: true,
      bsList: bsRows.map(mapDbToBsRow),
      villageList: vilRows.map(mapDbToVillageDetail),
      dengueList: dengueRows.map(mapDbToDengue),
      monthList,
      subcenterList: subRows.map(mapDbToSubcenter),
      employeeList,
      villageMasterList: vilMasterRows.map(mapDbToVillageMaster),
      transferList,
      configMap: {}
    };
  } catch (err) {
    console.error('[SupabaseStore] fetchAllDataFromSupabase error:', err.message);
    return { success: false, code: err.code || 'SUPABASE_ERROR', error: err.message };
  }
}

export async function syncBsDataEntryToSupabase(bsEntry) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.bsDataEntry, [mapBsRowToDb(bsEntry)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncBsDataEntryToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncBatchBsAndVillageDetailsToSupabase(bsEntries = [], villageEntries = []) {
  try {
    const client = assertSupabaseConfigured();
    const bsMap = new Map();
    for (const r of bsEntries) {
      if (!Array.isArray(r) || !r[0]) continue;
      const mapped = mapBsRowToDb(r);
      bsMap.set(mapped.id, mapped);
    }
    const bsRows = Array.from(bsMap.values());

    const vilMap = new Map();
    for (const v of villageEntries) {
      if (!Array.isArray(v) || !v[0]) continue;
      const mapped = mapVillageDetailToDb(v);
      vilMap.set(mapped.id, mapped);
    }
    const vilRows = Array.from(vilMap.values());

    if (bsRows.length > 0) {
      await upsertInChunks(client, SUPABASE_TABLES.bsDataEntry, bsRows, 'id');
    }
    if (vilRows.length > 0) {
      await upsertInChunks(client, SUPABASE_TABLES.villageDetails, vilRows, 'id');
    }
    return { success: true, count: bsRows.length + vilRows.length };
  } catch (err) {
    console.error('[SupabaseStore] syncBatchBsAndVillageDetailsToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteBsDataEntryFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error: bsErr } = await client.from(SUPABASE_TABLES.bsDataEntry).delete().eq('id', String(id));
    if (bsErr) throw new Error(bsErr.message);
    const { error: vilErr } = await client.from(SUPABASE_TABLES.villageDetails).delete().eq('bs_id', String(id));
    if (vilErr) throw new Error(vilErr.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteBsDataEntryFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function clearAllTransactionDataFromSupabase() {
  try {
    const client = assertSupabaseConfigured();
    const { error: vErr } = await client.from(SUPABASE_TABLES.villageDetails).delete().neq('id', '');
    if (vErr) throw new Error(vErr.message);
    const { error: bErr } = await client.from(SUPABASE_TABLES.bsDataEntry).delete().neq('id', '');
    if (bErr) throw new Error(bErr.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] clearAllTransactionDataFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncDengueEntryToSupabase(entry) {
  try {
    const client = assertSupabaseConfigured();
    const row = mapDengueToDb(entry);
    await upsertInChunks(client, SUPABASE_TABLES.dengue, [row], 'id');
    return { success: true, id: row.id };
  } catch (err) {
    console.error('[SupabaseStore] syncDengueEntryToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncBatchDengueEntriesToSupabase(entriesArray) {
  try {
    const client = assertSupabaseConfigured();
    const rows = (entriesArray || []).filter(Boolean).map(mapDengueToDb);
    return await upsertInChunks(client, SUPABASE_TABLES.dengue, rows, 'id');
  } catch (err) {
    console.error('[SupabaseStore] syncBatchDengueEntriesToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteDengueEntryFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.dengue).delete().eq('id', String(id));
    if (error) throw new Error(error.message);
    return { success: true, count: 1 };
  } catch (err) {
    console.error('[SupabaseStore] deleteDengueEntryFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteBatchDengueEntriesFromSupabase(idsArray) {
  try {
    const client = assertSupabaseConfigured();
    const ids = (idsArray || []).filter(Boolean).map(String);
    if (ids.length === 0) return { success: true, count: 0 };
    const { error } = await client.from(SUPABASE_TABLES.dengue).delete().in('id', ids);
    if (error) throw new Error(error.message);
    return { success: true, count: ids.length };
  } catch (err) {
    console.error('[SupabaseStore] deleteBatchDengueEntriesFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function clearAllDengueEntriesFromSupabase() {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.dengue).delete().neq('id', '');
    if (error) throw new Error(error.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] clearAllDengueEntriesFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncSubcenterMasterToSupabase(sc) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.subcenters, [mapSubcenterToDb(sc)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncSubcenterMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteSubcenterFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.subcenters).delete().eq('id', String(id));
    if (error) throw new Error(error.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteSubcenterFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncEmployeeMasterToSupabase(emp) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.employees, [mapEmployeeToDb(emp)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncEmployeeMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteEmployeeFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.employees).delete().eq('id', String(id));
    if (error) throw new Error(error.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteEmployeeFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncVillagesMasterToSupabase(vil) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.villages, [mapVillageMasterToDb(vil)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncVillagesMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteVillageFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.villages).delete().eq('id', String(id));
    if (error) throw new Error(error.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteVillageFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncBatchMonthMasterToSupabase(monthMasterArray) {
  try {
    const client = assertSupabaseConfigured();
    const rows = (monthMasterArray || []).map(mapMonthToDb);
    return await upsertInChunks(client, SUPABASE_TABLES.monthMaster, rows, 'name');
  } catch (err) {
    console.error('[SupabaseStore] syncBatchMonthMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncTransferHistoryToSupabase(transferObj) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.transferHistory, [mapTransferToDb(transferObj)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncTransferHistoryToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteTransferHistoryFromSupabase(transferId) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.transferHistory).delete().eq('id', String(transferId));
    if (error) throw error;
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteTransferHistoryFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

// Note: The user's Supabase schema does not have a separate app_config table.
export async function saveAppConfigToSupabase() {
  return { success: true, skipped: true };
}

// =========================================================================
// NWBDCP WATER QUALITY & GOOGLE DRIVE FILE METADATA (IN SUPABASE)
// =========================================================================

export async function fetchAllNwbdcpFromSupabase() {
  try {
    const client = assertSupabaseConfigured();
    const [sources, dispatches, retests, logs, files] = await Promise.all([
      fetchAllRows(client, SUPABASE_TABLES.waterSources, { column: 'id', ascending: true }),
      fetchAllRows(client, SUPABASE_TABLES.sampleDispatches, { column: 'dispatch_date', ascending: false }),
      fetchAllRows(client, SUPABASE_TABLES.retests, { column: 'retest_date', ascending: false }),
      fetchAllRows(client, SUPABASE_TABLES.auditLogs, { column: 'timestamp', ascending: false }),
      fetchAllRows(client, SUPABASE_TABLES.files, { column: 'uploaded_at', ascending: false })
    ]);

    const activeFileBySample = new Map();
    for (const f of files) {
      if (f.is_active !== false && f.sample_id && !activeFileBySample.has(f.sample_id)) {
        activeFileBySample.set(f.sample_id, f);
      }
    }

    const mappedDispatches = dispatches.map(d => {
      const s = mapDbToSampleDispatch(d);
      const file = activeFileBySample.get(s.sampleId);
      if (file) {
        s.reportFileName = file.file_name || s.reportFileName;
        s.reportFileUrl = file.google_drive_url || s.reportFileUrl;
        s.reportDownloadUrl = file.google_drive_download_url || '';
        s.googleDriveFileId = file.google_drive_file_id || '';
        s.reportFileType = file.file_type || s.reportFileType;
        s.reportFileSize = file.file_size || s.reportFileSize;
        s.reportUploadedAt = file.uploaded_at || s.reportUploadedAt;
        s.reportUploadedBy = file.uploaded_by || '';
        s.storageProvider = 'GOOGLE_DRIVE';
      }
      return s;
    });

    return {
      success: true,
      waterSources: sources.map(mapDbToWaterSource),
      sampleDispatches: mappedDispatches,
      retests: retests.map(mapDbToRetest),
      auditLogs: logs.map(mapDbToAuditLog)
    };
  } catch (err) {
    console.error('[SupabaseStore] fetchAllNwbdcpFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncWaterSourceToSupabase(source) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.waterSources, [mapWaterSourceToDb(source)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncWaterSourceToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncWaterSourcesBatchToSupabase(sourcesArray) {
  try {
    const list = (Array.isArray(sourcesArray) ? sourcesArray : []).filter(Boolean);
    if (list.length === 0) return { success: true, count: 0 };
    const client = assertSupabaseConfigured();
    const rows = list.map(mapWaterSourceToDb);
    const res = await upsertInChunks(client, SUPABASE_TABLES.waterSources, rows, 'id');
    return { success: true, count: res.count || rows.length };
  } catch (err) {
    console.error('[SupabaseStore] syncWaterSourcesBatchToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteWaterSourceFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from(SUPABASE_TABLES.waterSources).delete().eq('id', String(id));
    if (error) throw new Error(error.message);
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] deleteWaterSourceFromSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncSampleDispatchesToSupabase(samplesArray) {
  try {
    const client = assertSupabaseConfigured();
    const rows = (samplesArray || []).filter(Boolean).map(mapSampleDispatchToDb);
    return await upsertInChunks(client, SUPABASE_TABLES.sampleDispatches, rows, 'id');
  } catch (err) {
    console.error('[SupabaseStore] syncSampleDispatchesToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncRetestToSupabase(retest) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.retests, [mapRetestToDb(retest)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncRetestToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncAuditLogToSupabase(logEntry) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, SUPABASE_TABLES.auditLogs, [mapAuditLogToDb(logEntry)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncAuditLogToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function recordGoogleDriveFileInSupabase({
  sampleId,
  module = 'NWBDCP',
  driveFileId,
  fileName,
  webViewLink,
  webContentLink,
  mimeType,
  fileType,
  fileSize,
  folderPath,
  uploadedAt,
  uploadedBy = 'Google Drive User',
  replacementReason = ''
}) {
  const client = assertSupabaseConfigured();
  const cleanSampleId = String(sampleId || `GENERIC_${Date.now()}`).trim();
  const newRowId = `FILE_${cleanSampleId.replace(/[^a-zA-Z0-9_\-]/g, '_')}_${Date.now()}`;
  const nowIso = uploadedAt || new Date().toISOString();

  // Check if an active file already exists for this sample so we can mark it inactive & audit-log replacement
  const { data: existingFiles } = await client
    .from(SUPABASE_TABLES.files)
    .select('id, google_drive_file_id, file_name')
    .eq('sample_id', cleanSampleId)
    .eq('is_active', true);

  if (Array.isArray(existingFiles) && existingFiles.length > 0) {
    const oldFile = existingFiles[0];
    await client
      .from(SUPABASE_TABLES.files)
      .update({ is_active: false, updated_at: nowIso })
      .eq('sample_id', cleanSampleId)
      .eq('is_active', true);

    await client.from(SUPABASE_TABLES.fileAuditLogs).insert([{
      id: `FAUDIT_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sample_id: cleanSampleId,
      module,
      old_file_id: oldFile.google_drive_file_id || oldFile.id,
      new_file_id: driveFileId,
      old_file_name: oldFile.file_name || '',
      new_file_name: fileName,
      uploaded_by: uploadedBy,
      upload_datetime: nowIso,
      replacement_reason: replacementReason || 'Replaced report copy'
    }]);
  }

  const metaRow = {
    id: newRowId,
    sample_id: cleanSampleId,
    module,
    file_type: String(fileType || 'PDF').toUpperCase(),
    file_name: fileName,
    google_drive_file_id: driveFileId,
    google_drive_url: webViewLink,
    google_drive_download_url: webContentLink,
    mime_type: mimeType || 'application/octet-stream',
    file_size: fileSize || '',
    folder_path: folderPath || 'PHC_Bhada_NWBDCP_Reports',
    uploaded_at: nowIso,
    uploaded_by: uploadedBy,
    is_active: true,
    updated_at: nowIso
  };

  const { error: insertErr } = await client.from(SUPABASE_TABLES.files).upsert([metaRow], { onConflict: 'id' });
  if (insertErr) {
    throw new Error(`Supabase nwbdcp_files insert failed: ${insertErr.message}`);
  }

  return {
    reportFileName: fileName,
    reportFileUrl: webViewLink,
    reportDownloadUrl: webContentLink,
    googleDriveFileId: driveFileId,
    reportFileType: String(fileType || 'PDF').toUpperCase(),
    reportFileSize: fileSize || '',
    reportUploadedAt: nowIso,
    reportUploadedBy: uploadedBy,
    storageProvider: 'GOOGLE_DRIVE',
    storageObjectId: driveFileId,
    mimeType: mimeType || 'application/octet-stream'
  };
}

export async function getGoogleDriveFileMetaFromSupabase(driveFileId) {
  const client = assertSupabaseConfigured();
  const safeId = String(driveFileId || '').trim();
  if (!safeId) return null;
  const { data } = await client
    .from(SUPABASE_TABLES.files)
    .select('*')
    .or(`google_drive_file_id.eq.${safeId},id.eq.${safeId}`)
    .limit(1)
    .maybeSingle();
  return data || null;
}

// Keep legacy exports for compatibility during transition (Google Drive is now the file store).
export async function uploadNwbdcpReportFileToSupabase() {
  throw new Error('Uploaded files are stored in Google Drive. Use /api/nwbdcp/upload-report-copy with a Google Sign-In token.');
}

export async function downloadNwbdcpReportFileFromSupabase(id) {
  return getGoogleDriveFileMetaFromSupabase(id);
}

// =========================================================================
// BULK TRANSFER ALL DATASETS TO SUPABASE
// =========================================================================

export async function transferAllDataToSupabase(storeData = {}) {
  try {
    const client = assertSupabaseConfigured();
    const results = {
      subcenterCount: 0,
      villageMasterCount: 0,
      employeeCount: 0,
      transferHistoryCount: 0,
      monthMasterCount: 0,
      bsDataCount: 0,
      villageDetailCount: 0,
      dengueCount: 0,
      waterSourceCount: 0,
      sampleDispatchCount: 0,
      retestCount: 0,
      auditLogCount: 0
    };

    if (Array.isArray(storeData.subcenterMaster) && storeData.subcenterMaster.length) {
      results.subcenterCount = (await upsertInChunks(client, SUPABASE_TABLES.subcenters, storeData.subcenterMaster.map(mapSubcenterToDb), 'id')).count;
    }
    if (Array.isArray(storeData.villagesMaster) && storeData.villagesMaster.length) {
      results.villageMasterCount = (await upsertInChunks(client, SUPABASE_TABLES.villages, storeData.villagesMaster.map(mapVillageMasterToDb), 'id')).count;
    }
    if (Array.isArray(storeData.employeeMaster) && storeData.employeeMaster.length) {
      results.employeeCount = (await upsertInChunks(client, SUPABASE_TABLES.employees, storeData.employeeMaster.map(mapEmployeeToDb), 'id')).count;
    }
    if (Array.isArray(storeData.transferHistory) && storeData.transferHistory.length) {
      results.transferHistoryCount = (await upsertInChunks(client, SUPABASE_TABLES.transferHistory, storeData.transferHistory.map(mapTransferToDb), 'id')).count;
    }
    if (Array.isArray(storeData.monthMaster) && storeData.monthMaster.length) {
      results.monthMasterCount = (await upsertInChunks(client, SUPABASE_TABLES.monthMaster, storeData.monthMaster.map(mapMonthToDb), 'name')).count;
    }
    if (Array.isArray(storeData.bsDataEntry) && storeData.bsDataEntry.length) {
      const seen = new Map();
      storeData.bsDataEntry.filter(r => Array.isArray(r) && r[0]).forEach(r => {
        const mapped = mapBsRowToDb(r);
        seen.set(mapped.id, mapped);
      });
      results.bsDataCount = (await upsertInChunks(client, SUPABASE_TABLES.bsDataEntry, Array.from(seen.values()), 'id')).count;
    }
    if (Array.isArray(storeData.villageDetails) && storeData.villageDetails.length) {
      const seen = new Map();
      storeData.villageDetails.filter(v => Array.isArray(v) && v[0]).forEach(v => {
        const mapped = mapVillageDetailToDb(v);
        seen.set(mapped.id, mapped);
      });
      results.villageDetailCount = (await upsertInChunks(client, SUPABASE_TABLES.villageDetails, Array.from(seen.values()), 'id')).count;
    }
    if (Array.isArray(storeData.dengueChikungunyaEntries) && storeData.dengueChikungunyaEntries.length) {
      results.dengueCount = (await upsertInChunks(client, SUPABASE_TABLES.dengue, storeData.dengueChikungunyaEntries.map(mapDengueToDb), 'id')).count;
    }
    if (Array.isArray(storeData.waterSources) && storeData.waterSources.length) {
      results.waterSourceCount = (await upsertInChunks(client, SUPABASE_TABLES.waterSources, storeData.waterSources.map(mapWaterSourceToDb), 'id')).count;
    }
    if (Array.isArray(storeData.sampleDispatches) && storeData.sampleDispatches.length) {
      results.sampleDispatchCount = (await upsertInChunks(client, SUPABASE_TABLES.sampleDispatches, storeData.sampleDispatches.map(mapSampleDispatchToDb), 'id')).count;
    }
    if (Array.isArray(storeData.retests) && storeData.retests.length) {
      results.retestCount = (await upsertInChunks(client, SUPABASE_TABLES.retests, storeData.retests.map(mapRetestToDb), 'id')).count;
    }
    if (Array.isArray(storeData.auditLogs) && storeData.auditLogs.length) {
      results.auditLogCount = (await upsertInChunks(client, SUPABASE_TABLES.auditLogs, storeData.auditLogs.map(mapAuditLogToDb), 'id')).count;
    }

    return { success: true, results };
  } catch (err) {
    console.error('[SupabaseStore] transferAllDataToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}
