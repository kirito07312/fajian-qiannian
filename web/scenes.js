// 各卷标题为主题语。引文按原作节选，使用简体字与现代标点。
const SCENES = {
  xianqin:{title:"铸鼎明法",quote:"徒善不足以为政，徒法不能以自行。",by:"《孟子·离娄上》",ink:"#193e38",sky:"#e2dcb9",sun:"#ce542b"},
  qinhan:{title:"一统山河",quote:"法令者治之具，而非制治清浊之源也。",by:"司马迁《史记·酷吏列传》",ink:"#392923",sky:"#f3ce93",sun:"#ca4222"},
  weijin:{title:"山河离合",quote:"及时当勉励，岁月不待人。",by:"陶渊明《杂诗》",ink:"#254452",sky:"#d3e3dc",sun:"#faf6d7"},
  suitang:{title:"长安万象",quote:"会当凌绝顶，一览众山小。",by:"杜甫《望岳》",ink:"#612527",sky:"#ffdbaf",sun:"#f15a2c"},
  songyuan:{title:"汴水千帆",quote:"先天下之忧而忧，后天下之乐而乐。",by:"范仲淹《岳阳楼记》",ink:"#16464c",sky:"#cee1d8",sun:"#e9a663"},
  mingqing:{title:"朱门法度",quote:"要留清白在人间。",by:"于谦《石灰吟》",ink:"#512326",sky:"#efcfac",sun:"#d34221"},
  jindai:{title:"救亡图存",quote:"少年强则国强。",by:"梁启超《少年中国说》",ink:"#222935",sky:"#e6dfc9",sun:"#d23822"}
};

// 全离线国风矢量场景 + 12 套材料题情景动态卷轴（74/74 全覆盖）
const sceneArt = (() => {
  const rep = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join("");
  const at = (x,y,k,s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
  const peak = '<path opacity=".17" d="M0 174l54-25 41 6 69-27 25 9 64-41 45 29 35-8 22 12 58-51 50 39 38-12 54 43 45-16v150H0Z"/><path opacity=".29" d="M0 190l72-21 98 8 56-33 49 25 47-20 45 18 65-30 58 19 80-41 30 12v136H0Z"/>';
  const bronze = `<path d="M-75-55h150l-5 64Q63 49 0 51Q-65 46-70 10Z M-54 32h21l-10 50h-18zM30 31h21l9 50H40Z"/>
    <g fill="none" stroke="currentColor" stroke-width="9"><path d="M-60-54v-32h22v32M38-54v-32h22v32M-82-55H82"/></g>
    <g class="engrave" fill="none" stroke="var(--sky)" stroke-width="3">
    <path d="M-69-42H69M-66-17H66M-56-6l25 30L0-6l30 30L56-6M-57 8l26 25L0 8l30 25L56 8"/>
    ${rep(6,i=>`<path d="M${-63+i*22}-22v-15h15v11h-9v-6h4"/>`)}</g>`;
  const roof = `<path d="M-87 0Q-49 7-27-24L-23-21H23L27-24Q49 7 87 0L74 12H-74Z"/>
  <path d="M-64 10H64V18H-64ZM-58 18h116v35H-58z"/>
  ${rep(8,i=>`<path fill="var(--sky)" d="M${i*14-53} 22h8v24h-8z"/>`)}<path d="M-72 51H72v8H-72z"/>`;
  const pagoda=at(0,-60,.39,roof)+at(0,-37,.48,roof)+at(0,-10,.58,roof)+at(0,21,.7,roof)+'<path d="M-2-65L0-104 2-65Z"/>';
  const boat = `<path d="M-61 0Q-12 9 63-4L44 12H-46Z M-4-95h4v97h-4z"/><path d="M-8-86Q-55-54-50-8L-8-5ZM4-72v65l41-4Q34-53 4-72Z" fill="var(--sky)" stroke="currentColor" stroke-width="3"/><path d="M-34-56l24-4M-43-34l34-3M7-42l21 4M7-23l31 3" stroke="currentColor" stroke-width="2"/>`;
  const flag = '<path d="M-2-58h4V8h-4Z"/><path class="flag" fill="#ad301a" d="M0-55q20-6 44 4l-12 8 13 8Q14-45 0-29Z"/>';
  const book = `<path d="M-87-47h174v94H-87z"/><g class="slips">${rep(12,i=>at(i*14-83,0,1,`<rect x="0" y="-53" width="12" height="106" fill="#dfb671" rx="3"/><path stroke="currentColor" stroke-width="2" d="M3-29h6M6-33v14M2-21h8M3-12h6v7H3zM3 2h7M6 1v13M2 9h8M3 19h7v10H3z"/>`))}</g><path stroke="currentColor" stroke-width="3" d="M-89-38H88M-89 36H88"/>`;
  const fields=`<path d="M-145 62L-40-14H82l66 76Z" opacity=".55"/><path stroke="var(--sky)" stroke-width="4" d="M-130 50H141M-102 22H111M-62-5H87M-38-12l-41 73M10-13l5 74M53-14l36 75" fill="none"/>${at(3,-38,.52,roof)}`;
  const house = '<path d="M-23-64h46l-3 62h-40zM-30-69l30-15 30 15-3 6h-54Z"/><path d="M-10-55h6v12h-6zm15 0h6v12H5z" fill="var(--sky)"/>';
  const bird = '<path d="M0 0q13-3 24 6Q36-7 52-6Q38-3 24 13Q10 2 0 0Z"/>';
  const palace=`${at(0,-76,.97,roof)}${at(0,-16,1.33,roof)}<path d="M-127 60h254l12 24h-278z"/><path fill="var(--sky)" d="M-11 84V71a11 11 0 0 1 22 0v13zm-69 0V73a9 9 0 0 1 18 0v11zm143 0V73a9 9 0 0 1 18 0v11z"/>`;
  const press = `<path d="M-99-62H99V62H-99Z" fill="#f7efd5" stroke="currentColor" stroke-width="3"/><path d="M-92-53H92v26H-92zM-91-22H91v3H-91Z"/>
      ${rep(10,i=>`<path d="M${i*18-91}-11h12v5h-12zm0 10h12v21h-12zm0 26h12v5h-12zm0 10h12v18h-12z"/>`)}
      <circle cx="60" cy="30" r="19" fill="#c33925"/>`;
  const train = `<path d="M-310-42h240v38h-240zM-84-56h40v51h-40zm34 15H0v35h-50zm37-19h11v22h-11zm-4-5H2v6h-19zM-308-6H7v7h-315Z"/>
    ${rep(14,i=>`<rect fill="var(--sky)" x="${i*17-302}" y="-36" width="10" height="14"/>`)}
    <path fill="var(--sky)" d="M-75-48h20v19h-20z"/>${rep(7,i=>`<circle cx="${-17-i*43}" cy="0" r="11"/>`)}`;

  const scenes = {
    xianqin:`<g opacity=".52">${rep(6,i=>at(14+60*i,224,.64,flag))}</g>
      <path d="M0 258l130-23 66 5 119-11 87-7 198 13v65H0Z"/>
      <g class="cast">${at(433,146,1.15,bronze)}</g><path d="M313 236h244v12H313zm-18 17h286v9H295z" fill="var(--sky)" opacity=".5"/>`,
    qinhan:`<path d="M0 207l122-13 119 20 59-6 85-38 49-3 86 28 80 4v101H0Z"/>
      <path d="M0 196L135 182 255 201 395 144 531 182 600 186" fill="none" stroke="currentColor" stroke-width="21"/>
      ${at(399,157,1.27,house)}${at(399,61,.89,flag)}${at(209,198,.7,house)}${at(554,197,.75,house)}
      <g class="signal" fill="#f5ecd0"><path d="M377 61q-42-24-1-49-72 18-25 44z"/><path d="M353 47Q307 16 245 36Q339 30 357 53Z"/></g>
      <path d="M0 227l142-15 73 17 165-46 115 17 105 22v43l-212-60-135 44-167-20Z" fill="var(--sky)" opacity=".3"/>`,
    weijin:`<path fill="var(--sky)" d="M0 191l331-37-115 26 384-19v139H0Z"/>
      <path d="M0 252l80-20 114 25 202-60 80-2 124-31v136H0Z"/>
      ${at(462,166,.63,roof)}<g class="geese">${at(285,99,.85,bird)}${at(355,80,.54,bird)}${at(397,99,.35,bird)}</g>
      <g class="bamboo">${rep(4,i=>at(487+i*30,261,1-i*.1,`<path d="M0 0l41-251L6 0ZM16-104l-58-58 56 45-8-50 16 43 57-31-56 46zM32-181l-64-48 61 35-44-68 53 63 36-37-41 60z"/>`))}</g>`,
    suitang:`${at(505,130,1.18,pagoda)}${at(290,165,.64,pagoda)}
      <g class="city">${at(397,179,1.01,palace)}${at(173,210,.81,roof)}${at(577,207,.95,roof)}
      <path d="M0 239h600v61H0z"/><path d="M349 300l41-61h16l39 61Z" fill="var(--sky)" opacity=".65"/></g>
      <g class="lanterns" fill="#c9331e">${rep(5,i=>at(232+i*62,87-(i*23)%54,.52+i*.07,'<path d="M-7-12H7L11 3 6 13H-6L-11 3Z"/><path d="M-3 13h6v6h-6z" fill="currentColor"/>'))}</g>`,
    songyuan:`<path fill="var(--sky)" d="M0 181h600v119H0z"/>${at(219,175,.43,roof)}${at(290,164,.56,roof)}
      <path d="M0 199Q180 107 378 197L385 216Q187 130 0 220Z"/>
      <path d="M0 222H85Q164 107 263 222H373V211L177 159 0 210Z"/>
      <g class="sailing">${at(461,225,1.33,boat)}${at(307,255,.49,boat)}</g>
      ${rep(12,i=>`<path d="M${(i*97)%530} ${233+i*5}h${23+(i*7)%88}l-27 3z" opacity=".6"/>`)}
      <path d="M0 300v-50l86 21 174 20 340-13v22Z"/>`,
    mingqing:`<path d="M0 244V144L600 200V300H0Z" fill="#a43427"/><path d="M0 156v-10l600 47v22Z"/>
      ${at(438,151,1.12,palace)}<path d="M261 238h339v62H198Z"/>
      <path d="M331 300l84-62h45l70 62Z" fill="var(--sky)" opacity=".75"/>
      <path fill="var(--sky)" d="M422 243v-14a15 15 0 0 1 30 0v14Z"/><g class="doors"><path class="gateL" d="M416 244V221q0-20 21-20v43Z"/><path class="gateR" d="M459 244V221q0-20-22-20v43Z"/></g>
      ${rep(5,i=>at(40+i*42,166+i*5,.65,'<path d="M-5-6H5V0H-5zm0 36H5v6H-5zM0 36v13" stroke="currentColor" stroke-width="3"/><rect x="-17" width="34" height="30" rx="12" fill="#f9b75b"/>'))}`,
    jindai:`<g opacity=".68">${rep(8,i=>at(175+i*58,216,.78+i%3*.19,'<path d="M0 0v-83h47V0zM5-83v-8h37v8z"/>'+rep(4,k=>`<path fill="var(--sky)" d="M6 ${-75+k*17}h6v11H6zm13 0h6v11h-6zm13 0h6v11h-6z"/>`)))}</g>
      <path d="M410 191V77h44v114ZM405 77l27-43 27 43ZM430 41V11h4v30Z"/><circle cx="432" cy="104" r="15" fill="var(--sky)"/><path stroke="currentColor" stroke-width="3" d="M432 92v12l9 5" fill="none"/>
      <path d="M0 219h600v8H0zm0 22h600v59H0Z"/>
      <g class="rail">${at(542,227,1.05,train)}<path d="M532 153q-22-37-56-25t-65-11q-29-20-95-12 43 15 66 28t150 20" fill="#fff9ea" opacity=".9"/></g>`
  };

  // ---------- 12 套材料题专属动态情景剧场（420 × 124 宽幅画卷） ----------
  const clouds = `<g class="vg-cloud" opacity=".28"><path d="M34 32q14-14 34-8 14-10 30 2 14 2 14 14H26q-6-6 8-8Z"/><path d="M292 26q16-12 34-6 12-8 26 4 12 2 10 12h-76q-4-6 6-10Z"/></g>`;
  const stageBg = (sunX = 338, sunY = 38) => `<circle class="vg-sun" cx="${sunX}" cy="${sunY}" r="34" fill="var(--sun)" opacity=".78"/>${clouds}<path opacity=".16" d="M0 104l48-18 44 10 56-22 64 18 58-24 68 20 82-22v58H0Z"/>`;

  const DRAMAS = {
    ding: {
      title: "刑书铸鼎 · 熔金铭文",
      sub: "成文法公开化 · 青铜铭律",
      svg: () => `${stageBg(340, 36)}
        <g class="vg-embers" fill="#e65a28"><circle cx="176" cy="96" r="2.6"/><circle cx="204" cy="92" r="2.2"/><circle cx="238" cy="98" r="2.8"/><circle cx="256" cy="90" r="2"/><circle cx="190" cy="84" r="1.8"/></g>
        <g class="cast">${at(214, 72, 0.56, bronze)}</g>
        <path d="M126 112h176v6H126z" opacity=".45"/>`
    },
    court: {
      title: "公堂审案 · 惊堂木落",
      sub: "听讼断狱 · 明镜高悬",
      svg: () => `${stageBg(86, 36)}
        <g class="city">${at(214, 52, 0.82, roof)}</g>
        <rect x="176" y="42" width="76" height="18" rx="2" fill="var(--sky)" stroke="currentColor" stroke-width="2"/>
        <text x="214" y="55" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="serif">明镜高悬</text>
        <g class="vg-lantern" transform="translate(132 62)"><rect x="-7" y="0" width="14" height="18" rx="5" fill="#d94526"/><path d="M0-8v8M0 18v7" stroke="currentColor" stroke-width="1.8"/></g>
        <g class="vg-lantern l2" transform="translate(296 62)"><rect x="-7" y="0" width="14" height="18" rx="5" fill="#d94526"/><path d="M0-8v8M0 18v7" stroke="currentColor" stroke-width="1.8"/></g>
        <rect x="148" y="102" width="132" height="14" rx="2"/>
        <g class="vg-gavel" transform="translate(232 96)">
          <rect x="-18" y="-12" width="36" height="11" rx="2" fill="#8f2419"/>
        </g>
        <circle class="vg-wave" cx="232" cy="100" r="12" fill="none" stroke="#c83823" stroke-width="2.4"/>`
    },
    contract: {
      title: "契券分执 · 官印立据",
      sub: "傅别质剂 · 红契为凭",
      svg: () => `${stageBg(346, 38)}
        <g class="split" transform="translate(212 66) scale(0.72)">
          <g class="leftHalf"><path d="M-83-41H-2v82h-81z"/><path fill="var(--sky)" d="M-73-31h6v54h-6zm18 0h5v42h-5zm16 0h6v54h-6zm17 0h5v47h-5z"/></g>
          <g class="rightHalf"><path d="M2-41h81v82H2z"/><path fill="var(--sky)" d="M12-31h6v54h-6zm18 0h5v42h-5zm16 0h6v54h-6zm17 0h5v47h-5z"/></g>
        </g>
        <g class="vg-stamp" transform="translate(212 66)">
          <rect x="-15" y="-15" width="30" height="30" rx="3" fill="none" stroke="#c52d1e" stroke-width="3"/>
          <text x="0" y="5" text-anchor="middle" font-size="14" font-weight="900" fill="#c52d1e" font-family="serif">契</text>
        </g>`
    },
    bamboo: {
      title: "简牍律卷 · 展卷校读",
      sub: "律令正文 · 典籍考辨",
      svg: () => `${stageBg(92, 34)}
        <g class="unfold">${at(214, 66, 0.72, book)}</g>
        <rect class="vg-scan" x="148" y="26" width="16" height="80" fill="#fff7d6" opacity=".42"/>`
    },
    scale: {
      title: "权衡持平 · 天平定度",
      sub: "罪刑相当 · 礼法权衡",
      svg: () => `${stageBg(342, 36)}
        <path d="M210 26h4v80h-4zM176 104h72v7h-72z"/>
        <g class="vg-beam" transform="translate(212 40)">
          <rect x="-78" y="-3" width="156" height="6" rx="3"/>
          <path d="M-66 3l-16 32h32zM66 3l-16 32h32z" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M-84 35a18 11 0 0 0 36 0zM48 35a18 11 0 0 0 36 0z"/>
          <circle cx="0" cy="0" r="6" fill="#c98a12"/>
        </g>`
    },
    palace: {
      title: "御殿奏议 · 龙阙颁诏",
      sub: "上书言事 · 诏敕行天下",
      svg: () => `${stageBg(344, 34)}
        <g class="city">${at(214, 78, 0.52, palace)}</g>
        <g class="vg-scroll-drop" transform="translate(214 38)">
          <rect x="-34" y="-10" width="68" height="20" rx="4" fill="#f7e4ad" stroke="#a66f14" stroke-width="2"/>
          <rect x="-39" y="-12" width="7" height="24" rx="2" fill="#a66f14"/>
          <rect x="32" y="-12" width="7" height="24" rx="2" fill="#a66f14"/>
          <text x="0" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#7a2015" font-family="serif">诏令</text>
        </g>`
    },
    scroll_seal: {
      title: "法令刊行 · 颁行天下",
      sub: "雕版印律 · 宪章立制",
      svg: () => `${stageBg(86, 36)}
        <g class="publish">${at(212, 66, 0.72, press)}</g>
        <g class="vg-stamp" transform="translate(255 86)">
          <circle cx="0" cy="0" r="14" fill="none" stroke="#c52d1e" stroke-width="2.5"/>
          <text x="0" y="4" text-anchor="middle" font-size="11" font-weight="900" fill="#c52d1e" font-family="serif">颁</text>
        </g>`
    },
    field: {
      title: "田畴乡里 · 赋役农桑",
      sub: "户籍田制 · 基层治理",
      svg: () => `${stageBg(344, 34)}
        <g class="unfold">${at(214, 72, 0.72, fields)}</g>
        <g class="vg-bird">${at(106, 36, 0.45, bird)}${at(140, 26, 0.34, bird)}</g>`
    },
    forensic: {
      title: "提灯勘验 · 洗冤察微",
      sub: "重凭物证 · 勘验入卷",
      svg: () => `${stageBg(348, 36)}
        <g class="unearth">${at(176, 76, 0.48, bronze)}</g>
        <g class="vg-lens" transform="translate(242 62)">
          <circle cx="0" cy="0" r="22" fill="rgba(255,248,210,.38)" stroke="currentColor" stroke-width="4"/>
          <line x1="16" y1="16" x2="34" y2="34" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
          <circle cx="-6" cy="-6" r="5" fill="#fff" opacity=".6"/>
        </g>`
    },
    marriage: {
      title: "红笺家礼 · 婚书析产",
      sub: "户婚承继 · 人伦法度",
      svg: () => `${stageBg(340, 38)}
        <g class="publish" transform="translate(212 64)">
          <rect x="-56" y="-34" width="112" height="68" rx="4" fill="#c83526" stroke="#f5ce74" stroke-width="2.5"/>
          <rect x="-48" y="-26" width="96" height="52" fill="none" stroke="#f5ce74" stroke-width="1.2" stroke-dasharray="4 3"/>
          <text x="0" y="7" text-anchor="middle" font-size="20" font-weight="900" fill="#fff3d2" font-family="serif">礼 · 婚</text>
        </g>
        <g class="vg-petals" fill="#e87088">
          <circle cx="122" cy="36" r="4"/><circle cx="302" cy="32" r="4.5"/><circle cx="144" cy="92" r="3.5"/><circle cx="290" cy="88" r="4"/>
        </g>`
    },
    market: {
      title: "汴水千帆 · 市集通商",
      sub: "商事契约 · 涉外法度",
      svg: () => `${stageBg(86, 36)}
        <path d="M0 98Q105 86 210 98T420 98V124H0Z" opacity=".32"/>
        <g class="vg-sail">${at(228, 96, 0.72, boat)}${at(134, 102, 0.42, boat)}</g>`
    },
    gavel_modern: {
      title: "近代法堂 · 宪政新声",
      sub: "司法独立 · 近代转型",
      svg: () => `${stageBg(344, 34)}
        <g class="city" transform="translate(212 72)">
          <polygon points="-76,-22 0,-52 76,-22"/>
          <rect x="-72" y="-22" width="144" height="8"/>
          ${rep(5,i=>`<rect x="${-60+i*27}" y="-14" width="12" height="44"/>`)}
          <rect x="-82" y="30" width="164" height="10"/>
        </g>
        <g class="vg-gavel" transform="translate(284 82)">
          <rect x="-15" y="-9" width="30" height="10" rx="2" fill="#a82918"/>
          <line x1="0" y1="0" x2="18" y2="16" stroke="#a82918" stroke-width="4" stroke-linecap="round"/>
        </g>
        <circle class="vg-wave" cx="284" cy="92" r="10" fill="none" stroke="#c83823" stroke-width="2.2"/>`
    }
  };

  // 显式指定 + 智能语义路由，确保 74/74 全部材料题都有贴合案情的动态情景剧场
  const explicitMap = {
    L038: "ding", L041: "ding", N2: "ding", A01: "ding",
    L040: "contract", A10: "contract", L166: "contract", L203: "contract", L251: "contract", L253: "contract",
    N22: "forensic",
    L206: "market",
    L298: "field", N33: "field", A39: "field",
  };

  function resolveDramaKey(q) {
    if (explicitMap[q.id]) return explicitMap[q.id];
    const txt = `${q.material || ""} ${q.q || ""} ${q.source || ""}`;
    if (/铸刑书|铸刑鼎|青铜鼎|铁鼎|鼎上/.test(txt)) return "ding";
    if (/婚|嫁|妻|夫|七出|三不去|和离|离异|继承|立嗣|户绝|在室女|户律|分户/.test(txt)) return "marriage";
    if (/契约|借贷|傅别|质剂|典卖|红契|白契|田宅|买卖|典当|一田两主|租佃/.test(txt)) return "contract";
    if (/检验|尸|洗冤|埋藏|地中有藏|勘验|伤痕|物证|窃盗|盗贼/.test(txt)) return "forensic";
    if (/市集|盐铁|茶盐|商|市易|化外人|涉外|领事裁判|会审公廨|通商/.test(txt)) return "market";
    if (/田|农|井田|均田|一条鞭|摊丁入亩|青苗|保甲|乡里|赋役/.test(txt)) return "field";
    if (/宪法|约法|新刑律|民律|六法|大总统|议会|律师|陪审|大理院|法部|马锡五|边区|苏维埃/.test(txt)) return "gavel_modern";
    if (/颁|诏|上书|废除肉刑|肉刑|五复奏|三复奏|推恩令|铜匦|礼法之争|皇帝|奏请/.test(txt)) return "palace";
    if (/讯问|审理|断案|公堂|秋审|朝审|翻异别推|鞫谳|三法司|录囚|刑讯|狱|讼|告发|原告|被告|廷尉/.test(txt)) return "court";
    if (/五服|八议|官当|存留养亲|亲亲|罪刑法定|故意|过失|眚|连坐|重罪十条|十恶|量刑|从轻|从重|保辜|公罪/.test(txt)) return "scale";
    if (/刊印|雕版|大诰|宋刑统|会典|条法事类|报|令/.test(txt)) return "scroll_seal";
    if (/简|律|疏议|注律|律文|经|春秋决狱/.test(txt)) return "bamboo";
    if (q.era === "jindai") return "gavel_modern";
    if (q.era === "songyuan") return "market";
    return "court";
  }

  const palette=id=>`color:${SCENES[id].ink};--sky:${SCENES[id].sky};--sun:${SCENES[id].sun};background:${SCENES[id].sky}`;
  const svg=(id,body,box)=>`<svg class="vista" style="${palette(id)}" viewBox="${box}" fill="currentColor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  function panorama(id) {
    return svg(id,`<circle cx="442" cy="99" r="76" fill="${SCENES[id].sun}"/>${peak}${scenes[id]}`,"0 0 600 300");
  }
  function ribbon(id) {
    return `<div class="ribbon" style="--tone:${SCENES[id].ink}"><b>${SCENES[id].title}</b>${panorama(id)}</div>`;
  }
  function reenact(q) {
    if (!q || !q.material) return "";
    const key = resolveDramaKey(q);
    const d = DRAMAS[key] || DRAMAS.court;
    const eraId = SCENES[q.era] ? q.era : "xianqin";
    return `<figure class="vignette vignette-stage" data-drama="${key}" style="${palette(eraId)}">
      <div class="vg-head">
        <div class="vg-title-wrap">
          <span class="vg-badge">情景动画</span>
          <figcaption>${d.title}</figcaption>
        </div>
        <div class="vg-right">
          <small>${d.sub}</small>
          <button type="button" class="vg-replay" data-replay-vg="1" title="重播情景动画">重播 ↻</button>
        </div>
      </div>
      <div class="vg-canvas">${svg(eraId, d.svg(), "0 0 420 124")}</div>
    </figure>`;
  }

  // ---------- 论述题专属 18 套应景动态小动画（跨朝代全部门法 53/53 全覆盖） ----------
  const ESSAY_DRAMAS = {
    eco: {
      title: "天人合一 · 生态林水立法",
      sub: "时禁护林 · 泽被苍生",
      era: "xianqin",
      svg: () => `${stageBg(340, 34)}
        <path d="M0 96Q105 84 210 96T420 96V124H0Z" fill="#2d7a64" opacity=".42"/>
        <g class="vg-tree" transform="translate(116 92)"><path d="M0 0v-26M0-28l-16 18h32zM0-42l-13 16h26z" fill="#1e5e47" stroke="#1e5e47" stroke-width="2"/></g>
        <g class="vg-tree t2" transform="translate(294 90)"><path d="M0 0v-28M0-30l-17 19h34zM0-45l-14 17h28z" fill="#1e5e47" stroke="#1e5e47" stroke-width="2"/></g>
        <g class="vg-stamp" transform="translate(210 66)"><rect x="-34" y="-22" width="68" height="44" rx="4" fill="#f6f1de" stroke="#1e5e47" stroke-width="2.5"/><text x="0" y="-2" text-anchor="middle" font-size="11" font-weight="800" fill="#1e5e47" font-family="serif">毋伐幼木</text><text x="0" y="13" text-anchor="middle" font-size="10" fill="#2b6e56" font-family="serif">生态禁令</text></g>
        <g class="vg-petals" fill="#49a87a"><circle cx="152" cy="36" r="3.5"/><circle cx="268" cy="32" r="4"/><circle cx="174" cy="82" r="3"/></g>`
    },
    property: {
      title: "田底田面 · 物权典卖演进",
      sub: "井田均田 · 一田两主",
      era: "mingqing",
      svg: () => `${stageBg(346, 36)}
        <g class="unfold">${at(212, 74, 0.72, fields)}</g>
        <g class="vg-scroll-drop" transform="translate(142 44)"><rect x="-32" y="-12" width="64" height="24" rx="4" fill="#f7ebd2" stroke="#8a3324" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#8a3324" font-family="serif">田底所有</text></g>
        <g class="vg-scroll-drop" transform="translate(282 44)" style="animation-delay:.22s"><rect x="-32" y="-12" width="64" height="24" rx="4" fill="#e6f2ec" stroke="#1e5e47" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#1e5e47" font-family="serif">田面永佃</text></g>`
    },
    contract_law: {
      title: "傅别红契 · 契约诚信演进",
      sub: "立契为凭 · 诚实信用",
      era: "songyuan",
      svg: () => DRAMAS.contract.svg()
    },
    welfare: {
      title: "矜老恤幼 · 弱势保护与救济",
      sub: "三赦存留 · 居养安济",
      era: "qinhan",
      svg: () => `${stageBg(342, 34)}
        <g class="city">${at(212, 62, 0.76, roof)}</g>
        <g class="vg-embers" fill="#e89a2c"><circle cx="166" cy="88" r="3.2"/><circle cx="212" cy="82" r="3.8"/><circle cx="258" cy="88" r="3.2"/></g>
        <g class="vg-stamp" transform="translate(212 88)"><circle cx="0" cy="0" r="18" fill="#c83526"/><text x="0" y="6" text-anchor="middle" font-size="16" font-weight="900" fill="#fff6e0" font-family="serif">恤</text></g>`
    },
    admin_code: {
      title: "六典会典 · 古代行政法体系",
      sub: "以官统事 · 职权法定",
      era: "suitang",
      svg: () => `${stageBg(86, 34)}
        <g class="vg-six-cols">
          ${["吏","户","礼","兵","刑","工"].map((ch, i) => `<g transform="translate(${102 + i * 44} 68)"><rect x="-15" y="-26" width="30" height="52" rx="4" fill="#f7eed8" stroke="currentColor" stroke-width="2"/><text x="0" y="5" text-anchor="middle" font-size="15" font-weight="900" fill="#8f2419" font-family="serif">${ch}</text></g>`).join("")}
        </g>
        <rect class="vg-scan" x="86" y="38" width="22" height="60" fill="#ffd86b" opacity=".38"/>`
    },
    anticorrupt: {
      title: "考成肃纪 · 监察与反腐立法",
      sub: "六赃考课 · 激浊扬清",
      era: "mingqing",
      svg: () => `${stageBg(344, 34)}
        <g class="vg-beam" transform="translate(212 44)">
          <rect x="-74" y="-3" width="148" height="6" rx="3"/>
          <path d="M-62 3l-14 28h28zM62 3l-14 28h28z" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="0" cy="0" r="7" fill="#c98a12"/>
        </g>
        <g class="vg-stamp" transform="translate(212 92)"><rect x="-26" y="-14" width="52" height="28" rx="4" fill="#175c45"/><text x="0" y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#fff7e2" font-family="serif">清 · 廉</text></g>`
    },
    central_org: {
      title: "三省六部 · 中央权力组织法",
      sub: "决策审议执行 · 权责分合",
      era: "suitang",
      svg: () => `${stageBg(346, 36)}
        <g class="vg-mandala-mini" transform="translate(212 64)">
          <circle cx="0" cy="0" r="42" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 4"/>
          <circle cx="0" cy="0" r="24" fill="none" stroke="#c98a12" stroke-width="2"/>
        </g>
        <g class="vg-scroll-drop" transform="translate(128 64)"><rect x="-26" y="-13" width="52" height="26" rx="13" fill="#f7eed8" stroke="currentColor" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="serif">中书</text></g>
        <g class="vg-scroll-drop" transform="translate(212 64)" style="animation-delay:.16s"><rect x="-26" y="-13" width="52" height="26" rx="13" fill="#c83526"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#fff7e2" font-family="serif">门下</text></g>
        <g class="vg-scroll-drop" transform="translate(296 64)" style="animation-delay:.32s"><rect x="-26" y="-13" width="52" height="26" rx="13" fill="#f7eed8" stroke="currentColor" stroke-width="2"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="serif">尚书</text></g>`
    },
    local_org: {
      title: "郡县行省 · 央地组织法演进",
      sub: "犬牙相入 · 九州统辖",
      era: "songyuan",
      svg: () => `${stageBg(340, 34)}
        <path d="M110 86L164 46L212 62L266 42L318 82" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3" opacity=".7"/>
        <circle class="vg-wave" cx="212" cy="62" r="10" fill="none" stroke="#c83526" stroke-width="2.2"/>
        <circle cx="212" cy="62" r="7" fill="#c83526"/>
        <circle cx="110" cy="86" r="5" fill="#1e5e47"/><circle cx="164" cy="46" r="5" fill="#1e5e47"/><circle cx="266" cy="42" r="5" fill="#1e5e47"/><circle cx="318" cy="82" r="5" fill="#1e5e47"/>
        <text x="212" y="96" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="serif">中央枢机 · 郡县行省</text>`
    },
    crim_mind: {
      title: "原心定罪 · 主观罪过与责任",
      sub: "明辨故失 · 罪刑均衡",
      era: "qinhan",
      svg: () => DRAMAS.scale.svg()
    },
    crim_invest: {
      title: "封诊洗冤 · 侦查与法医勘验",
      sub: "重凭物证 · 科学检验",
      era: "songyuan",
      svg: () => DRAMAS.forensic.svg()
    },
    crim_prosecute: {
      title: "登闻铜匦 · 起诉与直诉机制",
      sub: "伸冤告发 · 公诉演进",
      era: "suitang",
      svg: () => `${stageBg(344, 34)}
        <g class="city" transform="translate(212 68)">
          <ellipse cx="0" cy="0" rx="34" ry="26" fill="#9c2419" stroke="#f2c96b" stroke-width="3"/>
          <ellipse cx="0" cy="0" rx="22" ry="16" fill="#f6ead0"/>
          <text x="0" y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#8c1f15" font-family="serif">登闻鼓</text>
        </g>
        <circle class="vg-wave" cx="212" cy="68" r="24" fill="none" stroke="#d4921c" stroke-width="2.6"/>`
    },
    crim_trial: {
      title: "五听鞫谳 · 审讯与防错审判",
      sub: "翻异别推 · 慎刑会审",
      era: "songyuan",
      svg: () => DRAMAS.court.svg()
    },
    civil_lit: {
      title: "情理法衡 · 民事听讼与调解",
      sub: "州县词讼 · 息讼止争",
      era: "mingqing",
      svg: () => `${stageBg(86, 36)}
        <g class="city">${at(212, 58, 0.72, roof)}</g>
        <g class="vg-stamp" transform="translate(212 88)"><rect x="-42" y="-14" width="84" height="28" rx="14" fill="#1e5e47"/><text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#fff7e2" font-family="serif">情 · 理 · 法</text></g>`
    },
    confucian: {
      title: "引礼入法 · 法律儒家化长卷",
      sub: "德主刑辅 · 一准乎礼",
      era: "weijin",
      svg: () => `${stageBg(340, 34)}
        <g class="cast">${at(166, 74, 0.44, bronze)}</g>
        <g class="vg-mandala-mini" transform="translate(262 66)">
          <circle cx="0" cy="0" r="28" fill="none" stroke="#2d7a64" stroke-width="8"/>
          <circle cx="0" cy="0" r="14" fill="none" stroke="#c98a12" stroke-width="2" stroke-dasharray="3 3"/>
        </g>
        <text x="214" y="114" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor" font-family="serif">礼法融合 · 德礼为本</text>`
    },
    penal_evo: {
      title: "五刑演进 · 刑罚文明之路",
      sub: "废除肉刑 · 封建五刑 · 近代转型",
      era: "qinhan",
      svg: () => `${stageBg(344, 34)}
        <path d="M96 76H328" stroke="currentColor" stroke-width="2.5" stroke-dasharray="6 4"/>
        <g class="vg-scroll-drop" transform="translate(114 66)"><rect x="-32" y="-14" width="64" height="28" rx="6" fill="#8f2419"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#fff5e0" font-family="serif">肉刑五刑</text></g>
        <g class="vg-scroll-drop" transform="translate(212 66)" style="animation-delay:.18s"><rect x="-32" y="-14" width="64" height="28" rx="6" fill="#c98a12"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#fff5e0" font-family="serif">封建五刑</text></g>
        <g class="vg-scroll-drop" transform="translate(310 66)" style="animation-delay:.36s"><rect x="-32" y="-14" width="64" height="28" rx="6" fill="#1e5e47"/><text x="0" y="4" text-anchor="middle" font-size="11" font-weight="800" fill="#fff5e0" font-family="serif">近代自由刑</text></g>`
    },
    code_evo: {
      title: "律典演进 · 法典体例长河",
      sub: "法经六篇 · 唐律十二 · 六法分立",
      era: "suitang",
      svg: () => DRAMAS.bamboo.svg()
    },
    huaxia: {
      title: "中华法系 · 东亚辐射与两创",
      sub: "独树一帜 · 创造性转化",
      era: "suitang",
      svg: () => `${stageBg(210, 42)}
        <circle class="vg-wave" cx="210" cy="54" r="24" fill="none" stroke="#d4921c" stroke-width="2.4"/>
        <path d="M0 98Q105 86 210 98T420 98V124H0Z" opacity=".32"/>
        <g class="vg-sail">${at(212, 96, 0.68, boat)}</g>`
    },
    women_modern: {
      title: "平权宪政 · 近代法治新声",
      sub: "主权在民 · 男女平权",
      era: "jindai",
      svg: () => DRAMAS.gavel_modern.svg()
    }
  };

  const essayExplicit = {
    S120: "confucian", S121: "penal_evo", S122: "code_evo", S123: "crim_trial",
    S124: "huaxia", S125: "women_modern", S126: "civil_lit",
    S127: "crim_mind", S128: "crim_mind", S129: "civil_lit", S130: "property",
    S131: "crim_invest", S132: "crim_prosecute", S133: "crim_trial", S134: "crim_trial",
    S135: "civil_lit", S136: "contract_law", S137: "eco", S138: "property",
    S139: "contract_law", S140: "welfare", S141: "admin_code", S142: "anticorrupt",
    S143: "central_org", S144: "local_org",
  };

  function resolveEssayDrama(q) {
    if (essayExplicit[q.id]) return essayExplicit[q.id];
    const txt = `${q.title || ""} ${q.source || ""}`;
    if (/生态|环境|林|水|田律|自然资源/.test(txt)) return "eco";
    if (/物权|所有权|典权|永佃|一田两主|田制|土地/.test(txt)) return "property";
    if (/契约|合同|傅别|质剂|典卖|红契|商事/.test(txt)) return "contract_law";
    if (/弱势|老幼|恤刑|存留养亲|救济|居养|恤囚/.test(txt)) return "welfare";
    if (/六典|会典|行政法/.test(txt)) return "admin_code";
    if (/监察|考课|考成|反腐|贪|养廉|六赃/.test(txt)) return "anticorrupt";
    if (/三省|六部|三公|内阁|军机|中央/.test(txt)) return "central_org";
    if (/地方|郡县|行省|央地|自治/.test(txt)) return "local_org";
    if (/侦查|勘验|法医|洗冤|封诊/.test(txt)) return "crim_invest";
    if (/起诉|直诉|铜匦|登闻鼓|公诉|公室告/.test(txt)) return "crim_prosecute";
    if (/审讯|刑讯|五听|鞫谳|翻异|会审|秋审|复奏|司法/.test(txt)) return "crim_trial";
    if (/民事|听讼|调解|枫桥|婚姻|继承/.test(txt)) return "civil_lit";
    if (/儒家|礼法|引礼|一准乎礼|明德慎罚|春秋决狱/.test(txt)) return "confucian";
    if (/五刑|肉刑|刑罚|折杖|凌迟/.test(txt)) return "penal_evo";
    if (/体例|法经|律令格式|编敕|律例|法典/.test(txt)) return "code_evo";
    if (/中华法系|东亚|辐射/.test(txt)) return "huaxia";
    if (/女性|女权|平权|宪政|约法|近代|礼法之争|马锡五|三三制/.test(txt)) return "women_modern";
    return "crim_mind";
  }

  function reenactEssay(q) {
    if (!q || q.type !== "essay") return "";
    const key = resolveEssayDrama(q);
    const d = ESSAY_DRAMAS[key] || ESSAY_DRAMAS.crim_mind;
    const eraId = SCENES[q.era] ? q.era : (d.era || "suitang");
    return `<figure class="vignette vignette-stage essay-vignette" data-essay-drama="${key}" style="${palette(eraId)}">
      <div class="vg-head">
        <div class="vg-title-wrap">
          <span class="vg-badge">论述意境</span>
          <figcaption>${d.title}</figcaption>
        </div>
        <div class="vg-right">
          <small>${d.sub}</small>
          <button type="button" class="vg-replay" data-replay-vg="1" title="重播应景动画">重播 ↻</button>
        </div>
      </div>
      <div class="vg-canvas">${svg(eraId, d.svg(), "0 0 420 124")}</div>
    </figure>`;
  }

  return {panorama,ribbon,reenact,reenactEssay};
})();
const {panorama,ribbon,reenact,reenactEssay} = sceneArt;
