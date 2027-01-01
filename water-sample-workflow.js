(function () {
  'use strict';

  const API_BASE = '/api/water-samples';
  const STEPS = [
    { num: 1, title: 'Subcenter' },
    { num: 2, title: 'Villages & Src' },
    { num: 3, title: 'CHEM Reg' },
    { num: 4, title: 'CHEM Form' },
    { num: 5, title: 'Sticker' },
    { num: 6, title: 'Dispatch' },
    { num: 7, title: 'Upload' },
    { num: 8, title: 'Metadata' },
    { num: 9, title: 'View/DL' },
    { num: 10, title: 'Complete' }
  ];

  const STATUS_BADGE = {
    'Pending': 'bg-slate-100 text-slate-700 border-slate-200',
    'In Progress': 'bg-sky-50 text-sky-800 border-sky-200',
    'Form Generated': 'bg-blue-50 text-blue-800 border-blue-200',
    'Sticker Printed': 'bg-cyan-50 text-cyan-800 border-cyan-200',
    'Sent to Laboratory': 'bg-indigo-50 text-indigo-800 border-indigo-200',
    'Report Received': 'bg-violet-50 text-violet-800 border-violet-200',
    'Report Uploaded': 'bg-teal-50 text-teal-800 border-teal-200',
    'Completed': 'bg-emerald-50 text-emerald-800 border-emerald-200'
  };

  const state = {
    statusInfo: null,
    currentStep: 1,
    activeMainTab: 'workflow',
    subcenters: [],
    selectedSubcenterIds: new Set(),
    availableVillages: [],
    selectedVillages: new Set(),
    waterSources: [],
    selectedSourceIds: new Set(),
    samples: [],
    examinations: [],
    reports: [],
    selectedSampleId: '',
    lastCopyText: ''
  };

  const $ = (id) => document.getElementById(id);

  function todayIso() { return new Date().toISOString().slice(0, 10); }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getActor() {
    return String($('actorNameInput')?.value || 'PHC Staff').trim() || 'PHC Staff';
  }

  function showToast(message, kind = 'info') {
    const container = $('toastContainer');
    if (!container) return;
    const colors = {
      success: 'bg-emerald-900 border-emerald-400 text-white',
      error: 'bg-red-900 border-red-400 text-white',
      warning: 'bg-amber-900 border-amber-400 text-white',
      info: 'bg-slate-900 border-teal-400 text-white'
    };
    const el = document.createElement('div');
    el.className = `px-4 py-2.5 rounded-lg shadow-lg border-l-4 text-xs font-semibold flex items-center justify-between gap-3 ${colors[kind] || colors.info}`;
    const span = document.createElement('span');
    span.textContent = message;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'text-white/70 hover:text-white font-bold cursor-pointer';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => el.remove());
    el.append(span, closeBtn);
    container.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }

  async function apiFetch(path, options = {}) {
    const headers = Object.assign(
      { 'x-actor-name': getActor() },
      options.body ? { 'Content-Type': 'application/json' } : {},
      options.headers || {}
    );
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new Error(`Unexpected response (${res.status}).`); }
    if (!res.ok || json.success === false) {
      const err = new Error(json.error || `Request failed (${res.status})`);
      err.code = json.code;
      err.status = res.status;
      throw err;
    }
    return json;
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function renderStatusBadge(status) {
    const cls = STATUS_BADGE[status] || STATUS_BADGE.Pending;
    return `<span class="inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${cls}">${escapeHtml(status || 'Pending')}</span>`;
  }

  function renderTypeBadge(type) {
    if (type === 'Bacteriological') {
      return '<span class="inline-flex items-center px-2 py-0.5 rounded bg-tealphc-100 text-tealphc-800 border border-teal-200 text-[10px] font-bold">BIO • जैविक</span>';
    }
    if (type === 'Chemical') {
      return '<span class="inline-flex items-center px-2 py-0.5 rounded bg-chem-100 text-chem-800 border border-amber-200 text-[10px] font-bold">CHEM • रासायनिक</span>';
    }
    return '<span class="text-slate-400">—</span>';
  }

  function renderStepper() {
    const row = $('stepperRow');
    row.innerHTML = '';
    STEPS.forEach((step) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `step-btn px-2 py-2 rounded-lg border text-left cursor-pointer ${
        state.currentStep === step.num ? 'active' : step.num < state.currentStep ? 'done' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
      }`;
      const numEl = document.createElement('div');
      numEl.className = 'text-[10px] font-bold uppercase opacity-80';
      numEl.textContent = `Step ${step.num}`;
      const titleEl = document.createElement('div');
      titleEl.className = 'text-xs font-bold truncate';
      titleEl.textContent = step.title;
      btn.append(numEl, titleEl);
      btn.addEventListener('click', () => goToStep(step.num));
      row.appendChild(btn);
    });
  }

  function switchMainTab(tabName, options = {}) {
    state.activeMainTab = tabName;
    document.querySelectorAll('.main-tab-btn').forEach((btn) => {
      const btnTab = btn.getAttribute('data-main-tab');
      const active = btnTab === tabName;
      const isChem = btnTab === 'chemical' || btnTab === 'register';
      btn.className = active
        ? `main-tab-btn px-4 py-2 text-sm font-semibold rounded-lg ${isChem ? 'bg-chem-700' : 'bg-tealphc-800'} text-white cursor-pointer`
        : `main-tab-btn px-4 py-2 text-sm font-semibold rounded-lg bg-white border ${isChem ? 'border-amber-300 text-chem-800 hover:bg-amber-50' : 'border-slate-300 text-slate-700 hover:bg-slate-50'} cursor-pointer`;
    });
    $('tabWorkflow').classList.toggle('hidden', tabName !== 'workflow');
    $('tabChemical').classList.toggle('hidden', tabName !== 'chemical');
    const tabReg = $('tabRegister');
    if (tabReg) tabReg.classList.toggle('hidden', tabName !== 'register');
    $('tabDashboard').classList.toggle('hidden', tabName !== 'dashboard');
    $('tabHistory').classList.toggle('hidden', tabName !== 'history');
    if (options.skipLoad) return;
    if (tabName === 'dashboard') loadDashboard();
    if (tabName === 'history') loadActivityHistory();
    if (tabName === 'chemical') syncChemicalExamSelect();
    if (tabName === 'register') loadChemicalRegister();
  }

  function goToStep(stepNum) {
    state.currentStep = Math.max(1, Math.min(10, Number(stepNum) || 1));
    switchMainTab('workflow');
    renderStepper();
    document.querySelectorAll('.step-panel').forEach((p) => p.classList.add('hidden'));
    const target = $(`stepPanel${state.currentStep}`);
    if (target) target.classList.remove('hidden');

    if (state.currentStep === 2) renderWaterSourcesTable();
    if (state.currentStep === 3) renderRegistrationPreview();
    if (state.currentStep === 7) updateStep7FolderHint();
    if (state.currentStep === 8) renderDualMetadataCards();
    if (state.currentStep === 9) renderReportsTable();
    if (state.currentStep === 10) loadStep10Details();
  }

  function setActiveSample(sampleId) {
    state.selectedSampleId = String(sampleId || '').trim();
    const bar = $('selectedSampleBar');
    if (state.selectedSampleId) {
      bar.classList.remove('hidden');
      $('selectedSampleLabel').textContent = state.selectedSampleId;
    } else {
      bar.classList.add('hidden');
    }
    syncSelects();
  }

  function syncSelects() {
    ['step4SampleSelect', 'step5SampleSelect', 'step8SampleSelect', 'step10SampleSelect'].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const desired = state.selectedSampleId || sel.value;
      sel.innerHTML = '';
      if (state.samples.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '-- No registered samples yet --';
        sel.appendChild(opt);
        return;
      }
      state.samples.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.sample_id;
        opt.textContent = `${s.sample_id} — ${s.village} (${s.overallStatus || s.status})`;
        sel.appendChild(opt);
      });
      sel.value = desired && state.samples.some((s) => s.sample_id === desired) ? desired : state.samples[0].sample_id;
    });

    ['step6ExamSelect', 'step7ExamSelect'].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = '';
      const chemExams = state.examinations.filter((e) => e.examination_type === 'Chemical');
      if (chemExams.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '-- No Chemical (-CHEM) examinations yet --';
        sel.appendChild(opt);
        return;
      }
      chemExams.forEach((e) => {
        const opt = document.createElement('option');
        opt.value = e.examination_id;
        opt.textContent = `${e.examination_id} [CHEM] — ${e.status}`;
        sel.appendChild(opt);
      });
      if (prev && chemExams.some((e) => e.examination_id === prev)) {
        sel.value = prev;
      } else if (state.selectedSampleId) {
        const first = chemExams.find((e) => e.sample_id === state.selectedSampleId);
        if (first) sel.value = first.examination_id;
      }
    });
    updateStep7FolderHint();
    syncChemicalExamSelect();
  }

  function syncChemicalExamSelect() {
    const sel = $('chemExamSelect');
    if (!sel) return;
    const prev = sel.value;
    const chemExams = state.examinations.filter((e) => e.examination_type === 'Chemical');
    sel.innerHTML = '';
    if (chemExams.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '-- No -CHEM exams registered yet (preview mode ready) --';
      sel.appendChild(opt);
      return;
    }
    chemExams.forEach((e) => {
      const opt = document.createElement('option');
      opt.value = e.examination_id;
      opt.textContent = `${e.examination_id} — ${e.status}`;
      sel.appendChild(opt);
    });
    if (prev && chemExams.some((e) => e.examination_id === prev)) sel.value = prev;
  }

  function updateStep7FolderHint() {
    const hint = $('step7FolderHint');
    if (!hint) return;
    const examId = $('step7ExamSelect')?.value || '';
    const exam = state.examinations.find((e) => e.examination_id === examId);
    if (!exam) { hint.textContent = ''; return; }
    hint.textContent = `Target private Drive folder: Water Sample Reports/${exam.examination_type}/YYYY/MM`;
  }

  async function loadStatus() {
    try {
      const info = await apiFetch('/status');
      state.statusInfo = info;
      const issues = [];
      if (!info.database?.supabaseConfigured) {
        issues.push('Supabase credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are missing.');
      } else if (!info.database?.migrationApplied) {
        issues.push(`Run 0003_water_sample_workflow.sql then 0004_dual_water_testing.sql in Supabase SQL Editor (missing: ${(info.database.missingTables || []).join(', ')}).`);
      }
      if (!info.googleDrive?.configured) {
        issues.push('Configure private Google Drive uploader (WATER_SAMPLE_GAS_URL & WATER_SAMPLE_GAS_TOKEN using docs/water-sample-workflow-apps-script.gs).');
      }
      const banner = $('setupBanner');
      if (issues.length > 0) {
        banner.classList.remove('hidden');
        $('setupBannerText').textContent = issues.join(' ');
      } else {
        banner.classList.add('hidden');
      }
    } catch (err) {
      $('setupBanner').classList.remove('hidden');
      $('setupBannerText').textContent = err.message;
    }
  }

  function getSelectedSubcenters() {
    return state.subcenters.filter((sc) => state.selectedSubcenterIds.has(sc.id));
  }

  function updateStep1Summary() {
    const selected = getSelectedSubcenters();
    const countEl = $('step1SubcenterCount');
    if (countEl) countEl.textContent = `${selected.length} / ${state.subcenters.length} selected`;
    const infoEl = $('step1SubcenterInfo');
    if (!infoEl) return;
    if (selected.length === 0) {
      infoEl.textContent = '';
      return;
    }
    const totalVillages = selected.reduce((sum, sc) => sum + ((sc.villages || []).length), 0);
    infoEl.textContent = `Selected: ${selected.map((s) => s.name).join(', ')} • Total master villages: ${totalVillages}`;
  }

  function renderStep1Subcenters() {
    const list = $('step1SubcenterList');
    if (!list) return;
    if (state.subcenters.length === 0) {
      list.innerHTML = '<div class="text-xs text-slate-500 py-3 col-span-full">No subcenters found.</div>';
      updateStep1Summary();
      return;
    }
    list.innerHTML = state.subcenters.map((sc) => {
      const checked = state.selectedSubcenterIds.has(sc.id);
      const villageCount = (sc.villages || []).length;
      return `
        <label class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition select-none ${checked ? 'bg-tealphc-50 border-tealphc-600 ring-1 ring-tealphc-200' : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'}">
          <input type="checkbox" class="subcenter-chk mt-0.5 w-4 h-4 accent-teal-700 rounded border-slate-300 shrink-0 cursor-pointer" data-subcenter-id="${escapeHtml(sc.id)}" ${checked ? 'checked' : ''}>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold text-slate-900 leading-snug">${escapeHtml(sc.name)}</span>
            <span class="block text-[11px] text-slate-500 mt-0.5">मुख्यालय: ${escapeHtml(sc.headquarter || '—')} • ${villageCount} गावे</span>
          </span>
        </label>`;
    }).join('');

    list.querySelectorAll('.subcenter-chk').forEach((chk) => {
      chk.addEventListener('change', async () => {
        const sid = chk.getAttribute('data-subcenter-id');
        if (chk.checked) state.selectedSubcenterIds.add(sid);
        else state.selectedSubcenterIds.delete(sid);
        const card = chk.closest('label');
        if (card) {
          card.classList.toggle('bg-tealphc-50', chk.checked);
          card.classList.toggle('border-tealphc-600', chk.checked);
          card.classList.toggle('ring-1', chk.checked);
          card.classList.toggle('ring-tealphc-200', chk.checked);
          card.classList.toggle('bg-white', !chk.checked);
          card.classList.toggle('border-slate-200', !chk.checked);
        }
        updateStep1Summary();
        await loadWaterSourcesForSelected();
      });
    });
    updateStep1Summary();
  }

  async function loadSubcenters() {
    try {
      const data = await apiFetch('/subcenters');
      state.subcenters = data.subcenters || [];
    } catch {
      state.subcenters = [];
    }
    const validIds = new Set(state.subcenters.map((sc) => sc.id));
    state.selectedSubcenterIds = new Set([...state.selectedSubcenterIds].filter((id) => validIds.has(id)));
    renderStep1Subcenters();

    const dashSel = $('dashSubcenterFilter');
    const regSel = $('regSubcenterFilter');
    [dashSel, regSel].forEach((sel) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = `<option value="">${sel === regSel ? 'सर्व उपकेंद्रे (All)' : 'All Subcenters'}</option>`;
      state.subcenters.forEach((sc) => {
        const opt = document.createElement('option');
        opt.value = sc.name;
        opt.textContent = sc.name;
        sel.appendChild(opt);
      });
      if (prev && state.subcenters.some((sc) => sc.name === prev)) sel.value = prev;
    });
  }

  function buildAvailableVillages() {
    const villageMap = new Map();
    state.waterSources.forEach((src) => {
      const vName = String(src.village || '').trim() || src._subcenterName || '—';
      const entry = villageMap.get(vName) || { name: vName, count: 0, subcenters: new Set() };
      entry.count += 1;
      if (src._subcenterName) entry.subcenters.add(src._subcenterName);
      villageMap.set(vName, entry);
    });
    return [...villageMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'mr'));
  }

  async function loadWaterSourcesForSelected({ preserveVillageSelection = true } = {}) {
    const selectedSubs = getSelectedSubcenters();
    if (selectedSubs.length === 0) {
      state.waterSources = [];
      state.availableVillages = [];
      state.selectedVillages.clear();
      state.selectedSourceIds.clear();
      renderStep2Villages();
      renderWaterSourcesTable();
      return;
    }
    const prevVillageNames = new Set(state.availableVillages.map((v) => v.name));
    try {
      const responses = await Promise.all(
        selectedSubs.map(async (sc) => {
          const data = await apiFetch(`/water-sources?subcenter=${encodeURIComponent(sc.name)}`);
          return (data.sources || []).map((src) => ({
            ...src,
            _subcenterId: sc.id,
            _subcenterName: sc.name
          }));
        })
      );
      const deduped = new Map();
      responses.flat().forEach((src) => {
        if (src && src.id && !deduped.has(src.id)) {
          deduped.set(src.id, src);
        }
      });
      state.waterSources = [...deduped.values()];
    } catch (err) {
      state.waterSources = [];
      showToast(err.message, 'warning');
    }

    state.availableVillages = buildAvailableVillages();
    const nextVillageSet = new Set();
    state.availableVillages.forEach((v) => {
      if (!preserveVillageSelection || !prevVillageNames.has(v.name) || state.selectedVillages.has(v.name)) {
        nextVillageSet.add(v.name);
      }
    });
    state.selectedVillages = nextVillageSet;

    const validSourceIds = new Set(
      state.waterSources
        .filter((s) => state.selectedVillages.has(String(s.village || '').trim() || s._subcenterName || '—'))
        .map((s) => s.id)
    );
    state.selectedSourceIds = new Set([...state.selectedSourceIds].filter((id) => validSourceIds.has(id)));

    renderStep2Villages();
    renderWaterSourcesTable();
  }

  function renderStep2Villages() {
    const container = $('step2VillageList');
    const countEl = $('step2VillageCount');
    if (!container) return;
    const total = state.availableVillages.length;
    if (countEl) countEl.textContent = `${state.selectedVillages.size} / ${total} selected`;

    if (state.selectedSubcenterIds.size === 0) {
      container.innerHTML = '<div class="text-xs text-slate-500 col-span-full">Select subcenter(s) in Step 1 first.</div>';
      return;
    }
    if (total === 0) {
      container.innerHTML = '<div class="text-xs text-slate-500 col-span-full">No villages with water sources found for selected subcenter(s).</div>';
      return;
    }

    container.innerHTML = state.availableVillages.map((v) => {
      const checked = state.selectedVillages.has(v.name);
      return `
        <label class="flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition select-none ${checked ? 'bg-white border-tealphc-600 text-tealphc-900 font-bold shadow-xs' : 'bg-white/70 border-slate-200 text-slate-600 hover:border-slate-300'}">
          <input type="checkbox" class="village-chk w-3.5 h-3.5 accent-teal-700 rounded border-slate-300 shrink-0 cursor-pointer" data-village-name="${escapeHtml(v.name)}" ${checked ? 'checked' : ''}>
          <span class="truncate flex-1" title="${escapeHtml(v.name)}">${escapeHtml(v.name)}</span>
          <span class="village-count-badge text-[10px] font-mono px-1.5 py-0.5 rounded ${checked ? 'bg-tealphc-50 text-tealphc-800' : 'bg-slate-100 text-slate-500'}">${v.count}</span>
        </label>`;
    }).join('');

    container.querySelectorAll('.village-chk').forEach((chk) => {
      chk.addEventListener('change', () => {
        const vName = chk.getAttribute('data-village-name');
        if (chk.checked) {
          state.selectedVillages.add(vName);
        } else {
          state.selectedVillages.delete(vName);
          state.waterSources.forEach((s) => {
            const sv = String(s.village || '').trim() || s._subcenterName || '—';
            if (sv === vName) state.selectedSourceIds.delete(s.id);
          });
        }
        const card = chk.closest('label');
        if (card) {
          card.classList.toggle('bg-white', chk.checked);
          card.classList.toggle('border-tealphc-600', chk.checked);
          card.classList.toggle('text-tealphc-900', chk.checked);
          card.classList.toggle('font-bold', chk.checked);
          card.classList.toggle('shadow-xs', chk.checked);
          card.classList.toggle('bg-white/70', !chk.checked);
          card.classList.toggle('border-slate-200', !chk.checked);
          card.classList.toggle('text-slate-600', !chk.checked);
          card.classList.toggle('hover:border-slate-300', !chk.checked);
          const badge = card.querySelector('.village-count-badge');
          if (badge) {
            badge.classList.toggle('bg-tealphc-50', chk.checked);
            badge.classList.toggle('text-tealphc-800', chk.checked);
            badge.classList.toggle('bg-slate-100', !chk.checked);
            badge.classList.toggle('text-slate-500', !chk.checked);
          }
        }
        const liveCountEl = $('step2VillageCount');
        if (liveCountEl) liveCountEl.textContent = `${state.selectedVillages.size} / ${state.availableVillages.length} selected`;
        renderWaterSourcesTable();
      });
    });
  }

  function getFilteredWaterSources() {
    const term = String($('step2SourceSearch')?.value || '').trim().toLowerCase();
    return state.waterSources.filter((s) => {
      const sv = String(s.village || '').trim() || s._subcenterName || '—';
      if (!state.selectedVillages.has(sv)) return false;
      if (!term) return true;
      return `${s.sourceCode} ${s._subcenterName || ''} ${s.village} ${s.sourceName} ${s.sourceType}`.toLowerCase().includes(term);
    });
  }

  function syncStep2HeaderCheckbox(filtered) {
    const hdr = $('step2HeaderCheckbox');
    if (!hdr) return;
    if (filtered.length === 0) {
      hdr.checked = false;
      hdr.indeterminate = false;
      return;
    }
    const checkedCount = filtered.filter((s) => state.selectedSourceIds.has(s.id)).length;
    hdr.checked = checkedCount === filtered.length;
    hdr.indeterminate = checkedCount > 0 && checkedCount < filtered.length;
  }

  function renderWaterSourcesTable() {
    const selectedSubs = getSelectedSubcenters();
    $('step2SubcenterName').textContent = selectedSubs.length > 0 ? selectedSubs.map((s) => s.name).join(', ') : '—';
    const tbody = $('step2SourcesBody');
    const filtered = getFilteredWaterSources();
    syncStep2HeaderCheckbox(filtered);

    if (filtered.length === 0) {
      let emptyMsg = 'Select subcenter(s) in Step 1 first.';
      if (selectedSubs.length > 0 && state.availableVillages.length > 0 && state.selectedVillages.size === 0) {
        emptyMsg = 'Tick at least one village (गाव) above to view water sources.';
      } else if (selectedSubs.length > 0) {
        emptyMsg = 'No water sources found for the selected village(s) / search.';
      }
      tbody.innerHTML = `<tr><td colspan="7" class="px-4 py-6 text-center text-slate-500">${emptyMsg}</td></tr>`;
      $('step2SelectedCount').textContent = `${state.selectedSourceIds.size} source(s) selected`;
      return;
    }
    tbody.innerHTML = filtered.map((src) => `
      <tr class="hover:bg-slate-50">
        <td class="px-3 py-2"><input type="checkbox" class="src-chk w-4 h-4 accent-teal-700 rounded border-slate-300 cursor-pointer" data-source-id="${escapeHtml(src.id)}" ${state.selectedSourceIds.has(src.id) ? 'checked' : ''}></td>
        <td class="px-3 py-2 font-mono text-[11px] font-semibold text-slate-700">${escapeHtml(src.sourceCode || src.id)}</td>
        <td class="px-3 py-2 text-slate-600">${escapeHtml(src._subcenterName || '—')}</td>
        <td class="px-3 py-2 font-medium text-slate-800">${escapeHtml(src.village || '—')}</td>
        <td class="px-3 py-2 font-medium text-slate-900">${escapeHtml(src.sourceName || '—')}</td>
        <td class="px-3 py-2">${escapeHtml(src.sourceType || '—')}</td>
        <td class="px-3 py-2">${escapeHtml(src.ownership || '—')}</td>
      </tr>`).join('');

    tbody.querySelectorAll('.src-chk').forEach((chk) => {
      chk.addEventListener('change', () => {
        const sid = chk.getAttribute('data-source-id');
        if (chk.checked) state.selectedSourceIds.add(sid);
        else state.selectedSourceIds.delete(sid);
        syncStep2HeaderCheckbox(filtered);
        $('step2SelectedCount').textContent = `${state.selectedSourceIds.size} source(s) selected`;
      });
    });
    $('step2SelectedCount').textContent = `${state.selectedSourceIds.size} source(s) selected`;
  }

  function renderRegistrationPreview() {
    const box = $('step3PreviewList');
    const selectedSubs = getSelectedSubcenters();
    const selectedSources = state.waterSources.filter((s) => state.selectedSourceIds.has(s.id));
    if (selectedSubs.length === 0 || selectedSources.length === 0) {
      box.textContent = 'Select subcenter(s), village(s), and water source(s) to preview Chemical (-CHEM) registration.';
      return;
    }
    const subSummary = [...new Set(selectedSources.map((s) => s._subcenterName).filter(Boolean))].join(', ');
    box.innerHTML = `<div class="font-bold text-slate-800 mb-1">${escapeHtml(subSummary || '—')} — ${selectedSources.length} source(s) → will create ${selectedSources.length} independent Chemical (-CHEM) examination(s):</div>` +
      selectedSources.map((s, i) => `<div>${i + 1}. <strong>${escapeHtml(s.sourceName)}</strong> (${escapeHtml(s._subcenterName || '—')} • ${escapeHtml(s.village)}) → <span class="text-chem-800 font-semibold">-CHEM (रासायनिक तपासणी)</span></div>`).join('');
  }

  async function loadSamplesAndExams() {
    if (state.statusInfo && !state.statusInfo.database?.migrationApplied) {
      state.samples = [];
      state.examinations = [];
      state.reports = [];
      syncSelects();
      return;
    }
    try {
      const [sRes, rRes] = await Promise.all([apiFetch('/samples'), apiFetch('/reports')]);
      state.samples = sRes.samples || [];
      state.examinations = sRes.examinations || [];
      state.reports = rRes.reports || [];
    } catch {
      state.samples = [];
      state.examinations = [];
      state.reports = [];
    }
    syncSelects();
  }

  async function loadDashboard() {
    if (state.statusInfo && !state.statusInfo.database?.migrationApplied) {
      ['kpiTotalSamples', 'kpiTotalBio', 'kpiTotalChem', 'kpiBioPending', 'kpiChemPending', 'kpiBioUploaded', 'kpiChemUploaded', 'kpiCompleted'].forEach((id) => {
        $(id).textContent = '0';
      });
      $('registryCountLabel').textContent = 'Migration pending';
      $('registryTableBody').innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center text-slate-600">Review and run <strong>0003_water_sample_workflow.sql</strong> and <strong>0004_dual_water_testing.sql</strong> in Supabase SQL Editor to activate live dual testing.</td></tr>';
      return;
    }

    const params = new URLSearchParams();
    if ($('dashSubcenterFilter').value) params.set('subcenter', $('dashSubcenterFilter').value);
    if ($('dashFromDate').value) params.set('fromDate', $('dashFromDate').value);
    if ($('dashToDate').value) params.set('toDate', $('dashToDate').value);
    if ($('dashStatusFilter').value) params.set('status', $('dashStatusFilter').value);
    if ($('dashSearch').value.trim()) params.set('search', $('dashSearch').value.trim());

    try {
      const data = await apiFetch(`/dashboard?${params.toString()}`);
      const m = data.metrics || {};
      $('kpiTotalSamples').textContent = m.totalWaterSamples ?? 0;
      $('kpiTotalBio').textContent = m.totalBacteriologicalExaminations ?? 0;
      $('kpiTotalChem').textContent = m.totalChemicalExaminations ?? 0;
      $('kpiBioPending').textContent = m.bacteriologicalReportsPending ?? 0;
      $('kpiChemPending').textContent = m.chemicalReportsPending ?? 0;
      $('kpiBioUploaded').textContent = m.bacteriologicalReportsUploaded ?? 0;
      $('kpiChemUploaded').textContent = m.chemicalReportsUploaded ?? 0;
      $('kpiCompleted').textContent = m.fullyCompletedSamples ?? 0;

      const list = data.samples || [];
      $('registryCountLabel').textContent = `${list.length} sample(s)`;
      const tbody = $('registryTableBody');
      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="px-4 py-8 text-center text-slate-500">No samples match current filters.</td></tr>';
        return;
      }
      tbody.innerHTML = list.map((s) => {
        const bio = s.bacteriological;
        const chem = s.chemical;
        return `<tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">${escapeHtml(s.sample_id)}</td>
          <td class="px-3 py-2.5"><div>${escapeHtml(s.subcenter_name)}</div><div class="text-slate-500">${escapeHtml(s.village)}</div></td>
          <td class="px-3 py-2.5 font-medium">${escapeHtml(s.water_source_name)}</td>
          <td class="px-3 py-2.5 whitespace-nowrap">${escapeHtml(s.collection_date)}</td>
          <td class="px-3 py-2.5">${bio ? `<div class="font-mono text-[10px] text-tealphc-800">${escapeHtml(bio.examination_id)}</div>${renderStatusBadge(bio.status)}` : '—'}</td>
          <td class="px-3 py-2.5">${chem ? `<div class="font-mono text-[10px] text-chem-800">${escapeHtml(chem.examination_id)}</div>${renderStatusBadge(chem.status)}` : '—'}</td>
          <td class="px-3 py-2.5">${renderStatusBadge(s.overallStatus || s.status)}</td>
          <td class="px-3 py-2.5 text-right whitespace-nowrap">
            <button type="button" class="open-sample-btn text-xs font-semibold text-tealphc-700 hover:underline cursor-pointer" data-sample-id="${escapeHtml(s.sample_id)}">Manage</button>
          </td>
        </tr>`;
      }).join('');

      tbody.querySelectorAll('.open-sample-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          setActiveSample(btn.getAttribute('data-sample-id'));
          goToStep(4);
        });
      });
    } catch (err) {
      $('registryTableBody').innerHTML = `<tr><td colspan="8" class="px-4 py-8 text-center text-amber-800">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function renderSingleMetaCard(title, badgeHtml, exam, rep) {
    if (!exam) return `<div class="font-bold mb-1">${title}</div><p class="text-slate-500">No examination record.</p>`;
    if (!rep) return `<div class="flex items-center justify-between mb-2"><strong>${title}</strong>${badgeHtml}</div><div class="font-mono text-xs mb-1">${escapeHtml(exam.examination_id)}</div><p class="text-slate-600">No report uploaded yet for this examination.</p>`;
    return `<div class="flex items-center justify-between mb-2"><strong>${title}</strong>${badgeHtml}</div>
      <div class="space-y-1">
        <div><span class="text-slate-500 font-semibold">Sample ID:</span> <span class="font-mono font-bold">${escapeHtml(rep.sample_id)}</span></div>
        <div><span class="text-slate-500 font-semibold">Examination ID:</span> <span class="font-mono font-bold">${escapeHtml(rep.examination_id)}</span></div>
        <div><span class="text-slate-500 font-semibold">Drive File ID:</span> <span class="font-mono break-all">${escapeHtml(rep.drive_file_id)}</span></div>
        <div><span class="text-slate-500 font-semibold">File Name:</span> ${escapeHtml(rep.file_name)}</div>
        <div><span class="text-slate-500 font-semibold">Folder:</span> ${escapeHtml(rep.folder_path || `Water Sample Reports/${rep.examination_type}`)}</div>
        <div><span class="text-slate-500 font-semibold">MIME / Size:</span> ${escapeHtml(rep.mime_type)} • ${escapeHtml(rep.file_size_display || `${rep.file_size_bytes} B`)}</div>
        <div><span class="text-slate-500 font-semibold">Uploaded:</span> ${escapeHtml(formatDateTime(rep.upload_date))} by ${escapeHtml(rep.uploaded_by)}</div>
      </div>`;
  }

  function renderDualMetadataCards() {
    const sampleId = $('step8SampleSelect').value;
    const sample = state.samples.find((s) => s.sample_id === sampleId);
    const bio = sample?.bacteriological || state.examinations.find((e) => e.sample_id === sampleId && e.examination_type === 'Bacteriological');
    const chem = sample?.chemical || state.examinations.find((e) => e.sample_id === sampleId && e.examination_type === 'Chemical');
    const bioRep = bio ? state.reports.find((r) => r.examination_id === bio.examination_id) : null;
    const chemRep = chem ? state.reports.find((r) => r.examination_id === chem.examination_id) : null;
    const bioCard = $('step8BioCard');
    if (bioCard) {
      bioCard.classList.toggle('hidden', !bio);
      if (bio) bioCard.innerHTML = renderSingleMetaCard('Legacy Bacteriological Report', renderTypeBadge('Bacteriological'), bio, bioRep);
    }
    $('step8ChemCard').innerHTML = renderSingleMetaCard('Chemical Report (रासायनिक अहवाल)', renderTypeBadge('Chemical'), chem, chemRep);
  }

  function renderReportsTable() {
    const filterType = $('step9TypeFilter').value;
    const filtered = state.reports.filter((r) => !filterType || r.examination_type === filterType);
    const tbody = $('step9ReportsBody');
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">No laboratory reports uploaded yet.</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map((r) => `<tr class="hover:bg-slate-50">
      <td class="px-3 py-2 font-mono"><div class="font-bold">${escapeHtml(r.sample_id)}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.examination_id || '')}</div></td>
      <td class="px-3 py-2">${renderTypeBadge(r.examination_type)}</td>
      <td class="px-3 py-2 font-medium">${escapeHtml(r.file_name)}</td>
      <td class="px-3 py-2 text-[11px] text-slate-600">${escapeHtml(r.folder_path || '')}</td>
      <td class="px-3 py-2 font-mono text-[10px] break-all max-w-[160px]">${escapeHtml(r.drive_file_id)}</td>
      <td class="px-3 py-2 text-right whitespace-nowrap space-x-2">
        <button type="button" class="view-rep-btn text-xs font-semibold text-tealphc-700 hover:underline cursor-pointer" data-file-id="${escapeHtml(r.drive_file_id)}" data-file-name="${escapeHtml(r.file_name)}" data-mime="${escapeHtml(r.mime_type)}">Preview</button>
        <a href="${API_BASE}/reports/${encodeURIComponent(r.drive_file_id)}/download" class="text-xs font-semibold text-sky-700 hover:underline">Download</a>
      </td>
    </tr>`).join('');
    tbody.querySelectorAll('.view-rep-btn').forEach((btn) => {
      btn.addEventListener('click', () => openPrivateReportModal(btn.getAttribute('data-file-id'), btn.getAttribute('data-file-name'), btn.getAttribute('data-mime')));
    });
  }

  async function loadStep10Details() {
    const sampleId = $('step10SampleSelect').value;
    const summary = $('step10DualSummary');
    const timeline = $('step10Timeline');
    if (!sampleId) {
      summary.innerHTML = '<div class="border border-slate-200 rounded-xl p-4 bg-slate-50 text-xs text-slate-600">No registered sample selected.</div>';
      timeline.innerHTML = '';
      return;
    }
    try {
      const data = await apiFetch(`/samples/${encodeURIComponent(sampleId)}`);
      const s = data.sample;
      const bio = s.bacteriological;
      const chem = s.chemical;
      summary.innerHTML = `
        <div class="border border-slate-200 rounded-xl p-4 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <div class="font-mono font-bold text-sm text-slate-900">${escapeHtml(s.sample_id)}</div>
            <div class="text-slate-600">${escapeHtml(s.subcenter_name)} • ${escapeHtml(s.village)} • ${escapeHtml(s.water_source_name)}</div>
          </div>
          <div class="flex items-center gap-2"><span class="text-slate-500 font-semibold">Overall Status:</span>${renderStatusBadge(s.overallStatus || s.status)}</div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${[bio, chem].filter(Boolean).map((e) => {
            const isBio = e.examination_type === 'Bacteriological';
            const canComplete = Boolean(e.activeReport) && e.status !== 'Completed';
            return `<div class="border ${isBio ? 'border-teal-200 bg-tealphc-50/40' : 'border-amber-200 bg-chem-50/40'} rounded-xl p-4 text-xs space-y-2">
              <div class="flex items-center justify-between">${renderTypeBadge(e.examination_type)}${renderStatusBadge(e.status)}</div>
              <div class="font-mono font-bold text-slate-900">${escapeHtml(e.examination_id)}</div>
              <div>${e.activeReport ? `Report linked: <strong>${escapeHtml(e.activeReport.file_name)}</strong>` : '<span class="text-amber-700 font-semibold">Report upload pending</span>'}</div>
              <button type="button" class="complete-exam-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${canComplete ? 'bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}" data-exam-id="${escapeHtml(e.examination_id)}" ${canComplete ? '' : 'disabled'}>
                ${e.status === 'Completed' ? 'Completed' : 'Mark Examination Completed'}
              </button>
            </div>`;
          }).join('')}
        </div>`;

      summary.querySelectorAll('.complete-exam-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const eid = btn.getAttribute('data-exam-id');
          try {
            await apiFetch(`/examinations/${encodeURIComponent(eid)}/complete`, { method: 'POST' });
            await loadSamplesAndExams();
            await loadStep10Details();
            showToast(`${eid} marked Completed.`, 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

      const logs = data.activity || [];
      timeline.innerHTML = logs.length === 0
        ? '<p class="text-xs text-slate-500">No stage transitions logged yet.</p>'
        : logs.map((l) => `<div class="border border-slate-200 rounded-lg p-2.5 bg-white text-xs flex flex-wrap justify-between gap-2">
            <div><span class="font-bold text-tealphc-800">${escapeHtml(l.action)}</span> ${l.examination_id ? `<span class="font-mono text-[10px] text-slate-500">${escapeHtml(l.examination_id)}</span>` : ''}<div class="text-slate-700 mt-0.5">${escapeHtml(l.details)}</div></div>
            <div class="text-right text-slate-500 whitespace-nowrap"><div class="font-semibold text-slate-700">${escapeHtml(l.actor)}</div><div>${escapeHtml(formatDateTime(l.created_at))}</div></div>
          </div>`).join('');
    } catch (err) {
      summary.textContent = err.message;
    }
  }

  async function loadActivityHistory() {
    const tbody = $('historyTableBody');
    if (state.statusInfo && !state.statusInfo.database?.migrationApplied) {
      tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-slate-600">Execute migrations <strong>0003</strong> and <strong>0004</strong> in Supabase SQL Editor to record workflow history.</td></tr>';
      return;
    }
    try {
      const data = await apiFetch('/activity-log?limit=200');
      const logs = data.logs || [];
      if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">No activity recorded yet.</td></tr>';
        return;
      }
      tbody.innerHTML = logs.map((l) => `<tr class="hover:bg-slate-50">
        <td class="px-3 py-2 whitespace-nowrap text-slate-600">${escapeHtml(formatDateTime(l.created_at))}</td>
        <td class="px-3 py-2 font-mono"><div class="font-semibold">${escapeHtml(l.sample_id)}</div><div class="text-[10px] text-slate-500">${escapeHtml(l.examination_id || '')}</div></td>
        <td class="px-3 py-2">${renderTypeBadge(l.examination_type)}</td>
        <td class="px-3 py-2 font-bold text-tealphc-800">${escapeHtml(l.action)}</td>
        <td class="px-3 py-2">${escapeHtml(l.details)}</td>
        <td class="px-3 py-2 whitespace-nowrap">${escapeHtml(l.actor)}</td>
      </tr>`).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-amber-800">${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function openModal({ title, downloadUrl = '', copyText = '', printable = false, bodyEl }) {
    $('previewModalTitle').textContent = title;
    const dl = $('previewModalDownload');
    if (downloadUrl) { dl.href = downloadUrl; dl.classList.remove('hidden'); } else dl.classList.add('hidden');
    state.lastCopyText = copyText || '';
    $('previewModalCopy').classList.toggle('hidden', !copyText);
    const pr = $('previewModalPrint');
    if (pr) pr.classList.toggle('hidden', !printable);
    const body = $('previewModalBody');
    body.innerHTML = '';
    body.appendChild(bodyEl);
    $('previewModal').classList.add('open');
  }

  function closeModal() {
    $('previewModal').classList.remove('open');
    $('previewModalBody').innerHTML = '';
  }

  function openPrivateReportModal(driveFileId, fileName, mimeType) {
    const viewUrl = `${API_BASE}/reports/${encodeURIComponent(driveFileId)}/view`;
    const downloadUrl = `${API_BASE}/reports/${encodeURIComponent(driveFileId)}/download`;
    let node;
    if (String(mimeType || '').startsWith('image/')) {
      node = document.createElement('img');
      node.src = viewUrl;
      node.alt = fileName || 'Laboratory report';
      node.className = 'max-w-full max-h-[75vh] mx-auto rounded shadow bg-white';
    } else {
      node = document.createElement('iframe');
      node.src = viewUrl;
      node.title = fileName || 'Laboratory Report';
      node.className = 'w-full h-[75vh] bg-white rounded border border-slate-200';
    }
    openModal({ title: `Private Report: ${fileName || driveFileId}`, downloadUrl, bodyEl: node });
  }

  async function openTextDocModal(title, url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load ${title}`);
      const text = await res.text();
      const pre = document.createElement('pre');
      pre.className = 'bg-slate-900 text-slate-100 text-xs p-4 rounded-lg overflow-auto max-h-[72vh] whitespace-pre font-mono';
      pre.textContent = text;
      openModal({ title, downloadUrl: url, copyText: text, bodyEl: pre });
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function resolveExamId(sampleId, examType) {
    const match = state.examinations.find((e) => e.sample_id === sampleId && e.examination_type === examType);
    if (match) return match.examination_id;
    return `${sampleId}-${examType === 'Bacteriological' ? 'BIO' : 'CHEM'}`;
  }

  function bindEvents() {
    document.querySelectorAll('.main-tab-btn').forEach((btn) => btn.addEventListener('click', () => switchMainTab(btn.getAttribute('data-main-tab'))));
    document.querySelectorAll('[data-go-step]').forEach((btn) => btn.addEventListener('click', () => goToStep(Number(btn.getAttribute('data-go-step')))));
    $('actorNameInput').addEventListener('change', () => { try { localStorage.setItem('wsw_actor_name', getActor()); } catch {} });
    $('refreshAllBtn').addEventListener('click', async () => {
      await loadStatus();
      await loadSubcenters();
      await loadSamplesAndExams();
      if (state.activeMainTab === 'dashboard') await loadDashboard();
      if (state.activeMainTab === 'history') await loadActivityHistory();
      showToast('Data refreshed.', 'info');
    });
    $('clearSelectedSampleBtn').addEventListener('click', () => setActiveSample(''));
    $('viewSql0003Btn').addEventListener('click', () => openTextDocModal('0003_water_sample_workflow.sql', '/supabase/migrations/0003_water_sample_workflow.sql'));
    $('viewSql0004Btn').addEventListener('click', () => openTextDocModal('0004_dual_water_testing.sql', '/supabase/migrations/0004_dual_water_testing.sql'));
    $('viewSql0005Btn').addEventListener('click', () => openTextDocModal('0005_chemical_lab_results.sql', '/supabase/migrations/0005_chemical_lab_results.sql'));
    $('viewGasCodeBtn').addEventListener('click', () => openTextDocModal('water-sample-workflow-apps-script.gs', '/docs/water-sample-workflow-apps-script.gs'));
    $('previewModalClose').addEventListener('click', closeModal);
    $('previewModal').addEventListener('click', (e) => { if (e.target === $('previewModal')) closeModal(); });
    $('previewModalCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(state.lastCopyText); showToast('Copied to clipboard.', 'success'); }
      catch { showToast('Copy failed. Please copy manually.', 'warning'); }
    });
    const printModalBtn = $('previewModalPrint');
    if (printModalBtn) {
      printModalBtn.addEventListener('click', () => {
        const frame = $('previewModalBody')?.querySelector('iframe');
        if (frame && frame.contentWindow) {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        }
      });
    }

    // Step 1 & 2 (Multi-select subcenters & villages)
    $('step1SelectAllBtn').addEventListener('click', async () => {
      state.selectedSubcenterIds = new Set(state.subcenters.map((sc) => sc.id));
      renderStep1Subcenters();
      await loadWaterSourcesForSelected();
    });
    $('step1ClearAllBtn').addEventListener('click', async () => {
      state.selectedSubcenterIds.clear();
      renderStep1Subcenters();
      await loadWaterSourcesForSelected();
    });
    $('step1NextBtn').addEventListener('click', () => state.selectedSubcenterIds.size > 0 ? goToStep(2) : showToast('Select at least one subcenter first.', 'warning'));
    $('step2VillageSelectAllBtn').addEventListener('click', () => {
      state.selectedVillages = new Set(state.availableVillages.map((v) => v.name));
      renderStep2Villages();
      renderWaterSourcesTable();
    });
    $('step2VillageClearAllBtn').addEventListener('click', () => {
      state.selectedVillages.clear();
      state.selectedSourceIds.clear();
      renderStep2Villages();
      renderWaterSourcesTable();
    });
    $('step2HeaderCheckbox').addEventListener('change', (e) => {
      const filtered = getFilteredWaterSources();
      if (e.target.checked) filtered.forEach((s) => state.selectedSourceIds.add(s.id));
      else filtered.forEach((s) => state.selectedSourceIds.delete(s.id));
      renderWaterSourcesTable();
    });
    $('step2SourceSearch').addEventListener('input', renderWaterSourcesTable);
    $('step2SelectAllBtn').addEventListener('click', () => {
      getFilteredWaterSources().forEach((s) => state.selectedSourceIds.add(s.id));
      renderWaterSourcesTable();
    });
    $('step2ClearAllBtn').addEventListener('click', () => {
      state.selectedSourceIds.clear();
      renderWaterSourcesTable();
    });
    $('step2NextBtn').addEventListener('click', () => state.selectedSourceIds.size > 0 ? goToStep(3) : showToast('Select at least one water source.', 'warning'));

    // Step 3: Dual Register
    $('step3RegisterBtn').addEventListener('click', async () => {
      const selectedSubs = getSelectedSubcenters();
      if (selectedSubs.length === 0) return showToast('Select at least one subcenter first.', 'warning');
      const selectedSources = state.waterSources.filter((s) => state.selectedSourceIds.has(s.id));
      if (selectedSources.length === 0) return showToast('Select at least one water source.', 'warning');
      const box = $('step3ResultBox');
      try {
        const firstSub = selectedSubs[0];
        const res = await apiFetch('/samples/register', {
          method: 'POST',
          body: JSON.stringify({
            subcenterId: firstSub.id,
            subcenterName: firstSub.name,
            examinationType: 'Chemical',
            collectionDate: $('step3CollectionDate').value,
            remarks: $('step3Remarks').value,
            sources: selectedSources.map((s) => ({
              subcenterId: s._subcenterId || firstSub.id,
              subcenterName: s._subcenterName || firstSub.name,
              waterSourceId: s.id,
              waterSourceCode: s.sourceCode,
              waterSourceName: s.sourceName,
              waterSourceType: s.sourceType,
              village: s.village
            }))
          })
        });
        box.className = 'border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-lg p-3 text-xs';
        box.textContent = res.message;
        box.classList.remove('hidden');
        await loadSamplesAndExams();
        if (res.registered?.[0]) setActiveSample(res.registered[0].sample_id);
        state.selectedSourceIds.clear();
        showToast(res.message, 'success');
      } catch (err) {
        box.className = 'border border-amber-200 bg-amber-50 text-amber-900 rounded-lg p-3 text-xs';
        box.textContent = err.message;
        box.classList.remove('hidden');
        showToast(err.message, 'error');
      }
    });

    // Step 4: Separate Forms
    $('step4PreviewBtn').addEventListener('click', async () => {
      const sampleId = $('step4SampleSelect').value;
      const examType = $('step4ExamType').value;
      if (!sampleId) return showToast('Select a registered sample.', 'warning');
      const examId = resolveExamId(sampleId, examType);
      const labName = $('step4LabName').value.trim();
      $('step4FormFrame').src = `${API_BASE}/examinations/${encodeURIComponent(examId)}/lab-form?labName=${encodeURIComponent(labName)}&preparedBy=${encodeURIComponent(getActor())}`;
      try {
        await apiFetch(`/examinations/${encodeURIComponent(examId)}/form-generated`, { method: 'POST', body: JSON.stringify({ labName }) });
        await loadSamplesAndExams();
        showToast(`${examType} form generated (${examId}).`, 'success');
      } catch (err) { showToast(err.message, 'warning'); }
    });
    $('step4PrintBtn').addEventListener('click', () => {
      const win = $('step4FormFrame').contentWindow;
      if (win && $('step4FormFrame').src) { win.focus(); win.print(); } else showToast('Click "Preview & Log" first.', 'warning');
    });
    $('step4DownloadBtn').addEventListener('click', () => {
      const sampleId = $('step4SampleSelect').value;
      if (!sampleId) return showToast('Select a registered sample.', 'warning');
      const examId = resolveExamId(sampleId, $('step4ExamType').value);
      const a = document.createElement('a');
      a.href = `${API_BASE}/examinations/${encodeURIComponent(examId)}/lab-form?download=1&labName=${encodeURIComponent($('step4LabName').value.trim())}`;
      a.download = `request_${examId}.html`;
      document.body.appendChild(a); a.click(); a.remove();
    });

    // Step 5: Separate Stickers
    $('step5PreviewBtn').addEventListener('click', async () => {
      const sampleId = $('step5SampleSelect').value;
      if (!sampleId) return showToast('Select a registered sample.', 'warning');
      const mode = $('step5StickerMode').value;
      const query = mode === 'ALL' ? `sampleId=${encodeURIComponent(sampleId)}` : `sampleId=${encodeURIComponent(sampleId)}&type=${encodeURIComponent(mode)}`;
      $('step5StickerFrame').src = `${API_BASE}/examinations/stickers?${query}`;
      const targets = state.examinations.filter((e) => e.sample_id === sampleId && (mode === 'ALL' || e.examination_type === mode));
      try {
        await Promise.all(targets.map((e) => apiFetch(`/examinations/${encodeURIComponent(e.examination_id)}/sticker-printed`, { method: 'POST' })));
        await loadSamplesAndExams();
        showToast(`Stickers generated (${targets.map((t) => t.examination_id).join(', ')}).`, 'success');
      } catch (err) { showToast(err.message, 'warning'); }
    });
    $('step5PrintBtn').addEventListener('click', () => {
      const win = $('step5StickerFrame').contentWindow;
      if (win && $('step5StickerFrame').src) { win.focus(); win.print(); } else showToast('Click "Generate & Log Stickers" first.', 'warning');
    });

    // Step 6: Independent Dispatch
    $('step6DispatchBtn').addEventListener('click', async () => {
      const examId = $('step6ExamSelect').value;
      if (!examId) return showToast('Select an Examination ID.', 'warning');
      try {
        await apiFetch(`/examinations/${encodeURIComponent(examId)}/dispatch`, {
          method: 'POST',
          body: JSON.stringify({ dispatchDate: $('step6DispatchDate').value, labName: $('step6LabName').value.trim(), remarks: $('step6Remarks').value.trim() })
        });
        await loadSamplesAndExams();
        showToast(`${examId} marked Sent to Laboratory.`, 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
    $('step6MarkReceivedBtn').addEventListener('click', async () => {
      const examId = $('step6ExamSelect').value;
      if (!examId) return showToast('Select an Examination ID.', 'warning');
      try {
        await apiFetch(`/examinations/${encodeURIComponent(examId)}/mark-report-received`, { method: 'POST' });
        await loadSamplesAndExams();
        showToast(`${examId} marked Report Received.`, 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });

    // Step 7: Separate Upload
    $('step7ExamSelect').addEventListener('change', updateStep7FolderHint);
    $('step7ReplaceCheckbox').addEventListener('change', () => $('step7ReplaceReason').classList.toggle('hidden', !$('step7ReplaceCheckbox').checked));
    $('step7UploadBtn').addEventListener('click', async () => {
      const examinationId = $('step7ExamSelect').value;
      const file = $('step7FileInput').files?.[0];
      const feedback = $('step7UploadFeedback');
      if (!examinationId) return showToast('Select an Examination ID (-BIO or -CHEM).', 'warning');
      if (!file) return showToast('Choose a PDF, JPG, JPEG, or PNG report file.', 'warning');
      if (file.size > 15 * 1024 * 1024) return showToast('File exceeds 15 MB limit.', 'error');
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) return showToast('Allowed formats: PDF, JPG, JPEG, PNG.', 'error');

      const btn = $('step7UploadBtn');
      btn.disabled = true; btn.textContent = 'Uploading...';
      try {
        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read file.'));
          reader.readAsDataURL(file);
        });
        const res = await apiFetch('/reports/upload', {
          method: 'POST',
          body: JSON.stringify({
            examinationId,
            fileName: file.name,
            mimeType: file.type,
            fileData: base64Data,
            replaceExisting: $('step7ReplaceCheckbox').checked,
            replacementReason: $('step7ReplaceReason').value.trim()
          })
        });
        feedback.className = 'border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-lg p-3 text-xs';
        feedback.textContent = `${res.message} Folder: ${res.report?.folder_path || '—'} | Drive ID: ${res.report?.drive_file_id || '—'}`;
        feedback.classList.remove('hidden');
        $('step7FileInput').value = '';
        await loadSamplesAndExams();
        showToast(res.message, 'success');
      } catch (err) {
        feedback.className = 'border border-red-200 bg-red-50 text-red-900 rounded-lg p-3 text-xs';
        feedback.textContent = err.message;
        feedback.classList.remove('hidden');
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false; btn.textContent = 'Upload Private Report';
      }
    });

    $('step8SampleSelect').addEventListener('change', () => { setActiveSample($('step8SampleSelect').value); renderDualMetadataCards(); });
    $('step9TypeFilter').addEventListener('change', renderReportsTable);
    $('step10SampleSelect').addEventListener('change', () => { setActiveSample($('step10SampleSelect').value); loadStep10Details(); });
    $('dashApplyBtn').addEventListener('click', loadDashboard);
    $('dashResetBtn').addEventListener('click', () => {
      $('dashSubcenterFilter').value = '';
      $('dashFromDate').value = '';
      $('dashToDate').value = '';
      $('dashStatusFilter').value = '';
      $('dashSearch').value = '';
      loadDashboard();
    });
    $('refreshHistoryBtn').addEventListener('click', loadActivityHistory);
    bindChemicalReportEvents();
  }

  let chemParams = [];
  let chemEvalTimer = null;

  async function initChemicalParamsTable() {
    try {
      const res = await apiFetch('/chemical-parameters');
      chemParams = res.parameters || [];
    } catch {
      chemParams = [];
    }
    const tbody = $('chemParamsBody');
    if (!tbody) return;
    tbody.innerHTML = chemParams.map((p) => {
      const inputHtml = p.type === 'number'
        ? `<input type="number" step="${escapeHtml(p.step || 'any')}" min="0" ${p.max ? `max="${p.max}"` : ''} data-chem-key="${escapeHtml(p.key)}" class="chem-input w-full text-xs border border-slate-300 rounded px-2 py-1.5 font-mono" placeholder="${escapeHtml(p.unit || '')}">`
        : `<input type="text" data-chem-key="${escapeHtml(p.key)}" ${p.defaultOptions ? `list="chemList_${escapeHtml(p.key)}"` : ''} class="chem-input w-full text-xs border border-slate-300 rounded px-2 py-1.5" placeholder="${p.key === 'otherTests' ? 'Optional' : 'Enter value'}">${
            p.defaultOptions ? `<datalist id="chemList_${escapeHtml(p.key)}">${p.defaultOptions.map((o) => `<option value="${escapeHtml(o)}"></option>`).join('')}</datalist>` : ''
          }`;
      return `<tr class="hover:bg-slate-50">
        <td class="px-3 py-2 text-center font-semibold text-slate-600">${p.srNo}.</td>
        <td class="px-3 py-2 font-medium text-slate-900">${escapeHtml(p.label)} ${p.unit ? `<span class="text-[10px] text-slate-500">(${escapeHtml(p.unit)})</span>` : ''}</td>
        <td class="px-3 py-2">${inputHtml}</td>
        <td class="px-3 py-2 text-center text-slate-600">${escapeHtml(p.desirableLabel)}</td>
        <td class="px-3 py-2 text-center text-slate-600">${escapeHtml(p.permissibleLabel)}</td>
        <td class="px-3 py-2 text-center"><span id="chemStatus_${escapeHtml(p.key)}" class="inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold bg-slate-100 text-slate-500 border-slate-200">—</span></td>
      </tr>`;
    }).join('');
    tbody.querySelectorAll('.chem-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        clearTimeout(chemEvalTimer);
        chemEvalTimer = setTimeout(evaluateChemicalFormLive, 180);
      });
    });
  }

  function readChemicalFormPayload() {
    const payload = {
      sampleLabel: $('chemSampleLabel').value.trim(),
      labName: $('chemLabName').value.trim(),
      labPhone: $('chemLabPhone').value.trim(),
      labRefNo: $('chemLabRefNo').value.trim(),
      reportDate: $('chemReportDate').value,
      dateOfReceipt: $('chemDateReceipt').value,
      dateOfExamination: $('chemDateExam').value.trim(),
      forwardedTo: $('chemForwardedTo').value.trim(),
      feeRs: $('chemFeeRs').value.trim(),
      remarksText: $('chemRemarksText').value.trim()
    };
    const cat = $('chemRemarkCategory').value;
    if (cat === 'A' || cat === 'B' || cat === 'C') payload.remarkCategory = cat;
    document.querySelectorAll('.chem-input').forEach((inp) => {
      payload[inp.getAttribute('data-chem-key')] = inp.value;
    });
    return payload;
  }

  function applyChemBadge(el, statusObj) {
    if (!el || !statusObj) return;
    const styles = {
      within_desirable: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      above_desirable: 'bg-amber-50 text-amber-800 border-amber-200',
      exceeds_permissible: 'bg-red-50 text-red-800 border-red-200',
      not_provided: 'bg-slate-100 text-slate-500 border-slate-200'
    };
    el.className = `inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${styles[statusObj.status] || styles.not_provided}`;
    el.textContent = statusObj.status === 'not_provided' ? '—' : statusObj.label;
  }

  async function evaluateChemicalFormLive(forceOverwriteRemarks = false) {
    const payload = readChemicalFormPayload();
    if ($('chemRemarkCategory').value === 'AUTO') delete payload.remarkCategory;
    try {
      const res = await apiFetch('/chemical-report/preview-evaluation', {
        method: 'POST',
        body: JSON.stringify({ report: payload, includeHtml: false })
      });
      const evals = res.evaluation?.evaluations || {};
      Object.keys(evals).forEach((k) => applyChemBadge($(`chemStatus_${k}`), evals[k]));
      const sum = $('chemResultSummary');
      const color = res.remarkCategory === 'C'
        ? 'bg-red-50 text-red-800 border-red-300'
        : res.remarkCategory === 'B'
          ? 'bg-amber-50 text-chem-800 border-amber-300'
          : 'bg-emerald-50 text-emerald-800 border-emerald-300';
      sum.className = `inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-bold ${res.chemicalResult === 'Pending' ? 'bg-white text-slate-700 border-slate-300' : color}`;
      sum.textContent = res.chemicalResult === 'Pending'
        ? 'Pending'
        : `Category ${res.remarkCategory} • ${res.chemicalResult}`;
      if (forceOverwriteRemarks || !$('chemRemarksText').dataset.userEdited) {
        $('chemRemarksText').value = res.remarksText || '';
      }
    } catch {
      // Quiet fallback if offline
    }
  }

  function bindChemicalReportEvents() {
    $('chemRemarkCategory').addEventListener('change', () => evaluateChemicalFormLive(true));
    $('chemRemarksText').addEventListener('input', () => { $('chemRemarksText').dataset.userEdited = '1'; });

    $('chemLoadSampleBtn').addEventListener('click', () => {
      // Exact values from attached DPHL Latur scanned sample (Jamphal Z.P. School Borewell)
      $('chemSampleLabel').value = 'जामफळ — Z.P. शाळा Borewell';
      $('chemLabName').value = 'District Public Health Laboratory, Latur';
      $('chemLabPhone').value = '220905';
      $('chemLabRefNo').value = 'DPHL/WG/68/3289/2026';
      $('chemReportDate').value = '2026-10-28';
      $('chemDateReceipt').value = '2026-10-21';
      $('chemDateExam').value = '21/10/2026 onwards';
      $('chemRemarkCategory').value = 'AUTO';
      delete $('chemRemarksText').dataset.userEdited;
      const sampleVals = {
        physicalAppearance: 'Clear',
        odour: 'Agreeable',
        turbidity: '1.10',
        ph: '7.6',
        chlorides: '419.86',
        nitrates: '17.08',
        totalHardness: '524',
        alkalinity: '284',
        tds: '980',
        iron: '0.126',
        fluoride: '0.342',
        otherTests: ''
      };
      document.querySelectorAll('.chem-input').forEach((inp) => {
        const k = inp.getAttribute('data-chem-key');
        inp.value = sampleVals[k] != null ? sampleVals[k] : '';
      });
      evaluateChemicalFormLive(true);
      showToast('Loaded attached DPHL Latur sample values into form (not saved yet).', 'info');
    });

    $('chemClearBtn').addEventListener('click', () => {
      document.querySelectorAll('.chem-input').forEach((inp) => { inp.value = ''; });
      $('chemSampleLabel').value = '';
      $('chemLabRefNo').value = '';
      $('chemFeeRs').value = '';
      $('chemRemarksText').value = '';
      $('chemRemarkCategory').value = 'AUTO';
      delete $('chemRemarksText').dataset.userEdited;
      evaluateChemicalFormLive(true);
    });

    $('chemPreviewPrintBtn').addEventListener('click', async () => {
      const payload = readChemicalFormPayload();
      const examId = $('chemExamSelect').value;
      const exam = state.examinations.find((e) => e.examination_id === examId) || { examination_id: examId || 'PREVIEW-CHEM', examination_type: 'Chemical' };
      const sample = state.samples.find((s) => s.sample_id === exam.sample_id) || { sample_id: exam.sample_id || 'PREVIEW', collection_date: $('chemDateReceipt').value || todayIso(), village: payload.sampleLabel };
      try {
        const res = await apiFetch('/chemical-report/preview-evaluation', {
          method: 'POST',
          body: JSON.stringify({ report: payload, sample, examination: exam, includeHtml: true })
        });
        const iframe = document.createElement('iframe');
        iframe.title = 'DPHL Latur Chemical Report Preview';
        iframe.className = 'w-full h-[75vh] bg-white rounded border border-slate-200';
        iframe.srcdoc = res.html || '';
        openModal({ title: `DPHL Latur Chemical Report — ${exam.examination_id}`, printable: true, bodyEl: iframe });
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    $('chemSaveBtn').addEventListener('click', async () => {
      const examId = $('chemExamSelect').value;
      const fb = $('chemFeedbackBox');
      if (!examId) {
        showToast('Register a water sample first (or run migrations 0003–0005) to save against a -CHEM Examination ID.', 'warning');
        return;
      }
      try {
        const res = await apiFetch(`/examinations/${encodeURIComponent(examId)}/chemical-report`, {
          method: 'POST',
          body: JSON.stringify(readChemicalFormPayload())
        });
        fb.className = 'border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-lg p-3 text-xs';
        fb.textContent = res.message;
        fb.classList.remove('hidden');
        await loadSamplesAndExams();
        showToast(res.message, 'success');
      } catch (err) {
        fb.className = 'border border-amber-200 bg-amber-50 text-amber-900 rounded-lg p-3 text-xs';
        fb.textContent = err.message;
        fb.classList.remove('hidden');
        showToast(err.message, 'error');
      }
    });

    // Government-format Chemical Register controls
    if ($('regApplyBtn')) $('regApplyBtn').addEventListener('click', loadChemicalRegister);
    if ($('regRefreshBtn')) $('regRefreshBtn').addEventListener('click', loadChemicalRegister);
    if ($('regResetBtn')) {
      $('regResetBtn').addEventListener('click', () => {
        if ($('regSubcenterFilter')) $('regSubcenterFilter').value = '';
        if ($('regFromDate')) $('regFromDate').value = '';
        if ($('regToDate')) $('regToDate').value = '';
        if ($('regCategoryFilter')) $('regCategoryFilter').value = '';
        if ($('regSearch')) $('regSearch').value = '';
        loadChemicalRegister();
      });
    }
    if ($('regPrintBtn')) {
      $('regPrintBtn').addEventListener('click', () => {
        const qs = getChemicalRegisterQueryString();
        const url = `${API_BASE}/chemical-register/print${qs ? `?${qs}` : ''}`;
        const frame = document.createElement('iframe');
        frame.src = url;
        frame.title = 'रासायनिक पाणी नमुना नोंदवही (A4 Landscape Print)';
        frame.className = 'w-full h-[76vh] bg-white rounded border border-slate-200';
        openModal({
          title: 'शासकीय रासायनिक नोंदवही — प्रिंट / PDF (A4 Landscape)',
          printable: true,
          downloadUrl: `${API_BASE}/chemical-register.xlsx${qs ? `?${qs}` : ''}`,
          bodyEl: frame
        });
      });
    }
  }

  function getChemicalRegisterQueryString() {
    const params = new URLSearchParams();
    if ($('regSubcenterFilter')?.value) params.set('subcenter', $('regSubcenterFilter').value);
    if ($('regFromDate')?.value) params.set('fromDate', $('regFromDate').value);
    if ($('regToDate')?.value) params.set('toDate', $('regToDate').value);
    if ($('regCategoryFilter')?.value) params.set('category', $('regCategoryFilter').value);
    if ($('regSearch')?.value?.trim()) params.set('search', $('regSearch').value.trim());
    return params.toString();
  }

  async function loadChemicalRegister() {
    const container = $('regBatchesContainer');
    if (!container) return;
    const qs = getChemicalRegisterQueryString();
    const excelBtn = $('regDownloadExcelBtn');
    if (excelBtn) excelBtn.href = `${API_BASE}/chemical-register.xlsx${qs ? `?${qs}` : ''}`;

    if (state.statusInfo && !state.statusInfo.database?.migrationApplied) {
      container.innerHTML = '<div class="border border-amber-200 bg-amber-50 rounded-xl p-6 text-center text-xs text-amber-900">Supabase migrations (0003–0005) लागू केल्यानंतर शासकीय रासायनिक नोंदवही येथे दिसेल.</div>';
      return;
    }

    container.innerHTML = '<div class="text-xs text-slate-500 text-center py-6">नोंदवही लोड होत आहे...</div>';
    try {
      const data = await apiFetch(`/chemical-register${qs ? `?${qs}` : ''}`);
      const s = data.summary || {};
      if ($('regSumTotal')) $('regSumTotal').textContent = s.totalSamples ?? 0;
      if ($('regSumBatches')) $('regSumBatches').textContent = s.batchCount ?? 0;
      if ($('regSumUploaded')) $('regSumUploaded').textContent = s.reportsUploaded ?? 0;
      if ($('regSumPending')) $('regSumPending').textContent = s.pendingReports ?? 0;
      if ($('regSumCatA')) $('regSumCatA').textContent = s.categoryA ?? 0;
      if ($('regSumCatB')) $('regSumCatB').textContent = s.categoryB ?? 0;
      if ($('regSumCatC')) $('regSumCatC').textContent = s.categoryC ?? 0;

      const batches = data.batches || [];
      if (batches.length === 0) {
        container.innerHTML = '<div class="border border-dashed border-slate-300 rounded-xl p-8 text-center text-xs text-slate-500">निवडलेल्या फिल्टरनुसार कोणतीही रासायनिक नमुना नोंद उपलब्ध नाही.</div>';
        return;
      }

      container.innerHTML = batches.map((b) => {
        const rowsHtml = b.rows.map((r) => {
          const paramsArr = [];
          if (r.ph !== '') paramsArr.push(`pH: ${r.ph}`);
          if (r.turbidity !== '') paramsArr.push(`Turb: ${r.turbidity}`);
          if (r.tds !== '') paramsArr.push(`TDS: ${r.tds}`);
          if (r.totalHardness !== '') paramsArr.push(`TH: ${r.totalHardness}`);
          if (r.alkalinity !== '') paramsArr.push(`Alk: ${r.alkalinity}`);
          if (r.chlorides !== '') paramsArr.push(`Cl: ${r.chlorides}`);
          if (r.nitrates !== '') paramsArr.push(`NO3: ${r.nitrates}`);
          if (r.iron !== '') paramsArr.push(`Fe: ${r.iron}`);
          if (r.fluoride !== '') paramsArr.push(`F: ${r.fluoride}`);
          const catBadge = r.remarkCategory === 'A'
            ? '<span class="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px]">श्रेणी A — योग्य</span>'
            : r.remarkCategory === 'B'
              ? '<span class="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px]">श्रेणी B — मर्यादेबाहेर</span>'
              : r.remarkCategory === 'C'
                ? '<span class="inline-block px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-200 font-bold text-[10px]">श्रेणी C — अपिण्यायोग्य</span>'
                : '<span class="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-semibold text-[10px]">प्रलंबित</span>';
          const repCell = r.hasReportFile
            ? `<div class="space-y-1">
                 <button type="button" class="reg-view-rep-btn text-[11px] font-bold text-tealphc-700 hover:underline cursor-pointer" data-file-id="${escapeHtml(r.reportDriveFileId)}" data-file-name="${escapeHtml(r.reportFileName)}" data-mime="${escapeHtml(r.reportMimeType)}">👁 अहवाल पहा</button>
                 <div><a href="${escapeHtml(r.reportDownloadPath)}" class="text-[10px] font-semibold text-sky-700 hover:underline">↓ Download</a></div>
               </div>`
            : `<span class="text-[10px] text-slate-500">${escapeHtml(r.status || 'Pending')}</span>`;
          return `<tr class="hover:bg-amber-50/40">
            <td class="px-2.5 py-2 text-center font-semibold text-slate-700">${r.srNo}</td>
            <td class="px-2.5 py-2 font-mono text-[11px] whitespace-nowrap"><div class="font-bold text-slate-900">${escapeHtml(r.sampleId)}</div><div class="text-[10px] text-chem-800">${escapeHtml(r.examinationId)}</div></td>
            <td class="px-2.5 py-2"><div class="font-semibold text-slate-900">${escapeHtml(r.village)}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.subcenterName)}</div></td>
            <td class="px-2.5 py-2 min-w-[160px]"><div class="font-medium text-slate-900">${escapeHtml(r.waterSourceName)}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.waterSourceType || '—')}</div></td>
            <td class="px-2.5 py-2 text-center whitespace-nowrap">${escapeHtml(r.collectionDate || '—')}</td>
            <td class="px-2.5 py-2 text-center whitespace-nowrap"><div>${escapeHtml(r.dispatchDate || '—')}</div><div class="text-[10px] text-slate-500 max-w-[140px] truncate" title="${escapeHtml(r.labName)}">${escapeHtml(r.labName)}</div></td>
            <td class="px-2.5 py-2 text-center whitespace-nowrap"><div class="font-mono text-[10px]">${escapeHtml(r.labRefNo || '—')}</div><div class="text-[10px] text-slate-500">${escapeHtml(r.reportDate || '')}</div></td>
            <td class="px-2.5 py-2 text-[10px] text-slate-700 max-w-[200px]">${paramsArr.length ? escapeHtml(paramsArr.join(' | ')) : '—'}</td>
            <td class="px-2.5 py-2 text-center">${catBadge}</td>
            <td class="px-2.5 py-2 text-center whitespace-nowrap">${repCell}</td>
          </tr>`;
        }).join('');

        return `<div class="border border-amber-300 rounded-xl overflow-hidden">
          <div class="bg-amber-100/80 border-b border-amber-300 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <div><strong>बॅच क्र.:</strong> <span class="font-mono">${escapeHtml(b.batchCode)}</span> &nbsp;|&nbsp; <strong>पाठवणी दि.:</strong> ${escapeHtml(b.batchDateDisplay)} &nbsp;|&nbsp; <strong>प्रयोगशाळा:</strong> ${escapeHtml(b.labName)}</div>
            <div class="font-bold">एकूण: ${b.sampleCount} • अपलोड: ${b.uploadedCount} • A:${b.catACount} B:${b.catBCount} C:${b.catCCount}</div>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead class="bg-slate-100 border-b border-slate-200 text-slate-700">
                <tr>
                  <th class="px-2.5 py-2 font-bold text-center">अ.क्र.</th>
                  <th class="px-2.5 py-2 font-bold">नमुना / -CHEM</th>
                  <th class="px-2.5 py-2 font-bold">गाव / उपकेंद्र</th>
                  <th class="px-2.5 py-2 font-bold">जलस्त्रोत व प्रकार</th>
                  <th class="px-2.5 py-2 font-bold text-center">संकलन दि.</th>
                  <th class="px-2.5 py-2 font-bold text-center">पाठवणी दि. व लॅब</th>
                  <th class="px-2.5 py-2 font-bold text-center">अहवाल क्र. / दि.</th>
                  <th class="px-2.5 py-2 font-bold">BIS 10500 घटक</th>
                  <th class="px-2.5 py-2 font-bold text-center">निष्कर्ष / श्रेणी</th>
                  <th class="px-2.5 py-2 font-bold text-center">अहवाल लिंक</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">${rowsHtml}</tbody>
            </table>
          </div>
        </div>`;
      }).join('');

      container.querySelectorAll('.reg-view-rep-btn').forEach((btn) => {
        btn.addEventListener('click', () => openPrivateReportModal(btn.getAttribute('data-file-id'), btn.getAttribute('data-file-name'), btn.getAttribute('data-mime')));
      });
    } catch (err) {
      container.innerHTML = `<div class="border border-amber-200 bg-amber-50 rounded-xl p-6 text-center text-xs text-amber-900">${escapeHtml(err.message)}</div>`;
    }
  }

  async function init() {
    try { const saved = localStorage.getItem('wsw_actor_name'); if (saved) $('actorNameInput').value = saved; } catch {}
    $('step3CollectionDate').value = todayIso();
    $('step6DispatchDate').value = todayIso();
    renderStepper();
    bindEvents();
    const rawTab = new URLSearchParams(window.location.search).get('tab');
    const requestedTab = (rawTab && ['workflow', 'chemical', 'register', 'dashboard', 'history'].includes(rawTab)) ? rawTab : 'workflow';
    if (requestedTab !== 'workflow') {
      switchMainTab(requestedTab, { skipLoad: true });
    }
    await initChemicalParamsTable();
    await loadStatus();
    await loadSubcenters();
    await loadSamplesAndExams();
    if (requestedTab === 'workflow') {
      goToStep(1);
    } else if (requestedTab === 'chemical') {
      syncChemicalExamSelect();
    } else if (requestedTab === 'register') {
      loadChemicalRegister();
    } else if (requestedTab === 'dashboard') {
      loadDashboard();
    } else if (requestedTab === 'history') {
      loadActivityHistory();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
