-- =========================================================================
-- NWBDCP — DUAL WATER TESTING IMPLEMENTATION (Additive Migration)
-- Migration: 0004_dual_water_testing.sql
-- =========================================================================
-- IMPORTANT:
--   * Execute AFTER 0003_water_sample_workflow.sql in Supabase SQL Editor.
--   * REVIEW THIS SQL BEFORE EXECUTION.
--   * Touches ONLY the independent Water Sample Workflow tables.
--   * Does NOT alter, rename, delete, or affect ANY NVBDCP or legacy NWBDCP
--     table, trigger, function, record, or RLS policy.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. EXTEND water_sample_workflow OVERALL STATUS FOR DUAL TESTING
-- -------------------------------------------------------------------------
ALTER TABLE public.water_sample_workflow
  DROP CONSTRAINT IF EXISTS water_sample_workflow_status_check;

ALTER TABLE public.water_sample_workflow
  ADD CONSTRAINT water_sample_workflow_status_check CHECK (
    status IN (
      'Pending',
      'In Progress',
      'Source Selected',
      'Form Generated',
      'Sticker Printed',
      'Sent to Laboratory',
      'Report Received',
      'Report Uploaded',
      'Completed'
    )
  );

-- -------------------------------------------------------------------------
-- 2. CREATE INDEPENDENT EXAMINATIONS TABLE (Exactly 2 per Sample: BIO & CHEM)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.water_sample_examinations (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL REFERENCES public.water_sample_workflow(sample_id) ON DELETE CASCADE,
  examination_id TEXT NOT NULL UNIQUE,
  examination_type TEXT NOT NULL CHECK (
    examination_type IN ('Bacteriological', 'Chemical')
  ),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN (
      'Pending',
      'Form Generated',
      'Sticker Printed',
      'Sent to Laboratory',
      'Report Received',
      'Report Uploaded',
      'Completed'
    )
  ),
  lab_name TEXT NOT NULL DEFAULT '',
  form_generated_at TIMESTAMPTZ,
  form_generated_by TEXT NOT NULL DEFAULT '',
  sticker_printed_at TIMESTAMPTZ,
  sticker_printed_by TEXT NOT NULL DEFAULT '',
  dispatch_date DATE,
  dispatched_by TEXT NOT NULL DEFAULT '',
  dispatched_at TIMESTAMPTZ,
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

  -- Enforce exactly one Bacteriological and one Chemical exam per common Sample ID
  CONSTRAINT uq_wse_sample_exam_type UNIQUE (sample_id, examination_type),
  CONSTRAINT chk_wse_exam_id_format CHECK (examination_id ~ '^[A-Za-z0-9_-]{6,80}$'),
  CONSTRAINT chk_wse_exam_id_suffix CHECK (
    (examination_type = 'Bacteriological' AND examination_id LIKE '%-BIO') OR
    (examination_type = 'Chemical' AND examination_id LIKE '%-CHEM')
  )
);

CREATE INDEX IF NOT EXISTS idx_wse_sample_id ON public.water_sample_examinations (sample_id);
CREATE INDEX IF NOT EXISTS idx_wse_type_status ON public.water_sample_examinations (examination_type, status);
CREATE INDEX IF NOT EXISTS idx_wse_dispatch_date ON public.water_sample_examinations (dispatch_date DESC);

-- -------------------------------------------------------------------------
-- 3. EXTEND water_sample_reports WITH EXAMINATION LINKAGE (NO Base64)
-- -------------------------------------------------------------------------
ALTER TABLE public.water_sample_reports
  ADD COLUMN IF NOT EXISTS examination_id TEXT,
  ADD COLUMN IF NOT EXISTS examination_type TEXT;

-- Add foreign key & type check safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_wsr_examination_id'
  ) THEN
    ALTER TABLE public.water_sample_reports
      ADD CONSTRAINT fk_wsr_examination_id
      FOREIGN KEY (examination_id)
      REFERENCES public.water_sample_examinations(examination_id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_wsr_examination_type'
  ) THEN
    ALTER TABLE public.water_sample_reports
      ADD CONSTRAINT chk_wsr_examination_type
      CHECK (examination_type IS NULL OR examination_type IN ('Bacteriological', 'Chemical'));
  END IF;
END $$;

-- Replace single-report-per-sample index with one active report PER EXAMINATION ID
DROP INDEX IF EXISTS public.uq_wsr_active_sample_report;

CREATE UNIQUE INDEX IF NOT EXISTS uq_wsr_active_exam_report
  ON public.water_sample_reports (examination_id)
  WHERE is_active = true AND examination_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_wsr_examination_id ON public.water_sample_reports (examination_id);
CREATE INDEX IF NOT EXISTS idx_wsr_exam_type ON public.water_sample_reports (examination_type);

-- -------------------------------------------------------------------------
-- 4. EXTEND ACTIVITY LOG WITH EXAMINATION CONTEXT
-- -------------------------------------------------------------------------
ALTER TABLE public.water_sample_activity_log
  ADD COLUMN IF NOT EXISTS examination_id TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS examination_type TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_wsal_examination_id
  ON public.water_sample_activity_log (examination_id, created_at DESC);

-- -------------------------------------------------------------------------
-- 5. UPDATED_AT TRIGGER ON water_sample_examinations
-- -------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_wse_updated_at ON public.water_sample_examinations;
CREATE TRIGGER trg_wse_updated_at
  BEFORE UPDATE ON public.water_sample_examinations
  FOR EACH ROW EXECUTE FUNCTION public.water_sample_set_updated_at();

-- -------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) ON water_sample_examinations
-- -------------------------------------------------------------------------
ALTER TABLE public.water_sample_examinations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wse_service_role_all ON public.water_sample_examinations;
CREATE POLICY wse_service_role_all
  ON public.water_sample_examinations
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS wse_authenticated_read ON public.water_sample_examinations;
CREATE POLICY wse_authenticated_read
  ON public.water_sample_examinations
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);
