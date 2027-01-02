(function (global) {
  'use strict';

  const MONTH_SPECS_2026 = [
    { name: 'जानेवारी २०२६', days: 31, f1EndDay: 15 },
    { name: 'फेब्रुवारी २०२६', days: 28, f1EndDay: 14 },
    { name: 'मार्च २०२६', days: 31, f1EndDay: 15 },
    { name: 'एप्रिल २०२६', days: 30, f1EndDay: 15 },
    { name: 'मे २०२६', days: 31, f1EndDay: 15 },
    { name: 'जून २०२६', days: 30, f1EndDay: 15 },
    { name: 'जुलै २०२६', days: 31, f1EndDay: 15 },
    { name: 'ऑगस्ट २०२६', days: 31, f1EndDay: 15 },
    { name: 'सप्टेंबर २०२६', days: 30, f1EndDay: 15 },
    { name: 'ऑक्टोबर २०२६', days: 31, f1EndDay: 15 },
    { name: 'नोव्हेंबर २०२६', days: 30, f1EndDay: 15 },
    { name: 'डिसेंबर २०२६', days: 31, f1EndDay: 15 }
  ];

  const MARATHI_MONTH_NAMES = [
    'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
    'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
  ];

  const ENG_MONTH_KEYS = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11
  };

  function toAsciiDigits(str) {
    if (str == null) return '';
    const devanagari = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
    return String(str).replace(/[०-९]/g, d => {
      const idx = devanagari.indexOf(d);
      return idx >= 0 ? String(idx) : d;
    });
  }

  function toDevanagariDigits(val) {
    const devanagari = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
    return String(val == null ? '' : val).replace(/[0-9]/g, d => devanagari[parseInt(d, 10)] || d);
  }

  function parseMonthAndYear(input) {
    if (!input) return null;
    if (typeof input === 'object' && !(input instanceof Date)) {
      const yNum = parseInt(toAsciiDigits(input.year), 10);
      const label = `${input.month || input.name || ''} ${!isNaN(yNum) ? yNum : ''}`.trim();
      return parseMonthAndYear(label);
    }
    const raw = toAsciiDigits(String(input).trim());
    if (!raw) return null;

    // Match YYYY-MM
    const isoMatch = raw.match(/^(20\d{2})[-/](\d{1,2})$/);
    if (isoMatch) {
      const year = parseInt(isoMatch[1], 10);
      const mIdx = parseInt(isoMatch[2], 10) - 1;
      if (mIdx >= 0 && mIdx <= 11) {
        return { monthIndex: mIdx, year, name: `${MARATHI_MONTH_NAMES[mIdx]} ${toDevanagariDigits(year)}` };
      }
    }

    const yearMatch = raw.match(/\b(20\d{2})\b/);
    const year = yearMatch ? parseInt(yearMatch[1], 10) : 2026;

    // Match Marathi month name
    let monthIndex = MARATHI_MONTH_NAMES.findIndex(mn => raw.includes(mn));
    if (monthIndex === -1) {
      const lower = raw.toLowerCase();
      for (const [k, idx] of Object.entries(ENG_MONTH_KEYS)) {
        if (lower.includes(k)) {
          monthIndex = idx;
          break;
        }
      }
    }
    if (monthIndex === -1) return null;

    return {
      monthIndex,
      year,
      name: `${MARATHI_MONTH_NAMES[monthIndex]} ${toDevanagariDigits(year)}`
    };
  }

  function getMonthsListForYear(year) {
    const y = parseInt(toAsciiDigits(year), 10) || 2026;
    const yDev = toDevanagariDigits(y);
    return MARATHI_MONTH_NAMES.map(m => `${m} ${yDev}`);
  }

  function getChronologicalMonthsList(monthMaster, startYear = 2026, endYear = null) {
    const nowYear = new Date().getFullYear();
    const minEndYear = Math.max(2027, nowYear, parseInt(toAsciiDigits(endYear), 10) || 2027);
    const yearSet = new Set();
    for (let y = startYear; y <= minEndYear; y++) yearSet.add(y);

    const seenKeys = new Map();
    for (const y of Array.from(yearSet).sort((a, b) => a - b)) {
      const yDev = toDevanagariDigits(y);
      MARATHI_MONTH_NAMES.forEach((mName, mIdx) => {
        const key = `${y}-${String(mIdx).padStart(2, '0')}`;
        seenKeys.set(key, `${mName} ${yDev}`);
      });
    }

    (Array.isArray(monthMaster) ? monthMaster : []).forEach(m => {
      const rawName = typeof m === 'string' ? m : (m && m.name);
      const p = parseMonthAndYear(rawName);
      if (p && p.year >= 2026 && p.year <= 2035) {
        const key = `${p.year}-${String(p.monthIndex).padStart(2, '0')}`;
        if (!seenKeys.has(key)) seenKeys.set(key, p.name);
      }
    });

    return Array.from(seenKeys.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, label]) => label);
  }

  function getDefaultMonthName(monthsList = null, refDate = null) {
    const isDateObj = refDate && (refDate instanceof Date || Object.prototype.toString.call(refDate) === '[object Date]');
    const d = (isDateObj && !isNaN(refDate.getTime())) ? refDate : new Date();
    const curYear = d.getFullYear();
    const curIdx = d.getMonth();
    const expectedLabel = `${MARATHI_MONTH_NAMES[curIdx]} ${toDevanagariDigits(curYear)}`;
    const list = Array.isArray(monthsList) && monthsList.length > 0
      ? monthsList
      : getChronologicalMonthsList(null, 2026, Math.max(2027, curYear));

    const match = list.find(item => {
      const p = parseMonthAndYear(typeof item === 'string' ? item : (item && item.name));
      return p && p.year === curYear && p.monthIndex === curIdx;
    });
    if (match) {
      return typeof match === 'string' ? match : (match.name || expectedLabel);
    }
    return expectedLabel;
  }

  function getAvailableReportYears(monthMaster, bsDataEntry, dengueEntries) {
    const curYear = new Date().getFullYear();
    const yearSet = new Set([Math.max(2027, curYear), 2026, 2025]);
    (Array.isArray(monthMaster) ? monthMaster : []).forEach(m => {
      const p = parseMonthAndYear(m && m.name);
      if (p && p.year >= 2020 && p.year <= 2035) yearSet.add(p.year);
    });
    (Array.isArray(bsDataEntry) ? bsDataEntry : []).forEach(r => {
      const d = parseDateSafe(Array.isArray(r) ? r[1] : null);
      if (d && d.getFullYear() >= 2020 && d.getFullYear() <= 2035) yearSet.add(d.getFullYear());
    });
    (Array.isArray(dengueEntries) ? dengueEntries : []).forEach(e => {
      const d = parseDateSafe(e && (e.dateCollection || e.dateOnset || e.createdAt));
      if (d && d.getFullYear() >= 2020 && d.getFullYear() <= 2035) yearSet.add(d.getFullYear());
    });
    return Array.from(yearSet).sort((a, b) => b - a);
  }

  function resolveMonthEntry(monthMaster, selectedMonthDisplay) {
    const mList = Array.isArray(monthMaster) ? monthMaster : [];
    const parsed = parseMonthAndYear(selectedMonthDisplay);
    const normExact = (s) => toAsciiDigits(String(s || '')).replace(/\s+/g, '').toLowerCase().trim();

    let matched = mList.find(m => m && normExact(m.name) === normExact(selectedMonthDisplay));
    if (!matched && parsed) {
      matched = mList.find(m => {
        const pm = parseMonthAndYear(m && m.name);
        return pm && pm.year === parsed.year && pm.monthIndex === parsed.monthIndex;
      });
    }

    if (matched) {
      const pm = parseMonthAndYear(matched.name) || parsed || { year: 2026, monthIndex: 0, name: matched.name };
      const startRaw = parseDateSafe(matched.f1Start) || new Date(pm.year, pm.monthIndex, 1);
      const endRaw = parseDateSafe(matched.f2End) || new Date(pm.year, pm.monthIndex + 1, 0);
      const startDate = new Date(startRaw.getFullYear(), startRaw.getMonth(), startRaw.getDate(), 0, 0, 0, 0);
      const endDate = new Date(endRaw.getFullYear(), endRaw.getMonth(), endRaw.getDate(), 23, 59, 59, 999);
      const yearStart = new Date(pm.year, 0, 1, 0, 0, 0, 0);
      const priorMonths = mList.filter(m => {
        const p = parseMonthAndYear(m && m.name);
        return p && p.year === pm.year && p.monthIndex < pm.monthIndex;
      }).sort((a, b) => (parseMonthAndYear(a.name)?.monthIndex || 0) - (parseMonthAndYear(b.name)?.monthIndex || 0));
      return {
        monthObj: matched,
        year: pm.year,
        monthIndex: pm.monthIndex,
        startDate,
        endDate,
        yearStart,
        priorMonths,
        isSynthetic: false
      };
    }

    if (!parsed) return null;

    const { year, monthIndex, name } = parsed;
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
    const f1EndDay = monthIndex === 1 ? (isLeap ? 15 : 14) : 15;
    const startDate = new Date(year, monthIndex, 1, 0, 0, 0, 0);
    const f1End = new Date(year, monthIndex, f1EndDay, 23, 59, 59, 999);
    const f2Start = new Date(year, monthIndex, f1EndDay + 1, 0, 0, 0, 0);
    const endDate = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999);
    const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);

    const synthetic = {
      name,
      sortOrder: monthIndex + 1,
      f1Start: startDate,
      f1End,
      f2Start,
      f2End: endDate,
      newOpd: 0,
      progNewOpd: 0,
      mpwFn1: 0,
      mpwFn2: 0,
      mpwHomeVisits: 0,
      progMpwFn1: 0,
      progMpwFn2: 0,
      anmFn1: 0,
      anmFn2: 0,
      anmHomeVisits: 0,
      progAnmFn1: 0,
      progAnmFn2: 0,
      ashaHomeVisits: 0,
      feverCases: 0,
      progFeverCases: 0,
      bloodSmears: 0,
      progBloodSmears: 0,
      treatedCases: 0,
      progTreatedCases: 0,
      chloroquineSpent: 0,
      progChloroquineSpent: 0,
      isSynthetic: true
    };
    const priorMonths = mList.filter(m => {
      const p = parseMonthAndYear(m && m.name);
      return p && p.year === year && p.monthIndex < monthIndex;
    }).sort((a, b) => (parseMonthAndYear(a.name)?.monthIndex || 0) - (parseMonthAndYear(b.name)?.monthIndex || 0));

    return {
      monthObj: synthetic,
      year,
      monthIndex,
      startDate,
      endDate,
      yearStart,
      priorMonths,
      isSynthetic: true
    };
  }

  function toInt(v, def = 0) {
    const n = parseInt(v, 10);
    return isNaN(n) ? def : n;
  }

  function cleanStr(s) {
    return String(s || '').trim();
  }

  function cleanNorm(s) {
    return String(s || '').replace(/[\s.\-_]/g, '').toLowerCase();
  }

  function createDefaultMonthMaster2026() {
    return MONTH_SPECS_2026.map((m, idx) => ({
      name: m.name,
      f1Start: new Date(2026, idx, 1),
      f1End: new Date(2026, idx, m.f1EndDay),
      f2Start: new Date(2026, idx, m.f1EndDay + 1),
      f2End: new Date(2026, idx, m.days, 23, 59, 59),
      newOpd: 0, progNewOpd: 0,
      mpwFn1: 0, mpwFn2: 0, mpwHomeVisits: 0,
      progMpwFn1: 0, progMpwFn2: 0, progMpwHomeVisits: 0,
      anmFn1: 0, anmFn2: 0, anmHomeVisits: 0,
      progAnmFn1: 0, progAnmFn2: 0, progAnmHomeVisits: 0,
      ashaHomeVisits: 0, progAshaHomeVisits: 0,
      feverCases: 0, progFeverCases: 0,
      bloodSmears: 0, progBloodSmears: 0,
      bloodSmearsManual: false,
      treatedCases: 0, progTreatedCases: 0,
      chloroquineSpent: 0, progChloroquineSpent: 0
    }));
  }

  function parseDateSafe(val) {
    if (!val) return null;
    if (val instanceof Date) return isNaN(val.getTime()) ? null : new Date(val.getTime());
    const s = toAsciiDigits(String(val).trim());
    const mIso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (mIso) return new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0);
    const mDmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
    if (mDmy) {
      let y = parseInt(mDmy[3], 10);
      if (y < 100) y += 2000;
      return new Date(y, parseInt(mDmy[2], 10) - 1, parseInt(mDmy[1], 10), 12, 0, 0);
    }
    const d = new Date(s);
    return isNaN(d.getTime()) ? null : d;
  }

  function parseIndianDate(str, fallbackId = '') {
    if (str instanceof Date && !isNaN(str.getTime())) return new Date(str.getTime());
    if (fallbackId && typeof fallbackId === 'string') {
      const idMatch = fallbackId.match(/BS_(\d{4})(\d{2})(\d{2})_/);
      if (idMatch) {
        return new Date(parseInt(idMatch[1], 10), parseInt(idMatch[2], 10) - 1, parseInt(idMatch[3], 10), 12, 0, 0);
      }
    }
    const d = parseDateSafe(str);
    return d || new Date();
  }

  function validateDateDdMmYyyy(rawDate, uniqueId = '') {
    if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
      const dd = String(rawDate.getDate()).padStart(2, '0');
      const mm = String(rawDate.getMonth() + 1).padStart(2, '0');
      const yyyy = rawDate.getFullYear();
      return {
        isValid: true,
        isStrictDdMmYyyy: true,
        isAutoNormalized: false,
        normalized: `${dd}-${mm}-${yyyy}`,
        parsedDate: rawDate
      };
    }

    const s = toAsciiDigits(String(rawDate || '').trim());
    if (!s && uniqueId) {
      const idMatch = String(uniqueId).match(/BS_(\d{4})(\d{2})(\d{2})_/);
      if (idMatch) {
        const y = parseInt(idMatch[1], 10);
        const m = parseInt(idMatch[2], 10);
        const d = parseInt(idMatch[3], 10);
        return {
          isValid: true,
          isStrictDdMmYyyy: false,
          isAutoNormalized: true,
          normalized: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
          parsedDate: new Date(y, m - 1, d, 12, 0, 0)
        };
      }
    }

    const dmy4 = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (dmy4) {
      const d = parseInt(dmy4[1], 10);
      const m = parseInt(dmy4[2], 10);
      const y = parseInt(dmy4[3], 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1990 && y <= 2100) {
        const strict = /^\d{2}-\d{2}-\d{4}$/.test(s);
        return {
          isValid: true,
          isStrictDdMmYyyy: strict,
          isAutoNormalized: !strict,
          normalized: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
          parsedDate: new Date(y, m - 1, d, 12, 0, 0)
        };
      }
    }

    const ymd4 = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (ymd4) {
      const y = parseInt(ymd4[1], 10);
      const m = parseInt(ymd4[2], 10);
      const d = parseInt(ymd4[3], 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1990 && y <= 2100) {
        return {
          isValid: true,
          isStrictDdMmYyyy: false,
          isAutoNormalized: true,
          normalized: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
          parsedDate: new Date(y, m - 1, d, 12, 0, 0)
        };
      }
    }

    const dmy2 = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/);
    if (dmy2) {
      const d = parseInt(dmy2[1], 10);
      const m = parseInt(dmy2[2], 10);
      const y = 2000 + parseInt(dmy2[3], 10);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
        return {
          isValid: true,
          isStrictDdMmYyyy: false,
          isAutoNormalized: true,
          normalized: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
          parsedDate: new Date(y, m - 1, d, 12, 0, 0)
        };
      }
    }

    const fallback = parseIndianDate(rawDate, uniqueId);
    const dd = String(fallback.getDate()).padStart(2, '0');
    const mm = String(fallback.getMonth() + 1).padStart(2, '0');
    const yyyy = fallback.getFullYear();
    return {
      isValid: false,
      isStrictDdMmYyyy: false,
      isAutoNormalized: false,
      normalized: `${dd}-${mm}-${yyyy}`,
      parsedDate: fallback
    };
  }

  function formatDateDisplay(val) {
    const d = parseDateSafe(val);
    if (!d) return String(val || '');
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  function formatDateDash(val) {
    const d = parseDateSafe(val);
    if (!d) return String(val || '');
    return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  }

  function formatDateIso(val, fallbackIso = null) {
    const d = parseDateSafe(val);
    if (!d) return fallbackIso;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function parseSpreadsheetRows(csvText) {
    if (!csvText || typeof csvText !== 'string') return [];
    const text = csvText.replace(/^\uFEFF/, '').trim();
    if (!text) return [];
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    if (lines.length === 0) return [];

    let delimiter = ',';
    const tabCount = (lines[0].match(/\t/g) || []).length;
    const semiCount = (lines[0].match(/;/g) || []).length;
    const commaCount = (lines[0].match(/,/g) || []).length;
    if (tabCount > commaCount && tabCount >= semiCount) delimiter = '\t';
    else if (semiCount > commaCount) delimiter = ';';

    return lines.map(line => {
      let inQuotes = false;
      let token = '';
      const cols = [];
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (inQuotes && line[i + 1] === '"') {
            token += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (c === delimiter && !inQuotes) {
          cols.push(toAsciiDigits(token.replace(/^"|"$/g, '').trim()));
          token = '';
        } else {
          token += c;
        }
      }
      cols.push(toAsciiDigits(token.replace(/^"|"$/g, '').trim()));
      return cols;
    });
  }

  function deriveEmpCategory(designation = '', explicit = '') {
    if (explicit) return String(explicit);
    const d = String(designation || '');
    const low = d.toLowerCase();
    if (d.includes('आशा') || low.includes('asha')) return 'ASHA';
    if (d.includes('सेविका') || low.includes('anm')) return 'ANM';
    if (d.includes('वैद्यकीय') || d.includes('प्रा.आ.केंद्र') || low.includes('opd') || low.includes('mo')) return 'MO';
    return 'MPW';
  }

  function syncMasterDataFromEmployees(employees) {
    return (employees || []).map(e => ({
      id: e.id || '',
      upkendra: e.upkendra || '',
      employeeName: e.employeeName || '',
      designation: e.designation || '',
      category: deriveEmpCategory(e.designation, e.category),
      bsCode: e.bsCode || '',
      mobile: e.mobile || '',
      startDate: e.startDate || '',
      villageList: Array.isArray(e.villageList) ? [...e.villageList] : []
    }));
  }

  function isOpdEntry(upkendra, employeeName, designation, bsCode) {
    const code = String(bsCode || '').toUpperCase().trim();
    const up = String(upkendra || '').toLowerCase();
    const emp = String(employeeName || '').toLowerCase();
    const des = String(designation || '').toLowerCase();
    return (
      code === '54P' ||
      code.startsWith('54P') ||
      code.includes('54P') ||
      up.includes('opd') || up.includes('दवाखाना') || up.includes('बाह्य') || up.includes('प्रा.आ.केंद्र') ||
      emp.includes('opd') || emp.includes('ओपीडी') || emp.includes('वैद्यकीय') || emp.includes('mo') || emp.includes('बाह्य') ||
      des.includes('वैद्यकीय') || des.includes('mo') || des.includes('opd') || des.includes('ओपीडी') || des.includes('बाह्य') || des.includes('प्रा.आ.केंद्र')
    );
  }

  function extractBsCodeFromId(uniqueId) {
    const parts = String(uniqueId || '').split('_');
    if (parts.length >= 3 && parts[0] === 'BS') return parts[2];
    return '';
  }

  function ensureMonthRanges(monthMaster) {
    const list = (Array.isArray(monthMaster) && monthMaster.length > 0)
      ? monthMaster
      : createDefaultMonthMaster2026();
    list.forEach((m, idx) => {
      if (!m) return;
      if (!m.f1Start) {
        const parsed = parseMonthAndYear(m.name);
        const year = parsed ? parsed.year : 2026;
        const mIdx = parsed ? parsed.monthIndex : (idx % 12);
        const isLeap = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        const specDays = (MONTH_SPECS_2026[mIdx] && MONTH_SPECS_2026[mIdx].days) || 30;
        const days = mIdx === 1 ? (isLeap ? 29 : 28) : specDays;
        const f1EndDay = mIdx === 1 ? (isLeap ? 15 : 14) : 15;
        m.f1Start = new Date(year, mIdx, 1);
        m.f1End = new Date(year, mIdx, f1EndDay);
        m.f2Start = new Date(year, mIdx, f1EndDay + 1);
        m.f2End = new Date(year, mIdx, days, 23, 59, 59);
      }
    });
    return list;
  }

  function recalculateAllMonthProgressives(monthMaster) {
    const list = ensureMonthRanges(monthMaster);
    const byYear = new Map();
    list.forEach((m, idx) => {
      if (!m) return;
      const parsed = parseMonthAndYear(m.name);
      const year = parsed ? parsed.year : 2026;
      const monthIndex = parsed ? parsed.monthIndex : idx;
      if (!byYear.has(year)) byYear.set(year, []);
      byYear.get(year).push({ m, monthIndex });
    });

    byYear.forEach(entries => {
      entries.sort((a, b) => a.monthIndex - b.monthIndex);
      let priorOpd = 0, priorFever = 0, priorSmears = 0, priorTreated = 0, priorCq = 0;
      let priorMpwFn1 = 0, priorMpwFn2 = 0, priorMpw = 0;
      let priorAnmFn1 = 0, priorAnmFn2 = 0, priorAnm = 0;
      let priorAsha = 0;

      entries.forEach(({ m }) => {
        m.priorOpdSum = priorOpd;
        m.priorFeverSum = priorFever;
        m.priorSmearsSum = priorSmears;
        m.priorTreatedSum = priorTreated;
        m.priorCqSum = priorCq;
        m.priorMpwFn1Sum = priorMpwFn1;
        m.priorMpwFn2Sum = priorMpwFn2;
        m.priorMpwSum = priorMpw;
        m.priorAnmFn1Sum = priorAnmFn1;
        m.priorAnmFn2Sum = priorAnmFn2;
        m.priorAnmSum = priorAnm;
        m.priorAshaSum = priorAsha;

        const opdRaw = m.newOpd != null ? m.newOpd : (m.opd != null ? m.opd : 0);
        const opd = Math.max(0, toInt(opdRaw, 0));
        m.newOpd = opd;
        m.opd = opd;
        const smears = Math.max(0, m.bloodSmears != null ? toInt(m.bloodSmears, 0) : toInt(m.feverCases, 0));
        m.bloodSmears = smears;
        m.feverCases = smears;
        m.treatedCases = smears;
        const cq = Math.max(0, toInt(m.chloroquineSpent != null ? m.chloroquineSpent : m.chloroquine, 0));
        m.chloroquineSpent = cq;

        const mFn1 = Math.max(0, toInt(m.mpwFn1, 0));
        const mFn2 = Math.max(0, toInt(m.mpwFn2, 0));
        const mTot = (mFn1 + mFn2 > 0) ? (mFn1 + mFn2) : Math.max(0, toInt(m.mpwHomeVisits, 0));
        m.mpwFn1 = mFn1;
        m.mpwFn2 = mFn2;
        m.mpwHomeVisits = mTot;

        const aFn1 = Math.max(0, toInt(m.anmFn1, 0));
        const aFn2 = Math.max(0, toInt(m.anmFn2, 0));
        const aTot = (aFn1 + aFn2 > 0) ? (aFn1 + aFn2) : Math.max(0, toInt(m.anmHomeVisits, 0));
        m.anmFn1 = aFn1;
        m.anmFn2 = aFn2;
        m.anmHomeVisits = aTot;

        const asha = Math.max(0, toInt(m.ashaHomeVisits, 0));

        priorOpd += opd;
        priorSmears += smears;
        priorFever = priorSmears;
        priorTreated = priorSmears;
        priorCq += cq;
        priorMpwFn1 += mFn1;
        priorMpwFn2 += mFn2;
        priorMpw += mTot;
        priorAnmFn1 += aFn1;
        priorAnmFn2 += aFn2;
        priorAnm += aTot;
        priorAsha += asha;

        m.progNewOpd = priorOpd;
        m.progOpd = priorOpd;
        m.progBloodSmears = priorSmears;
        m.progFeverCases = priorFever;
        m.progTreatedCases = priorTreated;
        m.progChloroquineSpent = priorCq;
        m.progMpwFn1 = priorMpwFn1;
        m.progMpwFn2 = priorMpwFn2;
        m.progMpwHomeVisits = priorMpw;
        m.progAnmFn1 = priorAnmFn1;
        m.progAnmFn2 = priorAnmFn2;
        m.progAnmHomeVisits = priorAnm;
        m.progAshaHomeVisits = priorAsha;
      });
    });
    return list;
  }

  function normalizeMonthIndicatorUpdate(monthMaster, indicatorData) {
    if (!indicatorData || !indicatorData.monthName) {
      return { success: false, message: 'महिना माहिती आवश्यक आहे.' };
    }
    const list = ensureMonthRanges(monthMaster);
    const resolved = resolveMonthEntry(list, indicatorData.monthName);
    if (!resolved || !resolved.monthObj) {
      return { success: false, message: `महिना '${indicatorData.monthName}' सापडला नाही.` };
    }
    const target = resolved.monthObj;
    if (resolved.isSynthetic) {
      delete target.isSynthetic;
      list.push(target);
      list.sort((a, b) => {
        const pa = parseMonthAndYear(a && a.name) || { year: 2026, monthIndex: 99 };
        const pb = parseMonthAndYear(b && b.name) || { year: 2026, monthIndex: 99 };
        if (pa.year !== pb.year) return pa.year - pb.year;
        return pa.monthIndex - pb.monthIndex;
      });
    }

    const opdIn = indicatorData.newOpd !== undefined ? indicatorData.newOpd : indicatorData.opd;
    if (opdIn !== undefined) {
      const opdVal = Math.max(0, toInt(opdIn, 0));
      target.newOpd = opdVal;
      target.opd = opdVal;
    }

    const cqIn = indicatorData.chloroquineSpent !== undefined ? indicatorData.chloroquineSpent : indicatorData.chloroquine;
    if (cqIn !== undefined) {
      target.chloroquineSpent = Math.max(0, toInt(cqIn, 0));
    }

    if (indicatorData.bloodSmears !== undefined || indicatorData.feverCases !== undefined || indicatorData.treatedCases !== undefined) {
      const bsVal = indicatorData.bloodSmears !== undefined
        ? toInt(indicatorData.bloodSmears, 0)
        : (indicatorData.feverCases !== undefined ? toInt(indicatorData.feverCases, 0) : toInt(indicatorData.treatedCases, 0));
      const cleanBs = Math.max(0, bsVal);
      target.bloodSmears = cleanBs;
      target.feverCases = cleanBs;
      target.treatedCases = cleanBs;
    }
    if (indicatorData.bloodSmearsManual !== undefined) {
      target.bloodSmearsManual = Boolean(indicatorData.bloodSmearsManual);
    }

    if (indicatorData.mpwFn1 !== undefined) target.mpwFn1 = Math.max(0, toInt(indicatorData.mpwFn1, 0));
    if (indicatorData.mpwFn2 !== undefined) target.mpwFn2 = Math.max(0, toInt(indicatorData.mpwFn2, 0));
    if (indicatorData.mpwFn1 !== undefined || indicatorData.mpwFn2 !== undefined) {
      target.mpwHomeVisits = toInt(target.mpwFn1, 0) + toInt(target.mpwFn2, 0);
    } else if (indicatorData.mpwHomeVisits !== undefined) {
      target.mpwHomeVisits = Math.max(0, toInt(indicatorData.mpwHomeVisits, 0));
    }

    if (indicatorData.anmFn1 !== undefined) target.anmFn1 = Math.max(0, toInt(indicatorData.anmFn1, 0));
    if (indicatorData.anmFn2 !== undefined) target.anmFn2 = Math.max(0, toInt(indicatorData.anmFn2, 0));
    if (indicatorData.anmFn1 !== undefined || indicatorData.anmFn2 !== undefined) {
      target.anmHomeVisits = toInt(target.anmFn1, 0) + toInt(target.anmFn2, 0);
    } else if (indicatorData.anmHomeVisits !== undefined) {
      target.anmHomeVisits = Math.max(0, toInt(indicatorData.anmHomeVisits, 0));
    }

    recalculateAllMonthProgressives(list);
    return { success: true, monthObj: target, monthMaster: list };
  }

  function reconcileVillageDetailsWithBsData(bsDataEntry, villageDetails) {
    if (!Array.isArray(bsDataEntry) || !Array.isArray(villageDetails)) return 0;
    const bsById = new Map();
    bsDataEntry.forEach(r => { if (r && r[0]) bsById.set(r[0], r); });

    const groups = new Map();
    villageDetails.forEach(v => {
      if (!v || !v[0]) return;
      if (!groups.has(v[0])) groups.set(v[0], []);
      groups.get(v[0]).push(v);
    });

    let fixed = 0;
    groups.forEach((vRows, bsId) => {
      const bsRow = bsById.get(bsId);
      if (!bsRow) return;
      const targetTotal = toInt(bsRow[9], 0);
      const currentSum = vRows.reduce((s, r) => s + toInt(r[4], 0), 0);
      if (targetTotal > 0 && currentSum !== targetTotal) {
        if (vRows.length === 1) {
          const r = vRows[0];
          const oldTotal = toInt(r[4], 0);
          const oldM = toInt(r[5], 0);
          const oldF = toInt(r[6], 0);
          r[4] = targetTotal;
          if (oldTotal > 0 && (oldM + oldF) > 0) {
            r[5] = Math.round((oldM / oldTotal) * targetTotal);
            r[6] = Math.max(0, targetTotal - r[5]);
          } else {
            r[5] = Math.floor(targetTotal * 0.5);
            r[6] = targetTotal - r[5];
          }
          fixed++;
        } else if (currentSum > 0) {
          let running = 0;
          vRows.forEach((r, idx) => {
            const orig = toInt(r[4], 0);
            const origM = toInt(r[5], 0);
            let newT = (idx === vRows.length - 1)
              ? Math.max(0, targetTotal - running)
              : Math.round((orig / currentSum) * targetTotal);
            running += newT;
            r[4] = newT;
            if (orig > 0) {
              r[5] = Math.round((origM / orig) * newT);
              r[6] = Math.max(0, newT - r[5]);
            } else {
              r[5] = Math.floor(newT * 0.5);
              r[6] = newT - r[5];
            }
          });
          fixed++;
        }
      }
    });
    return fixed;
  }

  function getOpdBsVillagewiseSummary(monthMaster, bsDataEntry, villageDetails, monthName) {
    const mList = ensureMonthRanges(monthMaster);
    const resolved = resolveMonthEntry(mList, monthName) || resolveMonthEntry(mList, mList[new Date().getMonth()]?.name || mList[0]?.name);
    const monthObj = resolved.monthObj;
    const startDate = resolved.startDate;
    const endDate = resolved.endDate;
    const yearStart = resolved.yearStart;

    const monthVillageRows = (villageDetails || []).filter(v => {
      const d = parseDateSafe(v[2]);
      return d && d >= startDate && d <= endDate;
    });
    const ytdVillageRows = (villageDetails || []).filter(v => {
      const d = parseDateSafe(v[2]);
      return d && d >= yearStart && d <= endDate;
    });
    const monthBsRows = (bsDataEntry || []).filter(r => {
      const d = parseDateSafe(r[1]);
      return d && d >= startDate && d <= endDate;
    });
    const ytdBsRows = (bsDataEntry || []).filter(r => {
      const d = parseDateSafe(r[1]);
      return d && d >= yearStart && d <= endDate;
    });

    let monthlyTotal = 0;
    let monthlyMale = 0;
    let monthlyFemale = 0;
    const monthlyVillagesMap = {};

    const addMonthlyOpdVillage = (vNameRaw, upkRaw, count, male, female) => {
      const vName = vNameRaw || 'Phc भादा';
      const upk = upkRaw || 'प्रा.आ.केंद्र';
      monthlyTotal += count;
      monthlyMale += male;
      monthlyFemale += female;
      if (!monthlyVillagesMap[vName]) {
        monthlyVillagesMap[vName] = {
          name: vName,
          villageName: vName,
          count: 0,
          total: 0,
          smears: 0,
          monthlyTotal: 0,
          male: 0,
          monthlyMale: 0,
          female: 0,
          monthlyFemale: 0,
          upkendra: upk
        };
      }
      monthlyVillagesMap[vName].count += count;
      monthlyVillagesMap[vName].total += count;
      monthlyVillagesMap[vName].smears += count;
      monthlyVillagesMap[vName].monthlyTotal += count;
      monthlyVillagesMap[vName].male += male;
      monthlyVillagesMap[vName].monthlyMale += male;
      monthlyVillagesMap[vName].female += female;
      monthlyVillagesMap[vName].monthlyFemale += female;
    };

    let foundMonthlyOpdInVillageDetails = false;
    monthVillageRows.forEach(v => {
      const bsRow = monthBsRows.find(r => r[0] === v[0]);
      const code = (bsRow && bsRow[5]) || extractBsCodeFromId(v[0]);
      const desig = (bsRow && bsRow[4]) || '';
      const upk = v[7] || (bsRow && bsRow[2]) || '';
      const vName = cleanStr(v[3]);
      const isPhcVillage = vName.toLowerCase().includes('phc') || vName.includes('प्रा.आ.केंद्र');
      if (!isOpdEntry(upk, v[1], desig, code) && !isPhcVillage) return;

      const vM = toInt(v[5], 0);
      const vF = toInt(v[6], 0);
      const count = toInt(v[4], 0) || (vM + vF);
      if (count <= 0) return;

      foundMonthlyOpdInVillageDetails = true;
      let male = vM;
      let female = vF;
      if (male + female !== count) {
        if (male + female > 0) {
          male = Math.round((vM / (vM + vF)) * count);
          female = count - male;
        } else {
          male = Math.floor(count * 0.52);
          female = count - male;
        }
      }
      addMonthlyOpdVillage(vName || 'Phc भादा', upk || 'प्रा.आ.केंद्र', count, male, female);
    });

    if (!foundMonthlyOpdInVillageDetails) {
      monthBsRows.forEach(r => {
        if (!isOpdEntry(r[2], r[3], r[4], r[5])) return;
        const count = toInt(r[9], 0);
        if (count <= 0) return;
        const male = Math.floor(count * 0.52);
        const female = count - male;
        addMonthlyOpdVillage('Phc भादा', r[2] || 'प्रा.आ.केंद्र', count, male, female);
      });
    }

    let ytdTotal = 0, ytdMale = 0, ytdFemale = 0;
    const ytdVillageIds = new Set();
    ytdVillageRows.forEach(v => {
      const bsRow = ytdBsRows.find(r => r[0] === v[0]);
      const code = (bsRow && bsRow[5]) || extractBsCodeFromId(v[0]);
      const desig = (bsRow && bsRow[4]) || '';
      const upk = v[7] || (bsRow && bsRow[2]) || '';
      const vName = cleanStr(v[3]);
      const isPhcVillage = vName.toLowerCase().includes('phc') || vName.includes('प्रा.आ.केंद्र');
      if (!isOpdEntry(upk, v[1], desig, code) && !isPhcVillage) return;
      const vM = toInt(v[5], 0);
      const vF = toInt(v[6], 0);
      const count = toInt(v[4], 0) || (vM + vF);
      if (count <= 0) return;
      if (v[0]) ytdVillageIds.add(v[0]);
      let male = vM, female = vF;
      if (male + female !== count) {
        male = (male + female > 0) ? Math.round((vM / (vM + vF)) * count) : Math.floor(count * 0.52);
        female = count - male;
      }
      ytdTotal += count;
      ytdMale += male;
      ytdFemale += female;
    });

    ytdBsRows.forEach(r => {
      if (r[0] && ytdVillageIds.has(r[0])) return;
      if (!isOpdEntry(r[2], r[3], r[4], r[5])) return;
      const count = toInt(r[9], 0);
      if (count <= 0) return;
      const male = Math.floor(count * 0.52);
      ytdTotal += count;
      ytdMale += male;
      ytdFemale += (count - male);
    });

    return {
      monthName: monthObj.name,
      monthlyTotal,
      monthlyMale,
      monthlyFemale,
      ytdTotal,
      ytdMale,
      ytdFemale,
      priorTotal: Math.max(0, ytdTotal - monthlyTotal),
      villages: Object.values(monthlyVillagesMap)
    };
  }

  function computeMonthIndicatorsData({ monthMaster, bsDataEntry, villageDetails, monthName }) {
    const mList = ensureMonthRanges(monthMaster);
    const defaultLabel = getDefaultMonthName(mList);
    const resolved = resolveMonthEntry(mList, monthName) || resolveMonthEntry(mList, defaultLabel) || resolveMonthEntry(mList, mList[0] && mList[0].name);
    const monthObj = (resolved && resolved.monthObj) || mList[0];
    const priorMonths = (resolved && resolved.priorMonths) || [];
    const opdSummary = getOpdBsVillagewiseSummary(mList, bsDataEntry, villageDetails, monthObj.name);

    if (opdSummary.monthlyTotal > 0 && (!monthObj.bloodSmears || monthObj.bloodSmears === 0 || !monthObj.bloodSmearsManual)) {
      monthObj.bloodSmears = opdSummary.monthlyTotal;
    }
    const bloodSmears = toInt(monthObj.bloodSmears, 0) || (opdSummary.monthlyTotal > 0 ? opdSummary.monthlyTotal : 0);
    monthObj.bloodSmears = bloodSmears;
    monthObj.feverCases = bloodSmears;
    monthObj.treatedCases = bloodSmears;

    recalculateAllMonthProgressives(mList);

    const priorOpdSum = monthObj.priorOpdSum != null
      ? toInt(monthObj.priorOpdSum, 0)
      : priorMonths.reduce((s, m) => s + toInt(m.newOpd != null ? m.newOpd : m.opd, 0), 0);
    const priorSmearsSum = monthObj.priorSmearsSum != null ? toInt(monthObj.priorSmearsSum, 0) : priorMonths.reduce((s, m) => s + toInt(m.bloodSmears, 0), 0);
    const priorCqSum = monthObj.priorCqSum != null ? toInt(monthObj.priorCqSum, 0) : priorMonths.reduce((s, m) => s + toInt(m.chloroquineSpent, 0), 0);

    const newOpd = Math.max(0, toInt(monthObj.newOpd != null ? monthObj.newOpd : monthObj.opd, 0));
    const progNewOpd = priorOpdSum + newOpd;
    const progBloodSmears = monthObj.progBloodSmears != null ? toInt(monthObj.progBloodSmears, 0) : (priorSmearsSum + bloodSmears);
    const chloroquineSpent = toInt(monthObj.chloroquineSpent, 0);
    const progChloroquineSpent = monthObj.progChloroquineSpent != null ? toInt(monthObj.progChloroquineSpent, 0) : (priorCqSum + chloroquineSpent);

    const mpwFn1 = toInt(monthObj.mpwFn1, 0);
    const mpwFn2 = toInt(monthObj.mpwFn2, 0);
    const mpwHomeVisits = toInt(monthObj.mpwHomeVisits, 0) || (mpwFn1 + mpwFn2);
    const progMpwFn1 = (monthObj.priorMpwFn1Sum || 0) + mpwFn1;
    const progMpwFn2 = (monthObj.priorMpwFn2Sum || 0) + mpwFn2;
    const progMpwHomeVisits = (monthObj.priorMpwSum || 0) + mpwHomeVisits;

    const anmFn1 = toInt(monthObj.anmFn1, 0);
    const anmFn2 = toInt(monthObj.anmFn2, 0);
    const anmHomeVisits = toInt(monthObj.anmHomeVisits, 0) || (anmFn1 + anmFn2);
    const progAnmFn1 = (monthObj.priorAnmFn1Sum || 0) + anmFn1;
    const progAnmFn2 = (monthObj.priorAnmFn2Sum || 0) + anmFn2;
    const progAnmHomeVisits = (monthObj.priorAnmSum || 0) + anmHomeVisits;

    return {
      success: true,
      data: {
        name: monthObj.name,
        newOpd, progNewOpd,
        feverCases: bloodSmears, progFeverCases: progBloodSmears,
        bloodSmears, progBloodSmears,
        treatedCases: bloodSmears, progTreatedCases: progBloodSmears,
        chloroquineSpent, progChloroquineSpent,
        mpwFn1, mpwFn2, mpwHomeVisits,
        progMpwFn1, progMpwFn2, progMpwHomeVisits,
        anmFn1, anmFn2, anmHomeVisits,
        progAnmFn1, progAnmFn2, progAnmHomeVisits,
        priorOpdSum,
        priorFeverSum: priorSmearsSum,
        priorSmearsSum,
        priorTreatedSum: priorSmearsSum,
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
  }

  function computeMonthlyDashboardData({ monthMaster, bsDataEntry, villageDetails, subcenterMaster, dengueEntries, selectedMonth }) {
    const mList = ensureMonthRanges(monthMaster);
    const defaultLabel = getDefaultMonthName(mList);
    const resolved = resolveMonthEntry(mList, selectedMonth) || resolveMonthEntry(mList, defaultLabel) || resolveMonthEntry(mList, mList[0] && mList[0].name);
    const mObj = (resolved && resolved.monthObj) || mList[0];
    const priorMonths = (resolved && resolved.priorMonths) || [];

    reconcileVillageDetailsWithBsData(bsDataEntry, villageDetails);
    recalculateAllMonthProgressives(mList);

    const opdSummary = getOpdBsVillagewiseSummary(mList, bsDataEntry, villageDetails, mObj.name);
    if (opdSummary.monthlyTotal > 0 && (!mObj.bloodSmears || mObj.bloodSmears === 0 || !mObj.bloodSmearsManual)) {
      mObj.bloodSmears = opdSummary.monthlyTotal;
      mObj.feverCases = opdSummary.monthlyTotal;
      mObj.treatedCases = opdSummary.monthlyTotal;
      recalculateAllMonthProgressives(mList);
    }

    const priorOpd = mObj.priorOpdSum != null
      ? toInt(mObj.priorOpdSum, 0)
      : priorMonths.reduce((s, m) => s + toInt(m.newOpd != null ? m.newOpd : m.opd, 0), 0);
    const priorSmears = mObj.priorSmearsSum != null ? toInt(mObj.priorSmearsSum, 0) : priorMonths.reduce((s, m) => s + toInt(m.bloodSmears, 0), 0);
    const priorCq = mObj.priorCqSum != null ? toInt(mObj.priorCqSum, 0) : priorMonths.reduce((s, m) => s + toInt(m.chloroquineSpent, 0), 0);

    const priorMpwFn1 = mObj.priorMpwFn1Sum != null ? toInt(mObj.priorMpwFn1Sum, 0) : priorMonths.reduce((s, m) => s + toInt(m.mpwFn1, 0), 0);
    const priorMpwFn2 = mObj.priorMpwFn2Sum != null ? toInt(mObj.priorMpwFn2Sum, 0) : priorMonths.reduce((s, m) => s + toInt(m.mpwFn2, 0), 0);
    const priorMpw = mObj.priorMpwSum != null ? toInt(mObj.priorMpwSum, 0) : (priorMpwFn1 + priorMpwFn2);

    const priorAnmFn1 = mObj.priorAnmFn1Sum != null ? toInt(mObj.priorAnmFn1Sum, 0) : priorMonths.reduce((s, m) => s + toInt(m.anmFn1, 0), 0);
    const priorAnmFn2 = mObj.priorAnmFn2Sum != null ? toInt(mObj.priorAnmFn2Sum, 0) : priorMonths.reduce((s, m) => s + toInt(m.anmFn2, 0), 0);
    const priorAnm = mObj.priorAnmSum != null ? toInt(mObj.priorAnmSum, 0) : (priorAnmFn1 + priorAnmFn2);

    const newOpd = Math.max(0, toInt(mObj.newOpd != null ? mObj.newOpd : mObj.opd, 0));
    const progNewOpd = priorOpd + newOpd;

    const bloodSmears = toInt(mObj.bloodSmears, 0) || (opdSummary.monthlyTotal > 0 ? opdSummary.monthlyTotal : 0);
    const progBloodSmears = mObj.progBloodSmears != null ? toInt(mObj.progBloodSmears, 0) : (priorSmears + bloodSmears);
    const feverCases = bloodSmears;
    const progFeverCases = progBloodSmears;
    const treatedCases = bloodSmears;
    const progTreatedCases = progBloodSmears;

    const cqMonthly = toInt(mObj.chloroquineSpent, 0);
    const progCq = mObj.progChloroquineSpent != null ? toInt(mObj.progChloroquineSpent, 0) : (priorCq + cqMonthly);

    const mpwFn1 = toInt(mObj.mpwFn1, 0);
    const mpwFn2 = toInt(mObj.mpwFn2, 0);
    const mpwTot = toInt(mObj.mpwHomeVisits, 0) || (mpwFn1 + mpwFn2);
    const progMpwFn1 = priorMpwFn1 + mpwFn1;
    const progMpwFn2 = priorMpwFn2 + mpwFn2;
    const progMpw = priorMpw + mpwTot;

    const anmFn1 = toInt(mObj.anmFn1, 0);
    const anmFn2 = toInt(mObj.anmFn2, 0);
    const anmTot = toInt(mObj.anmHomeVisits, 0) || (anmFn1 + anmFn2);
    const progAnmFn1 = priorAnmFn1 + anmFn1;
    const progAnmFn2 = priorAnmFn2 + anmFn2;
    const progAnm = priorAnm + anmTot;

    const fallbackIdx = Math.max(0, mList.indexOf(mObj));
    const startD = (resolved && resolved.startDate) || parseDateSafe(mObj.f1Start) || new Date(2026, fallbackIdx, 1);
    const endD = (resolved && resolved.endDate) || parseDateSafe(mObj.f2End) || new Date(2026, fallbackIdx + 1, 0, 23, 59, 59);
    endD.setHours(23, 59, 59, 999);

    let fieldSmears = 0;
    let opdEntriesSmears = 0;
    const scSmearsMap = {};

    (bsDataEntry || []).forEach(r => {
      const d = parseDateSafe(r[1]);
      if (d && d >= startD && d <= endD) {
        const cnt = toInt(r[9], 0);
        if (isOpdEntry(r[2], r[3], r[4], r[5])) {
          opdEntriesSmears += cnt;
        } else {
          fieldSmears += cnt;
        }
        const upk = cleanStr(r[2]) || 'भादा';
        scSmearsMap[upk] = (scSmearsMap[upk] || 0) + cnt;
      }
    });

    const totalSmears = fieldSmears + (opdEntriesSmears || bloodSmears);
    const smearFeverCoverage = feverCases > 0 ? Math.min(100, Math.round((bloodSmears / feverCases) * 100)) : 100;
    const treatmentCoverage = feverCases > 0 ? Math.min(100, Math.round((treatedCases / feverCases) * 100)) : 100;

    let dPos = 0, cPos = 0, dPending = 0;
    (dengueEntries || []).forEach(e => {
      if (e.dengueResult === 'Positive') dPos++;
      if (e.chikungunyaResult === 'Positive') cPos++;
      if (e.dengueResult === 'Pending' || e.chikungunyaResult === 'Pending') dPending++;
    });

    let progSumOpd = 0, progSumSmears = 0, progSumMpw = 0, progSumAnm = 0;
    const allMonthsData = mList.map((m, i) => {
      const mOpd = toInt(m.newOpd, 0);
      const mSmear = toInt(m.bloodSmears, 0);
      const mMpw = toInt(m.mpwHomeVisits, 0) || (toInt(m.mpwFn1, 0) + toInt(m.mpwFn2, 0));
      const mAnm = toInt(m.anmHomeVisits, 0) || (toInt(m.anmFn1, 0) + toInt(m.anmFn2, 0));
      progSumOpd += mOpd;
      progSumSmears += mSmear;
      progSumMpw += mMpw;
      progSumAnm += mAnm;
      return {
        name: m.name,
        index: i,
        newOpd: mOpd,
        progNewOpd: m.progNewOpd != null ? toInt(m.progNewOpd, 0) : progSumOpd,
        bloodSmears: mSmear,
        progBloodSmears: m.progBloodSmears != null ? toInt(m.progBloodSmears, 0) : progSumSmears,
        feverCases: mSmear,
        treatedCases: mSmear,
        chloroquineSpent: toInt(m.chloroquineSpent, 0),
        mpwHomeVisits: mMpw,
        progMpwHomeVisits: m.progMpwHomeVisits != null ? toInt(m.progMpwHomeVisits, 0) : progSumMpw,
        anmHomeVisits: mAnm,
        progAnmHomeVisits: m.progAnmHomeVisits != null ? toInt(m.progAnmHomeVisits, 0) : progSumAnm
      };
    });

    const subcenterNames = (subcenterMaster && subcenterMaster.length > 0)
      ? subcenterMaster.map(s => s.name).filter(Boolean)
      : ['भादा', 'आलमला', 'कोरंगळा', 'बोरगाव', 'भेटा', 'लखनगाव', 'शिवली'];
    const subcenterBreakdown = subcenterNames.map(sc => {
      const sm = scSmearsMap[sc] || 0;
      return {
        sc,
        target: 50,
        smears: sm,
        fever: sm,
        treated: sm,
        opd: 0,
        mpwVisits: 0,
        anmVisits: 0,
        cqSpent: 0,
        status: sm >= 50 ? 'उत्कृष्ट' : (sm > 0 ? 'सक्रिय' : 'प्रतीक्षेत')
      };
    });

    return {
      success: true,
      data: {
        selectedMonth: mObj.name,
        month: mObj.name,
        monthName: mObj.name,
        allMonths: allMonthsData,
        newOpd: { monthly: newOpd, progressive: progNewOpd, prior: priorOpd },
        feverCases: { monthly: feverCases, progressive: progFeverCases, prior: priorSmears },
        bloodSmears: { monthly: bloodSmears, progressive: progBloodSmears, prior: priorSmears },
        treatedCases: { monthly: treatedCases, progressive: progTreatedCases, prior: priorSmears },
        chloroquineSpent: { monthly: cqMonthly, progressive: progCq, prior: priorCq },
        // Keep backwards-compatible flat aliases too
        monthly: {
          opd: newOpd, feverCases, bloodSmears, treatedCases,
          chloroquineSpent: cqMonthly,
          mpwHomeVisits: mpwTot, anmHomeVisits: anmTot, totalHomeVisits: mpwTot + anmTot
        },
        progressive: {
          opd: progNewOpd, feverCases: progFeverCases, bloodSmears: progBloodSmears, treatedCases: progTreatedCases,
          chloroquineSpent: progCq,
          mpwHomeVisits: progMpw, anmHomeVisits: progAnm, totalHomeVisits: progMpw + progAnm
        },
        prior: {
          opd: priorOpd, feverCases: priorSmears, bloodSmears: priorSmears, treatedCases: priorSmears,
          chloroquineSpent: priorCq,
          mpwFn1: priorMpwFn1, mpwFn2: priorMpwFn2, mpwTot: priorMpw,
          anmFn1: priorAnmFn1, anmFn2: priorAnmFn2, anmTot: priorAnm
        },
        mpw: {
          fn1: mpwFn1, fn2: mpwFn2, monthly: mpwTot,
          progFn1: progMpwFn1, progFn2: progMpwFn2, progressive: progMpw,
          priorFn1: priorMpwFn1, priorFn2: priorMpwFn2, prior: priorMpw
        },
        anm: {
          fn1: anmFn1, fn2: anmFn2, monthly: anmTot,
          progFn1: progAnmFn1, progFn2: progAnmFn2, progressive: progAnm,
          priorFn1: priorAnmFn1, priorFn2: priorAnmFn2, prior: priorAnm
        },
        fieldSmears,
        opdSmears: opdEntriesSmears || bloodSmears,
        totalSmears,
        smearFeverCoverage,
        treatmentCoverage,
        opdVillagewise: {
          monthlyTotal: opdSummary.monthlyTotal,
          ytdTotal: opdSummary.ytdTotal,
          monthlyMale: opdSummary.monthlyMale,
          monthlyFemale: opdSummary.monthlyFemale,
          priorTotal: opdSummary.priorTotal,
          villages: opdSummary.villages
        },
        subcenterBreakdown,
        dengueSummary: {
          totalSamples: (dengueEntries || []).length,
          denguePositive: dPos,
          chikungunyaPositive: cPos,
          pendingReports: dPending
        },
        templateData: {
          month: mObj.name,
          rows: [
            { sr: 1, title: 'नवीन बाह्यरुग्ण (New OPD Patients)', m: newOpd, p: progNewOpd },
            { sr: 2, title: 'एकूण तापाचे रुग्ण (Total Fever Cases)', m: feverCases, p: progFeverCases },
            { sr: 3, title: 'घेतलेले रक्त नमुणे (Blood Smears Examined)', m: bloodSmears, p: progBloodSmears },
            { sr: 4, title: 'उपचारीत रुग्ण (Treated Fever Cases)', m: treatedCases, p: progTreatedCases },
            { sr: 5, title: 'क्लोरोक्वीन गोळ्या खर्च (Chloroquine Tablets)', m: cqMonthly, p: progCq },
            { sr: 6, title: 'आरोग्य सेवक (MPW) गृहभेटी - पंधरवडा १ व २', fn1: mpwFn1, fn2: mpwFn2, m: mpwTot, p: progMpw },
            { sr: 7, title: 'आरोग्य सेविका (ANM) गृहभेटी - पंधरवडा १ व २', fn1: anmFn1, fn2: anmFn2, m: anmTot, p: progAnm }
          ]
        }
      }
    };
  }

  function validateMonthlyReportData({ monthMaster, bsDataEntry, villageDetails, monthName }) {
    const mList = ensureMonthRanges(monthMaster);
    const resolved = resolveMonthEntry(mList, monthName);
    if (!resolved) {
      return { success: false, error: `महिना '${monthName || ''}' सापडला नाही.` };
    }
    const { monthObj, priorMonths, isSynthetic } = resolved;
    const opdSummary = getOpdBsVillagewiseSummary(mList, bsDataEntry, villageDetails, monthObj.name);
    const bloodSmears = toInt(monthObj.bloodSmears, 0);
    const feverCases = toInt(monthObj.feverCases, 0);
    const treatedCases = toInt(monthObj.treatedCases, 0);
    const newOpd = toInt(monthObj.newOpd, 0);
    const cq = toInt(monthObj.chloroquineSpent, 0);

    const priorSmears = priorMonths.reduce((s, m) => s + toInt(m.bloodSmears, 0), 0);
    const progBloodSmears = monthObj.progBloodSmears != null ? toInt(monthObj.progBloodSmears, 0) : (priorSmears + bloodSmears);
    const priorOpd = priorMonths.reduce((s, m) => s + toInt(m.newOpd, 0), 0);
    const progNewOpd = monthObj.progNewOpd != null ? toInt(monthObj.progNewOpd, 0) : (priorOpd + newOpd);

    const rule1Equal = isSynthetic ? true : (bloodSmears === feverCases && bloodSmears === treatedCases);
    const rule2OpdMatch = isSynthetic ? true : (bloodSmears === opdSummary.monthlyTotal);
    const rule3ProgMatch = isSynthetic ? true : (progBloodSmears === (priorSmears + bloodSmears));
    const isValid = rule1Equal && rule2OpdMatch && rule3ProgMatch;

    return {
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
  }

  function autoAlignMonthlyReportData({ monthMaster, bsDataEntry, villageDetails, monthName }) {
    const mList = ensureMonthRanges(monthMaster);
    const resolved = resolveMonthEntry(mList, monthName);
    if (!resolved) {
      return { success: false, error: `महिना '${monthName || ''}' सापडला नाही.` };
    }
    if (resolved.isSynthetic) {
      return {
        success: true,
        message: `ℹ️ माहे ${resolved.monthObj.name} चा मासिक अहवाल उपलब्ध रक्त नमुना नोंदींवरून थेट तयार होतो; स्वतंत्र दुरुस्तीची आवश्यकता नाही.`,
        alignedValue: getOpdBsVillagewiseSummary(mList, bsDataEntry, villageDetails, resolved.monthObj.name).monthlyTotal,
        updatedMonths: mList
      };
    }
    const monthObj = resolved.monthObj;
    const opdSummary = getOpdBsVillagewiseSummary(mList, bsDataEntry, villageDetails, monthObj.name);
    const correctSmears = opdSummary.monthlyTotal;
    monthObj.bloodSmears = correctSmears;
    monthObj.feverCases = correctSmears;
    monthObj.treatedCases = correctSmears;
    recalculateAllMonthProgressives(mList);
    return {
      success: true,
      message: `✅ माहे ${monthObj.name} साठी रक्त नमुने, तापाचे रुग्ण व उपचारीत रुग्ण (${correctSmears}) तंतोतंत सिंक झाले व प्रगत आकडे दुरुस्त झाले!`,
      alignedValue: correctSmears,
      updatedMonths: mList
    };
  }

  function getLatestBundleNumber(bsDataEntry, targetDate) {
    let targetDateObj = parseDateSafe(targetDate);
    if (!targetDateObj) targetDateObj = new Date();
    const tY = targetDateObj.getFullYear();
    const tM = targetDateObj.getMonth();
    const tD = targetDateObj.getDate();

    let latest = 0;
    for (let i = 0; i < (bsDataEntry || []).length; i++) {
      const row = bsDataEntry[i];
      if (!row || !row[1] || !row[6]) continue;
      const d = parseDateSafe(row[1]);
      if (!d || d.getFullYear() !== tY || d.getMonth() !== tM || d.getDate() !== tD) continue;
      const bStr = toAsciiDigits(String(row[6]).trim());
      const m = bStr.match(/(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (!isNaN(num) && num > latest) latest = num;
      }
    }
    return latest;
  }

  function getLastParayntValue(bsDataEntry, employeeMaster, upkendra, employeeName, currentDate, bsCode) {
    let targetYear = new Date().getFullYear();
    const parsedCur = parseDateSafe(currentDate);
    if (parsedCur) targetYear = parsedCur.getFullYear();

    let targetBsCode = cleanStr(bsCode).toUpperCase();
    if (!targetBsCode && employeeName && Array.isArray(employeeMaster)) {
      const cleanReqEmp = cleanStr(employeeName).replace(/\s+/g, '');
      const cleanReqUp = cleanStr(upkendra);
      const empMatch = employeeMaster.find(e => {
        const cEmp = cleanStr(e.employeeName).replace(/\s+/g, '');
        return cEmp === cleanReqEmp || (cEmp.includes(cleanReqEmp) && cleanStr(e.upkendra) === cleanReqUp);
      });
      if (empMatch && empMatch.bsCode) targetBsCode = cleanStr(empMatch.bsCode).toUpperCase();
    }

    const reqUpk = cleanStr(upkendra);
    const reqEmpNoSpace = cleanStr(employeeName).replace(/\s+/g, '').toLowerCase();
    let maxVal = 0;

    for (let i = 0; i < (bsDataEntry || []).length; i++) {
      const row = bsDataEntry[i];
      if (!row || !row[1]) continue;
      const d = parseDateSafe(row[1]);
      if (!d || d.getFullYear() !== targetYear) continue;

      const rowUpk = cleanStr(row[2]);
      const rowEmp = cleanStr(row[3]).replace(/\s+/g, '').toLowerCase();
      const rowCode = cleanStr(row[5]).toUpperCase();

      const matchByCode = targetBsCode && rowCode && rowCode === targetBsCode;
      const matchByNameAndUpk = reqEmpNoSpace && rowEmp === reqEmpNoSpace && rowUpk === reqUpk;

      if (matchByCode || matchByNameAndUpk) {
        const val = parseInt(row[8], 10);
        if (!isNaN(val) && val > maxVal) maxVal = val;
      }
    }
    return maxVal;
  }

  function buildStaffMap(employeeMaster) {
    const map = {};
    (employeeMaster || []).forEach(emp => {
      if (!emp.employeeName) return;
      const upk = emp.upkendra || 'भादा';
      const des = emp.designation || 'आरोग्य सेवक (MPW)';
      let cat = emp.category || 'MPW';
      if (!emp.category) cat = deriveEmpCategory(des);
      map[cleanNorm(emp.employeeName)] = {
        id: emp.id || '',
        upkendra: upk,
        employeeName: emp.employeeName,
        designation: des,
        category: cat,
        bsCode: emp.bsCode || '',
        villages: Array.isArray(emp.villageList) ? [...emp.villageList] : []
      };
    });
    return map;
  }

  function resolveStaffCategory(staffObj, upkendra, employeeName, designation) {
    const u = String(upkendra || '');
    const n = String(employeeName || '');
    const d = String(designation || '');
    if (staffObj && staffObj.category) return staffObj.category;
    const cat = deriveEmpCategory(`${d} ${u} ${n}`);
    return cat;
  }

  function getEmployeeVillageMonthlyData({ monthMaster, bsDataEntry, villageDetails, employeeMaster, villagesMaster, subcenterMaster }, month, filterUpkendra = 'All', filterEmployee = 'All', filterStaffType = 'All') {
    const mList = ensureMonthRanges(monthMaster);
    const monthObj = mList.find(m => cleanStr(m.name) === cleanStr(month)) || mList[mList.length - 1] || mList[0];
    const startDate = parseDateSafe(monthObj.f1Start) || new Date(2026, 0, 1);
    const endDate = parseDateSafe(monthObj.f2End) || new Date(2026, 11, 31, 23, 59, 59);
    endDate.setHours(23, 59, 59, 999);

    const staffMap = buildStaffMap(employeeMaster);
    const bsCodeMap = {};
    Object.values(staffMap).forEach(st => {
      if (st.bsCode) bsCodeMap[cleanNorm(st.bsCode)] = st;
    });

    const empAggregation = {};
    const bsEntriesInMonth = {};
    const bsMetaById = {};

    (bsDataEntry || []).forEach(r => {
      const d = parseDateSafe(r[1]);
      if (!d || d < startDate || d > endDate) return;
      const bsid = r[0];
      const upk = cleanStr(r[2]) || 'भादा';
      let emp = cleanStr(r[3]);
      let des = cleanStr(r[4]) || '';
      const bsCode = cleanStr(r[5]) || '';
      const total = toInt(r[9], 0);

      let staff = staffMap[cleanNorm(emp)];
      if (!staff && bsCode) staff = bsCodeMap[cleanNorm(bsCode)];
      if (staff) {
        emp = staff.employeeName;
        des = staff.designation || des;
      }
      if (!emp) return;

      const staffCategory = resolveStaffCategory(staff, upk, emp, des);
      bsMetaById[bsid] = { upk, emp, des, bsCode, staffCategory };

      if (filterUpkendra && filterUpkendra !== 'All' && cleanNorm(upk) !== cleanNorm(filterUpkendra)) return;
      if (filterEmployee && filterEmployee !== 'All' && cleanNorm(emp) !== cleanNorm(filterEmployee)) return;
      if (filterStaffType && filterStaffType !== 'All' && staffCategory !== filterStaffType) return;

      const empKey = cleanNorm(emp);
      if (!empAggregation[empKey]) {
        empAggregation[empKey] = {
          employeeName: emp,
          upkendra: upk,
          designation: des || (staffCategory === 'ASHA' ? 'आशा स्वयंसेविका (ASHA)' : (staffCategory === 'ANM' ? 'आरोग्य सेविका (ANM)' : (staffCategory === 'MO' ? 'वैद्यकीय अधिकारी (OPD)' : 'आरोग्य सेवक (MPW)'))),
          staffCategory,
          bsCode: bsCode || (staff ? staff.bsCode : ''),
          assignedVillages: staff ? staff.villages : [],
          totalMale: 0,
          totalFemale: 0,
          totalSmears: 0,
          entriesCount: 0,
          villages: {}
        };
      }
      empAggregation[empKey].entriesCount += 1;
      bsEntriesInMonth[bsid] = { empKey, total, countedInVDetails: 0 };
    });

    (villageDetails || []).forEach(v => {
      const d = parseDateSafe(v[2]);
      if (!d || d < startDate || d > endDate) return;
      const bsid = v[0];
      const meta = bsMetaById[bsid] || {};
      let emp = meta.emp || cleanStr(v[1]);
      let upk = meta.upk || cleanStr(v[7]) || 'भादा';
      const des = meta.des || '';
      const staffCategory = meta.staffCategory || resolveStaffCategory(staffMap[cleanNorm(emp)], upk, emp, des);
      const staff = staffMap[cleanNorm(emp)];
      if (staff) emp = staff.employeeName;

      if (filterUpkendra && filterUpkendra !== 'All' && cleanNorm(upk) !== cleanNorm(filterUpkendra)) return;
      if (filterEmployee && filterEmployee !== 'All' && cleanNorm(emp) !== cleanNorm(filterEmployee)) return;
      if (filterStaffType && filterStaffType !== 'All' && staffCategory !== filterStaffType) return;

      const vName = cleanStr(v[3]) || 'अज्ञात गाव';
      const cnt = toInt(v[4], 0);
      const m = toInt(v[5], 0);
      const f = toInt(v[6], 0);
      const empKey = cleanNorm(emp);

      if (!empAggregation[empKey]) {
        empAggregation[empKey] = {
          employeeName: emp,
          upkendra: upk,
          designation: staff ? staff.designation : (des || 'आरोग्य कर्मचारी'),
          staffCategory,
          bsCode: staff ? staff.bsCode : '',
          assignedVillages: staff ? staff.villages : [],
          totalMale: 0,
          totalFemale: 0,
          totalSmears: 0,
          entriesCount: 1,
          villages: {}
        };
      }
      const empObj = empAggregation[empKey];
      if (!empObj.villages[vName]) {
        empObj.villages[vName] = { villageName: vName, male: 0, female: 0, total: 0, records: 0 };
      }
      empObj.villages[vName].male += m;
      empObj.villages[vName].female += f;
      empObj.villages[vName].total += cnt;
      empObj.villages[vName].records += 1;
      empObj.totalMale += m;
      empObj.totalFemale += f;
      empObj.totalSmears += cnt;

      if (bsEntriesInMonth[bsid]) {
        bsEntriesInMonth[bsid].countedInVDetails += cnt;
      }
    });

    Object.entries(bsEntriesInMonth).forEach(([, info]) => {
      const diff = info.total - info.countedInVDetails;
      if (diff > 0 && empAggregation[info.empKey]) {
        const empObj = empAggregation[info.empKey];
        const fallbackVil = (empObj.assignedVillages && empObj.assignedVillages.length > 0) ? empObj.assignedVillages[0] : 'Phc भादा';
        if (!empObj.villages[fallbackVil]) {
          empObj.villages[fallbackVil] = { villageName: fallbackVil, male: 0, female: 0, total: 0, records: 0 };
        }
        const mFallback = Math.floor(diff * 0.5);
        const fFallback = diff - mFallback;
        empObj.villages[fallbackVil].male += mFallback;
        empObj.villages[fallbackVil].female += fFallback;
        empObj.villages[fallbackVil].total += diff;
        empObj.villages[fallbackVil].records += 1;
        empObj.totalMale += mFallback;
        empObj.totalFemale += fFallback;
        empObj.totalSmears += diff;
      }
    });

    Object.values(staffMap).forEach(st => {
      if (filterUpkendra && filterUpkendra !== 'All' && cleanNorm(st.upkendra) !== cleanNorm(filterUpkendra)) return;
      if (filterEmployee && filterEmployee !== 'All' && cleanNorm(st.employeeName) !== cleanNorm(filterEmployee)) return;
      if (filterStaffType && filterStaffType !== 'All' && st.category !== filterStaffType) return;
      const empKey = cleanNorm(st.employeeName);
      if (!empAggregation[empKey]) {
        empAggregation[empKey] = {
          employeeName: st.employeeName,
          upkendra: st.upkendra,
          designation: st.designation,
          staffCategory: st.category,
          bsCode: st.bsCode,
          assignedVillages: st.villages,
          totalMale: 0,
          totalFemale: 0,
          totalSmears: 0,
          entriesCount: 0,
          villages: {}
        };
      }
    });

    const villageMap = {};
    (villagesMaster || []).forEach(v => { villageMap[cleanNorm(v.villageName || v.name)] = v; });

    const employeeList = Object.values(empAggregation).map(emp => {
      const cat = emp.staffCategory;
      let monthlyTarget = 20;
      if (cat === 'MPW') monthlyTarget = 45;
      else if (cat === 'ANM') monthlyTarget = 25;
      else if (cat === 'ASHA') monthlyTarget = 12;
      else if (cat === 'MO') monthlyTarget = 150;

      const vArr = Object.values(emp.villages).sort((a, b) => b.total - a.total);
      const vPop = vArr.reduce((sum, v) => {
        const meta = villageMap[cleanNorm(v.villageName)];
        return sum + (meta ? (meta.population || 0) : 0);
      }, 0);

      const pct = monthlyTarget > 0 ? Math.round((emp.totalSmears / monthlyTarget) * 100) : 100;
      let statusLabel = 'असमाधानकारक';
      let statusColor = '#dc2626';
      if (emp.totalSmears === 0) {
        statusLabel = 'शून्य (Defaulter)';
        statusColor = '#991b1b';
      } else if (pct >= 80) {
        statusLabel = 'उत्कृष्ट';
        statusColor = '#16a34a';
      } else if (pct >= 50) {
        statusLabel = 'समाधानकारक';
        statusColor = '#d97706';
      }

      return {
        ...emp,
        villages: vArr,
        villageCount: vArr.length || (emp.assignedVillages ? emp.assignedVillages.length : 0),
        monthlyTarget,
        pct,
        villagePopCovered: vPop,
        statusLabel,
        statusColor
      };
    });

    employeeList.sort((a, b) => {
      if (a.upkendra !== b.upkendra) return a.upkendra.localeCompare(b.upkendra);
      return b.totalSmears - a.totalSmears;
    });

    const subcenterSummaryMap = {};
    (subcenterMaster || []).forEach(sc => {
      subcenterSummaryMap[sc.name] = {
        subcenter: sc.name,
        employeeCount: 0,
        totalVillages: (sc.villages || []).length,
        totalMale: 0,
        totalFemale: 0,
        totalSmears: 0,
        totalTarget: 0
      };
    });

    employeeList.forEach(emp => {
      const sc = emp.upkendra || 'इतर';
      if (!subcenterSummaryMap[sc]) {
        subcenterSummaryMap[sc] = { subcenter: sc, employeeCount: 0, totalVillages: 0, totalMale: 0, totalFemale: 0, totalSmears: 0, totalTarget: 0 };
      }
      subcenterSummaryMap[sc].employeeCount += 1;
      subcenterSummaryMap[sc].totalMale += emp.totalMale;
      subcenterSummaryMap[sc].totalFemale += emp.totalFemale;
      subcenterSummaryMap[sc].totalSmears += emp.totalSmears;
      subcenterSummaryMap[sc].totalTarget += emp.monthlyTarget;
    });

    const subcenterSummaries = Object.values(subcenterSummaryMap).filter(s => s.employeeCount > 0 || filterUpkendra === 'All');
    const overallTotalSmears = employeeList.reduce((s, e) => s + e.totalSmears, 0);
    const overallTotalMale = employeeList.reduce((s, e) => s + e.totalMale, 0);
    const overallTotalFemale = employeeList.reduce((s, e) => s + e.totalFemale, 0);
    const overallTotalTarget = employeeList.reduce((s, e) => s + e.monthlyTarget, 0);
    const overallPct = overallTotalTarget > 0 ? Math.round((overallTotalSmears / overallTotalTarget) * 100) : 0;
    const uniqueVillagesSet = new Set();
    employeeList.forEach(e => e.villages.forEach(v => uniqueVillagesSet.add(v.villageName)));

    return {
      success: true,
      month: monthObj.name,
      filterUpkendra,
      filterEmployee,
      filterStaffType,
      summary: {
        totalEmployees: employeeList.length,
        totalVillages: uniqueVillagesSet.size,
        totalMale: overallTotalMale,
        totalFemale: overallTotalFemale,
        totalSmears: overallTotalSmears,
        totalTarget: overallTotalTarget,
        overallPct,
        excellentCount: employeeList.filter(e => e.pct >= 80).length,
        satisfactoryCount: employeeList.filter(e => e.pct >= 50 && e.pct < 80).length,
        lowCount: employeeList.filter(e => e.totalSmears > 0 && e.pct < 50).length,
        zeroCount: employeeList.filter(e => e.totalSmears === 0).length
      },
      subcenterSummaries,
      employees: employeeList
    };
  }

  function getEmployeeVillageDistributionSummary({ subcenterMaster, villagesMaster, employeeMaster }) {
    const subcenterBreakdown = {};
    const designationCounts = {};
    const villageSummaryList = [];
    const empSummaryList = [];

    (subcenterMaster || []).forEach(sc => {
      subcenterBreakdown[sc.name] = {
        subcenter: sc.name,
        headquarter: sc.headquarter || '',
        population: sc.population || 0,
        houses: sc.houses || 0,
        villages: [],
        villageCount: 0,
        employees: [],
        employeeCount: 0,
        designations: {}
      };
    });

    (villagesMaster || []).forEach(v => {
      const assignedEmps = (employeeMaster || []).filter(e =>
        (e.villageList || []).some(vn => cleanStr(vn) === cleanStr(v.villageName || v.name))
      );
      const vObj = {
        id: v.id,
        villageName: v.villageName || v.name,
        subcenter: v.subcenter || v.upkendra,
        population: v.population || 0,
        houses: v.houses || v.households || 0,
        annualSmearTarget: v.annualSmearTarget || v.target || 0,
        ashaName: v.ashaName || v.ashaWorker || '',
        employeeCount: assignedEmps.length,
        employees: assignedEmps.map(e => ({
          id: e.id,
          name: e.employeeName,
          designation: e.designation,
          category: e.category || deriveEmpCategory(e.designation),
          bsCode: e.bsCode
        }))
      };
      villageSummaryList.push(vObj);

      const scKey = v.subcenter || v.upkendra;
      if (subcenterBreakdown[scKey]) {
        subcenterBreakdown[scKey].villages.push(vObj);
        subcenterBreakdown[scKey].villageCount++;
      }
    });

    (employeeMaster || []).forEach(e => {
      const cat = e.category || deriveEmpCategory(e.designation);
      designationCounts[e.designation] = (designationCounts[e.designation] || 0) + 1;
      const vPop = (e.villageList || []).reduce((sum, vn) => {
        const vMatch = (villagesMaster || []).find(v => cleanStr(v.villageName || v.name) === cleanStr(vn));
        return sum + (vMatch ? (vMatch.population || 0) : 0);
      }, 0);

      const eObj = {
        id: e.id,
        name: e.employeeName,
        upkendra: e.upkendra,
        designation: e.designation,
        category: cat,
        bsCode: e.bsCode,
        mobile: e.mobile || '',
        appliedVillages: e.villageList || [],
        villageCount: (e.villageList || []).length,
        populationCovered: vPop
      };
      empSummaryList.push(eObj);

      if (subcenterBreakdown[e.upkendra]) {
        subcenterBreakdown[e.upkendra].employees.push(eObj);
        subcenterBreakdown[e.upkendra].employeeCount++;
        subcenterBreakdown[e.upkendra].designations[e.designation] =
          (subcenterBreakdown[e.upkendra].designations[e.designation] || 0) + 1;
      }
    });

    const totalPop = (villagesMaster || []).reduce((s, v) => s + (v.population || 0), 0);
    const totalHouses = (villagesMaster || []).reduce((s, v) => s + (v.houses || v.households || 0), 0);
    const totalTarget = (villagesMaster || []).reduce((s, v) => s + (v.annualSmearTarget || v.target || 0), 0);

    return {
      overallStats: {
        totalSubcenters: (subcenterMaster || []).length,
        totalVillages: (villagesMaster || []).length,
        totalEmployees: (employeeMaster || []).length,
        totalPopulation: totalPop,
        totalHouses,
        totalAnnualSmearTarget: totalTarget
      },
      villages: villageSummaryList,
      employees: empSummaryList,
      subcenters: Object.values(subcenterBreakdown),
      designationDistribution: designationCounts
    };
  }

  function formatHyphenDmy(val, fallback = '-') {
    if (!val) return fallback;
    const raw = toAsciiDigits(String(val).trim());
    const isoM = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoM) {
      return `${String(isoM[3]).padStart(2, '0')}-${String(isoM[2]).padStart(2, '0')}-${isoM[1]}`;
    }
    const dmyM = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (dmyM) {
      return `${String(dmyM[1]).padStart(2, '0')}-${String(dmyM[2]).padStart(2, '0')}-${dmyM[3]}`;
    }
    const d = parseDateSafe(raw);
    if (d) {
      return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    }
    return fallback;
  }

  function escapeDocHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function wrapOfficialDengueDoc(title, bodyHtml) {
    return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <title>${escapeDocHtml(title)} - प्रा.आ.केंद्र भादा</title>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 portrait; margin: 16mm 18mm; }
    * { box-sizing: border-box; }
    body {
      font-family: 'Poppins', 'Noto Sans Devanagari', Arial, sans-serif;
      color: #111827;
      background: #f8fafc;
      margin: 0;
      padding: 20px;
    }
    .print-actions {
      max-width: 820px;
      margin: 0 auto 18px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #ffffff;
      padding: 12px 18px;
      border-radius: 8px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.08);
    }
    .in-iframe .print-actions { display: none !important; }
    .in-iframe body { background: #ffffff; padding: 10px 14px; }
    .print-btn {
      background: #00796b;
      color: #fff;
      border: none;
      padding: 9px 18px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      font-size: 13.5px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .close-btn {
      background: #e2e8f0;
      color: #4a5568;
      border: none;
      padding: 9px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      font-size: 13.5px;
    }
    .report-sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      padding: 28px 34px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.07);
      border-radius: 6px;
    }
    .in-iframe .report-sheet {
      box-shadow: none;
      border-radius: 0;
      padding: 16px 22px;
      max-width: 100%;
    }
    @media print {
      body { background: #ffffff !important; padding: 0 !important; margin: 0 !important; }
      .print-actions { display: none !important; }
      .report-sheet { box-shadow: none !important; padding: 0 !important; margin: 0 !important; max-width: 100% !important; border-radius: 0 !important; }
    }
  </style>
  <script>try { if (window.self !== window.top) document.documentElement.classList.add('in-iframe'); } catch (e) {}<\/script>
</head>
<body>
  <div class="print-actions">
    <div><strong>प्रा.आ.केंद्र भादा</strong> - अधिकृत अहवाल / पत्र</div>
    <div style="display:flex; gap:10px; align-items:center;">
      <button class="print-btn" onclick="window.print()">🖨️ प्रिंट करा / PDF सेव्ह करा</button>
      <button class="close-btn" onclick="window.close()">बंद करा</button>
    </div>
  </div>
  <div class="report-sheet">${bodyHtml}</div>
</body>
</html>`;
  }

  function generateGmcForwardingLetter({ dengueEntries }, dateStr, outwardNo) {
    const cleanTargetDate = cleanStr(dateStr);
    let items = (dengueEntries || []).filter(e => !cleanTargetDate || cleanTargetDate === 'All' || e.dateCollection === cleanTargetDate);
    if (items.length === 0) {
      return { success: false, message: `निवडलेल्या दिनांक ${cleanTargetDate || ''} साठी कोणतेही डेंगी/चिकनगुनिया नमुने सापडले नाहीत.` };
    }

    const baseDateIso = (cleanTargetDate && cleanTargetDate !== 'All')
      ? cleanTargetDate
      : (items[0].dateCollection || new Date().toISOString().slice(0, 10));
    const displayDate = formatHyphenDmy(baseDateIso, formatHyphenDmy(new Date()));
    const yearMatch = displayDate.match(/(\d{4})$/);
    const docYear = yearMatch ? yearMatch[1] : String(new Date().getFullYear());
    const rawOut = outwardNo ? String(outwardNo).trim() : '';
    let outwardDisplay = '';
    if (!rawOut) {
      outwardDisplay = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/${docYear}`;
    } else if (/^\/?\d{4}$/.test(rawOut)) {
      const cleanY = rawOut.replace(/^\//, '');
      outwardDisplay = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/${escapeDocHtml(cleanY)}`;
    } else if (/\/\d{4}$/.test(rawOut)) {
      outwardDisplay = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/ ${escapeDocHtml(rawOut)}`;
    } else {
      outwardDisplay = `जा.क्र. प्राआकें/भादा/डेंगी-नमुने/ ${escapeDocHtml(rawOut)} /${docYear}`;
    }

    const rowsHtml = items.map((p, idx) => {
      const pDate = p.dateCollection ? formatHyphenDmy(p.dateCollection, displayDate) : displayDate;
      return `
        <tr>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${idx + 1}</td>
          <td style="border:1.25px solid #111827; padding:9px 10px; text-align:center; vertical-align:middle; font-weight:700; text-transform:uppercase; line-height:1.45;">${escapeDocHtml(p.patientName || '')}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; font-weight:600;">${escapeDocHtml(p.village || '-')}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${escapeDocHtml(p.age ?? '-')}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; text-transform:uppercase;">${escapeDocHtml(p.sex || '-')}</td>
          <td style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle;">${escapeDocHtml(pDate)}</td>
        </tr>
      `;
    }).join('');

    const letterBody = `
      <div style="max-width:780px; margin:0 auto; padding:12px 18px; font-family:'Poppins', 'Noto Sans Devanagari', Arial, sans-serif; color:#111827; line-height:1.6; font-size:13.5px;">
        <div style="text-align:center; margin-bottom:22px;">
          <h2 style="font-size:21px; font-weight:800; margin:0 0 4px 0; color:#111827;">महाराष्ट्र शासन</h2>
          <h3 style="font-size:16px; font-weight:700; margin:0; text-decoration:underline; text-underline-offset:4px; color:#111827;">प्राथमिक आरोग्य केंद्र, भादा, ता. औसा, जि. लातूर</h3>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:22px; font-size:13.5px; font-weight:700;">
          <div>${outwardDisplay}</div>
          <div>दिनांक: ${escapeDocHtml(displayDate)}</div>
        </div>

        <div style="margin-bottom:20px; font-size:13.5px; line-height:1.65;">
          प्रति,<br>
          <b>प्रयोगशाळा अधिकारी,</b><br>
          शासकीय वैद्यकीय महाविद्यालय (GMC),<br>
          लातूर.
        </div>

        <div style="margin-bottom:20px; font-size:14px; font-weight:700; text-align:center;">
          विषय : डेंगी व चिकनगुनिया सिरम नमुने तपासणीसाठी पाठविणेबाबत.
        </div>

        <div style="margin-bottom:24px; font-size:13.5px; line-height:1.75; text-align:justify;">
          <div style="padding-left:42px;">महोदय,</div>
          <div>उपरोक्त विषयी विनंती की, प्राथमिक आरोग्य केंद्र भादा अंतर्गत खालील रुग्णांचे डेंगी व चिकनगुनिया संशयित सिरम नमुने तपासणीसाठी या पत्रासोबत पाठविण्यात येत आहेत. तरी कृपया सदर नमुने तपासून अहवाल मिळावा, ही विनंती.</div>
        </div>

        <table style="width:100%; border-collapse:collapse; margin-bottom:44px; font-size:13px;">
          <thead>
            <tr style="background:#ffffff;">
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:54px; font-weight:700; background:#ffffff;">अ.क्र.</th>
              <th style="border:1.25px solid #111827; padding:9px 10px; text-align:center; vertical-align:middle; width:130px; font-weight:700; background:#ffffff;">रुग्णाचे<br>नाव</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:105px; font-weight:700; background:#ffffff;">गाव</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:58px; font-weight:700; background:#ffffff;">वय</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:88px; font-weight:700; background:#ffffff;">लिंग</th>
              <th style="border:1.25px solid #111827; padding:9px 8px; text-align:center; vertical-align:middle; width:155px; font-weight:700; background:#ffffff;">नमुना घेतल्याचा दिनांक</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div style="display:flex; justify-content:flex-end; margin-top:48px; text-align:right;">
          <div style="line-height:1.65; font-size:13.5px;">
            <div style="font-weight:700;">वैद्यकीय अधिकारी</div>
            <div style="font-weight:700; margin-top:2px;">Dr. Patil S.S.</div>
            <div style="color:#111827;">प्राथमिक आरोग्य केंद्र, भादा</div>
          </div>
        </div>
      </div>
    `;

    const html = wrapOfficialDengueDoc(`GMC लातूर डेंगी सिरम पत्र (${displayDate})`, letterBody);
    return {
      success: true,
      count: items.length,
      html,
      reportHtml: html,
      message: `GMC लातूर तपासणी पत्र यशस्वीरित्या तयार झाले (${items.length} रुग्ण).`
    };
  }

  function generateNivCaseHistorySheets({ dengueEntries }, patientIdsOrDate) {
    let targetItems = [...(dengueEntries || [])];
    if (Array.isArray(patientIdsOrDate) && patientIdsOrDate.length > 0) {
      const idSet = new Set(patientIdsOrDate.map(String));
      targetItems = targetItems.filter(e => idSet.has(String(e.id)));
    } else if (typeof patientIdsOrDate === 'string' && patientIdsOrDate.trim() && patientIdsOrDate.trim() !== 'All') {
      const val = patientIdsOrDate.trim();
      const byId = targetItems.find(e => e.id === val);
      if (byId) targetItems = [byId];
      else targetItems = targetItems.filter(e => e.dateCollection === val);
    }
    if (targetItems.length === 0) {
      return { success: false, message: 'कोणत्याही रुग्णाची केस हिस्ट्री शीट सापडली नाही.' };
    }

    const pagesHtml = targetItems.map((p, index) => {
      const dateCollFmt = formatHyphenDmy(p.dateCollection, '-');
      const dateOnsetFmt = p.dateOnset ? formatHyphenDmy(p.dateOnset, dateCollFmt) : dateCollFmt;
      const isLast = index === targetItems.length - 1;
      const fFever = p.clinicalFever != null && p.clinicalFever !== '' ? p.clinicalFever : 1;
      const fHead = p.clinicalHeadache != null && p.clinicalHeadache !== '' ? p.clinicalHeadache : 0;
      const fBody = p.clinicalBodyache != null && p.clinicalBodyache !== '' ? p.clinicalBodyache : 0;
      const fJoint = p.clinicalJointPain != null && p.clinicalJointPain !== '' ? p.clinicalJointPain : 0;
      const fRetro = p.clinicalRetroOrbitalPain != null && p.clinicalRetroOrbitalPain !== '' ? p.clinicalRetroOrbitalPain : 0;
      const fRash = p.clinicalRash != null && p.clinicalRash !== '' ? p.clinicalRash : 0;

      return `
        <div class="niv-sheet-page" style="page-break-after:${isLast ? 'auto' : 'always'}; max-width:780px; margin:0 auto; padding:12px 18px; font-family:'Poppins', 'Noto Sans Devanagari', Arial, sans-serif; font-size:13.5px; line-height:1.68; color:#111827; box-sizing:border-box;">
          <div style="text-align:center; margin-bottom:18px; line-height:1.4;">
            <h2 style="font-size:18px; font-weight:800; margin:0; color:#111827;">National Institute of Virology</h2>
            <div style="font-size:12.5px; font-weight:500; margin-top:2px; color:#4b5563;">20 A Dr. Ambedkar Road Post Box No 11 Pune 411 001</div>
            <div style="font-size:14.5px; font-weight:700; margin-top:6px; text-decoration:underline; text-underline-offset:3px; color:#111827;">Case history sheet for Dengue / Chikungunya fever</div>
          </div>

          <div style="font-weight:700; text-decoration:underline; text-underline-offset:3px; margin-bottom:14px; font-size:13.5px;">Information Required to Accompany Specimen:-</div>

          <div style="margin-bottom:10px; display:flex; align-items:baseline; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <span style="font-weight:700; min-width:240px;">1. Full name of patient :-</span>
            <span style="font-weight:700; text-transform:uppercase; font-size:14px; letter-spacing:0.02em;">${escapeDocHtml(p.patientName || '')}</span>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div style="font-weight:700;">2. Residential address of patient <span style="font-weight:normal;">(Mobile:- <b>${escapeDocHtml(p.mobile || '-')}</b>)</span></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px; padding-left:22px;">
              <div>A. House No :- <b>${escapeDocHtml(p.houseNo || '-')}</b></div>
              <div>B. Village :- <b>${escapeDocHtml(p.village || '-')}</b></div>
              <div>C. Taluka :- <u>${escapeDocHtml(p.taluka || 'AUSA')}</u></div>
              <div>D. District :- <u>${escapeDocHtml(p.district || 'LATUR')}</u></div>
            </div>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div style="font-weight:700;">3. Hospital address :- <span style="font-weight:600; text-decoration:underline; text-underline-offset:3px;">${escapeDocHtml(p.hospitalAddress || 'प्राथमिक आरोग्य केंद्र भादा')}</span></div>
            <div style="display:grid; grid-template-columns:1.2fr 1fr; gap:8px; margin-top:4px; padding-left:22px;">
              <div>A. Patient Reg No :- <u><b>${escapeDocHtml(p.patientRegNo || '-')}</b></u></div>
              <div>B. Ward No :- <b>${escapeDocHtml(p.wardNo || '--')}</b></div>
              <div>C. Bed No :- <b>${escapeDocHtml(p.bedNo || '--')}</b></div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <div><b>4. Age :-</b> <u>${escapeDocHtml(p.age ?? '-')}</u></div>
            <div><b>5. Sex :-</b> <u>${escapeDocHtml(String(p.sex || '-').toUpperCase())}</u></div>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>6. Date Of Onset of First Symptom :-</b> <u>${escapeDocHtml(dateOnsetFmt)}</u>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>7. Nature of sample Serum/Blood/CSF :-</b> <u>${escapeDocHtml(p.sampleNature || 'Serum')}</u>
          </div>

          <div style="margin-bottom:10px; border-bottom:1px solid #e5e7eb; padding-bottom:6px;">
            <b>8. Date of sample collection :-</b> <u>${escapeDocHtml(dateCollFmt)}</u>
          </div>

          <div style="margin-bottom:12px; border-bottom:1px solid #e5e7eb; padding-bottom:8px;">
            <div style="font-weight:700; margin-bottom:4px;">9. Clinical finding</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; padding-left:22px;">
              <div>1. Fever :- <u><b>${escapeDocHtml(fFever)}</b> Days</u></div>
              <div>2. Headache :- <u><b>${escapeDocHtml(fHead)}</b> Days</u></div>
              <div>3. Bodyache :- <u><b>${escapeDocHtml(fBody)}</b> Days</u></div>
              <div>4. Joint Pain :- <u><b>${escapeDocHtml(fJoint)}</b> Days</u></div>
              <div>5. Retro Orbital Pain :- <u><b>${escapeDocHtml(fRetro)}</b> Days</u></div>
              <div>6. Rash :- <u><b>${escapeDocHtml(fRash)}</b> Days</u></div>
            </div>
          </div>

          <div style="margin-bottom:28px;">
            <div style="font-weight:700;">10. Haemorrhagic Manifestation :- <u>${escapeDocHtml(p.haemorrhagic || 'No')}</u></div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-left:22px; margin-top:6px;">
              <div>a. Hematemesis :- ${p.haemHematemesis ? `<u>${escapeDocHtml(p.haemHematemesis)}</u>` : '_______________'}</div>
              <div>b. Epistaxis :- ${p.haemEpistaxis ? `<u>${escapeDocHtml(p.haemEpistaxis)}</u>` : '_______________'}</div>
              <div>c. Melena :- ${p.haemMelena ? `<u>${escapeDocHtml(p.haemMelena)}</u>` : '_______________'}</div>
              <div>d. ${p.haemOther ? `<u>${escapeDocHtml(p.haemOther)}</u>` : '__________________________'}</div>
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:36px; text-align:right;">
            <div style="line-height:1.55; font-size:13px;">
              <div style="font-weight:700;">Signature of Medical Officer</div>
              <div style="font-weight:700; margin-top:2px;">${escapeDocHtml(p.doctorName || 'Dr. Patil S.S.')}</div>
              <div>Mobile No: <b>${escapeDocHtml(p.doctorMobile || '9689686901')}</b></div>
              <div style="color:#64748b; font-size:12px; margin-top:2px;">(Seal / Stamp)</div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const html = wrapOfficialDengueDoc(`NIV Pune केस हिस्ट्री शीट (${targetItems.length} रुग्ण)`, pagesHtml);
    return {
      success: true,
      count: targetItems.length,
      html,
      reportHtml: html,
      message: `NIV पुणे केस हिस्ट्री शीट्स यशस्वीरित्या तयार झाल्या (${targetItems.length} रुग्ण).`
    };
  }

  function saveSubcenter(subcenters, scData) {
    const list = Array.isArray(subcenters) ? subcenters : [];
    if (!scData || !cleanStr(scData.name)) {
      return { success: false, message: 'उपकेंद्राचे नाव आवश्यक आहे.' };
    }
    const scName = cleanStr(scData.name);
    const villagesArr = Array.isArray(scData.villages)
      ? scData.villages
      : String(scData.villages || '').split(',').map(v => v.trim()).filter(Boolean);
    let existing = list.find(s => (scData.id && String(s.id) === String(scData.id)) || cleanStr(s.name) === scName);
    if (existing) {
      existing.name = scName;
      existing.headquarter = scData.headquarter || scName;
      existing.population = toInt(scData.population, existing.population || 0);
      existing.houses = toInt(scData.houses, existing.houses || 0);
      existing.villages = villagesArr.length > 0 ? villagesArr : (existing.villages || []);
      existing.contactPerson = scData.contactPerson || existing.contactPerson || '';
      existing.contactPhone = scData.contactPhone || existing.contactPhone || '';
    } else {
      existing = {
        id: scData.id || `SC_${Date.now()}`,
        name: scName,
        headquarter: scData.headquarter || scName,
        population: toInt(scData.population, 0),
        houses: toInt(scData.houses, 0),
        villages: villagesArr,
        contactPerson: scData.contactPerson || '',
        contactPhone: scData.contactPhone || ''
      };
      list.push(existing);
    }
    return {
      success: true,
      subcenter: existing,
      message: `उपकेंद्र '${scName}' यशस्वीरित्या जतन झाले!`
    };
  }

  function deleteSubcenter(subcenters, scId) {
    if (!Array.isArray(subcenters)) return { success: false, message: 'यादी उपलब्ध नाही.' };
    const idx = subcenters.findIndex(s => s.id === scId || s.name === scId);
    if (idx === -1) return { success: false, message: 'उपकेंद्र सापडले नाही.' };
    const removed = subcenters.splice(idx, 1)[0];
    return {
      success: true,
      deletedId: removed.id,
      message: `उपकेंद्र '${removed.name}' यशस्वीरित्या हटवले.`
    };
  }

  function isJoiningRecord(t) {
    if (!t) return false;
    const ord = String(t.orderNo || t.orderNumber || t.order_no || '').trim().toUpperCase();
    const id = String(t.id || '').trim().toUpperCase();
    return ord === 'JOINING' || id.startsWith('JOIN_');
  }

  function buildJoiningRecord(emp, startDateRaw) {
    if (!emp || !emp.id || !startDateRaw) return null;
    const dt = normalizeTransferDateInput(startDateRaw);
    if (!dt || !dt.dateInput) return null;
    const isoDate = dt.dateInput; // YYYY-MM-DD
    return {
      id: `JOIN_${emp.id}`,
      employeeId: String(emp.id),
      employeeName: String(emp.employeeName || ''),
      designation: String(emp.designation || ''),
      fromUpkendra: '',
      toUpkendra: String(emp.upkendra || ''),
      previousVillages: [],
      newVillages: Array.isArray(emp.villageList) ? [...emp.villageList] : [],
      oldBsCode: '',
      bsCode: String(emp.bsCode || ''),
      orderNo: 'JOINING',
      orderNumber: 'JOINING',
      reason: 'रुजू दिनांक (Joining / Start Date)',
      date: `${isoDate}T12:00:00.000Z`,
      timestamp: `${isoDate}T12:00:00.000Z`,
      dateFormatted: dt.dateFormatted,
      startDate: isoDate
    };
  }

  function getEmployeeStartDate(emp, transfers) {
    const trList = Array.isArray(transfers) ? transfers : [];
    const empId = emp && emp.id ? String(emp.id) : '';
    const empNameKey = emp && (emp.employeeName || emp.name) ? normEmpKey(emp.employeeName || emp.name) : '';
    const direct = emp && emp.startDate ? String(emp.startDate).trim() : '';
    if (direct) {
      const dt = normalizeTransferDateInput(direct);
      if (dt && dt.dateInput) return dt.dateInput;
    }
    const joinRec = trList.find(t =>
      isJoiningRecord(t) && (
        (empId && String(t.employeeId || t.employee_id || '') === empId) ||
        (empNameKey && normEmpKey(t.employeeName || t.employee_name) === empNameKey)
      )
    );
    if (joinRec) {
      const dt = normalizeTransferDateInput(joinRec.startDate || joinRec.date || joinRec.timestamp || joinRec.transferDate || joinRec.dateFormatted);
      if (dt && dt.dateInput) return dt.dateInput;
    }
    return '';
  }

  function applyJoiningStartDates(employees, transfers) {
    const empList = Array.isArray(employees) ? employees : [];
    const trList = Array.isArray(transfers) ? transfers : [];
    empList.forEach(emp => {
      if (!emp) return;
      const joinRec = trList.find(t =>
        isJoiningRecord(t) && (
          (emp.id && String(t.employeeId || t.employee_id || '') === String(emp.id)) ||
          (emp.employeeName && normEmpKey(t.employeeName || t.employee_name) === normEmpKey(emp.employeeName))
        )
      );
      if (joinRec) {
        const dt = normalizeTransferDateInput(joinRec.startDate || joinRec.date || joinRec.timestamp || joinRec.transferDate || joinRec.dateFormatted);
        if (dt && dt.dateInput) {
          emp.startDate = dt.dateInput;
        }
      }
    });
    return empList;
  }

  function saveEmployee({ employees, villages, transfers }, empData) {
    const empList = Array.isArray(employees) ? employees : [];
    const vilList = Array.isArray(villages) ? villages : [];
    if (!empData || !cleanStr(empData.employeeName || empData.name)) {
      return { success: false, message: 'कर्मचाऱ्याचे नाव आवश्यक आहे.' };
    }
    const name = cleanStr(empData.employeeName || empData.name);
    const upkendra = cleanStr(empData.upkendra) || 'भादा';
    const desig = cleanStr(empData.designation) || 'आरोग्य सेवक (MPW)';
    const cat = deriveEmpCategory(desig, empData.category);
    const hasVillageProp = Object.prototype.hasOwnProperty.call(empData, 'villageList') || Object.prototype.hasOwnProperty.call(empData, 'appliedVillages');
    const villageArr = Array.isArray(empData.villageList || empData.appliedVillages)
      ? (empData.villageList || empData.appliedVillages).map(v => cleanStr(v)).filter(Boolean)
      : String(empData.villages || '').split(',').map(v => v.trim()).filter(Boolean);
    const hasStartDateProp = Object.prototype.hasOwnProperty.call(empData, 'startDate');
    let normStartDate = '';
    if (hasStartDateProp && cleanStr(empData.startDate)) {
      const dt = normalizeTransferDateInput(empData.startDate);
      normStartDate = (dt && dt.dateInput) ? dt.dateInput : '';
    }

    let emp = empList.find(e => (empData.id && String(e.id) === String(empData.id)));
    if (!emp && !empData.id) {
      emp = empList.find(e => cleanStr(e.employeeName) === name && cleanStr(e.upkendra) === upkendra);
    }

    if (emp) {
      emp.employeeName = name;
      emp.upkendra = upkendra;
      emp.designation = desig;
      emp.category = cat;
      if (Object.prototype.hasOwnProperty.call(empData, 'bsCode')) {
        emp.bsCode = cleanStr(empData.bsCode) || emp.bsCode;
      }
      if (Object.prototype.hasOwnProperty.call(empData, 'mobile')) {
        emp.mobile = cleanStr(empData.mobile);
      }
      if (hasStartDateProp) {
        emp.startDate = normStartDate;
      }
      if (hasVillageProp || villageArr.length > 0) {
        emp.villageList = villageArr;
      }
    } else {
      emp = {
        id: empData.id || `EMP_${Date.now()}`,
        upkendra,
        employeeName: name,
        designation: desig,
        category: cat,
        bsCode: cleanStr(empData.bsCode) || String(100 + empList.length + 1),
        mobile: cleanStr(empData.mobile) || '',
        startDate: hasStartDateProp ? normStartDate : '',
        villageList: villageArr
      };
      empList.push(emp);
    }

    let joiningRecord = null;
    let removeJoiningId = null;
    if (hasStartDateProp) {
      const joinId = `JOIN_${emp.id}`;
      if (emp.startDate) {
        joiningRecord = buildJoiningRecord(emp, emp.startDate);
        if (Array.isArray(transfers) && joiningRecord) {
          const existingIdx = transfers.findIndex(t => t && (t.id === joinId || (isJoiningRecord(t) && String(t.employeeId || '') === String(emp.id))));
          if (existingIdx >= 0) transfers[existingIdx] = joiningRecord;
          else transfers.push(joiningRecord);
        }
      } else {
        removeJoiningId = joinId;
        if (Array.isArray(transfers)) {
          for (let i = transfers.length - 1; i >= 0; i--) {
            const t = transfers[i];
            if (t && (t.id === joinId || (isJoiningRecord(t) && String(t.employeeId || '') === String(emp.id)))) {
              transfers.splice(i, 1);
            }
          }
        }
      }
    }

    villageArr.forEach(vName => {
      const vRec = vilList.find(v => cleanStr(v.villageName || v.name) === vName);
      if (vRec) {
        if (!Array.isArray(vRec.assignedEmployees)) vRec.assignedEmployees = [];
        const label = `${emp.employeeName} (${emp.category})`;
        if (!vRec.assignedEmployees.includes(label) && !vRec.assignedEmployees.includes(emp.employeeName)) {
          vRec.assignedEmployees.push(label);
        }
        if (emp.category === 'ASHA' && !vRec.ashaName) vRec.ashaName = emp.employeeName;
      }
    });

    const masterData = syncMasterDataFromEmployees(empList);
    return {
      success: true,
      employee: emp,
      joiningRecord,
      removeJoiningId,
      masterData,
      message: `कर्मचारी '${emp.employeeName}' यांची माहिती यशस्वीरित्या जतन झाली!`
    };
  }

  function deleteEmployee({ employees }, empId) {
    const empList = Array.isArray(employees) ? employees : [];
    const idx = empList.findIndex(e => e.id === empId || e.employeeName === empId);
    if (idx === -1) return { success: false, message: 'कर्मचारी सापडला नाही.' };
    const removed = empList.splice(idx, 1)[0];
    return {
      success: true,
      deletedId: removed.id,
      masterData: syncMasterDataFromEmployees(empList),
      message: `कर्मचारी '${removed.employeeName}' यशस्वीरित्या हटवला.`
    };
  }

  function updateEmployeeVillages({ employees, villages }, empId, villageList) {
    const empList = Array.isArray(employees) ? employees : [];
    const vilList = Array.isArray(villages) ? villages : [];
    const emp = empList.find(e => e.id === empId || e.employeeName === empId);
    if (!emp) return { success: false, message: 'कर्मचारी सापडला नाही.' };

    const newVillages = Array.isArray(villageList)
      ? villageList.map(v => cleanStr(v)).filter(Boolean)
      : String(villageList || '').split(',').map(v => v.trim()).filter(Boolean);

    const oldVillages = Array.isArray(emp.villageList) ? [...emp.villageList] : [];
    emp.villageList = newVillages;

    oldVillages.forEach(vn => {
      const vr = vilList.find(v => cleanStr(v.villageName || v.name) === cleanStr(vn));
      if (vr && Array.isArray(vr.assignedEmployees)) {
        vr.assignedEmployees = vr.assignedEmployees.filter(ae => !String(ae).includes(emp.employeeName));
      }
    });
    newVillages.forEach(vn => {
      const vr = vilList.find(v => cleanStr(v.villageName || v.name) === cleanStr(vn));
      if (vr) {
        if (!Array.isArray(vr.assignedEmployees)) vr.assignedEmployees = [];
        const label = `${emp.employeeName} (${emp.category || deriveEmpCategory(emp.designation)})`;
        if (!vr.assignedEmployees.includes(label)) vr.assignedEmployees.push(label);
      }
    });

    return {
      success: true,
      employee: emp,
      masterData: syncMasterDataFromEmployees(empList),
      message: `कर्मचारी '${emp.employeeName}' ची गावे अद्ययावत झाली!`
    };
  }

  const OUT_OF_PHC_LABEL = 'प्रा.आ.केंद्राबाहेर बदली';

  function isOutOfPhcUpkendra(val) {
    const s = String(val || '').trim();
    if (!s) return false;
    const low = s.toLowerCase();
    return s.includes('प्रा.आ.केंद्राबाहेर') || low.includes('out of phc') || low.includes('outofphc') || low.includes('out_of_phc');
  }

  function buildOutOfPhcLabel(destinationName) {
    const dest = cleanStr(destinationName)
      .replace(/^प्रा\.आ\.केंद्राबाहेर\s*बदली\s*/i, '')
      .replace(/^\((.*)\)$/, '$1')
      .trim();
    return dest ? `${OUT_OF_PHC_LABEL} (${dest})` : OUT_OF_PHC_LABEL;
  }

  function normalizeTransferDateInput(dateInput) {
    const parsed = parseDateSafe(dateInput);
    const d = (parsed && !isNaN(parsed.getTime())) ? parsed : new Date();
    const pad = n => String(n).padStart(2, '0');
    const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const dateIso = `${ymd}T12:00:00.000Z`;
    return {
      date: d,
      iso: dateIso,
      isoDate: dateIso,
      dateInput: ymd,
      dateFormatted: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
    };
  }

  function normEmpKey(s) {
    return String(s || '').replace(/\s+/g, '').toLowerCase().trim();
  }

  function escapeHtmlLocal(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getEmployeeTransferInfo(transfers, employeeName, subcenter) {
    const list = Array.isArray(transfers) ? transfers : [];
    const targetName = normEmpKey(employeeName);
    if (!targetName) return { hasTransfer: false, allTransfers: [], relevantTransfer: null, dateFormatted: '', joiningDate: '', joiningDateFormatted: '' };

    const matchingAll = list.filter(t => t && normEmpKey(t.employeeName || t.employee_name) === targetName);
    const joinRec = matchingAll.find(isJoiningRecord) || null;
    const joinNorm = joinRec ? normalizeTransferDateInput(joinRec.startDate || joinRec.date || joinRec.timestamp || joinRec.transferDate || joinRec.dateFormatted) : null;
    const joiningDate = joinNorm ? joinNorm.dateInput : '';
    const joiningDateFormatted = joinNorm ? joinNorm.dateFormatted : '';

    const matching = matchingAll.filter(t => !isJoiningRecord(t));
    if (!matching.length) {
      return { hasTransfer: false, allTransfers: [], relevantTransfer: null, dateFormatted: '', joiningDate, joiningDateFormatted };
    }

    const sorted = [...matching].sort((a, b) => {
      const da = parseDateSafe(a.date || a.timestamp || a.transferDate || a.dateFormatted);
      const db = parseDateSafe(b.date || b.timestamp || b.transferDate || b.dateFormatted);
      return (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
    });

    const normSc = normEmpKey(subcenter);
    const outgoingFromSc = normSc && normSc !== 'all' && normSc !== 'सर्व' && normSc !== 'सर्वउपकेंद्र'
      ? [...sorted].reverse().find(t => normEmpKey(t.fromUpkendra || t.fromSubcenter || t.old_upkendra) === normSc)
      : null;
    const latest = sorted[sorted.length - 1];
    const rel = outgoingFromSc || latest;
    const toUp = rel.toUpkendra || rel.toSubcenter || rel.new_upkendra || '';
    const fromUp = rel.fromUpkendra || rel.fromSubcenter || rel.old_upkendra || '';
    const df = rel.dateFormatted || (rel.date || rel.timestamp || rel.transferDate ? normalizeTransferDateInput(rel.date || rel.timestamp || rel.transferDate).dateFormatted : '');

    return {
      hasTransfer: true,
      allTransfers: sorted.map(t => {
        const tTo = t.toUpkendra || t.toSubcenter || t.new_upkendra || '';
        const tFrom = t.fromUpkendra || t.fromSubcenter || t.old_upkendra || '';
        const tDf = t.dateFormatted || (t.date || t.timestamp || t.transferDate ? normalizeTransferDateInput(t.date || t.timestamp || t.transferDate).dateFormatted : '');
        return {
          ...t,
          fromUpkendra: tFrom,
          toUpkendra: tTo,
          dateFormatted: tDf,
          isOutOfPhc: isOutOfPhcUpkendra(tTo)
        };
      }),
      relevantTransfer: rel,
      outgoingFromSubcenter: outgoingFromSc,
      fromUpkendra: fromUp,
      toUpkendra: toUp,
      dateFormatted: df,
      isOutOfPhc: isOutOfPhcUpkendra(toUp),
      orderNo: rel.orderNo || rel.orderNumber || rel.order_no || '',
      reason: rel.reason || '',
      joiningDate,
      joiningDateFormatted
    };
  }

  function getEmployeeActivePeriod(emp, transfers, subcenter) {
    const empName = (emp && (emp.employeeName || emp.name)) || '';
    const trInfo = getEmployeeTransferInfo(transfers, empName, subcenter);
    const startIso = getEmployeeStartDate(emp, transfers) || trInfo.joiningDate || '';
    let startDate = null;
    let startDateFormatted = '';
    if (startIso) {
      const sd = parseDateSafe(startIso);
      if (sd) {
        startDate = new Date(sd.getFullYear(), sd.getMonth(), sd.getDate(), 0, 0, 0, 0);
        const pad = n => String(n).padStart(2, '0');
        startDateFormatted = `${pad(startDate.getDate())}/${pad(startDate.getMonth() + 1)}/${startDate.getFullYear()}`;
      }
    }

    let endDate = null;
    let endDateIso = '';
    let endDateFormatted = '';
    const endRec = trInfo.outgoingFromSubcenter || (trInfo.isOutOfPhc ? trInfo.relevantTransfer : null);
    if (endRec) {
      const normEnd = normalizeTransferDateInput(endRec.dateFormatted || endRec.date || endRec.timestamp || endRec.transferDate);
      if (normEnd && normEnd.dateInput) {
        const ed = parseDateSafe(normEnd.dateInput);
        if (ed) {
          endDate = new Date(ed.getFullYear(), ed.getMonth(), ed.getDate(), 23, 59, 59, 999);
          endDateIso = normEnd.dateInput;
          endDateFormatted = normEnd.dateFormatted;
        }
      }
    }

    return {
      startDate,
      endDate,
      startDateIso: startIso,
      endDateIso,
      startDateFormatted,
      endDateFormatted,
      isOutOfPhc: Boolean(trInfo.isOutOfPhc)
    };
  }

  function isEmployeeActiveInPeriod(emp, transfers, periodStart, periodEnd, subcenter) {
    const active = getEmployeeActivePeriod(emp, transfers, subcenter);
    const pStart = periodStart ? parseDateSafe(periodStart) : null;
    const pEnd = periodEnd ? parseDateSafe(periodEnd) : null;
    if (active.startDate && pEnd) {
      const pEndDay = new Date(pEnd.getFullYear(), pEnd.getMonth(), pEnd.getDate(), 23, 59, 59, 999);
      if (pEndDay < active.startDate) return false;
    }
    if (active.endDate && pStart) {
      const pStartDay = new Date(pStart.getFullYear(), pStart.getMonth(), pStart.getDate(), 0, 0, 0, 0);
      if (pStartDay > active.endDate) return false;
    }
    return true;
  }

  function buildTransferRegisterFooterHtml(transfers, employeeName, subcenter, empStartDate) {
    const info = getEmployeeTransferInfo(transfers, employeeName, subcenter);
    let rowsHtml = '';

    const joinIso = empStartDate || info.joiningDate || '';
    if (joinIso) {
      const joinDt = normalizeTransferDateInput(joinIso);
      if (joinDt && joinDt.dateFormatted) {
        rowsHtml += `<tr style="background:#f0fff4; border-top:1.5px solid #68d391;">
          <td colspan="6" style="text-align:left; padding:6px 10px; font-size:12px; color:#22543d;">
            📅 <b>रुजू दिनांक (Start Date): ${escapeHtmlLocal(joinDt.dateFormatted)}</b>
          </td>
        </tr>`;
      }
    }

    if (info.hasTransfer) {
      const tList = info.outgoingFromSubcenter ? [info.outgoingFromSubcenter] : info.allTransfers;
      const lines = tList.map(t => {
        const toUp = t.toUpkendra || t.toSubcenter || t.new_upkendra || '';
        const fromUp = t.fromUpkendra || t.fromSubcenter || t.old_upkendra || '';
        const df = t.dateFormatted || (t.date || t.timestamp || t.transferDate ? normalizeTransferDateInput(t.date || t.timestamp || t.transferDate).dateFormatted : '-');
        const outPhc = isOutOfPhcUpkendra(toUp);
        const badge = outPhc
          ? `<span style="background:#fed7d7; color:#9b2c2c; padding:1px 7px; border-radius:4px; font-weight:700;">${escapeHtmlLocal(toUp)}</span>`
          : `<span style="background:#bee3f8; color:#2b6cb0; padding:1px 7px; border-radius:4px; font-weight:700;">${escapeHtmlLocal(fromUp)} → ${escapeHtmlLocal(toUp)}</span>`;
        const orderPart = (t.orderNo || t.orderNumber || t.order_no) ? ` | आदेश क्र.: <b>${escapeHtmlLocal(t.orderNo || t.orderNumber || t.order_no)}</b>` : '';
        const reasonPart = t.reason ? ` | कारण: ${escapeHtmlLocal(t.reason)}` : '';
        return `<div style="margin-top:2px;">📅 <b>बदली दिनांक: ${escapeHtmlLocal(df)}</b> &nbsp; ${badge}${orderPart}${reasonPart}</div>`;
      }).join('');

      rowsHtml += `<tr style="background:#fffaf0; border-top:2px solid #ed8936;">
        <td colspan="6" style="text-align:left; padding:8px 10px; font-size:12px; color:#744210;">
          <div style="font-weight:700; color:#c05621; margin-bottom:2px;">🔄 बदली नोंद व दिनांक (Transfer Date)</div>
          ${lines}
        </td>
      </tr>`;
    }

    return rowsHtml;
  }

  function formatRegisterYearLabel(selectedYear) {
    const raw = toAsciiDigits(String(selectedYear == null ? '' : selectedYear)).trim();
    if (!raw || raw.toLowerCase() === 'all' || raw === 'सर्व' || raw === 'सर्व वर्षे') {
      return 'सर्व वर्षे';
    }
    const y = parseInt(raw, 10);
    return (!isNaN(y) && y >= 2000 && y <= 2100) ? `सन ${toDevanagariDigits(y)}` : 'सर्व वर्षे';
  }

  function filterRegisterRowsByYear(rows, selectedYear) {
    const list = Array.isArray(rows) ? rows : [];
    const raw = toAsciiDigits(String(selectedYear == null ? '' : selectedYear)).trim();
    const isAll = !raw || raw.toLowerCase() === 'all' || raw === 'सर्व' || raw === 'सर्व वर्षे';
    const targetYear = isAll ? null : parseInt(raw, 10);
    return list.filter(row => {
      if (!Array.isArray(row)) return false;
      const d = parseDateSafe(row[1]);
      if (!d || isNaN(d.getTime())) return false;
      if (targetYear !== null && !isNaN(targetYear)) {
        return d.getFullYear() === targetYear;
      }
      return true;
    });
  }

  function getEmployeesForRegisterSubcenter(employees, bsDataEntry, transfers, subcenter, selectedYear) {
    const empList = Array.isArray(employees) ? employees : [];
    const rawBsList = Array.isArray(bsDataEntry) ? bsDataEntry : [];
    const bsList = (selectedYear != null && String(selectedYear).trim() !== '')
      ? filterRegisterRowsByYear(rawBsList, selectedYear)
      : rawBsList;
    const trList = Array.isArray(transfers) ? transfers : [];
    const rawSc = String(subcenter || '').trim();
    const isAllSc = !rawSc || rawSc === 'All' || rawSc === 'सर्व' || rawSc === 'सर्व उपकेंद्र';
    const normSc = normEmpKey(rawSc);

    const byKey = new Map();
    const ensure = (name, upk) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return null;
      const k = normEmpKey(cleanName);
      if (!byKey.has(k)) {
        const info = getEmployeeTransferInfo(trList, cleanName, isAllSc ? '' : rawSc);
        let label = cleanName;
        if (info.hasTransfer) {
          if (info.outgoingFromSubcenter && !isAllSc) {
            label = info.isOutOfPhc
              ? `${cleanName} (${OUT_OF_PHC_LABEL}${info.dateFormatted ? ' - दि. ' + info.dateFormatted : ''})`
              : `${cleanName} (बदली: ${info.toUpkendra}${info.dateFormatted ? ' - दि. ' + info.dateFormatted : ''})`;
          } else if (info.isOutOfPhc) {
            label = `${cleanName} (${OUT_OF_PHC_LABEL}${info.dateFormatted ? ' - दि. ' + info.dateFormatted : ''})`;
          }
        }
        byKey.set(k, {
          employeeName: cleanName,
          upkendra: upk || '',
          isTransferredOut: info.hasTransfer && info.isOutOfPhc,
          isTransferredFromHere: Boolean(info.outgoingFromSubcenter),
          transferDateFormatted: info.dateFormatted || '',
          toUpkendra: info.toUpkendra || '',
          label
        });
      }
      return byKey.get(k);
    };

    const rawYearAscii = toAsciiDigits(String(selectedYear == null ? '' : selectedYear)).trim();
    const isNumericYear = rawYearAscii && rawYearAscii.toLowerCase() !== 'all' && rawYearAscii !== 'सर्व' && rawYearAscii !== 'सर्व वर्षे' && !isNaN(parseInt(rawYearAscii, 10));
    const yrNum = isNumericYear ? parseInt(rawYearAscii, 10) : null;
    const yrStart = yrNum ? new Date(yrNum, 0, 1, 0, 0, 0, 0) : null;
    const yrEnd = yrNum ? new Date(yrNum, 11, 31, 23, 59, 59, 999) : null;
    const bsEmpKeys = new Set();

    // 1. Track any employee with historical BS work in this subcenter (keeps previous work accessible!)
    bsList.forEach(row => {
      if (!Array.isArray(row) || !row[3]) return;
      if (isAllSc || normEmpKey(row[2]) === normSc) {
        bsEmpKeys.add(normEmpKey(row[3]));
      }
    });

    // 2. Current active employees (only if active during selectedYear, or has BS work in selectedYear)
    empList.forEach(e => {
      if (!e || !e.employeeName) return;
      if (!isAllSc && normEmpKey(e.upkendra) !== normSc) return;
      if (yrNum && !bsEmpKeys.has(normEmpKey(e.employeeName))) {
        if (!isEmployeeActiveInPeriod(e, trList, yrStart, yrEnd, isAllSc ? '' : rawSc)) return;
      }
      ensure(e.employeeName, e.upkendra);
    });

    // 3. Employees with BS work in selected subcenter/year
    bsList.forEach(row => {
      if (!Array.isArray(row) || !row[3]) return;
      if (isAllSc || normEmpKey(row[2]) === normSc) {
        ensure(row[3], row[2]);
      }
    });

    // 4. Any real transfer outgoing FROM this subcenter (exclude JOINING records)
    trList.forEach(t => {
      if (!t || !t.employeeName || isJoiningRecord(t)) return;
      const fromSc = t.fromUpkendra || t.fromSubcenter || t.old_upkendra || '';
      if (!isAllSc && normEmpKey(fromSc) !== normSc) return;
      if (yrNum && !bsEmpKeys.has(normEmpKey(t.employeeName))) {
        const empObj = empList.find(e => e && normEmpKey(e.employeeName) === normEmpKey(t.employeeName)) || { employeeName: t.employeeName };
        if (!isEmployeeActiveInPeriod(empObj, trList, yrStart, yrEnd, isAllSc ? '' : rawSc)) return;
      }
      ensure(t.employeeName, fromSc);
    });

    return Array.from(byKey.values());
  }

  function transferEmployee({ employees, villages, subcenters, transfers }, empIdOrPayload, targetUpkendra, newVillages, newBsCode, reason, orderNo, transferType, transferDate, destinationName) {
    let empId = empIdOrPayload;
    if (empIdOrPayload && typeof empIdOrPayload === 'object' && !Array.isArray(empIdOrPayload)) {
      empId = empIdOrPayload.employeeId || empIdOrPayload.id;
      targetUpkendra = empIdOrPayload.toSubcenter || empIdOrPayload.targetUpkendra || empIdOrPayload.newUpkendra;
      newVillages = empIdOrPayload.appliedVillages || empIdOrPayload.newVillages || [];
      newBsCode = empIdOrPayload.newBsCode || empIdOrPayload.bsCode || '';
      reason = empIdOrPayload.reason || '';
      orderNo = empIdOrPayload.orderNumber || empIdOrPayload.orderNo || '';
      transferType = empIdOrPayload.transferType || '';
      transferDate = empIdOrPayload.transferDate || empIdOrPayload.date || '';
      destinationName = empIdOrPayload.destinationName || empIdOrPayload.outOfPhcDestination || '';
    }

    const empList = Array.isArray(employees) ? employees : [];
    const vilList = Array.isArray(villages) ? villages : [];
    const trList = Array.isArray(transfers) ? transfers : [];

    const emp = empList.find(e => e.id === empId || e.employeeName === empId);
    if (!emp) return { success: false, message: 'कर्मचारी सापडला नाही.' };

    const fromUpkendra = emp.upkendra;
    const oldBsCode = emp.bsCode || '';
    const previousVillages = [...(emp.villageList || [])];
    const isOutPhc = String(transferType || '').toUpperCase() === 'OUT_OF_PHC' || isOutOfPhcUpkendra(targetUpkendra);
    const cleanTargetUpk = isOutPhc
      ? buildOutOfPhcLabel(destinationName || (isOutOfPhcUpkendra(targetUpkendra) ? targetUpkendra : ''))
      : (cleanStr(targetUpkendra) || fromUpkendra);
    const cleanNewVillages = isOutPhc
      ? []
      : (Array.isArray(newVillages)
        ? newVillages.map(v => cleanStr(v)).filter(Boolean)
        : String(newVillages || '').split(',').map(v => v.trim()).filter(Boolean));

    const affectedVillages = [];
    previousVillages.forEach(vn => {
      const vr = vilList.find(v => cleanStr(v.villageName || v.name) === cleanStr(vn));
      if (vr && Array.isArray(vr.assignedEmployees)) {
        const beforeLen = vr.assignedEmployees.length;
        vr.assignedEmployees = vr.assignedEmployees.filter(ae => !String(ae).includes(emp.employeeName));
        let changed = vr.assignedEmployees.length !== beforeLen;
        if (vr.ashaName && (vr.ashaName === emp.employeeName || String(vr.ashaName).startsWith(emp.employeeName))) {
          vr.ashaName = '';
          changed = true;
        }
        if (changed) affectedVillages.push(vr);
      }
    });

    emp.upkendra = cleanTargetUpk;
    emp.villageList = cleanNewVillages;
    if (cleanStr(newBsCode)) emp.bsCode = cleanStr(newBsCode);

    if (!isOutPhc) {
      cleanNewVillages.forEach(vn => {
        const vr = vilList.find(v => cleanStr(v.villageName || v.name) === cleanStr(vn));
        if (vr) {
          if (!Array.isArray(vr.assignedEmployees)) vr.assignedEmployees = [];
          const label = `${emp.employeeName} (${emp.category || deriveEmpCategory(emp.designation)})`;
          if (!vr.assignedEmployees.includes(label)) {
            vr.assignedEmployees.push(label);
            if (!affectedVillages.includes(vr)) affectedVillages.push(vr);
          }
          if (emp.category === 'ASHA' && !vr.ashaName) {
            vr.ashaName = emp.employeeName;
            if (!affectedVillages.includes(vr)) affectedVillages.push(vr);
          }
        }
      });
    }

    const dt = normalizeTransferDateInput(transferDate);
    const now = new Date();
    const defaultReason = isOutPhc ? 'प्रा.आ.केंद्राबाहेर बदली (Transfer Out of PHC)' : 'प्रशासकीय बदली (Administrative Transfer)';
    const transferRecord = {
      id: `TR_${Date.now()}`,
      date: dt.iso,
      timestamp: dt.iso,
      dateFormatted: dt.dateFormatted,
      employeeId: emp.id,
      employeeName: emp.employeeName,
      designation: emp.designation,
      fromUpkendra,
      toUpkendra: cleanTargetUpk,
      previousVillages,
      newVillages: cleanNewVillages,
      oldBsCode,
      bsCode: emp.bsCode || '',
      reason: reason || defaultReason,
      orderNo: orderNo || `ORD_${now.getFullYear()}_${trList.length + 1}`
    };
    trList.unshift(transferRecord);

    return {
      success: true,
      employee: emp,
      transferLog: transferRecord,
      transferRecord,
      affectedVillages,
      isOutOfPhc: isOutPhc,
      masterData: syncMasterDataFromEmployees(empList),
      message: isOutPhc
        ? `${emp.employeeName} यांची ${fromUpkendra} मधून ${cleanTargetUpk} नोंद यशस्वी झाली (दि. ${dt.dateFormatted})! त्यांचे पूर्वीचे काम ${fromUpkendra} उपकेंद्रात कायम राहील.`
        : `${emp.employeeName} यांची ${fromUpkendra} मधून ${cleanTargetUpk} येथे यशस्वी बदली झाली (दि. ${dt.dateFormatted})!`
    };
  }

  function importMasterDataCsv({ employees, villages }, csvText) {
    const rows = parseSpreadsheetRows(csvText);
    if (rows.length < 2) {
      return { success: false, message: 'मास्टर डेटा CSV मध्ये किमान एक डेटा ओळ आवश्यक आहे.' };
    }
    const headerCols = rows[0].map(c => String(c || '').toLowerCase());
    let upkendraIdx = headerCols.findIndex(c => c.includes('उपकेंद्र') || c.includes('subcenter'));
    let nameIdx = headerCols.findIndex(c => c.includes('कर्मचारी') || c.includes('name'));
    let desigIdx = headerCols.findIndex(c => c.includes('पदनाम') || c.includes('designation'));
    let codeIdx = headerCols.findIndex(c => c.includes('code') || c.includes('कोड'));
    let vilIdx = headerCols.findIndex(c => c.includes('गाव') || c.includes('village'));
    if (upkendraIdx === -1) upkendraIdx = 0;
    if (nameIdx === -1) nameIdx = 1;
    if (desigIdx === -1) desigIdx = 2;
    if (codeIdx === -1) codeIdx = 3;
    if (vilIdx === -1) vilIdx = 4;

    const empList = Array.isArray(employees) ? employees : [];
    const vilList = Array.isArray(villages) ? villages : [];
    let added = 0, updated = 0;

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length < 2 || !cleanStr(cols[nameIdx])) continue;
      const upkendra = cleanStr(cols[upkendraIdx]) || 'भादा';
      const employeeName = cleanStr(cols[nameIdx]);
      const rawDesig = cleanStr(cols[desigIdx]);
      const bsCode = cleanStr(cols[codeIdx]);
      const villageList = String(cols[vilIdx] || '').split(/[,;]/).map(v => v.trim()).filter(Boolean);

      const category = deriveEmpCategory(rawDesig);
      let designation = rawDesig || 'आरोग्य सेवक (MPW)';
      if (category === 'ASHA') designation = 'आशा स्वयंसेविका (ASHA)';
      else if (category === 'ANM') designation = 'आरोग्य सेविका (ANM)';
      else if (category === 'MO') designation = 'वैद्यकीय अधिकारी (OPD)';
      else if (!rawDesig) designation = 'आरोग्य सेवक (MPW)';

      let emp = empList.find(e => cleanStr(e.employeeName) === employeeName && cleanStr(e.upkendra) === upkendra);
      if (!emp) emp = empList.find(e => cleanStr(e.employeeName) === employeeName);

      if (emp) {
        emp.upkendra = upkendra;
        emp.employeeName = employeeName;
        emp.designation = designation;
        emp.category = category;
        if (bsCode) emp.bsCode = bsCode;
        if (villageList.length > 0) emp.villageList = villageList;
        updated++;
      } else {
        emp = {
          id: `EMP_${String(empList.length + 1).padStart(3, '0')}_${Date.now().toString().slice(-4)}`,
          upkendra,
          employeeName,
          designation,
          category,
          bsCode: bsCode || String(100 + empList.length + 1),
          mobile: '',
          villageList
        };
        empList.push(emp);
        added++;
      }

      villageList.forEach(vName => {
        const vRec = vilList.find(v => cleanStr(v.villageName || v.name) === vName);
        if (!vRec) {
          vilList.push({
            id: `VIL_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            villageName: vName,
            name: vName,
            subcenter: upkendra,
            upkendra,
            population: 0,
            houses: 0,
            households: 0,
            annualSmearTarget: 0,
            target: 0,
            ashaName: category === 'ASHA' ? employeeName : '',
            ashaWorker: category === 'ASHA' ? employeeName : '',
            assignedEmployees: [`${employeeName} (${category})`]
          });
        } else {
          if (!Array.isArray(vRec.assignedEmployees)) vRec.assignedEmployees = [];
          const label = `${employeeName} (${category})`;
          if (!vRec.assignedEmployees.includes(label) && !vRec.assignedEmployees.includes(employeeName)) {
            vRec.assignedEmployees.push(label);
          }
          if (category === 'ASHA' && !vRec.ashaName) vRec.ashaName = employeeName;
        }
      });
    }

    return {
      success: true,
      added,
      updated,
      totalEmployees: empList.length,
      masterData: syncMasterDataFromEmployees(empList),
      message: `मास्टर डेटा यशस्वीरित्या इम्पोर्ट झाला! (${added} नवीन जोडले, ${updated} अद्ययावत केले, एकूण कर्मचारी: ${empList.length})`
    };
  }

  function importBsDataEntryCsv({ bsDataEntry, monthMaster }, csvText, replace = false) {
    const rows = parseSpreadsheetRows(csvText);
    if (rows.length < 2) {
      return { success: false, message: 'किमान एक डेटा ओळ आवश्यक आहे.' };
    }
    const list = Array.isArray(bsDataEntry) ? bsDataEntry : [];
    if (replace) list.length = 0;

    const header = rows[0].map(c => String(c || '').toLowerCase());
    let idIdx = header.findIndex(c => c.includes('id') || c.includes('क्रमांक') || c.includes('अ.क्र.'));
    let dateIdx = header.findIndex(c => c.includes('date') || c.includes('तारीख') || c.includes('दिनांक'));
    let upkendraIdx = header.findIndex(c => c.includes('upkendra') || c.includes('उपकेंद्र'));
    let nameIdx = header.findIndex(c => c.includes('name') || c.includes('कर्मचारी') || c.includes('नाव'));
    let desigIdx = header.findIndex(c => c.includes('designation') || c.includes('पद') || c.includes('पदनाम'));
    let codeIdx = header.findIndex(c => c.includes('code') || c.includes('कोड') || c.includes('bs code'));
    let bundleIdx = header.findIndex(c => c.includes('bundle') || c.includes('बंडल'));
    let pasunIdx = header.findIndex(c => c.includes('pasun') || c.includes('पासून') || c.includes('from'));
    let parayntIdx = header.findIndex(c => c.includes('paraynt') || c.includes('पर्यंत') || c.includes('to'));
    let totalIdx = header.findIndex(c => c.includes('total') || c.includes('एकूण') || c.includes('नमुने'));

    if (dateIdx === -1) dateIdx = 1;
    if (upkendraIdx === -1) upkendraIdx = 2;
    if (nameIdx === -1) nameIdx = 3;
    if (desigIdx === -1) desigIdx = 4;
    if (codeIdx === -1) codeIdx = 5;
    if (bundleIdx === -1) bundleIdx = 6;
    if (pasunIdx === -1) pasunIdx = 7;
    if (parayntIdx === -1) parayntIdx = 8;
    if (totalIdx === -1) totalIdx = 9;

    const importedRows = [];
    let validDateCount = 0, autoNormalizedCount = 0;

    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length < 4 || !cleanStr(cols[nameIdx])) continue;
      const empName = cleanStr(cols[nameIdx]);
      const upkendra = cleanStr(cols[upkendraIdx]) || 'भादा';
      const rawDate = cols[dateIdx] || '';
      const uniqueId = (idIdx !== -1 && cols[idIdx] && String(cols[idIdx]).startsWith('BS_')) ? cleanStr(cols[idIdx]) : '';
      const dateCheck = validateDateDdMmYyyy(rawDate, uniqueId);
      if (dateCheck.isStrictDdMmYyyy) validDateCount++;
      else if (dateCheck.isAutoNormalized) autoNormalizedCount++;

      const dateObj = dateCheck.isValid ? dateCheck.parsedDate : parseIndianDate(rawDate, uniqueId);
      const designation = cleanStr(cols[desigIdx]) || 'आरोग्य सेवक (MPW)';
      const bsCode = cleanStr(cols[codeIdx]) || '54';
      const bundleNumber = cleanStr(cols[bundleIdx]) || `B_2026_${list.length + 1}`;
      const pasun = toInt(cols[pasunIdx], 1);
      const paraynt = toInt(cols[parayntIdx], pasun);
      const total = cols[totalIdx] ? toInt(cols[totalIdx], (paraynt >= pasun ? (paraynt - pasun + 1) : 0)) : Math.max(1, paraynt - pasun + 1);
      const finalId = uniqueId || `BS_${dateObj.getFullYear()}${String(dateObj.getMonth() + 1).padStart(2, '0')}${String(dateObj.getDate()).padStart(2, '0')}_${bsCode}_${list.length + 1}`;

      const row = [finalId, dateObj, upkendra, empName, designation, bsCode, bundleNumber, pasun, paraynt, total];
      const existingIdx = list.findIndex(r => r[0] === finalId);
      if (existingIdx !== -1) list[existingIdx] = row;
      else list.push(row);
      importedRows.push(row);
    }

    if (importedRows.length === 0) {
      return { success: false, message: 'वैध रक्त नमुना नोंदी आढळल्या नाहीत.' };
    }
    if (Array.isArray(monthMaster) && monthMaster.length > 0) {
      recalculateAllMonthProgressives(monthMaster);
    }

    return {
      success: true,
      count: importedRows.length,
      importedRows,
      validDateCount,
      autoNormalizedCount,
      message: `एकूण ${importedRows.length} रक्त नमुना नोंदी यशस्वीरित्या इम्पोर्ट झाल्या!`
    };
  }

  function importVillageDetailsCsv({ villageDetails, bsDataEntry, monthMaster }, csvText, replace = false) {
    const rows = parseSpreadsheetRows(csvText);
    if (rows.length < 2) {
      return { success: false, message: 'किमान एक डेटा ओळ आवश्यक आहे.' };
    }
    const list = Array.isArray(villageDetails) ? villageDetails : [];
    if (replace) list.length = 0;

    const header = rows[0].map(c => String(c || '').toLowerCase());
    let bsIdIdx = header.findIndex(c => c.includes('id') || c.includes('bs'));
    let empIdx = header.findIndex(c => c.includes('कर्मचारी') || c.includes('employee') || c.includes('नाव'));
    let dateIdx = header.findIndex(c => c.includes('दिनांक') || c.includes('तारीख') || c.includes('date'));
    let vilIdx = header.findIndex(c => c.includes('गाव') || c.includes('village'));
    let totIdx = header.findIndex(c => c.includes('एकूण') || c.includes('total') || c.includes('नमुने'));
    let maleIdx = header.findIndex(c => c.includes('पुरुष') || c.includes('male'));
    let femIdx = header.findIndex(c => c.includes('स्त्री') || c.includes('female'));
    let upkIdx = header.findIndex(c => c.includes('उपकेंद्र') || c.includes('upkendra'));

    if (bsIdIdx === -1) bsIdIdx = 0;
    if (empIdx === -1) empIdx = 1;
    if (dateIdx === -1) dateIdx = 2;
    if (vilIdx === -1) vilIdx = 3;
    if (totIdx === -1) totIdx = 4;
    if (maleIdx === -1) maleIdx = 5;
    if (femIdx === -1) femIdx = 6;
    if (upkIdx === -1) upkIdx = 7;

    const importedRows = [];
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length < 4 || !cleanStr(cols[vilIdx])) continue;
      const bsId = cleanStr(cols[bsIdIdx]) || `BS_${Date.now()}_${i}`;
      const empName = cleanStr(cols[empIdx]) || '';
      const dateCheck = validateDateDdMmYyyy(cols[dateIdx] || '', bsId);
      const dateObj = dateCheck.isValid ? dateCheck.parsedDate : parseIndianDate(cols[dateIdx] || '', bsId);
      const vName = cleanStr(cols[vilIdx]);
      const male = toInt(cols[maleIdx], 0);
      const female = toInt(cols[femIdx], 0);
      const total = cols[totIdx] ? toInt(cols[totIdx], male + female) : (male + female);
      const upk = cleanStr(cols[upkIdx]) || 'भादा';

      const row = [bsId, empName, dateObj, vName, total, male, female, upk];
      const existingIdx = list.findIndex(v => v[0] === bsId && cleanStr(v[3]) === vName);
      if (existingIdx !== -1) list[existingIdx] = row;
      else list.push(row);
      importedRows.push(row);
    }

    if (importedRows.length === 0) {
      return { success: false, message: 'वैध गावनिहाय नोंदी आढळल्या नाहीत.' };
    }
    if (Array.isArray(bsDataEntry) && bsDataEntry.length > 0) {
      reconcileVillageDetailsWithBsData(bsDataEntry, list);
    }
    if (Array.isArray(monthMaster) && monthMaster.length > 0) {
      recalculateAllMonthProgressives(monthMaster);
    }

    return {
      success: true,
      count: importedRows.length,
      importedRows,
      message: `एकूण ${importedRows.length} गावनिहाय नमुना नोंदी यशस्वीरित्या इम्पोर्ट झाल्या!`
    };
  }

  function importMonthMasterCsv({ monthMaster }, csvText) {
    const rows = parseSpreadsheetRows(csvText);
    if (rows.length < 2) {
      return { success: false, message: 'मासिक निर्देशांक CSV मध्ये किमान एक डेटा ओळ आवश्यक आहे.' };
    }
    const list = ensureMonthRanges(monthMaster);
    const header = rows[0].map(c => String(c || '').toLowerCase());
    const findIdx = (terms, def) => {
      const idx = header.findIndex(h => terms.some(t => h.includes(t)));
      return idx !== -1 ? idx : def;
    };

    const mNameIdx = findIdx(['महिना', 'month'], 0);
    const opdIdx = header.findIndex(h => (h.includes('बाह्यरुग्ण') || h.includes('opd')) && !h.includes('प्र.') && !h.includes('प्रगत'));
    const feverIdx = header.findIndex(h => (h.includes('तापाचे') || h.includes('fever')) && !h.includes('प्र.') && !h.includes('प्रगत'));
    const smearIdx = header.findIndex(h => (h.includes('रक्त') || h.includes('smear')) && !h.includes('प्र.') && !h.includes('प्रगत'));
    const treatedIdx = header.findIndex(h => (h.includes('उपचारीत') || h.includes('treated')) && !h.includes('प्र.') && !h.includes('प्रगत'));
    const cqIdx = header.findIndex(h => (h.includes('क्लोरोक्वीन') || h.includes('chloroquine')) && !h.includes('प्र.') && !h.includes('प्रगत'));
    const mpwFn1Idx = header.findIndex(h => h.includes('mpw') && (h.includes('1') || h.includes('१') || h.includes('पहिला')));
    const mpwFn2Idx = header.findIndex(h => h.includes('mpw') && (h.includes('2') || h.includes('२') || h.includes('दुसरा')));
    const mpwIdx = header.findIndex(h => h.includes('mpw') && !h.includes('प्र.') && !h.includes('प्रगत') && !h.includes('1') && !h.includes('2') && !h.includes('१') && !h.includes('२'));
    const anmFn1Idx = header.findIndex(h => h.includes('anm') && (h.includes('1') || h.includes('१') || h.includes('पहिला')));
    const anmFn2Idx = header.findIndex(h => h.includes('anm') && (h.includes('2') || h.includes('२') || h.includes('दुसरा')));
    const anmIdx = header.findIndex(h => h.includes('anm') && !h.includes('प्र.') && !h.includes('प्रगत') && !h.includes('1') && !h.includes('2') && !h.includes('१') && !h.includes('२'));
    const ashaIdx = header.findIndex(h => (h.includes('आशा') || h.includes('asha')) && !h.includes('प्र.') && !h.includes('प्रगत'));

    let updated = 0;
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || !cleanStr(cols[mNameIdx])) continue;
      const mName = cleanStr(cols[mNameIdx]);
      let target = list.find(m => cleanStr(m.name) === mName || cleanStr(m.name).includes(mName.split(' ')[0]));
      if (!target) continue;

      if (opdIdx !== -1 && cols[opdIdx] !== '') target.newOpd = toInt(cols[opdIdx], target.newOpd);
      if (smearIdx !== -1 && cols[smearIdx] !== '') {
        target.bloodSmears = toInt(cols[smearIdx], target.bloodSmears);
        target.bloodSmearsManual = true;
      } else if (feverIdx !== -1 && cols[feverIdx] !== '') {
        target.bloodSmears = toInt(cols[feverIdx], target.bloodSmears);
      }
      target.feverCases = feverIdx !== -1 && cols[feverIdx] !== '' ? toInt(cols[feverIdx], target.bloodSmears) : target.bloodSmears;
      target.treatedCases = treatedIdx !== -1 && cols[treatedIdx] !== '' ? toInt(cols[treatedIdx], target.bloodSmears) : target.bloodSmears;
      if (cqIdx !== -1 && cols[cqIdx] !== '') target.chloroquineSpent = toInt(cols[cqIdx], target.chloroquineSpent);

      if (mpwFn1Idx !== -1 && cols[mpwFn1Idx] !== '') target.mpwFn1 = toInt(cols[mpwFn1Idx], 0);
      if (mpwFn2Idx !== -1 && cols[mpwFn2Idx] !== '') target.mpwFn2 = toInt(cols[mpwFn2Idx], 0);
      if (mpwIdx !== -1 && cols[mpwIdx] !== '') target.mpwHomeVisits = toInt(cols[mpwIdx], (target.mpwFn1 || 0) + (target.mpwFn2 || 0));
      else if (mpwFn1Idx !== -1 || mpwFn2Idx !== -1) target.mpwHomeVisits = (target.mpwFn1 || 0) + (target.mpwFn2 || 0);

      if (anmFn1Idx !== -1 && cols[anmFn1Idx] !== '') target.anmFn1 = toInt(cols[anmFn1Idx], 0);
      if (anmFn2Idx !== -1 && cols[anmFn2Idx] !== '') target.anmFn2 = toInt(cols[anmFn2Idx], 0);
      if (anmIdx !== -1 && cols[anmIdx] !== '') target.anmHomeVisits = toInt(cols[anmIdx], (target.anmFn1 || 0) + (target.anmFn2 || 0));
      else if (anmFn1Idx !== -1 || anmFn2Idx !== -1) target.anmHomeVisits = (target.anmFn1 || 0) + (target.anmFn2 || 0);

      if (ashaIdx !== -1 && cols[ashaIdx] !== '') target.ashaHomeVisits = toInt(cols[ashaIdx], 0);
      updated++;
    }

    recalculateAllMonthProgressives(list);
    return {
      success: updated > 0,
      count: updated,
      updatedMonths: list,
      message: updated > 0
        ? `एकूण ${updated} महिन्यांची निर्देशक माहिती यशस्वीरित्या इम्पोर्ट व अद्ययावत झाली!`
        : 'जुळणारी महिने नावे आढळली नाहीत.'
    };
  }

  function importDengueOldDataCsv({ dengueEntries }, csvText, replace = false) {
    const rows = parseSpreadsheetRows(csvText);
    if (rows.length === 0) {
      return { success: false, message: 'CSV मजकूर रिकामा आहे.' };
    }
    const list = Array.isArray(dengueEntries) ? dengueEntries : [];
    if (replace) list.length = 0;

    let bestHeaderRowIdx = 0;
    let maxMatches = 0;
    const keyWords = ['नाव', 'name', 'patient', 'वय', 'age', 'लिंग', 'sex', 'गाव', 'village', 'नोंदणी', 'reg', 'दिनांक', 'date', 'डेंगी', 'dengue', 'चिकनगुनिया', 'chikungunya', 'निकाल', 'result'];
    for (let r = 0; r < Math.min(rows.length, 8); r++) {
      const rowText = rows[r].map(c => String(c || '').toLowerCase()).join(' ');
      let matches = 0;
      keyWords.forEach(kw => { if (rowText.includes(kw)) matches++; });
      if (matches > maxMatches) { maxMatches = matches; bestHeaderRowIdx = r; }
    }

    const header = rows[bestHeaderRowIdx].map(c => String(c || '').toLowerCase());
    let nameIdx = header.findIndex(c => c.includes('नाव') || c.includes('patient') || c.includes('name') || c.includes('रुग्ण'));
    const regIdx = header.findIndex(c => c.includes('नोंदणी') || c.includes('reg') || c.includes('opd') || c.includes('ipd'));
    const mobileIdx = header.findIndex(c => c.includes('मोबाईल') || c.includes('mobile') || c.includes('phone'));
    const houseIdx = header.findIndex(c => c.includes('घर') || c.includes('house'));
    const villageIdx = header.findIndex(c => c.includes('गाव') || c.includes('village') || c.includes('पत्ता'));
    const upkIdx = header.findIndex(c => c.includes('उपकेंद्र') || c.includes('upkendra') || c.includes('subcenter'));
    const ageIdx = header.findIndex(c => c.includes('वय') || c.includes('age'));
    const sexIdx = header.findIndex(c => c.includes('लिंग') || c.includes('sex') || c.includes('gender'));
    const dateIdx = header.findIndex(c => c.includes('नमुना दिनांक') || c.includes('collection') || c.includes('date') || c.includes('तारीख') || c.includes('दिनांक'));
    const onsetIdx = header.findIndex(c => c.includes('लक्षणे') || c.includes('onset'));
    const dResIdx = header.findIndex(c => c.includes('डेंगी') || c.includes('dengue'));
    const cResIdx = header.findIndex(c => c.includes('चिकनगुनिया') || c.includes('chik'));

    if (nameIdx === -1 && header.length >= 1) {
      nameIdx = (header[0].includes('reg') || header[0].includes('id') || header[0].includes('क्र')) ? 1 : 0;
    }

    const nowIso = new Date().toISOString();
    const importedEntries = [];
    for (let i = bestHeaderRowIdx + 1; i < rows.length; i++) {
      const cols = rows[i];
      if (!cols || cols.length === 0) continue;
      const pName = cleanStr(nameIdx !== -1 ? cols[nameIdx] : cols[0]).toUpperCase();
      if (!pName || pName === '-' || pName === 'NAME' || pName.includes('नाव')) continue;

      const dColl = (dateIdx !== -1 && cols[dateIdx]) ? (formatDateIso(cols[dateIdx], nowIso.slice(0, 10))) : nowIso.slice(0, 10);
      const dOnset = (onsetIdx !== -1 && cols[onsetIdx]) ? (formatDateIso(cols[onsetIdx], dColl)) : dColl;
      const pReg = (regIdx !== -1 && cols[regIdx]) ? cleanStr(cols[regIdx]) : '-';
      const pVillage = (villageIdx !== -1 && cols[villageIdx]) ? cleanStr(cols[villageIdx]) : 'भादा';

      let pAge = 0, pSex = 'FEMALE';
      if (ageIdx !== -1 && cols[ageIdx]) {
        const rawA = cleanStr(cols[ageIdx]);
        const mA = rawA.match(/\d+/);
        if (mA) pAge = parseInt(mA[0], 10) || 0;
        if (rawA.toUpperCase().includes('/M') || rawA.toUpperCase().includes('MALE') || rawA.includes('पुरुष')) pSex = 'MALE';
      }
      if (sexIdx !== -1 && cols[sexIdx]) {
        const rawS = cleanStr(cols[sexIdx]).toUpperCase();
        if (rawS === 'M' || rawS.startsWith('MALE') || rawS.includes('पुरुष')) pSex = 'MALE';
        else if (rawS === 'F' || rawS.startsWith('FEM') || rawS.includes('स्त्री')) pSex = 'FEMALE';
      }

      const dRes = (dResIdx !== -1 && cols[dResIdx]) ? cleanStr(cols[dResIdx]) : 'Pending';
      const cRes = (cResIdx !== -1 && cols[cResIdx]) ? cleanStr(cols[cResIdx]) : 'Pending';
      const rec = {
        id: `DENGUE_${dColl.replace(/-/g, '')}_${pReg !== '-' ? pReg.replace(/[^a-zA-Z0-9]/g, '_') : Math.floor(1000 + Math.random() * 9000)}`,
        patientName: pName,
        mobile: (mobileIdx !== -1 && cols[mobileIdx]) ? cleanStr(cols[mobileIdx]) : '-',
        houseNo: (houseIdx !== -1 && cols[houseIdx]) ? cleanStr(cols[houseIdx]) : '-',
        village: pVillage,
        upkendra: (upkIdx !== -1 && cols[upkIdx]) ? cleanStr(cols[upkIdx]) : 'भादा',
        taluka: 'AUSA',
        district: 'LATUR',
        hospitalAddress: 'प्राथमिक आरोग्य केंद्र भादा',
        patientRegNo: pReg,
        age: pAge,
        sex: pSex,
        dateOnset: dOnset,
        sampleNature: 'Serum',
        dateCollection: dColl,
        dengueResult: dRes || 'Pending',
        chikungunyaResult: cRes || 'Pending',
        testResult: (dRes === 'Positive' || cRes === 'Positive')
          ? `Positive (${dRes === 'Positive' ? 'Dengue' : ''}${cRes === 'Positive' ? ' Chik' : ''})`.trim()
          : (dRes || 'Pending'),
        createdAt: nowIso
      };

      const exIdx = list.findIndex(e => e.id === rec.id || (e.patientName === pName && e.dateCollection === dColl));
      if (exIdx !== -1) {
        list[exIdx] = { ...list[exIdx], ...rec, id: list[exIdx].id };
        importedEntries.push(list[exIdx]);
      } else {
        list.push(rec);
        importedEntries.push(rec);
      }
    }

    if (importedEntries.length === 0) {
      return { success: false, message: 'फाईलमध्ये वैध रुग्णांचे नाव किंवा डेटा आढळला नाही.' };
    }
    return {
      success: true,
      count: importedEntries.length,
      entries: importedEntries,
      message: `एकूण ${importedEntries.length} डेंगी व चिकनगुनिया नोंदी यशस्वीरित्या आयात झाल्या!`
    };
  }

  // ==================== UPLOAD TEMPLATES & STATIC EXPORT PAYLOADS ====================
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

  function toUtf8CsvString(headers, rows) {
    const escapeCell = v => {
      const s = v == null ? '' : String(v);
      return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.map(escapeCell).join(',')];
    (rows || []).forEach(r => {
      lines.push((r || []).map(escapeCell).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  function buildStaticExportPayload(rawUrl, state = {}) {
    let pathname = '';
    let query = {};
    try {
      const u = new URL(String(rawUrl || ''), 'http://localhost');
      pathname = u.pathname;
      u.searchParams.forEach((v, k) => { query[k] = v; });
    } catch {
      pathname = String(rawUrl || '').split('?')[0];
    }

    const isXlsx = pathname.endsWith('.xlsx') || pathname.endsWith('.xls');
    const format = pathname.endsWith('.xlsx') ? 'xlsx' : (pathname.endsWith('.xls') ? 'xlsx' : 'csv');

    const tplMatch = pathname.match(/^\/api\/export\/upload-template\/([^/.]+)\.(xlsx|csv)$/i);
    if (tplMatch) {
      const key = resolveUploadTemplateKey(tplMatch[1]);
      if (!key || !UPLOAD_TEMPLATES[key]) return null;
      const tpl = UPLOAD_TEMPLATES[key];
      return { filename: tpl.filename, sheetName: tpl.sheetName, headers: tpl.headers, rows: tpl.rows, format: tplMatch[2].toLowerCase() };
    }

    if (pathname === '/api/download-dengue-template' || pathname === '/api/download-dengue-excel-template' || pathname === '/api/download-dengue-english-template') {
      const tpl = UPLOAD_TEMPLATES.dengue;
      const headers = pathname.includes('english')
        ? ['ID', 'Patient Name', 'Mobile', 'House No', 'Village', 'Subcenter', 'Age', 'Sex', 'Onset Date', 'Sample Nature', 'Collection Date', 'Dengue Result', 'Chikungunya Result']
        : tpl.headers;
      return {
        filename: 'dengue_chikungunya_sample_template',
        sheetName: 'Dengue_Chikungunya',
        headers,
        rows: tpl.rows,
        format: pathname.includes('excel') ? 'xlsx' : 'csv'
      };
    }

    if (pathname === '/api/export/employees.csv' || pathname === '/api/export/employees.xlsx' || pathname === '/api/export/master-data.csv' || pathname === '/api/export/master-data.xlsx') {
      const emps = state.employees || state.masterData || [];
      return {
        filename: pathname.includes('master-data') ? 'MasterData_PHC_Bhada' : 'EmployeesMaster_PHC_Bhada',
        sheetName: 'EmployeesMaster',
        headers: ['कर्मचारी आयडी', 'उपकेंद्र', 'कर्मचारी नाव', 'पदनाम', 'प्रवर्ग', 'BS Code', 'मोबाईल', 'लागू असणारी गावे'],
        rows: emps.map(e => [e.id || '', e.upkendra || '', e.employeeName || '', e.designation || '', e.category || deriveEmpCategory(e.designation), e.bsCode || '', e.mobile || '', Array.isArray(e.villageList) ? e.villageList.join('; ') : '']),
        format: isXlsx ? 'xlsx' : 'csv'
      };
    }

    if (pathname === '/api/export/villages.csv' || pathname === '/api/export/villages.xlsx') {
      const vils = state.villages || [];
      return {
        filename: 'VillagesMaster_PHC_Bhada',
        sheetName: 'VillagesMaster',
        headers: ['गाव आयडी', 'गावाचे नाव', 'उपकेंद्र', 'ग्रामपंचायत', 'लोकसंख्या', 'घरांची संख्या', 'वार्षिक उद्दिष्ट', 'आशा नाव', 'नियुक्त कर्मचारी'],
        rows: vils.map(v => [v.id || '', v.villageName || v.name || '', v.subcenter || v.upkendra || '', v.gramPanchayat || v.grampanchayat || v.gram_panchayat || '', v.population || 0, v.houses || v.households || 0, v.annualSmearTarget || v.target || 0, v.ashaName || v.ashaWorker || '', Array.isArray(v.assignedEmployees) ? v.assignedEmployees.join('; ') : '']),
        format
      };
    }

    if (pathname === '/api/export/subcenters.csv' || pathname === '/api/export/subcenters.xlsx') {
      const scs = state.subcenters || [];
      return {
        filename: 'SubcenterMaster_PHC_Bhada',
        sheetName: 'SubcenterMaster',
        headers: ['उपकेंद्र आयडी', 'उपकेंद्र नाव', 'मुख्यालय', 'लोकसंख्या', 'घरांची संख्या', 'समाविष्ट गावे', 'संपर्क व्यक्ती', 'मोबाईल'],
        rows: scs.map(s => [s.id || '', s.name || '', s.headquarter || '', s.population || 0, s.houses || 0, Array.isArray(s.villages) ? s.villages.join('; ') : '', s.contactPerson || '', s.contactPhone || '']),
        format
      };
    }

    if (pathname === '/api/export/transfers.csv' || pathname === '/api/export/transfers.xlsx') {
      const trs = state.transfers || [];
      return {
        filename: 'TransferHistory_PHC_Bhada',
        sheetName: 'TransferHistory',
        headers: ['बदली आयडी', 'दिनांक', 'कर्मचारी नाव', 'पदनाम', 'पूर्वीचे उपकेंद्र', 'नवीन उपकेंद्र', 'पूर्वीची गावे', 'नवीन गावे', 'BS Code', 'कारण', 'आदेश क्र'],
        rows: trs.map(t => [t.id || '', t.dateFormatted || formatDateDisplay(t.date), t.employeeName || '', t.designation || '', t.fromUpkendra || '', t.toUpkendra || '', Array.isArray(t.previousVillages) ? t.previousVillages.join('; ') : '', Array.isArray(t.newVillages) ? t.newVillages.join('; ') : '', t.bsCode || '', t.reason || '', t.orderNo || '']),
        format
      };
    }

    if (pathname === '/api/export/bs-data.csv' || pathname === '/api/export/bs-data.xlsx') {
      const bs = state.bsDataEntry || [];
      return {
        filename: 'BsDataEntry_PHC_Bhada',
        sheetName: 'BsDataEntry',
        headers: ['BS_ID', 'तारीख', 'उपकेंद्र', 'कर्मचारी नाव', 'पदनाम', 'BS Code', 'बंडल क्र.', 'पासून', 'पर्यंत', 'एकूण नमुने'],
        rows: bs.map(r => [r[0] || '', formatDateDisplay(r[1]), r[2] || '', r[3] || '', r[4] || '', r[5] || '', r[6] || '', r[7] || 0, r[8] || 0, r[9] || 0]),
        format
      };
    }

    if (pathname === '/api/export/village-details.csv' || pathname === '/api/export/village-details.xlsx') {
      const vds = state.villageDetails || [];
      return {
        filename: 'VillageDetails_PHC_Bhada',
        sheetName: 'VillageDetails',
        headers: ['BS_ID', 'कर्मचारी नाव', 'तारीख', 'गाव', 'एकूण नमुने', 'पुरुष', 'स्त्री', 'उपकेंद्र'],
        rows: vds.map(v => [v[0] || '', v[1] || '', formatDateDisplay(v[2]), v[3] || '', v[4] || 0, v[5] || 0, v[6] || 0, v[7] || '']),
        format
      };
    }

    if (pathname === '/api/export/month-master.csv' || pathname === '/api/export/month-master.xlsx') {
      const ms = recalculateAllMonthProgressives([...(state.monthMaster || [])]);
      return {
        filename: 'MonthMaster_PHC_Bhada_2026',
        sheetName: 'MonthMaster',
        headers: [
          'महिना (Month)', 'पंधरवडा १ सुरु', 'पंधरवडा १ शेवट', 'पंधरवडा २ सुरु', 'पंधरवडा २ शेवट',
          'नवीन बाह्यरुग्ण मासिक', 'नवीन बाह्यरुग्ण प्रगत', 'MPW FN1', 'MPW FN2', 'MPW एकूण', 'MPW प्रगत',
          'ANM FN1', 'ANM FN2', 'ANM एकूण', 'ANM प्रगत', 'आशा मासिक', 'आशा प्रगत',
          'तापाचे रुग्ण मासिक', 'तापाचे रुग्ण प्रगत', 'रक्त नमुणे मासिक', 'रक्त नमुणे प्रगत',
          'उपचारीत मासिक', 'उपचारीत प्रगत', 'क्लोरोक्वीन मासिक', 'क्लोरोक्वीन प्रगत'
        ],
        rows: ms.map(m => [
          m.name, formatDateDisplay(m.f1Start), formatDateDisplay(m.f1End), formatDateDisplay(m.f2Start), formatDateDisplay(m.f2End),
          m.newOpd || 0, m.progNewOpd || 0, m.mpwFn1 || 0, m.mpwFn2 || 0, m.mpwHomeVisits || 0, m.progMpwHomeVisits || 0,
          m.anmFn1 || 0, m.anmFn2 || 0, m.anmHomeVisits || 0, m.progAnmHomeVisits || 0,
          m.ashaHomeVisits || 0, m.progAshaHomeVisits || 0,
          m.feverCases || 0, m.progFeverCases || 0, m.bloodSmears || 0, m.progBloodSmears || 0,
          m.treatedCases || 0, m.progTreatedCases || 0, m.chloroquineSpent || 0, m.progChloroquineSpent || 0
        ]),
        format
      };
    }

    if (pathname === '/api/export/monthly-indicators.csv' || pathname === '/api/export/monthly-indicators.xlsx') {
      const ms = recalculateAllMonthProgressives([...(state.monthMaster || [])]);
      return {
        filename: 'NVBDCP_Monthly_Indicators_PHC_Bhada',
        sheetName: 'Monthly_Indicators',
        headers: [
          'महिना (Month)', 'नवीन बाह्यरुग्ण मासिक', 'नवीन बाह्यरुग्ण प्रगत',
          'तापाचे रुग्ण मासिक', 'तापाचे रुग्ण प्रगत', 'घेतलेले रक्त नमुणे मासिक', 'घेतलेले रक्त नमुणे प्रगत',
          'उपचारीत रुग्ण मासिक', 'उपचारीत रुग्ण प्रगत', 'क्लोरोक्वीन गोळ्या मासिक', 'क्लोरोक्वीन गोळ्या प्रगत',
          'MPW गृहभेटी १', 'MPW गृहभेटी २', 'MPW एकूण', 'MPW प्रगत',
          'ANM गृहभेटी १', 'ANM गृहभेटी २', 'ANM एकूण', 'ANM प्रगत'
        ],
        rows: ms.map(m => [
          m.name, m.newOpd || 0, m.progNewOpd || 0,
          m.feverCases || 0, m.progFeverCases || 0, m.bloodSmears || 0, m.progBloodSmears || 0,
          m.treatedCases || 0, m.progTreatedCases || 0, m.chloroquineSpent || 0, m.progChloroquineSpent || 0,
          m.mpwFn1 || 0, m.mpwFn2 || 0, m.mpwHomeVisits || 0, m.progMpwHomeVisits || 0,
          m.anmFn1 || 0, m.anmFn2 || 0, m.anmHomeVisits || 0, m.progAnmHomeVisits || 0
        ]),
        format
      };
    }

    if (pathname === '/api/export/dengue-samples.csv' || pathname === '/api/export/dengue-samples.xlsx') {
      const entries = state.dengueEntries || [];
      return {
        filename: 'phc_bhada_dengue_chikungunya_samples',
        sheetName: 'Dengue_Chikungunya',
        headers: [
          'आयडी (ID)', 'रुग्णाचे नाव (Patient Name)', 'मोबाईल (Mobile)', 'घर क्र. (House No)',
          'गाव (Village)', 'तालुका (Taluka)', 'जिल्हा (District)', 'रुग्णालय पत्ता',
          'नोंदणी क्र.', 'वार्ड', 'बेड', 'वय', 'लिंग',
          'लक्षणे सुरू दिनांक', 'नमुना प्रकार', 'नमुना घेतल्याचा दिनांक',
          'डेंगी निष्कर्ष', 'चिकनगुनिया निष्कर्ष', 'एकूण स्थिती'
        ],
        rows: entries.map(e => [
          e.id || '', e.patientName || '', e.mobile || '-', e.houseNo || '-',
          e.village || '', e.taluka || 'AUSA', e.district || 'LATUR', e.hospitalAddress || '',
          e.patientRegNo || '-', e.wardNo || '--', e.bedNo || '--', e.age || 0, e.sex || '',
          e.dateOnset || '', e.sampleNature || 'Serum', e.dateCollection || '',
          e.dengueResult || 'Pending', e.chikungunyaResult || 'Pending', e.testResult || 'Pending'
        ]),
        format
      };
    }

    if (pathname === '/api/export/nwbdcp-water-sources.xlsx' || pathname === '/api/export/nwbdcp-water-sources.csv') {
      const sources = filterWaterSources(state.waterSources || [], query);
      return {
        filename: `phc_bhada_nwbdcp_water_sources_${new Date().toISOString().slice(0, 10)}`,
        sheetName: 'Water_Sources',
        headers: ['आयडी (ID)', 'उपकेंद्र (Subcenter)', 'गाव (Village)', 'जलस्त्रोताचे नाव (Source Name)', 'स्त्रोत प्रकार (Source Type)', 'मालकी (Ownership)', 'स्थिती (Status)', 'पत्ता/ठिकाण (Location)'],
        rows: sources.map(s => [s.id || '', s.subcenter || '', s.village || '', s.sourceName || '', s.sourceType || '', s.ownership || '', s.status || '', s.location || '']),
        format
      };
    }

    if (pathname === '/api/export/nwbdcp-samples.xlsx' || pathname === '/api/export/nwbdcp-samples.csv') {
      const rawType = String(query.testType || '').trim().toUpperCase();
      const isBp = rawType === 'BP' || rawType === 'BLEACHING';
      const isChem = !isBp && rawType === 'CHEM';
      const mode = isBp ? 'BP' : (isChem ? 'CHEM' : 'BIO');
      const samples = filterDispatchedSamples(state.sampleDispatches || [], { ...query, testType: mode });
      const groups = groupNwbdcpSamplesByBatchDate(samples, mode);
      const orderedRows = [];
      groups.forEach(g => {
        g.samples.forEach((s, idx) => {
          if (isBp) {
            const bd = s.bleachingData || {};
            orderedRows.push([
              g.batchCode || '',
              s.dispatchSrNo || (idx + 1),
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
              isSafeReportUrl(s.reportFileUrl) ? s.reportFileUrl : '',
              s.labRemarks || s.remarks || ''
            ]);
          } else {
            orderedRows.push([
              g.batchCode || '',
              s.dispatchDate || '',
              s.dispatchSrNo || (idx + 1),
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
              s.result || '',
              s.status || '',
              s.reportFileName || '',
              isSafeReportUrl(s.reportFileUrl) ? s.reportFileUrl : '',
              s.labRemarks || s.remarks || ''
            ]);
          }
        });
      });
      if (isBp) {
        return {
          filename: `phc_bhada_bleaching_powder_samples_${new Date().toISOString().slice(0, 10)}`,
          sheetName: 'Bleaching_Powder_Register',
          headers: [
            'बॅच कोड (Batch Code)', 'अ.क्र. (Sr No)', 'नमुना आयडी (Sample ID)', 'उपकेंद्र (Subcenter)',
            'ग्रामपंचायत (Grampanchayat)', 'संकलन दिनांक (Date of Collection)', 'पाठवणी दिनांक (Date of Sent)',
            'कंपनीचे नाव (Company Name)', 'ब्रँडचे नाव (Brand Name)', 'बॅच क्र. (Batch No.)', 'MFD', 'EXP',
            'प्रयोगशाळा (Lab Name)', 'अहवाल दिनांक (Report Date)', 'प्रयोगशाळा जा.क्र. (Lab Ref No)',
            '% क्लोरीन आढळले (% Chlorine Found)', 'निकाल (योग्य / अयोग्य)', 'स्थिती (Status)',
            'अपलोड अहवाल फाईल (Report File)', 'अपलोड अहवाल लिंक (Report URL)', 'शेरा (Remarks)'
          ],
          rows: orderedRows,
          format
        };
      }
      return {
        filename: `phc_bhada_nwbdcp_samples_${new Date().toISOString().slice(0, 10)}`,
        sheetName: 'Sample_Register',
        headers: [
          'बॅच क्र. (Batch Code)', 'पाठवणी दिनांक', 'अ.क्र.', 'नमुना आयडी (Sample ID)', 'पाणी संकलन दिनांक',
          'उपकेंद्र', 'गाव', 'जलस्त्रोताचे नाव', 'स्त्रोत कोड', 'स्त्रोत प्रकार', 'मालकी',
          'प्रयोगशाळा', 'प्रयोगशाळा जा.क्र.', 'अहवाल दिनांक', 'नमुना निकाल', 'स्थिती',
          'अपलोड अहवाल फाईल', 'अपलोड अहवाल लिंक (URL)', 'शेरा'
        ],
        rows: orderedRows,
        format
      };
    }

    if (pathname === '/api/export/nwbdcp-consolidated-monthly.xlsx' || pathname === '/api/export/nwbdcp-consolidated-monthly.csv') {
      const report = generateNwbdcpConsolidatedMonthlyReport(state, query);
      const excel = buildNwbdcpConsolidatedMonthlyExcelPayload(report);
      return {
        ...excel,
        format
      };
    }

    if (pathname === '/api/export/nwbdcp-template.xlsx' || pathname === '/api/export/nwbdcp-template.csv') {
      return {
        filename: 'NWBDCP_Historical_Sample_Import_Template',
        sheetName: 'Template',
        headers: [
          'उपकेंद्र (Subcenter)', 'गाव (Village)', 'स्त्रोत आयडी (Source ID)', 'जलस्त्रोताचे नाव (Source Name)',
          'स्त्रोत प्रकार (Source Type)', 'मालकी (Ownership)', 'पाठवणी दिनांक (Dispatch Date)', 'नमुना आयडी (Sample ID)',
          'तपासणी निकाल (Result)', 'प्रयोगशाळा नाव (Lab Name)', 'अहवाल दिनांक (Report Date)', 'शेरा (Remarks)'
        ],
        rows: [
          ['भादा', 'भादा', 'WS-BHD-TAP-001', 'भादा सार्वजनिक पाणीपुरवठा योजना (नळ योजना)', 'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)', 'शासकीय', '2026-01-15', 'NWBDCP-20260115-0001', 'पिण्यास योग्य', 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर', '2026-01-20', '२०२५-२६ मधील नमुना तपासणी'],
          ['भादा', 'भादा', 'WS-BHD-HP-001', 'भादा जि.प. शाळा परिसर हातपंप', 'हातपंप', 'शासकीय', '2026-01-15', 'NWBDCP-20260115-0002', 'पिण्यास अयोग्य', 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर', '2026-01-20', 'टीसीएल क्लोरिन वापर सूचना दिली'],
          ['आलमला', 'आलमला', 'WS-ALM-WLL-001', 'आलमला मुख्य सार्वजनिक विहीर', 'विहीर', 'शासकीय', '2026-01-18', 'NWBDCP-20260118-0001', 'अहवाल अप्राप्त', 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर', '', 'अहवाल प्रतीक्षेत']
        ],
        format
      };
    }

    return null;
  }

  // ==================== NWBDCP WATER QUALITY MANAGEMENT HELPERS ====================
  function generateWaterSourceCode(waterSources, subcenter, sourceType) {
    const scPrefixMap = {
      'भादा': 'BHD', 'आलमला': 'ALM', 'कोरंगळा': 'KRG',
      'बोरगाव': 'BRG', 'भेटा': 'BHT', 'लखनगाव': 'LKH', 'शिवली': 'SHV'
    };
    const typePrefixMap = {
      'सार्वजनिक पाणीपुरवठा योजना (नळ योजना)': 'TAP', 'नळ योजना': 'TAP',
      'विहीर': 'WLL', 'हातपंप': 'HP', 'बोअरवेल': 'BW', 'साठवण टाकी / ESR / GSR': 'ESR', 'इतर': 'OTH'
    };
    const scCode = scPrefixMap[subcenter] || 'PHC';
    const typeCode = typePrefixMap[sourceType] || 'WS';
    const sameCount = (waterSources || []).filter(w => w.subcenter === subcenter).length + 1;
    return `WS-${scCode}-${typeCode}-${String(sameCount).padStart(3, '0')}`;
  }

  function filterWaterSources(waterSources, filters = {}) {
    let result = [...(waterSources || [])];
    if (filters.subcenter && filters.subcenter !== 'ALL') result = result.filter(w => w.subcenter === filters.subcenter);
    if (filters.village && filters.village !== 'ALL') result = result.filter(w => w.village === filters.village);
    if (filters.sourceType && filters.sourceType !== 'ALL') result = result.filter(w => w.sourceType === filters.sourceType);
    if (filters.ownership && filters.ownership !== 'ALL') result = result.filter(w => w.ownership === filters.ownership);
    if (filters.status && filters.status !== 'ALL') result = result.filter(w => w.status === filters.status);
    if (filters.search) {
      const q = cleanStr(filters.search).toLowerCase();
      result = result.filter(w =>
        (w.sourceName || '').toLowerCase().includes(q) ||
        (w.village || '').toLowerCase().includes(q) ||
        (w.subcenter || '').toLowerCase().includes(q) ||
        (w.id || '').toLowerCase().includes(q) ||
        (w.location || '').toLowerCase().includes(q)
      );
    }
    return result;
  }

  function addAuditLogEntry(auditLogs, action, details, user = 'System') {
    const entry = {
      id: `LOG_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      action,
      details,
      user
    };
    if (Array.isArray(auditLogs)) {
      auditLogs.push(entry);
      if (auditLogs.length > 500) auditLogs.shift();
    }
    return entry;
  }

  function saveWaterSource({ waterSources, auditLogs }, sourceData, user = 'Web User') {
    const list = Array.isArray(waterSources) ? waterSources : [];
    const { id, sourceCode, subcenter, gramPanchayat, village, sourceName, sourceType, ownership, status, location } = sourceData || {};
    if (!subcenter || !village || !cleanStr(sourceName) || !sourceType) {
      return { success: false, message: 'उपकेंद्र, गाव, जलस्त्रोताचे नाव आणि प्रकार अनिवार्य आहेत.' };
    }
    const cleanName = cleanStr(sourceName);
    const duplicate = list.find(w => w.village === village && w.sourceName.toLowerCase() === cleanName.toLowerCase() && w.id !== id);
    if (duplicate) {
      return { success: false, message: `या गावात "${cleanName}" हा जलस्त्रोत आधीपासूनच नोंदवलेला आहे.` };
    }
    const now = new Date().toISOString().slice(0, 10);
    if (id) {
      const idx = list.findIndex(w => w.id === id);
      if (idx === -1) return { success: false, message: 'अपडेट करण्यासाठी जलस्त्रोत सापडला नाही.' };
      list[idx] = {
        ...list[idx],
        sourceCode: cleanStr(sourceCode) || list[idx].sourceCode || list[idx].id,
        subcenter,
        gramPanchayat: gramPanchayat || village,
        village,
        sourceName: cleanName,
        sourceType,
        ownership: ownership || 'शासकीय',
        status: status || 'Active',
        location: cleanStr(location),
        updatedDate: now,
        updatedBy: user
      };
      const log = addAuditLogEntry(auditLogs, 'UPDATE_WATER_SOURCE', `जलस्त्रोत अपडेट: ${list[idx].id} (${village} - ${cleanName})`, user);
      return { success: true, source: list[idx], log, message: 'जलस्त्रोत माहिती यशस्वीरित्या अद्ययावत झाली.' };
    }

    const newId = cleanStr(sourceCode) || generateWaterSourceCode(list, subcenter, sourceType);
    const newSource = {
      id: newId,
      sourceCode: newId,
      sourceId: newId,
      subcenter,
      gramPanchayat: gramPanchayat || village,
      village,
      sourceName: cleanName,
      sourceType,
      ownership: ownership || 'शासकीय',
      status: status || 'Active',
      location: cleanStr(location),
      createdDate: now,
      createdBy: user
    };
    list.push(newSource);
    const log = addAuditLogEntry(auditLogs, 'ADD_WATER_SOURCE', `नवीन जलस्त्रोत: ${newId} (${village} - ${cleanName})`, user);
    return { success: true, source: newSource, log, message: 'नवीन जलस्त्रोत यशस्वीरित्या जोडला गेला!' };
  }

  function normalizeWaterSourceTypeStatic(raw) {
    const s = cleanStr(raw);
    if (!s) return 'इतर';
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

  function bulkSaveWaterSources({ waterSources, auditLogs }, rows, options = {}, user = 'Web User') {
    const list = Array.isArray(waterSources) ? waterSources : [];
    const inputRows = Array.isArray(rows) ? rows : [];
    if (inputRows.length === 0) {
      return { success: false, message: 'अपलोड करण्यासाठी किमान एक वैध नोंद निवडा.', addedCount: 0, updatedCount: 0, skippedCount: 0, errorCount: 0, savedSources: [], skipped: [], errors: [] };
    }
    const updateDuplicates = Boolean(options.updateDuplicates);
    const defaultSubcenter = cleanStr(options.defaultSubcenter);
    const defaultVillage = cleanStr(options.defaultVillage);
    const overrideLoc = Boolean(options.overrideSubcenterVillage);
    const now = new Date().toISOString().slice(0, 10);
    const savedSources = [];
    const skipped = [];
    const errors = [];
    let addedCount = 0;
    let updatedCount = 0;

    inputRows.forEach((raw, idx) => {
      const rowNo = Number(raw?.rowNo) || (idx + 1);
      const subcenter = overrideLoc && defaultSubcenter ? defaultSubcenter : cleanStr(raw?.subcenter || defaultSubcenter);
      const village = overrideLoc && defaultVillage ? defaultVillage : cleanStr(raw?.village || defaultVillage);
      const sourceName = cleanStr(raw?.sourceName);
      const sourceCodeInput = cleanStr(raw?.sourceCode || raw?.sourceId);
      const sourceType = normalizeWaterSourceTypeStatic(raw?.sourceType);
      const ownLow = cleanStr(raw?.ownership).toLowerCase();
      const ownership = (ownLow.includes('खाजगी') || ownLow.includes('priv') || ownLow.includes('pvt')) ? 'खाजगी' : 'शासकीय';
      const stLow = cleanStr(raw?.status).toLowerCase();
      const status = (stLow === 'inactive' || stLow === 'अकार्यक्षम' || stLow === 'बंद' || stLow === 'closed') ? 'Inactive' : 'Active';
      const location = cleanStr(raw?.location);
      const gramPanchayat = cleanStr(raw?.gramPanchayat);

      if (!subcenter || !village || !sourceName) {
        errors.push({ rowNo, message: 'उपकेंद्र, गाव आणि जलस्त्रोताचे नाव आवश्यक आहे.', sourceName, village });
        return;
      }

      const existing = list.find(s => {
        if (sourceCodeInput && cleanStr(s.sourceCode || s.sourceId).toLowerCase() === sourceCodeInput.toLowerCase()) return true;
        return cleanStr(s.village).toLowerCase() === village.toLowerCase() && cleanStr(s.sourceName).toLowerCase() === sourceName.toLowerCase();
      });

      if (existing) {
        if (!updateDuplicates) {
          skipped.push({ rowNo, sourceName, village, reason: 'दुबार नोंद' });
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
        if (sourceCodeInput) { existing.sourceCode = sourceCodeInput; existing.sourceId = sourceCodeInput; }
        existing.updatedDate = now;
        existing.updatedBy = user;
        updatedCount++;
        savedSources.push(existing);
        return;
      }

      let code = sourceCodeInput;
      if (!code) {
        const used = new Set(list.map(s => cleanStr(s.sourceCode || s.sourceId).toLowerCase()));
        let base = generateWaterSourceCode(list, subcenter, sourceType);
        const m = base.match(/^(.*?)(\d+)$/);
        let n = m ? Number(m[2]) : list.length + 1;
        const prefix = m ? m[1] : `${base}-`;
        do {
          code = `${prefix}${String(n).padStart(3, '0')}`;
          n++;
        } while (used.has(code.toLowerCase()));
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
        createdDate: now,
        createdBy: user
      };
      list.push(newSource);
      addedCount++;
      savedSources.push(newSource);
    });

    const log = (addedCount > 0 || updatedCount > 0)
      ? addAuditLogEntry(auditLogs, 'BULK_UPLOAD_WATER_SOURCES', `Excel अपलोड: नवीन ${addedCount}, अपडेट ${updatedCount}, वगळले ${skipped.length}`, user)
      : null;

    return {
      success: true,
      addedCount,
      updatedCount,
      skippedCount: skipped.length,
      errorCount: errors.length,
      savedSources,
      skipped,
      errors,
      log,
      message: `अपलोड पूर्ण: नवीन ${addedCount}, अपडेट ${updatedCount}, वगळले (दुबार) ${skipped.length}, त्रुटी ${errors.length}.`
    };
  }

  function toggleWaterSourceStatus({ waterSources, auditLogs }, id, user = 'Web User') {
    const idx = (waterSources || []).findIndex(w => w.id === id);
    if (idx === -1) return { success: false, message: 'जलस्त्रोत सापडला नाही.' };
    const newStatus = waterSources[idx].status === 'Active' ? 'Inactive' : 'Active';
    waterSources[idx].status = newStatus;
    waterSources[idx].updatedDate = new Date().toISOString().slice(0, 10);
    const log = addAuditLogEntry(auditLogs, 'TOGGLE_WATER_SOURCE_STATUS', `स्थिती बदलली: ${id} -> ${newStatus}`, user);
    return { success: true, source: waterSources[idx], log, message: `जलस्त्रोत स्थिती '${newStatus}' केली गेली.` };
  }

  function deleteWaterSource({ waterSources, auditLogs }, id, user = 'Web User') {
    const idx = (waterSources || []).findIndex(w => w.id === id);
    if (idx === -1) return { success: false, message: 'जलस्त्रोत सापडला नाही.' };
    const removed = waterSources.splice(idx, 1)[0];
    const log = addAuditLogEntry(auditLogs, 'DELETE_WATER_SOURCE', `जलस्त्रोत काढला: ${id} (${removed.village} - ${removed.sourceName})`, user);
    return { success: true, deletedId: id, log, message: 'जलस्त्रोत यशस्वीरित्या काढून टाकला.' };
  }

  function normalizeSampleTestType(rawType) {
    const s = String(rawType || '').trim().toUpperCase();
    if (s === 'BP' || s === 'BLEACHING' || s === 'BLEACHING_POWDER' || s === 'TCL' || s === 'ब्लीचिंग') return 'BP';
    return (s === 'CHEM' || s === 'CHEMICAL' || s === 'रासायनिक') ? 'CHEM' : 'BIO';
  }

  function getSampleTestType(sampleOrId) {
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

  function generateUniqueSampleId(sampleDispatches, dispatchDateStr, testType = 'BIO') {
    const cleanDate = String(dispatchDateStr || new Date().toISOString().slice(0, 10)).replace(/-/g, '').slice(0, 8);
    const mode = normalizeSampleTestType(testType);
    const prefix = mode === 'BP'
      ? `BP-${cleanDate}-`
      : (mode === 'CHEM' ? `CHEM-${cleanDate}-` : `NWBDCP-${cleanDate}-`);
    let maxSeq = 0;
    (sampleDispatches || []).forEach(d => {
      if (d.sampleId && d.sampleId.startsWith(prefix)) {
        const parts = d.sampleId.split('-');
        const seq = parseInt(parts[2], 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
  }

  function filterDispatchedSamples(sampleDispatches, filters = {}) {
    let list = [...(sampleDispatches || [])];
    if (filters.testType && filters.testType !== 'ALL') {
      const mode = normalizeSampleTestType(filters.testType);
      list = list.filter(d => getSampleTestType(d) === mode);
    }
    if (filters.fromDate) list = list.filter(d => d.dispatchDate >= filters.fromDate);
    if (filters.toDate) list = list.filter(d => d.dispatchDate <= filters.toDate);
    if (filters.subcenter && filters.subcenter !== 'ALL') list = list.filter(d => d.subcenter === filters.subcenter);
    if (filters.village && filters.village !== 'ALL') list = list.filter(d => d.village === filters.village);
    if (filters.sourceType && filters.sourceType !== 'ALL') list = list.filter(d => d.sourceType === filters.sourceType);
    if (filters.result && filters.result !== 'ALL') list = list.filter(d => d.result === filters.result);
    if (filters.resultStatus && filters.resultStatus !== 'ALL') {
      if (filters.resultStatus === 'पिण्यास योग्य') {
        list = list.filter(d => { const t = String(d.result || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); });
      } else if (filters.resultStatus === 'पिण्यास अयोग्य') {
        list = list.filter(d => String(d.result || '').includes('अयोग्य'));
      } else {
        list = list.filter(d => d.result === filters.resultStatus);
      }
    }
    if (filters.search) {
      const q = cleanStr(filters.search).toLowerCase();
      list = list.filter(d =>
        (d.sampleId || '').toLowerCase().includes(q) ||
        (d.sourceName || '').toLowerCase().includes(q) ||
        (d.village || '').toLowerCase().includes(q) ||
        (d.subcenter || '').toLowerCase().includes(q)
      );
    }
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

  function normalizeNwbdcpText(val) {
    return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function isSafeReportUrl(url) {
    const s = String(url || '').trim();
    if (!s) return false;
    return /^https?:\/\//i.test(s) || (s.startsWith('/') && !s.startsWith('//'));
  }

  function groupNwbdcpSamplesByBatchDate(samples, testType = 'BIO') {
    const mode = testType === 'ALL' ? 'ALL' : normalizeSampleTestType(testType || 'BIO');
    const batchPrefix = mode === 'CHEM' ? 'CHEM-' : (mode === 'BP' ? 'BP-' : 'B-');
    const byDate = {};
    (Array.isArray(samples) ? samples : []).forEach(d => {
      const dKey = String(d.dispatchDate || 'अज्ञात दिनांक').trim().slice(0, 10) || 'अज्ञात दिनांक';
      if (!byDate[dKey]) byDate[dKey] = [];
      byDate[dKey].push(d);
    });

    const sortedDates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
    return sortedDates.map((date, gIdx) => {
      const batchSamples = [...byDate[date]].sort((a, b) => {
        const srA = Number(a.dispatchSrNo) || 0;
        const srB = Number(b.dispatchSrNo) || 0;
        if (srA && srB && srA !== srB) return srA - srB;
        return String(a.sampleId || '').localeCompare(String(b.sampleId || ''));
      });

      const reportLinkMap = new Map();
      batchSamples.forEach(s => {
        const url = String(s.reportFileUrl || '').trim();
        if (isSafeReportUrl(url) && !reportLinkMap.has(url)) {
          reportLinkMap.set(url, {
            url,
            fileName: s.reportFileName || 'प्रयोगशाळा अहवाल',
            labRefNo: s.labRefNo || '',
            sampleId: s.sampleId || '',
            reportReceivedDate: s.reportReceivedDate || ''
          });
        }
      });

      const isResSuitable = r => { const t = String(r || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); };
      const isResUnsuitable = r => String(r || '').includes('अयोग्य');
      const suitable = batchSamples.filter(s => isResSuitable(s.result)).length;
      const unsuitable = batchSamples.filter(s => isResUnsuitable(s.result)).length;
      const totalReceived = suitable + unsuitable;
      const awaited = batchSamples.length - totalReceived;
      const reportUploadedCount = batchSamples.filter(s => isSafeReportUrl(s.reportFileUrl)).length;

      return {
        batchCode: `${batchPrefix}${date.replace(/-/g, '')}`,
        batchNumber: sortedDates.length - gIdx,
        dispatchDate: date,
        date,
        count: batchSamples.length,
        total: batchSamples.length,
        totalReceived,
        suitable,
        unsuitable,
        awaited,
        potable: suitable,
        contaminated: unsuitable,
        pending: awaited,
        reportUploadedCount,
        reportLinks: Array.from(reportLinkMap.values()),
        labName: batchSamples[0]?.labName || '',
        samples: batchSamples
      };
    });
  }

  function dispatchWaterSamples({ sampleDispatches, auditLogs }, payload, user = 'Web User') {
    const list = Array.isArray(sampleDispatches) ? sampleDispatches : [];
    const { collectionDate, dispatchDate, labName, dispatchedBy, remarks, selectedSources, testType = 'BIO' } = payload || {};
    const mode = normalizeSampleTestType(testType);
    if (!dispatchDate) return { success: false, message: 'नमुना पाठवणी दिनांक आवश्यक आहे.' };
    if (!selectedSources || !Array.isArray(selectedSources) || selectedSources.length === 0) {
      return { success: false, message: 'कृपया किमान एक जलस्त्रोत निवडा.' };
    }

    const cleanDispatchDate = String(dispatchDate).trim().slice(0, 10);
    const cleanCollectionDate = String(collectionDate || cleanDispatchDate).trim().slice(0, 10);

    const existingForDate = list.filter(d =>
      String(d.dispatchDate || '').trim().slice(0, 10) === cleanDispatchDate && getSampleTestType(d) === mode
    );
    let maxSrNo = 0;
    existingForDate.forEach(d => {
      const sNo = parseInt(d.dispatchSrNo, 10);
      if (!isNaN(sNo) && sNo > maxSrNo) maxSrNo = sNo;
    });
    if (maxSrNo === 0 && existingForDate.length > 0) {
      maxSrNo = existingForDate.length;
    }

    const createdRecords = [];
    const skippedDuplicates = [];
    selectedSources.forEach(src => {
      const srcId = String(src.id || '').trim();
      const srcNameNorm = normalizeNwbdcpText(src.sourceName);
      const srcVillageNorm = normalizeNwbdcpText(src.village);

      const duplicate = list.find(d => {
        if (String(d.dispatchDate || '').trim().slice(0, 10) !== cleanDispatchDate) return false;
        if (getSampleTestType(d) !== mode) return false;
        const dSrcId = String(d.sourceId || '').trim();
        if (srcId && dSrcId && dSrcId === srcId) return true;
        return Boolean(srcNameNorm && srcVillageNorm && normalizeNwbdcpText(d.sourceName) === srcNameNorm && normalizeNwbdcpText(d.village) === srcVillageNorm);
      });
      if (duplicate) {
        skippedDuplicates.push({
          sourceId: srcId,
          sourceName: src.sourceName || '',
          village: src.village || '',
          existingSampleId: duplicate.sampleId || ''
        });
        return;
      }

      const sampleId = generateUniqueSampleId(list, cleanDispatchDate, mode);
      maxSrNo++;
      const record = {
        sampleId,
        testType: mode,
        dispatchSrNo: maxSrNo,
        sourceId: srcId,
        sourceCode: src.sourceCode || src.id,
        subcenter: src.subcenter,
        gramPanchayat: src.gramPanchayat || src.village,
        village: src.village,
        sourceName: src.sourceName,
        sourceType: src.sourceType,
        ownership: src.ownership || 'शासकीय',
        location: src.location || '',
        collectionDate: cleanCollectionDate,
        dispatchDate: cleanDispatchDate,
        labName: labName || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर',
        dispatchedBy: dispatchedBy || user,
        remarks: remarks || '',
        status: 'पाठविलेले',
        result: 'अहवाल अप्राप्त',
        reportReceivedDate: '',
        labRefNo: '',
        labRemarks: '',
        reportFileName: '',
        reportFileUrl: '',
        reportFileType: '',
        reportFileSize: '',
        reportUploadedAt: '',
        createdDate: new Date().toISOString(),
        createdBy: user,
        history: [{ action: 'DISPATCHED', testType: mode, dispatchSrNo: maxSrNo, date: cleanDispatchDate, user, note: `प्रयोगशाळा: ${labName || 'जिल्हा आरोग्य प्रयोगशाळा'}` }]
      };
      list.push(record);
      createdRecords.push(record);
    });
    if (createdRecords.length === 0) {
      return {
        success: false,
        skippedCount: skippedDuplicates.length,
        skippedDuplicates,
        message: 'निवडलेल्या जलस्त्रोतांचे नमुने या तारखेला आधीच पाठवले गेले आहेत.'
      };
    }
    const log = addAuditLogEntry(
      auditLogs,
      'DISPATCH_SAMPLES',
      `${cleanDispatchDate} रोजी ${createdRecords.length} पाणी नमुने पाठवले${skippedDuplicates.length ? ` (${skippedDuplicates.length} दुबार टाळले)` : ''}.`,
      user
    );
    return {
      success: true,
      count: createdRecords.length,
      dispatchedCount: createdRecords.length,
      skippedCount: skippedDuplicates.length,
      skippedDuplicates,
      records: createdRecords,
      samples: createdRecords,
      newSamples: createdRecords,
      log,
      message: skippedDuplicates.length > 0
        ? `यशस्वी! ${createdRecords.length} नमुने पाठवले (${skippedDuplicates.length} दुबार नोंदी टाळल्या).`
        : `यशस्वी! ${createdRecords.length} पाणी नमुने प्रयोगशाळेकडे पाठवले गेले.`
    };
  }

  function updateLabResults({ sampleDispatches, auditLogs }, payload, user = 'Web User') {
    const list = Array.isArray(sampleDispatches) ? sampleDispatches : [];
    const {
      sampleIds,
      individualResults = null,
      sampleResults = null,
      reportReceivedDate,
      labResult,
      labRefNo,
      labRemarks,
      chemicalData = null,
      reportCopy
    } = payload || {};
    if (!sampleIds || !Array.isArray(sampleIds) || sampleIds.length === 0) {
      return { success: false, message: 'कृपया निकाल अपडेट करण्यासाठी नमुने निवडा.' };
    }
    if (!reportReceivedDate) {
      return { success: false, message: 'कृपया अहवाल प्राप्ती दिनांक प्रविष्ट करा.' };
    }

    const VALID_RESULTS = new Set([
      'पिण्यास योग्य',
      'पिण्यास अयोग्य',
      'पिण्यास योग्य (श्रेणी A)',
      'उपचाराने योग्य (श्रेणी B)',
      'पिण्यास अयोग्य (श्रेणी C)'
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
    const resolveSampleResult = (sId) => resultMap.get(sId) || String(labResult || '').trim();

    const missingResultIds = sampleIds.filter(sId => !VALID_RESULTS.has(resolveSampleResult(sId)));
    if (missingResultIds.length > 0) {
      return {
        success: false,
        message: `कृपया निवडलेल्या प्रत्येक नमुन्याचा स्वतंत्र निकाल निवडा. (बाकी: ${missingResultIds.slice(0, 3).join(', ')})`
      };
    }

    const missingReportSample = list.find(d => sampleIds.includes(d.sampleId) && !d.reportFileUrl && (!reportCopy || !reportCopy.reportFileUrl));
    if (missingReportSample) {
      return { success: false, message: 'प्रयोगशाळा अहवालाची प्रत (PDF किंवा फोटो) अपलोड करणे अनिवार्य आहे.' };
    }

    const updated = [];
    let updatedCount = 0;
    let suitableCount = 0;
    let unsuitableCount = 0;
    const now = new Date().toISOString();
    const cleanDate = String(reportReceivedDate).slice(0, 10);
    list.forEach(d => {
      if (sampleIds.includes(d.sampleId)) {
        const sampleRes = resolveSampleResult(d.sampleId);
        d.result = sampleRes;
        if (sampleRes.includes('अयोग्य')) unsuitableCount++;
        else if (sampleRes.includes('योग्य')) suitableCount++;

        d.reportReceivedDate = cleanDate;
        d.labRefNo = labRefNo ? String(labRefNo).trim() : (d.labRefNo || '');
        d.labRemarks = labRemarks ? String(labRemarks).trim() : (d.labRemarks || '');
        if (chemicalData && typeof chemicalData === 'object' && sampleIds.length === 1) {
          d.chemicalData = { ...chemicalData };
        }
        if (reportCopy && reportCopy.reportFileUrl) {
          d.reportFileName = reportCopy.reportFileName || d.reportFileName;
          d.reportFileUrl = reportCopy.reportFileUrl;
          d.reportFileType = reportCopy.reportFileType || d.reportFileType;
          d.reportFileSize = reportCopy.reportFileSize || d.reportFileSize;
          d.reportUploadedAt = reportCopy.reportUploadedAt || now;
        }
        d.status = (d.reportFileUrl && d.reportReceivedDate) ? 'अहवाल अपडेट पूर्ण' : 'अहवाल अपडेट अपूर्ण';
        d.history = d.history || [];
        const hEntry = {
          action: chemicalData && sampleIds.length === 1 ? 'CHEMICAL_RESULT' : 'LAB_RESULT',
          date: d.reportReceivedDate,
          result: sampleRes,
          user,
          note: `${labRefNo ? 'Ref: ' + labRefNo + ' ' : ''}${labRemarks || ''}`
        };
        if (chemicalData && typeof chemicalData === 'object' && sampleIds.length === 1) {
          hEntry.chemicalData = { ...chemicalData };
        }
        d.history.push(hEntry);
        updated.push(d);
        updatedCount++;
      }
    });
    const summaryNote = `योग्य: ${suitableCount}, अयोग्य: ${unsuitableCount}`;
    const log = addAuditLogEntry(auditLogs, 'UPDATE_LAB_RESULT', `${updatedCount} नमुन्यांचे निकाल नोंदवले (${summaryNote}).`, user);
    return {
      success: true,
      count: updatedCount,
      updatedCount,
      suitableCount,
      unsuitableCount,
      updatedSamples: updated,
      log,
      message: `✅ ${updatedCount} नमुन्यांचे प्रयोगशाळा निकाल जतन झाले! (${summaryNote})`
    };
  }

  function replaceNwbdcpReportCopy({ sampleDispatches, auditLogs }, payload, user = 'Web User') {
    const { sampleId, reportCopy } = payload || {};
    if (!sampleId || !reportCopy || !reportCopy.reportFileUrl) {
      return { success: false, message: 'नमुना आयडी व नवीन अहवाल प्रत आवश्यक आहे.' };
    }
    const sample = (sampleDispatches || []).find(d => d.sampleId === sampleId);
    if (!sample) return { success: false, message: 'नमुना नोंद सापडली नाही.' };
    sample.reportFileName = reportCopy.reportFileName || sample.reportFileName;
    sample.reportFileUrl = reportCopy.reportFileUrl;
    sample.reportFileType = reportCopy.reportFileType || sample.reportFileType;
    sample.reportFileSize = reportCopy.reportFileSize || sample.reportFileSize;
    sample.reportUploadedAt = reportCopy.reportUploadedAt || new Date().toISOString();
    sample.history = sample.history || [];
    sample.history.push({ action: 'REPORT_COPY_REPLACED', date: new Date().toISOString().slice(0, 10), user, note: `नवीन अहवाल प्रत: ${sample.reportFileName}` });
    const log = addAuditLogEntry(auditLogs, 'REPLACE_REPORT_COPY', `नमुना ${sampleId} ची अहवाल प्रत बदलली (${sample.reportFileName})`, user);
    return { success: true, sample, log, message: 'अहवाल प्रत यशस्वीरित्या बदलण्यात आली!' };
  }

  function createRetestForSample({ sampleDispatches, retests, auditLogs }, payload, user = 'Web User') {
    const { originalSampleId, retestCollectionDate, retestDispatchDate, actionTaken, labName, remarks } = payload || {};
    if (!originalSampleId || !cleanStr(actionTaken)) {
      return { success: false, message: 'मूळ नमुना आयडी आणि केलेली उपाययोजना (TCL क्लोरिनेशन इ.) आवश्यक आहे.' };
    }
    const orig = (sampleDispatches || []).find(d => d.sampleId === originalSampleId);
    if (!orig) return { success: false, message: 'मूळ नमुना सापडला नाही.' };

    const mode = getSampleTestType(orig);
    const list = Array.isArray(retests) ? retests : [];
    const newRetestId = mode === 'CHEM'
      ? `RET-CHEM-${orig.sampleId.replace(/^CHEM-/i, '')}-${list.length + 1}`
      : `RET-${orig.sampleId.replace('NWBDCP-', '')}-${list.length + 1}`;
    const rtDate = retestDispatchDate || new Date().toISOString().slice(0, 10);
    const retestSampleId = generateUniqueSampleId(sampleDispatches, rtDate, mode);

    const retestRecord = {
      retestId: newRetestId,
      originalSampleId: orig.sampleId,
      sourceId: orig.sourceId,
      subcenter: orig.subcenter,
      village: orig.village,
      sourceName: orig.sourceName,
      sourceType: orig.sourceType,
      ownership: orig.ownership,
      originalResult: orig.result,
      actionTaken: cleanStr(actionTaken),
      retestCollectionDate: retestCollectionDate || rtDate,
      retestDispatchDate: rtDate,
      retestSampleId,
      labName: labName || orig.labName,
      remarks: remarks || `पुनर्तपासणी (मूळ नमुना: ${orig.sampleId})`,
      retestStatus: 'पुनर्तपासणी पाठविली',
      retestResult: 'अहवाल अप्राप्त',
      retestReportReceivedDate: '',
      retestLabRefNo: '',
      createdDate: new Date().toISOString(),
      createdBy: user
    };
    list.push(retestRecord);
    orig.status = 'पुनर्तपासणी प्रलंबित';
    orig.history = orig.history || [];
    orig.history.push({ action: 'RETEST_CREATED', date: rtDate, user, note: `उपाययोजना: ${actionTaken}. पुनर्तपासणी आयडी: ${newRetestId}` });
    const log = addAuditLogEntry(auditLogs, 'CREATE_RETEST', `दूषित नमुना ${orig.sampleId} साठी पुनर्तपासणी (${newRetestId}) तयार केली.`, user);
    return { success: true, retestRecord, origSample: orig, log, message: 'पुनर्तपासणी नमुना नोंद यशस्वीरित्या तयार झाली!' };
  }

  function updateRetestResult({ sampleDispatches, retests, auditLogs }, payload, user = 'Web User') {
    const { retestId, retestResult, retestReportReceivedDate, retestLabRefNo, labRemarks } = payload || {};
    const rt = (retests || []).find(r => r.retestId === retestId);
    if (!rt) return { success: false, message: 'पुनर्तपासणी नोंद सापडली नाही.' };
    rt.retestResult = retestResult;
    rt.retestStatus = 'पूर्ण';
    rt.retestReportReceivedDate = retestReportReceivedDate || new Date().toISOString().slice(0, 10);
    rt.retestLabRefNo = retestLabRefNo || '';
    rt.labRemarks = labRemarks || '';
    const orig = (sampleDispatches || []).find(d => d.sampleId === rt.originalSampleId);
    if (orig) {
      orig.history = orig.history || [];
      orig.history.push({ action: 'RETEST_RESULT', date: rt.retestReportReceivedDate, result: retestResult, user, note: `पुनर्तपासणी ${rt.retestId} निकाल: ${retestResult}` });
      if (retestResult === 'पिण्यास योग्य') orig.status = 'पुनर्तपासणी योग्य';
    }
    const log = addAuditLogEntry(auditLogs, 'UPDATE_RETEST_RESULT', `पुनर्तपासणी ${retestId} निकाल: ${retestResult}`, user);
    return { success: true, retest: rt, origSample: orig || null, log, message: 'पुनर्तपासणी निकाल यशस्वीरित्या जतन झाला!' };
  }

  function generateNwbdcpReports({ sampleDispatches, waterSources, retests }, type, filters = {}) {
    const activeMode = filters.testType === 'ALL' ? 'ALL' : normalizeSampleTestType(filters.testType || 'BIO');
    const effectiveFilters = { ...filters, testType: activeMode };
    const filtered = filterDispatchedSamples(sampleDispatches, effectiveFilters);
    const isResSuitable = r => { const t = String(r || ''); return t.includes('योग्य') && !t.includes('अयोग्य'); };
    const isResUnsuitable = r => String(r || '').includes('अयोग्य');
    const totalSent = filtered.length;
    const suitable = filtered.filter(d => isResSuitable(d.result)).length;
    const unsuitable = filtered.filter(d => isResUnsuitable(d.result)).length;
    const totalReceived = suitable + unsuitable;
    const awaited = totalSent - totalReceived;
    const filteredRetests = activeMode === 'ALL'
      ? (retests || [])
      : (retests || []).filter(r => getSampleTestType(r) === activeMode);
    const retestPending = filteredRetests.filter(r => r.retestStatus !== 'पूर्ण').length;
    const fitnessPercentage = totalReceived > 0 ? Math.round((suitable / totalReceived) * 100) : 0;

    const dateGroups = groupNwbdcpSamplesByBatchDate(filtered, activeMode);

    const bySubcenter = {};
    filtered.forEach(d => {
      if (!bySubcenter[d.subcenter]) {
        bySubcenter[d.subcenter] = { subcenter: d.subcenter, total: 0, potable: 0, contaminated: 0, pending: 0 };
      }
      bySubcenter[d.subcenter].total++;
      if (isResSuitable(d.result)) bySubcenter[d.subcenter].potable++;
      else if (isResUnsuitable(d.result)) bySubcenter[d.subcenter].contaminated++;
      else bySubcenter[d.subcenter].pending++;
    });

    const bySourceType = {};
    filtered.forEach(d => {
      if (!bySourceType[d.sourceType]) bySourceType[d.sourceType] = { sourceType: d.sourceType, total: 0, potable: 0, contaminated: 0, pending: 0 };
      bySourceType[d.sourceType].total++;
      if (isResSuitable(d.result)) bySourceType[d.sourceType].potable++;
      else if (isResUnsuitable(d.result)) bySourceType[d.sourceType].contaminated++;
      else bySourceType[d.sourceType].pending++;
    });

    return {
      success: true,
      reportType: type || 'REGISTER',
      testType: activeMode,
      generatedAt: new Date().toISOString(),
      filters: effectiveFilters,
      summary: {
        totalActiveSources: (waterSources || []).filter(w => w.status === 'Active').length,
        totalSent,
        totalReceived,
        suitable,
        unsuitable,
        awaited,
        fitnessPercentage,
        potable: suitable,
        contaminated: unsuitable,
        pending: awaited,
        potablePct: fitnessPercentage,
        contaminatedPct: totalReceived > 0 ? Math.round((unsuitable / totalReceived) * 100) : 0,
        retestPending
      },
      dateGroups,
      subcenterBreakdown: Object.values(bySubcenter),
      sourceTypeBreakdown: Object.values(bySourceType),
      contaminatedList: filtered.filter(d => d.result === 'पिण्यास अयोग्य'),
      samples: filtered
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

  function generateNwbdcpConsolidatedMonthlyReport(state = {}, filters = {}) {
    const {
      month: rawMonth = '',
      year: rawYear = '',
      progressiveMode: rawProgMode = 'FY',
      subcenter = 'ALL'
    } = filters || {};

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
    const sourceList = Array.isArray(state.sampleDispatches) ? state.sampleDispatches : [];
    const masterScNames = Array.isArray(state.subcenters)
      ? state.subcenters.map(s => (typeof s === 'string' ? s : (s && s.name ? s.name : ''))).filter(Boolean)
      : [];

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

    sourceList.forEach(s => {
      if (!s) return;
      const scName = String(s.subcenter || (s.bleachingData && s.bleachingData.subcenter) || 'इतर').trim() || 'इतर';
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

  function buildNwbdcpConsolidatedMonthlyExcelPayload(report) {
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

  function importHistoricalWaterSamples({ waterSources, sampleDispatches, auditLogs }, samples, user = 'Web User') {
    if (!Array.isArray(samples) || samples.length === 0) {
      return { success: false, message: 'इम्पोर्ट करण्यासाठी डेटा रिकामा आहे.' };
    }
    const sourcesList = Array.isArray(waterSources) ? waterSources : [];
    const dispatchList = Array.isArray(sampleDispatches) ? sampleDispatches : [];
    const validRecords = [];
    const newSourcesCreated = [];

    samples.forEach(item => {
      if (!item.subcenter || !item.village || !item.dispatchDate) return;
      let matchedSource = sourcesList.find(w =>
        (item.sourceCode && w.id === item.sourceCode) ||
        (w.village === item.village && w.sourceName.toLowerCase() === String(item.sourceName || '').toLowerCase())
      );
      if (!matchedSource && item.sourceName) {
        const genId = item.sourceCode || generateWaterSourceCode(sourcesList, item.subcenter, item.sourceType || 'विहीर');
        matchedSource = {
          id: genId,
          sourceCode: genId,
          sourceId: genId,
          subcenter: item.subcenter,
          gramPanchayat: item.village,
          village: item.village,
          sourceName: item.sourceName,
          sourceType: item.sourceType || 'विहीर',
          ownership: item.ownership || 'शासकीय',
          status: 'Active',
          location: item.location || '',
          createdDate: item.dispatchDate,
          createdBy: user
        };
        sourcesList.push(matchedSource);
        newSourcesCreated.push(matchedSource);
      }
      if (matchedSource) {
        const sId = item.sampleId || generateUniqueSampleId(dispatchList, item.dispatchDate);
        const dup = dispatchList.find(d => d.sampleId === sId);
        if (!dup) {
          const rec = {
            sampleId: sId,
            sourceId: matchedSource.id,
            sourceCode: matchedSource.sourceCode || matchedSource.id,
            subcenter: matchedSource.subcenter,
            gramPanchayat: matchedSource.gramPanchayat,
            village: matchedSource.village,
            sourceName: matchedSource.sourceName,
            sourceType: matchedSource.sourceType,
            ownership: matchedSource.ownership,
            location: matchedSource.location,
            collectionDate: item.collectionDate || item.dispatchDate,
            dispatchDate: item.dispatchDate,
            labName: item.labName || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर',
            dispatchedBy: item.dispatchedBy || user,
            remarks: item.remarks || 'Historical Import',
            status: (item.result && item.result !== 'अहवाल अप्राप्त') ? 'अहवाल प्राप्त' : 'पाठविलेले',
            result: item.result || 'अहवाल अप्राप्त',
            reportReceivedDate: item.reportReceivedDate || '',
            labRefNo: item.labRefNo || '',
            labRemarks: item.labRemarks || '',
            createdDate: new Date().toISOString(),
            createdBy: user,
            history: [{ action: 'HISTORICAL_IMPORT', date: item.dispatchDate, user }]
          };
          dispatchList.push(rec);
          validRecords.push(rec);
        }
      }
    });

    if (validRecords.length === 0) {
      return { success: false, message: 'कोणतेही वैध नवीन ऐतिहासिक नमुने आढळले नाहीत.' };
    }
    const log = addAuditLogEntry(auditLogs, 'IMPORT_HISTORICAL', `${validRecords.length} जुने पाणी नमुने इम्पोर्ट केले.`, user);
    return {
      success: true,
      importedCount: validRecords.length,
      validRecords,
      newSourcesCreated,
      log,
      message: `${validRecords.length} ऐतिहासिक पाणी नमुने व ${newSourcesCreated.length} नवीन जलस्त्रोत यशस्वीरित्या इम्पोर्ट झाले!`
    };
  }

  // ==================== SUPABASE DB ROW MAPPERS ====================
  function makeVillageDetailKey(v) {
    if (!Array.isArray(v)) return '';
    return `${String(v[0] || '').trim()}__${String(v[3] || '').trim()}`;
  }

  function mapBsRowToDb(row) {
    return {
      id: String(row[0] || '').trim(),
      date: (parseDateSafe(row[1]) || new Date()).toISOString(),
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

  function mapVillageDetailToDb(v) {
    return {
      id: makeVillageDetailKey(v),
      bs_id: String(v[0] || '').trim(),
      employee_name: String(v[1] || ''),
      date: (parseDateSafe(v[2]) || new Date()).toISOString(),
      village_name: String(v[3] || ''),
      sample_count: toInt(v[4], 0),
      male_count: toInt(v[5], 0),
      female_count: toInt(v[6], 0),
      upkendra: String(v[7] || ''),
      updated_at: new Date().toISOString()
    };
  }

  function mapSubcenterToDb(sc) {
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

  function mapVillageMasterToDb(v) {
    const pop = toInt(v.population, 0);
    const houses = toInt(v.houses != null ? v.houses : v.households, pop > 0 ? Math.round(pop / 5) : 0);
    const target = toInt(v.annualSmearTarget != null ? v.annualSmearTarget : v.target, Math.round(pop * 0.1));
    return {
      id: String(v.id || `VIL_${v.villageName || v.name || Date.now()}`),
      subcenter: String(v.subcenter || v.upkendra || ''),
      gram_panchayat: String(v.gramPanchayat || v.grampanchayat || v.gram_panchayat || '').trim(),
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

  function mapEmployeeToDb(emp) {
    return {
      id: String(emp.id || `EMP_${emp.bsCode || emp.employeeName || Date.now()}`),
      upkendra: String(emp.upkendra || ''),
      employee_name: String(emp.employeeName || ''),
      designation: String(emp.designation || ''),
      bs_code: String(emp.bsCode || ''),
      mobile: String(emp.mobile || ''),
      village_list: Array.isArray(emp.villageList) ? emp.villageList : [],
      updated_at: new Date().toISOString()
    };
  }

  function mapMonthToDb(m) {
    const toIsoOrNull = (val) => {
      const d = parseDateSafe(val);
      return d ? d.toISOString() : null;
    };
    return {
      name: String(m.name || ''),
      f1_start: toIsoOrNull(m.f1Start),
      f1_end: toIsoOrNull(m.f1End),
      f2_start: toIsoOrNull(m.f2Start),
      f2_end: toIsoOrNull(m.f2End),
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
      blood_smears_manual: Boolean(m.bloodSmearsManual),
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

  function mapDengueToDb(entry) {
    const payload = {};
    for (const [k, v] of Object.entries(entry || {})) {
      if (v !== undefined && k !== '_docId') payload[k] = v;
    }
    const dRes = String(entry.dengueResult || 'Pending');
    const cRes = String(entry.chikungunyaResult || 'Pending');
    return {
      id: String(entry.id || `DENGUE_${Date.now()}`),
      patient_name: String(entry.patientName || ''),
      age: toInt(entry.age, 0),
      gender: String(entry.sex || entry.gender || ''),
      village: String(entry.village || ''),
      upkendra: String(entry.upkendra || ''),
      date_collection: String(entry.dateCollection || entry.collectionDate || ''),
      date_reporting: String(entry.dengueReportDate || entry.chikungunyaReportDate || ''),
      disease_type: `Dengue: ${dRes} | Chikungunya: ${cRes}`,
      lab_result: JSON.stringify(payload),
      updated_at: new Date().toISOString()
    };
  }

  function mapTransferToDb(t) {
    return {
      id: String(t.id || `TR_${Date.now()}`),
      employee_id: String(t.employeeId || ''),
      employee_name: String(t.employeeName || ''),
      old_upkendra: String(t.fromUpkendra || t.oldUpkendra || ''),
      new_upkendra: String(t.toUpkendra || t.newUpkendra || ''),
      old_villages: Array.isArray(t.previousVillages) ? t.previousVillages : [],
      new_villages: Array.isArray(t.newVillages) ? t.newVillages : [],
      old_bscode: String(t.oldBsCode || t.bsCode || ''),
      new_bscode: String(t.bsCode || t.newBsCode || ''),
      order_no: String(t.orderNo || ''),
      reason: String(t.reason || ''),
      transfer_date: (parseDateSafe(t.date || t.transferDate) || new Date()).toISOString()
    };
  }

  function mapWaterSourceToDb(s) {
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

  function mapSampleDispatchToDb(s) {
    const sampleId = String(s.sampleId || s.id || '');
    const rawHistory = Array.isArray(s.history)
      ? s.history.map(h => (h && typeof h === 'object' ? { ...h } : h))
      : [];
    const srNum = parseInt(s.dispatchSrNo, 10);
    if (!isNaN(srNum) && srNum > 0) {
      const hasMeta = rawHistory.some(h => h && typeof h === 'object' && parseInt(h.dispatchSrNo, 10) > 0);
      if (!hasMeta) {
        if (rawHistory[0] && typeof rawHistory[0] === 'object') {
          rawHistory[0].dispatchSrNo = srNum;
        } else {
          rawHistory.unshift({ action: 'DISPATCH_META', dispatchSrNo: srNum });
        }
      }
    }
    return {
      id: sampleId,
      sample_id: sampleId,
      source_id: String(s.sourceId || ''),
      source_code: String(s.sourceCode || ''),
      subcenter: String(s.subcenter || ''),
      gram_panchayat: String(s.gramPanchayat || ''),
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
      report_file_url: String(s.reportFileUrl || ''),
      report_file_type: String(s.reportFileType || ''),
      report_file_size: String(s.reportFileSize || ''),
      report_uploaded_at: String(s.reportUploadedAt || ''),
      created_date: (parseDateSafe(s.createdDate) || new Date()).toISOString(),
      created_by: String(s.createdBy || ''),
      history: rawHistory,
      updated_at: new Date().toISOString()
    };
  }

  function mapDbToSampleDispatch(d, activeFile = null) {
    const row = d || {};
    const sampleId = row.sample_id || row.id || '';
    let history = [];
    if (Array.isArray(row.history)) {
      history = row.history;
    } else if (typeof row.history === 'string' && row.history.trim().startsWith('[')) {
      try { history = JSON.parse(row.history) || []; } catch { history = []; }
    }
    const upperSampleId = String(sampleId).toUpperCase();
    const testType = upperSampleId.startsWith('BP-')
      ? 'BP'
      : (upperSampleId.startsWith('CHEM-') ? 'CHEM' : 'BIO');
    let dispatchSrNo = parseInt(row.dispatch_sr_no, 10);
    if (isNaN(dispatchSrNo) || dispatchSrNo <= 0) dispatchSrNo = 0;
    let chemicalData = null;
    let bleachingData = null;
    for (let i = 0; i < history.length; i++) {
      const h = history[i];
      if (!dispatchSrNo && h && typeof h === 'object') {
        const hSr = parseInt(h.dispatchSrNo, 10);
        if (!isNaN(hSr) && hSr > 0) dispatchSrNo = hSr;
      }
      if (h && h.chemicalData && typeof h.chemicalData === 'object') {
        chemicalData = { ...(chemicalData || {}), ...h.chemicalData };
      }
      if (h && h.bleachingData && typeof h.bleachingData === 'object') {
        bleachingData = { ...(bleachingData || {}), ...h.bleachingData };
      }
    }
    if (!dispatchSrNo && sampleId) {
      const idParts = String(sampleId).split('-');
      const tailSeq = idParts.length >= 3 ? parseInt(idParts[idParts.length - 1], 10) : NaN;
      if (!isNaN(tailSeq) && tailSeq > 0) dispatchSrNo = tailSeq;
    }
    if (row.bleaching_data && typeof row.bleaching_data === 'object') {
      bleachingData = { ...(bleachingData || {}), ...row.bleaching_data };
    }
    if (testType === 'BP') {
      bleachingData = { ...(bleachingData || {}) };
      if (!bleachingData.batchNo && row.source_code) bleachingData.batchNo = String(row.source_code);
      if (!bleachingData.mfdDate && bleachingData.mfd) bleachingData.mfdDate = String(bleachingData.mfd);
      if (!bleachingData.expDate && bleachingData.exp) bleachingData.expDate = String(bleachingData.exp);
      if (!bleachingData.gramPanchayat && row.gram_panchayat) bleachingData.gramPanchayat = String(row.gram_panchayat);
    }
    return {
      sampleId,
      testType,
      dispatchSrNo,
      chemicalData,
      bleachingData,
      sourceId: row.source_id || '',
      sourceCode: row.source_code || '',
      subcenter: row.subcenter || '',
      gramPanchayat: row.gram_panchayat || (bleachingData && bleachingData.gramPanchayat) || '',
      village: row.village || '',
      sourceName: row.source_name || '',
      sourceType: row.source_type || '',
      ownership: row.ownership || 'शासकीय',
      location: row.location || '',
      collectionDate: row.collection_date || '',
      dispatchDate: row.dispatch_date || '',
      labName: row.lab_name || '',
      dispatchedBy: row.dispatched_by || '',
      remarks: row.remarks || '',
      status: row.status || 'पाठविलेले',
      result: row.result || 'अहवाल अप्राप्त',
      reportReceivedDate: row.report_received_date || '',
      labRefNo: row.lab_ref_no || '',
      labRemarks: row.lab_remarks || '',
      reportFileName: (activeFile && activeFile.file_name) || row.report_file_name || '',
      reportFileUrl: (activeFile && activeFile.google_drive_url) || row.report_file_url || '',
      reportDownloadUrl: (activeFile && activeFile.google_drive_download_url) || '',
      reportFileType: (activeFile && activeFile.file_type) || row.report_file_type || '',
      reportFileSize: (activeFile && activeFile.file_size) || row.report_file_size || '',
      reportUploadedAt: (activeFile && activeFile.uploaded_at) || row.report_uploaded_at || '',
      createdDate: row.created_date || '',
      createdBy: row.created_by || '',
      history
    };
  }

  function dispatchBleachingPowderSamples(state, payload, user = 'Web User') {
    const dispatches = Array.isArray(state?.sampleDispatches) ? state.sampleDispatches : [];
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

    const norm = v => String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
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
    const createdRecords = [];
    const skippedDuplicates = [];

    for (const rawItem of items) {
      const item = hasArraySamples ? pickNonEmpty(sharedDefaults, rawItem) : rawItem;
      const subcenter = String(item?.subcenter || '').trim();
      const gramPanchayat = String(item?.gramPanchayat || '').trim();
      const collectionDate = String(item?.collectionDate || '').trim().slice(0, 10);
      const dispatchDate = String(item?.dispatchDate || item?.sentDate || '').trim().slice(0, 10);
      const companyName = String(item?.companyName || '').trim();
      const brandName = String(item?.brandName || '').trim();
      const batchNo = String(item?.batchNo || '').trim();
      const mfdDate = String(item?.mfdDate || item?.mfd || '').trim();
      const expDate = String(item?.expDate || item?.exp || '').trim();
      const labName = String(item?.labName || 'जिल्हा सार्वजनिक आरोग्य प्रयोगशाळा, लातूर').trim();
      const dispatchedBy = String(item?.dispatchedBy || 'वैद्यकीय अधिकारी, प्रा.आ.केंद्र भादा').trim();
      const remarks = String(item?.remarks || '').trim();

      if (!subcenter) return { success: false, message: '⚠️ कृपया उपकेंद्र (Subcenter) निवडा.' };
      if (!gramPanchayat) return { success: false, message: '⚠️ कृपया ग्रामपंचायत (Grampanchayat) प्रविष्ट करा.' };
      if (!collectionDate) return { success: false, message: '⚠️ कृपया नमुना संकलन दिनांक निवडा.' };
      if (!dispatchDate) return { success: false, message: '⚠️ कृपया पाठवणी दिनांक निवडा.' };
      if (dispatchDate < collectionDate) return { success: false, message: '⚠️ पाठवणी दिनांक संकलन दिनांकापेक्षा आधीचा असू शकत नाही.' };
      if (!companyName) return { success: false, message: '⚠️ कृपया कंपनीचे नाव प्रविष्ट करा.' };
      if (!brandName) return { success: false, message: '⚠️ कृपया ब्रँडचे नाव प्रविष्ट करा.' };
      if (!batchNo) return { success: false, message: '⚠️ कृपया बॅच क्रमांक प्रविष्ट करा.' };
      if (mfdDate && expDate && expDate < mfdDate) return { success: false, message: '⚠️ EXP दिनांक MFD दिनांकापेक्षा आधीचा असू शकत नाही.' };

      const dup = dispatches.find(d => {
        const sId = String(d.sampleId || '').toUpperCase();
        if (d.testType !== 'BP' && !sId.startsWith('BP-')) return false;
        if (String(d.dispatchDate || '').slice(0, 10) !== dispatchDate) return false;
        const bd = d.bleachingData || {};
        return norm(d.subcenter) === norm(subcenter) &&
          norm(d.gramPanchayat || bd.gramPanchayat) === norm(gramPanchayat) &&
          norm(bd.batchNo || d.sourceCode) === norm(batchNo);
      });
      if (dup) {
        skippedDuplicates.push({ subcenter, gramPanchayat, batchNo, existingSampleId: dup.sampleId || '' });
        continue;
      }

      const compactDate = dispatchDate.replace(/-/g, '');
      let maxSeq = 0;
      let maxSr = 0;
      dispatches.forEach(d => {
        const sId = String(d.sampleId || '');
        const m = sId.match(new RegExp(`^BP-${compactDate}-(\\d+)$`));
        if (m) maxSeq = Math.max(maxSeq, parseInt(m[1], 10) || 0);
        if (String(d.dispatchDate || '').slice(0, 10) === dispatchDate && (d.testType === 'BP' || sId.toUpperCase().startsWith('BP-'))) {
          maxSr = Math.max(maxSr, parseInt(d.dispatchSrNo, 10) || 0);
        }
      });
      const nextSrNo = maxSr + 1;
      const sampleId = `BP-${compactDate}-${String(maxSeq + 1).padStart(4, '0')}`;
      const bleachingData = {
        subcenter,
        gramPanchayat,
        companyName,
        brandName,
        batchNo,
        mfdDate,
        expDate,
        chlorinePercent: null,
        result: 'अहवाल अप्राप्त'
      };
      const record = {
        sampleId,
        testType: 'BP',
        dispatchSrNo: nextSrNo,
        sourceId: buildBpSourceId(subcenter, gramPanchayat, batchNo),
        sourceCode: batchNo,
        subcenter,
        gramPanchayat,
        village: gramPanchayat,
        sourceName: `${companyName} — ${brandName}`,
        sourceType: 'ब्लीचिंग पावडर (TCL)',
        ownership: 'शासकीय',
        location: `बॅच: ${batchNo}`,
        collectionDate,
        dispatchDate,
        labName,
        dispatchedBy,
        remarks,
        status: 'पाठविलेले',
        result: 'अहवाल अप्राप्त',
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
          status: 'पाठविलेले',
          date: dispatchDate,
          by: user,
          bleachingData: { ...bleachingData },
          notes: `ब्लीचिंग पावडर नमुना नोंदवला: ${companyName} / ${brandName} (Batch: ${batchNo})`
        }]
      };
      if (Array.isArray(state?.sampleDispatches)) state.sampleDispatches.unshift(record);
      createdRecords.push(record);
    }

    if (createdRecords.length === 0) {
      return {
        success: false,
        skippedCount: skippedDuplicates.length,
        skippedDuplicates,
        message: '⚠️ या ग्रामपंचायत व बॅच क्रमांकाचा ब्लीचिंग पावडर नमुना या तारखेला आधीच नोंदवला आहे.'
      };
    }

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

  function updateBleachingPowderResult(state, payload, user = 'Web User') {
    const dispatches = Array.isArray(state?.sampleDispatches) ? state.sampleDispatches : [];
    const sampleId = String(payload?.sampleId || '').trim();
    const reportReceivedDate = String(payload?.reportReceivedDate || '').trim().slice(0, 10);
    const rawPct = payload?.chlorinePercent;
    const cleanResult = String(payload?.result || '').trim();
    const sample = dispatches.find(d => d.sampleId === sampleId && (d.testType === 'BP' || String(d.sampleId || '').toUpperCase().startsWith('BP-')));
    if (!sample) return { success: false, message: '⚠️ ब्लीचिंग पावडर नमुना सापडला नाही.' };
    if (!reportReceivedDate) return { success: false, message: '⚠️ कृपया अहवाल प्राप्ती दिनांक निवडा.' };
    const parsedPct = (rawPct === '' || rawPct === null || rawPct === undefined) ? NaN : Number(rawPct);
    if (!Number.isFinite(parsedPct) || parsedPct < 0 || parsedPct > 100) {
      return { success: false, message: '⚠️ कृपया % क्लोरीन (0 ते 100 मधील) योग्य संख्या प्रविष्ट करा.' };
    }
    if (cleanResult !== 'योग्य' && cleanResult !== 'अयोग्य') {
      return { success: false, message: "⚠️ कृपया निकाल निवडा: 'योग्य' किंवा 'अयोग्य'." };
    }
    const roundedPct = Math.round(parsedPct * 100) / 100;
    sample.reportReceivedDate = reportReceivedDate;
    sample.result = cleanResult;
    sample.labRefNo = String(payload?.labRefNo || '').trim() || sample.labRefNo || '';
    sample.labRemarks = String(payload?.labRemarks || '').trim();
    const reportCopy = payload?.reportCopy;
    if (reportCopy && (reportCopy.reportFileUrl || reportCopy.storageObjectId)) {
      sample.reportFileName = reportCopy.reportFileName || '';
      sample.reportFileUrl = reportCopy.reportFileUrl || '';
      sample.reportFileType = reportCopy.reportFileType || '';
      sample.reportFileSize = reportCopy.reportFileSize || '';
      sample.reportUploadedAt = reportCopy.reportUploadedAt || new Date().toISOString();
    }
    const updatedBleachingData = {
      ...(sample.bleachingData || {}),
      batchNo: (sample.bleachingData && sample.bleachingData.batchNo) || sample.sourceCode || '',
      gramPanchayat: (sample.bleachingData && sample.bleachingData.gramPanchayat) || sample.gramPanchayat || '',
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
      date: reportReceivedDate,
      by: user,
      reportFileName: sample.reportFileName || null,
      reportFileUrl: sample.reportFileUrl || null,
      bleachingData: { ...updatedBleachingData },
      notes: `ब्लीचिंग पावडर निकाल: क्लोरीन ${roundedPct}% — ${cleanResult}`
    });
    return {
      success: true,
      message: `✅ ${sample.sampleId} चा निकाल जतन झाला (${roundedPct}% क्लोरीन — ${cleanResult})!`,
      sample
    };
  }

  function mapRetestToDb(rt) {
    const id = String(rt.retestId || rt.id || `RET_${Date.now()}`);
    return {
      id,
      retest_id: id,
      original_sample_id: String(rt.originalSampleId || ''),
      source_id: String(rt.sourceId || ''),
      retest_sample_id: String(rt.retestSampleId || id),
      retest_date: String(rt.retestDispatchDate || rt.retestDate || ''),
      retest_result: String(rt.retestResult || 'अहवाल अप्राप्त'),
      retest_status: String(rt.retestStatus || 'पुनर्तपासणी पाठविली'),
      corrective_action: JSON.stringify({
        actionTaken: rt.actionTaken || '',
        subcenter: rt.subcenter || '',
        village: rt.village || '',
        sourceName: rt.sourceName || '',
        sourceType: rt.sourceType || '',
        ownership: rt.ownership || 'शासकीय',
        originalResult: rt.originalResult || '',
        retestCollectionDate: rt.retestCollectionDate || '',
        labName: rt.labName || '',
        remarks: rt.remarks || '',
        retestReportReceivedDate: rt.retestReportReceivedDate || '',
        retestLabRefNo: rt.retestLabRefNo || '',
        labRemarks: rt.labRemarks || ''
      }),
      created_by: String(rt.createdBy || ''),
      updated_at: new Date().toISOString()
    };
  }

  function mapAuditLogToDb(log) {
    return {
      id: String(log.id || `LOG_${Date.now()}`),
      action: String(log.action || ''),
      details: String(log.details || ''),
      user_name: String(log.user || log.userName || log.actor || 'System'),
      timestamp: (parseDateSafe(log.timestamp) || new Date()).toISOString()
    };
  }

  // =========================================================================
  // WATER QUALITY SURVEY (पाणी गुणवत्ता सर्वेक्षण - WQS) PURE HELPERS
  // =========================================================================
  const WQS_PHC_DEFAULT = 'प्रा. आ. केंद्र भादा';
  const WQS_TALUKA_DEFAULT = 'औसा';
  const WQS_QUESTIONS = {
    A: [
      { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
      { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
      { q: 'टाकीतून गावाला पाणी पुरवठा करणाऱ्या पाईप लाईनला व्हॉल्व/गळती आहे का?', marks: 20 },
      { q: 'पाण्याची साठवण टाकीस गळती आहे काय? तोटी विना नळ आहेत का?', marks: 5 },
      { q: 'टाकी तीन महिन्यातून एकदा स्वच्छ करुन टाकीवरती ऑइल पेंटने तारीख लिहली नाही काय?', marks: 5 },
      { q: 'स्रोतापासून ते टाकी पर्यंतची पाईपलाईन गटारीखालून गेली आहे काय?', marks: 5 },
      { q: 'टाकीतून गावाला पाणीपुरवठा करणारा पाईप लाईन गटाराजवळून अथवा गटारातून गेली आहे काय?', marks: 10 },
      { q: 'ग्रामपंचायतीकडील टि.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जात नाही काय?', marks: 5 },
      { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
    ],
    B: [
      { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
      { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
      { q: 'स्रोतापासून १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 10 },
      { q: 'स्रोताभोवतालची सिमेंटची फरशी १ मीटर पेक्षा कमी रुंदीची आहे का?', marks: 5 },
      { q: 'कुपनलिका/हातपंप/ट्युबवेल सहा महिन्यातून एकदा नमुना दुषित आले नंतर शुद्धीकरण केले जात नाही काय?', marks: 10 },
      { q: 'कुपनलिका/हातपंप/ट्युबवेल च्या पानाची जोडणी सैल होऊन फरशीतून (प्लॅटफॉर्म) पाणी आत जात आहे काय?', marks: 20 },
      { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'ग्रामपंचायतीकडील टी.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जातात काय?', marks: 5 },
      { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
    ],
    C: [
      { q: 'स्रोताभोवतालचा परिसर अस्वच्छ, १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 15 },
      { q: 'स्रोताच्या सर्वात जवळील शौचालय/गाईगुरांचा गोठा स्रोतापासून १५ मीटर अंतरात उंचावर आहे का?', marks: 5 },
      { q: 'स्रोतापासून १५ मीटर अंतरापर्यंत सांडपाणी साचून राहते का?', marks: 20 },
      { q: 'विहिरीवर झाकण/जाळी नाही काय?', marks: 5 },
      { q: 'विहिरीच्या भिंती १ मीटर वरपर्यंत संरक्षक भिंती व्यवस्थित बांधून रहाट बसविण्यात आले नाहीत काय?', marks: 10 },
      { q: 'विहिरीत कपडे, जनावरे, वाहने, धुणे, अंघोळ करणे, इत्यादी प्रकार केले जातात काय?', marks: 10 },
      { q: 'मागील तीन महिन्यातील पाणी नमुना पिण्यास अयोग्य आहे काय? / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'मागील टी.सी.एल. नमुन्यामधील क्लोरिनचे प्रमाण २० टक्के पेक्षा कमी / नमुना घेतला नाही काय?', marks: 5 },
      { q: 'ग्रामपंचायतीकडील टी.सी.एल. साठा नोंदवही व ओ.टी.टेस्ट च्या नोंदी अनियमित घेतल्या जातात काय?', marks: 5 },
      { q: 'ग्रामपंचायतीची मागील ६ महिन्याची टी.सी.एल. गरज व वापर यामध्ये तफावत आहे काय? (२०% तफावत ग्राह्य धरावी)', marks: 20 }
    ]
  };

  function wqsNormalizeText(val) {
    return String(val == null ? '' : val).trim();
  }

  function mapSourceTypeToFormType(sourceType) {
    const s = wqsNormalizeText(sourceType).toLowerCase();
    if (!s) return 'C';
    if (s.includes('नळ') || s.includes('पाईप') || s.includes('स्टॅन्ड पोस्ट') || s.includes('stand post') || s.includes('ro') || s.includes('tap') || s.includes('piped')) return 'A';
    if (s.includes('हातपंप') || s.includes('विद्युत पंप') || s.includes('विद्युतपंप') || s.includes('विद्युत बोअर') || s.includes('बोअर') || s.includes('handpump') || s.includes('hand pump') || s.includes('bore') || s.includes('tube')) return 'B';
    return 'C';
  }

  function generateWqsPeriods(baseOrDate = 2026, maybeRefDate = new Date()) {
    const refDate = baseOrDate instanceof Date ? baseOrDate : (maybeRefDate instanceof Date ? maybeRefDate : new Date());
    const currentYear = refDate.getFullYear();
    const currentMonth = refDate.getMonth() + 1;
    const unlocked = ['ऑक्टोबर २०२६'];
    const maxCheckYear = Math.max(2027, currentYear + (currentMonth >= 11 ? 1 : 0));
    for (let y = 2027; y <= maxCheckYear; y++) {
      const mYear = toDevanagariDigits(y);
      if (currentYear > y || currentYear === y || (currentYear === y - 1 && currentMonth >= 11)) {
        unlocked.push(`एप्रिल ${mYear}`);
      }
      if (currentYear > y || (currentYear === y && currentMonth >= 10)) {
        unlocked.push(`ऑक्टोबर ${mYear}`);
      }
    }
    return unlocked.slice(-2);
  }

  function generateWqsReportPeriods(baseYear = 2024, refDate = new Date()) {
    const d = refDate instanceof Date ? refDate : new Date();
    const currentYear = d.getFullYear();
    const currentMonth = d.getMonth() + 1;
    const startYear = Math.min(2024, Number(baseYear) || 2024);
    const maxCheckYear = Math.max(2027, currentYear + (currentMonth >= 11 ? 1 : 0));
    const periods = [];
    for (let y = startYear; y <= maxCheckYear; y++) {
      const mYear = toDevanagariDigits(y);
      if (y < currentYear || currentYear === y || (currentYear === y - 1 && currentMonth >= 11)) {
        periods.push(`एप्रिल ${mYear}`);
      }
      if (y < currentYear || (currentYear === y && currentMonth >= 10)) {
        periods.push(`ऑक्टोबर ${mYear}`);
      }
    }
    return periods;
  }

  function getWqsEndDate(periodStr) {
    const p = wqsNormalizeText(periodStr);
    if (!p) return '';
    if (p.includes('एप्रिल')) return `३० ${p}`;
    if (p.includes('ऑक्टोबर')) return `३१ ${p}`;
    return p;
  }

  function calculateWqsRisk(score) {
    const n = Number(score);
    if (!Number.isFinite(n) || n < 0) return { code: 'LOW', marathi: 'सौम्य जोखीम', fullLabel: 'सौम्य जोखीम (Low Risk)', bg: '#dcfce7', color: '#166534' };
    if (n >= 70) return { code: 'HIGH', marathi: 'तीव्र जोखीम', fullLabel: 'तीव्र जोखीम (High Risk)', bg: '#fee2e2', color: '#991b1b' };
    if (n >= 30) return { code: 'MEDIUM', marathi: 'मध्यम जोखीम', fullLabel: 'मध्यम जोखीम (Medium Risk)', bg: '#fef3c7', color: '#92400e' };
    return { code: 'LOW', marathi: 'सौम्य जोखीम', fullLabel: 'सौम्य जोखीम (Low Risk)', bg: '#dcfce7', color: '#166534' };
  }

  function enrichAnujivSourcesForWqs(waterSources = [], villagesMaster = []) {
    const vilMap = new Map();
    (Array.isArray(villagesMaster) ? villagesMaster : []).forEach(v => {
      const name = wqsNormalizeText(v && (v.villageName || v.name));
      if (!name) return;
      vilMap.set(name, {
        village: name,
        subcenter: wqsNormalizeText(v.subcenter || v.upkendra),
        gramPanchayat: wqsNormalizeText(v.gramPanchayat) || name,
        population: Number(v.population) || 0
      });
    });
    return (Array.isArray(waterSources) ? waterSources : [])
      .filter(src => {
        if (!src || typeof src !== 'object') return false;
        const st = wqsNormalizeText(src.status).toLowerCase();
        return !st || st === 'active' || st === 'सक्रिय';
      })
      .map(src => {
        const village = wqsNormalizeText(src.village);
        const vMeta = vilMap.get(village);
        const subcenter = wqsNormalizeText(src.subcenter) || (vMeta && vMeta.subcenter) || '';
        const gramPanchayat = wqsNormalizeText(src.gramPanchayat) || (vMeta && vMeta.gramPanchayat) || village;
        const sourceType = wqsNormalizeText(src.sourceType);
        const formType = src.formType && ['A', 'B', 'C'].includes(String(src.formType).trim().toUpperCase())
          ? String(src.formType).trim().toUpperCase()
          : mapSourceTypeToFormType(sourceType);
        const sourceName = wqsNormalizeText(src.sourceName);
        const sourceCode = wqsNormalizeText(src.sourceCode || src.sourceId || src.id);
        return {
          id: wqsNormalizeText(src.id || sourceCode || `${subcenter}_${village}_${sourceName}`),
          sourceId: sourceCode,
          sourceCode,
          subcenter,
          gramPanchayat,
          village,
          sourceType,
          sourceName,
          location: wqsNormalizeText(src.location),
          formType,
          villagePopulation: vMeta ? vMeta.population : 0
        };
      })
      .filter(s => s.subcenter && s.village && s.sourceName);
  }

  function buildWqsSurveyUniqueKey(period, village, formType, sourceName) {
    return `${wqsNormalizeText(period)}|${wqsNormalizeText(village)}|${wqsNormalizeText(formType).toUpperCase()}|${wqsNormalizeText(sourceName)}`;
  }

  function buildWqsSurveyedSet(surveys = []) {
    const set = new Set();
    (Array.isArray(surveys) ? surveys : []).forEach(s => {
      if (!s) return;
      if (wqsNormalizeText(s.surveyPeriod) && wqsNormalizeText(s.village) && wqsNormalizeText(s.formType) && wqsNormalizeText(s.sourceName)) {
        set.add(buildWqsSurveyUniqueKey(s.surveyPeriod, s.village, s.formType, s.sourceName));
      }
    });
    return set;
  }

  function filterRemainingSourcesForSurvey({ sources = [], surveys = [], period = '', subcenter = '', village = '', formType = '' }) {
    const surveyedSet = buildWqsSurveyedSet(surveys);
    const targetVil = wqsNormalizeText(village);
    const targetSc = wqsNormalizeText(subcenter);
    const targetForm = wqsNormalizeText(formType).toUpperCase();
    const targetPeriod = wqsNormalizeText(period);
    const seen = new Set();
    return sources.filter(s => {
      if (targetSc && wqsNormalizeText(s.subcenter) !== targetSc) return false;
      if (targetVil && wqsNormalizeText(s.village) !== targetVil) return false;
      if (targetForm && wqsNormalizeText(s.formType).toUpperCase() !== targetForm) return false;
      if (targetPeriod && surveyedSet.has(buildWqsSurveyUniqueKey(targetPeriod, s.village, s.formType, s.sourceName))) return false;
      const dedup = `${s.formType}|${s.sourceName}`;
      if (seen.has(dedup)) return false;
      seen.add(dedup);
      return true;
    });
  }

  function validateAndCreateWqsSurvey(payload = {}, refDate = new Date()) {
    const surveyPeriod = wqsNormalizeText(payload.surveyPeriod);
    const formType = wqsNormalizeText(payload.formType).toUpperCase();
    const phc = wqsNormalizeText(payload.phc) || WQS_PHC_DEFAULT;
    const subcenter = wqsNormalizeText(payload.subcenter);
    const gramPanchayat = wqsNormalizeText(payload.gramPanchayat) || wqsNormalizeText(payload.village);
    const village = wqsNormalizeText(payload.village);
    const sourceId = wqsNormalizeText(payload.sourceId);
    const sourceCode = wqsNormalizeText(payload.sourceCode || payload.sourceId);
    const sourceName = wqsNormalizeText(payload.sourceName);
    const sourceType = wqsNormalizeText(payload.sourceType);
    const villagePopulation = Number(payload.villagePopulation);
    const dependentHouses = Number(payload.dependentHouses);
    const dependentPopulation = Number(payload.dependentPopulation);

    if (!surveyPeriod) return { ok: false, error: 'कृपया सर्वेक्षण कालावधी निवडा.' };
    const allowedPeriods = generateWqsPeriods(2026, refDate instanceof Date ? refDate : new Date());
    if (!allowedPeriods.includes(surveyPeriod)) {
      return {
        ok: false,
        error: `जुना किंवा अवैध सर्वेक्षण कालावधी प्रतिबंधित आहे. फक्त चालू / आगामी कालावधीसाठी (${allowedPeriods.join(' / ')}) नोंद करता येईल.`
      };
    }
    if (!['A', 'B', 'C'].includes(formType)) return { ok: false, error: 'कृपया वैध प्रपत्र (A/B/C) निवडा.' };
    if (!subcenter) return { ok: false, error: 'कृपया उपकेंद्र निवडा.' };
    if (!village) return { ok: false, error: 'कृपया गाव निवडा.' };
    if (!sourceName) return { ok: false, error: 'कृपया स्त्रोताचे नाव निवडा.' };
    if (!Number.isFinite(villagePopulation) || villagePopulation <= 0) {
      return { ok: false, error: 'गावाची एकूण लोकसंख्या शून्यापेक्षा जास्त असणे आवश्यक आहे.' };
    }
    if (!Number.isFinite(dependentHouses) || dependentHouses < 0) {
      return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी कुटुंबे वैध संख्या भरा.' };
    }
    if (!Number.isFinite(dependentPopulation) || dependentPopulation <= 0) {
      return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी लोकसंख्या शून्यापेक्षा जास्त असणे आवश्यक आहे.' };
    }
    if (dependentPopulation > villagePopulation) {
      return { ok: false, error: 'स्त्रोतावर अवलंबून असणारी लोकसंख्या गावाच्या एकूण लोकसंख्येपेक्षा जास्त असू शकत नाही!' };
    }

    const questions = WQS_QUESTIONS[formType];
    const rawScores = Array.isArray(payload.questionScores) ? payload.questionScores : [];
    if (rawScores.length !== questions.length) {
      return { ok: false, error: `प्रपत्र ${formType} साठी सर्व ${questions.length} प्रश्नांची उत्तरे निवडणे आवश्यक आहे.` };
    }
    const questionScores = rawScores.map((val, idx) => {
      const n = Number(val);
      const maxMarks = questions[idx].marks;
      if (!Number.isFinite(n) || (n !== 0 && n !== maxMarks)) return null;
      return n;
    });
    if (questionScores.some(v => v === null)) {
      return { ok: false, error: 'प्रश्नांचे गुण अवैध आहेत (फक्त होय किंवा नाही मूल्य निवडा).' };
    }
    const totalScore = questionScores.reduce((acc, n) => acc + n, 0);
    const risk = calculateWqsRisk(totalScore);
    const nowIso = new Date().toISOString();
    const id = wqsNormalizeText(payload.id) || `WQS_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    return {
      ok: true,
      survey: {
        id,
        surveyPeriod,
        formType,
        phc,
        subcenter,
        gramPanchayat,
        village,
        sourceId,
        sourceCode,
        sourceName,
        sourceType,
        villagePopulation,
        dependentHouses,
        dependentPopulation,
        totalScore,
        riskLevel: risk.marathi,
        questionScores,
        createdBy: wqsNormalizeText(payload.createdBy) || 'Web User',
        createdAt: payload.createdAt || nowIso,
        updatedAt: nowIso
      }
    };
  }

  function wqsCompareMarathi(a, b) {
    return wqsNormalizeText(a).localeCompare(wqsNormalizeText(b), 'mr');
  }

  function determineVillageCardColor({ popGreen = 0, popYellow = 0, popRed = 0, totalPop = 0 }) {
    if (!totalPop || totalPop <= 0) return 'Green';
    const pGreen = (popGreen / totalPop) * 100;
    const pYellow = (popYellow / totalPop) * 100;
    const pRed = (popRed / totalPop) * 100;
    if (pGreen >= 70) return 'Green';
    if (pYellow >= 70) return 'Yellow';
    if (pRed >= 70) return 'Red';
    const maxP = Math.max(pGreen, pYellow, pRed);
    if (maxP === pRed) return 'Red';
    if (maxP === pYellow) return 'Yellow';
    return 'Green';
  }

  function buildPendingCertificateData({ sources = [], surveys = [], period = '', subcenter = '' }) {
    const targetPeriod = wqsNormalizeText(period);
    const targetSc = wqsNormalizeText(subcenter);
    const surveyedSet = buildWqsSurveyedSet(surveys);
    const pending = sources
      .filter(s => !targetSc || wqsNormalizeText(s.subcenter) === targetSc)
      .filter(s => !surveyedSet.has(buildWqsSurveyUniqueKey(targetPeriod, s.village, s.formType, s.sourceName)))
      .sort((a, b) => wqsCompareMarathi(a.gramPanchayat, b.gramPanchayat) || wqsCompareMarathi(a.village, b.village) || wqsCompareMarathi(a.sourceName, b.sourceName));
    const counts = { total: pending.length, A: 0, B: 0, C: 0 };
    pending.forEach(item => {
      const f = wqsNormalizeText(item.formType).toUpperCase();
      if (f === 'A') counts.A++;
      else if (f === 'B') counts.B++;
      else if (f === 'C') counts.C++;
    });
    return { period: targetPeriod, subcenter: targetSc, endDate: getWqsEndDate(targetPeriod), counts, pendingSources: pending };
  }

  function buildSourceListData({ sources = [], subcenter = '' }) {
    const targetSc = wqsNormalizeText(subcenter);
    const filtered = sources
      .filter(s => !targetSc || wqsNormalizeText(s.subcenter) === targetSc)
      .slice()
      .sort((a, b) => wqsCompareMarathi(a.gramPanchayat, b.gramPanchayat) || wqsCompareMarathi(a.village, b.village) || wqsCompareMarathi(a.sourceName, b.sourceName));
    const counts = { total: filtered.length, A: 0, B: 0, C: 0 };
    filtered.forEach(item => {
      const f = wqsNormalizeText(item.formType).toUpperCase();
      if (f === 'A') counts.A++;
      else if (f === 'B') counts.B++;
      else if (f === 'C') counts.C++;
    });
    return { subcenter: targetSc, counts, sources: filtered };
  }

  function buildVillageQualityCardData({ sources = [], surveys = [], period = '', subcenter = '', village = '' }) {
    const targetPeriod = wqsNormalizeText(period);
    const targetSc = wqsNormalizeText(subcenter);
    const targetVil = wqsNormalizeText(village);
    const sourceMap = new Map();
    sources.forEach(s => {
      sourceMap.set(`${wqsNormalizeText(s.village)}|${wqsNormalizeText(s.formType).toUpperCase()}|${wqsNormalizeText(s.sourceName)}`, s);
      sourceMap.set(`${wqsNormalizeText(s.village)}|${wqsNormalizeText(s.sourceName)}`, s);
    });
    let popGreen = 0, popYellow = 0, popRed = 0, totalPop = 0;
    const villageSources = [];
    (Array.isArray(surveys) ? surveys : []).forEach(row => {
      if (wqsNormalizeText(row.surveyPeriod) !== targetPeriod) return;
      if (wqsNormalizeText(row.village) !== targetVil) return;
      if (targetSc && row.subcenter && wqsNormalizeText(row.subcenter) !== targetSc) return;
      const dPop = Number(row.dependentPopulation) || 0;
      const risk = wqsNormalizeText(row.riskLevel);
      const meta = sourceMap.get(`${targetVil}|${wqsNormalizeText(row.formType).toUpperCase()}|${wqsNormalizeText(row.sourceName)}`) || sourceMap.get(`${targetVil}|${wqsNormalizeText(row.sourceName)}`);
      villageSources.push({
        source: wqsNormalizeText(row.sourceName),
        type: wqsNormalizeText(row.sourceType) || (meta && meta.sourceType) || '',
        formType: wqsNormalizeText(row.formType),
        pop: dPop,
        score: Number(row.totalScore) || 0,
        risk
      });
      totalPop += dPop;
      if (risk.includes('सौम्य')) popGreen += dPop;
      else if (risk.includes('मध्यम')) popYellow += dPop;
      else if (risk.includes('तीव्र')) popRed += dPop;
    });
    if (villageSources.length === 0) return null;
    const cardColor = determineVillageCardColor({ popGreen, popYellow, popRed, totalPop });
    const gpMatch = sources.find(s => wqsNormalizeText(s.village) === targetVil);
    const gramPanchayat = (gpMatch && gpMatch.gramPanchayat) || wqsNormalizeText(surveys.find(s => wqsNormalizeText(s.village) === targetVil)?.gramPanchayat) || targetVil;
    const cardNameMarathi = cardColor === 'Green' ? 'हिरवे कार्ड' : (cardColor === 'Yellow' ? 'पिवळे कार्ड' : 'लाल कार्ड');
    return { period: targetPeriod, endDate: getWqsEndDate(targetPeriod), subcenter: targetSc, village: targetVil, gramPanchayat, cardColor, cardNameMarathi, popGreen, popYellow, popRed, totalPop, villageSources };
  }

  function buildFinalExcelSheetsData({ sources = [], surveys = [], period = '' }) {
    const targetPeriod = wqsNormalizeText(period);
    const masterMap = new Map();
    sources.forEach(s => {
      masterMap.set(`${wqsNormalizeText(s.village)}|${wqsNormalizeText(s.formType).toUpperCase()}|${wqsNormalizeText(s.sourceName)}`, s);
    });
    const commonHeaderStart = [
      'अ.क्र', 'तालुका', 'प्रा.आ.केंद्र', 'उपकेंद्र', 'ग्रामपंचायत', 'गाव',
      'लोकसंख्या', 'जनगनना कोड', 'स्त्रोत (प्रकार)', 'स्त्रोत स्थळ वर्णन',
      'स्त्रोताचा संकेतांक', 'अवलंबुन कुटूंब', 'अवलंबुन लोकसंख्या'
    ];
    const commonHeaderEnd = ['एकुण गुण', 'जोखीम स्तर'];
    const rowsA = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - अ (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.A.map(x => x.q), ...commonHeaderEnd]];
    const rowsB = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - ब (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.B.map(x => x.q), ...commonHeaderEnd]];
    const rowsC = [[`पिण्याचे पाणी योजना स्वच्छता सर्वेक्षण माहिती प्रपत्र - क (${targetPeriod})`], [...commonHeaderStart, ...WQS_QUESTIONS.C.map(x => x.q), ...commonHeaderEnd]];
    const summaryMap = new Map();
    let phcName = '';

    (Array.isArray(surveys) ? surveys : []).forEach(s => {
      if (wqsNormalizeText(s.surveyPeriod) !== targetPeriod) return;
      const fType = wqsNormalizeText(s.formType).toUpperCase();
      const phc = wqsNormalizeText(s.phc) || WQS_PHC_DEFAULT;
      if (!phcName) phcName = phc;
      const subc = wqsNormalizeText(s.subcenter);
      const vil = wqsNormalizeText(s.village);
      const src = wqsNormalizeText(s.sourceName);
      const meta = masterMap.get(`${vil}|${fType}|${src}`);
      const gp = wqsNormalizeText(s.gramPanchayat) || (meta && meta.gramPanchayat) || vil;
      const sId = wqsNormalizeText(s.sourceCode || s.sourceId) || (meta && meta.sourceCode) || '';
      const sType = wqsNormalizeText(s.sourceType) || (meta && meta.sourceType) || '';
      const dPop = Number(s.dependentPopulation) || 0;
      const scores = Array.isArray(s.questionScores) ? s.questionScores : [];
      const commonData = [WQS_TALUKA_DEFAULT, phc, subc, gp, vil, s.villagePopulation || 0, '', sType, src, sId, s.dependentHouses || 0, dPop];

      if (fType === 'A') rowsA.push([0, ...commonData, ...Array.from({ length: 11 }, (_, idx) => scores[idx] ?? ''), s.totalScore, s.riskLevel]);
      else if (fType === 'B') rowsB.push([0, ...commonData, ...Array.from({ length: 10 }, (_, idx) => scores[idx] ?? ''), s.totalScore, s.riskLevel]);
      else if (fType === 'C') rowsC.push([0, ...commonData, ...Array.from({ length: 10 }, (_, idx) => scores[idx] ?? ''), s.totalScore, s.riskLevel]);

      const sumKey = `${subc}|${gp}|${vil}`;
      if (!summaryMap.has(sumKey)) summaryMap.set(sumKey, { subc, gp, vil, popGreen: 0, popYellow: 0, popRed: 0, totalPop: 0 });
      const bucket = summaryMap.get(sumKey);
      bucket.totalPop += dPop;
      const risk = wqsNormalizeText(s.riskLevel);
      if (risk.includes('सौम्य')) bucket.popGreen += dPop;
      else if (risk.includes('मध्यम')) bucket.popYellow += dPop;
      else if (risk.includes('तीव्र')) bucket.popRed += dPop;
    });

    const sortFormRows = (rows) => {
      const hdr = rows.slice(0, 2);
      const data = rows.slice(2).sort((a, b) => wqsCompareMarathi(a[4], b[4]) || wqsCompareMarathi(a[5], b[5]) || wqsCompareMarathi(a[9], b[9]));
      data.forEach((r, idx) => { r[0] = idx + 1; });
      return [...hdr, ...data];
    };

    const summaryArray = Array.from(summaryMap.values()).sort((a, b) => wqsCompareMarathi(a.gp, b.gp) || wqsCompareMarathi(a.vil, b.vil));
    const rowsSummary = [
      [`पाणी गुणवत्ता सर्वेक्षण - ${targetPeriod}`, '', '', '', '', '', ''],
      [`प्राथमिक आरोग्य केंद्र: ${phcName || WQS_PHC_DEFAULT}`, '', '', '', '', '', ''],
      ['अ.क्र.', 'उपकेंद्र', 'ग्रामपंचायत', 'गाव', 'दिलेले कार्ड', '', ''],
      ['', '', '', '', 'हिरवे', 'पिवळे', 'लाल']
    ];
    summaryArray.forEach((s, idx) => {
      const color = s.totalPop > 0 ? determineVillageCardColor(s) : null;
      rowsSummary.push([idx + 1, s.subc, s.gp, s.vil, color === 'Green' ? '✔' : '--', color === 'Yellow' ? '✔' : '--', color === 'Red' ? '✔' : '--']);
    });
    return { rowsA: sortFormRows(rowsA), rowsB: sortFormRows(rowsB), rowsC: sortFormRows(rowsC), rowsSummary };
  }

  function mapWqsSurveyToDb(s) {
    return {
      id: String(s.id || ''),
      survey_period: String(s.surveyPeriod || ''),
      form_type: String(s.formType || ''),
      phc: String(s.phc || WQS_PHC_DEFAULT),
      subcenter: String(s.subcenter || ''),
      gram_panchayat: String(s.gramPanchayat || ''),
      village: String(s.village || ''),
      source_id: String(s.sourceId || ''),
      source_code: String(s.sourceCode || ''),
      source_name: String(s.sourceName || ''),
      source_type: String(s.sourceType || ''),
      village_population: Number(s.villagePopulation) || 0,
      dependent_houses: Number(s.dependentHouses) || 0,
      dependent_population: Number(s.dependentPopulation) || 0,
      total_score: Number(s.totalScore) || 0,
      risk_level: String(s.riskLevel || ''),
      question_scores: Array.isArray(s.questionScores) ? s.questionScores : [],
      created_by: String(s.createdBy || 'Web User'),
      created_at: s.createdAt || new Date().toISOString(),
      updated_at: s.updatedAt || new Date().toISOString()
    };
  }

  function mapDbRowToWqsSurvey(r) {
    const row = r || {};
    let qScores = [];
    if (Array.isArray(row.question_scores)) qScores = row.question_scores;
    else if (typeof row.question_scores === 'string' && row.question_scores.trim().startsWith('[')) {
      try { qScores = JSON.parse(row.question_scores) || []; } catch { qScores = []; }
    }
    return {
      id: row.id || '',
      surveyPeriod: row.survey_period || '',
      formType: row.form_type || '',
      phc: row.phc || WQS_PHC_DEFAULT,
      subcenter: row.subcenter || '',
      gramPanchayat: row.gram_panchayat || row.village || '',
      village: row.village || '',
      sourceId: row.source_id || '',
      sourceCode: row.source_code || row.source_id || '',
      sourceName: row.source_name || '',
      sourceType: row.source_type || '',
      villagePopulation: Number(row.village_population) || 0,
      dependentHouses: Number(row.dependent_houses) || 0,
      dependentPopulation: Number(row.dependent_population) || 0,
      totalScore: Number(row.total_score) || 0,
      riskLevel: row.risk_level || '',
      questionScores: qScores,
      createdBy: row.created_by || 'Web User',
      createdAt: row.created_at || '',
      updatedAt: row.updated_at || ''
    };
  }

  global.StaticClientHelpers = {
    MONTH_SPECS_2026,
    MARATHI_MONTH_NAMES,
    createDefaultMonthMaster2026,
    getChronologicalMonthsList,
    getDefaultMonthName,
    toAsciiDigits,
    parseDateSafe,
    parseIndianDate,
    validateDateDdMmYyyy,
    formatDateDisplay,
    formatDateDash,
    formatDateIso,
    parseSpreadsheetRows,
    deriveEmpCategory,
    syncMasterDataFromEmployees,
    isOpdEntry,
    reconcileVillageDetailsWithBsData,
    recalculateAllMonthProgressives,
    normalizeMonthIndicatorUpdate,
    getOpdBsVillagewiseSummary,
    computeMonthIndicatorsData,
    computeMonthlyDashboardData,
    validateMonthlyReportData,
    autoAlignMonthlyReportData,
    parseMonthAndYear,
    getMonthsListForYear,
    getAvailableReportYears,
    resolveMonthEntry,
    toDevanagariDigits,
    getLatestBundleNumber,
    getLastParayntValue,
    getEmployeeVillageMonthlyData,
    getEmployeeVillageDistributionSummary,
    generateGmcForwardingLetter,
    generateNivCaseHistorySheets,
    saveSubcenter,
    deleteSubcenter,
    saveEmployee,
    deleteEmployee,
    updateEmployeeVillages,
    OUT_OF_PHC_LABEL,
    isOutOfPhcUpkendra,
    buildOutOfPhcLabel,
    normalizeTransferDateInput,
    isJoiningRecord,
    buildJoiningRecord,
    getEmployeeStartDate,
    applyJoiningStartDates,
    getEmployeeActivePeriod,
    isEmployeeActiveInPeriod,
    getEmployeeTransferInfo,
    buildTransferRegisterFooterHtml,
    formatRegisterYearLabel,
    filterRegisterRowsByYear,
    getEmployeesForRegisterSubcenter,
    transferEmployee,
    importMasterDataCsv,
    importBsDataEntryCsv,
    importVillageDetailsCsv,
    importMonthMasterCsv,
    importDengueOldDataCsv,
    UPLOAD_TEMPLATES,
    resolveUploadTemplateKey,
    toUtf8CsvString,
    buildStaticExportPayload,
    generateWaterSourceCode,
    filterWaterSources,
    filterDispatchedSamples,
    saveWaterSource,
    bulkSaveWaterSources,
    toggleWaterSourceStatus,
    deleteWaterSource,
    generateUniqueSampleId,
    isSafeReportUrl,
    groupNwbdcpSamplesByBatchDate,
    dispatchWaterSamples,
    updateLabResults,
    replaceNwbdcpReportCopy,
    createRetestForSample,
    updateRetestResult,
    generateNwbdcpReports,
    generateNwbdcpConsolidatedMonthlyReport,
    buildNwbdcpConsolidatedMonthlyExcelPayload,
    importHistoricalWaterSamples,
    makeVillageDetailKey,
    mapBsRowToDb,
    mapVillageDetailToDb,
    mapSubcenterToDb,
    mapVillageMasterToDb,
    mapEmployeeToDb,
    mapMonthToDb,
    mapDengueToDb,
    mapTransferToDb,
    mapWaterSourceToDb,
    mapSampleDispatchToDb,
    mapDbToSampleDispatch,
    dispatchBleachingPowderSamples,
    updateBleachingPowderResult,
    mapRetestToDb,
    mapAuditLogToDb,
    WQS_PHC_DEFAULT,
    WQS_TALUKA_DEFAULT,
    WQS_QUESTIONS,
    mapSourceTypeToFormType,
    generateWqsPeriods,
    generateWqsReportPeriods,
    getWqsEndDate,
    calculateWqsRisk,
    enrichAnujivSourcesForWqs,
    buildWqsSurveyUniqueKey,
    buildWqsSurveyedSet,
    filterRemainingSourcesForSurvey,
    validateAndCreateWqsSurvey,
    determineVillageCardColor,
    buildPendingCertificateData,
    buildSourceListData,
    buildVillageQualityCardData,
    buildFinalExcelSheetsData,
    mapWqsSurveyToDb,
    mapDbRowToWqsSurvey
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
