// 古风五声 BGM 合成器 + 交互音效 + 分级震感（支持 Android 原生震动桥与浏览器 Vibration API）
(() => {
  "use strict";

  const PREF_KEY = "fazhi-prefs-v1";
  const defaultPrefs = { bgm: true, sfx: true, haptic: true };
  let prefs;
  try {
    prefs = Object.assign({}, defaultPrefs, JSON.parse(localStorage.getItem(PREF_KEY) || "{}"));
  } catch (e) {
    prefs = Object.assign({}, defaultPrefs);
  }
  const savePrefs = () => {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  };

  let ctx = null;
  let masterBgm = null;
  let masterSfx = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let paused = document.hidden;
  const effects = new Set();
  function delay(fn, ms) {
    const id = setTimeout(() => {
      effects.delete(id);
      if (!paused && prefs.sfx) fn();
    }, ms);
    effects.add(id);
  }
  function cancel() {
    effects.forEach(clearTimeout);
    effects.clear();
  }
  let unlocked = false;

  // D 大调五声音阶频率（宫 D4, 商 E4, 角 F#4, 徵 A4, 羽 B4 及其高低八度）
  const N = {
    D3: 146.83, E3: 164.81, Fs3: 185.00, A3: 220.00, B3: 246.94,
    D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440.00, B4: 493.88,
    D5: 587.33, E5: 659.25, Fs5: 739.99, A5: 880.00,
  };

  // 舒缓书院古风 32 拍循环旋律：[主旋律音符或null, 低音伴奏或null]
  const MELODY = [
    [N.A4, N.D3], [null, null], [N.Fs4, null], [N.E4, null],
    [N.D4, N.A3], [null, null], [N.E4, null],  [N.Fs4, null],
    [N.A4, N.B3], [null, null], [N.B4, null],  [N.A4, null],
    [N.Fs4, N.Fs3],[null, null],[N.E4, null],  [null, null],
    [N.D5, N.D3], [null, null], [N.B4, null],  [N.A4, null],
    [N.Fs4, N.A3],[null, null], [N.A4, null],  [N.B4, null],
    [N.A4, N.E3], [null, null], [N.Fs4, null], [N.E4, null],
    [N.D4, N.D3], [null, null], [null, N.A3],  [null, null],
  ];

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }
      masterBgm = ctx.createGain();
      masterBgm.gain.value = prefs.bgm ? 0.16 : 0;
      masterBgm.connect(ctx.destination);

      masterSfx = ctx.createGain();
      masterSfx.gain.value = prefs.sfx ? 0.45 : 0;
      masterSfx.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  // 模拟古筝/古琴拨弦音色
  function pluck(freq, dur, vol, dest, bright = 1800, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now); // 八度泛音

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(bright, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  // 柔和钟鼓/木鱼击打音色
  function drum(startFreq, endFreq, dur, vol, dest) {
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  // 由音频时钟安排起音。跳过主线程阻塞期间错过的拍子，避免补拍堆叠。
  function startBgmLoop() {
    if (bgmTimer || !prefs.bgm || paused) return;
    const c = ensureCtx();
    if (!c) return;
    masterBgm.gain.setTargetAtTime(0.16, c.currentTime, 0.12);
    let beat = c.currentTime + 0.03;
    function schedule() {
      if (paused || c.state !== "running") return;
      if (beat < c.currentTime) beat = c.currentTime + 0.02;
      if (beat > c.currentTime + 0.19) return;
      const i = bgmStep % MELODY.length;
      const [lead, bass] = MELODY[i];
      const alternate = bgmStep >= MELODY.length;
      if (lead) pluck(lead, 1.85, i % 4 ? 0.26 : 0.32, masterBgm, alternate ? 1300 : 1700, beat);
      if (bass) pluck(bass, 2.6, 0.22, masterBgm, 700, beat);
      if (alternate && i % 8 === 5) pluck(N.A3, 1.25, 0.15, masterBgm, 900, beat);
      bgmStep = (bgmStep + 1) % (2 * MELODY.length);
      beat += 0.68;
    }
    schedule();
    bgmTimer = setInterval(schedule, 100);
  }

  function stopBgmLoop() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (ctx && masterBgm) masterBgm.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
  }

  // 首次用户交互解锁音频
  function unlock() {
    if (paused) return;
    if (unlocked) {
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      return;
    }
    unlocked = true;
    ensureCtx();
    if (prefs.bgm) startBgmLoop();
  }
  ["pointerdown", "touchstart", "keydown"].forEach((ev) => {
    window.addEventListener(ev, unlock, { passive: true });
  });

  function pause(hidden) {
    paused = hidden;
    if (hidden) {
      cancel();
      stopBgmLoop();
      if (ctx) {
        masterSfx.gain.value = 0;
        ctx.suspend().catch(() => {});
      }
    } else if (unlocked) {
      if (ctx) {
        masterSfx.disconnect();
        masterSfx = ctx.createGain();
        masterSfx.gain.value = prefs.sfx ? 0.45 : 0;
        masterSfx.connect(ctx.destination);
        ctx.resume().catch(() => {});
      }
      startBgmLoop();
    }
  }

  // ---------- 交互音效 ----------
  function playSfx(kind, combo = 1) {
    if (paused || !prefs.sfx) return;
    const c = ensureCtx();
    if (!c || !masterSfx) return;

    if (kind === "open") {
      const tones = [N.D3, N.A3, N.E4, N.D4, N.Fs4, N.B3, N.A4];
      const root = tones[combo-1] || N.D4;
      pluck(root, .75, .32, masterSfx, 1450);
      delay(() => pluck(root * 1.5, .7, .23, masterSfx, 1900), 95);
    } else if (kind === "tap") {
      drum(520, 240, 0.055, 0.22, masterSfx);
    } else if (kind === "select") {
      drum(580, 256, .044, .18, masterSfx);
      pluck(N.A4, .15, .22, masterSfx, 2100);
    } else if (kind === "correct") {
      // 连对越高，和弦音高微微抬升
      const shift = [1, 1.125, 1.25, 1.5][Math.min(combo - 1, 3)];
      pluck(N.D4 * shift, 0.45, 0.35, masterSfx, 2400);
      delay(() => pluck(N.A4 * shift, 0.65, 0.34, masterSfx, 2600), 66);
      if (combo >= 3) {
        delay(() => pluck(N.D5 * shift, 0.75, 0.28, masterSfx, 2800), 124);
      }
    } else if (kind === "wrong") {
      drum(185, 82, 0.22, 0.55, masterSfx);
      delay(() => drum(145, 68, 0.24, 0.45, masterSfx), 110);
    } else if (kind === "stamp") {
      drum(130, 48, 0.28, 0.75, masterSfx);
      pluck(N.D3, 0.7, 0.22, masterSfx, 600);
    } else if (kind === "star") {
      pluck(N.A4, 0.35, 0.3, masterSfx, 2600);
      delay(() => pluck(N.D5, 0.45, 0.32, masterSfx, 2800), 70);
    } else if (kind === "win") {
      [N.D4, N.Fs4, N.A4, N.D5].forEach((f, i) => {
        delay(() => pluck(f, 0.9, 0.34, masterSfx, 2600), i * 105);
      });
    } else if (kind === "tick") {
      drum(880, 620, 0.04, 0.2, masterSfx);
    }
  }

  // ---------- 震感反馈 ----------
  function vibrate(kind) {
    if (paused || !prefs.haptic) return;
    // 优先调用 Android APK 注入的原生震动桥（兼容性远高于 WebView 的 navigator.vibrate）
    if (window.AndroidHaptics && typeof window.AndroidHaptics.trigger === "function") {
      try { window.AndroidHaptics.trigger(kind); return; } catch (e) {}
    }
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      const patterns = {
        tap: 12,
        select: 18,
        correct: [20, 45, 30],
        wrong: [32, 45, 42],
        stamp: 55,
        star: 22,
        win: [25, 45, 25, 45, 65],
        tick: 10,
      };
      try { navigator.vibrate(patterns[kind] || 15); } catch (e) {}
    }
  }

  // ---------- 触碰水墨涟漪 ----------
  function spawnRipple(el, ev) {
    if (!el || el.disabled) return;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.15;
    const x = (ev && ev.clientX ? ev.clientX - rect.left : rect.width / 2) - size / 2;
    const y = (ev && ev.clientY ? ev.clientY - rect.top : rect.height / 2) - size / 2;
    const dot = document.createElement("span");
    dot.className = "ink-ripple";
    dot.style.width = dot.style.height = size + "px";
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    el.appendChild(dot);
    setTimeout(() => dot.remove(), 520);
  }

  // 答对粒子微爆
  function spawnSparks(anchorEl) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const cx = rect.left + Math.min(32, rect.width / 2);
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
      const dist = 21 + Math.random() * 14;
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 620);
    }
  }

  // 全局绑定按钮/卡片/选项的触碰反馈（涟漪 + 轻触音效 + 轻震）
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) spawnRipple(btn, e);
  }, { passive: true });
  // 滑动列表不触发音效与震动，仅在点击成立时反馈。
  document.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled || btn.dataset.pref) return;
    const option = btn.classList.contains("opt");
    if (document.querySelector(".progress.timer") && (btn.classList.contains("submit-btn") || (option && !document.querySelector(".submit-btn")))) return;
    vibrate(option ? "select" : "tap");
    playSfx(option ? "select" : "tap");
  }, true);

  window.FZ_FEEDBACK = {
    prefs, pause, cancel,
    playSfx,
    vibrate,
    spawnSparks,
    toggle(key) {
      prefs[key] = !prefs[key];
      savePrefs();
      if (!prefs.sfx) cancel();
      if (key === "bgm") {
        if (prefs.bgm) { unlock(); startBgmLoop(); }
        else stopBgmLoop();
      } else if (key === "sfx" && masterSfx && ctx) {
        masterSfx.gain.setTargetAtTime(prefs.sfx ? 0.45 : 0.0001, ctx.currentTime, 0.05);
      }
      if (prefs.haptic) vibrate("tap");
      return prefs[key];
    },
    cue(kind, combo = 1) {
      playSfx(kind, combo);
      vibrate(kind);
    },
  };
})();
