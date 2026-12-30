(() => {
  "use strict";

  const APP_VERSION = "v5.9.0 正式版";
  const APP_BUILD = 59;
  // v5.6.0 更新红点与未更新强提醒状态（兼容安卓原生热更与网页端）
  const updateAlert = { hasUpdate: false, remoteVer: 0, remoteName: "" };
  function syncUpdateAlert() {
    if (typeof AndroidHotUpdate !== "undefined") {
      try {
        const hs = JSON.parse(AndroidHotUpdate.getStatus() || "{}");
        const cur = Math.max(APP_BUILD, Number(hs.hotVersion || 0), Number(hs.shellCode || 0));
        const rem = Number(hs.lastRemoteVer || 0);
        updateAlert.hasUpdate = !!(hs.hasUpdate || (rem > cur));
        updateAlert.remoteVer = rem;
        updateAlert.remoteName = hs.remoteName || (rem > 0 ? String(rem) : "");
      } catch (_) {}
    }
  }
  function refreshUpdateBadges() {
    document.querySelectorAll(".pref-red-dot").forEach((el) => {
      el.style.display = updateAlert.hasUpdate ? "" : "none";
    });
    const banner = document.getElementById("home-update-alert");
    if (banner) {
      banner.style.display = updateAlert.hasUpdate ? "flex" : "none";
      const vEl = banner.querySelector("[data-ua-ver]");
      if (vEl && updateAlert.remoteName) vEl.textContent = "v" + updateAlert.remoteName;
    }
  }
  window.fzSyncUpdateBadge = () => { syncUpdateAlert(); refreshUpdateBadges(); };
  function triggerUpdateAction() {
    if (typeof AndroidHotUpdate !== "undefined") {
      AndroidHotUpdate.checkNow();
      setTimeout(() => { syncUpdateAlert(); refreshUpdateBadges(); }, 2500);
    } else if (IS_WEB) {
      if ("caches" in window) {
        caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).finally(() => location.reload(true));
      } else {
        location.reload(true);
      }
    }
  }
  syncUpdateAlert();
  if (typeof location !== "undefined" && /^https?:/.test(location.protocol)) {
    fetch("hot-manifest.json?t=" + Date.now(), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => {
        if (m && Number(m.hotVersion || 0) > APP_BUILD) {
          updateAlert.hasUpdate = true;
          updateAlert.remoteVer = Number(m.hotVersion);
          updateAlert.remoteName = String(m.versionName || m.hotVersion);
          refreshUpdateBadges();
        }
      })
      .catch(() => {});
  }
  // v5.5.0 流畅搜索辅助：中文拼音 IME 合成保护 + 防抖 + 无跳动焦点恢复
  function restoreSearchFocus(selector) {
    const el = app.querySelector(selector);
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
    const len = el.value.length;
    try { el.setSelectionRange(len, len); } catch (_) {}
  }
  function bindSmoothSearch(inputEl, onCommit, delay = 140) {
    if (!inputEl) return;
    let composing = false;
    let timer = null;
    const fire = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!composing && inputEl.isConnected) onCommit(inputEl.value);
      }, delay);
    };
    inputEl.addEventListener("compositionstart", () => { composing = true; clearTimeout(timer); });
    inputEl.addEventListener("compositionend", () => { composing = false; fire(); });
    inputEl.addEventListener("input", () => { if (!composing) fire(); });
  }
  function copyTextSafe(text, okTitle = "已复制", okSub = "") {
    const done = () => showRewardToast(okTitle, okSub);
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      let copied = false;
      try { ta.select(); copied = document.execCommand("copy"); }
      catch (_) {} finally { ta.remove(); }
      if (copied) done();
      else showToast("提示", "复制失败", "请手动复制", null);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else fallback();
    } catch (_) { fallback(); }
  }
  const TITLE_KEY = "fazhi-title-v1";
  let equippedTitleId = "";
  try { equippedTitleId = localStorage.getItem(TITLE_KEY) || ""; } catch (_) {}
  // v5.0.0 原生增量热更新回调：后台静默校验落盘后，在软件内轻提示 1 秒生效（无需再跳出安装 APK）
  window.fzHotReady = (verName, changedCount) => {
    document.querySelectorAll(".hot-ota-bar").forEach((el) => el.remove());
    const bar = document.createElement("div");
    bar.className = "hot-ota-bar";
    bar.innerHTML = `<span>✦ 新版 <b>v${esc(verName || "最新")}</b> 已应用内静默更新（${Number(changedCount) || 1} 项）</span><button type="button" data-hot-reload="1">1 秒生效</button>`;
    bar.querySelector("[data-hot-reload]").onclick = () => location.reload();
    document.body.appendChild(bar);
    fb().cue("badge");
  };
  let skipGachaAnim = false;
  const lookupState = { query: "", era: "all", rarity: "all", gender: "all", owned: "all", view: "cutin" };
  const PAGEFX_KEY = "fazhi-pagefx-v1";
  let pageFxOn = true;
  let hasRenderedOnce = false;
  try {
    const pfx = localStorage.getItem(PAGEFX_KEY);
    if (pfx === "0") pageFxOn = false;
  } catch (_) {}
  const LIVE_COVER_KEY = "fazhi-livecover-v1";
  let liveCoverOn = true;
  try {
    const lc = localStorage.getItem(LIVE_COVER_KEY);
    if (lc === "0") liveCoverOn = false;
  } catch (_) {}
  window.fzLiveCoverOn = liveCoverOn;
  function setLiveCover(on) {
    liveCoverOn = !!on;
    window.fzLiveCoverOn = liveCoverOn;
    try { localStorage.setItem(LIVE_COVER_KEY, liveCoverOn ? "1" : "0"); } catch (_) {}
    fb().cue("tap");
  }
  const CUTIN_KEY = "fazhi-cutin-v1";
  let cutinOn = true;
  try {
    const ci = localStorage.getItem(CUTIN_KEY);
    if (ci === "0") cutinOn = false;
  } catch (_) {}
  function setCutinOn(on) {
    cutinOn = !!on;
    try { localStorage.setItem(CUTIN_KEY, cutinOn ? "1" : "0"); } catch (_) {}
    fb().cue("tap");
  }
  const PERSONA_THEME_SET = new Set(["p5", "p3", "p4", "velvet", "p5x", "p3p"]);
  const COUTURE_THEME_SET = new Set(["cloisonne", "baroque", "dunhuang", "era_xianqin", "era_qinhan", "era_weijin", "era_suitang", "era_songyuan", "era_mingqing", "era_jindai"]);
  const VALID_FX_THEMES = new Set(["light", "warm", "dark", "cloisonne", "baroque", "dunhuang", "era_xianqin", "era_qinhan", "era_weijin", "era_suitang", "era_songyuan", "era_mingqing", "era_jindai", "p5", "p3", "p4", "velvet", "p5x", "p3p"]);
  let pageFxTimer = null, viewEnterTimer = null, pageFxRaf = 0, lastPageFxAt = 0;
  function setPageFx(on) {
    pageFxOn = !!on;
    try { localStorage.setItem(PAGEFX_KEY, pageFxOn ? "1" : "0"); } catch (_) {}
  }
  function playPageTransition(force = false) {
    if (!force && !hasRenderedOnce) { hasRenderedOnce = true; return; }
    hasRenderedOnce = true;
    if (!pageFxOn || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const now = performance.now();
    if (!force && now - lastPageFxAt < 140) return;
    lastPageFxAt = now;
    if (pageFxTimer) { clearTimeout(pageFxTimer); pageFxTimer = null; }
    if (viewEnterTimer) { clearTimeout(viewEnterTimer); viewEnterTimer = null; }
    if (pageFxRaf) { cancelAnimationFrame(pageFxRaf); pageFxRaf = 0; }
    document.querySelectorAll(".page-fx-overlay").forEach((el) => el.remove());

    const rawTheme = document.documentElement.dataset.theme || (darkMQ.matches ? "dark" : "light");
    const fxTheme = VALID_FX_THEMES.has(rawTheme) ? rawTheme : "light";
    const enterCls = (fxTheme === "velvet" || COUTURE_THEME_SET.has(fxTheme)) ? "view-enter-velvet" : (PERSONA_THEME_SET.has(fxTheme) ? "view-enter-persona" : "view-enter-guofeng");

    const ov = document.createElement("div");
    ov.className = `page-fx-overlay fx-${fxTheme}`;
    ov.innerHTML = '<span class="pfx-a"></span><span class="pfx-b"></span>';
    document.body.appendChild(ov);

    app.classList.remove("view-enter-persona", "view-enter-guofeng", "view-enter-velvet");
    pageFxRaf = requestAnimationFrame(() => {
      pageFxRaf = 0;
      if (!force) app.classList.add(enterCls);
    });
    pageFxTimer = setTimeout(() => { ov.remove(); pageFxTimer = null; }, 490);
    viewEnterTimer = setTimeout(() => {
      app.classList.remove("view-enter-persona", "view-enter-guofeng", "view-enter-velvet");
      viewEnterTimer = null;
    }, 360);
  }
  const ASSISTANT_KEY = "fazhi-assistant-v1";
  let assistantPref = "auto";
  try {
    const as = localStorage.getItem(ASSISTANT_KEY);
    if (as) assistantPref = as;
  } catch (_) {}
  const cardCutinSrc = (id) => {
    const kId = String(id || "C01").replace(/^C/, "K");
    return (typeof location !== "undefined" && location.protocol === "file:" ? "" : "cutins/") + kId + ".jpg";
  };
  function resolveAssistantCard(forCutin = false) {
    if (typeof CARDS === "undefined" || !CARDS.length) return null;
    if (assistantPref && assistantPref !== "auto") {
      const exact = CARDS.find((c) => c.id === assistantPref);
      if (exact) return exact;
    }
    const owned = CARDS.filter((c) => store && store.gacha && store.gacha.cards && (store.gacha.cards[c.id] || 0) > 0);
    const pool = owned.length ? owned : CARDS;
    if (forCutin) return pool[Math.floor(Math.random() * pool.length)];
    const rank = { UR: 4, SSR: 3, SR: 2, R: 1 };
    return pool.slice().sort((a, b) => (rank[b.rarity] || 0) - (rank[a.rarity] || 0))[0] || CARDS[0];
  }
  function setAssistantCard(id) {
    assistantPref = id || "auto";
    try { localStorage.setItem(ASSISTANT_KEY, assistantPref); } catch (_) {}
    fb().cue("theme_switch");
  }
  const COVER_KEY = "fazhi-cover-v1";
  let coverPref = "poster_xianqin";
  try {
    const cv = localStorage.getItem(COVER_KEY);
    if (cv) coverPref = cv;
  } catch (_) {}
  function resolveCoverTheme() {
    const listCv = typeof COVER_THEMES !== "undefined" ? COVER_THEMES : [];
    if (!listCv.length) return { id: "poster_xianqin", name: "先秦 · 铸鼎启律", dark: true, coverBg: "#121817" };
    if (coverPref === "auto") {
      const idx = (new Date().getDate() + new Date().getMonth() * 3) % listCv.length;
      return listCv[idx];
    }
    return listCv.find((x) => x.id === coverPref) || listCv[0];
  }
  const IS_WEB = typeof location !== "undefined" && location.protocol !== "file:";
  const UA_STR = typeof navigator !== "undefined" ? (navigator.userAgent || "") : "";
  const IS_IOS = /iP(hone|ad|od)/i.test(UA_STR) || (typeof navigator !== "undefined" && navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const IS_STANDALONE = (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || (typeof navigator !== "undefined" && navigator.standalone === true);
  const IS_INAPP_IOS = IS_IOS && /MicroMessenger|QQ\/|Weibo|XiaoHongShu|xhs|Toutiao|DingTalk|FBAN|FBAV|Line\//i.test(UA_STR);
  let webReleaseInfo = { versionCode: APP_BUILD, versionName: APP_VERSION.replace(/^v/, ""), sha256: "" };
  if (IS_WEB && typeof fetch === "function") {
    fetch("release.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.versionCode && d.versionName) {
          webReleaseInfo = d;
          const verEl = document.querySelector("[data-web-dl-ver]");
          if (verEl) verEl.textContent = `v${d.versionName}`;
          const linkEl = document.querySelector("[data-web-dl-href]");
          if (linkEl) linkEl.href = `fazhi-${d.versionCode}.apk`;
        }
      })
      .catch(() => {});
  }
  const STORE_KEY = "fazhi-quiz-v1";
  const THEME_KEY = "fazhi-theme-v1";
  const FONT_KEY = "fazhi-font-v1";
  const AUTONEXT_KEY = "fazhi-autonext-v1";
  const TIMED_SECONDS = 90;
  const RANDOM_COUNT = 10;
  const PRACTICE_COUNT = 10;
  const DAILY_GOAL = 20;
  const PACK_EVERY = 5;

  const KEYS = ["A", "B", "C", "D"];
  const TYPE_NAME = { single: "单选", multi: "多选", judge: "判断", material: "材料", fresh: "新题", free: "自由练习", srs: "遗忘曲线复习" };
  const EXAMS = {
    fakao: { name: "法考风格模拟卷", tag: "fakao", single: 20, multi: 10, desc: "仿国家统一法律职业资格考试“中国法律史”：单选 20 题（每题 1 分，含材料题）、多选 10 题（每题 2 分，错选、漏选均不得分）。支持答题卡回看与中断续考。" },
    kaoyan: { name: "法硕风格模拟卷", tag: "kaoyan", single: 20, multi: 10, desc: "仿法律硕士联考“中国法制史”：单选 20 题（每题 1 分，含材料题）、多选 10 题（每题 2 分，多选、少选、错选均不得分）。支持答题卡回看与中断续考。" },
  };

  const app = document.getElementById("app");
  if (!app) return;
  const fb = () => window.FZ_FEEDBACK || {
    prefs: { bgm: false, sfx: false, haptic: false, bgmVol: 0.72, sfxVol: 0.85, trackLock: "auto", bgmStyle: "auto" },
    TRACKS: {},
    OST_TRACKS: {},
    cue: () => {}, playSfx: () => {}, playVoice: () => false, stopVoice: () => {}, vibrate: () => {}, spawnSparks: () => {},
    toggle: () => false, setScene: () => {}, setUrgent: () => {}, setVolume: () => {}, setTrackLock: () => {}, setBgmStyle: () => {}, currentTrack: () => "ost:overture-main", currentTrackLabel: () => "律动山河",
  };

  // ---------- 界面主题工坊（七朝盛世高定 × 3 款传世典藏 × 经典国风 × 女神异闻录）与字号 ----------
  const THEME_ASSET_BASE = (typeof location !== "undefined" && location.protocol === "file:") ? "" : "themes/";
  (() => {
    const rs = document.documentElement.style;
    rs.setProperty("--bg-cloisonne", `url("${THEME_ASSET_BASE}T_cloisonne.jpg")`);
    rs.setProperty("--bg-baroque", `url("${THEME_ASSET_BASE}T_baroque.jpg")`);
    rs.setProperty("--bg-dunhuang", `url("${THEME_ASSET_BASE}T_dunhuang.jpg")`);
    ["xianqin", "qinhan", "weijin", "suitang", "songyuan", "mingqing", "jindai"].forEach((e) => {
      rs.setProperty(`--bg-${e}`, `url("${THEME_ASSET_BASE}T_${e}.jpg")`);
    });
    rs.setProperty("--frame-ur", `url("${THEME_ASSET_BASE}F_ur.png")`);
    rs.setProperty("--frame-ssr", `url("${THEME_ASSET_BASE}F_ssr.png")`);
    rs.setProperty("--frame-sr", `url("${THEME_ASSET_BASE}F_sr.png")`);
  })();
  const UI_THEMES = [
    { id: "era_xianqin",  group: "dynasty", name: "先秦 · 铸鼎铭金", tag: "七朝·先秦", couture: true, desc: "商周青铜饕餮错金 × 铜绿古韵 · 铭牌金简按键", swatches: ["#0c1412", "#2d7d6e", "#e0be6f", "#bf3a28"], meta: "#0c1412" },
    { id: "era_qinhan",   group: "dynasty", name: "秦汉 · 漆器云气", tag: "七朝·秦汉", couture: true, desc: "马王堆玄黑朱漆云气 × 鎏金玉玺 · 印绶朱漆按键", swatches: ["#120a0a", "#c93626", "#e8be63", "#f7efe1"], meta: "#120a0a" },
    { id: "era_weijin",   group: "dynasty", name: "魏晋 · 螺钿清辉", tag: "七朝·魏晋", couture: true, desc: "六朝青瓷冰裂 × 螺钿月竹流光 · 玉佩青釉按键", swatches: ["#0b161b", "#4f9e95", "#d8e8ec", "#d9c58e"], meta: "#0b161b" },
    { id: "era_suitang",  group: "dynasty", name: "隋唐 · 宝相织锦", tag: "七朝·隋唐", couture: true, desc: "盛唐联珠团窠织金锦 × 牡丹绛紫 · 宫锦金饰按键", swatches: ["#1a0d16", "#f0c96a", "#d6424f", "#2a6fb0"], meta: "#1a0d16" },
    { id: "era_songyuan", group: "dynasty", name: "宋元 · 汝窑金缮", tag: "七朝·宋元", couture: true, desc: "浅奢天青汝窑开片 × 缂丝金缮 · 牙牌玉简按键", swatches: ["#edf3f1", "#b38938", "#25576b", "#b5372a"], meta: "#182628" },
    { id: "era_mingqing", group: "dynasty", name: "明清 · 紫禁宫锦", tag: "七朝·明清", couture: true, desc: "海水江崖龙袍缂丝 × 剔红雕漆 · 御批金匾按键", swatches: ["#1a0a0c", "#ecc25c", "#c42b23", "#1e7682"], meta: "#1a0a0c" },
    { id: "era_jindai",   group: "dynasty", name: "近代 · 鎏金大理石", tag: "七朝·近代", couture: true, desc: "浅奢海派 Art Deco 铜雕大理石 · 建筑阶梯按键", swatches: ["#f3eee4", "#a88032", "#1a3548", "#a82c28"], meta: "#182026" },
    { id: "cloisonne",    group: "couture", name: "鎏金掐丝",        tag: "高定·景泰蓝", couture: true, desc: "宫廷景泰蓝釉 × 24K 鎏金掐丝卷草 · 繁复华贵", swatches: ["#091724", "#176b7a", "#e4c474", "#c93f2e"], meta: "#091724" },
    { id: "baroque",      group: "couture", name: "凡尔赛法典",      tag: "高定·巴洛克", couture: true, desc: "欧陆浮雕羊皮卷 × 鎏金茛苕叶 × 威尼斯绛红",   swatches: ["#f6efe0", "#6e1726", "#b88a34", "#241914"], meta: "#241914" },
    { id: "dunhuang",     group: "couture", name: "敦煌藻井",        tag: "高定·截金彩", couture: true, desc: "盛唐莫高窟藻井 × 石青石绿朱砂 × 截金宝相花", swatches: ["#161018", "#2d8c78", "#e8be66", "#d95836"], meta: "#161018" },
    { id: "auto",         group: "classic", name: "跟随系统",        tag: "AUTO",        desc: "随系统深浅色自动切换",                       swatches: ["#f6f4eb", "#151b1a", "#c93220", "#c98a12"], meta: "#161d1c" },
    { id: "light",        group: "classic", name: "浅色宣纸",        tag: "国风",        desc: "新中式宋韵素宣 · 清雅耐读",                  swatches: ["#f6f4eb", "#fffef8", "#c93220", "#176447"], meta: "#161d1c" },
    { id: "warm",         group: "classic", name: "暖玉护眼",        tag: "国风",        desc: "温润羊皮宣纸 · 久读护眼",                    swatches: ["#f4ead4", "#fbf5e6", "#b8311f", "#b67a12"], meta: "#2b231b" },
    { id: "dark",         group: "classic", name: "深色墨纸",        tag: "国风",        desc: "黛绿古墨夜读 · 沉静柔和",                    swatches: ["#151b1a", "#1e2624", "#e35843", "#e5b34b"], meta: "#151b1a" },
    { id: "p5",           group: "classic", name: "怪盗朱红",        tag: "P5R",         desc: "女神异闻录5 风格 · 朱红漆黑斜切",            swatches: ["#0d0d11", "#e61529", "#ffffff", "#ffe600"], meta: "#0d0d11" },
    { id: "p3",           group: "classic", name: "午夜苍蓝",        tag: "P3R",         desc: "女神异闻录3 Reload · 电光青蓝玻璃",          swatches: ["#071429", "#00d4ff", "#1c64ff", "#eef8ff"], meta: "#071429" },
    { id: "p4",           group: "classic", name: "黄金电视",        tag: "P4G",         desc: "女神异闻录4 黄金版 · 明黄波普彩条",          swatches: ["#ffd000", "#fffef5", "#141418", "#e6223d"], meta: "#ffd000" },
    { id: "velvet",       group: "classic", name: "天鹅绒室",        tag: "VELVET",      desc: "天鹅绒房间 · 皇家丝绒蓝与鎏金",              swatches: ["#0b1133", "#152056", "#e6c25b", "#f7f2e3"], meta: "#0b1133" },
    { id: "p5x",          group: "classic", name: "幻影霓虹",        tag: "P5X",         desc: "曜黑紫 × 霓虹绯红 × 香槟金",                 swatches: ["#0e0918", "#ff2663", "#a24dff", "#ffd266"], meta: "#0e0918" },
    { id: "p3p",          group: "classic", name: "绯樱月影",        tag: "P3P",         desc: "深梅紫 × 绯樱粉 × 暖金斜切",                 swatches: ["#1a0a14", "#ff4f8b", "#ffd166", "#fff5f8"], meta: "#1a0a14" },
  ];
  const VALID_THEMES = UI_THEMES.map((x) => x.id);
  const currentThemeObj = () => UI_THEMES.find((x) => x.id === themePref) || UI_THEMES[0];

  let themePref = "auto";
  let fontPref = "md";
  let autoNext = false;
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (VALID_THEMES.includes(t)) themePref = t;
    const f = localStorage.getItem(FONT_KEY);
    if (["sm", "md", "lg", "xl"].includes(f)) fontPref = f;
    autoNext = localStorage.getItem(AUTONEXT_KEY) === "1";
  } catch (_) {}

  const darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : { matches: false };
  function applyTheme() {
    const resolved = themePref === "auto" ? (darkMQ.matches ? "dark" : "light") : themePref;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.fs = fontPref;
    const meta = document.querySelector('meta[name="theme-color"]');
    const obj = UI_THEMES.find((x) => x.id === resolved);
    if (meta) meta.setAttribute("content", obj ? obj.meta : "#161d1c");
  }
  function setTheme(next, silent = false) {
    if (!VALID_THEMES.includes(next)) return;
    themePref = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    applyTheme();
    if (!silent) {
      fb().cue("theme_switch");
      playPageTransition(true);
    }
    const pill = document.querySelector('[data-act="theme-picker"]');
    if (pill) pill.textContent = `✦ 主题 · ${currentThemeObj().name} ▾`;
  }
  function renderThemeSwatchGrid() {
    const groups = [
      ["dynasty", "✦ 七朝盛世 · 朝代纷繁高定（7 款）"],
      ["couture", "✦ 传世典藏 · 华丽高定（3 款）"],
      ["classic", "经典国风 & 女神异闻录系列（10 款）"],
    ];
    return groups.map(([g, label]) => {
      const items = UI_THEMES.filter((t) => t.group === g);
      return `<div class="th-sec-title">${label}</div><div class="th-grid">${items.map((t) => `
      <button type="button" class="th-card ${t.couture ? "couture" : ""} ${themePref === t.id ? "on" : ""}" data-set-theme="${t.id}" data-silent="1">
        <div class="th-swatches">${t.swatches.map((c) => `<i style="background:${c}"></i>`).join("")}</div>
        <div class="th-head"><strong>${t.couture ? "✦ " : ""}${esc(t.name)}</strong><span class="th-tag">${esc(t.tag)}</span></div>
        <small>${esc(t.desc)}</small>
      </button>`).join("")}</div>`;
    }).join("");
  }
  function openThemePicker() {
    const p = fb().prefs || {};
    const sfxStyle = p.sfxStyle || "auto";
    const mask = showModal({
      title: "界面主题工坊 · 七朝高定 · 传世典藏 · 女神异闻录",
      bodyHtml: `
        <div class="set-group" style="margin-bottom:12px">
          <h4>交互音效音色 <small>自动匹配界面风格，亦可手动锁定</small></h4>
          <div class="seg-row" style="grid-template-columns:repeat(3,1fr)">
            ${[["auto", "智能随主题"], ["persona", "女神异闻录律动"], ["guofeng", "新中式丝竹"]].map(([k, lbl]) =>
              `<button type="button" class="seg-btn ${sfxStyle === k ? "on" : ""}" data-set-sfxstyle="${k}" data-silent="1">${lbl}</button>`).join("")}
          </div>
        </div>
        <div class="set-group" style="margin-bottom:0">
          <h4>选择界面主题 <small>共 ${UI_THEMES.length - 1} 款风格 · 实时切换</small></h4>
          ${renderThemeSwatchGrid()}
        </div>`,
    });
    mask.querySelectorAll("[data-set-theme]").forEach((b) => {
      b.onclick = () => {
        setTheme(b.dataset.setTheme);
        mask.querySelectorAll("[data-set-theme]").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
    mask.querySelectorAll("[data-set-sfxstyle]").forEach((b) => {
      b.onclick = () => {
        if (fb().setSfxStyle) fb().setSfxStyle(b.dataset.setSfxstyle);
        mask.querySelectorAll("[data-set-sfxstyle]").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
  }
  function showStreakCutin(combo, customCard = null) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (combo > 0 && !cutinOn) return;
    const card = customCard || resolveAssistantCard(true);
    let en = "1 MORE!", cn = `${combo} 连妙断`;
    if (combo === 0) { en = "ALL-OUT!"; cn = "助阵名家 · 斩杀奥义"; }
    else if (combo >= 10) { en = "ALL-OUT!"; cn = `${combo} 连封神 · 法理无双`; }
    else if (combo >= 8) { en = "SHOWTIME!"; cn = `${combo} 连神断 · 势如破竹`; }
    else if (combo >= 5) { en = "CRITICAL!"; cn = `${combo} 连破案 · 铁证如山`; }
    document.querySelectorAll(".persona-cutin").forEach((el) => el.remove());
    const wrap = document.createElement("div");
    wrap.className = "persona-cutin";
    const cutSrc = card ? cardCutinSrc(card.id) : "";
    wrap.innerHTML = `
      <div class="persona-cutin-strip">
        ${cutSrc ? `<img class="persona-cutin-art" src="${cutSrc}" alt="${esc(card.name)}斩杀立绘" />` : ""}
        <div class="persona-cutin-shade"></div>
        <div class="persona-cutin-copy">
          <div class="persona-cutin-kicker">${en}<small>${cn}</small></div>
          ${card ? `<div class="persona-cutin-who"><strong>${esc(card.name)}</strong><span>“${esc(card.quote)}”</span></div>` : ""}
        </div>
      </div>`;
    document.body.appendChild(wrap);
    wrap.onclick = () => { fb().stopVoice(); wrap.remove(); };
    fb().cue("streak_cutin");
    if (card) {
      setTimeout(() => {
        if (document.body.contains(wrap)) fb().playVoice(card.id);
      }, 220);
    }
    setTimeout(() => wrap.remove(), 2200);
  }
  function openAssistantPicker(filterEra = "all") {
    const ownedCards = CARDS.filter((c) => (store.gacha.cards[c.id] || 0) > 0);
    const list = (ownedCards.length ? ownedCards : CARDS.slice(0, 14)).filter((c) => filterEra === "all" || c.era === filterEra);
    const eras = [["all", "全部"]].concat(ERAS.map((e) => [e.id, e.name]));
    const mask = showModal({
      title: `助阵名家 · P5 斩杀立绘（${ownedCards.length ? `已收录 ${ownedCards.length}` : "未抽卡预览 14"} 位）`,
      bodyHtml: `
        <div class="cv-picker">
          <div class="cv-top-acts">
            <button type="button" class="btn ${assistantPref === "auto" ? "" : "secondary"}" data-as-auto="1" style="padding:7px 12px;font-size:12px">✦ 每次连击随机登场${assistantPref === "auto" ? "（当前）" : ""}</button>
            <button type="button" class="btn secondary" data-as-preview="1" style="padding:7px 12px;font-size:12px">▶ 试播斩杀</button>
            <button type="button" class="btn ${cutinOn ? "" : "secondary"}" data-as-toggle-cutin="1" style="padding:7px 12px;font-size:12px">${cutinOn ? "🔊 连对斩杀：开" : "🔇 连对斩杀：关"}</button>
          </div>
          <div class="lore-era-tabs">
            ${eras.map(([id, name]) => `<button type="button" class="chip ${filterEra === id ? "on" : ""}" data-as-era="${id}">${esc(name)}</button>`).join("")}
          </div>
          <div class="assist-grid">
            ${list.map((c) => `
              <button type="button" class="assist-opt ${assistantPref === c.id ? "on" : ""}" data-as-pick="${c.id}">
                <img src="${cardCutinSrc(c.id)}" alt="${esc(c.name)}斩杀立绘" loading="lazy" />
                <div class="assist-opt-meta">
                  <strong>${esc(c.name)} · ${c.rarity}</strong>
                  <small>${esc(eraOf(c.era).name)} · ${esc(c.epithet.split("·")[0].trim())}</small>
                </div>
              </button>`).join("")}
          </div>
        </div>`,
    });
    mask.querySelector("[data-as-auto]").onclick = () => {
      setAssistantCard("auto");
      closeModal();
      renderHome();
    };
    const asTog = mask.querySelector("[data-as-toggle-cutin]");
    if (asTog) {
      asTog.onclick = () => {
        setCutinOn(!cutinOn);
        asTog.classList.toggle("secondary", !cutinOn);
        asTog.textContent = cutinOn ? "🔊 连对斩杀：开" : "🔇 连对斩杀：关";
      };
    }
    mask.querySelector("[data-as-preview]").onclick = () => {
      showStreakCutin(0, resolveAssistantCard(false));
    };
    mask.querySelectorAll("[data-as-era]").forEach((b) => {
      b.onclick = () => openAssistantPicker(b.dataset.asEra);
    });
    mask.querySelectorAll("[data-as-pick]").forEach((b) => {
      b.onclick = () => {
        setAssistantCard(b.dataset.asPick);
        closeModal();
        renderHome();
      };
    });
  }
  function setFont(next) {
    if (!["sm", "md", "lg", "xl"].includes(next)) return;
    fontPref = next;
    try { localStorage.setItem(FONT_KEY, next); } catch (_) {}
    applyTheme();
  }
  function setAutoNext(on) {
    autoNext = !!on;
    try { localStorage.setItem(AUTONEXT_KEY, autoNext ? "1" : "0"); } catch (_) {}
  }
  if (darkMQ.addEventListener) darkMQ.addEventListener("change", applyTheme);
  applyTheme();

  // ---------- 规范化题库 ----------
  QUESTIONS.forEach((q) => {
    if (!q.type) q.type = Array.isArray(q.answer) ? "multi" : "single";
    if (q.type === "multi" && Array.isArray(q.answer)) q.answer = q.answer.slice().sort((a, b) => a - b);
    if (!q.tags) q.tags = [];
  });

  // ---------- 存档 ----------
  const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const yesterdayStr = () => {
    const d = new Date(Date.now() - 86400000);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const defaultStore = () => ({
    unlocked: 1, stars: {}, best: { random: 0, timed: 0, fakao: 0, kaoyan: 0 },
    wrong: {}, totalAnswered: 0, totalCorrect: 0,
  });
  let store;
  let storeReadable = true;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw new Error("Invalid save");
    store = { ...defaultStore(), ...saved };
    store.best = Object.assign(defaultStore().best, saved.best || {});
  } catch (e) {
    // 启动时会自动保存，读取失败时不能用空白进度覆盖原存档。
    storeReadable = false;
    store = defaultStore();
    document.body.classList.add("unsaved");
  }

  const positions = new Map(QUESTIONS.map((q, i) => [q.id, i]));
  const allIds = () => QUESTIONS.map((_, i) => i);
  const idsWhere = (fn) => {
    const ids = [];
    QUESTIONS.forEach((q, i) => { if (fn(q, i)) ids.push(i); });
    return ids;
  };
  const eraIndices = new Map();
  QUESTIONS.forEach((q, i) => {
    if (!eraIndices.has(q.era)) eraIndices.set(q.era, []);
    eraIndices.get(q.era).push(i);
  });
  const idsOfEra = (eraId) => eraIndices.get(eraId) || [];
  const freshIndices = idsWhere((q) => q.id.startsWith("A"));
  const searchText = new WeakMap();
  const cardSearchText = (c) => `${c.name} ${c.epithet} ${eraOf(c.era).name} ${c.deeds} ${c.quote} ${c.culture || ""} ${c.bio || ""}`;
  const subjectiveSearchText = (q) => `${q.id} ${q.title} ${q.material || ""} ${q.officialAnswer || ""} ${q.academicView || ""} ${q.source || ""}`;
  const questionSearchText = (q) => `${q.q} ${q.material || ""} ${q.explain} ${q.source || ""} ${q.options.join(" ")}`;
  function matchesSearch(item, keyword, describe) {
    if (!searchText.has(item)) searchText.set(item, describe(item).toLowerCase());
    return searchText.get(item).includes(keyword);
  }
  const list = (x) => Array.isArray(x) ? x : [];
  const valid = (v, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0;

  const wrong = {};
  for (const [key, count] of Object.entries(store.wrong || {})) {
    const id = /^\d+$/.test(key) ? "L" + key.padStart(3, "0") : key;
    if (positions.has(id) && Number.isSafeInteger(count) && count > 0) wrong[id] = count;
  }
  store.wrong = wrong;
  store.unlocked = valid(store.unlocked, ERAS.length) || 1;
  store.totalAnswered = valid(store.totalAnswered);
  store.totalCorrect = valid(store.totalCorrect, store.totalAnswered);
  const stars = {};
  for (const era of ERAS) stars[era.id] = valid((store.stars || {})[era.id], 3);
  store.stars = stars;
  for (const k of Object.keys(store.best)) store.best[k] = valid(store.best[k]);

  // 重点收藏夹
  const bookmarks = new Set(list(store.bookmarks).filter((id) => positions.has(id)));
  store.bookmarks = Array.from(bookmarks);

  // 每日打卡
  function ensureDaily() {
    const td = todayStr();
    const d = store.daily && typeof store.daily === "object" ? store.daily : {};
    if (d.date !== td) {
      const keepStreak = d.date === yesterdayStr() && valid(d.count) > 0 ? valid(d.streak) : (d.date === td ? valid(d.streak) : 0);
      store.daily = { date: td, count: 0, streak: keepStreak, claimed: false };
    } else {
      store.daily = { date: td, count: valid(d.count), streak: valid(d.streak), claimed: !!d.claimed };
    }
    return store.daily;
  }
  ensureDaily();

  // 法史群英谱 · 集换式卡牌状态
  const cardById = new Map((typeof CARDS !== "undefined" ? CARDS : []).map((c) => [c.id, c]));
  const rawGacha = store.gacha && typeof store.gacha === "object" ? store.gacha : {};
  const packKeys = ["all", ...ERAS.map((e) => e.id)];
  const packs = {};
  for (const k of packKeys) packs[k] = valid((rawGacha.packs || {})[k]);
  const ownedCards = {};
  for (const [cid, cnt] of Object.entries(rawGacha.cards || {})) {
    if (cardById.has(cid) && Number.isSafeInteger(cnt) && cnt > 0) ownedCards[cid] = cnt;
  }
  store.gacha = {
    packs,
    cards: ownedCards,
    dust: valid(rawGacha.dust),
    pity: valid(rawGacha.pity, 9),
    progress: valid(rawGacha.progress, PACK_EVERY - 1),
    welcomed: !!rawGacha.welcomed,
    claimedBonds: [...new Set(list(rawGacha.claimedBonds))],
  };

  // 主观题掌握、收藏与草稿状态
  const allSubjective = typeof SUBJECTIVE_QUESTIONS !== "undefined" ? SUBJECTIVE_QUESTIONS : [];
  store.subMastered = [...new Set(list(store.subMastered))];
  store.subFav = [...new Set(list(store.subFav))];
  store.subDrafts = store.subDrafts && typeof store.subDrafts === "object" ? store.subDrafts : {};

  // 艾宾浩斯遗忘曲线（+1/+3/+7 天）与分朝代/分题型学情统计
  const SRS_INTERVALS = [1, 3, 7];
  function offsetDateStr(days) {
    const dt = new Date(Date.now() + days * 86400000);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }
  store.srs = store.srs && typeof store.srs === "object" ? store.srs : {};
  store.srsMastered = valid(store.srsMastered);
  store.flashMastered = [...new Set(list(store.flashMastered))];
  store.eraStats = store.eraStats && typeof store.eraStats === "object" ? store.eraStats : {};
  store.typeStats = store.typeStats && typeof store.typeStats === "object" ? store.typeStats : {};
  // 将已有错题自动纳入遗忘曲线今日待复习队列
  Object.keys(store.wrong || {}).forEach((qid) => {
    if (positions.has(qid) && !store.srs[qid]) {
      store.srs[qid] = { stage: 0, due: todayStr(), last: "" };
    }
  });
  function srsDueIds() {
    const td = todayStr();
    return Object.entries(store.srs)
      .filter(([qid, info]) => positions.has(qid) && info && (!info.due || info.due <= td))
      .sort((a, b) => (a[1].stage || 0) - (b[1].stage || 0))
      .map(([qid]) => positions.get(qid));
  }
  function srsUpcomingCount() {
    const td = todayStr();
    return Object.entries(store.srs).filter(([qid, info]) => positions.has(qid) && info && info.due > td).length;
  }

  // 卡牌羁绊状态辅助
  const allBonds = typeof CARD_BONDS !== "undefined" ? CARD_BONDS : [];
  function bondProgress(b) {
    if (b.femaleNeed) {
      const ownedFem = CARDS.filter((c) => c.female && (store.gacha.cards[c.id] || 0) > 0).length;
      return { have: ownedFem, need: b.femaleNeed, done: ownedFem >= b.femaleNeed };
    }
    const members = b.members || [];
    const have = members.filter((cid) => (store.gacha.cards[cid] || 0) > 0).length;
    return { have, need: members.length, done: members.length > 0 && have >= members.length };
  }
  function claimableBondCount() {
    return allBonds.filter((b) => bondProgress(b).done && !store.gacha.claimedBonds.includes(b.id)).length;
  }
  function claimBond(bondId) {
    const b = allBonds.find((x) => x.id === bondId);
    if (!b || !bondProgress(b).done || store.gacha.claimedBonds.includes(bondId)) return false;
    const p = (b.rewards && b.rewards.packs) || 0;
    const d = (b.rewards && b.rewards.dust) || 0;
    if (p > 0) store.gacha.packs.all += p;
    if (d > 0) store.gacha.dust += d;
    store.gacha.claimedBonds.push(bondId);
    save();
    showRewardToast(`羁绊激活 · ${b.name}`, `群英卡包 ×${p} · 法典星尘 ×${d}`);
    fb().cue("gacha_ur");
    return true;
  }
  if (!store.gacha.welcomed) {
    // 首次升级 v1.8.0 赠送迎新卡包（老玩家按历史答对数加赠，最多 10 包，新玩家送 1 包）
    const welcomeGift = Math.min(10, Math.max(1, Math.floor(store.totalCorrect / 10) + 1));
    store.gacha.packs.all += welcomeGift;
    store.gacha.welcomed = true;
  }

  // 邮箱与公告已读/领奖状态
  const allMails = typeof SYSTEM_MAILS !== "undefined" ? SYSTEM_MAILS : [];
  const allNotices = typeof ANNOUNCEMENTS !== "undefined" ? ANNOUNCEMENTS : [];
  const rawMail = store.mail && typeof store.mail === "object" ? store.mail : {};
  store.mail = {
    read: [...new Set(list(rawMail.read))],
    claimed: [...new Set(list(rawMail.claimed))],
  };
  store.seenNotices = [...new Set(list(store.seenNotices))];

  function mailUnreadCount() {
    return allMails.filter((m) => !store.mail.read.includes(m.id) || (hasMailReward(m) && !store.mail.claimed.includes(m.id))).length;
  }
  function hasMailReward(m) {
    return !!(m && m.rewards && ((m.rewards.packs || 0) > 0 || (m.rewards.dust || 0) > 0));
  }
  function unclaimedMailCount() {
    return allMails.filter((m) => hasMailReward(m) && !store.mail.claimed.includes(m.id)).length;
  }
  function noticeUnreadCount() {
    return allNotices.filter((n) => !store.seenNotices.includes(n.id)).length;
  }
  function claimMailReward(mailId) {
    const m = allMails.find((x) => x.id === mailId);
    if (!m || !hasMailReward(m) || store.mail.claimed.includes(mailId)) return false;
    const p = m.rewards.packs || 0;
    const d = m.rewards.dust || 0;
    if (p > 0) store.gacha.packs.all += p;
    if (d > 0) store.gacha.dust += d;
    if (!store.mail.read.includes(mailId)) store.mail.read.push(mailId);
    store.mail.claimed.push(mailId);
    save();
    const parts = [];
    if (p > 0) parts.push(`群英卡包 ×${p}`);
    if (d > 0) parts.push(`法典星尘 ×${d}`);
    showRewardToast("邮箱礼赠已领取", parts.join(" · "));
    fb().cue("badge");
    return true;
  }
  function claimAllMailRewards() {
    let totalP = 0;
    let totalD = 0;
    let count = 0;
    allMails.forEach((m) => {
      if (hasMailReward(m) && !store.mail.claimed.includes(m.id)) {
        totalP += m.rewards.packs || 0;
        totalD += m.rewards.dust || 0;
        if (!store.mail.read.includes(m.id)) store.mail.read.push(m.id);
        store.mail.claimed.push(m.id);
        count++;
      }
    });
    if (!count) return false;
    store.gacha.packs.all += totalP;
    store.gacha.dust += totalD;
    save();
    const parts = [];
    if (totalP > 0) parts.push(`群英卡包 ×${totalP}`);
    if (totalD > 0) parts.push(`法典星尘 ×${totalD}`);
    showRewardToast(`一键领取 ${count} 封礼信`, parts.join(" · "));
    fb().cue("badge");
    return true;
  }

  function cardStars(count) {
    if (!count || count <= 0) return 0;
    let s = 0;
    for (let i = 0; i < CARD_STAR_THRESHOLDS.length; i++) {
      if (count >= CARD_STAR_THRESHOLDS[i]) s = i + 1;
    }
    return s;
  }
  function cardNextNeed(count) {
    const s = cardStars(count);
    if (s >= 5) return 0;
    return CARD_STAR_THRESHOLDS[s] - count;
  }
  function totalPacks() {
    return Object.values(store.gacha.packs).reduce((a, b) => a + b, 0);
  }
  function ownedCardCount() {
    return Object.keys(store.gacha.cards).length;
  }
  function totalCardStars() {
    return Object.values(store.gacha.cards).reduce((s, cnt) => s + cardStars(cnt), 0);
  }
  function packName(key) {
    if (key === "all") return "群英卡包";
    return eraOf(key).name + "卡包";
  }

  function sanitizeDraft(d) {
    if (!d || !EXAMS[d.examKey] || !Array.isArray(d.queue) || !d.queue.length) return null;
    const queue = d.queue.filter((id) => positions.has(id));
    if (queue.length !== d.queue.length) return null;
    const answers = {};
    for (const [k, v] of Object.entries(d.answers || {})) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < queue.length && Array.isArray(v) && v.length) {
        const q = QUESTIONS[positions.get(queue[idx])];
        const clean = [...new Set(v.filter((n) => Number.isInteger(n) && n >= 0 && n < q.options.length))].sort((a, b) => a - b);
        if (clean.length) answers[idx] = clean;
      }
    }
    const flagged = [...new Set(list(d.flagged).filter((n) => Number.isInteger(n) && n >= 0 && n < queue.length))];
    const orders = {};
    for (const [k, arr] of Object.entries(d.orders || {})) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx < queue.length && Array.isArray(arr)) {
        const q = QUESTIONS[positions.get(queue[idx])];
        if (arr.length === q.options.length && new Set(arr).size === arr.length && arr.every((n) => Number.isInteger(n) && n >= 0 && n < arr.length)) {
          orders[idx] = arr;
        }
      }
    }
    return {
      examKey: d.examKey, queue, answers, flagged, orders,
      idx: Math.min(queue.length - 1, valid(d.idx, queue.length - 1)),
      elapsed: valid(d.elapsed),
    };
  }
  store.examDraft = sanitizeDraft(store.examDraft);

  const save = () => {
    if (!storeReadable) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
      document.body.classList.remove("unsaved");
    }
    catch (_) { document.body.classList.add("unsaved"); }
  };

  function grantPacks(packKey, count, g, reason = "") {
    if (!count || count <= 0) return;
    const key = store.gacha.packs[packKey] != null ? packKey : "all";
    store.gacha.packs[key] += count;
    if (g) g.packsWon = (g.packsWon || 0) + count;
    if (reason) showRewardToast(reason, `+${count} ${packName(key)}`);
  }

  function recordDailyProgress(g, notify = true) {
    const d = ensureDaily();
    if (d.count === 0) d.streak = Math.max(1, d.streak + 1);
    d.count++;
    if (!store.dailyLog || typeof store.dailyLog !== "object") store.dailyLog = {};
    store.dailyLog[d.date] = d.count;
    if (d.count >= DAILY_GOAL && !d.claimed) {
      d.claimed = true;
      grantPacks("all", 2, g, notify ? "今日 20 题打卡达成！" : "");
    }
  }

  function tally(record, mode, g, notifyPack = true) {
    const q = QUESTIONS[record.qi];
    const id = q.id;
    store.totalAnswered++;
    // 记录分朝代与分题型学情统计
    const es = store.eraStats[q.era] || (store.eraStats[q.era] = { a: 0, c: 0 });
    es.a++;
    const ts = store.typeStats[q.type] || (store.typeStats[q.type] = { a: 0, c: 0 });
    ts.a++;
    recordDailyProgress(g, notifyPack);
    if (record.right) {
      store.totalCorrect++;
      es.c++;
      ts.c++;
      if (!learned.has(id)) { learned.add(id); store.learned.push(id); }
      if (mode === "review") { store.repaired++; delete store.wrong[id]; }
      // 遗忘曲线升阶推进（+1 / +3 / +7 天 -> 彻底巩固）
      if (store.srs[id]) {
        const nextStage = (store.srs[id].stage || 0) + 1;
        if (nextStage >= SRS_INTERVALS.length) {
          delete store.srs[id];
          delete store.wrong[id];
          store.srsMastered = (store.srsMastered || 0) + 1;
        } else {
          store.srs[id] = { stage: nextStage, due: offsetDateStr(SRS_INTERVALS[nextStage]), last: todayStr() };
        }
      }
      store.gacha.progress++;
      if (store.gacha.progress >= PACK_EVERY) {
        store.gacha.progress -= PACK_EVERY;
        const pKey = mode === "level" && g && g.eraId ? g.eraId : "all";
        grantPacks(pKey, 1, g, notifyPack ? `累计答对 ${PACK_EVERY} 题奖励` : "");
      }
    } else {
      store.wrong[id] = (store.wrong[id] || 0) + 1;
      store.srs[id] = { stage: 0, due: offsetDateStr(1), last: todayStr() };
    }
  }

  // ---------- 工具 ----------
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eraOf = (id) => ERAS.find((e) => e.id === id) || { name: id };
  const starText = (n, total = 3) => "★".repeat(n) + "☆".repeat(Math.max(0, total - n));
  const answerText = (q) => Array.isArray(q.answer)
    ? q.answer.map((i) => q.options[i]).join("；") : q.options[q.answer];
  const isCorrect = (q, sel) => {
    if (q.type === "multi") {
      const s = Array.from(sel).sort((a, b) => a - b);
      return s.length === q.answer.length && s.every((v, i) => v === q.answer[i]);
    }
    const v = sel instanceof Set ? Array.from(sel)[0] : Array.isArray(sel) ? sel[0] : sel;
    return v === q.answer;
  };
  const countType = (t) => QUESTIONS.filter((q) => q.type === t).length;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const rankOf = (acc) => {
    if (acc >= 95) return { title: "一代法家", msg: "律令格式了然于胸，堪比商鞅、沈家本。" };
    if (acc >= 80) return { title: "刑部尚书", msg: "法制源流洞若观火，可执掌天下刑名。" };
    if (acc >= 60) return { title: "大理寺卿", msg: "根基扎实，再温习几遍便可登堂入室。" };
    if (acc >= 40) return { title: "县衙主簿", msg: "略通律意，建议翻翻错题本。" };
    return { title: "刑名学徒", msg: "法海无涯，从《法经》读起吧。" };
  };

  // ---------- 定时器与弹层管理 ----------
  let game = null;
  let timerId = null;
  let autoNextTimer = null;
  let pendingTimers = [];
  let activeModal = null;
  const wrongFilter = { tab: "wrong", era: "all", type: "all", hideAns: false, query: "" };
  const cardFilter = { era: "all", rarity: "all", owned: "all", female: "all" };
  let activePull = null; // { packKey, results: [...] }

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      pendingTimers = pendingTimers.filter((t) => t !== id);
      fn();
    }, ms);
    pendingTimers.push(id);
    return id;
  };
  const clearAutoNext = () => {
    if (autoNextTimer) { clearTimeout(autoNextTimer); autoNextTimer = null; }
  };
  const clearPending = () => {
    clearAutoNext();
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers = [];
  };
  const closeModal = () => {
    if (activeModal) {
      activeModal.remove();
      activeModal = null;
    }
  };
  function syncCoverVideo(hidden, release = false) {
    const video = app.querySelector(".cover-video");
    if (!video) return;
    try {
      if (hidden || release) {
        video.autoplay = false;
        video.pause();
        if (release) {
          video.removeAttribute("src");
          video.querySelectorAll("source").forEach((source) => source.removeAttribute("src"));
          video.load();
        }
      } else {
        video.muted = true;
        if (video.readyState >= 2) video.classList.add("ready");
        const playback = video.play();
        if (playback) playback.catch(() => {});
      }
    } catch (_) { /* 保留静态封面 */ }
  }
  const stopTimer = () => {
    syncCoverVideo(true, true);
    if (timerId) { clearInterval(timerId); timerId = null; }
    clearPending();
    closeModal();
    document.querySelectorAll(".pause-veil,.spark,.float-score").forEach((el) => el.remove());
    fb().setUrgent(false);
    if (fb().cancel) fb().cancel();
  };

  // ---------- 应用内水墨弹窗 ----------
  function showModal({ title, bodyHtml, actions = [] }) {
    closeModal();
    const mask = document.createElement("div");
    mask.className = "modal-mask";
    mask.setAttribute("role", "dialog");
    mask.setAttribute("aria-modal", "true");
    mask.innerHTML = `
      <div class="modal-box">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button class="modal-close" type="button" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${actions.length ? `<div class="modal-actions">${actions.map((a, i) =>
          `<button class="btn ${a.secondary ? "secondary" : ""}" data-mi="${i}">${esc(a.label)}</button>`).join("")}</div>` : ""}
      </div>`;
    mask.onclick = (e) => { if (e.target === mask) closeModal(); };
    mask.querySelector(".modal-close").onclick = closeModal;
    actions.forEach((a, i) => {
      const btn = mask.querySelector(`[data-mi="${i}"]`);
      if (btn) btn.onclick = () => {
        if (a.keepOpen) a.onClick && a.onClick(mask);
        else { closeModal(); a.onClick && a.onClick(); }
      };
    });
    document.body.appendChild(mask);
    activeModal = mask;
    fb().playSfx("modal_open");
    return mask;
  }

  function showConfirm({ title, message, confirmText = "确定", cancelText = "取消", onConfirm }) {
    showModal({
      title,
      bodyHtml: `<p>${esc(message)}</p>`,
      actions: [
        { label: cancelText, secondary: true },
        { label: confirmText, onClick: onConfirm },
      ],
    });
  }

  // v5.6.0 高质感立体退出提示窗口（答题离卷 / 首页退出软件通用）
  const EXIT_MAXIMS = [
    "行百里者半九十，且留青史待再续。",
    "温故而知新，暂歇片刻更明法理。",
    "卷帙已妥善封存，待君归来再续华章。",
    "法海无涯勤作舟，劳逸相济方致远。",
  ];
  function openExitDialog({ mode = "quiz", onConfirm }) {
    const isApp = mode === "app";
    const d = ensureDaily();
    const maxim = EXIT_MAXIMS[Math.floor(Math.random() * EXIT_MAXIMS.length)];
    let statsHtml = "";
    if (isApp) {
      statsHtml = `
        <div class="exit-stats">
          <div><b>${d.count}/${DAILY_GOAL}</b><span>今日打卡</span></div>
          <div><b>${d.streak || 0} 天</b><span>连续研习</span></div>
          <div><b>${store.totalCorrect}</b><span>累计答对</span></div>
        </div>`;
    } else if (game) {
      const doneCnt = game.answered || Object.keys(game.answers || {}).length || 0;
      const totCnt = (game.queue && game.queue.length) || 0;
      const curAcc = doneCnt > 0 ? Math.round(((game.correct || 0) / doneCnt) * 100) : 100;
      statsHtml = `
        <div class="exit-stats">
          <div><b>${doneCnt}/${totCnt || "∞"}</b><span>本局已答</span></div>
          <div><b>${curAcc}%</b><span>当前正确率</span></div>
          <div><b>${game.maxCombo || 0}</b><span>最高连对</span></div>
        </div>`;
    }
    const mask = showModal({
      title: isApp ? "暂别法鉴书院" : "暂且离卷",
      bodyHtml: `
        <div class="exit-rich">
          <div class="exit-banner">
            <div class="exit-seal">${isApp ? "暂别" : "离卷"}</div>
            <div class="exit-head-copy">
              <h4>${isApp ? "确定要退出《法鉴千年》吗？" : "确定离开当前答题返回首页吗？"}</h4>
              <p>“${esc(maxim)}”</p>
            </div>
          </div>
          ${statsHtml}
          <div class="exit-safe-pill">${document.body.classList.contains("unsaved") ? "本机存储不可用，请先导出存档再退出。" : "✓ 您的答题进度、错题本与全部群英卡牌存档均已自动安全保存"}</div>
        </div>`,
      actions: [
        { label: isApp ? "继续留下来刷题" : "继续作答", onClick: () => {} },
        { label: isApp ? "退出法鉴千年" : "确认离卷", secondary: true, onClick: onConfirm },
      ],
    });
    const btns = mask.querySelectorAll(".modal-actions button");
    if (btns[0]) btns[0].classList.remove("secondary");
    return mask;
  }

  // ---------- 存档导出/导入校验码 ----------
  function hashText(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
    return (h >>> 0).toString(36).padStart(7, "0");
  }
  function encodeBackup() {
    const payload = JSON.stringify({ v: 1, store, theme: themePref, font: fontPref, autoNext });
    const bytes = new TextEncoder().encode(payload);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const b64 = btoa(bin);
    return `FZQN1:${hashText(b64)}:${b64}`;
  }
  function decodeBackup(raw) {
    const s = String(raw || "").trim().replace(/\s+/g, "");
    const m = /^FZQN1:([0-9a-z]{7}):([A-Za-z0-9+/=]+)$/.exec(s);
    if (!m) throw new Error("存档码格式不正确（应以 FZQN1: 开头）");
    if (hashText(m[2]) !== m[1]) throw new Error("存档码校验未通过，可能粘贴不完整");
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || obj.v !== 1 || typeof obj.store !== "object") throw new Error("存档内容无效");
    return obj;
  }

  // ---------- 成就与卡包悬浮 Toast ----------
  let toastTimer;
  function showToast(seal, title, text, sfxKind = "badge") {
    if (sfxKind) fb().cue(sfxKind);
    document.querySelectorAll(".badge-toast").forEach((el) => el.remove());
    const toast = document.createElement("div");
    toast.className = "badge-toast";
    toast.setAttribute("role", "status");
    toast.innerHTML = `<i>${esc(seal)}</i><div><strong>${esc(title)}</strong><span>${esc(text)}</span></div>`;
    document.body.appendChild(toast);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 2700);
  }
  function showBadgeToast(names) {
    if (!names || !names.length) return;
    const first = honors().find((h) => h.name === names[0]);
    showToast(first ? first.seal : "印", "新获印鉴（赠 1 卡包）", names.join(" · "), "badge");
  }
  function showRewardToast(title, detail) {
    showToast("包", title, detail, "bonus");
  }

  // ---------- 顶栏图标与设置抽屉 ----------
  const glyphs = {
    bgm: "M9 17V5l11-2v12M9 8l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    sfx: "M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14",
    haptic: "M7 4h10v16H7zM3.5 7v10M20.5 7v10M11 17h2",
    settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    levels: "M2 19h20L15 6l-4 7-3-5zM12 11l3 2 2-3M15 6V2h6l-2 2 2 2z",
    random: "M3 7l14-4 4 14-14 4zM8 10h.6m6-2h.6M12 12h.6m-2.6 4h.6m5.4-2h.6",
    timed: "M9 2h6M12 2v3M18 7l2-2M12 9v5l3-2M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
    exam: "M14 4H4v17h15v-9M8 8h3m-3 9h8m-6-4 1-3 8-8 2.5 2.5-8 8z",
    types: "M3 4h7v7H3zM14 14h7v7h-7zM17.5 2.5l4.5 4.5-4.5 4.5L13 7zM3 14h7v7H3z",
    wrong: "M4 4h16v16H4zM8 4v16M12 9l5 5m0-5-5 5",
    fresh: "M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10zM4 2v4M2 4h4",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    arrow: "M3 12h17m-7-7 7 7-7 7",
    free: "M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M10 16v4",
    lore: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5V21M8 7h8M8 11h8M8 15h5",
    mail: "M3 6h18v12H3zM3 7l9 6 9-6",
    notice: "M4 11V7l12-3v14L4 15v-4zm12-1a3 3 0 0 1 0 6M7 15.5l1.5 4.5",
    download: "M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 19h16",
  };
  function icon(name) {
    return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyphs[name] + '"/></svg>';
  }
  function prefControls(extraClass = "") {
    const p = fb().prefs;
    return `<div class="pref-bar ${extraClass}">
      ${[["bgm", "背景音乐"], ["sfx", "交互音效"], ["haptic", "触控震感"]].map(([k, label]) =>
        `<button class="pref-btn ${p[k] ? "on" : "off"}" data-pref="${k}" title="${label}" aria-label="${label}">${icon(k)}</button>`).join("")}
      <button class="pref-btn" data-open-settings="1" title="${updateAlert.hasUpdate ? "有新版本尚未更新，点击立即更新！" : "设置（护眼主题、字号、曲目与存档）"}" aria-label="设置">${icon("settings")}<i class="pref-red-dot" ${updateAlert.hasUpdate ? "" : 'style="display:none"'}></i></button>
    </div>`;
  }
  function bindPrefs() {
    app.querySelectorAll("[data-pref]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(!!fb().prefs[btn.dataset.pref]));
      btn.onclick = () => {
        const on = fb().toggle(btn.dataset.pref);
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("on", on);
        btn.classList.toggle("off", !on);
      };
    });
    const setBtn = app.querySelector("[data-open-settings]");
    if (setBtn) setBtn.onclick = openSettingsModal;
  }

  function openMusicHall(activeTab = "theme") {
    const p = fb().prefs || {};
    const ostTracks = fb().OST_TRACKS || {};
    const curKey = fb().currentTrack ? fb().currentTrack() : "ost:overture-main";
    const curName = fb().currentTrackLabel ? fb().currentTrackLabel() : "律动山河";
    const isLocked = p.trackLock && p.trackLock !== "auto";
    const bgmStyle = p.bgmStyle || "auto";

    const TABS = [
      { id: "theme",    label: "主题乐章", sub: "9 首",  desc: "首页序章、七朝时代与限时竞速主题乐章" },
      { id: "pop",      label: "自选曲目", sub: "7 首",  desc: "轻盈现代自选曲目，仅在手动点播时播放" },
      { id: "symphony", label: "交响乐章", sub: "7 首",  desc: "七大朝代宏阔器乐合奏" },
      { id: "sonata",   label: "室内清韵", sub: "7 首",  desc: "七大朝代舒缓雅集清韵" },
    ];
    const curTabObj = TABS.find((x) => x.id === activeTab) || TABS[0];

    const items = Object.entries(ostTracks)
      .filter(([, t]) => t.kind === curTabObj.id)
      .map(([k, t]) => ({
        lockKey: "ost:" + k,
        kind: t.kind,
        name: t.name,
        desc: t.desc
      }));

    const mask = showModal({
      title: "法鉴原声乐厅 · 30 首离线原声",
      bodyHtml: `
        <div class="mh-hall">
          <div class="mh-now-banner">
            <div class="mh-disc"></div>
            <div class="mh-now-meta">
              <div class="mh-now-kicker"><span class="mh-eq"><i></i><i></i><i></i></span><span>${isLocked ? "单曲循环锁定中" : "随朝代智能切曲中"}</span></div>
              <strong>${esc(curName)}</strong>
              <small>${p.bgm ? "背景乐律已开启 · 全离线内置" : "当前背景音乐已静音（点播曲目将自动开启）"}</small>
            </div>
            ${isLocked ? `<button type="button" class="mh-restore-btn" data-mh-auto="1">恢复自动</button>` : ""}
          </div>

          <div class="mh-cat-tabs">
            ${TABS.map((t) => `<button type="button" class="mh-cat-btn ${t.id === "pop" ? "pop-tab" : ""} ${curTabObj.id === t.id ? "on" : ""}" data-mh-tab="${t.id}"><span>${t.label}</span><small>${t.sub}</small></button>`).join("")}
          </div>

          <div class="mh-cat-desc"><span>${esc(curTabObj.desc)}</span></div>

          <div class="mh-track-list">
            ${items.map((it) => {
              const isPlaying = curKey === it.lockKey;
              return `<button type="button" class="mh-track ${isPlaying ? "playing" : ""}" data-mh-play="${esc(it.lockKey)}">
                <span class="mh-note-dot">♪</span>
                <div class="mh-track-info">
                  <div class="mh-track-title"><strong>${esc(it.name)}</strong></div>
                  <small>${esc(it.desc)}</small>
                </div>
                <span class="mh-play-pill">${isPlaying ? '<span class="mh-eq"><i></i><i></i><i></i></span>播放中' : "▶ 点播"}</span>
              </button>`;
            }).join("")}
          </div>

          <div class="mh-auto-box">
            <h5>自动切曲偏好（未锁定单曲时生效）</h5>
            <div class="seg-row" style="grid-template-columns:repeat(4,1fr)">
              ${[["auto", "智能乐章"], ["theme", "主题乐章"], ["symphony", "交响乐章"], ["sonata", "室内清韵"]].map(([k, lbl]) =>
                `<button type="button" class="seg-btn ${bgmStyle === k && !isLocked ? "on" : ""}" data-mh-style="${k}">${lbl}</button>`).join("")}
            </div>
          </div>
        </div>`,
    });

    mask.querySelectorAll("[data-mh-tab]").forEach((b) => {
      b.onclick = () => openMusicHall(b.dataset.mhTab);
    });
    mask.querySelectorAll("[data-mh-play]").forEach((b) => {
      b.onclick = () => {
        if (!fb().prefs.bgm) fb().toggle("bgm");
        fb().setTrackLock(b.dataset.mhPlay);
        openMusicHall(activeTab);
      };
    });
    const autoBtn = mask.querySelector("[data-mh-auto]");
    if (autoBtn) {
      autoBtn.onclick = () => {
        fb().setTrackLock("auto");
        openMusicHall(activeTab);
      };
    }
    mask.querySelectorAll("[data-mh-style]").forEach((b) => {
      b.onclick = () => {
        if (fb().setBgmStyle) fb().setBgmStyle(b.dataset.mhStyle);
        openMusicHall(activeTab);
      };
    });
  }

  function openSettingsModal() {
    const p = fb().prefs;
    const curName = fb().currentTrackLabel ? fb().currentTrackLabel() : "律动山河";
    const isLocked = p.trackLock && p.trackLock !== "auto";

    const mask = showModal({
      title: `舒适设置与存档 · ${APP_VERSION}`,
      bodyHtml: `
        <div class="set-group">
          <h4>界面主题风格 <small>7 款朝代高定 + 3 款传世典藏 + 经典国风与女神异闻录</small></h4>
          ${renderThemeSwatchGrid()}
        </div>
        <div class="set-group">
          <h4>交互音效音色 <small>自动随主题切换 / 手动锁定</small></h4>
          <div class="seg-row" style="grid-template-columns:repeat(3,1fr)">
            ${[["auto", "智能随主题"], ["persona", "女神异闻录律动"], ["guofeng", "新中式丝竹"]].map(([k, lbl]) =>
              `<button type="button" class="seg-btn ${(p.sfxStyle || "auto") === k ? "on" : ""}" data-set-sfxstyle="${k}" data-silent="1">${lbl}</button>`).join("")}
          </div>
        </div>
        <div class="set-group">
          <h4>阅读字号与答题节奏 <small>通勤大字 / 丝滑连刷</small></h4>
          <div class="seg-row four" style="margin-bottom:10px">
            ${[["sm", "紧凑"], ["md", "标准"], ["lg", "大字"], ["xl", "特大"]].map(([k, lbl]) =>
              `<button class="seg-btn ${fontPref === k ? "on" : ""}" data-set-font="${k}">${lbl}</button>`).join("")}
          </div>
          <div class="toggle-row">
            <div><b>答对自动切题（1.8 秒）</b><small>答错永远停留看解析；答对时点解析框可暂停自动切换</small></div>
            <button class="switch-btn ${autoNext ? "on" : ""}" id="btn-autonext">${autoNext ? "已开启" : "关闭"}</button>
          </div>
          <div class="toggle-row" style="margin-top:8px">
            <div><b>主题专属切页转场动效</b><small>十九款主题各有专属柔和过场（七朝高定/典藏/水墨/斜刃/棱镜等），60帧流畅护眼</small></div>
            <button type="button" class="switch-btn ${pageFxOn ? "on" : ""}" id="btn-pagefx">${pageFxOn ? "已开启" : "已精简"}</button>
          </div>
          <div class="toggle-row" style="margin-top:8px">
            <div><b>首页动态视频封面（4 秒无缝循环）</b><small>七大朝代封面将以 4 秒微动效循环播放；关闭后改用静态高清原画更省电</small></div>
            <button type="button" class="switch-btn ${liveCoverOn ? "on" : ""}" id="btn-livecover">${liveCoverOn ? "已开启" : "静态"}</button>
          </div>
          <div class="toggle-row" style="margin-top:8px">
            <div><b>连对斩杀动画与语录播报</b><small>答题连对时触发助阵名家 Cut-in 与配音；关闭后刷题更安静专注</small></div>
            <button type="button" class="switch-btn ${cutinOn ? "on" : ""}" id="btn-cutin">${cutinOn ? "已开启" : "已关闭"}</button>
          </div>
          ${(() => {
            syncUpdateAlert();
            let hs = {};
            if (typeof AndroidHotUpdate !== "undefined") {
              try { hs = JSON.parse(AndroidHotUpdate.getStatus() || "{}"); } catch (_) {}
            }
            const hasUp = updateAlert.hasUpdate;
            const statusTxt = hasUp
              ? `⚠ 发现新版本 v${esc(updateAlert.remoteName || "最新")} 尚未更新，强烈建议立即更新！`
              : (typeof AndroidHotUpdate !== "undefined"
                ? `壳 Build ${hs.shellCode || APP_BUILD} · 资源 Build ${hs.hotVersion || APP_BUILD} · ${esc(hs.lastStatus || "当前已是最新版本")}`
                : `当前版本 ${APP_VERSION}（Build ${APP_BUILD}）· 已是最新`);
            return `<div class="toggle-row ${hasUp ? "update-urgent-row" : ""}" style="margin-top:8px">
              <div>
                <b>${hasUp ? '<i class="inline-red-dot"></i>' : ""}版本更新状态${typeof AndroidHotUpdate !== "undefined" ? "（软件内热更）" : ""}</b>
                <small id="hot-ota-status" ${hasUp ? 'style="color:var(--red);font-weight:700"' : ""}>${statusTxt}</small>
              </div>
              <button type="button" class="switch-btn ${hasUp ? "urgent-btn" : "on"}" id="btn-check-hot">${hasUp ? "立即更新" : "检查更新"}</button>
            </div>${IS_WEB ? `
            <div class="toggle-row" style="margin-top:8px">
              <div>
                <b>离线缓存动态封面与主题曲</b>
                <small id="precache-status">将 7 朝动态封面与主题交响曲预缓存至本机（约 8 MB），地铁/图书馆断网也能流畅玩</small>
              </div>
              <button type="button" class="switch-btn on" id="btn-precache-media">一键缓存</button>
            </div>${!IS_STANDALONE ? `
            <div class="toggle-row" style="margin-top:8px">
              <div>
                <b>苹果 iPhone / iPad 桌面安装</b>
                <small>零费用、永久不掉签，全屏独立图标畅玩并自动同步更新</small>
              </div>
              <button type="button" class="switch-btn" id="btn-ios-guide">查看指引</button>
            </div>` : ""}` : ""}`;
          })()}
        </div>
        <div class="set-group">
          <h4>原声乐厅与音量 <small>30 首离线原声</small></h4>
          <button type="button" class="mh-mini-card" id="btn-open-musichall">
            <div class="mh-disc"></div>
            <div class="mh-mini-info">
              <strong>${esc(curName)}</strong>
              <small><span>${isLocked ? "已锁定单曲" : "随朝代自动切换"}</span><span>· 共 30 首离线原声曲目</span></small>
            </div>
            <span class="mh-mini-cta">♪ 选曲 ›</span>
          </button>
          <div class="vol-row"><span>乐律音量</span><input type="range" id="bgm-vol" min="0" max="100" value="${Math.round((p.bgmVol ?? 0.72) * 100)}" /><span id="bgm-vol-v">${Math.round((p.bgmVol ?? 0.72) * 100)}%</span></div>
          <div class="vol-row"><span>音效音量</span><input type="range" id="sfx-vol" min="0" max="100" value="${Math.round((p.sfxVol ?? 0.85) * 100)}" /><span id="sfx-vol-v">${Math.round((p.sfxVol ?? 0.85) * 100)}%</span></div>
        </div>
        <div class="set-group">
          <h4>本机存档迁移 <small>网页与 APK 互通</small></h4>
          <p>含 420 题掌握记录、16 枚印鉴、${CARDS.length} 张群英卡牌星级、错题与收藏。</p>
          <textarea class="code-box" id="backup-code" placeholder="点击下方“导出并复制”生成，或粘贴 FZQN1:... 存档码后点击“导入覆盖”"></textarea>
          <div class="status-msg" id="backup-msg"></div>
          <div class="modal-actions" style="justify-content:flex-start;margin-top:8px">
            <button class="btn secondary" id="btn-export">导出并复制</button>
            <button class="btn" id="btn-import">导入覆盖</button>
          </div>
        </div>`,
    });

    mask.querySelectorAll("[data-set-theme]").forEach((b) => {
      b.onclick = () => {
        setTheme(b.dataset.setTheme);
        mask.querySelectorAll("[data-set-theme]").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
    mask.querySelectorAll("[data-set-sfxstyle]").forEach((b) => {
      b.onclick = () => {
        if (fb().setSfxStyle) fb().setSfxStyle(b.dataset.setSfxstyle);
        mask.querySelectorAll("[data-set-sfxstyle]").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
    mask.querySelectorAll("[data-set-font]").forEach((b) => {
      b.onclick = () => {
        setFont(b.dataset.setFont);
        mask.querySelectorAll("[data-set-font]").forEach((x) => x.classList.toggle("on", x === b));
      };
    });
    const autoBtn = mask.querySelector("#btn-autonext");
    autoBtn.onclick = () => {
      setAutoNext(!autoNext);
      autoBtn.classList.toggle("on", autoNext);
      autoBtn.textContent = autoNext ? "已开启" : "关闭";
    };
    const pfxBtn = mask.querySelector("#btn-pagefx");
    if (pfxBtn) {
      pfxBtn.onclick = () => {
        setPageFx(!pageFxOn);
        pfxBtn.classList.toggle("on", pageFxOn);
        pfxBtn.textContent = pageFxOn ? "已开启" : "已精简";
      };
    }
    const lcBtn = mask.querySelector("#btn-livecover");
    if (lcBtn) {
      lcBtn.onclick = () => {
        setLiveCover(!liveCoverOn);
        lcBtn.classList.toggle("on", liveCoverOn);
        lcBtn.textContent = liveCoverOn ? "已开启" : "静态";
        if (app.querySelector(".hero")) renderHome();
      };
    }
    const cutBtn = mask.querySelector("#btn-cutin");
    if (cutBtn) {
      cutBtn.onclick = () => {
        setCutinOn(!cutinOn);
        cutBtn.classList.toggle("on", cutinOn);
        cutBtn.textContent = cutinOn ? "已开启" : "已关闭";
      };
    }
    const hotChkBtn = mask.querySelector("#btn-check-hot");
    if (hotChkBtn) {
      hotChkBtn.onclick = () => {
        triggerUpdateAction();
        setTimeout(() => {
          const stEl = mask.querySelector("#hot-ota-status");
          if (!stEl || typeof AndroidHotUpdate === "undefined") return;
          try {
            const hs = JSON.parse(AndroidHotUpdate.getStatus() || "{}");
            stEl.textContent = hs.hasUpdate
              ? `⚠ 发现新版本 v${hs.remoteName || "最新"} 尚未更新，请立即更新！`
              : `壳 Build ${hs.shellCode || APP_BUILD} · 资源 Build ${hs.hotVersion || APP_BUILD} · ${hs.lastStatus || "已检查"}`;
          } catch (_) {}
        }, 2500);
      };
    }
    const pcBtn = mask.querySelector("#btn-precache-media");
    if (pcBtn) {
      pcBtn.onclick = () => precacheOfflineMedia(mask.querySelector("#precache-status"), pcBtn);
    }
    const iosGuideBtn = mask.querySelector("#btn-ios-guide");
    if (iosGuideBtn) {
      iosGuideBtn.onclick = () => { mask.remove(); openIosInstallModal(); };
    }
    const mhBtn = mask.querySelector("#btn-open-musichall");
    if (mhBtn) mhBtn.onclick = () => openMusicHall("theme");
    const bgmSlider = mask.querySelector("#bgm-vol");
    bgmSlider.oninput = () => {
      mask.querySelector("#bgm-vol-v").textContent = bgmSlider.value + "%";
      fb().setVolume("bgm", Number(bgmSlider.value) / 100);
    };
    const sfxSlider = mask.querySelector("#sfx-vol");
    sfxSlider.oninput = () => {
      mask.querySelector("#sfx-vol-v").textContent = sfxSlider.value + "%";
      fb().setVolume("sfx", Number(sfxSlider.value) / 100);
    };
    sfxSlider.onchange = () => fb().playSfx("star");

    const box = mask.querySelector("#backup-code");
    const msg = mask.querySelector("#backup-msg");
    mask.querySelector("#btn-export").onclick = async () => {
      const code = encodeBackup();
      box.value = code;
      box.select();
      msg.className = "status-msg";
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
          msg.textContent = "✓ 存档码已复制到剪贴板，请妥善保存。";
        } else {
          document.execCommand("copy");
          msg.textContent = "✓ 存档码已生成并选中，可长按复制保存。";
        }
      } catch (_) {
        msg.textContent = "✓ 存档码已生成在上方文本框，请手动全选复制。";
      }
    };
    mask.querySelector("#btn-import").onclick = () => {
      msg.className = "status-msg";
      try {
        const parsed = decodeBackup(box.value);
        showConfirm({
          title: "确认导入存档",
          message: "导入将用存档码内的记录覆盖当前设备进度并立即刷新界面，是否继续？",
          confirmText: "确认覆盖",
          onConfirm: () => {
            try {
              localStorage.setItem(STORE_KEY, JSON.stringify(parsed.store));
              if (VALID_THEMES.includes(parsed.theme)) localStorage.setItem(THEME_KEY, parsed.theme);
              if (["sm", "md", "lg", "xl"].includes(parsed.font)) localStorage.setItem(FONT_KEY, parsed.font);
              if (typeof parsed.autoNext === "boolean") localStorage.setItem(AUTONEXT_KEY, parsed.autoNext ? "1" : "0");
              location.reload();
            } catch (_) {
              showModal({ title: "导入失败", bodyHtml: "<p>本机存储不可用，无法写入存档。</p>" });
            }
          },
        });
      } catch (err) {
        msg.className = "status-msg err";
        msg.textContent = "✘ " + (err.message || "存档码无法识别");
      }
    };
  }

  const topbar = (title, backText = "← 返回") =>
    `<div class="topbar"><button class="back">${backText}</button><span class="title">${esc(title)}</span>${prefControls()}</div>`;

  // 答后年代与制度脉络条
  const sequences = [
    [["L000", "N1", "N2"], ["前536年 郑铸刑书", "前513年 晋铸刑鼎"]],
    [["L090", "L113", "N10", "N13", "N18", "L087", "A22"], ["汉 具律第六", "魏 刑名居首", "晋 增法例", "北齐 合为名例"]],
    [["L086", "L114", "N14", "N15"], ["北齐 重罪十条", "隋 十恶", "唐 沿用十恶"]],
    [["L138", "N19", "N20"], ["手足 10日", "他物 20日", "刃及汤火 30日", "折骨等 50日"]],
    [["L132", "L174", "N25", "N26"], ["唐 大中统类", "后周 显德刑统", "宋 宋刑统"]],
    [["L264", "N40", "N42"], ["1908 钦定宪法大纲", "1911 十九信条", "1912 临时约法", "1914 民国约法"]],
    [["A07", "A08"], ["司圜收教·上罪 3年", "中罪 2年", "下罪 1年（能改放出）"]],
    [["A17", "A18", "A19", "A20", "A21"], ["文帝改肉刑 黥→髡钳 / 劓→笞300 / 左趾→笞500 / 右趾→弃市", "景帝元年 减为200/300", "景帝中六年 减为100/200并定箠令"]],
    [["A45", "A46", "A47", "A48"], ["拷囚不过三度 · 总数不过200", "两拷间隔须满20日", "移司合并计次", "满限不承取保释放"]],
    [["A55", "A56", "A57", "A58"], ["世祖《至元新格》", "仁宗《风宪宏纲》", "英宗《大元通制》", "顺帝《至正条格》"]],
    [["A63", "A64", "A65", "A66", "A67"], ["未发自首 免罪追赃", "轻罪已发 自首重罪免重罪", "遣人代首 / 容隐首告视同自首", "自首不尽 仅坐不尽"]],
  ];
  function timeline(q) {
    const entry = sequences.find(([ids]) => ids.includes(q.id));
    if (!entry) return "";
    return '<ol class="sequence">' + entry[1].map((step, i) =>
      '<li style="animation-delay:' + i * 90 + 'ms">' + esc(step) + '</li>').join("") + '</ol>';
  }

  // ---------- 全卷进度与印鉴初始化 ----------
  const allIn = (era) => idsOfEra(era).map((i) => QUESTIONS[i].id);
  const oldRuns = store.runs || {};
  store.runs = {};
  if (!store.fullEdition) {
    store.legacy = { stars: store.stars, unlocked: store.unlocked };
    store.fullEdition = 1;
    store.stars = {};
    store.unlocked = 1;
  }
  for (const { id } of ERAS) {
    const r = oldRuns[id];
    if (!r) continue;
    const bank = allIn(id);
    const done = bank.filter((k) => list(r.done).includes(k));
    const missed = bank.filter((k) => list(r.missed).includes(k));
    const todo = bank.filter((k) => !done.includes(k));
    const pending = [...new Set(list(r.pending).filter((k) => todo.includes(k)))];
    pending.push(...todo.filter((k) => !pending.includes(k)));
    pending.sort((a, b) => Number(missed.includes(a)) - Number(missed.includes(b)));
    store.runs[id] = {
      pending, done, missed,
      attempts: Math.max(valid(r.attempts), done.length + missed.length),
      score: valid(r.score), combo: valid(r.combo), maxCombo: valid(r.maxCombo),
      phaseNotified: !!r.phaseNotified,
    };
  }

  const learned = new Set(list(store.learned).filter((id) => positions.has(id)));
  store.longest = valid(store.longest);
  store.repaired = valid(store.repaired);
  for (const run of Object.values(store.runs)) {
    run.done.forEach((id) => learned.add(id));
    store.longest = Math.max(store.longest, run.maxCombo);
  }
  store.learned = Array.from(learned);
  const eraBooks = ERAS.map((e) => allIn(e.id));
  const bookNames = ["礼出周原", "简牍留痕", "律学新章", "疏议传世", "格例汇编", "六部成典", "变法图强"];

  function honors() {
    const rows = [
      ["初", "初次落印", "累计答对", store.totalCorrect, 1],
      ["连", "一气呵成", "单局连续答对（模拟卷除外）", store.longest, 10],
      ["改", "知错能改", "在错题重练中订正", store.repaired, 5],
      ["阅", "开卷有益", "答对不同材料题", QUESTIONS.filter((q) => q.material && learned.has(q.id)).length, 12],
      ["百", "百题有据", "答对不同题目", learned.size, 100],
      ["速", "争分夺秒", "限时竞速最高分", store.best.timed, 1000],
      ["试", "明法登科", "法考模拟卷最高分", store.best.fakao, 36],
      ["研", "研精覃思", "法硕模拟卷最高分", store.best.kaoyan, 36],
      ...ERAS.map((e, i) => [e.seal, bookNames[i], e.name + " · 答对不同题目", eraBooks[i].filter((id) => learned.has(id)).length, eraBooks[i].length]),
      ["鉴", "法鉴千年", "全题库逐题答对", learned.size, QUESTIONS.length],
    ];
    return rows.map(([seal, name, label, n, max]) => ({ seal, name, label, n: Math.min(n, max), max, won: n >= max }));
  }
  const earned = () => honors().filter((h) => h.won).map((h) => h.name);
  const known = new Set(earned());
  function collect(g, notify = true) {
    store.longest = Math.max(store.longest, g.maxCombo);
    const fresh = earned().filter((name) => !known.has(name));
    fresh.forEach((name) => known.add(name));
    g.badges.push(...fresh);
    if (fresh.length) {
      grantPacks("all", fresh.length, g, "");
      if (notify) showBadgeToast(fresh);
    }
    return fresh;
  }
  const badgeLine = (names) => names.length ? `<p class="badge-line">新获印鉴　${names.join(" · ")}</p>` : "";
  const cite = (q) => q.source ? `<small class="source">据 ${esc(q.source)}</small>` : "";
  const stem = (q) => esc(q.q).replace(/不正确|不属于|不符合|错误的是|不包括|不适用/g, "<em>$&</em>");

  const previous = store.orders || {};
  store.orders = {};
  for (const q of QUESTIONS) {
    const a = list(previous[q.id]);
    if (a.length === q.options.length && new Set(a).size === a.length &&
        a.every((i) => Number.isInteger(i) && i >= 0 && i < a.length)) store.orders[q.id] = a;
  }
  function nextOrder(q) {
    const last = store.orders[q.id];
    const order = shuffle(q.options.map((_, i) => i));
    if (last) {
      const answers = [].concat(q.answer);
      const changed = order.some((v, i) => answers.includes(v) !== answers.includes(last[i]));
      if (!changed && answers.length < order.length) {
        const a = order.findIndex((v) => answers.includes(v));
        const b = order.findIndex((v) => !answers.includes(v));
        [order[a], order[b]] = [order[b], order[a]];
      } else if (order.every((v, i) => v === last[i])) order.push(order.shift());
    }
    store.orders[q.id] = order;
    return order;
  }

  function pickFreshQueue() {
    const all = freshIndices;
    const unseen = shuffle(all.filter((i) => !learned.has(QUESTIONS[i].id)));
    const seen = shuffle(all.filter((i) => learned.has(QUESTIONS[i].id)));
    return unseen.concat(seen).slice(0, PRACTICE_COUNT);
  }

  // ---------- 集换式人物卡牌抽卡核心 ----------
  function cardEmblemSvg(name) {
    return `<svg viewBox="-34 -34 68 68" aria-hidden="true">${CARD_EMBLEMS[name] || CARD_EMBLEMS.scroll}</svg>`;
  }

  function rollOneCard(packKey) {
    const pool = packKey === "all" ? CARDS : CARDS.filter((c) => c.era === packKey);
    const raritiesPresent = [...new Set(pool.map((c) => c.rarity))];
    let chosenRarity;
    if (store.gacha.pity >= 9) {
      const high = raritiesPresent.filter((r) => r === "UR" || r === "SSR");
      if (high.length === 2) chosenRarity = Math.random() < 0.24 ? "UR" : "SSR";
      else if (high.length === 1) chosenRarity = high[0];
    }
    if (!chosenRarity) {
      const weighted = raritiesPresent.map((r) => [r, CARD_RARITIES[r].weight]);
      const sum = weighted.reduce((a, [, w]) => a + w, 0);
      let roll = Math.random() * sum;
      chosenRarity = weighted[0][0];
      for (const [r, w] of weighted) {
        roll -= w;
        if (roll <= 0) { chosenRarity = r; break; }
      }
    }
    const candidates = pool.filter((c) => c.rarity === chosenRarity);
    const card = candidates[Math.floor(Math.random() * candidates.length)];

    if (card.rarity === "SSR" || card.rarity === "UR") store.gacha.pity = 0;
    else store.gacha.pity++;

    const prevCount = store.gacha.cards[card.id] || 0;
    const prevStars = cardStars(prevCount);
    let dustGained = 0;
    let newStars = prevStars;
    if (prevStars >= 5) {
      dustGained = CARD_DUST_REFUND[card.rarity];
      store.gacha.dust += dustGained;
    } else {
      const nextCount = prevCount + 1;
      store.gacha.cards[card.id] = nextCount;
      newStars = cardStars(nextCount);
    }
    return {
      card,
      isNew: prevCount === 0,
      prevStars,
      newStars,
      starredUp: prevCount > 0 && newStars > prevStars,
      dustGained,
      flipped: false,
    };
  }

  function bindTilt3D(el) {
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const apply = (cx, cy) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = Math.max(0, Math.min(1, (cx - r.left) / r.width));
      const py = Math.max(0, Math.min(1, (cy - r.top) / r.height));
      const rx = (0.5 - py) * 20;
      const ry = (px - 0.5) * 24;
      el.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.03)`;
      el.style.setProperty("--gx", (px * 100).toFixed(0) + "%");
      el.style.setProperty("--gy", (py * 100).toFixed(0) + "%");
    };
    const reset = () => { el.style.transform = ""; };
    el.addEventListener("pointermove", (e) => apply(e.clientX, e.clientY));
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
  }

  function spawnGachaParticles(host, rarity, count = 28, opts = {}) {
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const palettes = {
      UR:  ["#fff7cc", "#ffd86b", "#f5b82e", "#ffb3c1", "#ffdf85"],
      SSR: ["#ffe4dc", "#ff8466", "#f497a9", "#ffd27d", "#e64b35"],
      SR:  ["#e0f0ff", "#7db8ff", "#4ea3ff", "#c5e4ff"],
      R:   ["#d8ffee", "#78d9ad", "#b4f5d7"],
    };
    const colors = palettes[rarity] || palettes.R;
    const withPetals = opts.petals !== false && (rarity === "UR" || rarity === "SSR" || opts.female);
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      const mode = withPetals ? (i % 3 === 0 ? "petal" : i % 3 === 1 && rarity === "UR" ? "foil" : "dot") : "dot";
      dot.className = mode === "petal" ? "g-petal" : mode === "foil" ? "g-foil-flake" : "g-particle";
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 70 + Math.random() * 210;
      dot.style.setProperty("--px", (Math.cos(ang) * dist).toFixed(1) + "px");
      dot.style.setProperty("--py", (Math.sin(ang) * dist).toFixed(1) + "px");
      dot.style.setProperty("--ps", ((mode === "petal" ? 8 : 4) + Math.random() * 6).toFixed(1) + "px");
      dot.style.setProperty("--pd", ((mode === "petal" ? 1.05 : 0.78) + Math.random() * 0.65).toFixed(2) + "s");
      dot.style.setProperty("--pdel", (Math.random() * 0.24).toFixed(2) + "s");
      dot.style.setProperty("--pr", ((Math.random() > 0.5 ? 1 : -1) * (200 + Math.random() * 260)).toFixed(0) + "deg");
      dot.style.setProperty("--pc", colors[i % colors.length]);
      host.appendChild(dot);
      setTimeout(() => dot.remove(), 1950);
    }
  }

  function startPetalRain(host, isUR, isFemale) {
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
    const palette = isFemale
      ? ["#f7a8b8", "#ffd4df", "#ffe082", "#f48fb1"]
      : isUR ? ["#ffe082", "#ffd54f", "#fff3c4", "#f5b82e"] : ["#ffb3a7", "#ffd29d", "#f48b7b"];
    const spawnOne = () => {
      if (!host.isConnected || reduced()) { stop(); return; }
      const p = document.createElement("span");
      p.className = "g-rain-petal";
      p.style.setProperty("--rx", (6 + Math.random() * 88).toFixed(1) + "%");
      p.style.setProperty("--rs", (8 + Math.random() * 6).toFixed(1) + "px");
      p.style.setProperty("--rd", (3.2 + Math.random() * 2.4).toFixed(2) + "s");
      p.style.setProperty("--rdrift", ((Math.random() - 0.5) * 110).toFixed(0) + "px");
      p.style.setProperty("--rrot", ((Math.random() > 0.5 ? 1 : -1) * (260 + Math.random() * 340)).toFixed(0) + "deg");
      p.style.setProperty("--rc", palette[Math.floor(Math.random() * palette.length)]);
      host.appendChild(p);
      p.addEventListener("animationend", () => p.remove(), { once: true });
    };
    const burst = Array.from({ length: 10 }, (_, i) => setTimeout(spawnOne, i * 110));
    const iv = setInterval(spawnOne, 340);
    function stop() { clearInterval(iv); burst.forEach(clearTimeout); }
    return stop;
  }

  function topRarityOf(results) {
    const rank = { R: 0, SR: 1, SSR: 2, UR: 3 };
    let best = "R";
    results.forEach((r) => {
      if ((rank[r.card.rarity] || 0) > (rank[best] || 0)) best = r.card.rarity;
    });
    return best;
  }

  function playPackOpeningCinematic(packKey, results, onDone) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fb().cue("pack_open");
      onDone();
      return;
    }
    const topRar = topRarityOf(results);
    const hasFemale = results.some((r) => r.card && r.card.female);
    const sealText = packKey === "all" ? "法" : (eraOf(packKey) ? eraOf(packKey).seal : "法");
    const initCap = topRar === "UR" ? "朱华初动 · 星盘启封"
      : topRar === "SSR" ? "朱华破晓 · 绝品现世"
      : topRar === "SR" ? "琉璃星辉 · 珍品启封"
      : "墨印破封 · 群英汇聚";
    const goldCap = hasFemale ? "金章玉篆 · 芳华降世" : "天降鎏金 · 传世将临";
    const mandalaSvg = `<svg class="gt-mandala" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="92" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 4"/>
      <circle cx="100" cy="100" r="76" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="8 6"/>
      <polygon points="100,12 122,78 188,100 122,122 100,188 78,122 12,100 78,78" fill="none" stroke="currentColor" stroke-width="1.1" opacity=".7"/>
      <polygon points="100,24 154,46 176,100 154,154 100,176 46,154 24,100 46,46" fill="none" stroke="currentColor" stroke-width=".9" opacity=".55"/>
    </svg>`;
    const theater = document.createElement("div");
    theater.className = "gacha-theater awaiting";
    theater.dataset.top = topRar;
    theater.innerHTML = `
      <div class="gt-clouds"></div>
      ${mandalaSvg}
      <button class="gt-skip" type="button">跳过 ›</button>
      <div class="gt-beam"></div>
      <div class="gt-ring"></div>
      <div class="gt-ring r2"></div>
      <div class="gt-pack"><div class="gt-seal">${esc(sealText)}</div><small>${esc(packName(packKey))}</small></div>
      <div class="gt-caption">${initCap}</div>
      <div class="gt-hint">轻触火漆印或上滑启封</div>
      <div class="gt-flash"></div>`;
    document.body.appendChild(theater);
    fb().cue("gacha_charge");

    let finished = false;
    let broken = false;
    const timers = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.forEach((t) => clearTimeout(t));
      theater.remove();
      onDone();
    };
    const triggerBreak = () => {
      if (broken || finished) return;
      broken = true;
      theater.classList.remove("awaiting");
      theater.classList.add("breaking");
      const capEl = theater.querySelector(".gt-caption");

      if (topRar === "UR") {
        // 先起朱华星芒，360ms 瞬间「改命升金」
        spawnGachaParticles(theater, "SSR", 18, { female: hasFemale });
        timers.push(setTimeout(() => {
          if (finished) return;
          theater.classList.add("gold-upgraded");
          if (capEl) capEl.textContent = goldCap;
          spawnGachaParticles(theater, "UR", 52, { female: hasFemale, petals: true });
          fb().cue("gacha_fakeout");
        }, 380));
        timers.push(setTimeout(finish, 1400));
      } else if (topRar === "SSR") {
        timers.push(setTimeout(() => {
          if (finished) return;
          spawnGachaParticles(theater, "SSR", 34, { female: hasFemale, petals: true });
          fb().cue("gacha_ssr");
        }, 380));
        timers.push(setTimeout(finish, 1080));
      } else {
        timers.push(setTimeout(() => {
          if (finished) return;
          spawnGachaParticles(theater, topRar, 20, { female: hasFemale });
          fb().cue("pack_open");
        }, 340));
        timers.push(setTimeout(finish, 920));
      }
    };

    let touchY = null;
    theater.addEventListener("pointerdown", (e) => { touchY = e.clientY; });
    theater.addEventListener("pointerup", (e) => {
      if (e.target && e.target.closest && e.target.closest(".gt-skip")) return;
      if (!broken) {
        triggerBreak();
      } else if (touchY !== null && Math.abs(e.clientY - touchY) < 25) {
        finish();
      }
    });
    const skip = theater.querySelector(".gt-skip");
    if (skip) skip.onclick = (e) => { e.stopPropagation(); finish(); };
    // 若 1.05s 未手动点击，自动破封不卡顿
    timers.push(setTimeout(triggerBreak, 1050));
  }

  function openRarityShowcase(resItem) {
    if (!resItem || !resItem.card) return;
    const card = resItem.card;
    const isUR = card.rarity === "UR";
    const isFemale = !!card.female;
    const rar = CARD_RARITIES[card.rarity];
    const artSrc = cardPortraitSrc(card.id);
    const mask = document.createElement("div");
    mask.className = `rarity-showcase ${isUR ? "ur" : "ssr"} ${isFemale ? "female" : ""}`;
    const tagTxt = resItem.isNew ? "NEW · 初次结缘"
      : resItem.starredUp ? `升星觉醒 · ${resItem.newStars}★`
      : resItem.dustGained ? `满星转化 +${resItem.dustGained} 星尘`
      : `${rar.code} · ${rar.label}`;
    const sealLabel = (card.culture || card.epithet || "").split("·")[0].trim();
    mask.innerHTML = `
      <div class="rs-sunburst"></div>
      <div class="rs-halo"></div>
      <div class="rs-stage">
        ${sealLabel ? `<div class="rs-vertical-seal">${esc(sealLabel)}</div>` : ""}
        <div class="rs-card" id="rs-tilt-card">
          ${artSrc ? `<img src="${artSrc}" alt="${esc(card.name)}" />` : `<div class="hc-art" style="width:120px;height:120px;margin:60px auto">${cardEmblemSvg(card.emblem)}</div>`}
          <div class="rs-foil"></div>
          <div class="holo-glare"></div>
        </div>
      </div>
      <div class="rs-info">
        <div class="rs-badge">${isUR ? (isFemale ? "UR · 芳华传世" : "UR · 传世降临") : (isFemale ? "SSR · 巾帼绝品" : "SSR · 绝品现世")} · ${esc(tagTxt)}</div>
        <div class="rs-name">${esc(card.name)}</div>
        <div class="rs-sub">${esc(eraOf(card.era).name)} · ${esc(card.epithet)}</div>
        <div class="rs-stars">${starText(resItem.newStars, 5)}</div>
        <div class="rs-quote">
          <span>“${esc(card.quote)}”</span>
          <button type="button" class="voice-btn rs-voice-btn" data-rs-voice="1" data-silent="1" title="聆听人物语录"><i class="v-wave"><i></i><i></i><i></i></i><em>聆听</em></button>
          <button type="button" class="voice-btn rs-voice-btn" data-rs-poster="1" title="生成竖版炫耀海报">🖼 海报</button>
        </div>
        <div class="rs-tip">拖动立绘可 3D 赏析流光 · 点击空白处继续</div>
      </div>`;
    document.body.appendChild(mask);
    const stopRain = startPetalRain(mask, isUR, isFemale);
    const vBtn = mask.querySelector("[data-rs-voice]");
    const setVoiceUi = (playing) => {
      if (!vBtn) return;
      vBtn.classList.toggle("playing", !!playing);
      const em = vBtn.querySelector("em");
      if (em) em.textContent = playing ? "发声中" : "重听";
    };
    const voiceTimer = setTimeout(() => {
      if (document.body.contains(mask)) fb().playVoice(card.id, { onState: setVoiceUi });
    }, 420);
    if (vBtn) {
      vBtn.onclick = (e) => {
        e.stopPropagation();
        fb().playVoice(card.id, { force: true, toggle: true, onState: setVoiceUi });
      };
    }
    const pBtn = mask.querySelector("[data-rs-poster]");
    if (pBtn) {
      pBtn.onclick = (e) => {
        e.stopPropagation();
        clearTimeout(voiceTimer); fb().stopVoice(); stopRain(); mask.remove();
        openSharePosterModal({ mode: "card", card });
      };
    }
    const tiltEl = mask.querySelector("#rs-tilt-card");
    if (tiltEl) {
      setTimeout(() => {
        if (!tiltEl.isConnected) return;
        tiltEl.style.animation = "none";
        bindTilt3D(tiltEl);
      }, 1080);
      tiltEl.onclick = (e) => e.stopPropagation();
    }
    spawnGachaParticles(mask, card.rarity, isUR ? 52 : 34, { female: isFemale, petals: true });
    setTimeout(() => { if (document.body.contains(mask)) spawnGachaParticles(mask, card.rarity, isUR ? 28 : 16, { female: isFemale, petals: true }); }, 520);
    fb().cue(isUR ? "gacha_ur" : "gacha_ssr");
    mask.onclick = () => { clearTimeout(voiceTimer); fb().stopVoice(); stopRain(); mask.remove(); };
  }

  function openPacks(packKey, count) {
    const avail = store.gacha.packs[packKey] || 0;
    const n = Math.min(count, avail);
    if (n <= 0) return;
    store.gacha.packs[packKey] -= n;
    const results = [];
    for (let i = 0; i < n; i++) results.push(rollOneCard(packKey));
    save();
    activePull = { packKey, results };
    if (skipGachaAnim) {
      fb().cue("pack_open");
      renderCards(true);
      return;
    }
    playPackOpeningCinematic(packKey, results, () => {
      renderCards(true);
    });
  }

  function openPortraitLightbox(card) {
    const src = cardPortraitSrc(card.id);
    if (!src) return;
    const rCls = card.rarity === "UR" ? "ur" : card.rarity === "SSR" ? "ssr" : "";
    const mask = document.createElement("div");
    mask.className = "lightbox-mask";
    mask.innerHTML = `<div class="lightbox-card"><div class="lb-tilt ${rCls}" id="lb-tilt"><img src="${src}" alt="${esc(card.name)}立绘" /><div class="holo-glare"></div></div><p>${esc(card.name)} · ${esc(card.epithet)}</p><small>滑动/移动可 3D 倾斜赏析 · 点击任意处关闭</small></div>`;
    const tilt = mask.querySelector("#lb-tilt");
    bindTilt3D(tilt);
    mask.onclick = () => mask.remove();
    document.body.appendChild(mask);
  }

  function openCardBio(card) {
    const rar = CARD_RARITIES[card.rarity];
    const cnt = store.gacha.cards[card.id] || 0;
    const st = cardStars(cnt);
    const owned = cnt > 0;
    const need = cardNextNeed(cnt);
    const craftCost = CARD_DUST_COST[card.rarity];
    const canCraft = !owned && store.gacha.dust >= craftCost;
    const eraIdx = ERAS.findIndex((e) => e.id === card.era);
    const unlockedEra = eraIdx >= 0 && eraIdx < store.unlocked;
    const artSrc = cardPortraitSrc(card.id);

    const actions = [];
    if (!owned) {
      actions.push({
        label: canCraft ? `消耗 ${craftCost} 星尘合成` : `需 ${craftCost} 星尘（现有 ${store.gacha.dust}）`,
        keepOpen: false,
        onClick: canCraft ? () => {
          store.gacha.dust -= craftCost;
          store.gacha.cards[card.id] = 1;
          save();
          fb().cue(card.rarity === "UR" ? "gacha_ur" : card.rarity === "SSR" ? "gacha_ssr" : "badge");
          renderCards(true);
          openCardBio(card);
        } : undefined,
      });
    } else {
      const isAs = assistantPref === card.id;
      actions.push({
        label: isAs ? "✓ 当前助阵名家" : "✦ 设为助阵名家",
        keepOpen: true,
        onClick: () => {
          setAssistantCard(card.id);
          openCardBio(card);
        },
      });
      actions.push({
        label: "🖼 分享海报",
        onClick: () => openSharePosterModal({ mode: "card", card }),
      });
      if (unlockedEra) {
        actions.push({ label: `挑战${eraOf(card.era).name}卷 →`, onClick: () => startLevel(card.era) });
      }
    }
    actions.push({ label: "关闭", secondary: true });

    const heroVisual = owned && artSrc
      ? `<button class="bio-portrait-btn" data-zoom-art="1" title="点击查看大图"><img src="${artSrc}" alt="${esc(card.name)}" /><span>点击赏析大图</span></button>`
      : `<div class="hc-art">${cardEmblemSvg(card.emblem)}</div>`;

    const mask = showModal({
      title: owned ? `人物列传 · ${card.name}` : `未收录人物 · ${eraOf(card.era).name}`,
      bodyHtml: `
        <div class="bio-hero ${owned && artSrc ? "has-art" : ""}" style="--cbg:${owned ? rar.bg : "var(--muted-bg)"};--ccol:${owned ? rar.color : "var(--rule)"};--cacc:${owned ? rar.accent : "var(--soft)"}">
          ${heroVisual}
          <div class="bio-meta">
            <div><span class="hc-rar" style="background:${rar.color}">${rar.code} · ${rar.label}</span></div>
            <h4>${owned ? esc(card.name) : "？？？"}</h4>
            <div class="sub">${esc(eraOf(card.era).name)} · ${owned ? esc(card.years) : "开启卡包解锁"}</div>
            ${owned && card.culture ? `<div class="bio-culture-tag">文化印签 · ${esc(card.culture)}</div>` : ""}
            <div class="hc-stars">${owned ? starText(st, 5) : "☆☆☆☆☆"}${st >= 5 ? " · 传世满星" : ""}</div>
          </div>
        </div>
        ${owned ? `
          <div class="bio-quote-row">
            <blockquote class="bio-quote">“${esc(card.quote)}”</blockquote>
            <button type="button" class="voice-btn" data-bio-voice="1" data-silent="1" title="点击聆听人物配音"><i class="v-wave"><i></i><i></i><i></i></i><em>聆听语录</em></button>
          </div>
          <div class="bio-cutin-box">
            <div class="bio-cutin-head">
              <span>✦ 女神异闻录5 风格 · 二次元斩杀立绘</span>
              <button type="button" data-bio-cutin="1" data-silent="1">▶ 试播斩杀 Cut-in</button>
            </div>
            <img class="bio-cutin-img" src="${cardCutinSrc(card.id)}" alt="${esc(card.name)} P5 斩杀立绘" data-bio-cutin="1" loading="lazy" />
          </div>
          <div class="bio-deeds">法制功绩：${esc(card.deeds)}</div>
          <p class="bio-text">${esc(card.bio)}</p>
          <div class="bio-prog">累计获得：<b>${cnt}</b> 张 · ${st >= 5 ? "已达 5★ 满星觉醒，再次抽到将自动转化为 " + CARD_DUST_REFUND[card.rarity] + " 法典星尘。" : `距离 ${st + 1}★ 还需 ${need} 张同名卡。`}</div>
        ` : `
          <p class="bio-text">开启「群英卡包」或「${esc(eraOf(card.era).name)}卡包」均有机会获得此位历史人物；也可通过满星重复卡牌转化「法典星尘」，集齐 <b>${craftCost}</b> 星尘即可定向合成解锁。</p>
        `}`,
      actions,
    });
    const zBtn = mask.querySelector("[data-zoom-art]");
    if (zBtn) zBtn.onclick = () => openPortraitLightbox(card);
    mask.querySelectorAll("[data-bio-cutin]").forEach((el) => {
      el.onclick = () => showStreakCutin(0, card);
    });
    const bioVoiceBtn = mask.querySelector("[data-bio-voice]");
    if (bioVoiceBtn) {
      bioVoiceBtn.onclick = () => {
        fb().playVoice(card.id, {
          force: true,
          toggle: true,
          onState: (playing) => {
            bioVoiceBtn.classList.toggle("playing", !!playing);
            const em = bioVoiceBtn.querySelector("em");
            if (em) em.textContent = playing ? "正在发声…" : "聆听语录";
          },
        });
      };
    }
    const origClick = mask.onclick;
    mask.addEventListener("click", (e) => {
      if (e.target === mask || (e.target && e.target.closest && e.target.closest("[data-mi]"))) fb().stopVoice();
    });
    if (origClick) mask.onclick = origClick;
    if (!owned && !canCraft) {
      const b = mask.querySelector('[data-mi="0"]');
      if (b) b.disabled = true;
    }
  }

  function renderCards(preserveScroll = false, skipFx = false) {
    const keepY = preserveScroll ? window.scrollY : 0;
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!preserveScroll && !skipFx) playPageTransition();

    const tp = totalPacks();
    const pityLeft = 10 - store.gacha.pity;
    const shelfKeys = ["all", ...ERAS.map((e) => e.id).filter((id) => store.gacha.packs[id] > 0)];

    const pullHtml = activePull ? (() => {
      const single = activePull.results.length === 1;
      const hasUnflipped = activePull.results.some((r) => !r.flipped);
      const availMore = store.gacha.packs[activePull.packKey] || 0;
      const stageTop = topRarityOf(activePull.results);
      const stageCls = stageTop === "UR" ? "has-ur" : stageTop === "SSR" ? "has-ssr" : "";
      return `
        <section class="pull-stage ${stageCls}">
          <h3>${esc(packName(activePull.packKey))} · 启封</h3>
          <p class="sub">${hasUnflipped ? "点击卡牌 3D 旋转揭晓（金光卡背含传世 UR 专属演出），翻开后再点可细读列传" : "点击任意人物卡可阅读详细历史法制列传与 3D 赏析大图"}</p>
          <div class="pull-grid ${single ? "single" : ""}">
            ${activePull.results.map((r, i) => {
              const rar = CARD_RARITIES[r.card.rarity];
              const badge = r.isNew ? '<span class="hc-tag new">NEW!</span>'
                : r.starredUp ? `<span class="hc-tag up">升星 ★${r.newStars}</span>`
                : r.dustGained ? `<span class="hc-tag">+${r.dustGained} 星尘</span>`
                : `<span class="hc-tag">持有 ×${store.gacha.cards[r.card.id]}</span>`;
              const artSrc = cardPortraitSrc(r.card.id);
              const spinCls = r.card.rarity === "UR" ? "spin-ur" : r.card.rarity === "SSR" ? "spin-ssr" : "";
              return `
                <div class="hcard ${artSrc ? "has-art" : ""} ${spinCls} ${r.flipped ? "flipped" : ""}" data-pull-i="${i}" data-rarity="${r.card.rarity}" style="--idx:${i};--cbg:${rar.bg};--ccol:${rar.color};--cacc:${rar.accent}">
                  <div class="hcard-inner">
                    <div class="hcard-face hcard-back">
                      <i>${eraOf(r.card.era).seal}</i>
                      <span>${r.card.rarity === "UR" ? "传世金光 · 触之启封" : r.card.rarity === "SSR" ? "绝品朱华 · 旋启真容" : "点击翻开"}</span>
                    </div>
                    <div class="hcard-face hcard-front">
                      ${artSrc ? `<img class="hc-img" src="${artSrc}" alt="${esc(r.card.name)}" /><div class="hc-scrim"></div>` : ""}
                      <div class="hc-3d-glare"></div>
                      <div class="hc-top"><span class="hc-rar">${rar.code} ${rar.label}</span><span class="hc-era">${eraOf(r.card.era).name}</span></div>
                      ${artSrc ? `
                        <div class="hc-foot">
                          <div class="hc-name">${esc(r.card.name)}</div>
                          <div class="hc-epi">${esc(r.card.epithet)}</div>
                          <div class="hc-stars">${starText(r.newStars, 5)}</div>
                          <div>${badge}</div>
                        </div>` : `
                        <div class="hc-art">${cardEmblemSvg(r.card.emblem)}</div>
                        <div>
                          <div class="hc-name">${esc(r.card.name)}</div>
                          <div class="hc-epi">${esc(r.card.epithet)}</div>
                        </div>
                        <div class="hc-stars">${starText(r.newStars, 5)}</div>
                        <div>${badge}</div>`}
                    </div>
                  </div>
                </div>`;
            }).join("")}
          </div>
          <div class="btn-row" style="margin-top:0">
            ${hasUnflipped ? `<button class="btn" data-flip-all="1">一键全翻</button>` : ""}
            ${availMore > 0 ? `<button class="btn secondary" data-pull-again="1">再开 1 包（剩 ${availMore}）</button>` : ""}
            <button class="btn secondary" data-close-pull="1">收起回图鉴</button>
          </div>
        </section>`;
    })() : "";

    const filteredCards = CARDS.filter((c) => {
      if (cardFilter.era !== "all" && c.era !== cardFilter.era) return false;
      if (cardFilter.rarity !== "all" && c.rarity !== cardFilter.rarity) return false;
      if (cardFilter.female === "yes" && !c.female) return false;
      const owned = (store.gacha.cards[c.id] || 0) > 0;
      if (cardFilter.owned === "yes" && !owned) return false;
      if (cardFilter.owned === "no" && owned) return false;
      return true;
    });
    const femaleCount = CARDS.filter((c) => c.female).length;

    app.innerHTML = `
      ${topbar("法史群英谱")}
      <section class="cards-banner">
        <div>
          <h3>法史群英谱</h3>
          <p>每答对 ${PACK_EVERY} 题得 1 卡包（距下一包还差 <b>${PACK_EVERY - store.gacha.progress}</b> 题）· 闯关通关与打卡再赠专属包</p>
        </div>
        <div class="cards-meta">
          <span>图鉴 <b>${ownedCardCount()} / ${CARDS.length}</b></span>
          <span>总星级 <b>${totalCardStars()} / ${CARDS.length * 5}</b></span>
          <span>星尘 <b>${store.gacha.dust}</b></span>
          <button type="button" class="bond-entry-btn ${claimableBondCount() > 0 ? "has-claim" : ""}" data-open-bonds="1">
            ${claimableBondCount() > 0 ? '<i class="red-dot"></i>' : ""}✦ 卡牌羁绊 (${allBonds.filter((b) => bondProgress(b).done).length}/${allBonds.length}) ›
          </button>
        </div>
        <div class="gacha-pity-bar">
          <div class="gacha-pity-top">
            <span>SSR+ 保底进度：<b>${store.gacha.pity} / 10</b>（再抽 <b>${pityLeft}</b> 次必得 SSR/UR）</span>
            <span>UR 概率 8% · SSR 22%</span>
          </div>
          <div class="gacha-pity-track"><i style="width:${Math.min(100, store.gacha.pity * 10)}%"></i></div>
          <div class="gacha-ctrl-row">
            <button type="button" class="gacha-pill-btn on" data-open-lookup="1">🔍 独立卡片查询台 ›</button>
            <button type="button" class="gacha-pill-btn ${skipGachaAnim ? "on" : ""}" data-toggle-skipgacha="1">${skipGachaAnim ? "✓ 已开启跳过开包动画" : "跳过开包动画"}</button>
            <button type="button" class="gacha-pill-btn" data-gacha-rates="1">概率与规则</button>
          </div>
        </div>
      </section>
      ${pullHtml}
      <div class="pack-shelf">
        ${shelfKeys.map((k) => {
          const cnt = store.gacha.packs[k] || 0;
          return `<div class="pack-item ${cnt > 0 ? "has" : ""}">
            <div class="pack-seal"></div>
            <strong>${esc(packName(k))}</strong>
            <small>${cnt > 0 ? `待开启 ${cnt} 包` : k === "all" ? "答对 5 题即得" : "对应朝代闯关获赠"}</small>
            <div class="pack-actions">
              <button class="gacha-btn-1" data-open-pack="${k}" data-open-n="1" ${cnt < 1 ? "disabled" : ""}><span>单抽 ×1</span><small>${cnt >= 1 ? "消耗 1 包" : "卡包不足"}</small></button>
              <button class="gacha-btn-5 multi5" data-open-pack="${k}" data-open-n="5" ${cnt < 5 ? "disabled" : ""}><span>五连 ×5</span><small>${cnt >= 5 ? "极速五连开" : `还差 ${5 - cnt} 包`}</small></button>
            </div>
          </div>`;
        }).join("")}
      </div>
      <div class="filter-bar">
        <button class="chip ${cardFilter.era === "all" ? "on" : ""}" data-cera="all">全朝代 (${CARDS.length})</button>
        ${ERAS.map((e) => `<button class="chip ${cardFilter.era === e.id ? "on" : ""}" data-cera="${e.id}">${e.name}</button>`).join("")}
      </div>
      <div class="filter-bar" style="margin-bottom:14px">
        ${[["all", "全部稀有度"], ["UR", "UR 传世"], ["SSR", "SSR 绝品"], ["SR", "SR 珍品"], ["R", "R 凡品"]].map(([k, lbl]) =>
          `<button class="chip ${cardFilter.rarity === k ? "on" : ""}" data-crar="${k}">${lbl}</button>`).join("")}
        ${[["all", "全部"], ["yes", "已收录"], ["no", "未收录"]].map(([k, lbl]) =>
          `<button class="chip ${cardFilter.owned === k ? "on" : ""}" data-cown="${k}">${lbl}</button>`).join("")}
        <button class="chip female-chip ${cardFilter.female === "yes" ? "on" : ""}" data-cfem="${cardFilter.female === "yes" ? "all" : "yes"}">✦ 巾帼风华 (${femaleCount})</button>
      </div>
      <div class="codex-grid">
        ${filteredCards.map((c) => {
          const rar = CARD_RARITIES[c.rarity];
          const cnt = store.gacha.cards[c.id] || 0;
          const st = cardStars(cnt);
          const artSrc = cardPortraitSrc(c.id);
          return `<button class="ccard ${artSrc ? "has-art" : ""} ${cnt ? "" : "locked"}" data-cid="${c.id}" data-rarity="${c.rarity}" style="--cbg:${rar.bg};--ccol:${rar.color};--cacc:${rar.accent}">
            ${artSrc ? `<img class="hc-img" src="${artSrc}" alt="${cnt ? esc(c.name) : "未收录剪影"}" loading="lazy" /><div class="hc-scrim"></div>` : ""}
            <div class="hc-top"><span class="hc-rar">${rar.code}</span><span class="hc-era">${eraOf(c.era).name}</span></div>
            ${artSrc ? `
              <div class="hc-foot">
                <div class="hc-name">${cnt ? esc(c.name) : "？？？"}</div>
                <div class="hc-stars">${cnt ? starText(st, 5) : "未收录"}</div>
              </div>` : `
              <div class="hc-art">${cardEmblemSvg(c.emblem)}</div>
              <div class="hc-name">${cnt ? esc(c.name) : "？？？"}</div>
              <div class="hc-stars">${cnt ? starText(st, 5) : "未收录"}</div>`}
          </button>`;
        }).join("")}
      </div>`;

    bindPrefs();
    app.querySelector(".back").onclick = () => { activePull = null; renderHome(); };
    app.querySelectorAll("[data-open-pack]").forEach((b) => {
      b.onclick = () => openPacks(b.dataset.openPack, Number(b.dataset.openN));
    });
    const lkEntry = app.querySelector("[data-open-lookup]");
    if (lkEntry) lkEntry.onclick = () => renderCardLookup(false);
    const skipBtn = app.querySelector("[data-toggle-skipgacha]");
    if (skipBtn) skipBtn.onclick = () => { skipGachaAnim = !skipGachaAnim; fb().cue("tab"); renderCards(true); };
    const rateBtn = app.querySelector("[data-gacha-rates]");
    if (rateBtn) {
      rateBtn.onclick = () => showModal({
        title: "法史群英谱 · 卡池概率与保底规则",
        bodyHtml: `<ul class="wdl-tips" style="font-size:13.5px;color:var(--ink)">
          <li><b>传世 UR（34 位）</b>：基础概率 <b>8%</b>，含 P3/P4/P5 风格二次元斩杀立绘与专属中文配音。</li>
          <li><b>绝品 SSR（38 位）</b>：基础概率 <b>22%</b>；每 <b>10 抽</b> 必触发 SSR 及以上保底。</li>
          <li><b>珍品 SR（20 位） / 凡品 R（6 位）</b>：合计 <b>70%</b>。</li>
          <li><b>满星转化星尘</b>：卡牌升至 5★ 后重复抽取自动转化为法典星尘，可定向合成任意未收录历史名家。</li>
        </ul>`,
      });
    }
    const reduceTilt = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    app.querySelectorAll("[data-pull-i]").forEach((el) => {
      const resetTilt = () => {
        el.classList.remove("tilting");
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
      };
      if (!reduceTilt) {
        el.onpointermove = (ev) => {
          if (!el.classList.contains("flipped")) return;
          const rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = Math.max(-0.5, Math.min(0.5, (ev.clientX - rect.left) / rect.width - 0.5));
          const ny = Math.max(-0.5, Math.min(0.5, (ev.clientY - rect.top) / rect.height - 0.5));
          el.classList.add("tilting");
          el.style.setProperty("--rx", (-ny * 16).toFixed(2) + "deg");
          el.style.setProperty("--ry", (nx * 18).toFixed(2) + "deg");
          el.style.setProperty("--gx", ((nx + 0.5) * 100).toFixed(1) + "%");
          el.style.setProperty("--gy", ((ny + 0.5) * 100).toFixed(1) + "%");
        };
        el.onpointerleave = resetTilt;
        el.onpointercancel = resetTilt;
      }
      el.onclick = () => {
        const item = activePull && activePull.results[Number(el.dataset.pullI)];
        if (!item) return;
        if (!item.flipped) {
          item.flipped = true;
          el.classList.add("flipped", "just-flipped");
          spawnGachaParticles(el, item.card.rarity, item.card.rarity === "UR" ? 30 : item.card.rarity === "SSR" ? 20 : 10, { female: !!item.card.female });
          fb().cue(item.card.rarity === "UR" ? "gacha_ur" : item.card.rarity === "SSR" ? "gacha_ssr" : "card_flip");
          if (item.card.rarity === "UR" || (item.card.rarity === "SSR" && item.isNew)) {
            later(() => openRarityShowcase(item), 380);
          } else {
            later(() => fb().playVoice(item.card.id), 220);
          }
          if (activePull.results.every((x) => x.flipped)) {
            const btn = app.querySelector("[data-flip-all]");
            if (btn) btn.remove();
          }
        } else {
          resetTilt();
          openCardBio(item.card);
        }
      };
    });
    const flipAllBtn = app.querySelector("[data-flip-all]");
    if (flipAllBtn) {
      flipAllBtn.onclick = () => {
        if (!activePull) return;
        flipAllBtn.remove();
        const unflipped = [];
        activePull.results.forEach((r, idx) => {
          if (!r.flipped) {
            r.flipped = true;
            unflipped.push({ r, idx });
          }
        });
        let showcaseTarget = null;
        unflipped.forEach(({ r, idx }, step) => {
          if (r.card.rarity === "UR") showcaseTarget = r;
          else if (r.card.rarity === "SSR" && r.isNew && (!showcaseTarget || showcaseTarget.card.rarity !== "UR")) showcaseTarget = r;
          later(() => {
            const cardEl = app.querySelector(`[data-pull-i="${idx}"]`);
            if (cardEl) {
              cardEl.classList.add("flipped", "just-flipped");
              spawnGachaParticles(cardEl, r.card.rarity, r.card.rarity === "UR" ? 26 : r.card.rarity === "SSR" ? 16 : 8, { female: !!r.card.female });
            }
            fb().cue(r.card.rarity === "UR" ? "gacha_ur" : r.card.rarity === "SSR" ? "gacha_ssr" : "card_flip");
          }, step * 120);
        });
        if (showcaseTarget) {
          later(() => openRarityShowcase(showcaseTarget), unflipped.length * 120 + 460);
        }
      };
    }
    const pullAgain = app.querySelector("[data-pull-again]");
    if (pullAgain) pullAgain.onclick = () => openPacks(activePull.packKey, 1);
    const closePull = app.querySelector("[data-close-pull]");
    if (closePull) closePull.onclick = () => { activePull = null; renderCards(false, true); };

    app.querySelectorAll("[data-cera]").forEach((b) => { b.onclick = () => { cardFilter.era = b.dataset.cera; renderCards(false, true); }; });
    app.querySelectorAll("[data-crar]").forEach((b) => { b.onclick = () => { cardFilter.rarity = b.dataset.crar; renderCards(false, true); }; });
    app.querySelectorAll("[data-cown]").forEach((b) => { b.onclick = () => { cardFilter.owned = b.dataset.cown; renderCards(false, true); }; });
    app.querySelectorAll("[data-cfem]").forEach((b) => { b.onclick = () => { cardFilter.female = b.dataset.cfem; renderCards(false, true); }; });
    app.querySelectorAll("[data-cid]").forEach((b) => {
      b.onclick = () => { const c = cardById.get(b.dataset.cid); if (c) openCardBio(c); };
    });
    const bondBtn = app.querySelector("[data-open-bonds]");
    if (bondBtn) bondBtn.onclick = () => renderCardBonds();
    window.scrollTo(0, keepY);
  }

  // ---------- 卡牌羁绊系统 ----------
  function renderCardBonds(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const doneCnt = allBonds.filter((b) => bondProgress(b).done).length;
    app.innerHTML = topbar("卡牌羁绊") + `
      <section class="folio comm-page">
        <div class="comm-page-head">
          <div>
            <h3>法史群英 · 历史羁绊</h3>
            <p>已激活 <b>${doneCnt} / ${allBonds.length}</b> 组羁绊 · 集齐历史人物组合即可领取丰厚卡包与星尘奖励。</p>
          </div>
          <button class="btn secondary" data-back-cards="1">返回图鉴</button>
        </div>
        <div class="bond-list">
          ${allBonds.map((b) => {
            const pr = bondProgress(b);
            const claimed = store.gacha.claimedBonds.includes(b.id);
            const pct = Math.min(100, Math.round((pr.have / Math.max(1, pr.need)) * 100));
            const memList = b.femaleNeed
              ? CARDS.filter((c) => c.female).slice(0, 6)
              : (b.members || []).map((id) => cardById.get(id)).filter(Boolean);
            return `
              <article class="bond-card ${pr.done ? "done" : ""} ${claimed ? "claimed" : ""}">
                <div class="bond-top">
                  <div>
                    <span class="ann-ver">${esc(b.title)}</span>
                    <strong>${esc(b.name)}</strong>
                  </div>
                  <span class="bond-prog-txt">${pr.have} / ${pr.need}</span>
                </div>
                <p class="bond-desc">${esc(b.desc)}</p>
                <div class="bond-members">
                  ${memList.map((c) => {
                    const has = (store.gacha.cards[c.id] || 0) > 0;
                    const src = cardPortraitSrc(c.id);
                    return `<div class="bond-mem ${has ? "owned" : "locked"}" title="${esc(c.name)}">
                      ${src ? `<img src="${src}" alt="${esc(c.name)}" loading="lazy"/>` : `<i>${esc(c.name[0])}</i>`}
                      <span>${esc(c.name)}</span>
                    </div>`;
                  }).join("")}
                  ${b.femaleNeed ? `<div class="bond-mem more"><i>共${b.femaleNeed}</i><span>巾帼名家</span></div>` : ""}
                </div>
                <div class="bond-bar"><i style="width:${pct}%"></i></div>
                <div class="bond-foot">
                  <div class="mail-rew-chips">
                    <span>群英卡包 ×${b.rewards.packs}</span>
                    <span>法典星尘 ×${b.rewards.dust}</span>
                  </div>
                  ${claimed
                    ? `<button class="btn secondary" disabled>已领取</button>`
                    : pr.done
                      ? `<button class="btn" data-claim-bond="${b.id}">领取羁绊奖励</button>`
                      : `<button class="btn secondary" disabled>差 ${pr.need - pr.have} 位解锁</button>`}
                </div>
              </article>`;
          }).join("")}
        </div>
      </section>`;
    bindPrefs();
    app.querySelector(".back").onclick = () => renderCards(false);
    const bc = app.querySelector("[data-back-cards]");
    if (bc) bc.onclick = () => renderCards(false);
    app.querySelectorAll("[data-claim-bond]").forEach((btn) => {
      btn.onclick = () => { if (claimBond(btn.dataset.claimBond)) renderCardBonds(true); };
    });
    window.scrollTo(0, 0);
  }

  // 首页「每日法语签」传世法理箴言库
  const DAILY_MAXIMS = [
    { text: "法者，天下之程式也，万事之仪表也。", from: "《管子·明法解》" },
    { text: "法不阿贵，绳不挠曲。", from: "《韩非子·有度》" },
    { text: "法者，天子所与天下公共也。", from: "张释之 · 《史记》" },
    { text: "德礼为政教之本，刑罚为政教之用。", from: "《唐律疏议·名例》" },
    { text: "死者不可再生，用法务在宽简。", from: "唐太宗 · 《贞观政要》" },
    { text: "狱事莫重于大辟，大辟莫重于初情，初情莫重于检验。", from: "宋慈 · 《洗冤集录》" },
    { text: "天下之事，不难于立法，而难于法之必行。", from: "张居正 · 明万历朝" },
    { text: "有治法而后有治人。", from: "黄宗羲 · 《明夷待访录》" },
    { text: "参考古今，博稽中外，折衷至当。", from: "沈家本 · 清末修律" },
    { text: "生当作人杰，死亦为鬼雄。", from: "李清照 · 宋代词宗" },
    { text: "拼将十万头颅血，须把乾坤力挽回。", from: "秋瑾 · 鉴湖女侠" },
    { text: "宪法者，国民自由之保障书也。", from: "宋教仁 · 近代宪政" },
  ];
  let maximIdx = (new Date().getDate() + new Date().getMonth()) % DAILY_MAXIMS.length;

  function openWebDownloadModal() {
    const code = webReleaseInfo.versionCode || APP_BUILD;
    const ver = webReleaseInfo.versionName || APP_VERSION.replace(/^v/, "");
    const apkFile = `fazhi-${code}.apk`;
    const primaryUrl = `https://msrfzs.top/${apkFile}`;
    const backupUrl = `https://fazhi-quiz.vercel.app/${apkFile}`;
    const ghUrl = `https://github.com/kirito07312/fajian-qiannian/releases/tag/v${ver}`;
    const mask = showModal({
      title: `下载安卓离线客户端 · v${ver}`,
      bodyHtml: `
        <div class="wdl-modal">
          <p class="wdl-lead">安装安卓 App 即可享受<strong>全离线秒播</strong>（内置 98 张国风立绘 + 98 张斩杀立绘 + 98 段人物人设语音 + 30 首交响与流行原声 + 七朝 4 秒动态封面），后续版本支持<strong>软件内自动热更新</strong>且覆盖安装不丢存档。</p>
          <div class="wdl-links">
            <a class="btn wdl-primary" href="${apkFile}" download="法鉴千年-v${esc(ver)}.apk">主线路高速直连下载（约 91 MB）</a>
            <a class="btn secondary" href="${backupUrl}" target="_blank" rel="noopener">备用线路下载（Vercel）</a>
            <a class="btn secondary" href="${ghUrl}" target="_blank" rel="noopener">GitHub Release 发布页</a>
            <button type="button" class="btn secondary" data-open-ios-from-wdl="1">苹果 iPhone / iPad 安装指引 →</button>
          </div>
          ${webReleaseInfo.sha256 ? `<div class="wdl-hash"><b>APK SHA-256 校验值：</b><code>${esc(webReleaseInfo.sha256)}</code></div>` : ""}
          <ul class="wdl-tips">
            <li>支持 Android 5.0+ 及鸿蒙 HarmonyOS 手机/平板安装。</li>
            <li>若系统提示「未知来源应用」，点击允许后即可完成安装；旧版本直接覆盖安装即可保留全部刷题与卡牌存档。</li>
            <li>主下载直链：<code>${esc(primaryUrl)}</code></li>
          </ul>
        </div>`,
      actions: [{ label: "关闭", secondary: true }],
    });
    const toIos = mask.querySelector("[data-open-ios-from-wdl]");
    if (toIos) toIos.onclick = () => { mask.remove(); openIosInstallModal(); };
  }

  function openIosInstallModal() {
    showModal({
      title: "苹果 iPhone / iPad 桌面安装指引",
      bodyHtml: `
        <div class="ios-guide-modal">
          ${IS_INAPP_IOS ? `<div class="ios-inapp-warn">⚠ <b>检测到您正在微信 / 小红书 / 应用内置浏览器中打开</b>：请先点右上角 <b>「···」</b> → 选择 <b>「在默认浏览器（Safari）中打开」</b>，再按以下步骤 3 秒安装到桌面！</div>` : ""}
          <div class="ios-step-list">
            <div class="ios-step-item">
              <span class="ios-step-num">1</span>
              <div>用系统自带 <b>Safari 浏览器</b> 打开 <code>https://msrfzs.top</code>，点击底部中间的 <b>「分享」</b> 图标（方框带向上箭头 ⎋）。</div>
            </div>
            <div class="ios-step-item">
              <span class="ios-step-num">2</span>
              <div>在弹出菜单中向上滑动，找到并点击 <b>「添加到主屏幕」</b>。</div>
            </div>
            <div class="ios-step-item">
              <span class="ios-step-num">3</span>
              <div>点击右上角 <b>「添加」</b>，桌面即生成《法鉴千年》独立图标！打开后<b>全屏无地址栏、存档独立保存、自动同步最新版</b>，零费用且永久不掉签。</div>
            </div>
          </div>
          <div class="ios-alt-box">
            <h5>方式二：一键桌面描述文件（免找分享按钮）</h5>
            <p>点击下方按钮下载并点「允许」→ 前往手机 <b>设置 → 通用 → VPN 与设备管理</b> → 点「法鉴千年」安装即可，与普通 App 一样随时可长按删除。</p>
            <a class="btn secondary" href="fajian-qiannian-ios.mobileconfig">下载 iOS 桌面描述文件（一键生成图标）</a>
          </div>
          <p class="wdl-lead" style="margin:0;font-size:12.5px">💡 <b>离线畅玩小贴士</b>：装好桌面图标后，可在右上角「设置」里点一次 <b>「离线缓存动态封面与主题曲」</b>，地铁或图书馆断网也能流畅刷题与播放动态封面。</p>
        </div>`,
      actions: [{ label: "我知道了", secondary: true }],
    });
  }

  async function precacheOfflineMedia(statusEl, btnEl) {
    if (!("caches" in window)) {
      if (statusEl) statusEl.textContent = "当前浏览器不支持离线缓存，请使用 Safari 或 Chrome。";
      return;
    }
    const eras = ["xianqin", "qinhan", "weijin", "suitang", "songyuan", "mingqing", "jindai"];
    const urls = [
      ...eras.map((e) => `posters/P_${e}.jpg`),
      ...eras.map((e) => `posters/P_${e}.mp4`),
      "music/overture-main.mp3",
    ];
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "缓存中…"; }
    let ok = 0;
    try {
      const cache = await caches.open("fazhi-music-v2");
      for (let i = 0; i < urls.length; i++) {
        if (statusEl) statusEl.textContent = `正在缓存离线资源 ${i + 1} / ${urls.length}…`;
        try {
          const hit = await cache.match(urls[i], { ignoreSearch: true });
          if (hit) { ok++; continue; }
          const res = await fetch(urls[i], { cache: "no-cache" });
          if (res && res.status === 200) {
            await cache.put(urls[i], res.clone());
            ok++;
          }
        } catch (_) {}
      }
      if (statusEl) statusEl.textContent = `✓ 已完成离线缓存（${ok}/${urls.length}），断网也能流畅播放动态封面与主题曲！`;
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = "已缓存 ✓"; }
      fb().cue("badge");
    } catch (_) {
      if (statusEl) statusEl.textContent = "离线缓存失败，请检查网络连接后重试。";
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = "重试缓存"; }
    }
  }

  function openCoverPicker(filterEra = "all") {
    const listCv = typeof COVER_THEMES !== "undefined" ? COVER_THEMES : [];
    const cur = resolveCoverTheme();
    const shown = filterEra === "all" ? listCv : listCv.filter((x) => x.era === filterEra);
    const eraTabs = [["all", `全部 (${listCv.length})`], ...ERAS.map((e) => [e.id, e.name])];
    const mask = showModal({
      title: "封面画卷 · 7 大朝代动态宣传画",
      bodyHtml: `
        <div class="cv-picker">
          <div class="cv-top-acts">
            <button type="button" class="chip ${coverPref === "auto" ? "on" : ""}" data-cv-pick="auto">✦ 每日自动轮换</button>
            <button type="button" class="chip" data-cv-rand="1">随机换一幅 ↻</button>
          </div>
          <div class="filter-bar">
            ${eraTabs.map(([k, lbl]) => `<button type="button" class="chip ${filterEra === k ? "on" : ""}" data-cv-era="${k}">${esc(lbl)}</button>`).join("")}
          </div>
          <div class="cv-grid">
            ${shown.map((t) => {
              const active = coverPref === t.id || (coverPref === "auto" && cur.id === t.id);
              return `<button type="button" class="cv-card ${active ? "on" : ""}" data-cv-pick="${t.id}">
                <div class="cv-thumb">${typeof renderCoverArtSvg === "function" ? renderCoverArtSvg(t.id, { animated: false }) : ""}<span class="cv-live-tag">▶ 动态</span></div>
                <div class="cv-meta">
                  <span class="lore-era-pill">${esc(t.tag)}</span>
                  <strong>${esc(t.name)}</strong>
                </div>
              </button>`;
            }).join("")}
          </div>
        </div>`,
      actions: [{ label: "完成", secondary: true }],
    });
    mask.querySelectorAll("[data-cv-era]").forEach((b) => {
      b.onclick = () => { mask.remove(); openCoverPicker(b.dataset.cvEra); };
    });
    mask.querySelectorAll("[data-cv-pick]").forEach((b) => {
      b.onclick = () => {
        coverPref = b.dataset.cvPick;
        try { localStorage.setItem(COVER_KEY, coverPref); } catch (_) {}
        fb().cue("page");
        mask.remove();
        renderHome();
      };
    });
    const rBtn = mask.querySelector("[data-cv-rand]");
    if (rBtn && listCv.length) {
      rBtn.onclick = () => {
        const pool = listCv.filter((x) => x.id !== cur.id);
        const pick = pool[Math.floor(Math.random() * pool.length)] || listCv[0];
        coverPref = pick.id;
        try { localStorage.setItem(COVER_KEY, coverPref); } catch (_) {}
        fb().cue("page");
        mask.remove();
        renderHome();
      };
    }
  }

  function renderCardLookup(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const q = (lookupState.query || "").trim().toLowerCase();
    const list = CARDS.filter((c) => {
      if (lookupState.era !== "all" && c.era !== lookupState.era) return false;
      if (lookupState.rarity !== "all" && c.rarity !== lookupState.rarity) return false;
      if (lookupState.gender === "f" && !c.female) return false;
      if (lookupState.gender === "m" && c.female) return false;
      const owned = (store.gacha.cards[c.id] || 0) > 0;
      if (lookupState.owned === "yes" && !owned) return false;
      if (lookupState.owned === "no" && owned) return false;
      return !q || matchesSearch(c, q, cardSearchText);
    });

    app.innerHTML = topbar("卡片查询台") + `
      <section class="folio lookup-page">
        <div class="lookup-head-bar">
          <input type="search" class="lookup-search" id="lk-search" placeholder="搜姓名、朝代、法制功绩、语录（如：商鞅、唐律、巾帼、变法）…" value="${esc(lookupState.query)}" />
          <div class="lookup-view-toggle">
            <button type="button" class="${lookupState.view === "cutin" ? "on" : ""}" data-lk-view="cutin">斩杀立绘</button>
            <button type="button" class="${lookupState.view === "portrait" ? "on" : ""}" data-lk-view="portrait">国风立绘</button>
          </div>
        </div>
        <div class="filter-bar">
          <button type="button" class="chip ${lookupState.era === "all" ? "on" : ""}" data-lk-era="all">全朝代</button>
          ${ERAS.map((e) => `<button type="button" class="chip ${lookupState.era === e.id ? "on" : ""}" data-lk-era="${e.id}">${esc(e.name)}</button>`).join("")}
        </div>
        <div class="filter-bar">
          ${[["all", "全稀有度"], ["UR", "UR 传世"], ["SSR", "SSR 绝品"], ["SR", "SR 珍品"], ["R", "R 凡品"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${lookupState.rarity === k ? "on" : ""}" data-lk-rar="${k}">${lbl}</button>`).join("")}
          ${[["all", "全部性别"], ["f", "女性名家"], ["m", "男性名家"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${lookupState.gender === k ? "on" : ""}" data-lk-gen="${k}">${lbl}</button>`).join("")}
          ${[["all", "全部状态"], ["yes", "已收录"], ["no", "未收录"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${lookupState.owned === k ? "on" : ""}" data-lk-own="${k}">${lbl}</button>`).join("")}
        </div>
        <div class="lookup-count">共查询到 <b>${list.length}</b> / ${CARDS.length} 位历史名家 · 点击图片可直览列传或试播斩杀</div>
        <div class="lookup-list">
          ${list.length ? list.map((c) => {
            const rar = CARD_RARITIES[c.rarity];
            const cnt = store.gacha.cards[c.id] || 0;
            const st = cardStars(cnt);
            const imgSrc = lookupState.view === "cutin" ? cardCutinSrc(c.id) : cardPortraitSrc(c.id);
            const isAs = assistantPref === c.id;
            return `<article class="lk-card ${lookupState.view === "cutin" ? "cutin-mode" : "portrait-mode"} ${cnt ? "" : "locked"}">
              <div class="lk-media" data-lk-bio="${c.id}">
                <img src="${imgSrc}" alt="${esc(c.name)}" loading="lazy" />
                <span class="lk-rar-badge" style="background:${rar.color}">${rar.code} · ${esc(eraOf(c.era).name)}</span>
              </div>
              <div class="lk-body">
                <div class="lk-top">
                  <strong>${esc(c.name)}</strong>
                  <span style="font-size:11.5px;color:var(--gold)">${cnt ? starText(st, 5) : "未收录"}</span>
                </div>
                <div class="lk-epi">${esc(c.epithet)}</div>
                <div class="lk-quote">“${esc(c.quote)}”</div>
                <div class="lk-deeds">${esc(c.deeds)}</div>
                <div class="lk-acts">
                  <button type="button" class="lk-btn primary" data-lk-bio="${c.id}">列传</button>
                  <button type="button" class="lk-btn" data-lk-voice="${c.id}" data-silent="1">🔊 语音</button>
                  <button type="button" class="lk-btn" data-lk-cutin="${c.id}" data-silent="1">▶ 斩杀</button>
                  ${cnt ? `<button type="button" class="lk-btn" data-lk-assist="${c.id}">${isAs ? "✓ 助阵中" : "✦ 设助阵"}</button>` : ""}
                </div>
              </div>
            </article>`;
          }).join("") : `<p class="notice">未检索到匹配的卡片，换个关键词或清空筛选试试。</p>`}
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = () => renderCards(false);
    const inp = app.querySelector("#lk-search");
    bindSmoothSearch(inp, (val) => {
      lookupState.query = val;
      renderCardLookup(true);
      restoreSearchFocus("#lk-search");
    });
    app.querySelectorAll("[data-lk-view]").forEach((b) => { b.onclick = () => { lookupState.view = b.dataset.lkView; renderCardLookup(true); }; });
    app.querySelectorAll("[data-lk-era]").forEach((b) => { b.onclick = () => { lookupState.era = b.dataset.lkEra; renderCardLookup(true); }; });
    app.querySelectorAll("[data-lk-rar]").forEach((b) => { b.onclick = () => { lookupState.rarity = b.dataset.lkRar; renderCardLookup(true); }; });
    app.querySelectorAll("[data-lk-gen]").forEach((b) => { b.onclick = () => { lookupState.gender = b.dataset.lkGen; renderCardLookup(true); }; });
    app.querySelectorAll("[data-lk-own]").forEach((b) => { b.onclick = () => { lookupState.owned = b.dataset.lkOwn; renderCardLookup(true); }; });
    app.querySelectorAll("[data-lk-bio]").forEach((el) => {
      el.onclick = () => { const c = CARDS.find((x) => x.id === el.dataset.lkBio); if (c) openCardBio(c); };
    });
    app.querySelectorAll("[data-lk-voice]").forEach((el) => {
      el.onclick = () => fb().playVoice(el.dataset.lkVoice, { force: true, toggle: true });
    });
    app.querySelectorAll("[data-lk-cutin]").forEach((el) => {
      el.onclick = () => { const c = CARDS.find((x) => x.id === el.dataset.lkCutin); if (c) showStreakCutin(0, c); };
    });
    app.querySelectorAll("[data-lk-assist]").forEach((el) => {
      el.onclick = () => { setAssistantCard(el.dataset.lkAssist); renderCardLookup(true); };
    });
    if (!skipFx) window.scrollTo(0, 0);
  }

  // ---------- 首页 ----------
  function renderHome() {
    stopTimer();
    game = null;
    fb().setScene("home");
    playPageTransition();
    const d = ensureDaily();
    const dailyPct = Math.min(100, Math.round((d.count / DAILY_GOAL) * 100));
    const tp = totalPacks();
    const acc = store.totalAnswered ? Math.round((store.totalCorrect / store.totalAnswered) * 100) : 0;
    const totalStars = Object.values(store.stars).reduce((s, n) => s + n, 0);
    const freshAll = freshIndices;
    const freshDone = freshAll.filter((i) => learned.has(QUESTIONS[i].id)).length;
    const examDesc = store.examDraft
      ? `有未交卷草稿 · 已答 ${Object.keys(store.examDraft.answers).length}/${store.examDraft.queue.length}`
      : "客观卷 + 126 道法硕法考主观题";
    const dueSrs = srsDueIds().length;
    const modes = [
      ["free", "自由模式", "任选朝代题库 · 题型题量自定"],
      ["lore", "法史典览", "各朝立法罪名 · 演变与闪卡背诵"],
      ["random", "随机挑战", "抽取 10 题 · 连对加分"],
      ["timed", "限时竞速", "90 秒 · 连对与难题加时"],
      ["exam", "模拟考试", examDesc],
      ["types", "题型专练", "四类题型 · 自选练习"],
      ["fresh", "新题专练", `已掌握 ${freshDone} / ${freshAll.length} · 优先抽新`],
      ["wrong", "错题与收藏", dueSrs > 0 ? `今日待复习 ${dueSrs} 题 · ${Object.keys(store.wrong).length} 错题` : `${Object.keys(store.wrong).length} 错题 · ${bookmarks.size} 收藏`],
    ];
    const mUnread = mailUnreadCount();
    const nUnread = noticeUnreadCount();
    const latestNotice = allNotices[0];
    const cov = resolveCoverTheme();
    const asCard = resolveAssistantCard(false);
    const covArt = typeof renderCoverArtSvg === "function" ? renderCoverArtSvg(cov.id, { animated: liveCoverOn }) : document.getElementById("landscape").innerHTML;
    app.innerHTML = `
      <div class="cover" style="--cover-bg:${cov.coverBg || "#161d1c"}">
        <section class="hero ${cov.dark ? "hero-dark" : ""}">
          ${covArt}
          <div class="mast"><span>中国法制史 · ${APP_VERSION}</span>${prefControls("home-prefs")}</div>
          <h1 aria-label="法鉴千年"><span>法鉴</span><span>千年</span></h1>
          <div class="hero-pills">
            <button type="button" class="cover-switch-pill theme-pill" data-act="theme-picker" title="点击切换国风 & 女神异闻录系列界面主题">
              ✦ 主题 · ${esc(currentThemeObj().name)} ▾
            </button>
            <button type="button" class="cover-switch-pill" data-act="cover-picker" title="点击切换 7 套朝代动态画卷封面">
              ✦ 画卷 · ${esc(cov.name.split("·")[0].trim())} ▾
            </button>
            <button type="button" class="cover-switch-pill" data-act="music-hall" title="打开法鉴原声乐厅（浪漫交响 / 自带曲库 / 自选流行）">
              ♪ 乐厅 ▾
            </button>
          </div>
        </section>
        <button type="button" class="stats-bar clickable" data-act="analytics" title="点击查看七朝代学情雷达图与一键补弱">
          <span><b>${QUESTIONS.length}</b>题库</span>
          <span><b>${store.totalAnswered}</b>已答</span>
          <span><b>${acc}%</b>正确率</span>
          <span><b>${totalStars}<small> / ${ERAS.length * 3}</small></b>星级</span>
          <span class="stats-radar-cta">学情雷达 ›</span>
        </button>
        <div class="home-comm-bar">
          <button class="comm-btn comm-notice" data-act="notices">
            ${icon("notice")}
            <span class="comm-text"><b>公告</b><small>${latestNotice ? esc(latestNotice.version + " · " + latestNotice.title) : "查看历次版本更新"}</small></span>
            ${nUnread > 0 ? `<em class="comm-badge">${nUnread}</em>` : '<span class="comm-arrow">›</span>'}
          </button>
          <button class="comm-btn comm-mail" data-act="mailbox">
            ${icon("mail")}
            <span class="comm-text"><b>邮箱</b><small>${unclaimedMailCount() > 0 ? `有 ${unclaimedMailCount()} 份更新贺礼待领` : "查看书院信件"}</small></span>
            ${mUnread > 0 ? `<em class="comm-badge">${mUnread}</em>` : '<span class="comm-arrow">›</span>'}
          </button>
        </div>
        ${IS_WEB && !IS_STANDALONE ? (IS_IOS ? `
        <div class="web-dl-bar ios-install-bar">
          <div class="web-dl-left">
            ${icon("download")}
            <div>
              <b>安装到 iPhone / iPad 桌面 <em class="ios-badge-pill">零费用 · 永久有效</em></b>
              <small>${IS_INAPP_IOS ? "请先点右上角「···」→ 在 Safari 中打开，再 3 秒添加到主屏幕" : "全屏无地址栏 · 独立存档 · 自动热更 · 支持离线动态封面"}</small>
            </div>
          </div>
          <div class="web-dl-acts">
            <button type="button" class="web-dl-btn" data-act="ios-install">安装教程</button>
            <a class="web-dl-more" href="fajian-qiannian-ios.mobileconfig">一键装桌面</a>
          </div>
        </div>` : `
        <div class="web-dl-bar">
          <div class="web-dl-left">
            ${icon("download")}
            <div>
              <b>下载安卓离线客户端 <em data-web-dl-ver="1">v${esc(webReleaseInfo.versionName)}</em></b>
              <small>98 立绘 · 98 斩杀 · 98 配音 · 30 首原声 · 七朝动态封面</small>
            </div>
          </div>
          <div class="web-dl-acts">
            <a class="web-dl-btn" data-web-dl-href="1" href="fazhi-${webReleaseInfo.versionCode}.apk" download="法鉴千年-v${esc(webReleaseInfo.versionName)}.apk">下载 APK</a>
            <button type="button" class="web-dl-more" data-act="webdl">说明</button>
            <button type="button" class="web-dl-more" data-act="ios-install">苹果安装</button>
          </div>
        </div>`) : ""}
        <div class="update-alert-card" id="home-update-alert" style="display:${updateAlert.hasUpdate ? "flex" : "none"}">
          <div class="ua-left">
            <span class="ua-dot"></span>
            <div>
              <b>发现新版本 <em data-ua-ver="1">${updateAlert.remoteName ? "v" + esc(updateAlert.remoteName) : "最新"}</em> 尚未更新</b>
              <small>建议立即更新，以获取最新题库、宣传画廊与体验优化！</small>
            </div>
          </div>
          <button type="button" class="ua-btn" data-act="do-update">立即更新 →</button>
        </div>
        <div class="daily-strip">
          <div class="daily-left">
            <div class="daily-ring" style="--p:${dailyPct}"><span>${Math.min(d.count, DAILY_GOAL)}</span></div>
            <div>
              <b>今日打卡 ${d.count} / ${DAILY_GOAL} 题${d.streak ? ` · 连续 ${d.streak} 天` : ""}</b>
              <small>${d.claimed ? "今日目标已达成（+2 卡包已发放）" : `达成即赠 2 包群英卡 · 再答对 ${PACK_EVERY - store.gacha.progress} 题得卡包`}</small>
            </div>
          </div>
          <button class="pack-pill ${tp > 0 ? "" : "empty-pack"}" data-act="cards">
            ${tp > 0 ? '<i class="dot"></i>' : ""}法史群英谱 · ${tp > 0 ? `待开 ${tp} 包` : `${ownedCardCount()}/${CARDS.length}`} ›
          </button>
        </div>
        ${asCard ? `
        <div class="assist-banner">
          <button type="button" class="assist-thumb" data-act="assist-cutin" data-silent="1" title="点击试播 P5 斩杀 Cut-in">
            <img src="${cardCutinSrc(asCard.id)}" alt="${esc(asCard.name)}助阵立绘" />
            <em>ALL-OUT</em>
          </button>
          <div class="assist-body">
            <div class="assist-top">
              <strong><i>助阵名家</i>${esc(asCard.name)} · ${esc(eraOf(asCard.era).name)}</strong>
              <span style="font-size:11px;color:#c9c1b2">${assistantPref === "auto" ? "随机轮换" : "已指定"}</span>
            </div>
            <div class="assist-quote">“${esc(asCard.quote)}”</div>
            <div class="assist-acts">
              <button type="button" class="assist-btn primary" data-act="assist-cutin" data-silent="1">▶ 斩杀演示</button>
              <button type="button" class="assist-btn" data-act="assist-voice" data-silent="1">🔊 听语音</button>
              <button type="button" class="assist-btn" data-act="assist-pick">更换助阵 ▾</button>
              <button type="button" class="assist-btn" data-act="card-lookup">🔍 卡片查询</button>
            </div>
          </div>
        </div>` : ""}
        <nav class="menu" aria-label="选择玩法">
          <button class="campaign" data-act="levels">${icon("levels")}<span><strong>朝代闯关</strong><small>第 ${String(store.unlocked).padStart(2, "0")} 关 · ${ERAS[store.unlocked - 1].name} · ${runStatus(ERAS[store.unlocked - 1].id)}</small></span>${icon("arrow")}</button>
          <button class="campaign sub-hero-btn" data-act="subjective">${icon("exam")}<span><strong>法硕·法考主观题</strong><small>简答 / 论述 / 材料分析 · ${allSubjective.length} 题（官方规范 + 前沿学说）· 已掌 ${store.subMastered.length}/${allSubjective.length}</small></span>${icon("arrow")}</button>
          ${modes.map(([key, name, desc], i) =>
            `<button class="tile" data-act="${key}" style="--i:${i}">${icon(key)}<strong>${name}</strong><small>${desc}</small></button>`).join("")}
        </nav>
        <button type="button" class="maxim-strip" data-next-maxim="1" title="点击换一句传世法理箴言">
          <span class="maxim-seal">日签</span>
          <span class="maxim-body">“${esc(DAILY_MAXIMS[maximIdx].text)}”<small>—— ${esc(DAILY_MAXIMS[maximIdx].from)}</small></span>
          <span class="maxim-flip">换签 ↻</span>
        </button>
        <div class="records"><button class="title-seal-pill" data-act="titles" title="点击佩戴或切换专属称号"><i>印</i>${esc(getEquippedTitle() ? getEquippedTitle().name : "挑选称号")}</button><button class="album" data-act="honors">成就 <b>${known.size}/${honors().length}</b> ›</button><span>群英 <b>${ownedCardCount()}/${CARDS.length}</b></span><span>限时 <b>${store.best.timed}</b></span></div>
      </div>`;
    bindPrefs();
    syncCoverVideo(background);
    const on = (act, fn) => {
      const button = app.querySelector(`[data-act="${act}"]`);
      if (button) button.onclick = fn;
    };
    on("fresh", () => startGame({ mode: "practice", practiceType: "fresh", queue: pickFreshQueue() }));
    on("levels", renderLevels);
    on("random", () => startGame({ mode: "random", queue: shuffle(allIds()).slice(0, RANDOM_COUNT) }));
    on("timed", () => startGame({ mode: "timed", queue: shuffle(allIds()) }));
    on("exam", renderExamMenu);
    on("types", renderTypeMenu);
    on("wrong", () => renderWrongBook(false));
    on("honors", renderHonors);
    on("cards", () => { activePull = null; renderCards(false); });
    on("free", () => renderFreeMode());
    on("lore", () => renderLore());
    on("mailbox", () => renderMailbox());
    on("notices", () => renderAnnouncements());
    on("analytics", () => renderAnalytics());
    on("subjective", () => renderSubjectiveHub());
    on("cover-picker", () => openCoverPicker("all"));
    on("theme-picker", openThemePicker);
    on("music-hall", () => openMusicHall("theme"));
    on("titles", openTitlePicker);
    const uaBtn = app.querySelector('[data-act="do-update"]');
    if (uaBtn) uaBtn.onclick = triggerUpdateAction;
    if (asCard) {
      app.querySelectorAll('[data-act="assist-cutin"]').forEach((b) => { b.onclick = () => showStreakCutin(0, asCard); });
      const av = app.querySelector('[data-act="assist-voice"]');
      if (av) av.onclick = () => fb().playVoice(asCard.id, { force: true, toggle: true });
      const ap = app.querySelector('[data-act="assist-pick"]');
      if (ap) ap.onclick = () => openAssistantPicker("all");
      const cl = app.querySelector('[data-act="card-lookup"]');
      if (cl) cl.onclick = () => renderCardLookup(false);
    }
    if (IS_WEB) {
      const wdlBtn = app.querySelector('[data-act="webdl"]');
      if (wdlBtn) wdlBtn.onclick = openWebDownloadModal;
      const iosBtn = app.querySelector('[data-act="ios-install"]');
      if (iosBtn) iosBtn.onclick = openIosInstallModal;
    }
    const maxBtn = app.querySelector("[data-next-maxim]");
    if (maxBtn) {
      maxBtn.onclick = () => {
        maximIdx = (maximIdx + 1) % DAILY_MAXIMS.length;
        const m = DAILY_MAXIMS[maximIdx];
        const body = maxBtn.querySelector(".maxim-body");
        if (body) body.innerHTML = `“${esc(m.text)}”<small>—— ${esc(m.from)}</small>`;
        maxBtn.classList.remove("flipping");
        void maxBtn.offsetWidth;
        maxBtn.classList.add("flipping");
        fb().cue("page");
      };
    }
    window.scrollTo(0, 0);
  }

  // ---------- v5.1.0 专属可佩戴称号系统 ----------
  function getTitleList() {
    const gc = (store.gacha && store.gacha.cards) || {};
    const maxStarCount = CARDS.filter((c) => cardStars(gc[c.id] || 0) >= 5).length;
    const hasMax = (id) => cardStars(gc[id] || 0) >= 5;
    const hasEraMax = (eraId) => CARDS.some((c) => c.era === eraId && cardStars(gc[c.id] || 0) >= 5);
    const claimedBonds = (store.gacha && store.gacha.claimedBonds) || [];
    const streak = (store.daily && store.daily.streak) || 0;
    const femOwned = CARDS.filter((c) => c.female && (gc[c.id] || 0) > 0).length;
    const allFullStars = CARDS.length > 0 && maxStarCount >= CARDS.length;
    return [
      { id: "t_rookie", name: "法海初探", cond: "默认解锁 · 开启法制史研习之路", unlocked: true },
      { id: "t_qin", name: "大秦法吏", cond: "秦汉名家任意 1 位升至 5★ 满星，或商鞅/韩非满星", unlocked: hasEraMax("qinhan") || hasMax("C01") || hasMax("C02") },
      { id: "t_tang", name: "贞观律宗", cond: "隋唐名家任意 1 位升至 5★ 满星，或隋唐卷满三星", unlocked: hasEraMax("suitang") || (store.stars.suitang || 0) >= 3 },
      { id: "t_song", name: "大宋提刑官", cond: "宋元名家任意 1 位升至 5★ 满星，或宋慈/包拯满星", unlocked: hasEraMax("songyuan") || hasMax("C23") || hasMax("C20") },
      { id: "t_mingqing", name: "秋审名宦", cond: "明清名家任意 1 位升至 5★ 满星，或明清卷满三星", unlocked: hasEraMax("mingqing") || (store.stars.mingqing || 0) >= 3 },
      { id: "t_jindai", name: "民国法政先锋", cond: "近代名家任意 1 位升至 5★ 满星，或沈家本/宋教仁满星", unlocked: hasEraMax("jindai") || hasMax("C31") || hasMax("C35") },
      { id: "t_weijin", name: "律学清谈客", cond: "魏晋南北朝名家任意 1 位升至 5★ 满星", unlocked: hasEraMax("weijin") },
      { id: "t_xianqin", name: "礼法宗师", cond: "先秦名家任意 1 位升至 5★ 满星", unlocked: hasEraMax("xianqin") },
      { id: "t_bond", name: "群贤毕至", cond: "激活并领取任意 3 组法史群英羁绊", unlocked: claimedBonds.length >= 3 },
      { id: "t_female", name: "巾帼法韵", cond: "收录至少 15 位历史女性人物", unlocked: femOwned >= 15 },
      { id: "t_streak", name: "日知录学者", cond: "连续打卡达到 7 天或累计答题满 200 题", unlocked: streak >= 7 || store.totalAnswered >= 200 },
      { id: "t_sub", name: "主观题宗匠", cond: "法硕·法考主观题已掌握达到 20 道", unlocked: (store.subMastered || []).length >= 20 },
      { id: "t_star5", name: "五星揽月", cond: "任意 5 位历史名家升至 5★ 满星", unlocked: maxStarCount >= 5 },
      { id: "t_grand", name: "法鉴千年·大成", cond: "全图鉴满星觉醒或通关全部七朝并满 21 星", unlocked: allFullStars || Object.values(store.stars).reduce((s, n) => s + n, 0) >= ERAS.length * 3 },
    ];
  }

  function getEquippedTitle() {
    const listT = getTitleList();
    const cur = listT.find((t) => t.id === equippedTitleId && t.unlocked);
    if (cur) return cur;
    return listT.slice().reverse().find((t) => t.unlocked) || listT[0];
  }

  function openTitlePicker() {
    const listT = getTitleList();
    const cur = getEquippedTitle();
    const unlockedCnt = listT.filter((t) => t.unlocked).length;
    const mask = showModal({
      title: `专属印鉴称号 (${unlockedCnt}/${listT.length})`,
      bodyHtml: `
        <p style="font-size:12.5px;color:var(--soft);margin:0 0 10px">升至满星、集齐羁绊或达成学情里程碑即可解锁专属称号，佩戴后展示于首页、学情雷达与分享海报。</p>
        <div class="title-grid">
          ${listT.map((t) => {
            const on = cur && cur.id === t.id;
            return `<button type="button" class="title-card ${on ? "on" : ""} ${t.unlocked ? "" : "locked"}" data-pick-title="${t.id}" ${t.unlocked ? "" : "disabled"}>
              <span class="tc-name">${t.unlocked ? "✦ " : "🔒 "}${esc(t.name)}${on ? "（佩戴中）" : ""}</span>
              <span class="tc-cond">${esc(t.cond)}</span>
            </button>`;
          }).join("")}
        </div>`,
      actions: [{ label: "完成", secondary: true }],
    });
    mask.querySelectorAll("[data-pick-title]").forEach((btn) => {
      btn.onclick = () => {
        equippedTitleId = btn.dataset.pickTitle;
        try { localStorage.setItem(TITLE_KEY, equippedTitleId); } catch (_) {}
        fb().cue("badge");
        closeModal();
        if (app.querySelector(".hero")) renderHome();
        else if (app.querySelector(".radar-card")) renderAnalytics(true);
      };
    });
  }

  // ---------- v5.1.0 90天打卡日历热力图 ----------
  function renderHeatmapHtml() {
    const log = Object.assign({}, store.dailyLog || {});
    const d = ensureDaily();
    if (d && d.date && d.count > 0) log[d.date] = Math.max(log[d.date] || 0, d.count);
    const today = new Date();
    const days = [];
    let activeDays = 0, sum90 = 0;
    for (let i = 89; i >= 0; i--) {
      const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      const cnt = Number(log[key] || 0);
      if (cnt > 0) { activeDays++; sum90 += cnt; }
      const lv = cnt >= 40 ? 4 : cnt >= 20 ? 3 : cnt >= 8 ? 2 : cnt >= 1 ? 1 : 0;
      days.push({ key, cnt, lv });
    }
    return `
      <div class="hm-card">
        <div class="hm-head">
          <h4>近 90 天法史打卡热力图</h4>
          <span class="hm-meta" id="hm-tip">活跃 <b>${activeDays}</b> 天 · 累计 <b>${sum90}</b> 题 · 连打 <b>${d.streak || 0}</b> 天</span>
        </div>
        <div class="hm-grid">
          ${days.map((item) => `<span class="hm-cell ${item.lv ? "lv" + item.lv : ""}" data-hm-date="${item.key}" data-hm-cnt="${item.cnt}" title="${item.key}：做题 ${item.cnt} 道"></span>`).join("")}
        </div>
        <div class="hm-legend">
          <span>少</span>
          <i class="hm-cell"></i><i class="hm-cell lv1"></i><i class="hm-cell lv2"></i><i class="hm-cell lv3"></i><i class="hm-cell lv4"></i>
          <span>多（点击方格查看当日题量）</span>
        </div>
      </div>`;
  }

  // ---------- v5.1.0 一键导出 Markdown / 文本背诵讲义 ----------
  function buildStudyMarkdown(scope = "all", plainText = false) {
    const lines = [];
    const dt = todayStr();
    const h1 = (s) => plainText ? `【${s}】` : `# ${s}`;
    const h2 = (s) => plainText ? `\n=== ${s} ===` : `\n## ${s}`;
    const h3 = (s) => plainText ? `\n${s}` : `\n### ${s}`;
    lines.push(h1(`法鉴千年 · 个人背诵讲义（${dt}）`));
    lines.push(plainText ? `导出自：法鉴千年 ${APP_VERSION}（https://msrfzs.top）` : `> 导出自：法鉴千年 ${APP_VERSION} · [https://msrfzs.top](https://msrfzs.top)`);

    const appendObj = (title, idList) => {
      if (!idList.length) return;
      lines.push(h2(`${title}（共 ${idList.length} 题）`));
      idList.forEach((qid, idx) => {
        const pos = positions.get(qid);
        if (pos == null) return;
        const q = QUESTIONS[pos];
        lines.push(h3(`${idx + 1}. [${eraOf(q.era).name} · ${TYPE_NAME[q.type]}] ${q.q}`));
        if (q.material) lines.push(plainText ? `【材料】${q.material}` : `> **材料**：${q.material}`);
        if (q.options && q.options.length) {
          q.options.forEach((opt, oi) => lines.push(`${String.fromCharCode(65 + oi)}. ${opt}`));
        }
        lines.push(plainText ? `【答案】${answerText(q)}` : `- **答案**：${answerText(q)}`);
        lines.push(plainText ? `【解析】${q.explain}` : `- **解析**：${q.explain}`);
        if (q.source) lines.push(plainText ? `【出处】${q.source}` : `- **出处**：${q.source}`);
      });
    };

    const appendSub = (title, idList) => {
      if (!idList.length) return;
      lines.push(h2(`${title}（共 ${idList.length} 题）`));
      idList.forEach((sid, idx) => {
        const q = allSubjective.find((x) => x.id === sid);
        if (!q) return;
        lines.push(h3(`${idx + 1}. [${SUB_TYPE_LABEL[q.type] || q.type} · ${SUB_ERA_LABEL[q.era] || q.era}] ${q.title}`));
        if (q.material) lines.push(plainText ? `【史料】${q.material}` : `> ${q.material}`);
        if (q.officialAnswer) lines.push(plainText ? `【官方采分要点】\n${q.officialAnswer}` : `**官方采分要点**\n\n${q.officialAnswer}`);
        if (q.background) lines.push(plainText ? `【制度背景】\n${q.background}` : `**制度背景**\n\n${q.background}`);
        if (q.logicChain) lines.push(plainText ? `【答题逻辑串联】\n${q.logicChain}` : `**答题逻辑串联**\n\n${q.logicChain}`);
        if (q.academic) lines.push(plainText ? `【前沿学说】\n${q.academic}` : `**前沿学说**\n\n${q.academic}`);
      });
    };

    const wrongKeys = Object.keys(store.wrong || {});
    const favKeys = Array.from(bookmarks);
    const subFavKeys = list(store.subFav);

    if (scope === "wrong") appendObj("个人错题本", wrongKeys);
    else if (scope === "fav") appendObj("重点收藏客观题", favKeys);
    else if (scope === "sub") appendSub("重点收藏法硕·法考主观题", subFavKeys);
    else {
      appendObj("个人错题本", wrongKeys);
      appendObj("重点收藏客观题", favKeys);
      appendSub("重点收藏法硕·法考主观题", subFavKeys);
    }
    if (lines.length <= 2) lines.push("\n（当前所选范围内暂无题目，请先在错题本或主观题页收藏题目后再导出。）");
    return lines.join("\n");
  }

  function downloadTextFile(filename, text, mime = "text/markdown;charset=utf-8") {
    try {
      const blob = new Blob([text], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 600);
      return true;
    } catch (_) { return false; }
  }

  function openNotesExportModal(defaultScope = "all") {
    let scope = defaultScope;
    let plain = false;
    const renderPreview = () => buildStudyMarkdown(scope, plain);
    const mask = showModal({
      title: "导出背诵讲义（Markdown / 纯文本）",
      bodyHtml: `
        <p style="font-size:12.5px;color:var(--soft);margin:0 0 10px">一键排版为可直接导入 Notion / Obsidian / 思源笔记或打印背诵的讲义。</p>
        <div class="filter-bar" style="margin-bottom:8px">
          <button type="button" class="chip ${scope === "all" ? "on" : ""}" data-ex-scope="all">全部汇总</button>
          <button type="button" class="chip ${scope === "wrong" ? "on" : ""}" data-ex-scope="wrong">错题本 (${Object.keys(store.wrong).length})</button>
          <button type="button" class="chip ${scope === "fav" ? "on" : ""}" data-ex-scope="fav">收藏客观 (${bookmarks.size})</button>
          <button type="button" class="chip ${scope === "sub" ? "on" : ""}" data-ex-scope="sub">收藏主观 (${store.subFav.length})</button>
        </div>
        <div class="filter-bar" style="margin-bottom:8px">
          <button type="button" class="chip on" data-ex-fmt="md">Markdown (.md)</button>
          <button type="button" class="chip" data-ex-fmt="txt">纯文本 (.txt)</button>
        </div>
        <textarea id="notes-export-ta" readonly style="width:100%;height:220px;font-family:var(--mono,monospace);font-size:11.5px;line-height:1.55;padding:10px;border-radius:10px;border:1px solid var(--rule);background:var(--muted-bg);color:var(--ink);resize:vertical"></textarea>`,
      actions: [
        {
          label: "复制全文",
          keepOpen: true,
          onClick: () => {
            const ta = mask.querySelector("#notes-export-ta");
            const txt = ta ? ta.value : renderPreview();
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(txt).then(() => showRewardToast("讲义已复制", "可直接粘贴至 Notion / 微信 / 备忘录")).catch(() => { if (ta) { ta.select(); document.execCommand("copy"); showRewardToast("讲义已复制", ""); } });
            } else if (ta) { ta.select(); document.execCommand("copy"); showRewardToast("讲义已复制", ""); }
          },
        },
        {
          label: "下载文件",
          keepOpen: true,
          onClick: () => {
            const txt = renderPreview();
            const ext = plain ? "txt" : "md";
            downloadTextFile(`法鉴千年-背诵讲义-${todayStr()}.${ext}`, txt, plain ? "text/plain;charset=utf-8" : "text/markdown;charset=utf-8");
            showRewardToast("开始下载讲义", `法鉴千年-背诵讲义-${todayStr()}.${ext}`);
          },
        },
        { label: "关闭", secondary: true },
      ],
    });
    const ta = mask.querySelector("#notes-export-ta");
    const sync = () => { if (ta) ta.value = renderPreview(); };
    sync();
    mask.querySelectorAll("[data-ex-scope]").forEach((b) => {
      b.onclick = () => {
        scope = b.dataset.exScope;
        mask.querySelectorAll("[data-ex-scope]").forEach((x) => x.classList.toggle("on", x === b));
        sync();
      };
    });
    mask.querySelectorAll("[data-ex-fmt]").forEach((b) => {
      b.onclick = () => {
        plain = b.dataset.exFmt === "txt";
        mask.querySelectorAll("[data-ex-fmt]").forEach((x) => x.classList.toggle("on", x === b));
        sync();
      };
    });
  }

  // ---------- v5.1.0 前端 Canvas 竖版分享海报生成器 (720x1280 PNG) ----------
  function wrapCanvasText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
    const chars = Array.from(String(text || ""));
    let line = "", row = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + row * lineH);
        line = chars[i];
        row++;
        if (row >= maxLines - 1) break;
      } else { line = test; }
    }
    if (line && row < maxLines) ctx.fillText(line, x, y + row * lineH);
  }

  function renderPosterCanvas(opts = {}) {
    return new Promise((resolve) => {
      const W = 720, H = 1280;
      const cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d");
      const mode = opts.mode || "analytics";
      const card = opts.card || null;
      const titleObj = getEquippedTitle();
      const d = ensureDaily();
      const acc = store.totalAnswered ? Math.round((store.totalCorrect / store.totalAnswered) * 100) : 0;

      // 背景宣纸暗纹渐变
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (mode === "card" && card && card.rarity === "UR") {
        bg.addColorStop(0, "#1c120d"); bg.addColorStop(0.55, "#2b1912"); bg.addColorStop(1, "#120c09");
      } else {
        bg.addColorStop(0, "#191c24"); bg.addColorStop(0.55, "#22201d"); bg.addColorStop(1, "#141311");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 金色双线框
      ctx.strokeStyle = "rgba(218, 178, 108, 0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = "rgba(218, 178, 108, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(40, 40, W - 80, H - 80);

      // 顶部标题与称号印章
      ctx.fillStyle = "#e6c486";
      ctx.font = "700 44px serif";
      ctx.textAlign = "center";
      ctx.fillText("法 鉴 千 年", W / 2, 114);
      ctx.fillStyle = "rgba(244, 236, 222, 0.72)";
      ctx.font = "500 20px sans-serif";
      ctx.fillText(`中国法制史研习战报 · ${todayStr()}`, W / 2, 152);

      // 专属称号印章条
      if (titleObj) {
        const pillText = `印 · ${titleObj.name}`;
        ctx.font = "700 24px serif";
        const tw = ctx.measureText(pillText).width + 52;
        ctx.fillStyle = "#a3271a";
        ctx.beginPath();
        ctx.roundRect((W - tw) / 2, 174, tw, 44, 22);
        ctx.fill();
        ctx.strokeStyle = "#f2c66d";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#fff5e4";
        ctx.fillText(pillText, W / 2, 204);
      }

      const finishFooter = () => {
        // 底部网址与水印
        ctx.strokeStyle = "rgba(218, 178, 108, 0.28)";
        ctx.beginPath(); ctx.moveTo(80, 1135); ctx.lineTo(W - 80, 1135); ctx.stroke();
        ctx.fillStyle = "#e6c486";
        ctx.font = "700 26px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("msrfzs.top", W / 2, 1182);
        ctx.fillStyle = "rgba(244, 236, 222, 0.65)";
        ctx.font = "500 18px sans-serif";
        ctx.fillText("法硕 / 法考中国法制史沉浸式刷题与群英典藏", W / 2, 1216);
        resolve(cv);
      };

      if (mode === "card" && card) {
        const cnt = (store.gacha && store.gacha.cards && store.gacha.cards[card.id]) || 1;
        const st = Math.max(1, cardStars(cnt));
        const drawCardMeta = () => {
          ctx.textAlign = "center";
          ctx.fillStyle = card.rarity === "UR" ? "#f5c96b" : "#e3a6f0";
          ctx.font = "700 24px sans-serif";
          ctx.fillText(`${card.rarity} · ${eraOf(card.era).name} · ${starText(st, 5)}`, W / 2, 872);
          ctx.fillStyle = "#fff6e8";
          ctx.font = "700 46px serif";
          ctx.fillText(card.name, W / 2, 932);
          ctx.fillStyle = "#d9c7ad";
          ctx.font = "500 22px serif";
          ctx.fillText(card.epithet || "", W / 2, 970);
          ctx.fillStyle = "rgba(255, 245, 228, 0.88)";
          ctx.font = "italic 22px serif";
          wrapCanvasText(ctx, `“${card.quote || ""}”`, W / 2, 1020, 560, 34, 3);
          finishFooter();
        };
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const boxX = 140, boxY = 250, boxW = 440, boxH = 570;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 24);
          ctx.clip();
          const scale = Math.max(boxW / img.width, boxH / img.height);
          const dw = img.width * scale, dh = img.height * scale;
          ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
          ctx.restore();
          ctx.strokeStyle = card.rarity === "UR" ? "#f5c96b" : "#d8a8e8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 24);
          ctx.stroke();
          drawCardMeta();
        };
        img.onerror = () => { drawCardMeta(); };
        img.src = cardPortraitSrc(card.id);
        return;
      }

      // 学情雷达图海报模式
      const eraMetrics = ERAS.map((e) => {
        const qs = QUESTIONS.filter((q) => q.era === e.id);
        const done = qs.filter((q) => learned.has(q.id)).length;
        const es = store.eraStats[e.id] || { a: 0, c: 0 };
        const eAcc = es.a > 0 ? Math.round((es.c / es.a) * 100) : Math.round((done / Math.max(1, qs.length)) * 100);
        const cov = Math.round((done / Math.max(1, qs.length)) * 100);
        return { name: e.name, score: es.a > 0 ? Math.round(eAcc * 0.65 + cov * 0.35) : cov };
      });
      const cx = W / 2, cy = 490, R = 188;
      const pt = (i, r) => {
        const a = -Math.PI / 2 + (Math.PI * 2 * i) / eraMetrics.length;
        return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r];
      };
      [0.25, 0.5, 0.75, 1].forEach((r) => {
        ctx.beginPath();
        eraMetrics.forEach((_, i) => { const [x, y] = pt(i, r); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.closePath();
        ctx.strokeStyle = "rgba(230, 196, 134, 0.24)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
      eraMetrics.forEach((m, i) => {
        const [x, y] = pt(i, 1);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
        const [lx, ly] = pt(i, 1.24);
        ctx.fillStyle = "#f4ecde";
        ctx.font = "700 22px serif";
        ctx.textAlign = "center";
        ctx.fillText(m.name, lx, ly + 8);
      });
      ctx.beginPath();
      eraMetrics.forEach((m, i) => {
        const [x, y] = pt(i, Math.max(0.14, m.score / 100));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = "rgba(194, 59, 38, 0.36)";
      ctx.fill();
      ctx.strokeStyle = "#e85d44";
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // 核心战绩四格卡片
      const boxes = [
        ["累计作答", `${store.totalAnswered} 题`],
        ["综合正确率", `${acc}%`],
        ["群英收录", `${ownedCardCount()}/${CARDS.length}`],
        ["连续打卡", `${d.streak || 0} 天`],
      ];
      boxes.forEach(([k, v], idx) => {
        const col = idx % 2, row = Math.floor(idx / 2);
        const bx = 76 + col * 294, by = 770 + row * 124;
        ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
        ctx.beginPath(); ctx.roundRect(bx, by, 274, 102, 16); ctx.fill();
        ctx.strokeStyle = "rgba(218, 178, 108, 0.25)";
        ctx.lineWidth = 1.2; ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#f3ca7c";
        ctx.font = "700 34px sans-serif";
        ctx.fillText(v, bx + 137, by + 50);
        ctx.fillStyle = "rgba(244, 236, 222, 0.72)";
        ctx.font = "500 18px sans-serif";
        ctx.fillText(k, bx + 137, by + 82);
      });

      if (opts.headline) {
        ctx.fillStyle = "#f4ecde";
        ctx.font = "700 22px serif";
        ctx.textAlign = "center";
        ctx.fillText(opts.headline, W / 2, 1068);
      }
      finishFooter();
    });
  }

  function openSharePosterModal(opts = {}) {
    const mask = showModal({
      title: opts.mode === "card" ? "生成名家炫耀海报" : "生成法史学情战报海报",
      bodyHtml: `<div class="poster-wrap"><p style="font-size:12.5px;color:var(--soft);margin:0">正在绘制 720×1280 高清竖版海报…</p><img id="poster-img" class="poster-preview" alt="法鉴千年分享海报" style="display:none" /></div>`,
      actions: [
        { label: "保存高清 PNG", keepOpen: true, onClick: () => {} },
        { label: "关闭", secondary: true },
      ],
    });
    renderPosterCanvas(opts).then((cv) => {
      const dataUrl = cv.toDataURL("image/png");
      const imgEl = mask.querySelector("#poster-img");
      const pEl = mask.querySelector(".poster-wrap p");
      if (imgEl) { imgEl.src = dataUrl; imgEl.style.display = "block"; }
      if (pEl) pEl.textContent = "高清海报已就绪：点击下方保存，或长按图片直接存至相册发朋友圈 / 打卡群";
      const dlBtn = mask.querySelector(".modal-actions .btn");
      if (dlBtn) {
        dlBtn.onclick = () => {
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = `法鉴千年-分享海报-${todayStr()}.png`;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => a.remove(), 300);
          showRewardToast("海报已导出", "可直接分享至朋友圈或考研打卡群");
        };
      }
    });
  }

  // ---------- 学情雷达图与一键补弱诊断 ----------
  function renderAnalytics(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();

    const eraMetrics = ERAS.map((e) => {
      const qs = QUESTIONS.filter((q) => q.era === e.id);
      const total = qs.length;
      const done = qs.filter((q) => learned.has(q.id)).length;
      const es = store.eraStats[e.id] || { a: 0, c: 0 };
      const acc = es.a > 0 ? Math.round((es.c / es.a) * 100) : Math.round((done / Math.max(1, total)) * 100);
      const cov = Math.round((done / Math.max(1, total)) * 100);
      const score = es.a > 0 ? Math.round(acc * 0.65 + cov * 0.35) : cov;
      return { id: e.id, name: e.name, seal: e.seal, total, done, answered: es.a, acc, cov, score };
    });

    const sortedWeak = eraMetrics.slice().sort((a, b) => a.score - b.score);
    const weakTwo = sortedWeak.slice(0, 2);

    // 7 轴 SVG 雷达图
    const cx = 140, cy = 132, R = 88;
    const pt = (idx, ratio) => {
      const ang = -Math.PI / 2 + (Math.PI * 2 * idx) / eraMetrics.length;
      return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
    };
    const rings = [0.25, 0.5, 0.75, 1].map((r) =>
      `<polygon points="${eraMetrics.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-width="1"/>`
    ).join("");
    const axes = eraMetrics.map((_, i) => {
      const [x, y] = pt(i, 1);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/>`;
    }).join("");
    const dataPoly = eraMetrics.map((m, i) => pt(i, Math.max(0.12, m.score / 100)).map((v) => v.toFixed(1)).join(",")).join(" ");
    const dots = eraMetrics.map((m, i) => {
      const [x, y] = pt(i, Math.max(0.12, m.score / 100));
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="#c23b26" stroke="#fff7eb" stroke-width="1.5"/>`;
    }).join("");
    const labels = eraMetrics.map((m, i) => {
      const [x, y] = pt(i, 1.24);
      return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor">${esc(m.name)}</text>`;
    }).join("");

    const typeRows = ["single", "multi", "judge", "material"].map((t) => {
      const qs = QUESTIONS.filter((q) => q.type === t);
      const done = qs.filter((q) => learned.has(q.id)).length;
      const ts = store.typeStats[t] || { a: 0, c: 0 };
      const pct = ts.a > 0 ? Math.round((ts.c / ts.a) * 100) : Math.round((done / Math.max(1, qs.length)) * 100);
      return { key: t, name: TYPE_NAME[t], total: qs.length, done, answered: ts.a, pct };
    });

    const dueCnt = srsDueIds().length;
    app.innerHTML = topbar("学情雷达") + `
      <section class="folio comm-page">
        <div class="comm-page-head">
          <div>
            <h3>七朝代学情雷达 · 智能补弱</h3>
            <p>综合各朝代题库掌握度与实战正确率，直观呈现法制史知识盲区。</p>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <button type="button" class="title-seal-pill" data-open-titles="1"><i>印</i>${esc(getEquippedTitle() ? getEquippedTitle().name : "挑选称号")} ▾</button>
              <button type="button" class="btn secondary" style="padding:5px 12px;font-size:12px" data-open-poster="1">🖼 生成战报海报</button>
            </div>
          </div>
          <button class="btn secondary" data-go-flash="1">法史闪卡背诵 →</button>
        </div>

        <div class="radar-card">
          <svg class="radar-svg" viewBox="0 0 280 264" aria-label="七大朝代能力雷达图">
            ${rings}${axes}
            <polygon points="${dataPoly}" fill="rgba(194,59,38,.24)" stroke="#c23b26" stroke-width="2.2"/>
            ${dots}${labels}
          </svg>
          <div class="radar-legend">
            ${eraMetrics.map((m) => `
              <div class="rl-row">
                <span class="rl-name">${esc(m.name)}</span>
                <div class="rl-bar"><i style="width:${m.score}%"></i></div>
                <span class="rl-val">${m.score}分 <small>(${m.done}/${m.total})</small></span>
              </div>`).join("")}
          </div>
        </div>

        <div class="weak-cta">
          <div>
            <b>薄弱朝代诊断：<em>${esc(weakTwo.map((w) => w.name).join(" · "))}</em></b>
            <small>系统将优先抽取这两个朝代的未掌握与易错真题，组成 20 题专项补弱卷。</small>
          </div>
          <button class="btn" data-weak-go="1">一键生成补弱卷 →</button>
        </div>

        <div class="type-stats-box">
          <h4>四类题型掌握度</h4>
          ${typeRows.map((tr) => `
            <div class="rl-row">
              <span class="rl-name">${esc(tr.name)}</span>
              <div class="rl-bar"><i style="width:${tr.pct}%"></i></div>
              <span class="rl-val">${tr.pct}% <small>${tr.answered ? `已练 ${tr.answered} 题` : `覆盖 ${tr.done}/${tr.total}`}</small></span>
            </div>`).join("")}
        </div>

        ${renderHeatmapHtml()}

        <div class="srs-mini-summary">
          <span>遗忘曲线今日待复习：<b>${dueCnt}</b> 题</span>
          <span>累计已巩固移出：<b>${store.srsMastered || 0}</b> 题</span>
          <span>法史闪卡已熟记：<b>${store.flashMastered.length}</b> 张</span>
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelector("[data-go-flash]").onclick = () => renderFlashcards();
    const tBtn = app.querySelector("[data-open-titles]");
    if (tBtn) tBtn.onclick = openTitlePicker;
    const poBtn = app.querySelector("[data-open-poster]");
    if (poBtn) poBtn.onclick = () => openSharePosterModal({ mode: "analytics" });
    app.querySelectorAll(".hm-cell[data-hm-date]").forEach((cell) => {
      cell.onclick = () => {
        const tip = app.querySelector("#hm-tip");
        if (tip) tip.innerHTML = `${esc(cell.dataset.hmDate)}：做题 <b>${esc(cell.dataset.hmCnt)}</b> 道`;
      };
    });
    app.querySelector("[data-weak-go]").onclick = () => {
      const targetIds = new Set(weakTwo.map((w) => w.id));
      const pool = [];
      QUESTIONS.forEach((q, idx) => { if (targetIds.has(q.era)) pool.push(idx); });
      const wrongFirst = pool.filter((i) => store.wrong[QUESTIONS[i].id]);
      const unseen = pool.filter((i) => !store.wrong[QUESTIONS[i].id] && !learned.has(QUESTIONS[i].id));
      const rest = pool.filter((i) => !store.wrong[QUESTIONS[i].id] && learned.has(QUESTIONS[i].id));
      const queue = [...shuffle(wrongFirst), ...shuffle(unseen), ...shuffle(rest)].slice(0, Math.min(20, pool.length));
      if (queue.length) startGame({ mode: "practice", practiceType: "free", queue });
    };
    window.scrollTo(0, 0);
  }

  // ---------- 法史闪卡快速背诵模式 ----------
  const fcState = { era: "all", cat: "all", onlyUnmastered: false, idx: 0, flipped: false };
  function buildFlashcards() {
    const out = [];
    (typeof LORE_ERAS !== "undefined" ? LORE_ERAS : []).forEach((er) => {
      er.legislations.forEach((l, i) => {
        out.push({ id: `fc_${er.eraId}_leg_${i}`, era: er.eraId, eraName: er.name, cat: "法典", front: l.name, sub: `${er.name} · ${l.time}`, highlight: l.highlight, back: l.summary });
      });
      er.crimesAndPenalties.forEach((c, i) => {
        out.push({ id: `fc_${er.eraId}_cp_${i}`, era: er.eraId, eraName: er.name, cat: "罪刑", front: c.term, sub: `${er.name} · ${c.type}`, highlight: `${c.type}核心考点`, back: c.detail });
      });
      er.allusions.forEach((a, i) => {
        out.push({ id: `fc_${er.eraId}_all_${i}`, era: er.eraId, eraName: er.name, cat: "典故", front: a.title, sub: `${a.figure} · ${a.source}`, highlight: a.takeaway, back: a.story });
      });
    });
    (typeof LORE_EVOLUTIONS !== "undefined" ? LORE_EVOLUTIONS : []).forEach((ev) => {
      out.push({ id: `fc_${ev.id}`, era: "evo", eraName: "专题演变", cat: "演变", front: ev.title, sub: ev.subtitle, highlight: "横向演进主线", back: ev.steps.map((s) => `【${s.stage}】${s.desc}`).join("\n") });
    });
    return out;
  }
  function renderFlashcards(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const allFc = buildFlashcards();
    const masteredSet = new Set(store.flashMastered);
    const listFc = allFc.filter((c) => {
      if (fcState.era !== "all" && c.era !== fcState.era) return false;
      if (fcState.cat !== "all" && c.cat !== fcState.cat) return false;
      if (fcState.onlyUnmastered && masteredSet.has(c.id)) return false;
      return true;
    });
    if (fcState.idx >= listFc.length) fcState.idx = 0;
    const cur = listFc[fcState.idx];
    const isMastered = cur && masteredSet.has(cur.id);

    app.innerHTML = topbar("法史闪卡") + `
      <section class="folio comm-page">
        <div class="comm-page-head">
          <div>
            <h3>法史闪卡 · 碎片化快背</h3>
            <p>已熟记 <b>${masteredSet.size} / ${allFc.length}</b> 张高频考点卡 · 点击卡片 3D 翻面核对要义。</p>
          </div>
          <button class="btn secondary" data-fc-lore="1">返回典览</button>
        </div>

        <div class="filter-bar">
          <button type="button" class="chip ${fcState.era === "all" ? "on" : ""}" data-fcera="all">全朝代</button>
          ${ERAS.map((e) => `<button type="button" class="chip ${fcState.era === e.id ? "on" : ""}" data-fcera="${e.id}">${esc(e.name)}</button>`).join("")}
          <button type="button" class="chip ${fcState.era === "evo" ? "on" : ""}" data-fcera="evo">专题演变</button>
        </div>
        <div class="filter-bar">
          ${[["all", "全部分类"], ["法典", "重要法典"], ["罪刑", "罪名与刑罚"], ["典故", "法史典故"], ["演变", "横向演变"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${fcState.cat === k ? "on" : ""}" data-fccat="${k}">${lbl}</button>`).join("")}
          <button type="button" class="chip ${fcState.onlyUnmastered ? "on" : ""}" data-fcunm="1">${fcState.onlyUnmastered ? "✓ 仅看未熟记" : "仅看未熟记"}</button>
        </div>

        ${cur ? `
          <div class="fc-counter">第 <b>${fcState.idx + 1}</b> / ${listFc.length} 张 ${isMastered ? '<span class="fc-done-pill">✓ 已熟记</span>' : ""}</div>
          <div class="fc-stage">
            <div class="fc-card ${fcState.flipped ? "flipped" : ""}" data-fc-flip="1">
              <div class="fc-face fc-front">
                <div class="fc-top"><span class="ann-ver">${esc(cur.cat)}</span><span>${esc(cur.eraName)}</span></div>
                <div class="fc-title">${esc(cur.front)}</div>
                <div class="fc-sub">${esc(cur.sub)}</div>
                <div class="fc-hint">轻触卡片翻面查看核心考点 ↻</div>
              </div>
              <div class="fc-face fc-back">
                <div class="fc-top"><span class="ann-ver">${esc(cur.cat)}</span><span>${esc(cur.eraName)}</span></div>
                <div class="fc-hl">${esc(cur.highlight)}</div>
                <div class="fc-body">${esc(cur.back).replace(/\n/g, "<br/>")}</div>
              </div>
            </div>
          </div>
          <div class="fc-actions">
            <button type="button" class="btn secondary" data-fc-prev="1">← 上一张</button>
            <button type="button" class="btn ${isMastered ? "secondary" : ""}" data-fc-master="1">${isMastered ? "取消熟记" : "记住啦 ✓"}</button>
            <button type="button" class="btn secondary" data-fc-next="1">下一张 →</button>
          </div>
        ` : `<p class="notice">当前筛选下已无未熟记卡片，太强了！可关闭「仅看未熟记」或切换朝代继续复习。</p>`}
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelector("[data-fc-lore]").onclick = () => renderLore();
    app.querySelectorAll("[data-fcera]").forEach((b) => { b.onclick = () => { fcState.era = b.dataset.fcera; fcState.idx = 0; fcState.flipped = false; renderFlashcards(true); }; });
    app.querySelectorAll("[data-fccat]").forEach((b) => { b.onclick = () => { fcState.cat = b.dataset.fccat; fcState.idx = 0; fcState.flipped = false; renderFlashcards(true); }; });
    app.querySelector("[data-fcunm]").onclick = () => { fcState.onlyUnmastered = !fcState.onlyUnmastered; fcState.idx = 0; fcState.flipped = false; renderFlashcards(true); };
    const flipEl = app.querySelector("[data-fc-flip]");
    if (flipEl) flipEl.onclick = () => { fcState.flipped = !fcState.flipped; fb().cue("card_flip"); renderFlashcards(true); };
    const prevBtn = app.querySelector("[data-fc-prev]");
    if (prevBtn) prevBtn.onclick = () => { fcState.idx = (fcState.idx - 1 + listFc.length) % listFc.length; fcState.flipped = false; renderFlashcards(true); };
    const nextBtn = app.querySelector("[data-fc-next]");
    if (nextBtn) nextBtn.onclick = () => { fcState.idx = (fcState.idx + 1) % listFc.length; fcState.flipped = false; renderFlashcards(true); };
    const masterBtn = app.querySelector("[data-fc-master]");
    if (masterBtn && cur) {
      masterBtn.onclick = () => {
        if (masteredSet.has(cur.id)) {
          store.flashMastered = store.flashMastered.filter((x) => x !== cur.id);
        } else {
          store.flashMastered.push(cur.id);
          fb().cue("correct");
          fcState.idx = (fcState.idx + 1) % Math.max(1, listFc.length);
        }
        fcState.flipped = false;
        save();
        renderFlashcards(true);
      };
    }
    window.scrollTo(0, 0);
  }

  // ---------- 自由模式（任选朝代题库、题型与题量） ----------
  const freeConf = {
    eras: new Set(ERAS.map((e) => e.id)),
    type: "all",
    order: "random",
    count: 20,
  };
  function freeMatchedIds() {
    const ids = [];
    QUESTIONS.forEach((q, idx) => {
      if (!freeConf.eras.has(q.era)) return;
      if (freeConf.type !== "all" && q.type !== freeConf.type) return;
      ids.push(idx);
    });
    return ids;
  }
  function startFreeQuizForEra(eraId) {
    freeConf.eras = new Set([eraId]);
    freeConf.type = "all";
    freeConf.order = "unseen";
    freeConf.count = 20;
    const pool = freeMatchedIds();
    const unseen = pool.filter((i) => !learned.has(QUESTIONS[i].id));
    const seen = pool.filter((i) => learned.has(QUESTIONS[i].id));
    const ordered = [...shuffle(unseen), ...shuffle(seen)].slice(0, Math.min(20, pool.length));
    if (ordered.length) startGame({ mode: "practice", practiceType: "free", queue: ordered });
  }
  function renderFreeMode(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const matched = freeMatchedIds();
    const eraCounts = {};
    ERAS.forEach((e) => { eraCounts[e.id] = 0; });
    QUESTIONS.forEach((q) => { if (eraCounts[q.era] != null) eraCounts[q.era]++; });
    const actualCount = freeConf.count === 0 ? matched.length : Math.min(freeConf.count, matched.length);

    app.innerHTML = topbar("自由模式") + `
      <section class="folio free-panel">
        <div class="free-head">
          <h3>自由组合题库</h3>
          <p>任意勾选一个或多个朝代题库，自由搭配题型、出题顺序与题量，随时开启专项演练。</p>
        </div>

        <div class="free-block">
          <div class="free-label-row">
            <strong>1. 选择朝代题库（已选 ${freeConf.eras.size} / ${ERAS.length}）</strong>
            <div class="free-mini-acts">
              <button type="button" data-free-all="1">全选</button>
              <button type="button" data-free-inv="1">反选</button>
            </div>
          </div>
          <div class="era-pick-grid">
            ${ERAS.map((e) => {
              const on = freeConf.eras.has(e.id);
              return `<button type="button" class="era-pick-btn ${on ? "on" : ""}" data-fera="${e.id}">
                <i>${esc(e.seal)}</i>
                <span><b>${esc(e.name)}</b><small>${eraCounts[e.id]} 题</small></span>
              </button>`;
            }).join("")}
          </div>
        </div>

        <div class="free-block">
          <div class="free-label-row"><strong>2. 题型筛选</strong></div>
          <div class="filter-bar">
            ${[["all", "全部题型"], ["single", "单选题"], ["multi", "多选题"], ["judge", "判断题"], ["material", "材料题"]].map(([k, lbl]) =>
              `<button type="button" class="chip ${freeConf.type === k ? "on" : ""}" data-ftype="${k}">${lbl}</button>`).join("")}
          </div>
        </div>

        <div class="free-block">
          <div class="free-label-row"><strong>3. 出题顺序与题量</strong></div>
          <div class="filter-bar" style="margin-bottom:10px">
            ${[["random", "随机打乱"], ["unseen", "未做新题优先"], ["seq", "按题库顺序"]].map(([k, lbl]) =>
              `<button type="button" class="chip ${freeConf.order === k ? "on" : ""}" data-forder="${k}">${lbl}</button>`).join("")}
          </div>
          <div class="filter-bar">
            ${[[10, "10 题"], [20, "20 题"], [30, "30 题"], [50, "50 题"], [0, "全部题目"]].map(([n, lbl]) =>
              `<button type="button" class="chip ${freeConf.count === n ? "on" : ""}" data-fcount="${n}">${lbl}</button>`).join("")}
          </div>
        </div>

        <div class="free-summary">
          <div>
            <b>当前匹配 <em>${matched.length}</em> 道题目</b>
            <small>${matched.length ? `本次将抽取 ${actualCount} 题 · 答对每 5 题同样获赠群英卡包` : "请至少选择一个朝代或调整题型筛选"}</small>
          </div>
          <button class="btn" data-start-free="1" ${matched.length === 0 ? "disabled" : ""}>开始自由练习 →</button>
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    app.querySelectorAll("[data-fera]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.fera;
        if (freeConf.eras.has(id)) freeConf.eras.delete(id);
        else freeConf.eras.add(id);
        fb().cue("select");
        renderFreeMode(true);
      };
    });
    app.querySelector("[data-free-all]").onclick = () => {
      freeConf.eras = new Set(ERAS.map((e) => e.id));
      renderFreeMode(true);
    };
    app.querySelector("[data-free-inv]").onclick = () => {
      const next = new Set();
      ERAS.forEach((e) => { if (!freeConf.eras.has(e.id)) next.add(e.id); });
      freeConf.eras = next;
      renderFreeMode(true);
    };
    app.querySelectorAll("[data-ftype]").forEach((b) => { b.onclick = () => { freeConf.type = b.dataset.ftype; renderFreeMode(true); }; });
    app.querySelectorAll("[data-forder]").forEach((b) => { b.onclick = () => { freeConf.order = b.dataset.forder; renderFreeMode(true); }; });
    app.querySelectorAll("[data-fcount]").forEach((b) => { b.onclick = () => { freeConf.count = Number(b.dataset.fcount); renderFreeMode(true); }; });
    const startBtn = app.querySelector("[data-start-free]");
    if (startBtn) {
      startBtn.onclick = () => {
        const pool = freeMatchedIds();
        if (!pool.length) return;
        let ordered;
        if (freeConf.order === "seq") {
          ordered = pool.slice();
        } else if (freeConf.order === "unseen") {
          const unseen = pool.filter((i) => !learned.has(QUESTIONS[i].id));
          const seen = pool.filter((i) => learned.has(QUESTIONS[i].id));
          ordered = [...shuffle(unseen), ...shuffle(seen)];
        } else {
          ordered = shuffle(pool);
        }
        const queue = freeConf.count === 0 ? ordered : ordered.slice(0, Math.min(freeConf.count, ordered.length));
        startGame({ mode: "practice", practiceType: "free", queue });
      };
    }
    window.scrollTo(0, 0);
  }

  // ---------- 书院邮箱系统 ----------
  let openMailId = null;
  function renderMailbox(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const unclaimed = unclaimedMailCount();
    if (!openMailId && allMails.length) openMailId = allMails[0].id;
    app.innerHTML = topbar("书院邮箱") + `
      <section class="folio comm-page">
        <div class="comm-page-head">
          <div>
            <h3>书院驿站 · 飞鸽传书</h3>
            <p>版本更新贺礼、研学指南与活动赠礼将自动投递至此，随时可一键领取。</p>
          </div>
          ${unclaimed > 0 ? `<button class="btn" data-claim-all="1">一键领取全部 (${unclaimed})</button>` : `<span class="comm-done-tag">全部礼赠已领</span>`}
        </div>
        <div class="mail-list">
          ${allMails.map((m) => {
            const isRead = store.mail.read.includes(m.id);
            const hasRew = hasMailReward(m);
            const isClaimed = store.mail.claimed.includes(m.id);
            const expanded = openMailId === m.id;
            const rewChips = [];
            if (m.rewards && m.rewards.packs > 0) rewChips.push(`群英卡包 ×${m.rewards.packs}`);
            if (m.rewards && m.rewards.dust > 0) rewChips.push(`法典星尘 ×${m.rewards.dust}`);
            return `
              <article class="mail-card ${expanded ? "open" : ""} ${!isRead || (hasRew && !isClaimed) ? "unread" : ""}">
                <button type="button" class="mail-head" data-mail-toggle="${m.id}">
                  <div class="mail-title-row">
                    ${(!isRead || (hasRew && !isClaimed)) ? '<i class="red-dot"></i>' : ""}
                    <span class="ann-ver">${esc(m.version)}</span>
                    <strong>${esc(m.title)}</strong>
                  </div>
                  <div class="mail-meta">
                    <span>${esc(m.sender)} · ${esc(m.date)}</span>
                    ${hasRew ? `<span class="mail-rew-state ${isClaimed ? "claimed" : ""}">${isClaimed ? "已领取" : "待领礼赠"}</span>` : ""}
                  </div>
                </button>
                ${expanded ? `
                  <div class="mail-body">
                    <p>${esc(m.body).replace(/\n/g, "<br/>")}</p>
                    ${hasRew ? `
                      <div class="mail-rew-bar">
                        <div class="mail-rew-chips">${rewChips.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
                        ${isClaimed
                          ? `<button class="btn secondary" disabled>已领取</button>`
                          : `<button class="btn" data-claim-one="${m.id}">领取礼赠</button>`}
                      </div>` : ""}
                  </div>` : ""}
              </article>`;
          }).join("")}
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const claimAllBtn = app.querySelector("[data-claim-all]");
    if (claimAllBtn) claimAllBtn.onclick = () => { if (claimAllMailRewards()) renderMailbox(true); };
    app.querySelectorAll("[data-mail-toggle]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.mailToggle;
        openMailId = openMailId === id ? null : id;
        if (!store.mail.read.includes(id)) {
          store.mail.read.push(id);
          save();
        }
        renderMailbox(true);
      };
    });
    app.querySelectorAll("[data-claim-one]").forEach((b) => {
      b.onclick = () => { if (claimMailReward(b.dataset.claimOne)) renderMailbox(true); };
    });
    window.scrollTo(0, 0);
  }

  // ---------- 系统公告（历次版本更新日志） ----------
  function renderAnnouncements() {
    stopTimer();
    game = null;
    fb().setScene("home");
    playPageTransition();
    let changed = false;
    allNotices.forEach((n) => {
      if (!store.seenNotices.includes(n.id)) {
        store.seenNotices.push(n.id);
        changed = true;
      }
    });
    if (changed) save();

    app.innerHTML = topbar("系统公告") + `
      <section class="folio comm-page">
        <div class="comm-page-head">
          <div>
            <h3>版本更新公告 · 迭代纪事</h3>
            <p>当前客户端版本 <b>${APP_VERSION}</b> · 以下记录历次更新的新增玩法、人物扩充与体验优化。</p>
          </div>
          <button class="btn secondary" data-go-mail="1">前往邮箱领礼 →</button>
        </div>
        <div class="ann-list">
          ${allNotices.map((n, idx) => `
            <article class="ann-card ${idx === 0 ? "latest" : ""}">
              <div class="ann-top">
                <span class="ann-ver">${esc(n.version)}</span>
                <span class="ann-tag">${esc(n.tag)}</span>
                <span class="ann-date">${esc(n.date)}</span>
              </div>
              <h4>${esc(n.title)}</h4>
              <p class="ann-sum">${esc(n.summary)}</p>
              <ul class="ann-items">
                ${n.items.map((it) => `<li>${esc(it)}</li>`).join("")}
              </ul>
              ${n.links && n.links.length ? `
                <div class="ann-links">
                  ${n.links.map((lk) => `
                    <span class="ann-link-group">
                      ${IS_WEB
                        ? `<a class="ann-link-btn ${lk.primary ? "primary" : ""}" href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">${esc(lk.label)} ↗</a>`
                        : `<button type="button" class="ann-link-btn ${lk.primary ? "primary" : ""}" data-ann-copy="${esc(lk.url)}">${esc(lk.label)}（点此复制链接）</button>`}
                      <button type="button" class="ann-copy-btn" data-ann-copy="${esc(lk.url)}" title="复制链接">复制</button>
                    </span>`).join("")}
                </div>` : ""}
            </article>`).join("")}
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const goMail = app.querySelector("[data-go-mail]");
    if (goMail) goMail.onclick = renderMailbox;
    app.querySelectorAll("[data-ann-copy]").forEach((b) => {
      b.onclick = () => copyTextSafe(b.dataset.annCopy, "已复制链接", IS_WEB ? b.dataset.annCopy : "请粘贴至手机浏览器打开填写");
    });
    window.scrollTo(0, 0);
  }

  // ---------- 知识典故阅览系统（法史典览 + 名词解释专题） ----------
  const loreState = { tab: "era", eraId: "xianqin", query: "", termEra: "all", termCat: "all", maskTerms: false };
  function renderLore(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const loreEras = typeof LORE_ERAS !== "undefined" ? LORE_ERAS : [];
    const loreEvos = typeof LORE_EVOLUTIONS !== "undefined" ? LORE_EVOLUTIONS : [];
    const loreMatrices = typeof LORE_MATRICES !== "undefined" ? LORE_MATRICES : [];
    const loreTerms = typeof LORE_TERMS !== "undefined" ? LORE_TERMS : [];
    const q = (loreState.query || "").trim().toLowerCase();

    let bodyHtml = "";
    if (q) {
      const hits = [];
      loreEras.forEach((er) => {
        er.legislations.forEach((l) => {
          if (`${er.name} ${l.name} ${l.highlight} ${l.summary}`.toLowerCase().includes(q)) {
            hits.push({ era: er.name, eraId: er.eraId, badge: "重要立法", title: `${l.name}（${l.time}）`, desc: `${l.highlight} — ${l.summary}` });
          }
        });
        er.crimesAndPenalties.forEach((c) => {
          if (`${er.name} ${c.term} ${c.type} ${c.detail}`.toLowerCase().includes(q)) {
            hits.push({ era: er.name, eraId: er.eraId, badge: c.type, title: c.term, desc: c.detail });
          }
        });
        er.allusions.forEach((a) => {
          if (`${er.name} ${a.title} ${a.figure} ${a.story} ${a.takeaway}`.toLowerCase().includes(q)) {
            hits.push({ era: er.name, eraId: er.eraId, badge: "法史典故", title: `${a.title} · ${a.figure}`, desc: `${a.story}【法理点评】${a.takeaway}` });
          }
        });
      });
      loreEvos.forEach((ev) => {
        if (`${ev.title} ${ev.subtitle} ${ev.steps.map((s) => s.stage + s.desc).join(" ")}`.toLowerCase().includes(q)) {
          hits.push({ era: "专题演变", eraId: "", badge: "法制演变", title: ev.title, desc: ev.steps.map((s) => `${s.stage}：${s.desc}`).join(" → ") });
        }
      });
      loreMatrices.forEach((mx) => {
        const flat = `${mx.title} ${mx.tip} ${mx.rows.map((r) => r.join(" ")).join(" ")}`;
        if (flat.toLowerCase().includes(q)) {
          hits.push({ era: "考前对比矩阵", eraId: "", badge: mx.tag, title: mx.title, desc: mx.tip });
        }
      });
      loreTerms.forEach((tm) => {
        const flat = `${tm.term} ${tm.era} ${tm.category} ${tm.definition} ${(tm.keyPoints || []).join(" ")} ${tm.source || ""}`;
        if (flat.toLowerCase().includes(q)) {
          hits.push({ era: `${tm.era} · ${tm.category}`, eraId: "", badge: "名词解释", title: tm.term, desc: `${tm.definition}【要点】${(tm.keyPoints || []).join("；")}` });
        }
      });
      bodyHtml = `
        <div class="lore-search-res">
          <div class="lore-res-head">共检索到 <b>${hits.length}</b> 条相关知识点与典故</div>
          ${hits.length ? hits.map((h) => `
            <article class="lore-item">
              <div class="lore-item-top"><span class="lore-type">${esc(h.badge)}</span><span class="lore-era-pill">${esc(h.era)}</span></div>
              <h5>${esc(h.title)}</h5>
              <p>${esc(h.desc)}</p>
            </article>`).join("") : `<p class="notice">未找到与「${esc(loreState.query)}」匹配的法史条目，可尝试搜索“十恶”“五刑”“春秋决狱”“唐律”“缇萦”等关键词。</p>`}
        </div>`;
    } else if (loreState.tab === "terms") {
      const termEras = ["all", "先秦", "秦汉", "魏晋南北朝", "隋唐", "宋元", "明清", "近代"];
      const cats = ["all", ...new Set(loreTerms.map((t) => t.category))];
      const filteredTerms = loreTerms.filter((t) =>
        (loreState.termEra === "all" || t.era === loreState.termEra) &&
        (loreState.termCat === "all" || t.category === loreState.termCat)
      );
      bodyHtml = `
        <div class="lore-terms-wrap">
          <div class="notice" style="margin-bottom:10px"><b>全七朝代法硕 / 法考名词解释专题（共 ${loreTerms.length} 条）：</b>覆盖先秦至近代特色罪名分类（危害中央集权 / 危害君主专制 / 危害国家政权 / 宗法与渎职等）与高频必考名词，配备标准考场定义、得分要点与出处。</div>
          <div class="filter-bar" style="margin-bottom:6px">
            ${termEras.map((er) => `<button type="button" class="chip ${loreState.termEra === er ? "on" : ""}" data-tera="${esc(er)}">${er === "all" ? "全部朝代" : esc(er)}</button>`).join("")}
          </div>
          <div class="filter-bar" style="margin-bottom:10px">
            ${cats.map((c) => `<button type="button" class="chip ${loreState.termCat === c ? "on" : ""}" data-tcat="${esc(c)}">${c === "all" ? `全部分类 (${filteredTerms.length})` : esc(c)}</button>`).join("")}
            <button type="button" class="chip ${loreState.maskTerms ? "on" : ""}" data-tmask="1">${loreState.maskTerms ? "✓ 自测遮释义" : "自测遮释义"}</button>
          </div>
          <div class="lore-grid">
            ${filteredTerms.length ? filteredTerms.map((tm) => `
              <article class="lore-item term-card">
                <div class="lore-item-top">
                  <span class="lore-type">${esc(tm.category)}</span>
                  <span class="lore-era-pill">${esc(tm.era)} · ${esc(tm.id)}</span>
                </div>
                <h5 style="font-size:16px;margin:6px 0 8px">${esc(tm.term)}</h5>
                ${loreState.maskTerms ? `<button type="button" class="reveal-mask" data-tunmask="1">点击揭晓标准释义与得分要点</button>` : ""}
                <div class="term-body" ${loreState.maskTerms ? 'style="display:none"' : ""}>
                  <p style="margin:0 0 8px"><b>标准释义：</b>${esc(tm.definition)}</p>
                  <div class="lore-hl" style="margin:0 0 6px">得分要点：${(tm.keyPoints || []).map((k) => esc(k)).join(" · ")}</div>
                  ${tm.source ? `<div style="font-size:12px;color:var(--soft)">出处：${esc(tm.source)}</div>` : ""}
                </div>
              </article>`).join("") : `<p class="notice">当前朝代与分类组合下暂无词条，可切换「全部朝代」或「全部分类」查看。</p>`}
          </div>
        </div>`;
    } else if (loreState.tab === "matrix") {
      bodyHtml = `
        <div class="mx-list">
          <div class="notice" style="margin-bottom:0"><b>考前 10 分钟速览指南：</b>以下 8 张横向对比矩阵浓缩法硕/法考最高频易混考点，支持左右滑动查看完整对比列。</div>
          ${loreMatrices.map((mx) => `
            <section class="mx-card">
              <div class="mx-head">
                <h4>${esc(mx.title)}</h4>
                <span class="lore-era-pill">${esc(mx.tag)}</span>
              </div>
              <div class="mx-tip"><b>考场易混点睛：</b>${esc(mx.tip)}</div>
              <div class="mx-scroll">
                <table class="mx-table">
                  <thead><tr>${mx.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
                  <tbody>${mx.rows.map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
                </table>
              </div>
            </section>`).join("")}
        </div>`;
    } else if (loreState.tab === "evo") {
      bodyHtml = `
        <div class="evo-list">
          ${loreEvos.map((ev) => `
            <section class="evo-card">
              <h4>${esc(ev.title)}</h4>
              <p class="evo-sub">${esc(ev.subtitle)}</p>
              <ol class="evo-steps">
                ${ev.steps.map((s) => `<li><b>${esc(s.stage)}</b><span>${esc(s.desc)}</span></li>`).join("")}
              </ol>
            </section>`).join("")}
        </div>`;
    } else {
      const cur = loreEras.find((x) => x.eraId === loreState.eraId) || loreEras[0];
      if (cur) {
        const eraMeta = eraOf(cur.eraId);
        bodyHtml = `
          <div class="filter-bar lore-era-tabs">
            ${loreEras.map((er) => `<button type="button" class="chip ${er.eraId === cur.eraId ? "on" : ""}" data-lera="${er.eraId}">${esc(er.name)}</button>`).join("")}
          </div>
          <section class="lore-hero">
            <div class="lore-seal">${eraMeta ? esc(eraMeta.seal) : "法"}</div>
            <div>
              <div class="lore-period">${esc(cur.period)}</div>
              <h3>${esc(cur.name)}</h3>
              <div class="lore-motto">${esc(cur.motto)}</div>
            </div>
          </section>
          <p class="lore-overview">${esc(cur.overview)}</p>

          <section class="lore-section">
            <h4>一、重要立法与代表法典</h4>
            <div class="lore-grid">
              ${cur.legislations.map((l) => `
                <article class="lore-item">
                  <div class="lore-item-top"><strong>${esc(l.name)}</strong><span class="lore-era-pill">${esc(l.time)}</span></div>
                  <div class="lore-hl">立法重点：${esc(l.highlight)}</div>
                  <p>${esc(l.summary)}</p>
                </article>`).join("")}
            </div>
          </section>

          <section class="lore-section">
            <h4>二、重要罪名、刑罚与核心原则</h4>
            <div class="lore-grid">
              ${cur.crimesAndPenalties.map((c) => `
                <article class="lore-item">
                  <div class="lore-item-top"><span class="lore-type t-${esc(c.type)}">${esc(c.type)}</span><strong>${esc(c.term)}</strong></div>
                  <p>${esc(c.detail)}</p>
                </article>`).join("")}
            </div>
          </section>

          <section class="lore-section">
            <h4>三、司法机关与诉讼演变</h4>
            <div class="lore-judicial">${esc(cur.judicialEvolution)}</div>
          </section>

          <section class="lore-section">
            <h4>四、经典法史典故与判例</h4>
            <div class="lore-grid">
              ${cur.allusions.map((a) => `
                <article class="lore-allusion">
                  <div class="lore-item-top"><strong>${esc(a.title)}</strong><span class="lore-era-pill">${esc(a.figure)} · ${esc(a.source)}</span></div>
                  <p class="la-story">${esc(a.story)}</p>
                  <div class="la-takeaway"><b>法理要义：</b>${esc(a.takeaway)}</div>
                </article>`).join("")}
            </div>
          </section>

          <div class="lore-cta">
            <button class="btn" data-lore-practice="${cur.eraId}">即刻自由演练「${esc(cur.name)}」真题 →</button>
          </div>`;
      }
    }

    app.innerHTML = topbar("法史典览") + `
      <section class="folio lore-page">
        <div class="lore-toolbar">
          <div class="lore-mode-tabs">
            <button type="button" class="chip ${loreState.tab === "era" && !q ? "on" : ""}" data-ltab="era">按朝代精读 (7)</button>
            <button type="button" class="chip ${loreState.tab === "terms" && !q ? "on" : ""}" data-ltab="terms">📖 名词解释专题 (${loreTerms.length})</button>
            <button type="button" class="chip ${loreState.tab === "matrix" && !q ? "on" : ""}" data-ltab="matrix">✦ 考前对比矩阵 (${loreMatrices.length})</button>
            <button type="button" class="chip ${loreState.tab === "evo" && !q ? "on" : ""}" data-ltab="evo">法制演变主线</button>
            <button type="button" class="chip female-chip" data-lore-fc="1">闪卡快背 →</button>
          </div>
          <div class="lore-search-wrap">
            <input type="search" id="lore-search-input" placeholder="检索法典、罪名、原则或典故（如：十恶、春秋决狱、缇萦）…" value="${esc(loreState.query)}" />
            ${q ? `<button type="button" class="lore-clear" data-lclear="1">清空</button>` : ""}
          </div>
        </div>
        ${bodyHtml}
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelectorAll("[data-ltab]").forEach((b) => {
      b.onclick = () => { loreState.tab = b.dataset.ltab; loreState.query = ""; renderLore(true); };
    });
    app.querySelectorAll("[data-lera]").forEach((b) => {
      b.onclick = () => { loreState.eraId = b.dataset.lera; loreState.tab = "era"; loreState.query = ""; renderLore(true); };
    });
    app.querySelectorAll("[data-tera]").forEach((b) => {
      b.onclick = () => { loreState.termEra = b.dataset.tera; renderLore(true); };
    });
    app.querySelectorAll("[data-tcat]").forEach((b) => {
      b.onclick = () => { loreState.termCat = b.dataset.tcat; renderLore(true); };
    });
    const tmask = app.querySelector("[data-tmask]");
    if (tmask) tmask.onclick = () => { loreState.maskTerms = !loreState.maskTerms; renderLore(true); };
    app.querySelectorAll("[data-tunmask]").forEach((b) => {
      b.onclick = () => { const box = b.nextElementSibling; if (box) box.style.display = ""; b.remove(); };
    });
    const inp = app.querySelector("#lore-search-input");
    bindSmoothSearch(inp, (val) => {
      loreState.query = val;
      renderLore(true);
      restoreSearchFocus("#lore-search-input");
    });
    const clr = app.querySelector("[data-lclear]");
    if (clr) clr.onclick = () => { loreState.query = ""; renderLore(true); };
    const prac = app.querySelector("[data-lore-practice]");
    if (prac) prac.onclick = () => startFreeQuizForEra(prac.dataset.lorePractice);
    const lfc = app.querySelector("[data-lore-fc]");
    if (lfc) lfc.onclick = () => renderFlashcards();
    if (!q) window.scrollTo(0, 0);
  }

  // ---------- 法硕·法考主观题专题系统（126 题 · 简答 / 论述 / 材料分析） ----------
  const SUB_TYPE_LABEL = { short: "简答题", essay: "论述题", case: "材料分析题" };
  const SUB_ERA_LABEL = {
    xianqin: "先秦", qinhan: "秦汉", weijin: "魏晋南北朝", suitang: "隋唐",
    songyuan: "宋元", mingqing: "明清", jindai: "近代", cross: "跨朝代专题"
  };
  const subFilter = { exam: "all", type: "all", era: "all", status: "all", query: "" };
  let subActiveId = null;
  let subShowAnswer = false;
  let subMockQueue = null;
  let subMockIdx = 0;

  function filteredSubjective() {
    const kw = (subFilter.query || "").trim().toLowerCase();
    return allSubjective.filter((q) => {
      if (subFilter.exam === "fashuo" && !String(q.exam || "").includes("法硕")) return false;
      if (subFilter.exam === "fakao" && !String(q.exam || "").includes("法考")) return false;
      if (subFilter.type !== "all" && q.type !== subFilter.type) return false;
      if (subFilter.era !== "all" && q.era !== subFilter.era) return false;
      const isM = store.subMastered.includes(q.id);
      const isF = store.subFav.includes(q.id);
      if (subFilter.status === "mastered" && !isM) return false;
      if (subFilter.status === "todo" && isM) return false;
      if (subFilter.status === "fav" && !isF) return false;
      return !kw || matchesSearch(q, kw, subjectiveSearchText);
    });
  }

  function startSubjectiveMock(mode) {
    const shorts = shuffle(allSubjective.filter((q) => q.type === "short"));
    const essays = shuffle(allSubjective.filter((q) => q.type === "essay"));
    const cases = shuffle(allSubjective.filter((q) => q.type === "case"));
    const picked = mode === "fakao"
      ? [...cases.slice(0, 2), ...essays.slice(0, 2)]
      : [...shorts.slice(0, 2), ...cases.slice(0, 1), ...essays.slice(0, 1)];
    if (!picked.length) return;
    subMockQueue = picked.map((x) => x.id);
    subMockIdx = 0;
    subActiveId = subMockQueue[0];
    subShowAnswer = false;
    renderSubjectiveDetail();
  }

  function renderSubjectiveHub(preserveScroll = false, skipFx = false) {
    const keepY = preserveScroll ? window.scrollY : 0;
    stopTimer();
    game = null;
    subMockQueue = null;
    fb().setScene("home");
    if (!preserveScroll && !skipFx) playPageTransition();

    const listQ = filteredSubjective();
    const shortCnt = allSubjective.filter((x) => x.type === "short").length;
    const essayCnt = allSubjective.filter((x) => x.type === "essay").length;
    const caseCnt = allSubjective.filter((x) => x.type === "case").length;

    app.innerHTML = topbar("法硕·法考主观题") + `
      <section class="folio sub-hub">
        <div class="sub-hero-card">
          <div>
            <h3>法硕 · 法考主观题权威宝典</h3>
            <p>共收录 <b>${allSubjective.length}</b> 道高频必考主观题（简答 ${shortCnt} · 论述 ${essayCnt} · 材料分析 ${caseCnt}），每题均配备官方采分要点、背景剖析、逻辑串联与海内外前沿学说。</p>
          </div>
          <div class="sub-hero-stats">
            <span>已掌握 <b>${store.subMastered.length}/${allSubjective.length}</b></span>
            <span>重点收藏 <b>${store.subFav.length}</b></span>
          </div>
        </div>

        <div class="sub-mock-row">
          <button type="button" class="btn" data-sub-mock="fashuo">抽取法硕主观模拟卷（2简答+1材料+1论述）</button>
          <button type="button" class="btn secondary" data-sub-mock="fakao">抽取法考主观模拟卷（2材料+2论述）</button>
          <button type="button" class="btn secondary" data-sub-terms="1">📖 名词解释专题 (${typeof LORE_TERMS !== "undefined" ? LORE_TERMS.length : 32})</button>
          <button type="button" class="btn secondary" data-sub-export="1">📄 导出收藏主观题讲义 (.md)</button>
        </div>

        <div class="lore-search-wrap">
          <input type="search" id="sub-search-input" placeholder="检索考点、法典、人物或学者（如：儒家化、滋贺秀三、十恶、礼法之争）…" value="${esc(subFilter.query)}" />
          ${subFilter.query ? `<button type="button" class="lore-clear" data-sub-clear="1">清空</button>` : ""}
        </div>

        <div class="filter-bar">
          ${[["all", "全部方向"], ["fashuo", "法硕必考"], ["fakao", "法考主观"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${subFilter.exam === k ? "on" : ""}" data-sexam="${k}">${lbl}</button>`).join("")}
          ${[["all", `全部题型 (${allSubjective.length})`], ["short", `简答题 (${shortCnt})`], ["essay", `论述题 (${essayCnt})`], ["case", `材料分析 (${caseCnt})`]].map(([k, lbl]) =>
            `<button type="button" class="chip ${subFilter.type === k ? "on" : ""}" data-stype="${k}">${lbl}</button>`).join("")}
        </div>
        <div class="filter-bar">
          <button type="button" class="chip ${subFilter.era === "all" ? "on" : ""}" data-sera="all">全朝代</button>
          ${Object.entries(SUB_ERA_LABEL).map(([k, lbl]) =>
            `<button type="button" class="chip ${subFilter.era === k ? "on" : ""}" data-sera="${k}">${lbl}</button>`).join("")}
        </div>
        <div class="filter-bar">
          ${[["all", "全部状态"], ["todo", "未掌握"], ["mastered", "已掌握"], ["fav", "重点收藏"]].map(([k, lbl]) =>
            `<button type="button" class="chip ${subFilter.status === k ? "on" : ""}" data-sstat="${k}">${lbl}</button>`).join("")}
        </div>

        <div class="sub-count-line">当前筛选共 <b>${listQ.length}</b> 道主观题（点击进入考场自测与五维权威解析）</div>

        <div class="sub-list">
          ${listQ.length ? listQ.map((q) => {
            const isM = store.subMastered.includes(q.id);
            const isF = store.subFav.includes(q.id);
            return `
              <button type="button" class="sub-item ${isM ? "mastered" : ""}" data-sub-open="${q.id}">
                <div class="sub-item-top">
                  <span class="sub-type-tag t-${q.type}">${SUB_TYPE_LABEL[q.type] || q.type}</span>
                  <span class="lore-era-pill">${SUB_ERA_LABEL[q.era] || q.era}</span>
                  <span class="lore-era-pill">${esc(q.exam || "法硕 / 法考")}</span>
                  <span class="sub-stars">${"★".repeat(q.importance || 5)}</span>
                  ${isM ? '<span class="fc-done-pill">✓ 已掌握</span>' : ""}
                  ${isF ? '<span class="sub-fav-mark">★ 收藏</span>' : ""}
                </div>
                <div class="sub-item-title">${esc(q.id)} · ${esc(q.title)}</div>
                ${q.source ? `<div class="sub-item-src">出处/依据：${esc(q.source)}</div>` : ""}
              </button>`;
          }).join("") : `<p class="notice">当前筛选条件下暂无主观题，请尝试放宽筛选或清空关键词。</p>`}
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelectorAll("[data-sub-mock]").forEach((b) => { b.onclick = () => startSubjectiveMock(b.dataset.subMock); });
    const subExBtn = app.querySelector("[data-sub-export]");
    if (subExBtn) subExBtn.onclick = () => openNotesExportModal("sub");
    const subTermBtn = app.querySelector("[data-sub-terms]");
    if (subTermBtn) subTermBtn.onclick = () => { loreState.tab = "terms"; loreState.query = ""; renderLore(false); };
    app.querySelectorAll("[data-sexam]").forEach((b) => { b.onclick = () => { subFilter.exam = b.dataset.sexam; renderSubjectiveHub(false, true); }; });
    app.querySelectorAll("[data-stype]").forEach((b) => { b.onclick = () => { subFilter.type = b.dataset.stype; renderSubjectiveHub(false, true); }; });
    app.querySelectorAll("[data-sera]").forEach((b) => { b.onclick = () => { subFilter.era = b.dataset.sera; renderSubjectiveHub(false, true); }; });
    app.querySelectorAll("[data-sstat]").forEach((b) => { b.onclick = () => { subFilter.status = b.dataset.sstat; renderSubjectiveHub(false, true); }; });
    const inp = app.querySelector("#sub-search-input");
    bindSmoothSearch(inp, (val) => {
      subFilter.query = val;
      renderSubjectiveHub(false, true);
      restoreSearchFocus("#sub-search-input");
    });
    const clr = app.querySelector("[data-sub-clear]");
    if (clr) clr.onclick = () => { subFilter.query = ""; renderSubjectiveHub(false, true); };
    app.querySelectorAll("[data-sub-open]").forEach((b) => {
      b.onclick = () => {
        subActiveId = b.dataset.subOpen;
        subShowAnswer = false;
        renderSubjectiveDetail();
      };
    });
    window.scrollTo(0, keepY);
  }

  let subClozeMode = false;
  let subEvalActive = false;
  const SUB_LEXICON = [
    "明德慎罚","出礼入刑","礼法结合","一准乎礼","德礼为政教之本","刑罚为政教之用","德主刑辅","以法为教","改法为律",
    "春秋决狱","亲亲得相首匿","准五服以制罪","重罪十条","十恶","八议","官当","存留养亲","六杀","七杀","六赃",
    "折杖法","刺配","凌迟","充军","发遣","加役流","封建制五刑","奴隶制五刑","废除肉刑","箠令","录囚","秋冬行刑",
    "三司推事","三法司","鞫谳分司","翻异别勘","提点刑狱司","审刑院","大理寺","刑部","御史台","都察院","大理院","法部",
    "秋审","朝审","热审","九卿圆审","大审","登闻鼓","死刑复奏","五复奏","三复奏","五听","三刺","质剂","傅别","红契","白契",
    "典卖","一田两主","六礼","七出","三不去","义绝","和离","独子兼祧","罪刑法定","礼法之争","领事裁判权","会审公廨",
    "四级三审制","司法独立","责任内阁制","三权分立","五权宪法","马锡五审判方式","三三制","公室告","非公室告","乞鞫",
    "法经","九章律","曹魏律","泰始律","北齐律","开皇律","唐律疏议","宋刑统","大明律","大清律例","大清新刑律","中华民国临时约法"
  ];
  function extractSubKeywords(q) {
    const src = `${q.officialAnswer || ""}\n${q.logicChain || ""}`;
    const found = [];
    const pushKw = (w) => {
      const s = String(w || "").trim();
      if (s.length < 2 || s.length > 16) return;
      if (!found.includes(s)) found.push(s);
    };
    const mBooks = src.match(/《([^《》]{2,14})》/g) || [];
    mBooks.forEach((b) => pushKw(b.slice(1, -1)));
    const mQuotes = src.match(/[“「]([^“”「」]{2,12})[”」]/g) || [];
    mQuotes.forEach((b) => pushKw(b.slice(1, -1)));
    SUB_LEXICON.forEach((term) => {
      if (src.includes(term)) pushKw(term);
    });
    return found.sort((a, b) => b.length - a.length).slice(0, 14);
  }
  function evaluateSubDraft(draft, keywords) {
    const clean = (draft || "").replace(/\s+/g, "");
    const hit = [], miss = [];
    keywords.forEach((kw) => {
      if (clean && clean.includes(kw)) hit.push(kw);
      else miss.push(kw);
    });
    const pct = keywords.length ? Math.round((hit.length / keywords.length) * 100) : 0;
    return { hit, miss, pct, total: keywords.length };
  }
  function formatSubAnswerHtml(rawText, keywords, clozeOn, evalRes) {
    if (!keywords.length || (!clozeOn && !evalRes)) return esc(rawText).replace(/\n/g, "<br/>");
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(keywords.map(escRe).join("|"), "g");
    const hitSet = new Set(evalRes ? evalRes.hit : []);
    let out = "", last = 0, m, idx = 0;
    while ((m = re.exec(rawText)) !== null) {
      out += esc(rawText.slice(last, m.index)).replace(/\n/g, "<br/>");
      const tok = m[0];
      if (clozeOn) {
        out += `<span class="cloze-blank" data-cloze-idx="${idx++}" title="点击显露/隐藏">${esc(tok)}</span>`;
      } else if (hitSet.has(tok)) {
        out += `<mark class="kw-hit-mark">${esc(tok)}</mark>`;
      } else {
        out += `<mark class="kw-miss-mark">${esc(tok)}</mark>`;
      }
      last = m.index + tok.length;
    }
    out += esc(rawText.slice(last)).replace(/\n/g, "<br/>");
    return out;
  }

  function renderSubjectiveDetail(skipFx = false) {
    stopTimer();
    game = null;
    if (!skipFx) playPageTransition();
    const pool = subMockQueue ? subMockQueue.map((id) => allSubjective.find((x) => x.id === id)).filter(Boolean) : filteredSubjective();
    const q = allSubjective.find((x) => x.id === subActiveId) || pool[0];
    if (!q) { renderSubjectiveHub(false); return; }
    const curIdx = pool.findIndex((x) => x.id === q.id);
    const isM = store.subMastered.includes(q.id);
    const isF = store.subFav.includes(q.id);
    const draftVal = store.subDrafts[q.id] || "";
    const kws = extractSubKeywords(q);
    const evalRes = subEvalActive && draftVal.trim() ? evaluateSubDraft(draftVal, kws) : null;
    const scoreCls = evalRes ? (evalRes.pct >= 70 ? "" : evalRes.pct >= 40 ? "mid" : "low") : "";

    app.innerHTML = topbar(subMockQueue ? `主观模拟卷 (${curIdx + 1}/${pool.length})` : `${SUB_TYPE_LABEL[q.type]} · ${q.id}`, "← 返回题单") + `
      <section class="folio sub-detail">
        <div class="sub-item-top" style="margin-bottom:8px">
          <span class="sub-type-tag t-${q.type}">${SUB_TYPE_LABEL[q.type]}</span>
          <span class="lore-era-pill">${SUB_ERA_LABEL[q.era] || q.era}</span>
          <span class="lore-era-pill">${esc(q.exam || "法硕 / 法考")}</span>
          <span class="sub-stars">重要度 ${"★".repeat(q.importance || 5)}</span>
          <button type="button" class="qtool ${isF ? "on" : ""}" data-sub-fav="1" style="margin-left:auto">${isF ? "★ 已收藏" : "☆ 收藏"}</button>
        </div>

        ${q.type === "essay" && typeof reenactEssay === "function" ? reenactEssay(q) : ""}
        ${q.material ? `<blockquote class="material sub-material"><strong>【案情 / 史料】</strong><br/>${esc(q.material).replace(/\n/g, "<br/>")}${q.source ? `<div class="sub-src-foot">—— ${esc(q.source)}</div>` : ""}</blockquote>` : ""}

        <h3 class="sub-q-title">${esc(q.title)}</h3>
        ${!q.material && q.source ? `<div class="sub-item-src" style="margin-bottom:10px">典籍依据：${esc(q.source)}</div>` : ""}

        <div class="sub-draft-box">
          <label for="sub-draft-input"><b>考场自测草稿箱</b><small>（写下答题提纲或法理关键词，点下方按钮自动比对核心踩分点）</small></label>
          <textarea id="sub-draft-input" rows="4" placeholder="在此写下你的答题框架、分点要点或法理关键词（如：十恶、八议、大理寺、罪刑法定…）">${esc(draftVal)}</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
            <button type="button" class="btn secondary" data-sub-eval="1" style="padding:7px 14px;min-height:38px;font-size:13px">✓ 比对踩分点并高亮估分</button>
            <button type="button" class="btn secondary" data-sub-cloze-open="1" style="padding:7px 14px;min-height:38px;font-size:13px">🎯 直接进入一键挖空背诵</button>
          </div>
        </div>

        <div class="sub-act-row">
          <button type="button" class="btn" data-toggle-sub-ans="1">${subShowAnswer ? "收起标准答案与解析 ▲" : "展开官方标准答案与前沿解析 ▼"}</button>
          <button type="button" class="btn ${isM ? "secondary" : ""}" data-sub-master="1">${isM ? "✓ 已掌握（点此取消）" : "标记为已掌握 ✓"}</button>
        </div>

        ${evalRes ? `
          <div class="sub-eval-card">
            <div class="sub-eval-head">
              <strong>草稿踩分点自测报告</strong>
              <span class="sub-eval-score ${scoreCls}">命中 ${evalRes.hit.length} / ${evalRes.total} 项（${evalRes.pct}% · ${evalRes.pct >= 70 ? "优秀" : evalRes.pct >= 40 ? "良好" : "需补漏"}）</span>
            </div>
            <div class="sub-kw-group">
              <span>✓ 已答中：</span>
              ${evalRes.hit.length ? evalRes.hit.map((w) => `<i class="kw-pill hit">${esc(w)}</i>`).join("") : '<small style="color:var(--soft)">暂未命中核心词，可结合下方高亮查漏补缺</small>'}
            </div>
            <div class="sub-kw-group">
              <span>✗ 遗漏点：</span>
              ${evalRes.miss.length ? evalRes.miss.map((w) => `<i class="kw-pill miss">${esc(w)}</i>`).join("") : '<i class="kw-pill hit">全部核心踩分点已覆盖！</i>'}
            </div>
          </div>` : ""}

        ${subShowAnswer ? `
          <div class="sub-answer-sheet">
            <div class="sub-tools-bar">
              <button type="button" class="btn ${subClozeMode ? "" : "secondary"}" data-toggle-cloze="1">${subClozeMode ? "退出挖空模式" : "🎯 一键挖空核心词"}</button>
              ${subClozeMode ? `<button type="button" class="btn secondary" data-cloze-all="1">全部显露</button><span class="sub-cloze-stat" id="cloze-stat">轻触灰色词块显露 · <b>0</b> 处已揭晓</span>` : `<span class="sub-cloze-stat">${evalRes ? "绿色=已答中 · 红线下划线=遗漏踩分点" : `已提取 <b>${kws.length}</b> 个核心采分关键词`}</span>`}
            </div>
            <section class="sub-ans-block official">
              <h4>一、官方规范标准答案（考场采分要点）</h4>
              <div class="sub-ans-text">${formatSubAnswerHtml(q.officialAnswer, kws, subClozeMode, evalRes)}</div>
            </section>
            <section class="sub-ans-block bg">
              <h4>二、历史与制度背景</h4>
              <div class="sub-ans-text">${formatSubAnswerHtml(q.background, kws, subClozeMode, evalRes)}</div>
            </section>
            <section class="sub-ans-block logic">
              <h4>三、前后朝代逻辑串联与考点迁移</h4>
              <div class="sub-ans-text">${formatSubAnswerHtml(q.logicChain, kws, subClozeMode, evalRes)}</div>
            </section>
            <section class="sub-ans-block academic">
              <h4>四、海内外前沿学术见解与学说</h4>
              <div class="sub-ans-text">${esc(q.academicView).replace(/\n/g, "<br/>")}</div>
            </section>
            <section class="sub-ans-block tips">
              <h4>五、考场答题规范与避坑提示</h4>
              <div class="sub-ans-text">${esc(q.examTips).replace(/\n/g, "<br/>")}</div>
            </section>
          </div>` : ""}

        <div class="fc-actions" style="margin-top:16px">
          <button type="button" class="btn secondary" data-sub-prev="1" ${curIdx <= 0 ? "disabled" : ""}>← 上一题</button>
          <button type="button" class="btn secondary" data-sub-list="1">题单目录</button>
          <button type="button" class="btn secondary" data-sub-next="1" ${curIdx < 0 || curIdx >= pool.length - 1 ? "disabled" : ""}>下一题 →</button>
        </div>
      </section>`;

    bindPrefs();
    app.querySelector(".back").onclick = () => renderSubjectiveHub(false);
    const replayEssay = app.querySelector("[data-replay-vg]");
    if (replayEssay) {
      replayEssay.onclick = () => {
        const st = replayEssay.closest(".vignette-stage");
        const cv = st && st.querySelector(".vg-canvas");
        if (cv) { cv.replaceWith(cv.cloneNode(true)); fb().cue("page"); }
      };
    }
    app.querySelector("[data-sub-list]").onclick = () => renderSubjectiveHub(false);
    const ta = app.querySelector("#sub-draft-input");
    if (ta) {
      ta.oninput = () => { store.subDrafts[q.id] = ta.value; save(); };
    }
    const evalBtn = app.querySelector("[data-sub-eval]");
    if (evalBtn) {
      evalBtn.onclick = () => {
        if (!(store.subDrafts[q.id] || "").trim()) {
          showToast("提示", "请先写下草稿要点", "在上方草稿箱写下几个法理关键词后再点比对即可自动高亮估分。", "tap");
          if (ta) ta.focus();
          return;
        }
        subShowAnswer = true;
        subClozeMode = false;
        subEvalActive = true;
        fb().cue("star");
        renderSubjectiveDetail(true);
      };
    }
    const clozeOpenBtn = app.querySelector("[data-sub-cloze-open]");
    if (clozeOpenBtn) {
      clozeOpenBtn.onclick = () => {
        subShowAnswer = true;
        subClozeMode = true;
        subEvalActive = false;
        fb().cue("tab");
        renderSubjectiveDetail(true);
      };
    }
    const toggleCloze = app.querySelector("[data-toggle-cloze]");
    if (toggleCloze) {
      toggleCloze.onclick = () => {
        subClozeMode = !subClozeMode;
        fb().cue("tab");
        renderSubjectiveDetail(true);
      };
    }
    const allClozeBtn = app.querySelector("[data-cloze-all]");
    if (allClozeBtn) {
      allClozeBtn.onclick = () => {
        const blanks = app.querySelectorAll(".cloze-blank");
        blanks.forEach((el) => el.classList.add("open"));
        const stEl = app.querySelector("#cloze-stat");
        if (stEl) stEl.innerHTML = `已全部显露 · <b>${blanks.length} / ${blanks.length}</b> 处`;
        fb().cue("star");
      };
    }
    app.querySelectorAll(".cloze-blank").forEach((el) => {
      el.onclick = () => {
        el.classList.toggle("open");
        fb().cue("tab");
        const total = app.querySelectorAll(".cloze-blank").length;
        const openN = app.querySelectorAll(".cloze-blank.open").length;
        const stEl = app.querySelector("#cloze-stat");
        if (stEl) stEl.innerHTML = `轻触灰色词块显露 · <b>${openN} / ${total}</b> 处已揭晓`;
      };
    });
    app.querySelector("[data-toggle-sub-ans]").onclick = () => {
      subShowAnswer = !subShowAnswer;
      if (subShowAnswer && (store.subDrafts[q.id] || "").trim()) subEvalActive = true;
      fb().cue("page");
      renderSubjectiveDetail(true);
    };
    app.querySelector("[data-sub-fav]").onclick = () => {
      if (store.subFav.includes(q.id)) store.subFav = store.subFav.filter((x) => x !== q.id);
      else store.subFav.push(q.id);
      save();
      fb().cue("bookmark");
      renderSubjectiveDetail(true);
    };
    app.querySelector("[data-sub-master]").onclick = () => {
      if (store.subMastered.includes(q.id)) {
        store.subMastered = store.subMastered.filter((x) => x !== q.id);
      } else {
        store.subMastered.push(q.id);
        store.gacha.progress++;
        if (store.gacha.progress >= PACK_EVERY) {
          store.gacha.progress -= PACK_EVERY;
          grantPacks("all", 1, null, "攻克主观题奖励");
        }
        fb().cue("correct");
      }
      save();
      renderSubjectiveDetail(true);
    };
    const prevB = app.querySelector("[data-sub-prev]");
    if (prevB && curIdx > 0) prevB.onclick = () => { subActiveId = pool[curIdx - 1].id; subShowAnswer = false; subClozeMode = false; subEvalActive = false; renderSubjectiveDetail(); };
    const nextB = app.querySelector("[data-sub-next]");
    if (nextB && curIdx >= 0 && curIdx < pool.length - 1) nextB.onclick = () => { subActiveId = pool[curIdx + 1].id; subShowAnswer = false; subClozeMode = false; subEvalActive = false; renderSubjectiveDetail(); };
    if (!skipFx) window.scrollTo(0, 0);
  }

  // ---------- 印鉴录 ----------
  function renderHonors() {
    stopTimer();
    game = null;
    fb().setScene("home");
    playPageTransition();
    const rows = honors();
    app.innerHTML = topbar("成就") + `
      <section class="folio">
        <header><h2>印鉴录</h2><span>已集 <b>${known.size}</b> / ${rows.length}</span></header>
        <p>每解锁 1 枚印鉴另赠 1 包群英卡。按题目数收集时同题只计一次，模拟卷交卷后计入。<br>本机保存，可在右上角“设置”导出存档码备份。</p>
        ${rows.map((h, i) => `
          ${i === 8 ? "<h3>七卷通览</h3>" : ""}
          <article class="imprint ${h.won ? "won" : ""}">
            <i aria-hidden="true">${h.seal}</i>
            <div><h4>${h.name}</h4><p>${h.label}</p>
            <div class="track"><div style="width:${h.n / h.max * 100}%"></div></div></div>
            <span>${h.won ? "已获" : h.n + " / " + h.max}</span>
          </article>`).join("")}
      </section>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    window.scrollTo(0, 0);
  }

  // ---------- 关卡地图 ----------
  function renderLevels() {
    game = null;
    stopTimer();
    fb().setScene("home");
    playPageTransition();
    app.innerHTML = `
      ${topbar("朝代闯关")}
      <p class="level-intro">全题答对解锁下一卷。每答对 5 题及全卷通关均赠对应朝代专属卡包，各卷自带专属乐律。</p>
      <div class="levels">
        ${ERAS.map((era, i) => {
          const locked = i >= store.unlocked;
          return `
            <button style="--tone:${SCENES[era.id].ink}" class="level ${locked ? "locked" : ""}" data-era="${era.id}" ${locked ? "disabled" : ""}>
              <span class="lseal">${locked ? icon("lock") : era.seal}</span>
              <span class="info">
                <h3>第${"一二三四五六七八九十"[i]}关 · ${era.name}</h3>
                <small>${SCENES[era.id].title} · ${runStatus(era.id)}</small>
              </span>
              <span class="stars">${starText(store.stars[era.id] || 0)}</span>
            </button>`;
        }).join("")}
      </div>
      ${store.legacy && store.legacy.unlocked > 1 ? `<p class="legacy">旧版十题挑战 · 曾解锁至第 ${valid(store.legacy.unlocked, 7)} 关 · 共 ${ERAS.reduce((n, e) => n + valid((store.legacy.stars || {})[e.id], 3), 0)} 星。全卷进度独立计算。</p>` : ""}`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    app.querySelectorAll(".level:not(.locked)").forEach((btn) => {
      btn.onclick = () => startLevel(btn.dataset.era);
    });
    window.scrollTo(0, 0);
  }

  function runStatus(id) {
    const run = store.runs[id], total = allIn(id).length;
    if (!run) return "全卷 " + total + " 题";
    if (!run.pending.length) return "已通关 · " + total + " 题";
    return "已掌握 " + run.done.length + " / " + total;
  }

  function startLevel(eraId) {
    if (ERAS.findIndex((e) => e.id === eraId) >= store.unlocked) return;
    stopTimer();
    game = null;
    fb().setScene(eraId, "sonata");
    const era = eraOf(eraId), r = store.runs[eraId], theme = SCENES[eraId];
    const resume = r && r.pending.length > 0;
    const total = allIn(eraId).length;
    const ostSym = (fb().OST_TRACKS || {})[eraId + "-symphony"];
    const ostSon = (fb().OST_TRACKS || {})[eraId + "-sonata"];
    const trackInfo = ostSym && ostSon
      ? { name: `${ostSym.name.split(" · ")[1] || ostSym.name} / ${ostSon.name.split(" · ")[1] || ostSon.name}`, desc: "内置立体声中西交响与奏鸣双乐章" }
      : (fb().TRACKS || {})[eraId];
    const eraCards = CARDS.filter((c) => c.era === eraId).map((c) => c.name).join("、");
    app.innerHTML = topbar("朝代闯关") + `
      <section class="prologue" style="--tone:${theme.ink}">
        <div class="print">${panorama(eraId)}
          <div class="caption"><small>第 ${String(ERAS.indexOf(era) + 1).padStart(2, "0")} 卷</small>
          <h2>${era.name}</h2><b>${theme.title}</b></div>
        </div>
        <div class="words"><p>${theme.quote.length > 13 ? theme.quote.replace("，", "，<br>") : theme.quote}</p><cite>${theme.by}</cite></div>
        <div class="mission"><b>${runStatus(eraId)}</b>
          <p>${resume ? "还需答对 " + r.pending.length + " 题，已自动保存进度。" : "先答完全部题目，再集中补答错题。每题都答对一次即可通关。"}${trackInfo ? `<br/>本卷配乐：${esc(trackInfo.name)}（${esc(trackInfo.desc)}）` : ""}<br/>本卷可获「${era.name}卡包」：含 ${esc(eraCards)}</p>
          <button class="btn begin">${resume ? "继续答题" : r ? "重考全卷" : "开始答题"}　→</button>
          <small>按首答正确率评星 · 三星赠 3 包 · 两星赠 2 包 · 一星赠 1 包</small>
        </div>
      </section>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderLevels;
    app.querySelector(".begin").onclick = () => {
      const run = resume ? r : { pending: shuffle(allIn(eraId)), done: [], missed: [], attempts: 0, score: 0, combo: 0, maxCombo: 0, phaseNotified: false };
      store.runs[eraId] = run;
      startGame({
        mode: "level", eraId, run, total, queue: run.pending.map((k) => positions.get(k)),
        correct: run.done.length, answered: run.attempts, score: run.score, combo: run.combo, maxCombo: run.maxCombo,
      });
    };
    fb().playSfx("open", ERAS.indexOf(era) + 1);
    window.scrollTo(0, 0);
  }

  function gradeRun(r) {
    const ratio = (r.done.length - r.missed.length) / r.done.length;
    return ratio >= 0.9 ? 3 : ratio >= 0.75 ? 2 : 1;
  }

  function recordLevel(g, q, right) {
    const r = g.run;
    r.pending.shift();
    r.attempts++;
    if (right) r.done.push(q.id);
    else {
      if (!r.missed.includes(q.id)) r.missed.push(q.id);
      r.pending.push(q.id);
      g.queue.push(positions.get(q.id));
    }
    Object.assign(r, { score: g.score, combo: g.combo, maxCombo: g.maxCombo });
    if (!r.pending.length && r.done.length === g.total) {
      const st = gradeRun(r);
      store.stars[g.eraId] = Math.max(store.stars[g.eraId] || 0, st);
      const index = ERAS.findIndex((e) => e.id === g.eraId);
      store.unlocked = Math.max(store.unlocked, Math.min(ERAS.length, index + 2));
      grantPacks(g.eraId, st, g, "");
    }
  }

  function countLabel(g) {
    const r = g.run;
    const left = r.pending.filter((id) => !r.missed.includes(id)).length;
    return left ? "首轮 " + (g.total - left + 1) + " / " + g.total : "补答 · 剩 " + r.pending.length + " 题";
  }

  // ---------- 模拟考试 ----------
  function buildExam(key) {
    const cfg = EXAMS[key];
    const pick = (types, n) => {
      const tagged = shuffle(idsWhere((q) => types.includes(q.type) && q.tags.includes(cfg.tag)));
      const rest = shuffle(idsWhere((q) => types.includes(q.type) && !q.tags.includes(cfg.tag)));
      return tagged.concat(rest).slice(0, n);
    };
    return pick(["single", "material"], cfg.single).concat(pick(["multi"], cfg.multi));
  }

  function persistExamDraft() {
    if (!game || game.mode !== "exam") return;
    store.examDraft = {
      examKey: game.examKey,
      queue: game.queue.map((qi) => QUESTIONS[qi].id),
      answers: game.answers,
      flagged: Array.from(game.flagged),
      orders: game.examOrders,
      idx: game.idx,
      elapsed: game.elapsed,
    };
    save();
  }

  function renderExamMenu(skipFx = false) {
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!skipFx) playPageTransition();
    const draft = store.examDraft;
    const draftHtml = draft ? `
      <div class="draft-card">
        <h3>未交卷的模拟考试 · ${esc(EXAMS[draft.examKey].name)}</h3>
        <p>已答 ${Object.keys(draft.answers).length} / ${draft.queue.length} 题${draft.flagged.length ? ` · 存疑 ${draft.flagged.length} 题` : ""} · 用时 ${fmtTime(draft.elapsed)}</p>
        <div class="btn-row">
          <button class="btn" data-resume-exam="1">继续作答 →</button>
          <button class="btn secondary" data-discard-exam="1">放弃草稿</button>
        </div>
      </div>` : "";
    app.innerHTML = `
      ${topbar("模拟考试")}
      ${draftHtml}
      <div class="notice">模拟卷由题库按考试风格组卷，<b>不是历年真题</b>。答题中支持随时通过<b>答题卡</b>回看改答、标记存疑，离开时自动暂存进度；交卷后每答对 5 题同样获赠群英卡包。</div>
      <div class="modes">
        <button class="mode-card green" data-open-sub="1">
          <h3>法硕 · 法考主观题专题（${allSubjective.length} 题）</h3>
          <p>专为法律硕士联考与法考主观题打造：含 <strong>简答题、论述题、材料分析题</strong>，每题均配备「官方规范踩分答案 + 历史背景 + 逻辑串联 + 海内外前沿学术学说 + 考场避坑指南」，支持隐藏答案草稿自测与模拟主观抽卷。</p>
          <p>已掌握：${store.subMastered.length} / ${allSubjective.length} 题 · 重点收藏：${store.subFav.length} 题 →</p>
        </button>
        ${Object.entries(EXAMS).map(([k, c]) => `
          <button class="mode-card ${k === "fakao" ? "" : "gold"}" data-exam="${k}">
            <h3>${c.name}</h3><p>${c.desc}</p><p>最高分：${store.best[k]} / ${c.single + c.multi * 2}</p>
          </button>`).join("")}
      </div>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    const resBtn = app.querySelector("[data-resume-exam]");
    const openSubBtn = app.querySelector("[data-open-sub]");
    if (openSubBtn) openSubBtn.onclick = () => renderSubjectiveHub();
    if (resBtn) {
      resBtn.onclick = () => {
        const d = store.examDraft;
        if (!d) return;
        startGame({
          mode: "exam", examKey: d.examKey,
          queue: d.queue.map((id) => positions.get(id)),
          answers: Object.assign({}, d.answers),
          flagged: new Set(d.flagged),
          examOrders: Object.assign({}, d.orders),
          idx: d.idx, elapsed: d.elapsed,
        });
      };
    }
    const disBtn = app.querySelector("[data-discard-exam]");
    if (disBtn) {
      disBtn.onclick = () => showConfirm({
        title: "放弃未交卷草稿",
        message: "确定清空当前未交卷的模拟考草稿吗？未交卷记录不会计入错题本和统计。",
        confirmText: "确定放弃",
        onConfirm: () => { store.examDraft = null; save(); renderExamMenu(true); },
      });
    }
    app.querySelectorAll("[data-exam]").forEach((b) => {
      b.onclick = () => {
        const beginNew = () => {
          store.examDraft = null;
          save();
          startGame({ mode: "exam", examKey: b.dataset.exam, queue: buildExam(b.dataset.exam) });
        };
        if (store.examDraft) {
          showConfirm({
            title: "开始新模拟卷",
            message: "开始新试卷将覆盖当前未交卷的草稿，是否继续？",
            confirmText: "开始新卷",
            onConfirm: beginNew,
          });
        } else beginNew();
      };
    });
    window.scrollTo(0, 0);
  }

  function openExamSheet() {
    if (!game || game.mode !== "exam") return;
    const total = game.queue.length;
    const answeredCount = Object.keys(game.answers).length;
    const cells = Array.from({ length: total }, (_, i) => {
      const done = !!(game.answers[i] && game.answers[i].length);
      const flagged = game.flagged.has(i);
      const cur = i === game.idx;
      return `<button class="sheet-cell ${done ? "done" : ""} ${cur ? "cur" : ""} ${flagged ? "flagged" : ""}" data-jump="${i}">${i + 1}</button>`;
    }).join("");
    const mask = showModal({
      title: `答题卡（已答 ${answeredCount} / ${total}）`,
      bodyHtml: `
        <div class="sheet-legend">
          <span><i style="background:var(--opt-right-bg);border:1px solid var(--green)"></i>已答</span>
          <span><i style="background:var(--surface);border:1px solid var(--rule)"></i>未答</span>
          <span><i style="background:var(--amber);border-radius:50%"></i>存疑（${game.flagged.size}）</span>
        </div>
        <div class="sheet-grid">${cells}</div>`,
      actions: [
        { label: "继续答题", secondary: true },
        { label: "立即交卷", onClick: confirmExamSubmit },
      ],
    });
    mask.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.onclick = () => {
        const target = Number(btn.dataset.jump);
        closeModal();
        if (target !== game.idx) {
          game.idx = target;
          fb().cue("page");
          persistExamDraft();
          renderQuestion();
        }
      };
    });
  }

  function confirmExamSubmit() {
    if (!game || game.mode !== "exam") return;
    const total = game.queue.length;
    const answeredCount = Object.keys(game.answers).length;
    const missing = total - answeredCount;
    const flags = game.flagged.size;
    if (missing === 0 && flags === 0) { submitExamNow(); return; }
    const parts = [];
    if (missing > 0) parts.push(`还有 ${missing} 道题尚未作答`);
    if (flags > 0) parts.push(`有 ${flags} 道题标记了“存疑”`);
    showConfirm({
      title: "确认交卷",
      message: `${parts.join("，")}。确定现在交卷并统计成绩吗？`,
      confirmText: "确认交卷",
      cancelText: "回去检查",
      onConfirm: submitExamNow,
    });
  }

  function submitExamNow() {
    if (!game || game.mode !== "exam") return;
    game.records = game.queue.map((qi, i) => {
      const q = QUESTIONS[qi];
      const sel = game.answers[i] || [];
      const right = sel.length > 0 && isCorrect(q, sel);
      return { qi, sel, right };
    });
    game.answered = game.records.length;
    game.correct = game.records.filter((r) => r.right).length;
    store.examDraft = null;
    save();
    finishGame();
  }

  // ---------- 题型专练 ----------
  function renderTypeMenu() {
    stopTimer();
    game = null;
    fb().setScene("home");
    playPageTransition();
    const items = [
      ["single", "单选题", "四选一，考查基础知识点。"],
      ["multi", "多选题", "选出全部正确项，错选、漏选均不得分。"],
      ["judge", "判断题", "判断陈述是否正确，专治易混点。"],
      ["material", "材料分析题", "阅读史料原文或案例，结合所学作答。"],
    ];
    app.innerHTML = `
      ${topbar("题型专练")}
      <div class="modes">
        ${items.map(([t, n, d], i) => `
          <button class="mode-card ${["", "gold", "green", "blue"][i]}" data-type="${t}">
            <h3>${n}</h3><p>${d}</p><p>共 ${countType(t)} 题，每次随机 ${PRACTICE_COUNT} 题。</p>
          </button>`).join("")}
      </div>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    app.querySelectorAll("[data-type]").forEach((b) => {
      b.onclick = () => {
        const ids = idsWhere((q) => q.type === b.dataset.type);
        if (!ids.length) {
          showModal({ title: "提示", bodyHtml: "<p>该题型暂无题目。</p>", actions: [{ label: "知道了" }] });
          return;
        }
        startGame({ mode: "practice", practiceType: b.dataset.type, queue: shuffle(ids).slice(0, PRACTICE_COUNT) });
      };
    });
    window.scrollTo(0, 0);
  }

  // ---------- 开始游戏 ----------
  function startGame(opts) {
    stopTimer();
    game = Object.assign({
      idx: 0, score: 0, combo: 0, maxCombo: 0, correct: 0, answered: 0,
      timeLeft: TIMED_SECONDS, elapsed: 0, penalty: 0, bonus: 0, packsWon: 0,
      answeredThis: false, userPaused: false, hintUsed: false,
      order: [], sel: new Set(), records: [], badges: [],
      answers: {}, flagged: new Set(), examOrders: {},
    }, opts);
    if (game.mode === "level") fb().setScene(game.eraId, "symphony");
    else if (game.mode === "timed") fb().setScene("timed", "symphony");
    else if (game.mode === "exam") fb().setScene("exam", "sonata");
    else fb().setScene("home", "sonata");

    game.start = performance.now() - (game.mode === "exam" ? game.elapsed * 1000 : 0);
    game.pausedAt = (background || game.userPaused) ? performance.now() : null;
    if (["timed", "exam"].includes(game.mode)) timerId = setInterval(syncClock, 100);
    if (game.mode === "exam") persistExamDraft();
    playPageTransition();
    renderQuestion();
  }

  let background = document.hidden;
  let nativePaused = false;
  function isClockFrozen() {
    return background || (game && game.userPaused);
  }
  function syncClock() {
    if (!game || isClockFrozen()) return;
    const seconds = Math.floor((performance.now() - game.start) / 1000);
    if (game.mode === "timed") {
      const left = Math.max(0, Math.min(TIMED_SECONDS + 30, TIMED_SECONDS - seconds - (game.penalty || 0) + (game.bonus || 0)));
      if (left === game.timeLeft) return;
      game.timeLeft = left;
      fb().setUrgent(left > 0 && left <= 10);
      updateTimer();
      if (!left) finishGame();
      else if (left <= 10 && !game.answeredThis) fb().cue("tick");
    } else if (game.mode === "exam" && seconds !== game.elapsed) {
      game.elapsed = seconds;
      const label = app.querySelector(".time-left");
      if (label) label.textContent = fmtTime(seconds);
    }
  }
  function visibility() {
    const hidden = nativePaused || document.hidden;
    if (background === hidden) return;
    const wasFrozen = isClockFrozen();
    background = hidden;
    const nowFrozen = isClockFrozen();
    if (fb().pause) fb().pause(nowFrozen);
    syncCoverVideo(hidden);
    if (!game) return;
    if (!wasFrozen && nowFrozen) game.pausedAt = performance.now();
    else if (wasFrozen && !nowFrozen && game.pausedAt != null) {
      game.start += performance.now() - game.pausedAt;
      game.pausedAt = null;
      syncClock();
    }
    if (hidden && game.mode === "exam") persistExamDraft();
  }
  function toggleTimedPause(on) {
    if (!game || game.mode !== "timed") return;
    if (game.userPaused === on) return;
    const wasFrozen = isClockFrozen();
    game.userPaused = on;
    const nowFrozen = isClockFrozen();
    if (fb().pause) fb().pause(nowFrozen);
    if (!wasFrozen && nowFrozen) {
      game.pausedAt = performance.now();
      fb().playSfx("pause");
      const veil = document.createElement("div");
      veil.className = "pause-veil";
      veil.innerHTML = `
        <div class="pause-box">
          <h3>竞速已暂停</h3>
          <p>剩余时间 <b>${game.timeLeft} 秒</b> · 题面已隐藏，恢复后继续计时。</p>
          <div class="btn-row">
            <button class="btn" data-resume-timed="1">继续竞速</button>
            <button class="btn secondary" data-quit-timed="1">退出本局</button>
          </div>
        </div>`;
      veil.querySelector("[data-resume-timed]").onclick = () => toggleTimedPause(false);
      veil.querySelector("[data-quit-timed]").onclick = () => { toggleTimedPause(false); renderHome(); };
      document.body.appendChild(veil);
    } else if (wasFrozen && !nowFrozen) {
      document.querySelectorAll(".pause-veil").forEach((el) => el.remove());
      if (game.pausedAt != null) {
        game.start += performance.now() - game.pausedAt;
        game.pausedAt = null;
      }
      syncClock();
    }
  }

  window.fzPause = (value) => { nativePaused = value; visibility(); };
  document.addEventListener("visibilitychange", visibility);
  window.fzBack = () => {
    const cutin = document.querySelector(".persona-cutin");
    if (cutin) { cutin.remove(); return true; }
    const rs = document.querySelector(".rarity-showcase");
    if (rs) { rs.click(); return true; }
    const gt = document.querySelector(".gacha-theater");
    if (gt) { gt.click(); return true; }
    const lb = document.querySelector(".lightbox-mask");
    if (lb) { lb.remove(); return true; }
    if (activeModal) { closeModal(); return true; }
    if (game && game.userPaused) { toggleTimedPause(false); return true; }
    if (app.querySelector(".hero")) {
      if (typeof AndroidApp !== "undefined") {
        openExitDialog({ mode: "app", onConfirm: () => AndroidApp.exitApp() });
        return true;
      }
      return false;
    }
    if (game && !app.querySelector(".result")) {
      openExitDialog({
        mode: "quiz",
        onConfirm: () => { stopTimer(); game = null; renderHome(); },
      });
      return true;
    }
    const back = app.querySelector(".back");
    if (back) back.click(); else renderHome();
    return true;
  };

  function updateTimer() {
    const barWrap = app.querySelector(".progress.timer");
    const bar = app.querySelector(".progress.timer > div");
    const label = app.querySelector(".time-left");
    const t = Math.max(0, game.timeLeft);
    if (bar) bar.style.width = Math.min(100, (t / TIMED_SECONDS) * 100) + "%";
    if (label) {
      label.textContent = t + " 秒";
      label.classList.toggle("urgent", t <= 10);
    }
    if (barWrap) barWrap.classList.toggle("urgent", t <= 10);
  }

  // ---------- 闯关：首轮结束进入补答过渡卡片 ----------
  function renderPhaseTransition() {
    if (!game || !game.run) return;
    const r = game.run;
    r.phaseNotified = true;
    save();
    fb().cue("phase");
    const modeName = `闯关 · ${eraOf(game.eraId).name}`;
    app.innerHTML = `
      ${topbar(modeName, "← 暂离")}
      ${ribbon(game.eraId)}
      <div class="progress"><div style="width:${(r.done.length / game.total) * 100}%"></div></div>
      <section class="phase-card">
        <h3>首轮 ${game.total} 题已完成</h3>
        <p>本卷首答已掌握 <b>${r.done.length}</b> 题，还剩 <b>${r.pending.length}</b> 道曾答错的题目。<br/>接下来集中补答清零即可通关解锁下一卷并赢取专属卡包。</p>
        <button class="btn begin">开始补答（${r.pending.length} 题）→</button>
      </section>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderLevels;
    app.querySelector(".begin").onclick = () => renderQuestion();
    window.scrollTo(0, 0);
  }

  // ---------- 题目渲染 ----------
  function renderQuestion() {
    if (!game) return;
    clearAutoNext();
    if (game.run) {
      const r = game.run;
      const unseenLeft = r.pending.filter((id) => !r.missed.includes(id)).length;
      if (unseenLeft === 0 && r.pending.length > 0 && !r.phaseNotified && r.attempts >= game.total) {
        renderPhaseTransition();
        return;
      }
    }
    if (game.mode === "timed" && game.idx >= game.queue.length) game.queue = game.queue.concat(shuffle(allIds()));
    const qi = game.queue[game.idx];
    const q = QUESTIONS[qi];
    window.scrollTo(0, 0);
    game.moving = false;
    game.answeredThis = false;
    game.hintUsed = false;

    const isExam = game.mode === "exam";
    const multi = q.type === "multi";
    if (isExam) {
      if (!game.examOrders[game.idx]) {
        game.examOrders[game.idx] = nextOrder(q);
        persistExamDraft();
      }
      game.order = game.examOrders[game.idx];
      game.sel = new Set(game.answers[game.idx] || []);
    } else {
      game.sel = new Set();
      game.order = nextOrder(q);
      save();
    }

    const modeName = {
      level: `闯关 · ${eraOf(game.eraId).name}`, random: "随机挑战", timed: "限时竞速", review: "错题重练",
      fav: "重点收藏重练", exam: game.examKey ? EXAMS[game.examKey].name : "", practice: `专练 · ${TYPE_NAME[game.practiceType] || ""}`,
    }[game.mode] || "专项练习";

    let left;
    if (game.mode === "level") left = `<span class="coverage">${countLabel(game)}</span>`;
    else if (game.mode === "timed") left = `<span>剩余 <b class="time-left ${game.timeLeft <= 10 ? "urgent" : ""}">${game.timeLeft} 秒</b></span>`;
    else if (isExam) left = `<span>第 ${game.idx + 1} / ${game.queue.length} 题 · 用时 <b class="time-left">${fmtTime(game.elapsed)}</b></span>`;
    else left = `<span>第 ${game.idx + 1} / ${game.queue.length} 题</span>`;

    const progressPct = game.mode === "timed"
      ? Math.min(100, (game.timeLeft / TIMED_SECONDS) * 100)
      : game.run
        ? (game.run.done.length / game.total) * 100
        : isExam
          ? (Object.keys(game.answers).length / game.queue.length) * 100
          : ((game.idx + 1) / game.queue.length) * 100;

    const progress = game.mode === "timed"
      ? `<div class="progress timer ${game.timeLeft <= 10 ? "urgent" : ""}"><div style="width:${progressPct}%"></div></div>`
      : `<div class="progress"><div style="width:${progressPct}%"></div></div>`;

    let right = "";
    if (game.mode === "timed") {
      right = `<div class="hud-right"><span>得分 <span class="score">${game.score}</span></span><button class="hud-btn" data-act="pause-timed" data-silent="1">暂停</button></div>`;
    } else if (isExam) {
      right = `<span class="coverage">已答 ${Object.keys(game.answers).length} / ${game.queue.length}</span>`;
    } else {
      right = `<span>得分 <span class="score">${game.score}</span></span>`;
    }

    const flagged = isExam && game.flagged.has(game.idx);
    const isLastExam = isExam && game.idx === game.queue.length - 1;
    const isFav = bookmarks.has(q.id);
    const allowHint = !isExam && game.mode !== "timed" && (q.source || q.options.length > 2);
    const packLeft = PACK_EVERY - store.gacha.progress;

    app.innerHTML = `
      ${topbar(modeName, game.run || isExam ? "← 暂离" : "← 退出")}
      ${game.run ? ribbon(game.eraId) : ""}
      <div class="hud">${left}<span class="combo">${game.combo >= 2 && !isExam ? `连对 ×${game.combo}` : ""}</span>${right}</div>
      ${progress}
      ${!isExam ? `<div class="pack-meter"><span>再答对 <b>${packLeft}</b> 题获赠 ${game.mode === "level" ? eraOf(game.eraId).name + "卡包" : "群英卡包"}</span><span>已有卡包 <b>${totalPacks()}</b></span></div>` : ""}
      <div class="qcard card-enter ${!isExam && game.combo >= 3 ? "streak-hot" : ""}">
        <div class="era-tag">
          <span>${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]}${multi ? "（选出所有正确项）" : ""}${!isExam && game.combo >= 3 ? ` <span class="streak-pill">✦ 连对 ×${game.combo}</span>` : ""}</span>
          <div class="q-tools">
            ${flagged ? '<span class="flag-pill">已标存疑</span>' : ""}
            ${allowHint ? `<button class="qtool" data-qhint="1" data-silent="1" title="查看典籍出处或排除一项错误选项">锦囊</button>` : ""}
            <button class="qtool ${isFav ? "on" : ""}" data-qfav="1" data-silent="1" title="加入或移出重点收藏夹">${isFav ? "★ 已藏" : "☆ 收藏"}</button>
          </div>
        </div>
        <div id="hint-slot"></div>
        ${q.material && game.mode !== "timed" && !isExam ? reenact(q) : ""}
        ${q.material ? `<blockquote class="material">${esc(q.material)}</blockquote>` : ""}
        <h2>${stem(q)}</h2>
        <div class="options${multi ? " many" : ""}">
          ${game.order.map((oi, pos) => {
            const chosen = isExam && game.sel.has(oi);
            return `
              <button class="opt ${chosen ? "selected" : ""}" data-oi="${oi}" ${multi || isExam ? `aria-pressed="${chosen}"` : ""}>
                <span class="key">${q.type === "judge" ? (oi === 0 ? "✔" : "✘") : KEYS[pos]}</span><span class="choice">${esc(q.options[oi])}</span>
              </button>`;
          }).join("")}
        </div>
        ${!isExam && multi ? `<div class="sticky-bar"><button class="btn submit-btn" disabled>提交答案</button></div>` : ""}
        ${isExam ? `
          <div class="sticky-bar exam-bar">
            <button class="ebtn" data-exam-prev="1" ${game.idx === 0 ? "disabled" : ""}>← 上一题</button>
            <button class="ebtn ${flagged ? "active" : ""}" data-exam-flag="1">${flagged ? "★ 已存疑" : "☆ 存疑"}</button>
            <button class="ebtn" data-exam-sheet="1">答题卡</button>
            ${isLastExam
              ? `<button class="ebtn primary" data-exam-submit="1">交卷 (${Object.keys(game.answers).length}/${game.queue.length})</button>`
              : `<button class="ebtn primary" data-exam-next="1">下一题 →</button>`}
          </div>` : ""}
        <div class="feedback" role="status"></div>
      </div>
      <p class="hint">键盘：1–4 或 A–D 选择${multi ? "（多选可多次选择）" : ""}，回车${isExam ? "下一题 / 交卷" : multi ? "提交 / 下一题" : "进入下一题"}${!isExam && game.mode !== "timed" ? " · 揭晓后可左滑切题" : ""}</p>`;

    bindPrefs();
    app.querySelector(".back").onclick = () => {
      if (game.run) { renderLevels(); return; }
      if (isExam) { persistExamDraft(); renderExamMenu(); return; }
      openExitDialog({
        mode: "quiz",
        onConfirm: renderHome,
      });
    };

    const favBtn = app.querySelector("[data-qfav]");
    if (favBtn) {
      favBtn.onclick = () => {
        if (bookmarks.has(q.id)) bookmarks.delete(q.id);
        else bookmarks.add(q.id);
        store.bookmarks = Array.from(bookmarks);
        save();
        const nowFav = bookmarks.has(q.id);
        favBtn.classList.toggle("on", nowFav);
        favBtn.textContent = nowFav ? "★ 已藏" : "☆ 收藏";
        fb().cue("bookmark");
      };
    }

    const hintBtn = app.querySelector("[data-qhint]");
    if (hintBtn) {
      hintBtn.onclick = () => {
        if (game.hintUsed || game.answeredThis) return;
        game.hintUsed = true;
        hintBtn.disabled = true;
        hintBtn.textContent = "已用锦囊";
        fb().cue("hint");
        const answers = new Set([q.answer].flat());
        const wrongOpts = game.order.filter((oi) => !answers.has(oi));
        const hints = [];
        if (q.source) hints.push(`典籍线索：据《${q.source.replace(/^《|》$/g, "")}》`);
        if (wrongOpts.length >= 1 && q.options.length > 2) {
          const drop = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
          const btn = app.querySelector(`.opt[data-oi="${drop}"]`);
          if (btn) {
            btn.classList.add("eliminated");
            btn.disabled = true;
            if (game.sel.has(drop)) {
              game.sel.delete(drop);
              btn.classList.remove("selected");
              const sbEl = app.querySelector(".submit-btn");
              if (sbEl) sbEl.disabled = game.sel.size === 0;
            }
          }
          hints.push("已为你划除 1 项明显干扰项");
        }
        if (!hints.length) hints.push(`所属朝代：${eraOf(q.era).name}`);
        app.querySelector("#hint-slot").innerHTML = `<div class="hint-box">💡 锦囊：${esc(hints.join("；"))}</div>`;
      };
    }

    const pauseBtn = app.querySelector('[data-act="pause-timed"]');
    if (pauseBtn) pauseBtn.onclick = () => toggleTimedPause(true);

    const replayVg = app.querySelector("[data-replay-vg]");
    if (replayVg) {
      replayVg.onclick = () => {
        const stage = replayVg.closest(".vignette-stage");
        if (!stage) return;
        const canvas = stage.querySelector(".vg-canvas");
        if (!canvas) return;
        const clone = canvas.cloneNode(true);
        canvas.replaceWith(clone);
        fb().cue("page");
      };
    }
    if (isExam) {
      app.querySelector("[data-exam-prev]").onclick = () => {
        if (game.idx > 0) { game.idx--; fb().cue("page"); persistExamDraft(); renderQuestion(); }
      };
      app.querySelector("[data-exam-flag]").onclick = () => {
        if (game.flagged.has(game.idx)) game.flagged.delete(game.idx);
        else game.flagged.add(game.idx);
        persistExamDraft();
        renderQuestion();
      };
      app.querySelector("[data-exam-sheet]").onclick = openExamSheet;
      const nextBtn = app.querySelector("[data-exam-next]");
      if (nextBtn) nextBtn.onclick = () => {
        if (game.idx < game.queue.length - 1) { game.idx++; fb().cue("page"); persistExamDraft(); renderQuestion(); }
      };
      const subBtn = app.querySelector("[data-exam-submit]");
      if (subBtn) subBtn.onclick = confirmExamSubmit;
    }

    app.querySelectorAll(".opt").forEach((btn) => {
      btn.onclick = () => {
        const oi = Number(btn.dataset.oi);
        if (isExam) {
          const hadAnswer = !!(game.answers[game.idx] && game.answers[game.idx].length);
          if (multi) {
            const added = !game.sel.has(oi);
            if (added) game.sel.add(oi); else game.sel.delete(oi);
            if (!added) fb().playSfx("deselect");
            btn.setAttribute("aria-pressed", String(btn.classList.toggle("selected", added)));
            if (game.sel.size) game.answers[game.idx] = Array.from(game.sel).sort((a, b) => a - b);
            else delete game.answers[game.idx];
          } else {
            game.sel = new Set([oi]);
            game.answers[game.idx] = [oi];
            app.querySelectorAll(".opt").forEach((b) => {
              const on = Number(b.dataset.oi) === oi;
              b.classList.toggle("selected", on);
              b.setAttribute("aria-pressed", String(on));
            });
          }
          persistExamDraft();
          const cov = app.querySelector(".hud .coverage");
          if (cov) cov.textContent = `已答 ${Object.keys(game.answers).length} / ${game.queue.length}`;
          const bar = app.querySelector(".progress > div");
          if (bar) bar.style.width = (Object.keys(game.answers).length / game.queue.length) * 100 + "%";
          const sub = app.querySelector("[data-exam-submit]");
          if (sub) sub.textContent = `交卷 (${Object.keys(game.answers).length}/${game.queue.length})`;
          if (!multi && !hadAnswer && game.idx < game.queue.length - 1) {
            later(() => {
              if (!game || game.mode !== "exam") return;
              game.idx++;
              persistExamDraft();
              renderQuestion();
            }, reduced() ? 0 : 185);
          }
          return;
        }
        if (multi) {
          if (game.answeredThis) return;
          const added = !game.sel.has(oi);
          if (added) game.sel.add(oi); else game.sel.delete(oi);
          if (!added) fb().playSfx("deselect");
          btn.setAttribute("aria-pressed", String(btn.classList.toggle("selected", added)));
          app.querySelector(".submit-btn").disabled = game.sel.size === 0;
        } else {
          answer(oi);
        }
      };
    });

    const sb = app.querySelector(".submit-btn");
    if (sb) sb.onclick = () => answer(game.sel);
  }

  function floatText(text, kind = "") {
    if (reduced()) return;
    const el = document.createElement("div");
    el.className = "float-score" + (kind ? " " + kind : "");
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function answer(sel) {
    if (!game || game.answeredThis || isClockFrozen() || game.mode === "exam") return;
    syncClock();
    if (!game) return;
    game.answeredThis = true;
    const qi = game.queue[game.idx];
    const q = QUESTIONS[qi];
    const right = isCorrect(q, sel);
    const selSet = sel instanceof Set ? sel : new Set([sel]);

    game.answered++;
    const record = { qi, sel: Array.from(selSet), right };
    if (!game.run) game.records.push(record);
    if (right) game.correct++;

    tally(record, game.mode, game, true);
    if (right) {
      game.combo++;
      game.maxCombo = Math.max(game.maxCombo, game.combo);
      record.gain = (q.type === "multi" || q.type === "material" ? 150 : 100) + Math.min(100, (game.combo - 1) * 20);
      game.score += record.gain;
    } else game.combo = 0;
    if (game.run) recordLevel(game, q, right);
    const gained = collect(game, true);
    save();

    app.querySelectorAll(".opt").forEach((btn) => {
      btn.disabled = true;
      const v = Number(btn.dataset.oi);
      if (selSet.has(v)) btn.classList.add("pending");
    });
    const sb = app.querySelector(".submit-btn");
    if (sb) sb.disabled = true;
    const hb = app.querySelector("[data-qhint]");
    if (hb) hb.disabled = true;

    const reveal = () => {
      if (!game) return;
      const correctSet = new Set(Array.isArray(q.answer) ? q.answer : [q.answer]);
      let firstCorrectBtn = null;
      app.querySelectorAll(".opt").forEach((btn) => {
        const v = Number(btn.dataset.oi);
        btn.classList.remove("selected", "pending", "eliminated");
        if (correctSet.has(v)) {
          btn.classList.add("correct");
          if (!selSet.has(v)) btn.classList.add("omitted");
          btn.setAttribute("aria-label", (selSet.has(v) ? "选对，" : q.type === "multi" ? "漏选，" : "正确答案，") + q.options[v]);
          if (!firstCorrectBtn) firstCorrectBtn = btn;
        } else if (selSet.has(v)) {
          btn.classList.add("wrong");
          btn.setAttribute("aria-label", "错选，" + q.options[v]);
        }
      });
      const submitBtn = app.querySelector(".submit-btn");
      if (submitBtn) submitBtn.parentElement.remove();

      const qcard = app.querySelector(".qcard");
      if (qcard) qcard.classList.add(right ? "flash-right" : "flash-wrong");

      if (right) {
        const gain = record.gain;
        fb().cue("correct", game.combo);
        fb().spawnSparks(firstCorrectBtn);
        if (game.run && game.run.done.length % 10 === 0) {
          fb().playSfx("star");
          grantPacks(game.eraId, 1, game, `已掌握 ${game.run.done.length} 题里程碑`);
          save();
        }
        floatText(game.combo >= 3 ? `连对 ×${game.combo} · +${gain}` : `+${gain}`);
        if (game.combo === 3 || game.combo === 5 || game.combo === 8 || (game.combo >= 10 && game.combo % 5 === 0)) {
          showStreakCutin(game.combo);
        }
        if (game.mode === "timed") {
          let extraSec = 0;
          if (q.type === "multi" || q.type === "material") extraSec += 2;
          if (game.combo > 0 && game.combo % 5 === 0) extraSec += 3;
          if (extraSec > 0) {
            game.bonus = (game.bonus || 0) + extraSec;
            syncClock();
            if (!game) return;
            fb().cue("bonus");
            floatText(`+${extraSec} 秒`, "bonus");
          }
        }
      } else {
        fb().cue("wrong");
        if (game.mode === "timed") {
          game.penalty = (game.penalty || 0) + 5;
          syncClock();
          if (!game) return;
          floatText("-5 秒", "neg");
        }
      }

      const meter = app.querySelector(".pack-meter");
      if (meter) {
        const packLeft = PACK_EVERY - store.gacha.progress;
        meter.innerHTML = `<span>再答对 <b>${packLeft}</b> 题获赠 ${game.mode === "level" ? eraOf(game.eraId).name + "卡包" : "群英卡包"}</span><span>已有卡包 <b>${totalPacks()}</b></span>`;
      }
      const scoreEl = app.querySelector(".score");
      if (scoreEl) {
        scoreEl.textContent = game.score;
        if (right) { scoreEl.classList.remove("bump"); void scoreEl.offsetWidth; scoreEl.classList.add("bump"); }
      }
      const comboEl = app.querySelector(".combo");
      if (comboEl) comboEl.textContent = game.combo >= 2 ? `连对 ×${game.combo}` : "";
      if (game.run) {
        const n = game.run.done.length;
        app.querySelector(".coverage").textContent = "已掌握 " + n + " / " + game.total;
        app.querySelector(".progress > div").style.width = (n / game.total) * 100 + "%";
      }

      if (game.mode === "timed") {
        if (game.timeLeft <= 0) { finishGame(); return; }
        later(() => { if (game && game.mode === "timed" && game.timeLeft > 0) next(); }, right ? 400 : 1050);
        return;
      }

      const isLast = game.idx >= game.queue.length - 1;
      const milestone = game.run && right && !isLast && (game.run.done.length % 10 === 0);
      const willAuto = autoNext && right && !isLast;
      app.querySelector(".feedback").innerHTML = `
        <div class="explain" id="exp-box">
          <b>${right ? (game.run && game.run.missed.includes(q.id) ? "✓ 补答通过" : milestone ? "✓ 已掌握 " + game.run.done.length + " 题！（赠 1 朝代卡包）" : "✓ 答对了！") : game.run ? "答错了 · 本题将再次出现" : "✘ 答错了。"}</b>
          正确答案：${esc(answerText(q))}<br/>${esc(q.explain)}${cite(q)}${badgeLine(gained)}${timeline(q)}
          ${willAuto ? `<div class="auto-bar" id="auto-bar"><span>1.8s 后自动下一题 · 点此暂停细读</span><div class="auto-track"><i></i></div></div>` : ""}
        </div>
        <div class="sticky-bar"><button class="btn next-btn" disabled>${isLast ? "查看结果" : game.run && game.run.missed.includes(game.run.pending[0]) ? "继续补答 →" : "下一题 →"}</button></div>`;
      const nb = app.querySelector(".next-btn");
      nb.onclick = next;
      later(() => { if (nb) nb.disabled = false; }, 165);

      if (willAuto) {
        const stopAuto = () => {
          clearAutoNext();
          const ab = app.querySelector("#auto-bar");
          if (ab) ab.innerHTML = "<span>已暂停自动切题，可安心细读解析</span>";
        };
        const expBox = app.querySelector("#exp-box");
        if (expBox) expBox.onclick = stopAuto;
        autoNextTimer = setTimeout(() => {
          autoNextTimer = null;
          if (game && game.answeredThis && !game.moving && !activeModal) next();
        }, 1850);
      }
    };

    if (game.mode === "timed") reveal();
    else later(reveal, reduced() ? 0 : 100);
  }

  function next() {
    if (!game || game.moving || !game.answeredThis) return;
    clearAutoNext();
    game.moving = true;
    const button = app.querySelector(".next-btn");
    if (button) button.disabled = true;
    if (game.mode !== "timed") fb().playSfx("page");
    const go = () => {
      if (!game) return;
      if (game.run) game.queue.shift();
      else game.idx++;
      if (game.mode !== "timed" && game.idx >= game.queue.length) return finishGame();
      renderQuestion();
    };
    const card = app.querySelector(".qcard");
    if (card && game.mode !== "timed" && !reduced()) {
      card.classList.add("card-leave");
      later(go, 105);
    } else {
      go();
    }
  }

  // ---------- 结算 ----------
  function finishGame() {
    if (!game) return;
    stopTimer();
    const g = game;
    game = null;
    fb().setScene("home");
    playPageTransition();
    const acc = g.run ? Math.round((g.total - g.run.missed.length) * 100 / g.total) : g.answered ? Math.round((g.correct / g.answered) * 100) : 0;
    const rank = rankOf(acc);
    let headline = "", extra = "", review = "", bigScore = g.score, earnedStars = 0, celebrated = false;
    let actions = `<button class="btn" data-act="home">返回首页</button>`;

    if (g.mode === "level") {
      const eraIndex = ERAS.findIndex((e) => e.id === g.eraId);
      const era = ERAS[eraIndex];
      earnedStars = gradeRun(g.run);
      celebrated = true;
      headline = era.name + " · 全卷通关";
      extra = ribbon(g.eraId) + `<div class="stars-big">${[0, 1, 2].map((i) =>
        `<span class="star" data-si="${i}">${i < earnedStars ? "★" : "☆"}</span>`).join("")}</div>
        <p class="msg">已掌握 ${g.total} 题 · 首答正确 ${g.total - g.run.missed.length} 题 · 补答 ${g.answered - g.total} 次</p>`;
      if (g.run.missed.length) {
        review = `<h3 class="review-title">本卷首答错题复盘（${g.run.missed.length} 题）</h3>` + g.run.missed.map((id) => {
          const q = QUESTIONS[positions.get(id)];
          return `<div class="wrong-item">
            <div class="meta">${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]}</div>
            ${q.material ? `<blockquote class="material small">${esc(q.material)}</blockquote>` : ""}
            <div class="q">${esc(q.q)}</div>
            <div class="a">✔ 正确答案：${esc(answerText(q))}</div>
            <div class="e">${esc(q.explain)}${cite(q)}</div>
          </div>`;
        }).join("");
      }
      actions = `
        <button class="btn secondary" data-act="retry">再来一次</button>
        ${eraIndex < ERAS.length - 1 ? `<button class="btn" data-act="next">下一关：${ERAS[eraIndex + 1].name}</button>` : ""}
        <button class="btn secondary" data-act="levels">关卡地图</button>`;
    } else if (g.mode === "random" || g.mode === "timed") {
      const isBest = g.score > store.best[g.mode];
      if (isBest) store.best[g.mode] = g.score;
      celebrated = isBest && g.score > 0;
      headline = celebrated ? "新纪录！" : (g.mode === "timed" ? "时间到！" : "挑战完成");
      actions = `<button class="btn" data-act="again">再来一局</button><button class="btn secondary" data-act="home">返回首页</button>`;
    } else if (g.mode === "exam") {
      g.records.forEach((r) => tally(r, g.mode, g, false));
      const cfg = EXAMS[g.examKey];
      const full = cfg.single + cfg.multi * 2;
      bigScore = g.records.reduce((s, r) => s + (r.right ? (QUESTIONS[r.qi].type === "multi" ? 2 : 1) : 0), 0);
      const isBest = bigScore > store.best[g.examKey];
      if (isBest) store.best[g.examKey] = bigScore;
      celebrated = acc >= 60;
      headline = `${cfg.name} · 交卷${isBest && bigScore > 0 ? "（新纪录）" : ""}`;
      extra = `<p class="msg">满分 ${full} 分 · 用时 ${fmtTime(g.elapsed)} · 模拟卷非历年真题</p>`;
      const wrongs = g.records.filter((r) => !r.right);
      review = wrongs.length ? `<h3 class="review-title">错题复盘（${wrongs.length} 题）</h3>` + wrongs.map((r) => {
        const q = QUESTIONS[r.qi];
        return `<div class="wrong-item">
          <div class="meta">${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]}</div>
          ${q.material ? `<blockquote class="material small">${esc(q.material)}</blockquote>` : ""}
          <div class="q">${esc(q.q)}</div>
          <div class="mine">✘ 你的答案：${esc(r.sel.length ? r.sel.map((i) => q.options[i]).join("；") : "（未作答）")}</div>
          <div class="a">✔ 正确答案：${esc(answerText(q))}</div>
          <div class="e">${esc(q.explain)}${cite(q)}</div>
        </div>`;
      }).join("") : `<p class="msg">全部正确，无可复盘！</p>`;
      actions = `<button class="btn" data-act="exam-again">再考一套</button><button class="btn secondary" data-act="home">返回首页</button>`;
    } else if (g.mode === "review" || g.mode === "fav") {
      headline = g.mode === "fav" ? "收藏重练完成" : "错题重练完成";
      celebrated = acc >= 60;
      extra = g.mode === "review" ? `<p class="msg">答对的题目已移出错题本，剩余 ${Object.keys(store.wrong).length} 道。</p>` : "";
      actions = `<button class="btn" data-act="wrong">返回错题与收藏</button><button class="btn secondary" data-act="home">返回首页</button>`;
    } else if (g.mode === "practice") {
      headline = `${TYPE_NAME[g.practiceType]}专练完成`;
      celebrated = acc >= 60;
      actions = `<button class="btn" data-act="practice-again">再练一组</button><button class="btn secondary" data-act="home">返回首页</button>`;
    }

    if ((g.mode === "timed" || g.mode === "random" || g.mode === "practice" || g.mode === "fav") && g.records.some((r) => !r.right)) {
      review = `<h3 class="review-title">本局错题复盘</h3>` + g.records.filter((r) => !r.right).map((r) => {
        const q = QUESTIONS[r.qi];
        return `<div class="wrong-item">${q.material ? `<blockquote class="material small">${esc(q.material)}</blockquote>` : ""}
          <div class="q">${esc(q.q)}</div><div class="mine">你的答案：${esc(r.sel.map((i) => q.options[i]).join("；"))}</div>
          <div class="a">正确答案：${esc(answerText(q))}</div><div class="e">${esc(q.explain)}${cite(q)}</div></div>`;
      }).join("");
    }

    collect(g, true);
    save();

    const badgeBtnHtml = g.badges.length
      ? `<button class="badge-line badge-line-btn" data-act="honors">新获印鉴　${esc(g.badges.join(" · "))} <span>查看印鉴录 ›</span></button>`
      : "";
    const packRewardHtml = (g.packsWon || 0) > 0
      ? `<div style="margin-top:10px"><button class="pack-pill" data-act="cards"><i class="dot"></i>本局获赠 +${g.packsWon} 卡包（共 ${totalPacks()} 包）· 立即启封 ›</button></div>`
      : "";

    app.innerHTML = `
      <div class="mast"><span>本局结算</span>${prefControls("home-prefs")}</div>
      <section class="result">
        <h2 class="title">${esc(headline)}</h2>
        ${extra}
        ${badgeBtnHtml}
        ${packRewardHtml}
        <div class="rank-seal stamp-anim">${rank.title}</div>
        <div class="big" data-target="${bigScore}">0</div>
        <div class="grid">
          <div><b>${g.correct}/${g.answered}</b><span>答对 / 作答</span></div>
          <div><b>${acc}%</b><span>${g.run ? "首答正确率" : "正确率"}</span></div>
          <div><b>${g.mode === "exam" ? fmtTime(g.elapsed) : g.maxCombo}</b><span>${g.mode === "exam" ? "用时" : "最高连对"}</span></div>
        </div>
        <p class="msg">${rank.msg}</p>
        <div class="btn-row">${actions}<button class="btn secondary" data-act="share-poster">🖼 战绩海报</button></div>
      </section>
      ${review}`;
    bindPrefs();

    const bigEl = app.querySelector(".result .big");
    if (bigEl && bigScore > 0) {
      const start = performance.now();
      const dur = reduced() ? 1 : 360;
      const step = (now) => {
        if (!bigEl.isConnected) return;
        const p = Math.max(0, Math.min(1, (now - start) / dur));
        bigEl.textContent = Math.round(bigScore * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else if (bigEl) {
      bigEl.textContent = "0";
    }

    later(() => fb().cue("stamp"), 290);
    if (earnedStars > 0) {
      for (let i = 0; i < earnedStars; i++) {
        later(() => {
          const st = app.querySelector(`.stars-big .star[data-si="${i}"]`);
          if (st) st.classList.add("lit");
          fb().cue("star");
        }, 420 + i * 190);
      }
    }
    if (celebrated) {
      later(() => fb().cue("win"), earnedStars > 0 ? 450 + earnedStars * 190 : 520);
    }

    const on = (act, fn) => { const b = app.querySelector(`[data-act="${act}"]`); if (b) b.onclick = fn; };
    on("home", renderHome);
    on("levels", renderLevels);
    on("wrong", () => renderWrongBook(false));
    on("honors", renderHonors);
    on("cards", () => { activePull = null; renderCards(false); });
    on("share-poster", () => openSharePosterModal({ mode: "analytics", headline: `${headline} · 正确率 ${acc}%` }));
    window.scrollTo(0, 0);
    on("retry", () => startLevel(g.eraId));
    on("next", () => startLevel(ERAS[ERAS.findIndex((e) => e.id === g.eraId) + 1].id));
    on("again", () => {
      const all = shuffle(allIds());
      startGame({ mode: g.mode, queue: g.mode === "random" ? all.slice(0, RANDOM_COUNT) : all });
    });
    on("exam-again", () => startGame({ mode: "exam", examKey: g.examKey, queue: buildExam(g.examKey) }));
    on("practice-again", () => startGame({
      mode: "practice", practiceType: g.practiceType,
      queue: g.practiceType === "fresh" ? pickFreshQueue() : shuffle(idsWhere((q) => q.type === g.practiceType)).slice(0, PRACTICE_COUNT),
    }));
  }

  // ---------- 错题本与重点收藏夹（双标签 + 搜索 + 筛选 + 自测遮答案） ----------
  function renderWrongBook(preserveScroll = false, focusSearch = false, skipFx = false) {
    const keepY = preserveScroll ? window.scrollY : 0;
    stopTimer();
    game = null;
    fb().setScene("home");
    if (!preserveScroll && !focusSearch && !skipFx) playPageTransition();
    const isFavTab = wrongFilter.tab === "fav";
    const wrongIds = Object.keys(store.wrong).sort((a, b) => store.wrong[b] - store.wrong[a]).map((id) => positions.get(id));
    const favIds = Array.from(bookmarks).map((id) => positions.get(id)).filter((i) => i != null);
    const sourceIds = isFavTab ? favIds : wrongIds;
    const kw = (wrongFilter.query || "").trim().toLowerCase();

    const filtered = sourceIds.filter((i) => {
      const q = QUESTIONS[i];
      if (wrongFilter.era !== "all" && q.era !== wrongFilter.era) return false;
      if (wrongFilter.type !== "all" && q.type !== wrongFilter.type) return false;
      return !kw || matchesSearch(q, kw, questionSearchText);
    });

    const eraChips = `<button class="chip ${wrongFilter.era === "all" ? "on" : ""}" data-fera="all">全部朝代 (${sourceIds.length})</button>` +
      ERAS.map((e) => {
        const cnt = sourceIds.filter((i) => QUESTIONS[i].era === e.id).length;
        return cnt ? `<button class="chip ${wrongFilter.era === e.id ? "on" : ""}" data-fera="${e.id}">${e.name} (${cnt})</button>` : "";
      }).join("");

    const typeChips = `<button class="chip ${wrongFilter.type === "all" ? "on" : ""}" data-ftype="all">全部题型</button>` +
      ["single", "multi", "judge", "material"].map((t) => {
        const cnt = sourceIds.filter((i) => QUESTIONS[i].type === t).length;
        return cnt ? `<button class="chip ${wrongFilter.type === t ? "on" : ""}" data-ftype="${t}">${TYPE_NAME[t]} (${cnt})</button>` : "";
      }).join("") +
      `<button class="chip ${wrongFilter.hideAns ? "on" : ""}" data-toggle-mask="1">${wrongFilter.hideAns ? "✓ 自测遮答案" : "自测遮答案"}</button>`;

    const dueIds = srsDueIds();
    const upcomingCnt = srsUpcomingCount();
    const srsBanner = !isFavTab ? `
      <section class="srs-card">
        <div class="srs-info">
          <strong>艾宾浩斯遗忘曲线 · 智能复习</strong>
          <small>按 +1天 / +3天 / +7天 自动排期 · 今日到期 <b>${dueIds.length}</b> 题 · 后续排期 ${upcomingCnt} 题 · 已巩固 ${store.srsMastered || 0} 题</small>
        </div>
        <button type="button" class="btn" data-start-srs="1" ${dueIds.length === 0 ? "disabled" : ""}>${dueIds.length ? `立即复习 (${dueIds.length}) →` : "今日已清零 ✓"}</button>
      </section>` : "";

    app.innerHTML = `
      ${topbar("错题与收藏")}
      ${srsBanner}
      <div class="tab-bar">
        <button class="tab-btn ${!isFavTab ? "on" : ""}" data-wtab="wrong">错题本 (${wrongIds.length})</button>
        <button class="tab-btn ${isFavTab ? "on" : ""}" data-wtab="fav">重点收藏 (${favIds.length})</button>
      </div>
      ${sourceIds.length ? `
        <div class="btn-row" style="margin:0 0 12px;justify-content:flex-start">
          <button class="btn" data-act="practice" ${filtered.length ? "" : "disabled"}>专项重练（${Math.min(filtered.length, 20)} 题）</button>
          <button class="btn secondary" data-act="export-notes">📄 导出背诵讲义</button>
          <button class="btn secondary" data-act="clear">${isFavTab ? "清空收藏夹" : "清空错题本"}</button>
        </div>
        <input class="search-input" id="wb-search" type="search" value="${esc(wrongFilter.query)}" placeholder="搜索关键词（如：唐律、保辜、商鞅、大明律）…" />
        <div class="filter-bar">${eraChips}</div>
        <div class="filter-bar">${typeChips}</div>
        ${filtered.length ? filtered.map((i) => {
          const q = QUESTIONS[i];
          return `<div class="wrong-item" data-qid="${q.id}">
            <div class="wrong-head">
              <div class="meta">${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]}${!isFavTab ? ` · 答错 ${store.wrong[q.id]} 次` : " · 已收藏"}</div>
              <button class="mini-remove" data-rm="${q.id}">${isFavTab ? "取消收藏" : "移出"}</button>
            </div>
            ${q.material ? `<blockquote class="material small">${esc(q.material)}</blockquote>` : ""}
            <div class="q">${esc(q.q)}</div>
            ${wrongFilter.hideAns ? `<button class="reveal-mask" data-unmask="1">点击揭晓答案与解析</button>` : ""}
            <div class="wrong-ans" ${wrongFilter.hideAns ? 'style="display:none"' : ""}>
              <div class="a">✔ ${esc(answerText(q))}</div>
              <div class="e">${esc(q.explain)}${cite(q)}</div>
            </div>
          </div>`;
        }).join("") : `<div class="empty">当前筛选条件下暂无题目。</div>`}
      ` : `<div class="empty">${isFavTab ? "暂无收藏题目，答题时点击右上角“☆ 收藏”即可加入！" : "暂无错题，去闯关试试吧！"}</div>`}`;

    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const srsBtn = app.querySelector("[data-start-srs]");
    if (srsBtn) srsBtn.onclick = () => {
      const qList = srsDueIds();
      if (qList.length) startGame({ mode: "practice", practiceType: "srs", queue: qList });
    };
    app.querySelectorAll("[data-wtab]").forEach((b) => {
      b.onclick = () => { wrongFilter.tab = b.dataset.wtab; wrongFilter.era = "all"; wrongFilter.type = "all"; renderWrongBook(false, false, true); };
    });
    const searchEl = app.querySelector("#wb-search");
    if (searchEl) {
      if (focusSearch) restoreSearchFocus("#wb-search");
      bindSmoothSearch(searchEl, (val) => {
        wrongFilter.query = val;
        renderWrongBook(false, true, true);
      });
    }
    const p = app.querySelector('[data-act="practice"]');
    if (p) p.onclick = () => {
      if (filtered.length) startGame({ mode: isFavTab ? "fav" : "review", queue: shuffle(filtered.slice(0, 20)) });
    };
    const exBtn = app.querySelector('[data-act="export-notes"]');
    if (exBtn) exBtn.onclick = () => openNotesExportModal(isFavTab ? "fav" : "wrong");
    const c = app.querySelector('[data-act="clear"]');
    if (c) c.onclick = () => showConfirm({
      title: isFavTab ? "清空收藏夹" : "清空错题本",
      message: `确定清空全部 ${sourceIds.length} 道${isFavTab ? "收藏题目" : "错题"}吗？此操作不可撤销。`,
      confirmText: "确定清空",
      onConfirm: () => {
        if (isFavTab) { bookmarks.clear(); store.bookmarks = []; }
        else store.wrong = {};
        save();
        renderWrongBook(false, false, true);
      },
    });
    app.querySelectorAll("[data-fera]").forEach((b) => {
      b.onclick = () => { wrongFilter.era = b.dataset.fera; renderWrongBook(false, false, true); };
    });
    app.querySelectorAll("[data-ftype]").forEach((b) => {
      b.onclick = () => { wrongFilter.type = b.dataset.ftype; renderWrongBook(false, false, true); };
    });
    const mBtn = app.querySelector("[data-toggle-mask]");
    if (mBtn) mBtn.onclick = () => { wrongFilter.hideAns = !wrongFilter.hideAns; renderWrongBook(true); };
    app.querySelectorAll("[data-unmask]").forEach((b) => {
      b.onclick = () => { const box = b.nextElementSibling; if (box) box.style.display = ""; b.remove(); };
    });
    app.querySelectorAll("[data-rm]").forEach((b) => {
      b.onclick = () => {
        if (isFavTab) { bookmarks.delete(b.dataset.rm); store.bookmarks = Array.from(bookmarks); }
        else delete store.wrong[b.dataset.rm];
        save();
        renderWrongBook(true);
      };
    });
    window.scrollTo(0, keepY);
  }

  // ---------- 触屏左滑切下一题 ----------
  let touchStartX = 0, touchStartY = 0;
  document.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!game || activeModal || game.userPaused || game.mode === "timed" || game.mode === "exam") return;
    if (!game.answeredThis || game.moving || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (dx < -68 && Math.abs(dy) < 48) {
      const nb = app.querySelector(".next-btn:not(:disabled)");
      if (nb) nb.click();
    }
  }, { passive: true });

  // ---------- 键盘快捷键 ----------
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModal) { closeModal(); return; }
      if (game && game.userPaused) { toggleTimedPause(false); return; }
    }
    if (activeModal) return;
    if (!game && e.key === "Enter" && !e.repeat && e.target === document.body) {
      const begin = app.querySelector(".begin");
      if (begin) { e.preventDefault(); begin.click(); }
    }
    if (!game || game.userPaused) return;
    if (e.repeat && /^(Enter| |[1-4a-d])$/i.test(e.key)) { e.preventDefault(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const k = e.key.toUpperCase();
    let pos = ["1", "2", "3", "4"].indexOf(k);
    if (pos < 0) pos = KEYS.indexOf(k);
    if (pos >= 0 && (game.mode === "exam" || !game.answeredThis)) {
      const btns = app.querySelectorAll(".opt:not(.eliminated)");
      if (btns[pos]) btns[pos].click();
    } else if (e.key === "Enter" || e.key === " ") {
      if (e.target.closest && e.target.closest(".back,.pref-btn,.opt,.ebtn,.qtool")) return;
      if (game.mode === "exam") {
        const nextBtn = app.querySelector("[data-exam-next]");
        const subBtn = app.querySelector("[data-exam-submit]");
        if (nextBtn) { e.preventDefault(); nextBtn.click(); }
        else if (subBtn) { e.preventDefault(); subBtn.click(); }
        return;
      }
      const begin = app.querySelector(".phase-card .begin");
      if (begin) { e.preventDefault(); begin.click(); return; }
      const sb = app.querySelector(".submit-btn:not(:disabled)");
      const nb = app.querySelector(".next-btn:not(:disabled)");
      if (!game.answeredThis && sb) { e.preventDefault(); sb.click(); }
      else if (game.answeredThis && nb) { e.preventDefault(); nb.click(); }
    }
  });

  // ---------- PWA 离线支持与自动刷新更新 ----------
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    const workers = navigator.serviceWorker;
    let refreshing = false;
    let current = workers.controller;
    workers.addEventListener("controllerchange", () => {
      if (!current) { current = workers.controller; return; }
      if (refreshing || !workers.controller) return;
      refreshing = true;
      location.reload();
    });
    window.addEventListener("load", async () => {
      try {
        const reg = await workers.register("sw.js", { updateViaCache: "none" });
        const check = () => { if (!document.hidden && navigator.onLine) reg.update().catch(() => {}); };
        window.addEventListener("online", check);
        let poll;
        const syncPolling = () => {
          clearInterval(poll);
          if (!document.hidden) poll = setInterval(check, 300000);
        };
        document.addEventListener("visibilitychange", () => { syncPolling(); check(); });
        syncPolling();
      } catch (_) { /* local HTTP without service workers */ }
    });
  }

  save();
  renderHome();
})();
