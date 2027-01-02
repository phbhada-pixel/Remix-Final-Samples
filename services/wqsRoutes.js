/**
 * Isolated Express Router for NWBDCP Water Quality Survey (पाणी गुणवत्ता सर्वेक्षण - WQS)
 * Zero changes to NVBDCP or existing NWBDCP (BIO/CHEM/BP) functions.
 * Reads water sources directly from Anujiv Tapasani list (getWaterSources) and persists surveys to disk + optional Supabase.
 */

import fs from 'fs';
import path from 'path';
import express from 'express';
import { fileURLToPath } from 'url';
import { subcenterMaster, villagesMaster } from '../data/store.js';
import { getWaterSources, saveWaterSource } from './nwbdcpStore.js';
import { getSupabaseClient, isSchemaMissingError, isSupabaseConfigured } from './supabaseStore.js';
import {
  buildWqsSurveyUniqueKey,
  enrichAnujivSourcesForWqs,
  generateWqsPeriods,
  generateWqsReportPeriods,
  mapSourceTypeToFormType,
  normalizeText,
  validateAndCreateWqsSurvey
} from './waterQualitySurvey.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WQS_DATA_FILE = path.join(__dirname, '..', 'data', 'wqs_surveys.json');
const WQS_SUPABASE_TABLE = 'NWBDCP_WaterQualitySurveys';

function loadWqsSurveysFromDisk() {
  try {
    if (!fs.existsSync(WQS_DATA_FILE)) return [];
    const raw = fs.readFileSync(WQS_DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[WQS] Failed to read disk cache:', err.message);
    return [];
  }
}

function saveWqsSurveysToDisk(list) {
  try {
    const dir = path.dirname(WQS_DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(WQS_DATA_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.warn('[WQS] Failed to write disk cache:', err.message);
  }
}

function mapSurveyToDbRow(s) {
  return {
    id: s.id,
    survey_period: s.surveyPeriod,
    form_type: s.formType,
    phc: s.phc,
    subcenter: s.subcenter,
    gram_panchayat: s.gramPanchayat,
    village: s.village,
    source_id: s.sourceId || '',
    source_code: s.sourceCode || '',
    source_name: s.sourceName,
    source_type: s.sourceType || '',
    village_population: Number(s.villagePopulation) || 0,
    dependent_houses: Number(s.dependentHouses) || 0,
    dependent_population: Number(s.dependentPopulation) || 0,
    total_score: Number(s.totalScore) || 0,
    risk_level: s.riskLevel,
    question_scores: Array.isArray(s.questionScores) ? s.questionScores : [],
    created_by: s.createdBy || 'Web User',
    created_at: s.createdAt || new Date().toISOString(),
    updated_at: s.updatedAt || new Date().toISOString()
  };
}

function mapDbRowToSurvey(r) {
  return {
    id: r.id,
    surveyPeriod: r.survey_period || '',
    formType: r.form_type || '',
    phc: r.phc || 'प्रा. आ. केंद्र भादा',
    subcenter: r.subcenter || '',
    gramPanchayat: r.gram_panchayat || r.village || '',
    village: r.village || '',
    sourceId: r.source_id || '',
    sourceCode: r.source_code || r.source_id || '',
    sourceName: r.source_name || '',
    sourceType: r.source_type || '',
    villagePopulation: Number(r.village_population) || 0,
    dependentHouses: Number(r.dependent_houses) || 0,
    dependentPopulation: Number(r.dependent_population) || 0,
    totalScore: Number(r.total_score) || 0,
    riskLevel: r.risk_level || '',
    questionScores: Array.isArray(r.question_scores) ? r.question_scores : [],
    createdBy: r.created_by || 'Web User',
    createdAt: r.created_at || '',
    updatedAt: r.updated_at || ''
  };
}

async function fetchAllWqsSurveys() {
  const diskList = loadWqsSurveysFromDisk();
  if (!isSupabaseConfigured()) {
    return { surveys: diskList, source: 'disk' };
  }
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from(WQS_SUPABASE_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5000);
    if (error) {
      if (isSchemaMissingError(error)) {
        return { surveys: diskList, source: 'disk', migrationPending: true };
      }
      throw error;
    }
    const dbSurveys = (data || []).map(mapDbRowToSurvey);
    if (dbSurveys.length > 0) {
      saveWqsSurveysToDisk(dbSurveys);
      return { surveys: dbSurveys, source: 'supabase' };
    }
    return { surveys: diskList, source: 'disk' };
  } catch (err) {
    console.warn('[WQS] Supabase read skipped:', err.message);
    return { surveys: diskList, source: 'disk' };
  }
}

export function registerWqsRoutes(app, { syncSingleRowToSupabase } = {}) {
  const router = express.Router();

  router.get('/bootstrap', async (req, res) => {
    try {
      const rawSources = getWaterSources({ status: 'Active' });
      const sources = enrichAnujivSourcesForWqs(rawSources, villagesMaster);
      const { surveys, source, migrationPending } = await fetchAllWqsSurveys();

      const villageOptions = villagesMaster.map(v => ({
        villageName: normalizeText(v.villageName || v.name),
        subcenter: normalizeText(v.subcenter || v.upkendra),
        gramPanchayat: normalizeText(v.gramPanchayat) || normalizeText(v.villageName || v.name),
        population: Number(v.population) || 0
      }));

      const subcenterNames = Array.from(new Set([
        ...subcenterMaster.map(s => normalizeText(s.name || s.subcenter)),
        ...sources.map(s => normalizeText(s.subcenter))
      ].filter(Boolean)));

      res.json({
        success: true,
        periods: generateWqsPeriods(2026, new Date()),
        reportPeriods: generateWqsReportPeriods(2024, new Date()),
        subcenters: subcenterNames,
        villages: villageOptions,
        sources,
        surveys,
        storage: source,
        migrationPending: Boolean(migrationPending)
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.post('/surveys', async (req, res) => {
    try {
      const validated = validateAndCreateWqsSurvey(req.body || {});
      if (!validated.ok) {
        return res.status(400).json({ success: false, error: validated.error });
      }

      const survey = validated.survey;
      const { surveys: currentList } = await fetchAllWqsSurveys();
      const targetKey = buildWqsSurveyUniqueKey(survey.surveyPeriod, survey.village, survey.formType, survey.sourceName);
      const duplicate = currentList.find(item =>
        buildWqsSurveyUniqueKey(item.surveyPeriod, item.village, item.formType, item.sourceName) === targetKey
      );
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: `या कालावधीत (${survey.surveyPeriod}) "${survey.sourceName}" या स्त्रोताचे सर्वेक्षण आधीच जतन केलेले आहे.`
        });
      }

      const nextList = [survey, ...currentList];
      saveWqsSurveysToDisk(nextList);

      let supabaseSynced = false;
      let migrationPending = false;
      if (isSupabaseConfigured()) {
        try {
          const client = getSupabaseClient();
          const { error } = await client.from(WQS_SUPABASE_TABLE).upsert(mapSurveyToDbRow(survey), { onConflict: 'id' });
          if (error) {
            if (isSchemaMissingError(error)) migrationPending = true;
            else console.warn('[WQS] Supabase upsert error:', error.message);
          } else {
            supabaseSynced = true;
          }
        } catch (sbErr) {
          console.warn('[WQS] Supabase upsert exception:', sbErr.message);
        }
      }

      res.json({
        success: true,
        message: 'सर्वेक्षण यशस्वीरित्या जतन झाले!',
        survey,
        supabaseSynced,
        migrationPending
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete('/surveys/:id', async (req, res) => {
    try {
      const targetId = normalizeText(req.params.id);
      if (!targetId) return res.status(400).json({ success: false, error: 'Missing survey ID.' });

      const { surveys: currentList } = await fetchAllWqsSurveys();
      const nextList = currentList.filter(s => normalizeText(s.id) !== targetId);
      saveWqsSurveysToDisk(nextList);

      if (isSupabaseConfigured()) {
        try {
          const client = getSupabaseClient();
          await client.from(WQS_SUPABASE_TABLE).delete().eq('id', targetId);
        } catch (err) {
          console.warn('[WQS] Supabase delete skipped:', err.message);
        }
      }

      res.json({ success: true, message: 'सर्वेक्षण नोंद हटवली गेली.' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Add new water source into the unified Anujiv Tapasani list (NWBDCP_WaterSources)
  router.post('/sources', async (req, res) => {
    try {
      const body = req.body || {};
      const subcenter = normalizeText(body.subcenter);
      const village = normalizeText(body.village);
      const sourceType = normalizeText(body.sourceType);
      const sourceName = normalizeText(body.sourceName);
      const gp = normalizeText(body.gp || body.gramPanchayat);
      const startDate = normalizeText(body.startDate);

      if (!subcenter || !village || !sourceType || !sourceName) {
        return res.status(400).json({ success: false, error: 'कृपया उपकेंद्र, गाव, स्त्रोत प्रकार आणि स्त्रोताचे नाव भरा.' });
      }

      // Normalize shorthand sourceType into standard Anujiv source types if needed
      const normalizedType = sourceType === 'नळ योजना'
        ? 'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)'
        : sourceType;

      const result = saveWaterSource({
        subcenter,
        village,
        sourceType: normalizedType,
        sourceName,
        ownership: 'शासकीय',
        status: 'Active',
        location: `${village}${gp ? ` (ग्रा.पं. ${gp})` : ''}`,
        createdDate: startDate ? `${startDate}-01` : new Date().toISOString().slice(0, 10)
      }, body.user || 'WQS User');

      if (!result || !result.success) {
        return res.status(400).json({ success: false, error: (result && result.error) || 'स्त्रोत जतन करता आला नाही.' });
      }

      if (typeof syncSingleRowToSupabase === 'function' && result.source) {
        syncSingleRowToSupabase('waterSources', result.source).catch(() => {});
      }

      const [enriched] = enrichAnujivSourcesForWqs([result.source], villagesMaster);
      if (enriched) {
        enriched.formType = mapSourceTypeToFormType(enriched.sourceType);
        if (gp) enriched.gramPanchayat = gp;
      }

      res.json({
        success: true,
        message: `नवीन स्त्रोत अणुजीव तपासणी यादीत यशस्वीरित्या जोडला गेला! (${result.source.sourceCode})`,
        source: enriched || result.source,
        rawSource: result.source
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.use('/api/nwbdcp/wqs', router);
}
