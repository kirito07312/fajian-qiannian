// 法鉴千年 · 22 套可切换朝代封面画卷主题引擎（1 经典 + 7 朝代 × 3 套）
const COVER_THEMES = [
  { id: "classic", era: "all", name: "执卷问法 · 经典墨山", tag: "经典默认", dark: false, sky1: "#f9f6eb", sky2: "#dbdcd2", sun: "#d93825", ink: "#161d1c", coverBg: "#161d1c" },

  // 先秦（3 套）
  { id: "xq_ding", era: "xianqin", name: "青铜铸鼎 · 刑书铭金", tag: "先秦", dark: false, sky1: "#f5e8c8", sky2: "#d8c494", sun: "#ce4a24", ink: "#24352f", coverBg: "#17201d", motif: "ding" },
  { id: "xq_bamboo", era: "xianqin", name: "淇水青竹 · 礼乐初鸣", tag: "先秦", dark: false, sky1: "#e8f0e4", sky2: "#c2d6c4", sun: "#df7045", ink: "#183c33", coverBg: "#13221d", motif: "bamboo" },
  { id: "xq_chariot", era: "xianqin", name: "关山烽火 · 变法雄风", tag: "先秦", dark: true, sky1: "#3c2320", sky2: "#7a3b28", sun: "#f08a38", ink: "#1b1414", coverBg: "#1b1414", motif: "fort" },

  // 秦汉（3 套）
  { id: "qh_wall", era: "qinhan", name: "大漠长城 · 汉家烽燧", tag: "秦汉", dark: false, sky1: "#f8dfc0", sky2: "#dfa973", sun: "#c93b1f", ink: "#33221a", coverBg: "#1f1612", motif: "wall" },
  { id: "qh_palace", era: "qinhan", name: "未央朱阙 · 约法三章", tag: "秦汉", dark: false, sky1: "#f7e6cf", sky2: "#e2bf98", sun: "#c93220", ink: "#3a1e1a", coverBg: "#211412", motif: "palace" },
  { id: "qh_silk", era: "qinhan", name: "天山雪月 · 丝路和盟", tag: "秦汉", dark: true, sky1: "#142438", sky2: "#2a4c6e", sun: "#f6eccb", ink: "#0f1924", coverBg: "#0f1924", motif: "snowmoon" },

  // 魏晋南北朝（3 套）
  { id: "wj_snow", era: "weijin", name: "会稽咏絮 · 踏雪寻梅", tag: "魏晋南北朝", dark: false, sky1: "#edf3f5", sky2: "#c8d9df", sun: "#d95b6c", ink: "#243b47", coverBg: "#162228", motif: "plum" },
  { id: "wj_bamboo", era: "weijin", name: "竹林清谈 · 曲水流觞", tag: "魏晋南北朝", dark: true, sky1: "#162c2d", sky2: "#2c504d", sun: "#f4edc9", ink: "#0f1e1f", coverBg: "#0f1e1f", motif: "bamboo_night" },
  { id: "wj_grotto", era: "weijin", name: "龙门霞影 · 礼法汉化", tag: "魏晋南北朝", dark: false, sky1: "#f5dec4", sky2: "#cf9e7c", sun: "#d4532a", ink: "#352620", coverBg: "#1f1714", motif: "grotto" },

  // 隋唐（3 套）
  { id: "st_changan", era: "suitang", name: "长安上元 · 万家灯火", tag: "隋唐", dark: true, sky1: "#1d1428", sky2: "#4a2538", sun: "#f7cf63", ink: "#140e1a", coverBg: "#140e1a", motif: "lanterns" },
  { id: "st_peony", era: "suitang", name: "华清绯霞 · 盛唐气象", tag: "隋唐", dark: false, sky1: "#fce6d8", sky2: "#efb59c", sun: "#e2472d", ink: "#4a1f22", coverBg: "#241315", motif: "pagoda" },
  { id: "st_moon", era: "suitang", name: "春江花月 · 疏议传世", tag: "隋唐", dark: true, sky1: "#102033", sky2: "#24435e", sun: "#fff2c6", ink: "#0c1724", coverBg: "#0c1724", motif: "river_moon" },

  // 宋元（3 套）
  { id: "sy_canal", era: "songyuan", name: "汴水千帆 · 清明画卷", tag: "宋元", dark: false, sky1: "#e6f0e9", sky2: "#bed6cb", sun: "#e59952", ink: "#183e42", coverBg: "#122426", motif: "canal" },
  { id: "sy_rain", era: "songyuan", name: "烟雨西湖 · 易安词韵", tag: "宋元", dark: false, sky1: "#e7efee", sky2: "#b9cfce", sun: "#d67b72", ink: "#223f42", coverBg: "#152325", motif: "lotus" },
  { id: "sy_steppe", era: "songyuan", name: "苍穹星野 · 大都行省", tag: "宋元", dark: true, sky1: "#131c30", sky2: "#2a3c5c", sun: "#f5e3b0", ink: "#0f1522", coverBg: "#0f1522", motif: "stars" },

  // 明清（3 套）
  { id: "mq_forbidden", era: "mingqing", name: "紫禁飞雪 · 朱门秋审", tag: "明清", dark: false, sky1: "#f3dfd0", sky2: "#d8a88e", sun: "#c93122", ink: "#421c1d", coverBg: "#221112", motif: "forbidden" },
  { id: "mq_jiangnan", era: "mingqing", name: "秦淮画舫 · 江南灯影", tag: "明清", dark: true, sky1: "#121f26", sky2: "#28414b", sun: "#f5c469", ink: "#0d161b", coverBg: "#0d161b", motif: "boat_night" },
  { id: "mq_star", era: "mingqing", name: "观星紫台 · 格物求真", tag: "明清", dark: true, sky1: "#0f162a", sky2: "#243054", sun: "#f2e7c4", ink: "#0b101f", coverBg: "#0b101f", motif: "astro" },

  // 近代（3 套）
  { id: "jd_dawn", era: "jindai", name: "沪江晨钟 · 宪政破晓", tag: "近代", dark: false, sky1: "#f2e5d0", sky2: "#d2be9f", sun: "#d64527", ink: "#1e2733", coverBg: "#141a22", motif: "clock" },
  { id: "jd_maple", era: "jindai", name: "鉴湖秋枫 · 丹心碧血", tag: "近代", dark: false, sky1: "#f7e4cf", sky2: "#e3aa80", sun: "#c93220", ink: "#331e1b", coverBg: "#1e1312", motif: "maple" },
  { id: "jd_court", era: "jindai", name: "法堂晨曦 · 会通中西", tag: "近代", dark: true, sky1: "#182230", sky2: "#33475e", sun: "#f3c56b", ink: "#111822", coverBg: "#111822", motif: "courthouse" },
];

function renderCoverArtSvg(themeId) {
  const t = COVER_THEMES.find((x) => x.id === themeId) || COVER_THEMES[0];
  if (t.id === "classic") {
    const tpl = typeof document !== "undefined" ? document.getElementById("landscape") : null;
    return tpl ? tpl.innerHTML : "";
  }
  const gid = "cv_" + t.id;
  const starField = t.dark
    ? `<g fill="#fff8e0" opacity=".68" class="cv-stars">${[[110,58,1.8],[196,42,1.4],[284,74,1.6],[380,48,2],[472,62,1.5],[680,52,1.9],[736,88,1.4],[540,36,1.3],[620,70,1.5]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join("")}</g>`
    : "";
  const farMount = `<path fill="${t.ink}" opacity=".22" d="M0 286L95 248 182 268 292 222 386 244 494 192 612 228 712 184 800 206V420H0Z"/>`;
  const midMount = `<path fill="${t.ink}" opacity=".48" d="M0 326L118 292 226 312 344 264 468 298 588 250 694 278 800 242V420H0Z"/>`;
  const frontHill = `<path fill="${t.ink}" d="M0 374L138 352 276 364 418 338 564 358 708 334 800 350V420H0Z"/>`;
  const clouds = `<g fill="#fff9ee" opacity="${t.dark ? ".12" : ".52"}" class="cv-drift"><path d="M350 116q42-18 96-6 36-14 78 6H332q-10-8 18-10Z"/><path d="M610 92q38-16 86-4 30-12 64 4H594q-8-6 16-8Z"/></g>`;

  const roof = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${t.ink}"><path d="M-86 0Q-48 8-26-24L-22-21H22L26-24Q48 8 86 0L72 12H-72Z"/><path d="M-58 12h116v42H-58z"/><path fill="${t.sky1}" opacity=".7" d="M-42 18h10v28h-10zm20 0h10v28h-10zm22 0h10v28H0zm22 0h10v28H22zm20 0h10v28H42z"/></g>`;

  let focal = "";
  switch (t.motif) {
    case "ding":
      focal = `<g transform="translate(590 250) scale(1.25)" fill="${t.ink}"><path d="M-64-44h128l-5 56Q52 44 0 46Q-54 42-59 8Z M-46 28h18l-8 44h-16zM26 28h18l8 44H36Z"/><path fill="none" stroke="${t.ink}" stroke-width="8" d="M-52-44v-28h18v28M34-44v-28h18v28M-72-44H72"/><path fill="none" stroke="${t.sun}" stroke-width="2.5" opacity=".75" d="M-54-26H54M-48-8l24 22L0-8l24 22L48-8"/></g>
      <g class="cv-rise" fill="#f5b82e">${[[540,180],[588,162],[632,176],[566,144],[614,148]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.2"/>`).join("")}</g>`;
      break;
    case "bamboo":
    case "bamboo_night":
      focal = `<g fill="${t.ink}" opacity=".85" class="cv-sway">${[520,568,622,676,728].map((x,i)=>`<g transform="translate(${x} 390) scale(${1-i*0.07})"><path d="M0 0l22-270h6L6 0Z"/><path d="M12-110l-48-34 45 24-12-40 18 36 46-24-44 36zM18-190l-44-32 42 22 36-30-32 38z"/></g>`).join("")}</g>`;
      break;
    case "fort":
      focal = `<path fill="${t.ink}" d="M440 360V242h28v16h24v-16h28v16h24v-16h28v16h24v-16h28v118Z"/>${roof(532,208,1.1)}<g fill="#d93825" class="cv-sway"><path d="M466 200v-62h4v62zm4-58q26-8 50 6l-14 10 14 10q-24-10-50 2Z"/><path d="M674 230v-52h4v52zm4-48q22-6 42 5l-12 8 12 8q-20-8-42 2Z"/></g>`;
      break;
    case "wall":
      focal = `<path fill="none" stroke="${t.ink}" stroke-width="24" d="M0 322L180 290 360 318 548 232 706 274 800 282"/><path fill="${t.ink}" d="M518 242v-72h60v72zm-8-72l38-22 38 22z"/><path fill="#f7eed8" opacity=".75" class="cv-drift" d="M516 146q-46-26-2-52-76 20-26 48z"/>`;
      break;
    case "palace":
    case "forbidden":
      focal = `${roof(576,204,1.25)}${roof(576,268,1.65)}<path fill="${t.ink}" d="M420 356h312v24H420z"/>${t.motif==="forbidden" ? `<g fill="#fffdf8" opacity=".82" class="cv-snow">${[[160,90],[250,150],[340,70],[450,120],[540,86],[640,140],[720,96],[390,190],[610,210],[290,220]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.2"/>`).join("")}</g>` : ""}`;
      break;
    case "snowmoon":
      focal = `<path fill="#eef6fc" opacity=".32" d="M410 290l92-128 84 96 68-82 96 114Z"/><g fill="#fff" opacity=".72" class="cv-snow">${[[180,82],[260,140],[370,96],[490,124],[580,74],[670,136],[740,88]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.8"/>`).join("")}</g>`;
      break;
    case "plum":
      focal = `<path fill="none" stroke="${t.ink}" stroke-width="6" stroke-linecap="round" d="M800 260Q690 240 600 184T460 156M620 202Q570 232 510 242"/><g fill="#d94f6a" class="cv-sway">${[[468,154],[498,166],[534,160],[578,178],[612,190],[526,236],[556,222],[658,218],[704,234]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5"/><circle cx="${x+6}" cy="${y-5}" r="4.5" fill="#f7a8b8"/>`).join("")}</g><g fill="#f7a8b8" class="cv-snow">${[[380,140],[430,210],[500,120],[630,130],[310,180]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join("")}</g>`;
      break;
    case "grotto":
      focal = `<path fill="${t.ink}" d="M460 364V186q0-68 118-68t118 68v178Z"/><path fill="${t.sky1}" opacity=".68" d="M518 364V212q0-48 60-48t60 48v152Z"/><circle cx="578" cy="236" r="24" fill="${t.ink}"/><path fill="${t.ink}" d="M542 364q8-74 36-96 28 22 36 96Z"/>`;
      break;
    case "lanterns":
      focal = `${roof(580,248,1.35)}${roof(580,192,.95)}<g class="cv-rise">${[[450,186,1.1],[520,124,.85],[640,144,1],[708,182,.9],[378,156,.75],[682,98,.72]].map(([x,y,s])=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="-11" y="-14" width="22" height="28" rx="8" fill="#f79c3a"/><rect x="-7" y="-10" width="14" height="20" rx="5" fill="#ffe89e"/></g>`).join("")}</g>`;
      break;
    case "pagoda":
      focal = `${roof(600,154,.62)}${roof(600,196,.82)}${roof(600,244,1.05)}${roof(600,300,1.3)}<path fill="${t.ink}" d="M597 104h6v48h-6z"/><g fill="#f27d8f" class="cv-snow">${[[430,130],[500,180],[680,140],[740,210],[470,240]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5"/>`).join("")}</g>`;
      break;
    case "river_moon":
    case "boat_night":
      focal = `<path fill="${t.sky2}" opacity=".45" d="M0 326h800v94H0z"/><ellipse cx="608" cy="356" rx="74" ry="8" fill="${t.sun}" opacity=".45"/><g class="cv-drift" transform="translate(520 338) scale(1.15)" fill="${t.ink}"><path d="M-76 0Q-14 14 78-4L54 16H-56Z"/><path d="M-28-26h52v24h-52z"/><circle cx="28" cy="-12" r="5" fill="#f7c844"/></g>`;
      break;
    case "canal":
      focal = `<path fill="${t.sky1}" opacity=".55" d="M0 318h800v102H0z"/><path fill="${t.ink}" d="M360 336Q540 218 720 336H660Q540 264 420 336Z"/><g class="cv-drift" transform="translate(580 350) scale(1.05)" fill="${t.ink}"><path d="M-56 0Q-8 10 58-4L40 12H-42Z M-4-76h4v78h-4z"/><path d="M-6-70Q-44-42-40-6H-6ZM4-58v52l34-4Q28-42 4-58Z" fill="${t.sky1}" stroke="${t.ink}" stroke-width="2.5"/></g>`;
      break;
    case "lotus":
      focal = `${roof(610,256,1.1)}<path fill="${t.sky2}" opacity=".45" d="M0 332h800v88H0z"/><g fill="#2b6b58" opacity=".78"><ellipse cx="470" cy="366" rx="34" ry="9"/><ellipse cx="556" cy="376" rx="42" ry="10"/><ellipse cx="668" cy="368" rx="36" ry="9"/></g><g fill="#e87e92"><circle cx="470" cy="352" r="8"/><circle cx="556" cy="360" r="10"/><circle cx="668" cy="354" r="8"/></g>`;
      break;
    case "stars":
      focal = `<path fill="${t.ink}" d="M470 356q56-62 112 0zm128 0q42-46 84 0z"/><path fill="none" stroke="#f7df99" stroke-width="1.4" opacity=".45" d="M440 112L512 88L584 124L658 92L726 118"/>`;
      break;
    case "astro":
      focal = `<g transform="translate(592 248)" fill="none" stroke="#e8c468" stroke-width="3"><circle cx="0" cy="0" r="68" class="cv-spin"/><ellipse cx="0" cy="0" rx="68" ry="26" transform="rotate(-24)"/><ellipse cx="0" cy="0" rx="68" ry="26" transform="rotate(24)"/><circle cx="0" cy="0" r="10" fill="#e8c468"/><path stroke="${t.ink}" stroke-width="8" d="M0 68v56M-48 124h96"/></g>`;
      break;
    case "clock":
      focal = `<g fill="${t.ink}"><path d="M558 358V146h76v212zm-8-212l46-66 46 66zm43-102h6v42h-6z"/><circle cx="596" cy="196" r="24" fill="${t.sky1}"/><path stroke="${t.ink}" stroke-width="4" d="M596 178v18l14 8" fill="none"/></g>`;
      break;
    case "maple":
      focal = `${roof(596,262,1.05)}<g fill="#c93220" class="cv-snow">${[[430,118],[490,156],[546,112],[648,136],[712,168],[460,218],[690,224]].map(([x,y])=>`<polygon points="${x},${y-9} ${x+6},${y+3} ${x-6},${y+3}"/>`).join("")}</g>`;
      break;
    case "courthouse":
      focal = `<g transform="translate(588 266)" fill="${t.ink}"><polygon points="-122,-38 0,-86 122,-38"/><rect x="-116" y="-38" width="232" height="12"/>${[-90,-45,0,45,90].map(x=>`<rect x="${x-9}" y="-26" width="18" height="86"/>`).join("")}<rect x="-132" y="60" width="264" height="16"/></g>`;
      break;
  }

  return `<svg class="art cover-art-custom" viewBox="0 0 800 420" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="${gid}" x2="0" y2="1"><stop stop-color="${t.sky1}"/><stop offset="1" stop-color="${t.sky2}"/></linearGradient></defs>
    <rect width="800" height="420" fill="url(#${gid})"/>
    ${starField}
    <circle class="sun" cx="608" cy="166" r="98" fill="${t.sun}" opacity=".9"/>
    <circle cx="608" cy="166" r="112" stroke="${t.sun}" stroke-opacity=".35" fill="none" stroke-width="1.5"/>
    ${clouds}
    ${farMount}
    ${midMount}
    ${focal}
    ${frontHill}
  </svg>`;
}
