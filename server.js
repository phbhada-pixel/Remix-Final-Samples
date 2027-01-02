import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import XLSX from 'xlsx';
import { createWaterSampleRouter } from './services/waterSampleRoutes.js';
import { registerWqsRoutes } from './services/wqsRoutes.js';

// Universal Helper for Excel (.xlsx) and CSV exports with 100% Devanagari Unicode support
function sendExportData(req, res, filenameBase, headers, rawRows, sheetName = 'Data') {
  const cleanRows = rawRows.map(r => {
    const rowArr = Array.isArray(r) ? r : [r];
    return rowArr.map(c => {
      if (c === null || c === undefined) return '';
      let str = String(c).trim();
      if (str.startsWith('"') && str.endsWith('"')) {
        str = str.slice(1, -1);
      }
      return str.replace(/""/g, '"');
    });
  });

  const isCsvReq = req.path.endsWith('.csv') && req.query.format !== 'excel' && req.query.format !== 'xlsx';

  if (isCsvReq) {
    const csvContent = '\uFEFF' + [headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','), ...cleanRows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.csv"`);
    return res.status(200).send(csvContent);
  }

  // Native Binary XLSX Export (100% readable Marathi in Excel)
  try {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers, ...cleanRows]);
    // Auto-size columns so Devanagari headers and sample values fit comfortably in Excel
    ws['!cols'] = headers.map((h, colIdx) => {
      let maxLen = String(h || '').length;
      cleanRows.forEach(row => {
        const len = String(row[colIdx] || '').length;
        if (len > maxLen) maxLen = len;
      });
      return { wch: Math.min(Math.max(maxLen + 4, 14), 48) };
    });
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.xlsx"`);
    return res.status(200).send(buffer);
  } catch (err) {
    console.error('Error generating XLSX export:', err);
    const csvContent = '\uFEFF' + [headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','), ...cleanRows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.csv"`);
    return res.status(200).send(csvContent);
  }
}

import {
  masterData,
  monthMaster,
  bsDataEntry,
  villageDetails,
  importantLinks,
  downloadsData,
  photosData,
  generatedReports,
  googleSheetConfig,
  formatBsEntry,
  formatVillageDetail,
  subcenterMaster,
  villagesMaster,
  employeeMaster,
  transferHistory,
  syncMasterData,
  transferEmployee,
  updateEmployeeVillages,
  saveEmployee,
  deleteEmployee,
  saveSubcenter,
  deleteSubcenter,
  saveVillage,
  deleteVillage,
  importMasterDataFromCsv,
  importBsDataEntryCsv,
  importVillageDetailsCsv,
  importMonthMasterCsv,
  seedInitialMalariaData,
  clearAllTransactionData,
  getOpdBsVillagewiseSummary,
  resolveMonthEntry,
  getEmployeeVillageDistributionSummary,
  recalculateAllMonthProgressives,
  saveDbToDisk,
  loadDbFromDisk,
  backfillBsDataEmployeeNames,
  dengueChikungunyaEntries,
  saveDengueEntry,
  deleteDengueEntry,
  deleteBatchDengueEntries,
  getDengueEntries,
  updateDengueLabReport,
  saveDengueBatchLabReport,
  importDengueOldDataCsv,
  clearDengueEntries,
  pendingSyncQueue,
  addToPendingQueue,
  getPendingSyncQueue,
  removePendingQueueItem,
  markDengueEntrySyncStatus,
  getPendingDengueEntries
} from './data/store.js';

import {
  nwbdcpWaterSources,
  nwbdcpSampleDispatches,
  nwbdcpRetests,
  nwbdcpAuditLogs,
  getNwbdcpReferenceMasterData,
  getWaterSources,
  saveWaterSource,
  bulkSaveWaterSources,
  toggleWaterSourceStatus,
  deleteWaterSource,
  dispatchWaterSamples,
  dispatchBleachingPowderSamples,
  updateBleachingPowderResult,
  getDispatchedSamples,
  updateLabResults,
  replaceNwbdcpReportCopy,
  createRetestForSample,
  updateRetestResult,
  getRetestsList,
  generateNwbdcpReports,
  generateNwbdcpConsolidatedMonthlyReport,
  buildNwbdcpConsolidatedMonthlyExcelPayload,
  importHistoricalWaterSamples,
  saveNwbdcpReportFileToPersistentStorage,
  getNwbdcpReportFileFromPersistentStorage
} from './services/nwbdcpStore.js';

import {
  buildChemicalReportHtml
} from './services/waterSampleChemical.js';

import {
  generateDailyMalariaReportWebApp,
  generateMonthlyReportWebApp,
  generateEmployeeRegisterWebApp,
  getDefaulterListForMonth,
  generateEmployeeNoticesWebApp,
  generateLowPerformanceReportWebApp,
  generateEmployeeVillageMonthlyReportWebApp,
  getEmployeeVillageMonthlyData,
  getVillageDatewiseBloodSampleData,
  generateVillageDatewiseBloodSampleReportWebApp,
  getOutcomeIndicatorData,
  generateOutcomeIndicatorReportWebApp,
  generateGmcForwardingLetter,
  generateNivCaseHistorySheets
} from './services/reports.js';

import {
  isSupabaseConfigured,
  getSupabaseConfig,
  verifySupabaseSchema,
  getMonthDocId,
  fetchAllDataFromSupabase,
  fetchAllNwbdcpFromSupabase,
  syncBatchBsAndVillageDetailsToSupabase,
  deleteBsDataEntryFromSupabase,
  clearAllTransactionDataFromSupabase,
  syncDengueEntryToSupabase,
  syncBatchDengueEntriesToSupabase,
  deleteDengueEntryFromSupabase,
  deleteBatchDengueEntriesFromSupabase,
  clearAllDengueEntriesFromSupabase,
  syncSubcenterMasterToSupabase,
  deleteSubcenterFromSupabase,
  syncEmployeeMasterToSupabase,
  deleteEmployeeFromSupabase,
  syncVillagesMasterToSupabase,
  deleteVillageFromSupabase,
  syncBatchMonthMasterToSupabase,
  syncTransferHistoryToSupabase,
  deleteTransferHistoryFromSupabase,
  saveAppConfigToSupabase,
  syncWaterSourceToSupabase,
  syncWaterSourcesBatchToSupabase,
  deleteWaterSourceFromSupabase,
  syncSampleDispatchesToSupabase,
  syncRetestToSupabase,
  syncAuditLogToSupabase,
  recordGoogleDriveFileInSupabase,
  getGoogleDriveFileMetaFromSupabase,
  transferAllDataToSupabase
} from './services/supabaseStore.js';
import {
  REQUIRED_DRIVE_EMAIL,
  extractBearerToken,
  uploadFileToGoogleDrive,
  getAppsScriptDriveUrl,
  getAppsScriptUploadToken,
  isValidAppsScriptUrl,
  uploadFileViaAppsScript,
  validateReportFileBuffer
} from './services/googleDriveService.js';

let lastSupabaseSyncTime = 0;
let lastSupabaseError = null;
const SUPABASE_SYNC_CACHE_MS = 1000;
const SUPABASE_ERROR_CACHE_MS = 10000;

function supabaseNotConfiguredResponse() {
  return {
    success: false,
    code: 'SUPABASE_NOT_CONFIGURED',
    error: 'Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables and run supabase/migrations/0001_initial_schema.sql.'
  };
}

export async function syncAllDataFromSupabase(force = false) {
  if (!isSupabaseConfigured()) {
    return supabaseNotConfiguredResponse();
  }
  const now = Date.now();
  if (!force && lastSupabaseError && (now - lastSupabaseSyncTime < SUPABASE_ERROR_CACHE_MS)) {
    return lastSupabaseError;
  }
  if (!force && !lastSupabaseError && (now - lastSupabaseSyncTime < SUPABASE_SYNC_CACHE_MS)) {
    return { success: true, cached: true };
  }
  lastSupabaseSyncTime = now;

  try {
    // Fast single-query gate: catches wrong key type (sb_publishable_) or missing tables (PGRST205) cleanly
    await verifySupabaseSchema();

    const [sbData, nwData] = await Promise.all([
      fetchAllDataFromSupabase(),
      fetchAllNwbdcpFromSupabase()
    ]);

    if (!sbData || !sbData.success) {
      lastSupabaseError = { success: false, code: sbData?.code, error: sbData?.error };
      console.warn('[Server] Supabase fetch failed:', sbData?.error);
      return lastSupabaseError;
    }

    const parseDateLocal = (val) => {
      if (!val) return new Date();
      if (val instanceof Date) return isNaN(val.getTime()) ? new Date() : val;
      const d = new Date(String(val));
      return isNaN(d.getTime()) ? new Date() : d;
    };

    // 1. BS Data Entries
    bsDataEntry.length = 0;
    (sbData.bsList || []).forEach(r => {
      if (!r || !r[0]) return;
      bsDataEntry.push([
        r[0],
        parseDateLocal(r[1]),
        r[2] || '',
        r[3] || '',
        r[4] || '',
        r[5] || '',
        r[6] || '',
        parseInt(r[7], 10) || 0,
        parseInt(r[8], 10) || 0,
        parseInt(r[9], 10) || 0
      ]);
    });

    // 2. Village Details
    villageDetails.length = 0;
    (sbData.villageList || []).forEach(r => {
      if (!r || !r[0]) return;
      villageDetails.push([
        r[0],
        r[1] || '',
        parseDateLocal(r[2]),
        r[3] || '',
        parseInt(r[4], 10) || 0,
        parseInt(r[5], 10) || 0,
        parseInt(r[6], 10) || 0,
        r[7] || ''
      ]);
    });

    // 3. Dengue / Chikungunya entries
    dengueChikungunyaEntries.length = 0;
    (sbData.dengueList || []).forEach(d => dengueChikungunyaEntries.push(d));

    // 4. Subcenters Master
    if (Array.isArray(sbData.subcenterList) && sbData.subcenterList.length > 0) {
      subcenterMaster.length = 0;
      sbData.subcenterList.forEach(s => subcenterMaster.push(s));
    }

    // 5. Employee Master
    if (Array.isArray(sbData.employeeList) && sbData.employeeList.length > 0) {
      employeeMaster.length = 0;
      sbData.employeeList.forEach(e => employeeMaster.push(e));
    }
    syncMasterData();

    // 6. Villages Master
    if (Array.isArray(sbData.villageMasterList) && sbData.villageMasterList.length > 0) {
      villagesMaster.length = 0;
      sbData.villageMasterList.forEach(v => villagesMaster.push(v));
    }

    // 7. Transfer History
    if (Array.isArray(sbData.transferList)) {
      transferHistory.length = 0;
      sbData.transferList.forEach(t => transferHistory.push(t));
    }

    // 8. App Config
    if (sbData.configMap?.googleSheetConfig && typeof sbData.configMap.googleSheetConfig === 'object') {
      Object.assign(googleSheetConfig, sbData.configMap.googleSheetConfig);
    }

    // 9. Month Master
    const cleanStr = s => String(s || '').trim().toLowerCase();
    const parseYearMonthMeta = (name) => {
      const mNames = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
      const dev = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
      const ascii = String(name || '').replace(/[०-९]/g, d => {
        const i = dev.indexOf(d);
        return i >= 0 ? String(i) : d;
      });
      const ym = ascii.match(/\b(20\d{2})\b/);
      const year = ym ? parseInt(ym[1], 10) : 2026;
      const monthIndex = mNames.findIndex(mn => ascii.includes(mn));
      return monthIndex >= 0 ? { year, monthIndex } : null;
    };
    if (Array.isArray(sbData.monthList) && sbData.monthList.length > 0) {
      sbData.monthList.forEach(savedM => {
        const savedMeta = parseYearMonthMeta(savedM.name);
        const m = monthMaster.find(x => {
          if (savedM.id && getMonthDocId(x.name) === savedM.id) return true;
          if (savedM.name && cleanStr(x.name) === cleanStr(savedM.name)) return true;
          const xMeta = parseYearMonthMeta(x.name);
          return savedMeta && xMeta && savedMeta.year === xMeta.year && savedMeta.monthIndex === xMeta.monthIndex;
        });
        if (m) {
          Object.assign(m, savedM, {
            f1Start: savedM.f1Start ? parseDateLocal(savedM.f1Start) : m.f1Start,
            f1End: savedM.f1End ? parseDateLocal(savedM.f1End) : m.f1End,
            f2Start: savedM.f2Start ? parseDateLocal(savedM.f2Start) : m.f2Start,
            f2End: savedM.f2End ? parseDateLocal(savedM.f2End) : m.f2End
          });
        } else if (savedMeta) {
          const isLeap = (savedMeta.year % 4 === 0 && savedMeta.year % 100 !== 0) || (savedMeta.year % 400 === 0);
          const f1EndDay = savedMeta.monthIndex === 1 ? (isLeap ? 15 : 14) : 15;
          monthMaster.push(Object.assign({
            f1Start: new Date(savedMeta.year, savedMeta.monthIndex, 1),
            f1End: new Date(savedMeta.year, savedMeta.monthIndex, f1EndDay),
            f2Start: new Date(savedMeta.year, savedMeta.monthIndex, f1EndDay + 1),
            f2End: new Date(savedMeta.year, savedMeta.monthIndex + 1, 0, 23, 59, 59)
          }, savedM, {
            f1Start: savedM.f1Start ? parseDateLocal(savedM.f1Start) : new Date(savedMeta.year, savedMeta.monthIndex, 1),
            f1End: savedM.f1End ? parseDateLocal(savedM.f1End) : new Date(savedMeta.year, savedMeta.monthIndex, f1EndDay),
            f2Start: savedM.f2Start ? parseDateLocal(savedM.f2Start) : new Date(savedMeta.year, savedMeta.monthIndex, f1EndDay + 1),
            f2End: savedM.f2End ? parseDateLocal(savedM.f2End) : new Date(savedMeta.year, savedMeta.monthIndex + 1, 0, 23, 59, 59)
          }));
        }
      });
      monthMaster.sort((a, b) => {
        const pa = parseYearMonthMeta(a && a.name) || { year: 2026, monthIndex: 99 };
        const pb = parseYearMonthMeta(b && b.name) || { year: 2026, monthIndex: 99 };
        return ((pa.year * 100) + pa.monthIndex) - ((pb.year * 100) + pb.monthIndex);
      });
    }

    // 10. NWBDCP Water Quality tables
    if (nwData && nwData.success) {
      nwbdcpWaterSources.length = 0;
      (nwData.waterSources || []).forEach(s => nwbdcpWaterSources.push(s));
      nwbdcpSampleDispatches.length = 0;
      (nwData.sampleDispatches || []).forEach(d => nwbdcpSampleDispatches.push(d));
      nwbdcpRetests.length = 0;
      (nwData.retests || []).forEach(rt => nwbdcpRetests.push(rt));
      nwbdcpAuditLogs.length = 0;
      (nwData.auditLogs || []).forEach(log => nwbdcpAuditLogs.push(log));
    }

    backfillBsDataEmployeeNames();
    recalculateAllMonthProgressives();
    lastSupabaseError = null;
    console.log(`[Server] Synced from Supabase: ${bsDataEntry.length} BS, ${villageDetails.length} villages, ${nwbdcpWaterSources.length} water sources.`);
    return { success: true };
  } catch (err) {
    lastSupabaseError = { success: false, code: err.code || 'SUPABASE_ERROR', error: err.message };
    console.error(`[Server] Supabase sync error (${lastSupabaseError.code}):`, err.message);
    return lastSupabaseError;
  }
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.options('*', cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Local disk storage for NWBDCP uploaded reports is disabled (stored exclusively in Supabase Storage).

// Serve xlsx library
app.use('/js/xlsx.full.min.js', (req, res) => {
  const xlsxPath = path.join(__dirname, 'node_modules/xlsx/dist/xlsx.full.min.js');
  if (fs.existsSync(xlsxPath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(xlsxPath);
  } else {
    res.status(404).send('Not found');
  }
});

// Serve index.html at root and standard entry paths
app.get(['/', '/index.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/Form.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/defaultData.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.send('window.DEFAULT_DB_SNAPSHOT = {};\n');
});

app.get('/static-helpers.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.sendFile(path.join(__dirname, 'static-helpers.js'));
});

// Independent Water Sample Management Workflow static assets (NVBDCP untouched)
app.get('/water-sample-workflow.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'water-sample-workflow.html'));
});

app.get('/water-sample-workflow.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.sendFile(path.join(__dirname, 'water-sample-workflow.js'));
});

app.get('/docs/water-sample-workflow-apps-script.gs', (req, res) => {
  const gsPath = path.join(__dirname, 'docs', 'water-sample-workflow-apps-script.gs');
  if (fs.existsSync(gsPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(gsPath);
  }
  return res.status(404).send('Water Sample Apps Script template not found');
});

app.get('/supabase/migrations/0003_water_sample_workflow.sql', (req, res) => {
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', '0003_water_sample_workflow.sql');
  if (fs.existsSync(sqlPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(sqlPath);
  }
  return res.status(404).send('Migration SQL not found');
});

app.get('/supabase/migrations/0004_dual_water_testing.sql', (req, res) => {
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', '0004_dual_water_testing.sql');
  if (fs.existsSync(sqlPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(sqlPath);
  }
  return res.status(404).send('Dual testing migration SQL not found');
});

app.get('/supabase/migrations/0005_chemical_lab_results.sql', (req, res) => {
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', '0005_chemical_lab_results.sql');
  if (fs.existsSync(sqlPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(sqlPath);
  }
  return res.status(404).send('Chemical results migration SQL not found');
});

app.get('/supabase/migrations/0006_villages_gram_panchayat.sql', (req, res) => {
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', '0006_villages_gram_panchayat.sql');
  if (fs.existsSync(sqlPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(sqlPath);
  }
  return res.status(404).send('Villages gram panchayat migration SQL not found');
});

app.get('/supabase/migrations/0007_water_quality_survey.sql', (req, res) => {
  const sqlPath = path.join(__dirname, 'supabase', 'migrations', '0007_water_quality_survey.sql');
  if (fs.existsSync(sqlPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(sqlPath);
  }
  return res.status(404).send('Water Quality Survey migration SQL not found');
});

// Mount completely independent Water Sample Workflow API
app.use('/api/water-samples', createWaterSampleRouter());

// Serve public Firebase client config for client-side Google Sign-In (Drive OAuth)
app.get('/firebase-applet-config.json', (req, res) => {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.sendFile(cfgPath);
  }
  return res.status(404).json({ error: 'Firebase client config not found' });
});

// Serve public Supabase client config (URL + publishable key only, never secret keys)
app.get('/supabase-client-config.json', (req, res) => {
  const { url, serviceRoleKey, keyType } = getSupabaseConfig();
  const publicEnvKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  const publishableKey = publicEnvKey || (keyType === 'publishable' ? serviceRoleKey : '');
  if (url && publishableKey) {
    return res.json({ url, publishableKey });
  }
  const cfgPath = path.join(__dirname, 'supabase-client-config.json');
  if (fs.existsSync(cfgPath)) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.sendFile(cfgPath);
  }
  return res.status(404).json({ error: 'Supabase public client config not found' });
});

// RPC health/info endpoint
app.get('/api/rpc', (req, res) => {
  const { keyType } = getSupabaseConfig();
  res.json({
    status: 'ok',
    service: 'PHC Bhada Malaria RPC API',
    backend: 'supabase',
    configured: isSupabaseConfigured(),
    keyType,
    schemaReady: isSupabaseConfigured() && lastSupabaseError === null,
    lastErrorCode: lastSupabaseError?.code || null,
    requiredDriveEmail: REQUIRED_DRIVE_EMAIL,
    appsScriptConfigured: Boolean(getAppsScriptDriveUrl()),
    counts: {
      bsDataEntry: bsDataEntry.length,
      villageDetails: villageDetails.length,
      dengue: dengueChikungunyaEntries.length,
      employees: employeeMaster.length,
      villages: villagesMaster.length,
      subcenters: subcenterMaster.length,
      waterSources: nwbdcpWaterSources.length
    }
  });
});

// Public Google Drive auto-upload config (never exposes secrets/tokens)
app.get('/api/drive/config', (req, res) => {
  const url = getAppsScriptDriveUrl();
  res.json({
    requiredDriveEmail: REQUIRED_DRIVE_EMAIL,
    appsScriptConfigured: Boolean(url),
    appsScriptUrl: url
  });
});

// Read-only diagnostic ping for Apps Script Web App URL (strict allowlist)
app.post('/api/drive/test-apps-script', async (req, res) => {
  try {
    const candidate = String(req.body?.appsScriptUrl || getAppsScriptDriveUrl() || '').trim();
    if (!isValidAppsScriptUrl(candidate)) {
      return res.status(400).json({
        success: false,
        status: 400,
        error: 'अवैध Google Apps Script Web App URL. कृपया https://script.google.com/macros/s/.../exec अशी योग्य URL वापरा.'
      });
    }
    const probe = await fetch(candidate, { method: 'GET', redirect: 'follow' });
    const text = await probe.text().catch(() => '');
    try {
      const parsed = JSON.parse(text);
      if (probe.ok && parsed && parsed.success) {
        return res.json({
          success: true,
          status: probe.status,
          account: parsed.account || REQUIRED_DRIVE_EMAIL,
          tokenProtected: Boolean(parsed.tokenProtected)
        });
      }
      return res.status(502).json({
        success: false,
        status: probe.status,
        error: parsed?.error || `Apps Script returned HTTP ${probe.status}.`
      });
    } catch {
      let finalHost = '';
      try { finalHost = new URL(probe.url || candidate).hostname; } catch {}
      const lower = text.toLowerCase();
      let error = `Google Apps Script कडून अवैध प्रतिसाद आला (HTTP ${probe.status}).`;
      if (probe.status === 403 || lower.includes('access denied')) {
        error = 'HTTP 403 (Access denied) — Apps Script Web App मध्ये "Execute as: Me (nhpbhada@gmail.com)" आणि "Who has access: Anyone" निवडून नवीन Deployment तयार करा.';
      } else if (finalHost === 'accounts.google.com' || lower.includes('servicelogin')) {
        error = 'Google Login पेजवर redirect झाले — Web App मध्ये "Who has access: Anyone" निवडून पुन्हा Deploy करा.';
      } else if (probe.status === 404 || lower.includes('page not found')) {
        error = 'HTTP 404 — Web App deployment काढले गेले आहे किंवा URL चुकीची आहे.';
      }
      return res.status(probe.status === 403 ? 403 : 502).json({
        success: false,
        status: probe.status,
        error
      });
    }
  } catch (err) {
    return res.status(502).json({
      success: false,
      status: 502,
      error: `कनेक्शन त्रुटी: ${err.message}`
    });
  }
});

// Serve ready-to-copy Google Apps Script uploader code for one-time setup
app.get(['/docs/google-apps-script-drive-uploader.gs', '/api/drive/apps-script-code'], (req, res) => {
  const gsPath = path.join(__dirname, 'docs', 'google-apps-script-drive-uploader.gs');
  if (fs.existsSync(gsPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.sendFile(gsPath);
  }
  return res.status(404).send('Apps Script template not found');
});

// View generated reports (HTML / Print View)
app.get('/api/reports/:id', (req, res) => {
  const reportHtml = generatedReports.get(req.params.id);
  if (!reportHtml) {
    return res.status(404).send('<h3>अहवाल सापडला नाही (Report Not Found).</h3>');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(reportHtml);
});

// Export BS Data as CSV / Excel
app.get(['/api/export/dengue-samples.csv', '/api/export/dengue-samples.xlsx'], (req, res) => {
  const headers = [
    'आयडी (ID)', 'रुग्णाचे नाव (Patient Name)', 'मोबाईल (Mobile)', 'घर क्र. (House No)',
    'गाव (Village)', 'तालुका (Taluka)', 'जिल्हा (District)', 'रुग्णालय पत्ता (Hospital Address)',
    'नोंदणी क्र. (Reg No)', 'वार्ड (Ward)', 'बेड (Bed)', 'वय (Age)', 'लिंग (Sex)',
    'लक्षणे सुरू दिनांक (Onset Date)', 'नमुना प्रकार (Sample Nature)', 'नमुना घेतल्याचा दिनांक (Collection Date)',
    'ताप दिवस (Fever Days)', 'डोकेदुखी दिवस (Headache Days)', 'अंगदुखी दिवस (Bodyache Days)',
    'सांधेदुखी दिवस (Joint Pain Days)', 'डोळ्यांमागे दुखणे (Retro Orbital Pain Days)', 'पुरळ दिवस (Rash Days)',
    'रक्तस्राव (Haemorrhagic)', 'डॉक्टर नाव (Doctor Name)', 'डॉक्टर मोबाईल (Doctor Mobile)',
    'डेंगी निष्कर्ष (Dengue Result)', 'डेंगी चाचणी प्रकार (Dengue Test Type)', 'डेंगी लॅब संदर्भ क्र. (Dengue Report Ref)',
    'डेंगी अहवाल दिनांक (Dengue Report Date)', 'चिकनगुनिया निष्कर्ष (Chikungunya Result)',
    'चिकनगुनिया चाचणी प्रकार (Chikungunya Test Type)', 'चिकनगुनिया लॅब संदर्भ क्र. (Chikungunya Report Ref)',
    'चिकनगुनिया अहवाल दिनांक (Chikungunya Report Date)', 'एकूण स्थिती (Overall Status)'
  ];

  const rows = dengueChikungunyaEntries.map(e => [
    e.id,
    e.patientName || '',
    e.mobile || '-',
    e.houseNo || '-',
    e.village || '',
    e.taluka || 'AUSA',
    e.district || 'LATUR',
    e.hospitalAddress || '',
    e.patientRegNo || '-',
    e.wardNo || '--',
    e.bedNo || '--',
    e.age || 0,
    e.sex || '',
    e.dateOnset || '',
    e.sampleNature || 'Serum',
    e.dateCollection || '',
    e.clinicalFever ?? 1,
    e.clinicalHeadache ?? 0,
    e.clinicalBodyache ?? 0,
    e.clinicalJointPain ?? 0,
    e.clinicalRetroOrbitalPain ?? 0,
    e.clinicalRash ?? 0,
    e.haemorrhagic || 'No',
    e.doctorName || '',
    e.doctorMobile || '',
    e.dengueResult || 'Pending',
    e.dengueTestType || '',
    e.dengueReportRef || '',
    e.dengueReportDate || '',
    e.chikungunyaResult || 'Pending',
    e.chikungunyaTestType || '',
    e.chikungunyaReportRef || '',
    e.chikungunyaReportDate || '',
    e.testResult || 'Pending'
  ]);

  sendExportData(req, res, 'phc_bhada_dengue_chikungunya_samples', headers, rows, 'Dengue_Chikungunya');
});

app.get(['/api/export/bs-data.csv', '/api/export/bs-data.xlsx'], (req, res) => {
  const headers = ['BS_ID', 'तारीख', 'उपकेंद्र', 'कर्मचारी नाव', 'पदनाम', 'BS Code', 'बंडल क्र.', 'पासून', 'पर्यंत', 'एकूण नमुने'];
  const rows = bsDataEntry.map(r => {
    const item = formatBsEntry(r);
    return [
      item.id,
      item.dateStr,
      item.upkendra,
      item.employeeName,
      item.designation,
      item.bsCode,
      item.bundleNumber,
      item.pasun,
      item.paraynt,
      item.total
    ];
  });

  sendExportData(req, res, 'BsDataEntry_PHC_Bhada', headers, rows, 'BsDataEntry');
});

// Export Village Details
app.get(['/api/export/village-details.csv', '/api/export/village-details.xlsx'], (req, res) => {
  const headers = ['BS_ID', 'कर्मचारी नाव', 'तारीख', 'गाव', 'एकूण नमुने', 'पुरुष', 'स्त्री', 'उपकेंद्र'];
  const rows = villageDetails.map(r => {
    const item = formatVillageDetail(r);
    return [
      item.id,
      item.employeeName,
      item.dateStr,
      item.villageName,
      item.sampleCount,
      item.maleCount,
      item.femaleCount,
      item.upkendra
    ];
  });

  sendExportData(req, res, 'VillageDetails_PHC_Bhada', headers, rows, 'VillageDetails');
});

// Export Subcenters
app.get(['/api/export/subcenters.csv', '/api/export/subcenters.xlsx'], (req, res) => {
  const headers = ['उपकेंद्र आयडी', 'उपकेंद्र नाव', 'मुख्यालय', 'लोकसंख्या', 'घरांची संख्या', 'समाविष्ट गावे', 'संपर्क व्यक्ती', 'मोबाईल'];
  const rows = subcenterMaster.map(s => [
    s.id,
    s.name,
    s.headquarter || '',
    s.population || 0,
    s.houses || 0,
    (s.villages || []).join('; '),
    s.contactPerson || '',
    s.contactPhone || ''
  ]);

  sendExportData(req, res, 'SubcenterMaster_PHC_Bhada', headers, rows, 'SubcenterMaster');
});

// Export Villages
app.get(['/api/export/villages.csv', '/api/export/villages.xlsx'], (req, res) => {
  const headers = ['गाव आयडी', 'गावाचे नाव', 'उपकेंद्र', 'ग्रामपंचायत', 'लोकसंख्या', 'घरांची संख्या', 'वार्षिक उद्दिष्ट', 'आशा नाव', 'नियुक्त कर्मचारी'];
  const rows = villagesMaster.map(v => [
    v.id,
    v.villageName,
    v.subcenter,
    v.gramPanchayat || v.grampanchayat || v.gram_panchayat || '',
    v.population || 0,
    v.houses || 0,
    v.annualSmearTarget || 0,
    v.ashaName || '',
    (v.assignedEmployees || []).join('; ')
  ]);

  sendExportData(req, res, 'VillagesMaster_PHC_Bhada', headers, rows, 'VillagesMaster');
});

// Export Employees
app.get(['/api/export/employees.csv', '/api/export/employees.xlsx'], (req, res) => {
  const headers = ['कर्मचारी आयडी', 'उपकेंद्र', 'कर्मचारी नाव', 'पदनाम', 'प्रवर्ग', 'BS Code', 'मोबाईल', 'लागू असणारी गावे'];
  const rows = employeeMaster.map(e => [
    e.id,
    e.upkendra,
    e.employeeName,
    e.designation,
    e.category || '',
    e.bsCode || '',
    e.mobile || '',
    (e.villageList || []).join('; ')
  ]);

  sendExportData(req, res, 'EmployeesMaster_PHC_Bhada', headers, rows, 'EmployeesMaster');
});

// Export Transfers
app.get(['/api/export/transfers.csv', '/api/export/transfers.xlsx'], (req, res) => {
  const headers = ['बदली आयडी', 'दिनांक', 'कर्मचारी नाव', 'पदनाम', 'पूर्वीचे उपकेंद्र', 'नवीन उपकेंद्र', 'पूर्वीची गावे', 'नवीन गावे', 'BS Code', 'कारण', 'आदेश क्र', 'आदेश अधिकारी'];
  const rows = transferHistory.map(t => [
    t.id,
    t.dateFormatted || '',
    t.employeeName,
    t.designation,
    t.fromUpkendra,
    t.toUpkendra,
    (t.previousVillages || []).join('; '),
    (t.newVillages || []).join('; '),
    t.bsCode || '',
    t.reason || '',
    t.orderNo || '',
    t.transferredBy || ''
  ]);

  sendExportData(req, res, 'TransferHistory_PHC_Bhada', headers, rows, 'TransferHistory');
});

// Export Monthly Indicators
app.get(['/api/export/monthly-indicators.csv', '/api/export/monthly-indicators.xlsx'], (req, res) => {
  const headers = [
    'महिना (Month)',
    'नवीन बाह्यरुग्ण मासिक (New OPD Monthly)',
    'नवीन बाह्यरुग्ण प्रगत (New OPD Progressive)',
    'तापाचे रुग्ण मासिक (Fever Cases Monthly)',
    'तापाचे रुग्ण प्रगत (Fever Cases Progressive)',
    'घेतलेले रक्त नमुणे मासिक (Blood Smears Monthly)',
    'घेतलेले रक्त नमुणे प्रगत (Blood Smears Progressive)',
    'उपचारीत रुग्ण मासिक (Treated Cases Monthly)',
    'उपचारीत रुग्ण प्रगत (Treated Cases Progressive)',
    'क्लोरोक्वीन गोळ्या खर्च मासिक (Chloroquine Monthly)',
    'क्लोरोक्वीन गोळ्या खर्च प्रगत (Chloroquine Progressive)',
    'आरोग्य सेवक गृहभेटी १ ला पंधरवडा (MPW Fn 1)',
    'आरोग्य सेवक गृहभेटी २ रा पंधरवडा (MPW Fn 2)',
    'आरोग्य सेवक गृहभेटी एकूण मासिक (MPW Total)',
    'आरोग्य सेवक गृहभेटी प्रगत (MPW Progressive)',
    'आरोग्य सेविका गृहभेटी १ ला पंधरवडा (ANM Fn 1)',
    'आरोग्य सेविका गृहभेटी २ रा पंधरवडा (ANM Fn 2)',
    'आरोग्य सेविका गृहभेटी एकूण मासिक (ANM Total)',
    'आरोग्य सेविका गृहभेटी प्रगत (ANM Progressive)'
  ];

  let priorOpd = 0, priorFever = 0, priorSmears = 0, priorTreated = 0, priorCq = 0;
  let priorMpw = 0, priorAnm = 0;
  const rows = monthMaster.map(m => {
    const opdM = parseInt(m.newOpd != null ? m.newOpd : (m.opd || 0)) || 0;
    const opdP = m.progNewOpd != null ? parseInt(m.progNewOpd) : (priorOpd + opdM);
    priorOpd = opdP;

    const feverM = parseInt(m.feverCases) || 0;
    const feverP = m.progFeverCases != null ? parseInt(m.progFeverCases) : (priorFever + feverM);
    priorFever = feverP;

    const smearM = parseInt(m.bloodSmears) || 0;
    const smearP = m.progBloodSmears != null ? parseInt(m.progBloodSmears) : (priorSmears + smearM);
    priorSmears = smearP;

    const treatedM = parseInt(m.treatedCases) || 0;
    const treatedP = m.progTreatedCases != null ? parseInt(m.progTreatedCases) : (priorTreated + treatedM);
    priorTreated = treatedP;

    const cqM = parseInt(m.chloroquineSpent) || 0;
    const cqP = m.progChloroquineSpent != null ? parseInt(m.progChloroquineSpent) : (priorCq + cqM);
    priorCq = cqP;

    const mpwFn1 = parseInt(m.mpwFn1) || 0;
    const mpwFn2 = parseInt(m.mpwFn2) || 0;
    const mpwTot = parseInt(m.mpwHomeVisits) || (mpwFn1 + mpwFn2);
    const mpwProg = m.progMpwHomeVisits != null ? parseInt(m.progMpwHomeVisits) : (priorMpw + mpwTot);
    priorMpw = mpwProg;

    const anmFn1 = parseInt(m.anmFn1) || 0;
    const anmFn2 = parseInt(m.anmFn2) || 0;
    const anmTot = parseInt(m.anmHomeVisits) || (anmFn1 + anmFn2);
    const anmProg = m.progAnmHomeVisits != null ? parseInt(m.progAnmHomeVisits) : (priorAnm + anmTot);
    priorAnm = anmProg;

    return [
      m.name,
      opdM, opdP,
      feverM, feverP,
      smearM, smearP,
      treatedM, treatedP,
      cqM, cqP,
      mpwFn1, mpwFn2, mpwTot, mpwProg,
      anmFn1, anmFn2, anmTot, anmProg
    ];
  });

  sendExportData(req, res, 'NVBDCP_Monthly_Indicators_PHC_Bhada', headers, rows, 'Monthly_Indicators');
});

// Export Month Master
app.get(['/api/export/month-master.csv', '/api/export/month-master.xlsx'], (req, res) => {
  const headers = [
    'महिना (Month)',
    'पंधरवडा १ सुरु (FN1 Start)',
    'पंधरवडा १ शेवट (FN1 End)',
    'पंधरवडा २ सुरु (FN2 Start)',
    'पंधरवडा २ शेवट (FN2 End)',
    'नवीन बाह्यरुग्ण मासिक (New OPD Monthly)',
    'नवीन बाह्यरुग्ण प्रगत (New OPD Progressive)',
    'MPW पहिला पंधरवडा (MPW FN1)',
    'MPW दुसरा पंधरवडा (MPW FN2)',
    'MPW एकूण गृहभेटी (MPW Total Visits)',
    'MPW गृहभेटी प्रगत (MPW Visits Progressive)',
    'ANM पहिला पंधरवडा (ANM FN1)',
    'ANM दुसरा पंधरवडा (ANM FN2)',
    'ANM एकूण गृहभेटी (ANM Total Visits)',
    'ANM गृहभेटी प्रगत (ANM Visits Progressive)',
    'आशा गृहभेटी मासिक (ASHA Home Visits)',
    'आशा गृहभेटी प्रगत (ASHA Visits Progressive)',
    'तापाचे रुग्ण मासिक (Fever Cases Monthly)',
    'तापाचे रुग्ण प्रगत (Fever Cases Progressive)',
    'घेतलेले रक्त नमुणे मासिक (Blood Smears Monthly)',
    'घेतलेले रक्त नमुणे प्रगत (Blood Smears Progressive)',
    'उपचारीत रुग्ण मासिक (Treated Cases Monthly)',
    'उपचारीत रुग्ण प्रगत (Treated Cases Progressive)',
    'क्लोरोक्वीन खर्च मासिक (Chloroquine Monthly)',
    'क्लोरोक्वीन खर्च प्रगत (Chloroquine Progressive)'
  ];

  const fmtD = d => d instanceof Date ? `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}` : String(d || '');

  const rows = monthMaster.map(m => [
    m.name,
    fmtD(m.f1Start),
    fmtD(m.f1End),
    fmtD(m.f2Start),
    fmtD(m.f2End),
    m.newOpd || 0,
    m.progNewOpd || 0,
    m.mpwFn1 || 0,
    m.mpwFn2 || 0,
    m.mpwHomeVisits || 0,
    m.progMpwHomeVisits || 0,
    m.anmFn1 || 0,
    m.anmFn2 || 0,
    m.anmHomeVisits || 0,
    m.progAnmHomeVisits || 0,
    m.ashaHomeVisits || 0,
    m.progAshaHomeVisits || 0,
    m.feverCases || 0,
    m.progFeverCases || 0,
    m.bloodSmears || 0,
    m.progBloodSmears || 0,
    m.treatedCases || 0,
    m.progTreatedCases || 0,
    m.chloroquineSpent || 0,
    m.progChloroquineSpent || 0
  ]);

  sendExportData(req, res, 'MonthMaster_PHC_Bhada_2026', headers, rows, 'MonthMaster');
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'PHC Bhada Malaria Management System',
    records: bsDataEntry.length,
    villageRecords: villageDetails.length
  });
});

// Employee-Village Distribution Analytics Endpoint
app.get('/api/analytics/employee-village-distribution', (req, res) => {
  try {
    const summary = getEmployeeVillageDistributionSummary();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint to view or copy Google Apps Script Code
app.get('/api/google-apps-script-code', (req, res) => {
  const scriptPath = path.join(__dirname, 'google-apps-script', 'Code.js');
  if (fs.existsSync(scriptPath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.sendFile(scriptPath);
  } else {
    res.status(404).send('Google Apps Script code not found');
  }
});

// Endpoint to download Dengue & Chikungunya sample CSV template
app.get(['/api/download-dengue-template', '/dengue_chikungunya_sample_template.csv'], (req, res) => {
  const templatePath = path.join(__dirname, 'dengue_chikungunya_sample_template.csv');
  if (fs.existsSync(templatePath)) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dengue_chikungunya_sample_template.csv"');
    res.sendFile(templatePath);
  } else {
    res.status(404).send('Template file not found');
  }
});

// Endpoint to download Dengue & Chikungunya sample Excel (.xls) template with 100% Marathi Unicode support
app.get(['/api/download-dengue-excel-template', '/dengue_chikungunya_sample_template.xls'], (req, res) => {
  const templatePath = path.join(__dirname, 'dengue_chikungunya_sample_template.xls');
  if (fs.existsSync(templatePath)) {
    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dengue_chikungunya_sample_template.xls"');
    res.sendFile(templatePath);
  } else {
    res.status(404).send('Template file not found');
  }
});

// Endpoint to download Dengue & Chikungunya English header CSV template
app.get(['/api/download-dengue-english-template', '/dengue_chikungunya_sample_template_english.csv'], (req, res) => {
  const templatePath = path.join(__dirname, 'dengue_chikungunya_sample_template_english.csv');
  if (fs.existsSync(templatePath)) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dengue_chikungunya_sample_template_english.csv"');
    res.sendFile(templatePath);
  } else {
    res.status(404).send('Template file not found');
  }
});

// Download official Excel (.xlsx) / CSV upload templates for the Data Upload Center
const UPLOAD_TEMPLATES = {
  bsdata: {
    filename: 'NVBDCP_BsDataEntry_Upload_Template',
    sheetName: 'BsDataEntry',
    headers: ['BS ID', 'दिनांक', 'उपकेंद्र', 'कर्मचारी नाव', 'पद', 'BS Code', 'बंडल क्र.', 'पासून', 'पर्यंत', 'एकूण'],
    rows: [
      ['BS_20260105_54S4_1', '05-01-2026', 'मंगरूळ', 'श्री शिंदे एस एम', 'आरोग्य सेवक (MPW)', '54S4', 'B_2026_1', 1, 14, 14],
      ['BS_20260111_54F6V3_2', '11-01-2026', 'आलमला', 'श्रीमती पुनम रावसाहेब काळे', 'आशा स्वयंसेविका (ASHA)', '54F6V3', 'B_2026_2', 1, 10, 10],
      ['BS_20260218_54S1_3', '18-02-2026', 'भादा', 'श्री सुर्यवंशी एस. आर.', 'आरोग्य सेवक (MPW)', '54S1', 'B_2026_3', 1, 15, 15]
    ]
  },
  village: {
    filename: 'NVBDCP_VillageDetails_Upload_Template',
    sheetName: 'VillageDetails',
    headers: ['BS ID', 'कर्मचारी नाव', 'दिनांक', 'गाव', 'एकूण नमुने', 'पुरुष', 'स्त्री', 'उपकेंद्र'],
    rows: [
      ['BS_20260105_54S4_1', 'श्री शिंदे एस एम', '05-01-2026', 'मंगरूळ', 14, 7, 7, 'मंगरूळ'],
      ['BS_20260111_54F6V3_2', 'श्रीमती पुनम रावसाहेब काळे', '11-01-2026', 'आलमला', 10, 5, 5, 'आलमला'],
      ['BS_20260218_54S1_3', 'श्री सुर्यवंशी एस. आर.', '18-02-2026', 'भादा', 15, 8, 7, 'भादा']
    ]
  },
  month: {
    filename: 'NVBDCP_MonthMaster_Upload_Template',
    sheetName: 'MonthMaster',
    headers: [
      'महिना', 'नवीन OPD', 'प्र. नवीन OPD',
      'MPW गृहभेटी', 'प्र. MPW गृहभेटी',
      'ANM गृहभेटी', 'प्र. ANM गृहभेटी',
      'आशा गृहभेटी', 'प्र. आशा गृहभेटी',
      'तापाचे रुग्ण', 'प्र. तापाचे रुग्ण',
      'रक्त नमुणे', 'प्र. रक्त नमुणे',
      'उपचारीत रुग्ण', 'प्र. उपचारीत रुग्ण',
      'क्लोरोक्वीन खर्च', 'प्र. क्लोरोक्वीन खर्च',
      'FN1', 'FN2'
    ],
    rows: [
      ['जानेवारी २०२६', 2450, 2450, 1200, 1200, 980, 980, 1450, 1450, 142, 142, 138, 138, 0, 0, 0, 0, '01-01-2026 ते 15-01-2026', '16-01-2026 ते 31-01-2026'],
      ['फेब्रुवारी २०२६', 2380, 4830, 1150, 2350, 920, 1900, 1390, 2840, 135, 277, 130, 268, 1, 1, 4, 4, '01-02-2026 ते 15-02-2026', '16-02-2026 ते 28-02-2026']
    ]
  },
  master: {
    filename: 'NVBDCP_MasterData_Employees_Upload_Template',
    sheetName: 'MasterData',
    headers: ['उपकेंद्र', 'कर्मचारी नाव', 'पदनाम', 'BS Code', 'गावांची यादी'],
    rows: [
      ['आलमला', 'श्रीमती पुनम रावसाहेब काळे', 'आशा स्वयंसेविका (ASHA)', '54F6V3', 'आलमला'],
      ['भेटा', 'श्री परमेश्वर काळे', 'आरोग्य सेवक (MPW)', '54S3', 'भेटा, आंदोरा, वडजी, नाव्होली'],
      ['लखनगाव', 'श्रीमती जगताप ए टी', 'आरोग्य सेविका (ANM)', '54F7', 'लखनगांव, सत्तधरवाडी, उटी बु., सोनपट्टी तांडा'],
      ['मंगरूळ', 'श्री शिंदे एस एम', 'आरोग्य सेवक (MPW)', '54S4', 'मंगरूळ, कासार जवळगा, बोरगाव, हाळदुर्ग, शिंदेवाडी']
    ]
  },
  dengue: {
    filename: 'NVBDCP_Dengue_Chikungunya_Upload_Template',
    sheetName: 'Dengue_Chikungunya',
    headers: [
      'आयडी (ID)', 'रुग्णाचे नाव (Patient Name)', 'मोबाईल (Mobile)', 'घर क्र. (House No)',
      'गाव (Village)', 'उपकेंद्र (Upkendra)', 'वय (Age)', 'लिंग (Sex)',
      'लक्षणे सुरू दिनांक (Onset Date)', 'नमुना प्रकार (Sample Nature)', 'नमुना दिनांक (Collection Date)',
      'डेंगी निष्कर्ष (Dengue Result)', 'चिकनगुनिया निष्कर्ष (Chikungunya Result)'
    ],
    rows: [
      ['DC_2026_001', 'राहुल देशमुख', '9876543210', '12', 'भादा', 'भादा', 32, 'Male', '10-01-2026', 'Serum', '12-01-2026', 'Pending', 'Pending'],
      ['DC_2026_002', 'सुनीता पाटील', '9876543211', '45', 'आलमला', 'आलमला', 28, 'Female', '14-01-2026', 'Serum', '15-01-2026', 'Negative', 'Negative']
    ]
  }
};

function resolveUploadTemplateKey(rawKey) {
  const k = String(rawKey || '').toLowerCase().replace(/[^a-z]/g, '');
  if (k === 'bsdata' || k === 'bsdataentry' || k === 'bs') return 'bsdata';
  if (k === 'village' || k === 'villagedetails') return 'village';
  if (k === 'month' || k === 'monthmaster') return 'month';
  if (k === 'master' || k === 'masterdata' || k === 'employees') return 'master';
  if (k === 'dengue' || k === 'denguechikungunya') return 'dengue';
  return null;
}

app.get(['/api/export/upload-template/:type.xlsx', '/api/export/upload-template/:type.csv'], (req, res) => {
  const key = resolveUploadTemplateKey(req.params.type);
  if (!key || !UPLOAD_TEMPLATES[key]) {
    return res.status(404).json({ error: 'Unknown upload template type. Use bsData, village, month, master, or dengue.' });
  }
  const tpl = UPLOAD_TEMPLATES[key];
  return sendExportData(req, res, tpl.filename, tpl.headers, tpl.rows, tpl.sheetName);
});

// Endpoint to download Android APK file
app.get(['/api/download-apk', '/download-apk', '/phc_bhada_nvbdcp.apk', '/nvbdcp_app.apk'], (req, res) => {
  const possibleApkNames = ['phc_bhada_nvbdcp.apk', 'app-release.apk', 'app.apk', 'PHC_Bhada_NVBDCP.apk'];
  let apkPath = null;
  for (const name of possibleApkNames) {
    const fullPath = path.join(__dirname, name);
    if (fs.existsSync(fullPath)) {
      apkPath = fullPath;
      break;
    }
  }

  if (apkPath) {
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="PHC_Bhada_NVBDCP_v2.0.apk"');
    return res.sendFile(apkPath);
  } else {
    // If APK binary is not present directly on disk, provide HTML APK installer page & PWA install instructions
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(`<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PHC Bhada NVBDCP App - Android APK Download</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Poppins', sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: #1e293b; padding: 32px 28px; border-radius: 20px; max-width: 500px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.4); border: 1px solid #334155; text-align: center; }
    .icon { font-size: 54px; margin-bottom: 12px; }
    h2 { color: #38bdf8; margin: 0 0 8px 0; font-size: 22px; font-weight: 700; }
    p { color: #94a3b8; font-size: 14px; line-height: 1.6; margin: 10px 0; }
    .highlight { background: rgba(56, 189, 248, 0.1); border-left: 4px solid #38bdf8; padding: 12px; border-radius: 8px; text-align: left; margin: 18px 0; font-size: 13.5px; color: #e2e8f0; }
    .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: #10b981; color: #022c22; padding: 14px 28px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 15px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3); transition: all 0.2s ease; margin-top: 10px; width: 100%; box-sizing: border-box; }
    .btn:hover { background: #34d399; transform: translateY(-2px); }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">📱</div>
    <h2>प्रा.आ.केंद्र भादा - NVBDCP Android App</h2>
    <p>राष्ट्रीय कीटकजन्य रोग नियंत्रण कार्यक्रम अधिकृत मोबाईल ॲप्लिकेशन</p>
    <div class="highlight">
      <b>💡 अँड्रॉइड ॲप इन्स्टॉल पद्धत:</b><br>
      १. क्रोम (Chrome) ब्राऊझरच्या मेनूवर <b>(⋮)</b> क्लिक करा.<br>
      २. <b>'Add to Home screen'</b> किंवा <b>'Install app'</b> निवडा.<br>
      ३. ॲप तुमच्या फोनवर थेट अँड्रॉइड नेटिव्ह ॲपप्रमाणे सेव्ह होईल.
    </div>
    <a href="/" class="btn">🏠 मुख्य ॲप उघडा (Open Application)</a>
  </div>
</body>
</html>`);
  }
});

// Central RPC endpoint for client calls
app.post('/api/rpc', async (req, res) => {
  try {
    const { method, args = [] } = req.body || {};
    if (!method) {
      return res.status(400).json({ error: 'मेथडचे नाव आवश्यक आहे (Method name is required).' });
    }

    let result;

    if (!isSupabaseConfigured()) {
      return res.status(503).json(supabaseNotConfiguredResponse());
    }

    const SYNC_TRIGGER_METHODS = new Set([
      'syncFromFirestore', 'refreshFirestoreData',
      'syncFromSupabase', 'refreshSupabaseData'
    ]);

    const syncCheck = await syncAllDataFromSupabase(SYNC_TRIGGER_METHODS.has(method));
    if (!syncCheck.success && !SYNC_TRIGGER_METHODS.has(method)) {
      return res.status(503).json(syncCheck);
    }

    switch (method) {
      case 'syncFromFirestore':
      case 'refreshFirestoreData':
      case 'syncFromSupabase':
      case 'refreshSupabaseData': {
        const syncRes = await syncAllDataFromSupabase(true);
        result = {
          success: syncRes.success,
          message: syncRes.success
            ? 'सर्व डेटा Supabase डेटाबेसमधून थेट यशस्वीरित्या सिंक झाला! 🟢'
            : 'Supabase सिंक त्रुटी: ' + syncRes.error
        };
        break;
      }
      case 'getMasterData': {
        result = masterData;
        break;
      }

      case 'getLatestBundleNumber': {
        const [commonDate] = args;
        const inputDate = commonDate ? new Date(commonDate) : new Date();
        const inputDateStr = !isNaN(inputDate.getTime())
          ? `${inputDate.getFullYear()}-${String(inputDate.getMonth() + 1).padStart(2, '0')}-${String(inputDate.getDate()).padStart(2, '0')}`
          : '';
        let latest = 0;
        for (let i = bsDataEntry.length - 1; i >= 0; i--) {
          const rowDate = new Date(bsDataEntry[i][1]);
          const rowDateStr = `${rowDate.getFullYear()}-${String(rowDate.getMonth() + 1).padStart(2, '0')}-${String(rowDate.getDate()).padStart(2, '0')}`;
          if (rowDateStr === inputDateStr) {
            const match = String(bsDataEntry[i][6]).match(/(\d+)$/);
            if (match) latest = Math.max(latest, parseInt(match[1]));
          }
        }
        result = latest;
        break;
      }

      case 'getLastParayntValue': {
        const [upkendra, employeeName, commonDate, providedBsCode] = args;
        
        if (typeof backfillBsDataEmployeeNames === 'function') {
          backfillBsDataEmployeeNames();
        }

        const normalizeStr = (s) => String(s || '')
          .replace(/^(श्री\.|श्रीमती\.|सौ\.|डॉ\.|श्री|श्रीमती|सौ|डॉ)\s*/i, '')
          .replace(/[^a-zA-Z0-9\u0900-\u097F]/g, '')
          .toLowerCase()
          .trim();

        const inputEmpNorm = normalizeStr(employeeName);
        const inputBsCode = providedBsCode ? String(providedBsCode).trim().toUpperCase() : '';

        // Find employee record in employeeMaster
        const empRec = employeeMaster.find(e => 
          (inputBsCode && e.bsCode && String(e.bsCode).trim().toUpperCase() === inputBsCode) ||
          (e.employeeName && String(e.employeeName).trim() === String(employeeName).trim()) ||
          (e.employeeName && normalizeStr(e.employeeName) === inputEmpNorm)
        );

        const targetBsCode = empRec && empRec.bsCode ? String(empRec.bsCode).trim().toUpperCase() : inputBsCode;
        const targetEmpName = empRec ? empRec.employeeName : String(employeeName || '').trim();

        let inputYear = null;
        if (commonDate) {
          const d = new Date(commonDate);
          if (!isNaN(d.getTime())) inputYear = d.getFullYear();
        }
        if (!inputYear) inputYear = new Date().getFullYear();

        let maxParayntForYear = 0;
        let maxParayntOverall = 0;

        for (let i = 0; i < bsDataEntry.length; i++) {
          const row = bsDataEntry[i];
          if (!Array.isArray(row)) continue;

          const rowEmpName = String(row[3] || '').trim();
          const rowBsCode = String(row[5] || '').trim().toUpperCase();
          const parayntVal = parseInt(row[8]) || 0;

          const matchesEmp = (
            (targetBsCode && rowBsCode && rowBsCode === targetBsCode) ||
            (rowEmpName && targetEmpName && (rowEmpName === targetEmpName || normalizeStr(rowEmpName) === inputEmpNorm))
          );

          if (!matchesEmp) continue;

          if (parayntVal > maxParayntOverall) {
            maxParayntOverall = parayntVal;
          }

          let rowYear = null;
          if (row[1]) {
            const rd = new Date(row[1]);
            if (!isNaN(rd.getTime())) rowYear = rd.getFullYear();
          }

          if (rowYear === inputYear) {
            if (parayntVal > maxParayntForYear) {
              maxParayntForYear = parayntVal;
            }
          }
        }

        result = maxParayntForYear > 0 ? maxParayntForYear : maxParayntOverall;
        break;
      }

      case 'saveBsData':
      case 'processDataEntry':
      case 'processForm': {
        const [formData] = args;
        const formDataArray = Array.isArray(formData) ? formData : (formData ? [formData] : []);
        if (!formDataArray.length) {
          result = { success: false, message: 'अवैध किंवा रिकामा फॉर्म डेटा (Invalid or empty form data).' };
          break;
        }

        const newEntriesForSync = [];
        const newVillageDetailsForSync = [];

        const parseEntryDateLocal = (val) => {
          if (!val) return new Date();
          if (val instanceof Date) return isNaN(val.getTime()) ? new Date() : val;
          const str = String(val).trim();
          const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
          if (mIso) return new Date(parseInt(mIso[1]), parseInt(mIso[2]) - 1, parseInt(mIso[3]), 12, 0, 0);
          const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
          if (mDmy) return new Date(parseInt(mDmy[3]), parseInt(mDmy[2]) - 1, parseInt(mDmy[1]), 12, 0, 0);
          const d = new Date(str);
          return isNaN(d.getTime()) ? new Date() : d;
        };

        const normEmp = (s) => String(s || '')
          .replace(/^(श्री\.|श्रीमती\.|सौ\.|डॉ\.|श्री|श्रीमती|सौ|डॉ)\s*/i, '')
          .replace(/\s+/g, '')
          .toLowerCase()
          .trim();

        formDataArray.forEach((entry, idx) => {
          let empName = String(entry.employeeName || '').trim();
          let bsCode = String(entry.bsCode || '').trim();
          let upkendra = String(entry.upkendra || '').trim();
          let designation = String(entry.designation || '').trim();

          // Auto-fill from employeeMaster or masterData if any field is missing (prioritize matching by bsCode or employeeName + upkendra)
          const empMatch =
            employeeMaster.find(e =>
              empName && upkendra && e.employeeName && e.upkendra &&
              (String(e.employeeName).trim() === empName || normEmp(e.employeeName) === normEmp(empName)) &&
              String(e.upkendra).trim() === upkendra
            ) ||
            masterData.find(e =>
              empName && upkendra && e.employeeName && e.upkendra &&
              (String(e.employeeName).trim() === empName || normEmp(e.employeeName) === normEmp(empName)) &&
              String(e.upkendra).trim() === upkendra
            ) ||
            employeeMaster.find(e =>
              (bsCode && e.bsCode && String(e.bsCode).trim().toUpperCase() === bsCode.toUpperCase()) ||
              (empName && e.employeeName && (String(e.employeeName).trim() === empName || normEmp(e.employeeName) === normEmp(empName)))
            ) ||
            masterData.find(e =>
              (bsCode && e.bsCode && String(e.bsCode).trim().toUpperCase() === bsCode.toUpperCase()) ||
              (empName && e.employeeName && (String(e.employeeName).trim() === empName || normEmp(e.employeeName) === normEmp(empName)))
            );

          if (empMatch) {
            if (!empName) empName = empMatch.employeeName;
            if (!bsCode) bsCode = empMatch.bsCode || '';
            if (!upkendra) upkendra = empMatch.upkendra || '';
            if (!designation) designation = empMatch.designation || '';
          } else if (empName) {
            // Ensure newly added employee is registered in employeeMaster and masterData
            if (!bsCode) bsCode = String(100 + employeeMaster.length + 1);
            if (!designation) designation = 'आरोग्य सेवक (MPW)';
            if (!upkendra) upkendra = 'भादा';
            const newEmp = {
              id: `EMP_${bsCode}_${Date.now()}`,
              upkendra,
              employeeName: empName,
              designation,
              bsCode,
              mobile: '',
              villageList: []
            };
            employeeMaster.push(newEmp);
            syncMasterData();
            syncEmployeeMasterToSupabase(newEmp).catch(() => {});
          }

          const rawDate = entry.bsSendDate || entry.date || entry.commonDate;
          const dateObj = parseEntryDateLocal(rawDate);
          const yyyy = dateObj.getFullYear();
          const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
          const dd = String(dateObj.getDate()).padStart(2, '0');
          const yyyymmdd = `${yyyy}${mm}${dd}`;
          const localDateStr = `${yyyy}-${mm}-${dd}`;
          const rowId = bsDataEntry.length + 1;
          const uniqueId = `BS_${yyyymmdd}_${bsCode || '0'}_${rowId}_${Date.now().toString().slice(-4)}${idx}`;
          const pasunNum = parseInt(entry.pasun) || 0;
          const parayntNum = parseInt(entry.paraynt) || 0;
          const total = (parayntNum >= pasunNum && pasunNum > 0)
            ? (parayntNum - pasunNum + 1)
            : (parseInt(entry.total) || 0);

          bsDataEntry.push([
            uniqueId,
            dateObj,
            upkendra,
            empName,
            designation,
            bsCode,
            entry.bundleNumber || '',
            pasunNum,
            parayntNum,
            total
          ]);

          newEntriesForSync.push({
            id: uniqueId,
            date: localDateStr,
            upkendra: upkendra,
            employeeName: empName,
            designation: designation,
            bsCode: bsCode,
            bundleNumber: entry.bundleNumber || '',
            pasun: pasunNum,
            paraynt: parayntNum,
            total: total
          });

          const vDetails = Array.isArray(entry.villageDetails) ? entry.villageDetails : (Array.isArray(entry.villageRows) ? entry.villageRows : []);
          if (vDetails.length > 0) {
            vDetails.forEach(v => {
              villageDetails.push([
                uniqueId,
                empName,
                dateObj,
                v.villageName || '',
                parseInt(v.sampleCount) || 0,
                parseInt(v.maleCount) || 0,
                parseInt(v.femaleCount) || 0,
                upkendra
              ]);
              newVillageDetailsForSync.push({
                uniqueId: uniqueId,
                employeeName: empName,
                date: localDateStr,
                villageName: v.villageName || '',
                sampleCount: parseInt(v.sampleCount) || 0,
                maleCount: parseInt(v.maleCount) || 0,
                femaleCount: parseInt(v.femaleCount) || 0,
                upkendra: upkendra
              });
            });
          }
        });

        backfillBsDataEmployeeNames();
        recalculateAllMonthProgressives();
        saveDbToDisk();

        // Direct Supabase Write (Single Source of Truth)
        const sbBatchRes = await syncBatchBsAndVillageDetailsToSupabase(
          newEntriesForSync.map(e => [
            e.id, e.date, e.upkendra, e.employeeName, e.designation, e.bsCode, e.bundleNumber, e.pasun, e.paraynt, e.total
          ]),
          newVillageDetailsForSync.map(v => [
            v.uniqueId || v.id, v.employeeName, v.date, v.villageName, v.sampleCount, v.maleCount, v.femaleCount, v.upkendra
          ])
        );

        if (sbBatchRes.success) {
          result = {
            success: true,
            savedToSupabase: true,
            message: '✅ नोंद Supabase डेटाबेसमध्ये थेट यशस्वीरित्या सेव्ह झाली 🟢'
          };
        } else {
          console.error('[Server] Supabase batch write failed:', sbBatchRes.error);
          result = {
            success: false,
            savedToSupabase: false,
            message: 'डेटा Supabase मध्ये जतन करणे शक्य झाले नाही: ' + (sbBatchRes.error || 'Supabase Error')
          };
        }
        break;
      }

      case 'getTablesData':
      case 'getAllTablesData': {
        result = {
          success: true,
          bsData: bsDataEntry.map(formatBsEntry).reverse(),
          villageDetails: villageDetails.map(formatVillageDetail).reverse(),
          masterData: masterData,
          subcenterMaster: subcenterMaster,
          villagesMaster: villagesMaster,
          employeeMaster: employeeMaster,
          transferHistory: transferHistory,
          monthMaster: monthMaster.map((m, idx) => {
            const pad = n => String(n).padStart(2, '0');
            const dStr = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
            const priorMonths = monthMaster.slice(0, idx + 1);
            const calcProgOpd = priorMonths.reduce((s, x) => s + (parseInt(x.newOpd) || 0), 0);
            const calcProgFever = priorMonths.reduce((s, x) => s + (parseInt(x.feverCases != null ? x.feverCases : 0) || 0), 0);
            const calcProgSmears = priorMonths.reduce((s, x) => s + (parseInt(x.bloodSmears != null ? x.bloodSmears : (x.feverCases || 0)) || 0), 0);
            const calcProgTreated = priorMonths.reduce((s, x) => s + (parseInt(x.treatedCases != null ? x.treatedCases : 0) || 0), 0);
            const calcProgCq = priorMonths.reduce((s, x) => s + (parseInt(x.chloroquineSpent) || 0), 0);

            return {
              name: m.name,
              fn1: `${dStr(m.f1Start)} ते ${dStr(m.f1End)}`,
              fn2: `${dStr(m.f2Start)} ते ${dStr(m.f2End)}`,
              opd: m.newOpd,
              progOpd: m.progNewOpd != null ? m.progNewOpd : calcProgOpd,
              feverCases: m.feverCases != null ? m.feverCases : 0,
              progFeverCases: m.progFeverCases != null ? m.progFeverCases : calcProgFever,
              bloodSmears: m.bloodSmears != null ? m.bloodSmears : (m.feverCases || 0),
              progBloodSmears: m.progBloodSmears != null ? m.progBloodSmears : calcProgSmears,
              treatedCases: m.treatedCases != null ? m.treatedCases : 0,
              progTreatedCases: m.progTreatedCases != null ? m.progTreatedCases : calcProgTreated,
              chloroquineSpent: m.chloroquineSpent != null ? m.chloroquineSpent : 0,
              progChloroquineSpent: m.progChloroquineSpent != null ? m.progChloroquineSpent : calcProgCq
            };
          }),
          googleSheetConfig: googleSheetConfig
        };
        break;
      }

      case 'saveGoogleSheetConfig':
      case 'testGoogleSheetConnection':
      case 'syncAllToGoogleSheet':
      case 'fetchRealtimeFromGoogleSheet':
      case 'fetchDataFromGoogleSheet': {
        result = {
          success: true,
          message: 'प्रणाली आता पूर्णपणे Supabase PostgreSQL कडून संचलित आहे.'
        };
        break;
      }

      case 'clearAllDummyData':
      case 'clearAllData': {
        const clearRes = clearAllTransactionData();
        result = {
          success: true,
          message: clearRes.message || 'सर्व तात्पुरता/नमुना डेटा यशस्वीरित्या काढून टाकण्यात आला.'
        };
        break;
      }

      case 'deleteBsEntry': {
        const [entryId] = args;
        const index = bsDataEntry.findIndex(r => r[0] === entryId);
        if (index !== -1) {
          bsDataEntry.splice(index, 1);
          // Also remove corresponding village details
          for (let i = villageDetails.length - 1; i >= 0; i--) {
            if (villageDetails[i][0] === entryId) {
              villageDetails.splice(i, 1);
            }
          }
          await deleteBsDataEntryFromSupabase(entryId);
          result = { success: true, message: `नोंद ${entryId} Supabase डेटाबेसमधून यशस्वीरित्या हटवली!` };
        } else {
          result = { success: false, message: 'नोंद सापडली नाही.' };
        }
        break;
      }

      case 'getDashboardStats': {
        const [reqMonth] = args || [];
        const reqMonthStr = typeof reqMonth === 'string' ? reqMonth.trim() : '';
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        let endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
        const resolvedReq = reqMonthStr ? resolveMonthEntry(reqMonthStr) : resolveMonthEntry(`${today.getFullYear()}-${today.getMonth() + 1}`);
        let matchedMonth = (resolvedReq && resolvedReq.monthObj)
          || monthMaster.find(m => today >= new Date(m.f1Start) && today <= new Date(m.f2End))
          || monthMaster[0];
        if (resolvedReq) {
          startDate = resolvedReq.startDate;
          endDate = resolvedReq.endDate;
        } else if (matchedMonth) {
          startDate = new Date(matchedMonth.f1Start);
          endDate = new Date(matchedMonth.f2End);
        }

        let total = 0;
        let active = 0;
        let passive = 0;

        for (let i = 0; i < bsDataEntry.length; i++) {
          const row = bsDataEntry[i];
          const rowDate = new Date(row[1]);
          if (rowDate >= startDate && rowDate <= endDate) {
            const count = parseInt(row[9]) || 0;
            total += count;

            const upkendra = String(row[2] || '').toLowerCase();
            const employeeName = String(row[3] || '').toLowerCase();
            const desig = String(row[4] || '').toLowerCase();
            const bsCode = String(row[5] || '').toLowerCase();

            const isOpd = (
              upkendra.includes('opd') || upkendra.includes('दवाखाना') || upkendra.includes('बाह्य') || upkendra.includes('प्रा.आ.केंद्र') ||
              employeeName.includes('opd') || employeeName.includes('ओपीडी') || employeeName.includes('बाह्य') || employeeName.includes('वैद्यकीय') ||
              desig.includes('opd') || desig.includes('ओपीडी') || desig.includes('बाह्य') || desig.includes('वैद्यकीय') ||
              bsCode.includes('opd') || bsCode.includes('54p')
            );

            if (isOpd) {
              passive += count;
            } else {
              active += count;
            }
          }
        }

        const activePercent = total > 0 ? Math.round((active / total) * 100) : 0;
        const passivePercent = total > 0 ? Math.round((passive / total) * 100) : 0;

        result = {
          success: true,
          data: {
            total,
            active,
            passive,
            activePercent,
            passivePercent
          }
        };
        break;
      }

      case 'getMonthlyReportDashboardData': {
        const [targetMonth] = args;
        const monthStr = typeof targetMonth === 'string' ? targetMonth : (targetMonth && typeof targetMonth === 'object' ? (targetMonth.monthName || targetMonth.name || '') : '');
        const clean = s => String(s || '').trim();
        const _today = new Date();
        const _todayIso = `${_today.getFullYear()}-${_today.getMonth() + 1}`;
        const resolvedDash = monthStr
          ? resolveMonthEntry(monthStr)
          : (resolveMonthEntry(_todayIso) || resolveMonthEntry(monthMaster[0]?.name));
        let monthObj = (resolvedDash && resolvedDash.monthObj) || monthMaster.find(m => clean(m.name) === clean(monthStr)) || monthMaster[0];
        if (!monthObj) {
          monthObj = { name: "जानेवारी २०२७", newOpd: 0, feverCases: 0, bloodSmears: 0, treatedCases: 0, chloroquineSpent: 0, f1Start: new Date(2027, 0, 1), f2End: new Date(2027, 0, 31) };
        }
        const priorMonths = (resolvedDash && resolvedDash.priorMonths) || [];

        let priorOpdSum = 0;
        let priorFeverSum = 0;
        let priorSmearsSum = 0;
        let priorTreatedSum = 0;
        let priorCqSum = 0;
        let priorMpwFn1Sum = 0;
        let priorMpwFn2Sum = 0;
        let priorMpwSum = 0;
        let priorAnmFn1Sum = 0;
        let priorAnmFn2Sum = 0;
        let priorAnmSum = 0;

        for (let i = 0; i < priorMonths.length; i++) {
          const p = priorMonths[i];
          priorOpdSum += Math.max(0, parseInt(p.newOpd != null ? p.newOpd : (p.opd || 0)) || 0);
          priorFeverSum += parseInt(p.feverCases) || 0;
          priorSmearsSum += parseInt(p.bloodSmears) || 0;
          priorTreatedSum += parseInt(p.treatedCases) || 0;
          priorCqSum += parseInt(p.chloroquineSpent) || 0;
          priorMpwFn1Sum += parseInt(p.mpwFn1) || 0;
          priorMpwFn2Sum += parseInt(p.mpwFn2) || 0;
          priorMpwSum += parseInt(p.mpwHomeVisits) || ((parseInt(p.mpwFn1) || 0) + (parseInt(p.mpwFn2) || 0));
          priorAnmFn1Sum += parseInt(p.anmFn1) || 0;
          priorAnmFn2Sum += parseInt(p.anmFn2) || 0;
          priorAnmSum += parseInt(p.anmHomeVisits) || ((parseInt(p.anmFn1) || 0) + (parseInt(p.anmFn2) || 0));
        }

        const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);

        // Auto-populate & auto-save Blood Smears from OPD section (बाह्यरुग्ण विभाग रक्त नमुने)
        if (opdSummary.monthlyTotal > 0 && (!monthObj.bloodSmears || monthObj.bloodSmears === 0 || !monthObj.bloodSmearsManual)) {
          monthObj.bloodSmears = opdSummary.monthlyTotal;
        }

        const newOpd = parseInt(monthObj.newOpd != null ? monthObj.newOpd : (monthObj.opd || 0)) || 0;
        const progNewOpd = priorOpdSum + newOpd;

        // 🩸 घेतलेले रक्त नमुणे (Blood Smears) = 🌡️ तापाचे रुग्ण (Fever Cases) = 💊 उपचारीत रुग्ण (Treated Cases)
        let bloodSmears = monthObj.bloodSmears != null ? parseInt(monthObj.bloodSmears) : 0;
        if (bloodSmears === 0 && opdSummary.monthlyTotal > 0) {
          bloodSmears = opdSummary.monthlyTotal;
        }
        monthObj.bloodSmears = bloodSmears;
        monthObj.feverCases = bloodSmears;
        monthObj.treatedCases = bloodSmears;

        const progBloodSmears = priorSmearsSum + bloodSmears;
        const feverCases = bloodSmears;
        const progFeverCases = progBloodSmears;
        const treatedCases = bloodSmears;
        const progTreatedCases = progBloodSmears;

        const chloroquineSpent = parseInt(monthObj.chloroquineSpent) || 0;
        const progChloroquineSpent = priorCqSum + chloroquineSpent;

        // MPW & ANM Home Visits (पहिला व दुसरा पंधरवडा - जानेवारीपासून सर्व महिन्याची बेरीज)
        const mpwFn1 = parseInt(monthObj.mpwFn1) || 0;
        const mpwFn2 = parseInt(monthObj.mpwFn2) || 0;
        const mpwHomeVisits = parseInt(monthObj.mpwHomeVisits) || (mpwFn1 + mpwFn2);
        const progMpwFn1 = priorMpwFn1Sum + mpwFn1;
        const progMpwFn2 = priorMpwFn2Sum + mpwFn2;
        const progMpwHomeVisits = priorMpwSum + mpwHomeVisits;

        const anmFn1 = parseInt(monthObj.anmFn1) || 0;
        const anmFn2 = parseInt(monthObj.anmFn2) || 0;
        const anmHomeVisits = parseInt(monthObj.anmHomeVisits) || (anmFn1 + anmFn2);
        const progAnmFn1 = priorAnmFn1Sum + anmFn1;
        const progAnmFn2 = priorAnmFn2Sum + anmFn2;
        const progAnmHomeVisits = priorAnmSum + anmHomeVisits;

        // Calculate field vs opd smears in this month from entries
        let fieldSmears = 0;
        let opdSmears = 0;
        const mStart = monthObj.f1Start;
        const mEnd = monthObj.f2End;
        for (let i = 0; i < bsDataEntry.length; i++) {
          const row = bsDataEntry[i];
          const rowDate = new Date(row[1]);
          if (rowDate >= mStart && rowDate <= mEnd) {
            const count = parseInt(row[9]) || 0;
            const upkendra = String(row[2] || '').toLowerCase();
            const employeeName = String(row[3] || '').toLowerCase();
            const desig = String(row[4] || '').toLowerCase();
            const bsCode = String(row[5] || '').toLowerCase();
            const isOpd = (
              upkendra.includes('opd') || upkendra.includes('दवाखाना') || upkendra.includes('बाह्य') || upkendra.includes('प्रा.आ.केंद्र') ||
              employeeName.includes('opd') || employeeName.includes('ओपीडी') || employeeName.includes('बाह्य') || employeeName.includes('वैद्यकीय') ||
              desig.includes('opd') || desig.includes('ओपीडी') || desig.includes('बाह्य') || desig.includes('वैद्यकीय') ||
              bsCode.includes('opd') || bsCode.includes('54p')
            );
            if (isOpd) {
              opdSmears += count;
            } else {
              fieldSmears += count;
            }
          }
        }
        if (opdSummary.monthlyTotal > 0 && opdSmears === 0) {
          opdSmears = opdSummary.monthlyTotal;
        }

        const totalSmears = fieldSmears + opdSmears;
        const smearFeverCoverage = feverCases > 0 ? Math.round((bloodSmears / feverCases) * 100) : (bloodSmears > 0 ? 100 : 0);
        const treatmentCoverage = feverCases > 0 ? Math.round((treatedCases / feverCases) * 100) : (treatedCases > 0 ? 100 : 0);

        // Dengue & Chikungunya Monthly & Progressive Surveillance Data
        const startDate = (resolvedDash && resolvedDash.startDate) || monthObj.f1Start;
        const endDate = (resolvedDash && resolvedDash.endDate) || monthObj.f2End;
        const yearStart = (resolvedDash && resolvedDash.yearStart) || monthMaster[0].f1Start;

        function parseDateSafeHelper(value) {
          if (!value) return null;
          if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
          const str = String(value).trim();
          const mIso = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
          if (mIso) return new Date(parseInt(mIso[1]), parseInt(mIso[2]) - 1, parseInt(mIso[3]), 12, 0, 0);
          const mDmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
          if (mDmy) return new Date(parseInt(mDmy[3]), parseInt(mDmy[2]) - 1, parseInt(mDmy[1]), 12, 0, 0);
          const mDMonY = str.match(/^(\d{1,2})[-/ ]([A-Za-z]{3,})[-/ ](\d{4})/);
          if (mDMonY) {
            const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
            const mKey = mDMonY[2].toLowerCase().slice(0, 3);
            if (months[mKey] !== undefined) return new Date(parseInt(mDMonY[3]), months[mKey], parseInt(mDMonY[1]), 12, 0, 0);
          }
          const parsed = new Date(str);
          return isNaN(parsed.getTime()) ? null : parsed;
        }

        function getDengueSampleDateHelper(e) {
          if (!e) return null;
          if (e.dateCollection) {
            const d = parseDateSafeHelper(e.dateCollection);
            if (d) return d;
          }
          if (e.dateOnset) {
            const d = parseDateSafeHelper(e.dateOnset);
            if (d) return d;
          }
          return parseDateSafeHelper(e.createdAt);
        }

        const mDengue = dengueChikungunyaEntries.filter(e => {
          const d = getDengueSampleDateHelper(e);
          return d && d >= startDate && d <= endDate;
        });

        const pDengue = dengueChikungunyaEntries.filter(e => {
          const d = getDengueSampleDateHelper(e);
          return d && d >= yearStart && d <= endDate;
        });

        const isDPos = e => {
          const d = String(e.dengueResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return d.includes('pos') || d.includes('पॉझिटिव्ह') || d.includes('positive') || (t.includes('pos') && t.includes('dengue'));
        };
        const isDNeg = e => {
          const d = String(e.dengueResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return (d.includes('neg') || d.includes('निगेटिव्ह') || d.includes('negative')) && !isDPos(e);
        };
        const isDEquivocal = e => {
          const d = String(e.dengueResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return (d.includes('equivocal') || d.includes('इक्विव्होकल') || d.includes('borderline') || d.includes('संशयित') || t.includes('equivocal')) && !isDPos(e) && !isDNeg(e);
        };
        const isDPend = e => !isDPos(e) && !isDNeg(e) && !isDEquivocal(e);

        const isCPos = e => {
          const c = String(e.chikungunyaResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return c.includes('pos') || c.includes('पॉझिटिव्ह') || c.includes('positive') || (t.includes('pos') && (t.includes('chik') || t.includes('chikungunya')));
        };
        const isCNeg = e => {
          const c = String(e.chikungunyaResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return (c.includes('neg') || c.includes('निगेटिव्ह') || c.includes('negative')) && !isCPos(e);
        };
        const isCEquivocal = e => {
          const c = String(e.chikungunyaResult || '').toLowerCase();
          const t = String(e.testResult || '').toLowerCase();
          return (c.includes('equivocal') || c.includes('इक्विव्होकल') || c.includes('borderline') || c.includes('संशयित') || t.includes('equivocal')) && !isCPos(e) && !isCNeg(e);
        };
        const isCPend = e => !isCPos(e) && !isCNeg(e) && !isCEquivocal(e);

        const dengueSummary = {
          monthSamples: mDengue.length,
          progSamples: pDengue.length,
          monthDenguePos: mDengue.filter(isDPos).length,
          progDenguePos: pDengue.filter(isDPos).length,
          monthChikPos: mDengue.filter(isCPos).length,
          progChikPos: pDengue.filter(isCPos).length,
          monthDengueEquivocal: mDengue.filter(isDEquivocal).length,
          progDengueEquivocal: pDengue.filter(isDEquivocal).length,
          monthChikEquivocal: mDengue.filter(isCEquivocal).length,
          progChikEquivocal: pDengue.filter(isCEquivocal).length,
          monthEquivocal: mDengue.filter(e => isDEquivocal(e) || isCEquivocal(e)).length,
          progEquivocal: pDengue.filter(e => isDEquivocal(e) || isCEquivocal(e)).length,
          monthNeg: mDengue.filter(e => isDNeg(e) && isCNeg(e)).length,
          progNeg: pDengue.filter(e => isDNeg(e) && isCNeg(e)).length,
          monthPend: mDengue.filter(e => isDPend(e) || isCPend(e)).length,
          progPend: pDengue.filter(e => isDPend(e) || isCPend(e)).length
        };

        result = {
          success: true,
          data: {
            selectedMonth: monthObj.name,
            allMonths: (() => {
              const mNames = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
              const dev = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
              const toDev = v => String(v).replace(/[0-9]/g, d => dev[parseInt(d, 10)] || d);
              const maxYr = Math.max(2027, new Date().getFullYear());
              const list = [];
              for (let y = 2026; y <= maxYr; y++) {
                const yd = toDev(y);
                mNames.forEach(mn => list.push(`${mn} ${yd}`));
              }
              monthMaster.forEach(m => { if (m && m.name && !list.includes(m.name)) list.push(m.name); });
              return list;
            })(),
            newOpd: { monthly: newOpd, progressive: progNewOpd, prior: priorOpdSum },
            feverCases: { monthly: feverCases, progressive: progFeverCases, prior: priorFeverSum },
            bloodSmears: { monthly: bloodSmears, progressive: progBloodSmears, prior: priorSmearsSum },
            treatedCases: { monthly: treatedCases, progressive: progTreatedCases, prior: priorTreatedSum },
            chloroquineSpent: { monthly: chloroquineSpent, progressive: progChloroquineSpent, prior: priorCqSum },
            mpw: {
              fn1: mpwFn1,
              fn2: mpwFn2,
              monthly: mpwHomeVisits,
              progFn1: progMpwFn1,
              progFn2: progMpwFn2,
              progressive: progMpwHomeVisits,
              priorFn1: priorMpwFn1Sum,
              priorFn2: priorMpwFn2Sum,
              prior: priorMpwSum
            },
            anm: {
              fn1: anmFn1,
              fn2: anmFn2,
              monthly: anmHomeVisits,
              progFn1: progAnmFn1,
              progFn2: progAnmFn2,
              progressive: progAnmHomeVisits,
              priorFn1: priorAnmFn1Sum,
              priorFn2: priorAnmFn2Sum,
              prior: priorAnmSum
            },
            fieldSmears,
            opdSmears,
            totalSmears,
            smearFeverCoverage,
            treatmentCoverage,
            opdVillagewise: opdSummary,
            dengueSummary,
            templateData: {
              phcName: 'भादा',
              month: monthObj.name,
              newOpdM: newOpd,
              newOpdP: progNewOpd,
              feverM: feverCases,
              feverP: progFeverCases,
              smearsM: bloodSmears,
              smearsP: progBloodSmears,
              treatedM: treatedCases,
              treatedP: progTreatedCases,
              cqM: chloroquineSpent,
              cqP: progChloroquineSpent,
              mpwFn1,
              mpwFn2,
              mpwTot: mpwHomeVisits,
              progMpwFn1,
              progMpwFn2,
              progMpwTot: progMpwHomeVisits,
              anmFn1,
              anmFn2,
              anmTot: anmHomeVisits,
              progAnmFn1,
              progAnmFn2,
              progAnmTot: progAnmHomeVisits
            }
          }
        };
        break;
      }

      case 'getMonthListForWebApp': {
        const mNames = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
        const dev = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
        const toDev = v => String(v).replace(/[0-9]/g, d => dev[parseInt(d, 10)] || d);
        const maxYr = Math.max(2027, new Date().getFullYear());
        const list = [];
        for (let y = 2026; y <= maxYr; y++) {
          const yd = toDev(y);
          mNames.forEach(mn => list.push(`${mn} ${yd}`));
        }
        monthMaster.forEach(m => { if (m && m.name && !list.includes(m.name)) list.push(m.name); });
        result = list;
        break;
      }

      case 'getDriveDownloads': {
        const [targetFolderId] = args;
        const key = targetFolderId || 'root';
        const folderData = downloadsData[key] || { folders: [], files: [] };
        result = {
          success: true,
          folders: folderData.folders,
          files: folderData.files
        };
        break;
      }

      case 'getDrivePhotos': {
        const [targetFolderId] = args;
        const key = targetFolderId || 'root';
        const photoData = photosData[key] || { folders: [], files: [] };
        result = {
          success: true,
          folders: photoData.folders,
          files: photoData.files
        };
        break;
      }

      case 'getImportantLinks': {
        result = { success: true, data: importantLinks };
        break;
      }

      case 'getGithubInfo': {
        const repoUrl = googleSheetConfig.githubRepoUrl || "https://github.com/phcbhada/nvbdcp-malaria-management-system";
        result = {
          success: true,
          repoUrl: repoUrl,
          cloneUrl: repoUrl.endsWith('.git') ? repoUrl : `${repoUrl}.git`,
          issuesUrl: `${repoUrl.replace(/\/$/, '')}/issues`,
          pullsUrl: `${repoUrl.replace(/\/$/, '')}/pulls`,
          releasesUrl: `${repoUrl.replace(/\/$/, '')}/releases`,
          readmeUrl: `${repoUrl.replace(/\/$/, '')}#readme`
        };
        break;
      }

      case 'saveGithubConfig': {
        const [repoUrl] = args;
        if (repoUrl && typeof repoUrl === 'string' && repoUrl.trim().length > 0) {
          googleSheetConfig.githubRepoUrl = repoUrl.trim();
          const ghLink = importantLinks.find(l => l.isGithub || l.name.includes("GitHub"));
          if (ghLink) ghLink.url = googleSheetConfig.githubRepoUrl;
          await saveAppConfigToSupabase('googleSheetConfig', googleSheetConfig);
          result = {
            success: true,
            message: 'GitHub रिपॉझिटरी URL यशस्वीरित्या अद्ययावत केले!',
            repoUrl: googleSheetConfig.githubRepoUrl
          };
        } else {
          result = { success: false, message: 'कृपया वैध GitHub रिपॉझिटरी लिंक टाका.' };
        }
        break;
      }

      case 'clearAllTransactionData': {
        await clearAllTransactionDataFromSupabase();
        result = clearAllTransactionData();
        break;
      }

      case 'getDengueEntries': {
        const [filterDate, filterVillage] = args;
        result = { success: true, entries: getDengueEntries(filterDate, filterVillage) };
        break;
      }

      case 'saveDengueEntry': {
        const [entryData] = args;
        result = saveDengueEntry(entryData);
        if (result.success) {
          const rec = result.record || entryData;
          const sbRes = await syncDengueEntryToSupabase(rec);
          if (sbRes.success) {
            result.message = `रुग्ण ${rec.patientName} ची नोंद Supabase डेटाबेसमध्ये थेट यशस्वीरित्या जतन झाली 🟢`;
          } else {
            result.success = false;
            result.message = `डेटा Supabase मध्ये जतन करणे शक्य झाले नाही (${sbRes.error || 'Connection Error'}).`;
          }
        }
        break;
      }

      case 'updateDengueLabReport': {
        const [reportData] = args;
        result = updateDengueLabReport(reportData);
        if (result.success) {
          const rec = result.record;
          const sbRes = await syncDengueEntryToSupabase(rec);
          if (sbRes.success) {
            result.message = `रुग्ण ${rec.patientName} चा प्रयोगशाळा अहवाल Supabase डेटाबेसमध्ये थेट जतन झाला 🟢`;
          } else {
            result.success = false;
            result.message = `अहवाल Supabase मध्ये अपडेट झाला नाही (${sbRes.error || 'Connection Error'}).`;
          }
        }
        break;
      }

      case 'saveDengueBatchLabReport': {
        const [batchData] = args;
        result = saveDengueBatchLabReport(batchData);
        if (result.success && Array.isArray(dengueChikungunyaEntries) && dengueChikungunyaEntries.length > 0) {
          await syncBatchDengueEntriesToSupabase(dengueChikungunyaEntries);
        }
        break;
      }

      case 'importDengueOldDataCsv': {
        const [csvText, replace] = args;
        result = importDengueOldDataCsv(csvText, replace);
        if (result.success && Array.isArray(result.entries) && result.entries.length > 0) {
          if (replace) {
            await clearAllDengueEntriesFromSupabase();
          }
          await syncBatchDengueEntriesToSupabase(result.entries);
          result.message = `एकूण ${result.entries.length} डेंगी व चिकनगुनिया जुन्या रुग्णांच्या नोंदी Supabase मध्ये यशस्वीरित्या आयात व जतन झाल्या! 💾`;
        }
        break;
      }

      case 'clearDengueEntries': {
        clearDengueEntries();
        await clearAllDengueEntriesFromSupabase();
        result = {
          success: true,
          message: 'सर्व डेंगी व चिकनगुनिया चाचणी नोंदी Supabase मधून सुरक्षित हटवण्यात आल्या.'
        };
        break;
      }

      case 'deleteDengueEntry': {
        const [id] = args;
        await deleteDengueEntryFromSupabase(id);
        const memRes = deleteDengueEntry(id);
        result = {
          success: true,
          message: memRes.message || 'नोंद Supabase मधून यशस्वीरित्या हटवली.'
        };
        break;
      }

      case 'deleteBatchDengueEntries': {
        const [idsArray] = args;
        const ids = Array.isArray(idsArray) ? idsArray : (idsArray ? [idsArray] : []);
        const sbDelRes = await deleteBatchDengueEntriesFromSupabase(ids);
        const memRes = deleteBatchDengueEntries(ids);
        const finalCount = Math.max(memRes.count || 0, sbDelRes.count || 0, ids.length);
        result = {
          success: true,
          count: finalCount,
          message: `निवडलेल्या एकूण ${finalCount} डेंगी/चिकनगुनिया नोंदी Supabase मधून कायमस्वरूपी हटवण्यात आल्या 🗑️`
        };
        break;
      }

      case 'generateGmcForwardingLetter': {
        const [dateStr, outwardNo] = args;
        result = generateGmcForwardingLetter(dateStr, outwardNo);
        break;
      }

      case 'generateNivCaseHistorySheets': {
        const [patientIdsOrDate] = args;
        result = generateNivCaseHistorySheets(patientIdsOrDate);
        break;
      }

      case 'generateDailyMalariaReportWebApp': {
        const [dateStr] = args;
        result = generateDailyMalariaReportWebApp(dateStr);
        break;
      }

      case 'generateMonthlyReportWebApp': {
        const [month] = args;
        result = generateMonthlyReportWebApp(month);
        break;
      }

      case 'generateEmployeeRegisterWebApp': {
        const [upkendra, employee, selectedYear] = args;
        result = generateEmployeeRegisterWebApp(upkendra, employee, selectedYear);
        break;
      }

      case 'getDefaulterListForMonth': {
        const [month] = args;
        result = getDefaulterListForMonth(month);
        break;
      }

      case 'generateEmployeeNoticesWebApp': {
        const [month, selectedEmpNames] = args;
        result = generateEmployeeNoticesWebApp(month, selectedEmpNames);
        break;
      }

      case 'generateLowPerformanceReportWebApp': {
        const [month] = args;
        result = generateLowPerformanceReportWebApp(month);
        break;
      }

      case 'generateEmployeeVillageMonthlyReportWebApp': {
        const [month, upkendra, employee, staffType] = args;
        result = generateEmployeeVillageMonthlyReportWebApp(month, upkendra, employee, staffType);
        break;
      }

            case 'getVillageDatewiseBloodSampleData': {
        const [month, upkendra] = args;
        result = getVillageDatewiseBloodSampleData(month, upkendra);
        break;
      }
      case 'generateVillageDatewiseBloodSampleReportWebApp': {
        const [month, upkendra] = args;
        result = generateVillageDatewiseBloodSampleReportWebApp(month, upkendra);
        break;
      }
      case 'getOutcomeIndicatorData': {
        const [yearParam, customPopulation] = args;
        result = getOutcomeIndicatorData(yearParam, customPopulation);
        break;
      }
      case 'generateOutcomeIndicatorReportWebApp': {
        const [yearParam, customPopulation] = args;
        result = generateOutcomeIndicatorReportWebApp(yearParam, customPopulation);
        break;
      }
      case 'getEmployeeVillageMonthlyData': {
        const [month, upkendra, employee, staffType] = args;
        result = getEmployeeVillageMonthlyData(month, upkendra, employee, staffType);
        break;
      }

      case 'getMonthIndicators': {
        const [monthName] = args;
        const _indNow = new Date();
        const _indIso = `${_indNow.getFullYear()}-${_indNow.getMonth() + 1}`;
        const resolved = resolveMonthEntry(monthName) || resolveMonthEntry(_indIso) || resolveMonthEntry(monthMaster[0]?.name);
        const monthObj = (resolved && resolved.monthObj) || monthMaster[0];
        const priorMonths = (resolved && resolved.priorMonths) || [];

        // Calculate dynamic OPD Blood Smears directly from villagewise entries
        const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);

        // Auto-populate & auto-save Blood Smears from OPD section (त्या महिन्यात बाह्यरुग्ण विभाग रक्त नमुने auto save व्हावे)
        if (opdSummary.monthlyTotal > 0 && (!monthObj.bloodSmears || monthObj.bloodSmears === 0 || !monthObj.bloodSmearsManual)) {
          monthObj.bloodSmears = opdSummary.monthlyTotal;
        }

        // 🩸 घेतलेले रक्त नमुणे (Blood Smears) = 🌡️ तापाचे रुग्ण (Fever Cases) = 💊 उपचारीत रुग्ण (Treated Cases)
        const bloodSmears = parseInt(monthObj.bloodSmears) || (opdSummary.monthlyTotal > 0 ? opdSummary.monthlyTotal : 0);
        monthObj.bloodSmears = bloodSmears;
        monthObj.feverCases = bloodSmears;
        monthObj.treatedCases = bloodSmears;

        recalculateAllMonthProgressives();
        saveDbToDisk();

        const priorOpdSum = monthObj.priorOpdSum != null
          ? monthObj.priorOpdSum
          : priorMonths.reduce((s, m) => s + (Math.max(0, parseInt(m.newOpd != null ? m.newOpd : (m.opd || 0)) || 0)), 0);
        const priorSmearsSum = monthObj.priorSmearsSum != null ? monthObj.priorSmearsSum : priorMonths.reduce((s, m) => s + (parseInt(m.bloodSmears) || 0), 0);
        const priorFeverSum = priorSmearsSum;
        const priorTreatedSum = priorSmearsSum;
        const priorCqSum = monthObj.priorCqSum != null ? monthObj.priorCqSum : priorMonths.reduce((s, m) => s + (parseInt(m.chloroquineSpent) || 0), 0);

        const newOpd = Math.max(0, parseInt(monthObj.newOpd != null ? monthObj.newOpd : (monthObj.opd || 0)) || 0);
        const progNewOpd = priorOpdSum + newOpd;

        const progBloodSmears = monthObj.progBloodSmears != null ? parseInt(monthObj.progBloodSmears) : (priorSmearsSum + bloodSmears);
        const feverCases = bloodSmears;
        const progFeverCases = progBloodSmears;
        const treatedCases = bloodSmears;
        const progTreatedCases = progBloodSmears;

        const chloroquineSpent = parseInt(monthObj.chloroquineSpent) || 0;
        const progChloroquineSpent = monthObj.progChloroquineSpent != null ? parseInt(monthObj.progChloroquineSpent) : (priorCqSum + chloroquineSpent);

        const mpwFn1 = parseInt(monthObj.mpwFn1) || 0;
        const mpwFn2 = parseInt(monthObj.mpwFn2) || 0;
        const mpwHomeVisits = parseInt(monthObj.mpwHomeVisits) || (mpwFn1 + mpwFn2);
        const progMpwFn1 = (monthObj.priorMpwFn1Sum || 0) + mpwFn1;
        const progMpwFn2 = (monthObj.priorMpwFn2Sum || 0) + mpwFn2;
        const progMpwHomeVisits = (monthObj.priorMpwSum || 0) + mpwHomeVisits;

        const anmFn1 = parseInt(monthObj.anmFn1) || 0;
        const anmFn2 = parseInt(monthObj.anmFn2) || 0;
        const anmHomeVisits = parseInt(monthObj.anmHomeVisits) || (anmFn1 + anmFn2);
        const progAnmFn1 = (monthObj.priorAnmFn1Sum || 0) + anmFn1;
        const progAnmFn2 = (monthObj.priorAnmFn2Sum || 0) + anmFn2;
        const progAnmHomeVisits = (monthObj.priorAnmSum || 0) + anmHomeVisits;

        result = {
          success: true,
          data: {
            name: monthObj.name,
            newOpd,
            progNewOpd,
            feverCases,
            progFeverCases,
            bloodSmears,
            progBloodSmears,
            treatedCases,
            progTreatedCases,
            chloroquineSpent,
            progChloroquineSpent,
            mpwFn1,
            mpwFn2,
            mpwHomeVisits,
            progMpwFn1,
            progMpwFn2,
            progMpwHomeVisits,
            anmFn1,
            anmFn2,
            anmHomeVisits,
            progAnmFn1,
            progAnmFn2,
            progAnmHomeVisits,
            priorOpdSum,
            priorFeverSum,
            priorSmearsSum,
            priorTreatedSum,
            priorCqSum,
            priorMpwFn1Sum: monthObj.priorMpwFn1Sum || 0,
            priorMpwFn2Sum: monthObj.priorMpwFn2Sum || 0,
            priorMpwSum: monthObj.priorMpwSum || 0,
            priorAnmFn1Sum: monthObj.priorAnmFn1Sum || 0,
            priorAnmFn2Sum: monthObj.priorAnmFn2Sum || 0,
            priorAnmSum: monthObj.priorAnmSum || 0,
            opdVillagewise: {
              monthlyTotal: opdSummary.monthlyTotal,
              ytdTotal: opdSummary.ytdTotal,
              monthlyMale: opdSummary.monthlyMale,
              monthlyFemale: opdSummary.monthlyFemale,
              priorTotal: opdSummary.priorTotal,
              villages: opdSummary.villages
            }
          }
        };
        break;
      }

      case 'saveMonthlyIndicators':
      case 'saveMonthIndicators': {
        const [indicatorData] = args;
        if (!indicatorData || !indicatorData.monthName) {
          return res.status(400).json({ error: 'महिन्याचे नाव आवश्यक आहे (Month name is required).' });
        }
        const clean = s => String(s || '').trim();
        let monthObj = monthMaster.find(m => clean(m.name) === clean(indicatorData.monthName));
        if (!monthObj) {
          const resolved = resolveMonthEntry(indicatorData.monthName);
          if (!resolved || !resolved.monthObj) {
            return res.status(404).json({ error: `महिना '${indicatorData.monthName}' सापडला नाही.` });
          }
          monthObj = resolved.monthObj;
          if (resolved.isSynthetic) {
            delete monthObj.isSynthetic;
            monthMaster.push(monthObj);
          }
        }

        const opdIn = indicatorData.newOpd !== undefined ? indicatorData.newOpd : indicatorData.opd;
        if (opdIn !== undefined) {
          const opdVal = Math.max(0, parseInt(opdIn) || 0);
          monthObj.newOpd = opdVal;
          monthObj.opd = opdVal;
        }

        // Auto-resolve Blood Smears: from input or from OPD villagewise summary
        const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);
        let bsVal = indicatorData.bloodSmears !== undefined ? parseInt(indicatorData.bloodSmears) : null;
        if (bsVal === null || (bsVal === 0 && opdSummary.monthlyTotal > 0)) {
          bsVal = opdSummary.monthlyTotal;
        }
        monthObj.bloodSmears = bsVal != null ? bsVal : 0;
        monthObj.bloodSmearsManual = (indicatorData.bloodSmears !== undefined);

        // 🩸 घेतलेले रक्त नमुणे (Blood Smears) = 🌡️ तापाचे रुग्ण (Fever Cases) = 💊 उपचारीत रुग्ण (Treated Cases)
        monthObj.feverCases = monthObj.bloodSmears;
        monthObj.treatedCases = monthObj.bloodSmears;

        const cqIn = indicatorData.chloroquineSpent !== undefined ? indicatorData.chloroquineSpent : indicatorData.chloroquine;
        if (cqIn !== undefined) monthObj.chloroquineSpent = parseInt(cqIn) || 0;

        // MPW & ANM गृहभेटी पहिला व दुसरा पंधरवडा
        if (indicatorData.mpwFn1 !== undefined) monthObj.mpwFn1 = parseInt(indicatorData.mpwFn1) || 0;
        if (indicatorData.mpwFn2 !== undefined) monthObj.mpwFn2 = parseInt(indicatorData.mpwFn2) || 0;
        if (indicatorData.mpwHomeVisits !== undefined) {
          monthObj.mpwHomeVisits = parseInt(indicatorData.mpwHomeVisits) || ((monthObj.mpwFn1 || 0) + (monthObj.mpwFn2 || 0));
        } else {
          monthObj.mpwHomeVisits = (monthObj.mpwFn1 || 0) + (monthObj.mpwFn2 || 0);
        }

        if (indicatorData.anmFn1 !== undefined) monthObj.anmFn1 = parseInt(indicatorData.anmFn1) || 0;
        if (indicatorData.anmFn2 !== undefined) monthObj.anmFn2 = parseInt(indicatorData.anmFn2) || 0;
        if (indicatorData.anmHomeVisits !== undefined) {
          monthObj.anmHomeVisits = parseInt(indicatorData.anmHomeVisits) || ((monthObj.anmFn1 || 0) + (monthObj.anmFn2 || 0));
        } else {
          monthObj.anmHomeVisits = (monthObj.anmFn1 || 0) + (monthObj.anmFn2 || 0);
        }

        // Automatically recalculate and lock progressive values for all months
        recalculateAllMonthProgressives();
        saveDbToDisk();

        // Direct Supabase Sync: Sync all 12 months with recalculated progressives
        await syncBatchMonthMasterToSupabase(monthMaster);

        result = {
          success: true,
          message: `माहे ${monthObj.name} चे मासिक अहवाल निर्देशांक Supabase डेटाबेसमध्ये यशस्वीरित्या जतन झाले!`,
          data: {
            name: monthObj.name,
            newOpd: monthObj.newOpd,
            progNewOpd: monthObj.progNewOpd,
            feverCases: monthObj.feverCases,
            progFeverCases: monthObj.progFeverCases,
            bloodSmears: monthObj.bloodSmears,
            progBloodSmears: monthObj.progBloodSmears,
            treatedCases: monthObj.treatedCases,
            progTreatedCases: monthObj.progTreatedCases,
            chloroquineSpent: monthObj.chloroquineSpent,
            progChloroquineSpent: monthObj.progChloroquineSpent,
            mpwFn1: monthObj.mpwFn1,
            mpwFn2: monthObj.mpwFn2,
            mpwHomeVisits: monthObj.mpwHomeVisits,
            progMpwFn1: monthObj.progMpwFn1,
            progMpwFn2: monthObj.progMpwFn2,
            progMpwHomeVisits: monthObj.progMpwHomeVisits,
            anmFn1: monthObj.anmFn1,
            anmFn2: monthObj.anmFn2,
            anmHomeVisits: monthObj.anmHomeVisits,
            progAnmFn1: monthObj.progAnmFn1,
            progAnmFn2: monthObj.progAnmFn2,
            progAnmHomeVisits: monthObj.progAnmHomeVisits
          }
        };
        break;
      }

      // ================= REPORT DATA VALIDATION & AUTO-ALIGN RPC =================
      case 'validateMonthlyReport': {
        const [monthName] = args;
        if (!monthName) {
          return res.status(400).json({ error: 'महिना निवडा.' });
        }
        const resolved = resolveMonthEntry(monthName);
        if (!resolved) {
          return res.status(404).json({ error: `महिना '${monthName}' सापडला नाही.` });
        }
        const { monthObj, priorMonths, isSynthetic } = resolved;

        const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);

        const bloodSmears = parseInt(monthObj.bloodSmears) || 0;
        const feverCases = parseInt(monthObj.feverCases) || 0;
        const treatedCases = parseInt(monthObj.treatedCases) || 0;
        const newOpd = parseInt(monthObj.newOpd) || 0;
        const cq = parseInt(monthObj.chloroquineSpent) || 0;

        const priorSmears = priorMonths.reduce((s, m) => s + (parseInt(m.bloodSmears) || 0), 0);
        const progBloodSmears = parseInt(monthObj.progBloodSmears) || (priorSmears + bloodSmears);

        const priorOpd = priorMonths.reduce((s, m) => s + (parseInt(m.newOpd) || 0), 0);
        const progNewOpd = parseInt(monthObj.progNewOpd) || (priorOpd + newOpd);

        const rule1Equal = isSynthetic ? true : (bloodSmears === feverCases && bloodSmears === treatedCases);
        const rule2OpdMatch = isSynthetic ? true : (bloodSmears === opdSummary.monthlyTotal);
        const rule3ProgMatch = isSynthetic ? true : (progBloodSmears === (priorSmears + bloodSmears));

        const isValid = rule1Equal && rule2OpdMatch && rule3ProgMatch;

        result = {
          success: true,
          monthName: monthObj.name,
          isSynthetic,
          isValid,
          rule1: {
            name: 'तपशील ३ समानता (रक्त नमुने = तापाचे रुग्ण = उपचारीत रुग्ण)',
            passed: rule1Equal,
            bloodSmears: isSynthetic ? opdSummary.monthlyTotal : bloodSmears,
            feverCases: isSynthetic ? opdSummary.monthlyTotal : feverCases,
            treatedCases: isSynthetic ? opdSummary.monthlyTotal : treatedCases
          },
          rule2: {
            name: 'गावनिहाय OPD रक्त नमुने जुळणी (Village-wise OPD = Monthly Smears)',
            passed: rule2OpdMatch,
            monthlySmears: isSynthetic ? opdSummary.monthlyTotal : bloodSmears,
            opdTotal: opdSummary.monthlyTotal,
            opdVillages: opdSummary.villages
          },
          rule3: {
            name: 'प्रगत संख्या स्वयं-गणना (Progressive YTD = Prior + Current)',
            passed: rule3ProgMatch,
            priorSmears: isSynthetic ? Math.max(0, opdSummary.ytdTotal - opdSummary.monthlyTotal) : priorSmears,
            currentSmears: isSynthetic ? opdSummary.monthlyTotal : bloodSmears,
            expectedProg: isSynthetic ? opdSummary.ytdTotal : (priorSmears + bloodSmears),
            actualProg: isSynthetic ? opdSummary.ytdTotal : progBloodSmears
          },
          indicators: {
            newOpd,
            progNewOpd,
            bloodSmears: isSynthetic ? opdSummary.monthlyTotal : bloodSmears,
            feverCases: isSynthetic ? opdSummary.monthlyTotal : feverCases,
            treatedCases: isSynthetic ? opdSummary.monthlyTotal : treatedCases,
            chloroquineSpent: cq
          }
        };
        break;
      }

      case 'autoAlignMonthlyReport': {
        const [monthName] = args;
        if (!monthName) {
          return res.status(400).json({ error: 'महिना निवडा.' });
        }
        const resolved = resolveMonthEntry(monthName);
        if (!resolved) {
          return res.status(404).json({ error: `महिना '${monthName}' सापडला नाही.` });
        }
        if (resolved.isSynthetic) {
          const opdSummary = getOpdBsVillagewiseSummary(resolved.monthObj.name);
          result = {
            success: true,
            message: `ℹ️ माहे ${resolved.monthObj.name} चा मासिक अहवाल उपलब्ध रक्त नमुना नोंदींवरून थेट तयार होतो; स्वतंत्र दुरुस्तीची आवश्यकता नाही.`,
            alignedValue: opdSummary.monthlyTotal
          };
          break;
        }
        const monthObj = resolved.monthObj;

        const opdSummary = getOpdBsVillagewiseSummary(monthObj.name);
        const correctSmears = opdSummary.monthlyTotal;

        monthObj.bloodSmears = correctSmears;
        monthObj.feverCases = correctSmears;
        monthObj.treatedCases = correctSmears;

        recalculateAllMonthProgressives();
        saveDbToDisk();

        result = {
          success: true,
          message: `✅ माहे ${monthObj.name} साठी रक्त नमुने, तापाचे रुग्ण व उपचारीत रुग्ण (${correctSmears}) तंतोतंत सिंक झाले व प्रगत आकडे दुरुस्त झाले!`,
          alignedValue: correctSmears
        };
        break;
      }

      // ================= MASTER DATA & TRANSFER FACILITY RPC =================
      case 'transferAllDataToFirestore':
      case 'syncDataToFirestore':
      case 'transferAllToFirestore':
      case 'transferAllDataToSupabase':
      case 'syncDataToSupabase': {
        const transferRes = await transferAllDataToSupabase({
          bsDataEntry,
          subcenterMaster,
          employeeMaster,
          villagesMaster,
          villageDetails,
          dengueChikungunyaEntries,
          monthMaster,
          transferHistory,
          googleSheetConfig,
          waterSources: nwbdcpWaterSources,
          sampleDispatches: nwbdcpSampleDispatches,
          retests: nwbdcpRetests,
          auditLogs: nwbdcpAuditLogs
        });
        result = transferRes;
        break;
      }

      case 'getSubcenterMaster': {
        result = subcenterMaster;
        break;
      }

      case 'saveSubcenter': {
        const [scData] = args;
        result = saveSubcenter(scData);
        if (result.success && result.subcenter) {
          await syncSubcenterMasterToSupabase(result.subcenter);
        }
        break;
      }

      case 'deleteSubcenter': {
        const [scId] = args;
        result = deleteSubcenter(scId);
        if (result.success) {
          await deleteSubcenterFromSupabase(scId);
        }
        break;
      }

      case 'getVillagesMaster': {
        result = villagesMaster;
        break;
      }

      case 'saveVillage': {
        const [vilData] = args;
        result = saveVillage(vilData);
        if (result.success && result.village) {
          await syncVillagesMasterToSupabase(result.village);
        }
        break;
      }

      case 'deleteVillage': {
        const [vilId] = args;
        result = deleteVillage(vilId);
        if (result.success) {
          await deleteVillageFromSupabase(vilId);
        }
        break;
      }

      case 'getEmployeeMaster': {
        result = employeeMaster;
        break;
      }

      case 'saveEmployee': {
        const [empData] = args;
        result = saveEmployee(empData);
        if (result.success && result.employee) {
          syncMasterData();
          await syncEmployeeMasterToSupabase(result.employee);
          if (result.joiningRecord) {
            await syncTransferHistoryToSupabase(result.joiningRecord);
          } else if (result.removeJoiningId) {
            await deleteTransferHistoryFromSupabase(result.removeJoiningId);
          }
        }
        break;
      }

      case 'deleteEmployee': {
        const [empId] = args;
        result = deleteEmployee(empId);
        if (result.success) {
          await deleteEmployeeFromSupabase(empId);
        }
        break;
      }

      case 'transferEmployee': {
        result = transferEmployee(...args);
        if (result.success) {
          if (result.employee) await syncEmployeeMasterToSupabase(result.employee);
          if (Array.isArray(result.affectedVillages)) {
            for (const vil of result.affectedVillages) {
              await syncVillagesMasterToSupabase(vil);
            }
          }
          const trRecord = result.transferRecord || result.transferLog;
          if (trRecord) await syncTransferHistoryToSupabase(trRecord);
        }
        break;
      }

      case 'updateEmployeeVillages': {
        const [empId, villageList] = args;
        result = updateEmployeeVillages(empId, villageList);
        if (result.success && result.employee) {
          await syncEmployeeMasterToSupabase(result.employee);
        }
        break;
      }

      case 'getTransferHistory': {
        result = transferHistory;
        break;
      }

      case 'importMasterDataCsv':
      case 'importMasterDataFromCsv': {
        const [csvText] = args;
        result = importMasterDataFromCsv(csvText);
        if (result?.success) {
          const sbRes = await transferAllDataToSupabase({ subcenterMaster, villagesMaster, employeeMaster });
          if (!sbRes?.success) {
            result = { success: false, message: 'डेटा Supabase मध्ये जतन करता आला नाही: ' + (sbRes?.error || 'Supabase Error') };
          }
        }
        break;
      }

      case 'importBsDataEntryCsv':
      case 'uploadBsDataCsv': {
        const [csvText, replace] = args;
        const parsed = importBsDataEntryCsv(csvText, !!replace);
        if (parsed?.success) {
          if (replace) {
            const clearRes = await clearAllTransactionDataFromSupabase();
            if (clearRes && clearRes.success === false) {
              result = { success: false, message: 'जुना डेटा Supabase मधून काढता आला नाही: ' + (clearRes.error || 'Supabase Error') };
              break;
            }
          }
          const sbRes = await syncBatchBsAndVillageDetailsToSupabase(bsDataEntry, []);
          result = sbRes?.success
            ? parsed
            : { success: false, message: 'रक्त नमुने Supabase मध्ये जतन करता आले नाहीत: ' + (sbRes?.error || 'Supabase Error') };
        } else {
          result = parsed;
        }
        break;
      }

      case 'importVillageDetailsCsv':
      case 'uploadVillageDetailsCsv': {
        const [csvText, replace] = args;
        const parsed = importVillageDetailsCsv(csvText, !!replace);
        if (parsed?.success) {
          const sbRes = await syncBatchBsAndVillageDetailsToSupabase([], villageDetails);
          result = sbRes?.success
            ? parsed
            : { success: false, message: 'गावनिहाय तपशील Supabase मध्ये जतन करता आले नाहीत: ' + (sbRes?.error || 'Supabase Error') };
        } else {
          result = parsed;
        }
        break;
      }

      case 'importMonthMasterCsv':
      case 'uploadMonthMasterCsv': {
        const [csvText] = args;
        const parsed = importMonthMasterCsv(csvText);
        if (parsed?.success) {
          const sbRes = await syncBatchMonthMasterToSupabase(monthMaster);
          result = sbRes?.success
            ? parsed
            : { success: false, message: 'मासिक निर्देशांक Supabase मध्ये जतन करता आले नाहीत: ' + (sbRes?.error || 'Supabase Error') };
        } else {
          result = parsed;
        }
        break;
      }

      case 'seedInitialData':
      case 'resetToDefaultData': {
        await clearAllTransactionDataFromSupabase();
        clearAllTransactionData();
        result = {
          success: true,
          message: "सर्व तात्पुरता/नमुना डेटा Supabase मधून यशस्वीरित्या काढून टाकण्यात आला."
        };
        break;
      }

      case 'getEmployeeVillageDistributionSummary': {
        result = getEmployeeVillageDistributionSummary();
        break;
      }

      default:
        return res.status(400).json({ error: `अज्ञात मेथड (Unknown method): ${method}` });
    }

    res.json({ result });
  } catch (err) {
    console.error(`Error in RPC method:`, err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
});

// =========================================================================
// NWBDCP WATER QUALITY MANAGEMENT MODULE ENDPOINTS
// =========================================================================

// Ensure all NWBDCP routes require Supabase and stay hydrated from Supabase
app.use('/api/nwbdcp', async (req, res, next) => {
  if (!isSupabaseConfigured()) {
    return res.status(503).json(supabaseNotConfiguredResponse());
  }
  if (req.method === 'GET' && !req.path.startsWith('/report-file/')) {
    const syncCheck = await syncAllDataFromSupabase(false);
    if (!syncCheck.success) {
      return res.status(503).json(syncCheck);
    }
  }
  next();
});

// Isolated NWBDCP Water Quality Survey (पाणी गुणवत्ता सर्वेक्षण - WQS) endpoints
registerWqsRoutes(app, {
  syncSingleRowToSupabase: async (type, row) => {
    if (type === 'waterSources' && row) {
      const sbRes = await syncWaterSourceToSupabase(row);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog).catch(() => {});
      return sbRes;
    }
    return { success: true };
  }
});

// 1. Read-Only NVBDCP Master Data Reference
app.get('/api/nwbdcp/master-data', (req, res) => {
  try {
    const data = getNwbdcpReferenceMasterData();
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Water Sources Register Endpoints
app.get('/api/nwbdcp/water-sources', async (req, res) => {
  try {
    if (nwbdcpWaterSources.length === 0 && isSupabaseConfigured()) {
      await syncAllDataFromSupabase();
    }
    const sources = getWaterSources(req.query);
    res.json({ success: true, sources });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/water-source', async (req, res) => {
  try {
    const result = saveWaterSource(req.body, req.body.user || "Web User");
    if (result.success && result.source) {
      const sbRes = await syncWaterSourceToSupabase(result.source);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/water-sources/bulk-upload', async (req, res) => {
  try {
    const body = req.body || {};
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (rows.length === 0) {
      return res.status(400).json({ success: false, error: 'अपलोड करण्यासाठी किमान एक वैध जलस्त्रोत नोंद निवडा.' });
    }
    if (rows.length > 2000) {
      return res.status(400).json({ success: false, error: 'एका वेळी जास्तीत जास्त 2000 जलस्त्रोत नोंदी अपलोड करता येतात.' });
    }

    const result = bulkSaveWaterSources(
      rows,
      {
        updateDuplicates: Boolean(body.updateDuplicates),
        defaultSubcenter: body.defaultSubcenter || '',
        defaultVillage: body.defaultVillage || '',
        overrideSubcenterVillage: Boolean(body.overrideSubcenterVillage)
      },
      body.user || 'Web User'
    );

    if (result.success && Array.isArray(result.savedSources) && result.savedSources.length > 0 && isSupabaseConfigured()) {
      const sbRes = await syncWaterSourcesBatchToSupabase(result.savedSources);
      if (!sbRes.success) {
        return res.status(500).json({
          success: false,
          error: `Supabase सिंक त्रुटी: ${sbRes.error || 'डेटा सेव्ह होऊ शकला नाही.'}`
        });
      }
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/water-source/toggle-status', async (req, res) => {
  try {
    const result = toggleWaterSourceStatus(req.body.id, req.body.user || "Web User");
    if (result.success && result.source) {
      const sbRes = await syncWaterSourceToSupabase(result.source);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/nwbdcp/water-source/:id', async (req, res) => {
  try {
    const result = deleteWaterSource(req.params.id, req.query.user || "Web User");
    if (result.success) {
      const sbRes = await deleteWaterSourceFromSupabase(req.params.id);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Sample Dispatch Endpoints
app.post('/api/nwbdcp/sample-dispatch', async (req, res) => {
  try {
    const result = dispatchWaterSamples(req.body, req.body.user || "Web User");
    if (result.success && Array.isArray(result.samples) && result.samples.length > 0) {
      const sbRes = await syncSampleDispatchesToSupabase(result.samples);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/nwbdcp/dispatched-samples', (req, res) => {
  try {
    const samples = getDispatchedSamples(req.query);
    res.json({ success: true, samples });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Lab Results Update Endpoints (Files stored in Google Drive, metadata in Supabase nwbdcp_files)
const ALLOWED_REPORT_MIME = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
};

app.post(['/api/nwbdcp/upload-report-copy', '/api/drive/upload-report-copy'], async (req, res) => {
  try {
    const { sampleId, fileData, fileName, module = 'NWBDCP', replacementReason = '', appsScriptUrl = '' } = req.body || {};
    const accessToken = extractBearerToken(req);
    const serverAppsScriptUrl = getAppsScriptDriveUrl();
    const clientAppsScriptUrl = isValidAppsScriptUrl(appsScriptUrl) ? String(appsScriptUrl).trim() : '';
    const effectiveAppsScriptUrl = clientAppsScriptUrl || serverAppsScriptUrl;

    if (!effectiveAppsScriptUrl && !accessToken) {
      return res.status(401).json({
        success: false,
        code: 'GOOGLE_AUTH_REQUIRED',
        requiredDriveEmail: REQUIRED_DRIVE_EMAIL,
        error: `⚠️ फाईल Google Drive (${REQUIRED_DRIVE_EMAIL}) वर अपलोड करण्यासाठी आधी "Auto-Upload सेटअप" (Sign-In शिवाय) किंवा "Sign in with Google" पूर्ण करा.`
      });
    }

    if (!fileData || !fileName) {
      return res.status(400).json({ success: false, error: '⚠️ कृपया अहवालाची प्रत (फाईल) निवडा.' });
    }

    const extMatch = String(fileName).match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';
    if (!ALLOWED_REPORT_MIME[ext]) {
      return res.status(400).json({
        success: false,
        error: `⚠️ अवैध फाईल प्रकार (.${ext}). फक्त PDF, JPG, JPEG, PNG किंवा WEBP फाईल निवडा.`
      });
    }

    const base64Clean = String(fileData).includes(';base64,')
      ? String(fileData).split(';base64,')[1]
      : String(fileData);
    const fileBuffer = Buffer.from(base64Clean, 'base64');
    const sigCheck = validateReportFileBuffer(fileBuffer, ext);
    if (!sigCheck.valid) {
      return res.status(400).json({ success: false, error: sigCheck.error });
    }

    const normalizedModule = String(module || 'NWBDCP').toUpperCase() === 'DENGUE' ? 'DENGUE' : 'NWBDCP';
    const uploaded = effectiveAppsScriptUrl
      ? await uploadFileViaAppsScript({
          appsScriptUrl: effectiveAppsScriptUrl,
          uploadToken: effectiveAppsScriptUrl === serverAppsScriptUrl ? getAppsScriptUploadToken() : '',
          sampleId,
          fileName,
          fileBuffer,
          ext,
          mimeType: ALLOWED_REPORT_MIME[ext],
          module: normalizedModule
        })
      : await uploadFileToGoogleDrive({
          accessToken,
          sampleId,
          fileName,
          fileBuffer,
          ext,
          mimeType: ALLOWED_REPORT_MIME[ext],
          module: normalizedModule
        });

    const reportCopy = await recordGoogleDriveFileInSupabase({
      sampleId,
      module: normalizedModule,
      driveFileId: uploaded.driveFileId,
      fileName: uploaded.fileName,
      webViewLink: uploaded.webViewLink,
      webContentLink: uploaded.webContentLink,
      mimeType: uploaded.mimeType,
      fileType: ext.toUpperCase(),
      fileSize: uploaded.fileSize,
      folderPath: uploaded.folderPath,
      uploadedAt: uploaded.uploadedAt,
      uploadedBy: uploaded.uploadedBy,
      replacementReason
    });

    return res.json({
      success: true,
      message: `✅ प्रयोगशाळा अहवालाची प्रत Google Drive (${uploaded.uploadedBy}) वर अपलोड होऊन लिंक Supabase मध्ये जतन झाली!`,
      reportCopy: {
        ...reportCopy,
        previewUrl: uploaded.previewUrl,
        folderPath: uploaded.folderPath
      }
    });
  } catch (err) {
    console.error('Error uploading report copy to Google Drive:', err.message);
    return res.status(err.statusCode || 500).json({
      success: false,
      code: err.code || 'UPLOAD_ERROR',
      requiredDriveEmail: REQUIRED_DRIVE_EMAIL,
      error: err.message || '⚠️ अहवालाची प्रत अपलोड करण्यात अडचण आली.'
    });
  }
});

// Redirect legacy report file links to Google Drive URL stored in Supabase nwbdcp_files
app.get('/api/nwbdcp/report-file/:objectId', async (req, res) => {
  try {
    const objectId = req.params.objectId;
    if (!objectId) {
      return res.status(400).send('Invalid object ID');
    }

    const meta = await getGoogleDriveFileMetaFromSupabase(objectId);
    if (!meta || !meta.google_drive_url) {
      return res.status(404).send('⚠️ Google Drive अहवाल फाईल सापडली नाही.');
    }

    return res.redirect(302, meta.google_drive_url);
  } catch (err) {
    console.error('Error resolving NWBDCP Google Drive report file:', err.message);
    return res.status(500).send('Error retrieving report file');
  }
});

app.post('/api/nwbdcp/update-lab-results', async (req, res) => {
  try {
    const result = updateLabResults(req.body, req.body.user || "Web User");
    if (result.success) {
      const ids = new Set(req.body.sampleIds || []);
      const updated = nwbdcpSampleDispatches.filter(d => ids.has(d.sampleId));
      const sbRes = await syncSampleDispatchesToSupabase(updated);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/replace-report-copy', async (req, res) => {
  try {
    const result = replaceNwbdcpReportCopy(req.body, req.body.user || "Web User");
    if (result.success && result.sample) {
      const sbRes = await syncSampleDispatchesToSupabase([result.sample]);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Re-Test Endpoints
app.post('/api/nwbdcp/retest-sample', async (req, res) => {
  try {
    const result = createRetestForSample(req.body, req.body.user || "Web User");
    if (result.success && result.retestRecord) {
      const sbRes = await syncRetestToSupabase(result.retestRecord);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const orig = nwbdcpSampleDispatches.find(d => d.sampleId === result.retestRecord.originalSampleId);
      if (orig) await syncSampleDispatchesToSupabase([orig]);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/update-retest-result', async (req, res) => {
  try {
    const result = updateRetestResult(req.body, req.body.user || "Web User");
    if (result.success && result.retest) {
      const sbRes = await syncRetestToSupabase(result.retest);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const orig = nwbdcpSampleDispatches.find(d => d.sampleId === result.retest.originalSampleId);
      if (orig) await syncSampleDispatchesToSupabase([orig]);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/nwbdcp/retests', (req, res) => {
  try {
    const retests = getRetestsList(req.query);
    res.json({ success: true, retests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6. Reports Endpoint
app.get('/api/nwbdcp/reports', (req, res) => {
  try {
    const reportData = generateNwbdcpReports(req.query.type || "SUMMARY", req.query);
    res.json({ success: true, ...reportData });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 6b. Consolidated Monthly & Progressive Report (Anujiv BIO + Rasaynik CHEM + Bleaching BP)
app.get('/api/nwbdcp/consolidated-monthly-report', (req, res) => {
  try {
    const report = generateNwbdcpConsolidatedMonthlyReport(req.query || {});
    res.json(report);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7. Historical Data Import Endpoint
app.post('/api/nwbdcp/import-historical-samples', async (req, res) => {
  try {
    const result = importHistoricalWaterSamples(req.body.samples || [], req.body.user || "Web User");
    if (result.success && Array.isArray(result.validRecords) && result.validRecords.length > 0) {
      const sbRes = await syncSampleDispatchesToSupabase(result.validRecords);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7b. Bleaching Powder Samples Dispatch & Result Endpoints (Isolated testType=BP)
app.post('/api/nwbdcp/bleaching-dispatch', async (req, res) => {
  try {
    const result = dispatchBleachingPowderSamples(req.body || {}, req.body?.user || 'Web User');
    if (result.success && Array.isArray(result.samples) && result.samples.length > 0) {
      const sbRes = await syncSampleDispatchesToSupabase(result.samples);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/nwbdcp/bleaching-result', async (req, res) => {
  try {
    const result = updateBleachingPowderResult(req.body || {}, req.body?.user || 'Web User');
    if (result.success && result.sample) {
      const sbRes = await syncSampleDispatchesToSupabase([result.sample]);
      if (!sbRes.success) return res.status(500).json(sbRes);
      const lastLog = nwbdcpAuditLogs[nwbdcpAuditLogs.length - 1];
      if (lastLog) await syncAuditLogToSupabase(lastLog);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 7c. Official 2-Page Individual Chemical Examination Report Print View (DPHL Latur / BIS 10500:2012)
app.get('/api/nwbdcp/chemical-report/:sampleId/print', (req, res) => {
  try {
    const sampleId = String(req.params.sampleId || '').trim();
    const record = nwbdcpSampleDispatches.find(d => d.sampleId === sampleId);
    if (!record) {
      return res.status(404).send('<h3>Chemical sample not found.</h3>');
    }
    const c = record.chemicalData && typeof record.chemicalData === 'object' ? record.chemicalData : {};
    const resStr = String(record.result || '');
    const inferredCategory = c.remarkCategory && ['A', 'B', 'C'].includes(String(c.remarkCategory).toUpperCase())
      ? String(c.remarkCategory).toUpperCase()
      : (resStr.includes('श्रेणी C') || resStr.includes('अयोग्य')
        ? 'C'
        : (resStr.includes('श्रेणी B') ? 'B' : 'A'));
    const sampleObj = {
      sample_id: record.sampleId,
      village: record.village || '',
      subcenter: record.subcenter || '',
      water_source_name: record.sourceName || '',
      collection_date: record.collectionDate || record.dispatchDate || ''
    };
    const examObj = {
      examination_id: `${record.sampleId}`
    };
    const reportPayload = {
      labName: c.labName || record.labName || 'District Public Health Laboratory, Latur',
      labPhone: c.labPhone || '220905',
      labEmail: c.labEmail || '',
      labRefNo: c.labRefNo || record.labRefNo || '',
      reportDate: c.reportDate || record.reportReceivedDate || '',
      dateOfReceipt: c.dateOfReceipt || record.dispatchDate || record.collectionDate || '',
      dateOfExamination: c.dateOfExamination || '',
      forwardedTo: c.forwardedTo || 'वैद्यकीय अधिकारी, प्राथमिक आरोग्य केंद्र भादा, ता. औसा, जि. लातूर',
      letterRefNo: c.letterRefNo || '',
      letterDate: c.letterDate || record.dispatchDate || '',
      feeRs: c.feeRs || '',
      receiptNoDate: c.receiptNoDate || '',
      signatoryTitle: c.signatoryTitle || 'Chief Bacteriologist, District Public Health Laboratory, LATUR-413531',
      sampleLabel: c.sampleLabel || `ग्राम- ${record.village || ''}${record.sourceName ? `, ${record.sourceName}` : ''}`,
      physicalAppearance: c.physicalAppearance || '',
      odour: c.odour || '',
      turbidity: c.turbidity,
      ph: c.ph,
      chlorides: c.chlorides,
      nitrates: c.nitrates,
      totalHardness: c.totalHardness,
      alkalinity: c.alkalinity,
      tds: c.tds,
      iron: c.iron,
      fluoride: c.fluoride,
      otherTests: c.otherTests || '',
      remarkCategory: inferredCategory,
      remarksText: c.remarksText || record.labRemarks || ''
    };
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(buildChemicalReportHtml(sampleObj, examObj, reportPayload));
  } catch (err) {
    res.status(500).send(`<h3>Error rendering report: ${String(err.message || err)}</h3>`);
  }
});

// 8. Export NWBDCP Water Sources (.xlsx / .csv)
app.get('/api/export/nwbdcp-water-sources.xlsx', (req, res) => {
  try {
    const sources = getWaterSources(req.query);
    const headers = ["आयडी (ID)", "उपकेंद्र (Subcenter)", "गाव (Village)", "जलस्त्रोताचे नाव (Source Name)", "स्त्रोत प्रकार (Source Type)", "मालकी (Ownership)", "स्थिती (Status)", "पत्ता/ठिकाण (Location)"];
    const rows = sources.map(s => [
      s.id || '', s.subcenter || '', s.village || '', s.sourceName || '', s.sourceType || '', s.ownership || '', s.status || '', s.location || ''
    ]);
    return sendExportData(req, res, `phc_bhada_nwbdcp_water_sources_${new Date().toISOString().slice(0, 10)}`, headers, rows, 'Water_Sources');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Export NWBDCP Sample Dispatch & Results (.xlsx / .csv) — supports testType=BIO|CHEM|BP
app.get('/api/export/nwbdcp-samples.xlsx', (req, res) => {
  try {
    const rawType = String(req.query.testType || '').trim().toUpperCase();
    const isBp = rawType === 'BP' || rawType === 'BLEACHING';
    const isChem = !isBp && rawType === 'CHEM';
    const mode = isBp ? 'BP' : (isChem ? 'CHEM' : 'BIO');
    const rawSamples = getDispatchedSamples({ ...req.query, testType: mode });
    const byDate = {};
    rawSamples.forEach(s => {
      const dKey = String(s.dispatchDate || '').trim().slice(0, 10) || 'अज्ञात';
      if (!byDate[dKey]) byDate[dKey] = [];
      byDate[dKey].push(s);
    });
    const sortedDates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
    const samples = [];
    sortedDates.forEach(dKey => {
      const group = [...byDate[dKey]].sort((a, b) => {
        const srA = Number(a.dispatchSrNo) || 0;
        const srB = Number(b.dispatchSrNo) || 0;
        if (srA && srB && srA !== srB) return srA - srB;
        return String(a.sampleId || '').localeCompare(String(b.sampleId || ''));
      });
      const prefix = isBp ? 'BP-' : (isChem ? 'CHEM-' : 'B-');
      group.forEach((s, idx) => samples.push({ ...s, _batchCode: `${prefix}${dKey.replace(/-/g, '')}`, _srNo: s.dispatchSrNo || (idx + 1) }));
    });

    if (isBp) {
      const bpHeaders = [
        "बॅच कोड (Batch Code)",
        "अ.क्र. (Sr No)",
        "नमुना आयडी (Sample ID)",
        "उपकेंद्र (Subcenter)",
        "ग्रामपंचायत (Grampanchayat)",
        "संकलन दिनांक (Date of Collection)",
        "पाठवणी दिनांक (Date of Sent)",
        "कंपनीचे नाव (Company Name)",
        "ब्रँडचे नाव (Brand Name)",
        "बॅच क्र. (Batch No.)",
        "MFD",
        "EXP",
        "प्रयोगशाळा (Lab Name)",
        "अहवाल दिनांक (Report Date)",
        "प्रयोगशाळा जा.क्र. (Lab Ref No)",
        "% क्लोरीन आढळले (% Chlorine Found)",
        "निकाल (योग्य / अयोग्य)",
        "स्थिती (Status)",
        "अपलोड अहवाल फाईल (Report File)",
        "अपलोड अहवाल लिंक (Report URL)",
        "शेरा (Remarks)"
      ];
      const bpRows = samples.map(s => {
        const bd = s.bleachingData || {};
        return [
          s._batchCode || '',
          s._srNo || '',
          s.sampleId || '',
          s.subcenter || bd.subcenter || '',
          s.gramPanchayat || bd.gramPanchayat || s.village || '',
          s.collectionDate || '',
          s.dispatchDate || '',
          bd.companyName || '',
          bd.brandName || '',
          bd.batchNo || s.sourceCode || '',
          bd.mfdDate || '',
          bd.expDate || '',
          s.labName || '',
          s.reportReceivedDate || '',
          s.labRefNo || '',
          bd.chlorinePercent !== null && bd.chlorinePercent !== undefined ? bd.chlorinePercent : '',
          s.result || '',
          s.status || '',
          s.reportFileName || '',
          s.reportFileUrl || '',
          s.labRemarks || s.remarks || ''
        ];
      });
      return sendExportData(
        req,
        res,
        `phc_bhada_bleaching_powder_samples_${new Date().toISOString().slice(0, 10)}`,
        bpHeaders,
        bpRows,
        'Bleaching_Powder_Register'
      );
    }

    const headers = [
      "बॅच क्र. (Batch Code)",
      "पाठवणी दिनांक (Dispatch Date)",
      "अ.क्र. (Sr No)",
      "नमुना आयडी (Sample ID)",
      "पाणी संकलन दिनांक (Collection Date)",
      "उपकेंद्र (Subcenter)",
      "गाव (Village)",
      "जलस्त्रोताचे नाव (Source Name)",
      "स्त्रोत कोड (Source Code)",
      "स्त्रोत प्रकार (Source Type)",
      "मालकी (Ownership)",
      "प्रयोगशाळा (Lab Name)",
      "प्रयोगशाळा जा.क्र. (Lab Ref No)",
      "अहवाल दिनांक (Report Date)",
      ...(isChem ? ["नमुना प्राप्ती दिनांक (Date of Receipt)", "तपासणी दिनांक (Date of Examination)", "दिसणे (Physical Appearance)", "वास (Odour)", "गढूळपणा (Turbidity NTU)", "pH Value", "क्लोराईड (Chlorides Cl)", "नायट्रेट (Nitrates NO3)", "एकूण जडत्व (Total Hardness)", "अल्कता (Alkalinity)", "TDS", "लोह (Iron Fe)", "फ्लोराईड (Fluoride F)", "इतर चाचण्या (Other Tests)", "पत्र संदर्भ क्र. (Ref Letter No)", "शुल्क रु. (Fee Rs.)", "पावती क्र. व दिनांक (Receipt No & Date)"] : []),
      "नमुना निकाल (Result)",
      "स्थिती (Status)",
      "अपलोड अहवाल फाईल (Report File)",
      "अपलोड अहवाल लिंक (Report URL)",
      "शेरा (Remarks)"
    ];
    const rows = samples.map(s => {
      const c = s.chemicalData || {};
      return [
        s._batchCode || '',
        s.dispatchDate || '',
        s._srNo || '',
        s.sampleId || '',
        s.collectionDate || '',
        s.subcenter || '',
        s.village || '',
        s.sourceName || '',
        s.sourceCode || s.sourceId || '',
        s.sourceType || '',
        s.ownership || '',
        s.labName || '',
        s.labRefNo || '',
        s.reportReceivedDate || '',
        ...(isChem ? [c.dateOfReceipt || '', c.dateOfExamination || '', c.physicalAppearance || '', c.odour || '', c.turbidity ?? '', c.ph ?? '', c.chlorides ?? '', c.nitrates ?? '', c.totalHardness ?? '', c.alkalinity ?? '', c.tds ?? '', c.iron ?? '', c.fluoride ?? '', c.otherTests || '', c.letterRefNo || '', c.feeRs || '', c.receiptNoDate || ''] : []),
        s.result || '',
        s.status || '',
        s.reportFileName || '',
        s.reportFileUrl || '',
        s.labRemarks || s.remarks || ''
      ];
    });
    const fileName = isChem
      ? `phc_bhada_chemical_samples_${new Date().toISOString().slice(0, 10)}`
      : `phc_bhada_nwbdcp_samples_${new Date().toISOString().slice(0, 10)}`;
    const sheetName = isChem ? 'Chemical_Register' : 'Sample_Register';
    return sendExportData(req, res, fileName, headers, rows, sheetName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9b. Export Consolidated Monthly & Progressive Report (.xlsx / .csv)
app.get(['/api/export/nwbdcp-consolidated-monthly.xlsx', '/api/export/nwbdcp-consolidated-monthly.csv'], (req, res) => {
  try {
    const report = generateNwbdcpConsolidatedMonthlyReport(req.query || {});
    const excel = buildNwbdcpConsolidatedMonthlyExcelPayload(report);
    return sendExportData(req, res, excel.filename, excel.headers, excel.rows, excel.sheetName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Download Official NWBDCP Historical Import Template (.xlsx / .csv) with Unicode Devanagari Support
app.get(['/api/export/nwbdcp-template.xlsx', '/api/export/nwbdcp-template.csv'], (req, res) => {
  try {
    const headers = [
      "उपकेंद्र (Subcenter)",
      "गाव (Village)",
      "स्त्रोत आयडी (Source ID)",
      "जलस्त्रोताचे नाव (Source Name)",
      "स्त्रोत प्रकार (Source Type)",
      "मालकी (Ownership)",
      "पाठवणी दिनांक (Dispatch Date)",
      "नमुना आयडी (Sample ID)",
      "तपासणी निकाल (Result)",
      "प्रयोगशाळा नाव (Lab Name)",
      "अहवाल दिनांक (Report Date)",
      "शेरा (Remarks)"
    ];

    const sampleDemoRows = [
      ["भादा", "भादा", "WS-BHD-TAP-001", "भादा सार्वजनिक पाणीपुरवठा योजना (नळ योजना)", "सार्वजनिक पाणीपुरवठा योजना (नळ योजना)", "शासकीय", "2026-01-15", "NWBDCP-20260115-0001", "पिण्यास योग्य", "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर", "2026-01-20", "२०२५-२६ मधील नमुना तपासणी"],
      ["भादा", "भादा", "WS-BHD-HP-001", "भादा जि.प. शाळा परिसर हातपंप", "हातपंप", "शासकीय", "2026-01-15", "NWBDCP-20260115-0002", "पिण्यास अयोग्य", "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर", "2026-01-20", "टीसीएल क्लोरिन वापर सूचना दिली"],
      ["आलमला", "आलमला", "WS-ALM-WLL-001", "आलमला मुख्य सार्वजनिक विहीर", "विहीर", "शासकीय", "2026-01-18", "NWBDCP-20260118-0001", "अहवाल अप्राप्त", "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर", "", "अहवाल प्रतीक्षेत"]
    ];

    return sendExportData(req, res, `NWBDCP_Historical_Sample_Import_Template`, headers, sampleDemoRows, 'Template');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Express global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PHC Bhada Malaria Management System running on http://0.0.0.0:${PORT}`);
  if (isSupabaseConfigured()) {
    syncAllDataFromSupabase(true).catch(err => console.error('[Server] Initial Supabase sync error:', err));
  } else {
    console.warn('[Server] Supabase is not configured yet. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to enable persistence.');
  }
});
