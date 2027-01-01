-- =========================================================================
-- NWBDCP — CHEMICAL EXAMINATION LAB RESULTS (BIS 10500:2012 / DPHL Latur)
-- Migration: 0005_chemical_lab_results.sql
-- =========================================================================
-- IMPORTANT:
--   * Execute AFTER 0003_water_sample_workflow.sql and 0004_dual_water_testing.sql.
--   * REVIEW THIS SQL BEFORE EXECUTION.
--   * Creates ONE new independent table only. Does NOT alter or touch ANY
--     existing NVBDCP or legacy NWBDCP table, trigger, function, or policy.
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.water_sample_chemical_results (
  id BIGSERIAL PRIMARY KEY,
  sample_id TEXT NOT NULL REFERENCES public.water_sample_workflow(sample_id) ON DELETE CASCADE,
  examination_id TEXT NOT NULL UNIQUE REFERENCES public.water_sample_examinations(examination_id) ON DELETE CASCADE,
  sample_label TEXT NOT NULL DEFAULT '',

  -- Laboratory & Official Dispatch Metadata (DPHL Latur format)
  lab_name TEXT NOT NULL DEFAULT 'District Public Health Laboratory, Latur',
  lab_phone TEXT NOT NULL DEFAULT '220905',
  lab_email TEXT NOT NULL DEFAULT '',
  lab_ref_no TEXT NOT NULL DEFAULT '',
  report_date DATE,
  date_of_receipt DATE,
  date_of_examination TEXT NOT NULL DEFAULT '',
  forwarded_to TEXT NOT NULL DEFAULT 'वैद्यकीय अधिकारी, प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर',
  letter_ref_no TEXT NOT NULL DEFAULT '',
  letter_date DATE,
  fee_rs TEXT NOT NULL DEFAULT '',
  receipt_no_date TEXT NOT NULL DEFAULT '',
  signatory_title TEXT NOT NULL DEFAULT 'Chief Bacteriologist, District Public Health Laboratory, LATUR-413531',

  -- 12 Official BIS 10500:2012 Analytical Parameters
  physical_appearance TEXT NOT NULL DEFAULT '',
  odour TEXT NOT NULL DEFAULT '',
  turbidity NUMERIC(10,3),
  ph NUMERIC(5,2),
  chlorides NUMERIC(10,3),
  nitrates NUMERIC(10,3),
  total_hardness NUMERIC(10,3),
  alkalinity NUMERIC(10,3),
  tds NUMERIC(10,2),
  iron NUMERIC(10,4),
  fluoride NUMERIC(10,4),
  other_tests TEXT NOT NULL DEFAULT '',

  -- Auto-Evaluated BIS 10500:2012 Compliance & Page-2 Remarks
  remark_category TEXT NOT NULL DEFAULT 'A' CHECK (remark_category IN ('A', 'B', 'C')),
  chemical_result TEXT NOT NULL DEFAULT 'Pending' CHECK (
    chemical_result IN ('Pending', 'Potable', 'Potable (Above Desirable)', 'Non-Potable')
  ),
  parameters_above_desirable JSONB NOT NULL DEFAULT '[]'::jsonb,
  parameters_exceeding_permissible JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks_text TEXT NOT NULL DEFAULT '',

  recorded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_wscr_chem_exam_suffix CHECK (examination_id LIKE '%-CHEM')
);

CREATE INDEX IF NOT EXISTS idx_wscr_sample_id ON public.water_sample_chemical_results (sample_id);
CREATE INDEX IF NOT EXISTS idx_wscr_chemical_result ON public.water_sample_chemical_results (chemical_result);
CREATE INDEX IF NOT EXISTS idx_wscr_report_date ON public.water_sample_chemical_results (report_date DESC);

DROP TRIGGER IF EXISTS trg_wscr_updated_at ON public.water_sample_chemical_results;
CREATE TRIGGER trg_wscr_updated_at
  BEFORE UPDATE ON public.water_sample_chemical_results
  FOR EACH ROW EXECUTE FUNCTION public.water_sample_set_updated_at();

ALTER TABLE public.water_sample_chemical_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wscr_service_role_all ON public.water_sample_chemical_results;
CREATE POLICY wscr_service_role_all
  ON public.water_sample_chemical_results
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS wscr_authenticated_read ON public.water_sample_chemical_results;
CREATE POLICY wscr_authenticated_read
  ON public.water_sample_chemical_results
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL);
