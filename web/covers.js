// 法鉴千年 · 7 大朝代潮流宣传画封面主题引擎（v5.6.1）
const COVER_THEMES = [
  { id: "poster_xianqin",  era: "xianqin",  name: "先秦 · 铸鼎启律", tag: "先秦",       dark: true, coverBg: "#121817", posterFile: "P_xianqin.jpg" },
  { id: "poster_qinhan",   era: "qinhan",   name: "秦汉 · 关山一统", tag: "秦汉",       dark: true, coverBg: "#1a1310", posterFile: "P_qinhan.jpg" },
  { id: "poster_weijin",   era: "weijin",   name: "魏晋 · 竹林清律", tag: "魏晋南北朝", dark: true, coverBg: "#101b1b", posterFile: "P_weijin.jpg" },
  { id: "poster_suitang",  era: "suitang",  name: "隋唐 · 贞观万象", tag: "隋唐",       dark: true, coverBg: "#16111c", posterFile: "P_suitang.jpg" },
  { id: "poster_songyuan", era: "songyuan", name: "宋元 · 汴水洗冤", tag: "宋元",       dark: true, coverBg: "#111c1f", posterFile: "P_songyuan.jpg" },
  { id: "poster_mingqing", era: "mingqing", name: "明清 · 紫禁衡平", tag: "明清",       dark: true, coverBg: "#1a1112", posterFile: "P_mingqing.jpg" },
  { id: "poster_jindai",   era: "jindai",   name: "近代 · 宪政晨曦", tag: "近代",       dark: true, coverBg: "#131820", posterFile: "P_jindai.jpg" },
];

function renderCoverArtSvg(themeId) {
  const t = COVER_THEMES.find((x) => x.id === themeId) || COVER_THEMES[0];
  const base = (typeof location !== "undefined" && location.protocol === "file:") ? "" : "posters/";
  const src = base + t.posterFile;
  return `<div class="art cover-poster-art"><img src="${src}" alt="${t.name}" loading="eager" /><div class="cover-poster-scrim"></div></div>`;
}
