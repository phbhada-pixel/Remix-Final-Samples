// NWBDCP — Water Quality Management Module Data Store (Supabase Only — No local/Firestore storage)
import { subcenterMaster, villagesMaster } from '../data/store.js';
import {
  uploadNwbdcpReportFileToSupabase,
  downloadNwbdcpReportFileFromSupabase
} from './supabaseStore.js';

// Standard Predefined Lists for NWBDCP
export const PREDEFINED_SOURCE_TYPES = [
  "हातपंप",
  "विद्युत पंप",
  "विहीर",
  "आड",
  "सार्वजनिक पाणीपुरवठा योजना (नळ योजना)",
  "स्टॅन्ड पोस्ट",
  "RO Plant",
  "इतर"
];

export const PREDEFINED_OWNERSHIPS = [
  "शासकीय",
  "खाजगी"
];

export const SAMPLE_STATUSES = {
  DISPATCHED: "पाठविलेले",
  AWAITED: "अहवाल अप्राप्त",
  SUITABLE: "पिण्यास योग्य",
  UNSUITABLE: "पिण्यास अयोग्य",
  RETEST_REQUIRED: "पुनर्तपासणी आवश्यक",
  RETEST_RECEIVED: "पुनर्तपासणी अहवाल प्राप्त"
};

export const CHEMICAL_RESULTS = {
  CAT_A: "पिण्यास योग्य (श्रेणी A)",
  CAT_B: "उपचाराने योग्य (श्रेणी B)",
  CAT_C: "पिण्यास अयोग्य (श्रेणी C)"
};

export const BLEACHING_RESULTS = {
  FIT: "योग्य",
  UNFIT: "अयोग्य"
};

export function normalizeSampleTestType(rawType) {
  const s = String(rawType || '').trim().toUpperCase();
  if (s === 'BP' || s === 'BLEACHING' || s === 'BLEACHING_POWDER' || s === 'TCL' || s === 'ब्लीचिंग') return 'BP';
  if (s === 'CHEM' || s === 'CHEMICAL' || s === 'रासायनिक') return 'CHEM';
  return 'BIO';
}

export function getSampleTestType(sampleOrId) {
  if (!sampleOrId) return 'BIO';
  if (typeof sampleOrId === 'string') {
    const u = sampleOrId.trim().toUpperCase();
    if (u.startsWith('BP-')) return 'BP';
    return u.startsWith('CHEM-') ? 'CHEM' : 'BIO';
  }
  if (sampleOrId.testType) return normalizeSampleTestType(sampleOrId.testType);
  const idStr = String(sampleOrId.sampleId || sampleOrId.originalSampleId || '').trim().toUpperCase();
  if (idStr.startsWith('BP-')) return 'BP';
  return idStr.startsWith('CHEM-') ? 'CHEM' : 'BIO';
}

// In-Memory Data Collections for NWBDCP
export let nwbdcpWaterSources = [];
export let nwbdcpSampleDispatches = [];
export let nwbdcpSampleResults = [];
export let nwbdcpRetests = [];
export let nwbdcpAuditLogs = [];

// Helper: Generate Category Prefix Code
export function getSourceTypeCode(sourceType) {
  switch (sourceType) {
    case "हातपंप": return "HP";
    case "विद्युतंप":
    case "विद्युत पंप": return "EP";
    case "विहीर": return "WLL";
    case "आड": return "AAD";
    case "सार्वजनिक पाणीपुरवठा योजना (नळ योजना)": return "TAP";
    case "स्टॅन्ड पोस्ट": return "SP";
    case "RO Plant": return "RO";
    default: return "OTH";
  }
}

// Helper: Auto-generate unique Source ID (e.g., WS-BHD-TAP-001)
export function generateWaterSourceCode(village = "", sourceType = "") {
  const typeCode = getSourceTypeCode(sourceType);
  const cleanVil = (village || "BHD").replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || "BHD";
  
  // Count existing sources of same type in same village
  const matching = nwbdcpWaterSources.filter(s => s.village === village && s.sourceType === sourceType).length + 1;
  const seq = String(matching).padStart(3, '0');
  
  return `WS-${cleanVil}-${typeCode}-${seq}`;
}

// Seed Initial Water Sources for PHC Bhada Villages if DB is empty
function getInitialSeedWaterSources() {
  const seedSources = [];
  let idCounter = 1001;

  villagesMaster.forEach(v => {
    const sc = v.subcenter || "भादा";
    const vName = v.villageName || "भादा";
    const vilCode = (vName || "BHD").replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || "BHD";

    // Standard water sources per village with distinct Source IDs
    seedSources.push({
      id: `SRC_${idCounter}`,
      sourceCode: `WS-${vilCode}-TAP-001`,
      sourceId: `WS-${vilCode}-TAP-001`,
      subcenter: sc,
      village: vName,
      sourceName: `${vName} सार्वजनिक पाणीपुरवठा योजना (नळ योजना)`,
      sourceType: "सार्वजनिक पाणीपुरवठा योजना (नळ योजना)",
      ownership: "शासकीय",
      status: "Active",
      location: `${vName} ग्रामपंचायत परिसर`,
      createdDate: "2026-01-01"
    });
    idCounter++;

    seedSources.push({
      id: `SRC_${idCounter}`,
      sourceCode: `WS-${vilCode}-HP-001`,
      sourceId: `WS-${vilCode}-HP-001`,
      subcenter: sc,
      village: vName,
      sourceName: `${vName} जिल्हा परिषद शाळा परिसर हातपंप`,
      sourceType: "हातपंप",
      ownership: "शासकीय",
      status: "Active",
      location: `जि.प. शाळा परिसर, ${vName}`,
      createdDate: "2026-01-01"
    });
    idCounter++;

    seedSources.push({
      id: `SRC_${idCounter}`,
      sourceCode: `WS-${vilCode}-WLL-001`,
      sourceId: `WS-${vilCode}-WLL-001`,
      subcenter: sc,
      village: vName,
      sourceName: `${vName} सार्वजनिक मुख्य विहीर`,
      sourceType: "विहीर",
      ownership: "शासकीय",
      status: "Active",
      location: `मुख्य रस्ता, ${vName}`,
      createdDate: "2026-01-01"
    });
    idCounter++;
  });

  return seedSources;
}

// Legacy disk persistence disabled — all NWBDCP data is stored exclusively in Supabase PostgreSQL.
export function saveNwbdcpDbToDisk() {
  // No-op: persistence is handled by Supabase in server.js
}

export function loadNwbdcpDbFromDisk() {
  // No-op: hydration is handled from Supabase in server.js
}

// Audit Logger
export function addNwbdcpAuditLog(action, details, user = "System") {
  const logEntry = {
    id: `LOG_${Date.now()}_${Math.floor(Math.random()*1000)}`,
    action,
    details,
    user,
    timestamp: new Date().toISOString()
  };
  nwbdcpAuditLogs.push(logEntry);
  if (nwbdcpAuditLogs.length > 500) {
    nwbdcpAuditLogs.shift();
  }
  saveNwbdcpDbToDisk();
  return logEntry;
}

// =========================================================================
// 1. READ-ONLY NVBDCP MASTER DATA REFERENCE FOR NWBDCP
// =========================================================================
export function getNwbdcpReferenceMasterData() {
  // Read-only export of Subcenter and Village Master Data from NVBDCP
  return {
    subcenters: subcenterMaster.map(s => ({
      name: s.name,
      headquarter: s.headquarter || s.name,
      population: s.population || 0,
      houses: s.houses || 0,
      villages: Array.isArray(s.villages) ? [...s.villages] : []
    })),
    villages: villagesMaster.map(v => ({
      id: v.id,
      villageName: v.villageName,
      subcenter: v.subcenter,
      gramPanchayat: v.gramPanchayat || v.grampanchayat || v.gram_panchayat || '',
      population: v.population || 0,
      houses: v.houses || 0
    }))
  };
}

// =========================================================================
// 2. WATER SOURCE REGISTER CONTROLLER
// =========================================================================
export function getWaterSources(filters = {}) {
  let list = [...nwbdcpWaterSources];

  if (filters.subcenter && filters.subcenter !== 'ALL') {
    list = list.filter(s => s.subcenter === filters.subcenter);
  }
  if (filters.village && filters.village !== 'ALL') {
    list = list.filter(s => s.village === filters.village);
  }
  if (filters.sourceType && filters.sourceType !== 'ALL') {
    list = list.filter(s => s.sourceType === filters.sourceType);
  }
  if (filters.ownership && filters.ownership !== 'ALL') {
    list = list.filter(s => s.ownership === filters.ownership);
  }
  if (filters.status && filters.status !== 'ALL') {
    list = list.filter(s => s.status === filters.status);
  }
  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(s => 
      (s.sourceName && s.sourceName.toLowerCase().includes(q)) ||
      (s.sourceCode && s.sourceCode.toLowerCase().includes(q)) ||
      (s.sourceId && s.sourceId.toLowerCase().includes(q)) ||
      (s.village && s.village.toLowerCase().includes(q)) ||
      (s.subcenter && s.subcenter.toLowerCase().includes(q)) ||
      (s.location && s.location.toLowerCase().includes(q))
    );
  }

  return list;
}

export function saveWaterSource(data, user = "System") {
  if (!data || !data.subcenter || !data.village || !data.sourceName || !data.sourceType) {
    return { success: false, message: "उपकेंद्र, गाव, स्त्रोताचे नाव आणि स्त्रोत प्रकार आवश्यक आहेत." };
  }

  // Validate predefined source type
  if (!PREDEFINED_SOURCE_TYPES.includes(data.sourceType)) {
    data.sourceType = "इतर";
  }

  // Validate predefined ownership
  if (!PREDEFINED_OWNERSHIPS.includes(data.ownership)) {
    data.ownership = "शासकीय";
  }

  let existing = nwbdcpWaterSources.find(s => s.id === data.id);

  if (existing) {
    existing.subcenter = data.subcenter.trim();
    existing.village = data.village.trim();
    existing.sourceName = data.sourceName.trim();
    existing.sourceType = data.sourceType;
    existing.ownership = data.ownership;
    existing.status = data.status || "Active";
    existing.location = data.location ? data.location.trim() : "";
    if (data.sourceCode && data.sourceCode.trim()) {
      existing.sourceCode = data.sourceCode.trim();
      existing.sourceId = data.sourceCode.trim();
    } else if (!existing.sourceCode) {
      const code = generateWaterSourceCode(existing.village, existing.sourceType);
      existing.sourceCode = code;
      existing.sourceId = code;
    }
    existing.updatedDate = new Date().toISOString().slice(0, 10);
    existing.updatedBy = user;

    addNwbdcpAuditLog('UPDATE_WATER_SOURCE', `जलस्त्रोत संपादित केला: ${existing.sourceName} (${existing.village}) [ID: ${existing.sourceCode}]`, user);
    saveNwbdcpDbToDisk();
    return { success: true, message: `जलस्त्रोत '${existing.sourceName}' [ID: ${existing.sourceCode}] अपडेट झाला!`, source: existing };
  } else {
    const code = (data.sourceCode && data.sourceCode.trim()) 
      ? data.sourceCode.trim() 
      : generateWaterSourceCode(data.village.trim(), data.sourceType);

    const newSource = {
      id: `SRC_${Date.now()}_${Math.floor(Math.random()*100)}`,
      sourceCode: code,
      sourceId: code,
      subcenter: data.subcenter.trim(),
      village: data.village.trim(),
      sourceName: data.sourceName.trim(),
      sourceType: data.sourceType,
      ownership: data.ownership,
      status: data.status || "Active",
      location: data.location ? data.location.trim() : "",
      createdDate: new Date().toISOString().slice(0, 10),
      createdBy: user
    };

    nwbdcpWaterSources.push(newSource);
    addNwbdcpAuditLog('ADD_WATER_SOURCE', `नवीन जलस्त्रोत जोडला: ${newSource.sourceName} (${newSource.village}) [ID: ${newSource.sourceCode}]`, user);
    saveNwbdcpDbToDisk();
    return { success: true, message: `नवीन जलस्त्रोत '${newSource.sourceName}' [ID: ${newSource.sourceCode}] जोडला गेला!`, source: newSource };
  }
}

export function normalizeWaterSourceType(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'इतर';
  if (PREDEFINED_SOURCE_TYPES.includes(s)) return s;
  const low = s.toLowerCase();
  if (low.includes('हात') || low.includes('hand') || low === 'hp') return 'हातपंप';
  if (low.includes('विद्युत') || low.includes('मोटर') || low.includes('electric') || low.includes('bore') || low.includes('बोर') || low === 'ep' || low.includes('submers')) return 'विद्युत पंप';
  if (low.includes('विहीर') || low.includes('विहिर') || low.includes('well') || low === 'wll') return 'विहीर';
  if (low.includes('आड') || low === 'aad') return 'आड';
  if (low.includes('नळ') || low.includes('पाणीपुरवठा') || low.includes('tap') || low.includes('pipe') || low.includes('pwss') || low.includes('pws') || low.includes('scheme') || low.includes('योजना')) return 'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)';
  if (low.includes('स्टॅन्ड') || low.includes('स्टँड') || low.includes('stand')) return 'स्टॅन्ड पोस्ट';
  if (low.includes('ro') || low.includes('आरओ') || low.includes('आर.ओ')) return 'RO Plant';
  return 'इतर';
}

export function normalizeWaterOwnership(raw) {
  const s = String(raw || '').trim();
  if (!s) return 'शासकीय';
  if (PREDEFINED_OWNERSHIPS.includes(s)) return s;
  const low = s.toLowerCase();
  if (low.includes('खाजगी') || low.includes('priv') || low.includes('pvt')) return 'खाजगी';
  return 'शासकीय';
}

export function normalizeWaterStatus(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'Active';
  if (s === 'inactive' || s === 'अकार्यक्षम' || s === 'बंद' || s === 'closed' || s === 'disabled' || s === '0' || s === 'false') {
    return 'Inactive';
  }
  return 'Active';
}

export function bulkSaveWaterSources(rows, options = {}, user = 'System') {
  const inputRows = Array.isArray(rows) ? rows : [];
  if (inputRows.length === 0) {
    return { success: false, message: 'अपलोड करण्यासाठी किमान एक वैध नोंद निवडा.', addedCount: 0, updatedCount: 0, skippedCount: 0, errorCount: 0, savedSources: [], skipped: [], errors: [] };
  }

  const updateDuplicates = Boolean(options.updateDuplicates);
  const defaultSubcenter = String(options.defaultSubcenter || '').trim();
  const defaultVillage = String(options.defaultVillage || '').trim();
  const overrideLocation = Boolean(options.overrideSubcenterVillage);
  const today = new Date().toISOString().slice(0, 10);

  const savedSources = [];
  const skipped = [];
  const errors = [];
  let addedCount = 0;
  let updatedCount = 0;

  const findExisting = (village, sourceName, sourceCode) => {
    const cleanCode = String(sourceCode || '').trim().toLowerCase();
    const cleanVil = String(village || '').trim().toLowerCase();
    const cleanName = String(sourceName || '').trim().toLowerCase();
    return nwbdcpWaterSources.find(s => {
      if (cleanCode && String(s.sourceCode || s.sourceId || '').trim().toLowerCase() === cleanCode) return true;
      return String(s.village || '').trim().toLowerCase() === cleanVil &&
        String(s.sourceName || '').trim().toLowerCase() === cleanName;
    });
  };

  inputRows.forEach((raw, idx) => {
    const rowNo = Number(raw?.rowNo) || (idx + 1);
    const subcenter = overrideLocation && defaultSubcenter
      ? defaultSubcenter
      : String(raw?.subcenter || defaultSubcenter || '').trim();
    const village = overrideLocation && defaultVillage
      ? defaultVillage
      : String(raw?.village || defaultVillage || '').trim();
    const sourceName = String(raw?.sourceName || '').trim();
    const sourceCodeInput = String(raw?.sourceCode || raw?.sourceId || '').trim();
    const sourceType = normalizeWaterSourceType(raw?.sourceType);
    const ownership = normalizeWaterOwnership(raw?.ownership);
    const status = normalizeWaterStatus(raw?.status);
    const location = String(raw?.location || '').trim();
    const gramPanchayat = String(raw?.gramPanchayat || '').trim();

    if (!subcenter || !village || !sourceName) {
      const missing = [];
      if (!subcenter) missing.push('उपकेंद्र');
      if (!village) missing.push('गाव');
      if (!sourceName) missing.push('जलस्त्रोताचे नाव');
      errors.push({ rowNo, message: `${missing.join(', ')} आवश्यक आहे.`, sourceName, village });
      return;
    }

    const existing = findExisting(village, sourceName, sourceCodeInput);
    if (existing) {
      if (!updateDuplicates) {
        skipped.push({ rowNo, sourceName, village, sourceCode: existing.sourceCode || existing.sourceId || '', reason: 'दुबार नोंद (आधीपासून अस्तित्वात आहे)' });
        return;
      }
      existing.subcenter = subcenter;
      existing.village = village;
      existing.sourceName = sourceName;
      existing.sourceType = sourceType;
      existing.ownership = ownership;
      existing.status = status;
      if (location) existing.location = location;
      if (gramPanchayat) existing.gramPanchayat = gramPanchayat;
      if (sourceCodeInput) {
        existing.sourceCode = sourceCodeInput;
        existing.sourceId = sourceCodeInput;
      }
      existing.updatedDate = today;
      existing.updatedBy = user;
      updatedCount++;
      savedSources.push(existing);
      return;
    }

    // Generate collision-free unique sourceCode across existing & newly added batch items
    let code = sourceCodeInput;
    if (!code) {
      const typeCode = getSourceTypeCode(sourceType);
      const cleanVil = village.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'BHD';
      let seqNum = nwbdcpWaterSources.filter(s => String(s.village || '').trim().toLowerCase() === village.toLowerCase() && s.sourceType === sourceType).length + 1;
      const usedCodes = new Set(nwbdcpWaterSources.map(s => String(s.sourceCode || s.sourceId || '').toLowerCase()));
      do {
        code = `WS-${cleanVil}-${typeCode}-${String(seqNum).padStart(3, '0')}`;
        seqNum++;
      } while (usedCodes.has(code.toLowerCase()));
    }

    const newSource = {
      id: `SRC_${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`,
      sourceCode: code,
      sourceId: code,
      subcenter,
      gramPanchayat,
      village,
      sourceName,
      sourceType,
      ownership,
      status,
      location,
      createdDate: today,
      createdBy: user
    };
    nwbdcpWaterSources.push(newSource);
    addedCount++;
    savedSources.push(newSource);
  });

  if (addedCount > 0 || updatedCount > 0) {
    addNwbdcpAuditLog(
      'BULK_UPLOAD_WATER_SOURCES',
      `Excel द्वारे जलस्त्रोत अपलोड: नवीन ${addedCount}, अपडेट ${updatedCount}, वगळले ${skipped.length}, त्रुटी ${errors.length}`,
      user
    );
    saveNwbdcpDbToDisk();
  }

  return {
    success: true,
    addedCount,
    updatedCount,
    skippedCount: skipped.length,
    errorCount: errors.length,
    savedSources,
    skipped,
    errors,
    message: `अपलोड पूर्ण: नवीन ${addedCount}, अपडेट ${updatedCount}, वगळले (दुबार) ${skipped.length}, त्रुटी ${errors.length}.`
  };
}

export function toggleWaterSourceStatus(sourceId, user = "System") {
  const source = nwbdcpWaterSources.find(s => s.id === sourceId);
  if (!source) {
    return { success: false, message: "जलस्त्रोत सापडला नाही." };
  }

  source.status = (source.status === "Active") ? "Inactive" : "Active";
  source.updatedDate = new Date().toISOString().slice(0, 10);

  addNwbdcpAuditLog('TOGGLE_SOURCE_STATUS', `जलस्त्रोत स्थिती बदलली: ${source.sourceName} -> ${source.status}`, user);
  saveNwbdcpDbToDisk();

  return { 
    success: true, 
    message: `जलस्त्रोत '${source.sourceName}' स्थिती ${source.status === 'Active' ? 'सक्रिय (Active)' : 'अकार्यक्षम (Inactive)'} करण्यात आली.`,
    source 
  };
}

export function deleteWaterSource(sourceId, user = "System") {
  const source = nwbdcpWaterSources.find(s => s.id === sourceId);
  if (!source) {
    return { success: false, message: "जलस्त्रोत सापडला नाही." };
  }

  // Check if historical sample dispatch records exist for this source
  const hasHistory = nwbdcpSampleDispatches.some(d => d.sourceId === sourceId || d.sourceName === source.sourceName);
  if (hasHistory) {
    return { 
      success: false, 
      hasHistory: true,
      message: "⚠️ या जलस्त्रोताची नोंदणीकृत नमुना हिस्ट्री आहे. त्यामुळे हा स्त्रोत कायमचा हटवता येत नाही. त्याऐवजी स्थिती 'Inactive' (अकार्यक्षम) करा." 
    };
  }

  const index = nwbdcpWaterSources.findIndex(s => s.id === sourceId);
  if (index !== -1) {
    nwbdcpWaterSources.splice(index, 1);
    addNwbdcpAuditLog('DELETE_WATER_SOURCE', `जलस्त्रोत हटवला: ${source.sourceName}`, user);
    saveNwbdcpDbToDisk();
    return { success: true, message: `जलस्त्रोत '${source.sourceName}' हटवण्यात आला.` };
  }

  return { success: false, message: "हटवताना त्रुटी आली." };
}

// Generate Unique Collision-Safe Sample ID (separate prefixes for BIO vs CHEM vs BP)
export function generateUniqueSampleId(dispatchDateStr, testType = 'BIO') {
  const cleanDate = (dispatchDateStr || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const mode = normalizeSampleTestType(testType);
  const prefix = mode === 'BP'
    ? `BP-${cleanDate}-`
    : (mode === 'CHEM' ? `CHEM-${cleanDate}-` : `NWBDCP-${cleanDate}-`);
  
  // Find highest existing sequence for this date and testType
  const existingForDate = nwbdcpSampleDispatches.filter(d => d.sampleId && d.sampleId.startsWith(prefix));
  let maxSeq = 0;

  existingForDate.forEach(d => {
    const parts = d.sampleId.split('-');
    if (parts.length >= 3) {
      const seq = parseInt(parts[2], 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  });

  const nextSeqStr = String(maxSeq + 1).padStart(4, '0');
  return `${prefix}${nextSeqStr}`;
}

// =========================================================================
// 3. WATER SAMPLE DISPATCH CONTROLLER (MULTI-SELECTION & BATCH DISPATCH)
// =========================================================================
export function dispatchWaterSamples(payload, user = "System") {
  const {
    dispatchDate = new Date().toISOString().slice(0, 10),
    collectionDate = new Date().toISOString().slice(0, 10),
    selectedSources = [],
    labName = "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर",
    dispatchedBy = "वैद्यकीय अधिकारी, प्रा.आ.केंद्र भादा",
    remarks = "",
    testType = "BIO"
  } = payload || {};

  const mode = normalizeSampleTestType(testType);
  const modeLabel = mode === 'CHEM' ? 'रासायनिक' : 'अणुजीव';

  if (!Array.isArray(selectedSources) || selectedSources.length === 0) {
    return { success: false, message: "कृपया नमुने पाठवण्यासाठी किमान एक जलस्त्रोत निवडा." };
  }

  const createdRecords = [];
  const cleanDispatchDate = dispatchDate.slice(0, 10);
  const cleanCollectionDate = collectionDate.slice(0, 10);

  // Scope serial numbers & duplicate checks to the same dispatch date AND testType (BIO vs CHEM)
  const existingForDate = nwbdcpSampleDispatches.filter(d =>
    String(d.dispatchDate || '').slice(0, 10) === cleanDispatchDate && getSampleTestType(d) === mode
  );
  let maxSrNo = 0;
  existingForDate.forEach(d => {
    const sNo = typeof d.dispatchSrNo === 'number' ? d.dispatchSrNo : parseInt(d.dispatchSrNo, 10);
    if (!isNaN(sNo) && sNo > maxSrNo) {
      maxSrNo = sNo;
    }
  });
  if (maxSrNo === 0 && existingForDate.length > 0) {
    maxSrNo = existingForDate.length;
  }

  const skippedDuplicates = [];
  const norm = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');

  selectedSources.forEach(src => {
    const srcId = String(src.id || '').trim();
    const srcNameNorm = norm(src.sourceName);
    const srcVillageNorm = norm(src.village);

    // Prevent duplicate record if the same source is already dispatched on the exact same dispatch date for the SAME testType
    const existingDuplicate = nwbdcpSampleDispatches.find(d => {
      if (String(d.dispatchDate || '').slice(0, 10) !== cleanDispatchDate) return false;
      if (getSampleTestType(d) !== mode) return false;
      const dSrcId = String(d.sourceId || '').trim();
      if (srcId && dSrcId && dSrcId === srcId) return true;
      return Boolean(srcNameNorm && srcVillageNorm && norm(d.sourceName) === srcNameNorm && norm(d.village) === srcVillageNorm);
    });

    if (existingDuplicate) {
      skippedDuplicates.push({
        sourceId: srcId,
        sourceName: src.sourceName || '',
        village: src.village || '',
        existingSampleId: existingDuplicate.sampleId || ''
      });
      return;
    }

    const sampleId = generateUniqueSampleId(cleanDispatchDate, mode);
    maxSrNo++;

    const record = {
      sampleId,
      testType: mode,
      dispatchSrNo: maxSrNo, // Permanent, immutable serial number for this dispatch batch & date
      sourceId: srcId || `SRC_TEMP_${Date.now()}`,
      sourceCode: src.sourceCode || src.sourceId || generateWaterSourceCode(src.village, src.sourceType),
      subcenter: src.subcenter || "भादा",
      village: src.village || "भादा",
      sourceName: src.sourceName,
      sourceType: src.sourceType || "विहीर",
      ownership: src.ownership || "शासकीय",
      location: src.location || "",
      collectionDate: cleanCollectionDate,
      dispatchDate: cleanDispatchDate,
      labName,
      dispatchedBy,
      remarks,
      status: SAMPLE_STATUSES.DISPATCHED, // Initial status: पाठविलेले
      result: SAMPLE_STATUSES.AWAITED,      // Initial result: अहवाल अप्राप्त
      reportReceivedDate: "",
      labRefNo: "",
      labRemarks: "",
      createdDate: new Date().toISOString(),
      createdBy: user,
      history: [{
        action: "DISPATCHED",
        testType: mode,
        dispatchSrNo: maxSrNo,
        status: SAMPLE_STATUSES.DISPATCHED,
        date: cleanDispatchDate,
        by: user,
        notes: `${modeLabel} पाणी नमुना प्रयोगशाळेत तपासणीसाठी पाठवण्यात आला.`
      }]
    };

    nwbdcpSampleDispatches.push(record);
    createdRecords.push(record);
  });

  if (createdRecords.length === 0) {
    return { 
      success: false, 
      skippedCount: skippedDuplicates.length,
      skippedDuplicates,
      message: "⚠️ निवडलेल्या जलस्त्रोतांसाठी या तारखेला आधीच नमुने नोंदवले गेले आहेत (Duplicate Dispatch Prevented)." 
    };
  }

  addNwbdcpAuditLog(
    'BATCH_DISPATCH_SAMPLES',
    `${createdRecords.length} पाणी नमुने प्रयोगशाळेत पाठवले (दिनांक: ${cleanDispatchDate})${skippedDuplicates.length ? `, ${skippedDuplicates.length} दुबार टाळले` : ''}`,
    user
  );
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: skippedDuplicates.length > 0
      ? `✅ ${createdRecords.length} नमुने पाठवले गेले (${skippedDuplicates.length} दुबार नोंदी आपोआप टाळल्या).`
      : `✅ ${createdRecords.length} पाणी नमुने यशस्वीरित्या नोंदवून प्रयोगशाळेकडे रवाना करण्यात आले!`,
    dispatchedCount: createdRecords.length,
    skippedCount: skippedDuplicates.length,
    skippedDuplicates,
    samples: createdRecords
  };
}

export function getDispatchedSamples(filters = {}) {
  let list = nwbdcpSampleDispatches.map(d => ({ ...d, testType: getSampleTestType(d) }));

  if (filters.testType && filters.testType !== 'ALL') {
    const mode = normalizeSampleTestType(filters.testType);
    list = list.filter(d => getSampleTestType(d) === mode);
  }
  if (filters.subcenter && filters.subcenter !== 'ALL') {
    list = list.filter(d => d.subcenter === filters.subcenter);
  }
  if (filters.village && filters.village !== 'ALL') {
    list = list.filter(d => d.village === filters.village);
  }
  if (filters.status && filters.status !== 'ALL') {
    list = list.filter(d => d.status === filters.status || d.result === filters.status);
  }
  if (filters.fromDate) {
    list = list.filter(d => d.dispatchDate >= filters.fromDate);
  }
  if (filters.toDate) {
    list = list.filter(d => d.dispatchDate <= filters.toDate);
  }
  if (filters.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(d => 
      (d.sampleId && d.sampleId.toLowerCase().includes(q)) ||
      (d.sourceName && d.sourceName.toLowerCase().includes(q)) ||
      (d.village && d.village.toLowerCase().includes(q)) ||
      (d.subcenter && d.subcenter.toLowerCase().includes(q))
    );
  }

  // Sort descending by dispatch date (newest batch first), ascending by dispatchSrNo (selection order) within batch
  list.sort((a, b) => {
    const dA = String(a.dispatchDate || '').slice(0, 10);
    const dB = String(b.dispatchDate || '').slice(0, 10);
    if (dB !== dA) return dB.localeCompare(dA);
    const srA = Number(a.dispatchSrNo) || 0;
    const srB = Number(b.dispatchSrNo) || 0;
    if (srA && srB && srA !== srB) return srA - srB;
    return String(a.sampleId || '').localeCompare(String(b.sampleId || ''));
  });

  return list;
}

// =========================================================================
// NWBDCP PERSISTENT CLOUD OBJECT STORAGE (SUPABASE STORAGE ONLY)
// =========================================================================
export async function saveNwbdcpReportFileToPersistentStorage({ sampleId, fileName, fileData, user = "Web User" }) {
  if (!fileData || !fileName) {
    throw new Error('⚠️ कृपया अहवालाची प्रत (फाईल) निवडा.');
  }

  const extMatch = fileName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : '';
  const allowedExts = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];

  if (!allowedExts.includes(ext)) {
    throw new Error(`⚠️ अवैध फाईल प्रकार (.${ext}). फक्त PDF, JPG, JPEG, PNG किंवा WEBP फाईल अपलोड करा.`);
  }

  const base64Clean = fileData.replace(/^data:[^;]+;base64,/, '');
  const fileBuffer = Buffer.from(base64Clean, 'base64');

  if (fileBuffer.length > 15 * 1024 * 1024) {
    throw new Error('⚠️ फाईलचा आकार खूप मोठा आहे (जास्तीत जास्त १५ MB).');
  }

  let mimeType = 'application/octet-stream';
  if (ext === 'pdf') mimeType = 'application/pdf';
  else if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
  else if (ext === 'png') mimeType = 'image/png';
  else if (ext === 'webp') mimeType = 'image/webp';

  return await uploadNwbdcpReportFileToSupabase({
    sampleId,
    fileName,
    fileBuffer,
    ext,
    mimeType,
    user
  });
}

export async function getNwbdcpReportFileFromPersistentStorage(storageObjectId) {
  if (!storageObjectId) return null;
  return await downloadNwbdcpReportFileFromSupabase(storageObjectId);
}

// =========================================================================
// 4. LABORATORY RESULT UPDATE CONTROLLER (WITH MANDATORY REPORT COPY UPLOAD)
// =========================================================================
export function updateLabResults(payload, user = "System") {
  const {
    sampleIds = [],
    individualResults = null, // { [sampleId]: result string }
    sampleResults = null,     // optional [{ sampleId, result }]
    reportReceivedDate = "",
    labResult = "",           // legacy fallback when individualResults not provided
    labRefNo = "",
    labRemarks = "",
    chemicalData = null,      // optional individual BIS 10500:2012 parameters for CHEM sample
    reportCopy = null // { reportFileName, reportFileUrl, reportFileType, reportFileSize, reportUploadedAt, reportUploadedBy, storageProvider, storageObjectId }
  } = payload || {};

  if (!Array.isArray(sampleIds) || sampleIds.length === 0) {
    return { success: false, message: "⚠️ कृपया निकाल अपडेट करण्यासाठी तक्त्यामध्ये नमुने निवडा." };
  }

  if (!reportReceivedDate) {
    return { success: false, message: "⚠️ कृपया अहवाल प्राप्ती दिनांक प्रविष्ट करा." };
  }

  const VALID_RESULTS = new Set([
    'पिण्यास योग्य',
    'पिण्यास अयोग्य',
    CHEMICAL_RESULTS.CAT_A,
    CHEMICAL_RESULTS.CAT_B,
    CHEMICAL_RESULTS.CAT_C
  ]);
  const resultMap = new Map();
  if (individualResults && typeof individualResults === 'object') {
    Object.entries(individualResults).forEach(([id, val]) => {
      if (id) resultMap.set(id, String(val || '').trim());
    });
  }
  if (Array.isArray(sampleResults)) {
    sampleResults.forEach(item => {
      if (item && item.sampleId) resultMap.set(item.sampleId, String(item.result || '').trim());
    });
  }

  const resolveSampleResult = (sId) => {
    const individual = resultMap.get(sId);
    if (individual) return individual;
    return String(labResult || '').trim();
  };

  const missingResultIds = sampleIds.filter(sId => !VALID_RESULTS.has(resolveSampleResult(sId)));
  if (missingResultIds.length > 0) {
    return {
      success: false,
      message: `⚠️ कृपया निवडलेल्या प्रत्येक नमुन्याचा स्वतंत्र निकाल निवडा. (बाकी: ${missingResultIds.slice(0, 3).join(', ')})`
    };
  }

  // Mandatory Validation: Check if a new report copy is uploaded OR all targeted samples already have an uploaded report copy
  const missingReportCopy = sampleIds.some(sId => {
    const s = nwbdcpSampleDispatches.find(d => d.sampleId === sId);
    const hasExistingReport = Boolean(s && (s.reportFileUrl || s.storageObjectId));
    const hasNewReport = Boolean(reportCopy && (reportCopy.reportFileUrl || reportCopy.storageObjectId));
    return !hasExistingReport && !hasNewReport;
  });

  if (missingReportCopy) {
    return { 
      success: false, 
      message: "⚠️ प्रयोगशाळा अहवालाची प्रत अपलोड करणे अनिवार्य आहे." 
    };
  }

  let updatedCount = 0;
  let suitableCount = 0;
  let unsuitableCount = 0;

  sampleIds.forEach(sId => {
    const sample = nwbdcpSampleDispatches.find(d => d.sampleId === sId);
    if (sample) {
      const sampleRes = resolveSampleResult(sId);
      const cleanDate = reportReceivedDate.slice(0, 10);
      sample.reportReceivedDate = cleanDate;
      sample.result = sampleRes;
      if (sampleRes.includes('अयोग्य')) unsuitableCount++;
      else if (sampleRes.includes('योग्य')) suitableCount++;

      sample.labRefNo = labRefNo ? labRefNo.trim() : sample.labRefNo;
      sample.labRemarks = labRemarks ? labRemarks.trim() : sample.labRemarks;
      if (chemicalData && typeof chemicalData === 'object' && sampleIds.length === 1) {
        sample.chemicalData = { ...chemicalData };
      }

      // Link uploaded report copy metadata
      if (reportCopy && (reportCopy.reportFileUrl || reportCopy.storageObjectId)) {
        sample.reportFileName = reportCopy.reportFileName;
        sample.reportFileUrl = reportCopy.reportFileUrl;
        sample.reportFileType = reportCopy.reportFileType;
        sample.reportFileSize = reportCopy.reportFileSize;
        sample.reportUploadedAt = reportCopy.reportUploadedAt || new Date().toISOString();
        sample.reportUploadedBy = reportCopy.reportUploadedBy || user;
        sample.storageProvider = reportCopy.storageProvider || "SUPABASE_STORAGE";
        sample.storageObjectId = reportCopy.storageObjectId || "";
        sample.reportCopy = {
          sampleId: sample.sampleId,
          dispatchDate: sample.dispatchDate,
          reportReceivedDate: cleanDate,
          subcenter: sample.subcenter,
          village: sample.village,
          sourceId: sample.sourceId,
          sourceName: sample.sourceName,
          labRefNo: sample.labRefNo || '',
          ...reportCopy
        };
      }

      const hasValidReportCopy = Boolean(sample.reportFileUrl || sample.storageObjectId);
      const isResultEntered = Boolean(sample.result && sample.result !== 'अहवाल अप्राप्त' && sample.result !== 'Pending' && sample.result !== 'Awaited');
      const isDateEntered = Boolean(sample.reportReceivedDate);

      if (isResultEntered && isDateEntered && hasValidReportCopy) {
        sample.status = "अहवाल अपडेट पूर्ण";
      } else if (isResultEntered || hasValidReportCopy) {
        sample.status = "अहवाल अपडेट अपूर्ण";
      } else {
        sample.status = "अहवाल अप्राप्त";
      }

      sample.updatedDate = new Date().toISOString();
      sample.updatedBy = user;

      if (!Array.isArray(sample.history)) sample.history = [];
      const historyEntry = {
        action: chemicalData && sampleIds.length === 1 ? "CHEMICAL_RESULT" : "RESULT_UPDATED",
        status: sample.status,
        result: sampleRes,
        date: cleanDate,
        by: user,
        reportFileName: sample.reportFileName || null,
        reportFileUrl: sample.reportFileUrl || null,
        storageObjectId: sample.storageObjectId || null,
        storageProvider: sample.storageProvider || null,
        notes: `प्रयोगशाळा अहवाल नोंदवला: ${sampleRes} (जा.क्र. ${labRefNo || '-'}) | प्रत: ${sample.reportFileName || 'उपलब्ध नाही'}`
      };
      if (chemicalData && typeof chemicalData === 'object' && sampleIds.length === 1) {
        historyEntry.chemicalData = { ...chemicalData };
      }
      sample.history.push(historyEntry);

      updatedCount++;
    }
  });

  const summaryNote = `योग्य: ${suitableCount}, अयोग्य: ${unsuitableCount}`;
  addNwbdcpAuditLog('UPDATE_LAB_RESULTS', `${updatedCount} नमुन्यांचे प्रयोगशाळा निकाल सेव्ह झाले (${summaryNote}) सोबत अहवाल प्रत`, user);
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: `✅ ${updatedCount} नमुन्यांचे प्रयोगशाळा निकाल जतन झाले! (${summaryNote})`,
    updatedCount,
    suitableCount,
    unsuitableCount
  };
}

export function replaceNwbdcpReportCopy(payload, user = "System") {
  const { sampleId, reportCopy } = payload || {};
  const sample = nwbdcpSampleDispatches.find(d => d.sampleId === sampleId);

  if (!sample) {
    return { success: false, message: "⚠️ नमुना नोंद सापडली नाही." };
  }

  if (!reportCopy || (!reportCopy.reportFileUrl && !reportCopy.storageObjectId)) {
    return { success: false, message: "⚠️ नवीन फाईल अपलोड माहिती उपलब्ध नाही." };
  }

  const previousFile = sample.reportFileName || "";
  const previousStorageObjectId = sample.storageObjectId || "";
  const previousFileUrl = sample.reportFileUrl || "";
  sample.reportFileName = reportCopy.reportFileName;
  sample.reportFileUrl = reportCopy.reportFileUrl;
  sample.reportFileType = reportCopy.reportFileType;
  sample.reportFileSize = reportCopy.reportFileSize;
  sample.reportUploadedAt = new Date().toISOString();
  sample.reportUploadedBy = user;
  sample.storageProvider = reportCopy.storageProvider || "SUPABASE_STORAGE";
  sample.storageObjectId = reportCopy.storageObjectId || "";
  sample.reportCopy = { ...reportCopy };

  if (!Array.isArray(sample.reportHistory)) sample.reportHistory = [];
  sample.reportHistory.push({
    previousFile,
    previousStorageObjectId,
    previousFileUrl,
    newFile: reportCopy.reportFileName,
    newStorageObjectId: reportCopy.storageObjectId || "",
    newFileUrl: reportCopy.reportFileUrl,
    changedBy: user,
    changedDateTime: new Date().toISOString()
  });

  if (sample.result && sample.result !== 'अहवाल अप्राप्त' && sample.reportReceivedDate && (sample.reportFileUrl || sample.storageObjectId)) {
    sample.status = "अहवाल अपडेट पूर्ण";
  } else {
    sample.status = "अहवाल अपडेट अपूर्ण";
  }

  addNwbdcpAuditLog('REPLACE_REPORT_COPY', `नमुना ${sampleId} ची अहवाल प्रत बदलली: ${previousFile} -> ${reportCopy.reportFileName}`, user);
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: `✅ नमुना ${sampleId} ची प्रयोगशाळा अहवाल प्रत यशस्वीरित्या बदलण्यात आली!`,
    sample
  };
}

// =========================================================================
// 5. CONTAMINATED SAMPLE RE-TEST CONTROLLER
// =========================================================================
export function createRetestForSample(payload, user = "System") {
  const {
    originalSampleId,
    retestDispatchDate = new Date().toISOString().slice(0, 10),
    retestCollectionDate = new Date().toISOString().slice(0, 10),
    actionTaken = "टीसीएल ब्लिचिंग पावडरद्वारे सुपर क्लोरीनेशन करण्यात आले व गावाला उकळून पाणी पिण्याचा सल्ला दिला.",
    labName = "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर",
    remarks = ""
  } = payload || {};

  const originalSample = nwbdcpSampleDispatches.find(d => d.sampleId === originalSampleId);
  if (!originalSample) {
    return { success: false, message: "मूळ नमुना नोंद सापडली नाही." };
  }

  const mode = getSampleTestType(originalSample);
  const cleanDate = retestDispatchDate.slice(0, 10).replace(/-/g, '');
  const retestId = mode === 'CHEM'
    ? `RET-CHEM-${cleanDate}-${originalSampleId.replace(/^CHEM-/i, '')}`
    : `NWBDCP-RETEST-${cleanDate}-${originalSampleId.replace('NWBDCP-', '')}`;

  const retestRecord = {
    retestId,
    testType: mode,
    originalSampleId: originalSample.sampleId,
    subcenter: originalSample.subcenter,
    village: originalSample.village,
    sourceId: originalSample.sourceId,
    sourceName: originalSample.sourceName,
    sourceType: originalSample.sourceType,
    ownership: originalSample.ownership,
    originalResult: originalSample.result || SAMPLE_STATUSES.UNSUITABLE,
    retestCollectionDate: retestCollectionDate.slice(0, 10),
    retestDispatchDate: retestDispatchDate.slice(0, 10),
    actionTaken,
    labName,
    remarks,
    retestResult: SAMPLE_STATUSES.AWAITED, // Initial re-test status
    retestReportReceivedDate: "",
    retestLabRefNo: "",
    createdDate: new Date().toISOString(),
    createdBy: user
  };

  // Mark original sample status to indicate re-test in progress
  originalSample.status = SAMPLE_STATUSES.RETEST_REQUIRED;
  if (!Array.isArray(originalSample.history)) originalSample.history = [];
  originalSample.history.push({
    action: "RETEST_INITIATED",
    status: SAMPLE_STATUSES.RETEST_REQUIRED,
    date: retestDispatchDate.slice(0, 10),
    by: user,
    notes: `पुनर्तपासणी नमुना तयार करण्यात आला (Re-test ID: ${retestId})`
  });

  nwbdcpRetests.push(retestRecord);

  addNwbdcpAuditLog('CREATE_RETEST', `पुनर्तपासणी नमुना तयार केला: ${retestId} (मूळ: ${originalSample.sampleId})`, user);
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: `✅ दूषित नमुन्यासाठी पुनर्तपासणी नमुना (Re-test ID: ${retestId}) यशस्वीरित्या नोंदवला गेला!`,
    retestRecord
  };
}

export function updateRetestResult(payload, user = "System") {
  const {
    retestId,
    retestReportReceivedDate = new Date().toISOString().slice(0, 10),
    retestResult = SAMPLE_STATUSES.SUITABLE,
    retestLabRefNo = "",
    labRemarks = ""
  } = payload || {};

  const retest = nwbdcpRetests.find(rt => rt.retestId === retestId);
  if (!retest) {
    return { success: false, message: "पुनर्तपासणी नोंद सापडली नाही." };
  }

  retest.retestReportReceivedDate = retestReportReceivedDate.slice(0, 10);
  retest.retestResult = retestResult;
  retest.retestLabRefNo = retestLabRefNo ? retestLabRefNo.trim() : retest.retestLabRefNo;
  retest.labRemarks = labRemarks ? labRemarks.trim() : retest.labRemarks;
  retest.updatedDate = new Date().toISOString();

  // Also update original sample status to RETEST_RECEIVED
  const original = nwbdcpSampleDispatches.find(d => d.sampleId === retest.originalSampleId);
  if (original) {
    original.status = SAMPLE_STATUSES.RETEST_RECEIVED;
    if (!Array.isArray(original.history)) original.history = [];
    original.history.push({
      action: "RETEST_RESULT_UPDATED",
      status: SAMPLE_STATUSES.RETEST_RECEIVED,
      date: retestReportReceivedDate.slice(0, 10),
      by: user,
      notes: `पुनर्तपासणी निकाल प्राप्त: ${retestResult}`
    });
  }

  addNwbdcpAuditLog('UPDATE_RETEST_RESULT', `पुनर्तपासणी निकाल नोंदवला: ${retestId} -> ${retestResult}`, user);
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: `✅ पुनर्तपासणी निकाल '${retestResult}' सेव्ह झाला!`,
    retest
  };
}

export function getRetestsList(filters = {}) {
  let list = [...nwbdcpRetests];

  if (filters.testType && filters.testType !== 'ALL') {
    const mode = normalizeSampleTestType(filters.testType);
    list = list.filter(rt => getSampleTestType(rt) === mode);
  }
  if (filters.subcenter && filters.subcenter !== 'ALL') {
    list = list.filter(rt => rt.subcenter === filters.subcenter);
  }
  if (filters.village && filters.village !== 'ALL') {
    list = list.filter(rt => rt.village === filters.village);
  }
  if (filters.retestResult && filters.retestResult !== 'ALL') {
    list = list.filter(rt => rt.retestResult === filters.retestResult);
  }

  list.sort((a, b) => b.retestDispatchDate.localeCompare(a.retestDispatchDate));
  return list;
}

// =========================================================================
// 6. COMPREHENSIVE DYNAMIC REPORTS ENGINE
// =========================================================================
export function generateNwbdcpReports(reportType, options = {}) {
  const {
    subcenter = "ALL",
    village = "ALL",
    sourceType = "ALL",
    ownership = "ALL",
    resultStatus = "ALL",
    search = "",
    month = "ALL",
    year = "2026",
    fromDate = "",
    toDate = "",
    testType = "BIO"
  } = options;

  const activeMode = (testType && testType !== 'ALL') ? normalizeSampleTestType(testType) : 'ALL';
  let samples = [...nwbdcpSampleDispatches];
  if (activeMode !== 'ALL') {
    samples = samples.filter(s => getSampleTestType(s) === activeMode);
  }

  // Apply Date / Period Filters
  if (fromDate && toDate) {
    samples = samples.filter(s => s.dispatchDate >= fromDate && s.dispatchDate <= toDate);
  } else if (month && month !== 'ALL' && year) {
    const monthNumStr = String(month).padStart(2, '0');
    samples = samples.filter(s => s.dispatchDate.startsWith(`${year}-${monthNumStr}`));
  }

  if (subcenter && subcenter !== 'ALL') samples = samples.filter(s => s.subcenter === subcenter);
  if (village && village !== 'ALL') samples = samples.filter(s => s.village === village);
  if (sourceType && sourceType !== 'ALL') samples = samples.filter(s => s.sourceType === sourceType);
  if (ownership && ownership !== 'ALL') samples = samples.filter(s => s.ownership === ownership);
  if (resultStatus && resultStatus !== 'ALL') {
    if (resultStatus === SAMPLE_STATUSES.SUITABLE) {
      samples = samples.filter(s => { const t = String(s.result || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); });
    } else if (resultStatus === SAMPLE_STATUSES.UNSUITABLE) {
      samples = samples.filter(s => String(s.result || '').includes('अयोग्य'));
    } else {
      samples = samples.filter(s => s.result === resultStatus || s.status === resultStatus);
    }
  }
  if (search) {
    const q = search.toLowerCase().trim();
    samples = samples.filter(s =>
      (s.sampleId && s.sampleId.toLowerCase().includes(q)) ||
      (s.sourceCode && s.sourceCode.toLowerCase().includes(q)) ||
      (s.sourceId && s.sourceId.toLowerCase().includes(q)) ||
      (s.sourceName && s.sourceName.toLowerCase().includes(q)) ||
      (s.village && s.village.toLowerCase().includes(q))
    );
  }

  // Universal Helper to parse dates into timestamp numbers for true DESCENDING date sorting
  function parseDateTimestamp(dStr) {
    if (!dStr) return 0;
    const clean = String(dStr).trim();
    if (clean.includes('/')) {
      const parts = clean.split('/');
      if (parts.length === 3) {
        // DD/MM/YYYY
        return new Date(`${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`).getTime() || 0;
      }
    }
    return new Date(clean).getTime() || 0;
  }

  // Sort samples: Primary Dispatch Date DESC (Newest First), Secondary dispatchSrNo ASC (selection order)
  samples.sort((a, b) => {
    const timeA = parseDateTimestamp(a.dispatchDate);
    const timeB = parseDateTimestamp(b.dispatchDate);
    if (timeB !== timeA) {
      return timeB - timeA; // DESCENDING order (Newest date at top)
    }
    const srA = Number(a.dispatchSrNo) || 0;
    const srB = Number(b.dispatchSrNo) || 0;
    if (srA && srB && srA !== srB) return srA - srB;
    return (a.sampleId || '').localeCompare(b.sampleId || '');
  });

  // Build Batch / Date-Grouped Data Structure (newest date first; samples ascending inside batch)
  const dateGroupsMap = {};
  samples.forEach(s => {
    const dKey = s.dispatchDate || 'अज्ञात दिनांक';
    if (!dateGroupsMap[dKey]) {
      dateGroupsMap[dKey] = [];
    }
    dateGroupsMap[dKey].push(s);
  });

  const sortedDateKeys = Object.keys(dateGroupsMap).sort((a, b) => parseDateTimestamp(b) - parseDateTimestamp(a));
  const dateGroups = sortedDateKeys.map((dKey, gIdx) => {
    const batchSamples = [...dateGroupsMap[dKey]].sort((a, b) => {
      const srA = Number(a.dispatchSrNo) || 0;
      const srB = Number(b.dispatchSrNo) || 0;
      if (srA && srB && srA !== srB) return srA - srB;
      return String(a.sampleId || '').localeCompare(String(b.sampleId || ''));
    });

    const reportLinkMap = new Map();
    batchSamples.forEach(s => {
      const url = String(s.reportFileUrl || '').trim();
      if (url && (/^https?:\/\//i.test(url) || (url.startsWith('/') && !url.startsWith('//')))) {
        if (!reportLinkMap.has(url)) {
          reportLinkMap.set(url, {
            url,
            fileName: s.reportFileName || 'प्रयोगशाळा अहवाल',
            labRefNo: s.labRefNo || '',
            sampleId: s.sampleId || '',
            reportReceivedDate: s.reportReceivedDate || ''
          });
        }
      }
    });

    const isResSuitable = r => { const t = String(r || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); };
    const isResUnsuitable = r => String(r || '').includes('अयोग्य');
    const gSuitable = batchSamples.filter(s => isResSuitable(s.result)).length;
    const gUnsuitable = batchSamples.filter(s => isResUnsuitable(s.result)).length;
    const gReceived = gSuitable + gUnsuitable;
    const gAwaited = batchSamples.length - gReceived;
    const gUploaded = batchSamples.filter(s => Boolean(s.reportFileUrl)).length;
    const batchPrefix = activeMode === 'CHEM' ? 'CHEM-' : (activeMode === 'BP' ? 'BP-' : 'B-');
    const batchCode = `${batchPrefix}${String(dKey).replace(/-/g, '')}`;

    return {
      batchCode,
      batchNumber: sortedDateKeys.length - gIdx,
      dispatchDate: dKey,
      timestamp: parseDateTimestamp(dKey),
      count: batchSamples.length,
      totalReceived: gReceived,
      suitable: gSuitable,
      unsuitable: gUnsuitable,
      awaited: gAwaited,
      reportUploadedCount: gUploaded,
      reportLinks: Array.from(reportLinkMap.values()),
      labName: batchSamples[0]?.labName || '',
      samples: batchSamples
    };
  });

  // Aggregate Metrics
  const isResSuitable = r => { const t = String(r || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); };
  const isResUnsuitable = r => String(r || '').includes('अयोग्य');
  const totalSent = samples.length;
  const totalReceived = samples.filter(s => isResSuitable(s.result) || isResUnsuitable(s.result)).length;
  const suitable = samples.filter(s => isResSuitable(s.result)).length;
  const unsuitable = samples.filter(s => isResUnsuitable(s.result)).length;
  const awaited = totalSent - totalReceived;

  // Subcenter Breakdown
  const subcenterBreakdown = {};
  subcenterMaster.forEach(sc => {
    subcenterBreakdown[sc.name] = {
      subcenter: sc.name,
      totalSent: 0,
      totalReceived: 0,
      suitable: 0,
      unsuitable: 0,
      awaited: 0
    };
  });

  // Village Breakdown
  const villageBreakdown = {};
  villagesMaster.forEach(v => {
    villageBreakdown[v.villageName] = {
      village: v.villageName,
      subcenter: v.subcenter,
      totalSent: 0,
      totalReceived: 0,
      suitable: 0,
      unsuitable: 0,
      awaited: 0
    };
  });

  samples.forEach(s => {
    // Subcenter calc
    if (subcenterBreakdown[s.subcenter]) {
      const b = subcenterBreakdown[s.subcenter];
      b.totalSent++;
      if (isResSuitable(s.result)) {
        b.totalReceived++;
        b.suitable++;
      } else if (isResUnsuitable(s.result)) {
        b.totalReceived++;
        b.unsuitable++;
      } else {
        b.awaited++;
      }
    }

    // Village calc
    if (villageBreakdown[s.village]) {
      const vb = villageBreakdown[s.village];
      vb.totalSent++;
      if (isResSuitable(s.result)) {
        vb.totalReceived++;
        vb.suitable++;
      } else if (isResUnsuitable(s.result)) {
        vb.totalReceived++;
        vb.unsuitable++;
      } else {
        vb.awaited++;
      }
    }
  });

  // Source Type Breakdown
  const sourceTypeBreakdown = {};
  PREDEFINED_SOURCE_TYPES.forEach(st => {
    sourceTypeBreakdown[st] = { sourceType: st, totalSent: 0, suitable: 0, unsuitable: 0, awaited: 0 };
  });
  samples.forEach(s => {
    const stKey = PREDEFINED_SOURCE_TYPES.includes(s.sourceType) ? s.sourceType : "इतर";
    if (!sourceTypeBreakdown[stKey]) {
      sourceTypeBreakdown[stKey] = { sourceType: stKey, totalSent: 0, suitable: 0, unsuitable: 0, awaited: 0 };
    }
    sourceTypeBreakdown[stKey].totalSent++;
    if (isResSuitable(s.result)) sourceTypeBreakdown[stKey].suitable++;
    else if (isResUnsuitable(s.result)) sourceTypeBreakdown[stKey].unsuitable++;
    else sourceTypeBreakdown[stKey].awaited++;
  });

  return {
    reportType,
    testType: activeMode,
    options,
    summary: {
      totalSent,
      totalReceived,
      suitable,
      unsuitable,
      awaited,
      fitnessPercentage: totalReceived > 0 ? ((suitable / totalReceived) * 100).toFixed(1) : 0
    },
    samplesList: samples,
    dateGroups: dateGroups,
    subcenterSummary: Object.values(subcenterBreakdown),
    villageSummary: Object.values(villageBreakdown).filter(v => v.totalSent > 0),
    sourceTypeSummary: Object.values(sourceTypeBreakdown)
  };
}

function normalizeIsoDateForReport(rawDate) {
  const clean = String(rawDate || '').trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) return clean.slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(clean)) {
    const [dd, mm, yyyy] = clean.split('/');
    return `${yyyy}-${mm}-${dd}`;
  }
  return '';
}

function createConsolidatedBucket() {
  return { sent: 0, fit: 0, unfit: 0, pending: 0, received: 0, fitPct: 0, unfitPct: 0 };
}

function finalizeConsolidatedBucket(b) {
  b.fitPct = b.received > 0 ? Number(((b.fit / b.received) * 100).toFixed(1)) : 0;
  b.unfitPct = b.received > 0 ? Number(((b.unfit / b.received) * 100).toFixed(1)) : 0;
  return b;
}

function addSampleToBucket(b, resultStr) {
  const resText = String(resultStr || '').trim();
  const isFit = resText.includes('योग्य') && !resText.includes('अयोग्य');
  const isUnfit = resText.includes('अयोग्य');
  b.sent++;
  if (isFit) {
    b.fit++;
    b.received++;
  } else if (isUnfit) {
    b.unfit++;
    b.received++;
  } else {
    b.pending++;
  }
}

export function generateNwbdcpConsolidatedMonthlyReport(options = {}) {
  const {
    month: rawMonth = '',
    year: rawYear = '',
    progressiveMode: rawProgMode = 'FY',
    subcenter = 'ALL',
    samples: overrideSamples = null,
    subcenters: overrideSubcenters = null
  } = options || {};

  const now = new Date();
  let targetMonthStr = String(rawMonth || '').trim();
  if (!/^\d{4}-\d{2}$/.test(targetMonthStr)) {
    if (rawYear && /^\d{4}$/.test(String(rawYear).trim()) && /^\d{1,2}$/.test(targetMonthStr)) {
      targetMonthStr = `${String(rawYear).trim()}-${targetMonthStr.padStart(2, '0')}`;
    } else {
      targetMonthStr = now.toISOString().slice(0, 7);
    }
  }

  const [yPart, mPart] = targetMonthStr.split('-');
  const yearNum = Number(yPart) || now.getFullYear();
  let monthNum = Number(mPart) || (now.getMonth() + 1);
  if (monthNum < 1 || monthNum > 12) monthNum = 1;
  const paddedMonth = String(monthNum).padStart(2, '0');
  const normalizedMonth = `${yearNum}-${paddedMonth}`;

  const lastDay = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();
  const monthlyStart = `${normalizedMonth}-01`;
  const monthlyEnd = `${normalizedMonth}-${String(lastDay).padStart(2, '0')}`;

  const progMode = String(rawProgMode || 'FY').trim().toUpperCase() === 'CY' ? 'CY' : 'FY';
  const MR_MONTHS = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];
  const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthCode = `${EN_MONTHS[monthNum - 1]}-${yearNum}`;
  const monthLabelMarathi = `${MR_MONTHS[monthNum - 1]} ${yearNum} (${monthCode})`;

  let progressiveStart = `${yearNum}-01-01`;
  let progressiveLabel = `कॅलेंडर वर्ष ${yearNum} संचयी (Jan-${yearNum} ते ${monthCode})`;
  if (progMode === 'FY') {
    const fyStartYear = monthNum >= 4 ? yearNum : yearNum - 1;
    const fyEndShort = String(fyStartYear + 1).slice(-2);
    progressiveStart = `${fyStartYear}-04-01`;
    progressiveLabel = `आर्थिक वर्ष ${fyStartYear}-${fyEndShort} संचयी (एप्रिल ${fyStartYear} ते ${MR_MONTHS[monthNum - 1]} ${yearNum})`;
  }
  const progressiveEnd = monthlyEnd;

  const scFilter = String(subcenter || 'ALL').trim() || 'ALL';
  const sourceList = Array.isArray(overrideSamples) ? overrideSamples : nwbdcpSampleDispatches;
  const masterScNames = Array.isArray(overrideSubcenters)
    ? overrideSubcenters.map(s => (typeof s === 'string' ? s : (s?.name || ''))).filter(Boolean)
    : (subcenterMaster || []).map(s => s.name).filter(Boolean);

  const subcenterOrder = [];
  const subcenterMap = {};
  const ensureSubcenterRow = (scName) => {
    const key = String(scName || 'इतर').trim() || 'इतर';
    if (!subcenterMap[key]) {
      subcenterOrder.push(key);
      subcenterMap[key] = {
        subcenter: key,
        BIO: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
        CHEM: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
        BP: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
        ALL: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() }
      };
    }
    return subcenterMap[key];
  };

  if (scFilter !== 'ALL') {
    ensureSubcenterRow(scFilter);
  } else {
    masterScNames.forEach(name => ensureSubcenterRow(name));
  }

  const totals = {
    BIO: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
    CHEM: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
    BP: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() },
    ALL: { monthly: createConsolidatedBucket(), progressive: createConsolidatedBucket() }
  };

  (sourceList || []).forEach(s => {
    if (!s) return;
    const scName = String(s.subcenter || s.bleachingData?.subcenter || 'इतर').trim() || 'इतर';
    if (scFilter !== 'ALL' && scName !== scFilter) return;

    const dIso = normalizeIsoDateForReport(s.dispatchDate || s.collectionDate);
    if (!dIso) return;
    const inMonthly = dIso >= monthlyStart && dIso <= monthlyEnd;
    const inProgressive = dIso >= progressiveStart && dIso <= progressiveEnd;
    if (!inMonthly && !inProgressive) return;

    const tType = getSampleTestType(s);
    const streamKey = (tType === 'CHEM' || tType === 'BP') ? tType : 'BIO';
    const scRow = ensureSubcenterRow(scName);

    if (inMonthly) {
      addSampleToBucket(totals[streamKey].monthly, s.result);
      addSampleToBucket(totals.ALL.monthly, s.result);
      addSampleToBucket(scRow[streamKey].monthly, s.result);
      addSampleToBucket(scRow.ALL.monthly, s.result);
    }
    if (inProgressive) {
      addSampleToBucket(totals[streamKey].progressive, s.result);
      addSampleToBucket(totals.ALL.progressive, s.result);
      addSampleToBucket(scRow[streamKey].progressive, s.result);
      addSampleToBucket(scRow.ALL.progressive, s.result);
    }
  });

  ['BIO', 'CHEM', 'BP', 'ALL'].forEach(k => {
    finalizeConsolidatedBucket(totals[k].monthly);
    finalizeConsolidatedBucket(totals[k].progressive);
  });

  const subcenterRows = subcenterOrder.map(name => {
    const row = subcenterMap[name];
    ['BIO', 'CHEM', 'BP', 'ALL'].forEach(k => {
      finalizeConsolidatedBucket(row[k].monthly);
      finalizeConsolidatedBucket(row[k].progressive);
    });
    return row;
  });

  const programRows = [
    { key: 'BIO', label: 'अणुजीव पाणी तपासणी (Anujiv)', shortLabel: 'अणुजीव (BIO)', monthly: totals.BIO.monthly, progressive: totals.BIO.progressive },
    { key: 'CHEM', label: 'रासायनिक पाणी तपासणी (Rasaynik)', shortLabel: 'रासायनिक (CHEM)', monthly: totals.CHEM.monthly, progressive: totals.CHEM.progressive },
    { key: 'BP', label: 'ब्लीचिंग पावडर तपासणी (Bleaching)', shortLabel: 'ब्लीचिंग (BP)', monthly: totals.BP.monthly, progressive: totals.BP.progressive }
  ];

  return {
    success: true,
    month: normalizedMonth,
    monthCode,
    monthLabelMarathi,
    progressiveMode: progMode,
    progressiveLabel,
    subcenterFilter: scFilter,
    monthlyRange: { start: monthlyStart, end: monthlyEnd },
    progressiveRange: { start: progressiveStart, end: progressiveEnd },
    programRows,
    totals,
    subcenterRows,
    generatedAt: new Date().toISOString()
  };
}

export function buildNwbdcpConsolidatedMonthlyExcelPayload(report) {
  const rep = report || generateNwbdcpConsolidatedMonthlyReport({});
  const headers = [
    'अ.क्र. (Sr No)',
    'उपकेंद्र (Subcenter)',
    'अणुजीव मासिक पाठवलेले', 'अणुजीव मासिक योग्य', 'अणुजीव मासिक अयोग्य', 'अणुजीव मासिक प्रलंबित',
    'अणुजीव प्रोग्रेसिव्ह पाठवलेले', 'अणुजीव प्रोग्रेसिव्ह योग्य', 'अणुजीव प्रोग्रेसिव्ह अयोग्य', 'अणुजीव प्रोग्रेसिव्ह प्रलंबित',
    'रासायनिक मासिक पाठवलेले', 'रासायनिक मासिक योग्य', 'रासायनिक मासिक अयोग्य', 'रासायनिक मासिक प्रलंबित',
    'रासायनिक प्रोग्रेसिव्ह पाठवलेले', 'रासायनिक प्रोग्रेसिव्ह योग्य', 'रासायनिक प्रोग्रेसिव्ह अयोग्य', 'रासायनिक प्रोग्रेसिव्ह प्रलंबित',
    'ब्लीचिंग मासिक पाठवलेले', 'ब्लीचिंग मासिक योग्य', 'ब्लीचिंग मासिक अयोग्य', 'ब्लीचिंग मासिक प्रलंबित',
    'ब्लीचिंग प्रोग्रेसिव्ह पाठवलेले', 'ब्लीचिंग प्रोग्रेसिव्ह योग्य', 'ब्लीचिंग प्रोग्रेसिव्ह अयोग्य', 'ब्लीचिंग प्रोग्रेसिव्ह प्रलंबित',
    'एकूण मासिक पाठवलेले', 'एकूण मासिक योग्य', 'एकूण मासिक अयोग्य',
    'एकूण प्रोग्रेसिव्ह पाठवलेले', 'एकूण प्रोग्रेसिव्ह योग्य', 'एकूण प्रोग्रेसिव्ह अयोग्य'
  ];

  const rowToArr = (srNo, label, item) => [
    srNo,
    label,
    item.BIO.monthly.sent, item.BIO.monthly.fit, item.BIO.monthly.unfit, item.BIO.monthly.pending,
    item.BIO.progressive.sent, item.BIO.progressive.fit, item.BIO.progressive.unfit, item.BIO.progressive.pending,
    item.CHEM.monthly.sent, item.CHEM.monthly.fit, item.CHEM.monthly.unfit, item.CHEM.monthly.pending,
    item.CHEM.progressive.sent, item.CHEM.progressive.fit, item.CHEM.progressive.unfit, item.CHEM.progressive.pending,
    item.BP.monthly.sent, item.BP.monthly.fit, item.BP.monthly.unfit, item.BP.monthly.pending,
    item.BP.progressive.sent, item.BP.progressive.fit, item.BP.progressive.unfit, item.BP.progressive.pending,
    item.ALL.monthly.sent, item.ALL.monthly.fit, item.ALL.monthly.unfit,
    item.ALL.progressive.sent, item.ALL.progressive.fit, item.ALL.progressive.unfit
  ];

  const rows = (rep.subcenterRows || []).map((r, idx) => rowToArr(idx + 1, r.subcenter, r));
  rows.push(rowToArr('', 'एकूण प्रा.आ.केंद्र (PHC Total)', rep.totals));

  return {
    filename: `NWBDCP_Consolidated_Masik_Ahval_${rep.monthCode || rep.month}`,
    sheetName: `Masik_${rep.month || 'Report'}`.slice(0, 31),
    headers,
    rows
  };
}

// =========================================================================
// 7. HISTORICAL DATA CONTROLLED IMPORT
// =========================================================================
export function importHistoricalWaterSamples(samplesArray = [], user = "System") {
  if (!Array.isArray(samplesArray) || samplesArray.length === 0) {
    return { success: false, message: "इम्पोर्ट करण्यासाठी कोणताही नमुना डेटा सापडला नाही." };
  }

  const validRecords = [];
  const duplicateRecords = [];
  const invalidRecords = [];

  samplesArray.forEach((item, index) => {
    const rowNum = index + 1;
    const subcenter = item.subcenter || item['उपकेंद्र'] || item['उपकेंद्र (Subcenter)'] || "भादा";
    const village = item.village || item['गाव'] || item['गाव (Village)'] || "भादा";
    const sourceName = item.sourceName || item['जलस्त्रोत'] || item['स्त्रोताचे नाव'] || item['जलस्त्रोताचे नाव (Source Name)'] || "";
    const sourceType = item.sourceType || item['स्त्रोत प्रकार'] || item['स्त्रोत प्रकार (Source Type)'] || "विहीर";
    const ownership = item.ownership || item['मालकी'] || item['मालकी (Ownership)'] || "शासकीय";
    const sourceCode = item.sourceCode || item.sourceId || item['स्त्रोत आयडी'] || item['स्त्रोत आयडी (Source ID)'] || generateWaterSourceCode(String(village).trim(), sourceType);
    const dispatchDate = item.dispatchDate || item['दिनांक'] || item['पाठवणी दिनांक'] || item['पाठवणी दिनांक (Dispatch Date)'] || new Date().toISOString().slice(0, 10);
    const collectionDate = item.collectionDate || item['संकलन दिनांक'] || dispatchDate;
    const result = item.result || item['निकाल'] || item['तपासणी निकाल'] || item['तपासणी निकाल (Result)'] || SAMPLE_STATUSES.AWAITED;
    const labName = item.labName || item['प्रयोगशाळा नाव'] || item['प्रयोगशाळा नाव (Lab Name)'] || "जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर";
    const reportReceivedDate = item.reportReceivedDate || item['अहवाल दिनांक'] || item['अहवाल दिनांक (Report Date)'] || (result !== SAMPLE_STATUSES.AWAITED ? dispatchDate : "");
    const remarks = item.remarks || item['शेरा'] || item['शेरा (Remarks)'] || "जुने ऐतिहासिक पाणी नमुने इम्पोर्ट नोंदी";

    if (!sourceName) {
      invalidRecords.push({ rowNum, item, reason: "जलस्त्रोताचे नाव अनुपस्थित आहे." });
      return;
    }

    // Check duplicate sample ID
    const sampleId = item.sampleId || item['नमुना आयडी'] || item['नमुना आयडी (Sample ID)'] || generateUniqueSampleId(dispatchDate);
    const isDuplicate = nwbdcpSampleDispatches.some(d => d.sampleId === sampleId);

    if (isDuplicate) {
      duplicateRecords.push({ rowNum, sampleId, sourceName, village, reason: "हा नमुना आयडी (Sample ID) सिस्टीममध्ये आधीच अस्तित्वात आहे." });
      return;
    }

    const existingCountForDate = nwbdcpSampleDispatches.filter(d => d.dispatchDate === String(dispatchDate).trim()).length;
    const dispatchSrNo = item.dispatchSrNo || (existingCountForDate + validRecords.filter(r => r.dispatchDate === String(dispatchDate).trim()).length + 1);

    validRecords.push({
      sampleId,
      dispatchSrNo,
      sourceId: `SRC_HIST_${Date.now()}_${index}`,
      sourceCode: String(sourceCode).trim(),
      subcenter: String(subcenter).trim(),
      village: String(village).trim(),
      sourceName: String(sourceName).trim(),
      sourceType: String(sourceType).trim(),
      ownership: String(ownership).trim(),
      location: item.location || "",
      collectionDate: String(collectionDate).trim(),
      dispatchDate: String(dispatchDate).trim(),
      labName: String(labName).trim(),
      dispatchedBy: item.dispatchedBy || "वैद्यकीय अधिकारी, प्रा.आ.केंद्र भादा",
      remarks: String(remarks).trim(),
      status: result,
      result: result,
      reportReceivedDate: String(reportReceivedDate).trim(),
      labRefNo: item.labRefNo || "",
      labRemarks: item.labRemarks || "",
      createdDate: new Date().toISOString(),
      createdBy: `${user} (CSV/Excel Import)`
    });
  });

  // Commit valid records
  validRecords.forEach(rec => {
    nwbdcpSampleDispatches.push(rec);
  });

  if (validRecords.length > 0) {
    addNwbdcpAuditLog('IMPORT_HISTORICAL_SAMPLES', `${validRecords.length} जुने पाणी नमुने सिस्टीममध्ये यशस्वीरित्या इम्पोर्ट केले.`, user);
    saveNwbdcpDbToDisk();
  }

  return {
    success: validRecords.length > 0,
    importedCount: validRecords.length,
    duplicateCount: duplicateRecords.length,
    invalidCount: invalidRecords.length,
    validRecords,
    duplicateRecords,
    invalidRecords,
    message: `✅ ${validRecords.length} जुने पाणी नमुने यशस्वीरित्या सिस्टीममध्ये सेव्ह झाले! (${duplicateRecords.length} दुबार व ${invalidRecords.length} अवैध नोंदी वगळल्या)`
  };
}

// =========================================================================
// 8. BLEACHING POWDER SAMPLES (TCL) WORKFLOW (ISOLATED testType = 'BP')
// =========================================================================
function normalizeBleachingEntry(raw = {}) {
  const subcenter = String(raw.subcenter || '').trim();
  const gramPanchayat = String(raw.gramPanchayat || '').trim();
  const collectionDate = String(raw.collectionDate || '').trim().slice(0, 10);
  const dispatchDate = String(raw.dispatchDate || raw.sentDate || '').trim().slice(0, 10);
  const companyName = String(raw.companyName || '').trim();
  const brandName = String(raw.brandName || '').trim();
  const batchNo = String(raw.batchNo || '').trim();
  const mfdDate = String(raw.mfdDate || raw.mfd || '').trim();
  const expDate = String(raw.expDate || raw.exp || '').trim();
  const labName = String(raw.labName || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर').trim();
  const dispatchedBy = String(raw.dispatchedBy || 'वैद्यकीय अधिकारी, प्रा.आ.केंद्र भादा').trim();
  const remarks = String(raw.remarks || '').trim();
  return { subcenter, gramPanchayat, collectionDate, dispatchDate, companyName, brandName, batchNo, mfdDate, expDate, labName, dispatchedBy, remarks };
}

export function dispatchBleachingPowderSamples(payload, user = "System") {
  const rawPayload = payload && typeof payload === 'object' ? payload : {};
  const hasArraySamples = Array.isArray(rawPayload.samples) && rawPayload.samples.length > 0;
  const items = hasArraySamples ? rawPayload.samples : [rawPayload];
  const sharedDefaults = hasArraySamples ? {
    subcenter: rawPayload.subcenter,
    collectionDate: rawPayload.collectionDate,
    dispatchDate: rawPayload.dispatchDate || rawPayload.sentDate,
    companyName: rawPayload.companyName,
    brandName: rawPayload.brandName,
    batchNo: rawPayload.batchNo,
    mfdDate: rawPayload.mfdDate || rawPayload.mfd,
    expDate: rawPayload.expDate || rawPayload.exp,
    labName: rawPayload.labName,
    dispatchedBy: rawPayload.dispatchedBy,
    remarks: rawPayload.remarks
  } : {};

  const pickNonEmpty = (base, override) => {
    const out = { ...(base || {}) };
    Object.entries(override || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        out[k] = v;
      }
    });
    return out;
  };

  const createdRecords = [];
  const skippedDuplicates = [];
  const norm = (val) => String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const buildBpSourceId = (sc, gp, batch) => {
    const key = `${norm(sc)}|${norm(gp)}|${norm(batch)}`;
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++) {
      hash ^= key.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const hex = (hash >>> 0).toString(16).padStart(8, '0');
    const slug = String(batch || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28) || 'BATCH';
    return `BP_${slug}_${hex}`;
  };

  for (const rawItem of items) {
    const mergedItem = hasArraySamples ? pickNonEmpty(sharedDefaults, rawItem) : rawItem;
    const entry = normalizeBleachingEntry(mergedItem);
    if (!entry.subcenter) return { success: false, message: "⚠️ कृपया उपकेंद्र (Subcenter) निवडा." };
    if (!entry.gramPanchayat) return { success: false, message: "⚠️ कृपया ग्रामपंचायत (Grampanchayat) प्रविष्ट करा." };
    if (!entry.collectionDate) return { success: false, message: "⚠️ कृपया नमुना संकलन दिनांक (Date of Collection) निवडा." };
    if (!entry.dispatchDate) return { success: false, message: "⚠️ कृपया पाठवणी दिनांक (Date of Sent) निवडा." };
    if (entry.dispatchDate < entry.collectionDate) {
      return { success: false, message: "⚠️ पाठवणी दिनांक संकलन दिनांकापेक्षा आधीचा असू शकत नाही." };
    }
    if (!entry.companyName) return { success: false, message: "⚠️ कृपया कंपनीचे नाव (Company Name) प्रविष्ट करा." };
    if (!entry.brandName) return { success: false, message: "⚠️ कृपया ब्रँडचे नाव (Brand Name) प्रविष्ट करा." };
    if (!entry.batchNo) return { success: false, message: "⚠️ कृपया बॅच क्रमांक (Batch No.) प्रविष्ट करा." };
    if (entry.mfdDate && entry.expDate && entry.expDate < entry.mfdDate) {
      return { success: false, message: "⚠️ EXP दिनांक MFD दिनांकापेक्षा आधीचा असू शकत नाही." };
    }

    const dup = nwbdcpSampleDispatches.find(d => {
      if (getSampleTestType(d) !== 'BP') return false;
      if (String(d.dispatchDate || '').slice(0, 10) !== entry.dispatchDate) return false;
      const bd = d.bleachingData || {};
      return norm(d.subcenter) === norm(entry.subcenter) &&
        norm(d.gramPanchayat || bd.gramPanchayat) === norm(entry.gramPanchayat) &&
        norm(bd.batchNo || d.sourceCode) === norm(entry.batchNo);
    });

    if (dup) {
      skippedDuplicates.push({
        subcenter: entry.subcenter,
        gramPanchayat: entry.gramPanchayat,
        batchNo: entry.batchNo,
        existingSampleId: dup.sampleId || ''
      });
      continue;
    }

    const existingForDate = nwbdcpSampleDispatches.filter(d =>
      String(d.dispatchDate || '').slice(0, 10) === entry.dispatchDate && getSampleTestType(d) === 'BP'
    );
    let maxSrNo = 0;
    existingForDate.forEach(d => {
      const sNo = parseInt(d.dispatchSrNo, 10);
      if (!isNaN(sNo) && sNo > maxSrNo) maxSrNo = sNo;
    });
    const nextSrNo = maxSrNo + 1;
    const sampleId = generateUniqueSampleId(entry.dispatchDate, 'BP');
    const bleachingData = {
      subcenter: entry.subcenter,
      gramPanchayat: entry.gramPanchayat,
      companyName: entry.companyName,
      brandName: entry.brandName,
      batchNo: entry.batchNo,
      mfdDate: entry.mfdDate,
      expDate: entry.expDate,
      chlorinePercent: null,
      result: SAMPLE_STATUSES.AWAITED
    };

    const record = {
      sampleId,
      testType: 'BP',
      dispatchSrNo: nextSrNo,
      sourceId: buildBpSourceId(entry.subcenter, entry.gramPanchayat, entry.batchNo),
      sourceCode: entry.batchNo,
      subcenter: entry.subcenter,
      gramPanchayat: entry.gramPanchayat,
      village: entry.gramPanchayat,
      sourceName: `${entry.companyName} — ${entry.brandName}`,
      sourceType: 'ब्लीचिंग पावडर (TCL)',
      ownership: 'शासकीय',
      location: `बॅच: ${entry.batchNo}`,
      collectionDate: entry.collectionDate,
      dispatchDate: entry.dispatchDate,
      labName: entry.labName,
      dispatchedBy: entry.dispatchedBy,
      remarks: entry.remarks,
      status: SAMPLE_STATUSES.DISPATCHED,
      result: SAMPLE_STATUSES.AWAITED,
      reportReceivedDate: '',
      labRefNo: '',
      labRemarks: '',
      bleachingData,
      createdDate: new Date().toISOString(),
      createdBy: user,
      history: [{
        action: 'BP_DISPATCHED',
        testType: 'BP',
        dispatchSrNo: nextSrNo,
        status: SAMPLE_STATUSES.DISPATCHED,
        date: entry.dispatchDate,
        by: user,
        bleachingData: { ...bleachingData },
        notes: `ब्लीचिंग पावडर नमुना नोंदवला: ${entry.companyName} / ${entry.brandName} (Batch: ${entry.batchNo})`
      }]
    };

    nwbdcpSampleDispatches.push(record);
    createdRecords.push(record);
  }

  if (createdRecords.length === 0) {
    return {
      success: false,
      skippedCount: skippedDuplicates.length,
      skippedDuplicates,
      message: "⚠️ या ग्रामपंचायत व बॅच क्रमांकाचा ब्लीचिंग पावडर नमुना या तारखेला आधीच नोंदवला आहे."
    };
  }

  addNwbdcpAuditLog(
    'DISPATCH_BLEACHING_POWDER',
    `${createdRecords.length} ब्लीचिंग पावडर नमुने नोंदवले (${createdRecords.map(r => r.sampleId).join(', ')})`,
    user
  );
  saveNwbdcpDbToDisk();

  const noun = createdRecords.length === 1 ? 'नमुना' : 'नमुने';
  return {
    success: true,
    message: skippedDuplicates.length > 0
      ? `✅ ${createdRecords.length} ब्लीचिंग पावडर ${noun} नोंदवले (${skippedDuplicates.length} दुबार टाळले).`
      : `✅ ${createdRecords.length} ब्लीचिंग पावडर ${noun} यशस्वीरित्या जतन झाले!`,
    samples: createdRecords,
    dispatchedCount: createdRecords.length,
    skippedCount: skippedDuplicates.length,
    skippedDuplicates
  };
}

export function updateBleachingPowderResult(payload, user = "System") {
  const {
    sampleId = '',
    reportReceivedDate = '',
    chlorinePercent = '',
    result = '',
    labRefNo = '',
    labRemarks = '',
    reportCopy = null
  } = payload || {};

  const sample = nwbdcpSampleDispatches.find(d => d.sampleId === sampleId && getSampleTestType(d) === 'BP');
  if (!sample) {
    return { success: false, message: "⚠️ ब्लीचिंग पावडर नमुना सापडला नाही." };
  }
  if (!reportReceivedDate) {
    return { success: false, message: "⚠️ कृपया अहवाल प्राप्ती दिनांक निवडा." };
  }

  const parsedPct = chlorinePercent === '' || chlorinePercent === null || chlorinePercent === undefined
    ? NaN
    : Number(chlorinePercent);
  if (!Number.isFinite(parsedPct) || parsedPct < 0 || parsedPct > 100) {
    return { success: false, message: "⚠️ कृपया % क्लोरीन (0 ते 100 मधील) योग्य संख्या प्रविष्ट करा." };
  }

  const cleanResult = String(result || '').trim();
  if (cleanResult !== BLEACHING_RESULTS.FIT && cleanResult !== BLEACHING_RESULTS.UNFIT) {
    return { success: false, message: "⚠️ कृपया निकाल निवडा: 'योग्य' किंवा 'अयोग्य'." };
  }

  const cleanDate = String(reportReceivedDate).slice(0, 10);
  const roundedPct = Math.round(parsedPct * 100) / 100;

  sample.reportReceivedDate = cleanDate;
  sample.result = cleanResult;
  sample.labRefNo = String(labRefNo || '').trim() || sample.labRefNo || '';
  sample.labRemarks = String(labRemarks || '').trim();

  if (reportCopy && (reportCopy.reportFileUrl || reportCopy.storageObjectId)) {
    sample.reportFileName = reportCopy.reportFileName || '';
    sample.reportFileUrl = reportCopy.reportFileUrl || '';
    sample.reportFileType = reportCopy.reportFileType || '';
    sample.reportFileSize = reportCopy.reportFileSize || '';
    sample.reportUploadedAt = reportCopy.reportUploadedAt || new Date().toISOString();
    sample.reportUploadedBy = reportCopy.reportUploadedBy || user;
    sample.storageProvider = reportCopy.storageProvider || 'GOOGLE_DRIVE';
    sample.storageObjectId = reportCopy.storageObjectId || '';
  }

  const updatedBleachingData = {
    ...(sample.bleachingData || {}),
    chlorinePercent: roundedPct,
    result: cleanResult
  };
  sample.bleachingData = updatedBleachingData;
  sample.status = (sample.reportFileUrl || sample.storageObjectId) ? 'अहवाल अपडेट पूर्ण' : 'अहवाल प्राप्त';
  sample.updatedDate = new Date().toISOString();
  sample.updatedBy = user;

  if (!Array.isArray(sample.history)) sample.history = [];
  sample.history.push({
    action: 'BP_RESULT',
    testType: 'BP',
    status: sample.status,
    result: cleanResult,
    date: cleanDate,
    by: user,
    reportFileName: sample.reportFileName || null,
    reportFileUrl: sample.reportFileUrl || null,
    bleachingData: { ...updatedBleachingData },
    notes: `ब्लीचिंग पावडर निकाल: क्लोरीन ${roundedPct}% — ${cleanResult}`
  });

  addNwbdcpAuditLog(
    'UPDATE_BLEACHING_RESULT',
    `${sample.sampleId}: क्लोरीन ${roundedPct}% (${cleanResult})`,
    user
  );
  saveNwbdcpDbToDisk();

  return {
    success: true,
    message: `✅ ${sample.sampleId} चा निकाल जतन झाला (${roundedPct}% क्लोरीन — ${cleanResult})!`,
    sample
  };
}

