// 古风多乐器多朝代音频合成引擎 + 14 种交互音效 + 分级震感（纯离线 Web Audio API）
(() => {
  "use strict";

  const PREF_KEY = "fazhi-prefs-v1";
  const defaultPrefs = {
    bgm: true,
    sfx: true,
    haptic: true,
    bgmVol: 0.72,
    sfxVol: 0.85,
    sfxStyle: "auto",  // "auto" 随界面主题切换 | "persona" 律动电子 | "guofeng" 新中式丝竹
    trackLock: "auto", // "auto" 随朝代/场景自动切曲，或锁定 "ost:<slug>" / 离线合成 key
    bgmStyle: "auto",  // "auto" 智能交响/奏鸣 | "symphony" 交响曲 | "sonata" 奏鸣曲 | "synth" 纯离线合成
  };
  let prefs;
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}");
    prefs = Object.assign({}, defaultPrefs, saved);
    prefs.bgmVol = Math.max(0, Math.min(1, Number.isFinite(prefs.bgmVol) ? prefs.bgmVol : defaultPrefs.bgmVol));
    prefs.sfxVol = Math.max(0, Math.min(1, Number.isFinite(prefs.sfxVol) ? prefs.sfxVol : defaultPrefs.sfxVol));
    if (typeof prefs.trackLock !== "string" || (prefs.trackLock !== "auto" && !prefs.trackLock.startsWith("ost:"))) prefs.trackLock = "auto";
    if (!["auto", "theme", "symphony", "sonata"].includes(prefs.bgmStyle)) prefs.bgmStyle = "auto";
    if (!["auto", "persona", "guofeng"].includes(prefs.sfxStyle)) prefs.sfxStyle = "auto";
  } catch (e) {
    prefs = Object.assign({}, defaultPrefs);
  }
  const savePrefs = () => {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  };

  // 30 首 48 kHz 立体声原声带：仅保留歌曲名字与主题
  const OST_TRACKS = {
    "overture-main":     { name: "律动山河", desc: "主题：千年法魂 · 首页序章", era: "home", kind: "theme" },
    "xianqin-theme":     { name: "铸鼎启律", desc: "主题：先秦 · 礼法初启", era: "xianqin", kind: "theme" },
    "qinhan-theme":      { name: "关山一统", desc: "主题：秦汉 · 律令一统", era: "qinhan", kind: "theme" },
    "weijin-theme":      { name: "雪竹清律", desc: "主题：魏晋 · 名理入律", era: "weijin", kind: "theme" },
    "suitang-theme":     { name: "贞观万象", desc: "主题：隋唐 · 礼法盛世", era: "suitang", kind: "theme" },
    "songyuan-theme":    { name: "汴水洗冤", desc: "主题：宋元 · 格物求真", era: "songyuan", kind: "theme" },
    "mingqing-theme":    { name: "紫禁衡平", desc: "主题：明清 · 律例衡平", era: "mingqing", kind: "theme" },
    "jindai-theme":      { name: "宪政晨曦", desc: "主题：近现代 · 法治曙光", era: "jindai", kind: "theme" },
    "timed-rush":        { name: "疾雷催征", desc: "主题：限时竞速 · 争分夺秒", era: "timed", kind: "theme" },
    "pop-theme":         { name: "法耀千年", desc: "主题：星河拾光", era: "home", kind: "pop", manualOnly: true },
    "pop-funk":          { name: "法律节拍", desc: "主题：午夜律动", era: "home", kind: "pop", manualOnly: true },
    "pop-city":          { name: "霓虹法影", desc: "主题：城光微醺", era: "home", kind: "pop", manualOnly: true },
    "pop-healing":       { name: "晨光法韵", desc: "主题：静谧书窗", era: "home", kind: "pop", manualOnly: true },
    "pop-kaze":          { name: "风起法庭", desc: "主题：长风自在", era: "home", kind: "pop", manualOnly: true },
    "pop-twindie":       { name: "岛屿晴光", desc: "主题：南风青衿", era: "home", kind: "pop", manualOnly: true },
    "pop-hkpop":         { name: "维港夜灯", desc: "主题：都会星河", era: "home", kind: "pop", manualOnly: true },
    "xianqin-symphony":  { name: "礼乐青铜", desc: "主题：先秦 · 礼乐风华", era: "xianqin", kind: "symphony" },
    "xianqin-sonata":    { name: "竹简古琴", desc: "主题：先秦 · 书卷清韵", era: "xianqin", kind: "sonata" },
    "qinhan-symphony":   { name: "咸阳铁律", desc: "主题：秦汉 · 帝国宏篇", era: "qinhan", kind: "symphony" },
    "qinhan-sonata":     { name: "汉简箫琴", desc: "主题：秦汉 · 未央静夜", era: "qinhan", kind: "sonata" },
    "weijin-symphony":   { name: "洛阳风华", desc: "主题：魏晋 · 兰亭清风", era: "weijin", kind: "symphony" },
    "weijin-sonata":     { name: "竹林广陵", desc: "主题：魏晋 · 林泉雅意", era: "weijin", kind: "sonata" },
    "suitang-symphony":  { name: "贞观万国", desc: "主题：隋唐 · 长安盛景", era: "suitang", kind: "symphony" },
    "suitang-sonata":    { name: "大明月夜", desc: "主题：隋唐 · 宫阙月明", era: "suitang", kind: "sonata" },
    "songyuan-symphony": { name: "清明山河", desc: "主题：宋元 · 汴京烟火", era: "songyuan", kind: "symphony" },
    "songyuan-sonata":   { name: "西湖烟雨", desc: "主题：宋元 · 江南雨巷", era: "songyuan", kind: "sonata" },
    "mingqing-symphony": { name: "紫禁法度", desc: "主题：明清 · 红墙金瓦", era: "mingqing", kind: "symphony" },
    "mingqing-sonata":   { name: "江南书斋", desc: "主题：明清 · 砚池清梦", era: "mingqing", kind: "sonata" },
    "jindai-symphony":   { name: "共和晨曦", desc: "主题：近代 · 时代破晓", era: "jindai", kind: "symphony" },
    "jindai-sonata":     { name: "法苑钟声", desc: "主题：近代 · 钟声回响", era: "jindai", kind: "sonata" },
  };
  const OST_BASE = (typeof location !== "undefined" && location.protocol === "file:")
    ? ""
    : "music/";

  let ctx = null;
  let masterBgm = null;
  let masterSfx = null;
  let noiseBuf = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let beatTime = 0;
  let activeScene = "home";
  let activeMood = "sonata"; // "symphony" | "sonata"
  let currentTrackKey = "home";
  let currentOstKey = "";
  let decks = null; // 双轨播放器 [Audio, Audio]，支持零断音交叉淡入淡出
  let activeDeckIdx = 0;
  let deckSlugs = ["", ""];
  let crossfadeRaf = 0;
  let switchToken = 0;
  let pendingOst = "";
  let synthFadeTimer;
  function invalidateSwitch() {
    pendingOst = "";
    clearTimeout(synthFadeTimer);
    cancelCrossfade();
    if (decks) decks.forEach((d) => { d.oncanplay = d.onerror = null; });
    return ++switchToken;
  }
  let warmedSlugs = new Set();
  let ostFailed = false;
  let urgentTempo = false;
  let paused = document.hidden;
  let unlocked = false;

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

  // 音高表（Hz）：涵盖 C/D/E/G/A 五声音阶三个八度
  const N = {
    G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66,
  };

  // 10 套分场景古风编曲：[主奏音, 低音/伴奏, 装饰声部(笛/磬/鼓), 鼓点标志]
  // 每套 32 拍，双遍交替变化音色与加花，大幅降低长局听觉疲劳
  const TRACKS = {
    home: {
      name: "书院雅韵",
      desc: "主题：书院闲庭",
      step: 0.64,
      leadInst: "guzheng",
      ornInst: "flute",
      bright: 1750,
      seq: [
        [N.A4, N.D3, null, 0], [null, null, null, 0], [N.Fs4, null, null, 0], [N.E4, null, null, 0],
        [N.D4, N.A3, N.A4, 0], [null, null, null, 0], [N.E4, null, null, 0], [N.Fs4, null, null, 0],
        [N.A4, N.B3, null, 0], [null, null, N.D5, 0], [N.B4, null, null, 0], [N.A4, null, null, 0],
        [N.Fs4, N.Fs3, null, 0], [null, null, null, 0], [N.E4, null, N.B4, 0], [null, null, null, 0],
        [N.D5, N.D3, N.Fs5, 0], [null, null, null, 0], [N.B4, null, null, 0], [N.A4, null, null, 0],
        [N.Fs4, N.A3, null, 0], [null, null, N.E5, 0], [N.A4, null, null, 0], [N.B4, null, null, 0],
        [N.A4, N.E3, N.D5, 0], [null, null, null, 0], [N.Fs4, null, null, 0], [N.E4, null, null, 0],
        [N.D4, N.D3, N.A4, 0], [null, null, null, 0], [null, N.A3, null, 0], [null, null, null, 0],
      ],
    },
    xianqin: {
      name: "钟鼎雅乐",
      desc: "主题：先秦黄钟",
      step: 0.74,
      leadInst: "chime",
      ornInst: "guqin",
      bright: 1350,
      seq: [
        [N.C4, N.C3, null, 1], [null, null, null, 0], [N.G4, null, N.E4, 0], [null, null, null, 0],
        [N.A4, N.G3, null, 0], [null, null, N.G4, 0], [N.G4, null, null, 0], [N.E4, null, null, 0],
        [N.D4, N.A2, N.C5, 1], [null, null, null, 0], [N.E4, null, null, 0], [N.G4, null, null, 0],
        [N.C4, N.G2, null, 0], [null, null, N.D4, 0], [null, null, null, 0], [null, null, null, 0],
        [N.C5, N.C3, null, 1], [null, null, N.A4, 0], [N.A4, null, null, 0], [N.G4, null, null, 0],
        [N.E4, N.E3, N.G4, 0], [null, null, null, 0], [N.D4, null, null, 0], [N.E4, null, null, 0],
        [N.G4, N.G2, N.C5, 1], [null, null, null, 0], [N.E4, null, null, 0], [N.D4, null, null, 0],
        [N.C4, N.C3, N.G4, 0], [null, null, null, 0], [null, N.G2, null, 0], [null, null, null, 0],
      ],
    },
    qinhan: {
      name: "关山风云",
      desc: "主题：秦汉风云",
      step: 0.56,
      leadInst: "pipa",
      ornInst: "flute",
      bright: 2150,
      seq: [
        [N.A4, N.D3, N.A4, 1], [N.A4, null, null, 0], [N.B4, null, null, 2], [N.A4, null, null, 0],
        [N.Fs4, N.A3, null, 1], [null, null, N.D5, 0], [N.E4, null, null, 2], [N.D4, null, null, 0],
        [N.E4, N.B2, null, 1], [N.Fs4, null, null, 0], [N.A4, null, N.E5, 2], [null, null, null, 0],
        [N.B4, N.Fs3, null, 1], [N.A4, null, null, 0], [N.Fs4, null, null, 0], [null, null, null, 0],
        [N.D5, N.D3, N.A5, 1], [null, null, null, 0], [N.B4, null, null, 2], [N.A4, null, null, 0],
        [N.Fs4, N.A3, null, 1], [N.A4, null, N.Fs5, 0], [N.B4, null, null, 2], [N.A4, null, null, 0],
        [N.E4, N.E3, N.D5, 1], [N.Fs4, null, null, 0], [N.A4, null, null, 2], [N.Fs4, null, null, 0],
        [N.D4, N.D3, null, 1], [null, null, N.A4, 0], [null, N.A2, null, 2], [null, null, null, 0],
      ],
    },
    weijin: {
      name: "竹林清谈",
      desc: "主题：魏晋清音",
      step: 0.72,
      leadInst: "guqin",
      ornInst: "flute",
      bright: 1300,
      seq: [
        [N.E4, N.E3, N.B4, 0], [null, null, null, 0], [N.G4, null, null, 0], [null, null, null, 0],
        [N.A4, N.B2, null, 0], [null, null, N.E5, 0], [N.B4, null, null, 0], [N.A4, null, null, 0],
        [N.G4, N.G3, null, 0], [null, null, N.D5, 0], [N.E4, null, null, 0], [null, null, null, 0],
        [N.D4, N.D3, N.A4, 0], [null, null, null, 0], [N.E4, null, null, 0], [null, null, null, 0],
        [N.B4, N.E3, N.G5, 0], [null, null, null, 0], [N.A4, null, null, 0], [N.G4, null, null, 0],
        [N.E4, N.A2, null, 0], [null, null, N.B4, 0], [N.D4, null, null, 0], [N.E4, null, null, 0],
        [N.G4, N.B2, N.E5, 0], [null, null, null, 0], [N.A4, null, null, 0], [N.G4, null, null, 0],
        [N.E4, N.E3, null, 0], [null, null, N.B4, 0], [null, N.B2, null, 0], [null, null, null, 0],
      ],
    },
    suitang: {
      name: "长安万象",
      desc: "主题：盛唐明朗",
      step: 0.54,
      leadInst: "guzheng",
      ornInst: "flute",
      bright: 2100,
      seq: [
        [N.G4, N.G3, N.D5, 1], [N.A4, null, null, 0], [N.B4, null, null, 0], [N.D5, null, null, 2],
        [N.E5, N.E3, null, 1], [null, null, N.G5, 0], [N.D5, null, null, 0], [N.B4, null, null, 0],
        [N.A4, N.D3, N.E5, 1], [N.B4, null, null, 0], [N.D5, null, null, 0], [N.B4, null, null, 2],
        [N.A4, N.G2, null, 0], [null, null, N.D5, 0], [N.G4, null, null, 0], [null, null, null, 0],
        [N.G5, N.G3, null, 1], [N.E5, null, null, 0], [N.D5, null, N.B5, 0], [N.E5, null, null, 2],
        [N.D5, N.C3, null, 1], [N.B4, null, null, 0], [N.A4, null, N.G5, 0], [N.B4, null, null, 0],
        [N.D5, N.D3, N.A5, 1], [null, null, null, 0], [N.B4, null, null, 0], [N.A4, null, null, 2],
        [N.G4, N.G2, N.D5, 1], [null, null, null, 0], [null, N.D3, null, 0], [null, null, null, 0],
      ],
    },
    songyuan: {
      name: "汴水千帆",
      desc: "主题：宋元流水",
      step: 0.60,
      leadInst: "pipa",
      ornInst: "guzheng",
      bright: 1850,
      seq: [
        [N.A4, N.A3, N.E5, 0], [N.G4, null, null, 0], [N.E4, null, null, 0], [N.G4, null, null, 0],
        [N.A4, N.D3, null, 2], [N.C5, null, N.A5, 0], [N.A4, null, null, 0], [null, null, null, 0],
        [N.G4, N.C3, N.D5, 0], [N.E4, null, null, 0], [N.D4, null, null, 0], [N.E4, null, null, 0],
        [N.G4, N.G2, null, 2], [null, null, N.C5, 0], [N.E4, null, null, 0], [null, null, null, 0],
        [N.C5, N.A2, N.G5, 0], [N.D5, null, null, 0], [N.E5, null, null, 0], [N.D5, null, null, 0],
        [N.C5, N.G3, null, 2], [N.A4, null, N.E5, 0], [N.G4, null, null, 0], [N.A4, null, null, 0],
        [N.E4, N.D3, N.C5, 0], [N.G4, null, null, 0], [N.A4, null, null, 0], [N.G4, null, null, 0],
        [N.A4, N.A2, null, 2], [null, null, N.E5, 0], [null, N.E3, null, 0], [null, null, null, 0],
      ],
    },
    mingqing: {
      name: "朱门法度",
      desc: "主题：明清肃穆",
      step: 0.66,
      leadInst: "guzheng",
      ornInst: "chime",
      bright: 1550,
      seq: [
        [N.D4, N.D3, N.A4, 1], [null, null, null, 0], [N.E4, null, null, 0], [N.A4, null, null, 0],
        [N.B4, N.B2, N.Fs5, 0], [null, null, null, 0], [N.A4, null, null, 0], [N.Fs4, null, null, 0],
        [N.E4, N.A2, null, 1], [null, null, N.B4, 0], [N.Fs4, null, null, 0], [N.E4, null, null, 0],
        [N.D4, N.D3, N.A4, 0], [null, null, null, 0], [null, null, null, 0], [null, null, null, 0],
        [N.A4, N.G2, N.D5, 1], [null, null, null, 0], [N.B4, null, null, 0], [N.D5, null, null, 0],
        [N.B4, N.B2, null, 0], [null, null, N.A5, 0], [N.A4, null, null, 0], [N.Fs4, null, null, 0],
        [N.E4, N.A2, N.D5, 1], [null, null, null, 0], [N.Fs4, null, null, 0], [N.E4, null, null, 0],
        [N.D4, N.D3, N.A4, 0], [null, null, null, 0], [null, N.A2, null, 0], [null, null, null, 0],
      ],
    },
    jindai: {
      name: "变法图强",
      desc: "主题：近代昂扬",
      step: 0.50,
      leadInst: "pipa",
      ornInst: "flute",
      bright: 2250,
      seq: [
        [N.G4, N.C3, N.C5, 1], [N.A4, null, null, 2], [N.C5, null, null, 1], [N.D5, null, null, 0],
        [N.E5, N.G2, N.G5, 1], [null, null, null, 2], [N.D5, null, null, 0], [N.C5, null, null, 0],
        [N.A4, N.A2, null, 1], [N.C5, null, N.E5, 2], [N.D5, null, null, 1], [N.C5, null, null, 0],
        [N.G4, N.G2, null, 1], [null, null, N.D5, 0], [N.A4, null, null, 2], [null, null, null, 0],
        [N.E5, N.C3, N.G5, 1], [N.G5, null, null, 2], [N.E5, null, null, 1], [N.D5, null, null, 0],
        [N.C5, N.A2, N.A5, 1], [N.D5, null, null, 2], [N.E5, null, null, 0], [N.D5, null, null, 0],
        [N.C5, N.G2, N.G5, 1], [N.A4, null, null, 2], [N.G4, null, null, 1], [N.A4, null, null, 0],
        [N.C5, N.C3, N.G5, 1], [null, null, null, 2], [null, N.G2, null, 0], [null, null, null, 0],
      ],
    },
    timed: {
      name: "金鼓催征",
      desc: "主题：限时竞速",
      step: 0.37,
      leadInst: "pipa",
      ornInst: "chime",
      bright: 2450,
      seq: [
        [N.D5, N.D3, null, 1], [N.A4, null, null, 2], [N.D5, null, null, 1], [N.E5, null, null, 2],
        [N.Fs5, N.A2, N.A5, 1], [N.E5, null, null, 2], [N.D5, null, null, 1], [N.B4, null, null, 2],
        [N.A4, N.B2, null, 1], [N.B4, null, null, 2], [N.D5, null, N.Fs5, 1], [N.B4, null, null, 2],
        [N.A4, N.Fs3, null, 1], [N.Fs4, null, null, 2], [N.A4, null, null, 1], [null, null, null, 2],
        [N.D5, N.D3, N.A5, 1], [N.Fs5, null, null, 2], [N.E5, null, null, 1], [N.D5, null, null, 2],
        [N.B4, N.G2, null, 1], [N.D5, null, N.Fs5, 2], [N.A4, null, null, 1], [N.B4, null, null, 2],
        [N.A4, N.E3, null, 1], [N.Fs4, null, null, 2], [N.E4, null, N.D5, 1], [N.Fs4, null, null, 2],
        [N.D4, N.D3, null, 1], [N.A4, null, null, 2], [N.D5, N.A2, null, 1], [null, null, null, 2],
      ],
    },
    exam: {
      name: "静心轻韵",
      desc: "主题：模拟考场",
      step: 0.88,
      leadInst: "guqin",
      ornInst: "chime",
      bright: 1100,
      seq: [
        [N.D4, N.D3, null, 0], [null, null, null, 0], [null, null, null, 0], [N.A4, null, null, 0],
        [N.Fs4, N.A2, null, 0], [null, null, null, 0], [null, null, null, 0], [null, null, null, 0],
        [N.E4, N.B2, null, 0], [null, null, null, 0], [N.Fs4, null, null, 0], [null, null, null, 0],
        [N.D4, N.D3, null, 0], [null, null, null, 0], [null, null, null, 0], [null, null, null, 0],
        [N.A4, N.G2, null, 0], [null, null, null, 0], [N.B4, null, null, 0], [null, null, null, 0],
        [N.A4, N.A2, null, 0], [null, null, null, 0], [N.Fs4, null, null, 0], [null, null, null, 0],
        [N.E4, N.E3, null, 0], [null, null, null, 0], [null, null, null, 0], [N.Fs4, null, null, 0],
        [N.D4, N.D3, null, 0], [null, null, null, 0], [null, null, null, 0], [null, null, null, 0],
      ],
    },
  };

  const bgmTargetGain = () => (prefs.bgm ? 0.22 * prefs.bgmVol * (voiceDucking ? 0.24 : 1) : 0.0001);
  const sfxTargetGain = () => (prefs.sfx ? 0.52 * prefs.sfxVol : 0.0001);

  function ensureCtx() {
    if (ctx && ctx.state === "closed") {
      stopSynthLoop();
      ctx = masterBgm = masterSfx = noiseBuf = null;
    }
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }

      masterBgm = ctx.createGain();
      masterBgm.gain.value = bgmTargetGain();
      masterBgm.connect(ctx.destination);

      masterSfx = ctx.createGain();
      masterSfx.gain.value = sfxTargetGain();
      masterSfx.connect(ctx.destination);

      // 预生成 0.4 秒白噪声缓冲，供笛声气息与纸页翻动复用
      const len = Math.floor(ctx.sampleRate * 0.4);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  // ---------- 乐器合成 ----------
  // 1. 古筝：清晰弹拨 + 八度泛音 + 轻微余韵
  function playGuzheng(freq, dur, vol, dest, bright = 1800, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq * 1.004, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.045);
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(bright, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.35), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const sub = ctx.createGain();
    sub.gain.value = 0.24;
    osc1.connect(filter);
    osc2.connect(sub);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  // 2. 古琴：深沉圆润 + 滑音吟猱
  function playGuqin(freq, dur, vol, dest, bright = 1150, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.08);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 3, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(bright, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.1), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const over = ctx.createGain();
    over.gain.value = 0.1;
    osc.connect(filter);
    osc2.connect(over);
    over.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  // 3. 琵琶：清脆短促颗粒感 + 较亮起音
  function playPipa(freq, dur, vol, dest, bright = 2400, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "sawtooth";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2.01, now);

    filter.type = "lowpass";
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(bright, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.5), now + Math.min(dur, 0.55));

    const d = Math.min(dur, 0.9);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + d);

    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + d + 0.04);
    osc2.stop(now + d + 0.04);
  }

  // 4. 竹笛 / 洞箫：柔起音 + 轻颤音 + 微弱气息声
  function playFlute(freq, dur, vol, dest, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(freq * 0.008, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(3200, freq * 3.2), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.14, dur * 0.3));
    gain.gain.setValueAtTime(vol * 0.88, now + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    // 柔和气声
    if (noiseBuf) {
      const air = ctx.createBufferSource();
      air.buffer = noiseBuf;
      air.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(freq * 2, now);
      bp.Q.value = 3.5;
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, now);
      ag.gain.linearRampToValueAtTime(vol * 0.09, now + 0.1);
      ag.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      air.connect(bp);
      bp.connect(ag);
      ag.connect(dest);
      air.start(now);
      air.stop(now + dur + 0.03);
    }

    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.05);
    lfo.stop(now + dur + 0.05);
  }

  // 5. 编钟 / 玉磬：非整数泛音金属与玉石共鸣
  function playChime(freq, dur, vol, dest, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    [1, 2.0, 2.76].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const partDur = dur * (idx === 0 ? 1 : idx === 1 ? 0.65 : 0.42);
      const partVol = vol * (idx === 0 ? 0.72 : idx === 1 ? 0.28 : 0.14);
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(partVol, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + partDur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + partDur + 0.04);
    });
  }

  // 6. 堂鼓 / 木鱼 / 梆子
  function drum(startFreq, endFreq, dur, vol, dest, at = 0) {
    if (!ctx || !dest) return;
    const now = Math.max(ctx.currentTime, at);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  // 7. 纸页翻动轻擦声
  function playPaper(vol, dest) {
    if (!ctx || !dest || !noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.09);
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + 0.13);
  }

  function playVoice(inst, freq, dur, vol, dest, bright, at) {
    if (inst === "guqin") playGuqin(freq, dur, vol, dest, bright, at);
    else if (inst === "pipa") playPipa(freq, dur, vol, dest, bright, at);
    else if (inst === "flute") playFlute(freq, dur, vol, dest, at);
    else if (inst === "chime") playChime(freq, dur, vol, dest, at);
    else playGuzheng(freq, dur, vol, dest, bright, at);
  }

  // ---------- BGM 调度器（内置 14 首交响/奏鸣双轨交叉淡入淡出 + 离线古风合成兜底） ----------
  const ostTargetVol = () => (prefs.bgm ? Math.max(0, Math.min(1, 0.56 * prefs.bgmVol * (voiceDucking ? 0.24 : 1))) : 0);

  function ensureDecks() {
    if (!decks) {
      decks = [new Audio(), new Audio()];
      decks.forEach((d) => {
        d.loop = true;
        d.preload = "auto";
        d.volume = 0;
      });
    }
    return decks;
  }

  function activeDeck() {
    return decks ? decks[activeDeckIdx] : null;
  }

  function resolveDesiredBgm() {
    if (prefs.trackLock && prefs.trackLock !== "auto") {
      if (prefs.trackLock.startsWith("ost:")) {
        const slug = prefs.trackLock.slice(4);
        if (OST_TRACKS[slug]) return { type: "ost", key: slug, synthFallback: OST_TRACKS[slug].era };
      }
    }
    const synthFallback = TRACKS[activeScene] ? activeScene : "home";
    if (activeScene === "home" && OST_TRACKS["overture-main"] && prefs.bgmStyle !== "sonata") {
      return { type: "ost", key: "overture-main", synthFallback: "home" };
    }
    if (activeScene === "timed" && OST_TRACKS["timed-rush"]) {
      return { type: "ost", key: "timed-rush", synthFallback: "timed" };
    }
    const eraMap = {
      xianqin: "xianqin", qinhan: "qinhan", weijin: "weijin",
      suitang: "suitang", songyuan: "songyuan", mingqing: "mingqing", jindai: "jindai",
      home: "songyuan",
      exam: "xianqin",
      timed: "qinhan",
    };
    const era = eraMap[activeScene] || "songyuan";
    if (prefs.bgmStyle === "theme" && OST_TRACKS[`${era}-theme`]) {
      return { type: "ost", key: `${era}-theme`, synthFallback };
    }
    const kind = prefs.bgmStyle === "symphony" ? "symphony"
      : prefs.bgmStyle === "sonata" ? "sonata"
      : (activeMood === "symphony" || activeScene === "timed" ? "theme" : "sonata");
    const slug = `${era}-${kind}`;
    if (OST_TRACKS[slug] && !OST_TRACKS[slug].manualOnly) return { type: "ost", key: slug, synthFallback };
    const fallbackSlug = `${era}-symphony`;
    if (OST_TRACKS[fallbackSlug]) return { type: "ost", key: fallbackSlug, synthFallback };
    return { type: "synth", key: synthFallback, synthFallback };
  }

  function cancelCrossfade() {
    if (crossfadeRaf) { cancelAnimationFrame(crossfadeRaf); crossfadeRaf = 0; }
  }

  function runCrossfade(inDeck, outDeck, durationMs = 460) {
    cancelCrossfade();
    const startOut = outDeck ? outDeck.volume : 0;
    const startIn = inDeck ? inDeck.volume : 0;
    const t0 = performance.now();
    const step = (now) => {
      const target = ostTargetVol();
      const p = Math.max(0, Math.min(1, (now - t0) / durationMs));
      // 等响度平滑曲线（sin/cos），听感丝滑无音量凹陷
      const fadeIn = Math.sin(p * Math.PI * 0.5);
      const fadeOut = Math.cos(p * Math.PI * 0.5);
      if (inDeck) inDeck.volume = Math.max(0, Math.min(1, startIn + (target - startIn) * fadeIn));
      if (outDeck && outDeck !== inDeck) outDeck.volume = Math.max(0, Math.min(1, startOut * fadeOut));
      if (p < 1) {
        crossfadeRaf = requestAnimationFrame(step);
      } else {
        crossfadeRaf = 0;
        if (outDeck && outDeck !== inDeck) {
          try { outDeck.pause(); } catch (_) {}
          outDeck.volume = 0;
        }
      }
    };
    crossfadeRaf = requestAnimationFrame(step);
  }

  function stopOst(immediate = false) {
    invalidateSwitch();
    if (!decks) return;
    if (immediate) {
      decks.forEach((d) => { try { d.pause(); } catch (_) {} d.volume = 0; });
      return;
    }
    const cur = activeDeck();
    const other = decks[1 - activeDeckIdx];
    try { other.pause(); } catch (_) {}
    other.volume = 0;
    if (cur && !cur.paused) runCrossfade(null, cur, 220);
  }

  // 在进入朝代序幕时静默预热对应交响曲，点击开始答题时 0 毫秒切入
  function prewarmTrack(slug) {
    if (!slug || !OST_TRACKS[slug] || warmedSlugs.has(slug)) return;
    if (typeof location === "undefined" || !location.protocol.startsWith("http")) return;
    warmedSlugs.add(slug);
    try { fetch(OST_BASE + slug + ".mp3", { cache: "force-cache" }).catch(() => {}); } catch (_) {}
  }

  function startSynthLoop(key) {
    currentTrackKey = TRACKS[key] ? key : "home";
    if (bgmTimer || !prefs.bgm || paused) return;
    const c = ensureCtx();
    if (!c) return;
    masterBgm.gain.setTargetAtTime(bgmTargetGain(), c.currentTime, 0.14);
    beatTime = c.currentTime + 0.04;

    function schedule() {
      if (paused || c.state !== "running") return;
      const track = TRACKS[currentTrackKey] || TRACKS.home;
      if (beatTime < c.currentTime) beatTime = c.currentTime + 0.02;
      if (beatTime > c.currentTime + 0.19) return;

      const len = track.seq.length;
      const i = bgmStep % len;
      const alternate = bgmStep >= len;
      const [lead, bass, orn, perc] = track.seq[i];
      const stepDur = track.step * (urgentTempo && currentTrackKey === "timed" ? 0.82 : 1);

      if (lead) {
        const inst = alternate && track.leadInst === "guzheng" && i % 4 === 2 ? "pipa" : track.leadInst;
        playVoice(inst, lead, stepDur * 2.7, i % 4 ? 0.24 : 0.30, masterBgm, alternate ? track.bright * 0.86 : track.bright, beatTime);
      }
      if (bass) {
        playGuqin(bass, stepDur * 3.8, 0.22, masterBgm, 680, beatTime);
      }
      if (orn && (alternate || i % 8 === 0)) {
        playVoice(track.ornInst, orn, stepDur * 2.4, track.ornInst === "flute" ? 0.12 : 0.16, masterBgm, 1500, beatTime);
      }
      if (perc === 1) {
        drum(118, 52, 0.17, 0.26, masterBgm, beatTime);
      } else if (perc === 2) {
        drum(660, 440, 0.036, 0.11, masterBgm, beatTime);
      }

      bgmStep = (bgmStep + 1) % (2 * len);
      beatTime += stepDur;
    }

    schedule();
    bgmTimer = setInterval(schedule, 85);
  }

  function stopSynthLoop() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (ctx && ctx.state !== "closed" && masterBgm) masterBgm.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
  }

  function startOstTrack(slug, synthFallback, forceReload = false) {
    if (!prefs.bgm || paused || !unlocked) return;
    const ds = ensureDecks();
    const curIdx = activeDeckIdx;
    const curDeck = ds[curIdx];

    if (pendingOst === slug && !forceReload) return;
    // 回切当前曲目也要废弃前一次请求。旧 play() 完成时副轨可能已被复用。
    const token = invalidateSwitch();
    const reuse = deckSlugs[curIdx] === slug && !forceReload && !ostFailed && !curDeck.error;
    const nextIdx = reuse ? curIdx : 1 - curIdx;
    const nextDeck = ds[nextIdx];
    const other = ds[1 - nextIdx];
    const url = OST_BASE + slug + ".mp3";
    pendingOst = currentOstKey = slug;
    currentTrackKey = synthFallback;
    ostFailed = false;

    const fallbackToSynth = () => {
      if (token !== switchToken) return;
      ostFailed = true;
      stopOst(true);
      if (prefs.bgm && !paused && unlocked) startSynthLoop(synthFallback);
    };
    const beginPlayback = () => {
      if (token !== switchToken || !pendingOst || !prefs.bgm || paused) return;
      nextDeck.oncanplay = null;
      const onPlaying = () => {
        if (token !== switchToken || !prefs.bgm || paused) return;
        pendingOst = "";
        stopSynthLoop();
        activeDeckIdx = nextIdx;
        runCrossfade(nextDeck, other, reuse ? 260 : other.paused ? 320 : 520);
      };
      try {
        const playback = nextDeck.play();
        if (playback && typeof playback.then === "function") playback.then(onPlaying, fallbackToSynth);
        else onPlaying();
      } catch (_) { fallbackToSynth(); }
    };

    nextDeck.onerror = fallbackToSynth;
    if (reuse) {
      if (curDeck.paused) beginPlayback();
      else {
        pendingOst = "";
        stopSynthLoop();
        runCrossfade(curDeck, other, 260);
      }
      return;
    }
    nextDeck.pause();
    nextDeck.volume = 0;
    // 若副轨刚好已经预载了这首，直接秒播，零加载延迟！
    if (!nextDeck.error && deckSlugs[nextIdx] === slug && nextDeck.readyState >= 2) {
      try { nextDeck.currentTime = 0; } catch (_) {}
      beginPlayback();
      return;
    }

    deckSlugs[nextIdx] = slug;
    nextDeck.oncanplay = beginPlayback;
    try {
      nextDeck.src = url;
      nextDeck.load();
      if (nextDeck.oncanplay && nextDeck.readyState >= 2) beginPlayback();
    } catch (_) { fallbackToSynth(); }
  }

  function startBgmLoop(force = false) {
    if (!prefs.bgm || paused || !unlocked) return;
    const want = resolveDesiredBgm();
    if (want.type === "ost") {
      startOstTrack(want.key, want.synthFallback, force);
    } else {
      currentOstKey = "";
      stopOst();
      if (currentTrackKey !== want.key || force) {
        bgmStep = 0;
        currentTrackKey = want.key;
      }
      startSynthLoop(want.key);
    }
  }

  function stopBgmLoop() {
    stopOst();
    stopSynthLoop();
  }

  function switchTrack(force = false) {
    const want = resolveDesiredBgm();
    if (!prefs.bgm || paused || !unlocked) {
      currentTrackKey = want.synthFallback;
      currentOstKey = want.type === "ost" ? want.key : "";
      return;
    }
    if (want.type === "ost") {
      const cur = activeDeck();
      if (currentOstKey === want.key && !ostFailed && cur && !cur.paused && !force) return;
      startOstTrack(want.key, want.synthFallback, force);
    } else {
      currentOstKey = "";
      stopOst();
      if (currentTrackKey === want.key && bgmTimer && !force) return;
      currentTrackKey = want.key;
      bgmStep = 0;
      if (!bgmTimer) {
        startSynthLoop(want.key);
      } else if (ctx && masterBgm) {
        const now = ctx.currentTime;
        masterBgm.gain.setTargetAtTime(0.0001, now, 0.08);
        beatTime = now + 0.16;
        synthFadeTimer = setTimeout(() => {
          if (ctx && masterBgm && prefs.bgm && !paused && !currentOstKey) {
            masterBgm.gain.setTargetAtTime(bgmTargetGain(), ctx.currentTime, 0.16);
          }
        }, 140);
      }
    }
  }

  function setScene(sceneKey, mood) {
    activeScene = TRACKS[sceneKey] ? sceneKey : "home";
    if (mood === "symphony" || mood === "sonata") activeMood = mood;
    else activeMood = activeScene === "timed" ? "symphony" : "sonata";
    if (activeScene !== "timed") urgentTempo = false;
    switchTrack(false);
    // 进入朝代序幕（奏鸣曲）时静默预热对应朝代交响曲
    if (mood === "sonata" && OST_TRACKS[activeScene + "-symphony"]) {
      prewarmTrack(activeScene + "-symphony");
    }
  }

  function setUrgent(on) {
    urgentTempo = !!on;
  }

  // 首次用户交互解锁音频
  function unlock() {
    if (paused) return;
    if (unlocked) {
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      const cur = activeDeck();
      if (prefs.bgm && currentOstKey && !pendingOst && cur && cur.paused && !ostFailed) {
        startBgmLoop(false);
      }
      return;
    }
    unlocked = true;
    ensureCtx();
    if (prefs.bgm) startBgmLoop(true);
  }
  ["pointerdown", "touchstart", "keydown"].forEach((ev) => {
    window.addEventListener(ev, unlock, { passive: true });
  });

  function pause(hidden) {
    if (paused === hidden) return;
    paused = hidden;
    if (hidden) {
      cancel();
      stopVoice();
      stopOst(true);
      stopSynthLoop();
      if (ctx) {
        masterSfx.gain.value = 0;
        ctx.suspend().catch(() => {});
      }
    } else if (unlocked) {
      if (ctx) {
        masterSfx.disconnect();
        masterSfx = ctx.createGain();
        masterSfx.gain.value = sfxTargetGain();
        masterSfx.connect(ctx.destination);
        ctx.resume().catch(() => {});
      }
      if (prefs.bgm) startBgmLoop(false);
    }
  }

  // ---------- 女神异闻录风格 / 现代律动合成器基元 ----------
  const PERSONA_THEMES = new Set(["p5", "p3", "p4", "velvet", "p5x", "p3p"]);
  function isPersonaSfx() {
    if (prefs.sfxStyle === "persona") return true;
    if (prefs.sfxStyle === "guofeng") return false;
    const t = document.documentElement.dataset.theme || "";
    return PERSONA_THEMES.has(t);
  }

  function playSnapClick(freq, gain, dest) {
    const c = ensureCtx();
    if (!c || !dest) return;
    const now = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq * 1.45, now);
    o.frequency.exponentialRampToValueAtTime(freq, now + 0.022);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    o.connect(g); g.connect(dest);
    o.start(now); o.stop(now + 0.05);
  }

  function playGlassSynth(freq, dur, gain, dest) {
    const c = ensureCtx();
    if (!c || !dest) return;
    const now = c.currentTime;
    const carrier = c.createOscillator();
    const mod = c.createOscillator();
    const modGain = c.createGain();
    const g = c.createGain();
    carrier.type = "sine";
    mod.type = "sine";
    carrier.frequency.setValueAtTime(freq, now);
    mod.frequency.setValueAtTime(freq * 2.0, now);
    modGain.gain.setValueAtTime(freq * 0.65, now);
    modGain.gain.exponentialRampToValueAtTime(1, now + dur * 0.65);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    mod.connect(modGain); modGain.connect(carrier.frequency);
    carrier.connect(g); g.connect(dest);
    carrier.start(now); mod.start(now);
    carrier.stop(now + dur + 0.02); mod.stop(now + dur + 0.02);
  }

  function playAcidChord(freqs, dur, gain, dest, bright = 2600) {
    const c = ensureCtx();
    if (!c || !dest) return;
    const now = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(bright * 1.6, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(420, bright * 0.45), now + dur);
    f.Q.value = 1.6;
    const mix = c.createGain();
    mix.gain.setValueAtTime(0.0001, now);
    mix.gain.linearRampToValueAtTime(gain, now + 0.009);
    mix.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    f.connect(mix); mix.connect(dest);
    freqs.forEach((hz, idx) => {
      const o = c.createOscillator();
      o.type = idx % 2 === 0 ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(hz, now);
      o.detune.setValueAtTime((idx - 1) * 4.5, now);
      o.connect(f);
      o.start(now); o.stop(now + dur + 0.02);
    });
  }

  function playSlashWhoosh(dur, gain, dest, fStart = 550, fEnd = 3400) {
    const c = ensureCtx();
    if (!c || !dest || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(fStart, now);
    bp.frequency.exponentialRampToValueAtTime(fEnd, now + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(now); src.stop(now + dur + 0.02);
  }

  // ---------- 24 种交互音效（智能适配新中式丝竹 / 女神异闻录律动双音色） ----------
  function playSfx(kind, combo = 1) {
    if (paused || !prefs.sfx) return;
    const c = ensureCtx();
    if (!c || !masterSfx) return;
    const pStyle = isPersonaSfx();

    if (kind === "open") {
      const tones = [N.C4, N.D4, N.E4, N.G4, N.A4, N.D4, N.C5];
      const root = tones[combo - 1] || N.D4;
      if (pStyle) {
        playSlashWhoosh(0.16, 0.28, masterSfx, 480, 3200);
        delay(() => playAcidChord([root, root * 1.25, root * 1.5, root * 1.875], 0.36, 0.24, masterSfx, 2800), 42);
      } else {
        playPaper(0.18, masterSfx);
        playChime(root, 0.85, 0.30, masterSfx);
        delay(() => playGuzheng(root * 1.5, 0.75, 0.25, masterSfx, 1950), 95);
      }
    } else if (kind === "tap") {
      if (pStyle) {
        playSnapClick(920, 0.24, masterSfx);
        playGlassSynth(1320, 0.06, 0.08, masterSfx);
      } else {
        drum(520, 240, 0.052, 0.20, masterSfx);
      }
    } else if (kind === "tab") {
      if (pStyle) {
        playSnapClick(1180, 0.22, masterSfx);
        delay(() => playGlassSynth(N.E5, 0.09, 0.11, masterSfx), 18);
      } else {
        drum(640, 310, 0.04, 0.16, masterSfx);
        playChime(N.A4, 0.14, 0.11, masterSfx);
      }
    } else if (kind === "back") {
      if (pStyle) {
        playSlashWhoosh(0.10, 0.18, masterSfx, 2200, 520);
        playSnapClick(420, 0.20, masterSfx);
      } else {
        drum(380, 175, 0.06, 0.17, masterSfx);
        playPaper(0.09, masterSfx);
      }
    } else if (kind === "modal_open") {
      if (pStyle) {
        playSlashWhoosh(0.14, 0.24, masterSfx, 620, 2900);
        delay(() => playGlassSynth(N.B5, 0.16, 0.14, masterSfx), 36);
      } else {
        playPaper(0.14, masterSfx);
        delay(() => playChime(N.A4, 0.28, 0.16, masterSfx), 30);
      }
    } else if (kind === "modal_close") {
      if (pStyle) {
        playSlashWhoosh(0.10, 0.18, masterSfx, 2100, 480);
      } else {
        playPaper(0.10, masterSfx);
      }
    } else if (kind === "theme_switch") {
      if (pStyle) {
        playSlashWhoosh(0.18, 0.30, masterSfx, 520, 3800);
        delay(() => playAcidChord([N.D4, N.Fs4, N.A4, N.C5, N.E5], 0.45, 0.26, masterSfx, 3200), 45);
        delay(() => playGlassSynth(N.A5, 0.36, 0.18, masterSfx), 110);
      } else {
        playPaper(0.16, masterSfx);
        playChime(N.D5, 0.45, 0.22, masterSfx);
        delay(() => playGuzheng(N.A4, 0.55, 0.22, masterSfx, 2200), 55);
      }
    } else if (kind === "select") {
      if (pStyle) {
        playSnapClick(1040, 0.24, masterSfx);
        playGlassSynth(N.D5, 0.11, 0.14, masterSfx);
      } else {
        drum(590, 265, 0.042, 0.16, masterSfx);
        playPipa(N.A4, 0.16, 0.22, masterSfx, 2200);
      }
    } else if (kind === "deselect") {
      if (pStyle) {
        playSnapClick(520, 0.18, masterSfx);
        playGlassSynth(N.A4, 0.09, 0.10, masterSfx);
      } else {
        playGuqin(N.E4, 0.15, 0.18, masterSfx, 1100);
      }
    } else if (kind === "page") {
      if (pStyle) {
        playSlashWhoosh(0.12, 0.22, masterSfx, 780, 2600);
      } else {
        playPaper(0.16, masterSfx);
      }
    } else if (kind === "streak_cutin") {
      // 连击 Cut-in 斩击爆发音效（1 MORE! / CRITICAL!）
      playSlashWhoosh(0.20, 0.38, masterSfx, 440, 4400);
      drum(115, 42, 0.26, 0.62, masterSfx);
      delay(() => {
        playAcidChord([N.E4, N.G4, N.B4, N.D5, N.Fs5], 0.48, 0.28, masterSfx, 3600);
        playGlassSynth(N.B5, 0.45, 0.20, masterSfx);
      }, 65);
    } else if (kind === "correct") {
      const shift = [1, 1.125, 1.25, 1.5][Math.min(Math.max(combo - 1, 0), 3)];
      if (pStyle) {
        playSnapClick(1280, 0.22, masterSfx);
        playAcidChord([N.D4 * shift, N.Fs4 * shift, N.A4 * shift], 0.26, 0.24, masterSfx, 3000);
        delay(() => playGlassSynth(N.D5 * shift, 0.36, 0.24, masterSfx), 52);
        if (combo >= 3) {
          delay(() => playAcidChord([N.A4 * shift, N.D5 * shift, N.Fs5], 0.42, 0.24, masterSfx, 3500), 110);
        }
      } else {
        playGuzheng(N.D4 * shift, 0.45, 0.34, masterSfx, 2400);
        delay(() => playGuzheng(N.A4 * shift, 0.65, 0.32, masterSfx, 2600), 62);
        if (combo >= 3) {
          delay(() => playChime(N.D5 * shift, 0.82, 0.28, masterSfx), 118);
        }
        if (combo >= 5) {
          delay(() => playFlute(N.Fs5, 0.55, 0.18, masterSfx), 165);
        }
      }
    } else if (kind === "wrong") {
      if (pStyle) {
        drum(165, 62, 0.20, 0.50, masterSfx);
        playAcidChord([N.E3, N.Fs3 * 0.96, N.B3 * 0.98], 0.24, 0.22, masterSfx, 1100);
        delay(() => drum(120, 52, 0.22, 0.40, masterSfx), 95);
      } else {
        drum(185, 80, 0.22, 0.52, masterSfx);
        delay(() => drum(142, 66, 0.24, 0.42, masterSfx), 108);
      }
    } else if (kind === "stamp") {
      drum(128, 46, 0.28, 0.72, masterSfx);
      playGuqin(N.D3, 0.75, 0.24, masterSfx, 620);
    } else if (kind === "badge") {
      // 印鉴解锁专属：玉磬三音上行 + 落印余韵
      playChime(N.A4, 0.5, 0.28, masterSfx);
      delay(() => playChime(N.D5, 0.6, 0.30, masterSfx), 85);
      delay(() => {
        playChime(N.Fs5, 0.95, 0.32, masterSfx);
        drum(135, 52, 0.22, 0.45, masterSfx);
      }, 175);
    } else if (kind === "bonus") {
      // 连对/难题加时提示
      playFlute(N.A4, 0.22, 0.20, masterSfx);
      delay(() => playChime(N.E5, 0.45, 0.26, masterSfx), 65);
    } else if (kind === "phase") {
      // 首轮结束进入补答
      playPaper(0.22, masterSfx);
      [N.D4, N.Fs4, N.A4].forEach((f, i) => delay(() => playPipa(f, 0.28, 0.24, masterSfx, 2100), i * 70));
    } else if (kind === "pause") {
      playChime(N.E4, 0.35, 0.22, masterSfx);
    } else if (kind === "star") {
      playChime(N.A4, 0.42, 0.28, masterSfx);
      delay(() => playChime(N.D5, 0.55, 0.32, masterSfx), 72);
    } else if (kind === "win") {
      [N.D4, N.Fs4, N.A4, N.D5].forEach((f, i) => {
        delay(() => playGuzheng(f, 0.9, 0.32, masterSfx, 2500), i * 95);
      });
      delay(() => playChime(N.Fs5, 1.15, 0.30, masterSfx), 340);
      delay(() => playFlute(N.A5, 0.7, 0.16, masterSfx), 420);
    } else if (kind === "tick") {
      drum(880, 620, 0.038, 0.20, masterSfx);
    } else if (kind === "pack_open") {
      // 火漆破封 + 古筝琶音滑奏
      playPaper(0.28, masterSfx);
      drum(160, 68, 0.16, 0.45, masterSfx);
      [N.D4, N.E4, N.Fs4, N.A4, N.D5].forEach((f, i) => {
        delay(() => playGuzheng(f, 0.55, 0.26, masterSfx, 2400), 45 + i * 48);
      });
    } else if (kind === "gacha_charge") {
      // 抽卡蓄力天象升调：玉磬连升 + 古筝轻拂 + 低鼓预兆
      drum(108, 48, 0.30, 0.48, masterSfx);
      [N.D4, N.E4, N.Fs4, N.A4, N.D5, N.E5].forEach((f, i) => {
        delay(() => playChime(f, 0.58, 0.17 + i * 0.03, masterSfx), i * 68);
      });
    } else if (kind === "gacha_fakeout") {
      // 出金改命反转：琵琶急扫转调 + 霹雳堂鼓 + 九霄编钟齐鸣 + 瀑布筝音 + 竹笛清啸
      [N.A4, N.B4, N.D5, N.E5].forEach((f, i) => {
        delay(() => playPipa(f, 0.24, 0.28, masterSfx, 2600), i * 42);
      });
      delay(() => {
        drum(88, 32, 0.48, 0.85, masterSfx);
        playChime(N.D5, 1.8, 0.38, masterSfx);
        playChime(N.Fs5, 1.8, 0.32, masterSfx);
        playChime(N.A5, 1.9, 0.34, masterSfx);
        [N.D4, N.E4, N.Fs4, N.A4, N.B4, N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => {
          delay(() => playGuzheng(f, 1.05, 0.28, masterSfx, 3100), i * 34);
        });
      }, 170);
      delay(() => playFlute(N.D6, 1.2, 0.24, masterSfx), 440);
    } else if (kind === "gacha_gold_burst") {
      // 出金改命轰鸣：定音重鼓 + 金钟齐鸣 + 瀑布筝音
      drum(96, 36, 0.42, 0.78, masterSfx);
      playChime(N.D5, 1.5, 0.36, masterSfx);
      playChime(N.A5, 1.5, 0.30, masterSfx);
      [N.D4, N.E4, N.Fs4, N.A4, N.B4, N.D5, N.Fs5, N.A5].forEach((f, i) => {
        delay(() => playGuzheng(f, 0.95, 0.26, masterSfx, 2900), 40 + i * 38);
      });
      delay(() => playFlute(N.D6, 1.0, 0.20, masterSfx), 340);
    } else if (kind === "card_flip") {
      playPaper(0.18, masterSfx);
      playPipa(N.A4, 0.22, 0.24, masterSfx, 2300);
    } else if (kind === "gacha_ssr") {
      // 绝品 SSR：朱华破晓编钟五声 + 琵琶华彩 + 堂鼓定音
      [N.D4, N.Fs4, N.A4, N.D5, N.Fs5].forEach((f, i) => {
        delay(() => playChime(f, 0.9, 0.30, masterSfx), i * 68);
      });
      delay(() => {
        drum(126, 48, 0.30, 0.58, masterSfx);
        playGuzheng(N.A5, 0.85, 0.28, masterSfx, 2600);
      }, 260);
    } else if (kind === "gacha_ur") {
      // 传世 UR：大鼓轰鸣 + 古筝瀑布琶音 + 编钟金声大三和弦 + 竹笛高吟
      drum(98, 38, 0.38, 0.72, masterSfx);
      [N.D4, N.Fs4, N.A4, N.D5, N.Fs5, N.A5, N.D6].forEach((f, i) => {
        delay(() => playGuzheng(f, 1.15, 0.30, masterSfx, 3000), i * 54);
      });
      delay(() => {
        playChime(N.D5, 1.6, 0.36, masterSfx);
        playChime(N.Fs5, 1.6, 0.30, masterSfx);
        playChime(N.A5, 1.7, 0.32, masterSfx);
        drum(110, 40, 0.40, 0.72, masterSfx);
      }, 320);
      delay(() => playFlute(N.D6, 1.15, 0.22, masterSfx), 460);
    } else if (kind === "bookmark") {
      playChime(N.E5, 0.32, 0.22, masterSfx);
    } else if (kind === "hint") {
      playFlute(N.B4, 0.26, 0.18, masterSfx);
      delay(() => playGuzheng(N.E5, 0.36, 0.20, masterSfx, 2000), 70);
    }
  }

  // ---------- 分级震感 ----------
  function vibrate(kind) {
    if (paused || !prefs.haptic) return;
    if (window.AndroidHaptics && typeof window.AndroidHaptics.trigger === "function") {
      try { window.AndroidHaptics.trigger(kind); return; } catch (e) {}
    }
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      const patterns = {
        tap: 12,
        tab: 10,
        back: 11,
        modal_open: 14,
        modal_close: 9,
        theme_switch: [16, 28, 22],
        streak_cutin: [24, 30, 36, 30, 52],
        select: 18,
        deselect: 10,
        page: 10,
        pause: 14,
        correct: [20, 45, 30],
        wrong: [32, 45, 42],
        stamp: 55,
        badge: [18, 40, 26, 40, 48],
        bonus: [14, 30, 22],
        phase: [16, 35, 24],
        star: 22,
        win: [25, 45, 25, 45, 65],
        tick: 10,
        pack_open: [22, 35, 30, 35, 48],
        gacha_charge: [18, 40, 24],
        gacha_fakeout: [20, 30, 26, 35, 65, 30, 95],
        gacha_gold_burst: [35, 30, 55, 35, 85],
        card_flip: 14,
        gacha_ssr: [24, 40, 32, 40, 56],
        gacha_ur: [30, 35, 30, 35, 45, 35, 85],
        bookmark: 12,
        hint: [12, 28, 16],
      };
      try { navigator.vibrate(patterns[kind] || 15); } catch (e) {}
    }
  }

  // ---------- 触碰水墨涟漪与微爆 ----------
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

  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) spawnRipple(btn, e);
  }, { passive: true });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled || btn.dataset.pref || btn.dataset.silent) return;
    const option = btn.classList.contains("opt");
    if (document.querySelector(".progress.timer") && (btn.classList.contains("submit-btn") || (option && !document.querySelector(".submit-btn")))) return;
    let kind = "tap";
    if (option) kind = "select";
    else if (btn.classList.contains("back") || btn.classList.contains("modal-close")) kind = "back";
    else if (btn.classList.contains("chip") || btn.classList.contains("seg-btn") || btn.classList.contains("cv-card") || btn.classList.contains("th-card")) kind = "tab";
    vibrate(kind);
    playSfx(kind);
  }, true);

  // ---------- 历史人物角色语音播放与 BGM 自动闪避 ----------
  let voiceAudio = null;
  let voiceDucking = false;
  let voiceOnEnd = null;
  let voiceCurrentId = null;

  function applyVoiceDuck(duck) {
    voiceDucking = !!duck;
    if (ctx && masterBgm && prefs.bgm) {
      try { masterBgm.gain.setTargetAtTime(bgmTargetGain(), ctx.currentTime, 0.08); } catch (_) {}
    }
    const cur = activeDeck();
    if (cur && prefs.bgm && !cur.paused) {
      try { cur.volume = ostTargetVol(); } catch (_) {}
    }
  }

  function stopVoice() {
    const cb = voiceOnEnd;
    voiceOnEnd = null;
    voiceCurrentId = null;
    if (voiceAudio) {
      voiceAudio.onended = voiceAudio.onerror = null;
      try {
        voiceAudio.pause();
        voiceAudio.removeAttribute("src");
        voiceAudio.load();
      } catch (_) {}
      voiceAudio = null;
    }
    if (voiceDucking) applyVoiceDuck(false);
    if (typeof cb === "function") { try { cb(false); } catch (_) {} }
  }

  function playVoice(cardId, opts = {}) {
    if (!cardId || paused) return false;
    if (!opts.force && !prefs.sfx) return false;
    if (voiceCurrentId === cardId && voiceAudio && !voiceAudio.paused) {
      if (opts.toggle) { stopVoice(); return false; }
    }
    stopVoice();
    const vId = String(cardId).replace(/^C/, "V");
    const src = (typeof location !== "undefined" && location.protocol === "file:" ? "" : "voices/") + vId + ".mp3";
    try {
      const a = new Audio(src);
      a.preload = "auto";
      a.volume = Math.max(0.25, Math.min(1, prefs.sfxVol * 1.05));
      voiceAudio = a;
      voiceCurrentId = cardId;
      voiceOnEnd = typeof opts.onState === "function" ? opts.onState : null;
      const done = () => { if (voiceAudio === a) stopVoice(); };
      a.onended = a.onerror = done;
      applyVoiceDuck(true);
      if (voiceOnEnd) { try { voiceOnEnd(true); } catch (_) {} }
      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(done);
      return true;
    } catch (_) {
      stopVoice();
      return false;
    }
  }

  window.FZ_FEEDBACK = {
    prefs,
    TRACKS: Object.fromEntries(Object.entries(TRACKS).map(([k, v]) => [k, { name: v.name, desc: v.desc }])),
    OST_TRACKS: Object.fromEntries(Object.entries(OST_TRACKS).map(([k, v]) => [k, { name: v.name, desc: v.desc, era: v.era, kind: v.kind, manualOnly: !!v.manualOnly }])),
    pause,
    cancel,
    playSfx,
    playVoice,
    stopVoice,
    vibrate,
    spawnSparks,
    setScene,
    setUrgent,
    setVolume(kind, value) {
      const v = Math.max(0, Math.min(1, Number(value)));
      if (!Number.isFinite(v)) return;
      if (kind === "bgm") {
        prefs.bgmVol = v;
        if (ctx && masterBgm && prefs.bgm) masterBgm.gain.setTargetAtTime(bgmTargetGain(), ctx.currentTime, 0.06);
        const cur = activeDeck();
        if (cur && prefs.bgm && !cur.paused && !crossfadeRaf) cur.volume = ostTargetVol();
      } else if (kind === "sfx") {
        prefs.sfxVol = v;
        if (ctx && masterSfx && prefs.sfx) masterSfx.gain.setTargetAtTime(sfxTargetGain(), ctx.currentTime, 0.05);
      }
      savePrefs();
    },
    setBgmStyle(style) {
      prefs.bgmStyle = ["auto", "theme", "symphony", "sonata"].includes(style) ? style : "auto";
      prefs.trackLock = "auto";
      savePrefs();
      if (prefs.bgm) unlock();
      switchTrack(true);
    },
    setSfxStyle(style) {
      prefs.sfxStyle = ["auto", "persona", "guofeng"].includes(style) ? style : "auto";
      savePrefs();
      playSfx("theme_switch");
    },
    setTrackLock(lockKey) {
      const validOst = typeof lockKey === "string" && lockKey.startsWith("ost:") && OST_TRACKS[lockKey.slice(4)];
      prefs.trackLock = lockKey === "auto" || validOst || TRACKS[lockKey] ? lockKey : "auto";
      savePrefs();
      if (prefs.bgm) unlock();
      switchTrack(true);
    },
    currentTrack() {
      const want = resolveDesiredBgm();
      return want.type === "ost" && !ostFailed ? ("ost:" + want.key) : want.key;
    },
    currentTrackLabel() {
      const want = resolveDesiredBgm();
      if (want.type === "ost" && !ostFailed && OST_TRACKS[want.key]) return OST_TRACKS[want.key].name;
      const t = TRACKS[want.synthFallback] || TRACKS.home;
      return t.name + (ostFailed ? "（离线兜底）" : "");
    },
    toggle(key) {
      prefs[key] = !prefs[key];
      savePrefs();
      if (!prefs.sfx) cancel();
      if (key === "bgm") {
        if (prefs.bgm) { unlock(); startBgmLoop(false); }
        else stopBgmLoop();
      } else if (key === "sfx" && masterSfx && ctx) {
        masterSfx.gain.setTargetAtTime(sfxTargetGain(), ctx.currentTime, 0.05);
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
