// 中国法制史朝代分区与题库容器
// 具体题目由 data/*.js 按朝代分别推入 QUESTIONS
const ERAS = [
  { id: "xianqin", name: "先秦", sub: "夏商西周 · 春秋战国", seal: "礼" },
  { id: "qinhan", name: "秦汉", sub: "秦 · 西汉 · 东汉", seal: "律" },
  { id: "weijin", name: "魏晋南北朝", sub: "曹魏 · 两晋 · 南北朝", seal: "议" },
  { id: "suitang", name: "隋唐", sub: "开皇 · 永徽 · 开元", seal: "疏" },
  { id: "songyuan", name: "宋元", sub: "两宋 · 元", seal: "敕" },
  { id: "mingqing", name: "明清", sub: "大明律 · 大清律例", seal: "典" },
  { id: "jindai", name: "近代", sub: "清末修律 · 民国 · 革命根据地", seal: "宪" },
];

const QUESTIONS = [];
