(() => {
  "use strict";

  const STORE_KEY = "fazhi-quiz-v1";
  const TIMED_SECONDS = 90;
  const RANDOM_COUNT = 10;

  const PRACTICE_COUNT = 10;

  const KEYS = ["A", "B", "C", "D"];
  const TYPE_NAME = { single: "单选", multi: "多选", judge: "判断", material: "材料", fresh: "新题" };
  const EXAMS = {
    fakao: { name: "法考风格模拟卷", tag: "fakao", single: 20, multi: 10, desc: "仿国家统一法律职业资格考试“中国法律史”：单选 20 题（每题 1 分，含材料题）、多选 10 题（每题 2 分，错选、漏选均不得分）。" },
    kaoyan: { name: "法硕风格模拟卷", tag: "kaoyan", single: 20, multi: 10, desc: "仿法律硕士联考“中国法制史”：单选 20 题（每题 1 分，含材料题）、多选 10 题（每题 2 分，多选、少选、错选均不得分）。" },
  };

  const app = document.getElementById("app");
  const fb = () => window.FZ_FEEDBACK || {
    prefs: { bgm: false, sfx: false, haptic: false },
    cue: () => {}, playSfx: () => {}, vibrate: () => {}, spawnSparks: () => {}, toggle: () => false,
  };

  // ---------- 规范化题库 ----------
  QUESTIONS.forEach((q) => {
    if (!q.type) q.type = Array.isArray(q.answer) ? "multi" : "single";
    if (q.type === "multi" && Array.isArray(q.answer)) q.answer = q.answer.slice().sort((a, b) => a - b);
    if (!q.tags) q.tags = [];
  });

  // ---------- 存档 ----------
  const defaultStore = () => ({
    unlocked: 1, stars: {}, best: { random: 0, timed: 0, fakao: 0, kaoyan: 0 },
    wrong: {}, totalAnswered: 0, totalCorrect: 0,
  });
  let store;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    store = Object.assign(defaultStore(), saved);
    store.best = Object.assign(defaultStore().best, saved.best || {});
  } catch (e) { store = defaultStore(); }
  // L000–L299 永久对应 v1.1.0 原数组位置，新题使用独立编号。
  const positions = new Map(QUESTIONS.map((q, i) => [q.id, i]));
  const freshIds = () => idsWhere(q => q.id.startsWith("N"));
  const wrong = {};
  for (const [key, count] of Object.entries(store.wrong || {})) {
    const id = /^\d+$/.test(key) ? "L" + key.padStart(3, "0") : key;
    if (positions.has(id) && Number.isSafeInteger(count) && count > 0) wrong[id] = count;
  }
  store.wrong = wrong;
  const valid = (v, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0;
  store.unlocked = valid(store.unlocked, ERAS.length) || 1;
  store.totalAnswered = valid(store.totalAnswered);
  store.totalCorrect = valid(store.totalCorrect, store.totalAnswered);
  const stars = {};
  for (const era of ERAS) stars[era.id] = valid((store.stars || {})[era.id], 3);
  store.stars = stars;
  for (const k of Object.keys(store.best)) store.best[k] = valid(store.best[k]);
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
    catch (_) { document.body.classList.add("unsaved"); }
  };
  function tally(record, mode) {
    const id = QUESTIONS[record.qi].id;
    store.totalAnswered++;
    if (record.right) {
      store.totalCorrect++;
      if (mode === "review") delete store.wrong[id];
    } else store.wrong[id] = (store.wrong[id] || 0) + 1;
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
  const allIds = () => QUESTIONS.map((_, i) => i);
  const idsWhere = (fn) => QUESTIONS.map((q, i) => (fn(q) ? i : -1)).filter((i) => i >= 0);
  const idsOfEra = (eraId) => idsWhere((q) => q.era === eraId);
  const starText = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const answerText = (q) => Array.isArray(q.answer)
    ? q.answer.map((i) => q.options[i]).join("；") : q.options[q.answer];
  const isCorrect = (q, sel) => {
    if (q.type === "multi") {
      const s = Array.from(sel).sort((a, b) => a - b);
      return s.length === q.answer.length && s.every((v, i) => v === q.answer[i]);
    }
    return sel === q.answer;
  };
  const countType = (t) => QUESTIONS.filter((q) => q.type === t).length;

  const rankOf = (acc) => {
    if (acc >= 95) return { title: "一代法家", msg: "律令格式了然于胸，堪比商鞅、沈家本。" };
    if (acc >= 80) return { title: "刑部尚书", msg: "法制源流洞若观火，可执掌天下刑名。" };
    if (acc >= 60) return { title: "大理寺卿", msg: "根基扎实，再温习几遍便可登堂入室。" };
    if (acc >= 40) return { title: "县衙主簿", msg: "略通律意，建议翻翻错题本。" };
    return { title: "刑名学徒", msg: "法海无涯，从《法经》读起吧。" };
  };

  // ---------- 定时器与延时管理 ----------
  let game = null;
  let timerId = null;
  let pendingTimers = [];
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      pendingTimers = pendingTimers.filter((t) => t !== id);
      fn();
    }, ms);
    pendingTimers.push(id);
    return id;
  };
  const clearPending = () => {
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers = [];
  };
  const stopTimer = () => {
    if (timerId) { clearInterval(timerId); timerId = null; }
    clearPending();
    window.scrollTo(0, 0);
    document.querySelectorAll(".spark,.float-score").forEach(el => el.remove());
    if (fb().cancel) fb().cancel();
  };

  // ---------- 音效/震动控制条 ----------
  const glyphs = {
    bgm: "M9 17V5l11-2v12M9 8l11-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    sfx: "M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14",
    haptic: "M7 4h10v16H7zM3.5 7v10M20.5 7v10M11 17h2",
    levels: "M2 19h20L15 6l-4 7-3-5zM12 11l3 2 2-3M15 6V2h6l-2 2 2 2z",
    random: "M3 7l14-4 4 14-14 4zM8 10h.6m6-2h.6M12 12h.6m-2.6 4h.6m5.4-2h.6",
    timed: "M9 2h6M12 2v3M18 7l2-2M12 9v5l3-2M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
    exam: "M14 4H4v17h15v-9M8 8h3m-3 9h8m-6-4 1-3 8-8 2.5 2.5-8 8z",
    types: "M3 4h7v7H3zM14 14h7v7h-7zM17.5 2.5l4.5 4.5-4.5 4.5L13 7zM3 14h7v7H3z",
    wrong: "M4 4h16v16H4zM8 4v16M12 9l5 5m0-5-5 5",
    fresh: "M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10zM4 2v4M2 4h4",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
    arrow: "M3 12h17m-7-7 7 7-7 7",
  };
  function icon(name) {
    return '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + glyphs[name] + '"/></svg>';
  }
  function prefControls(extraClass = "") {
    const p = fb().prefs;
    return `<div class="pref-bar ${extraClass}">
      ${[["bgm","背景音乐"],["sfx","交互音效"],["haptic","触控震感"]].map(([k,label]) =>
        `<button class="pref-btn ${p[k] ? "on" : "off"}" data-pref="${k}" title="${label}" aria-label="${label}">${icon(k)}</button>`).join("")}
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
  }
  const topbar = (title, backText = "← 返回") =>
    `<div class="topbar"><button class="back">${backText}</button><span class="title">${esc(title)}</span>${prefControls()}</div>`;

  // 仅在揭晓后补充年代或规则脉络，避免在作答前泄题。
  const sequences = [
    [["L000","N1","N2"], ["前536年 郑铸刑书","前513年 晋铸刑鼎"]],
    [["L090","L113","N10","N13","N18","L087"], ["汉 具律第六","魏 刑名居首","晋 增法例","北齐 合为名例"]],
    [["L086","L114","N14","N15"], ["北齐 重罪十条","隋 十恶","唐 沿用十恶"]],
    [["L138","N19","N20"], ["手足 10日","他物 20日","刃及汤火 30日","折骨等 50日"]],
    [["L132","L174","N25","N26"], ["唐 大中统类","后周 显德刑统","宋 宋刑统"]],
    [["L264","N40","N42"], ["1908 钦定宪法大纲","1911 十九信条","1912 临时约法","1914 民国约法"]]
  ];
  function timeline(q) {
    const entry = sequences.find(([ids]) => ids.includes(q.id));
    if (!entry) return "";
    return '<ol class="sequence">' + entry[1].map((step,i) =>
      '<li style="animation-delay:' + i * 90 + 'ms">' + esc(step) + '</li>').join("") + '</ol>';
  }

  // ---------- 首页 ----------
  function renderHome() {
    stopTimer();
    game = null;
    const acc = store.totalAnswered ? Math.round((store.totalCorrect / store.totalAnswered) * 100) : 0;
    const totalStars = Object.values(store.stars).reduce((s, n) => s + n, 0);
    const modes = [
      ["random", "随机挑战", "抽取 10 题 · 连对加分"],
      ["timed", "限时竞速", "90 秒 · 答错扣 5 秒"],
      ["exam", "模拟考试", "法考 / 法硕 · 30 题"],
      ["types", "题型专练", "四类题型 · 自选练习"],
      ["fresh", "新题专练", freshIds().length + " 道新题 · 随机抽 10 题"],
      ["wrong", "错题本", Object.keys(store.wrong).length + " 道待复习"],
    ];
    app.innerHTML = `
      <div class="cover">
        <section class="hero">
          ${document.getElementById("landscape").innerHTML}
          <div class="mast"><span>中国法制史</span>${prefControls("home-prefs")}</div>
          <h1 aria-label="法鉴千年"><span>法鉴</span><span>千年</span></h1>
        </section>
        <div class="stats-bar">
          <span><b>${QUESTIONS.length}</b>题库</span>
          <span><b>${store.totalAnswered}</b>已答</span>
          <span><b>${acc}%</b>正确率</span>
          <span><b>${totalStars}<small> / ${ERAS.length * 3}</small></b>星级</span>
        </div>
        <nav class="menu" aria-label="选择玩法">
          <button class="campaign" data-act="levels">${icon("levels")}<span><strong>朝代闯关</strong><small>第 ${String(store.unlocked).padStart(2,"0")} 关 · ${ERAS[store.unlocked - 1].name} · ${runStatus(ERAS[store.unlocked - 1].id)}</small></span>${icon("arrow")}</button>
          ${modes.map(([key,name,desc],i) =>
            `<button class="tile" data-act="${key}" style="--i:${i}">${icon(key)}<strong>${name}</strong><small>${desc}</small></button>`).join("")}
        </nav>
        <div class="records"><span>最高分</span><span>随机挑战 <b>${store.best.random}</b></span><span>限时竞速 <b>${store.best.timed}</b></span></div>
      </div>`;
    bindPrefs();
    const on = (act, fn) => { app.querySelector(`[data-act="${act}"]`).onclick = fn; };
    on("fresh", () => startGame({ mode: "practice", practiceType: "fresh", queue: shuffle(freshIds()).slice(0, PRACTICE_COUNT) }));
    on("levels", renderLevels);
    on("random", () => startGame({ mode: "random", queue: shuffle(allIds()).slice(0, RANDOM_COUNT) }));
    on("timed", () => startGame({ mode: "timed", queue: shuffle(allIds()) }));
    on("exam", renderExamMenu);
    on("types", renderTypeMenu);
    on("wrong", renderWrongBook);
  }

  // ---------- 关卡地图 ----------
  function renderLevels() {
    game = null;
    stopTimer();
    app.innerHTML = `
      ${topbar("朝代闯关")}
      <p class="level-intro">全题答对解锁下一卷。随时暂离，进度自动保存。</p>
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
      ${store.legacy && store.legacy.unlocked > 1 ? `<p class="legacy">旧版十题挑战 · 曾解锁至第 ${valid(store.legacy.unlocked,7)} 关 · 共 ${ERAS.reduce((n,e)=>n+valid((store.legacy.stars||{})[e.id],3),0)} 星。全卷进度独立计算。</p>` : ""}`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelectorAll(".level:not(.locked)").forEach((btn) => {
      btn.onclick = () => startLevel(btn.dataset.era);
    });
  }
  // 全卷按题号保存。首轮未答题排在回练题之前，已答对题不重复计分。
  const list = x => Array.isArray(x) ? x : [];
  const allIn = era => idsOfEra(era).map(i => QUESTIONS[i].id);
  const oldRuns = store.runs || {};
  store.runs = {};
  if (!store.fullEdition) {
    store.legacy = { stars: store.stars, unlocked: store.unlocked };
    store.fullEdition = 1;
    store.stars = {};
    store.unlocked = 1;
  }
  for (const {id} of ERAS) {
    const r = oldRuns[id];
    if (!r) continue;
    const bank = allIn(id);
    const done = bank.filter(k => list(r.done).includes(k));
    const missed = bank.filter(k => list(r.missed).includes(k));
    const todo = bank.filter(k => !done.includes(k));
    const pending = [...new Set(list(r.pending).filter(k => todo.includes(k)))];
    pending.push(...todo.filter(k => !pending.includes(k)));
    pending.sort((a,b) => Number(missed.includes(a)) - Number(missed.includes(b)));
    store.runs[id] = { pending, done, missed, attempts: Math.max(valid(r.attempts),done.length+missed.length),
      score:valid(r.score), combo:valid(r.combo), maxCombo:valid(r.maxCombo) };
  }
  const previous = store.orders || {};
  store.orders = {};
  for (const q of QUESTIONS) {
    const a = list(previous[q.id]);
    if (a.length === q.options.length && new Set(a).size === a.length &&
        a.every(i => Number.isInteger(i) && i >= 0 && i < a.length)) store.orders[q.id] = a;
  }
  function nextOrder(q) {
    const last = store.orders[q.id];
    const order = shuffle(q.options.map((_, i) => i));
    if (last) {
      const answers = [].concat(q.answer);
      const changed = order.some((v,i) => answers.includes(v) !== answers.includes(last[i]));
      if (!changed && answers.length < order.length) {
        const a = order.findIndex(v => answers.includes(v));
        const b = order.findIndex(v => !answers.includes(v));
        [order[a],order[b]] = [order[b],order[a]];
      } else if (order.every((v,i) => v === last[i])) order.push(order.shift());
    }
    store.orders[q.id] = order;
    return order;
  }
  function runStatus(id) {
    const run = store.runs[id], total = allIn(id).length;
    if (!run) return '全卷 ' + total + ' 题';
    if (!run.pending.length) return '已通关 · ' + total + ' 题';
    return '已掌握 ' + run.done.length + ' / ' + total;
  }
  function startLevel(eraId) {
    if (ERAS.findIndex(e => e.id === eraId) >= store.unlocked) return;
    stopTimer();
    game = null;
    const era = eraOf(eraId), r = store.runs[eraId], theme = SCENES[eraId];
    const resume = r && r.pending.length > 0;
    const total = allIn(eraId).length;
    app.innerHTML = topbar("朝代闯关") + `
      <section class="prologue" style="--tone:${theme.ink}">
        <div class="print">${panorama(eraId)}
          <div class="caption"><small>第 ${String(ERAS.indexOf(era)+1).padStart(2,"0")} 卷</small>
          <h2>${era.name}</h2><b>${theme.title}</b></div>
        </div>
        <div class="words"><p>${theme.quote.length>13 ? theme.quote.replace("，","，<br>") : theme.quote}</p><cite>${theme.by}</cite></div>
        <div class="mission"><b>${runStatus(eraId)}</b>
          <p>${resume ? "还需答对 " + r.pending.length + " 题，已自动保存进度。" : "先答完全部题目，再补答错题。每题都答对一次即可通关。"}</p>
          <button class="btn begin">${resume ? "继续答题" : r ? "重考全卷" : "开始答题"}　→</button>
          <small>按首答正确率评星 · 90% 三星 · 75% 两星 · 其余一星</small>
        </div>
      </section>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderLevels;
    app.querySelector(".begin").onclick = () => {
      const run = resume ? r : {pending:shuffle(allIn(eraId)),done:[],missed:[],attempts:0,score:0,combo:0,maxCombo:0};
      store.runs[eraId] = run;
      startGame({mode:"level",eraId,run,total,queue:run.pending.map(k => positions.get(k)),
        correct:run.done.length,answered:run.attempts,score:run.score,combo:run.combo,maxCombo:run.maxCombo});
    };
    fb().playSfx("open", ERAS.indexOf(era)+1);
  }
  function gradeRun(r) {
    const ratio = (r.done.length - r.missed.length) / r.done.length;
    return ratio >= .9 ? 3 : ratio >= .75 ? 2 : 1;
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
    Object.assign(r,{score:g.score,combo:g.combo,maxCombo:g.maxCombo});
    if (!r.pending.length && r.done.length === g.total) {
      store.stars[g.eraId] = Math.max(store.stars[g.eraId] || 0,gradeRun(r));
      const index = ERAS.findIndex(e => e.id === g.eraId);
      store.unlocked = Math.max(store.unlocked, Math.min(ERAS.length,index+2));
    }
  }
  function countLabel(g) {
    const r = g.run;
    const left = r.pending.filter(id => !r.missed.includes(id)).length;
    return (left ? "首轮 " + (g.total-left+1) + " / " + g.total : "补答 · 剩 " + r.pending.length + " 题");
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
  function renderExamMenu() {
    stopTimer();
    app.innerHTML = `
      ${topbar("模拟考试")}
      <div class="notice">模拟卷由题库按考试风格组卷，<b>不是历年真题</b>。题目侧重各考试的常考点，便于熟悉题型与节奏。</div>
      <div class="modes">
        ${Object.entries(EXAMS).map(([k, c]) => `
          <button class="mode-card ${k === "fakao" ? "" : "gold"}" data-exam="${k}">
            <h3>${c.name}</h3><p>${c.desc}</p><p>最高分：${store.best[k]} / ${c.single + c.multi * 2}</p>
          </button>`).join("")}
      </div>`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    app.querySelectorAll("[data-exam]").forEach((b) => {
      b.onclick = () => startGame({ mode: "exam", examKey: b.dataset.exam, queue: buildExam(b.dataset.exam) });
    });
  }

  // ---------- 题型专练 ----------
  function renderTypeMenu() {
    stopTimer();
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
    app.querySelectorAll("[data-type]").forEach((b) => {
      b.onclick = () => {
        const ids = idsWhere((q) => q.type === b.dataset.type);
        if (!ids.length) return alert("该题型暂无题目");
        startGame({ mode: "practice", practiceType: b.dataset.type, queue: shuffle(ids).slice(0, PRACTICE_COUNT) });
      };
    });
  }

  // ---------- 开始游戏 ----------
  function startGame(opts) {
    stopTimer();
    game = Object.assign({
      idx: 0, score: 0, combo: 0, maxCombo: 0, correct: 0, answered: 0,
      timeLeft: TIMED_SECONDS, elapsed: 0, answeredThis: false,
      order: [], sel: new Set(), records: [],
    }, opts);
    game.start = performance.now();
    game.pausedAt = background ? game.start : null;
    if (["timed", "exam"].includes(game.mode)) timerId = setInterval(syncClock, 100);
    renderQuestion();
  }

  let background = document.hidden;
  let nativePaused = false;
  function syncClock() {
    if (!game || background) return;
    const seconds = Math.floor((performance.now() - game.start) / 1000);
    if (game.mode === "timed") {
      const left = Math.max(0, TIMED_SECONDS - seconds - (game.penalty || 0));
      if (left === game.timeLeft) return;
      game.timeLeft = left;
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
    background = hidden;
    if (fb().pause) fb().pause(hidden);
    if (!game) return;
    if (hidden) game.pausedAt = performance.now();
    else {
      game.start += performance.now() - game.pausedAt;
      game.pausedAt = null;
      syncClock();
    }
  }
  window.fzPause = value => { nativePaused = value; visibility(); };
  document.addEventListener("visibilitychange", visibility);
  window.fzBack = () => {
    if (app.querySelector(".hero")) return false;
    const back = app.querySelector(".back");
    if (back) back.click(); else renderHome();
    return true;
  };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  function updateTimer() {
    const barWrap = app.querySelector(".progress.timer");
    const bar = app.querySelector(".progress.timer > div");
    const label = app.querySelector(".time-left");
    const t = Math.max(0, game.timeLeft);
    if (bar) bar.style.width = (t / TIMED_SECONDS) * 100 + "%";
    if (label) {
      label.textContent = t + " 秒";
      label.classList.toggle("urgent", t <= 10);
    }
    if (barWrap) barWrap.classList.toggle("urgent", t <= 10);
  }

  // ---------- 题目 ----------
  function renderQuestion() {
    if (!game) return;
    if (game.mode === "timed" && game.idx >= game.queue.length) game.queue = game.queue.concat(shuffle(allIds()));
    const qi = game.queue[game.idx];
    const q = QUESTIONS[qi];
    window.scrollTo(0, 0);
    game.moving = false;
    game.answeredThis = false;
    game.sel = new Set();
    game.order = nextOrder(q);
    save();

    const modeName = {
      level: `闯关 · ${eraOf(game.eraId).name}`, random: "随机挑战", timed: "限时竞速", review: "错题重练",
      exam: game.examKey ? EXAMS[game.examKey].name : "", practice: `专练 · ${TYPE_NAME[game.practiceType] || ""}`,
    }[game.mode];
    let left;
    if (game.mode === "level") left = `<span class="coverage">${countLabel(game)}</span>`;
    else if (game.mode === "timed") left = `<span>剩余 <b class="time-left ${game.timeLeft <= 10 ? "urgent" : ""}">${game.timeLeft} 秒</b></span>`;
    else if (game.mode === "exam") left = `<span>第 ${game.idx + 1} / ${game.queue.length} 题 · 用时 <b class="time-left">${fmtTime(game.elapsed)}</b></span>`;
    else left = `<span>第 ${game.idx + 1} / ${game.queue.length} 题</span>`;
    const progress = game.mode === "timed"
      ? `<div class="progress timer ${game.timeLeft <= 10 ? "urgent" : ""}"><div style="width:${(game.timeLeft / TIMED_SECONDS) * 100}%"></div></div>`
      : `<div class="progress"><div style="width:${(game.run ? game.run.done.length / game.total : (game.idx+1) / game.queue.length) * 100}%"></div></div>`;
    const right = game.mode === "exam" ? "" : `<span>得分 <span class="score">${game.score}</span></span>`;
    const multi = q.type === "multi";

    app.innerHTML = `
      ${topbar(modeName, game.run ? "← 暂离" : "← 退出")}
      ${game.run ? ribbon(game.eraId) : ""}
      <div class="hud">${left}<span class="combo">${game.combo >= 2 && game.mode !== "exam" ? `连对 ×${game.combo}` : ""}</span>${right}</div>
      ${progress}
      <div class="qcard card-enter">
        <span class="era-tag">${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]}${multi ? "（选出所有正确项）" : ""}</span>
        ${q.material && game.mode !== "timed" && game.mode !== "exam" ? reenact(q) : ""}
        ${q.material ? `<blockquote class="material">${esc(q.material)}</blockquote>` : ""}
        <h2>${esc(q.q)}</h2>
        <div class="options">
          ${game.order.map((oi, pos) => `
            <button class="opt" data-oi="${oi}" ${multi ? 'aria-pressed="false"' : ""}>
              <span class="key">${q.type === "judge" ? (oi === 0 ? "✔" : "✘") : KEYS[pos]}</span><span>${esc(q.options[oi])}</span>
            </button>`).join("")}
        </div>
        ${multi ? `<div class="next-row"><button class="btn submit-btn" disabled>提交答案</button></div>` : ""}
        <div class="feedback" role="status"></div>
      </div>
      <p class="hint">键盘：1–4 或 A–D 选择${multi ? "（多选可多次选择）" : ""}，回车${multi ? "提交 / " : ""}进入下一题</p>`;

    bindPrefs();
    app.querySelector(".back").onclick = () => {
      if (game.run) { renderLevels(); return; }
      if (confirm("确定退出本局？未交卷的模拟考试不计入统计，其他模式已答的题目会保留记录。")) renderHome();
    };
    app.querySelectorAll(".opt").forEach((btn) => {
      btn.onclick = () => {
        const oi = Number(btn.dataset.oi);
        if (multi) {
          if (game.answeredThis) return;
          game.sel.has(oi) ? game.sel.delete(oi) : game.sel.add(oi);
          btn.setAttribute("aria-pressed", String(btn.classList.toggle("selected")));
          app.querySelector(".submit-btn").disabled = game.sel.size === 0;
        } else {
          answer(oi);
        }
      };
    });
    const sb = app.querySelector(".submit-btn");
    if (sb) sb.onclick = () => answer(game.sel);
  }

  function floatText(text, negative = false) {
    if (reduced()) return;
    const el = document.createElement("div");
    el.className = "float-score" + (negative ? " neg" : "");
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  function answer(sel) {
    if (!game || game.answeredThis || background) return;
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
    if (game.mode !== "exam") {
      tally(record, game.mode);
      if (right) {
        game.combo++;
        game.maxCombo = Math.max(game.maxCombo,game.combo);
        record.gain = (q.type === "multi" || q.type === "material" ? 150 : 100) + Math.min(100,(game.combo-1)*20);
        game.score += record.gain;
      } else game.combo = 0;
      if (game.run) recordLevel(game,q,right);
      save();
    }

    // 锁定所有选项并标出“已落子”选中态
    app.querySelectorAll(".opt").forEach((btn) => {
      btn.disabled = true;
      const v = Number(btn.dataset.oi);
      if (selSet.has(v)) btn.classList.add(game.mode === "exam" ? "selected" : "pending");
    });
    const sb = app.querySelector(".submit-btn");
    if (sb) sb.disabled = true;

    // 先确认选中，再切题。
    if (game.mode === "exam") {
      later(next, 190);
      return;
    }

    // 揭晓答案函数：非限时模式先给 短暂确认，限时模式 0ms 即时揭晓
    const reveal = () => {
      if (!game) return;
      const correctSet = new Set(Array.isArray(q.answer) ? q.answer : [q.answer]);
      let firstCorrectBtn = null;
      app.querySelectorAll(".opt").forEach((btn) => {
        const v = Number(btn.dataset.oi);
        btn.classList.remove("selected", "pending");
        if (correctSet.has(v)) {
          btn.classList.add("correct");
          if (!firstCorrectBtn) firstCorrectBtn = btn;
        } else if (selSet.has(v)) {
          btn.classList.add("wrong");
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
        if (game.run && game.run.done.length % 10 === 0) fb().playSfx("star");
        floatText(game.combo >= 3 ? `连对 ×${game.combo} · +${gain}` : `+${gain}`);
      } else {
        fb().cue("wrong");
        if (game.mode === "timed") { game.penalty = (game.penalty || 0) + 5; syncClock(); if (!game) return; floatText("-5 秒", true); }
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
        app.querySelector(".progress > div").style.width = (n/game.total*100) + "%";
      }

      if (game.mode === "timed") {
        if (game.timeLeft <= 0) { finishGame(); return; }
        later(() => { if (game && game.mode === "timed" && game.timeLeft > 0) next(); }, right ? 380 : 760);
        return;
      }

      const isLast = game.idx >= game.queue.length - 1;
      const milestone = game.run && right && !isLast && (game.run.done.length % 10 === 0);
      app.querySelector(".feedback").innerHTML = `
        <div class="explain"><b>${right ? (game.run && game.run.missed.includes(q.id) ? "✓ 补答通过" : milestone ? "✓ 已掌握 " + game.run.done.length + " 题！" : "✓ 答对了！") : game.run ? "答错了 · 本题将再次出现" : "✘ 答错了。"}</b>正确答案：${esc(answerText(q))}<br/>${esc(q.explain)}${timeline(q)}</div>
        <div class="next-row"><button class="btn next-btn" disabled>${isLast ? "查看结果" : game.run && game.run.missed.includes(game.run.pending[0]) ? "继续补答 →" : "下一题 →"}</button></div>`;
      const nb = app.querySelector(".next-btn");
      nb.onclick = next;
      if (nb.getBoundingClientRect().bottom > innerHeight) {
        const top = app.querySelector(".feedback").getBoundingClientRect().top;
        window.scrollBy(0, Math.max(0, Math.min(top - 12, nb.getBoundingClientRect().bottom - innerHeight + 22)));
      }
      later(() => { if (nb) nb.disabled = false; }, 180);
    };

    if (game.mode === "timed") reveal();
    else later(reveal, reduced() ? 0 : 105);
  }

  function next() {
    if (!game || game.moving || !game.answeredThis) return;
    game.moving = true;
    const button = app.querySelector(".next-btn");
    if (button) button.disabled = true;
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
      later(go, 110);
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
      extra = ribbon(g.eraId) + `<div class="stars-big">${[0,1,2].map(i =>
        `<span class="star" data-si="${i}">${i < earnedStars ? "★" : "☆"}</span>`).join("")}</div>
        <p class="msg">已掌握 ${g.total} 题 · 首答正确 ${g.total-g.run.missed.length} 题 · 补答 ${g.answered-g.total} 次</p>`;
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
      g.records.forEach(r => tally(r, g.mode));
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
          <div class="mine">✘ 你的答案：${esc(r.sel.map((i) => q.options[i]).join("；"))}</div>
          <div class="a">✔ 正确答案：${esc(answerText(q))}</div>
          <div class="e">${esc(q.explain)}</div>
        </div>`;
      }).join("") : `<p class="msg">全部正确，无可复盘！</p>`;
      actions = `<button class="btn" data-act="exam-again">再考一套</button><button class="btn secondary" data-act="home">返回首页</button>`;
    } else if (g.mode === "review") {
      headline = "错题重练完成";
      celebrated = acc >= 60;
      extra = `<p class="msg">答对的题目已移出错题本，剩余 ${Object.keys(store.wrong).length} 道。</p>`;
      actions = `<button class="btn" data-act="wrong">返回错题本</button><button class="btn secondary" data-act="home">返回首页</button>`;
    } else if (g.mode === "practice") {
      headline = `${TYPE_NAME[g.practiceType]}专练完成`;
      celebrated = acc >= 60;
      actions = `<button class="btn" data-act="practice-again">再练一组</button><button class="btn secondary" data-act="home">返回首页</button>`;
    }
    if (g.mode === "timed" && g.records.some(r => !r.right)) {
      review = '<h3 class="review-title">本局错题复盘</h3>' + g.records.filter(r => !r.right).map(r => {
        const q = QUESTIONS[r.qi];
        return '<div class="wrong-item">' + (q.material ? '<blockquote class="material small">' + esc(q.material) + '</blockquote>' : '') +
          '<div class="q">' + esc(q.q) + '</div><div class="mine">你的答案：' + esc(r.sel.map(i => q.options[i]).join("；")) +
          '</div><div class="a">正确答案：' + esc(answerText(q)) + '</div><div class="e">' + esc(q.explain) + '</div></div>';
      }).join("");
    }
    save();

    app.innerHTML = `
      <div class="mast"><span>本局结算</span>${prefControls("home-prefs")}</div>
      <section class="result">
        <h2 class="title">${esc(headline)}</h2>
        ${extra}
        <div class="rank-seal stamp-anim">${rank.title}</div>
        <div class="big" data-target="${bigScore}">0</div>
        <div class="grid">
          <div><b>${g.correct}/${g.answered}</b><span>答对 / 作答</span></div>
          <div><b>${acc}%</b><span>${g.run ? "首答正确率" : "正确率"}</span></div>
          <div><b>${g.mode === "exam" ? fmtTime(g.elapsed) : g.maxCombo}</b><span>${g.mode === "exam" ? "用时" : "最高连对"}</span></div>
        </div>
        <p class="msg">${rank.msg}</p>
        <div class="btn-row">${actions}</div>
      </section>
      ${review}`;
    bindPrefs();

    // 结算动画节奏：分数滚动 -> 印章落纸音效+震感 -> 星级逐颗点亮 -> 通关庆贺音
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
    on("wrong", renderWrongBook);
    on("retry", () => startLevel(g.eraId));
    on("next", () => startLevel(ERAS[ERAS.findIndex((e) => e.id === g.eraId) + 1].id));
    on("again", () => {
      const all = shuffle(allIds());
      startGame({ mode: g.mode, queue: g.mode === "random" ? all.slice(0, RANDOM_COUNT) : all });
    });
    on("exam-again", () => startGame({ mode: "exam", examKey: g.examKey, queue: buildExam(g.examKey) }));
    on("practice-again", () => startGame({
      mode: "practice", practiceType: g.practiceType,
      queue: shuffle(g.practiceType === "fresh" ? freshIds() : idsWhere(q => q.type === g.practiceType)).slice(0, PRACTICE_COUNT),
    }));
  }

  // ---------- 错题本 ----------
  function renderWrongBook() {
    stopTimer();
    const ids = Object.keys(store.wrong).sort((a, b) => store.wrong[b] - store.wrong[a]).map(id => positions.get(id));
    app.innerHTML = `
      ${topbar("错题本")}
      ${ids.length ? `
        <div class="btn-row" style="margin:0 0 20px">
          <button class="btn" data-act="practice">专项重练（${Math.min(ids.length, 20)} 题）</button>
          <button class="btn secondary" data-act="clear">清空错题本</button>
        </div>
        ${ids.map((i) => {
          const q = QUESTIONS[i];
          return `<div class="wrong-item">
            <div class="meta">${esc(eraOf(q.era).name)} · ${TYPE_NAME[q.type]} · 答错 ${store.wrong[q.id]} 次</div>
            ${q.material ? `<blockquote class="material small">${esc(q.material)}</blockquote>` : ""}
            <div class="q">${esc(q.q)}</div>
            <div class="a">✔ ${esc(answerText(q))}</div>
            <div class="e">${esc(q.explain)}</div>
          </div>`;
        }).join("")}
      ` : `<div class="empty">暂无错题，去闯关试试吧！</div>`}`;
    bindPrefs();
    app.querySelector(".back").onclick = renderHome;
    const p = app.querySelector('[data-act="practice"]');
    if (p) p.onclick = () => startGame({ mode: "review", queue: shuffle(ids.slice(0, 20)) });
    const c = app.querySelector('[data-act="clear"]');
    if (c) c.onclick = () => {
      if (confirm("确定清空全部错题吗？")) { store.wrong = {}; save(); renderWrongBook(); }
    };
  }

  // ---------- 键盘 ----------
  document.addEventListener("keydown", (e) => {
    if (!game && e.key === "Enter" && !e.repeat && e.target === document.body) {
      const begin = app.querySelector(".begin");
      if (begin) { e.preventDefault(); begin.click(); }
    }
    if (!game) return;
    if (e.repeat && /^(Enter| |[1-4a-d])$/i.test(e.key)) { e.preventDefault(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const k = e.key.toUpperCase();
    let pos = ["1", "2", "3", "4"].indexOf(k);
    if (pos < 0) pos = KEYS.indexOf(k);
    if (pos >= 0 && !game.answeredThis) {
      const btns = app.querySelectorAll(".opt");
      if (btns[pos]) btns[pos].click();
    } else if (e.key === "Enter" || e.key === " ") {
      if (e.target.closest && e.target.closest(".back,.pref-btn")) return;
      const sb = app.querySelector(".submit-btn:not(:disabled)");
      const nb = app.querySelector(".next-btn:not(:disabled)");
      if (!game.answeredThis && sb) { e.preventDefault(); sb.click(); }
      else if (game.answeredThis && nb) { e.preventDefault(); nb.click(); }
    }
  });

  // ---------- PWA 离线支持（仅在 http/https 下生效） ----------
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  renderHome();
})();
