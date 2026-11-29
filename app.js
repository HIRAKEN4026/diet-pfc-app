(() => {
  "use strict";

  const STORAGE_KEY = "diet_pfc_tracker_v1";

  const DEFAULT_PRESETS = [
    { id: "p_01", name: "白米 200g", kcal: 312, p: 5.0, f: 0.6, c: 74.2 },
    { id: "p_02", name: "白米 100g", kcal: 156, p: 2.5, f: 0.3, c: 37.1 },
    { id: "p_03", name: "ザバス MILK PROTEIN 脂肪0 200ml", kcal: 102, p: 20.0, f: 0, c: 5.6 },
    { id: "p_04", name: "オイコス 脂肪0 プレーン無糖", kcal: 71, p: 12.0, f: 0, c: 5.5 },
    { id: "p_05", name: "ゆで卵 1個", kcal: 76, p: 6.5, f: 5.2, c: 0.2 },
    { id: "p_06", name: "鶏むね肉（皮なし）150g", kcal: 162, p: 34.5, f: 2.3, c: 0 },
    { id: "p_07", name: "サラダチキン 1個", kcal: 115, p: 24.0, f: 1.5, c: 1.0 },
    { id: "p_08", name: "冷奴 150g", kcal: 84, p: 7.4, f: 4.5, c: 3.0 },
    { id: "p_09", name: "納豆 1パック", kcal: 90, p: 7.4, f: 4.5, c: 5.4 },
    { id: "p_10", name: "ジョイフル 焼き鮭と椎茸の鰹節香る雑炊", kcal: 380, p: 16.0, f: 7.0, c: 62.0 },
    { id: "p_11", name: "ジョイフル ひとくちチキンステーキにんにく醤油・皮外しポテト残し目安", kcal: 310, p: 28.0, f: 12.0, c: 18.0 },
    { id: "p_12", name: "マック ビッグマック単品", kcal: 525, p: 25.9, f: 28.3, c: 41.8 },
    { id: "p_13", name: "ケンタッキー オリジナルチキン1P", kcal: 218, p: 18.1, f: 14.1, c: 4.2 },
    { id: "p_14", name: "リンガーハット 野菜たっぷり食べるスープ", kcal: 475, p: 18.5, f: 19.8, c: 54.2 },
    { id: "p_15", name: "広島お好み焼き 肉玉そばシングル・マヨなし目安", kcal: 680, p: 24.0, f: 22.0, c: 92.0 },
    { id: "p_16", name: "焼き牡蠣・蒸し牡蠣 6個目安", kcal: 80, p: 9.5, f: 2.5, c: 6.0 },
    { id: "p_17", name: "のり塩ポテチ 30g小皿分", kcal: 166, p: 1.5, f: 10.5, c: 16.3 }
  ];

  const EXERCISE_PRESETS = [
    { name: "有酸素運動 6METs・30分", mets: 6.0, minutes: 30, memo: "有酸素 30分" },
    { name: "筋トレセッション", mets: 5.0, minutes: 40, memo: "ウェイトトレーニング 40分" },
    { name: "ウォーキング 30分", mets: 3.5, minutes: 30, memo: "早歩き 30分" }
  ];

  const MEAL_LABELS = {
    breakfast: "朝",
    lunch: "昼",
    snack: "間食",
    dinner: "夜"
  };

  const MODE_META = {
    exercise: {
      label: "① 運動重視モード",
      desc: "筋トレ＋有酸素を毎日行う標準モード（TDEE − 970kcal / 安全下限 BMR×1.03）",
      targetDeficit: 970
    },
    balance: {
      label: "② 栄養と運動バランスモード",
      desc: "標準的な減量・維持向け（TDEE − 700kcal / 安全下限 BMR×1.05）",
      targetDeficit: 700
    },
    diet: {
      label: "③ 食事重視モード",
      desc: "運動休養日・疲労蓄積時向け（活動係数1.25再計算TDEE − 550kcal / 安全下限 BMR×1.03）",
      targetDeficit: 550
    }
  };

  const DEFAULT_TARGETS = { kcal: 1780, p: 150, f: 42, c: 190 };

  function getDefaultState() {
    return {
      profile: {
        heightCm: 167,
        weightKg: 98.0,
        bodyFatPct: 36.3,
        age: null,
        gender: "",
        activityLevel: 1.62,
        startWeightKg: 98.0,
        midGoalWeightKg: 89.0,
        finalGoalWeightKg: 85.0
      },
      mode: "exercise",
      linkMode: "intake_fixed",
      manualLock: false,
      targets: { ...DEFAULT_TARGETS },
      settings: {
        gasUrl: "",
        geminiApiKey: ""
      },
      logs: [],
      exercises: [],
      weights: [],
      presets: DEFAULT_PRESETS.map((p) => ({ ...p })),
      updatedAt: null
    };
  }

  // ==================== ユーティリティ ====================
  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function shiftDate(dateStr, deltaDays) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function genId(prefix = "id") {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function parseOptionalNumber(val) {
    if (val === null || val === undefined) return null;
    const str = String(val).trim();
    if (str === "") return null;
    const n = Number(str);
    return Number.isFinite(n) ? n : null;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNumber(n) {
    return Math.round(n).toLocaleString("ja-JP");
  }

  // ==================== 計算エンジン ====================
  function calcMetabolism(profile) {
    const weightKg = Number(profile.weightKg) || 98.0;
    const heightCm = Number(profile.heightCm) || 167;
    const bodyFatPct = parseOptionalNumber(profile.bodyFatPct);
    const activityLevel = Number(profile.activityLevel) || 1.62;

    if (bodyFatPct !== null && bodyFatPct > 0 && bodyFatPct < 70) {
      const lbm = weightKg * (1 - bodyFatPct / 100);
      const bmr = 370 + 21.6 * lbm;
      return {
        lbm,
        bmr,
        tdee: bmr * activityLevel,
        formula: "Katch-McArdle",
        usedFallback: false
      };
    }

    const parsedAge = parseOptionalNumber(profile.age);
    const age = parsedAge !== null ? parsedAge : 35;
    const gender = profile.gender === "female" ? "female" : "male";
    const usedFallback = parsedAge === null || (profile.gender !== "male" && profile.gender !== "female");
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    const bmr = gender === "female" ? base - 161 : base + 5;

    return {
      lbm: null,
      bmr,
      tdee: bmr * activityLevel,
      formula: "Mifflin-St Jeor",
      usedFallback
    };
  }

  function calcModeTargets(profile, mode) {
    const meta = calcMetabolism(profile);
    const weightKg = Number(profile.weightKg) || 98.0;
    const lbm = meta.lbm;

    let rawKcal;
    let floor;
    let p;
    let fRatio;
    let targetDeficit;

    if (mode === "balance") {
      rawKcal = meta.tdee - 700;
      floor = meta.bmr * 1.05;
      p = lbm !== null ? lbm * 2.2 : weightKg * 1.5;
      fRatio = 0.24;
      targetDeficit = 700;
    } else if (mode === "diet") {
      const recalcTdee = meta.bmr * 1.25;
      rawKcal = recalcTdee - 550;
      floor = meta.bmr * 1.03;
      p = lbm !== null ? lbm * 2.0 : weightKg * 1.4;
      fRatio = 0.21;
      targetDeficit = 550;
    } else {
      rawKcal = meta.tdee - 970;
      floor = meta.bmr * 1.03;
      p = lbm !== null ? lbm * 2.45 : weightKg * 1.6;
      fRatio = 0.21;
      targetDeficit = 970;
    }

    const kcal = Math.max(floor, rawKcal);
    const floorApplied = rawKcal < floor;
    const f = (kcal * fRatio) / 9;
    const c = Math.max(0, (kcal - p * 4 - f * 9) / 4);

    return {
      kcal: Math.round(kcal),
      p: Math.round(p),
      f: Math.round(f),
      c: Math.round(c),
      floorApplied,
      targetDeficit,
      meta
    };
  }

  function calcMetsKcal(weightKg, mets, minutes) {
    return Math.round((Number(weightKg) || 98.0) * (Number(mets) || 0) * ((Number(minutes) || 0) / 60) * 1.05);
  }

  function getLatestWeightEntry(weights = state.weights) {
    if (!Array.isArray(weights) || weights.length === 0) return null;
    const sorted = [...weights].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return sorted[0];
  }

  function calcDailyBalance(dateStr) {
    const meta = calcMetabolism(state.profile);
    const modeCalc = calcModeTargets(state.profile, state.mode);
    const bmr = Math.round(meta.bmr);
    const dailyActivity = Math.round(meta.bmr * (Number(state.profile.activityLevel) <= 1.2 ? 0.20 : 0.25));

    const dayExercises = state.exercises.filter((e) => e.date === dateStr);
    const exerciseKcal = dayExercises.reduce((sum, e) => sum + (Number(e.kcal) || 0), 0);
    const totalBurn = bmr + dailyActivity + exerciseKcal;

    const dayLogs = state.logs.filter((l) => l.date === dateStr);
    const intake = dayLogs.reduce(
      (acc, l) => {
        acc.kcal += Number(l.kcal) || 0;
        acc.p += Number(l.p) || 0;
        acc.f += Number(l.f) || 0;
        acc.c += Number(l.c) || 0;
        return acc;
      },
      { kcal: 0, p: 0, f: 0, c: 0 }
    );

    const deficit = Math.round(intake.kcal - totalBurn);

    let effectiveKcalTarget = Number(state.targets.kcal) || 1780;
    if (state.linkMode === "deficit_fixed") {
      const floor = Math.round(meta.bmr * 1.03);
      effectiveKcalTarget = Math.max(floor, Math.round(totalBurn - modeCalc.targetDeficit));
    }

    return {
      meta,
      modeCalc,
      bmr,
      dailyActivity,
      exerciseKcal: Math.round(exerciseKcal),
      totalBurn,
      intake: {
        kcal: Math.round(intake.kcal),
        p: round1(intake.p),
        f: round1(intake.f),
        c: round1(intake.c)
      },
      deficit,
      effectiveKcalTarget,
      dayExercises,
      dayLogs
    };
  }

  // ==================== 状態管理 & 永続化 ====================
  let state = loadState();
  let selectedDate = todayStr();
  let activeTab = "dashboard";
  let activeMeal = "breakfast";
  let showAllMeals = false;
  let aiMode = "ocr";
  let chartRange = "30";
  let weightChartInstance = null;
  let syncTimer = null;

  function loadState() {
    const base = getDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return normalizeState(parsed, base);
    } catch (e) {
      return base;
    }
  }

  function normalizeState(parsed, base = getDefaultState()) {
    const p = parsed.profile || {};
    const t = parsed.targets || {};
    const s = parsed.settings || {};
    return {
      profile: {
        heightCm: Number(p.heightCm) || base.profile.heightCm,
        weightKg: Number(p.weightKg) || base.profile.weightKg,
        bodyFatPct: p.bodyFatPct === "" ? null : (p.bodyFatPct === undefined ? base.profile.bodyFatPct : parseOptionalNumber(p.bodyFatPct)),
        age: parseOptionalNumber(p.age),
        gender: p.gender === "male" || p.gender === "female" ? p.gender : "",
        activityLevel: Number(p.activityLevel) || base.profile.activityLevel,
        startWeightKg: Number(p.startWeightKg) || base.profile.startWeightKg,
        midGoalWeightKg: Number(p.midGoalWeightKg) || base.profile.midGoalWeightKg,
        finalGoalWeightKg: Number(p.finalGoalWeightKg) || base.profile.finalGoalWeightKg
      },
      mode: MODE_META[parsed.mode] ? parsed.mode : "exercise",
      linkMode: parsed.linkMode === "deficit_fixed" ? "deficit_fixed" : "intake_fixed",
      manualLock: Boolean(parsed.manualLock),
      targets: {
        kcal: Number(t.kcal) > 0 ? Math.round(Number(t.kcal)) : base.targets.kcal,
        p: Number(t.p) > 0 ? Math.round(Number(t.p)) : base.targets.p,
        f: Number(t.f) > 0 ? Math.round(Number(t.f)) : base.targets.f,
        c: Number(t.c) >= 0 && t.c !== undefined && t.c !== null ? Math.round(Number(t.c)) : base.targets.c
      },
      settings: {
        gasUrl: typeof s.gasUrl === "string" ? s.gasUrl.trim() : "",
        geminiApiKey: typeof s.geminiApiKey === "string" ? s.geminiApiKey.trim() : ""
      },
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      exercises: Array.isArray(parsed.exercises) ? parsed.exercises : [],
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      presets: Array.isArray(parsed.presets) && parsed.presets.length > 0 ? parsed.presets : base.presets,
      updatedAt: parsed.updatedAt || null
    };
  }

  function saveState({ sync = true } = {}) {
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast("ローカル保存に失敗しました（容量上限の可能性があります）", { isError: true });
    }
    if (sync && state.settings.gasUrl) {
      scheduleGasSync();
    }
  }

  function setSyncIndicator(status, text) {
    const dot = document.getElementById("sync-status-dot");
    const label = document.getElementById("sync-status-text");
    if (!dot || !label) return;
    dot.className = "sync-dot" + (status ? ` ${status}` : "");
    label.textContent = text;
  }

  function scheduleGasSync() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      pushToGas({ silent: true });
    }, 800);
  }

  // ==================== GAS 双方向同期 ====================
  async function pullFromGas({ silent = false } = {}) {
    const url = state.settings.gasUrl;
    if (!url) {
      if (!silent) showToast("設定画面でGAS WebアプリURLを入力してください", { isError: true });
      return false;
    }

    setSyncIndicator("syncing", "取得中...");
    try {
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=getAll&t=${Date.now()}`, { method: "GET" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || data.ok === false) throw new Error(data?.error || "取得エラー");

      const hasRemoteData =
        (Array.isArray(data.logs) && data.logs.length > 0) ||
        (Array.isArray(data.exercises) && data.exercises.length > 0) ||
        (Array.isArray(data.weights) && data.weights.length > 0) ||
        (Array.isArray(data.presets) && data.presets.length > 0) ||
        Boolean(data.meta && data.meta.updatedAt);

      if (hasRemoteData) {
        if (Array.isArray(data.logs)) state.logs = data.logs;
        if (Array.isArray(data.exercises)) state.exercises = data.exercises;
        if (Array.isArray(data.weights)) state.weights = data.weights;
        if (Array.isArray(data.presets) && data.presets.length > 0) state.presets = data.presets;
        if (data.profile && typeof data.profile === "object") {
          state.profile = { ...state.profile, ...data.profile };
        }
        if (data.targets && typeof data.targets === "object") {
          state.targets = { ...state.targets, ...data.targets };
        }
        if (data.meta && typeof data.meta === "object") {
          if (MODE_META[data.meta.mode]) state.mode = data.meta.mode;
          if (data.meta.linkMode) state.linkMode = data.meta.linkMode;
          if (typeof data.meta.manualLock === "boolean") state.manualLock = data.meta.manualLock;
        }
        saveState({ sync: false });
        renderAll();
        setSyncIndicator("ok", "GAS同期済み");
        if (!silent) showToast("スプレッドシートからデータを取得しました");
      } else {
        setSyncIndicator("ok", "GAS接続済み（新規シート）");
        if (!silent) showToast("シートが空のため現在のローカルデータを維持しました");
      }
      return true;
    } catch (err) {
      setSyncIndicator("err", "同期エラー");
      if (!silent) showToast(`GAS取得エラー: ${err.message}`, { isError: true });
      return false;
    }
  }

  async function pushToGas({ silent = false } = {}) {
    const url = state.settings.gasUrl;
    if (!url) {
      if (!silent) showToast("設定画面でGAS WebアプリURLを入力してください", { isError: true });
      return false;
    }

    setSyncIndicator("syncing", "同期中...");
    const payload = {
      action: "syncAll",
      logs: state.logs,
      exercises: state.exercises,
      weights: state.weights,
      presets: state.presets,
      profile: state.profile,
      targets: state.targets,
      meta: {
        mode: state.mode,
        linkMode: state.linkMode,
        manualLock: state.manualLock,
        updatedAt: new Date().toISOString()
      }
    };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();
      if (result && result.ok === false) throw new Error(result.error || "保存エラー");

      setSyncIndicator("ok", `同期完了 ${new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}`);
      if (!silent) showToast("スプレッドシートへ同期しました");
      return true;
    } catch (err) {
      setSyncIndicator("err", "送信エラー");
      if (!silent) showToast(`GAS送信エラー: ${err.message}`, { isError: true });
      return false;
    }
  }

  // ==================== トースト通知 ====================
  function showToast(message, { isError = false, actionText = "", onAction = null, duration = 3500 } = {}) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast" + (isError ? " is-error" : "");
    const span = document.createElement("span");
    span.textContent = message;
    toast.appendChild(span);

    if (actionText && typeof onAction === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-ghost btn-xs";
      btn.textContent = actionText;
      btn.addEventListener("click", () => {
        onAction();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, duration);
  }

  // ==================== レンダリング ====================
  function renderAll() {
    renderHeaderDate();
    renderDashboard();
    renderMealsView();
    renderWeightView();
    updateSyncStatusText();
  }

  function updateSyncStatusText() {
    if (!state.settings.gasUrl) {
      setSyncIndicator("", "ローカル保存");
    }
  }

  function renderHeaderDate() {
    const picker = document.getElementById("date-picker");
    if (picker && picker.value !== selectedDate) {
      picker.value = selectedDate;
    }
  }

  function renderDashboard() {
    const bal = calcDailyBalance(selectedDate);
    const { meta, modeCalc } = bal;

    // 3モードボタン
    document.querySelectorAll("#mode-switcher .mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });
    document.getElementById("mode-description").textContent = MODE_META[state.mode].desc;

    // バッジ
    const formulaBadge = document.getElementById("badge-formula-info");
    if (meta.formula === "Katch-McArdle") {
      formulaBadge.textContent = `Katch-McArdle式 (LBM ${round1(meta.lbm)}kg)`;
    } else {
      formulaBadge.textContent = meta.usedFallback
        ? "Mifflin-St Jeor式 (年齢・性別仮値)"
        : "Mifflin-St Jeor式";
    }

    document.getElementById("badge-floor-applied").classList.toggle("hidden", !modeCalc.floorApplied);
    document.getElementById("badge-manual-lock").classList.toggle("hidden", !state.manualLock);

    // 体重再計算バナー
    const latestW = getLatestWeightEntry();
    const banner = document.getElementById("recompute-banner");
    if (latestW && Math.abs(Number(latestW.weightKg) - Number(state.profile.weightKg)) >= 0.05) {
      document.getElementById("recompute-banner-text").textContent =
        `最新記録体重 ${Number(latestW.weightKg).toFixed(1)} kg（現在設定 ${Number(state.profile.weightKg).toFixed(1)} kg）に合わせて再計算できます`;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }

    // 栄養メーター
    const targetSourceLabel = document.getElementById("target-source-label");
    if (state.linkMode === "deficit_fixed") {
      targetSourceLabel.textContent = `運動連動上限 ${formatNumber(bal.effectiveKcalTarget)} kcal`;
    } else if (state.manualLock) {
      targetSourceLabel.textContent = "手動ロック目標";
    } else {
      targetSourceLabel.textContent = MODE_META[state.mode].label;
    }

    const meters = [
      {
        key: "kcal",
        label: "摂取カロリー",
        unit: "kcal",
        consumed: bal.intake.kcal,
        target: bal.effectiveKcalTarget,
        cls: "fill-kcal",
        warnOver: true
      },
      {
        key: "p",
        label: "たんぱく質 (P)",
        unit: "g",
        consumed: bal.intake.p,
        target: state.targets.p,
        cls: "fill-p",
        warnOver: false
      },
      {
        key: "f",
        label: "脂質 (F) 上限",
        unit: "g",
        consumed: bal.intake.f,
        target: state.targets.f,
        cls: "fill-f",
        warnOver: true
      },
      {
        key: "c",
        label: "炭水化物 (C)",
        unit: "g",
        consumed: bal.intake.c,
        target: state.targets.c,
        cls: "fill-c",
        warnOver: false
      }
    ];

    const metersEl = document.getElementById("nutrition-meters");
    metersEl.innerHTML = meters
      .map((m) => {
        const pct = m.target > 0 ? Math.min(100, Math.round((m.consumed / m.target) * 100)) : 0;
        const diff = round1(m.target - m.consumed);
        const isOver = diff < 0;
        const isAlertOver = m.warnOver && isOver;
        const remainText = isOver
          ? `${Math.abs(diff)}${m.unit} 超過`
          : `残り ${diff}${m.unit}`;

        return `
          <div class="meter-item ${isAlertOver ? "is-over" : ""}">
            <div class="meter-top">
              <div class="meter-label-wrap">
                <span class="meter-name">${escapeHtml(m.label)}</span>
                ${isAlertOver ? '<span class="badge badge-danger">上限超過</span>' : ""}
              </div>
              <div class="meter-numbers">
                <span class="meter-consumed">${m.key === "kcal" ? formatNumber(m.consumed) : m.consumed}</span>
                <span> / ${m.key === "kcal" ? formatNumber(m.target) : m.target} ${m.unit}</span>
              </div>
            </div>
            <div class="meter-bar-bg">
              <div class="meter-bar-fill ${isAlertOver ? "fill-over" : m.cls}" style="width: ${pct}%"></div>
            </div>
            <div class="meter-bottom">
              <span>達成率 ${m.target > 0 ? Math.round((m.consumed / m.target) * 100) : 0}%</span>
              <span class="meter-remain ${isAlertOver ? "is-over" : ""}">${remainText}</span>
            </div>
          </div>
        `;
      })
      .join("");

    // カロリー収支
    document.getElementById("bal-bmr").textContent = formatNumber(bal.bmr);
    document.getElementById("bal-daily").textContent = formatNumber(bal.dailyActivity);
    document.getElementById("bal-exercise").textContent = formatNumber(bal.exerciseKcal);
    document.getElementById("bal-total-burn").textContent = `${formatNumber(bal.totalBurn)} kcal`;
    document.getElementById("bal-intake").textContent = `${formatNumber(bal.intake.kcal)} kcal`;

    const deficitEl = document.getElementById("bal-deficit");
    const deficitBox = deficitEl.closest(".bal-box-deficit");
    if (bal.deficit <= 0) {
      deficitEl.textContent = `${formatNumber(bal.deficit)} kcal`;
      deficitBox.classList.remove("is-surplus");
    } else {
      deficitEl.textContent = `+${formatNumber(bal.deficit)} kcal`;
      deficitBox.classList.add("is-surplus");
    }

    document.getElementById("link-mode-intake").classList.toggle("active", state.linkMode === "intake_fixed");
    document.getElementById("link-mode-deficit").classList.toggle("active", state.linkMode === "deficit_fixed");
    document.getElementById("link-mode-badge").textContent =
      state.linkMode === "deficit_fixed" ? "赤字目標固定" : "摂取目標固定";
    document.getElementById("link-mode-desc").textContent =
      state.linkMode === "deficit_fixed"
        ? `基準 ${formatNumber(state.targets.kcal)} kcal → 今日の消費連動上限 ${formatNumber(bal.effectiveKcalTarget)} kcal（赤字目安 −${modeCalc.targetDeficit}kcal）`
        : `摂取上限 ${formatNumber(state.targets.kcal)} kcal を固定し、運動による赤字拡大をリアルタイム表示しています。`;

    // 運動プリセット & リスト
    document.getElementById("exercise-total-badge").textContent = `合計 ${formatNumber(bal.exerciseKcal)} kcal`;
    const exPresetsEl = document.getElementById("exercise-presets");
    exPresetsEl.innerHTML = EXERCISE_PRESETS.map((ep, idx) => {
      const kcal = calcMetsKcal(state.profile.weightKg, ep.mets, ep.minutes);
      return `
        <button type="button" class="chip-btn" data-ex-preset="${idx}">
          <span>${escapeHtml(ep.name)}</span>
          <span class="chip-sub">+${formatNumber(kcal)} kcal</span>
        </button>
      `;
    }).join("");

    updateMetsPreview();

    const exListEl = document.getElementById("exercise-list");
    if (bal.dayExercises.length === 0) {
      exListEl.innerHTML = '<div class="empty-state">今日の運動記録はまだありません</div>';
    } else {
      exListEl.innerHTML = bal.dayExercises
        .map((ex) => `
          <div class="record-item">
            <div class="record-main">
              <div class="record-title">${escapeHtml(ex.name)}（${formatNumber(ex.kcal)} kcal）</div>
              <div class="record-sub">${ex.memo ? escapeHtml(ex.memo) : "記録済み"}</div>
            </div>
            <div class="record-actions">
              <button type="button" class="btn btn-danger-soft btn-xs" data-del-ex="${escapeHtml(ex.id)}">削除</button>
            </div>
          </div>
        `)
        .join("");
    }

    // ロードマップ進捗
    const currentW = latestW ? Number(latestW.weightKg) : Number(state.profile.weightKg);
    const startW = Number(state.profile.startWeightKg) || 98.0;
    const midW = Number(state.profile.midGoalWeightKg) || 89.0;
    const finalW = Number(state.profile.finalGoalWeightKg) || 85.0;
    const totalDrop = Math.max(0.1, startW - finalW);
    const achieved = Math.max(0, startW - currentW);
    const progressPct = Math.min(100, Math.max(0, Math.round((achieved / totalDrop) * 100)));

    document.getElementById("roadmap-current-label").textContent = `現在 ${currentW.toFixed(1)} kg（開始比 ${currentW - startW > 0 ? "+" : ""}${(currentW - startW).toFixed(1)} kg）`;
    document.getElementById("roadmap-progress").innerHTML = `
      <div class="roadmap-bar-wrap">
        <div class="roadmap-track">
          <div class="roadmap-fill" style="width: ${progressPct}%"></div>
        </div>
        <div class="roadmap-milestones">
          <span>開始 ${startW.toFixed(1)}kg</span>
          <span>2ヶ月目標 ${midW.toFixed(1)}kg（あと ${Math.max(0, currentW - midW).toFixed(1)}kg）</span>
          <span>最終 ${finalW.toFixed(1)}kg</span>
        </div>
      </div>
    `;
  }

  function updateMetsPreview() {
    const mets = Number(document.getElementById("mets-input").value) || 0;
    const mins = Number(document.getElementById("mets-minutes").value) || 0;
    const kcal = calcMetsKcal(state.profile.weightKg, mets, mins);
    document.getElementById("mets-preview-kcal").textContent = `${formatNumber(kcal)} kcal`;
  }

  function renderMealsView() {
    const dayLogs = state.logs.filter((l) => l.date === selectedDate);
    const mealTotals = { breakfast: 0, lunch: 0, snack: 0, dinner: 0 };
    let dayKcalTotal = 0;

    dayLogs.forEach((l) => {
      if (mealTotals[l.meal] !== undefined) {
        mealTotals[l.meal] += Number(l.kcal) || 0;
      }
      dayKcalTotal += Number(l.kcal) || 0;
    });

    Object.keys(mealTotals).forEach((m) => {
      const pill = document.getElementById(`pill-${m}`);
      if (pill) pill.textContent = `${Math.round(mealTotals[m])}`;
    });

    document.querySelectorAll("#meal-category-tabs .meal-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.meal === activeMeal);
    });

    const mealLabel = MEAL_LABELS[activeMeal] || "朝";
    document.getElementById("active-meal-label").textContent = `追加先：${mealLabel}`;
    document.getElementById("form-target-meal-badge").textContent = `${mealLabel}に追加`;
    document.getElementById("meals-day-total").textContent = `1日合計 ${formatNumber(dayKcalTotal)} kcal`;

    // ログ一覧
    const visibleLogs = showAllMeals ? dayLogs : dayLogs.filter((l) => l.meal === activeMeal);
    const listEl = document.getElementById("meal-log-list");
    if (visibleLogs.length === 0) {
      listEl.innerHTML = `<div class="empty-state">${showAllMeals ? "今日の食事記録はまだありません" : `${mealLabel}の記録はまだありません`}</div>`;
    } else {
      listEl.innerHTML = visibleLogs
        .map((l) => `
          <div class="record-item">
            <div class="record-main">
              <div class="record-title">
                <span class="badge badge-outline">${escapeHtml(MEAL_LABELS[l.meal] || l.meal)}</span>
                ${escapeHtml(l.name)}
              </div>
              <div class="record-sub">
                ${formatNumber(l.kcal)} kcal ／ P ${round1(l.p)}g ・ F ${round1(l.f)}g ・ C ${round1(l.c)}g
              </div>
            </div>
            <div class="record-actions">
              <button type="button" class="btn btn-danger-soft btn-xs" data-del-meal="${escapeHtml(l.id)}">削除</button>
            </div>
          </div>
        `)
        .join("");
    }

    // プリセット一覧
    const query = (document.getElementById("preset-search").value || "").trim().toLowerCase();
    const filtered = state.presets.filter((p) => !query || p.name.toLowerCase().includes(query));
    const gridEl = document.getElementById("preset-grid");
    if (filtered.length === 0) {
      gridEl.innerHTML = '<div class="empty-state">該当するプリセットがありません</div>';
    } else {
      gridEl.innerHTML = filtered
        .map((p) => `
          <button type="button" class="preset-item-btn" data-add-preset="${escapeHtml(p.id)}">
            <div>
              <div class="preset-item-name">${escapeHtml(p.name)}</div>
              <div class="preset-item-meta">P ${p.p}g ・ F ${p.f}g ・ C ${p.c}g</div>
            </div>
            <span class="preset-item-kcal">${formatNumber(p.kcal)} kcal</span>
          </button>
        `)
        .join("");
    }
  }

  function renderWeightView() {
    const wDateInput = document.getElementById("weight-date");
    if (wDateInput && !wDateInput.value) {
      wDateInput.value = selectedDate;
    }

    const sorted = [...state.weights].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    document.getElementById("weight-count-label").textContent = `${sorted.length}件`;

    const latest = sorted[0];
    const recomputeBox = document.getElementById("weight-recompute-box");
    if (latest && Math.abs(Number(latest.weightKg) - Number(state.profile.weightKg)) >= 0.05) {
      document.getElementById("weight-recompute-msg").textContent =
        `最新の記録体重（${Number(latest.weightKg).toFixed(1)} kg）をプロフィールに反映して目標PFCを再計算します。`;
      recomputeBox.classList.remove("hidden");
    } else {
      recomputeBox.classList.add("hidden");
    }

    const histEl = document.getElementById("weight-history-list");
    if (sorted.length === 0) {
      histEl.innerHTML = '<div class="empty-state">体重記録がまだありません</div>';
    } else {
      histEl.innerHTML = sorted
        .map((w) => `
          <div class="record-item">
            <div class="record-main">
              <div class="record-title">
                ${escapeHtml(w.date)} — ${Number(w.weightKg).toFixed(1)} kg
                ${w.waistCm !== null && w.waistCm !== undefined ? ` ／ 腹囲 ${Number(w.waistCm).toFixed(1)} cm` : ""}
              </div>
              <div class="record-sub">${w.memo ? escapeHtml(w.memo) : "メモなし"}</div>
            </div>
            <div class="record-actions">
              <button type="button" class="btn btn-ghost btn-xs" data-edit-weight="${escapeHtml(w.id)}">編集</button>
              <button type="button" class="btn btn-danger-soft btn-xs" data-del-weight="${escapeHtml(w.id)}">削除</button>
            </div>
          </div>
        `)
        .join("");
    }

    if (activeTab === "weight") {
      renderWeightChart();
    }
  }

  function renderWeightChart() {
    const canvas = document.getElementById("weight-chart");
    const emptyHint = document.getElementById("chart-empty-hint");
    if (!canvas) return;

    if (typeof Chart === "undefined") {
      emptyHint.textContent = "Chart.jsの読み込みに失敗しました（オフライン未キャッシュの可能性があります）。";
      emptyHint.classList.remove("hidden");
      return;
    }

    let points = [...state.weights].sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0));
    if (chartRange !== "all" && points.length > 0) {
      const days = Number(chartRange);
      const cutoff = shiftDate(todayStr(), -(days - 1));
      points = points.filter((p) => p.date >= cutoff);
    }

    emptyHint.classList.toggle("hidden", points.length > 0);

    const labels = points.map((p) => p.date.slice(5));
    const weightData = points.map((p) => Number(p.weightKg));
    const showWaist = document.getElementById("toggle-waist-chart").checked;
    const waistData = points.map((p) => (p.waistCm !== null && p.waistCm !== undefined ? Number(p.waistCm) : null));
    const hasWaist = showWaist && waistData.some((v) => v !== null);

    const midGoal = Number(state.profile.midGoalWeightKg) || 89.0;
    const finalGoal = Number(state.profile.finalGoalWeightKg) || 85.0;

    const minVal = weightData.length ? Math.min(...weightData, finalGoal - 2) : finalGoal - 2;
    const maxVal = weightData.length ? Math.max(...weightData, Number(state.profile.startWeightKg) || 98) + 1 : 100;

    const goalLinesPlugin = {
      id: "goalLinesPlugin",
      afterDatasetsDraw(chart) {
        const { ctx, chartArea, scales } = chart;
        if (!chartArea || !scales.y) return;
        const lines = [
          { value: midGoal, label: `2ヶ月目標 ${midGoal.toFixed(1)}kg`, color: "#f59e0b" },
          { value: finalGoal, label: `最終目標 ${finalGoal.toFixed(1)}kg`, color: "#10b981" }
        ];
        ctx.save();
        lines.forEach((line) => {
          const yPos = scales.y.getPixelForValue(line.value);
          if (yPos < chartArea.top || yPos > chartArea.bottom) return;
          ctx.beginPath();
          ctx.setLineDash([6, 4]);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = line.color;
          ctx.moveTo(chartArea.left, yPos);
          ctx.lineTo(chartArea.right, yPos);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.fillStyle = line.color;
          ctx.font = "bold 11px sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(line.label, chartArea.right - 4, yPos - 5);
        });
        ctx.restore();
      }
    };

    if (weightChartInstance) {
      weightChartInstance.destroy();
      weightChartInstance = null;
    }

    const datasets = [
      {
        label: "体重 (kg)",
        data: weightData,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.16)",
        borderWidth: 2.5,
        pointRadius: 4,
        tension: 0.25,
        yAxisID: "y"
      }
    ];

    if (hasWaist) {
      datasets.push({
        label: "腹囲 (cm)",
        data: waistData,
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167, 139, 250, 0.14)",
        borderWidth: 2,
        pointRadius: 3,
        spanGaps: true,
        tension: 0.25,
        yAxisID: "y1"
      });
    }

    weightChartInstance = new Chart(canvas, {
      type: "line",
      data: { labels, datasets },
      plugins: [goalLinesPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { color: "#e2e8f0", boxWidth: 12 } }
        },
        scales: {
          x: {
            ticks: { color: "#94a3b8", maxRotation: 0 },
            grid: { color: "rgba(51, 65, 85, 0.35)" }
          },
          y: {
            position: "left",
            suggestedMin: Math.floor(minVal),
            suggestedMax: Math.ceil(maxVal),
            ticks: { color: "#94a3b8" },
            grid: { color: "rgba(51, 65, 85, 0.35)" }
          },
          y1: {
            display: hasWaist,
            position: "right",
            ticks: { color: "#c4b5fd" },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });
  }

  // ==================== 体重再計算・モード切替 ====================
  function applyMode(mode) {
    state.mode = mode;
    if (!state.manualLock) {
      const calc = calcModeTargets(state.profile, mode);
      state.targets = { kcal: calc.kcal, p: calc.p, f: calc.f, c: calc.c };
    } else {
      showToast("手動ロック中のため目標PFC数値は固定されています（モード基準のみ切替）");
    }
    saveState();
    renderAll();
  }

  function recomputeTargetsWithLatestWeight() {
    const latest = getLatestWeightEntry();
    if (!latest) return;
    state.profile.weightKg = Number(latest.weightKg);
    if (state.manualLock) {
      showToast(`体重を ${state.profile.weightKg.toFixed(1)}kg に更新しました（手動ロック中のため目標PFCは変更しません）`);
    } else {
      const calc = calcModeTargets(state.profile, state.mode);
      state.targets = { kcal: calc.kcal, p: calc.p, f: calc.f, c: calc.c };
      showToast(`体重 ${state.profile.weightKg.toFixed(1)}kg で目標PFCを再計算しました（${calc.kcal}kcal）`);
    }
    saveState();
    renderAll();
  }

  // ==================== AI相談用コピー ====================
  async function copyAiSummary() {
    const bal = calcDailyBalance(selectedDate);
    const weightOnDate =
      state.weights.find((w) => w.date === selectedDate) || getLatestWeightEntry();
    const weightText = weightOnDate
      ? `${Number(weightOnDate.weightKg).toFixed(1)}kg${weightOnDate.waistCm ? `（腹囲 ${Number(weightOnDate.waistCm).toFixed(1)}cm）` : ""}`
      : `${Number(state.profile.weightKg).toFixed(1)}kg（プロフィール値）`;

    const diffKcal = bal.intake.kcal - bal.effectiveKcalTarget;
    const diffP = round1(bal.intake.p - state.targets.p);
    const diffF = round1(bal.intake.f - state.targets.f);
    const diffC = round1(bal.intake.c - state.targets.c);
    const fmtDiff = (v, unit) => `${v >= 0 ? "+" : ""}${v}${unit}`;

    const mealLines = Object.keys(MEAL_LABELS).map((mealKey) => {
      const items = bal.dayLogs.filter((l) => l.meal === mealKey);
      if (items.length === 0) return `・${MEAL_LABELS[mealKey]}: なし`;
      const desc = items
        .map((i) => `${i.name}(${Math.round(i.kcal)}kcal / P${i.p} F${i.f} C${i.c})`)
        .join("、");
      return `・${MEAL_LABELS[mealKey]}: ${desc}`;
    });

    const exLines =
      bal.dayExercises.length > 0
        ? bal.dayExercises.map((e) => `・${e.name}: ${Math.round(e.kcal)}kcal${e.memo ? `（${e.memo}）` : ""}`).join("\n")
        : "・なし";

    const memoText = weightOnDate && weightOnDate.memo ? weightOnDate.memo : "記録なし";

    const text = [
      `【減量・PFC日次レポート】${selectedDate}`,
      `体重・腹囲: ${weightText}`,
      `選択モード: ${MODE_META[state.mode].label}（連動: ${state.linkMode === "deficit_fixed" ? "赤字目標固定" : "摂取目標固定"}）`,
      ``,
      `■ 摂取実績 vs 目標（目標との差）`,
      `・カロリー: ${bal.intake.kcal} / ${bal.effectiveKcalTarget} kcal（${fmtDiff(diffKcal, "kcal")}）`,
      `・たんぱく質(P): ${bal.intake.p} / ${state.targets.p} g（${fmtDiff(diffP, "g")}）`,
      `・脂質(F): ${bal.intake.f} / ${state.targets.f} g（${fmtDiff(diffF, "g")}）`,
      `・炭水化物(C): ${bal.intake.c} / ${state.targets.c} g（${fmtDiff(diffC, "g")}）`,
      ``,
      `■ 食べたメニュー`,
      ...mealLines,
      ``,
      `■ 運動・カロリー収支`,
      `・運動合計: ${bal.exerciseKcal} kcal`,
      exLines,
      `・推定総消費: ${bal.totalBurn} kcal（基礎代謝${bal.bmr} + 日常活動${bal.dailyActivity} + 運動${bal.exerciseKcal}）`,
      `・推定赤字量（摂取 − 総消費）: ${bal.deficit > 0 ? "+" : ""}${bal.deficit} kcal`,
      ``,
      `■ 体調・メモ`,
      memoText
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      showToast("AI相談用テキストをクリップボードにコピーしました");
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("AI相談用テキストをコピーしました");
    }
  }

  // ==================== Gemini カメラAI読み取り ====================
  function resizeImageToJpegBase64(file, maxWidth = 1024, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("画像の読み込みに失敗しました"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("画像のデコードに失敗しました"));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          const base64 = dataUrl.split(",")[1];
          resolve({ base64, dataUrl });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAiImageFile(file) {
    if (!file) return;
    const apiKey = state.settings.geminiApiKey;
    const statusEl = document.getElementById("ai-read-status");
    const previewWrap = document.getElementById("ai-preview-wrap");
    const previewImg = document.getElementById("ai-preview-img");
    const noteEl = document.getElementById("ai-read-note");

    if (!apiKey) {
      statusEl.textContent = "設定画面（⚙️）からGemini APIキーを登録してください。";
      statusEl.className = "ai-status error";
      statusEl.classList.remove("hidden");
      showToast("Gemini APIキーが未設定です", { isError: true });
      return;
    }

    statusEl.textContent = "画像を圧縮してGemini 2.5 Flashで解析中...";
    statusEl.className = "ai-status";
    statusEl.classList.remove("hidden");

    try {
      const { base64, dataUrl } = await resizeImageToJpegBase64(file, 1024, 0.8);
      previewImg.src = dataUrl;
      previewWrap.classList.remove("hidden");

      const prompt =
        aiMode === "ocr"
          ? "この画像の栄養成分表示（パッケージ裏）を読み取り、商品名（不明な場合は推定名）、エネルギー(kcal)、たんぱく質(p)、脂質(f)、炭水化物(c)、補足(note)を日本語でJSONのみで返してください。必ず次のスキーマに厳密に従ってください: {\"name\": \"\", \"kcal\": 0, \"p\": 0, \"f\": 0, \"c\": 0, \"note\": \"\"}"
          : "この食事写真から料理名と1食分の推定栄養価（kcal、たんぱく質p、脂質f、炭水化物c）と推定根拠(note)を日本語でJSONのみで返してください。必ず次のスキーマに厳密に従ってください: {\"name\": \"\", \"kcal\": 0, \"p\": 0, \"f\": 0, \"c\": 0, \"note\": \"\"}";

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: "image/jpeg", data: base64 } }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2
          }
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`APIエラー (${res.status}): ${errText.slice(0, 120)}`);
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(cleaned);

      document.getElementById("food-name").value = parsed.name || "";
      document.getElementById("food-kcal").value = Math.round(Number(parsed.kcal) || 0);
      document.getElementById("food-p").value = round1(Number(parsed.p) || 0);
      document.getElementById("food-f").value = round1(Number(parsed.f) || 0);
      document.getElementById("food-c").value = round1(Number(parsed.c) || 0);

      noteEl.textContent = parsed.note ? `AIメモ: ${parsed.note}` : "読み取り完了。数値を確認して追加ボタンを押してください。";
      statusEl.textContent = "読み取り完了！下の自由入力フォームに自動セットしました。";
      showToast("AI読み取り結果をフォームにセットしました");
    } catch (err) {
      statusEl.textContent = `読み取り失敗: ${err.message}`;
      statusEl.className = "ai-status error";
      showToast("AI画像解析に失敗しました", { isError: true });
    }
  }

  // ==================== モーダル: 設定 ====================
  function openSettingsModal() {
    const { profile, targets, settings } = state;
    document.getElementById("set-height").value = profile.heightCm;
    document.getElementById("set-weight").value = profile.weightKg;
    document.getElementById("set-bodyfat").value = profile.bodyFatPct ?? "";
    document.getElementById("set-age").value = profile.age ?? "";
    document.getElementById("set-gender").value = profile.gender || "";
    document.getElementById("set-activity").value = String(profile.activityLevel);

    document.getElementById("set-start-weight").value = profile.startWeightKg;
    document.getElementById("set-mid-goal").value = profile.midGoalWeightKg;
    document.getElementById("set-final-goal").value = profile.finalGoalWeightKg;

    document.getElementById("set-target-kcal").value = targets.kcal;
    document.getElementById("set-target-p").value = targets.p;
    document.getElementById("set-target-f").value = targets.f;
    document.getElementById("set-target-c").value = targets.c;
    document.getElementById("set-manual-lock").checked = state.manualLock;

    document.getElementById("set-gas-url").value = settings.gasUrl;
    document.getElementById("set-gemini-key").value = settings.geminiApiKey;

    document.getElementById("modal-settings").classList.remove("hidden");
  }

  function closeSettingsModal() {
    document.getElementById("modal-settings").classList.add("hidden");
  }

  function readProfileFromSettingsModal() {
    return {
      heightCm: Number(document.getElementById("set-height").value) || 167,
      weightKg: Number(document.getElementById("set-weight").value) || 98.0,
      bodyFatPct: parseOptionalNumber(document.getElementById("set-bodyfat").value),
      age: parseOptionalNumber(document.getElementById("set-age").value),
      gender: document.getElementById("set-gender").value,
      activityLevel: Number(document.getElementById("set-activity").value) || 1.62,
      startWeightKg: Number(document.getElementById("set-start-weight").value) || 98.0,
      midGoalWeightKg: Number(document.getElementById("set-mid-goal").value) || 89.0,
      finalGoalWeightKg: Number(document.getElementById("set-final-goal").value) || 85.0
    };
  }

  function saveSettingsFromModal() {
    state.profile = readProfileFromSettingsModal();
    state.manualLock = document.getElementById("set-manual-lock").checked;
    state.targets = {
      kcal: Math.round(Number(document.getElementById("set-target-kcal").value) || DEFAULT_TARGETS.kcal),
      p: Math.round(Number(document.getElementById("set-target-p").value) || DEFAULT_TARGETS.p),
      f: Math.round(Number(document.getElementById("set-target-f").value) || DEFAULT_TARGETS.f),
      c: Math.round(Number(document.getElementById("set-target-c").value) || DEFAULT_TARGETS.c)
    };
    state.settings = {
      gasUrl: document.getElementById("set-gas-url").value.trim(),
      geminiApiKey: document.getElementById("set-gemini-key").value.trim()
    };
    saveState();
    closeSettingsModal();
    renderAll();
    showToast("設定を保存しました");
  }

  // ==================== モーダル: プリセット管理 ====================
  function openPresetsModal() {
    resetPresetForm();
    renderPresetManagerList();
    document.getElementById("modal-presets").classList.remove("hidden");
  }

  function closePresetsModal() {
    document.getElementById("modal-presets").classList.add("hidden");
  }

  function resetPresetForm() {
    document.getElementById("pm-edit-id").value = "";
    document.getElementById("pm-name").value = "";
    document.getElementById("pm-kcal").value = "";
    document.getElementById("pm-p").value = "";
    document.getElementById("pm-f").value = "";
    document.getElementById("pm-c").value = "";
    document.getElementById("btn-pm-save").textContent = "プリセットに追加";
    document.getElementById("btn-pm-cancel").classList.add("hidden");
  }

  function renderPresetManagerList() {
    const listEl = document.getElementById("pm-list");
    listEl.innerHTML = state.presets
      .map((p, idx) => `
        <div class="record-item">
          <div class="record-main">
            <div class="record-title">${escapeHtml(p.name)}</div>
            <div class="record-sub">${formatNumber(p.kcal)} kcal ／ P ${p.p}g ・ F ${p.f}g ・ C ${p.c}g</div>
          </div>
          <div class="record-actions">
            <button type="button" class="btn btn-ghost btn-xs" data-pm-up="${idx}" ${idx === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="btn btn-ghost btn-xs" data-pm-down="${idx}" ${idx === state.presets.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="btn btn-ghost btn-xs" data-pm-edit="${escapeHtml(p.id)}">編集</button>
            <button type="button" class="btn btn-danger-soft btn-xs" data-pm-del="${escapeHtml(p.id)}">削除</button>
          </div>
        </div>
      `)
      .join("");
  }

  // ==================== タブ切替 & イベント設定 ====================
  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".tab-view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${tabName}`);
    });
    document.querySelectorAll(".nav-tab, .bottom-nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    if (tabName === "weight") {
      setTimeout(renderWeightChart, 20);
    }
  }

  function bindEvents() {
    // タブ
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // 日付
    document.getElementById("btn-prev-day").addEventListener("click", () => {
      selectedDate = shiftDate(selectedDate, -1);
      renderAll();
    });
    document.getElementById("btn-next-day").addEventListener("click", () => {
      selectedDate = shiftDate(selectedDate, 1);
      renderAll();
    });
    document.getElementById("btn-today").addEventListener("click", () => {
      selectedDate = todayStr();
      renderAll();
    });
    document.getElementById("date-picker").addEventListener("change", (e) => {
      if (e.target.value) {
        selectedDate = e.target.value;
        renderAll();
      }
    });

    // ヘッダーアクション
    document.getElementById("btn-copy-ai").addEventListener("click", copyAiSummary);
    document.getElementById("btn-sync-now").addEventListener("click", async () => {
      if (!state.settings.gasUrl) {
        openSettingsModal();
        showToast("GAS WebアプリURLを設定してください");
        return;
      }
      await pushToGas();
    });
    document.getElementById("btn-open-settings").addEventListener("click", openSettingsModal);

    // 3モード切替
    document.getElementById("mode-switcher").addEventListener("click", (e) => {
      const btn = e.target.closest(".mode-btn");
      if (!btn) return;
      applyMode(btn.dataset.mode);
    });

    // 体重再計算ボタン
    document.getElementById("btn-recompute-banner").addEventListener("click", recomputeTargetsWithLatestWeight);
    document.getElementById("btn-weight-recompute").addEventListener("click", recomputeTargetsWithLatestWeight);

    // 連動モード
    document.querySelectorAll(".link-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.linkMode = btn.dataset.link;
        saveState();
        renderDashboard();
      });
    });

    // 運動プリセット
    document.getElementById("exercise-presets").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ex-preset]");
      if (!btn) return;
      const preset = EXERCISE_PRESETS[Number(btn.dataset.exPreset)];
      if (!preset) return;
      const kcal = calcMetsKcal(state.profile.weightKg, preset.mets, preset.minutes);
      const item = {
        id: genId("ex"),
        date: selectedDate,
        name: preset.name,
        kcal,
        mets: preset.mets,
        minutes: preset.minutes,
        memo: preset.memo,
        createdAt: new Date().toISOString()
      };
      state.exercises.push(item);
      saveState();
      renderDashboard();
      showToast(`${preset.name}（${kcal}kcal）を追加しました`);
    });

    // METs補助ツール
    document.getElementById("mets-input").addEventListener("input", updateMetsPreview);
    document.getElementById("mets-minutes").addEventListener("input", updateMetsPreview);
    document.getElementById("btn-mets-apply").addEventListener("click", () => {
      const mets = Number(document.getElementById("mets-input").value) || 0;
      const mins = Number(document.getElementById("mets-minutes").value) || 0;
      const kcal = calcMetsKcal(state.profile.weightKg, mets, mins);
      document.getElementById("ex-kcal").value = kcal;
      if (!document.getElementById("ex-name").value.trim()) {
        document.getElementById("ex-name").value = `運動 (${mets}METs・${mins}分)`;
      }
    });
    document.getElementById("btn-mets-quick-add").addEventListener("click", () => {
      const mets = Number(document.getElementById("mets-input").value) || 0;
      const mins = Number(document.getElementById("mets-minutes").value) || 0;
      const kcal = calcMetsKcal(state.profile.weightKg, mets, mins);
      if (kcal <= 0) return;
      state.exercises.push({
        id: genId("ex"),
        date: selectedDate,
        name: `運動 (${mets}METs・${mins}分)`,
        kcal,
        mets,
        minutes: mins,
        memo: "METs計算",
        createdAt: new Date().toISOString()
      });
      saveState();
      renderDashboard();
      showToast(`運動 ${kcal}kcal を追加しました`);
    });

    // 運動フォーム
    document.getElementById("exercise-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("ex-name").value.trim();
      const kcal = Math.round(Number(document.getElementById("ex-kcal").value) || 0);
      const memo = document.getElementById("ex-memo").value.trim();
      if (!name || kcal <= 0) return;
      state.exercises.push({
        id: genId("ex"),
        date: selectedDate,
        name,
        kcal,
        mets: null,
        minutes: null,
        memo,
        createdAt: new Date().toISOString()
      });
      e.target.reset();
      saveState();
      renderDashboard();
      showToast(`${name} を記録しました`);
    });

    // 運動削除
    document.getElementById("exercise-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-del-ex]");
      if (!btn) return;
      const id = btn.dataset.delEx;
      state.exercises = state.exercises.filter((x) => x.id !== id);
      saveState();
      renderDashboard();
    });

    // 食事区分タブ
    document.getElementById("meal-category-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".meal-tab");
      if (!btn) return;
      activeMeal = btn.dataset.meal;
      renderMealsView();
    });
    document.getElementById("meal-show-all").addEventListener("change", (e) => {
      showAllMeals = e.target.checked;
      renderMealsView();
    });
    document.getElementById("preset-search").addEventListener("input", renderMealsView);

    // 1タッププリセット追加
    document.getElementById("preset-grid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-preset]");
      if (!btn) return;
      const preset = state.presets.find((p) => p.id === btn.dataset.addPreset);
      if (!preset) return;
      const entry = {
        id: genId("meal"),
        date: selectedDate,
        meal: activeMeal,
        name: preset.name,
        kcal: Number(preset.kcal),
        p: Number(preset.p),
        f: Number(preset.f),
        c: Number(preset.c),
        createdAt: new Date().toISOString()
      };
      state.logs.push(entry);
      saveState();
      renderAll();
      showToast(`${MEAL_LABELS[activeMeal]}に「${preset.name}」を追加`, {
        actionText: "取り消す",
        onAction: () => {
          state.logs = state.logs.filter((l) => l.id !== entry.id);
          saveState();
          renderAll();
        }
      });
    });

    // 食事ログ削除
    document.getElementById("meal-log-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-del-meal]");
      if (!btn) return;
      const id = btn.dataset.delMeal;
      state.logs = state.logs.filter((l) => l.id !== id);
      saveState();
      renderAll();
    });

    // 自由入力フォーム
    document.getElementById("meal-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("food-name").value.trim();
      const kcal = Math.round(Number(document.getElementById("food-kcal").value) || 0);
      const p = round1(Number(document.getElementById("food-p").value) || 0);
      const f = round1(Number(document.getElementById("food-f").value) || 0);
      const c = round1(Number(document.getElementById("food-c").value) || 0);
      if (!name) return;

      state.logs.push({
        id: genId("meal"),
        date: selectedDate,
        meal: activeMeal,
        name,
        kcal,
        p,
        f,
        c,
        createdAt: new Date().toISOString()
      });

      if (document.getElementById("save-as-preset").checked) {
        state.presets.unshift({
          id: genId("p"),
          name,
          kcal,
          p,
          f,
          c
        });
      }

      e.target.reset();
      saveState();
      renderAll();
      showToast(`${MEAL_LABELS[activeMeal]}に「${name}」を記録しました`);
    });

    // AIカメラ読み取り
    document.querySelectorAll(".ai-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        aiMode = btn.dataset.aiMode;
        document.querySelectorAll(".ai-mode-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.aiMode === aiMode);
        });
      });
    });
    document.getElementById("btn-camera-capture").addEventListener("click", () => {
      document.getElementById("camera-file-input").click();
    });
    document.getElementById("btn-album-select").addEventListener("click", () => {
      document.getElementById("album-file-input").click();
    });
    document.getElementById("camera-file-input").addEventListener("change", (e) => {
      handleAiImageFile(e.target.files[0]);
      e.target.value = "";
    });
    document.getElementById("album-file-input").addEventListener("change", (e) => {
      handleAiImageFile(e.target.files[0]);
      e.target.value = "";
    });

    // 体重記録
    document.getElementById("memo-quick-tags").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tag]");
      if (!btn) return;
      const ta = document.getElementById("weight-memo");
      const tag = btn.dataset.tag;
      ta.value = ta.value.trim() ? `${ta.value.trim()} / ${tag}` : tag;
    });

    document.getElementById("weight-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const date = document.getElementById("weight-date").value || selectedDate;
      const weightKg = round1(Number(document.getElementById("weight-kg").value));
      const waistCm = parseOptionalNumber(document.getElementById("waist-cm").value);
      const memo = document.getElementById("weight-memo").value.trim();
      if (!weightKg || weightKg <= 0) return;

      const existingIdx = state.weights.findIndex((w) => w.date === date);
      const entry = {
        id: existingIdx >= 0 ? state.weights[existingIdx].id : genId("w"),
        date,
        weightKg,
        waistCm: waistCm !== null ? round1(waistCm) : null,
        memo,
        updatedAt: new Date().toISOString()
      };
      if (existingIdx >= 0) {
        state.weights[existingIdx] = entry;
      } else {
        state.weights.push(entry);
      }

      saveState();
      renderAll();
      showToast(`${date} の体重（${weightKg.toFixed(1)}kg）を保存しました`);
    });

    document.getElementById("weight-history-list").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-weight]");
      if (editBtn) {
        const w = state.weights.find((item) => item.id === editBtn.dataset.editWeight);
        if (!w) return;
        document.getElementById("weight-date").value = w.date;
        document.getElementById("weight-kg").value = w.weightKg;
        document.getElementById("waist-cm").value = w.waistCm ?? "";
        document.getElementById("weight-memo").value = w.memo || "";
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const delBtn = e.target.closest("[data-del-weight]");
      if (delBtn) {
        state.weights = state.weights.filter((item) => item.id !== delBtn.dataset.delWeight);
        saveState();
        renderAll();
      }
    });

    document.querySelectorAll(".chart-range-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        chartRange = btn.dataset.range;
        document.querySelectorAll(".chart-range-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.range === chartRange);
        });
        renderWeightChart();
      });
    });
    document.getElementById("toggle-waist-chart").addEventListener("change", renderWeightChart);

    // 設定モーダル
    document.getElementById("btn-close-settings").addEventListener("click", closeSettingsModal);
    document.getElementById("modal-settings").addEventListener("click", (e) => {
      if (e.target.id === "modal-settings") closeSettingsModal();
    });
    document.getElementById("btn-save-settings").addEventListener("click", saveSettingsFromModal);
    document.getElementById("btn-calc-from-profile").addEventListener("click", () => {
      const tempProfile = readProfileFromSettingsModal();
      const calc = calcModeTargets(tempProfile, state.mode);
      document.getElementById("set-target-kcal").value = calc.kcal;
      document.getElementById("set-target-p").value = calc.p;
      document.getElementById("set-target-f").value = calc.f;
      document.getElementById("set-target-c").value = calc.c;
      showToast(`${MODE_META[state.mode].label}で算出しました（${calc.kcal}kcal）`);
    });
    document.getElementById("btn-reset-default-targets").addEventListener("click", () => {
      document.getElementById("set-target-kcal").value = DEFAULT_TARGETS.kcal;
      document.getElementById("set-target-p").value = DEFAULT_TARGETS.p;
      document.getElementById("set-target-f").value = DEFAULT_TARGETS.f;
      document.getElementById("set-target-c").value = DEFAULT_TARGETS.c;
    });
    document.getElementById("btn-toggle-gemini-key").addEventListener("click", () => {
      const inp = document.getElementById("set-gemini-key");
      const isPw = inp.type === "password";
      inp.type = isPw ? "text" : "password";
      document.getElementById("btn-toggle-gemini-key").textContent = isPw ? "隠す" : "表示";
    });
    document.getElementById("btn-sync-pull").addEventListener("click", () => {
      state.settings.gasUrl = document.getElementById("set-gas-url").value.trim();
      pullFromGas();
    });
    document.getElementById("btn-sync-push").addEventListener("click", () => {
      state.settings.gasUrl = document.getElementById("set-gas-url").value.trim();
      pushToGas();
    });
    document.getElementById("btn-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `pfc-backup-${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    document.getElementById("btn-import-json").addEventListener("click", () => {
      document.getElementById("input-import-json").click();
    });
    document.getElementById("input-import-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          state = normalizeState(parsed);
          saveState();
          closeSettingsModal();
          renderAll();
          showToast("JSONバックアップを読み込みました");
        } catch (err) {
          showToast("JSONファイルの形式が不正です", { isError: true });
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    // プリセット管理モーダル
    document.getElementById("btn-manage-presets").addEventListener("click", openPresetsModal);
    document.getElementById("btn-close-presets").addEventListener("click", closePresetsModal);
    document.getElementById("modal-presets").addEventListener("click", (e) => {
      if (e.target.id === "modal-presets") closePresetsModal();
    });
    document.getElementById("btn-pm-cancel").addEventListener("click", resetPresetForm);
    document.getElementById("btn-pm-reset").addEventListener("click", () => {
      state.presets = DEFAULT_PRESETS.map((p) => ({ ...p }));
      saveState();
      renderPresetManagerList();
      renderMealsView();
      showToast("初期17件のプリセットに戻しました");
    });

    document.getElementById("preset-manage-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const editId = document.getElementById("pm-edit-id").value;
      const item = {
        id: editId || genId("p"),
        name: document.getElementById("pm-name").value.trim(),
        kcal: Math.round(Number(document.getElementById("pm-kcal").value) || 0),
        p: round1(Number(document.getElementById("pm-p").value) || 0),
        f: round1(Number(document.getElementById("pm-f").value) || 0),
        c: round1(Number(document.getElementById("pm-c").value) || 0)
      };
      if (!item.name) return;
      if (editId) {
        const idx = state.presets.findIndex((p) => p.id === editId);
        if (idx >= 0) state.presets[idx] = item;
      } else {
        state.presets.unshift(item);
      }
      resetPresetForm();
      saveState();
      renderPresetManagerList();
      renderMealsView();
    });

    document.getElementById("pm-list").addEventListener("click", (e) => {
      const up = e.target.closest("[data-pm-up]");
      if (up) {
        const idx = Number(up.dataset.pmUp);
        if (idx > 0) {
          [state.presets[idx - 1], state.presets[idx]] = [state.presets[idx], state.presets[idx - 1]];
          saveState();
          renderPresetManagerList();
          renderMealsView();
        }
        return;
      }
      const down = e.target.closest("[data-pm-down]");
      if (down) {
        const idx = Number(down.dataset.pmDown);
        if (idx < state.presets.length - 1) {
          [state.presets[idx], state.presets[idx + 1]] = [state.presets[idx + 1], state.presets[idx]];
          saveState();
          renderPresetManagerList();
          renderMealsView();
        }
        return;
      }
      const edit = e.target.closest("[data-pm-edit]");
      if (edit) {
        const p = state.presets.find((item) => item.id === edit.dataset.pmEdit);
        if (!p) return;
        document.getElementById("pm-edit-id").value = p.id;
        document.getElementById("pm-name").value = p.name;
        document.getElementById("pm-kcal").value = p.kcal;
        document.getElementById("pm-p").value = p.p;
        document.getElementById("pm-f").value = p.f;
        document.getElementById("pm-c").value = p.c;
        document.getElementById("btn-pm-save").textContent = "変更を保存";
        document.getElementById("btn-pm-cancel").classList.remove("hidden");
        return;
      }
      const del = e.target.closest("[data-pm-del]");
      if (del) {
        state.presets = state.presets.filter((item) => item.id !== del.dataset.pmDel);
        saveState();
        renderPresetManagerList();
        renderMealsView();
      }
    });

    // リサイズ時グラフ再描画
    window.addEventListener("resize", () => {
      if (activeTab === "weight") {
        renderWeightChart();
      }
    });
  }

  // ==================== 初期化 ====================
  function init() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    bindEvents();
    renderAll();
    if (state.settings.gasUrl) {
      pullFromGas({ silent: true });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
