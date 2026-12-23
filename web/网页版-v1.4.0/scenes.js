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

// 场景只是离线矢量图。只给入卷页与指定案情添加一次性动画。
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
  const split = '<g class="leftHalf"><path d="M-83-41H-1v82h-82z"/><path fill="var(--sky)" d="M-73-31h6v54h-6zm18 0h5v42h-5zm16 0h6v54h-6zm17 0h5v47h-5z"/></g><g class="rightHalf"><path d="M1-41h82v82H1z"/><path fill="var(--sky)" d="M12-31h6v54h-6zm18 0h5v42h-5zm16 0h6v54h-6zm17 0h5v47h-5z"/></g>';
  const cases = [
    ['L038 L041 N2','刑书铸鼎',bronze,'cast'],
    ['L040','契券分执',split,'split'],
    ['L079 L081 N7','简牍入案',book,'unfold'],
    ['L117 L118 N13','律文校读',book,'unfold'],
    ['N22','地中有藏',bronze,'unearth'],
    ['L166 L203 L251 L253','契约立据',split,'publish'],
    ['L205 N27 L167 N31','公堂审案',roof,'city'],
    ['L206','市集争讼',roof,'city'],
    ['N33','乡里听讼',fields,'city'],
    ['L294 L295 L296 L299 N37 N40','法令刊行',press,'publish'],
    ['L298','田畴新政',fields,'unfold']
  ];
  const palette=id=>`color:${SCENES[id].ink};--sky:${SCENES[id].sky};background:${SCENES[id].sky}`;
  const svg=(id,body,box)=>`<svg class="vista" style="${palette(id)}" viewBox="${box}" fill="currentColor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  function panorama(id) {
    return svg(id,`<circle cx="442" cy="99" r="76" fill="${SCENES[id].sun}"/>${peak}${scenes[id]}`,"0 0 600 300");
  }
  function ribbon(id) {
    return `<div class="ribbon" style="--tone:${SCENES[id].ink}"><b>${SCENES[id].title}</b>${panorama(id)}</div>`;
  }
  function reenact(q) {
    const item=cases.find(c=>c[0].split(" ").includes(q.id));
    if (!item) return "";
    const [,caption,art,motion]=item;
    return `<figure class="vignette" style="${palette(q.era)}"><figcaption>${caption}</figcaption>${svg(q.era,`<g class="${motion}">${art}</g>`,"-157 -98 314 196")}</figure>`;
  }
  return {panorama,ribbon,reenact};
})();
const {panorama,ribbon,reenact} = sceneArt;

