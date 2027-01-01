-- =========================================================================
-- NVBDCP — ADD GRAMPANCHAYAT COLUMN TO VILLAGE MASTER
-- Migration: 0006_villages_gram_panchayat.sql
-- =========================================================================
-- Safely adds gram_panchayat TEXT NOT NULL DEFAULT '' to whichever Village
-- Master table exists in Supabase ("NVBDCP_Villages" or villages_master).
-- =========================================================================

DO $$
BEGIN
  IF to_regclass('public."NVBDCP_Villages"') IS NOT NULL THEN
    ALTER TABLE public."NVBDCP_Villages"
      ADD COLUMN IF NOT EXISTS gram_panchayat TEXT NOT NULL DEFAULT '';
  END IF;

  IF to_regclass('public.villages_master') IS NOT NULL THEN
    ALTER TABLE public.villages_master
      ADD COLUMN IF NOT EXISTS gram_panchayat TEXT NOT NULL DEFAULT '';
  END IF;
END $$;
