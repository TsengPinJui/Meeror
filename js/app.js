/* =====================================================================
 * 鏡伴 Meeror｜畫面程式（Phase 1 前端原型）
 * 只透過 window.Api 取得資料，不直接讀取模擬資料。
 * ===================================================================== */
{
const API = window.Api, DAY = window.MeerorEngine.day, LIB = window.MeerorEngine.library, TH = window.MeerorEngine.themes;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* 正式 logo：英文 Meeror 用圖上的字，中文「鏡伴」用一般字體。原始檔在 assets/logo/source */
// 淺色底的 logo 顏色：'navy' 深藍（試用中）或 'black' 原本的黑色。改這一個字就能換回來，深色底不受影響
const LOGO_INK = 'navy';
const LOGO = Object.fromEntries(['horizontal_light', 'horizontal_dark', 'word_light', 'word_dark', 'icon_light', 'icon_dark', 'icon_navy', 'icon_glow', 'icon_book'].map(k => [k, `assets/logo/${k}${LOGO_INK === 'navy' && k.endsWith('_light') ? '_navy' : ''}.webp`]));
document.documentElement.style.setProperty('--logo-ink', LOGO_INK === 'navy' ? '#012656' : '#000');

/* ---------- 圖示 ---------- */
/* 魔法棒：斜的棒子加星光。沒有底色，先畫一層白色描邊，疊在照片或文字上才看得清楚 */
const WAND = (d => `<path class="wh" d="${d}"/><path d="${d}"/>`)('M3.4 18.2L12 9.6a1.7 1.7 0 0 1 2.4 2.4L5.8 20.6a1.7 1.7 0 0 1-2.4-2.4zM9.6 12l2.4 2.4M18 1.8c.45 2.7 1.5 3.75 4.2 4.2-2.7.45-3.75 1.5-4.2 4.2-.45-2.7-1.5-3.75-4.2-4.2 2.7-.45 3.75-1.5 4.2-4.2zM8.6 3.2v3M7.1 4.7h3M19.4 14.4v3M17.9 15.9h3');
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  horn: '<path d="M4 10v4h3l7 4V6l-7 4zM17.5 9.5a4 4 0 0 1 0 5"/>',
  clap: '<rect x="3" y="10" width="18" height="11" rx="2.5"/><path d="M3.4 7.2 18.8 3.4l.8 3L4.2 10.2z"/><path class="cut" d="M8 6.2l2.4 2.4M13 5l2.4 2.4"/>',
  chat: '<path d="M12 4c-5 0-9 3.3-9 7.6 0 2.4 1.3 4.5 3.3 5.9L5.6 21l4-2.1c.8.2 1.6.2 2.4.2 5 0 9-3.2 9-7.5S17 4 12 4z"/><path class="cut" d="M8.3 11.6h.01" stroke-width="2.4"/><path class="cut" d="M12 11.6h.01" stroke-width="2.4"/><path class="cut" d="M15.7 11.6h.01" stroke-width="2.4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path class="cut" d="M4 7l8 6.5L20 7"/>',
  eyeoff: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  arrow: '<path d="M20 12H4M10.5 5.5 4 12l6.5 6.5"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  next: '<path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5"/>',
  tick: '<path d="M4.5 12.5l5 5L20 7"/>',
  minus: '<path d="M5 12h14"/>',
  grip: '<path d="M5 8.5h14M5 15.5h14"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
  branch: '<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 7.5v9M18 10.5c0 4-6 3-11 6"/>',
  starf: '<path fill="currentColor" d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14c.8 1.3 2 2 3.5 2s2.7-.7 3.5-2M9 9.5v.5M15 9.5v.5"/>',
  crop: '<path d="M7 2.5V17h14.5M2.5 7H17v14.5"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="M4 17l4.5-4 3.5 3 3-2.5 5 4"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  hearts: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z"/><path class="cut" fill="#fff" d="M12 15.6s-3.2-2-4.1-4.1A2.2 2.2 0 0 1 12 10.1a2.2 2.2 0 0 1 4.1 1.4c-.9 2.1-4.1 4.1-4.1 4.1z"/>',
  pin: '<path d="M12 21s7-6 7-11.5a7 7 0 0 0-14 0C5 15 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  cake: '<rect x="4" y="11" width="16" height="9" rx="2"/><path d="M4 15c2 1.6 4 1.6 5.3 0 1.4 1.6 4 1.6 5.4 0 1.3 1.6 3.3 1.6 5.3 0M12 11V7.5M12 4.5v.01"/>',
  flag: '<path d="M6 21V4M6 5h11l-2 3.5 2 3.5H6"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.5-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.2l2.7 2.7L16 9.5"/>',
  puzzle: '<path d="M5 8h4a2.3 2.3 0 1 1 4.5 0H18v4.2a2.3 2.3 0 1 1 0 4.5V20H5z"/>',
  plane: '<path d="M21 3 3 10.5l6.5 3L12.5 20z"/><path d="M21 3 9.5 13.5"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7 10 4h4l1.5 3"/><circle cx="12" cy="13.5" r="3.5"/>',
  mount: '<path d="M2.5 19.5 9 8l4 6.5 2.5-3.5 6 8.5z"/>',
  cup: '<path d="M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M9 3.5v2.5M13 3.5v2.5"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3 5v13.5c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5V20"/>',
  male: '<circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/>',
  female: '<circle cx="12" cy="9" r="5.5"/><path d="M12 14.5V21M9 18h6"/>',
  ruler: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M7 7h4M7 11h3M7 15h4M7 19h3"/>',
  scale: '<rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M8 11a4 4 0 0 1 8 0zM12 11l1.5-2.5"/>',
  layers: '<path d="M12 3.5l8.5 4.300L12 12 3.5 7.800zM3.5 12l8.5 4.300 8.5-4.300M3.5 16.200l8.5 4.300 8.5-4.300"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 2.5V6M14 2.5V6M10 18v3.5M14 18v3.5M2.5 10H6M2.5 14H6M18 10h3.5M18 14h3.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  flower: '<path d="M6.5 4.6 9.4 7 12 2.8 14.6 7l2.9-2.4V10a5.5 5.5 0 0 1-11 0z"/><path d="M12 15.5V22M12 21.4c-.4-2.8-2.3-4.4-5.6-4.4.4 2.8 2.3 4.4 5.6 4.4zM12 21.4c.4-2.8 2.3-4.4 5.6-4.4-.4 2.8-2.3 4.4-5.6 4.4z"/>',
  sparkle: '<path d="M10 5.5c.9 4.4 2.6 6.1 7 7-4.4.9-6.1 2.6-7 7-.9-4.4-2.6-6.1-7-7 4.4-.9 6.1-2.6 7-7z"/><path d="M18.5 2.5c.4 2.1 1.2 2.9 3.3 3.3-2.1.4-2.9 1.2-3.3 3.3-.4-2.1-1.2-2.9-3.3-3.3 2.1-.4 2.9-1.2 3.3-3.3z"/>', cards: '<rect x="3.5" y="6" width="11.5" height="15" rx="2.5"/><path d="M8 3h9.5A2.5 2.5 0 0 1 20 5.5V17"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  wand: WAND, undo: '<path d="M8.5 4.5L4 9l4.5 4.5M4.4 9H14a5.5 5.5 0 0 1 0 11h-3.5"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.8 3.6v4.2h-4.2"/>',
  funnel: '<path d="M4 5h16l-6.2 7.4V19l-3.6-2v-4.6z"/>',
  gear: '<path d="M10.2 5.2L10.4 2.4L13.6 2.4L13.8 5.2L15.6 6.0L17.6 4.1L19.9 6.4L18.0 8.4L18.8 10.2L21.6 10.4L21.6 13.6L18.8 13.8L18.0 15.6L19.9 17.6L17.6 19.9L15.6 18.0L13.8 18.8L13.6 21.6L10.4 21.6L10.2 18.8L8.4 18.0L6.4 19.9L4.1 17.6L6.0 15.6L5.2 13.8L2.4 13.6L2.4 10.4L5.2 10.2L6.0 8.4L4.1 6.4L6.4 4.1L8.4 6.0z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  twin: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  vibe: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 9v6M19.5 9v6M2 10.5v3M22 10.5v3"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  mute: '<path d="M9 18V9M9 6l10-2v9"/><circle cx="6.5" cy="18" r="2.5"/><path d="M4 3l17 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.2.8 3.5 2.8 3.5 5.7"/>',
  import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  horn: '<path d="M3.5 10.5v4l15 4.5V6z"/><path d="M7 15.6V18a2.5 2.5 0 0 0 5 .3v-1.2M21.5 11v3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  redo: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-.5a6 6 0 0 1-5-2.7L3.3 14a1.5 1.5 0 0 1 2.4-1.8L8 15"/>'
};
const ic = (n, cls) => `<svg ${cls ? `class="${cls}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
const PRIV = { public: { t: '公開', i: 'eye' }, twin: { t: '僅 Twin 可用', i: 'twin' }, private: { t: '完全私人', i: 'lock' } };
const pvNow = p => `<p class="pvnow ${p}">${ic(PRIV[p].i)}${{ public: '可用於配對，Twin 也可以對別人說', twin: '只給你的 Twin 了解你，不會對外說', private: '只有你看得到，配對和 Twin 都不使用' }[p]}</p>`;
/* 輸入資料的地方，用淺色小字寫出這個欄位目前的權限與用途；內容由共用規則產生，和實際行為一致 */
const useOf = (id, id2, priv) => `<p class="use"${id2 ? ` id="${id2}"` : ''}>${ic(PRIV[priv || field(id).priv].i)}${useNote(id, priv || field(id).priv)}</p>`, useNote = window.MeerorEngine.social.useNote;
/* 範圍條件的文字與「不限」判斷，和後端共用 */
const RANGE = window.MeerorEngine.social;
const USE_LATER = '每項資料的權限，之後都可以在「設定 › 隱私權限」變更。';
const pv = p => `<span class="pv ${p}">${ic(PRIV[p].i)}${PRIV[p].t}</span>`;

/* ---------- 頭像與人物插圖 ----------
 * 原型用原創插畫代替照片。後端若回傳 c.photo（圖片網址），配對卡會改用照片。
 * 髮型與配色由 hue 決定，同一個人在各頁看起來一致。 */
const HAIR = ['short', 'bob', 'bun', 'long'];
function bust(hue) {
  const h = hue || 220, st = HAIR[Math.round(h / 9) % 4];
  const hair = ['#2b2230', '#3b2a26', '#241f2b', '#4a3227'][Math.round(h / 20) % 4], hi = '#7a5a4c';
  const top = [`hsl(${h} 32% 88%)`, '#f3ece2', `hsl(${h} 38% 62%)`][Math.round(h / 30) % 3];
  const back = {
    long: 'M200 58C118 56 98 128 102 200c3 66-22 122-34 190 44 26 220 26 264 0-12-68-37-124-34-190 4-72-16-144-98-142z',
    bob: 'M200 60C120 58 104 126 106 190c1 44-10 70-14 92 34 16 182 16 216 0-4-22-15-48-14-92 2-64-14-132-94-130z',
    bun: 'M200 30c-26 0-40 18-38 38-42 14-54 64-50 122 4 40 24 60 34 70h108c10-10 30-30 34-70 4-58-8-108-50-122 2-20-12-38-38-38z',
    short: 'M200 62c-70 0-92 46-86 112l12 30h148l12-30c6-66-16-112-86-112z' }[st];
  const fringe = {
    long: 'M126 184c-4-62 24-104 74-104s78 42 74 104c-10-14-18-34-22-54-12 14-30 20-50 20-22 0-40-4-52-14-6 18-14 36-24 48z',
    bob: 'M126 178c-4-60 26-98 74-98s78 38 74 98c-4-16-8-26-14-34-40 10-80 10-120 0-6 8-10 18-14 34z',
    bun: 'M128 172c-2-56 26-90 72-90s74 34 72 90c-10-30-34-52-72-64-38 12-62 34-72 64z',
    short: 'M124 170c-10-62 22-98 78-98 54 0 84 34 74 98-6-18-12-28-20-36-34 4-66-2-88-18-16 14-32 30-44 54z' }[st];
  const skin = '#f6d3bf', sh = '#e6b49d';
  return `<rect width="400" height="460" fill="url(#bg${h})"/><circle cx="330" cy="90" r="120" fill="#fff" opacity=".16"/>
  <path d="${back}" fill="${hair}"/>
  <path d="M170 236h60v62c0 18-60 18-60 0z" fill="${sh}"/>
  <path d="M40 460c4-104 50-150 122-164 14 22 62 22 76 0 72 14 118 60 122 164z" fill="${top}"/>
  <path d="M158 294c12 32 72 32 84 0l12 6c-14 44-94 44-108 0z" fill="#fff" opacity=".45"/>
  <g stroke="#1b2433" stroke-opacity=".07" stroke-width="5" fill="none"><path d="M96 350c-10 30-14 70-14 110M304 350c10 30 14 70 14 110M150 356c-4 40-4 70-4 104M250 356c4 40 4 70 4 104M200 360v100"/></g>
  ${st === 'long' ? '' : `<ellipse cx="129" cy="190" rx="10" ry="17" fill="${sh}"/><ellipse cx="271" cy="190" rx="10" ry="17" fill="${sh}"/>`}
  <path d="M130 166c0-56 30-82 70-82s70 26 70 82c0 58-30 98-70 98s-70-40-70-98z" fill="${skin}"/>
  <ellipse cx="156" cy="212" rx="16" ry="9" fill="#f29b8e" opacity=".35"/><ellipse cx="244" cy="212" rx="16" ry="9" fill="#f29b8e" opacity=".35"/>
  <g fill="none" stroke="${hair}" stroke-linecap="round"><path d="M150 164q14-8 28-2M222 162q14-6 28 2" stroke-width="4.5"/><path d="M150 186q14-13 29 0M221 186q15-13 29 0" stroke-width="4"/></g>
  <g fill="${hair}"><ellipse cx="165" cy="189" rx="7.5" ry="8.5"/><ellipse cx="235" cy="189" rx="7.5" ry="8.5"/></g><g fill="#fff"><circle cx="168" cy="186" r="2.6"/><circle cx="238" cy="186" r="2.6"/></g>
  <path d="M200 194q-6 16 2 19" fill="none" stroke="${sh}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M181 230q19 15 38 0" fill="none" stroke="#c65a5a" stroke-width="5" stroke-linecap="round"/>
  <path d="${fringe}" fill="${hair}"/><path d="M160 104q30-20 66-10" fill="none" stroke="${hi}" stroke-width="7" stroke-linecap="round" opacity=".45"/>
  ${st === 'long' ? `<path d="M128 170c-10 60 4 130-34 218 34-4 58-60 56-120-10-24-20-54-22-98zM272 170c10 60-4 130 34 218-34-4-58-60-56-120 10-24 20-54 22-98z" fill="${hair}"/>` : ''}`;
}
const bustBg = h => `<defs><linearGradient id="bg${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 34% 90%)"/><stop offset="1" stop-color="hsl(${h + 25} 30% 68%)"/></linearGradient></defs>`;
/* kind：空值＝真人；true 或 'ai'＝AI Twin；'group'＝群組；'bell'＝系統通知 */
function av(name, hue, size = 48, kind) {
  const h = hue || 220, box = inner => `<div class="av" style="width:${size}px;height:${size}px">${inner}</div>`;
  if (kind === 'gone') return box('<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#c3cad8"/><g fill="#fff"><circle cx="24" cy="19" r="8"/><path d="M8 48c0-10 7-16 16-16s16 6 16 16z"/></g></svg>');
  if (kind === 'group' || kind === 'bell') return box(`<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="${kind === 'group' ? '#2b3f8f' : '#2878F0'}"/><g transform="translate(11 11) scale(1.08)" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${kind === 'group' ? IC.users : IC.bell}</g></svg>`);
  if (kind) return box(`<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#101a4f"/><circle cx="24" cy="22" r="19" fill="#2878F0" opacity=".28"/><g fill="#2878F0" fill-opacity=".35" stroke="#8fc0ff" stroke-width="1.1" stroke-linejoin="round"><path d="M7 48c1-9 7-12 13-13.5V30h8v4.5C34 36 40 39 41 48z"/><path d="M24 9c-6 0-9 4.5-9 10.5S19 32 24 32s9-6.5 9-12.5S30 9 24 9z"/></g><path d="M24 9v23M15.5 17h17M16 23h16M19 11l-3 9 8 12 8-12-3-9M20 35l4 6 4-6M10 41l14 0 14 0" fill="none" stroke="#8fc0ff" stroke-width=".5" opacity=".8"/></svg>`);
  return box(`<svg viewBox="92 62 216 216">${bustBg(h)}${bust(h)}</svg>`);
}
function portrait(c) {
  if (c.photo) return `<img src="${esc(c.photo)}" alt="${esc(c.name)}的照片">`;
  return `<svg viewBox="0 36 400 315" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(c.name)}的示意插畫">${bustBg(c.hue)}${bust(c.hue)}</svg>`;
}

/* ---------- 狀態 ---------- */
const S = { user: null, persona: null, ideal: null, ischema: null, twin: null, interests: null, scripts: [], chats: [], feed: [], notes: [], cont: [], match: null, likes: [], works: [], memories: [], other: {} };
let V = { route: 'auth', authMode: 'login', ptab: 'overview', htab: '', mmain: 'rec', mview: null, mopen: '', stab: 'rec', theme: '', tags: [], iopen: { basic: true }, ifilter: 'all', iq: {}, idraft: null, icount: null, isaving: false, ctab: 'all', q: '', searching: false,
  ob: { step: 0, choice: 'quick', picks: {}, custom: [] }, chat: null, room: null, sum: null, sheet: null, gen: null };
try { const u = JSON.parse(localStorage.getItem('meeror.ui')); if (u) ['ptab', 'stab', 'ctab'].forEach(k => { if (u[k]) V[k] = u[k]; }); if (!['rec', 'duo', 'solo', 'fav'].includes(V.stab)) V.stab = 'rec'; if (!['all', 'human', 'group'].includes(V.ctab)) V.ctab = 'all'; } catch (e) {}
const saveUi = () => { try { localStorage.setItem('meeror.ui', JSON.stringify({ ptab: V.ptab, stab: V.stab, ctab: V.ctab })); } catch (e) {} };

/* ---------- 動效：重新繪製後才加上，播完就移除；裝置設定減少動態效果時由 CSS 關閉 ---------- */
const M = window.MEEROR_MOTION, calm = M.calm, H = window.MEEROR_HAPTICS, FEEL = window.MEEROR_FEEL, READ = window.MEEROR_READ;
function fx(sel, cls, ms = 900) { document.querySelectorAll(sel).forEach(el => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }); }

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
/* 年齡、身高、體重只收整數（到個位），也可以留空；不自動改掉使用者打的內容，送出時才提示 */
const WHOLE = { age: 26, height: 170, weight: 60 };
const wholeOf = v => String(v).normalize('NFKC').trim();
const wholeErr = (id, v) => WHOLE[id] && v && !/^[1-9]\d{0,2}$/.test(v) ? `${field(id).label}請填整數，例如 ${WHOLE[id]}` : '';
function showWhole(input, p, msg) { p.textContent = msg; if (msg) { input.setAttribute('aria-invalid', 'true'); input.focus(); } else input.removeAttribute('aria-invalid'); return !!msg; }
const field = id => (S.persona.fields.find(f => f.id === id) || {});
const scriptById = id => S.scripts.find(s => s.id === id) || S.works.find(s => s.id === id) || S.other[id] || {};
/* 不在公開劇本庫的作品（已下架、草稿、別人分享的）另外載入 */
async function ensureScript(id) { if (!scriptById(id).id) { try { S.other[id] = await API.scripts.get(id); } catch (e) { console.warn(e.message); } } return scriptById(id); }
async function refreshScripts() { S.other = {}; [S.scripts, S.works] = await Promise.all([API.scripts.list(), API.scripts.mine(), SERIES.load().catch(e => console.warn(e.message))]); }
const coverUrl = s => s && s.coverAsset ? API.scenes.url(s.coverAsset) : '';
const img = (src, alt) => src ? `<img src="${esc(src)}" alt="${esc(alt || '')}" loading="lazy">` : '';

/* 首頁與「我的」共用的品牌列。配對頁的 logo 和四個分頁放在同一行（.mtabs），不用這一列 */
const bellBtn = cls => `<button class="ibtn bell ${cls || ''}" data-a="notes" aria-label="通知${S.notes.length && !V.notesSeen ? '，有新通知' : ''}">${ic('bell')}${S.notes.length && !V.notesSeen ? '<i></i>' : ''}</button>`;
/* 配對頁不放通知鈴鐺，改放在聊天頁 */
/* 橫式 logo 加「鏡伴」。中文的大小與位置依圖上英文的大寫字高與基線換算，比例在 css 的 .hlogo */
// 品牌名「鏡伴」：Noto Sans TC 字重 700 的外框，範圍剛好是筆畫邊緣。所有當品牌名用的「鏡伴」都用這一個，粗細才會一致；不靠網頁字型，每支手機都一樣
const CN = '<svg class="cn" viewBox="0 0 1955 951" role="img" aria-label="鏡伴"><path fill="currentColor" d="M420 70H931V161H420ZM394 252H948V345H394ZM498 178 595 158Q606 180 616 208Q625 235 630 255L529 279Q526 259 517 230Q508 202 498 178ZM750 158 859 177Q844 208 830 235Q817 262 806 282L714 262Q724 240 734 210Q745 180 750 158ZM545 565V609H803V565ZM545 453V496H803V453ZM445 379H908V683H445ZM524 660H636Q633 716 621 762Q609 807 584 842Q558 877 513 904Q468 931 396 951Q391 937 380 920Q370 902 358 886Q346 869 334 859Q393 846 429 828Q465 811 484 787Q504 763 512 732Q521 700 524 660ZM83 258H372V358H83ZM37 431H402V532H37ZM45 589 122 569Q134 611 144 660Q154 708 157 743L76 765Q75 728 66 680Q57 631 45 589ZM24 817Q74 810 137 799Q200 788 270 776Q341 763 411 750L420 850Q323 870 224 890Q126 910 47 926ZM322 562 408 582Q396 625 384 669Q371 713 360 744L287 725Q294 702 300 673Q307 644 313 614Q319 585 322 562ZM172 298H276V836L172 855ZM693 663H804V822Q804 843 807 846Q812 851 821 851Q825 851 831 851Q837 851 841 851Q845 851 850 850Q854 849 857 848Q863 844 867 827Q869 817 870 796Q870 776 870 749Q886 762 914 776Q941 791 964 798Q961 827 958 854Q954 881 949 894Q942 909 932 918Q923 927 909 934Q898 939 882 941Q865 943 851 943Q842 943 832 943Q821 943 810 943Q800 943 792 943Q774 943 753 937Q732 931 719 919Q706 906 700 886Q693 865 693 819ZM198 2 286 43Q257 102 218 160Q179 219 134 270Q89 322 43 360Q41 346 33 322Q25 299 16 274Q7 250 0 236Q56 195 110 133Q164 71 198 2ZM155 132 205 46Q249 66 292 92Q334 118 372 145Q409 172 434 196L376 291Q351 266 315 238Q279 209 238 182Q196 154 155 132ZM593 26 698 0Q713 22 726 50Q740 79 746 101L637 132Q631 110 618 80Q606 50 593 26ZM1565 22H1686V948H1565ZM1342 325H1914V436H1342ZM1301 570H1955V681H1301ZM1338 96 1439 58Q1457 91 1474 128Q1490 166 1504 202Q1517 238 1522 267L1414 310Q1409 282 1398 245Q1386 208 1370 169Q1355 130 1338 96ZM1811 51 1934 93Q1917 131 1898 170Q1879 208 1860 243Q1842 278 1826 306L1728 267Q1743 238 1758 200Q1774 162 1788 123Q1803 84 1811 51ZM1238 11 1349 47Q1315 132 1268 216Q1222 301 1168 376Q1115 452 1058 509Q1053 494 1042 471Q1031 448 1018 424Q1005 400 995 386Q1043 340 1088 280Q1134 220 1172 151Q1210 82 1238 11ZM1141 287 1255 173V174V945H1141Z"/></svg>';
const hLogo = dark => `<span class="hlogo${dark ? ' dk' : ''}"><img src="${dark ? LOGO.horizontal_dark : LOGO.horizontal_light}" alt="Meeror">${CN}</span>`;
// 橫幅的排法：'stack' 上面鏡伴、下面 Meeror（試用中）或 'row' 原本的橫式一行。改這一個字就能換回來，分享內容的 logo 不受影響
const BRAND_LAYOUT = 'stack';
const sLogo = dark => `<span class="slogo${dark ? ' dk' : ''}"><img src="${dark ? LOGO.icon_dark : LOGO.icon_light}" alt=""><span>${CN}<img src="${dark ? LOGO.word_dark : LOGO.word_light}" alt="Meeror"></span></span>`;
const barLogo = dark => (BRAND_LAYOUT === 'stack' ? sLogo : hLogo)(dark);
// 首頁專用：同一列由左到右是圖示、鏡伴、Meeror。HOME_LOGO 改 'bar' 就跟「我」和聊天頁用一樣的排法
const HOME_LOGO = 'line';
const lLogo = dark => `<span class="llogo${dark ? ' dk' : ''}"><img src="${dark ? LOGO.icon_dark : LOGO.icon_light}" alt="">${CN}<img class="w" src="${dark ? LOGO.word_dark : LOGO.word_light}" alt="Meeror"></span>`;
const brandBar = (right, bell = true, home = false) => `<div class="brand">${(home && HOME_LOGO === 'line' ? lLogo : barLogo)(isDark())}<span class="grow"></span>${bell ? bellBtn() : ''}${right || ''}</div>`;

/* 「我的故事」的固定入口，只有書本圖示：劇本庫在標題右邊，「我的」在最上面一行（四個分頁都看得到）。返回時回到原本那一頁 */
const storyBtn = cls => `<button class="${cls} mybook" data-a="myStories" title="我的故事" aria-label="我的故事">${ic('book')}</button>`;

/* ---------- 版面 ---------- */
const DARK = { mystories: 1, sread: 1, aistory: 1, rooms: 1, waiting: 1, seek: 1, pmatch: 1, reviews: 1, studio: 1, derive: 1, create: 1, edit: 1, reader: 1, pgen: 1, auth: 1, persona: 1, scripts: 1, series: 1, room: 1, summary: 1 };
/* 理想型是一般社交介面（規格書 3.1），卡片編輯照配對頁的樣子，所以「我的」的這兩個分頁用藍白配色 */
/* 劇本世界有自己的視覺：紙白文字、明體標題、不用藍紫光暈 */
const TALE = { mystories: 1, sread: 1, aistory: 1, rooms: 1, waiting: 1, seek: 1, pmatch: 1, reviews: 1, studio: 1, derive: 1, create: 1, edit: 1, reader: 1, scripts: 1, series: 1, room: 1, summary: 1 };
const isDark = () => !!DARK[V.route] && !(V.route === 'persona' && ['ideal', 'card'].includes(V.ptab));
const NAV = [['home', '首頁', 'home'], ['scripts', '劇本', 'clap'], ['match', '配對', 'heart'], ['chat', '聊天', 'chat'], ['persona', '我的', 'user']];
let lastRoute = null, lastTab = null, shown = null;
function render() {
  const view = $('#view'), same = lastRoute === V.route, keep = same ? view.scrollTop : 0;
  const rows = same ? [...view.querySelectorAll('[data-keep]')].map(x => [x.dataset.keep, x.scrollLeft, x.scrollTop]) : [];
  $('#app').className = (isDark() ? 'dark' : '') + (TALE[V.route] ? ' tale' : '') + (V.route === 'room' ? ' inroom' : '');
  LOOKS.sync(V.route === 'room' ? V.room && V.room.script : V.route === 'aistory' ? STUDIO.looking() : null, V.route === 'waiting' && V.wr && V.wr.script);   // 劇本的介面風格只在故事裡
  const fn = VIEWS[V.route] || VIEWS.home;
  const draft = same && $('#msg-in'), dv = draft ? draft.value : '', df = draft && document.activeElement === draft, tray = same && $('.stk-grid') ? $('.stk-grid').scrollTop : 0;
  const own = same && (document.activeElement || {}).id === 'go-own' ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;   // 正在寫自訂行動時重畫，游標留在原處
  const was = same && M.capture(view); view.innerHTML = fn(); scMark(view); if (same) M.slide(view, was);
  if (dv || df) { const n = $('#msg-in'); if (n && !n.disabled) { n.value = dv; if (df) n.focus({ preventScroll: true }); } }
  if (own && $('#go-own')) { $('#go-own').focus({ preventScroll: true }); $('#go-own').setSelectionRange(...own); }
  if (tray && $('.stk-grid')) $('.stk-grid').scrollTop = tray;
  const prev = shown; shown = V.route;
  rows.forEach(([k, x, y]) => { const el = view.querySelector(`[data-keep="${k}"]`); if (el) { el.scrollLeft = x; if (y) el.scrollTop = y; } });
  view.scrollTop = keep; lastRoute = V.route;
  paintStage();
  const moved = lastTab && lastTab !== V.route, showNav = NAV.some(n => n[0] === V.route);
  const nav = $('#nav'); nav.hidden = !showNav;
  if (showNav) nav.innerHTML = NAV.map(([r, t, i]) => `<button data-a="go" data-v="${r}" class="${V.route === r ? 'on' : ''}" aria-label="${t}" ${V.route === r ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></button>`).join('');
  if (showNav) { if (moved) fx('#nav .on svg', 'fx-nav', 500); lastTab = V.route; }
  CAST.sync(); renderSheet(); afterRender(); if (prev !== V.route) M.page(view, prev, V.route);
  const play = V.route === 'room' ? PLAY.playing() : V.route === 'aistory' ? STUDIO.playing() : null; const scaped = PLAY.scape(); if (!scaped) MUSIC.scene(play || null); TOUR.check(); HINTS.sync();
  READ.page(V.route);
  if (scaped) return; if (V.route === 'room') FEEL.scene($('#atmos'), PLAY.sceneNow()); else { FEEL.scene(V.route === 'aistory' ? $('#as-bg') : null, STUDIO.sceneNow()); if (V.route === 'aistory') STUDIO.move(); }
}
/* 劇本房間的背景放在捲動區外，捲動時背景固定不動；只有場景改變時才換圖 */
function paintStage() {
  const st = $('#stage'), R = V.route === 'room' ? V.room : null;
  if (!R) { if (st.dataset.k) { st.innerHTML = ''; st.dataset.k = ''; st.className = ''; } return; }
  const sc = R.scene, useImg = sc.url && !sc.failed, src = R.simFail ? 'data:image/png;base64,AAAA' : sc.url;
  const k = useImg ? window.MEEROR_SCENE.key(sc.bg, src) : 'neutral';
  if (st.dataset.k === k) return;
  st.dataset.k = k; st.className = 'on';
  const own = useImg && !!sc.bg && src === API.scenes.url(sc.bg);   // 換成備用圖時，動態對不上，不放
  const lay = document.createElement('div'); lay.className = 'lay'; lay.innerHTML = useImg ? `<img data-bg src="${esc(src)}" alt="" style="${esc(window.MEEROR_SCENE.css(sc.bg))}">${own ? window.MEEROR_SCENE.lights(sc.bg) : ''}${window.MEEROR_SCENE.fog(sc.bg)}` : '<div class="neutral"></div>';
  /* 換場：新的場景載好後才淡入，同時慢慢退遠一點點，播完就停住 */
  const old = [...st.children], im = lay.querySelector('img'), show = () => { if (st.dataset.k !== k) return; st.append(lay); const f = old.length ? M.an(lay, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'linear' }) : null; M.an(im, [{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 2400, easing: M.E.std }); M.over(f).then(() => old.forEach(x => x.remove())); if (own && sc.bg.video_uri) window.MEEROR_SCENE.play(lay, sc.bg, API.scenes.url(sc.bg.video_uri)); };
  if (old.length && im && im.decode) Promise.race([im.decode(), sleep(600)]).then(show, show); else show();
}
function afterRender() {
  /* 字體放大或螢幕窄時，劇本庫的分頁列放不下，把選到的分頁捲到看得見 */
  const tl = $('.libtabs .tl'), to = tl && tl.querySelector('.on');
  if (to && tl.scrollWidth > tl.clientWidth) { const a = tl.getBoundingClientRect(), b = to.getBoundingClientRect(), d = b.left - a.left < 18 ? b.left - a.left - 18 : Math.max(0, b.right - a.right + 18); if (d) tl.scrollBy({ left: d, behavior: M.calm() ? 'auto' : 'smooth' }); }
  document.querySelectorAll('img[data-bg]:not([data-l])').forEach(im => { im.dataset.l = 1; im.addEventListener('error', () => { const s = V.room && V.room.scene; if (!s || (im.getAttribute('src') !== s.url && !V.room.simFail)) return; if (s.backup) { s.url = s.backup; s.backup = ''; } else s.failed = true; render(); }, { once: true }); });
  if (V.route === 'pgen' && V.pg.el && $('.mstage') !== V.pg.el) $('.mstage').replaceWith(V.pg.el);   // 重畫時留著正在演出的鏡子
  const m = $('.msgs'); if (m) { m.scrollTop = m.scrollHeight; popMsg(); }
  if (V.route === 'persona' && V.ptab === 'ideal') { document.querySelectorAll('.dual').forEach(paintDual); previewIdeal(); }
  mountBody(); fitInfo(); fitMatch(); SWIPE.sync(); PICKS.sync();
  if (V.route === 'persona' && V.ptab === 'overview' && !V.gen) lightBody();
  const car = $('.covers, .dayc'); if (car) { car.addEventListener('scroll', paintDots, { passive: true }); paintDots(); }
  FRAMES.sync(); autoCovers(); MIRROR.sync();
}
/* 劇本大封面的頁點 */
function paintDots() {
  const car = $('.covers, .dayc'), dots = document.querySelectorAll('.dots i'); if (!car || !dots.length) return;
  const max = car.scrollWidth - car.clientWidth, n = max > 0 ? Math.round(car.scrollLeft / max * (dots.length - 1)) : 0;
  dots.forEach((d, i) => d.classList.toggle('on', i === n));
}
/* 首頁今日精選與劇本頁大卡共用的自動輪播：每 5 秒換一張，播完回到第一張。碰到、滑動、滑鼠停留、用鍵盤操作、開著面板或引導時先停；
   離開頁面、切到背景、減少動態效果或只有一本時不播。沒有暫停鍵，按住或滑動就會停 */
const COVER_MS = 5000; let coverT = 0;
/* 劇本庫大封面按鍵底部的光條（樣式在 css/script.css）：和輪播同時開始、同時走完。不輪播時停在柔和的整條光；
   停下或換封面時在原處淡出。滑動中會一直重新計時，所以等停穩才重新走 */
const LIGHT_IN = 240; let light = null;
function coverLight(car, run, go) {
  const was = light, bar = { pseudoElement: '::after', easing: 'linear' }; light = null;
  if (was) { const on = was.a.effect.getComputedTiming().progress > 0; was.a.pause(); const f = on && was.el.isConnected && M.an(was.el, [{ opacity: 1 }, { opacity: 0 }], { ...bar, duration: LIGHT_IN - 40, fill: 'both' }), end = () => { was.a.cancel(); if (f) f.cancel(); }; if (f) f.finished.then(end, end); else end(); }
  if (!car.matches('.covers')) return; car.classList.toggle('run', run); if (!go) return;
  const c = car.children[Math.round(car.scrollLeft / car.clientWidth)], el = c && c.querySelector('.row .btn'), a = M.an(el, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { ...bar, delay: LIGHT_IN, duration: COVER_MS - LIGHT_IN, fill: 'both' }); if (a) light = { el, a };
}
function autoCovers() {
  clearTimeout(coverT); const car = $('.covers, .dayc'); if (!car || car.children.length < 2) return;
  if (!car.dataset.auto) {
    car.dataset.auto = '1'; const hold = on => () => { car.dataset.hold = on ? '1' : ''; autoCovers(); };
    [['touchstart', 1], ['touchend', 0], ['touchcancel', 0]].forEach(([e, on]) => car.addEventListener(e, hold(on), { passive: true }));
    [['pointerenter', 1], ['pointerleave', 0]].forEach(([e, on]) => { const h = hold(on); car.addEventListener(e, x => x.pointerType === 'mouse' && h()); });   // 只認滑鼠：觸控點一下也會送出 mouseenter，會讓輪播停住不動
    ['scroll', 'focusin', 'focusout'].forEach(e => car.addEventListener(e, autoCovers, { passive: true }));   // 剛滑過就重新計時
  }
  const run = !calm(), stop = () => { const v = $('#view').getBoundingClientRect(), b = car.getBoundingClientRect(); return car.dataset.hold || V.sheet || $('.tour') || car.querySelector(':focus-visible') || (document.activeElement || {}).id === 's-q' || b.bottom < v.top + b.height / 2; }, go = run && !document.hidden && !stop();
  coverLight(car, run, go); if (!run || document.hidden) return;
  coverT = setTimeout(() => {
    if (!car.isConnected) return; if (!go || stop()) return autoCovers();
    const step = car.children[1].offsetLeft - car.children[0].offsetLeft, n = Math.round(car.scrollLeft / step) + 1;
    if (n < car.children.length && car.scrollLeft < car.scrollWidth - car.clientWidth - 2) car.scrollTo({ left: n * step, behavior: 'smooth' });
    else { car.scrollTo({ left: 0, behavior: 'instant' }); M.an(car, [{ opacity: .2 }, { opacity: 1 }], { duration: 360, easing: 'linear' }); }
    autoCovers();
  }, go ? COVER_MS : 500);   // 停著時常看一下，能播了就重新計時
}
document.addEventListener('visibilitychange', autoCovers);
/* 配對頁的精選、喜歡我、探索依畫面高度決定一次看到幾張 */
function fitMatch() { const e = $('.mfill'), v = $('#view'); if (e) e.style.setProperty('--fh', Math.max(330, v.clientHeight - (e.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop)) + 'px'); }
window.addEventListener('resize', fitMatch);
/* 手機字體調大、左右小卡一行放不下時，先收起標題前的小圖示，文字不折成兩行 */
function fitInfo() { const h = $('.holo'); if (!h) return; h.classList.remove('tight'); if ([...h.querySelectorAll('.lb,.info b')].some(x => x.scrollWidth > x.clientWidth + 1 || (x.matches('b') && x.lastElementChild && x.lastElementChild.offsetTop > x.offsetTop + x.offsetHeight / 2))) h.classList.add('tight'); }
window.addEventListener('resize', fitInfo); if (document.fonts) document.fonts.ready.then(fitInfo);
function go(r) {
  if (r !== 'persona' && holdIdeal(() => go(r))) return;
  if (V.route === 'room' && r !== 'room' && r !== 'summary') PLAY.leaveRoom();
  if (V.route === 'waiting' && r !== 'waiting') PLAY.leaveWaiting();
  if (V.route === 'seek' && r !== 'seek') PLAY.stopSeek();
  if (V.route === 'chatroom' && r !== 'chatroom') closeChat();
  V.route = r; V.fromChat = false; V.fromCard = null; V.sheet = null; V.mview = null; V.iundo = null; render(); if (r === 'home') freshDaily(); if (r === 'persona' && V.ptab === 'card') PROFILE.enter(); if (r === 'persona' && V.ptab === 'overview') checkDigest();
  if (['rchat', 'rtwin', 'rmem', 'rplay', 'user'].includes(r)) $('#view').scrollTop = 0;
  if (r === 'scripts') STORIES.sync();
  if (r === 'scripts' && V.played) loadPlayed().then(() => { if (V.route === 'scripts') render(); }).catch(e => console.warn(e.message));
  if (location.hash.slice(1) !== r && NAV.some(n => n[0] === r)) { try { history.replaceState(null, '', '#' + r); } catch (e) {} }
}

/* =====================================================================
 * 各頁面
 * ===================================================================== */
const VIEWS = {};

/* ---------- 註冊／登入 ---------- */
const MARK = {
  google: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  apple: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>'
};
VIEWS.auth = () => {
  const su = V.authMode === 'signup', t = su ? '註冊' : '登入';
  const inp = (id, icon, label, attrs, extra = '') => `<div class="afield">${ic(icon)}<label class="sr" for="${id}">${label}</label><input id="${id}" placeholder="${label}" required ${attrs}>${extra}</div>`;
  return `<div class="auth ${su ? 'su' : ''}">
    <header class="ahero"><img src="${LOGO.icon_glow}" alt=""><h1>${CN}<img class="lword" src="${LOGO.word_dark}" alt="Meeror"></h1><p>讓每一次相遇，<br>都成為一段故事的開始。</p></header>
    <form data-s="auth" novalidate>
      ${su ? inp('au-name', 'user', '暱稱', 'name="name" autocomplete="nickname" maxlength="60" aria-describedby="au-name-u"') + `<p class="use" id="au-name-u">${RANGE.NAME_HINT}。公開：顯示在你的個人簡介，之後可以在設定變更</p>` : ''}
      ${inp('au-email', 'mail', 'Email', `name="email" type="email" inputmode="email" autocomplete="email" value="${esc(V.auEmail || '')}"`)}
      ${inp('au-pw', 'lock', su ? '密碼（至少 8 個字元）' : '密碼', `name="password" type="password" autocomplete="${su ? 'new-password' : 'current-password'}"`, `<button type="button" data-a="pwToggle" aria-label="顯示密碼" aria-pressed="false">${ic('eyeoff')}</button>`)}
      <div class="ahelp"><p id="au-err" role="alert"></p>${su ? '' : '<button type="button" data-a="forgot">忘記密碼？</button>'}</div>
      <button class="abtn" type="submit">${su ? '建立帳號' : '登入'}${ic('chev')}</button>
    </form>
    <div class="aor">或使用以下方式${t}</div>
    <div class="asocial">${[['google', 'Google'], ['apple', 'Apple']].map(([k, n]) => `<button data-a="oauth" data-v="${k}">${MARK[k]}使用 ${n} ${t}</button>`).join('')}</div>
    <p class="aswitch">${su ? '已經有帳號？' : '還沒有帳號？'}<button data-a="authmode">${su ? '立即登入' : '立即註冊'}${ic('chev')}</button></p>
    <button class="aguest" data-a="guest">先以訪客身分逛逛</button>
    ${API.isMock ? '<p class="anote">原型階段，資料只存在這台裝置</p>' : ''}
  </div>`;
};

/* ---------- 導覽頁：三個畫面，每件事只出現一次 ----------
 * 1 歡迎（intro，第一次開啟時顯示）→ 註冊或訪客 → 2 打造 Persona → 3 展開故事 → 首頁。
 * 第 2、3 頁（onboard）同時是介紹也是設定，都能略過；略過的步驟由首頁的提醒卡片補完。
 * V.ob.solo 為 persona｜stories 時只補做那一步，做完或返回都回到首頁。 */
const introSeen = v => { try { if (v) localStorage.setItem('meeror.intro', '1'); return !!localStorage.getItem('meeror.intro'); } catch (e) { return true; } };
const blob = '<path d="M52 92C120 40 330 20 350 120S372 330 300 404 120 470 74 390 6 128 52 92z" fill="url(#ib)"/>';
const ART_PERSONA = `<svg class="iart" viewBox="0 0 396 490" aria-hidden="true"><defs>
  <linearGradient id="ib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef4ff"/><stop offset="1" stop-color="#d6e4ff"/></linearGradient>
  <linearGradient id="ic1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3ecff"/></linearGradient>
  <linearGradient id="ic2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d5e2ff"/><stop offset="1" stop-color="#a9c2fb"/></linearGradient>
  <linearGradient id="ic3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7db4fb"/><stop offset="1" stop-color="#2f7bf0"/></linearGradient>
  <filter id="is" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#5b86d8" flood-opacity=".28"/></filter></defs>
  ${blob}<path d="M282 104c60-10 98 14 88 52M26 372c40 70 190 90 282 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <g transform="rotate(9 190 270)"><rect x="124" y="150" width="190" height="270" rx="16" fill="url(#ic2)" transform="rotate(9 220 285)" opacity=".7"/><rect x="112" y="140" width="190" height="276" rx="16" fill="url(#ic2)" transform="rotate(4 210 280)"/>
   <g filter="url(#is)"><rect x="98" y="132" width="192" height="284" rx="16" fill="url(#ic1)" stroke="#fff" stroke-width="2"/></g>
   <circle cx="194" cy="190" r="37" fill="#dce8ff"/><circle cx="194" cy="180" r="15" fill="#4f86ea"/><path d="M168 216c2-17 12-24 26-24s24 7 26 24a37 37 0 0 1-52 0z" fill="#4f86ea"/>
   <rect x="132" y="244" width="124" height="11" rx="5.5" fill="#a9c3f8"/><rect x="132" y="270" width="124" height="11" rx="5.5" fill="#a9c3f8"/>
   <g fill="none" stroke="#86a9f0" stroke-width="1.5"><path d="M194 301l45 33-17 53h-56l-17-53z" fill="#c9dafd"/><path d="M194 319l28 20-11 33h-34l-11-33z" fill="#9dbbf7"/><path d="M194 301v46M239 334l-45 13M222 387l-28-40M166 387l28-40M149 334l45 13"/></g></g>
  <g fill="url(#ic3)" filter="url(#is)"><circle cx="108" cy="103" r="38"/><circle cx="280" cy="46" r="25" opacity=".85"/><circle cx="54" cy="281" r="25" opacity=".8"/><circle cx="329" cy="354" r="36"/></g>
  <g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M96 124v-9c-7-5-10-11-10-18 0-12 9-20 21-20s20 8 20 19l5 9-5 2v7c0 3-2 4-5 4h-6v6"/><path d="M106 88l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z" fill="#fff" stroke="none"/>
   <path d="M280 58s-12-7-12-15a6.5 6.5 0 0 1 12-3.5 6.5 6.5 0 0 1 12 3.5c0 8-12 15-12 15z"/><path d="M43 291v-9M54 291v-16M65 291v-23"/><path d="M313 368c-2-18 8-31 32-30 2 20-9 33-27 30M311 372c6-10 13-17 22-23"/></g></svg>`;
const ART_STORY = () => `<svg class="iart" viewBox="0 0 396 490" aria-hidden="true"><defs>
  <linearGradient id="ib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef4ff"/><stop offset="1" stop-color="#d6e4ff"/></linearGradient>
  <filter id="is" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#5b86d8" flood-opacity=".28"/></filter>
  <clipPath id="ip"><rect x="-75" y="-75" width="150" height="150" rx="10"/></clipPath></defs>
  ${blob}<rect x="138" y="28" width="104" height="120" rx="14" fill="#e6eeff" stroke="#d3e1fd" stroke-width="2" transform="rotate(9 190 88)"/>
  <path d="M378 250c20 70-90 196-268 176" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <path d="M44 190l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM318 18l2.5 7.5 7.5 2.5-7.5 2.5-2.5 7.5-2.5-7.5-7.5-2.5 7.5-2.5z" fill="#c4d7fb"/>
  ${[['girl', 277, 146], ['boy', 127, 316]].map(([k, x, y]) => `<g transform="translate(${x} ${y}) rotate(-10)"><rect x="-87" y="-87" width="174" height="174" rx="18" fill="#fff" filter="url(#is)"/><image href="assets/intro_${k}.webp" x="-75" y="-75" width="150" height="150" clip-path="url(#ip)"/></g>`).join('')}
  <g fill="#fff" filter="url(#is)"><path d="M112 122c25 0 45 16 45 37 0 9-4 17-10 23l3 13-14-5c-7 4-15 6-24 6-25 0-45-16-45-37s20-37 45-37z"/><path d="M296 270c24 0 43 17 43 39s-19 39-43 39c-8 0-16-2-22-6l-17 6 5-17c-6-6-9-14-9-22 0-22 19-39 43-39z"/></g>
  <g fill="#5b8ff0"><circle cx="94" cy="160" r="5"/><circle cx="112" cy="159" r="5"/><circle cx="130" cy="158" r="5"/></g><path d="M296 327s-19-11-19-24a10 10 0 0 1 19-5 10 10 0 0 1 19 5c0 13-19 24-19 24z" fill="#ff8b9d"/></svg>`;
const obDots = n => `<div class="idots" role="img" aria-label="第 ${n} 頁，共 3 頁">${[1, 2, 3].map(i => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;
VIEWS.intro = () => `<div class="intro first"><img class="iscene" src="assets/intro_scene.webp" alt="">
    <header><img src="${LOGO.icon_navy}" alt=""><b class="iname">${CN}<img class="lword" src="${LOGO.word_light}" alt="Meeror"></b><h1>認識自己・理解他人<br>遇見對的人</h1><p>透過 AI 與故事互動，<br>開啟更深度的社交相遇。</p></header>
    <footer>${obDots(1)}<button class="ibig" data-a="introDone">開始探索${ic('next')}</button>${S.user ? '' : '<p class="ilogin">已有帳號？<button data-a="introLogin">登入</button></p>'}</footer></div>`;

const OB_Q = [
  ['喜歡的主題', TH.LIKE_THEMES],
  ['喜歡的標籤', TH.HOT],
  ['平常喜歡的作品', ['戲劇', '電影', '小說', '電玩', '動畫', '劇本殺']],
  ['遊玩方式', ['單人沉浸', '雙人共遊', '競爭對抗', '解謎推理', '角色扮演']],
  ['故事氛圍', ['溫暖', '神秘', '緊張刺激', '甜蜜', '輕鬆搞笑', '深刻感人']],
  ['希望怎麼和別人一起體驗', ['和朋友', '和新認識的人', '和伴侶', '先一個人就好']]
];
/* 快速建立與匯入的表單頁 */
const obForm = ({ title, sub, body, foot }) => `<div class="ob"><header class="obtop"><button class="iprev" data-a="obBack" aria-label="上一步">${ic('back')}</button></header>
    <h1 tabindex="-1">${title}</h1><p class="obsub">${sub}</p>${body}<footer class="obfoot">${foot}</footer></div>`;
VIEWS.onboard = () => {
  const o = V.ob;
  if (o.step === 0) return `<div class="ob obart">${o.solo || o.replay ? `<header class="obtop"><button class="iprev" data-a="obBack" aria-label="${o.solo ? '回首頁' : '上一步'}">${ic('back')}</button></header>` : ''}
    ${ART_PERSONA}<h1 tabindex="-1">打造你的 <em>Persona</em></h1><p class="obsub">從性格、興趣到價值觀，讓系統更懂你。<br>每一項都能設定誰看得到。</p>
    <footer>${o.solo ? '' : obDots(2)}<button class="ibig" data-a="obPickWay" data-v="quick">快速建立<small>約 1–3 分鐘</small></button>
      <button class="iline" data-a="obPickWay" data-v="import">從其他 AI 匯入<small>${IMPORT.AIS} 都可以</small></button>
      ${o.solo ? '' : '<button class="obskip" data-a="obSkipPersona">稍後再設定</button>'}</footer></div>`;
  if (o.step === 1 && o.choice === 'import') return IMPORT.page(obForm);
  if (o.step === 1) {
    const f = id => esc(field(id).value || '');
    return obForm({ title: '快速建立', sub: '都是自願填寫，之後可以修改。',
      
      body: `<form data-s="quick" id="ob-quick" class="stack obcard"><p class="use">${USE_LATER}</p>
        <div><label class="f" for="q-gender">性別</label><select class="inp" id="q-gender" name="gender" aria-describedby="q-gender-u">${field('gender').options.map(x => `<option ${x === field('gender').value ? 'selected' : ''}>${x}</option>`).join('')}</select>${useOf('gender', 'q-gender-u')}</div>
        <div class="row" style="align-items:flex-start"><div class="grow"><label class="f" for="q-age">年齡</label><input class="inp" id="q-age" name="age" inputmode="numeric" aria-describedby="q-err q-age-u" value="${f('age')}">${useOf('age', 'q-age-u')}</div>
          <div class="grow"><label class="f" for="q-city">居住地</label><input class="inp" id="q-city" name="city" value="${f('city')}" aria-describedby="q-city-u">${useOf('city', 'q-city-u')}</div></div><p class="ferr" id="q-err" role="alert"></p>
        <div><label class="f" for="q-int">興趣</label><input class="inp" id="q-int" name="interests" value="${f('interests')}" aria-describedby="q-int-u">${useOf('interests', 'q-int-u')}</div>
        <div><label class="f" for="q-mbti">MBTI（可留空）</label><input class="inp" id="q-mbti" name="mbti" value="${f('mbti')}" aria-describedby="q-mbti-u">${useOf('mbti', 'q-mbti-u')}</div>
        <div><label class="f" for="q-extra">用一句話介紹自己</label><input class="inp" id="q-extra" name="extra" value="${f('extra')}" aria-describedby="q-extra-u">${useOf('extra', 'q-extra-u')}</div>
      </form>`, foot: `<button class="ibig" type="submit" form="ob-quick">建立 Persona${ic('tick')}</button>` });
  }
  const group = ([q, arr], gi) => `<div class="qgroup"><h2>${q}</h2><div class="chips">${arr.map(x => `<button class="chip ${o.picks[x] ? 'on' : ''}" data-a="obTag" data-v="${esc(x)}" aria-pressed="${!!o.picks[x]}">${esc(x)}</button>`).join('')}${gi === 0 ? o.custom.map(x => `<button class="chip on" data-a="obTag" data-v="${esc(x)}" aria-pressed="true">${esc(x)}</button>`).join('') : ''}</div></div>`;
  return `<div class="ob obstory">${ART_STORY()}<h1 tabindex="-1">展開你的<em>故事</em></h1><p class="obsub">選幾個喜歡的主題和標籤，推薦更合你的胃口。</p><p class="use" style="text-align:center">只用來推薦劇本，不會顯示給別人。之後可以在設定變更。</p>
    ${group(OB_Q[0], 0)}${group(OB_Q[1], 1)}
    ${o.more ? OB_Q.slice(2).map((q, i) => group(q, i + 2)).join('') + `<div class="qgroup"><h2><label for="ob-custom">自訂</label></h2><form data-s="obCustom" class="row"><input class="inp grow" id="ob-custom" name="t" placeholder="例如：時間旅行、密室逃脫"><button class="btn sm" type="submit">加入</button></form></div>`
      : `<button class="obmore" data-a="obMore">更多偏好（選填）${ic('down')}</button>`}
    <footer class="obfoot">${o.solo ? '' : obDots(3)}<div class="row between"><button class="iprev" data-a="obBack" aria-label="${o.solo ? '回首頁' : '上一步'}">${ic('back')}</button><button class="ibig" data-a="obDone">${o.solo ? '儲存' : '開始使用'}${ic('tick')}</button></div>${o.solo ? '' : '<button class="obskip" data-a="obSkipStory">稍後再選</button>'}</footer></div>`;
};

/* ---------- 首頁 ---------- */
/* 首頁快捷入口：代號對應 [圖示, 名稱, 說明, 類型]，同類型用同一個顏色（app.css 的 .q-類型）：
   love 交友與喜歡、story 劇本、twin AI Twin、me 個人資料、talk 聊天、tool 通知與工具。開啟方式在 OPEN。使用者的選擇與順序存在 home.shortcuts。
   新功能適合從首頁直接進入時，加在這裡讓使用者自己選，不改預設 */
const SHORTCUTS = {
  top: ['sparkle', '精選對象', '最合的三位', 'love'], match: ['cards', '推薦對象', '認識新朋友', 'love'], likes: ['heart', '喜歡我', '誰喜歡你', 'love'], find: ['search', '探索對象', '往下慢慢看', 'love'], ideal: ['sliders', '理想型', '想認識的人', 'love'],
  pmatch: ['bolt', '劇本匹配', '找人一起玩', 'story'], rooms: ['users', '劇本房間', '加入或觀戰', 'story'], scripts: ['clap', '劇本庫', '挑一本開始', 'story'], solo: ['book', '單人劇本', '自己先玩', 'story'], fav: ['heart', '收藏劇本', '想玩的故事', 'story'], studio: ['edit', '劇本創作', '寫新的故事', 'story'], played: ['clock', '劇本紀錄', '玩過的故事', 'story'], mystories: ['book', '我的故事', '重讀與分享', 'story'], cast: ['horn', '招募廣播', '公開找玩伴', 'story'],
  twinchat: ['chat', '我的 Twin', '和分身聊聊', 'twin'], twin: ['twin', 'Twin 設定', '風格與權限', 'twin'], twinlog: ['clock', 'Twin 紀錄', '分身的動態', 'twin'], memory: ['chip', 'AI 記憶', '它記得的事', 'twin'],
  persona: ['user', 'Persona', '我的人格', 'me'], profile: ['edit', '卡片編輯', '給別人看的', 'me'], detail: ['lock', '資料與權限', '誰能用資料', 'me'], import: ['import', '匯入資料', '從其他 AI', 'me'],
  chat: ['chat', '聊天', '繼續對話', 'talk'], chatlog: ['clock', '聊天紀錄', '回顧對話', 'talk'], notes: ['bell', '通知', '最新消息', 'tool']
};
/* 自訂入口的可選清單依類型分組。名稱與圖示要和功能頁一致；改名或搬家時只改內容，代號不變，使用者選過的入口才會留著 */
const SC_GROUP = [['love', '交友配對'], ['story', '劇本'], ['twin', 'AI Twin'], ['me', '我的'], ['talk', '聊天'], ['tool', '通知']];
const SC_DEFAULT = ['pmatch', 'ideal', 'likes', 'twin'], SC_MAX = 8;
const scIcon = k => ic(SHORTCUTS[k][0], ['search', 'clock', 'chip', 'sliders', 'cards', 'import'].includes(SHORTCUTS[k][0]) ? 'ln' : '');   // 這幾個填滿會看不清楚，維持線條
const myShortcuts = () => { const l = [...new Set(S.shortcuts || [])].filter(k => Object.hasOwn(SHORTCUTS, k)).slice(0, SC_MAX); return l.length ? l : SC_DEFAULT; };
const OPEN = {
  cast: () => A.castNew(), rooms: () => A.roomsOpen(), pmatch: () => A.pmOpen(), ideal: () => A.toIdeal(), notes: () => A.notes(),
  persona: () => { V.ptab = 'overview'; saveUi(); go('persona'); }, detail: () => { V.ptab = 'detail'; saveUi(); go('persona'); }, twin: () => { V.ptab = 'twin'; saveUi(); go('persona'); },
  import: () => A.sheet('import'), profile: () => A.pfOpen(), chatlog: () => A.recChat(), twinlog: () => A.twinLog(),
  match: () => A.go('match'), top: () => { go('match'); A.mmain('top'); }, likes: () => { go('match'); A.mmain('likes'); }, find: () => { go('match'); A.mmain('find'); },
  twinchat: () => A.twinChat(), memory: () => A.recMem(), played: () => A.recPlay(), mystories: () => A.myStories(), scripts: () => { V.q = ''; V.searching = false; V.stab = 'rec'; V.theme = ''; V.tags = []; V.played = ''; V.fmode = ''; V.fsort = ''; V.fkind = ''; saveUi(); go('scripts'); },
  solo: () => { V.q = ''; V.searching = false; V.stab = 'solo'; V.theme = ''; V.tags = []; V.played = ''; V.fmode = ''; V.fsort = ''; V.fkind = ''; saveUi(); go('scripts'); }, fav: () => { V.q = ''; V.searching = false; V.stab = 'fav'; V.theme = ''; V.tags = []; V.played = ''; V.fmode = ''; V.fsort = ''; V.fkind = ''; saveUi(); go('scripts'); }
};
/* 註冊時跳過的步驟，可以在這裡補完或關閉提醒 */
const todoCard = () => {
  const o = S.onb; if (!o || o.hidden) return '';
  const l = [['persona', 'user', '建立 Persona', '讓推薦和 Twin 更像你'], ['stories', 'clap', '選故事喜好', '讓劇本推薦更準']].filter(x => o[x[0]] !== 'done');
  return !l.length ? '' : `<section class="todo" aria-label="還沒完成的設定"><div class="row between"><b>還有 ${l.length} 個設定可以補完</b><button class="ibtn" data-a="todoHide" aria-label="不再提醒">${ic('close')}</button></div>
    ${l.map(([k, i, t, d]) => `<button class="todoi" data-a="obStart" data-v="${k}"><i>${ic(i)}</i><span class="grow"><b>${t}</b><span class="mute small">${d}</span></span>${ic('chev')}</button>`).join('')}</section>`;
};
/* 今日精選：預設 6 張一起輪播，精選對象在前、精選劇本在後；選了其中一類就只輪播那一類，再點一次取消。劇本沿用劇本庫推薦順序的前 3 本 */
const dayTag = t => t ? `<span class="dtag">${t}</span>` : '';
const daySlides = () => (V.htab === 's' ? [] : (S.daily && S.daily.items) || []).map(({ user: c, status }) => `<button class="day man" style="--h:${+c.hue || 220}" data-a="dailyOpen" data-v="${c.id}"><span class="dpic">${portrait(c)}</span><span class="din">${dayTag([V.htab ? '' : '精選對象', { matched: '已配對', liked: '已喜歡' }[status]].filter(Boolean).join('・'))}<b>${esc(c.name)} ${c.age || ''}</b><span class="small">${esc([c.city, c.job].filter(Boolean).join('・'))}</span><span class="dfit">${ic('heart')}相容度 ${c.score}%</span></span></button>`)
  .concat(V.htab === 'p' ? [] : S.scripts.slice().sort((a, b) => b.match - a.match).slice(0, 3).map(s => `<button class="day" data-a="openScript" data-v="${s.id}"><span class="dpic">${img(coverUrl(s), '')}</span><span class="din">${dayTag(V.htab ? '' : '精選劇本')}<b>${esc(s.title)}</b><span class="small">${esc(TH.brief(s).join('・'))}・${esc(s.mode)}</span><span class="dfit">${ic('heart')}契合度 ${s.match}%</span></span></button>`));
const dayEmpty = () => V.htab !== 'p' ? '目前沒有可以推薦的內容。' : '目前沒有符合必要條件的新對象，可以到理想型放寬條件。';
VIEWS.home = () => {
  const day = daySlides(), n = day.length;
  return `${brandBar('', true, true)}
  <div class="hello"><h1><span id="hi">${DAY.hello()}</span>，${esc(RANGE.shortName((S.profile || {}).nickname || S.user.name))} <span aria-hidden="true">👋</span></h1><p class="mute">今天想探索新故事，或認識有趣的人？</p></div>
  <section class="dayw" aria-label="今日精選"><div class="dayh"><h2>今日精選</h2><div class="dayt" role="group" aria-label="只看其中一類">${[['p', '精選對象'], ['s', '精選劇本']].map(([k, t]) => `<button aria-pressed="${V.htab === k}" class="${V.htab === k ? 'on' : ''}" data-a="htab" data-v="${k}">${t}</button>`).join('')}</div></div>
    ${n ? `<div class="hscroll dayc" data-keep="day-${V.htab}-${(S.daily || {}).day}">${day.join('')}</div>` : `<p class="dayno">${dayEmpty()}</p>`}
    <div class="dayb">${n > 1 ? `<div class="dots">${day.map((x, i) => `<button data-a="dayGo" data-v="${i}" aria-label="第 ${i + 1} 則精選"><i></i></button>`).join('')}</div>` : '<span></span>'}<button class="qedit" data-a="sheet" data-v="shortcuts" aria-label="自訂入口" title="自訂入口">${ic('sliders')}</button></div></section>
  <div class="quick">${myShortcuts().map(k => { const [, t, d, c] = SHORTCUTS[k]; return `<button data-a="shortcut" data-v="${k}"><i class="q-${c}">${scIcon(k)}</i>${t}<small>${d}</small></button>`; }).join('')}</div>
  ${todoCard() || HINTS.card('home')}
  <div class="sec"><h2>你的動態</h2></div>
  <div style="padding:0 18px">${S.feed.map(f => `<button class="feed" data-a="feed" data-v="${f.action}|${f.script || ''}">${av(f.who, f.hue, 44, f.ai)}<span class="grow"><b>${esc(f.who)}</b> ${f.ai ? '<span class="badge ai">AI Twin</span> ' : ''}<span>${esc(f.text)}</span><br><span class="mute small">${esc(f.time)}</span></span>${ic('chev')}</button>`).join('')}
  <p class="note" style="margin-top:8px">動態只顯示你和對方都授權分享的內容。</p></div>
  ${S.cont.length ? `<div class="sec"><h2>繼續你們的故事</h2></div><div style="padding:0 18px" class="stack">${S.cont.map(c => { const s = scriptById(c.script); return `<button class="sitem" data-a="startRoom" data-v="${s.id}|player|${esc(c.id)}"><span class="th">${img(coverUrl(s), '')}</span><span class="grow"><b>${esc(s.title)}</b><span class="mute small">${c.with ? '和' + esc(c.with) + '・' : ''}第 ${c.round} 輪</span></span>${ic('play')}</button>`; }).join('')}</div>` : ''}
  ${PC.recs()}
  ${mockLine()}`;
};
const mockLine = () => API.isMock ? '<p class="mockline">目前為原型，人物、劇本、配對結果皆為示範資料</p>' : '';

/* ---------- Persona ---------- */
/* 每一項資料對應人體的一個部位，填得越多該部位越亮。只是視覺示意 */
const PARTS = {
  head: ['mbti', 'zodiac', 'humor', 'attitude', 'extra'], chest: ['gender', 'interests', 'emotion', 'maturity'],
  core: ['age', 'weight', 'build', 'social', 'communication', 'extraversion'], legs: ['height', 'city', 'edu']
};
function bodyFill() {
  const has = f => !!String(f.value || '').trim(), all = S.persona.fields, n = all.filter(has).length;
  return { done: Object.fromEntries(all.map(f => [f.id, has(f)])), pct: Math.round(n / all.length * 100) };
}
/* 和上次看到 Persona 分頁時相比，新補完的部位亮起來，完成度從舊的數字長到新的 */
function lightBody() {
  const now = bodyFill(), was = V.bodySeen; V.bodySeen = now; if (!was) return;
  const fresh = Object.keys(now.done).filter(id => now.done[id] && !was.done[id]); if (!fresh.length || calm()) return;
  Object.entries(PARTS).forEach(([k, p]) => { if (p.some(id => fresh.includes(id))) B3.lit(k); });
  fresh.forEach(id => fx(`.info[data-v="${id}"]`, 'fx-card', 1500));
  const bar = $('.hdone i'), num = $('.hdone b'); if (!bar || now.pct <= was.pct) return;
  bar.style.transition = 'none'; bar.style.width = was.pct + '%'; void bar.offsetWidth; bar.style.transition = ''; bar.style.width = now.pct + '%';
  const t0 = performance.now(), step = t => { if (!num.isConnected) return; const k = Math.min(1, Math.max(0, t - t0) / 900); num.textContent = Math.round(was.pct + (now.pct - was.pct) * k) + '%'; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
/* 立體人體（js/body.js）。男藍、女紫，其他或未填用中性的青白色。光環拆成後半與前半，讓人體站在光環中間。
 * 靜態圖先出現，立體畫面準備好後蓋上去；裝置不支援時就停在靜態圖 */
const B3 = window.MEEROR_BODY3D;
function holoBody(g) {
  const k = B3.kind(g), rings = [[24, 92, 1.5, .8], [72, 90, .7, .35], [124, 96, .7, .25], [176, 96, .7, .2], [316, 88, .7, .3], [372, 92, .7, .4]];
  const arc = (y, rx, ry, front) => `M${100 - rx} ${y}A${rx} ${ry} 0 0 ${front ? 0 : 1} ${100 + rx} ${y}`;
  const half = front => `<g fill="none" stroke="currentColor">${rings.map(([y, rx, w, o]) => `<path d="${arc(y, rx, 11, front)}" stroke-width="${w}" opacity="${front ? o : o * .55}"/>`).join('')}
    <path d="${arc(412, 80, 14, front)}" stroke-width="1.6" opacity=".9"/><path d="${arc(412, 58, 9.5, front)}" stroke-width=".8" opacity=".5"/></g>`;
  let dots = '', s = 3;
  for (let i = 0; i < 22; i++) { s = (s * 9301 + 49297) % 233280; const x = s % 200; s = (s * 9301 + 49297) % 233280; const y = s % 430; dots += `<circle class="tw" style="animation-delay:${(i % 7) * .35}s" cx="${x}" cy="${y}" r="${i % 3 ? .8 : 1.3}" fill="currentColor"/>`; }
  return `<div class="hbody h-${k}" role="img" aria-label="立體人體示意，可以左右拖曳轉動，只是視覺效果">
    <svg viewBox="0 0 200 440" aria-hidden="true"><defs><radialGradient id="hfloor"><stop offset="0" stop-color="var(--hc)" stop-opacity=".7"/><stop offset="1" stop-color="var(--hc)" stop-opacity="0"/></radialGradient></defs><ellipse cx="100" cy="412" rx="98" ry="20" fill="url(#hfloor)"/>${dots}${half(false)}</svg>
    <div class="hcv"><img src="assets/body/${k}.webp" alt="" draggable="false"></div>
    <svg class="hfront" viewBox="0 0 200 440" aria-hidden="true">${half(true)}</svg></div>`;
}
const bodyData = () => { const has = bodyFill().done; return { sex: field('gender').value, fill: Object.fromEntries(Object.entries(PARTS).map(([k, ids]) => [k, ids.filter(id => has[id]).length / ids.length])) }; };
function mountBody() {
  const el = $('#view .hcv'); if (!el || (V.route === 'pgen' && V.pg.full)) return;   // 鏡前的完整演出由 playGen 自己掛上
  B3.mount(el, bodyData()).then(() => { if (V.scanDue && el.isConnected && !V.gen) playScan(); });
}
/* 只有 AI 更新 Persona 或個人簡介更新時，鏡面掃過一次就停。人不在 Persona 分頁時先記著，下次打開再補 */
function playScan(note = true) {
  V.scanDue = false; if (B3.scan()) return true; if (!note) return false;
  const b = $('#view .hbody'); if (!b || b.querySelector('.hnote')) return;   // 減少動態效果或不支援立體畫面：改用文字提示
  b.insertAdjacentHTML('beforeend', '<span class="hnote" role="status">已更新</span>'); setTimeout(() => { const n = b.querySelector('.hnote'); if (n) n.remove(); }, 2600);
}
function scanBody() { V.scanDue = true; if (V.route === 'persona' && V.ptab === 'overview' && !V.gen && $('#view .hcv')) playScan(); }
VIEWS.persona = () => {
  const tabs = [['overview', 'Persona'], ['card', '卡片編輯'], ['ideal', '理想型'], ['twin', 'Twin 設定']], at = V.ptab === 'detail' ? 'overview' : V.ptab;   // 資料與權限是 Persona 裡的一頁
  const body = { card: PROFILE.view, overview: pOverview, detail: pDetail, ideal: pIdeal, twin: pTwin }[V.ptab]();
  return `<div class="${isDark() ? 'persona' : 'plight'}">${brandBar(`${storyBtn('ibtn')}${bellBtn()}<button class="ibtn" data-a="sheet" data-v="settings" aria-label="設定">${ic('gear')}</button>`, false)}<h1 class="sr">我的</h1>
    <div class="ptabs"><div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" id="pt-${k}" aria-selected="${at === k}" class="${at === k ? 'on' : ''}" data-a="ptab" data-v="${k}">${t}</button>`).join('')}</div></div>
    ${body}${isDark() ? '<div style="height:24px"></div>' : ''}</div>`;
};
function infoCard(id) {
  const f = field(id); if (!f.id) return '';
  const icon = { age: 'cake', height: 'ruler', weight: 'scale', mbti: 'layers', zodiac: 'star', gender: f.value === '女' ? 'female' : f.value === '男' ? 'male' : 'user' }[f.id] || 'user';
  return `<button class="info" data-a="twinChat" data-v="${f.id}" aria-label="${esc(f.label)}，${esc(f.value || '未填寫')}，${PRIV[f.priv].t}。和我的 Twin 聊聊"><span class="lb">${ic(icon)}${esc(f.label)}${ic('chat', 'pen')}</span><b>${esc(f.value || '—')}${f.unit && f.value ? `<small> ${esc(f.unit)}</small>` : ''}${f.priv === 'public' ? '' : ic(PRIV[f.priv].i, 'pi')}</b></button>`;
}
function pOverview() {
  const p = S.persona, g = V.gen;
  const stages = ['整理你的資料', '人格解析', '人格建構', '更新完成'];
  const text = g ? g.text : p.desc;
  return `<div class="holo"><div class="side">${['age', 'height', 'weight'].map(infoCard).join('')}</div>
    <div class="body">${holoBody(field('gender').value)}</div>
    <div class="side">${['gender', 'mbti', 'zodiac'].map(infoCard).join('')}</div></div>
    <div class="hdone"><span>資料完成度</span><span class="track"><i style="width:${bodyFill().pct}%"></i></span><b>${bodyFill().pct}%</b></div>
    <div class="pmake"><button class="btn grow" data-a="regen" ${g ? 'disabled' : ''}>${ic('twin')}${g ? '更新中…' : madePersona() ? '更新 Persona' : '生成 Persona'}</button>${qm('persona')}</div>
    ${g ? `<div class="gen" aria-live="polite"><b>Persona 更新中</b><ol>${stages.map((t, i) => `<li class="${i < g.stage ? 'done' : i === g.stage ? 'now' : ''}"><i></i>${t}</li>`).join('')}</ol></div>` : ''}
    ${pDesc(g, text)}${g ? '' : HINTS.card('persona') + pLearned()}
    <div class="pdesc two"><div><p class="hd ro"><b>核心特質</b></p><div class="tags">${p.traits.map(t => `<span>#${esc(t)}</span>`).join('') || '<small class="mute">還沒有整理</small>'}</div></div>
      <div><button class="hd" data-a="twinChat" aria-label="興趣領域。和我的 Twin 聊聊"><b>興趣領域</b>${ic('chat')}</button><div class="tags">${String(field('interests').value || '').split(/[、,，]/).map(t => t.trim()).filter(Boolean).map(t => `<span>#${esc(t)}</span>`).join('') || '<small class="mute">尚未填寫</small>'}</div></div></div>
    <div class="pdesc row" style="gap:10px"><button class="btn ghost grow" data-a="sheet" data-v="import">${ic('import')}匯入 Persona</button><button class="btn ghost grow" data-a="privOpen">${ic('lock')}資料與權限</button></div>`;
}
/* Persona 的描述：AI 整理，唯讀。想補充就用對話框圖示去找 Twin */
function pDesc(g, text) {
  const p = S.persona, lv = p.descPriv || 'twin';
  return `<div class="pdesc card pswcard"><div class="phead"><b>Persona</b><button class="ibtn ptalk" data-a="twinChat" aria-label="和我的 Twin 聊聊" title="和我的 Twin 聊聊" ${g ? 'disabled' : ''}>${ic('chat')}</button></div>
      <p id="pdesc-t" class="${g && g.typing ? 'caret' : ''}">${esc(text)}</p><p class="use">AI 對你的理解，全文只有你看得到，不能直接修改。補充資料後按上方的按鍵就會更新，有聊天的日子隔天也會整理一次。</p>
      <div class="btns"><button class="pv ${lv}" data-a="descPriv" aria-label="描述的權限，目前是${PRIV[lv].t}" ${g ? 'disabled' : ''}>${ic(PRIV[lv].i)}${PRIV[lv].t}</button></div></div>`;
}
/* 每日整理：從本人聊天說過的話整理出來的內容。推測的另外標示，可以逐則刪除 */
const DIG = { none: '', done: '', noai: '前幾天有新的聊天，但目前沒有接上 AI，還沒有整理。', fail: '這次沒有整理成功，下次打開會再試。', busy: '正在整理前幾天的聊天…' };
function pLearned() {
  const p = S.persona, l = p.learned || [], d = p.digest || {}, on = S.twin.memory !== false && !S.twin.paused && !S.twin.revoked, more = V.lmore, open = !!V.lopen;
  const st = !on ? 'AI 記憶已關閉或 Twin 已暫停，所以不會整理聊天。' : DIG[V.dig] || (l.length ? '' : '還沒有內容。和 Twin 聊過之後，隔天會整理在這裡。');
  return `<div class="pdesc card plearn"><div class="lhead"><button class="lfold" data-a="learnFold" aria-expanded="${open}"><span class="grow"><b>最近從聊天學到的</b><small>${[l.length ? l.length + ' 則' : '', d.at ? '上次整理：' + esc(RANGE.ago(d.at)) : '還沒有整理過'].filter(Boolean).join('・')}</small></span>${ic('down')}</button><button class="qm" data-a="sheet" data-v="learnHelp" aria-label="最近從聊天學到的是什麼" aria-haspopup="dialog"><i>?</i></button></div>
      ${open ? `${st ? `<p class="use" role="status">${st}</p>` : ''}${(more ? l : l.slice(0, 4)).map(x => `<div class="lrow"><span class="lk ${x.kind}">${x.kind === 'said' ? '你說過' : 'AI 推測'}</span><span class="grow">${esc(x.content)}</span><button class="ibtn" data-a="learnForget" data-v="${esc(x.id)}" aria-label="刪除：${esc(x.content)}">${ic('close')}</button></div>`).join('')}
      <div class="btns">${on && !l.length ? HINTS.talkBtn() : ''}${l.length > 4 ? `<button class="btn ghost sm" data-a="learnMore" aria-expanded="${!!more}">${more ? '只看最近 4 則' : `全部 ${l.length} 則`}</button>` : ''}<button class="btn ghost sm" data-a="recMem">${on ? '管理 AI 記憶' : '到 AI 記憶查看'}</button></div>` : ''}</div>`;
}
/* 打開 Persona 時檢查。整理有新內容時鏡面掃過一次，同一次整理不重複 */
async function checkDigest() {
  if (V.dig === 'busy') return; const slow = setTimeout(() => { V.dig = 'busy'; if (onOver()) render(); }, 1200), seen = () => { try { const at = (S.persona.digest || {}).at; if (at && localStorage.getItem('meeror.digest') !== at) { localStorage.setItem('meeror.digest', at); return true; } } catch (e) {} return false; };
  let st = 'none'; try { V.digRun = true; st = (await API.persona.organize()).status; if (st === 'done' || st === 'server') { const p = await API.persona.get(); Object.assign(S.persona, { learned: p.learned, digest: p.digest, desc: V.gen ? S.persona.desc : p.desc }); } } catch (e) { console.error(e); st = 'fail'; }
  clearTimeout(slow); V.digRun = false; const was = V.dig; V.dig = st; if (onOver() && (st !== 'wait' || was === 'busy')) render(); if (seen()) scanBody();
}
const onOver = () => V.route === 'persona' && V.ptab === 'overview' && !V.gen;
/* 生成 Persona 的畫面。第一次是完整版：人站在鏡前，擦亮起霧的鏡面，鏡中的倒影成形，鏡面掃過後成為一模一樣的另一位（js/body.js 的 mirror）。
 * 已經有 Persona 的人重新生成時只看到鏡面掃過一次。動畫跟著真正的結果走：還沒回來就停在倒影成形中，失敗時倒影散去並可以重試。 */
const GEN_STAGES = ['站到鏡前', '擦亮鏡面', '倒影成形', '鏡中復刻', '生成完成'], GEN_MAX = 60000, GEN_SLOW = 8000;
const noSkip = g => g.skip || g.err || g.n >= 5 || calm();
const inTime = p => Promise.race([p, sleep(GEN_MAX).then(() => { throw new Error('生成逾時'); })]);
const genBox = g => g.err ? `<div class="gen fail" role="alert"><b>這次沒有生成成功</b><p>你填的資料已經存好了，可以再試一次。</p><div class="row"><button class="btn sm grow" data-a="genPick" data-v="retry">再試一次</button><button class="btn sm ghost grow" data-a="genPick" data-v="later">稍後再生成</button></div></div>`
  : `<div class="gen" aria-live="polite"><b>${g.n >= 5 ? 'Persona 已生成' : 'Persona 生成中'}</b><ol>${GEN_STAGES.map((t, i) => `<li class="${i < g.n ? 'done' : i === g.n ? 'now' : ''}"><i></i>${t}</li>`).join('')}</ol>${g.slow ? '<p class="note">這次比較久，倒影還在成形，請再等一下。</p>' : ''}</div>`;
VIEWS.pgen = () => { const g = V.pg, k = B3.kind(field('gender').value), pic = `<img src="assets/body/${k}.webp" alt="" draggable="false">`; return `<div class="persona pgen" data-a="genSkip">${g.full ? `<div class="mstage h-${k}" role="img" aria-label="立體人體站在鏡子前，鏡中的倒影逐漸成為一模一樣的另一位，只是視覺效果"><div class="hcv">${pic}</div><div class="mtwo">${pic}${pic}</div></div>` : `<div class="body">${holoBody(field('gender').value)}</div>`}
  <div id="pg-box">${genBox(g)}</div><div class="pdesc card"><p id="pg-t" class="${g.n >= 5 ? '' : 'caret'}">${esc(g.text)}</p></div><p class="note">鏡中成形的是你的 Persona，也就是 AI 對你的理解。鏡子只是視覺示意，不使用相機，也不讀取生物特徵</p><button class="obskip" data-a="genSkip" ${noSkip(g) ? 'hidden' : ''}>略過動畫</button></div>`; };
/* work 真正去生成並存檔，回傳描述。生成好回傳 true；失敗後選「稍後再生成」回傳 false */
async function playGen(work, full = true) {
  const g = V.pg = { n: 0, text: '', full, skip: false, err: false, slow: false }; go('pgen');
  const here = () => V.pg === g && V.route === 'pgen', paint = () => { if (!here()) return; $('#pg-box').innerHTML = genBox(g); $('.pgen .obskip').hidden = noSkip(g); }, to = n => { if (n > g.n) { g.n = n; paint(); } };
  const type = async () => { for (let i = 0; i <= g.desc.length && here() && !g.skip && !calm(); i += 4) { g.text = g.desc.slice(0, i); $('#pg-t').textContent = g.text; await sleep(22); } };
  let ctl = null, typing = null; const done = new Promise(ok => { g.end = ok; }), skipped = new Promise(ok => { g.skipNow = ok; });
  if (full) { g.el = $('.mstage'); B3.mirror($('.mstage .hcv'), bodyData(), e => { if (e === 'done') return g.end(); to(3); typing = type(); }).then(c => { ctl = c; if (c && g.over) c.finish(); }).catch(e => console.error(e)); }
  let desc; for (;;) {
    let wait = true; const run = g.run = (g.run || 0) + 1; [[600, 1], [1300, 2]].forEach(([ms, n]) => setTimeout(() => { if (g.run === run && !g.err) to(n); }, calm() ? 0 : ms)); setTimeout(() => { if (wait) { g.slow = true; paint(); } }, GEN_SLOW);
    try { desc = await inTime(work()); wait = false; break; } catch (e) {
      wait = false; console.error(e); g.err = true; g.slow = false; if (ctl) ctl.fail(); paint(); const pick = new Promise(ok => { g.pick = ok; }); if (!here() || await pick !== 'retry') return false;
      g.err = g.skip = false; g.n = 0; if (ctl) ctl.again(); paint();
    }
  }
  g.desc = desc; g.slow = false; g.over = true;
  if (full && ctl && !g.skip && !calm()) { ctl.ready(); await Promise.race([done, skipped, sleep(9000)]); if (typing) await typing; }   // 演出最長不到 5 秒；畫面被捲走或停住時也會往下走
  if (full && ctl) ctl.finish(); else if (full && here()) $('.mstage').classList.add('two'); else if (!full) playScan();
  g.text = desc; to(5); if (here()) { const t = $('#pg-t'); t.textContent = desc; t.className = ''; H.play('ok'); await Promise.race([sleep(calm() || !full ? 1200 : 900), g.skip ? sleep(350) : skipped]); }
  return true;
}
function pDetail() {
  const groups = ['基本資料', '背景資料', '相處風格'];
  return `<div class="pad"><button class="tback" data-a="ptab" data-v="overview">${ic('back')}返回 Persona</button><div class="card"><b>三層隱私權限</b><div class="legend" style="margin-top:8px">
      <div>${pv('public')}<span>用來和別人的條件配對，Twin 也可以對別人說</span></div>
      <div>${pv('twin')}<span>只給你的 Twin 了解你，不會對外說</span></div>
      <div>${pv('private')}<span>只有你看得到，配對和 Twin 都不使用</span></div></div>
      <p class="note" style="margin-top:8px">這裡是你自己填的資料，給 AI 用。別人看到的是你的卡片，兩邊分開設定。權限變更後立即生效。</p><button class="btn sm ghost" style="margin-top:10px" data-a="pfOpen">${ic('edit')}前往卡片編輯</button></div>
    ${groups.map(g => `<div class="sec" style="margin:22px 0 4px"><h2>${g}</h2></div>${g === '相處風格' ? '<p class="note">選填。設為公開後，才能判斷你是否符合對方的條件；沒填或沒公開只會顯示「未知」。</p>' : ''}${S.persona.fields.filter(f => f.group === g).map(f => `<button class="frow" data-a="editField" data-v="${f.id}"><span class="grow"><small>${esc(f.label)}</small><b>${esc(f.value || '未填寫')}${f.unit && f.value ? ' ' + esc(f.unit) : ''}</b><span class="use">${useNote(f.id, f.priv).split('：')[1].trim()}</span></span>${pv(f.priv)}</button>`).join('')}`).join('')}
    <div class="stack" style="margin-top:18px"><button class="btn ghost block" data-a="publicView">${ic('twin')}查看 Twin 可以對別人說的資料</button><button class="btn ghost block" data-a="sheet" data-v="import">${ic('import')}匯入 Persona</button></div>
    <p class="note" style="margin-top:12px">所有資料都是自願填寫，可以留空。</p></div>`;
}
/* ---------- 理想型設定 ----------
 * 編輯中的內容放在 V.idraft，按「儲存設定」才寫入。輸入元件由 condition_type 決定，
 * 要支援新的條件類型，在 ICTL 與 isum 各加一個就好。 */
const LEVELS = [['must_have', '必要條件'], ['nice_to_have', '加分條件'], ['no_preference', '無偏好']];
const copyOf = o => JSON.parse(JSON.stringify(o));
const idraft = () => V.idraft || (V.idraft = copyOf(S.ideal));
const icond = id => idraft().conditions.find(c => c.condition_id === id);
const idef = id => S.ischema.conditions.find(d => d.condition_id === id);
const idirty = () => !!V.idraft && JSON.stringify(V.idraft) !== JSON.stringify(S.ideal);
const isMany = d => d.condition_type === 'multi' || d.condition_type === 'tags';
const hasValue = (d, c) => d.condition_type === 'shared' ? true : d.condition_type === 'range' ? (c.min_value != null || c.max_value != null) && !RANGE.rangeFull(d, c.min_value, c.max_value) : isMany(d) ? c.selected_value.length > 0 : !!String(c.selected_value || '').trim();
/* 條件目前內容的一行摘要 */
function isum(d, c) {
  if (!hasValue(d, c)) return d.condition_type === 'range' ? '不限' : '尚未設定';
  if (d.condition_type === 'shared') return '至少 1 項相同';
  if (d.condition_type === 'range') return RANGE.rangeText(d, c.min_value, c.max_value);
  if (isMany(d)) return c.selected_value.slice(0, 3).join('、') + (c.selected_value.length > 3 ? ` 等 ${c.selected_value.length} 項` : '');
  if (d.rank) return c.selected_value + '以上';
  return c.selected_value;
}
/* 可以放上卡片的理想型：有設定分類與內容的條件。要公開哪些由使用者在卡片編輯逐項打開 */
const idealList = () => S.ideal.conditions.map(c => [idef(c.condition_id), c]).filter(([d, c]) => d && c.preference_level !== 'no_preference' && hasValue(d, c) && !(d.any && c.selected_value === d.any)).map(([d, c]) => ({ id: d.condition_id, label: d.label, value: isMany(d) ? c.selected_value.join('、') : String(isum(d, c)), level: c.preference_level === 'must_have' ? 'must' : 'nice' }));
/* 每個選項代表一段可接受範圍，不是只配對完全相同的人 */
const rangeNote = (d, v) => {
  const p = v && ((S.ischema.compat || {})[d.condition_id] || {})[v]; if (!p) return '';
  const near = [...(p.ok || []).map(x => `「${x}」`), ...(p.edge || []).map(x => `「${x}」（部分符合）`)];
  return near.length ? `<p class="note">也接受${near.join('、')}</p>` : '';
};
/* 自訂標籤標準化：全形轉半形、不分大小寫，同義詞歸到同一個標籤 */
const tagNorm = (d, q) => { const n = x => x.normalize('NFKC').trim().toLowerCase(), k = n(q); return d.options.find(o => n(o) === k) || (d.aliases || {})[k] || q.normalize('NFKC').trim(); };
const optBtn = (d, o, on, many) => `<button class="iopt ${on ? 'on' : ''}" ${many ? `aria-pressed="${on}"` : `role="radio" aria-checked="${on}"`} data-a="${many ? 'idealToggle' : 'idealPick'}" data-v="${d.condition_id}|${esc(o)}">${esc(o)}</button>`;
/* 標籤：已選的排前面，搜尋只過濾未選的；找不到完全相同的就可以新增 */
function tagList(d, c) {
  const q = (V.iq[d.condition_id] || '').trim(), all = [...new Set(d.options.concat(c.selected_value))];
  const rest = all.filter(o => !c.selected_value.includes(o) && (!q || o.toLowerCase().includes(q.toLowerCase())));
  return `${c.selected_value.map(o => optBtn(d, o, true, true)).join('')}${rest.map(o => optBtn(d, o, false, true)).join('')}${q && !all.some(o => o.toLowerCase() === q.toLowerCase()) ? `<button class="iopt add" data-a="idealTagAdd" data-v="${d.condition_id}">${ic('plus')}新增「${esc(q)}」</button>` : ''}`;
}
const rangeAt = (d, v) => `${v} ${d.unit}${d.over && +v >= d.max ? '以上' : ''}`;
/* 拉桿或數字改了之後更新「不限」：over 的條件兩端都拉滿就等於不限 */
const paintAny = (d, c, wrap) => { const on = !hasValue(d, c), b = wrap.querySelector('.inum .iopt'); wrap.querySelector('.dual').classList.toggle('any', on); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
const ICTL = {
  range: (d, c) => {
    const any = !hasValue(d, c), a = any ? d.min : c.min_value, b = any ? d.max : c.max_value, id = d.condition_id;
    const num = (k, v, t) => `<label><span>${t}</span><input class="inp" type="number" inputmode="numeric" min="${d.min}" max="${d.max}" step="${d.step}" value="${any ? '' : v}" placeholder="${k ? d.max : d.min}" data-c="idealNum" data-v="${id}|${k}" aria-label="${d.label}${t}"></label>`;
    return `<div class="dual ${any ? 'any' : ''}" data-id="${id}"><span class="track"></span><span class="fill"></span>${[a, b].map((v, k) => `<input type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}" data-i="idealRange" data-v="${id}|${k}" aria-label="${k ? '最大' : '最小'}${d.label}" aria-valuetext="${rangeAt(d, v)}">`).join('')}</div>
      <div class="inum">${num(0, a, '最小')}<i>–</i>${num(1, b, '最大')}<span class="unit">${d.unit}</span><button class="iopt ${any ? 'on' : ''}" aria-pressed="${any}" data-a="idealAny" data-v="${id}">不限</button></div>${d.over ? `<p class="note">拉到最右邊代表 ${d.max} ${d.unit}以上。</p>` : ''}${d.hint ? `<p class="note">${d.hint}</p>` : ''}`;
  },
  choice: (d, c) => `<div class="iopts eq" role="radiogroup" aria-label="${d.label}">${d.options.map(o => optBtn(d, o, c.selected_value === o, false)).join('')}</div>${d.any && c.selected_value === d.any ? `<p class="note">選「${d.any}」時，這項不會影響配對。</p>` : rangeNote(d, c.selected_value)}`,
  multi: (d, c) => `<div class="iopts" role="group" aria-label="${d.label}，可複選">${d.options.map(o => optBtn(d, o, c.selected_value.includes(o), true)).join('')}</div><p class="note">可複選，符合其中一項就算符合。</p>`,
  select: (d, c) => `<select class="inp" data-c="idealSelect" data-v="${d.condition_id}" aria-label="${d.label}"><option value="">請選擇</option>${d.options.map(o => `<option value="${esc(o)}" ${o === c.selected_value ? 'selected' : ''}>${esc(o)}${d.rank ? '以上' : ''}</option>`).join('')}</select>`,
  tags: (d, c) => `<div class="isearch">${ic('search')}<input class="inp" type="search" enterkeyhint="done" maxlength="20" value="${esc(V.iq[d.condition_id] || '')}" data-i="idealSearch" data-v="${d.condition_id}" placeholder="${esc(d.placeholder)}" aria-label="${esc(d.placeholder)}"></div><div class="iopts" id="tags-${d.condition_id}" role="group" aria-label="${d.label}，可複選">${tagList(d, c)}</div>`,
  shared: () => { const f = field('interests'), on = f.value && f.priv === 'public'; return `<p class="note">和你至少有一項相同的興趣就算符合，卡片會寫出是哪些。${on ? `用來比對的是你公開的興趣：${esc(f.value)}` : f.value ? '你的興趣目前沒有公開，所以會顯示為「未知」。' : '你還沒有填寫興趣，所以會顯示為「未知」。'}</p><button class="btn sm ghost" style="margin-top:8px" data-a="editField" data-v="interests">${on ? '修改我的興趣' : f.value ? '調整公開設定' : '填寫我的興趣'}</button>`; },
  text: (d, c) => `<textarea class="inp" maxlength="${d.maxLength}" data-i="idealText" data-v="${d.condition_id}" placeholder="${esc(d.placeholder)}" aria-label="${d.label}">${esc(c.selected_value)}</textarea><p class="note">文字內容不會自動比對，配對卡上會顯示為「無法判斷」。</p>`
};
function condCard(d) {
  const c = icond(d.condition_id), lv = c.preference_level, off = lv === 'no_preference', id = d.condition_id;
  return `<div class="icond ${lv}" id="ic-${id}"><div class="ihead"><b>${d.label}</b>${off ? '' : `<span class="isum" data-sum="${id}">${esc(isum(d, c))}</span>`}</div>
    <div class="ilevel" role="radiogroup" aria-label="${d.label}的分類">${LEVELS.map(([k, t]) => `<button role="radio" aria-checked="${lv === k}" class="${lv === k ? 'on ' + k : ''}" data-a="idealLevel" data-v="${id}|${k}">${t}</button>`).join('')}</div>
    ${off ? '' : `<div class="ictl">${(ICTL[d.condition_type] || (() => '<p class="note">這個版本還不支援編輯這項條件。</p>'))(d, c)}</div>
    <div class="ifoot"><span class="use">${(S.profile.ideal || []).some(x => x.id === id) ? '已公開在你的卡片上' : '不公開，只用來配對'}</span><button data-a="idealClear" data-v="${id}" aria-label="清除${d.label}">清除</button></div>`}</div>`;
}
function pIdeal() {
  const I0 = idraft(), n = k => I0.conditions.filter(c => c.preference_level === k).length, f = V.ifilter;
  const cats = S.ischema.categories.map(k => {
    const all = S.ischema.conditions.filter(d => d.category === k.id), l = all.filter(d => f === 'all' || icond(d.condition_id).preference_level === f);
    if (!l.length) return '';
    const open = f !== 'all' || !!V.iopen[k.id], cnt = lv => all.filter(d => icond(d.condition_id).preference_level === lv).length, m = cnt('must_have'), ni = cnt('nice_to_have');
    return `<section class="icat">${f === 'all' ? `<button class="icath" data-a="idealOpen" data-v="${k.id}" aria-expanded="${open}"><span class="grow"><b>${k.label}</b><small>${m || ni ? [m ? `必要 ${m}` : '', ni ? `加分 ${ni}` : ''].filter(Boolean).join('・') : k.hint}</small></span>${ic('down')}</button>` : `<h3 class="icath"><b>${k.label}</b></h3>`}${open ? l.map(condCard).join('') : ''}</section>`;
  }).join('');
  return `<div class="ideal">${V.fromCard ? `<button class="tback" data-a="midealBack">${ic('back')}返回配對</button>` : ''}<h2>我的理想型</h2><p class="mute">設定你期待認識的對象，讓鏡伴為你找到更適合的人。</p><p class="use">條件預設不公開，仍會用來配對，但不會顯示給對方。要放上卡片的，到<button class="ulink" data-a="pfOpen">卡片編輯</button>逐項打開。</p>
    <div class="ifilter" role="group" aria-label="條件分類">${[['must_have', '必要條件', 'Must-have'], ['nice_to_have', '加分條件', 'Nice-to-have']].map(([k, t, e]) => `<button class="${k} ${f === k ? 'on' : ''}" aria-pressed="${f === k}" data-a="idealFilter" data-v="${k}"><span>${t}<small>${e}</small></span><b>${n(k)}</b></button>`).join('')}</div>
    <div class="ifilter2"><button class="${f === 'all' ? 'on' : ''}" aria-pressed="${f === 'all'}" data-a="idealFilter" data-v="all">全部條件</button><button class="${f === 'no_preference' ? 'on' : ''}" aria-pressed="${f === 'no_preference'}" data-a="idealFilter" data-v="no_preference">無偏好 ${n('no_preference')}</button><button class="rst" data-a="sheet" data-v="idealReset">全部重設</button></div>
    <p class="note">${{ all: '必要條件不符合的人不會出現在推薦；加分條件只影響排序；無偏好完全不影響。', must_have: '不符合的人不會出現在推薦。對方沒有公開的資料會標為未知，不會因此排除。', nice_to_have: '不會排除任何人，符合越多排越前面。', no_preference: '這些條件不影響推薦結果。' }[f]}</p>
    ${cats || `<p class="empty">目前沒有${LEVELS.find(l => l[0] === f)[1]}</p>`}
    ${f === 'all' || f === 'must_have' ? `<section class="icat"><div class="icond"><div class="ihead"><b>必要條件的彈性</b></div><p class="note">調低後，年齡、身高、體重、距離和年薪會放寬一些，居住地也可能放寬。這時不完全符合的人仍會出現，卡片會標示不符合的項目。</p><input type="range" min="0" max="100" step="5" value="${I0.strict}" data-i="idealStrict" aria-label="必要條件的嚴格程度"><div class="slider-l"><span>寬鬆</span><span>嚴格</span></div></div></section>` : ''}
    ${wandIdeal()}<div class="isave">${isaveBar()}</div></div>`;
}
/* 魔法棒：Twin 依 Persona 列出建議，按下就是授權這一次，勾選後才套用，按「儲存設定」才生效 */
const wandIdeal = () => `<div class="cwand iwand">${V.iundo ? `<button class="btn sm wundo" data-a="iwUndo">${ic('undo')}復原填寫前</button>` : ''}<button class="wandb" data-a="iwRun" aria-label="讓 Twin 依 Persona 填寫理想型" title="讓 Twin 依 Persona 填寫" ${V.iwbusy ? 'disabled aria-busy="true"' : ''}>${ic('wand')}</button></div>`;
const wandVal = x => Array.isArray(x.value) ? x.value.join('、') : x.value || '至少 1 項相同';
function isaveBar() {
  const d = idirty(), n = V.icount;
  return `<span class="grow" role="status"><b>${V.isaving ? '儲存中…' : d ? '有未儲存的修改' : V.isaved ? '已儲存' : '設定已是最新'}</b><small>${n == null ? '計算符合人數中…' : `約 ${n} 位符合你的必要條件`}</small></span><button class="btn" data-a="idealSave" ${d && !V.isaving ? '' : 'disabled'}>儲存設定</button>`;
}
const paintSave = () => { const b = $('.isave'); if (b) b.innerHTML = isaveBar(); };
/* 用目前編輯中的內容試算符合人數，不會儲存 */
let ipT, ipN = 0;
function previewIdeal() {
  clearTimeout(ipT); const n = ++ipN;
  ipT = setTimeout(async () => { try { const r = await API.ideal.preview(idraft()); if (n === ipN) { V.icount = r.count; paintSave(); } } catch (e) { console.error(e); } }, 200);
}
/* 內容有變但不重畫整頁（拖曳、打字時用），避免中斷操作 */
function touchIdeal(id) {
  V.isaved = false;
  if (id) { const el = $(`[data-sum="${id}"]`); if (el) el.textContent = isum(idef(id), icond(id)); }
  paintSave(); previewIdeal();
}
/* 整頁重畫後把焦點放回原本的按鈕，鍵盤操作才不會中斷 */
function rerenderIdeal(el) {
  const k = el && el.dataset.a ? [el.dataset.a, el.dataset.v] : null; V.isaved = false; render();
  if (k) { const n = [...document.querySelectorAll('.ideal [data-a]')].find(x => x.dataset.a === k[0] && x.dataset.v === k[1]); if (n) n.focus({ preventScroll: true }); }
}
function paintDual(el) {
  const [lo, hi] = el.querySelectorAll('input'), f = el.querySelector('.fill'), min = +lo.min, span = +lo.max - min, a = (lo.value - min) / span, b = (hi.value - min) / span;
  const at = p => `calc(${p * 100}% + ${(0.5 - p) * 28}px)`;   // 對齊把手中心（把手寬 28px）
  f.style.left = at(a); f.style.right = `calc(100% - (${(b * 100)}% + ${(0.5 - b) * 28}px))`;
  lo.style.zIndex = a > .5 ? 3 : 2; hi.style.zIndex = a > .5 ? 2 : 3;   // 兩端重疊在右側時，讓最小值仍拉得動
}
/* 有未儲存修改時攔下離開動作，回傳 true 代表已攔下 */
function holdIdeal(next) {
  if (V.route !== 'persona' || V.ptab !== 'ideal' || !idirty()) return false;
  V.sheet = { k: 'idealLeave', next }; renderSheet();
  if (location.hash !== '#persona') { try { history.replaceState(null, '', '#persona'); } catch (e) {} }
  return true;
}
addEventListener('beforeunload', e => { if (idirty()) { e.preventDefault(); e.returnValue = ''; } });
/* 規格書 23：離散選項，不用滑桿。檔位數與文案為原型暫定 */
const TWIN_STYLE = [['proactive', '主動程度', ['被問才回應', '適時接話', '主動找話題']], ['share', '分享程度', ['少說自己', '適度分享', '樂於分享']], ['humor', '幽默程度', ['正經', '偶爾幽默', '愛開玩笑']],
  ['emotion', '情感表達', ['含蓄', '自然', '直接']], ['warmth', '社交熱絡度', ['慢熟', '親切', '熱情']], ['privacy', '聊到私人話題', ['盡量避開', '熟了再談', '可以聊一點']]];
/* 模仿主人：由 Persona「相處風格」的欄位推得，只用 Twin 有權讀取的資料；沒有資料時用中間值。
 * 「聊到私人話題」不模仿，一律由使用者自己決定 */
const MIMIC = {
  proactive: ['extraversion', { 內向: 'low', 內外向平衡: 'mid', 外向: 'high' }], share: ['communication', { 委婉體貼: 'mid', 直接坦率: 'high' }], humor: ['humor', { 偏好認真: 'low', 喜歡幽默: 'high' }],
  emotion: ['emotion', { 內斂: 'low', 適中: 'mid', 外顯: 'high' }], warmth: ['social', { 偏好獨處: 'low', 平衡型: 'mid', 喜歡社交: 'high' }]
};
const mimicOn = () => S.twin.mimic !== false;
/* 目前生效的檔位與依據：{ v, field, from }；from 為空表示沒有可用資料 */
function styleOf(k) {
  if (!mimicOn() || !MIMIC[k]) return { v: S.twin.style[k] };
  const [id, map] = MIMIC[k], f = field(id), ok = f.priv !== 'private' && map[f.value];
  return { v: ok || 'mid', field: f, from: ok ? f.value : '' };
}
/* 每一項的說明：[這一項是什麼, 低、中、高各會怎麼表現] */
const STYLE_HELP = {
  proactive: ['Twin 多常自己開口、延續話題。', '對方問了才回答，不會自己開新話題。', '順著對方的話接下去，偶爾反問。', '會自己開話題，也會在冷場時接話。'],
  share: ['Twin 會說多少關於你的事。', '簡短帶過，多聽對方說。', '聊到相關話題時，說一點你的喜好或經驗。', '常常提到你的興趣與想法，讓對方更快認識你。'],
  humor: ['Twin 說話時有多常開玩笑。', '語氣平穩，不開玩笑。', '氣氛輕鬆時，偶爾說句俏皮話。', '常用玩笑和輕鬆的語氣互動。'],
  emotion: ['Twin 怎麼表達感受。', '用詞保留，不直接說出感受。', '自然說出開心或在意，不會太強烈。', '清楚說出喜歡、開心或不同意。'],
  warmth: ['Twin 剛認識別人時有多熱絡。', '一開始客氣，慢慢變熟。', '友善，也保持一點距離。', '一開始就熱情招呼。'],
  privacy: ['對方聊到感情、家庭等較私人的事時，Twin 怎麼回應。', '禮貌帶開，換個話題。', '聊了一段時間後才會多談。', '願意聊，但仍只用你授權的資料。']
};
function pTwin() {
  const t = S.twin;
  return `<div class="pad stack">${V.fromChat ? `<button class="tback" data-a="go" data-v="chat">${ic('back')}返回聊天</button>` : ''}
    <div class="card"><div class="row between">${twinAv(52, twinState())}<span class="grow tnbox"><button class="tname" data-a="sheet" data-v="twinName" aria-label="修改 Twin 的名字，目前是${esc(twinName())}"><b>${esc(twinName())}</b>${ic('edit')}</button><span class="small mute"><span class="badge ai">AI Twin</span> ${t.revoked ? '授權已撤銷' : t.paused ? '已暫停，不會和任何人互動' : '運作中，只使用你授權的資料'}</span></span>
      <button class="sw ${!t.paused && !t.revoked ? 'on' : ''}" role="switch" aria-checked="${!t.paused && !t.revoked}" aria-label="Twin 運作" data-a="twinToggle" data-v="paused"></button></div>
      <p class="note" style="margin-top:10px">Twin 與別人互動時，一定會標示 AI 身分，不會冒充你，也不會替你做任何承諾。遇到敏感話題或超出授權時，會停下來請你本人回覆。</p>
      <button class="tallset" data-a="twinAllOpen" aria-haspopup="dialog"><span class="grow"><b>Twin 代聊</b><br><span class="small mute">${tallNote()}</span></span><span class="v">${tallName()}</span>${ic('chev')}</button></div>
    <div class="card"><b>表現風格</b><p class="note">只影響 Twin 說話的方式，不會改變它能讀取的資料或能做的事。</p>
      <div class="row between" style="margin-top:14px"><span><b>模仿我的風格</b><br><span class="small mute">${mimicOn() ? '依你在 Persona 填的相處風格。關掉就能自己調整' : '目前由你自己調整'}</span></span><button class="sw ${mimicOn() ? 'on' : ''}" role="switch" aria-checked="${mimicOn()}" aria-label="模仿我的風格" data-a="twinMimic"></button></div>
      ${TWIN_STYLE.map(([k, n, opts]) => { const x = styleOf(k), at = ['low', 'mid', 'high'].indexOf(x.v);
        const head = `<div class="tsl"><span class="small" id="ts-${k}">${n}</span><button class="qm" data-a="styleHelp" data-v="${k}" aria-label="${n}的說明" aria-haspopup="dialog"><i>?</i></button>${x.field ? `<b class="mv">${opts[at]}</b>` : ''}</div>`;
        return x.field ? `<div class="mim">${head}<button class="mb" data-a="editField" data-v="${x.field.id}">${x.from ? `依據：${esc(x.field.label)}「${esc(x.from)}」` : x.field.value ? `${esc(x.field.label)}設為完全私人，先用中間值` : `還沒填${esc(x.field.label)}，先用中間值`}<span>${x.from ? '修改' : x.field.value ? '調整' : '去填寫'}</span></button></div>`
          : `<div style="margin-top:6px">${head}<div class="seg tseg" role="radiogroup" aria-labelledby="ts-${k}">${['low', 'mid', 'high'].map((v, i) => `<button role="radio" aria-checked="${x.v === v}" class="${x.v === v ? 'on' : ''}" data-a="twinStyle" data-v="${k}|${v}">${opts[i]}</button>`).join('')}</div>${mimicOn() ? '<p class="note">這一項不模仿，由你自己決定。</p>' : ''}</div>`; }).join('')}
      <p class="note" style="margin-top:12px">就算選了較開放的風格，「僅 Twin 可用」和「完全私人」的資料也不會說出去。</p></div>
    <div class="card"><b>不談的話題</b><p class="note">選中的話題，Twin 一律不談，會請對方直接問你。</p>
      <div class="chips" style="margin-top:10px">${t.allBoundaries.map(x => `<button class="chip ${t.boundaries.includes(x) ? 'on' : ''}" data-a="twinB" data-v="${esc(x)}" aria-pressed="${t.boundaries.includes(x)}">${esc(x)}</button>`).join('')}</div></div>
    <div class="card"><b>行為權限</b><p class="note">決定 Twin 能做什麼，和表現風格分開設定。</p>
      ${[['contact', '允許主動聯絡', '由 Twin 先向適合的對象打招呼']].map(([k, n, d]) => `<div class="row between" style="margin-top:14px"><span><b>${n}</b><br><span class="small mute">${d}</span></span><button class="sw ${t[k] ? 'on' : ''}" role="switch" aria-checked="${!!t[k]}" aria-label="${n}" data-a="twinToggle" data-v="${k}"></button></div>`).join('')}
      <div class="row between" style="margin-top:14px"><span><b>可讀取的資料</b><br><span class="small mute">${S.persona.fields.filter(f => f.value && f.priv !== 'private').length} 項，${S.persona.fields.filter(f => f.value && f.priv === 'private').length} 項完全私人不會讀取</span></span><button class="btn sm ghost" data-a="ptab" data-v="detail">調整</button></div></div>
    <div class="card"><div class="row between"><span><b>允許離線自主互動</b><br><span class="small mute">你不在線上時，Twin 可在授權範圍內和其他 Twin 聊天</span></span><button class="sw ${t.offline ? 'on' : ''}" role="switch" aria-checked="${t.offline}" aria-label="允許離線自主互動" data-a="twinToggle" data-v="offline"></button></div>
      ${t.offline ? `<div class="row" style="margin-top:12px"><div class="grow"><label class="f" for="tw-c">每日次數上限</label><select class="inp" id="tw-c" data-c="twinVal" data-v="dailyCount">${[3, 5, 10, 20].map(n => `<option value="${n}" ${t.dailyCount == n ? 'selected' : ''}>${n} 次</option>`).join('')}</select></div>
        <div class="grow"><label class="f" for="tw-m">每日時間上限</label><select class="inp" id="tw-m" data-c="twinVal" data-v="dailyMinutes">${[15, 30, 60, 120].map(n => `<option value="${n}" ${t.dailyMinutes == n ? 'selected' : ''}>${n} 分鐘</option>`).join('')}</select></div></div>` : ''}</div>
    <div class="stack"><button class="btn ghost block" data-a="twinLog">${ic('clock')}Twin 互動紀錄</button><button class="btn ghost block" data-a="recMem">${ic('chip')}AI 記憶</button>
      <button class="btn ghost block" data-a="go" data-v="chat">${ic('chat')}和${esc(twinName())}聊聊</button>
      <button class="btn danger block" data-a="sheet" data-v="revoke">${t.revoked ? '重新授權 Twin' : '撤銷所有 Twin 授權'}</button></div></div>`;
}

/* ---------- 配對：推薦與喜歡我 ---------- */
const TRAIT_IC = { '推理': 'puzzle', '桌遊': 'puzzle', '旅行': 'plane', '深度交流': 'chat', '心理學': 'book', '攝影': 'camera', '咖啡': 'cup', '登山': 'mount', '科技': 'chip' };
/* 推薦只有一份清單：由後端依理想型設定篩選並排序 */
/* 條件符合度：yes 符合、no 不符合、unknown 未知。三種狀態同時用圖示、顏色與文字區分 */
const COND = { yes: { t: '符合', i: '<path d="M7.5 12.4l3 3 6-6.4"/>' }, no: { t: '不符合', i: '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>' }, unknown: { t: '未知', i: '<path d="M9.4 9.6a2.7 2.7 0 1 1 3.9 2.5c-.9.5-1.3 1-1.3 1.9M12 16.7v.01"/>' } };
const cicon = st => `<svg class="ci ${st}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${COND[st].t}"><circle cx="12" cy="12" r="11" stroke="none"/>${COND[st].i}</svg>`;
const unknownText = (x, who) => x.why === 'unclear' ? '無法判斷' : who + '未提供';
const condCount = l => ['yes', 'no', 'unknown'].map(k => [k, l.filter(x => x.status === k).length]);
const countLine = l => `<span class="ccount">${condCount(l).filter(([, n]) => n).map(([k, n]) => `${cicon(k)}<span>${n}</span>`).join('')}</span>`;
function condRows(l, must, who) {
  return l.length ? `<ul class="crows">${l.map(x => {
    const t = x.status === 'unknown' ? `${x.label}：${unknownText(x, who)}` : x.zone === 'edge' ? x.label + '：部分符合' : must ? x.label + COND[x.status].t : x.label + (x.status === 'no' ? '：不符合' : '');
    const d = [x.detail, x.relaxed ? '你的條件彈性較寬鬆，所以仍然顯示' : ''].filter(Boolean).join('。');
    return `<li>${cicon(x.status)}<span>${esc(t)}${d ? `<small>${esc(d)}</small>` : ''}</span></li>`; }).join('')}</ul>` : '<p class="note">沒有可顯示的條件</p>';
}
/* 逐項結果：必要在前、加分在後。沒有公開的標「未知」，不算不符合 */
function condGrid(l) {
  const order = { yes: 0, no: 1, unknown: 2 }, sub = x => x.shared && x.shared.length ? x.shared.join('、') : x.zone === 'edge' ? '部分符合' : x.status === 'unknown' ? '未知' : x.relaxed ? '條件彈性較寬鬆，仍然顯示' : '';
  return `<ul class="cgrid">${l.slice().sort((a, b) => order[a.status] - order[b.status]).map(x => `<li class="${x.status}">${cicon(x.status)}<span>${esc(x.label)}${sub(x) ? `<small>${esc(sub(x))}</small>` : ''}</span></li>`).join('')}</ul>`;
}
function condFull(c) {
  const a = c.conditions.theyFitMe, b = c.conditions.iFitThem;
  const dir = (t, d, l, who) => `<section class="cdir"><h4>${t}</h4><p class="note">${d}</p><h5>必要條件 Must-have ${countLine(l.must)}</h5>${condRows(l.must, true, who)}<h5>加分條件 Nice-to-have ${countLine(l.nice)}</h5>${condRows(l.nice, false, who)}</section>`;
  return dir(`${esc(c.name)}符合你的條件`, '依你在理想型的設定，比對對方授權配對使用的資料。', a, '對方') + dir(`你符合${esc(c.name)}的條件`, '只列出對方公開的條件，並且只用你公開的資料比對。', b, '你');
}
/* 配對頁的條件：疊在照片 1 右下角，只寫符合幾項（必要加上加分），不寫總數。勾是綠色代表必要條件全部符合，橘色代表有必要條件不符合或未知。展開後才分開列 */
const condSets = c => [['必要條件', c.conditions.theyFitMe.must], ['加分條件', c.conditions.theyFitMe.nice]].filter(x => x[1].length);
const MUSTGAP = '有必要條件不符合或未知';
function condMark(c) {
  const l = condSets(c).flatMap(x => x[1]), y = l.filter(x => x.status === 'yes').length, must = c.conditions.theyFitMe.must, ok = must.every(x => x.status === 'yes');
  if (!l.length) return `<button class="cmark cmset" data-a="mideal" data-v="${c.id}">${ic('sliders')}設定條件</button>`;
  return `<button class="cmark" data-a="mopen" data-v="${c.id}" aria-expanded="${V.mopen === c.id}" aria-label="符合你的 ${y} 項條件${!must.length ? '' : ok ? '，必要條件全部符合' : '，' + MUSTGAP}"><span class="${ok ? '' : 'gap'}">${cicon('yes')}<b>符合 ${y} 項</b></span></button>`;
}
function condPanel(c) {
  if (V.mopen !== c.id) return '';
  return `<div class="cond copen" role="region" aria-label="條件明細"><div class="cdhead"><b>條件明細</b><button data-a="mideal" data-v="${c.id}">${ic('sliders')}理想型設定</button></div>${condSets(c).map(([t, a]) => `<h4>${t}<small>${condCount(a).filter(x => x[1]).map(([k, n]) => `${COND[k].t} ${n} 項`).join('、')}</small></h4>${condGrid(a)}`).join('')}${c.conditions.theyFitMe.must.every(x => x.status === 'yes') ? '' : `<p class="note">勾是橘色，代表${MUSTGAP}。</p>`}</div>`;
}
/* 一次一個人的完整版面，內容跟著整頁往下捲。每組最多 10 位。順序由 js/card.js 決定，和卡片編輯共用 */
function deckCard(c) {
  const ex = S.match ? S.match.excludedCount : 0, me = c.conditions.iFitThem;
  return CARD.view({ ...c.profile, online: c.online }, { id: c.id, label: '推薦對象' + c.name, common: c.common, genres: S.profile.genres || [], frame: `data-v="${c.id}" ${frameData(c)}`, mark: condMark(c), cond: condPanel(c), fit: Object.fromEntries(me.must.concat(me.nice).map(x => [x.id, x.status])),
    badge: `<span class="compat">相容度 ${c.score}%</span>`,
    foot: `<section class="csec"><h3>推薦依據</h3><ul class="reasons">${c.reasons.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="note" style="margin-top:10px">相容度同時看對方符合你多少、你符合對方多少，再加上兩人公開的個人簡介。簡介目前用關鍵字和標籤比對，沒有使用 AI。必要條件的影響比加分條件大，未知的不列入計算。任何人沒公開的條件也會計入，但不會說明內容。這只是推薦參考，不代表心理測量或診斷。${ex ? '雙方必要條件不相容的人不會列出。' : ''}</p>${mockLine()}</section><button class="creport" data-a="cardReport" data-v="${c.id}" aria-haspopup="dialog">${ic('flag')}檢舉${esc(c.name)}</button>` });
}
const lastDone = () => S.deck.done[S.deck.done.length - 1];
/* 不顯示剩幾位或共幾位，只留反悔與刷新，兩個都要先確認 */
/* 沒有可以反悔的對象時不顯示反悔 */
function deckHud() {
  const l = lastDone(), no = !l || l.status === 'matched' || l.talked;
  return `${no ? '' : `<button class="ibtn" data-a="mundo" aria-haspopup="dialog" aria-label="反悔，回到上一位" title="反悔">${ic('undo')}</button>`}<button class="ibtn" data-a="mnext" aria-haspopup="dialog" aria-label="刷新，換一組新的人" title="刷新">${ic('refresh')}</button>`;
}
function deckActs() {
  const c = S.deck.cards[0];
  return `<button class="pass" data-a="mswipe" data-v="pass" aria-label="略過${esc(c.name)}">${ic('close')}</button><button class="flower" data-a="mswipe" data-v="flower" aria-label="送花給${esc(c.name)}">${ic('flower')}</button><button class="like" data-a="mswipe" data-v="like" aria-label="喜歡${esc(c.name)}">${ic('heart')}</button>`;
}
function deckEnd() {
  const { done, more, passed } = S.deck, liked = done.filter(x => x.action === 'like'), l = lastDone(), undo = l && l.status !== 'matched' && !l.talked;
  return `<div class="empty dend"><span class="dico" aria-hidden="true">${ic(more ? 'refresh' : 'tick')}</span>
    <b>${done.length ? '這一組看完了' : '目前沒有可以推薦的人'}</b><p class="small">${more ? '還有其他符合條件的人，可以繼續看。' : done.length || passed ? '符合條件的人都看過了。略過的人滿 7 天後可能會再出現。' : '可以調整理想型條件，看看更多人。'}</p>
    ${liked.length ? `<div class="dliked" role="img" aria-label="這一組你喜歡的人：${liked.map(x => esc(x.user.name)).join('、')}">${liked.slice(0, 6).map(x => av(x.user.name, x.user.hue, 44)).join('')}</div>` : ''}
    <div class="stack">${more ? `<button class="btn block" data-a="mnextOk">${ic('refresh')}換下一組</button>` : ''}${undo ? `<button class="btn ghost block" data-a="mundo">${ic('undo')}反悔上一位</button>` : ''}${more ? '' : '<button class="btn line block" data-a="toIdeal">調整理想型條件</button>'}</div></div>${mockLine()}`;
}
function matchDeck() {
  const d = S.deck || (S.deck = { cards: [], done: [], more: 0, passed: 0 });
  return d.cards.length ? `<div class="dhud">${deckHud()}</div>${deckCard(d.cards[0])}<div class="acts3">${deckActs()}</div>` : deckEnd();
}
/* 精選、喜歡我、探索的縮圖都點進同一張完整卡片 */
/* 縮圖上的條件：和個人卡片同一套寫法，只是資訊，不能展開 */
const condSum = c => { const l = condSets(c).flatMap(x => x[1]), must = c.conditions.theyFitMe.must; return { n: l.length, yes: l.filter(x => x.status === 'yes'), ok: must.every(x => x.status === 'yes') }; };
const condTag = c => { const s = condSum(c); return s.n ? `<span class="mcnt ${s.ok ? '' : 'gap'}">${cicon('yes')}符合 ${s.yes.length} 項${s.ok ? '' : `<span class="sr">，${MUSTGAP}</span>`}</span>` : ''; };
/* 探索：只放對觀看者有吸引力的資訊。一排符合的條件（必要在前，有公開的值就寫值），接著共同興趣、學歷與年薪、其他興趣，放不下的不顯示。
   不寫不符合、未知或放寬才算進來的條件；關係目標不列；旁邊已經寫了的年齡、地點、職業不重複。完整明細在個人卡片裡 */
const FIND_SKIP = ['gender', 'age', 'city', 'job', 'goal', 'common'];
function findInfo(c) {
  const p = c.profile, l = condSets(c).flatMap(x => x[1]), yes = l.filter(x => x.status === 'yes'), all = p.interests || [], liked = x => /^interests/.test(x.id) && all.find(t => x.label === '喜歡' + t);
  const val = id => { const b = RANGE.shownBasics(p.basics).find(x => x.id === id); return b ? `${id === 'income' ? '年薪 ' : ''}${b.value}${b.unit ? ' ' + b.unit : ''}` : ''; }, good = id => !l.some(x => x.id === id && (x.status !== 'yes' || x.relaxed));
  const met = yes.filter(x => !x.relaxed && !FIND_SKIP.includes(x.id) && !liked(x)).sort((a, b) => (a.zone === 'edge') - (b.zone === 'edge'));
  const must = c.conditions.theyFitMe.must, tags = met.filter(x => must.includes(x)).concat(met.filter(x => !must.includes(x))), self = id => id === 'income' ? '<small>自填</small>' : '';
  const cs = tags.map(x => `<span>${esc(x.id === 'distance' ? x.detail.split('，')[0] : val(x.id) || x.label)}${self(x.id)}</span>`);
  const chip = x => `<span class="chip ${c.common.includes(x) ? 'same' : ''}">${ic(TRAIT_IC[x] || 'star')}${esc(x)}${c.common.includes(x) ? '<small>共同</small>' : ''}</span>`, same = all.filter(x => c.common.includes(x)), rest = all.filter(x => !same.includes(x)), want = rest.filter(x => yes.some(y => liked(y) === x));
  const pf = ['education', 'income'].filter(id => val(id) && good(id) && !tags.some(x => x.id === id)).map(id => `<span class="chip pf">${esc(val(id))}${self(id)}</span>`);
  const is = same.concat(want).map(chip).concat(pf, rest.filter(x => !want.includes(x)).map(chip));
  return `${yes.length ? `<span class="mcnt">${cicon('yes')}符合 ${yes.length} 項</span>` : ''}${cs.length ? `<span class="mtags mcs">${cs.join('')}</span>` : ''}${is.length ? `<span class="mtags mis">${is.join('')}</span>` : ''}`;
}
/* 鏡框依這些數值決定（js/frames.js） */
const frameData = c => `data-fit="${+c.score || 0}"${c.promoted ? ' data-promo="1"' : ''}`;
const MSTAT = { matched: '已配對', liked: '已喜歡' }, mstat = (c, st) => st === 'liked' && c.flower ? '已送花' : MSTAT[st], fitTag = c => `<span class="mfit">${ic('heart')}相容度 ${c.score}%</span>`;
/* 靈魂之鏡：背景和鏡子固定不動，左右滑時只換鏡中的人。.msoul 黏在捲動列的左邊，.msnap 是每一位停下來的位置，動作在 js/picks.js，背景與鏡框在 js/soul.js */
function matchTop() {
  const l = (S.daily && S.daily.items) || [], n = l.length;
  return n ? `<div class="mfill mtop" data-keep="mtop" style="--n:${n}"><div class="mtrack"><div class="msoul"><div class="mmir"><div class="mpane">${l.map(({ user: c, status }) => `<div class="mcell"><button class="mtile" data-a="mview" data-v="${c.id}" ${frameData(c)}>${portrait(c)}<span class="msign">${mstat(c, status) ? `<span>${mstat(c, status)}</span>` : ''}</span><span class="mt-in">${fitTag(c)}<b>${esc(c.name)} <i>${c.age || ''}</i></b><span class="loc">${ic('pin')}${esc([c.city, c.job].filter(Boolean).join('・') || '未提供地區')}</span><span class="mbio">${esc(c.bio || '還沒有填寫簡介')}</span>${condTag(c)}</span></button></div>`).join('')}<i class="mveil" aria-hidden="true"></i></div></div>${n > 1 ? `<div class="mlights">${l.map(({ user: c }, i) => `<button data-i="${i}" aria-label="看${esc(c.name)}"></button>`).join('')}</div>` : ''}</div>${l.map((x, i) => `<i class="msnap" style="--i:${i}"></i>`).join('')}</div></div>`
    : `<div class="empty"><b>目前沒有精選對象</b><p class="small" style="margin:6px 0 14px">可以調整理想型條件，看看更多人。</p><button class="btn sm" data-a="toIdeal">調整理想型條件</button></div>`;
}
function matchLikes() {
  const l = S.likes || [], wait = l.filter(x => x.status === 'pending'), ok = l.filter(x => x.status === 'matched');
  const tile = ({ user: c, kind, message }) => `<button class="mtile" data-a="mview" data-v="${c.id}" ${frameData(c)}>${portrait(c)}${kind === 'flower' ? `<span class="mstat mflower">${ic('flower')}送花給你</span>` : ''}<span class="mt-in"><b>${esc(c.name)} <i>${c.age || ''}</i></b>${message ? `<span class="mmsg">${ic('chat')}<span>${esc(message)}</span></span>` : ''}${fitTag(c)}</span></button>`;
  return `<div class="mfill">${wait.length ? `<div class="mgrid">${wait.map(tile).join('')}</div>` : `<div class="empty"><b>目前沒有等待回覆的喜歡</b><p class="small" style="margin-top:6px">有人喜歡你時會出現在這裡。</p></div>`}
    ${ok.length ? `<h2 class="mh2">已配對</h2><div class="mgrid">${ok.map(tile).join('')}</div>` : ''}</div>`;
}
function matchFind() {
  const l = S.explore || [];
  return l.length ? `<div class="mfill mfind">${l.map(c => `<button class="mrow" data-a="mview" data-v="${c.id}"><span class="mpic" data-v="${c.id}" ${frameData(c)}>${portrait(c)}<span class="mname${[...(c.name || '')].reduce((n, x) => n + (x > '\u2e7f' ? 2 : 1), 0) > 8 ? ' long' : ''}"><b>${esc(c.name)}</b> <span>${c.age || ''}${c.online ? '<i class="on" role="img" aria-label="在線上"></i>' : ''}</span></span></span><span class="mr-in"><span class="loc">${ic('pin')}${esc([c.city, c.job].filter(Boolean).join('・') || '未提供地區')}</span>${fitTag(c)}${findInfo(c)}<span class="mbio">${esc(c.bio || '還沒有填寫簡介')}</span></span></button>`).join('')}</div>`
    : `<div class="empty"><b>目前沒有可以探索的人</b><p class="small" style="margin:6px 0 14px">略過的人滿 7 天後可能會再出現，也可以調整理想型條件。</p><button class="btn sm" data-a="toIdeal">調整理想型條件</button></div>`;
}
/* 從精選、喜歡我、探索或首頁點進來的完整卡片 */
function matchOne() {
  const c = V.mview.c, st = V.mview.status, from = st === 'none' && (S.likes.find(x => x.user.id === c.id) || {}).room_id;   // 對方送花時先開的聊天室
  return `<div class="mrec mone"><div class="dhud"><button class="ibtn" data-a="mback" aria-label="返回">${ic('back')}</button></div>${deckCard(c)}
    ${st === 'matched' ? `<div class="mchat"><button class="btn" data-a="inviteFrom" data-v="${esc(c.name)}|${c.hue}|chat">${ic('chat')}前往聊天室</button></div>` : `<div class="acts3">${st === 'liked' ? '' : `<button class="pass" data-a="mact" data-v="${c.id}|pass" aria-label="略過${esc(c.name)}">${ic('close')}</button>`}${from ? `<button class="gchat" data-a="giftOpen" data-v="${esc(from)}" aria-label="看${esc(c.name)}傳來的訊息">${ic('chat')}</button>` : c.flower && c.room_id ? `<button class="sent" data-a="giftOpen" data-v="${esc(c.room_id)}">${ic('flower')}已送花，前往聊天室</button>` : c.flower ? `<span class="sent" role="status">${ic('flower')}已送花給${esc(c.name)}</span>` : `<button class="flower" data-a="mact" data-v="${c.id}|flower" aria-label="送花給${esc(c.name)}">${ic('flower')}</button>`}${st === 'liked' ? '' : `<button class="like" data-a="mact" data-v="${c.id}|like" aria-label="喜歡${esc(c.name)}">${ic('heart')}</button>`}</div>`}</div>`;
}
const MTABS = [['top', '精選', 'sparkle'], ['rec', '推薦', 'cards'], ['likes', '喜歡我', 'heart'], ['find', '探索', 'search']];
VIEWS.match = () => {
  const n = (S.likes || []).filter(x => x.status === 'pending').length, body = { top: matchTop, likes: matchLikes, find: matchFind }[V.mmain];
  return `<h1 class="sr">配對</h1>
    <div class="mtabs"><img class="mlogo" src="${LOGO.icon_light}" alt="鏡伴 Meeror"><div class="mmain" role="tablist" aria-label="配對分頁">${MTABS.map(([k, t, i]) => `<button role="tab" aria-selected="${V.mmain === k}" class="${V.mmain === k ? 'on' : ''}" data-a="mmain" data-v="${k}">${ic(i)}<span>${t}</span>${k === 'likes' ? `<span class="dot" aria-label="${n} 位" ${n ? '' : 'hidden'}>${n}</span>` : ''}</button>`).join('')}</div><button class="ibtn" data-a="midealTop" aria-label="理想型設定" title="理想型設定">${ic('sliders')}</button></div>
    ${V.mview ? matchOne() : body ? body() : `<div class="mrec">${matchDeck()}</div>`}`;
};

/* ---------- 劇本庫 ---------- */
const STABS = [['rec', '為你推薦'], ['duo', '雙人共遊'], ['solo', '單人']];   // 收藏（V.stab 是 fav）不在分頁列，由標題右邊的愛心打開
const stabName = ([k, t]) => k === 'rec' && { series: '全部劇集', story: '全部故事' }[V.fkind] || t;   // 只看劇集或故事時沒有推薦順序，第一個分頁就是全部
const nextStab = () => STABS[(STABS.findIndex(x => x[0] === V.stab) + 1) % STABS.length];   // 分頁列最右邊的「>」，到最後一個再按回到第一個
const STAGES = [['初次認識', '趣味情境、默契猜測，低社交壓力'], ['建立默契', '合作解謎、共同決策、分工挑戰'], ['深度理解', '價值觀情境、人生選擇、多結局'], ['共同創造', '共同創作、長期連載、專屬雙人世界']];
const rateTag = s => s.rating && s.rating.count ? `<span class="rt">${ic('starf')}${s.rating.average.toFixed(1)}<small>（${s.rating.count} 則）</small></span>` : '';
/* 篩選取交集：人數、玩過沒、主題、標籤。主題單選，標籤可以選好幾個，要全部符合。切換分頁會保留人數以外的；選「有玩過」就依最近遊玩排序。
   人數和分頁是同一件事（不限＝為你推薦），在面板裡選就是換分頁，不會互相矛盾；收藏不分人數，所以另外記在 V.fmode。V.played 是 ''、yes、no。
   優先顯示（V.fsort：''、hot、new、rate）只換順序，和其他條件一起用；沒選就照原本的推薦順序，排序規則在 js/engine/library.js */
const inTab = s => V.stab === 'duo' ? s.mode === '雙人' : V.stab === 'solo' ? s.mode === '單人' : V.stab === 'fav' ? s.fav && (!V.fmode || s.mode === V.fmode) : true;
const LMODES = [['', '不限', 'rec'], ['雙人', '雙人', 'duo'], ['單人', '單人', 'solo']], PLAYED = [['', '不限'], ['no', '沒玩過'], ['yes', '有玩過']];
const modeNow = () => V.stab === 'fav' ? V.fmode || '' : LMODES.find(m => m[2] === V.stab)[0];
const sortName = () => (LIB.SORTS.find(x => x[0] === V.fsort) || [])[1];
/* 類型（V.fkind：''、script、series、story，使用者 2027-01-03 要求）：全部時劇本、劇集和自己的故事都在，選了其中一種就只看那一種。
   三種共用同一套條件，規則在 js/engine/library.js；只看故事時沒有優先顯示和玩過沒（flat），這兩項先收起來，換回其他類型時還在。
   shelf 給 js/series.js 和 js/stories.js 用：on 這種類型現在要不要出現、series 和 stories 挑出符合的、why 在沒有結果時說明條件怎麼算 */
V.fkind = '';
const flat = () => V.fkind === 'story', libCond = () => ({ fav: V.stab === 'fav', mode: modeNow(), played: flat() ? '' : V.played || '', theme: V.theme, tags: V.tags });
const shelf = { on: k => !V.fkind || V.fkind === k, why: t => V.stab === 'fav' ? '<p class="note">現在只看和收藏的劇本有關的，再點一次上面的愛心就會取消。</p>' : LIB.isOpen(libCond()) ? '' : `<p class="note">${t}</p>`,
  series: l => LIB.series(l, scriptById, libCond(), new Set((S.played || []).map(p => p.script_id)), V.fsort), stories: l => LIB.stories(l, scriptById, libCond()) };
const libSet = () => [V.fkind && ['fkind', '', LIB.KINDS.find(k => k[0] === V.fkind)[1]], V.fsort && !flat() && ['fsort', '', sortName() + '優先'], V.stab === 'fav' && V.fmode && ['fmode', '', V.fmode], V.played && !flat() && ['fplay', '', PLAYED.find(p => p[0] === V.played)[1]], V.theme && ['ftheme', V.theme, V.theme], ...V.tags.map(t => ['ftag', t, t])].filter(Boolean);   // 已套用的篩選：[動作, 值, 名稱]，分頁看得出來的不列
async function loadPlayed() { S.played = await API.rooms.played(); await Promise.all(S.played.map(p => ensureScript(p.script_id).catch(() => null))); }
/* 劇本庫的分區都是一排可左右滑動的封面卡片，新增分區時共用這兩個 */
/* 劇本的標籤：人數在前，接著是主題和分類標籤，用字和篩選面板一樣；單人一個人形、雙人兩個人形。卡片上放主題和前兩個標籤，介紹頁全部列出。要沉浸，所以只是標題下一行淡淡的字，沒有底色和外框，也不壓在圖上 */
const MODE_IC = { 單人: 'user', 雙人: 'users' }, sTagList = (s, all) => [s.mode, ...(all ? [...new Set(TH.all(s))] : TH.brief(s))].filter(Boolean);
const sTags = (s, all) => { const k = MODE_IC[s.mode], m = k ? `<span class="m" role="img" aria-label="${s.mode}" title="${s.mode}">${ic(k)}</span>` : ''; return (k ? sTagList({ ...s, mode: '' }, all) : sTagList(s, all)).map((t, i) => `<i>${i ? '' : m}${esc(t)}</i>`).join('<wbr>') || m; };   // 圖示和主題不拆開換行
const scriptCard = (s, sub, more) => `<button ${more || 'class="mini-cover" data-a="openScript"'} data-v="${esc(s.id)}"><span class="im">${img(coverUrl(s), '')}</span><span class="tx"><b>${esc(s.title)}</b>${sub ? `<small>${sub}</small>` : `<small class="stags">${sTags(s)}</small>`}</span></button>`;
const rail = (key, cards) => `<div class="hscroll rail" data-keep="${key}">${cards.join('')}</div>`;
/* 三張一組的封面：中間最大、兩側稍小，左右滑動前後循環。V.fan[key] 是目前的位置，整數代表那一張在正中間。
   少於 3 部時不循環，也不重複湊數：1 部放中間，2 部是中間和旁邊各一張 */
const FAN = { step: 94, side: .8, ms: 320 };   // step：相鄰兩張的距離，單位是封面寬度的百分比
const fanOff = (i, pos, n) => n < 3 ? i - pos : ((i - pos) % n + n * 1.5) % n - n / 2;
const fanCss = o => { const d = Math.abs(o); return `transform:translateX(${(o * FAN.step).toFixed(2)}%) scale(${(1 - (1 - FAN.side) * Math.min(1, d)).toFixed(3)});opacity:${Math.max(0, Math.min(1, 3 - 2 * d)).toFixed(2)};z-index:${d < .5 ? 3 : d < 1.2 ? 2 : 1};--sub:${Math.max(0, 1 - 2 * d).toFixed(2)};${d >= 1.5 ? 'visibility:hidden;' : ''}`; };
const fanAria = (s, o) => Math.abs(o) < .5 ? [s.title, ...sTagList(s)].join('，') : '移到中間：' + s.title;
const fan = (key, label, l) => { const n = l.length, p = Math.round((V.fan || (V.fan = {}))[key] || 0), pos = V.fan[key] = n < 3 ? Math.min(p, n - 1) : p;
  return `<div class="fan" role="group" aria-label="${label}，${n} 部劇本" data-fan="${key}">${l.map((s, i) => { const o = fanOff(i, pos, n); return scriptCard(s, '', `class="mini-cover" data-a="fanTap" aria-label="${esc(fanAria(s, o))}" style="${fanCss(o)}"`); }).join('')}</div>`; };
function fanPaint(el, pos) { const c = [...el.children]; V.fan[el.dataset.fan] = pos; c.forEach((b, i) => { b.style.cssText = fanCss(fanOff(i, pos, c.length)); }); }
/* 移到指定位置。用畫面上現在的元素畫，途中重畫頁面也會接著動 */
function fanTo(key, to) {
  const find = () => document.querySelector(`#view [data-fan="${key}"]`), el = find(); if (!el) return; const n = el.children.length; if (n < 3) to = Math.max(0, Math.min(n - 1, to));
  const id = (V.fanRun || (V.fanRun = {}))[key] = {}, from = V.fan[key], t0 = performance.now();
  const end = () => { const e = find(); V.fan[key] = n < 3 ? to : ((to % n) + n) % n; if (!e) return; fanPaint(e, V.fan[key]); [...e.children].forEach((b, i) => b.setAttribute('aria-label', fanAria(scriptById(b.dataset.v), fanOff(i, V.fan[key], n)))); };
  if (calm() || from === to) return end();
  const tick = t => { if (V.fanRun[key] !== id) return; const k = Math.max(0, Math.min(1, (t - t0) / FAN.ms)), e = find(); if (!e || k === 1) { if (Math.round(from) !== to) H.play('tick'); return end(); } fanPaint(e, from + (to - from) * (1 - Math.pow(1 - k, 3))); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
{ let g = null;
  addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.fan'); if (!e.isPrimary) return; if (g && g.on) fanTo(g.k, Math.round(V.fan[g.k])); g = null; if (!el || e.button || el.children.length < 2) return; g = { el, k: el.dataset.fan, id: e.pointerId, x: e.clientX, y: e.clientY, from: V.fan[el.dataset.fan], lx: e.clientX, t: e.timeStamp, v: 0, on: false }; });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x;
    if (!g.on) { if (Math.abs(dx) < 7) return; if (Math.abs(e.clientY - g.y) > Math.abs(dx)) { g = null; return; } g.on = true; (V.fanRun || (V.fanRun = {}))[g.k] = null; g.from = V.fan[g.k]; g.x = e.clientX; try { g.el.setPointerCapture(e.pointerId); } catch (x) { void x; } }
    const w = g.el.children[0].offsetWidth * FAN.step / 100, n = g.el.children.length, dt = Math.max(1, e.timeStamp - g.t); g.v = .6 * (g.lx - e.clientX) / w / dt + .4 * g.v; g.lx = e.clientX; g.t = e.timeStamp;
    let p = g.from - (e.clientX - g.x) / w; if (n < 3) p = p < 0 ? p * .3 : p > n - 1 ? n - 1 + (p - n + 1) * .3 : p; fanPaint(g.el, p);
  });
  const up = e => { if (!g || e.pointerId !== g.id) return; const o = g; g = null; if (!o.on) return; const p = V.fan[o.k], idle = e.timeStamp - o.t > 90, a = Math.round(o.from); fanTo(o.k, Math.max(a - 2, Math.min(a + 2, Math.round(p + (idle ? 0 : o.v * 160)))));
    const stop = x => { x.stopPropagation(); x.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 0); };   // 滑動後放手不算點擊
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], el = d && e.target.closest && e.target.closest('.fan'); if (!el || el.children.length < 2) return; e.preventDefault(); const k = el.dataset.fan, n = el.children.length; let to = Math.round(V.fan[k]) + d; if (n < 3) to = Math.max(0, Math.min(n - 1, to)); fanTo(k, to); el.children[((to % n) + n) % n].focus({ preventScroll: true }); }); }
/* 大封面的按鍵直接開始：單人走進故事，有進度就接著玩，雙人馬上找玩伴。想看介紹點封面 */
const coverGo = s => { const k = S.cont.find(c => c.script === s.id), b = (a, v, i, t) => `<button class="btn white sm" data-a="${a}" data-v="${esc(v)}">${ic(i)}${t}</button>`;
  return !s.rights.play ? b('openScript', s.id, 'book', '看介紹') : s.engine === 'ai' ? s.mode === '單人' ? b('stPlayAsk', s.id, 'play', '開始') : b('openScript', s.id, 'play', '開始') : k ? b('startRoom', `${s.id}|player|${k.id}`, 'play', '接著玩') : s.mode === '單人' ? b('startRoom', s.id + '|player', 'play', '開始') : b('pmNow', s.id, 'bolt', '找人一起玩'); };
const FIND = { '': '搜尋劇本、劇集或故事', script: '搜尋劇本名稱、主題或標籤', series: '搜尋劇集名稱或簡介', story: '搜尋故事名稱、結局或同伴' };
/* 標題、搜尋與分頁，每一種類型都一樣 */
const libHead = set => `<div class="top"><img class="tlogo" src="${LOGO.icon_book}" alt=""><h1>劇本庫</h1><div class="tacts"><button class="ibtn" data-a="searchToggle" title="搜尋" aria-label="${V.searching ? '關閉搜尋' : '搜尋'}" aria-expanded="${!!V.searching}">${ic(V.searching ? 'close' : 'search')}</button><button class="ibtn favs${V.stab === 'fav' ? ' on' : ''}" data-a="favs" title="收藏" aria-label="我的收藏" aria-pressed="${V.stab === 'fav'}">${ic('heart')}</button>${storyBtn('ibtn')}<button class="ibtn" data-a="go" data-v="studio" title="創作" aria-label="創作劇本">${ic('edit')}</button></div></div>
    ${V.searching ? `<div class="rsearch lsearch">${ic('search')}<input class="inp" id="s-q" data-i="q" value="${esc(V.q)}" placeholder="${FIND[V.fkind]}" aria-label="${FIND[V.fkind]}" autocomplete="off">${V.q ? `<button class="ibtn" data-a="qClear" aria-label="清除搜尋文字">${ic('close')}</button>` : ''}</div>` : ''}
    <div class="libtabs"><div class="tabs"><div class="tl" data-keep="stabs" role="tablist" aria-label="劇本庫分頁">${STABS.map(([k, t]) => `<button role="tab" aria-selected="${V.stab === k}" class="${V.stab === k ? 'on' : ''}" data-a="stab" data-v="${k}">${stabName([k, t])}</button>`).join('')}</div><div class="tend"><button class="tmore ${set.length ? 'set' : ''}" data-a="sheet" data-v="genre" aria-haspopup="dialog" title="篩選" aria-label="篩選${set.length ? '，已套用' + set.map(x => esc(x[2])).join('、') : ''}">${ic('funnel')}</button><button class="tmore" data-a="stabNext" title="下一個分類" aria-label="下一個分類：${stabName(nextStab())}">${ic('chev')}</button></div></div>${set.length ? `<div class="tfilter">${set.map(([a, v, t]) => `<button data-a="${a}" data-v="${esc(v)}" aria-label="取消篩選：${esc(t)}">${esc(t)}${ic('close')}</button>`).join('')}</div>` : ''}</div>`;
/* 沒有結果時的清除按鍵 */
const libClear = (q, set) => q || set.length ? `<div class="row" style="justify-content:center;margin-top:14px">${q ? '<button class="btn sm glass" data-a="qClear">清除搜尋</button>' : ''}${set.length ? '<button class="btn sm glass" data-a="filterClear">清除篩選</button>' : ''}</div>` : '';
VIEWS.scripts = () => {
  const q = V.q.trim();
  if (V.fkind === 'series' || V.fkind === 'story') { const set = libSet(); return `<div class="lib">${libHead(set)}${(V.fkind === 'series' ? SERIES : STORIES).only(q, libClear(q, set))}${mockLine()}</div>`; }
  const done = {}, base = V.played === 'yes' ? (S.played || []).map(p => { done[p.script_id] = p.done; return scriptById(p.script_id); }).filter(s => s.id) : V.played === 'no' ? S.scripts.filter(s => !(S.played || []).some(p => p.script_id === s.id)) : S.scripts, set = libSet();
  let l = base.filter(s => inTab(s) && (!V.theme || s.theme === V.theme) && V.tags.every(t => s.tags.includes(t)));
  if (V.fsort) l = LIB.order(l, V.fsort); else if (V.stab === 'rec' && V.played !== 'yes') l = l.slice().sort((a, b) => b.match - a.match);
  if (q) l = l.filter(s => [s.title, ...TH.all(s), s.desc].some(x => x.includes(q)));
  return `<div class="lib">${libHead(set)}
    ${q && shelf.on('series') ? SERIES.found(q) : ''}${l.length && q ? `<p class="note lcount" role="status">找到 ${l.length} 部</p><div class="lgrid">${l.map(s => scriptCard(s)).join('')}</div>` : l.length ? `<div class="cwrap"><div class="hscroll covers" data-keep="covers-${V.stab}${V.theme}${V.tags.join('')}${V.played || ''}${V.fmode || ''}${V.fsort || ''}">${l.map(s => `<div class="cover" style="${PC.tint(s.coverAsset)}">${img(coverUrl(s), '')}<button class="cgo" data-a="openScript" data-v="${s.id}" tabindex="-1" aria-hidden="true"></button><button class="fav" data-a="fav" data-v="${s.id}" aria-label="${s.fav ? '取消收藏' : '收藏'}" aria-pressed="${s.fav}" style="color:${s.fav ? '#ff6b8a' : '#fff'}">${ic('heart')}</button>
      <div class="in"><h2>${esc(s.title)}</h2><span class="stags">${sTags(s)}</span>${V.played === 'yes' || s.parent ? `<span class="small" style="color:#cdd6ee">${[V.played === 'yes' && (done[s.id] ? '玩完過' : '還沒玩完'), s.parent && '衍生劇本'].filter(Boolean).join('・')}</span>` : ''}${rateTag(s)}<p class="small" style="margin:4px 0 14px;color:#dfe5f5">${esc(s.desc)}</p>
      <div class="row">${coverGo(s)}</div></div></div>`).join('')}</div>${l.length > 1 ? `<div class="dots" aria-hidden="true">${l.map(() => '<i></i>').join('')}</div>` : ''}</div>`
      : `<div class="empty" style="color:var(--dmute)"><p>${q || V.theme || V.tags.length || (V.stab === 'fav' && V.fmode) || (V.played === 'yes' && base.length) ? '沒有符合的劇本' : V.played === 'no' ? '沒有還沒玩過的劇本' : V.played ? '還沒有玩過的劇本，選一部開始吧' : V.stab === 'fav' ? '還沒有收藏的劇本，點封面上的愛心就能收藏' : '找不到符合的劇本'}</p>${libClear(q, set)}</div>`}${q && shelf.on('story') ? STORIES.found(q) : ''}
    <div class="pgate"><button class="pg-m" data-a="pmOpen">${ic('bolt')}<b>劇本匹配</b></button><button class="pg-r" data-a="roomsOpen">${ic('users')}<b>劇本房間</b></button></div>
    <div class="sec"><h2>依你的興趣推薦</h2></div>
    ${rail('interest', S.scripts.slice().sort((a, b) => b.match - a.match).filter(s => l[0] !== s).map(s => scriptCard(s)))}
    ${SERIES.rail()}
    ${STORIES.rail()}
    <div class="sec"><h2>依關係階段</h2></div>
    ${STAGES.map(([t, d], i) => { const a = S.scripts.filter(s => s.stage === t); return `<section class="stage" aria-label="${t}"><h3>${t}</h3><p class="small mute">${d}</p>${a.length ? fan('stage' + i, t, a) : '<p class="small mute stage-no">即將推出</p>'}</section>`; }).join('')}
    ${S.memories.length && shelf.on('story') ? `<div class="sec"><h2>共同回憶</h2></div>${rail('memories', S.memories.map(m => `<div class="mini-cover mem">${scriptCard({ id: m.script, title: m.title, coverAsset: m.coverAsset }, `結局：${esc(m.end)}${m.with ? '・和' + esc(m.with) : ''}`)}<button class="mx" data-a="memDel" data-v="${esc(m.id)}" aria-label="移除這段回憶：${esc(m.title)}">${ic('close')}</button></div>`))}<p class="note" style="padding:0 18px">只有你看得到，不會公開遊玩紀錄。</p>` : ''}
    ${PC.recs()}
    ${mockLine()}</div>`;
};

/* ---------- 創作：從零創建、AI 衍生、作品與授權管理（規格書 24） ---------- */
const LICENSE = { no_derive: ['不得衍生', '別人不能以這部作品創作衍生'], derive_private: ['可衍生，不得公開', '別人可以衍生，但不能公開上架'], derive_public: ['可衍生與公開', '別人可以衍生，也可以公開發布'] };
const LIC_ORDER = ['no_derive', 'derive_private', 'derive_public'];
const STATUS = { draft: '草稿', public: '已公開', delisted: '已下架', violation: '違規下架' };
const workKind = w => `<span class="badge dark">${w.parent ? '衍生劇本' : '原始劇本'}</span>`;
const workOrigin = w => `<div class="origin">${workKind(w)}<span class="small">作者：${esc(w.creator)}${w.parent ? `・衍生自《${esc(w.parent.title)}》${w.origin && w.origin.id !== w.parent.id ? `・原作《${esc(w.origin.title)}》` : ''}` : ''}</span></div>`;
const subTop = (t, back, extra = '') => `<div class="rtop subtop"><button class="ibtn" ${back} aria-label="返回">${ic('back')}</button><b class="grow">${t}</b>${extra}</div>`;
/* 長說明收在標題旁的「？」裡：先在 TIPS 登記 [標題, 段落…]，畫面放 qm(代號)。內容要看當下狀態時可以是函式 */
const TIPS = {}, qm = k => `<button class="qm" data-a="tip" data-v="${k}" aria-label="說明" aria-haspopup="dialog"><i>?</i></button>`;
const workRow = (w, attrs, tail = '') => `<div class="wrow"><button class="grow" ${attrs}><span class="th">${img(coverUrl(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${w.parent ? '衍生・第 ' + w.derivation_depth + ' 代' : '原始'}・${esc(w.mode)}・${esc(w.creator)}</span></span></button>${tail}</div>`;

VIEWS.studio = () => `<div class="lib">${subTop('我的創作', 'data-a="go" data-v="scripts"')}
  <div class="pad"><button class="newwork" data-a="createStart"><i>${ic('plus')}</i><span class="grow"><b>創建新劇本</b><span class="small">自己填寫，或和 AI 聊聊你的想法</span></span>${ic('chev')}</button>
  <p class="note" style="margin:10px 2px 0">想從別人的故事延伸？打開劇本，選「衍生劇本」。</p>
  ${SERIES.studio()}
  ${STUDIO.drafts()}
  ${[['draft', '還沒公開'], ['public', '已公開'], ['delisted', '已下架'], ['violation', '違規下架']].map(([k, t]) => { const l = S.works.filter(w => w.publication_status === k); return l.length ? `<div class="sec" style="margin:24px 0 6px"><h2>${t}</h2></div>${l.map(w => workRow(w, `data-a="manage" data-v="${w.id}"`, w.sample ? '<span class="badge dark">示範</span>' : '')).join('')}` : ''; }).join('')}
  ${S.works.length || (S.drafts || []).length ? '' : '<p class="empty">還沒有作品</p>'}</div></div>`;

VIEWS.derive = () => {
  const d = V.dv; if (!d) return ''; const w = d.script, can = w.rights.derive, mineOrigin = w.mine && !w.parent, others = d.derivatives.filter(x => !x.mine);
  const why = w.publication_status === 'violation' ? '這部作品已因違規下架，不能衍生。' : w.publication_status === 'draft' ? '草稿發布後才能衍生。' : '作者或上游作品的授權不允許衍生。';
  return `<div class="lib">${subTop('衍生劇本', `data-a="deriveBack"`)}<div class="pad">
    <div class="dhead"><span class="th">${img(coverUrl(w), '')}</span><div class="grow"><h1>${esc(w.title)}</h1>${workOrigin(w)}</div></div>
    <dl class="dinfo"><div><dt>核心世界觀</dt><dd>${esc(((d.ancestors[d.ancestors.length - 1]) || w).desc)}<small>可以改劇情、角色和其他內容，但不能改變原作的核心世界觀。</small></dd></div>
      <div><dt>衍生授權</dt><dd>${LICENSE[w.rights.effective_license][0]}<small>${LICENSE[w.rights.effective_license][1]}${w.rights.effective_license !== w.license_policy ? '（受上游作品限制）' : ''}</small></dd></div>
      ${d.ancestors.length ? `<div><dt>來源</dt><dd class="chain">${d.ancestors.slice().reverse().map(a => `<button data-a="deriveOpen" data-v="${a.id}">${esc(a.title)}</button>${ic('chev')}`).join('')}<span>${esc(w.title)}</span></dd></div>` : ''}</dl>
    <button class="btn block" data-a="createStart" data-v="${w.id}" ${can ? '' : 'disabled'}>${ic('branch')}我要衍生此劇本</button>${can ? '' : `<p class="note" style="margin-top:8px">${why}</p>`}
    <div class="sec" style="margin:26px 0 6px"><h2>相關衍生作品</h2></div>
    ${d.derivatives.map(x => workRow(x, `data-a="deriveOpen" data-v="${x.id}"`, mineOrigin && !x.mine ? x.takedown === 'pending' ? '<span class="badge dark">下架審核中</span>' : `<button class="btn sm glass" data-a="tdOpen" data-v="${x.id}">申請下架</button>` : '')).join('') || '<p class="note">還沒有公開的衍生作品</p>'}
    ${mineOrigin && others.length > 1 ? `<button class="btn line block" style="margin-top:14px" data-a="tdOpen" data-v="">申請下架全部衍生作品</button>` : ''}</div></div>`;
};

VIEWS.edit = () => {
  const e = V.ed; if (!e) return ''; if (e.w.engine === 'ai') return `<div class="lib">${subTop('封面、背景、音樂和介面', 'data-a="editBack"')}<form class="pad stack" data-s="workDress"><h1>${esc(e.w.title)}</h1><div id="dress">${DRESS.edit()}</div><div class="cfoot row efoot"><button class="btn grow" type="submit">儲存</button></div></form></div>`;
  const w = e.w, t = e.story, back = (t.world.find(x => x.label === '世界背景') || {}).text || '', area = (k, l, v, max, d) => `<div><label class="f" for="wk-${k}">${l}</label><textarea class="inp" id="wk-${k}" name="${k}" maxlength="${max}">${esc(v)}</textarea>${d ? `<p class="note">${d}</p>` : ''}</div>`;
  return `<div class="lib">${subTop('編輯劇本', 'data-a="editBack"', `<span class="badge dark">${STATUS[w.publication_status]}</span>`)}<form class="pad stack" data-s="work">
    <div class="row between">${workOrigin(w)}</div>
    <div><label class="f" for="wk-t">標題</label><input class="inp" id="wk-t" name="title" maxlength="40" value="${esc(w.title)}"></div>
    <div><label class="f" for="wk-d">簡介</label><textarea class="inp" id="wk-d" name="desc" maxlength="200">${esc(w.desc)}</textarea></div>
    <div><p class="f">主題、標籤與人數</p><p>${esc([...new Set(TH.all(w))].join('・'))}・${esc(w.mode)}</p></div>
    <div id="dress">${DRESS.edit()}</div>
    ${w.mode === '雙人' ? `<div><label class="f" for="wk-s">每輪思考時間</label><select class="inp" id="wk-s" name="think">${[30, 60, 90, 120, 180, 300].map(n => `<option value="${n}" ${n === (w.think_seconds || 60) ? 'selected' : ''}>${PC.secText(n)}${n === 60 ? '（預設）' : ''}</option>`).join('')}</select><p class="note">兩位玩家每次選擇前可以思考的時間。玩家每輪可以各延長一次 60 秒，時間到還沒送出就由 AI 選最保守的行動。</p></div>` : ''}
    ${w.mode === '雙人' ? `<div><label class="f" for="wk-k">每輪由誰選擇</label><select class="inp" id="wk-k" name="decide">${[['both', '雙方都要選擇'], ['A', '只由第一位玩家選擇'], ['B', '只由第二位玩家選擇']].map(([k, l]) => `<option value="${k}" ${k === (t.decision === 'one' ? t.decider : 'both') ? 'selected' : ''}>${l}</option>`).join('')}</select><p class="note">兩人在同一個世界，各自面對自己的處境與選項，兩邊的選擇都會影響故事。</p></div>` : ''}
    <h2 class="etitle">故事設定</h2><p class="note">劇情由 AI 依玩家的選擇逐輪寫出，每輪三個選項加一個自訂行動。修改會從下一個新的故事開始套用。</p>
    ${area('bg', '世界背景', back, 800)}${area('opening', '故事起點', t.opening, 500)}${area('goal', '核心目標', t.goal, 200)}
    <div class="cfoot row efoot"><button class="btn grow" type="submit">${w.publication_status === 'draft' ? '儲存草稿' : '儲存'}</button><button class="btn glass" type="submit" name="then" value="play">試玩</button><button class="btn glass" type="submit" name="then" value="publish">授權與發布</button></div></form></div>`;
};
/* ---------- 結算頁 ---------- */
TIPS.summary = ['結算', '保存的故事在「我的故事」，可以重讀、下載和分享，也會出現在「共同回憶」。', `和同一位同伴一起玩完 ${window.MeerorEngine.mates.GAMES} 場，就能看對方的個人卡片。同伴中途離開，或最後由一個人走完的，不算一起玩完。`, '遊玩紀錄預設不公開。', '給同伴的評分會計入玩家評分，對方只看得到平均，不會知道是誰評的。', '直接離開不會被當成不喜歡。也可以在設定關閉依劇本行為的個人化推薦。'];
const agree = p => !p.apart && p.others.length > 0 && p.me >= 0 && p.me != null && p.others.every(o => o.idx === p.me);   // 自訂行動（-1）各寫各的，不算一致
VIEWS.summary = () => {
  const R = V.sum; if (!R) return '';
  const duo = R.picks.some(p => p.others.length);
  return `<div class="lib sumpage">${R.bg ? `<div class="sumbg" aria-hidden="true">${img(R.bg, '')}</div>` : ''}<div class="rtop" style="padding:10px 8px 0"><button class="ibtn" data-a="go" data-v="scripts" aria-label="返回劇本庫">${ic('back')}</button><b class="grow">${esc(R.script.title)}・結算</b>${qm('summary')}</div>
  <div class="sum"><span class="badge dark">${R.by === 'away' ? '同伴沒有回來' : R.by === 'fallen' ? '角色死亡' : R.self ? R.mate && !R.alone ? '雙方同意結束' : '由你結束' : '結局'}</span><h1 style="margin-top:8px">${esc(R.end)}</h1>
   ${duo ? `<p style="margin-top:10px;color:#c3cbe0">這次一起走過 <b style="color:#fff">${R.picks.length}</b> 輪，兩邊的選擇都留在故事裡。</p>` : ''}
   ${STORIES.keepBox(R.sid)}
   ${R.mate ? `<div class="rcard"><div id="frow">${FRIENDS.row(R)}</div><div id="mrate">${mateForm()}</div><div id="frmore">${FRIENDS.more(R)}</div></div>` : ''}
   ${R.can ? `<div class="rcard" id="rate">${rateForm()}</div>` : ''}
   <div class="sumfold">${R.picks.length ? `<details class="enode"><summary>${duo ? '你們的選擇' : '這次的選擇'}<small>${R.picks.length} 輪</small>${ic('down')}</summary>
   ${R.picks.map((p, i) => `<div style="margin-top:12px"><p class="small" style="color:#9ba4ba">第 ${i + 1} 輪</p><div class="cmp">
      <div class="${agree(p) ? 'same' : ''}"><span class="small" style="color:var(--ac)">${p.before ? '故事紀錄' : p.twin ? '你的 Twin 代選' : p.auto ? 'AI 替你選擇' : '你'}</span><br>${p.down ? '角色已經死亡' : p.me == null ? p.mine ? esc(p.mine) : /^這部劇本由/.test(p.rule) ? '這一輪由同伴選擇' : '這一輪沒有選擇' : esc(p.mine || p.texts[p.me])}</div>
      ${p.others.slice(0, 1).map(o => `<div class="${agree(p) ? 'same' : ''}"><span class="small" style="color:var(--ac)">${esc(o.name)}${o.auto ? '（AI 代選）' : ''}</span><br>${esc(o.t || p.texts[o.idx] || '這一輪沒有選擇')}</div>`).join('') || `<div><span class="small mute">${p.before ? '接替前，由原玩家決定' : '單人遊玩'}</span></div>`}</div>
      ${p.rule ? `<p class="note" style="margin-top:4px">${esc(p.rule)}</p>` : ''}</div>`).join('')}</details>` : ''}
   ${(R.story.questions || []).length ? `<details class="enode"><summary>可以聊聊的問題${ic('down')}</summary><ul class="talkq">${R.story.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}</div>
   <div class="row pair" style="margin-top:22px"><button class="btn glass grow" data-a="toLib">再玩一本</button>${HINTS.storyBtn(R.script.title, R.self ? '' : R.end, 'glass grow')}</div></div></div>`;
};

/* ---------- 評價（規格書 28） ---------- */
const ASPECT = [['worldbuilding', '世界觀'], ['character', '角色'], ['story', '劇情'], ['interaction', '互動']];
const startRate = (id, mine) => { V.rate = { id, had: !!mine, done: false, o: mine ? mine.overall_rating : 0, a: mine ? { ...mine.ratings } : {}, t: mine ? mine.comment_text : '' }; };
const starRow = (k, name, v) => `<div class="stars ${k === 'overall' ? 'big' : ''}" role="radiogroup" aria-label="${name}">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${v === n}" aria-label="${n} 顆星" class="${n <= v ? 'on' : ''}" data-a="star" data-v="${k}|${n}">${ic(n <= v ? 'starf' : 'star')}</button>`).join('')}</div>`;
/* 結算頁點星星就送出，想補充細項或留言再展開 */
const quickForm = r => `<form data-s="review"><b class="rh">這部劇本好玩嗎？</b>${starRow('overall', '整體評分', r.o)}${r.o ? `<p class="note" role="status">${r.had ? '已送出' : '送出中'}</p><details class="ratemore" ${r.more ? 'open' : ''}><summary>補充細項或留言${ic('down')}</summary><div class="asp">${ASPECT.map(([k, n]) => `<div><span>${n}</span>${starRow(k, n, r.a[k] || 0)}</div>`).join('')}</div>
    <label class="sr" for="rv-t">想說的話</label><textarea class="inp" id="rv-t" data-i="rateText" maxlength="500" placeholder="評論會公開，請避免透露結局">${esc(r.t)}</textarea><button class="btn block" type="submit" style="margin-top:12px">送出補充</button></details>` : ''}</form>`;
const rateForm = () => { const r = V.rate; return r.quick && !r.done ? quickForm(r) : r.done ? `<div class="row between"><span><b>謝謝你的評價</b><br><span class="small mute">隨時可以回來修改</span></span><button class="btn sm glass" data-a="rateAgain">修改</button></div>`
  : `<form data-s="review"><b class="rh">${r.had ? '修改你的評價' : '這次體驗如何？'}</b>${starRow('overall', '整體評分', r.o)}
    ${r.o ? `<div class="asp">${ASPECT.map(([k, n]) => `<div><span>${n}</span>${starRow(k, n, r.a[k] || 0)}</div>`).join('')}</div>
    <label class="f" for="rv-t">想說的話（選填）</label><textarea class="inp" id="rv-t" data-i="rateText" maxlength="500" placeholder="評論會公開，請避免透露結局">${esc(r.t)}</textarea>
    <button class="btn block" type="submit" style="margin-top:12px">${r.had ? '更新評價' : '送出評價'}</button>` : '<p class="note">點星星評分，也可以直接略過。</p>'}</form>`; };
/* 給同伴的評分，和劇本評價分開 */
const mateForm = () => { const R = V.sum, m = R.mate; return `<b class="rh">一起玩得如何？</b><div class="stars big" role="radiogroup" aria-label="給${esc(m.name)}的評分">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${m.stars === n}" aria-label="${n} 顆星" class="${n <= m.stars ? 'on' : ''}" data-a="mateStar" data-v="${n}">${ic(n <= m.stars ? 'starf' : 'star')}</button>`).join('')}</div><p class="note" role="status">${m.stars ? '已送出' : '對方只看得到平均'}</p>`; };
const paintRate = () => { const el = $('#rate'); if (el) el.innerHTML = rateForm(); };
const dayOf = t => DAY.dayOf(t).replace(/-/g, '/');
VIEWS.reviews = () => {
  const d = V.rv; if (!d) return ''; const w = d.script, s = d.summary, n = d.insight;
  const pts = (t, l) => l.length ? `<h3 class="ih">${t}</h3>${l.map(p => `<details class="enode ev"><summary><span>${esc(p.label)}<small>${p.evidence.length} 則提到</small></span>${ic('down')}</summary>${p.evidence.map(e => `<p>「${esc(e.text)}」</p>`).join('')}</details>`).join('')}` : '';
  return `<div class="lib">${subTop('劇本評價', 'data-a="reviewsBack"')}<div class="pad">
    <h1 class="rvt">${esc(w.title)}</h1>
    ${s.count ? `<div class="rsum"><div class="ravg"><b>${s.average.toFixed(1)}</b>${ic('starf')}<span class="small mute">${s.count} 則評價</span></div><div class="rbars">${ASPECT.map(([k, t]) => { const a = s.aspects[k]; return `<div><span>${t}</span><i><em style="width:${(a.average || 0) * 20}%"></em></i><b>${a.average ? a.average.toFixed(1) : '－'}</b></div>`; }).join('')}</div></div>` : '<p class="empty" style="color:var(--dmute)">還沒有評價</p>'}
    ${d.can_review ? `<div class="rcard" id="rate">${rateForm()}</div>` : w.mine ? '' : '<p class="note">體驗過這部劇本並結束故事後，就能留下評價。</p>'}
    ${n ? `<div class="sec" style="margin:26px 0 6px"><h2>評論整理</h2></div>${n.enough ? `<p class="note">依 ${n.sample} 則評論整理，點開可以看依據。${API.isMock ? '原型用關鍵字分類，還沒有接上 AI。' : ''}</p>${pts('玩家喜歡的', n.positives)}${pts('可以改善的', n.issues)}` : `<p class="note">目前只有 ${n.sample} 則評論，累積到 ${n.required} 則才會整理，避免用少數意見下結論。</p>`}` : ''}
    ${d.items.length ? `<div class="sec" style="margin:26px 0 8px"><h2>評論</h2></div><div class="seg rseg" role="group" aria-label="排序">${[['new', '最新'], ['helpful', '最實用']].map(([k, t]) => `<button class="${d.sort === k ? 'on' : ''}" aria-pressed="${d.sort === k}" data-a="reviewSort" data-v="${k}">${t}</button>`).join('')}</div>
    ${d.items.map(r => `<article class="rvi"><div class="row between"><b>${esc(r.user_name)}</b><span class="rt" aria-label="${r.overall_rating} 顆星">${ic('starf')}${r.overall_rating}</span></div>${r.comment_text ? `<p>${esc(r.comment_text)}</p>` : ''}<div class="rvf"><time class="small mute">${dayOf(r.updated_at)}</time><button data-a="reviewHelp" data-v="${esc(r.review_id)}" aria-pressed="${r.marked}" class="${r.marked ? 'on' : ''}">實用 ${r.helpful}</button><button data-a="reviewReport" data-v="${esc(r.review_id)}" ${r.reported ? 'disabled' : ''}>${r.reported ? '已檢舉' : '檢舉'}</button></div></article>`).join('')}` : ''}</div></div>`;
};

/* ---------- 聊天 ---------- */
const GROUPS = !!(window.MEEROR_CONFIG || {}).GROUP_CHAT;   // 關閉時不顯示分頁，只剩個人聊天室
const CTABS = [['all', '全部'], ['human', '個人'], ['group', '群組']];
/* Twin 的狀態：文字為主，光環為輔。靜止時光環不動，只有真的在想的時候才轉 */
const twinState = busy => S.twin && S.twin.revoked ? 'off' : S.twin && S.twin.paused ? 'off' : busy ? 'think' : 'idle';
/* 自己的 Twin 可以改名，只有本人看得到；清空就回到預設名稱。AI 標籤一律保留 */
const TWIN_NAME = '我的 Twin', twinName = () => S.twin && S.twin.name || TWIN_NAME;
const TWIN_T = { idle: '在線', think: '正在想怎麼回你', off: '已暫停' };
const twinAv = (size, st, hue) => `<span class="tav ${st}" style="width:${size}px;height:${size}px"><svg class="tr" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.6"/></svg>${av('', hue || 260, size - 8, 'ai')}</span>`;
const avKind = c => isTwin(c) ? 'ai' : c.type === 'group' ? 'group' : '';
const isTwin = c => c.type === 'twin-self', isDuo = c => c.type === 'human';
/* 個人聊天室：名稱、標籤、頭像與狀態依雙方即時狀態顯示，聊天室和列表共用。
   Twin 代聊的一方顯示「某某的 Twin」，本人回覆就只顯示名字；雙方都是本人時，標題就是對方的名字 */
const myTwin = () => S.twin && S.twin.name || '你的 Twin';
const twinStopped = () => !!(S.twin && (S.twin.paused || S.twin.revoked));
const duoOn = c => c.mode === 'watch' || c.mode === 'assist';
/* 送花後還沒配對的聊天室：雙方都由本人傳，沒有 Twin 模式。gave 是我送的，left 是我還能傳幾則 */
const gave = c => !!c.flower && c.flower.by === 'me', giftLeft = c => gave(c) ? RANGE.flowerLeft(c.flower) : 0, giftFull = c => gave(c) && !giftLeft(c);
const duoMode = c => c.flower ? 'takeover' : twinStopped() && duoOn(c) ? 'paused' : c.mode || 'takeover';
const mateTwin = (c, msgs) => { const m = msgs && msgs.filter(x => x.who ? x.who === 'theirs' || x.who === 'partner-human' : !x.me).pop(); return m ? m.who === 'theirs' : !!c.partnerTwin; };
const duoState = (c, msgs) => { if (c.gone) return ['', '已註銷', '不能再傳訊息']; if (c.flower) return gave(c) ? ['fl', '已送花', '等待對方回應'] : ['fl', '送花給你', '回應就會配對成功']; const m = duoMode(c), t = mateTwin(c, msgs); return m === 'watch' ? ['ai', 'AI Twin', t ? '雙方 Twin 正在聊' : '由你的 Twin 回覆'] : m === 'assist' ? ['ai', 'AI 協作', '你和 Twin 一起回覆'] : m === 'paused' ? ['', '已暫停', 'Twin 已暫停'] : t ? ['ai', 'AI Twin', '對方由 Twin 回覆'] : ['ok', '真人', '真人對話']; };
const chatTitle = (c, msgs) => {
  if (c.gone) return esc(c.name);
  if (!isDuo(c)) return esc(isTwin(c) ? twinName() : c.name);
  const m = duoMode(c), t = mateTwin(c, msgs), own = { assist: '你＋' + (S.twin && S.twin.name || 'Twin'), takeover: '你' }[m] || myTwin();
  return m === 'takeover' && !t ? esc(c.name) : `<span class="ptt"><span>${esc(own)}</span><i>× ${esc(c.name)}${t ? '的 Twin' : ''}</i></span>`;
};
/* 頭像固定是對方，右下角的小圖示表示現在有沒有 Twin 在對話裡 */
const chatAv = (c, size, msgs) => c.gone ? av('', 0, size, 'gone') : isDuo(c) ? `<span class="pav ${duoMode(c)}">${av('', c.hue, size)}${duoMode(c) !== 'takeover' || mateTwin(c, msgs) ? av('', 260, Math.round(size * .44), 'ai') : ''}</span>` : av(c.name, c.hue, size, avKind(c));
/* Twin 代聊總設定，由各聊天室推算：on 全開、off 全關、mix 自訂。還沒有聊天室時看上一次的選擇 */
const duoRooms = () => S.chats.filter(c => isDuo(c) && !c.flower);
const twinAllState = () => { const l = duoRooms(), n = l.filter(duoOn).length; return !l.length ? S.twin.autoChat === false ? 'off' : 'on' : n === l.length ? 'on' : n ? 'mix' : 'off'; };
const TALL = [['on', '全開'], ['off', '全關'], ['mix', '自訂']], tallName = () => TALL.find(x => x[0] === twinAllState())[1];
const tallNote = () => { const l = duoRooms(), n = l.filter(duoOn).length; return twinStopped() ? 'Twin 已暫停，恢復後才會代聊' : l.length ? `${l.length} 間個人聊天室，${n} 間由 Twin 代聊` : '新配對會照這個設定'; };
function chatBadge(c, msgs) {
  if (isDuo(c)) { const x = duoState(c, msgs); return `<span class="badge ${x[0]}">${x[1]}</span>`; }
  if (isTwin(c)) return '<span class="badge ai">AI Twin</span>';
  return `<span class="badge">群組・${c.members} 人</span>`;
}
VIEWS.chat = () => {
  const me = S.chats.find(c => c.type === 'twin-self'), others = S.chats.filter(c => c.type !== 'twin-self');
  const tab = GROUPS ? V.ctab : 'all', l = others.filter(c => tab === 'all' || c.type === tab);
  return `<div class="top"><h1 class="blogo" aria-label="聊天">${barLogo(false)}</h1>${/* 代聊總設定：放不下時先收起星星圖示，不換行也不擠 logo */ tab !== 'group' ? `<button class="tallbtn" data-a="twinAllOpen" aria-haspopup="dialog" aria-label="Twin 代聊設定，目前${tallName()}"><span>${ic('twin')}<em>代聊<b>${tallName()}</b></em></span></button>` : ''}${bellBtn('soft')}<button class="ibtn soft" data-a="sheet" data-v="chatMenu" aria-label="更多聊天選項">${ic('more')}</button></div>
   ${me ? /* 自己的 Twin：獨立卡片、固定在分類之上，不和其他聊天對象混排，也沒有取消置頂 */ `<div class="mytwin">${twinAv(62, twinState(), me.hue)}<span class="grow"><span class="l1"><b>${esc(twinName())}</b><span class="badge ai">AI Twin</span></span><span class="mp">${esc(me.preview)}</span></span>${me.unread ? `<span class="dot" aria-label="${me.unread} 則未讀">${me.unread}</span>` : ''}<button class="opn" data-a="openChat" data-v="${me.id}" aria-label="和${esc(twinName())}聊天"></button><button class="qm" data-a="sheet" data-v="twinHelp" aria-label="Twin 是什麼" aria-haspopup="dialog"><i>?</i></button></div>` : ''}
   ${GROUPS ? `<div style="padding:6px 18px 8px"><div class="tabs" role="tablist">${CTABS.map(([k, t]) => `<button role="tab" aria-selected="${V.ctab === k}" class="${V.ctab === k ? 'on' : ''}" data-a="ctab" data-v="${k}">${t}</button>`).join('')}</div></div>` : ''}
   ${l.map(c => `<button class="citem" data-a="openChat" data-v="${c.id}">${chatAv(c, 56)}<span class="grow"><span class="l1"><b>${chatTitle(c)}</b><time>${esc(c.time)}</time></span><span class="l2"><span class="grow">${c.type === 'group' ? `<small>成員：${c.members} 人</small>` : ''}${isDuo(c) ? `<span class="pst">${chatBadge(c)}<span>${esc(c.preview)}</span></span>` : `<p>${esc(c.preview)}</p>`}${STORIES.rowNote(c)}</span>${c.unread ? `<span class="dot" aria-label="${c.unread} 則未讀">${c.unread}</span>` : ''}</span></span></button>`).join('') || '<p class="empty">' + (GROUPS ? '這個分類還沒有對話' : '還沒有對話，配對成功後會出現在這裡') + '</p>'}
   ${mockLine()}`;
};
/* 內建貼圖：影 Mist（檔名 yao）、映 Rose（檔名 liri） 各 16 張，檔案在 assets/stickers */
const STICKERS = { yao: ['影 Mist', ['嗨！', '哈哈～', 'OK！', '太棒了！', '嗯…', '？', '！？', '送你愛心', '累了…', '睡覺', '放鬆～', '休息一下～', '加油！', '來探索吧！', '一起玩劇本？', '晚安～']], liri: ['映 Rose', ['哈囉～', '謝謝！', 'OK！', '太棒了！', '嗯…', '！？', '好害羞…', '哈哈！', '累…', '用筆電', '休息一下～', '加油！', '想你～', '一起玩劇本？', '晚安～', '遇見你真好']] };
const stickerName = id => { const m = /^(yao|liri)(\d\d)$/.exec(id || ''), n = m && STICKERS[m[1]][1][m[2] - 1]; return n ? STICKERS[m[1]][0] + '：' + n : ''; };
const stickerImg = (id, size) => stickerName(id) ? `<img class="stk" src="assets/stickers/${id}.webp" width="${size}" height="${Math.round(size * 248 / 344)}" alt="${stickerName(id)}">` : '<span class="small mute">無法顯示的貼圖</span>';
const stickerTray = () => { const k = V.chat.tray; return `<div class="stk-tray"><div class="stk-who" role="tablist" aria-label="貼圖角色">${Object.entries(STICKERS).map(([id, [n]]) => `<button role="tab" aria-selected="${k === id}" class="who-${id}${k === id ? ' on' : ''}" data-a="tray" data-v="${id}">${n}</button>`).join('')}</div>
  <div class="stk-grid">${STICKERS[k][1].map((n, i) => { const id = k + String(i + 1).padStart(2, '0'); return `<button data-a="sendSticker" data-v="${id}" aria-label="傳送貼圖 ${n}">${stickerImg(id, 84)}</button>`; }).join('')}</div></div>`; };
/* 會被傳出去的內容（故事卡片、劇本邀請、分享連結打開的畫面）結尾的小品牌標示。app 內的一般頁面不放 */
const brandMark = () => `<div class="bmark">${hLogo(true)}</div>`;
/* 故事：玩過的劇本紀錄。只包含自己的結局與選擇，不帶出同伴 */
const storyCard = m => { const s = scriptById(m.script), st = m.story; return `<div class="im">${img(coverUrl(s), '')}</div><div class="in"><span class="small" style="color:#a9c4ff">${m.me ? '我' : esc(m.from || '對方')}的故事</span><br><b>${esc(s.title || st.title)}</b>${st.summary ? `<p class="small clip2" style="color:#c3cbe0">${esc(st.summary)}</p>` : ''}<p class="small" style="color:#c3cbe0">${st.end ? '結局：' + esc(st.end) : '在途中結束了故事'}</p>${(st.picks || []).length ? `<ol class="spk">${st.picks.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${st.read ? `<button class="btn sm block" style="margin-top:10px" data-a="srShared" data-v="${esc(st.read)}">閱讀故事</button>` : ''}${s.id ? `<button class="btn sm ${st.read ? 'glass ' : ''}block" style="margin-top:10px" data-a="openScript" data-v="${esc(s.id)}">看這部劇本</button>` : ''}${brandMark()}</div>`; };
/* 貼圖、圖片、故事共用的訊息外框 */
const richMsg = m => {
  const from = !m.me && m.from ? `<span class="from">${esc(m.from)}</span>` : '', foot = `<small>${esc(m.time)}</small>`;
  if (m.kind === 'story') return `<div class="inv ${m.me ? 'me' : ''}">${storyCard(m)}</div>`;
  const body = m.kind === 'sticker' ? stickerImg(m.sticker, 168) : m.url ? `<button class="cimg" data-a="viewPic" data-v="${esc(m.url)}" aria-label="放大圖片" style="aspect-ratio:${+m.w || 4}/${+m.h || 3}"><img src="${esc(m.url)}" alt="${m.me ? '你傳的圖片' : '對方傳的圖片'}"></button>` : '<span class="nopic">圖片無法顯示</span>';
  return `<div class="rich ${m.me ? 'me' : ''}">${from}${body}${foot}</div>`;
};
const quickReplies = l => { const m = l[l.length - 1]; return m && !m.me && m.quick ? `<div class="chips qr" role="group" aria-label="快速回覆">${m.quick.map(t => `<button class="chip" data-a="quickSend" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''; };
/* 個人聊天室只有真人接管時，才能以本人身分傳貼圖、圖片與故事 */
const canRich = c => !c.closing_at && !gave(c) && (!isDuo(c) || duoMode(c) === 'takeover');
/* 和自己的 Twin 只能傳文字與圖片，沒有劇本、故事和貼圖 */
const canSticker = c => c.type !== 'twin-self' && (canRich(c) || gave(c) && !c.closing_at && !giftFull(c));
/* 等待回應時，取代 Twin 模式列 */
const giftBar = c => { const n = giftLeft(c), t = gave(c) ? [`你送了花給${esc(c.name)}`, n === RANGE.FLOWER_MAX ? `對方回應前，你可以先傳 ${n} 則訊息` : n ? `對方回應前，還可以再傳 ${n} 則` : `已經傳了 ${RANGE.FLOWER_MAX} 則，對方回應後才能繼續聊天`] : [`${esc(c.name)}送花給你`, '回覆訊息就會配對成功']; return `<div class="giftbar"><i>${ic('flower')}</i><span class="grow" role="status"><b>${t[0]}</b><small>${t[1]}</small></span>${gave(c) ? '' : `<button class="btn sm ghost" data-a="giftPass" data-v="${esc(c.userId)}" aria-label="略過${esc(c.name)}">略過</button>`}</div>`; };
const pairHead = (c, msgs) => `<b class="pt">${chatTitle(c, msgs)}</b><span class="small mute pst">${chatBadge(c, msgs)}<span>${duoState(c, msgs)[2]}</span></span>`;
/* 本人接手、但還沒說過話時，用對方公開的破冰話題當開場建議 */
const iceBar = (C, md) => md === 'takeover' && (C.topics || []).length && !C.msgs.some(m => m.who === 'me' || !m.who && m.me) ? `<div class="ice"><small>${esc(C.meta.name)}喜歡聊</small><div class="chips">${C.topics.map(t => `<button class="chip" data-a="ice" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>` : '';
VIEWS.chatroom = () => {
  const C = V.chat; if (!C) return '';
  const c = C.meta, pair = isDuo(c), md = pair ? duoMode(c) : '', self = c.type === 'twin-self';
  const ph = c.closing_at ? c.gone ? '對方已註銷，不能再傳訊息' : '有人退出，不能再傳訊息' : giftFull(c) ? '等對方回應後才能繼續' : pair ? { assist: '只有 Twin 看得到', takeover: '以本人發言' }[md] : self ? '告訴你的 Twin 一些事' : '輸入訊息';
  const mineLast = C.msgs.filter(m => m.me || m.who === 'me' || m.who === 'note').pop();
  const foot = m => m.st === 'fail' ? `<button class="retry" data-a="resend" data-v="${C.msgs.indexOf(m)}">沒有送出，點這裡重試</button>` : `<small>${m.st === 'sending' ? '<i class="sdg">傳送中</i>' : esc(m.time) + (m === mineLast && m.st === 'sent' ? '・已送出' : '')}</small>`;
  const canType = c.closing_at || giftFull(c) ? false : !pair || md === 'assist' || md === 'takeover', mixed = pair && C.msgs.some(m => m.who === 'mine' || m.who === 'theirs');
  const keepOf = (m, i) => { const k = REC.keepBtn(m, i); return k ? `<div class="keepr">${k}</div>` : ''; };
  const bub = m => {
    if (m.kind === 'invite') return PC.inviteCard(m); if (m.kind === 'series') return SERIES.chatCard(m);
    if (m.kind === 'sticker' || m.kind === 'image' || m.kind === 'story') return richMsg(m);
    if (pair) {
      if (m.who === 'system') return `<div class="bub sys">${esc(m.t)}</div>`;
      if (m.who === 'note') return `<div class="bub note"><span class="from" style="color:#7a5200">你給 Twin 的補充（對方看不到）</span>${esc(m.t)}${foot(m)}</div>`;
      if (m.who === 'me' || !m.who && m.me) return `<div class="bub me">${mixed ? '<span class="from" style="color:#dfe9ff">你</span>' : ''}${esc(m.t)}${foot(m)}</div>`;
      if (m.who === 'partner-human' || !m.who && !m.me) return `<div class="bub">${mixed ? `<span class="from">${esc(c.name)}</span>` : ''}${esc(m.t)}<small>${esc(m.time)}</small></div>`;
      const mine = m.who === 'mine';
      return `<div class="bub twin" style="${mine ? 'align-self:flex-end' : ''}"><span class="from" style="color:#6b46d6">${mine ? esc(myTwin()) : esc(c.name) + '的 Twin'} <span class="badge ai" style="font-size:10px">AI</span></span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
    }
    if (self && !m.me) return `<div class="bub twin"><span class="from" style="color:#6b46d6">${esc(twinName())} <span class="badge ai" style="font-size:10px">AI</span></span>${esc(m.t)}<small>${esc(m.time)}</small></div>`;
    return `<div class="bub ${m.me ? 'me' : ''}">${m.from && !m.me ? `<span class="from">${esc(m.from)}</span>` : ''}${esc(m.t)}${foot(m)}</div>`;
  };
  return `<div class="croom ${self ? 'selfroom' : ''}"><div class="chead"><button class="ibtn" data-a="go" data-v="chat" aria-label="返回聊天列表">${ic('back')}</button>${self ? twinAv(46, twinState(C.typing), c.hue) : pair && c.userId ? `<button class="pav-b" data-a="userOpen" data-v="${esc(c.userId)}" aria-label="${c.lock ? esc(FRIENDS.say(c.name, c.lock)) : `查看${esc(c.name)}的個人卡片`}">${chatAv(c, 40, C.msgs)}</button>` : chatAv(c, 40, C.msgs)}
    <div class="grow">${self ? `<button class="tname" data-a="sheet" data-v="twinName" aria-label="修改 Twin 的名字，目前是${esc(twinName())}"><b>${esc(twinName())}</b>${chatBadge(c)}${ic('edit')}</button>` : pair ? pairHead(c, C.msgs) : `<b>${esc(c.name)} ${chatBadge(c)}</b>`}${pair ? '' : `<span class="small mute">${self ? TWIN_T[twinState(C.typing)] : c.members + ' 位成員'}</span>`}</div>
    ${c.type === 'human' ? `<button class="ibtn" data-a="userSafety" aria-label="更多：個人卡片、聊天紀錄、檢舉與封鎖">${ic('more')}</button>` : ''}
    ${self ? '<button class="qm" data-a="sheet" data-v="twinHelp" aria-label="Twin 是什麼" aria-haspopup="dialog"><i>?</i></button>' : pair ? '' : `<button class="ibtn" data-a="sheet" data-v="shareScript" aria-label="分享劇本">${ic('clap')}</button>`}</div>
   ${pair ? STORIES.closing(C) + (c.flower && !c.closing_at ? giftBar(c) : '') + BAR.row(c, STORIES.chip(C)) : ''}${pair && !c.closing_at && !c.flower && duoOn({ mode: md }) && !S.twin.told ? `<div class="told" role="note"><p><b>先由你的 Twin 代聊</b>它會標示自己是 AI，也不會替你做承諾。想自己回覆，按上面的「我來回」就好。</p><button class="btn sm" data-a="twinTold">知道了</button></div>` : ''}
   <div class="msgs">${C.msgs.map((m, i) => bub(m) + (self ? keepOf(m, i) : '')).join('')}${C.typing ? `<span class="typing ${self ? 'tw-in' : ''}" role="status" aria-label="${self ? '你的 Twin 正在思考' : '對方正在輸入'}">${self ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>思考中' : '<i></i><i></i><i></i>'}</span>` : ''}${self && !C.typing ? quickReplies(C.msgs) : ''}</div>
   ${c.closing_at ? '' : iceBar(C, md)}<form class="composer" data-s="send">${self ? `<label class="ibtn cpic">${ic('photo')}<input type="file" accept="image/*" data-c="chatPic" aria-label="傳送圖片"></label>` : `<button type="button" class="ibtn" data-a="sheet" data-v="attach" ${c.closing_at || gave(c) ? 'disabled' : ''} aria-label="傳送劇本、故事或圖片">${ic('plus')}</button>`}${pair && BAR.locked(c) ? BAR.lockBtn() : `<input class="inp grow" id="msg-in" name="t" autocomplete="off" placeholder="${ph}" ${canType ? '' : 'disabled'} aria-label="訊息">`}${canSticker(c) ? `<button type="button" class="ibtn ${C.tray ? 'on' : ''}" data-a="trayToggle" aria-expanded="${!!C.tray}" aria-label="貼圖">${ic('smile')}</button>` : ''}<button class="ibtn" type="submit" style="color:var(--blue)" aria-label="送出" ${canType ? '' : 'disabled'}>${ic('send')}</button></form>${C.tray && canSticker(c) ? stickerTray() : ''}${self && C.first ? '<button class="obskip tofirst" data-a="go" data-v="home">稍後再聊，先逛首頁</button>' : ''}</div>`;
};

/* =====================================================================
 * 底部抽屜
 * ===================================================================== */
function renderSheet() {
  const el = $('#sheet'), s = V.sheet; if (MUSIC.probing() && (!s || s.k !== 'drMusic')) MUSIC.preview(null);   // 離開選音樂的畫面就停止試聽
  if (!s) { if (!el.innerHTML || el.classList.contains('out')) return; el.dataset.k = ''; const d = sheetDrag; sheetDrag = 0; M.sheetOut(el, d, () => { if (V.sheet) return; el.className = ''; el.innerHTML = ''; }); return; }
  const play = s.k === 'script' || /^ser[A-Z]/.test(s.k), dk = (isDark() || play) && s.k !== 'import';   // 劇本與劇集的面板一律用劇本區的深色
  const body = (SHEETS[s.k] || (() => ''))(s);
  const p = el.querySelector('.panel'), tale = dk && (TALE[V.route] || play) ? ' tale' : '';
  if (p && el.dataset.k === s.k) { if (p.dataset.h !== body) { const st = p.scrollTop, was = M.capture(p); p.innerHTML = '<div class="grab"></div>' + body; p.dataset.h = body; p.className = 'panel ' + (dk ? 'dk' : '') + tale; p.scrollTop = st; M.slide(p, was); } return; }
  const swap = !!p && !el.classList.contains('out');
  el.className = 'open'; el.dataset.k = s.k;
  el.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="panel ${dk ? 'dk' : ''}${tale}" role="dialog" aria-modal="true"><div class="grab"></div>${body}</div>`;
  el.querySelector('.panel').dataset.h = body; if (!swap) M.sheetIn(el);
  if (s.k === 'mutual') { H.play('match'); setTimeout(() => FEEL.burst($('#sheet .duo .star'), '#cfe0ff', 18), 760); }
}
let sheetDrag = 0; M.onDragClose = d => { sheetDrag = d; A.closeSheet(); };
const setRow = (i, t, a, v, d, cls) => `<button class="setrow ${cls || ''}" data-a="${a}"${v ? ` data-v="${v}"` : ''}><i>${ic(i)}</i><span class="grow"><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span>${ic('chev')}</button>`;
const setGroup = (t, rows) => `<section class="setgrp">${t ? `<h4>${t}</h4>` : ''}<div>${rows}</div></section>`;
/* 雙人劇本的兩條路都只點一下：在線上找人，或開好房間直接看到邀請名單 */
const duoBtns = (sc, k) => `<div class="row pair"><button class="btn grow ${k}" data-a="pmNow" data-v="${sc.id}">${ic('bolt')}即時配對</button><button class="btn grow glass" data-a="roomNew" data-v="${sc.id}">${ic('send')}邀請朋友</button></div>`;
const SHEETS = {
  shortcuts: () => {
    const on = myShortcuts(), off = Object.keys(SHORTCUTS).filter(k => !on.includes(k)), full = on.length >= SC_MAX;
    const row = (k, body) => { const [, t, d, c] = SHORTCUTS[k]; return `<li data-k="${k}"><button class="qgo" data-a="scEnter" data-v="${k}" aria-label="進入${t}"><i class="q-${c}">${scIcon(k)}</i><span class="grow"><b>${t}</b><span class="mute small">${d}</span></span></button>${body}</li>`; };
    const b = (a, k, i, l, dis) => `<button class="qb" data-a="${a}" data-v="${k}" aria-label="${l}${SHORTCUTS[k.split('|')[0]][1]}" ${dis ? 'disabled' : ''}>${ic(i)}</button>`;
    return `<div class="row between"><h3>自訂入口</h3><button class="qreset" data-a="scReset">恢復預設</button></div><p class="small mute">選擇 1 到 ${SC_MAX} 個入口，拖曳右側把手或用箭頭調整順序，變更會立即儲存。點左側的圖示或名稱可以直接進入。</p>
      <h4 class="qh">顯示在首頁（${on.length}）</h4><ul class="qlist" id="sc-on">${on.map((k, n) => row(k, b('scMove', k + '|-1', 'up', '上移', !n) + b('scMove', k + '|1', 'down', '下移', n === on.length - 1) + b('scDel', k, 'minus', '移除', on.length === 1) + `<span class="qgrip" data-drag aria-hidden="true">${ic('grip')}</span>`)).join('')}</ul>
      ${off.length ? `<h4 class="qh">可以加入</h4>${full ? `<p class="note">已經有 ${SC_MAX} 個，先移除一個才能再加入。</p>` : ''}${SC_GROUP.map(([c, n]) => { const l = off.filter(k => SHORTCUTS[k][3] === c); return l.length ? `<h5 class="qg">${n}</h5><ul class="qlist">${l.map(k => row(k, b('scAdd', k, 'plus', '加入', full))).join('')}</ul>` : ''; }).join('')}` : ''}
      <button class="btn block" style="margin-top:16px" data-a="closeSheet">完成</button>`;
  },
  oauth: s => `<h3>${s.p === 'apple' ? 'Apple' : 'Google'} 登入還沒開放</h3><p class="small">目前是原型，尚未串接這項服務。可以先用 Email 登入，或以訪客身分逛逛。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="guest">以訪客身分逛逛</button><button class="btn line block" data-a="closeSheet">返回登入</button></div>`,
  forgot: s => s.done ? `<h3>${s.mock ? '原型不會寄出信件' : '請查看信箱'}</h3><p class="small">${s.mock ? '正式版會寄送重設密碼的連結到你的 Email。原型沒有保存密碼，輸入任意 8 個字元以上就能登入。' : '如果這個 Email 已經註冊，你會收到重設密碼的連結。'}</p><button class="btn block" style="margin-top:14px" data-a="closeSheet">返回登入</button>`
    : `<h3>忘記密碼</h3><p class="small">輸入註冊時使用的 Email，取得重設密碼的連結。</p><form data-s="forgot" class="stack" style="margin-top:14px" novalidate><label class="f" for="fp-email">Email</label><input class="inp" id="fp-email" name="email" type="email" autocomplete="email" value="${esc(s.email)}"><p class="note" id="fp-err" role="alert"></p><button class="btn block" type="submit">送出</button></form>`,
  idealLeave: () => `<h3>還沒儲存理想型設定</h3><p class="small">離開後，這次的修改會消失。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="idealLeave" data-v="save">儲存並離開</button><button class="btn danger block" data-a="idealLeave" data-v="drop">不儲存，直接離開</button><button class="btn line block" data-a="closeSheet">繼續編輯</button></div>`,
  idealWand: s => `<h3>Twin 依你的 Persona 找到這些</h3><p class="use">${s.ai ? '' : '目前沒有接上 AI，只用 Persona 已經填好的欄位對應。'}新增的都是加分條件，而且不公開。要改成必要，由你決定。性別、年齡、外型、學歷、職業與年薪不會推測。</p>
    <div class="iwl">${s.items.map(x => `<label class="iwi"><input type="checkbox" data-c="iwPick" data-v="${x.id}" ${s.on[x.id] ? 'checked' : ''}><span class="grow"><b>${esc(x.label)}：${esc(wandVal(x))}</b>${x.had ? `<span class="iwh">會取代你設定的「${esc(isum(idef(x.id), icond(x.id)))}」</span>` : ''}<small>依據 ${esc(x.from)}${x.why ? '。' + esc(x.why) : ''}</small></span></label>`).join('')}</div>
    <div class="stack" style="margin-top:14px"><button class="btn block" data-a="iwApply" ${Object.values(s.on).some(Boolean) ? '' : 'disabled'}>套用勾選的 ${Object.values(s.on).filter(Boolean).length} 項</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  idealReset: () => `<h3>全部重設？</h3><p class="small">所有條件都會清空並改為無偏好。按「儲存設定」後才會生效。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="idealReset">全部重設</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  genre: () => {
    const used = new Set(S.scripts.flatMap(s => s.tags)), chip = (a, t, on) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="${a}" data-v="${esc(t)}">${esc(t)}</button>`;
    const pick = (t, a, l, now, note = '') => `<h4 class="qh" id="f-${a}">${t}${note && `<small>${note}</small>`}</h4><div class="seg" role="radiogroup" aria-labelledby="f-${a}">${l.map(([k, n]) => `<button role="radio" aria-checked="${now === k}" class="${now === k ? 'on' : ''}" data-a="${a}" data-v="${k}">${MODE_IC[k] ? ic(MODE_IC[k]) : ''}${n}</button>`).join('')}</div>`;
    const one = V.fkind, sort = `<h4 class="qh" id="f-fsort">優先顯示<small>${V.fsort ? '再點一次取消' : one === 'series' ? '沒選就先放新公開的' : '沒選就照推薦順序'}</small></h4><div class="seg" role="group" aria-labelledby="f-fsort">${LIB.SORTS.map(([k, n]) => `<button aria-pressed="${V.fsort === k}" class="${V.fsort === k ? 'on' : ''}" data-a="fsort" data-v="${k}">${n}</button>`).join('')}</div>`;
    return `<h3>篩選</h3>${pick('類型', 'fkind', LIB.KINDS, one, { series: '裡面有一部劇本符合就會列出', story: '你玩過的故事，只有你看得到' }[one])}${flat() ? '' : sort}${pick('人數', 'fmode', LMODES, modeNow())}${flat() ? '' : pick('玩過沒', 'fplay', PLAYED, V.played || '', '有玩過包含還沒玩完的')}<h4 class="qh" id="f-theme">主題</h4><div class="chips" role="group" aria-labelledby="f-theme">${TH.NAMES.map(t => chip('ftheme', t, V.theme === t)).join('')}</div><h4 class="qh" id="f-tag">標籤<small>可以選好幾個，要全部符合</small></h4><div class="chips" role="group" aria-labelledby="f-tag">${TH.TAGS.filter(t => used.has(t)).map(t => chip('ftag', t, V.tags.includes(t))).join('')}</div>
      <button class="btn block" style="margin-top:20px" data-a="closeSheet">完成</button>`;
  },
  chatMenu: () => `<h3>聊天</h3><div class="stack"><button class="btn ghost block" data-a="twinSet">${ic('twin')}Twin 設定</button><button class="btn ghost block" data-a="sheet" data-v="newChat">${ic('clap')}分享劇本邀請</button><button class="btn ghost block" data-a="twinLog">${ic('clock')}Twin 互動紀錄</button><button class="btn ghost block" data-a="recChat">${ic('clock')}聊天紀錄</button><button class="btn ghost block" data-a="sheet" data-v="safety">${ic('lock')}封鎖、檢舉與安全</button></div>`,
  notes: () => `<h3>通知</h3>${S.notes.map(n => n.friend ? FRIENDS.note(n) : n.series ? SERIES.note(n) : `<div class="feed">${av('通', 220, 40, n.ai ? 'ai' : 'bell')}<span class="grow">${esc(n.t)}<br><span class="small mute">${esc(n.time)}</span></span></div>`).join('')}<p class="note" style="margin-top:10px">鏡伴不會用倒數或連續登入催促你回覆。</p>`,
  editField: s => {
    const f = field(s.id);
    return `<h3>編輯${esc(f.label)}</h3><form data-s="field" data-v="${f.id}" class="stack">
      ${f.type === 'select' ? `<select class="inp" id="ef-val" name="value">${f.options.map(o => `<option value="${o}" ${o === f.value ? 'selected' : ''}>${o || '未填寫'}</option>`).join('')}</select>` : `<input class="inp" id="ef-val" name="value" value="${esc(f.value)}" placeholder="可以留空"${WHOLE[f.id] ? ' inputmode="numeric" aria-describedby="ef-err"' : ''}>${WHOLE[f.id] ? '<p class="ferr" id="ef-err" role="alert"></p>' : ''}`}
      <div><label class="f">權限</label><div class="seg" role="radiogroup" aria-label="權限">${Object.keys(PRIV).map(k => `<button type="button" class="${(s.priv || f.priv) === k ? 'on' : ''}" data-a="setPriv" data-v="${k}" role="radio" aria-checked="${(s.priv || f.priv) === k}">${PRIV[k].t}</button>`).join('')}</div>${useOf(f.id, '', s.priv || f.priv)}</div>
      ${f.id === 'gender' ? '<p class="note">立體人體的體型與顏色會跟著改變（男藍、女紫，其他為青白），App 主題不會變。</p>' : ''}
      <button class="btn block" type="submit">儲存</button></form>`;
  },
  descPriv: s => { const p = S.persona.descPriv || 'twin'; return `<h3>Persona 描述的權限</h3><div class="seg" role="radiogroup" aria-label="權限">${Object.keys(PRIV).map(k => `<button type="button" class="${p === k ? 'on' : ''}" data-a="descPrivSet" data-v="${k}" role="radio" aria-checked="${p === k}">${PRIV[k].t}</button>`).join('')}</div>${pvNow(p).replace('可用於配對，', '').replace('Twin 也可以', 'Twin 可以')}<p class="note" style="margin-top:10px">描述由 AI 整理，不會放進個人簡介，也不用於配對。</p><button class="btn block" style="margin-top:16px" data-a="closeSheet">完成</button>`; },
  publicView: s => `<h3>Twin 可以對別人說的資料</h3><p class="note">只有你在 Persona 設為公開的欄位。「僅 Twin 可用」和「完全私人」不會出現。別人看到的檔案是你的個人簡介。</p>
      ${s.data ? `<div class="stack" style="margin-top:12px">${s.data.fields.map(f => `<div class="row between" style="border-bottom:1px solid rgba(128,140,170,.25);padding:8px 0"><span class="mute">${esc(f.label)}</span><b>${esc(f.value)}${f.unit ? ' ' + esc(f.unit) : ''}</b></div>`).join('')}
        ${s.data.desc ? `<p style="margin-top:8px">${esc(s.data.desc)}</p>` : '<p class="note">人格描述未公開</p>'}</div>` : '<div class="spinrow"><i class="spin" role="status" aria-label="載入中"></i></div>'}`,
  /* 依用途分組的清單：常用在上，刪除與登出在最下面 */
  settings: () => { const on = S.twin.scriptPersonal !== false;
    return `<h3>設定與資料</h3>
      ${setGroup('我的資料', setRow('edit', '卡片編輯', 'pfOpen', '', '別人看到的照片、介紹與資料') + setRow('lock', '資料與隱私權限', 'privOpen', '', 'Persona 每項資料的用途') + setRow('twin', 'Twin 設定', 'twinSet', '', '授權、風格與不談的話題') + setRow('import', '匯入 Persona', 'sheet', 'import', `從 ${IMPORT.AIS} 帶入`))}
      ${setGroup('我的紀錄', setRow('chat', '聊天紀錄', 'recChat', '', '依對象和日期查看，保留 90 天') + setRow('clock', 'Twin 互動紀錄', 'twinLog', '', '替你回覆、接管與停止的紀錄') + setRow('chip', 'AI 記憶', 'recMem', '', '你同意 Twin 記住的內容') + setRow('clap', '劇本紀錄', 'recPlay', '', '進度、選擇、結局與回憶'))}
      ${setGroup('偏好', `<div class="setrow"><i>${ic('sliders')}</i><span class="grow"><b>依劇本行為個人化推薦</b><small>用收藏、遊玩、評價調整推薦，也用瀏覽、收藏、遊玩推算你喜歡的主題和標籤。瀏覽紀錄別人看不到，關閉時會刪除</small></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="依劇本行為個人化推薦" data-a="scriptPersonal"></button></div><div class="setrow"><i>${ic('bell')}</i><span class="grow"><b>小提示</b><small>偶爾在首頁和 Persona 出現，提醒你可以和 Twin 聊聊或匯入資料</small></span><button class="sw ${HINTS.on() ? 'on' : ''}" role="switch" aria-checked="${HINTS.on()}" aria-label="小提示" data-a="hintsOn"></button></div>` + feelRows() + setRow('star', '修改故事喜好', 'obStart', 'stories'))}
      ${setGroup('說明', setRow('book', '重看導覽頁', 'introReplay', '', '歡迎、Persona 與故事喜好') + setRow('flag', '重看新手引導', 'tourReplay', '', '在實際畫面上認識各項功能'))}
      ${setGroup('隱私與安全', setRow('shield', '封鎖、檢舉與安全', 'sheet', 'safety') + setRow('import', '匯出我的人格資料', 'exportData'))}
      ${setGroup('刪除資料', setRow('chip', '刪除 AI 記憶', 'sheet', 'delMem') + setRow('minus', '刪除我的所有資料', 'sheet', 'delAll', '', 'warn'))}
      <button class="btn line block" style="margin-top:20px" data-a="logout">登出</button>${ACCT.entry()}`; },
  exportData: s => `<h3>匯出人格資料</h3><p class="note">包含個人簡介、Persona、理想型、Twin 設定與紀錄，以及你送出的聊天訊息。可以複製保存。</p><div class="row" style="margin:10px 0"><button class="btn sm ghost" data-a="copyExport">${ic('copy')}複製</button></div><pre class="prompt" style="max-height:280px;overflow:auto;font-size:12px">${esc(s.json || '')}</pre>${s.back ? `<button class="btn line block" style="margin-top:12px" data-a="sheet" data-v="${s.back}">返回</button>` : ''}`,
  safety: () => `<h3>封鎖、檢舉與安全</h3><div class="stack small"><p>在真人聊天室中可封鎖或檢舉對方。封鎖後，對方會從你的推薦與聊天列表中隱藏。</p><button class="btn ghost block" data-a="blockedList">${ic('lock')}管理已封鎖的使用者</button><p class="note">原型只會在本機記錄封鎖與檢舉，不會通知審核團隊，也不會阻止伺服器端聯絡。正式流程需由後端與營運審核系統接手。</p></div>`,
  userSafety: s => `<h3>${esc(s.name)}</h3><div class="stack" style="margin-top:12px">${s.userId && !s.blocked && !s.gone ? `<button class="btn ghost block" data-a="userOpen" data-v="${esc(s.userId)}">${ic(s.lock ? 'lock' : 'user')}查看個人卡片${s.lock ? `<small>還差 ${s.lock.left} 場</small>` : ''}</button>` : ''}<button class="btn ghost block" data-a="recThis">${ic('clock')}這段聊天紀錄</button>${STORIES.leaveBtns(s)}<button class="btn ghost block" data-a="reportUser">${ic('bell')}檢舉使用者</button>${s.gone ? '' : s.blocked ? `<button class="btn line block" data-a="unblockUser" data-v="${esc(s.userId)}">解除封鎖</button>` : `<button class="btn danger block" data-a="blockAsk">${ic('lock')}封鎖使用者</button>`}</div><p class="note" style="margin-top:10px">檢舉與封鎖是前端原型操作，紀錄只存在本機。</p>`,
  blockConfirm: s => `<h3>封鎖${esc(s.name)}？</h3><p class="small">封鎖後，對方會從你的聊天列表與配對推薦中隱藏。原型不會通知對方；正式版本需由後端執行封鎖規則。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="blockUser">確認封鎖</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  report: s => `<h3>檢舉${esc(s.name)}</h3><p class="small mute">請選擇最符合的原因。不要在補充欄位填入密碼或其他敏感資料。${s.card ? '送出後，對方不會再出現在配對頁。' : ''}</p><form data-s="report" class="stack" style="margin-top:12px"><label class="f" for="report-reason">檢舉原因</label><select class="inp" id="report-reason" name="reason" required><option value="">請選擇</option><option>騷擾或霸凌</option><option>不當或暴力內容</option><option>疑似未成年人</option><option>冒充他人或 AI 身分不明</option><option>詐騙或索取個資</option><option>其他</option></select><label class="f" for="report-details">補充說明（選填）</label><textarea class="inp" id="report-details" name="details" maxlength="1000" placeholder="描述發生的事情，最多 1000 字"></textarea><button class="btn block" type="submit">送出檢舉</button><p class="note">原型會把紀錄保存在本機，不會送到審核團隊。</p></form>`,
  blockedList: s => `<h3>已封鎖的使用者</h3>${s.items && s.items.length ? `<div class="stack" style="margin-top:12px">${s.items.map(x => `<div class="row between"><span>${esc(x.name)}</span><button class="mini" data-a="unblockUser" data-v="${esc(x.userId)}">解除封鎖</button></div>`).join('')}</div>` : '<p class="note" style="margin-top:12px">目前沒有封鎖任何人。</p>'}<p class="note" style="margin-top:12px">封鎖清單只存在這台裝置，不會同步到其他裝置。</p>`,
  revoke: () => S.twin.revoked ? `<h3>重新授權 Twin？</h3><p class="small">Twin 會依照目前的權限設定恢復運作。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="revoke">重新授權</button><button class="btn line block" data-a="closeSheet">取消</button></div>`
    : `<h3>撤銷所有 Twin 授權？</h3><p class="small">Twin 會立刻停止所有對話，也無法再讀取你的 Persona。之後可以重新授權。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="revoke">撤銷授權</button><button class="btn line block" data-a="closeSheet">取消</button></div>`,
  script: s => {
    const sc = scriptById(s.id), keep = S.cont.find(c => c.script === s.id);
    return `<div class="poster">${img(coverUrl(sc), '')}</div>
      <div class="dtop"><h3 class="bigt">${esc(sc.title)}</h3><button class="ibtn fav" data-a="fav" data-v="${sc.id}" aria-label="${sc.fav ? '取消收藏' : '收藏'}" aria-pressed="${!!sc.fav}">${ic('heart')}</button></div><p class="stags">${sTags(sc, true)}</p><p class="small dmeta">${sc.engine === 'ai' ? 'AI 即時推進' : `AI 即時推進・${esc(sc.stage)}`}</p>
      <p class="ddesc">${esc(sc.desc)}</p>
      <p class="small dmeta">${[sc.mode === '雙人' ? `每輪思考 ${PC.secText(sc.think_seconds || 60)}` : '', sc.rounds ? sc.rounds.avg_rounds == null ? '平均體驗輪數：還沒有人玩完' : `平均體驗 ${sc.rounds.avg_rounds} 輪` : ''].filter(Boolean).join('・')}</p>
      ${workOrigin(sc)}
      ${sc.publication_status === 'draft' ? '' : `<button class="rvlink" data-a="reviewsOpen" data-v="${sc.id}">${rateTag(sc) || '還沒有評價'}<span class="small">查看評價</span>${ic('chev')}</button>`}
      <div class="stack" style="margin-top:14px">
       ${sc.rights.play && sc.engine !== 'ai' && !STUDIO.ready() ? '<p class="note">這裡還沒有接上 AI，暫時不能開始新的一輪。</p>' : ''}${!sc.rights.play ? '<p class="note">這部作品目前不能體驗。</p>' : sc.engine === 'ai' ? STUDIO.actions(sc) : keep ? `<div class="row"><button class="btn grow" data-a="startRoom" data-v="${sc.id}|player|${esc(keep.id)}">${ic('play')}接著玩（第 ${keep.round} 輪）</button>${sc.mode === '單人' || sc.mine ? `<button class="btn glass" data-a="startRoom" data-v="${sc.id}|player">從頭開始</button>` : ''}</div>${sc.mode === '雙人' && !sc.mine ? duoBtns(sc, 'glass') : ''}`
         : sc.mode === '單人' ? `<button class="btn block" data-a="startRoom" data-v="${sc.id}|player">${ic('play')}開始</button>`
         : sc.mine ? `<button class="btn block" data-a="startRoom" data-v="${sc.id}|player">${ic('play')}自己試玩</button>${sc.publication_status === 'draft' ? '' : duoBtns(sc, 'glass')}` : duoBtns(sc, '')}
       ${(l => `<div class="tri" style="grid-template-columns:repeat(${l.length},1fr)">${l.join('')}</div>`)([sc.mode === '雙人' && sc.engine !== 'ai' && sc.rights.play && sc.publication_status !== 'draft' ? `<button data-a="roomsOpen" data-v="${esc(sc.title)}">${ic('eye')}公開房間</button>` : '', sc.rights.read ? `<button data-a="readScript" data-v="${sc.id}">${ic('book')}閱讀</button>` : '', `<button data-a="shareSheet" data-v="${sc.id}" ${sc.rights.share ? '' : 'disabled'}>${ic('link')}分享</button>`, `<button data-a="deriveOpen" data-v="${sc.id}">${ic('branch')}衍生劇本</button>`].filter(Boolean))}</div>${SERIES.related(sc)}${s.shared ? brandMark() : ''}`;
  },
  shareScript: s => {
    const ppl = S.chats.filter(c => c.type === 'human' && !c.closing_at && !c.flower || c.type === 'group');
    if (!s.script) return `<h3>分享哪一本劇本？</h3><div class="stack">${S.scripts.map(sc => `<button class="sitem" style="box-shadow:none;border:1px solid rgba(128,140,170,.25);background:transparent;color:inherit" data-a="pickShare" data-v="${sc.id}"><span class="th" style="width:56px;height:56px">${img(coverUrl(sc), '')}</span><span class="grow"><b>${esc(sc.title)}</b><span class="small mute">${esc(sc.mode)}</span></span></button>`).join('')}</div>`;
    return `<h3>邀請誰一起玩《${esc(scriptById(s.script).title)}》？</h3>${V.route === 'chatroom' ? '' : CAST.entry(s.script)}${V.route === 'chatroom' ? `<button class="btn block" data-a="shareTo" data-v="${V.chat.meta.id}">傳到這個聊天室</button>` : `<div class="stack">${ppl.map(c => `<button class="citem" style="padding:8px 0" data-a="shareTo" data-v="${c.id}">${av(c.name, c.hue, 44, avKind(c))}<span class="grow"><b>${esc(c.name)} ${chatBadge(c)}</b></span>${ic('send')}</button>`).join('')}</div>`}`;
  },
  twinHelp: () => `<h3>Twin 是什麼？</h3><p>Twin 是依照你的 Persona 建立的 AI 分身，會學你說話的方式。</p><ul class="twh"><li>你可以和它聊天。按訊息下方的「記住」，它就會留在 AI 記憶裡。這裡的對話只有你看得到。</li><li>剛配對到新對象時，它會先替你聊天，而且一定會標示自己是 AI。你可以隨時接手，或全部關閉。</li><li>它只使用你授權的資料，隨時可以暫停。</li></ul><button class="btn block" style="margin-top:16px" data-a="closeSheet">知道了</button><button class="btn ghost block" style="margin-top:10px" data-a="twinSet">前往 Twin 設定</button>`,
  twinAll: s => { const st = twinAllState(), l = duoRooms(); return `<h3>Twin 代聊</h3><p>${tallNote()}</p>
    <div class="seg tseg" role="radiogroup" aria-label="Twin 代聊總設定" style="margin-top:14px">${TALL.map(([k, n]) => `<button role="radio" aria-checked="${st === k}" class="${st === k ? 'on' : ''}" data-a="twinAll" data-v="${k}">${n}</button>`).join('')}</div>
    <p class="note" ${s.hint ? 'role="status"' : ''}>${s.hint && st !== 'mix' ? '調整下面任一間聊天室，就會變成自訂。' : { on: '新配對也會先由你的 Twin 代聊，隨時可以接手。', off: '所有對話都由你本人回覆，新配對也是。', mix: '每間聊天室各自設定。全部改成一致時，會回到全開或全關。' }[st]}</p>
    ${l.length ? `<div class="tlist">${l.map(c => `<div class="row between">${chatAv(c, 40)}<span class="grow"><b>${esc(c.name)}</b><small>${BAR.nameOf(c.mode || 'takeover')}</small></span><button class="sw ${duoOn(c) ? 'on' : ''}" role="switch" aria-checked="${duoOn(c)}" aria-label="和${esc(c.name)}的聊天室由 Twin 代聊" data-a="twinRoom" data-v="${c.id}"></button></div>`).join('')}</div>` : ''}
    ${GROUPS ? '<p class="note">群組不使用 Twin。</p>' : ''}<button class="btn block" style="margin-top:14px" data-a="closeSheet">完成</button>`; },
  twinAllOk: s => { const on = s.to === 'on', n = duoRooms().filter(c => duoOn(c) !== on).length; return `<h3>${on ? '全部改由 Twin 代聊？' : '全部改由你回覆？'}</h3><p>${duoRooms().length} 間個人聊天室會統一成「${on ? '旁觀' : '真人接管'}」，其中 ${n} 間會${on ? '改由 Twin 回覆' : '停止 Twin 代聊'}。原本的個別設定會被覆蓋。</p><button class="btn block" style="margin-top:16px" data-a="twinAllDo" data-v="${s.to}">${on ? '全開' : '全關'}</button><button class="btn ghost block" style="margin-top:10px" data-a="twinAllOpen">取消</button>`; },
  twinName: () => `<h3>幫你的 Twin 取名</h3><form data-s="twinName"><label class="f" for="tw-n">名字，最多 12 個字</label><input class="inp" id="tw-n" name="n" maxlength="12" autocomplete="off" value="${esc(S.twin.name || '')}" placeholder="${TWIN_NAME}"><p class="note" style="margin-top:8px">只有你看得到這個名字。留空會改回「${TWIN_NAME}」。</p><button class="btn block" style="margin-top:14px" type="submit">儲存</button></form>`,
  learnHelp: () => `<h3>最近從聊天學到的</h3><p class="small">Persona 是完整的你，整合你填的資料、匯入的內容和聊天。這裡只放最近從聊天整理出的筆記，不對的可以單獨刪除。</p><p class="small" style="margin-top:10px"><b>你說過</b>：你在聊天裡親口說的。<br><b>AI 推測</b>：AI 從你的話推論的，不一定正確。</p><p class="note" style="margin-top:10px">有聊天的日子，隔天整理一次，只看你自己說的話。只給你的 Twin 了解你，不會對外說。</p><button class="btn block" style="margin-top:14px" data-a="closeSheet">知道了</button>`,
  styleHelp: s => { const [, n, opts] = TWIN_STYLE.find(x => x[0] === s.id), h = STYLE_HELP[s.id], cur = ['low', 'mid', 'high'].indexOf(styleOf(s.id).v);
    return `<h3>${n}</h3><p>${h[0]}</p><dl class="sth">${opts.map((o, i) => `<div class="${i === cur ? 'on' : ''}"><dt>${o}${i === cur ? '<span class="badge dark">目前</span>' : ''}</dt><dd>${h[i + 1]}</dd></div>`).join('')}</dl><p class="note">只影響說話的方式，不會改變 Twin 能讀取的資料。</p><button class="btn block" style="margin-top:14px" data-a="closeSheet">知道了</button>`; },
  attach: () => { const ok = V.chat && canRich(V.chat.meta); return `<h3>傳送</h3><div class="att"><button data-a="sheet" data-v="shareScript"><i>${ic('clap')}</i>劇本<small>邀請一起玩</small></button><button data-a="storyPick" ${ok ? '' : 'disabled'}><i>${ic('book')}</i>故事<small>分享玩過的</small></button><label class="${ok ? '' : 'off'}"><i>${ic('photo')}</i>圖片<small>從相簿選擇</small><input type="file" accept="image/*" data-c="chatPic" ${ok ? '' : 'disabled'} aria-label="選擇圖片"></label></div>${ok ? '' : '<p class="note">切換到「真人接管」後，才能傳故事、圖片和貼圖。</p>'}`; },
  storyPick: s => `<h3>分享哪一段故事？</h3>${s.list.length ? `<p class="small mute">這裡是你玩過的劇本。</p><div class="stack" style="margin-top:10px">${s.list.map((x, i) => `<button class="srow" data-a="storyOne" data-v="${i}"><span class="th">${img(coverUrl(x.s), '')}</span><span class="grow"><b>${esc(x.s.title)}</b><span class="small mute">${x.end ? '結局：' + esc(x.end) : '在途中結束'}</span></span>${ic('chev')}</button>`).join('')}</div>` : '<p class="mute" style="margin:8px 0 16px">還沒有故事。玩過一部劇本後，就能在這裡分享。</p><button class="btn block" data-a="go" data-v="scripts">去劇本庫看看</button>'}`,
  picSend: s => `<h3>傳送這張圖片？</h3><img class="pvw" src="${esc(s.url)}" alt="要傳送的圖片"><p class="note">會先縮小圖片，並移除拍攝地點等資訊。</p><button class="btn block" style="margin-top:12px" data-a="picSend">${ic('send')}傳送</button>`,
  picView: s => `<img class="pvw big" src="${esc(s.url)}" alt="放大的圖片">`,
  newChat: () => SHEETS.shareScript({})
};

/* =====================================================================
 * 動作
 * ===================================================================== */
const A = {};
/* 從導覽列進配對頁一律先到推薦、進「我的」一律先到 Persona，不記住上次的分頁；入口與今日精選直接呼叫 go，再自己指定分頁 */
A.go = r => { if (r === 'match') { V.mmain = 'rec'; V.mopen = ''; if (V.route === 'match') $('#view').scrollTop = 0; }
  if (r === 'persona') { if (V.route === 'persona') { $('#view').scrollTop = 0; return A.ptab('overview'); } V.ptab = 'overview'; V.idraft = null; V.iundo = null; saveUi(); }
  go(r);
};
A.shortcut = k => (OPEN[k] || (() => go(k)))();
/* 從自訂入口設定直接進入功能。返回時回到設定清單原本的位置：頁面自己有返回鍵就用它，沒有的在最上方加一個「返回自訂入口」。
   離開這一頁後就恢復一般的返回方式 */
let scNext = false;
A.scEnter = async k => {
  V.scTop = $('#sheet .panel').scrollTop; V.scKey = k;
  if (k === 'notes' || k === 'cast' || k === 'import') { OPEN[k](); V.sheet.sc = true; return; }
  V.sheet = null; renderSheet(); scNext = true; try { await A.shortcut(k); } finally { scNext = false; }
};
A.scBack = () => { if (holdIdeal(A.scBack)) return; V.fromSc = ''; go('home'); scReopen(); };
function scReopen() {
  V.sheet = { k: 'shortcuts' }; renderSheet(); const p = $('#sheet .panel'); p.scrollTop = V.scTop || 0;
  const el = p.querySelector(`[data-a=scEnter][data-v="${V.scKey}"]`); if (el) el.focus({ preventScroll: true });
}
const scOwnBack = '.subtop [aria-label^="返回"],.chead [aria-label^="返回"]';
function scMark(view) {
  if (scNext && V.route !== 'home') { V.fromSc = V.route; scNext = false; } else if (V.fromSc && V.fromSc !== V.route) V.fromSc = '';
  if (V.fromSc && !view.querySelector(scOwnBack)) view.insertAdjacentHTML('afterbegin', `<button class="tback scback" data-a="scBack">${ic('back')}返回自訂入口</button>`);
}
/* 先更新畫面再儲存；連續調整時依序送出，失敗就還原成最後一次存好的內容 */
let scSaving = Promise.resolve(), scSaved = null;
function setShortcuts(list, focus) {
  if (scSaved === null) scSaved = S.shortcuts || SC_DEFAULT;
  S.shortcuts = list; render();
  const el = focus && [].concat(focus).map(q => $('#sheet ' + q)).find(e => e && !e.disabled); if (el) el.focus({ preventScroll: true });
  scSaving = scSaving.then(async () => {
    try { await API.home.saveShortcuts(list); scSaved = list; }
    catch (e) { console.error(e); if (S.shortcuts === list) { S.shortcuts = scSaved; render(); toast('入口沒有儲存成功，請再試一次'); } }
  });
}
A.scAdd = k => { const l = myShortcuts(); if (l.length < SC_MAX && !l.includes(k)) setShortcuts([...l, k], `[data-a=scDel][data-v="${k}"]`); };
A.scDel = k => { const l = myShortcuts(); if (l.length > 1) setShortcuts(l.filter(x => x !== k), `[data-a=scAdd][data-v="${k}"]`); };
A.scMove = v => {
  const [k, d] = v.split('|'), l = myShortcuts().slice(), i = l.indexOf(k), j = i + +d; if (i < 0 || j < 0 || j >= l.length) return;
  l.splice(j, 0, l.splice(i, 1)[0]); setShortcuts(l, [`[data-v="${v}"]`, `[data-v="${k}|${-d}"]`]);
};
A.scReset = () => { setShortcuts(SC_DEFAULT.slice()); toast('已恢復預設入口'); };
{ // 拖曳把手排序
  let li = null;
  const end = ok => { if (!li) return; const ul = li.parentElement; li.classList.remove('drag'); li = null; if (!ul || !ul.isConnected) return; const l = [...ul.children].map(x => x.dataset.k); if (!ok) return renderSheetFresh(); if (l.join() !== myShortcuts().join()) setShortcuts(l); };
  const renderSheetFresh = () => { const p = $('#sheet .panel'); if (p) p.dataset.h = ''; renderSheet(); };
  document.addEventListener('pointerdown', e => { const g = e.target.closest('[data-drag]'); if (!g || li) return; e.preventDefault(); li = g.closest('li'); li.classList.add('drag'); });
  document.addEventListener('pointermove', e => {
    if (!li) return;
    const p = $('#sheet .panel'), r = p.getBoundingClientRect(); if (e.clientY > r.bottom - 40) p.scrollTop += 8; else if (e.clientY < r.top + 40) p.scrollTop -= 8;
    const o = [...li.parentElement.children].filter(x => x !== li), next = o.find(x => { const b = x.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; }) || null;
    if (next !== li.nextElementSibling) li.parentElement.insertBefore(li, next);
  });
  document.addEventListener('pointerup', () => end(true)); document.addEventListener('pointercancel', () => end(false));
}
A.closeSheet = () => { if (V.sheet && V.sheet.sc) { sheetDrag = 0; return scReopen(); } V.sheet = null; if (V.route === 'room') return render(); renderSheet(); };
A.sheet = (k, el) => {
  if (k === 'shareScript') { V.sheet = { k, script: (el && el.dataset.x) || (V.chat ? null : null) }; return renderSheet(); }
  V.sheet = { k }; renderSheet();
};
A.authmode = () => { V.auEmail = ($('#au-email') || {}).value || ''; $('#view').scrollTop = 0; V.authMode = V.authMode === 'login' ? 'signup' : 'login'; render(); };
A.introLogin = () => { introSeen(true); V.authMode = 'login'; go('auth'); };
A.introDone = () => { introSeen(true); if (S.user) return startOb(0, '', true); V.authMode = 'signup'; go('auth'); };
/* 第一次打開：夜空裡的入口從一道光打開，標題接著浮現。全程約 1.6 秒，點一下就略過；重看導覽頁時不播 */
async function introOpen() {
  const v = $('.intro.first'); if (calm() || !v) return; v.classList.add('pre'); try { await Promise.race([v.querySelector('.iscene').decode(), sleep(900)]); } catch (e) {} v.classList.remove('pre'); if (!v.isConnected) return; const o = { skip: true }, up = (el, d, ms = 560) => el && M.an(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: ms, delay: d });
  const s = v.querySelector('.iscene'), r = v.getBoundingClientRect(), b = s.getBoundingClientRect(), cx = r.left + r.width / 2 - b.left, right = b.width - cx, g = (w, t) => `inset(${Math.max(0, r.top + r.height * t - b.top)}px ${right - w}px 0px ${cx - w}px round ${r.width}px ${r.width}px 0px 0px)`;
  M.an(s, [{ clipPath: g(0, .42), opacity: .5, easing: M.E.out }, { clipPath: g(r.width * .23, .34), opacity: 1, offset: .36, easing: 'cubic-bezier(.6,0,.1,1)' }, { clipPath: g(r.width * .9, -.5), opacity: 1 }], { ...o, duration: 1300, easing: 'linear' });
  [...v.querySelectorAll('header>*')].forEach((x, i) => up(x, 620 + i * 110)); up(v.querySelector('footer'), 1080, 440);
}
A.introReplay = () => { if (holdIdeal(() => A.introReplay())) return; go('intro'); };
A.pwToggle = (v, el) => {
  const i = $('#au-pw'), show = i.type === 'password'; i.type = show ? 'text' : 'password';
  el.innerHTML = ic(show ? 'eye' : 'eyeoff'); el.setAttribute('aria-label', show ? '隱藏密碼' : '顯示密碼'); el.setAttribute('aria-pressed', show);
};
A.oauth = async p => { const r = await API.auth.oauth(p); if (r && r.unavailable) { V.sheet = { k: 'oauth', p }; renderSheet(); } };
A.forgot = () => { V.sheet = { k: 'forgot', email: ($('#au-email') || {}).value || '' }; renderSheet(); };
A.guest = async () => { V.sheet = null; const r = await API.auth.signup({ name: '訪客', email: 'guest@local' }); S.user = r.user; await loadAll(); startOb(0); };
A.notes = () => { V.notesSeen = true; V.sheet = { k: 'notes' }; render(); };
A.toIdeal = () => { V.ptab = 'ideal'; $('#view').scrollTop = 0; saveUi(); go('persona'); };
/* 從卡片的條件明細進理想型設定：上方多一個「返回配對」，回到同一個人並重新展開明細 */
A.mideal = id => { const from = { id, tab: V.mmain, one: !!V.mview }; A.toIdeal(); V.fromCard = from; render(); };
/* 右上角的理想型設定：回來時停在原本的分頁；開著完整卡片時回到同一個人 */
A.midealTop = () => { if (V.mview) return A.mideal(V.mview.c.id); const tab = V.mmain; A.toIdeal(); V.fromCard = { tab }; render(); };
A.midealBack = async () => {
  const f = V.fromCard; if (!f || holdIdeal(A.midealBack)) return;
  if (V.isaved) { try { await refreshMatch(); } catch (e) { console.warn(e.message); } if (V.fromCard !== f) return; }   // 條件剛改過，先等新的名單
  if (!f.id) { V.mmain = f.tab; V.mopen = ''; go('match'); $('#view').scrollTop = 0; return; }
  const l = S.deck.cards, i = f.one || f.tab !== 'rec' ? -1 : l.findIndex(x => x.id === f.id); if (i > 0) l.unshift(l.splice(i, 1)[0]);
  V.mmain = f.tab; V.mopen = ''; go('match'); $('#view').scrollTop = 0; if (i < 0) A.mview(f.id);
  if (i < 0 && !V.mview) return toast('條件改變後，這個人不在目前的名單裡');
  if ($(`#view [data-a=mopen][data-v="${f.id}"]`)) A.mopen(f.id);
};
A.ptab = v => { if (v === V.ptab || holdIdeal(() => A.ptab(v))) return; V.ptab = v; V.idraft = null; V.iundo = null; V.isaved = false; saveUi(); $('#view').scrollTop = 0; render(); if (v === 'card') PROFILE.enter(); if (v === 'overview') checkDigest(); TOUR.did('ptab', v); };
/* 再點一次就取消；面板留著，方便接著選其他條件 */
A.ftheme = v => { V.theme = V.theme === v ? '' : v; render(); };
A.ftag = v => { V.tags = V.tags.includes(v) ? V.tags.filter(t => t !== v) : V.tags.concat(v); render(); };
A.fsort = v => { V.fsort = V.fsort === v ? '' : v; render(); };
/* 換類型是整頁換掉，從頂端開始看 */
A.fkind = v => { if (v === V.fkind) return; V.fkind = v; $('#view').scrollTop = 0; render(); };
A.toLib = () => { if (!shelf.on('script')) V.fkind = ''; go('scripts'); };   // 要找劇本來玩時，不停在只看劇集或故事
A.filterClear = () => { V.theme = ''; V.tags = []; V.played = ''; V.fmode = ''; V.fsort = ''; V.fkind = ''; render(); };
A.qClear = () => { V.q = ''; render(); const i = $('#s-q'); if (i) i.focus(); };
A.tip = id => { V.sheet = { k: 'tip', id }; renderSheet(); };
A.fplay = async v => { if (v === (V.played || '')) return; try { if (v) await loadPlayed(); V.played = v; render(); } catch (e) { failToast(e); } };
A.fmode = v => { if (V.stab !== 'fav') return A.stab(LMODES.find(m => m[0] === v)[2]); V.fmode = v; render(); };
A.stab = v => { V.stab = v; saveUi(); render(); };
A.stabNext = () => A.stab(nextStab()[0]);
A.favs = () => { if (V.stab === 'fav') return A.stab(V.stabWas || 'rec'); V.stabWas = V.stab; V.fmode = ''; A.stab('fav'); };   // 再按一次回到原本的分頁
A.ctab = v => { V.ctab = v; saveUi(); render(); };
A.searchToggle = () => { V.searching = !V.searching; if (!V.searching) V.q = ''; render(); const i = $('#s-q'); if (i) i.focus(); };
A.feed = v => { const [a, s] = v.split('|'); if (a === 'invite') { const c = S.chats.find(c => c.type === 'human' && c.name === '思妤'); if (c) return openChat(c.id); A.openScript(s); } else if (a === 'twinlog') A.twinLog(); else go('scripts'); };

/* Onboarding */
const obGo = step => { V.ob.step = step; $('#view').scrollTop = 0; render(); const h = $('.ob h1'); if (h) h.focus({ preventScroll: true }); };
/* 開始註冊後的步驟；solo 表示從首頁或設定只補做一步 */
function startOb(step, solo, replay) {
  const all = OB_Q.flatMap(q => q[1]), picks = (S.interests && S.interests.picks) || [];
  V.ob = { step, solo: solo || '', replay: !!replay, more: !!solo, choice: 'quick', picks: Object.fromEntries(picks.map(x => [x, true])), custom: picks.filter(x => !all.includes(x)) };
  go('onboard'); $('#view').scrollTop = 0;
}
async function markOb(d) {
  if (S.onb) ['persona', 'stories'].forEach(k => { if (S.onb[k] === 'done' && d[k] === 'skipped') delete d[k]; });   // 重看導覽頁時略過，不會變回未完成
  S.onb = Object.assign({ persona: '', stories: '' }, S.onb, d);
  try { await API.onboarding.save(S.onb); } catch (e) { console.error(e); }
}
/* 第一步結束（done 或 skipped）後往下走 */
async function personaStep(state) {
  if (V.ob.solo) { if (state === 'done') await markOb({ persona: 'done' }); return go('home'); }
  await markOb({ persona: state }); V.route = 'onboard'; obGo(2);
}
A.obPickWay = v => { V.ob.choice = v; obGo(1); };
A.obMore = () => { V.ob.more = true; render(); };
A.obBack = () => V.ob.step === 1 ? obGo(0) : V.ob.solo ? go('home') : V.ob.step === 0 ? go('intro') : obGo(0);
/* 不採用這一頁的選擇；重看導覽頁時保留原本存好的喜好 */
A.obSkipStory = () => { if (V.ob.replay) return go('home'); V.ob.picks = {}; V.ob.custom = []; return A.obDone(); };
A.obSkipPersona = () => personaStep('skipped');
A.obStart = k => { if (holdIdeal(() => A.obStart(k))) return; startOb(k === 'persona' ? 0 : 2, k); };
A.todoHide = async () => { HINTS.quiet(); await markOb({ hidden: true }); render(); toast('已隱藏，之後可以從「我的」和設定補上'); };
TIPS.persona = () => [madePersona() ? '更新 Persona' : '生成 Persona', 'AI 依你目前的資料，重新整理對你的描述。設為完全私人的資料不會使用。', '人體與鏡子只是視覺示意，不使用相機，也不讀取任何身體或生物特徵。'];
const madePersona = () => S.onb ? S.onb.persona === 'done' : !!S.persona.desc;   // 沒有引導紀錄的舊帳號，有描述就算生成過
const hasPersona = () => !!(S.onb && S.onb.persona === 'done');
const makePersona = async () => { const { desc } = await API.persona.generate(); S.persona.desc = desc; S.persona = await API.persona.save(S.persona); return desc; };
/* 匯入頁按下「加入」之後。已經有 Persona 的人，匯入不改寫描述，下次打開 Persona 時鏡面掃過一次 */
const obImported = async ({ done, left }) => {
  if (hasPersona()) V.scanDue = true; else if (!await playGen(makePersona)) return personaStep('skipped');
  if (V.ob.solo || left.length) toast(`已加入 ${done.length} 項資料${left.length ? `，有 ${left.length} 項放不下` : ''}`); await personaStep('done');
};
A.obTag = v => { V.ob.picks[v] = !V.ob.picks[v]; if (!V.ob.picks[v]) V.ob.custom = V.ob.custom.filter(x => x !== v); render(); };
/* 沒有選任何項目就等於略過 */
A.obDone = async () => {
  const picks = Object.keys(V.ob.picks).filter(k => V.ob.picks[k]), had = !!(S.interests && (S.interests.picks || []).length);
  const d = picks.length ? { picks } : { picks, skipped: true };
  if (picks.length || had || !S.interests) { await API.interests.save(d); S.interests = d; }
  await markOb({ stories: picks.length ? 'done' : 'skipped' });
  if (V.ob.solo || V.ob.replay) { if (picks.length) toast('故事喜好已儲存'); return go('home'); }
  if (!TOUR.first(meetTwin)) await meetTwin();
};
/* 第一次進入：新手引導之後帶到自己的 Twin，想先逛的人可以從最下方離開 */
async function meetTwin() {
  try { const id = await API.chat.twinWelcome(); S.chats = await API.chat.list(); await openChat(id); V.chat.first = true; render(); }
  catch (e) { console.error(e); go('home'); }
}

/* Persona */
A.editField = id => { V.sheet = { k: 'editField', id }; renderSheet(); };
A.setPriv = v => { const was = V.sheet.priv; V.sheet.priv = v; renderSheet(); if (was !== v) H.play('tick'), M.ring($('#sheet .pvnow svg'), v); };
/* Persona 不能直接修改，圖示帶使用者去自己的 Twin 聊天室 */
A.twinChat = () => { if (holdIdeal(() => A.twinChat())) return; const me = S.chats.find(c => c.type === 'twin-self'); if (!me) return toast('還沒有 Twin 聊天室'); V.sheet = null; return openChat(me.id); };
A.descPriv = () => { V.sheet = { k: 'descPriv' }; renderSheet(); };
A.descPrivSet = async v => { const was = S.persona.descPriv; S.persona.descPriv = v; render(); try { S.persona = await API.persona.save(S.persona); } catch (e) { S.persona.descPriv = was; render(); failToast(e); } };
A.privOpen = () => { if (holdIdeal(() => A.privOpen())) return; V.sheet = null; V.ptab = 'detail'; saveUi(); go('persona'); $('#view').scrollTop = 0; };
A.recThis = async () => { const id = V.chat && V.chat.meta.id; await A.recChat(); if (V.route === 'rchat' && id) await A.recRoom(id); };
A.publicView = async () => { V.sheet = { k: 'publicView' }; renderSheet(); const d = await API.persona.publicView(); if (V.sheet && V.sheet.k === 'publicView') { V.sheet.data = d; renderSheet(); } };
A.regen = async () => {
  if (!madePersona()) { const ok = await playGen(makePersona); if (ok) { await markOb({ persona: 'done' }); toast('Persona 已生成'); } if (V.route === 'pgen') { V.ptab = 'overview'; go('persona'); $('#view').scrollTop = 0; } return; }   // 第一次生成播完整版
  $('#view').scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });   // 立體人在最上面，鏡面掃過時要看得到
  const reduce = calm();
  V.gen = { stage: 0, text: '', typing: false }; render();
  try {
    const res = inTime(API.persona.generate()); res.catch(() => {});
    for (let i = 1; i <= 2; i++) { await sleep(reduce ? 50 : 650); V.gen.stage = i; render(); }   // 結果還沒回來時停在「人格建構」
    const { desc } = await res; V.gen.stage = 3; V.gen.typing = true; render();
    for (let i = 0; i <= desc.length; i += reduce ? desc.length || 1 : 2) { V.gen.text = desc.slice(0, i); const t = $('#pdesc-t'); if (t) t.textContent = V.gen.text; await sleep(28); }
    V.gen.text = desc; V.gen.stage = 4; render(); await sleep(400);
    S.persona.desc = desc; S.persona = await API.persona.save(S.persona); V.gen = null; render(); toast('Persona 已更新'); scanBody();
  } catch (e) { V.gen = null; render(); toast('沒有更新成功，請再試一次'); }
};
A.learnFold = () => { V.lopen = !V.lopen; render(); const b = $('.lfold'); if (b) b.focus({ preventScroll: true }); };
A.learnMore = () => { V.lmore = !V.lmore; render(); };
A.learnForget = async id => { try { const p = await API.persona.forget(id); S.persona.learned = p.learned; render(); toast('已刪除，不會再用來了解你'); } catch (e) { failToast(e); } };

/* 理想型 */
/* 本人動過的條件就不再算 Twin 填的，之後按魔法棒預設會保留 */
const setCond = (id, o, el) => { Object.assign(icond(id), o); delete icond(id).by; rerenderIdeal(el); };
const cut = v => { const i = v.indexOf('|'); return [v.slice(0, i), v.slice(i + 1)]; };
A.idealOpen = (id, el) => { V.iopen[id] = !V.iopen[id]; const keep = V.isaved; rerenderIdeal(el); V.isaved = keep; paintSave(); };
A.idealFilter = (v, el) => { V.ifilter = V.ifilter === v ? 'all' : v; const keep = V.isaved; rerenderIdeal(el); V.isaved = keep; paintSave(); };
A.idealLevel = (v, el) => {
  const [id, lv] = cut(v); if (icond(id).preference_level === lv) return;
  setCond(id, { preference_level: lv }, el);
  if (V.ifilter !== 'all') toast(`「${idef(id).label}」已移到${LEVELS.find(l => l[0] === lv)[1]}`);
};
A.idealPick = (v, el) => { const [id, o] = cut(v); setCond(id, { selected_value: o }, el); };
A.idealToggle = (v, el) => { const [id, o] = cut(v), s = icond(id).selected_value; setCond(id, { selected_value: s.includes(o) ? s.filter(x => x !== o) : [...s, o] }, el); };
A.idealTagAdd = id => {
  const q = (V.iq[id] || '').trim(), s = icond(id).selected_value; if (!q) return;
  const known = tagNorm(idef(id), q);
  if (known !== q && idef(id).options.includes(known)) toast(`已歸到「${known}」`);
  V.iq[id] = ''; setCond(id, { selected_value: s.includes(known) ? s : [...s, known] });
  const i = $(`[data-i=idealSearch][data-v="${id}"]`); if (i) i.focus({ preventScroll: true });
};
A.idealAny = (id, el) => { const d = idef(id), on = hasValue(d, icond(id)); setCond(id, on ? { min_value: null, max_value: null } : { min_value: d.min, max_value: d.max }, el); };
A.idealClear = id => {
  const d = idef(id); setCond(id, { selected_value: d.condition_type === 'range' ? null : isMany(d) ? [] : '', min_value: null, max_value: null, preference_level: 'no_preference', is_public: false });
  V.iq[id] = ''; toast(`已清除「${d.label}」`);
};
A.iwRun = async () => {
  if (V.iwbusy) return; V.iwbusy = true; const btn = $('.iwand .wandb'); if (btn) { btn.disabled = true; btn.setAttribute('aria-busy', 'true'); }
  const here = () => V.route === 'persona' && V.ptab === 'ideal';
  try { const r = await API.ideal.compose(idraft()); if (here() && !V.sheet) { if (!r.items.length) HINTS.needBasis(); else { V.sheet = { k: 'idealWand', ...r, on: Object.fromEntries(r.items.map(x => [x.id, !x.had])) }; renderSheet(); } } } catch (e) { if (e.message === window.MeerorEngine.personaAi.NO_BASIS && here() && !V.sheet) HINTS.needBasis(); else failToast(e); }
  V.iwbusy = false; const b = $('.iwand .wandb'); if (b) { b.disabled = false; b.removeAttribute('aria-busy'); }
};
A.iwApply = () => {
  const l = V.sheet.items.filter(x => V.sheet.on[x.id]); V.iundo = copyOf(idraft()); V.idraft = window.MeerorEngine.personaAi.applyIdeal(idraft(), l); l.forEach(x => { V.iopen[idef(x.id).category] = true; }); V.ifilter = 'all'; V.sheet = null;
  renderSheet(); rerenderIdeal(); toast(`已填入 ${l.length} 項，按「儲存設定」才會生效`);
};
A.iwUndo = () => { V.idraft = V.iundo; V.iundo = null; rerenderIdeal(); toast(idirty() ? '已復原，記得儲存' : '已復原'); };
A.idealReset = () => { V.sheet = null; S.ischema.conditions.forEach(d => Object.assign(icond(d.condition_id), { selected_value: d.condition_type === 'range' ? null : isMany(d) ? [] : '', min_value: null, max_value: null, preference_level: 'no_preference', is_public: false })); idraft().strict = 100; V.iq = {}; V.ifilter = 'all'; rerenderIdeal(); toast('已全部重設，記得儲存'); };
A.idealSave = async () => {
  if (V.isaving || !idirty()) return true;
  const sent = copyOf(idraft()); V.isaving = true; paintSave();
  try {
    S.ideal = await API.ideal.save(sent); if (JSON.stringify(V.idraft) === JSON.stringify(sent)) V.idraft = null;   // 儲存途中又改的內容要留著
    V.isaved = true; toast(PROFILE.idealOld(S.profile.ideal) ? '已儲存。卡片上公開的條件還是舊的，到「卡片編輯」更新' : '理想型設定已儲存');
  } catch (e) { console.error(e); toast('沒有儲存成功，修改還在，請再試一次'); return false; } finally { V.isaving = false; paintSave(); }
  try { await refreshMatch(); } catch (e) { console.error(e); }
  return true;
};
A.idealLeave = async v => {
  const next = V.sheet && V.sheet.next;
  if (v === 'save') { if (!await A.idealSave() || idirty()) return; } else V.idraft = null;
  V.sheet = null; renderSheet(); if (next) next();
};

/* Twin */
A.twinToggle = k => { if (k === 'paused') { if (S.twin.revoked) return A.sheet('revoke'); S.twin.paused = !S.twin.paused; } else S.twin[k] = !S.twin[k]; API.twin.save(S.twin); render(); };
/* 從聊天進來時，設定上方多一個「返回聊天」；離開 Persona 頁就清掉 */
A.twinSet = () => { const chat = V.route === 'chat' || V.route === 'chatroom'; V.sheet = null; renderSheet(); if (V.route !== 'persona') go('persona'); V.fromChat = chat; A.ptab('twin'); render(); $('#view').scrollTop = 0; };
A.styleHelp = k => { V.sheet = { k: 'styleHelp', id: k }; renderSheet(); };
A.twinMimic = () => { S.twin.mimic = !mimicOn(); API.twin.save(S.twin); render(); toast(S.twin.mimic ? 'Twin 會模仿你的風格' : '現在可以自己調整每一項'); };
A.twinStyle = v => { const [k, x] = v.split('|'); S.twin.style[k] = x; API.twin.save(S.twin); render(); };
A.twinB = v => { const b = S.twin.boundaries; S.twin.boundaries = b.includes(v) ? b.filter(x => x !== v) : [...b, v]; API.twin.save(S.twin); render(); };
A.revoke = async () => { S.twin.revoked = !S.twin.revoked; if (S.twin.revoked) S.twin.paused = true; else S.twin.paused = false; await API.twin.save(S.twin); V.sheet = null; render(); toast(S.twin.revoked ? '已撤銷，Twin 立即停止運作' : '已重新授權'); };
A.scriptPersonal = () => { S.twin.scriptPersonal = S.twin.scriptPersonal === false; API.twin.save(S.twin).then(refreshScripts).catch(console.error); renderSheet(); };
A.exportData = async () => { const d = await API.persona.exportData(); V.sheet = { k: 'exportData', json: JSON.stringify(d, null, 2) }; renderSheet(); };
A.copyExport = () => copy(V.sheet.json);
A.logout = async () => { if (holdIdeal(() => A.logout())) return; await API.auth.logout(); S.user = null; V.played = ''; V.fmode = ''; V.theme = ''; V.tags = []; V.fsort = ''; V.fkind = ''; V.mine = null; V.stab = 'rec'; V.sheet = null; go('auth'); };
A.userSafety = async () => {
  if (!V.chat || V.chat.meta.type !== 'human') return;
  const c = V.chat.meta, userId = c.userId || c.id, blocked = (await API.safety.listBlocked()).some(x => x.userId === userId);
  V.sheet = { k: 'userSafety', userId, name: c.name, blocked, gone: !!c.gone, lock: c.lock };
  renderSheet();
};
A.reportUser = () => { if (!V.sheet) return; V.sheet = { k: 'report', userId: V.sheet.userId, name: V.sheet.name }; renderSheet(); };
/* 個人卡片捲到最底下的檢舉。送出後對方從名單移除，推薦換下一位，完整卡片回到名單 */
A.cardReport = id => { const c = mCards().find(x => x.id === id); if (!c) return; V.sheet = { k: 'report', userId: id, name: c.name, card: true }; renderSheet(); };
A.blockAsk = () => { if (!V.sheet) return; V.sheet = { k: 'blockConfirm', userId: V.sheet.userId, name: V.sheet.name }; renderSheet(); };
A.blockUser = async () => {
  if (!V.sheet || !V.sheet.userId) return;
  const target = V.sheet;
  await API.safety.block(target.userId);
  S.chats = await API.chat.list(); await refreshMatch();
  V.sheet = null;
  if (V.route === 'chatroom') go('chat'); else render();
  toast(`已在本機封鎖${target.name}`);
};
A.blockedList = async () => { V.sheet = { k: 'blockedList', items: await API.safety.listBlocked() }; renderSheet(); };
A.unblockUser = async id => {
  await API.safety.unblock(id);
  const items = await API.safety.listBlocked();
  S.chats = await API.chat.list(); await refreshMatch();
  V.sheet = { k: 'blockedList', items }; renderSheet();
  toast('已解除封鎖');
};

/* 配對 */
async function refreshMatch() { await V.mq; await loadDaily(); [S.match, S.likes, S.deck, S.explore] = await Promise.all([API.match.list(), API.match.likedMe(), API.match.deck(), API.match.explore(), PLAY.refreshMates()]); }   // 先取精選，推薦才知道要排除誰
/* 今日精選：00:00 換日，S.daily.day 是這份名單的日期。回到首頁或切回 app 時也會更新狀態 */
const today = DAY.today;
async function loadDaily() { try { S.daily = await API.match.daily(today()); } catch (e) { console.warn(e.message); } }
async function freshDaily() { if (!S.user) return; const was = JSON.stringify(S.daily); await V.mq; await loadDaily(); if (V.route === 'home' && !V.sheet && JSON.stringify(S.daily) !== was) render(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) return; TURN.check(); if (V.route === 'home') freshDaily(); });
/* 首頁開著跨過時段，或切回 app 時，只換招呼語那幾個字，不重畫整頁 */
const sayHi = () => { const e = $('#hi'), t = DAY.hello(); if (e && e.textContent !== t) e.textContent = t; };
setInterval(sayHi, 20000); document.addEventListener('visibilitychange', sayHi);
/* 換日：App 開著跨過 00:00，或隔天才切回來時，重新讀取每日更新的內容。
 * 正在看的完整卡片、聊天室、劇本和開著的面板都不動，只在背後換好資料；正在推薦看的那一位留著，下一位才是新的一組。
 * 回傳 false 表示現在不適合，DAY.watch 會稍後再試 */
async function newDay() {
  if (!S.user || !S.scripts) return; const busy = () => document.hidden || !!V.sheet || V.busy || V.dealing || !!V.draw || !!V.fog || performance.now() < (V.hold || 0) || !!$('.dayc[data-hold="1"], .tour'); if (busy()) return false;
  await V.mq; const q = V.mq, user = S.user, daily = await API.match.daily(DAY.today());   // 先取精選，推薦才知道要排除誰
  const [match, likes, deck, explore, scripts, works, feed, cont, chats] = await Promise.all([API.match.list(), API.match.likedMe(), API.match.deck(), API.match.explore(), API.scripts.list(), API.scripts.mine(), API.home.feed(), API.home.continueStories(), API.chat.list(), PLAY.refreshMates()]);
  if (S.user !== user) return; if (V.mq !== q || busy()) return false;   // 讀取期間又做了選擇或打開面板，重新讀一次
  const ids = d => ((d && d.items) || []).map(x => x.user.id).join(), top = ids(S.daily) !== ids(daily), cur = personEl() && S.deck.cards[0];
  if (cur) deck.cards = [cur].concat(deck.cards.filter(c => c.id !== cur.id));
  Object.assign(S, { daily, match, likes, deck, explore, scripts, works, feed, cont, chats });
  if (cur) return paintHud(); if (V.route === 'persona' && V.ptab === 'overview') { checkDigest(); return; }
  if (!['home', 'scripts', 'chat', 'match'].includes(V.route) || V.mview || /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return;
  render(); const r = top && $('.mtop'); if (r) r.scrollLeft = 0;
}
const TURN = DAY.watch(newDay);
A.htab = v => { V.htab = V.htab === v ? '' : v; render(); };
A.dayGo = i => { const c = $('.dayc'), e = c && c.children[+i]; if (e) c.scrollTo({ left: e.offsetLeft - c.children[0].offsetLeft, behavior: calm() ? 'auto' : 'smooth' }); };
const mCards = () => S.match.results.concat(S.deck.cards, S.explore || [], S.likes.map(x => x.user), S.daily ? S.daily.items.map(x => x.user) : [], V.mview ? [V.mview.c] : []);
A.dailyOpen = async id => { V.mmain = 'top'; V.mopen = ''; go('match'); A.mview(id); };
A.mview = id => {
  const c = mCards().find(x => x.id === id); if (!c) return; const v = $('#view'), r = $('.mtop'), m = S.likes.concat(S.daily ? S.daily.items : []).some(x => x.user.id === id && x.status === 'matched');
  V.mopen = ''; V.mview = { c, status: m ? 'matched' : c.action === 'like' ? 'liked' : 'none', top: v.scrollTop, left: r ? r.scrollLeft : 0 }; render(); v.scrollTop = 0; M.an($('.mperson'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 240 }); $('[data-a=mback]').focus({ preventScroll: true });
};
/* 回到剛才的位置 */
A.mback = () => { const o = V.mview; if (!o) return; V.mview = null; V.mopen = ''; render(); $('#view').scrollTop = o.top; const r = $('.mtop'); if (r) r.scrollLeft = o.left; const b = $(`#view [data-a=mview][data-v="${o.c.id}"]`); if (b) b.focus({ preventScroll: true }); };
A.mmain = async v => { V.mmain = v; V.mopen = ''; V.mview = null; $('#view').scrollTop = 0; render(); await refreshMatch(); if (V.route === 'match' && V.mmain === v && !V.mview) render(); };
A.mopen = id => {
  V.mopen = V.mopen === id ? '' : id; render(); const b = document.querySelector(`#view [data-a=mopen][data-v="${id}"]`); if (!b) return; b.focus({ preventScroll: true });
  /* 明細在照片下方展開，被懸浮按鍵擋住時才往下捲，但留著照片上的展開鍵 */
  const p = V.mopen && $('#view .copen'); if (p) { const v = $('#view'), r = v.getBoundingClientRect(), d = Math.min(p.getBoundingClientRect().bottom - r.bottom + 100, b.getBoundingClientRect().top - r.top - 150); if (d > 0) v.scrollTo({ top: v.scrollTop + d, behavior: calm() ? 'auto' : 'smooth' }); }
};
A.mact = async v => {
  if (V.busy) return; V.busy = true;
  try {
    const [id, act] = v.split('|'), c = mCards().find(x => x.id === id), r = await API.match.act(id, act); H.play(act);
    await refreshMatch(); const one = V.mview && V.mview.c.id === id && $('#view .mrec > .mperson'), leave = one && V.route === 'match' ? M.toss($('#view'), one, act === 'pass' ? -1 : 1) : null; if (V.mview && V.mview.c.id === id) A.mback(); V.mopen = '';
    if (V.route !== 'match') return;
    if (r.room_id) { if (leave) leave(); return await giftOpen(r, c); }
    if (r.status === 'matched') { S.chats = await API.chat.list(); V.sheet = { k: 'mutual', c }; $('#toast').classList.remove('show'); }
    render(); if (leave) leave();
    if (r.status === 'liked') toast(r.flower ? `已送花給${c.name}` : `已喜歡${c.name}。對方也喜歡你時就會配對成功`);
    if (r.status === 'passed') toast(`已略過${c.name}，7 天內不會再出現`);
  } finally { V.busy = false; }
};
/* ---------- 選擇、反悔、刷新 ----------
 * 只用按鍵選擇。按下後直接換下一位，不等伺服器回應；動作依序在背景送出，失敗時回到那一位 */
const personEl = () => V.route === 'match' && V.mmain === 'rec' && !V.mview ? $('#view .mrec > .mperson') : null;
/* 換人：回到最上面。out 是選完後卡片離開的方向，back 是反悔時回來的方向（-1 左、1 右），都沒有就是刷新 */
function swapPerson({ out, back } = {}) {
  const v = $('#view'), el = personEl(), leave = el && out ? M.toss(v, el, out) : null, was = el && back ? M.lift(v, el) : null; if (out || back) V.hold = performance.now() + M.DECK;
  const after = () => { if (leave) leave(); const n = back && personEl(); if (n) M.comeback(v, was, n, back); };
  if (!el || !S.deck.cards.length) { if (V.route === 'match') { render(); $('#view').scrollTop = 0; if (V.mmain === 'rec') M.stagger(document.querySelectorAll('.dend>*'), { step: 40 }); after(); } return; }
  const t = document.createElement('template'); t.innerHTML = deckCard(S.deck.cards[0]); const n = t.content.firstElementChild; el.replaceWith(n); $('#view').scrollTop = 0; paintHud(); FRAMES.sync();
  after(); if (!back) M.an(n, [out ? { transform: 'scale(.96)' } : { opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: out ? M.DECK : 240 });
}
function paintHud() {
  const h = $('#view .dhud'), a = $('#view .acts3'); if (h && S.deck.cards.length) h.innerHTML = deckHud();
  if (a && S.deck.cards.length) { const f = a.contains(document.activeElement) && document.activeElement.dataset.a + '|' + (document.activeElement.classList[0] || ''); a.innerHTML = deckActs(); if (f) { const [x, y] = f.split('|'), n = [...a.children].find(b => b.dataset.a === x && b.classList.contains(y)); if (n) n.focus({ preventScroll: true }); } }
  const dot = $('#view .mmain .dot'), n = (S.likes || []).filter(x => x.status === 'pending').length; if (dot) { dot.hidden = !n; dot.textContent = n; dot.setAttribute('aria-label', n + ' 位'); }
}
/* 一段時間沒有新動作，再更新「喜歡我」與首頁用的清單 */
let softT = 0; const soft = () => { clearTimeout(softT); softT = setTimeout(async () => { await V.mq; const [m, l] = await Promise.all([API.match.list(), API.match.likedMe()]).catch(() => []); if (!m) return; S.match = m; S.likes = l; if (personEl()) paintHud(); }, 400); };
const queue = f => (V.mq = (V.mq || Promise.resolve()).then(f, f));
A.mswipe = act => {
  const d = S.deck; if (!personEl() || !d.cards.length || V.dealing || performance.now() < (V.hold || 0)) return;   // 卡片還在離開時不收下一次，免得連按誤略過下一位
  const c = d.cards.shift(), x = (H.play(act), { user: c, action: act === 'pass' ? 'pass' : 'like', flower: act === 'flower', status: 'pending' }); d.done.push(x); V.mopen = ''; swapPerson({ out: act === 'pass' ? -1 : 1 });
  M.an($(`#view .acts3 .${act} svg`), [{ transform: 'scale(1.35)' }, { transform: 'none' }], { ...M.SP.pop });
  queue(async () => {
    try {
      const r = await API.match.act(c.id, act, 'deck'); x.status = r.status;
      if (r.room_id) { if (V.route === 'match' && !V.sheet) return await giftOpen(r, c).catch(failToast); S.chats = await API.chat.list(); }   // 已經離開配對頁就不拉回來
      if (r.status === 'matched') { [S.chats, S.likes] = await Promise.all([API.chat.list(), API.match.likedMe()]); if (V.route === 'match' && !V.sheet) { V.sheet = { k: 'mutual', c }; $('#toast').classList.remove('show'); renderSheet(); } }
      else if (r.flower) toast(`已送花給${c.name}`);
      if (personEl()) paintHud();
    } catch (e) { console.error(e); d.done = d.done.filter(y => y !== x); d.cards.unshift(c); if (V.route === 'match') render(); toast('沒有送出成功，請再試一次'); }
  });
  soft();
};
/* 反悔與刷新先確認。等前一個選擇送完再問，避免確認時才發現已經配對成功 */
const undoable = () => {
  const x = S.deck && lastDone(); if (!x) return toast('還沒有可以反悔的對象');
  if (x.status === 'matched') return toast(`你和${x.user.name}已經配對成功，不能反悔`);
  if (x.talked) return toast(`你已經傳訊息給${x.user.name}，不能反悔`);
  return x;
};
/* 送花後直接進聊天室。對方早就喜歡我時已經配對成功，聊天室沒有則數限制 */
async function giftOpen(r, c) {
  S.chats = await API.chat.list(); await openChat(r.room_id);
  if (r.status === 'matched') duoPop(c.name, c.hue, `你和${c.name}配對成功`);
  refreshMatch().catch(e => console.warn(e.message));
}
A.giftOpen = async id => { S.chats = await API.chat.list(); if (!S.chats.some(c => c.id === id)) return toast('這間聊天室已經關閉'); await openChat(id); };
/* 收花的人在聊天室略過。不會告訴對方 */
A.giftPass = async id => { const c = V.chat && V.chat.meta; if (!c || !c.flower) return; await API.match.act(id, 'pass'); H.play('pass'); S.chats = await API.chat.list(); await refreshMatch(); go('chat'); toast(`已略過${c.name}，7 天內不會再出現`); };
const ACTED = { pass: '略過', like: '喜歡' };
SHEETS.mundo = s => `<h3>回到上一位？</h3><p class="small">會回到${esc(s.x.user.name)}，並取消你剛才的「${s.x.flower ? '送花' : ACTED[s.x.action] || '選擇'}」。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="mundoOk">確定反悔</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
SHEETS.mnext = () => `<h3>換一組新的人？</h3><p class="small">現在這一組會換掉，也不能再反悔剛才的選擇。還沒看的人之後會再出現。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="mnextOk">確定刷新</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
const askDeck = f => async () => { await V.mq; if (V.dealing || V.sheet || V.route !== 'match') return; const s = f(); if (s) { V.sheet = s; renderSheet(); } };
A.mundo = askDeck(() => { const x = undoable(); return x && { k: 'mundo', x }; });
A.mnext = askDeck(() => S.deck.more ? { k: 'mnext' } : toast('目前沒有其他符合條件的人可以換'));
const shut = () => { if (V.sheet) { V.sheet = null; renderSheet(); } };
/* 反悔：回到上一位，並撤銷剛才的選擇 */
A.mundoOk = async () => {
  shut(); if (V.dealing || !undoable()) return;
  V.dealing = true;
  try {
    await API.match.undo(); const d = S.deck, x = d.done.pop(); d.cards.unshift(Object.assign(x.user, { action: null, flower: false })); V.mopen = '';
    swapPerson({ back: x.action === 'pass' ? -1 : 1 }); H.play('tick'); soft();
  } catch (e) { console.error(e); toast(e.message && /反悔/.test(e.message) ? e.message : '沒有反悔成功，請再試一次'); await refreshMatch().catch(() => {}); if (V.route === 'match') render(); }
  finally { V.dealing = false; }
};
/* 刷新：換一組新的 10 位 */
A.mnextOk = async () => {
  shut(); if (V.dealing) return; V.dealing = true;
  try {
    await V.mq; const r = await API.match.nextDeck(); if (!r.changed) return toast('目前沒有其他符合條件的人可以換');
    S.deck = r; V.mopen = ''; if (V.route !== 'match') return; swapPerson();
    if (r.left) toast('換了新的一組，還沒看的人之後會再出現');
  } catch (e) { console.error(e); if (V.route === 'match') render(); toast('沒有換組成功，請再試一次'); }
  finally { V.dealing = false; }
};
SHEETS.mutual = s => `<div style="text-align:center">${duo(duoMe(66), av(s.c.name, s.c.hue, 66))}<p style="margin-top:12px;color:var(--blue);font-weight:700">配對成功</p><h3>你和${esc(s.c.name)}互相喜歡</h3><p class="mute small">${S.chats.some(c => c.userId === s.c.id && ['watch', 'assist'].includes(duoMode(c))) ? '你的 Twin 會先幫你開場，並標示自己是 AI。你隨時可以接手。' : '可以先聊聊，或用一本輕鬆的劇本開場，沒有壓力。'}</p></div>
  <div class="stack" style="margin-top:16px"><button class="btn block" data-a="inviteFrom" data-v="${esc(s.c.name)}|${s.c.hue}|chat">${ic('chat')}前往聊天室</button><button class="btn ghost block" data-a="inviteFrom" data-v="${esc(s.c.name)}|${s.c.hue}">${ic('clap')}邀請一起玩劇本</button><button class="btn line block" data-a="closeSheet">繼續看看</button></div>`;

/* 劇本 */
A.memDel = async id => { await API.rooms.removeMemory(id); S.memories = await API.rooms.memories(); render(); toast('已移除'); };
A.fanTap = (id, b) => { const el = b.closest('.fan'), i = [...el.children].indexOf(b), k = el.dataset.fan, pos = Math.round(V.fan[k]), o = Math.round(fanOff(i, pos, el.children.length)); if (!o) return A.openScript(id, b); fanTo(k, pos + o); };
A.openScript = async (id, el) => {
  const big = el && el.closest('.cwrap .cover'), was = V.route; if (big && (!(await MIRROR.ripple(big)) || V.route !== was || V.sheet)) return;   // 點大封面先起漣漪
  const src = M.pick(el && (el.closest('.cover') || el)); if (!(await ensureScript(id)).id) return toast('這部作品目前無法查看'); V.sheet = { k: 'script', id }; renderSheet(); API.scripts.viewed(id).catch(e => console.warn(e.message));
  const p = $('#sheet .panel'), po = p && p.querySelector('.poster'); if (!src || !po) return;
  const a = $('#app').getBoundingClientRect(), t = $('#app').clientHeight - p.offsetHeight; void a; src.to = { left: po.offsetLeft + 'px', top: t + po.offsetTop + 'px', width: po.offsetWidth + 'px', height: po.offsetHeight + 'px' };
  M.morph(src, po, [...p.children].slice(2));
};
A.fav = async (id, btn) => { const s = scriptById(id); s.fav = !s.fav; await API.scripts.fav(id, s.fav); toast(s.fav ? '已收藏《' + s.title + '》' : '已取消收藏'); render(); if (s.fav) { H.play('like'); fx(`[data-a=fav][data-v="${id}"] svg`, 'fx-heart', 700); FEEL.burst([...document.querySelectorAll(`[data-a=fav][data-v="${id}"]`)].pop(), '#ff8fab', 10); } void btn; };
/* 傳送貼圖、圖片與故事 */
async function sendRich(msg) { const C = V.chat; if (!C || giftFull(C.meta)) return; const back = giftUse(C.meta); let m; try { m = await API.chat.send(C.meta.id, msg); } catch (e) { back(); throw e; } if (giftFull(C.meta)) C.tray = ''; if (m && V.chat === C) { C.msgs.push(m); paintMsg(m, true); } else render(); }
A.trayToggle = () => { V.chat.tray = V.chat.tray ? '' : 'yao'; const i = $('#msg-in'); if (i) i.blur(); render(); };
A.tray = k => { V.chat.tray = k; render(); const g = $('.stk-grid'); if (g) g.scrollTop = 0; };
A.sendSticker = id => sendRich({ kind: 'sticker', sticker: id });
A.viewPic = url => { V.sheet = { k: 'picView', url }; renderSheet(); };
/* 重新繪製成 JPEG：縮小尺寸，同時去掉原檔的拍攝資訊 */
async function shrink(file, side = 1280, quality = .82) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/jpeg', quality)); return { blob, w: c.width, h: c.height, from: [im.naturalWidth, im.naturalHeight] };
  } finally { URL.revokeObjectURL(url); }
}
A.picSend = async (v, el) => {
  const p = V.sheet.pic, C = V.chat; el.disabled = true;
  try { const id = await API.chat.uploadImage(C.meta.id, p.blob); V.sheet = null; await sendRich({ kind: 'image', image: id, w: p.w, h: p.h }); } catch (e) { console.warn(e); el.disabled = false; toast('圖片沒有傳出去，請再試一次'); }
};
A.pickShare = id => { if (V.route === 'chatroom') { V.sheet = { k: 'shareScript', script: id }; return A.shareTo(V.chat.meta.id); } V.sheet = { k: 'shareScript', script: id }; renderSheet(); };
A.inviteFrom = async v => {
  const [name, hue, mode] = v.split('|');
  const id = await API.chat.openWith(name, +hue); S.chats = await API.chat.list();
  V.sheet = null;
  await openChat(id);
  if (mode !== 'chat') { V.sheet = { k: 'shareScript' }; renderSheet(); }
};

/* 聊天。還沒送出的字在離開時先記著，回來再放回輸入框，不小心滑到也不會不見；只記在這次打開的 App 裡 */
let drafts = {};
async function openChat(id) {
  closeChat();
  const meta = S.chats.find(c => c.id === id); if (!meta) return;
  const [msgs, mate] = await Promise.all([API.chat.messages(id), isDuo(meta) && meta.userId ? API.profile.of(meta.userId).catch(() => null) : null]); await Promise.all(msgs.filter(m => m.script).map(m => ensureScript(m.script)));
  V.chat = { meta, msgs, typing: false, topics: mate ? mate.topics || [] : [] }; await STORIES.loadChat(V.chat);
  V.chat.unsub = API.realtime.subscribe('chat:' + id, e => {
    if (!V.chat || V.chat.meta.id !== id) return;
    if (e.type === 'closing' || e.type === 'closed') return STORIES.onRoom(e).catch(console.error);
    if (e.type === 'typing') V.chat.typing = true;
    if (e.type === 'invite') V.chat.msgs.forEach(m => { if (m.invite_id === e.invite_id) { m.status = e.status; m.room_id = e.room_id; } });
    if (e.type === 'message') { V.chat.typing = false; V.chat.msgs.push(e.msg); if (V.route === 'chatroom') { H.play('tick'); const t = isDuo(V.chat.meta) && $('.chead .grow'); if (t) t.innerHTML = pairHead(V.chat.meta, V.chat.msgs); paintMsg(e.msg, true); M.ring($('.chead .tav'), 'twinout'); } return; }
    if (V.route === 'chatroom') { render(); if (e.type === 'typing') M.an($('.typing'), [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200 }); }
  });
  API.chat.read(id); meta.unread = 0;
  if (isDuo(meta) && !meta.closing_at && duoMode(meta) === 'watch') API.chat.twinMode(id, 'watch');
  V.route = 'chatroom'; render();
  const inp = $('#msg-in'); if (inp && !inp.disabled && drafts[id]) inp.value = drafts[id]; if (inp && !inp.disabled && matchMedia('(min-width:700px)').matches) inp.focus();
}
/* 對方回應送花，或我回應對方的花：配對成功，聊天室解除限制 */
API.realtime.subscribe('matches', async e => {
  if (!S.user || e.type !== 'matched') return; const here = () => V.chat && V.chat.meta.id === e.room_id && V.route === 'chatroom';
  if (V.chat && V.chat.meta.id === e.room_id) V.chat.meta.flower = null; S.chats = await API.chat.list(); await refreshMatch();
  if (here()) { render(); return duoPop(e.name, V.chat.meta.hue, `你和${e.name}配對成功，可以繼續聊天了`); } if (['chat', 'match'].includes(V.route) && !V.sheet) render();
  toast(`你和${e.name}配對成功`);
});
function closeChat() {
  if (!V.chat) return; const typed = V.route === 'chatroom' && $('#msg-in'); if (typed && !typed.disabled) drafts[V.chat.meta.id] = typed.value; if (V.chat.unsub) V.chat.unsub(); const gift = V.chat.meta.flower; V.chat = null;
  if (gift) refreshMatch().then(() => { if (V.route === 'match' && !V.sheet && !V.mview) render(); }).catch(e => console.warn(e.message));   // 傳過訊息後就不能反悔送花
  API.chat.list().then(l => { S.chats = l; if (V.route === 'chat' && !V.sheet) render(); }).catch(console.error);   // 更新列表上的最後一則訊息
}
A.openChat = id => openChat(id);
/* 破冰話題只放進輸入框，由本人改過再送出 */
A.ice = t => { const i = $('#msg-in'); i.value = `看到你喜歡聊「${t}」，想聽你說說。`; i.focus(); };
A.quickSend = async t => { if (!V.chat) return; return sendText(t); };
/* 換成誰回覆：從那一行右邊的按鍵，或模式面板。圈圈從原本的人移到接手的人。打到一半的字先留著，換回可以輸入的模式時還在 */
A.twinMode = async m => {
  const c = V.chat.meta, sheet = V.sheet && V.sheet.k === 'pairMode'; if (duoOn({ mode: m }) && twinStopped()) return toast('Twin 已暫停，先到 Twin 設定恢復運作'); if (duoMode(c) === m) return sheet ? A.closeSheet() : undefined;
  const was = twinAllState(); await API.chat.twinMode(c.id, m); const i = V.chat && V.chat.meta === c && $('#msg-in'), w = $('.chbar .wr'), x = w && [w.offsetLeft, w.offsetWidth]; if (i) drafts[c.id] = i.value;
  c.mode = m; const live = S.chats.find(x => x.id === c.id); if (live) live.mode = m; const now = tallSync(); if (sheet) V.sheet = null; render(); if (!V.chat || V.chat.meta !== c) return;
  const n = $('#msg-in'), b = $(sheet ? '.cb-mode' : '.cb-act') || $('.cb-mode'); if (n && !n.value && drafts[c.id]) n.value = drafts[c.id]; if (b) b.focus({ preventScroll: true });
  if (x && $('.chbar .wr')) M.handoff($('.chbar .wr'), ...x); ['.cb-mode b', '.cb-act b', '.chead .grow', '.chead .pav'].forEach(q => M.an($(q), [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'linear' }));
  toast({ watch: '旁觀中，由 Twin 代聊', assist: '你的補充只會給自己的 Twin', takeover: '已接管，由你回覆', paused: 'Twin 已暫停' }[m] + (now !== was ? `。總設定變成「${tallName()}」` : ''));
};
/* 各聊天室一致時記住全開或全關，新配對照這個設定 */
function tallSync() { const x = twinAllState(); if (x !== 'mix') S.twin.autoChat = x === 'on'; return x; }
A.twinTold = async () => { S.twin.told = true; render(); await API.twin.save(S.twin); };
A.twinAllOpen = async () => { S.chats = await API.chat.list(); V.sheet = { k: 'twinAll' }; renderSheet(); };
A.twinAll = k => {
  const now = twinAllState(); if (k === 'mix') { V.sheet = { k: 'twinAll', hint: true }; renderSheet(); const b = $('#sheet .tlist .sw'); if (b) b.focus(); return; }
  if (k === now) { V.sheet = { k: 'twinAll' }; return renderSheet(); }
  if (duoRooms().length) { V.sheet = { k: 'twinAllOk', to: k }; return renderSheet(); } return A.twinAllDo(k);
};
A.twinAllDo = async k => { await API.chat.twinAll(k === 'on'); S.twin.autoChat = k === 'on'; S.chats = await API.chat.list(); V.sheet = { k: 'twinAll' }; render(); toast(k === 'on' ? '已全開，所有個人聊天室由 Twin 代聊' : '已全關，所有個人聊天室由你回覆'); };
A.twinRoom = async id => { const c = S.chats.find(x => x.id === id), was = twinAllState(); c.mode = duoOn(c) ? 'takeover' : 'watch'; await API.chat.twinMode(id, c.mode); const now = tallSync(); V.sheet = { k: 'twinAll' }; render(); const b = $(`#sheet .tlist [data-v="${id}"]`); if (b) b.focus(); if (now !== was) toast(`總設定變成「${tallName()}」`); };

/* ---------- 工具 ---------- */
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* 內嵌頁面（例如手機 App 裡的瀏覽器）常會擋下 navigator.clipboard，或一直不回應，所以先用選取文字的方式同步複製，再試剪貼簿介面。
   兩種都失敗時，把畫面上的文字選起來，讓使用者直接按系統的「複製」 */
function copyNow(t) {
  const a = document.createElement('textarea'), was = document.activeElement; a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px';
  let ok = false; try { document.body.append(a); a.focus({ preventScroll: true }); a.select(); a.setSelectionRange(0, t.length); ok = document.execCommand('copy'); } catch (e) { console.warn(e); }
  a.remove(); if (was && was.focus) was.focus({ preventScroll: true }); return ok;
}
async function copy(t) {
  let ok = copyNow(t);
  if (!ok) { try { ok = await Promise.race([navigator.clipboard.writeText(t).then(() => true), sleep(1500).then(() => false)]); } catch (e) { ok = false; } }
  if (ok) return toast('已複製');
  const el = [...document.querySelectorAll('pre.prompt, input[readonly]')].find(x => (x.value || x.textContent) === t);
  if (el) { if (el.select) { el.focus(); el.select(); } else { const r = document.createRange(), g = getSelection(); r.selectNodeContents(el); g.removeAllRanges(); g.addRange(r); el.scrollIntoView({ block: 'nearest' }); } }
  toast(el ? '這個環境不允許自動複製，已幫你選取文字，請按「複製」' : '無法自動複製，請長按文字手動複製');
}

/* ---------- 表單送出 ---------- */
const F = {};
const isEmail = v => /^\S+@\S+\.\S+$/.test(v || '');
F.auth = async (form) => {
  const d = Object.fromEntries(new FormData(form)), su = V.authMode === 'signup', btn = form.querySelector('[type=submit]');
  form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid')); $('#au-err').textContent = '';
  const bad = (id, t) => { const i = $(id); i.setAttribute('aria-invalid', 'true'); i.focus(); $('#au-err').textContent = t; };
  if (su && !(d.name || '').trim()) return bad('#au-name', '請輸入暱稱'); if (su && RANGE.nameErr(d.name)) return bad('#au-name', RANGE.nameErr(d.name));
  if (!isEmail(d.email)) return bad('#au-email', '請輸入有效的 Email');
  if ((d.password || '').length < 8) return bad('#au-pw', '密碼至少需要 8 個字元');
  btn.disabled = true;
  try {
    const r = su ? await API.auth.signup({ name: d.name.trim(), email: d.email, password: d.password }) : await API.auth.login({ email: d.email, password: d.password });
    S.user = r.user; await loadAll(); V.auEmail = '';
  } catch (e) { console.error(e); $('#au-err').textContent = su ? '沒有註冊成功，請再試一次' : '沒有登入成功，請確認 Email 和密碼'; btn.disabled = false; return; }
  if (su) startOb(0); else { go('home'); openShare(); }
};
F.forgot = async form => {
  const email = form.elements.namedItem('email').value.trim();
  if (!isEmail(email)) { $('#fp-err').textContent = '請輸入有效的 Email'; return; }
  await API.auth.forgot(email); V.sheet = { k: 'forgot', done: true, mock: API.isMock }; renderSheet();
};
F.quick = async (form) => {
  const d = Object.fromEntries(new FormData(form)); d.age = wholeOf(d.age);
  if (showWhole($('#q-age'), $('#q-err'), wholeErr('age', d.age))) return;
  Object.keys(d).forEach(k => { const f = field(k); if (f.id) f.value = String(d[k]).trim(); });
  S.persona = await API.persona.save(S.persona);
  const match = refreshMatch().catch(e => console.error(e)); if (!await playGen(makePersona, !hasPersona())) return personaStep('skipped');
  await match; if (V.ob.solo) toast('Persona 已建立，可以隨時修改'); await personaStep('done');
};
F.obCustom = form => { const v = form.elements.namedItem('t').value.trim(); if (!v) return; V.ob.picks[v] = true; if (!V.ob.custom.includes(v)) V.ob.custom.push(v); render(); };
F.field = async (form) => {
  const f = field(form.dataset.v), el = form.querySelector('#ef-val'), val = WHOLE[f.id] ? wholeOf(el.value) : el.value.trim();
  if (WHOLE[f.id] && showWhole(el, $('#ef-err'), wholeErr(f.id, val))) return;
  const old = f.value, op = f.priv; f.value = val; if (V.sheet.priv) f.priv = V.sheet.priv;
  S.persona = await API.persona.save(S.persona); await refreshMatch(); V.sheet = null; render(); toast('已儲存，權限立即生效'); setTimeout(() => savedField(f.id, old !== val, op !== f.priv && f.priv), M.T.exit);
};
/* 儲存成功後才播：資料列出現一個星點，權限改變時圖示旁的光環往外、往內或收攏 */
function savedField(id, changed, priv) {
  if (calm()) return; const row = document.querySelector(`#view .frow[data-v="${id}"],#view .info[data-v="${id}"]`); if (!row) return;
  if (changed) { const b = row.querySelector('b'); if (b) { b.classList.add('spark'); setTimeout(() => b.classList.remove('spark'), 1000); } Object.entries(PARTS).forEach(([k, p]) => { if (p.includes(id)) B3.lit(k); }); }
  if (priv) M.ring(row.querySelector('.pv svg,.pi'), priv);
}
F.twinName = async form => { S.twin.name = Array.from(form.elements.namedItem('n').value.replace(/\s+/g, ' ').trim()).slice(0, 12).join(''); await API.twin.save(S.twin); V.sheet = null; render(); toast('已改名為「' + twinName() + '」'); };
F.report = async form => {
  const reason = form.elements.namedItem('reason').value, details = form.elements.namedItem('details').value.trim();
  if (!reason || !V.sheet || !V.sheet.userId) return;
  const s = V.sheet, sent = form.querySelector('[type=submit]'); sent.disabled = true; let result;
  try { result = await API.safety.report(s.userId, reason, details); } catch (e) { sent.disabled = false; throw e; }
  if (s.card) { try { await refreshMatch(); } catch (e) { console.warn(e.message); } }
  if (V.sheet === s) V.sheet = null; renderSheet();
  if (s.card && V.route === 'match') { V.mopen = ''; if (V.mview) { if (V.mview.c.id === s.userId) A.mback(); } else if (personEl()) swapPerson(); else render(); }
  toast(API.isMock ? `檢舉已存於本機（${result.receipt}）` : '檢舉已送出');
};
F.send = async (form) => {
  const t = form.elements.namedItem('t').value.trim(); if (!t || !V.chat) return;
  form.elements.namedItem('t').value = ''; const p = sendText(t); const inp = $('#msg-in'); if (inp) inp.focus(); return p;
};
/* 先出現在畫面上並標示傳送中；伺服器收下才改成已送出，失敗會留在原地讓人重試 */
/* 按下就先算一則，連續送出才不會超過；沒送成功就還回去。實際則數由後端檢查 */
function giftUse(c) { const f = c.flower; if (!gave(c)) return () => {}; f.sent++; return () => { f.sent--; }; }
async function sendText(t, again) {
  if (giftFull(V.chat.meta)) return toast('對方回應後才能繼續聊天'); const back = giftUse(V.chat.meta); if (giftFull(V.chat.meta)) V.chat.tray = '';
  const C = V.chat, m = again || { t, me: true, who: isDuo(C.meta) ? C.meta.mode === 'assist' ? 'note' : 'me' : undefined, time: '' }; m.st = 'sending'; H.play('tap'); if (!again) C.msgs.push(m); paintMsg(m, !again);
  try { const r = await API.chat.send(C.meta.id, { t }); if (r) Object.assign(m, r); else { C.msgs.splice(C.msgs.indexOf(m), 1); } m.st = 'sent'; if (isTwin(C.meta)) HINTS.did('twin'); } catch (e) { back(); m.st = 'fail'; console.warn(e); }
  if (V.chat === C && V.route === 'chatroom') { render(); if (m.st === 'fail') M.shake($('.bub .retry') && [...document.querySelectorAll('.bub .retry')].pop().closest('.bub')); }
}
A.resend = i => { const m = V.chat && V.chat.msgs[+i]; if (m && m.st === 'fail') return sendText(m.t, m); };
/* 重畫聊天室後，只有新的這一則會動 */
function paintMsg(m, fresh) { if (fresh && V.chat && $('.msgs')) V.chat.pop = { m, pos: [...$('.msgs').children].map(x => x.getBoundingClientRect().top), t: performance.now() }; render(); }
/* 動到一半又重畫（例如伺服器剛好收下訊息）時，從原本的進度接著播 */
function popMsg() { const C = V.chat, p = C && C.pop, l = $('.msgs'); if (!p || !l) return; const at = performance.now() - p.t, m = p.m; if (at > 420) { C.pop = null; return; } M.bubble(l, [...l.children].filter(x => !x.classList.contains('keepr'))[C.msgs.indexOf(m)], p.pos, !!(m.me || m.who === 'me' || m.who === 'note' || m.who === 'mine'), at); }

/* ---------- 輸入與變更 ---------- */
const I = {
  rateText: el => { V.rate.t = el.value; },
  crText: el => { V.cr.ans[V.cr.qs[V.cr.i].id] = el.value; },
  q: el => { V.q = el.value; const pos = el.selectionStart; render(); const n = $('#s-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } },
  idealRange: el => {
    const [id, k] = cut(el.dataset.v), c = icond(id), d = idef(id), box = el.closest('.dual'), two = box.querySelectorAll('input'); let v = +el.value;
    v = k === '0' ? Math.min(v, +two[1].value) : Math.max(v, +two[0].value); el.value = v; el.setAttribute('aria-valuetext', rangeAt(d, v));
    c.min_value = +two[0].value; c.max_value = +two[1].value;
    const nums = el.closest('.ictl').querySelectorAll('.inum input'); nums[0].value = c.min_value; nums[1].value = c.max_value; paintAny(d, c, el.closest('.ictl'));
    paintDual(box); touchIdeal(id);
  },
  idealSearch: el => { const id = el.dataset.v; V.iq[id] = el.value; $('#tags-' + id).innerHTML = tagList(idef(id), icond(id)); },
  idealText: el => { icond(el.dataset.v).selected_value = el.value; touchIdeal(el.dataset.v); },
  idealStrict: el => { idraft().strict = +el.value; touchIdeal(); }
};
const CH = {
  iwPick: el => { V.sheet.on[el.dataset.v] = el.checked; const n = Object.values(V.sheet.on).filter(Boolean).length, b = $('[data-a=iwApply]'); b.disabled = !n; b.textContent = `套用勾選的 ${n} 項`; },
  chatPic: async el => {
    const f = el.files && el.files[0]; if (!f) return; if (!/^image\//.test(f.type) || f.size > 25e6) return toast(f.size > 25e6 ? '圖片太大，請選 25 MB 以下的檔案' : '請選擇圖片檔');
    try { const pic = await shrink(f); if (!V.chat) return; V.sheet = { k: 'picSend', pic, url: URL.createObjectURL(pic.blob) }; renderSheet(); } catch (e) { console.warn(e); toast('這張圖片無法讀取，請換一張'); } finally { el.value = ''; }
  },
  /* 數字輸入在離開欄位時才整理：超出範圍取邊界，最小大於最大時把另一端一起帶過去。
   * 只更新這個條件的元件，不整頁重畫，避免打完字直接點按鈕時點不到 */
  idealNum: el => {
    const [id, k] = cut(el.dataset.v), d = idef(id), c = icond(id), wrap = el.closest('.ictl'), two = wrap.querySelectorAll('.dual input');
    let a = +two[0].value, b = +two[1].value;
    if (el.value !== '') { const v = Math.min(d.max, Math.max(d.min, Math.round(+el.value))); if (k === '0') { a = v; b = Math.max(b, v); } else { b = v; a = Math.min(a, v); } }
    else if (!hasValue(d, c)) return;
    else if (k === '0') a = d.min; else b = d.max;
    two[0].step = two[1].step = 1; two[0].value = a; two[1].value = b; c.min_value = a; c.max_value = b;
    const nums = wrap.querySelectorAll('.inum input'); nums[0].value = a; nums[1].value = b; paintAny(d, c, wrap);
    const box = wrap.querySelector('.dual'); paintDual(box); touchIdeal(id);
  },
  idealSelect: el => { icond(el.dataset.v).selected_value = el.value; touchIdeal(el.dataset.v); },
  twinVal: el => { const k = el.dataset.v; S.twin[k] = +el.value; API.twin.save(S.twin); render(); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.closest('#nav')) V.fromSc = '';
  const f = V.fromSc && el.matches(scOwnBack) ? A.scBack : A[el.dataset.a]; if (!f) return;
  e.preventDefault(); Promise.resolve(f(el.dataset.v, el)).catch(er => { console.error(er); toast('發生錯誤，請再試一次'); });
});
document.addEventListener('submit', e => {
  const f = F[e.target.dataset.s]; if (!f) return;
  e.preventDefault(); Promise.resolve(f(e.target, e)).catch(er => { console.error(er); toast('發生錯誤，請再試一次'); });
});
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && I[el.dataset.i]) I[el.dataset.i](el); });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && CH[el.dataset.c]) CH[el.dataset.c](el); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.dataset && e.target.dataset.i === 'idealSearch') { e.preventDefault(); A.idealTagAdd(e.target.dataset.v); }
  if (e.key === 'Escape' && V.sheet) A.closeSheet(); });
addEventListener('hashchange', () => { if (/^#(share|story|series)=/.test(location.hash)) return openShare(); const h = location.hash.slice(1); if (S.user && NAV.some(n => n[0] === h) && h !== V.route) go(h); });

A.genSkip = () => { const g = V.pg; if (g.err || g.skip) return; g.skip = true; $('.pgen .obskip').hidden = true; g.skipNow(); };
A.genPick = v => V.pg.pick(v);
/* 評價 */
async function loadReviews(id, sort) {
  const d = await API.reviews.list(id, sort); d.sort = sort; d.from = V.rv && V.rv.script.id === id ? V.rv.from : V.route === 'studio' ? 'studio' : 'scripts';
  d.insight = d.script.mine ? await API.reviews.insight(id) : null; if (d.can_review && !(V.rate && V.rate.id === id && V.route === 'reviews')) startRate(id, d.mine); V.rv = d;
}
A.reviewsOpen = async id => { if (V.rv && V.route !== 'reviews') V.rv = null; try { await loadReviews(id, 'new'); lastRoute = null; go('reviews'); } catch (e) { failToast(e); } };
A.reviewsBack = () => { const r = V.rv; go(r.from); if (r.from === 'scripts') A.openScript(r.script.id); };
A.reviewSort = async k => { await loadReviews(V.rv.script.id, k); render(); };
A.reviewHelp = async id => { const r = V.rv.items.find(x => x.review_id === id); await API.reviews.helpful(id, !r.marked); r.helpful += r.marked ? -1 : 1; r.marked = !r.marked; render(); };
A.reviewReport = id => { V.sheet = { k: 'reviewReport', id }; renderSheet(); };
A.mateStar = async v => { const R = V.sum, m = R.mate, old = m.stars, paint = () => { const el = $('#mrate'); if (el) { el.innerHTML = mateForm(); const b = $(`#mrate [data-v="${m.stars || v}"]`); if (b) b.focus({ preventScroll: true }); } FRIENDS.paint(); }; m.stars = +v; paint(); fx('#mrate .on svg', 'fx-star', 900); try { await API.playmatch.ratePlayer(R.session, +v); } catch (e) { m.stars = old; if (V.sum === R) paint(); failToast(e); } };
let rateQ = Promise.resolve();
const quickRate = r => { rateQ = rateQ.then(async () => { try { await API.reviews.submit(r.id, { overall_rating: r.o, ratings: r.a, comment_text: r.t }); r.had = true; } catch (e) { if (!r.had) r.o = 0; failToast(e); } if (V.rate === r && !r.done) { const el = $('#rate [role=status]'); if (r.had && el) el.textContent = '已送出'; else paintRate(); } refreshScripts(); }); };
A.star = v => { const [k, n] = v.split('|'); const m = $('#rate .ratemore'); V.rate.more = !!(m && m.open); if (k === 'overall') V.rate.o = +n; else V.rate.a[k] = +n; paintRate(); if (V.rate.quick && k === 'overall') quickRate(V.rate); const el = $(`#rate [data-v="${v}"]`); if (el) el.focus({ preventScroll: true }); fx(`#rate [data-v^="${k}|"].on svg`, 'fx-star', 900); if (k === 'overall' && +n === 5) { H.play('ok'); FEEL.burst(el, '#f3c55b', 16); } };
A.rateAgain = () => { V.rate.done = false; V.rate.had = true; paintRate(); };
F.review = async () => {
  const r = V.rate; try { await API.reviews.submit(r.id, { overall_rating: r.o, ratings: r.a, comment_text: r.t }); r.done = true; await refreshScripts(); if (V.route === 'reviews') { await loadReviews(r.id, V.rv.sort); render(); } else paintRate(); toast(r.had ? '評價已更新' : '評價已送出'); } catch (e) { failToast(e); }
};
F.reviewReport = async form => { const v = form.elements.namedItem('reason').value; if (!v) return; await API.reviews.report(V.sheet.id, v); V.sheet = null; await loadReviews(V.rv.script.id, V.rv.sort); render(); toast(API.isMock ? '檢舉已記錄（原型不會送審）' : '檢舉已送出，等待人工審核'); };
SHEETS.reviewReport = () => `<h3>檢舉這則評論</h3><p class="small mute">會由人工審核，不會自動移除。</p><form data-s="reviewReport" class="stack" style="margin-top:12px"><label class="f" for="rr-r">檢舉原因</label><select class="inp" id="rr-r" name="reason" required><option value="">請選擇</option><option>灌水或不實評價</option><option>騷擾或攻擊</option><option>透露劇情結局</option><option>包含個人資料</option><option>其他</option></select><button class="btn block" type="submit">送出檢舉</button></form>`;
/* 創作與授權 */
const failToast = e => { console.warn(e.message); H.play('no'); toast(/^API /.test(e.message) ? '沒有完成，請再試一次' : e.message); };
A.deriveOpen = async id => { try { V.dv = await API.scripts.lineage(id); S.other[id] = V.dv.script; [...V.dv.ancestors, ...V.dv.derivatives].forEach(x => { S.other[x.id] = x; }); lastRoute = null; go('derive'); } catch (e) { failToast(e); } };
A.deriveBack = () => { const id = V.dv.script.id, mine = V.dv.script.mine; if (mine) return go('studio'); go('scripts'); A.openScript(id); };
/* AI 生成的劇本內容已經固定，封面、背景音樂與介面風格隨時可以換 */
A.dressWork = async id => { V.ed = { w: await API.scripts.get(id), dress: {} }; V.sheet = null; lastRoute = null; go('edit'); };
F.workDress = async () => { const e = V.ed; try { await API.scripts.update(e.w.id, e.dress); await STUDIO.syncLicense(e.w.id); await refreshScripts(); A.editBack(); toast('已儲存'); } catch (err) { failToast(err); } };
A.editWork = async id => { if (scriptById(id).engine === 'ai') return A.stRevise(id); const [w, story] = await Promise.all([API.scripts.get(id), API.scripts.story(id)]); V.ed = { w, story, dress: {} }; V.sheet = null; lastRoute = null; go('edit'); };
A.editBack = () => go('studio');
A.manage = id => { V.sheet = { k: 'manage', id }; renderSheet(); };
A.licOpen = id => { const w = scriptById(id); V.sheet = { k: 'license', id, lic: w.license_policy, share: w.share_permission, lim: { hide_candidates: false, hide_profiles: false, ...w.match_limits } }; renderSheet(); };
A.licPick = v => { V.sheet.lic = v; renderSheet(); };
A.licLim = k => { V.sheet.lim[k] = !V.sheet.lim[k]; renderSheet(); };
A.licShare = () => { V.sheet.share = !V.sheet.share; renderSheet(); };
A.licSave = async pub => {
  const s = V.sheet;
  try { await API.scripts.update(s.id, { license_policy: s.lic, share_permission: s.share, match_limits: s.lim }); if (pub) await API.scripts.publish(s.id); await STUDIO.syncLicense(s.id); await refreshScripts(); go('studio'); toast(pub ? '已公開到劇本庫' : '已儲存設定'); } catch (e) { failToast(e); }
};
A.delist = async id => { try { await API.scripts.delist(id); await STUDIO.syncLicense(id); await refreshScripts(); V.sheet = null; render(); toast('已從公開劇本庫下架'); } catch (e) { failToast(e); } };
A.draftDel = async id => { try { const ai = scriptById(id).engine === 'ai'; await API.scripts.removeDraft(id); if (ai) await STUDIO.removeWork(id); await refreshScripts(); V.sheet = null; go('studio'); toast('草稿已刪除'); } catch (e) { failToast(e); } };
A.readScript = async (id, el, only) => { try { const w = await ensureScript(id); return await STUDIO.read(w, !!only); } catch (e) { failToast(e); } };
A.readBack = () => { const r = V.rd; go(r.only && r.from !== 'series' ? 'home' : r.from); if (!r.only && r.from !== 'studio') A.openScript(r.w.id); };
A.shareSheet = id => { V.sheet = { k: 'shareLink', id, links: {} }; renderSheet(); };
A.mkLink = async type => { const s = V.sheet; try { const l = await API.scripts.shareLink(s.id, type); s.links[type] = l; renderSheet(); } catch (e) { failToast(e); } };
A.cpLink = type => copy(linkUrl(V.sheet.links[type]));
A.rvLink = async type => { await API.scripts.revokeLink(V.sheet.links[type].token); delete V.sheet.links[type]; renderSheet(); toast('連結已撤銷'); };
A.tdOpen = id => { V.sheet = { k: 'takedown', id, scope: id ? 'single' : 'all' }; renderSheet(); };
A.tdScope = v => { const t = $('#td-r'); V.sheet.reason = t ? t.value : ''; V.sheet.scope = v; renderSheet(); };
F.takedown = async form => {
  const s = V.sheet, reason = form.elements.namedItem('reason').value.trim(); if (!reason) { $('#td-e').textContent = '請寫下申請原因'; return; }
  try { await API.scripts.requestTakedown(V.dv.script.id, s.id, s.scope, reason); await A.deriveOpen(V.dv.script.id); toast(API.isMock ? '申請已記錄（原型不會送審）' : '申請已送出，等待平台審核'); } catch (e) { failToast(e); }
};
F.work = async (form, ev) => {
  const e = V.ed, d = { title: form.elements.namedItem('title').value, desc: form.elements.namedItem('desc').value, tale: Object.fromEntries(['bg', 'opening', 'goal'].map(k => [k, form.elements.namedItem(k).value])) }, then = ev && ev.submitter && ev.submitter.value;
  if (form.elements.namedItem('think')) d.think_seconds = +form.elements.namedItem('think').value;
  const by = form.elements.namedItem('decide'); if (by) Object.assign(d.tale, by.value === 'both' ? { decision: 'both' } : { decision: 'one', decider: by.value }); Object.assign(d, e.dress);
  try {
    e.w = await API.scripts.update(e.w.id, d); e.story = await API.scripts.story(e.w.id); e.dress = {}; await refreshScripts();
    if (then === 'play') return A.startRoom(e.w.id + '|player');
    render(); if (then === 'publish') A.licOpen(e.w.id); else toast('已儲存');
  } catch (err) { failToast(err); }
};
const linkUrl = l => location.href.split('#')[0] + '#share=' + l.token;
Object.assign(SHEETS, {
  manage: s => { const w = scriptById(s.id), st = w.publication_status, r = w.rights; return `<h3>${esc(w.title)}</h3><p class="small mute">${STATUS[st]}・${LICENSE[r.effective_license][0]}</p><div class="stack" style="margin-top:14px">
    ${st === 'violation' ? '<p class="note">這部作品因違規下架，不能體驗、衍生或分享。</p>' : `<button class="btn block" data-a="editWork" data-v="${w.id}">${ic('edit')}${w.engine === 'ai' ? '調整並重新生成' : '編輯'}</button>${w.engine === 'ai' ? `<button class="btn line block" data-a="dressWork" data-v="${w.id}">${ic('photo')}換封面、背景、音樂和介面</button>` : ''}`}
    <div class="tri fill">${[st === 'violation' ? null : [w.engine === 'ai' ? 'openScript' : 'startRoom', w.id + (w.engine === 'ai' ? '' : '|player'), 'play', '試玩'], ['readScript', w.id, 'book', '閱讀'], st === 'violation' ? null : ['licOpen', w.id, 'lock', '授權與發布'], ...(st === 'draft' ? [] : [['reviewsOpen', w.id, 'star', '評價與回饋'], ['deriveOpen', w.id, 'branch', '衍生作品'], ['shareSheet', w.id, 'link', '分享', !r.share]]), st === 'violation' ? null : ['serFor', w.id, 'layers', '加入劇集']].filter(Boolean).map(([a, v, i, t, off]) => `<button data-a="${a}" data-v="${v}" ${off ? 'disabled' : ''}>${ic(i)}${t}</button>`).join('')}</div>
    ${st === 'draft' ? `<button class="btn danger block" data-a="draftDel" data-v="${w.id}">刪除草稿</button>` : ''}
    ${st === 'public' ? `<button class="btn line block" data-a="delist" data-v="${w.id}">從公開劇本庫下架</button><p class="note">下架後仍可閱讀、體驗與衍生，也不會影響既有的衍生作品。</p>` : ''}</div>`; },
  license: s => { const w = scriptById(s.id), lim = w.rights.limits, cap = LIC_ORDER.indexOf(lim.license), pub = w.publication_status === 'public'; return `<h3>授權與發布</h3>
    ${w.parent ? '<p class="small mute">衍生作品的授權只能和上游相同或更嚴格。</p>' : ''}<div class="lics" role="radiogroup" aria-label="衍生授權">${LIC_ORDER.map((k, i) => `<button role="radio" aria-checked="${s.lic === k}" class="${s.lic === k ? 'on' : ''}" data-a="licPick" data-v="${k}" ${i > cap ? 'disabled' : ''}><b>${LICENSE[k][0]}</b><span class="small">${i > cap ? '上游作品不允許' : LICENSE[k][1]}</span></button>`).join('')}</div>
    <div class="row between" style="padding:14px 0"><span><b>允許分享連結</b><br><span class="small mute">${lim.share ? '別人可以建立閱讀或體驗連結' : '上游作品不允許分享'}</span></span><button class="sw ${s.share && lim.share ? 'on' : ''}" role="switch" aria-checked="${!!(s.share && lim.share)}" aria-label="允許分享連結" data-a="licShare" ${lim.share ? '' : 'disabled'}></button></div>
    ${w.mode === '雙人' ? [['hide_candidates', '在「推薦玩家」列出這部劇本', '關閉後只能用即時配對或邀請朋友'], ['hide_profiles', '開放查看候選玩家簡介', '關閉後以你的限制為準，玩家設定不影響']].map(([k, t, d]) => `<div class="row between" style="padding:0 0 14px"><span><b>${t}</b><br><span class="small mute">${d}</span></span><button class="sw ${s.lim[k] ? '' : 'on'}" role="switch" aria-checked="${!s.lim[k]}" aria-label="${t}" data-a="licLim" data-v="${k}"></button></div>`).join('') : ''}
    <div class="stack">${pub ? '' : `<button class="btn block" data-a="licSave" data-v="1" ${lim.publish ? '' : 'disabled'}>${w.publication_status === 'delisted' ? '重新公開' : '公開到劇本庫'}</button>${lim.publish ? '' : '<p class="note">上游作品的授權不允許公開，可以留著自己體驗。</p>'}`}<button class="btn ${pub ? '' : 'ghost'} block" data-a="licSave">只儲存設定</button></div>${API.isMock ? '<p class="note" style="margin-top:10px">原型的公開劇本庫只存在這台裝置。</p>' : ''}`; },
  tip: s => { const [t, ...l] = typeof TIPS[s.id] === 'function' ? TIPS[s.id]() : TIPS[s.id]; return `<h3>${t}</h3><ul class="tips">${l.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn block" style="margin-top:16px" data-a="closeSheet">知道了</button>`; },
  shareLink: s => { const w = scriptById(s.id), kinds = [['read', '閱讀連結', '只能看劇本內容，不能體驗、衍生或編輯'], ['play', '體驗連結', '邀請對方進入劇本體驗']]; return `<h3>分享《${esc(w.title)}》</h3>
    ${kinds.map(([k, t, d]) => `<div class="slk"><div class="row between"><span class="grow"><b>${t}</b><br><span class="small mute">${d}</span></span>${s.links[k] ? '' : `<button class="btn sm ghost" data-a="mkLink" data-v="${k}" ${k === 'play' && !w.rights.play ? 'disabled' : ''}>建立</button>`}</div>${s.links[k] ? `<input class="inp" readonly value="${esc(linkUrl(s.links[k]))}" aria-label="${t}"><div class="row"><button class="btn sm ghost grow" data-a="cpLink" data-v="${k}">${ic('copy')}複製</button><button class="btn sm line grow" data-a="rvLink" data-v="${k}">撤銷</button></div>` : ''}</div>`).join('')}
    <button class="btn block" style="margin-top:14px" data-a="sheet" data-v="shareScript" data-x="${w.id}" ${w.rights.play ? '' : 'disabled'}>${ic('send')}傳到聊天室</button>${API.isMock ? '<p class="note" style="margin-top:10px">原型的連結只能在這台裝置打開。</p>' : ''}`; },
  takedown: s => { const w = s.id ? scriptById(s.id) : null; return `<h3>申請下架</h3><p class="small mute">申請會交給平台審核，不會直接刪除別人的作品。</p>
    <div class="lics" role="radiogroup" aria-label="申請範圍">${[...(w ? [['single', `只有《${w.title}》`], ['branch', '這部作品和它的所有後代']] : []), ['all', '我的原作的全部衍生作品']].map(([k, t]) => `<button role="radio" aria-checked="${s.scope === k}" class="${s.scope === k ? 'on' : ''}" data-a="tdScope" data-v="${k}"><b>${esc(t)}</b></button>`).join('')}</div>
    <form data-s="takedown" class="stack" style="margin-top:12px"><label class="f" for="td-r">申請原因</label><textarea class="inp" id="td-r" name="reason" maxlength="500">${esc(s.reason || '')}</textarea><p class="note" id="td-e" role="alert"></p><button class="btn block" type="submit">送出申請</button></form>`; }
});

/* 分享連結：網址 #share=代碼。還沒登入時先記著，進首頁後再打開 */
async function openShare() {
  STORIES.openLink(); SERIES.openLink();
  const m = /^#share=([\w-]+)$/.exec(location.hash); if (m) { V.share = m[1]; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  if (!V.share || !S.user) return; const t = V.share; V.share = '';
  const l = await API.scripts.openLink(t).catch(() => null); if (!l) return toast('這個分享連結已失效');
  if (l.type === 'read') return A.readScript(l.script.id, null, true);
  S.other[l.script.id] = l.script; await A.openScript(l.script.id); if (V.sheet && V.sheet.k === 'script' && V.sheet.id === l.script.id) { V.sheet.shared = true; renderSheet(); }
}
/* ---------- 震動與動態效果的開關（js/haptics.js、js/motion.js），只存在這台裝置 ---------- */
const feelRow = (icon, t, d, on, a, off) => `<div class="setrow"><i>${ic(icon)}</i><span class="grow"><b>${t}</b><small>${d}</small></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="${t}" data-a="${a}" ${off ? 'disabled' : ''}></button></div>`;
const feelRows = () => feelRow('vibe', '震動回饋', H.can ? '選擇、揭曉、倒數和配對成功時輕輕震動。手機靜音時不會震動' : '這個裝置或瀏覽器不支援震動，畫面上的動效不受影響', H.on() && H.can, 'haptics', !H.can)
  + feelRow('sparkle', '動態效果', M.sysCalm() ? '手機已開啟「減少動態效果」，這裡會跟著關閉' : '故事場景的微粒、換場與按鈕動畫', !calm(), 'motion', M.sysCalm());
/* ---------- 閱讀設定：字級與行距（js/reading.js），只存在這台裝置 ---------- */
A.readSize = v => { const [k, x] = v.split('|'); READ.set(k, x); renderSheet(); };
const readBtn = '<button class="ibtn aa" data-a="sheet" data-v="readSet" aria-label="閱讀設定" aria-haspopup="dialog">Aa</button><i class="rprog" aria-hidden="true"></i>';
SHEETS.readSet = () => `<h3>閱讀設定</h3><div class="rdview"><div class="line host">走廊的燈一盞接一盞熄滅，只剩下盡頭那扇門還透著光。</div><div class="line" style="margin-top:10px"><span class="who">同伴</span>要進去看看嗎？</div></div>${READ.rows()}<p class="note">所有故事和劇本都會套用，只存在這台裝置。</p>`;
A.haptics = () => { H.set(!H.on()); renderSheet(); };
A.motion = () => { M.setOn(calm()); if (V.route === 'room') PLAY.still(); render(); };
/* ---------- 背景音樂開關（js/music.js） ---------- */
const MUSIC = window.MEEROR_MUSIC;
const musicBtn = () => `<button class="ibtn mus" data-a="music" aria-label="背景音樂" aria-pressed="${MUSIC.on()}">${ic(MUSIC.on() ? 'music' : 'mute')}</button>`;
A.music = async (v, el) => { const p = MUSIC.toggle(); el.setAttribute('aria-pressed', MUSIC.on()); el.innerHTML = ic(MUSIC.on() ? 'music' : 'mute'); toast(MUSIC.on() ? '背景音樂已開啟' : '背景音樂已關閉'); if (!await p) toast('音樂沒有載入成功，不影響遊玩'); };
/* ---------- 劇本房間與劇本匹配（js/play.js） ---------- */
window.scanBody = scanBody;   // 個人簡介儲存成功且內容有變時，由簡介頁呼叫
const PC = { TH, shrink, LOGO, CN, duo, duoMe, READ, readBtn, TIPS, qm, H, FEEL, MUSIC, feelRows, copy, brandMark, storyCard, canRich, sendRich, scanBody, idealList, portrait, musicBtn, M, API, S, V, VIEWS, SHEETS, A, F, I, $, esc, ic, av, img, coverUrl, scriptById, ensureScript, refreshScripts, subTop, toast, failToast, render, renderSheet, go, saveUi, openChat, closeChat, startRate, sleep, fx, calm, freshRoute: () => { lastRoute = null; $('#view').scrollTop = 0; } };
PC.PRO = window.MEEROR_PROLOGUE(PC);   // 等待時先看的劇本背景與前情提要（js/prologue-view.js）
PC.LED = window.MEEROR_LEDGER(PC);   // 遊玩中的狀態、資訊、筆記與紀錄（js/ledger.js）
PC.TURN = window.MEEROR_TURN(PC);   // 「行動」鍵，以及同伴離開、回來、角色死亡時的提示（js/turn-view.js）
const LOOKS = window.MEEROR_LOOKS(PC); PC.LOOKS = LOOKS;   // 劇本的介面風格（js/looks.js）
const PLAY = window.MEEROR_PLAY(PC); PC.PLAY = PLAY;
/* ---------- 招募廣播：發送與頁面頂端的跑馬燈（js/cast.js） ---------- */
const CAST = window.MEEROR_CAST(PC); PC.CAST = CAST;
/* ---------- 劇本的封面與音樂（js/dress.js）、劇本創作與 AI 遊玩（js/studio.js） ---------- */
Object.assign(PC, { CH, saveUi, shelf });
const DRESS = window.MEEROR_DRESS(PC); PC.DRESS = DRESS;
const SERIES = window.MEEROR_SERIES(PC); PC.SERIES = SERIES;   // 劇集（js/series.js）
const STUDIO = window.MEEROR_STUDIO(PC); PC.STUDIO = STUDIO;
/* ---------- 我的故事、聊天室的暫存故事與分享（js/stories.js） ---------- */
PC.BOOK = window.MEEROR_BOOK(PC); const STORIES = window.MEEROR_STORIES(PC); PC.keepBox = STORIES.keepBox; PC.keepStory = STORIES.keep;
/* ---------- 聊天室標題下面的那一行：雙人頭與模式、故事、接手、說明（js/chat-bar.js） ---------- */
const BAR = window.MEEROR_CHATBAR(Object.assign(PC, { duoMode, twinStopped }));
/* ---------- 個人簡介與我的紀錄（js/profile.js、js/records.js） ---------- */
const PROFILE = window.MEEROR_PROFILE(PC), REC = window.MEEROR_RECORDS(PC); PC.PROFILE = PROFILE;
const ACCT = window.MEEROR_ACCOUNT(Object.assign(PC, { REC, loadAll })); PC.ACCT = ACCT;
const CARD = window.MEEROR_CARD(Object.assign(PC, { cicon, traitIcon: t => TRAIT_IC[t] || 'star' })); PC.CARD = CARD;
const FRIENDS = window.MEEROR_FRIENDS(PC); PC.FRIENDS = FRIENDS;
const TOUR = window.MEEROR_TOUR(PC);
/* ---------- 從其他 AI 匯入（js/import-view.js）與小提示（js/hint-view.js） ---------- */
const IMPORT = window.MEEROR_IMPORT(Object.assign(PC, { PRIV, useNote, markOb, obImported, TOUR, todoCard })), HINTS = PC.HINTS = window.MEEROR_HINT(PC);
/* AI 故事結束時，保存區下面接一個和 Twin 聊聊的入口 */
PC.keepBox = (id, kind) => STORIES.keepBox(id, kind) + (kind === 'ai' ? `<div class="talkrow">${HINTS.storyBtn(STUDIO.title(), '', 'line block')}</div>` : '');
/* ---------- 左右滑動切換分頁（js/swipe.js） ---------- */
const SWIPE = window.MEEROR_SWIPE(PC);
/* ---------- 鏡面反光、漣漪與穿過鏡子（js/mirror.js） ---------- */
const MIRROR = window.MEEROR_MIRROR(PC); PC.MIRROR = MIRROR;
/* ---------- 雕花鏡框（js/frames.js） ---------- */
const FRAMES = window.MEEROR_FRAMES(PC); PC.FRAMES = FRAMES;
/* ---------- 精選「靈魂之鏡」：背景與鏡框（js/soul.js），換人、翻面與起霧（js/picks.js、js/fog.js） ---------- */
PC.SOUL = window.MEEROR_SOUL();
const PICKS = window.MEEROR_PICKS(Object.assign(PC, { today, loadDaily }));

/* ---------- 啟動 ---------- */
async function loadAll() {
  const [ischema, persona, ideal, twin, interests, scripts, chats, feed, notes, cont, match, likes, shortcuts, onb, works, memories] = await Promise.all([
    API.ideal.schema(), API.persona.get(), API.ideal.get(), API.twin.get(), API.interests.get(), API.scripts.list(), API.chat.list(), API.home.feed(), API.home.notifications(), API.home.continueStories(), API.match.list(), API.match.likedMe(), API.home.shortcuts().catch(() => null), API.onboarding.get().catch(() => null), API.scripts.mine().catch(() => []), API.rooms.memories().catch(() => [])]);
  scSaved = null; V.idraft = null; drafts = {};
  Object.assign(S, { ischema, persona, ideal, twin, interests, scripts, chats, feed, notes, cont, match, likes, shortcuts, onb, works, memories, other: {} });
  S.deck = null; V.mq = null;
  await Promise.all([API.covers.ready(), DRESS.load().catch(console.warn), API.match.deck().then(d => { S.deck = d; }, console.warn), loadDaily(), PROFILE.refresh(), REC.load().catch(console.warn), PLAY.refreshMates(), CAST.load(), SERIES.load().catch(console.warn), STUDIO.refresh().catch(console.warn), API.hints.get().then(h => { S.hints = h; }, () => { S.hints = null; })]);
}
/* 載入畫面在 index.html：淺藍的起霧鏡子。載好就馬上收掉，不為了播完動畫多等；快到還沒出現就載好時直接拿掉。App 還開著時回來沒有東西要載入，所以不播 */
const boot = $('#boot');
function bootDone() {
  if (!boot) return; const o = +getComputedStyle(boot).opacity; if (calm() || o < .05) return boot.remove();
  boot.style.pointerEvents = 'none'; boot.animate([{ opacity: o }, { opacity: 0 }], { duration: 200, fill: 'both' }).finished.catch(() => {}).then(() => boot.remove());
}
/* ---------- 兩道光相遇：配對成功、找到劇本玩伴 ----------
 * 左右兩人各在一邊，藍光和紫光各畫半圈，在上面碰在一起變成一面圓鏡。只播一次，約 1.1 秒，按鍵一開始就能按。樣式在 css/app.css 的 .duo，大小用 --k（1px 時高 190）。
 * cls 可以加：low 小一號、rest 不播只放最後的樣子、bare 不要底色（疊在場景上）、wait 等人（自己的光在，對方的光暗著），拿掉 wait 就開始相遇 */
function duo(left, right, cls = '') { return `<div class="duo ${cls}" aria-hidden="true"><i class="dl"></i><i class="dr"></i><div class="dm"><i class="disc"></i><span class="me">${left}</span><span class="you">${right}</span><span class="hl"><i></i></span><span class="hr"><i></i></span><span class="al"><i></i></span><span class="ar"><i></i></span><svg class="star" viewBox="-50 -50 100 100"><path fill="#fff" d="M0-48Q5-5 48 0Q5 5 0 48Q-5 5-48 0Q-5-5 0-48Z"/></svg></div></div>`; }
function duoMe(n) { return PROFILE.face(S.profile.avatar, '', n); }
/* 在聊天室裡配對成功：浮在對話上面，不擋操作，自己消失 */
function duoPop(name, hue, text) {
  if (calm()) return toast(text); document.querySelectorAll('.duopop').forEach(x => x.remove()); const el = document.createElement('div'); el.className = 'duopop'; el.innerHTML = duo(duoMe(60), av(name, hue, 60)) + `<b role="status">${esc(text)}</b>`; $('#app').append(el); H.play('match');
  M.an(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 200 }); setTimeout(() => M.over(M.an(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', fill: 'both' })).then(() => el.remove()), 2300);
}
async function start() {
  { const m = /^#share=([\w-]+)$/.exec(location.hash); if (m) V.share = m[1]; const n = /^#story=([\w-]+)$/.exec(location.hash); if (n) V.storyLink = n[1]; const r = /^#series=([\w-]+)$/.exec(location.hash); if (r) V.serLink = r[1]; }
  try {
    S.user = await API.auth.me();
    if (S.user) {
      await loadAll();
      const h = location.hash.slice(1);
      if (S.user.isNew && !S.interests) return startOb(S.onb && S.onb.persona ? 2 : 0);   // 中途離開，從還沒做的那一步繼續
      V.route = NAV.some(n => n[0] === h) ? h : 'home';
    } else V.route = introSeen() ? 'auth' : 'intro';
  } catch (e) { console.error(e); V.route = 'auth'; }
  render(); if (V.route === 'intro') introOpen(); if (V.route === 'scripts') STORIES.sync(); if (V.route === 'persona' && V.ptab === 'overview') checkDigest(); openShare();
}
start().finally(bootDone);
}
