-- =========================================================================
-- NWBDCP — WATER QUALITY SURVEY WORKFLOW (पाणी गुणवत्ता सर्वेक्षण - WQS)
-- Migration: 0007_water_quality_survey.sql
-- =========================================================================
-- Safe & additive migration: creates only "NWBDCP_WaterQualitySurveys".
-- Does NOT alter any existing NVBDCP or NWBDCP tables or policies.
-- =========================================================================

CREATE TABLE IF NOT EXISTS public."NWBDCP_WaterQualitySurveys" (
  id TEXT PRIMARY KEY,
  survey_period TEXT NOT NULL,
  form_type TEXT NOT NULL CHECK (form_type IN ('A', 'B', 'C')),
  phc TEXT NOT NULL DEFAULT 'प्रा. आ. केंद्र भादा',
  subcenter TEXT NOT NULL,
  gram_panchayat TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL,
  source_id TEXT NOT NULL DEFAULT '',
  source_code TEXT NOT NULL DEFAULT '',
  source_name TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT '',
  village_population INTEGER NOT NULL DEFAULT 0,
  dependent_houses INTEGER NOT NULL DEFAULT 0,
  dependent_population INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  risk_level TEXT NOT NULL DEFAULT '',
  question_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by TEXT NOT NULL DEFAULT 'Web User',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wqs_period_village
  ON public."NWBDCP_WaterQualitySurveys" (survey_period, village);

CREATE INDEX IF NOT EXISTS idx_wqs_subcenter
  ON public."NWBDCP_WaterQualitySurveys" (subcenter);

ALTER TABLE public."NWBDCP_WaterQualitySurveys" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for service_role on WQS" ON public."NWBDCP_WaterQualitySurveys";
CREATE POLICY "Allow all for service_role on WQS"
  ON public."NWBDCP_WaterQualitySurveys"
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon read write on WQS" ON public."NWBDCP_WaterQualitySurveys";
CREATE POLICY "Allow anon read write on WQS"
  ON public."NWBDCP_WaterQualitySurveys"
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
