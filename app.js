(function () {
  'use strict';

  const { STORAGE_KEY, MEAL_SLOTS, STATUS_TYPES, QUICK_MEMOS, ACTIVITY_LEVELS, DEFAULT_PROFILE } = window.MEAL_APP_CONSTANTS;

  // --- ユーティリティ ---
  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateLocal(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateLocal(ymd) {
    const [y, m, d] = ymd.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(ymd, delta) {
    const dt = parseDateLocal(ymd);
    dt.setDate(dt.getDate() + delta);
    return formatDateLocal(dt);
  }

  function getTodayYmd() {
    return formatDateLocal(new Date());
  }

  function formatDisplayDate(ymd) {
    const dt = parseDateLocal(ymd);
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const w = weekdays[dt.getDay()];
    return `${y}/${m}/${d} (${w})`;
  }

  function getRelativeDayLabel(ymd) {
    const today = getTodayYmd();
    if (ymd === today) return '今日';
    if (ymd === addDays(today, -1)) return '昨日';
    if (ymd === addDays(today, 1)) return '明日';
    return '記録日';
  }

  function round1(num) {
    return Math.round((Number(num) || 0) * 10) / 10;
  }

  function formatNum(num) {
    const n = round1(num);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function formatSigned(num, unit = '') {
    const n = round1(num);
    const sign = n > 0 ? '+' : '';
    const str = Number.isInteger(n) ? String(n) : n.toFixed(1);
    return `${sign}${str}${unit}`;
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  // --- 状態管理 ---
  let state = loadState();
  let activeTab = 'record';
  let selectedDate = getTodayYmd();
  let reviewDate = getTodayYmd();
  let reviewRange = 7; // 7 | 30
  let reviewFilter = 'all'; // 'all' | 'attention'
  let editingItemContext = null; // { date, itemId }
  let editingPatternDraft = null; // { mode: 'create' | 'edit', pattern }
  let profileDraftSex = 'male';
  let activeShopId = 'joyfull';
  let joyfullTargetSlot = 'lunch';
  let joyfullCategory = 'all';
  let joyfullSearchQuery = '';
  let joyfullServings = 1;
  let editingCustomFoodId = null;
  let confirmResolver = null;
  let toastTimer = null;
  let noteSaveTimer = null;

  function createInitialState() {
    return {
      version: 1,
      patterns: cloneDeep(window.DEFAULT_PATTERNS),
      lastUsedPatternId: window.DEFAULT_PATTERNS[0].id,
      profile: cloneDeep(DEFAULT_PROFILE),
      joyfullRecentIds: [],
      customFoods: [],
      logs: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = createInitialState();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.patterns) || typeof parsed.logs !== 'object') {
        throw new Error('Invalid saved state');
      }
      if (parsed.patterns.length === 0) {
        parsed.patterns = cloneDeep(window.DEFAULT_PATTERNS);
      }
      if (!parsed.lastUsedPatternId || !parsed.patterns.some(p => p.id === parsed.lastUsedPatternId)) {
        parsed.lastUsedPatternId = parsed.patterns[0].id;
      }
      parsed.profile = { ...cloneDeep(DEFAULT_PROFILE), ...(parsed.profile || {}) };
      parsed.joyfullRecentIds = Array.isArray(parsed.joyfullRecentIds) ? parsed.joyfullRecentIds : [];
      parsed.customFoods = Array.isArray(parsed.customFoods) ? parsed.customFoods : [];
      return parsed;
    } catch (e) {
      const init = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('保存に失敗しました（ブラウザ容量を確認してください）');
    }
  }

  function showToast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  function askConfirm(title, message, okLabel = 'OK', isDanger = false) {
    const backdrop = document.getElementById('confirm-modal-backdrop');
    const titleEl = document.getElementById('confirm-title');
    const msgEl = document.getElementById('confirm-message');
    const okBtn = document.getElementById('confirm-ok-btn');

    titleEl.textContent = title;
    msgEl.textContent = message;
    okBtn.textContent = okLabel;
    okBtn.className = isDanger ? 'danger-outline-btn' : 'primary-btn';
    backdrop.hidden = false;

    return new Promise(resolve => {
      confirmResolver = resolve;
    });
  }

  function closeConfirm(result) {
    document.getElementById('confirm-modal-backdrop').hidden = true;
    if (confirmResolver) {
      const res = confirmResolver;
      confirmResolver = null;
      res(result);
    }
  }

  // --- 計算ヘルパー ---
  function getPatternTotals(pattern) {
    const items = pattern?.items || [];
    return items.reduce(
      (acc, item) => {
        acc.kcal += Number(item.kcal) || 0;
        acc.p += Number(item.p) || 0;
        acc.f += Number(item.f) || 0;
        acc.c += Number(item.c) || 0;
        return acc;
      },
      { kcal: 0, p: 0, f: 0, c: 0 }
    );
  }

  function getPatternById(id) {
    return state.patterns.find(p => p.id === id) || null;
  }

  function getOrCreateDayLog(ymd) {
    if (!state.logs[ymd]) {
      const defaultPattern = getPatternById(state.lastUsedPatternId) || state.patterns[0];
      state.logs[ymd] = {
        date: ymd,
        patternId: defaultPattern.id,
        patternSnapshot: cloneDeep(defaultPattern),
        entries: {},
        dailyNote: '',
        updatedAt: new Date().toISOString()
      };
    }
    return state.logs[ymd];
  }

  function resolvePatternForLog(log) {
    if (!log) return state.patterns[0];
    const live = getPatternById(log.patternId);
    if (live) {
      return live;
    }
    if (log.patternSnapshot) {
      return log.patternSnapshot;
    }
    return state.patterns[0];
  }

  function getEntry(log, itemId) {
    const raw = log?.entries?.[itemId];
    if (!raw) {
      return { status: 'pending', ratio: 1, memo: '' };
    }
    return {
      status: raw.status || 'pending',
      ratio: typeof raw.ratio === 'number' ? raw.ratio : (raw.status === 'done' ? 1 : 0),
      memo: raw.memo || ''
    };
  }

  function getCombinedItemsForLog(log) {
    const pattern = resolvePatternForLog(log);
    const baseItems = (pattern.items || []).map(it => ({ ...it, isExtra: false }));
    const extraItems = Array.isArray(log?.extraItems)
      ? log.extraItems.map(it => ({ ...it, isExtra: true }))
      : [];
    return [...baseItems, ...extraItems];
  }

  function computeDayStats(log) {
    const pattern = resolvePatternForLog(log);
    const target = getPatternTotals(pattern);
    const items = getCombinedItemsForLog(log);

    let kcal = 0;
    let p = 0;
    let f = 0;
    let c = 0;
    let doneCount = 0;
    let partialCount = 0;
    let missedCount = 0;

    for (const item of items) {
      const entry = getEntry(log, item.id);
      let factor = 0;
      if (entry.status === 'done') {
        factor = typeof entry.ratio === 'number' ? entry.ratio : 1;
        doneCount += 1;
      } else if (entry.status === 'partial') {
        factor = typeof entry.ratio === 'number' ? entry.ratio : 0.5;
        partialCount += 1;
      } else if (entry.status === 'missed') {
        missedCount += 1;
      }

      kcal += (Number(item.kcal) || 0) * factor;
      p += (Number(item.p) || 0) * factor;
      f += (Number(item.f) || 0) * factor;
      c += (Number(item.c) || 0) * factor;
    }

    return {
      pattern,
      totalItems: items.length,
      doneCount,
      partialCount,
      missedCount,
      pendingCount: Math.max(0, items.length - doneCount - partialCount - missedCount),
      consumed: {
        kcal: Math.round(kcal),
        p: round1(p),
        f: round1(f),
        c: round1(c)
      },
      target: {
        kcal: Math.round(target.kcal),
        p: round1(target.p),
        f: round1(target.f),
        c: round1(target.c)
      }
    };
  }

  function hasAnyInteraction(log) {
    if (!log) return false;
    if ((log.dailyNote || '').trim().length > 0) return true;
    return Object.values(log.entries || {}).some(
      e => (e.status && e.status !== 'pending') || (e.memo && e.memo.trim() !== '')
    );
  }

  // --- 身体データ・必要エネルギー計算 ---
  function getProfile() {
    if (!state.profile) {
      state.profile = cloneDeep(DEFAULT_PROFILE);
    }
    return state.profile;
  }

  function resolveWeightForDate(ymd) {
    const profile = getProfile();
    const direct = state.logs[ymd]?.weightKg;
    if (typeof direct === 'number' && direct > 0) {
      return { weightKg: direct, isDirect: true, refDate: ymd };
    }
    const pastDates = Object.keys(state.logs)
      .filter(d => d < ymd && typeof state.logs[d]?.weightKg === 'number' && state.logs[d].weightKg > 0)
      .sort((a, b) => (a < b ? 1 : -1));
    if (pastDates.length > 0) {
      const refDate = pastDates[0];
      return { weightKg: state.logs[refDate].weightKg, isDirect: false, refDate };
    }
    return { weightKg: Number(profile.baseWeightKg) || 65.0, isDirect: false, refDate: null };
  }

  function computeBodyTargets(weightKg, profile = getProfile()) {
    const w = Number(weightKg) || 65.0;
    const h = Number(profile.heightCm) || 170;
    const a = Number(profile.age) || 30;
    const factor = Number(profile.activityFactor) || 1.55;
    const pPerKg = Number(profile.proteinPerKg) || 1.8;
    const fPct = Number(profile.fatPercent) || 25;

    const base = 10 * w + 6.25 * h - 5 * a;
    const bmr = Math.round(profile.sex === 'female' ? base - 161 : base + 5);
    const tdee = Math.round(bmr * factor);
    const p = round1(w * pPerKg);
    const f = round1((tdee * (fPct / 100)) / 9);
    const c = round1(Math.max(0, (tdee - p * 4 - f * 9) / 4));

    return { weightKg: round1(w), bmr, tdee, p, f, c };
  }

  function getBalanceBadgeClass(diffKcal) {
    if (diffKcal <= -50) return 'diff-deficit';
    if (diffKcal >= 50) return 'diff-surplus';
    return 'diff-even';
  }

  function getDiffTextClass(diff) {
    if (Math.abs(diff) < 2) return 'diff-text-ok';
    return diff < 0 ? 'diff-text-minus' : 'diff-text-plus';
  }

  function renderBodyBalanceBlocks(log, stats) {
    const profile = getProfile();
    const weightInfo = resolveWeightForDate(selectedDate);
    const summaryBar = document.getElementById('summary-balance-bar');
    const gapPanel = document.getElementById('body-gap-panel');
    const weightInput = document.getElementById('daily-weight-input');
    const weightHint = document.getElementById('weight-ref-hint');
    const weightClearBtn = document.getElementById('btn-weight-clear');

    if (document.activeElement !== weightInput) {
      weightInput.value = weightInfo.isDirect ? String(weightInfo.weightKg) : '';
      weightInput.placeholder = `${formatNum(weightInfo.weightKg)}`;
    }

    if (weightInfo.isDirect) {
      weightHint.hidden = false;
      weightHint.classList.add('is-measured');
      weightHint.textContent = `✓ この日の実測体重 (${formatNum(weightInfo.weightKg)}kg) を記録済み`;
      weightClearBtn.hidden = false;
    } else if (weightInfo.refDate) {
      weightHint.hidden = false;
      weightHint.classList.remove('is-measured');
      weightHint.textContent = `※未測定のため ${formatDisplayDate(weightInfo.refDate)} の実測 (${formatNum(weightInfo.weightKg)}kg) で計算中`;
      weightClearBtn.hidden = true;
    } else {
      weightHint.hidden = false;
      weightHint.classList.remove('is-measured');
      weightHint.textContent = `※未測定のため基準体重 (${formatNum(weightInfo.weightKg)}kg) で計算中`;
      weightClearBtn.hidden = true;
    }

    if (!profile.isConfigured) {
      summaryBar.innerHTML = `
        <span class="sb-left">⚖️ 身長・体重を設定して必要エネルギー差を表示</span>
        <span class="sb-right"><span class="sb-diff diff-even">設定する</span></span>
      `;
      gapPanel.innerHTML = `
        <button type="button" class="gap-setup-cta" data-action="open-profile">
          ⚙️ 身長・年齢・活動レベルを設定して、体重別の必要kcal・PFC差を表示する
        </button>
      `;
      return;
    }

    const body = computeBodyTargets(weightInfo.weightKg, profile);
    const planDiff = stats.target.kcal - body.tdee;
    const nowDiff = stats.consumed.kcal - body.tdee;
    const pDiff = round1(stats.target.p - body.p);
    const fDiff = round1(stats.target.f - body.f);
    const cDiff = round1(stats.target.c - body.c);

    summaryBar.innerHTML = `
      <span class="sb-left">消費目安 <strong>${body.tdee.toLocaleString()}</strong>kcal (${formatNum(body.weightKg)}kg)</span>
      <span class="sb-right">
        <span class="sb-diff ${getBalanceBadgeClass(planDiff)}">予定 ${formatSigned(planDiff)}</span>
        <span class="sb-diff ${getBalanceBadgeClass(nowDiff)}">今 ${formatSigned(nowDiff)}</span>
      </span>
    `;

    gapPanel.innerHTML = `
      <div class="gap-metrics-box">
        <div class="gap-kcal-row">
          <div>
            <span class="gap-cell-label">消費目安 (TDEE)</span>
            <span class="gap-cell-val">${body.tdee.toLocaleString()} kcal</span>
            <span class="gap-cell-sub">基礎代謝 ${body.bmr.toLocaleString()}</span>
          </div>
          <div>
            <span class="gap-cell-label">メニュー予定差</span>
            <span class="gap-cell-val ${getDiffTextClass(planDiff)}">${formatSigned(planDiff, ' kcal')}</span>
            <span class="gap-cell-sub">予定 ${stats.target.kcal.toLocaleString()}</span>
          </div>
          <div>
            <span class="gap-cell-label">現在収支</span>
            <span class="gap-cell-val ${getDiffTextClass(nowDiff)}">${formatSigned(nowDiff, ' kcal')}</span>
            <span class="gap-cell-sub">摂取 ${stats.consumed.kcal.toLocaleString()}</span>
          </div>
        </div>
        <div class="gap-pfc-row">
          <div class="gap-pfc-item">
            <span>P目安 <strong>${formatNum(body.p)}g</strong></span>
            <span class="gap-pfc-diff ${getDiffTextClass(pDiff)}">予定 ${formatSigned(pDiff, 'g')}</span>
          </div>
          <div class="gap-pfc-item">
            <span>F目安 <strong>${formatNum(body.f)}g</strong></span>
            <span class="gap-pfc-diff ${getDiffTextClass(fDiff)}">予定 ${formatSigned(fDiff, 'g')}</span>
          </div>
          <div class="gap-pfc-item">
            <span>C目安 <strong>${formatNum(body.c)}g</strong></span>
            <span class="gap-pfc-diff ${getDiffTextClass(cDiff)}">予定 ${formatSigned(cDiff, 'g')}</span>
          </div>
        </div>
      </div>
    `;
  }

  // --- タブ切り替え ---
  function switchTab(tabName) {
    activeTab = tabName;
    const views = {
      record: document.getElementById('view-record'),
      review: document.getElementById('view-review'),
      patterns: document.getElementById('view-patterns')
    };
    Object.entries(views).forEach(([key, el]) => {
      const isTarget = key === tabName;
      el.hidden = !isTarget;
      el.classList.toggle('active', isTarget);
    });

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    if (tabName === 'record') {
      renderRecordView();
    } else if (tabName === 'review') {
      renderReviewView();
    } else if (tabName === 'patterns') {
      renderPatternsView();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // --- タブ1: 今日の記録 レンダリング ---
  function renderRecordView() {
    const log = getOrCreateDayLog(selectedDate);
    // パターンが存在していればスナップショットを最新化（削除時の保険）
    const currentLivePattern = getPatternById(log.patternId);
    if (currentLivePattern) {
      log.patternSnapshot = cloneDeep(currentLivePattern);
    }

    // 日付表示
    document.getElementById('record-date-label').textContent = getRelativeDayLabel(selectedDate);
    document.getElementById('record-date-sub').textContent = formatDisplayDate(selectedDate);
    document.getElementById('record-date-input').value = selectedDate;
    document.getElementById('btn-today-jump').hidden = selectedDate === getTodayYmd();

    // サマリー更新
    const stats = computeDayStats(log);
    document.getElementById('sum-kcal').textContent = stats.consumed.kcal.toLocaleString();
    document.getElementById('sum-target-kcal').textContent = stats.target.kcal.toLocaleString();

    const countBadge = document.getElementById('sum-count-badge');
    const achievedText = stats.partialCount > 0
      ? `${stats.doneCount} (+一部${stats.partialCount}) / ${stats.totalItems} 項目`
      : `${stats.doneCount} / ${stats.totalItems} 項目`;
    countBadge.textContent = achievedText;
    countBadge.classList.toggle('all-done', stats.totalItems > 0 && stats.doneCount === stats.totalItems);

    const kcalPct = stats.target.kcal > 0 ? Math.min(100, Math.round((stats.consumed.kcal / stats.target.kcal) * 100)) : 0;
    const kcalBar = document.getElementById('sum-kcal-bar');
    kcalBar.style.width = `${kcalPct}%`;
    kcalBar.classList.toggle('over', stats.consumed.kcal > stats.target.kcal);

    document.getElementById('sum-p').textContent = formatNum(stats.consumed.p);
    document.getElementById('sum-target-p').textContent = formatNum(stats.target.p);
    document.getElementById('bar-p').style.width = `${stats.target.p > 0 ? Math.min(100, (stats.consumed.p / stats.target.p) * 100) : 0}%`;

    document.getElementById('sum-f').textContent = formatNum(stats.consumed.f);
    document.getElementById('sum-target-f').textContent = formatNum(stats.target.f);
    document.getElementById('bar-f').style.width = `${stats.target.f > 0 ? Math.min(100, (stats.consumed.f / stats.target.f) * 100) : 0}%`;

    document.getElementById('sum-c').textContent = formatNum(stats.consumed.c);
    document.getElementById('sum-target-c').textContent = formatNum(stats.target.c);
    document.getElementById('bar-c').style.width = `${stats.target.c > 0 ? Math.min(100, (stats.consumed.c / stats.target.c) * 100) : 0}%`;

    // パターン選択UI
    const selectEl = document.getElementById('pattern-select');
    selectEl.innerHTML = state.patterns
      .map(p => {
        const t = getPatternTotals(p);
        return `<option value="${escapeHtml(p.id)}" ${p.id === stats.pattern.id ? 'selected' : ''}>${escapeHtml(p.name)} (${Math.round(t.kcal)}kcal)</option>`;
      })
      .join('');

    const chipsEl = document.getElementById('pattern-chips');
    chipsEl.innerHTML = state.patterns
      .map(p => {
        const active = p.id === stats.pattern.id;
        return `<button type="button" class="pattern-chip ${active ? 'active' : ''}" data-pattern-id="${escapeHtml(p.id)}" role="radio" aria-checked="${active}">${escapeHtml(p.name)}</button>`;
      })
      .join('');

    // 時間帯セクション
    const container = document.getElementById('meal-sections-container');
    const combinedItems = getCombinedItemsForLog(log);
    const sectionsHtml = MEAL_SLOTS.map(slot => {
      const slotItems = combinedItems.filter(item => item.slot === slot.id);
      if (slotItems.length === 0) return '';

      const slotDoneCount = slotItems.filter(it => getEntry(log, it.id).status === 'done').length;
      const allSlotDone = slotDoneCount === slotItems.length;

      const itemsHtml = slotItems
        .map(item => {
          const entry = getEntry(log, item.id);
          const statusClass = `status-${entry.status}`;
          let checkGlyph = '';
          if (entry.status === 'done') checkGlyph = '✓';
          else if (entry.status === 'partial') checkGlyph = '△';
          else if (entry.status === 'missed') checkGlyph = '✕';

          let sourceTag = '';
          if (item.source === 'joyfull') {
            sourceTag = `<span class="item-source-tag">Joyfull</span>`;
          } else if (item.source === 'ringerhut') {
            sourceTag = `<span class="item-source-tag tag-ringerhut">リンガーハット</span>`;
          } else if (item.source === 'custom') {
            sourceTag = `<span class="item-source-tag tag-custom">${escapeHtml(item.shopLabel || 'マイ外食')}</span>`;
          }

          const activeFactor = entry.status === 'done'
            ? (typeof entry.ratio === 'number' ? entry.ratio : 1)
            : (entry.status === 'partial' ? (typeof entry.ratio === 'number' ? entry.ratio : 0.5) : 1);

          const isAdjusted = (entry.status === 'done' || entry.status === 'partial') && activeFactor !== 1;
          const dispKcal = Math.round((Number(item.kcal) || 0) * activeFactor);
          const dispP = formatNum((Number(item.p) || 0) * activeFactor);
          const dispF = formatNum((Number(item.f) || 0) * activeFactor);
          const dispC = formatNum((Number(item.c) || 0) * activeFactor);

          let statusTag = '';
          if (isAdjusted) {
            statusTag = `<span class="item-status-tag tag-partial">${formatNum(activeFactor)}人前</span>`;
          } else if (entry.status === 'partial') {
            statusTag = `<span class="item-status-tag tag-partial">一部/置換</span>`;
          } else if (entry.status === 'missed') {
            statusTag = `<span class="item-status-tag tag-missed">未達</span>`;
          }

          const memoHtml = entry.memo
            ? `<div class="item-memo-preview">${escapeHtml(entry.memo)}</div>`
            : '';

          return `
            <div class="meal-item-row ${statusClass}" data-item-id="${escapeHtml(item.id)}">
              <button type="button" class="item-check-area" data-action="toggle-item" data-item-id="${escapeHtml(item.id)}" aria-pressed="${entry.status === 'done'}">
                <span class="check-circle" aria-hidden="true">${checkGlyph}</span>
                <div class="item-content">
                  <div class="item-name">${escapeHtml(item.name)}</div>
                  <div class="item-meta">
                    ${sourceTag}
                    ${statusTag}
                    <span><strong>${dispKcal}kcal</strong></span>
                    <span>P${dispP} / F${dispF} / C${dispC}</span>
                    ${isAdjusted ? `<span>(1人前 ${Math.round(item.kcal)})</span>` : ''}
                  </div>
                  ${memoHtml}
                </div>
              </button>
              <button type="button" class="item-edit-btn ${entry.memo || entry.status === 'partial' || entry.status === 'missed' || isAdjusted ? 'has-memo' : ''}" data-action="open-item-sheet" data-item-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.name)}の分量・メモ編集">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                <span>分量/メモ</span>
              </button>
            </div>
          `;
        })
        .join('');

      return `
        <section class="meal-card" aria-label="${escapeHtml(slot.label)}">
          <div class="meal-card-header">
            <div class="meal-title-wrap">
              <span class="meal-icon" aria-hidden="true">${slot.icon}</span>
              <h2 class="meal-title">${escapeHtml(slot.label)}</h2>
              <span class="meal-count-pill ${allSlotDone ? 'done' : ''}">${slotDoneCount}/${slotItems.length}</span>
            </div>
            <div class="slot-header-actions">
              <button type="button" class="slot-joy-btn" data-action="open-joyfull-slot" data-slot="${slot.id}">＋外食</button>
              <button type="button" class="slot-batch-btn" data-action="toggle-slot" data-slot="${slot.id}">
                ${allSlotDone ? 'まとめて解除' : 'まとめて完了'}
              </button>
            </div>
          </div>
          <div class="meal-items-list">${itemsHtml}</div>
        </section>
      `;
    }).join('');

    container.innerHTML = sectionsHtml || '<div class="empty-state">このパターンには品目が登録されていません。</div>';

    // 身体必要量との差・体重欄
    renderBodyBalanceBlocks(log, stats);

    // 自由メモ欄
    const noteEl = document.getElementById('daily-note-input');
    if (document.activeElement !== noteEl) {
      noteEl.value = log.dailyNote || '';
    }
    document.getElementById('save-status-pill').textContent = '自動保存済み';
  }

  async function changePatternForSelectedDate(newPatternId) {
    const log = getOrCreateDayLog(selectedDate);
    if (log.patternId === newPatternId) return;

    const newPattern = getPatternById(newPatternId);
    if (!newPattern) return;

    if (hasAnyInteraction(log)) {
      const ok = await askConfirm(
        '食事パターンを変更しますか？',
        `「${newPattern.name}」に切り替えます。\n現在この日に入力されている品目のチェック状況はリセットされます（自由メモは残ります）。`,
        '切り替える'
      );
      if (!ok) {
        renderRecordView();
        return;
      }
      log.entries = {};
    }

    log.patternId = newPattern.id;
    log.patternSnapshot = cloneDeep(newPattern);
    log.updatedAt = new Date().toISOString();
    state.lastUsedPatternId = newPattern.id;
    saveState();
    renderRecordView();
    showToast(`「${newPattern.name}」を選択しました`);
  }

  function toggleItemCheck(itemId) {
    const log = getOrCreateDayLog(selectedDate);
    const current = getEntry(log, itemId);
    const nextStatus = current.status === 'done' ? 'pending' : 'done';
    log.entries[itemId] = {
      status: nextStatus,
      ratio: nextStatus === 'done' ? 1 : 0,
      memo: current.memo || ''
    };
    log.updatedAt = new Date().toISOString();
    saveState();
    renderRecordView();
  }

  function toggleSlotBatch(slotId) {
    const log = getOrCreateDayLog(selectedDate);
    const slotItems = getCombinedItemsForLog(log).filter(it => it.slot === slotId);
    if (slotItems.length === 0) return;

    const allDone = slotItems.every(it => getEntry(log, it.id).status === 'done');
    const targetStatus = allDone ? 'pending' : 'done';
    for (const item of slotItems) {
      const prev = getEntry(log, item.id);
      log.entries[item.id] = {
        status: targetStatus,
        ratio: targetStatus === 'done' ? 1 : 0,
        memo: prev.memo || ''
      };
    }
    log.updatedAt = new Date().toISOString();
    saveState();
    renderRecordView();
  }

  // --- ボトムシート: 品目メモ・詳細 ---
  function openItemSheet(itemId) {
    const log = getOrCreateDayLog(selectedDate);
    const item = getCombinedItemsForLog(log).find(it => it.id === itemId);
    if (!item) return;

    const entry = getEntry(log, itemId);
    const slotInfo = MEAL_SLOTS.find(s => s.id === item.slot);
    editingItemContext = {
      date: selectedDate,
      item,
      status: entry.status,
      ratio: typeof entry.ratio === 'number' ? entry.ratio : (entry.status === 'done' ? 1 : 0.5)
    };

    document.getElementById('item-sheet-slot').textContent = slotInfo ? `${slotInfo.icon} ${slotInfo.label}` : '';
    document.getElementById('item-sheet-title').textContent = item.name;
    document.getElementById('item-memo-input').value = entry.memo || '';
    document.getElementById('item-sheet-delete').hidden = !item.isExtra;

    const quickContainer = document.getElementById('quick-memo-chips');
    quickContainer.innerHTML = QUICK_MEMOS.map(
      txt => `<button type="button" class="quick-memo-chip" data-memo="${escapeHtml(txt)}">＋ ${escapeHtml(txt)}</button>`
    ).join('');

    updateItemSheetStatusUI();
    document.getElementById('item-sheet-backdrop').hidden = false;
  }

  function updateItemSheetStatusUI() {
    if (!editingItemContext) return;
    const { status, ratio, item } = editingItemContext;

    document.querySelectorAll('#item-status-buttons .status-seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.status === status);
    });

    const ratioGroup = document.getElementById('item-ratio-group');
    const showServings = status === 'done' || status === 'partial';
    ratioGroup.hidden = !showServings;

    const srvInput = document.getElementById('item-servings-input');
    if (document.activeElement !== srvInput) {
      srvInput.value = String(ratio);
    }

    document.querySelectorAll('#item-ratio-group .ratio-chip').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.ratio) === Number(ratio));
    });

    const preview = document.getElementById('item-calc-preview');
    const calcKcal = Math.round((Number(item.kcal) || 0) * ratio);
    const calcP = formatNum((Number(item.p) || 0) * ratio);
    const calcF = formatNum((Number(item.f) || 0) * ratio);
    const calcC = formatNum((Number(item.c) || 0) * ratio);
    preview.textContent = `${calcKcal}kcal (P${calcP}/F${calcF}/C${calcC})`;
  }

  function saveItemSheet() {
    if (!editingItemContext) return;
    const { date, item, status, ratio } = editingItemContext;
    const log = getOrCreateDayLog(date);
    const memo = document.getElementById('item-memo-input').value.trim();

    let finalStatus = status;
    let finalRatio = 0;
    if (status === 'done' || status === 'partial') {
      finalRatio = Math.max(0, Math.min(10, round1(Number(ratio))));
      if (finalRatio === 0) {
        finalStatus = 'missed';
      } else if (finalRatio !== 1 && status === 'done') {
        finalStatus = 'partial';
      }
    }

    log.entries[item.id] = {
      status: finalStatus,
      ratio: finalRatio,
      memo
    };
    log.updatedAt = new Date().toISOString();
    saveState();
    closeItemSheet();
    renderRecordView();
    showToast('項目の記録を保存しました');
  }

  function closeItemSheet() {
    editingItemContext = null;
    document.getElementById('item-sheet-backdrop').hidden = true;
  }

  function deleteEditingExtraItem() {
    if (!editingItemContext || !editingItemContext.item?.isExtra) return;
    const { date, item } = editingItemContext;
    const log = getOrCreateDayLog(date);
    log.extraItems = (log.extraItems || []).filter(ex => ex.id !== item.id);
    if (log.entries && log.entries[item.id]) {
      delete log.entries[item.id];
    }
    log.updatedAt = new Date().toISOString();
    saveState();
    closeItemSheet();
    renderRecordView();
    showToast(`「${item.name}」を削除しました`);
  }

  // --- ボトムシート: ジョイフルメニュー選択 ---
  const SEARCH_READING_MAP = [
    ['唐揚げ', 'からあげ'],
    ['唐揚', 'からあげ'],
    ['竜田揚げ', 'たつたあげ'],
    ['焼き鮭', 'やきさけ やきしゃけ'],
    ['鮭', 'さけ しゃけ'],
    ['明太子', 'めんたいこ'],
    ['納豆', 'なっとう'],
    ['雑炊', 'ぞうすい'],
    ['目玉焼き', 'めだまやき'],
    ['生たまご', 'なまたまご'],
    ['玉子', 'たまご'],
    ['豚肉', 'ぶたにく'],
    ['豚汁', 'とんじる ぶたじる'],
    ['豚', 'ぶた とん'],
    ['牛肉', 'ぎゅうにく'],
    ['牛焼肉', 'ぎゅうやきにく'],
    ['牛', 'ぎゅう うし'],
    ['鶏肉', 'とりにく'],
    ['若鶏', 'わかどり'],
    ['蒸し鶏', 'むしどり'],
    ['鶏', 'とり どり'],
    ['白身魚', 'しろみざかな'],
    ['野菜', 'やさい'],
    ['南蛮', 'なんばん'],
    ['餃子', 'ぎょうざ'],
    ['和風', 'わふう'],
    ['和膳', 'わぜん'],
    ['定食', 'ていしょく'],
    ['朝食', 'ちょうしょく'],
    ['醤油', 'しょうゆ'],
    ['塩', 'しお'],
    ['黒酢', 'くろず'],
    ['おろし', 'おろし'],
    ['にんにく', 'にんにく'],
    ['鍋', 'なべ'],
    ['小鉢', 'こばち'],
    ['味噌汁', 'みそしる'],
    ['海老', 'えび'],
    ['釜揚げ', 'かまあげ'],
    ['幕の内', 'まくのうち'],
    ['倍盛り', 'ばいもり'],
    ['大盛り', 'おおもり'],
    ['肉増し', 'にくまし'],
    ['厚切り', 'あつぎり'],
    ['うなぎ', 'うなぎ'],
    ['うな丼', 'うなどん'],
    ['蕎麦', 'そば'],
    ['そば', 'そば'],
    ['うどん', 'うどん'],
    ['珈琲', 'こーひー'],
    ['長崎', 'ながさき'],
    ['皿', 'さら'],
    ['減塩', 'げんえん'],
    ['鶏白湯', 'とりぱいたん'],
    ['鴨', 'かも'],
    ['牡蠣', 'かき'],
    ['貝', 'かい'],
    ['チャーハン', 'ちゃーはん'],
    ['太めん', 'ふとめん'],
    ['麺', 'めん'],
    ['少なめ', 'すくなめ'],
    ['増量', 'ぞうりょう'],
    ['煮干し', 'にぼし'],
    ['背脂', 'せあぶら'],
    ['杏仁豆腐', 'あんにんどうふ'],
    ['丼', 'どん どんぶり']
  ];

  function getRestaurantConfig(shopId = activeShopId) {
    if (shopId === 'custom') {
      const customItems = (state.customFoods || []).map(cf => ({
        ...cf,
        category: cf.shopName || 'マイ外食'
      }));
      const uniqueShops = Array.from(new Set(customItems.map(i => i.category)));
      return {
        id: 'custom',
        label: 'マイ外食',
        kicker: '自分で登録したお店（Kalori等から保存）',
        categories: [
          { id: 'all', label: 'すべて' },
          ...uniqueShops.map(name => ({ id: name, label: name }))
        ],
        items: customItems
      };
    }
    if (shopId === 'ringerhut') {
      return {
        id: 'ringerhut',
        label: 'リンガーハット',
        kicker: 'リンガーハット公式（2026年12月3日版）',
        categories: window.RINGERHUT_CATEGORIES || [],
        items: window.RINGERHUT_MENU_ITEMS || []
      };
    }
    return {
      id: 'joyfull',
      label: 'ジョイフル',
      kicker: 'ジョイフル公式（2026年12月1日版）',
      categories: window.JOYFULL_CATEGORIES || [],
      items: window.JOYFULL_MENU_ITEMS || []
    };
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
      .replace(/\s+/g, '');
  }

  function buildSearchHaystack(name) {
    let extra = '';
    for (const [kanji, reading] of SEARCH_READING_MAP) {
      if (name.includes(kanji)) {
        extra += reading;
      }
    }
    return normalizeSearchText(name + extra);
  }

  function detectDefaultSlotByHour() {
    const h = new Date().getHours();
    if (h < 10) return 'morning';
    if (h < 15) return 'lunch';
    if (h < 18) return 'snack';
    return 'dinner';
  }

  function renderRestaurantCategoryOptions() {
    const shop = getRestaurantConfig(activeShopId);
    const catSelect = document.getElementById('joy-category-select');
    const recentItems = (state.joyfullRecentIds || []).filter(id => shop.items.some(it => it.id === id));
    const options = [];
    options.push(`<option value="all">すべて (${shop.items.length}品)</option>`);
    if (recentItems.length > 0) {
      options.push(`<option value="recent">★ 最近使ったメニュー (${recentItems.length}品)</option>`);
    }
    shop.categories.filter(c => c.id !== 'all').forEach(c => {
      options.push(`<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`);
    });
    catSelect.innerHTML = options.join('');
    if (!Array.from(catSelect.options).some(o => o.value === joyfullCategory)) {
      joyfullCategory = 'all';
    }
    catSelect.value = joyfullCategory;
  }

  function updateRestaurantServingsUI() {
    document.querySelectorAll('#joy-servings-chips .joy-srv-chip').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.srv) === Number(joyfullServings));
    });
    const inputEl = document.getElementById('joy-servings-input');
    if (document.activeElement !== inputEl) {
      inputEl.value = String(joyfullServings);
    }
  }

  function openJoyfullModal(slotId = null) {
    joyfullTargetSlot = slotId || detectDefaultSlotByHour();
    joyfullSearchQuery = '';
    joyfullServings = 1;
    joyfullCategory = 'all';

    document.querySelectorAll('#shop-select-tabs .shop-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.shop === activeShopId);
    });
    document.getElementById('joyfull-modal-kicker').textContent = getRestaurantConfig(activeShopId).kicker;
    document.getElementById('custom-shop-toolbar').hidden = activeShopId !== 'custom';

    renderRestaurantCategoryOptions();
    updateRestaurantServingsUI();

    const searchInput = document.getElementById('joy-search-input');
    searchInput.value = '';
    document.getElementById('joy-search-clear').hidden = true;

    updateJoyfullSlotTabs();
    renderJoyfullMenuList();
    document.getElementById('joyfull-modal-backdrop').hidden = false;
  }

  function closeJoyfullModal() {
    document.getElementById('joyfull-modal-backdrop').hidden = true;
  }

  function updateJoyfullSlotTabs() {
    document.querySelectorAll('#joy-slot-tabs .joy-slot-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.slot === joyfullTargetSlot);
    });
  }

  function renderJoyfullMenuList() {
    const listEl = document.getElementById('joy-menu-list');
    const countEl = document.getElementById('joy-result-count');
    const shop = getRestaurantConfig(activeShopId);
    const allItems = shop.items;
    const tokens = String(joyfullSearchQuery || '')
      .trim()
      .split(/\s+/)
      .map(normalizeSearchText)
      .filter(Boolean);

    let filtered = allItems;
    if (joyfullCategory === 'recent' && tokens.length === 0) {
      const recentSet = state.joyfullRecentIds || [];
      filtered = recentSet
        .map(id => allItems.find(it => it.id === id))
        .filter(Boolean);
    } else if (joyfullCategory !== 'all' && joyfullCategory !== 'recent') {
      filtered = allItems.filter(it => it.category === joyfullCategory);
    }

    if (tokens.length > 0) {
      filtered = filtered.filter(it => {
        const hay = buildSearchHaystack((it.shopName ? `${it.shopName} ` : '') + it.name);
        return tokens.every(tk => hay.includes(tk));
      });
    }

    const totalHits = filtered.length;
    const maxRender = 120;
    const visibleItems = filtered.slice(0, maxRender);
    countEl.textContent = totalHits > maxRender
      ? `${totalHits}件中 先頭${maxRender}件を表示（検索で絞り込めます）`
      : `${totalHits}件ヒット`;

    if (visibleItems.length === 0) {
      if (shop.id === 'custom' && shop.items.length === 0) {
        listEl.innerHTML = '<div class="empty-state">まだマイ外食メニューが登録されていません。<br>上の「Kalori（カロリ）で全店舗・メニューを検索」で調べたメニューを「＋ 調べたメニューを登録する」から保存すると、ここに全店舗分が一覧表示されます。</div>';
      } else {
        listEl.innerHTML = `<div class="empty-state">該当する${escapeHtml(shop.label)}のメニューがありません。<br>検索語やカテゴリを変えてみてください。</div>`;
      }
      return;
    }

    const log = getOrCreateDayLog(selectedDate);
    const addedCounts = {};
    (log.extraItems || []).forEach(ex => {
      if (ex.slot === joyfullTargetSlot && ex.joyfullId) {
        addedCounts[ex.joyfullId] = (addedCounts[ex.joyfullId] || 0) + 1;
      }
    });

    const srv = Math.max(0.1, Number(joyfullServings) || 1);
    const isScaled = srv !== 1;

    listEl.innerHTML = visibleItems
      .map(item => {
        const count = addedCounts[item.id] || 0;
        const btnLabel = count > 0 ? `✓ 追加(${count})` : '＋ 追加';
        const btnClass = count > 0 ? 'joy-add-btn added' : 'joy-add-btn';
        const dispKcal = Math.round(item.kcal * srv);
        const dispP = formatNum(item.p * srv);
        const dispF = formatNum(item.f * srv);
        const dispC = formatNum(item.c * srv);
        const prefix = isScaled ? `${formatNum(srv)}人前: ` : '';
        const baseNote = isScaled ? ` (1人前 ${item.kcal})` : '';
        const shopTag = shop.id === 'custom'
          ? `<span class="item-source-tag tag-custom">${escapeHtml(item.shopName || 'マイ外食')}</span> `
          : '';
        const editBtn = shop.id === 'custom'
          ? `<button type="button" class="custom-edit-mini" data-edit-custom-id="${escapeHtml(item.id)}">編集</button>`
          : '';
        return `
          <div class="joy-menu-card">
            <div class="joy-menu-info">
              <div class="joy-menu-name">${shopTag}${escapeHtml(item.name)}</div>
              <div class="joy-menu-meta">
                ${prefix}<strong>${dispKcal}kcal</strong> ・ P${dispP} / F${dispF} / C${dispC}${baseNote}
              </div>
            </div>
            <div class="custom-item-actions">
              ${editBtn}
              <button type="button" class="${btnClass}" data-joy-id="${escapeHtml(item.id)}">${btnLabel}</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function addJoyfullMenuItem(menuId) {
    const shop = getRestaurantConfig(activeShopId);
    const item = shop.items.find(it => it.id === menuId);
    if (!item) return;

    const srv = Math.max(0.1, Math.min(10, round1(Number(joyfullServings) || 1)));
    const log = getOrCreateDayLog(selectedDate);
    if (!Array.isArray(log.extraItems)) {
      log.extraItems = [];
    }
    const newId = uid('ext');
    const shopLabel = shop.id === 'custom' ? (item.shopName || 'マイ外食') : shop.label;
    log.extraItems.push({
      id: newId,
      joyfullId: item.id,
      source: shop.id,
      shopLabel,
      slot: joyfullTargetSlot,
      name: item.name,
      kcal: item.kcal,
      p: item.p,
      f: item.f,
      c: item.c
    });
    log.entries[newId] = {
      status: srv === 1 ? 'done' : 'partial',
      ratio: srv,
      memo: `${shopLabel}メニュー`
    };
    log.updatedAt = new Date().toISOString();

    const recent = (state.joyfullRecentIds || []).filter(id => id !== item.id);
    recent.unshift(item.id);
    state.joyfullRecentIds = recent.slice(0, 15);

    saveState();
    renderRecordView();
    renderJoyfullMenuList();

    const slotLabel = MEAL_SLOTS.find(s => s.id === joyfullTargetSlot)?.label || '';
    const srvText = srv === 1 ? '' : `（${formatNum(srv)}人前）`;
    showToast(`「${item.name}」${srvText}を${slotLabel}に追加しました`);
  }

  // --- マイ外食登録・編集モーダル ---
  function openCustomFoodModal(editId = null) {
    editingCustomFoodId = editId;
    const existing = editId ? (state.customFoods || []).find(f => f.id === editId) : null;
    document.getElementById('custom-food-modal-title').textContent = existing
      ? '⭐ マイ外食メニューを編集'
      : '⭐ マイ外食メニューを登録';

    const savedShops = (state.customFoods || [])
      .map(f => f.shopName)
      .filter(Boolean);
    const presetNames = Array.from(new Set([...savedShops, '資さんうどん', 'ガスト', 'すき家', 'サイゼリヤ', 'マイ外食'])).slice(0, 8);
    document.getElementById('cf-shop-presets').innerHTML = presetNames
      .map(name => `<button type="button" class="quick-memo-chip" data-shop-name="${escapeHtml(name)}">${escapeHtml(name)}</button>`)
      .join('');

    document.getElementById('cf-shop').value = existing ? (existing.shopName || '') : (savedShops[0] || '');
    document.getElementById('cf-name').value = existing ? existing.name : '';
    document.getElementById('cf-kcal').value = existing ? existing.kcal : '';
    document.getElementById('cf-p').value = existing ? existing.p : '';
    document.getElementById('cf-f').value = existing ? existing.f : '';
    document.getElementById('cf-c').value = existing ? existing.c : '';
    document.getElementById('cf-delete-btn').hidden = !existing;
    document.getElementById('custom-food-modal-backdrop').hidden = false;
  }

  function closeCustomFoodModal() {
    editingCustomFoodId = null;
    document.getElementById('custom-food-modal-backdrop').hidden = true;
  }

  function saveCustomFoodModal() {
    const shopName = document.getElementById('cf-shop').value.trim() || 'マイ外食';
    const name = document.getElementById('cf-name').value.trim();
    if (!name) {
      showToast('メニュー名を入力してください');
      document.getElementById('cf-name').focus();
      return;
    }
    const kcal = Math.max(0, Math.round(Number(document.getElementById('cf-kcal').value) || 0));
    const p = Math.max(0, round1(Number(document.getElementById('cf-p').value) || 0));
    const f = Math.max(0, round1(Number(document.getElementById('cf-f').value) || 0));
    const c = Math.max(0, round1(Number(document.getElementById('cf-c').value) || 0));

    if (!Array.isArray(state.customFoods)) {
      state.customFoods = [];
    }

    if (editingCustomFoodId) {
      const idx = state.customFoods.findIndex(item => item.id === editingCustomFoodId);
      if (idx >= 0) {
        state.customFoods[idx] = { ...state.customFoods[idx], shopName, name, kcal, p, f, c };
      }
      showToast(`「${name}」を更新しました`);
    } else {
      state.customFoods.unshift({
        id: uid('cf'),
        shopName,
        name,
        kcal,
        p,
        f,
        c
      });
      showToast(`「${name}」をマイ外食に登録しました`);
    }

    saveState();
    closeCustomFoodModal();
    renderRestaurantCategoryOptions();
    renderJoyfullMenuList();
  }

  async function deleteCustomFoodModal() {
    if (!editingCustomFoodId) return;
    const target = (state.customFoods || []).find(item => item.id === editingCustomFoodId);
    if (!target) return;
    const ok = await askConfirm(
      'マイ外食メニューを削除しますか？',
      `「${target.name}」をリストから削除します（過去に入力済みの記録は残ります）。`,
      '削除する',
      true
    );
    if (!ok) return;

    state.customFoods = (state.customFoods || []).filter(item => item.id !== editingCustomFoodId);
    state.joyfullRecentIds = (state.joyfullRecentIds || []).filter(id => id !== editingCustomFoodId);
    saveState();
    closeCustomFoodModal();
    renderRestaurantCategoryOptions();
    renderJoyfullMenuList();
    showToast(`「${target.name}」を削除しました`);
  }

  // --- タブ2: 振り返り レンダリング ---
  function getReviewDateList() {
    const today = getTodayYmd();
    const dates = new Set(Object.keys(state.logs));
    dates.add(today);
    dates.add(reviewDate);
    return Array.from(dates).sort((a, b) => (a < b ? 1 : -1));
  }

  function formatShortMonthDay(ymd) {
    const [, m, d] = ymd.split('-').map(Number);
    return `${m}/${d}`;
  }

  function renderReviewCharts() {
    const bodyEl = document.getElementById('review-charts-body');
    if (!bodyEl) return;

    document.querySelectorAll('#review-charts-card .range-btn').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.range) === reviewRange);
    });

    const today = getTodayYmd();
    const endDate = reviewDate > today ? reviewDate : today;
    const days = [];
    for (let i = reviewRange - 1; i >= 0; i--) {
      days.push(addDays(endDate, -i));
    }

    const profile = getProfile();
    const series = days.map(ymd => {
      const log = state.logs[ymd] || null;
      const stats = log ? computeDayStats(log) : null;
      const directWeight = typeof log?.weightKg === 'number' && log.weightKg > 0 ? log.weightKg : null;
      const resolvedW = resolveWeightForDate(ymd).weightKg;
      const tdee = profile.isConfigured ? computeBodyTargets(resolvedW, profile).tdee : null;
      return {
        ymd,
        label: formatShortMonthDay(ymd),
        directWeight,
        consumedKcal: stats ? stats.consumed.kcal : 0,
        hasLog: Boolean(log),
        tdee
      };
    });

    // --- 1. 実測体重グラフ (SVG) ---
    const measured = series
      .map((pt, idx) => ({ ...pt, idx }))
      .filter(pt => pt.directWeight !== null);

    let weightBadgeText = '実測記録なし';
    if (measured.length === 1) {
      weightBadgeText = `最新 ${formatNum(measured[0].directWeight)}kg (1日分)`;
    } else if (measured.length >= 2) {
      const first = measured[0].directWeight;
      const last = measured[measured.length - 1].directWeight;
      const delta = round1(last - first);
      weightBadgeText = `${formatNum(first)} → ${formatNum(last)}kg (${formatSigned(delta, 'kg')})`;
    }

    const W = 320;
    const H = 128;
    const padL = 36;
    const padR = 12;
    const padT = 18;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = series.length;

    let weightChartContent = '';
    if (measured.length === 0) {
      weightChartContent = '<div class="chart-empty">この期間の実測体重はまだ記録されていません。<br>「今日の記録」で測定した体重を入力すると推移グラフが表示されます。</div>';
    } else {
      const wVals = measured.map(m => m.directWeight);
      const rawMin = Math.min(...wVals);
      const rawMax = Math.max(...wVals);
      const span = Math.max(1.0, rawMax - rawMin);
      const yMin = Math.floor((rawMin - span * 0.2) * 10) / 10;
      const yMax = Math.ceil((rawMax + span * 0.2) * 10) / 10;
      const yMid = round1((yMin + yMax) / 2);

      const xPos = idx => padL + (n > 1 ? (idx / (n - 1)) * plotW : plotW / 2);
      const yPos = val => padT + plotH - ((val - yMin) / Math.max(0.1, yMax - yMin)) * plotH;

      const gridLines = [yMin, yMid, yMax]
        .map(val => {
          const y = yPos(val).toFixed(1);
          return `
            <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5e7eb" stroke-width="1" stroke-dasharray="3 3" />
            <text x="${padL - 4}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="#6b7280">${formatNum(val)}</text>
          `;
        })
        .join('');

      const xLabels = series
        .map((pt, idx) => {
          const show = reviewRange === 7 || idx === 0 || idx === 7 || idx === 14 || idx === 21 || idx === n - 1;
          if (!show) return '';
          return `<text x="${xPos(idx).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="9.5" fill="#6b7280">${pt.label}</text>`;
        })
        .join('');

      const polylinePoints = measured.map(m => `${xPos(m.idx).toFixed(1)},${yPos(m.directWeight).toFixed(1)}`).join(' ');
      const areaPath = measured.length >= 2
        ? `<polygon points="${xPos(measured[0].idx).toFixed(1)},${padT + plotH} ${polylinePoints} ${xPos(measured[measured.length - 1].idx).toFixed(1)},${padT + plotH}" fill="rgba(0, 127, 196, 0.12)" />`
        : '';
      const lineSvg = measured.length >= 2
        ? `<polyline points="${polylinePoints}" fill="none" stroke="#007FC4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`
        : '';

      const dotsSvg = measured
        .map((m, mi) => {
          const cx = xPos(m.idx).toFixed(1);
          const cy = yPos(m.directWeight).toFixed(1);
          const isSelected = m.ymd === reviewDate;
          const showLabel = reviewRange === 7 || mi === 0 || mi === measured.length - 1 || isSelected;
          const labelSvg = showLabel
            ? `<text x="${cx}" y="${Math.max(10, Number(cy) - 7)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#006399">${formatNum(m.directWeight)}</text>`
            : '';
          return `
            <g data-chart-date="${m.ymd}" style="cursor:pointer">
              <circle cx="${cx}" cy="${cy}" r="${isSelected ? 5 : 3.5}" fill="${isSelected ? '#d97706' : '#007FC4'}" stroke="#ffffff" stroke-width="1.5" />
              ${labelSvg}
            </g>
          `;
        })
        .join('');

      weightChartContent = `
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="実測体重の推移グラフ">
          ${gridLines}
          ${xLabels}
          ${areaPath}
          ${lineSvg}
          ${dotsSvg}
        </svg>
        ${measured.length === 1 ? '<div class="muted-text" style="margin-top:4px;font-size:11px;">※2日以上入力すると折れ線グラフがつながります</div>' : ''}
      `;
    }

    // --- 2. 摂取kcal vs 消費目安 (SVG) ---
    const kcalDaysWithIntake = series.filter(s => s.consumedKcal > 0);
    const avgKcal = kcalDaysWithIntake.length > 0
      ? Math.round(kcalDaysWithIntake.reduce((a, b) => a + b.consumedKcal, 0) / kcalDaysWithIntake.length)
      : 0;
    const avgTdee = profile.isConfigured
      ? Math.round(series.reduce((a, b) => a + (b.tdee || 0), 0) / series.length)
      : null;

    let kcalBadgeText = avgKcal > 0 ? `平均摂取 ${avgKcal.toLocaleString()}kcal` : '記録なし';
    if (avgKcal > 0 && avgTdee) {
      kcalBadgeText = `平均 ${avgKcal.toLocaleString()} / 消費 ${avgTdee.toLocaleString()}kcal (${formatSigned(avgKcal - avgTdee)})`;
    }

    const maxKcalVal = Math.max(
      1800,
      ...series.map(s => Math.max(s.consumedKcal, s.tdee || 0))
    );
    const kMax = Math.ceil(maxKcalVal / 500) * 500;
    const kMid = Math.round(kMax / 2);
    const barSlot = plotW / n;
    const barW = Math.max(4, Math.min(22, barSlot * 0.62));
    const yKcal = val => padT + plotH - (Math.min(kMax, Math.max(0, val)) / kMax) * plotH;

    const kGridLines = [0, kMid, kMax]
      .map(val => {
        const y = yKcal(val).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e5e7eb" stroke-width="1" stroke-dasharray="${val === 0 ? '' : '3 3'}" />
          <text x="${padL - 4}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="#6b7280">${val}</text>
        `;
      })
      .join('');

    const kXLabels = series
      .map((pt, idx) => {
        const show = reviewRange === 7 || idx === 0 || idx === 7 || idx === 14 || idx === 21 || idx === n - 1;
        if (!show) return '';
        const cx = padL + idx * barSlot + barSlot / 2;
        return `<text x="${cx.toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="9.5" fill="#6b7280">${pt.label}</text>`;
      })
      .join('');

    const barsSvg = series
      .map((pt, idx) => {
        const bx = padL + idx * barSlot + (barSlot - barW) / 2;
        const by = yKcal(pt.consumedKcal);
        const bh = Math.max(0, padT + plotH - by);
        const isSelected = pt.ymd === reviewDate;
        const overTdee = pt.tdee && pt.consumedKcal > pt.tdee;
        const fill = pt.consumedKcal === 0
          ? '#e5e7eb'
          : overTdee ? '#d97706' : '#007FC4';
        const selBg = isSelected
          ? `<rect x="${(padL + idx * barSlot).toFixed(1)}" y="${padT}" width="${barSlot.toFixed(1)}" height="${plotH}" fill="rgba(0, 127, 196, 0.08)" rx="2" />`
          : '';
        const valLabel = reviewRange === 7 && pt.consumedKcal > 0
          ? `<text x="${(bx + barW / 2).toFixed(1)}" y="${Math.max(10, by - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#374151">${pt.consumedKcal}</text>`
          : '';
        return `
          <g data-chart-date="${pt.ymd}" style="cursor:pointer">
            ${selBg}
            <rect x="${bx.toFixed(1)}" y="${(pt.consumedKcal === 0 ? padT + plotH - 2 : by).toFixed(1)}" width="${barW.toFixed(1)}" height="${(pt.consumedKcal === 0 ? 2 : bh).toFixed(1)}" rx="2.5" fill="${fill}" opacity="${isSelected ? '1' : '0.85'}" />
            ${valLabel}
          </g>
        `;
      })
      .join('');

    let tdeeLineSvg = '';
    if (profile.isConfigured) {
      const tdeePoints = series
        .map((pt, idx) => `${(padL + idx * barSlot + barSlot / 2).toFixed(1)},${yKcal(pt.tdee).toFixed(1)}`)
        .join(' ');
      tdeeLineSvg = `<polyline points="${tdeePoints}" fill="none" stroke="#4f46e5" stroke-width="1.8" stroke-dasharray="4 3" />`;
    }

    const kcalChartContent = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="摂取カロリーと消費目安の推移グラフ">
        ${kGridLines}
        ${kXLabels}
        ${barsSvg}
        ${tdeeLineSvg}
      </svg>
      <div class="chart-legend">
        <span><i class="legend-dot" style="background:#007FC4"></i>摂取kcal (目安内)</span>
        ${profile.isConfigured ? '<span><i class="legend-dot" style="background:#4f46e5"></i>消費目安 (TDEE)</span>' : ''}
        <span><i class="legend-dot" style="background:#d97706"></i>消費目安超過 / 選択日</span>
      </div>
    `;

    bodyEl.innerHTML = `
      <div class="chart-block">
        <div class="chart-head-row">
          <span class="chart-title">実測体重 (kg)</span>
          <span class="chart-stat-badge">${escapeHtml(weightBadgeText)}</span>
        </div>
        ${weightChartContent}
      </div>
      <div class="chart-block">
        <div class="chart-head-row">
          <span class="chart-title">摂取kcal 推移（棒タップで日選択）</span>
          <span class="chart-stat-badge">${escapeHtml(kcalBadgeText)}</span>
        </div>
        ${kcalChartContent}
      </div>
    `;
  }

  function renderReviewView() {
    renderReviewCharts();
    const dateList = getReviewDateList();
    document.getElementById('review-date-input').value = reviewDate;
    document.getElementById('review-days-count').textContent = `${dateList.length}日分`;

    const stripEl = document.getElementById('review-day-cards');
    stripEl.innerHTML = dateList
      .map(ymd => {
        const log = state.logs[ymd];
        const stats = log
          ? computeDayStats(log)
          : (() => {
              const p = getPatternById(state.lastUsedPatternId) || state.patterns[0];
              const t = getPatternTotals(p);
              return {
                pattern: p,
                totalItems: p.items.length,
                doneCount: 0,
                partialCount: 0,
                consumed: { kcal: 0, p: 0, f: 0, c: 0 },
                target: t
              };
            })();
        const isActive = ymd === reviewDate;
        const rate = stats.totalItems > 0 ? Math.round(((stats.doneCount + stats.partialCount * 0.5) / stats.totalItems) * 100) : 0;
        const profile = getProfile();
        const weightInfo = resolveWeightForDate(ymd);
        let balanceTag = '';
        if (profile.isConfigured) {
          const body = computeBodyTargets(weightInfo.weightKg, profile);
          const diff = stats.consumed.kcal - body.tdee;
          balanceTag = ` ・ 収支${formatSigned(diff)}`;
        }
        const weightTag = weightInfo.isDirect ? ` (${formatNum(weightInfo.weightKg)}kg)` : '';

        return `
          <button type="button" class="review-day-card ${isActive ? 'active' : ''}" data-review-date="${ymd}">
            <div class="rd-date">${formatDisplayDate(ymd)}${weightTag}</div>
            <div class="rd-pattern">${escapeHtml(stats.pattern.name)}</div>
            <div class="rd-stats">
              <span>${stats.doneCount}/${stats.totalItems}項目 (${rate}%)</span>
              <span>${stats.consumed.kcal}kcal</span>
            </div>
            <div class="rd-pfc">P${formatNum(stats.consumed.p)} F${formatNum(stats.consumed.f)} C${formatNum(stats.consumed.c)}${balanceTag}</div>
          </button>
        `;
      })
      .join('');

    renderReviewDetail();
  }

  function renderReviewDetail() {
    const detailEl = document.getElementById('review-detail-section');
    const log = state.logs[reviewDate] || null;
    const stats = log
      ? computeDayStats(log)
      : (() => {
          const p = getPatternById(state.lastUsedPatternId) || state.patterns[0];
          const t = getPatternTotals(p);
          return {
            pattern: p,
            totalItems: p.items.length,
            doneCount: 0,
            partialCount: 0,
            missedCount: 0,
            pendingCount: p.items.length,
            consumed: { kcal: 0, p: 0, f: 0, c: 0 },
            target: { kcal: Math.round(t.kcal), p: round1(t.p), f: round1(t.f), c: round1(t.c) }
          };
        })();

    const rate = stats.totalItems > 0 ? Math.round((stats.doneCount / stats.totalItems) * 100) : 0;

    const noteHtml = log && (log.dailyNote || '').trim()
      ? `<div class="review-daily-note-box"><strong>📝 1日のメモ:</strong>\n${escapeHtml(log.dailyNote)}</div>`
      : '';

    const profile = getProfile();
    const weightInfo = resolveWeightForDate(reviewDate);
    let bodyBalanceHtml = '';
    if (profile.isConfigured) {
      const body = computeBodyTargets(weightInfo.weightKg, profile);
      const consumedDiff = stats.consumed.kcal - body.tdee;
      const planDiff = stats.target.kcal - body.tdee;
      const pDiff = round1(stats.consumed.p - body.p);
      const weightLabel = weightInfo.isDirect ? `${formatNum(body.weightKg)}kg` : `${formatNum(body.weightKg)}kg (参照)`;
      bodyBalanceHtml = `
        <div class="review-body-balance-box">
          <div>⚖️ <strong>体重 ${weightLabel}</strong> → 消費目安 <strong>${body.tdee.toLocaleString()}kcal</strong>（基礎代謝 ${body.bmr.toLocaleString()}kcal）</div>
          <div>エネルギー差: 実摂取 <strong>${formatSigned(consumedDiff, 'kcal')}</strong> ／ メニュー予定 <strong>${formatSigned(planDiff, 'kcal')}</strong> ｜ P目安 ${formatNum(body.p)}g（実摂取差 ${formatSigned(pDiff, 'g')}）</div>
        </div>
      `;
    } else if (weightInfo.isDirect) {
      bodyBalanceHtml = `<div class="review-body-balance-box">⚖️ 記録体重: <strong>${formatNum(weightInfo.weightKg)}kg</strong>（身体設定を行うと消費kcal差を表示できます）</div>`;
    }

    const statusSummaryText = `達成 ${stats.doneCount} ・ 一部 ${stats.partialCount} ・ 未達/未食 ${stats.missedCount + stats.pendingCount}`;

    const summaryCardHtml = `
      <div class="review-summary-card">
        <div class="review-summary-head">
          <div>
            <h2 class="review-date-heading">${formatDisplayDate(reviewDate)}</h2>
            <div class="review-pattern-sub">${escapeHtml(stats.pattern.name)}（${statusSummaryText}）</div>
          </div>
          <button type="button" id="btn-jump-edit-day" class="primary-btn compact-btn">この日を編集</button>
        </div>

        <div class="review-metrics-row">
          <div>
            <span class="rm-label">達成率</span>
            <span class="rm-val">${rate}%</span>
          </div>
          <div>
            <span class="rm-label">摂取kcal</span>
            <span class="rm-val">${stats.consumed.kcal}</span>
          </div>
          <div>
            <span class="rm-label">P / F</span>
            <span class="rm-val">${formatNum(stats.consumed.p)} / ${formatNum(stats.consumed.f)}</span>
          </div>
          <div>
            <span class="rm-label">炭水化物 C</span>
            <span class="rm-val">${formatNum(stats.consumed.c)}g</span>
          </div>
        </div>

        ${bodyBalanceHtml}

        <div class="review-filter-bar">
          <button type="button" class="filter-chip ${reviewFilter === 'all' ? 'active' : ''}" data-filter="all">全項目 (${stats.totalItems})</button>
          <button type="button" class="filter-chip ${reviewFilter === 'attention' ? 'active' : ''}" data-filter="attention">未達・一部・メモのみ</button>
        </div>

        ${noteHtml}
      </div>
    `;

    // 全項目一覧（時間帯ごと）
    let shownItemCount = 0;
    const combinedItems = log ? getCombinedItemsForLog(log) : (stats.pattern.items || []);
    const slotsHtml = MEAL_SLOTS.map(slot => {
      const slotItems = combinedItems.filter(it => it.slot === slot.id);
      if (slotItems.length === 0) return '';

      const filtered = slotItems.filter(it => {
        if (reviewFilter === 'all') return true;
        const entry = getEntry(log, it.id);
        return entry.status !== 'done' || (entry.memo && entry.memo.trim() !== '');
      });
      if (filtered.length === 0) return '';

      shownItemCount += filtered.length;

      const rowsHtml = filtered
        .map(item => {
          const entry = getEntry(log, item.id);
          let pillClass = 'pill-pending';
          let pillText = '⬜ 未食';
          let effectiveRatio = 0;

          if (entry.status === 'done') {
            effectiveRatio = typeof entry.ratio === 'number' ? entry.ratio : 1;
            pillClass = 'pill-done';
            pillText = effectiveRatio === 1 ? '✅ 食べた' : `✅ ${formatNum(effectiveRatio)}人前`;
          } else if (entry.status === 'partial') {
            pillClass = 'pill-partial';
            effectiveRatio = typeof entry.ratio === 'number' ? entry.ratio : 0.5;
            pillText = `🔶 ${formatNum(effectiveRatio)}人前`;
          } else if (entry.status === 'missed') {
            pillClass = 'pill-missed';
            pillText = '❌ 未達';
            effectiveRatio = 0;
          }

          const actualKcal = Math.round((Number(item.kcal) || 0) * effectiveRatio);
          const actualP = formatNum((Number(item.p) || 0) * effectiveRatio);
          const actualF = formatNum((Number(item.f) || 0) * effectiveRatio);
          const actualC = formatNum((Number(item.c) || 0) * effectiveRatio);
          const memoHtml = entry.memo
            ? `<div class="review-item-memo">💬 ${escapeHtml(entry.memo)}</div>`
            : '';

          let sourceTag = '';
          if (item.source === 'joyfull') {
            sourceTag = `<span class="item-source-tag">Joyfull</span> `;
          } else if (item.source === 'ringerhut') {
            sourceTag = `<span class="item-source-tag tag-ringerhut">リンガーハット</span> `;
          } else if (item.source === 'custom') {
            sourceTag = `<span class="item-source-tag tag-custom">${escapeHtml(item.shopLabel || 'マイ外食')}</span> `;
          }

          return `
            <div class="review-item-row">
              <div class="review-item-top">
                <div class="review-item-name">${sourceTag}${escapeHtml(item.name)}</div>
                <span class="status-pill ${pillClass}">${pillText}</span>
              </div>
              <div class="review-item-meta">
                1人前: ${Math.round(item.kcal)}kcal (P${formatNum(item.p)} / F${formatNum(item.f)} / C${formatNum(item.c)})
                ${effectiveRatio > 0 && effectiveRatio !== 1 ? ` → 実摂取: <strong>${actualKcal}kcal</strong> (P${actualP}/F${actualF}/C${actualC})` : ''}
              </div>
              ${memoHtml}
            </div>
          `;
        })
        .join('');

      return `
        <section class="review-slot-card">
          <div class="meal-card-header">
            <div class="meal-title-wrap">
              <span class="meal-icon">${slot.icon}</span>
              <h3 class="meal-title">${escapeHtml(slot.label)}</h3>
            </div>
            <span class="muted-text">${filtered.length}項目</span>
          </div>
          <div>${rowsHtml}</div>
        </section>
      `;
    }).join('');

    const emptyNotice = shownItemCount === 0
      ? '<div class="empty-state">該当する項目はありません（すべて達成しています）。</div>'
      : '';

    detailEl.innerHTML = summaryCardHtml + slotsHtml + emptyNotice;
  }

  // --- タブ3: パターン管理 レンダリング ---
  function renderPatternsView() {
    const listEl = document.getElementById('patterns-list');
    listEl.innerHTML = state.patterns
      .map(p => {
        const totals = getPatternTotals(p);
        const slotTags = MEAL_SLOTS.map(slot => {
          const count = (p.items || []).filter(i => i.slot === slot.id).length;
          return count > 0 ? `<span class="pm-slot-tag">${slot.icon} ${slot.label} ${count}品</span>` : '';
        }).join('');

        return `
          <article class="pattern-manage-card">
            <div class="pm-head">
              <div>
                <h2 class="pm-title">${escapeHtml(p.name)}</h2>
                <div class="pm-meta">
                  合計 <strong>${Math.round(totals.kcal).toLocaleString()} kcal</strong> /
                  P:${formatNum(totals.p)}g ・ F:${formatNum(totals.f)}g ・ C:${formatNum(totals.c)}g
                </div>
              </div>
            </div>
            <div class="pm-slots-summary">${slotTags || '<span class="muted-text">品目なし</span>'}</div>
            <div class="pm-actions">
              <button type="button" class="secondary-btn compact-btn" data-action="edit-pattern" data-pattern-id="${escapeHtml(p.id)}">編集</button>
              <button type="button" class="secondary-btn compact-btn" data-action="duplicate-pattern" data-pattern-id="${escapeHtml(p.id)}">複製作成</button>
              <button type="button" class="danger-outline-btn compact-btn" data-action="delete-pattern" data-pattern-id="${escapeHtml(p.id)}">削除</button>
            </div>
          </article>
        `;
      })
      .join('');

    renderManageProfileSummary();
  }

  function renderManageProfileSummary() {
    const el = document.getElementById('manage-profile-summary');
    if (!el) return;
    const profile = getProfile();
    if (!profile.isConfigured) {
      el.innerHTML = '未設定です。「設定を編集」から身長・体重・活動レベルを登録すると、毎日の必要エネルギー量・PFC目安との差が自動表示されます。';
      return;
    }
    const latestWeight = resolveWeightForDate(getTodayYmd()).weightKg;
    const body = computeBodyTargets(latestWeight, profile);
    const sexLabel = profile.sex === 'female' ? '女性' : '男性';
    const act = ACTIVITY_LEVELS.find(a => Number(a.value) === Number(profile.activityFactor));
    el.innerHTML = `
      <div>身長 <strong>${formatNum(profile.heightCm)}cm</strong> ／ 最新参照体重 <strong>${formatNum(latestWeight)}kg</strong> ／ ${profile.age}歳・${sexLabel}</div>
      <div>活動レベル: ${escapeHtml(act ? act.label : `×${profile.activityFactor}`)}</div>
      <div>基礎代謝 <strong>${body.bmr.toLocaleString()}kcal</strong> → 消費目安 <strong>${body.tdee.toLocaleString()}kcal</strong>（P目安 ${formatNum(body.p)}g / F目安 ${formatNum(body.f)}g / C目安 ${formatNum(body.c)}g）</div>
    `;
  }

  // --- 身体データ設定モーダル ---
  function openProfileModal() {
    const profile = getProfile();
    const currentWeight = resolveWeightForDate(selectedDate).weightKg;
    profileDraftSex = profile.sex === 'female' ? 'female' : 'male';

    document.getElementById('prof-height').value = profile.heightCm;
    document.getElementById('prof-base-weight').value = profile.isConfigured ? profile.baseWeightKg : currentWeight;
    document.getElementById('prof-age').value = profile.age;
    document.getElementById('prof-protein-per-kg').value = String(profile.proteinPerKg);
    document.getElementById('prof-fat-percent').value = String(profile.fatPercent);

    const actSelect = document.getElementById('prof-activity');
    actSelect.innerHTML = ACTIVITY_LEVELS.map(
      a => `<option value="${a.value}" ${Number(a.value) === Number(profile.activityFactor) ? 'selected' : ''}>${escapeHtml(a.label)}</option>`
    ).join('');

    updateProfileSexUI();
    updateProfileLivePreview();
    document.getElementById('profile-modal-backdrop').hidden = false;
  }

  function updateProfileSexUI() {
    document.querySelectorAll('#prof-sex-toggle .sex-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sex === profileDraftSex);
    });
  }

  function readProfileFormValues() {
    return {
      isConfigured: true,
      heightCm: Math.max(100, Math.min(230, Number(document.getElementById('prof-height').value) || 170)),
      baseWeightKg: Math.max(25, Math.min(250, Number(document.getElementById('prof-base-weight').value) || 65)),
      age: Math.max(10, Math.min(110, Math.round(Number(document.getElementById('prof-age').value) || 30))),
      sex: profileDraftSex,
      activityFactor: Number(document.getElementById('prof-activity').value) || 1.55,
      proteinPerKg: Number(document.getElementById('prof-protein-per-kg').value) || 1.8,
      fatPercent: Number(document.getElementById('prof-fat-percent').value) || 25
    };
  }

  function updateProfileLivePreview() {
    const draft = readProfileFormValues();
    const previewWeight = state.logs[selectedDate]?.weightKg || draft.baseWeightKg;
    const body = computeBodyTargets(previewWeight, draft);
    document.getElementById('profile-live-preview').innerHTML = `
      基礎代謝 <strong>${body.bmr.toLocaleString()}</strong>kcal → 消費目安 <strong>${body.tdee.toLocaleString()}</strong>kcal<br>
      目安PFC (${formatNum(body.weightKg)}kg): P<strong>${formatNum(body.p)}</strong>g / F<strong>${formatNum(body.f)}</strong>g / C<strong>${formatNum(body.c)}</strong>g
    `;
  }

  function closeProfileModal() {
    document.getElementById('profile-modal-backdrop').hidden = true;
  }

  function saveProfileModal() {
    state.profile = readProfileFormValues();
    saveState();
    closeProfileModal();
    renderRecordView();
    if (activeTab === 'patterns') renderPatternsView();
    if (activeTab === 'review') renderReviewView();
    showToast('身体設定を保存しました');
  }

  // --- パターン作成・編集モーダル ---
  function openPatternModal(mode, sourcePattern = null) {
    if (mode === 'create') {
      editingPatternDraft = {
        mode: 'create',
        pattern: {
          id: uid('pattern'),
          name: '',
          description: '',
          isDefault: false,
          items: [
            { id: uid('item'), slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 }
          ]
        }
      };
      document.getElementById('pattern-modal-title').textContent = '新規パターン作成';
    } else if (mode === 'duplicate' && sourcePattern) {
      const cloned = cloneDeep(sourcePattern);
      cloned.id = uid('pattern');
      cloned.name = `${sourcePattern.name} (コピー)`;
      cloned.isDefault = false;
      cloned.items = (cloned.items || []).map(it => ({ ...it, id: uid('item') }));
      editingPatternDraft = { mode: 'create', pattern: cloned };
      document.getElementById('pattern-modal-title').textContent = 'パターンを複製して作成';
    } else if (mode === 'edit' && sourcePattern) {
      editingPatternDraft = { mode: 'edit', pattern: cloneDeep(sourcePattern) };
      document.getElementById('pattern-modal-title').textContent = 'パターンを編集';
    }

    document.getElementById('edit-pattern-name').value = editingPatternDraft.pattern.name;
    document.getElementById('edit-pattern-desc').value = editingPatternDraft.pattern.description || '';
    renderPatternEditorBody();
    document.getElementById('pattern-modal-backdrop').hidden = false;
  }

  function renderPatternEditorBody() {
    if (!editingPatternDraft) return;
    const p = editingPatternDraft.pattern;
    const totals = getPatternTotals(p);

    document.getElementById('ed-kcal').textContent = Math.round(totals.kcal).toLocaleString();
    document.getElementById('ed-p').textContent = formatNum(totals.p);
    document.getElementById('ed-f').textContent = formatNum(totals.f);
    document.getElementById('ed-c').textContent = formatNum(totals.c);

    const container = document.getElementById('editor-slots-container');
    container.innerHTML = MEAL_SLOTS.map(slot => {
      const slotItems = p.items.filter(it => it.slot === slot.id);
      const itemsHtml = slotItems
        .map((item, idx) => `
          <div class="editor-item-card" data-item-id="${escapeHtml(item.id)}">
            <div class="editor-item-top">
              <input type="text" class="ed-item-name" value="${escapeHtml(item.name)}" placeholder="品目名（例：ご飯200g）" data-field="name" data-item-id="${escapeHtml(item.id)}">
              <button type="button" class="mini-btn" data-ed-action="move-up" data-item-id="${escapeHtml(item.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="上へ">↑</button>
              <button type="button" class="mini-btn" data-ed-action="move-down" data-item-id="${escapeHtml(item.id)}" ${idx === slotItems.length - 1 ? 'disabled' : ''} aria-label="下へ">↓</button>
              <button type="button" class="mini-btn danger" data-ed-action="remove-item" data-item-id="${escapeHtml(item.id)}" aria-label="削除">✕</button>
            </div>
            <div class="editor-macros-row">
              <div class="macro-input-wrap">
                <label>kcal</label>
                <input type="number" step="1" min="0" value="${Number(item.kcal) || 0}" data-field="kcal" data-item-id="${escapeHtml(item.id)}">
              </div>
              <div class="macro-input-wrap">
                <label>P (g)</label>
                <input type="number" step="0.1" min="0" value="${Number(item.p) || 0}" data-field="p" data-item-id="${escapeHtml(item.id)}">
              </div>
              <div class="macro-input-wrap">
                <label>F (g)</label>
                <input type="number" step="0.1" min="0" value="${Number(item.f) || 0}" data-field="f" data-item-id="${escapeHtml(item.id)}">
              </div>
              <div class="macro-input-wrap">
                <label>C (g)</label>
                <input type="number" step="0.1" min="0" value="${Number(item.c) || 0}" data-field="c" data-item-id="${escapeHtml(item.id)}">
              </div>
            </div>
          </div>
        `)
        .join('');

      return `
        <div class="editor-slot-box">
          <div class="editor-slot-head">
            <span class="editor-slot-title">${slot.icon} ${escapeHtml(slot.label)}</span>
            <span class="muted-text">${slotItems.length}品</span>
          </div>
          ${itemsHtml}
          <button type="button" class="add-item-btn" data-ed-action="add-item" data-slot="${slot.id}">＋ ${escapeHtml(slot.label)}に品目を追加</button>
        </div>
      `;
    }).join('');
  }

  function updateEditorTotalsOnly() {
    if (!editingPatternDraft) return;
    const totals = getPatternTotals(editingPatternDraft.pattern);
    document.getElementById('ed-kcal').textContent = Math.round(totals.kcal).toLocaleString();
    document.getElementById('ed-p').textContent = formatNum(totals.p);
    document.getElementById('ed-f').textContent = formatNum(totals.f);
    document.getElementById('ed-c').textContent = formatNum(totals.c);
  }

  function closePatternModal() {
    editingPatternDraft = null;
    document.getElementById('pattern-modal-backdrop').hidden = true;
  }

  function savePatternModal() {
    if (!editingPatternDraft) return;
    const name = document.getElementById('edit-pattern-name').value.trim();
    if (!name) {
      showToast('パターン名を入力してください');
      document.getElementById('edit-pattern-name').focus();
      return;
    }

    const p = editingPatternDraft.pattern;
    p.name = name;
    const desc = document.getElementById('edit-pattern-desc').value.trim();
    const totals = getPatternTotals(p);
    p.description = desc || `約${Math.round(totals.kcal).toLocaleString()}kcal / P:${formatNum(totals.p)}g / F:${formatNum(totals.f)}g / C:${formatNum(totals.c)}g`;
    p.items = p.items.filter(it => (it.name || '').trim() !== '');

    if (p.items.length === 0) {
      showToast('少なくとも1つ以上の品目を入力してください');
      return;
    }

    if (editingPatternDraft.mode === 'create') {
      state.patterns.push(p);
      showToast(`「${p.name}」を作成しました`);
    } else {
      const idx = state.patterns.findIndex(existing => existing.id === p.id);
      if (idx >= 0) {
        state.patterns[idx] = p;
      } else {
        state.patterns.push(p);
      }
      showToast(`「${p.name}」を更新しました`);
    }

    saveState();
    closePatternModal();
    renderPatternsView();
    if (activeTab === 'record') renderRecordView();
  }

  async function deletePattern(patternId) {
    if (state.patterns.length <= 1) {
      showToast('最後の1パターンは削除できません');
      return;
    }
    const target = getPatternById(patternId);
    if (!target) return;

    const ok = await askConfirm(
      'パターンを削除しますか？',
      `「${target.name}」を削除します。\n※過去の振り返り記録（スナップショット）は保持されます。`,
      '削除する',
      true
    );
    if (!ok) return;

    state.patterns = state.patterns.filter(p => p.id !== patternId);
    if (state.lastUsedPatternId === patternId) {
      state.lastUsedPatternId = state.patterns[0].id;
    }
    saveState();
    renderPatternsView();
    showToast(`「${target.name}」を削除しました`);
  }

  // --- JSON エクスポート / インポート / 初期復元 ---
  function exportJsonFile() {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meal-tracker-backup-${getTodayYmd()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('JSONファイルを書き出しました');
  }

  async function copyJsonClipboard() {
    const json = JSON.stringify(state, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showToast('JSONデータをコピーしました');
    } catch {
      showToast('コピーに失敗しました。エクスポートをご利用ください');
    }
  }

  function importJsonText(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || !Array.isArray(parsed.patterns) || typeof parsed.logs !== 'object') {
        showToast('データ形式が正しくありません');
        return false;
      }
      if (parsed.patterns.length === 0) {
        showToast('パターンが空のため復元できません');
        return false;
      }
      state = {
        version: 1,
        patterns: parsed.patterns,
        lastUsedPatternId: parsed.lastUsedPatternId || parsed.patterns[0].id,
        profile: { ...cloneDeep(DEFAULT_PROFILE), ...(parsed.profile || {}) },
        joyfullRecentIds: Array.isArray(parsed.joyfullRecentIds) ? parsed.joyfullRecentIds : [],
        customFoods: Array.isArray(parsed.customFoods) ? parsed.customFoods : [],
        logs: parsed.logs
      };
      saveState();
      renderPatternsView();
      renderRecordView();
      showToast('バックアップデータを復元しました');
      return true;
    } catch {
      showToast('JSONの読み込みに失敗しました');
      return false;
    }
  }

  async function restoreDefaultPatterns() {
    const ok = await askConfirm(
      '初期4パターンを再追加・復元しますか？',
      '初期搭載の4パターン（和風梅しそ・スパイシー・温活スープ＆雑炊・代謝維持1,800kcal）を初期状態に戻します。自分で新規作成したパターンや日々の記録は消えません。',
      '復元する'
    );
    if (!ok) return;

    const defaults = cloneDeep(window.DEFAULT_PATTERNS);
    const defaultIds = new Set(defaults.map(d => d.id));
    const customPatterns = state.patterns.filter(p => !defaultIds.has(p.id));
    state.patterns = [...defaults, ...customPatterns];
    saveState();
    renderPatternsView();
    showToast('初期4パターンを復元しました');
  }

  // --- イベントバインド ---
  function bindEvents() {
    // ボトムナビ
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // 日付変更
    document.getElementById('btn-prev-day').addEventListener('click', () => {
      selectedDate = addDays(selectedDate, -1);
      renderRecordView();
    });
    document.getElementById('btn-next-day').addEventListener('click', () => {
      selectedDate = addDays(selectedDate, 1);
      renderRecordView();
    });
    document.getElementById('btn-today-jump').addEventListener('click', () => {
      selectedDate = getTodayYmd();
      renderRecordView();
    });
    document.getElementById('record-date-input').addEventListener('change', e => {
      if (e.target.value) {
        selectedDate = e.target.value;
        renderRecordView();
      }
    });

    // パターン選択
    document.getElementById('pattern-select').addEventListener('change', e => {
      changePatternForSelectedDate(e.target.value);
    });
    document.getElementById('pattern-chips').addEventListener('click', e => {
      const chip = e.target.closest('.pattern-chip');
      if (chip) {
        changePatternForSelectedDate(chip.dataset.patternId);
      }
    });

    // チェックリスト操作（イベント委譲）
    document.getElementById('meal-sections-container').addEventListener('click', e => {
      const toggleBtn = e.target.closest('[data-action="toggle-item"]');
      if (toggleBtn) {
        toggleItemCheck(toggleBtn.dataset.itemId);
        return;
      }
      const editBtn = e.target.closest('[data-action="open-item-sheet"]');
      if (editBtn) {
        openItemSheet(editBtn.dataset.itemId);
        return;
      }
      const slotBtn = e.target.closest('[data-action="toggle-slot"]');
      if (slotBtn) {
        toggleSlotBatch(slotBtn.dataset.slot);
        return;
      }
      const joySlotBtn = e.target.closest('[data-action="open-joyfull-slot"]');
      if (joySlotBtn) {
        openJoyfullModal(joySlotBtn.dataset.slot);
      }
    });

    // 自由メモ自動保存
    const dailyNoteEl = document.getElementById('daily-note-input');
    const savePill = document.getElementById('save-status-pill');
    dailyNoteEl.addEventListener('input', () => {
      savePill.textContent = '入力中...';
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(() => {
        const log = getOrCreateDayLog(selectedDate);
        log.dailyNote = dailyNoteEl.value;
        log.updatedAt = new Date().toISOString();
        saveState();
        savePill.textContent = '自動保存済み';
      }, 300);
    });
    dailyNoteEl.addEventListener('blur', () => {
      clearTimeout(noteSaveTimer);
      const log = getOrCreateDayLog(selectedDate);
      log.dailyNote = dailyNoteEl.value;
      log.updatedAt = new Date().toISOString();
      saveState();
      savePill.textContent = '自動保存済み';
    });

    // 品目編集シート
    document.getElementById('item-sheet-close').addEventListener('click', closeItemSheet);
    document.getElementById('item-sheet-backdrop').addEventListener('click', e => {
      if (e.target.id === 'item-sheet-backdrop') closeItemSheet();
    });
    document.getElementById('item-status-buttons').addEventListener('click', e => {
      const btn = e.target.closest('.status-seg-btn');
      if (!btn || !editingItemContext) return;
      editingItemContext.status = btn.dataset.status;
      if (editingItemContext.status === 'done' && editingItemContext.ratio === 0) {
        editingItemContext.ratio = 1;
      } else if (editingItemContext.status === 'partial' && (editingItemContext.ratio === 0 || editingItemContext.ratio === 1)) {
        editingItemContext.ratio = 0.5;
      }
      updateItemSheetStatusUI();
    });
    document.getElementById('item-servings-input').addEventListener('input', e => {
      if (!editingItemContext) return;
      const raw = e.target.value.trim();
      if (raw === '') return;
      const num = Math.max(0, Math.min(10, Number(raw)));
      if (!Number.isNaN(num)) {
        editingItemContext.ratio = num;
        if (num !== 1 && editingItemContext.status === 'done') {
          editingItemContext.status = 'partial';
        }
        updateItemSheetStatusUI();
      }
    });
    document.getElementById('item-ratio-group').addEventListener('click', e => {
      const btn = e.target.closest('.ratio-chip');
      if (!btn || !editingItemContext) return;
      editingItemContext.ratio = Number(btn.dataset.ratio);
      if (editingItemContext.ratio !== 1 && editingItemContext.status === 'done') {
        editingItemContext.status = 'partial';
      } else if (editingItemContext.ratio === 1 && editingItemContext.status === 'partial') {
        editingItemContext.status = 'done';
      }
      updateItemSheetStatusUI();
    });
    document.getElementById('quick-memo-chips').addEventListener('click', e => {
      const chip = e.target.closest('.quick-memo-chip');
      if (!chip) return;
      const input = document.getElementById('item-memo-input');
      const current = input.value.trim();
      input.value = current ? `${current} / ${chip.dataset.memo}` : chip.dataset.memo;
      if (editingItemContext && editingItemContext.status === 'pending') {
        editingItemContext.status = 'partial';
        editingItemContext.ratio = 1;
        updateItemSheetStatusUI();
      }
    });
    document.getElementById('item-sheet-save').addEventListener('click', saveItemSheet);
    document.getElementById('item-sheet-delete').addEventListener('click', deleteEditingExtraItem);

    // 外食メニュー選択シート（ジョイフル・リンガーハット）
    document.getElementById('btn-open-joyfull').addEventListener('click', () => openJoyfullModal());
    document.getElementById('joyfull-modal-close').addEventListener('click', closeJoyfullModal);
    document.getElementById('joyfull-modal-done').addEventListener('click', closeJoyfullModal);
    document.getElementById('joyfull-modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'joyfull-modal-backdrop') closeJoyfullModal();
    });
    document.getElementById('shop-select-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.shop-tab-btn');
      if (!btn) return;
      activeShopId = btn.dataset.shop;
      joyfullCategory = 'all';
      document.querySelectorAll('#shop-select-tabs .shop-tab-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.shop === activeShopId);
      });
      document.getElementById('joyfull-modal-kicker').textContent = getRestaurantConfig(activeShopId).kicker;
      document.getElementById('custom-shop-toolbar').hidden = activeShopId !== 'custom';
      renderRestaurantCategoryOptions();
      renderJoyfullMenuList();
    });
    document.getElementById('joy-servings-chips').addEventListener('click', e => {
      const btn = e.target.closest('.joy-srv-chip');
      if (!btn) return;
      joyfullServings = Number(btn.dataset.srv) || 1;
      updateRestaurantServingsUI();
      renderJoyfullMenuList();
    });
    document.getElementById('joy-servings-input').addEventListener('input', e => {
      const raw = e.target.value.trim();
      if (raw === '') return;
      const num = Math.max(0.1, Math.min(10, Number(raw)));
      if (!Number.isNaN(num)) {
        joyfullServings = num;
        updateRestaurantServingsUI();
        renderJoyfullMenuList();
      }
    });
    document.getElementById('joy-slot-tabs').addEventListener('click', e => {
      const btn = e.target.closest('.joy-slot-btn');
      if (!btn) return;
      joyfullTargetSlot = btn.dataset.slot;
      updateJoyfullSlotTabs();
      renderJoyfullMenuList();
    });
    document.getElementById('joy-category-select').addEventListener('change', e => {
      joyfullCategory = e.target.value;
      renderJoyfullMenuList();
    });
    const joySearchInput = document.getElementById('joy-search-input');
    const joySearchClear = document.getElementById('joy-search-clear');
    joySearchInput.addEventListener('input', () => {
      joyfullSearchQuery = joySearchInput.value;
      joySearchClear.hidden = joyfullSearchQuery.trim() === '';
      renderJoyfullMenuList();
    });
    joySearchClear.addEventListener('click', () => {
      joyfullSearchQuery = '';
      joySearchInput.value = '';
      joySearchClear.hidden = true;
      renderJoyfullMenuList();
      joySearchInput.focus();
    });
    document.getElementById('joy-menu-list').addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-custom-id]');
      if (editBtn) {
        openCustomFoodModal(editBtn.dataset.editCustomId);
        return;
      }
      const addBtn = e.target.closest('.joy-add-btn');
      if (addBtn) {
        addJoyfullMenuItem(addBtn.dataset.joyId);
      }
    });

    // マイ外食登録モーダル
    document.getElementById('btn-add-custom-food').addEventListener('click', () => openCustomFoodModal());
    document.getElementById('custom-food-modal-close').addEventListener('click', closeCustomFoodModal);
    document.getElementById('cf-cancel-btn').addEventListener('click', closeCustomFoodModal);
    document.getElementById('custom-food-modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'custom-food-modal-backdrop') closeCustomFoodModal();
    });
    document.getElementById('cf-shop-presets').addEventListener('click', e => {
      const chip = e.target.closest('[data-shop-name]');
      if (chip) {
        document.getElementById('cf-shop').value = chip.dataset.shopName;
      }
    });
    document.getElementById('cf-save-btn').addEventListener('click', saveCustomFoodModal);
    document.getElementById('cf-delete-btn').addEventListener('click', deleteCustomFoodModal);

    // 振り返りタブ
    document.getElementById('review-date-input').addEventListener('change', e => {
      if (e.target.value) {
        reviewDate = e.target.value;
        renderReviewView();
      }
    });
    document.getElementById('review-day-cards').addEventListener('click', e => {
      const card = e.target.closest('.review-day-card');
      if (card) {
        reviewDate = card.dataset.reviewDate;
        renderReviewView();
      }
    });
    document.getElementById('review-detail-section').addEventListener('click', e => {
      const filterBtn = e.target.closest('.filter-chip');
      if (filterBtn) {
        reviewFilter = filterBtn.dataset.filter;
        renderReviewDetail();
        return;
      }
      if (e.target.id === 'btn-jump-edit-day') {
        selectedDate = reviewDate;
        switchTab('record');
      }
    });

    // パターン管理タブ
    document.getElementById('btn-new-pattern').addEventListener('click', () => openPatternModal('create'));
    document.getElementById('patterns-list').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const pid = btn.dataset.patternId;
      const pattern = getPatternById(pid);
      if (btn.dataset.action === 'edit-pattern' && pattern) {
        openPatternModal('edit', pattern);
      } else if (btn.dataset.action === 'duplicate-pattern' && pattern) {
        openPatternModal('duplicate', pattern);
      } else if (btn.dataset.action === 'delete-pattern') {
        deletePattern(pid);
      }
    });

    // パターン編集モーダル
    document.getElementById('pattern-modal-close').addEventListener('click', closePatternModal);
    document.getElementById('pattern-modal-cancel').addEventListener('click', closePatternModal);
    document.getElementById('pattern-modal-save').addEventListener('click', savePatternModal);
    document.getElementById('pattern-modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'pattern-modal-backdrop') closePatternModal();
    });

    document.getElementById('editor-slots-container').addEventListener('input', e => {
      if (!editingPatternDraft) return;
      const itemId = e.target.dataset.itemId;
      const field = e.target.dataset.field;
      if (!itemId || !field) return;
      const item = editingPatternDraft.pattern.items.find(it => it.id === itemId);
      if (!item) return;

      if (field === 'name') {
        item.name = e.target.value;
      } else {
        item[field] = Math.max(0, Number(e.target.value) || 0);
        updateEditorTotalsOnly();
      }
    });

    document.getElementById('editor-slots-container').addEventListener('click', e => {
      const btn = e.target.closest('[data-ed-action]');
      if (!btn || !editingPatternDraft) return;
      const action = btn.dataset.edAction;
      const items = editingPatternDraft.pattern.items;

      if (action === 'add-item') {
        items.push({
          id: uid('item'),
          slot: btn.dataset.slot,
          name: '',
          kcal: 0,
          p: 0,
          f: 0,
          c: 0
        });
        renderPatternEditorBody();
        return;
      }

      const itemId = btn.dataset.itemId;
      const targetIdx = items.findIndex(it => it.id === itemId);
      if (targetIdx < 0) return;

      if (action === 'remove-item') {
        items.splice(targetIdx, 1);
        renderPatternEditorBody();
      } else if (action === 'move-up' || action === 'move-down') {
        const slot = items[targetIdx].slot;
        const slotIndices = items
          .map((it, i) => (it.slot === slot ? i : -1))
          .filter(i => i >= 0);
        const posInSlot = slotIndices.indexOf(targetIdx);
        const swapPos = action === 'move-up' ? posInSlot - 1 : posInSlot + 1;
        if (swapPos >= 0 && swapPos < slotIndices.length) {
          const otherIdx = slotIndices[swapPos];
          [items[targetIdx], items[otherIdx]] = [items[otherIdx], items[targetIdx]];
          renderPatternEditorBody();
        }
      }
    });

    // バックアップ / インポート
    document.getElementById('btn-export-json').addEventListener('click', exportJsonFile);
    document.getElementById('btn-copy-json').addEventListener('click', copyJsonClipboard);
    document.getElementById('btn-restore-defaults').addEventListener('click', restoreDefaultPatterns);

    const importBackdrop = document.getElementById('import-modal-backdrop');
    document.getElementById('btn-open-import').addEventListener('click', () => {
      document.getElementById('import-text-input').value = '';
      document.getElementById('import-file-input').value = '';
      importBackdrop.hidden = false;
    });
    document.getElementById('import-modal-close').addEventListener('click', () => {
      importBackdrop.hidden = true;
    });
    document.getElementById('import-modal-cancel').addEventListener('click', () => {
      importBackdrop.hidden = true;
    });
    importBackdrop.addEventListener('click', e => {
      if (e.target.id === 'import-modal-backdrop') importBackdrop.hidden = true;
    });
    document.getElementById('import-file-input').addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.getElementById('import-text-input').value = String(reader.result || '');
      };
      reader.readAsText(file);
    });
    document.getElementById('import-modal-confirm').addEventListener('click', async () => {
      const raw = document.getElementById('import-text-input').value.trim();
      if (!raw) {
        showToast('JSONファイルまたはテキストを指定してください');
        return;
      }
      const ok = await askConfirm(
        'データを復元しますか？',
        '現在のパターンと記録データがインポートした内容に置き換わります。',
        '復元を実行'
      );
      if (!ok) return;
      if (importJsonText(raw)) {
        importBackdrop.hidden = true;
      }
    });

    // 確認ダイアログ
    document.getElementById('confirm-cancel-btn').addEventListener('click', () => closeConfirm(false));
    document.getElementById('confirm-ok-btn').addEventListener('click', () => closeConfirm(true));
    document.getElementById('confirm-modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'confirm-modal-backdrop') closeConfirm(false);
    });

    // 体重入力＆身体データ設定
    function applyWeightChange(rawVal, forceSyncInput = false) {
      const log = getOrCreateDayLog(selectedDate);
      if (rawVal === '' || rawVal === null || Number.isNaN(Number(rawVal))) {
        delete log.weightKg;
      } else {
        const clamped = Math.max(20, Math.min(250, round1(Number(rawVal))));
        log.weightKg = clamped;
        if (forceSyncInput) {
          document.getElementById('daily-weight-input').value = String(clamped);
        }
      }
      log.updatedAt = new Date().toISOString();
      saveState();
      renderBodyBalanceBlocks(log, computeDayStats(log));
    }

    const weightInputEl = document.getElementById('daily-weight-input');
    weightInputEl.addEventListener('input', () => {
      const val = weightInputEl.value.trim();
      if (val === '') {
        applyWeightChange('', false);
        return;
      }
      const num = Number(val);
      if (num >= 20 && num <= 250) {
        applyWeightChange(num, false);
      }
    });
    weightInputEl.addEventListener('blur', () => {
      const val = weightInputEl.value.trim();
      if (val !== '') {
        applyWeightChange(Number(val), true);
      }
    });

    document.getElementById('btn-weight-minus').addEventListener('click', () => {
      const base = resolveWeightForDate(selectedDate).weightKg;
      applyWeightChange(round1(base - 0.1), true);
    });
    document.getElementById('btn-weight-plus').addEventListener('click', () => {
      const base = resolveWeightForDate(selectedDate).weightKg;
      applyWeightChange(round1(base + 0.1), true);
    });
    document.getElementById('btn-weight-clear').addEventListener('click', () => {
      document.getElementById('daily-weight-input').value = '';
      applyWeightChange('', false);
      showToast('この日の実測体重をクリアしました');
    });

    // 振り返りトレンドグラフ
    document.getElementById('review-charts-card').addEventListener('click', e => {
      const rangeBtn = e.target.closest('.range-btn');
      if (rangeBtn) {
        reviewRange = Number(rangeBtn.dataset.range) || 7;
        renderReviewCharts();
        return;
      }
      const chartTarget = e.target.closest('[data-chart-date]');
      if (chartTarget) {
        reviewDate = chartTarget.dataset.chartDate;
        renderReviewView();
      }
    });

    document.getElementById('summary-balance-bar').addEventListener('click', openProfileModal);
    document.getElementById('btn-open-profile-from-weight').addEventListener('click', openProfileModal);
    document.getElementById('btn-open-profile-from-manage').addEventListener('click', openProfileModal);
    document.getElementById('body-gap-panel').addEventListener('click', e => {
      if (e.target.closest('[data-action="open-profile"]')) {
        openProfileModal();
      }
    });

    // 身体データ設定モーダル
    document.getElementById('profile-modal-close').addEventListener('click', closeProfileModal);
    document.getElementById('profile-modal-cancel').addEventListener('click', closeProfileModal);
    document.getElementById('profile-modal-save').addEventListener('click', saveProfileModal);
    document.getElementById('profile-modal-backdrop').addEventListener('click', e => {
      if (e.target.id === 'profile-modal-backdrop') closeProfileModal();
    });
    document.getElementById('prof-sex-toggle').addEventListener('click', e => {
      const btn = e.target.closest('.sex-btn');
      if (!btn) return;
      profileDraftSex = btn.dataset.sex;
      updateProfileSexUI();
      updateProfileLivePreview();
    });
    ['prof-height', 'prof-base-weight', 'prof-age', 'prof-activity', 'prof-protein-per-kg', 'prof-fat-percent'].forEach(id => {
      const el = document.getElementById(id);
      el.addEventListener('input', updateProfileLivePreview);
      el.addEventListener('change', updateProfileLivePreview);
    });
  }

  // --- 初期化 ---
  bindEvents();
  renderRecordView();

  // PWA Service Worker登録（HTTP/HTTPS配信時のみ）
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
