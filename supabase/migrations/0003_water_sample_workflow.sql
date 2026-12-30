-- =========================================================================
-- NWBDCP — INDEPENDENT WATER SAMPLE MANAGEMENT WORKFLOW
-- Migration: 0003_water_sample_workflow.sql
-- =========================================================================
-- IMPORTANT:
--   * REVIEW THIS FILE CAREFULLY BEFORE EXECUTING IN SUPABASE SQL EDITOR.
--   * This migration creates ONLY 3 new independent tables and 1 helper
--     trigger function. It does NOT alter, rename, delete, or touch ANY
--     existing NVBDCP or legacy NWBDCP table, trigger, policy, or record.
--   * No Base64 report file contents are stored in Supabase. Only Google
--     Drive file metadata and private reference identifiers are stored.
-- =========================================================================

-- Independent updated_at trigger function (does not modify existing triggers/functions)
CREATE OR REPLACE FUNCTION public.water_sample_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -------------------------------------------------------------------------
-- 1. WATER SAMPLE WORKFLOW TABLE
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.water_sample_workflow (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL UNIQUE,
  subcenter_id TEXT NOT NULL,
  subcenter_name TEXT NOT NULL,
  village TEXT NOT NULL,
  water_source_id TEXT NOT NULL,
  water_source_code TEXT NOT NULL DEFAULT '',
  water_source_name TEXT NOT NULL,
  water_source_type TEXT NOT NULL DEFAULT '',
  collection_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN (
      'Pending',
      'Source Selected',
      'Form Generated',
      'Sticker Printed',
      'Sent to Laboratory',
      'Report Received',
      'Report Uploaded',
      'Completed'
    )
  ),
  lab_name TEXT NOT NULL DEFAULT '',
  dispatch_date DATE,
  dispatched_by TEXT NOT NULL DEFAULT '',
  dispatched_at TIMESTAMPTZ,
  form_generated_at TIMESTAMPTZ,
  form_generated_by TEXT NOT NULL DEFAULT '',
  sticker_printed_at TIMESTAMPTZ,
  sticker_printed_by TEXT NOT NULL DEFAULT '',
  report_received_at TIMESTAMPTZ,
  report_received_by TEXT NOT NULL DEFAULT '',
  report_uploaded_at TIMESTAMPTZ,
  report_uploaded_by TEXT NOT NULL DEFAULT '',
  completed_at TIMESTAMPTZ,
  completed_by TEXT NOT NULL DEFAULT '',
  remarks TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Prevent duplicate registration for the same water source on the same date
  CONSTRAINT uq_water_sample_source_date UNIQUE (water_source_id, collection_date),
  CONSTRAINT chk_water_sample_id_format CHECK (sample_id ~ '^[A-Za-z0-9_-]{6,64}$')
);

CREATE INDEX IF NOT EXISTS idx_wsw_subcenter_id ON public.water_sample_workflow (subcenter_id);
CREATE INDEX IF NOT EXISTS idx_wsw_water_source_id ON public.water_sample_workflow (water_source_id);
CREATE INDEX IF NOT EXISTS idx_wsw_collection_date ON public.water_sample_workflow (collection_date DESC);
CREATE INDEX IF NOT EXISTS idx_wsw_status ON public.water_sample_workflow (status);
CREATE INDEX IF NOT EXISTS idx_wsw_dispatch_date ON public.water_sample_workflow (dispatch_date DESC);

-- -------------------------------------------------------------------------
-- 2. WATER SAMPLE REPORTS TABLE (Google Drive Metadata Only — NO Base64)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.water_sample_reports (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL REFERENCES public.water_sample_workflow(sample_id) ON DELETE CASCADE,
  drive_file_id TEXT NOT NULL UNIQUE,
  drive_folder_id TEXT NOT NULL DEFAULT '',
  folder_path TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL,
  saved_file_name TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL CHECK (
    mime_type IN ('application/pdf', 'image/jpeg', 'image/png')
  ),
  file_size_bytes BIGINT NOT NULL CHECK (
    file_size_bytes > 0 AND file_size_bytes <= 15728640
  ),
  file_size_display TEXT NOT NULL DEFAULT '',
  upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  uploaded_by TEXT NOT NULL,
  access_reference TEXT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  replacement_reason TEXT NOT NULL DEFAULT '',
  deleted_at TIMESTAMPTZ,
  deleted_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent accidental duplicate active report upload for the same Sample ID
CREATE UNIQUE INDEX IF NOT EXISTS uq_wsr_active_sample_report
  ON public.water_sample_reports (sample_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_wsr_sample_id ON public.water_sample_reports (sample_id);
CREATE INDEX IF NOT EXISTS idx_wsr_upload_date ON public.water_sample_reports (upload_date DESC);
CREATE INDEX IF NOT EXISTS idx_wsr_drive_folder_id ON public.water_sample_reports (drive_folder_id);

-- -------------------------------------------------------------------------
-- 3. WATER SAMPLE ACTIVITY LOG (Immutable Stage & Audit Trail)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.water_sample_activity_log (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL REFERENCES public.water_sample_workflow(sample_id) ON DELETE CASCADE,
  status_from TEXT NOT NULL DEFAULT '',
  status_to TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  actor TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wsal_sample_id ON public.water_sample_activity_log (sample_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wsal_created_at ON public.water_sample_activity_log (created_at DESC);

-- -------------------------------------------------------------------------
-- 4. OPTIONAL SAFE FOREIGN KEYS TO EXISTING MASTER TABLES
-- -------------------------------------------------------------------------
-- Automatically links to whichever master table naming exists in this
-- Supabase project ("NVBDCP_Subcenters" / subcenter_master and
-- "NWBDCP_WaterSources" / nwbdcp_water_sources) WITHOUT altering those tables.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'NVBDCP_Subcenters'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'fk_wsw_subcenter_nvbdcp'
    ) THEN
      ALTER TABLE public.water_sample_workflow
        ADD CONSTRAINT fk_wsw_subcenter_nvbdcp
        FOREIGN KEY (subcenter_id) REFERENCES public."NVBDCP_Subcenters"(id)
        ON UPDATE CASCADE ON DELETE RESTRICT NOT VALID;
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'subcenter_master'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'fk_wsw_subcenter_master'
    ) THEN
      ALTER TABLE public.water_sample_workflow
        ADD CONSTRAINT fk_wsw_subcenter_master
        FOREIGN KEY (subcenter_id) REFERENCES public.subcenter_master(id)
        ON UPDATE CASCADE ON DELETE RESTRICT NOT VALID;
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'NWBDCP_WaterSources'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'fk_wsw_water_source_nwbdcp'
    ) THEN
      ALTER TABLE public.water_sample_workflow
        ADD CONSTRAINT fk_wsw_water_source_nwbdcp
        FOREIGN KEY (water_source_id) REFERENCES public."NWBDCP_WaterSources"(id)
        ON UPDATE CASCADE ON DELETE RESTRICT NOT VALID;
    END IF;
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'nwbdcp_water_sources'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'fk_wsw_water_source_master'
    ) THEN
      ALTER TABLE public.water_sample_workflow
        ADD CONSTRAINT fk_wsw_water_source_master
        FOREIGN KEY (water_source_id) REFERENCES public.nwbdcp_water_sources(id)
        ON UPDATE CASCADE ON DELETE RESTRICT NOT VALID;
    END IF;
  END IF;
END $$;

-- -------------------------------------------------------------------------
-- 5. UPDATED_AT TRIGGERS (New Tables Only)
-- -------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_wsw_updated_at ON public.water_sample_workflow;
CREATE TRIGGER trg_wsw_updated_at
  BEFORE UPDATE ON public.water_sample_workflow
  FOR EACH ROW EXECUTE FUNCTION public.water_sample_set_updated_at();

DROP TRIGGER IF EXISTS trg_wsr_updated_at ON public.water_sample_reports;
CREATE TRIGGER trg_wsr_updated_at
  BEFORE UPDATE ON public.water_sample_reports
  FOR EACH ROW EXECUTE FUNCTION public.water_sample_set_updated_at();

-- -------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) — LEAST PRIVILEGE
-- -------------------------------------------------------------------------
-- Server backend communicates using SUPABASE_SERVICE_ROLE_KEY (server-side only).
-- Anonymous / public access is explicitly denied so confidential water sample
-- metadata and private report references cannot be read or modified publicly.
ALTER TABLE public.water_sample_workflow ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_sample_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_sample_activity_log ENABLE ROW LEVEL SECURITY;

-- Service role full access policies
DROP POLICY IF EXISTS wsw_service_role_all ON public.water_sample_workflow;
CREATE POLICY wsw_service_role_all
  ON public.water_sample_workflow
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS wsr_service_role_all ON public.water_sample_reports;
CREATE POLICY wsr_service_role_all
  ON public.water_sample_reports
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS wsal_service_role_all ON public.water_sample_activity_log;
CREATE POLICY wsal_service_role_all
  ON public.water_sample_activity_log
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Authenticated users: read-only access (writes go through validated backend API)
-- Uncomment/adapt to role claims if you enable direct Supabase Auth JWT access.
DROP POLICY IF EXISTS wsw_authenticated_read ON public.water_sample_workflow;
CREATE POLICY wsw_authenticated_read
  ON public.water_sample_workflow
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS wsr_authenticated_read ON public.water_sample_reports;
CREATE POLICY wsr_authenticated_read
  ON public.water_sample_reports
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS wsal_authenticated_read ON public.water_sample_activity_log;
CREATE POLICY wsal_authenticated_read
  ON public.water_sample_activity_log
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);
