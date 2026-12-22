import { createClient } from '@supabase/supabase-js';

const MARATHI_MONTHS = [
  'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
  'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
];

const DEFAULT_STORAGE_BUCKET = 'nwbdcp-reports';
const PAGE_SIZE = 1000;
const UPSERT_CHUNK_SIZE = 400;

let cachedClient = null;
let cachedConfigKey = '';

export function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const storageBucket = String(process.env.SUPABASE_STORAGE_BUCKET || DEFAULT_STORAGE_BUCKET).trim() || DEFAULT_STORAGE_BUCKET;
  return { url, serviceRoleKey, storageBucket };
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
      'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables and apply supabase/migrations/0001_initial_schema.sql.'
    );
    err.code = 'SUPABASE_NOT_CONFIGURED';
    err.statusCode = 503;
    throw err;
  }
  return client;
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

export function getMonthDocId(monthNameOrIdx) {
  if (typeof monthNameOrIdx === 'number' && monthNameOrIdx >= 0 && monthNameOrIdx < 12) {
    return `MONTH_2026_${String(monthNameOrIdx + 1).padStart(2, '0')}`;
  }
  const str = String(monthNameOrIdx || '');
  if (/^MONTH_\d{4}_\d{2}$/i.test(str.trim())) {
    return str.trim().toUpperCase();
  }
  for (let i = 0; i < MARATHI_MONTHS.length; i++) {
    if (str.includes(MARATHI_MONTHS[i])) {
      return `MONTH_2026_${String(i + 1).padStart(2, '0')}`;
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

export function makeVillageDetailKey(v) {
  if (!Array.isArray(v)) return '';
  const bsId = String(v[0] || '').trim();
  const village = String(v[3] || '').trim();
  return `${bsId}__${village}`;
}

export function mapBsRowToDb(row) {
  return {
    id: String(row[0] || '').trim(),
    entry_date: toIsoString(row[1], new Date().toISOString()),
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
    d.entry_date,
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
    row_key: makeVillageDetailKey(v),
    bs_id: String(v[0] || '').trim(),
    employee_name: String(v[1] || ''),
    entry_date: toIsoString(v[2], new Date().toISOString()),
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
    d.entry_date,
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
    category: String(emp.category || ''),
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
    category: d.category || '',
    bsCode: d.bs_code || '',
    mobile: d.mobile || '',
    villageList: Array.isArray(d.village_list) ? d.village_list : [],
    updatedAt: d.updated_at || null
  };
}

export function mapMonthToDb(m, idx = null) {
  const id = getMonthDocId(m.id || m.name || idx);
  const sortOrder = typeof idx === 'number' ? idx + 1 : getMonthSortOrder(m.name || id);
  return {
    id,
    sort_order: sortOrder,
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
    blood_smears_manual: toInt(m.bloodSmearsManual, 0),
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
    id: d.id,
    sortOrder: toInt(d.sort_order, 0),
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
    bloodSmearsManual: toInt(d.blood_smears_manual, 0),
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

export function mapDengueToDb(entry) {
  const payload = {};
  for (const [k, v] of Object.entries(entry || {})) {
    if (v !== undefined && k !== '_docId') payload[k] = v;
  }
  return {
    id: String(entry.id || `DENGUE_${Date.now()}`),
    patient_name: String(entry.patientName || ''),
    mobile: String(entry.mobile || ''),
    house_no: String(entry.houseNo || ''),
    village: String(entry.village || ''),
    upkendra: String(entry.upkendra || ''),
    taluka: String(entry.taluka || 'AUSA'),
    district: String(entry.district || 'LATUR'),
    hospital_address: String(entry.hospitalAddress || ''),
    patient_reg_no: String(entry.patientRegNo || ''),
    ward_no: String(entry.wardNo || ''),
    bed_no: String(entry.bedNo || ''),
    age: toInt(entry.age, 0),
    sex: String(entry.sex || entry.gender || ''),
    date_onset: String(entry.dateOnset || ''),
    sample_nature: String(entry.sampleNature || entry.sampleType || 'Serum'),
    date_collection: String(entry.dateCollection || entry.collectionDate || ''),
    dengue_result: String(entry.dengueResult || 'Pending'),
    dengue_test_type: String(entry.dengueTestType || ''),
    dengue_report_ref: String(entry.dengueReportRef || ''),
    dengue_report_date: String(entry.dengueReportDate || ''),
    chikungunya_result: String(entry.chikungunyaResult || 'Pending'),
    chikungunya_test_type: String(entry.chikungunyaTestType || ''),
    chikungunya_report_ref: String(entry.chikungunyaReportRef || ''),
    chikungunya_report_date: String(entry.chikungunyaReportDate || ''),
    test_result: String(entry.testResult || 'Pending'),
    sync_status: String(entry.syncStatus || 'SYNCED'),
    payload,
    updated_at: new Date().toISOString()
  };
}

export function mapDbToDengue(d) {
  const base = d.payload && typeof d.payload === 'object' ? { ...d.payload } : {};
  return {
    ...base,
    id: d.id,
    patientName: d.patient_name || base.patientName || '',
    mobile: d.mobile || base.mobile || '',
    houseNo: d.house_no || base.houseNo || '',
    village: d.village || base.village || '',
    upkendra: d.upkendra || base.upkendra || '',
    taluka: d.taluka || base.taluka || 'AUSA',
    district: d.district || base.district || 'LATUR',
    hospitalAddress: d.hospital_address || base.hospitalAddress || '',
    patientRegNo: d.patient_reg_no || base.patientRegNo || '',
    wardNo: d.ward_no || base.wardNo || '',
    bedNo: d.bed_no || base.bedNo || '',
    age: toInt(d.age, base.age || 0),
    sex: d.sex || base.sex || '',
    dateOnset: d.date_onset || base.dateOnset || '',
    sampleNature: d.sample_nature || base.sampleNature || 'Serum',
    dateCollection: d.date_collection || base.dateCollection || '',
    dengueResult: d.dengue_result || base.dengueResult || 'Pending',
    dengueTestType: d.dengue_test_type || base.dengueTestType || '',
    dengueReportRef: d.dengue_report_ref || base.dengueReportRef || '',
    dengueReportDate: d.dengue_report_date || base.dengueReportDate || '',
    chikungunyaResult: d.chikungunya_result || base.chikungunyaResult || 'Pending',
    chikungunyaTestType: d.chikungunya_test_type || base.chikungunyaTestType || '',
    chikungunyaReportRef: d.chikungunya_report_ref || base.chikungunyaReportRef || '',
    chikungunyaReportDate: d.chikungunya_report_date || base.chikungunyaReportDate || '',
    testResult: d.test_result || base.testResult || 'Pending',
    syncStatus: d.sync_status || base.syncStatus || 'SYNCED',
    updatedAt: d.updated_at || base.updatedAt || null
  };
}

export function mapTransferToDb(t) {
  return {
    id: String(t.id || `TR_${Date.now()}`),
    transfer_date: toIsoString(t.date || t.transferDate),
    date_formatted: String(t.dateFormatted || ''),
    employee_id: String(t.employeeId || ''),
    employee_name: String(t.employeeName || ''),
    designation: String(t.designation || ''),
    from_upkendra: String(t.fromUpkendra || ''),
    to_upkendra: String(t.toUpkendra || ''),
    previous_villages: Array.isArray(t.previousVillages) ? t.previousVillages : [],
    new_villages: Array.isArray(t.newVillages) ? t.newVillages : [],
    bs_code: String(t.bsCode || ''),
    reason: String(t.reason || ''),
    order_no: String(t.orderNo || ''),
    transferred_by: String(t.transferredBy || ''),
    payload: t
  };
}

export function mapDbToTransfer(d) {
  return {
    ...(d.payload && typeof d.payload === 'object' ? d.payload : {}),
    id: d.id,
    dateFormatted: d.date_formatted || '',
    employeeId: d.employee_id || '',
    employeeName: d.employee_name || '',
    designation: d.designation || '',
    fromUpkendra: d.from_upkendra || '',
    toUpkendra: d.to_upkendra || '',
    previousVillages: Array.isArray(d.previous_villages) ? d.previous_villages : [],
    newVillages: Array.isArray(d.new_villages) ? d.new_villages : [],
    bsCode: d.bs_code || '',
    reason: d.reason || '',
    orderNo: d.order_no || '',
    transferredBy: d.transferred_by || ''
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
  return {
    sample_id: String(s.sampleId || ''),
    dispatch_sr_no: toInt(s.dispatchSrNo, 0),
    source_id: String(s.sourceId || ''),
    source_code: String(s.sourceCode || ''),
    subcenter: String(s.subcenter || ''),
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
    report_saved_file_name: String(s.reportSavedFileName || ''),
    report_file_url: String(s.reportFileUrl || ''),
    report_file_type: String(s.reportFileType || ''),
    report_file_size: String(s.reportFileSize || ''),
    report_uploaded_at: String(s.reportUploadedAt || ''),
    report_uploaded_by: String(s.reportUploadedBy || ''),
    storage_provider: String(s.storageProvider || ''),
    storage_object_id: String(s.storageObjectId || ''),
    report_copy: s.reportCopy || null,
    report_history: Array.isArray(s.reportHistory) ? s.reportHistory : [],
    history: Array.isArray(s.history) ? s.history : [],
    created_date: String(s.createdDate || ''),
    created_by: String(s.createdBy || ''),
    updated_date: String(s.updatedDate || ''),
    updated_by: String(s.updatedBy || ''),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToSampleDispatch(d) {
  return {
    sampleId: d.sample_id,
    dispatchSrNo: toInt(d.dispatch_sr_no, 0),
    sourceId: d.source_id || '',
    sourceCode: d.source_code || '',
    subcenter: d.subcenter || '',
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
    reportSavedFileName: d.report_saved_file_name || '',
    reportFileUrl: d.report_file_url || '',
    reportFileType: d.report_file_type || '',
    reportFileSize: d.report_file_size || '',
    reportUploadedAt: d.report_uploaded_at || '',
    reportUploadedBy: d.report_uploaded_by || '',
    storageProvider: d.storage_provider || '',
    storageObjectId: d.storage_object_id || '',
    reportCopy: d.report_copy || null,
    reportHistory: Array.isArray(d.report_history) ? d.report_history : [],
    history: Array.isArray(d.history) ? d.history : [],
    createdDate: d.created_date || '',
    createdBy: d.created_by || '',
    updatedDate: d.updated_date || '',
    updatedBy: d.updated_by || ''
  };
}

export function mapRetestToDb(rt) {
  return {
    retest_id: String(rt.retestId || ''),
    original_sample_id: String(rt.originalSampleId || ''),
    subcenter: String(rt.subcenter || ''),
    village: String(rt.village || ''),
    source_id: String(rt.sourceId || ''),
    source_name: String(rt.sourceName || ''),
    source_type: String(rt.sourceType || ''),
    ownership: String(rt.ownership || 'शासकीय'),
    original_result: String(rt.originalResult || ''),
    retest_collection_date: String(rt.retestCollectionDate || ''),
    retest_dispatch_date: String(rt.retestDispatchDate || ''),
    action_taken: String(rt.actionTaken || ''),
    lab_name: String(rt.labName || ''),
    remarks: String(rt.remarks || ''),
    retest_result: String(rt.retestResult || 'अहवाल अप्राप्त'),
    retest_report_received_date: String(rt.retestReportReceivedDate || ''),
    retest_lab_ref_no: String(rt.retestLabRefNo || ''),
    lab_remarks: String(rt.labRemarks || ''),
    created_date: String(rt.createdDate || ''),
    created_by: String(rt.createdBy || ''),
    updated_date: String(rt.updatedDate || ''),
    updated_at: new Date().toISOString()
  };
}

export function mapDbToRetest(d) {
  return {
    retestId: d.retest_id,
    originalSampleId: d.original_sample_id || '',
    subcenter: d.subcenter || '',
    village: d.village || '',
    sourceId: d.source_id || '',
    sourceName: d.source_name || '',
    sourceType: d.source_type || '',
    ownership: d.ownership || 'शासकीय',
    originalResult: d.original_result || '',
    retestCollectionDate: d.retest_collection_date || '',
    retestDispatchDate: d.retest_dispatch_date || '',
    actionTaken: d.action_taken || '',
    labName: d.lab_name || '',
    remarks: d.remarks || '',
    retestResult: d.retest_result || 'अहवाल अप्राप्त',
    retestReportReceivedDate: d.retest_report_received_date || '',
    retestLabRefNo: d.retest_lab_ref_no || '',
    labRemarks: d.lab_remarks || '',
    createdDate: d.created_date || '',
    createdBy: d.created_by || '',
    updatedDate: d.updated_date || ''
  };
}

export function mapAuditLogToDb(log) {
  return {
    id: String(log.id || `LOG_${Date.now()}`),
    action: String(log.action || ''),
    details: String(log.details || ''),
    actor: String(log.user || log.actor || 'System'),
    log_timestamp: toIsoString(log.timestamp, new Date().toISOString())
  };
}

export function mapDbToAuditLog(d) {
  return {
    id: d.id,
    action: d.action || '',
    details: d.details || '',
    user: d.actor || 'System',
    timestamp: d.log_timestamp || new Date().toISOString()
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
      throw new Error(`Supabase read failed on ${tableName}: ${error.message}`);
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
      throw new Error(`Supabase upsert failed on ${tableName}: ${error.message}`);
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
    const [bsRows, vilRows, dengueRows, monthRows, subRows, empRows, vilMasterRows, transferRows, configRows] =
      await Promise.all([
        fetchAllRows(client, 'bs_data_entry', { column: 'entry_date', ascending: true }),
        fetchAllRows(client, 'village_details', { column: 'entry_date', ascending: true }),
        fetchAllRows(client, 'dengue_chikungunya_entries', { column: 'updated_at', ascending: false }),
        fetchAllRows(client, 'month_master', { column: 'sort_order', ascending: true }),
        fetchAllRows(client, 'subcenter_master', { column: 'id', ascending: true }),
        fetchAllRows(client, 'employee_master', { column: 'id', ascending: true }),
        fetchAllRows(client, 'villages_master', { column: 'id', ascending: true }),
        fetchAllRows(client, 'transfer_history', { column: 'transfer_date', ascending: false }),
        fetchAllRows(client, 'app_config')
      ]);

    const configMap = {};
    for (const c of configRows) {
      configMap[c.config_key] = c.config_value;
    }

    return {
      success: true,
      bsList: bsRows.map(mapDbToBsRow),
      villageList: vilRows.map(mapDbToVillageDetail),
      dengueList: dengueRows.map(mapDbToDengue),
      monthList: monthRows.map(mapDbToMonth),
      subcenterList: subRows.map(mapDbToSubcenter),
      employeeList: empRows.map(mapDbToEmployee),
      villageMasterList: vilMasterRows.map(mapDbToVillageMaster),
      transferList: transferRows.map(mapDbToTransfer),
      configMap
    };
  } catch (err) {
    console.error('[SupabaseStore] fetchAllDataFromSupabase error:', err.message);
    return { success: false, code: err.code || 'SUPABASE_ERROR', error: err.message };
  }
}

export async function syncBsDataEntryToSupabase(bsEntry) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, 'bs_data_entry', [mapBsRowToDb(bsEntry)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncBsDataEntryToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncBatchBsAndVillageDetailsToSupabase(bsEntries = [], villageEntries = []) {
  try {
    const client = assertSupabaseConfigured();
    const bsRows = bsEntries.filter(r => Array.isArray(r) && r[0]).map(mapBsRowToDb);
    const vilMap = new Map();
    for (const v of villageEntries) {
      if (!Array.isArray(v) || !v[0]) continue;
      const mapped = mapVillageDetailToDb(v);
      vilMap.set(mapped.row_key, mapped);
    }
    const vilRows = Array.from(vilMap.values());

    if (bsRows.length > 0) {
      await upsertInChunks(client, 'bs_data_entry', bsRows, 'id');
    }
    if (vilRows.length > 0) {
      await upsertInChunks(client, 'village_details', vilRows, 'row_key');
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
    const { error: bsErr } = await client.from('bs_data_entry').delete().eq('id', String(id));
    if (bsErr) throw new Error(bsErr.message);
    const { error: vilErr } = await client.from('village_details').delete().eq('bs_id', String(id));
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
    await client.from('village_details').delete().neq('row_key', '');
    await client.from('bs_data_entry').delete().neq('id', '');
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
    await upsertInChunks(client, 'dengue_chikungunya_entries', [row], 'id');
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
    const res = await upsertInChunks(client, 'dengue_chikungunya_entries', rows, 'id');
    return res;
  } catch (err) {
    console.error('[SupabaseStore] syncBatchDengueEntriesToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteDengueEntryFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from('dengue_chikungunya_entries').delete().eq('id', String(id));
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
    const { error } = await client.from('dengue_chikungunya_entries').delete().in('id', ids);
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
    const { error } = await client.from('dengue_chikungunya_entries').delete().neq('id', '');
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
    await upsertInChunks(client, 'subcenter_master', [mapSubcenterToDb(sc)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncSubcenterMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteSubcenterFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from('subcenter_master').delete().eq('id', String(id));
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
    await upsertInChunks(client, 'employee_master', [mapEmployeeToDb(emp)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncEmployeeMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteEmployeeFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from('employee_master').delete().eq('id', String(id));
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
    await upsertInChunks(client, 'villages_master', [mapVillageMasterToDb(vil)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncVillagesMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteVillageFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from('villages_master').delete().eq('id', String(id));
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
    const rows = (monthMasterArray || []).map((m, idx) => mapMonthToDb(m, idx));
    return await upsertInChunks(client, 'month_master', rows, 'id');
  } catch (err) {
    console.error('[SupabaseStore] syncBatchMonthMasterToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncTransferHistoryToSupabase(transferObj) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, 'transfer_history', [mapTransferToDb(transferObj)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncTransferHistoryToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function saveAppConfigToSupabase(configKey, configValue) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(
      client,
      'app_config',
      [{ config_key: String(configKey), config_value: configValue ?? {}, updated_at: new Date().toISOString() }],
      'config_key'
    );
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] saveAppConfigToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

// =========================================================================
// NWBDCP WATER QUALITY & SUPABASE STORAGE OPERATIONS
// =========================================================================

export async function fetchAllNwbdcpFromSupabase() {
  try {
    const client = assertSupabaseConfigured();
    const [sources, dispatches, retests, logs] = await Promise.all([
      fetchAllRows(client, 'nwbdcp_water_sources', { column: 'id', ascending: true }),
      fetchAllRows(client, 'nwbdcp_sample_dispatches', { column: 'dispatch_date', ascending: false }),
      fetchAllRows(client, 'nwbdcp_retests', { column: 'retest_dispatch_date', ascending: false }),
      fetchAllRows(client, 'nwbdcp_audit_logs', { column: 'log_timestamp', ascending: false })
    ]);
    return {
      success: true,
      waterSources: sources.map(mapDbToWaterSource),
      sampleDispatches: dispatches.map(mapDbToSampleDispatch),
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
    await upsertInChunks(client, 'nwbdcp_water_sources', [mapWaterSourceToDb(source)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncWaterSourceToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function deleteWaterSourceFromSupabase(id) {
  try {
    const client = assertSupabaseConfigured();
    const { error } = await client.from('nwbdcp_water_sources').delete().eq('id', String(id));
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
    return await upsertInChunks(client, 'nwbdcp_sample_dispatches', rows, 'sample_id');
  } catch (err) {
    console.error('[SupabaseStore] syncSampleDispatchesToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncRetestToSupabase(retest) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, 'nwbdcp_retests', [mapRetestToDb(retest)], 'retest_id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncRetestToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function syncAuditLogToSupabase(logEntry) {
  try {
    const client = assertSupabaseConfigured();
    await upsertInChunks(client, 'nwbdcp_audit_logs', [mapAuditLogToDb(logEntry)], 'id');
    return { success: true };
  } catch (err) {
    console.error('[SupabaseStore] syncAuditLogToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}

export async function uploadNwbdcpReportFileToSupabase({ sampleId, fileName, fileBuffer, ext, mimeType, user = 'Web User' }) {
  const client = assertSupabaseConfigured();
  const { storageBucket } = getSupabaseConfig();

  const cleanSampleId = String(sampleId || `GENERIC_${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
  const todayYear = new Date().getFullYear();
  const todayMonth = String(new Date().getMonth() + 1).padStart(2, '0');
  const storageObjectId = `NWBDCP_REP_${cleanSampleId}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const savedFileName = `REP_${cleanSampleId}_${Date.now()}.${ext}`;
  const storagePath = `${todayYear}/${todayMonth}/${cleanSampleId}/${savedFileName}`;

  const { error: uploadError } = await client.storage
    .from(storageBucket)
    .upload(storagePath, fileBuffer, { contentType: mimeType, upsert: false });

  if (uploadError) {
    throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
  }

  const fileSizeFormatted = fileBuffer.length > 1024 * 1024
    ? `${(fileBuffer.length / (1024 * 1024)).toFixed(2)} MB`
    : `${(fileBuffer.length / 1024).toFixed(1)} KB`;

  const uploadedAt = new Date().toISOString();
  const metaRow = {
    storage_object_id: storageObjectId,
    sample_id: cleanSampleId,
    file_name: fileName,
    saved_file_name: savedFileName,
    storage_bucket: storageBucket,
    storage_path: storagePath,
    file_type: ext.toUpperCase(),
    file_size: fileSizeFormatted,
    file_size_bytes: fileBuffer.length,
    mime_type: mimeType,
    storage_provider: 'SUPABASE_STORAGE',
    uploaded_at: uploadedAt,
    uploaded_by: user
  };

  const { error: metaError } = await client
    .from('nwbdcp_report_files')
    .upsert([metaRow], { onConflict: 'storage_object_id' });

  if (metaError) {
    throw new Error(`Supabase report metadata insert failed: ${metaError.message}`);
  }

  return {
    reportFileName: fileName,
    reportSavedFileName: savedFileName,
    reportFileUrl: `/api/nwbdcp/report-file/${storageObjectId}`,
    reportFileType: ext.toUpperCase(),
    reportFileSize: fileSizeFormatted,
    reportUploadedAt: uploadedAt,
    reportUploadedBy: user,
    storageProvider: 'SUPABASE_STORAGE',
    storageObjectId,
    mimeType
  };
}

export async function downloadNwbdcpReportFileFromSupabase(storageObjectId) {
  const client = assertSupabaseConfigured();
  const safeId = String(storageObjectId || '').replace(/[^a-zA-Z0-9_\-]/g, '');
  if (!safeId) return null;

  const { data: meta, error: metaError } = await client
    .from('nwbdcp_report_files')
    .select('*')
    .eq('storage_object_id', safeId)
    .maybeSingle();

  if (metaError || !meta) return null;

  const { data: blob, error: dlError } = await client.storage
    .from(meta.storage_bucket || DEFAULT_STORAGE_BUCKET)
    .download(meta.storage_path);

  if (dlError || !blob) return null;

  const arrayBuffer = await blob.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    mimeType: meta.mime_type || 'application/octet-stream',
    fileName: meta.file_name || `${safeId}.pdf`
  };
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
      auditLogCount: 0,
      configCount: 0
    };

    if (Array.isArray(storeData.subcenterMaster) && storeData.subcenterMaster.length) {
      results.subcenterCount = (await upsertInChunks(client, 'subcenter_master', storeData.subcenterMaster.map(mapSubcenterToDb), 'id')).count;
    }
    if (Array.isArray(storeData.villagesMaster) && storeData.villagesMaster.length) {
      results.villageMasterCount = (await upsertInChunks(client, 'villages_master', storeData.villagesMaster.map(mapVillageMasterToDb), 'id')).count;
    }
    if (Array.isArray(storeData.employeeMaster) && storeData.employeeMaster.length) {
      results.employeeCount = (await upsertInChunks(client, 'employee_master', storeData.employeeMaster.map(mapEmployeeToDb), 'id')).count;
    }
    if (Array.isArray(storeData.transferHistory) && storeData.transferHistory.length) {
      results.transferHistoryCount = (await upsertInChunks(client, 'transfer_history', storeData.transferHistory.map(mapTransferToDb), 'id')).count;
    }
    if (Array.isArray(storeData.monthMaster) && storeData.monthMaster.length) {
      results.monthMasterCount = (await upsertInChunks(client, 'month_master', storeData.monthMaster.map((m, i) => mapMonthToDb(m, i)), 'id')).count;
    }
    if (Array.isArray(storeData.bsDataEntry) && storeData.bsDataEntry.length) {
      const seen = new Map();
      storeData.bsDataEntry.filter(r => Array.isArray(r) && r[0]).forEach(r => seen.set(String(r[0]), mapBsRowToDb(r)));
      results.bsDataCount = (await upsertInChunks(client, 'bs_data_entry', Array.from(seen.values()), 'id')).count;
    }
    if (Array.isArray(storeData.villageDetails) && storeData.villageDetails.length) {
      const seen = new Map();
      storeData.villageDetails.filter(v => Array.isArray(v) && v[0]).forEach(v => {
        const mapped = mapVillageDetailToDb(v);
        seen.set(mapped.row_key, mapped);
      });
      results.villageDetailCount = (await upsertInChunks(client, 'village_details', Array.from(seen.values()), 'row_key')).count;
    }
    if (Array.isArray(storeData.dengueChikungunyaEntries) && storeData.dengueChikungunyaEntries.length) {
      results.dengueCount = (await upsertInChunks(client, 'dengue_chikungunya_entries', storeData.dengueChikungunyaEntries.map(mapDengueToDb), 'id')).count;
    }
    if (storeData.googleSheetConfig && typeof storeData.googleSheetConfig === 'object') {
      await upsertInChunks(client, 'app_config', [{
        config_key: 'googleSheetConfig',
        config_value: storeData.googleSheetConfig,
        updated_at: new Date().toISOString()
      }], 'config_key');
      results.configCount = 1;
    }
    if (Array.isArray(storeData.waterSources) && storeData.waterSources.length) {
      results.waterSourceCount = (await upsertInChunks(client, 'nwbdcp_water_sources', storeData.waterSources.map(mapWaterSourceToDb), 'id')).count;
    }
    if (Array.isArray(storeData.sampleDispatches) && storeData.sampleDispatches.length) {
      results.sampleDispatchCount = (await upsertInChunks(client, 'nwbdcp_sample_dispatches', storeData.sampleDispatches.map(mapSampleDispatchToDb), 'sample_id')).count;
    }
    if (Array.isArray(storeData.retests) && storeData.retests.length) {
      results.retestCount = (await upsertInChunks(client, 'nwbdcp_retests', storeData.retests.map(mapRetestToDb), 'retest_id')).count;
    }
    if (Array.isArray(storeData.auditLogs) && storeData.auditLogs.length) {
      results.auditLogCount = (await upsertInChunks(client, 'nwbdcp_audit_logs', storeData.auditLogs.map(mapAuditLogToDb), 'id')).count;
    }

    return { success: true, results };
  } catch (err) {
    console.error('[SupabaseStore] transferAllDataToSupabase error:', err.message);
    return { success: false, code: err.code, error: err.message };
  }
}
