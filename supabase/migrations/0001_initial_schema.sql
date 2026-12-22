-- =========================================================================
-- PHC Bhada NVBDCP & NWBDCP — Complete Supabase (PostgreSQL) Schema
-- =========================================================================
-- Run this script in Supabase Dashboard -> SQL Editor BEFORE running the
-- seed/migration script (supabase/0002_seed_data.sql or npm run migrate:supabase).
--
-- All persistence uses Supabase PostgreSQL + Supabase Storage.
-- No local JSON/localStorage or Firebase Firestore storage is used.
-- =========================================================================

-- Helper trigger function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -------------------------------------------------------------------------
-- 1. SUBCENTER MASTER
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subcenter_master (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  headquarter TEXT NOT NULL DEFAULT '',
  contact_person TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  population INTEGER NOT NULL DEFAULT 0,
  houses INTEGER NOT NULL DEFAULT 0,
  villages JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subcenter_master_name ON public.subcenter_master (name);

-- -------------------------------------------------------------------------
-- 2. VILLAGES MASTER
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.villages_master (
  id TEXT PRIMARY KEY,
  subcenter TEXT NOT NULL DEFAULT '',
  village_name TEXT NOT NULL,
  population INTEGER NOT NULL DEFAULT 0,
  houses INTEGER NOT NULL DEFAULT 0,
  households INTEGER NOT NULL DEFAULT 0,
  annual_smear_target INTEGER NOT NULL DEFAULT 0,
  asha_name TEXT NOT NULL DEFAULT '',
  assigned_employees JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_villages_master_subcenter ON public.villages_master (subcenter);
CREATE INDEX IF NOT EXISTS idx_villages_master_name ON public.villages_master (village_name);

-- -------------------------------------------------------------------------
-- 3. EMPLOYEE MASTER
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employee_master (
  id TEXT PRIMARY KEY,
  upkendra TEXT NOT NULL DEFAULT '',
  employee_name TEXT NOT NULL,
  designation TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  bs_code TEXT NOT NULL DEFAULT '',
  mobile TEXT NOT NULL DEFAULT '',
  village_list JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_master_upkendra ON public.employee_master (upkendra);
CREATE INDEX IF NOT EXISTS idx_employee_master_bs_code ON public.employee_master (bs_code);

-- -------------------------------------------------------------------------
-- 4. EMPLOYEE TRANSFER HISTORY
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transfer_history (
  id TEXT PRIMARY KEY,
  transfer_date TIMESTAMPTZ,
  date_formatted TEXT NOT NULL DEFAULT '',
  employee_id TEXT NOT NULL DEFAULT '',
  employee_name TEXT NOT NULL DEFAULT '',
  designation TEXT NOT NULL DEFAULT '',
  from_upkendra TEXT NOT NULL DEFAULT '',
  to_upkendra TEXT NOT NULL DEFAULT '',
  previous_villages JSONB NOT NULL DEFAULT '[]'::jsonb,
  new_villages JSONB NOT NULL DEFAULT '[]'::jsonb,
  bs_code TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  order_no TEXT NOT NULL DEFAULT '',
  transferred_by TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 5. MONTH MASTER (NVBDCP Monthly Indicators & Progressives)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.month_master (
  id TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  f1_start TIMESTAMPTZ,
  f1_end TIMESTAMPTZ,
  f2_start TIMESTAMPTZ,
  f2_end TIMESTAMPTZ,
  new_opd INTEGER NOT NULL DEFAULT 0,
  prog_new_opd INTEGER NOT NULL DEFAULT 0,
  mpw_fn1 INTEGER NOT NULL DEFAULT 0,
  mpw_fn2 INTEGER NOT NULL DEFAULT 0,
  mpw_home_visits INTEGER NOT NULL DEFAULT 0,
  prog_mpw_fn1 INTEGER NOT NULL DEFAULT 0,
  prog_mpw_fn2 INTEGER NOT NULL DEFAULT 0,
  prog_mpw_home_visits INTEGER NOT NULL DEFAULT 0,
  anm_fn1 INTEGER NOT NULL DEFAULT 0,
  anm_fn2 INTEGER NOT NULL DEFAULT 0,
  anm_home_visits INTEGER NOT NULL DEFAULT 0,
  prog_anm_fn1 INTEGER NOT NULL DEFAULT 0,
  prog_anm_fn2 INTEGER NOT NULL DEFAULT 0,
  prog_anm_home_visits INTEGER NOT NULL DEFAULT 0,
  asha_home_visits INTEGER NOT NULL DEFAULT 0,
  prog_asha_home_visits INTEGER NOT NULL DEFAULT 0,
  fever_cases INTEGER NOT NULL DEFAULT 0,
  prog_fever_cases INTEGER NOT NULL DEFAULT 0,
  blood_smears INTEGER NOT NULL DEFAULT 0,
  prog_blood_smears INTEGER NOT NULL DEFAULT 0,
  blood_smears_manual INTEGER NOT NULL DEFAULT 0,
  treated_cases INTEGER NOT NULL DEFAULT 0,
  prog_treated_cases INTEGER NOT NULL DEFAULT 0,
  chloroquine_spent INTEGER NOT NULL DEFAULT 0,
  prog_chloroquine_spent INTEGER NOT NULL DEFAULT 0,
  prior_opd_sum INTEGER NOT NULL DEFAULT 0,
  prior_fever_sum INTEGER NOT NULL DEFAULT 0,
  prior_smears_sum INTEGER NOT NULL DEFAULT 0,
  prior_treated_sum INTEGER NOT NULL DEFAULT 0,
  prior_cq_sum INTEGER NOT NULL DEFAULT 0,
  prior_mpw_fn1_sum INTEGER NOT NULL DEFAULT 0,
  prior_mpw_fn2_sum INTEGER NOT NULL DEFAULT 0,
  prior_mpw_sum INTEGER NOT NULL DEFAULT 0,
  prior_anm_fn1_sum INTEGER NOT NULL DEFAULT 0,
  prior_anm_fn2_sum INTEGER NOT NULL DEFAULT 0,
  prior_anm_sum INTEGER NOT NULL DEFAULT 0,
  prior_asha_sum INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 6. BS DATA ENTRY (Blood Smear Slide Entries)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bs_data_entry (
  id TEXT PRIMARY KEY,
  entry_date TIMESTAMPTZ NOT NULL,
  upkendra TEXT NOT NULL DEFAULT '',
  employee_name TEXT NOT NULL DEFAULT '',
  designation TEXT NOT NULL DEFAULT '',
  bs_code TEXT NOT NULL DEFAULT '',
  bundle_number TEXT NOT NULL DEFAULT '',
  pasun INTEGER NOT NULL DEFAULT 0,
  paraynt INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bs_data_entry_date ON public.bs_data_entry (entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_bs_data_entry_upkendra ON public.bs_data_entry (upkendra);
CREATE INDEX IF NOT EXISTS idx_bs_data_entry_bs_code ON public.bs_data_entry (bs_code);

-- -------------------------------------------------------------------------
-- 7. VILLAGE DETAILS (Village-wise Blood Smear Breakdown)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.village_details (
  row_key TEXT PRIMARY KEY,
  bs_id TEXT NOT NULL,
  employee_name TEXT NOT NULL DEFAULT '',
  entry_date TIMESTAMPTZ NOT NULL,
  village_name TEXT NOT NULL DEFAULT '',
  sample_count INTEGER NOT NULL DEFAULT 0,
  male_count INTEGER NOT NULL DEFAULT 0,
  female_count INTEGER NOT NULL DEFAULT 0,
  upkendra TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_village_details_bs_id ON public.village_details (bs_id);
CREATE INDEX IF NOT EXISTS idx_village_details_date ON public.village_details (entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_village_details_village ON public.village_details (village_name);

-- -------------------------------------------------------------------------
-- 8. DENGUE & CHIKUNGUNYA ENTRIES
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dengue_chikungunya_entries (
  id TEXT PRIMARY KEY,
  patient_name TEXT NOT NULL DEFAULT '',
  mobile TEXT NOT NULL DEFAULT '',
  house_no TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  upkendra TEXT NOT NULL DEFAULT '',
  taluka TEXT NOT NULL DEFAULT 'AUSA',
  district TEXT NOT NULL DEFAULT 'LATUR',
  hospital_address TEXT NOT NULL DEFAULT '',
  patient_reg_no TEXT NOT NULL DEFAULT '',
  ward_no TEXT NOT NULL DEFAULT '',
  bed_no TEXT NOT NULL DEFAULT '',
  age INTEGER NOT NULL DEFAULT 0,
  sex TEXT NOT NULL DEFAULT '',
  date_onset TEXT NOT NULL DEFAULT '',
  sample_nature TEXT NOT NULL DEFAULT 'Serum',
  date_collection TEXT NOT NULL DEFAULT '',
  dengue_result TEXT NOT NULL DEFAULT 'Pending',
  dengue_test_type TEXT NOT NULL DEFAULT '',
  dengue_report_ref TEXT NOT NULL DEFAULT '',
  dengue_report_date TEXT NOT NULL DEFAULT '',
  chikungunya_result TEXT NOT NULL DEFAULT 'Pending',
  chikungunya_test_type TEXT NOT NULL DEFAULT '',
  chikungunya_report_ref TEXT NOT NULL DEFAULT '',
  chikungunya_report_date TEXT NOT NULL DEFAULT '',
  test_result TEXT NOT NULL DEFAULT 'Pending',
  sync_status TEXT NOT NULL DEFAULT 'SYNCED',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dengue_entries_village ON public.dengue_chikungunya_entries (village);
CREATE INDEX IF NOT EXISTS idx_dengue_entries_date ON public.dengue_chikungunya_entries (date_collection);

-- -------------------------------------------------------------------------
-- 9. PENDING SYNC QUEUE
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pending_sync_queue (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 10. APP CONFIG & METADATA
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_config (
  config_key TEXT PRIMARY KEY,
  config_value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 11. NWBDCP WATER SOURCES
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_water_sources (
  id TEXT PRIMARY KEY,
  source_code TEXT NOT NULL DEFAULT '',
  source_id TEXT NOT NULL DEFAULT '',
  subcenter TEXT NOT NULL DEFAULT '',
  gram_panchayat TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT '',
  ownership TEXT NOT NULL DEFAULT 'शासकीय',
  status TEXT NOT NULL DEFAULT 'Active',
  location TEXT NOT NULL DEFAULT '',
  created_date TEXT NOT NULL DEFAULT '',
  updated_date TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nwbdcp_sources_subcenter ON public.nwbdcp_water_sources (subcenter);
CREATE INDEX IF NOT EXISTS idx_nwbdcp_sources_village ON public.nwbdcp_water_sources (village);

-- -------------------------------------------------------------------------
-- 12. NWBDCP SAMPLE DISPATCHES & RESULTS
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_sample_dispatches (
  sample_id TEXT PRIMARY KEY,
  dispatch_sr_no INTEGER NOT NULL DEFAULT 0,
  source_id TEXT NOT NULL DEFAULT '',
  source_code TEXT NOT NULL DEFAULT '',
  subcenter TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT '',
  ownership TEXT NOT NULL DEFAULT 'शासकीय',
  location TEXT NOT NULL DEFAULT '',
  collection_date TEXT NOT NULL DEFAULT '',
  dispatch_date TEXT NOT NULL DEFAULT '',
  lab_name TEXT NOT NULL DEFAULT '',
  dispatched_by TEXT NOT NULL DEFAULT '',
  remarks TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'पाठविलेले',
  result TEXT NOT NULL DEFAULT 'अहवाल अप्राप्त',
  report_received_date TEXT NOT NULL DEFAULT '',
  lab_ref_no TEXT NOT NULL DEFAULT '',
  lab_remarks TEXT NOT NULL DEFAULT '',
  report_file_name TEXT NOT NULL DEFAULT '',
  report_saved_file_name TEXT NOT NULL DEFAULT '',
  report_file_url TEXT NOT NULL DEFAULT '',
  report_file_type TEXT NOT NULL DEFAULT '',
  report_file_size TEXT NOT NULL DEFAULT '',
  report_uploaded_at TEXT NOT NULL DEFAULT '',
  report_uploaded_by TEXT NOT NULL DEFAULT '',
  storage_provider TEXT NOT NULL DEFAULT '',
  storage_object_id TEXT NOT NULL DEFAULT '',
  report_copy JSONB,
  report_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_date TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  updated_date TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nwbdcp_dispatches_date ON public.nwbdcp_sample_dispatches (dispatch_date DESC);
CREATE INDEX IF NOT EXISTS idx_nwbdcp_dispatches_subcenter ON public.nwbdcp_sample_dispatches (subcenter);

-- -------------------------------------------------------------------------
-- 13. NWBDCP SAMPLE RESULTS
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_sample_results (
  id TEXT PRIMARY KEY,
  sample_id TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -------------------------------------------------------------------------
-- 14. NWBDCP RETESTS
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_retests (
  retest_id TEXT PRIMARY KEY,
  original_sample_id TEXT NOT NULL DEFAULT '',
  subcenter TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  source_id TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL DEFAULT '',
  ownership TEXT NOT NULL DEFAULT 'शासकीय',
  original_result TEXT NOT NULL DEFAULT '',
  retest_collection_date TEXT NOT NULL DEFAULT '',
  retest_dispatch_date TEXT NOT NULL DEFAULT '',
  action_taken TEXT NOT NULL DEFAULT '',
  lab_name TEXT NOT NULL DEFAULT '',
  remarks TEXT NOT NULL DEFAULT '',
  retest_result TEXT NOT NULL DEFAULT 'अहवाल अप्राप्त',
  retest_report_received_date TEXT NOT NULL DEFAULT '',
  retest_lab_ref_no TEXT NOT NULL DEFAULT '',
  lab_remarks TEXT NOT NULL DEFAULT '',
  created_date TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  updated_date TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nwbdcp_retests_original ON public.nwbdcp_retests (original_sample_id);

-- -------------------------------------------------------------------------
-- 15. NWBDCP AUDIT LOGS
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_audit_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'System',
  log_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nwbdcp_audit_logs_ts ON public.nwbdcp_audit_logs (log_timestamp DESC);

-- -------------------------------------------------------------------------
-- 16. NWBDCP REPORT FILES (Metadata linked to Supabase Storage)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.nwbdcp_report_files (
  storage_object_id TEXT PRIMARY KEY,
  sample_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  saved_file_name TEXT NOT NULL DEFAULT '',
  storage_bucket TEXT NOT NULL DEFAULT 'nwbdcp-reports',
  storage_path TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL DEFAULT '',
  file_size TEXT NOT NULL DEFAULT '',
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  storage_provider TEXT NOT NULL DEFAULT 'SUPABASE_STORAGE',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  uploaded_by TEXT NOT NULL DEFAULT 'Web User'
);

CREATE INDEX IF NOT EXISTS idx_nwbdcp_report_files_sample ON public.nwbdcp_report_files (sample_id);

-- -------------------------------------------------------------------------
-- ATTACH updated_at TRIGGERS
-- -------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'subcenter_master',
    'villages_master',
    'employee_master',
    'month_master',
    'bs_data_entry',
    'village_details',
    'dengue_chikungunya_entries',
    'app_config',
    'nwbdcp_water_sources',
    'nwbdcp_sample_dispatches',
    'nwbdcp_retests'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- -------------------------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (Server uses SUPABASE_SERVICE_ROLE_KEY)
-- -------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'subcenter_master',
    'villages_master',
    'employee_master',
    'transfer_history',
    'month_master',
    'bs_data_entry',
    'village_details',
    'dengue_chikungunya_entries',
    'pending_sync_queue',
    'app_config',
    'nwbdcp_water_sources',
    'nwbdcp_sample_dispatches',
    'nwbdcp_sample_results',
    'nwbdcp_retests',
    'nwbdcp_audit_logs',
    'nwbdcp_report_files'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END $$;

-- -------------------------------------------------------------------------
-- SUPABASE STORAGE BUCKET FOR NWBDCP LAB REPORT FILES (Private)
-- -------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('nwbdcp-reports', 'nwbdcp-reports', false)
ON CONFLICT (id) DO NOTHING;
