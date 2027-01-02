/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本的介面風格
 * ---------------------------------------------------------------------
 * 有哪幾種、預設用哪一種在 js/engine/looks.js；每種的樣子在 css/looks.css。這裡做三件事：
 *   1 遊玩時把風格掛在 #app 的 data-look 上，離開故事就拿掉。素頁是原本的樣子，不掛
 *   2 需要的字型用到才載入。字依常用程度切成七份，瀏覽器只下載畫面上出現的那幾份
 *   3 創作時的選擇與預覽。預覽用的是和遊玩時相同的樣式，不是另外畫的圖
 * ===================================================================== */
window.MEEROR_LOOKS = function (C) {
  const { V, A, SHEETS, H, $, esc, ic, calm, renderSheet } = C, LK = window.MeerorEngine.looks;

  /* ---------- 字型 ---------- */
  const DIR = 'assets/fonts/', CUT = ['kai', 'round', 'tech', 'heavy'], FONT = { kai: ['Meeror Kai', '400'], round: ['Meeror Round', '400'], tech: ['Meeror Tech', '400'], heavy: ['Meeror Heavy', '900'], hud: ['Meeror Hud', '100 900'], type: ['Meeror Type', '400'] };
  const USE = { scroll: ['kai'], letter: ['kai'], trail: ['round'], quilt: ['round'], hud: ['tech', 'hud'], alert: ['heavy'], case: ['type'] }, ASCII = 'U+20-FF,U+2014,U+2026,U+2192,U+3000-303F,U+30FB,U+FF00-FF5E', got = {}; let parts = null;
  /* looks.txt 一行是一份，第一份是程式裡的字和最常用的字。讀不到就用手機內建的字型 */
  const split = () => parts || (parts = fetch(DIR + 'looks.txt').then(r => { if (!r.ok) throw new Error('字型清單載入失敗 ' + r.status); return r.text(); }).then(t => t.trim().split('\n').map(l => [...l].map(c => 'U+' + c.codePointAt(0).toString(16)).join())).catch(e => { parts = null; throw e; }));
  const face = (k, file, range) => document.fonts.add(new FontFace(FONT[k][0], `url(${DIR}${file}.woff2) format("woff2")`, { weight: FONT[k][1], display: 'swap', unicodeRange: range }));
  function fonts(look) { (USE[look] || []).filter(k => !got[k]).forEach(k => { got[k] = true; if (!CUT.includes(k)) return face(k, k, 'U+20-7E,U+B7'); split().then(l => l.forEach((r, i) => face(k, `${k}-${i}`, i ? r : r + ',' + ASCII))).catch(e => { got[k] = false; console.warn(e.message); }); }); }

  /* 先把最常用的那一份字載好，進故事時不會先看到別的字型 */
  function warm(look) { fonts(look); if (!navigator.connection || !navigator.connection.saveData) setTimeout(() => (USE[look] || []).forEach(k => document.fonts.load(`${k === 'heavy' ? 900 : 400} 17px "${FONT[k][0]}"`, '的一A').catch(() => {})), 400); }

  /* ---------- 遊玩時 ---------- */
  let was = '', timer = 0, heard = false;
  /* 進場：紙張依風格進來一次（css/looks.css）。入口動畫還蓋著時樣式會先停住；播完就收掉，沒有播到的話三秒後也收掉 */
  const stay = () => { clearTimeout(timer); delete $('#app').dataset.in; };
  function enter(a) { a.dataset.in = ''; clearTimeout(timer); const late = () => { if (document.querySelector('.gate')) timer = setTimeout(late, 500); else timer = setTimeout(stay, 3000); }; late(); if (!heard) { heard = true; a.addEventListener('animationend', e => { if (/^lk/.test(e.animationName)) stay(); }); } }
  /* 每次重畫時呼叫。s 是正在玩的劇本，不在故事裡時是 null；next 是等一下要玩的那一部，先載好字型 */
  function sync(s, next) {
    const a = $('#app'), k = s ? LK.of(s) : '', on = k === LK.PLAIN ? '' : k; if (next) { const n = LK.of(next); if (n !== ready) warm(ready = n); }
    if ((a.dataset.look || '') !== on) { if (on) a.dataset.look = on; else delete a.dataset.look; } if (!on && timer) stay();
    if (on) fonts(on); if (on && !was && !calm()) enter(a); was = k;
  }
  let ready = '';

  /* ---------- 創作時：選擇 ----------
     每一張小圖就是遊玩的畫面縮小，套用同一份樣式。標題、封面和簡介用作者自己的 */
  const SAY = ['門開了一條縫，裡面的燈還亮著。桌上放著一張紙條，寫著你的名字。', '守門人', '來得正好，有人等你很久了。', '你要怎麼做？', ['先看紙條上寫了什麼', '問他是誰在等我', '不出聲，往後退一步']];
  const attr = k => k === LK.PLAIN ? '' : ` data-look="${k}"`, title = s => String(s.title || '').trim() || '你的劇本';
  const page = (k, s, pick, big) => {
    fonts(k); const src = C.DRESS.src({ ...s, cover: s.cover || s.plain }), t = String(s.summary || s.desc || '').trim(), tell = big && t ? t.slice(0, 120) : SAY[0], el = big ? 'button' : 'div';
    return `<div class="lkd${big ? ' big' : ''}"${attr(k)}><div class="lkpic">${C.img(src, '')}</div><div class="room"><div class="fg"><div class="lkt"><b>${esc(title(s))}</b><span>第 1 輪</span></div><div class="story"><div class="line host">${esc(tell)}</div>${big ? `<div class="line"><span class="who">${SAY[1]}</span>${SAY[2]}</div>` : ''}</div>${big ? `<p class="facing">${SAY[3]}</p>` : ''}
      <div class="choices">${SAY[4].slice(0, big ? 3 : 2).map((x, i) => `<${el} class="choice${i === pick ? ' on' : ''}"${big ? ` type="button" data-a="lkTry" data-v="${i}" aria-pressed="${i === pick}"` : ''}><span><em class="key">${'ABC'[i]}</em>${x}</span></${el}>`).join('')}</div>${big ? `<div class="rown"><div class="stcomp gocomp"><span class="inp">或者，寫下你自己的行動</span><span class="btn">行動</span></div></div>` : ''}<div class="clock"><i class="cl"><i style="width:68%"></i></i><span class="ct">0:41</span><span class="ch">思考時間</span></div></div></div></div>`;
  };
  const row = (n, v, p) => `<div class="ldrow number bar"><span class="ldname">${n}</span><b class="ldnum">${v}<small> / 100</small></b><span class="ldbar" style="--p:${p}%;--f:${p}%"><i></i></span></div>`;
  const book = k => `<div class="lkd big"${attr(k)}><div class="lkbook panel dk tale"><div class="grab"></div><div class="ldtop"><div class="tabs">${['狀態', '資訊', '筆記', '紀錄'].map((t, i) => `<button type="button" tabindex="-1" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div></div><div class="ld"><p class="ldnow">門已經開了，裡面還沒有動靜。</p>${row('勇氣', 70, 70)}<div class="chips">${['全部', '角色', '任務'].map((t, i) => `<span class="chip ${i ? '' : 'on'}">${t}</span>`).join('')}</div><div class="ldrow text"><span class="ldname">守門人</span><b class="ldnum">門口</b><p class="ldsub">半信半疑</p></div>${row('信任', 30, 30)}<div class="ldrow text"><span class="ldname">找出是誰在等你</span><b class="ldnum">進行中</b></div></div></div></div>`;
  const list = s => LK.suit(s.theme);
  /* s：{ look, theme, title, cover, summary }。look 是空的代表還沒選 */
  const field = s => {
    const now = LK.get(s.look), l = list(s);
    return `<div class="lkinfo" role="status"><p>${now ? `<b>${now.name}</b>${now.line}` : `還沒有選。${l[0].fit ? `這個主題推薦「${l[0].name}」，也可以選別的。` : '點一張就選好了。'}`}</p><button type="button" class="btn sm line" data-a="lkSee">看實際大小</button></div>
      <div class="lkgrid" role="radiogroup" aria-label="介面風格">${l.map(x => `<button type="button" class="lkc${now === LK.get(x.key) ? ' on' : ''}" role="radio" aria-checked="${now === LK.get(x.key)}" data-a="lkPick" data-v="${x.key}" aria-label="${x.name}${x.fit ? '，推薦' : ''}，適合${x.theme}，${x.line}"><span class="lkm" aria-hidden="true">${page(x.key, s, 1)}</span><b>${x.name}</b><small>${x.fit ? '<em>推薦</em>' : x.theme}</small></button>`).join('')}</div>`;
  };
  const host = () => C.DRESS.host();
  A.lkPick = k => host().set('look', k);
  A.lkJump = () => { const e = $('#st-look'); if (e) e.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); };

  /* ---------- 創作時：看實際大小，左右切換比較 ---------- */
  A.lkSee = () => { const s = host().get(); V.sheet = { k: 'lkSee', s, at: (LK.get(s.look) || list(s)[0]).key, tab: 'play', pick: 1 }; renderSheet(); };
  SHEETS.lkSee = v => {
    const l = list(v.s), x = l.find(y => y.key === v.at), on = v.s.look === v.at, tab = (k, t) => `<button type="button" role="tab" aria-selected="${v.tab === k}" class="${v.tab === k ? 'on' : ''}" data-a="lkTab" data-v="${k}">${t}</button>`;
    return `<div class="lkhead"><button type="button" class="ibtn" data-a="lkTurn" data-v="-1" aria-label="上一種">${ic('back')}</button><div role="status"><h3>${x.name}</h3><p class="small mute">${x.fit ? '推薦・' : ''}${x.line}</p></div><button type="button" class="ibtn" data-a="lkTurn" data-v="1" aria-label="下一種">${ic('chev')}</button></div>
      <div class="lkbox" tabindex="0" role="group" aria-label="${x.name}的${v.tab === 'play' ? '遊玩畫面' : '手冊'}示意">${v.tab === 'play' ? page(v.at, v.s, v.pick, true) : book(v.at)}</div>
      <div class="seg" role="tablist" aria-label="要看哪一個畫面">${tab('play', '故事')}${tab('book', '手冊')}</div><p class="note">文字是示意。故事裡的圖由 AI 依劇情更換。</p><button type="button" class="btn block" data-a="lkUse">${on ? '維持這個風格' : `用「${x.name}」`}</button>`;
  };
  const turn = f => { f(V.sheet); renderSheet(); };
  A.lkTurn = n => turn(v => { const l = list(v.s), i = l.findIndex(y => y.key === v.at); v.at = l[(i + +n + l.length) % l.length].key; });
  A.lkTab = t => turn(v => { v.tab = t; }); A.lkTry = i => turn(v => { v.pick = +i; });
  A.lkUse = async () => { const k = V.sheet.at; V.sheet = null; renderSheet(); await host().set('look', k); };
  return { sync, fonts, field, of: LK.of };
};
