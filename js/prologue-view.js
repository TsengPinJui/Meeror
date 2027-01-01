/* =====================================================================
 * 等待時先看的劇本背景與前情提要：畫面。哪些內容可以放，規則在 js/engine/prologue.js；樣式在 css/prologue.css
 *   用在  找玩伴與等同伴（js/scape.js）、劇本房間的開場（js/play.js）、AI 劇本的開場（js/studio.js）、手冊的「資訊」（js/ledger.js）
 *   不增加等待：文字在背後先讀好，沒讀到就照原本的畫面走。第一輪寫好時，人還在最上面就直接開始；
 *   已經往下看（或在等待畫面看到一半）就先留著，最下面換成「第一輪寫好了」和「開始」，倒數已經在走就一起顯示
 * ===================================================================== */
window.MEEROR_PROLOGUE = function (C) {
  const { API, A, S, V, $, esc, ic, scriptById, render } = C, P = window.MeerorEngine.prologue, KEEP = 5 * 60000, TOP = 24, GOT = new Map(), OPT = new Map(), LEFT = {}; let open = '', spot = null;

  /* ---------- 讀公開的劇本介紹 ---------- */
  const key = id => `${(S.user || {}).id || ''}|${id}`, at = id => (GOT.get(key(id)) || {}).v || null;
  /* 先讀好放著。自己的作品每次重讀，剛改過的內容才會對；沒有公開或讀取失敗時當作沒有背景 */
  function load(id, ai) {
    if (!id) return Promise.resolve(null); const k = key(id), w = scriptById(id), had = GOT.get(k); if (had && (had.busy || (!w.mine && had.v && Date.now() - had.at < KEEP))) return had.p;
    const e = { v: had ? had.v : null, busy: true, at: Date.now() }; GOT.set(k, e);
    e.p = (async () => { let v = null; try { if (!w.id || w.rights.read) v = await (ai || w.engine === 'ai' ? API.studio.publicView(id) : API.scripts.story(id)); } catch (x) { console.warn(x.message); } e.busy = false; e.done = true; e.v = v; fill(id); return v; })(); return e.p;
  }

  /* ---------- 文字 ---------- */
  const p = t => `<p>${esc(t)}</p>`, sec = s => `<section data-sec="${s.k}">${s.h ? `<h2>${s.h}</h2>` : ''}${s.era ? `<p class="era">${esc(s.era)}</p>` : ''}${(s.p || []).map(p).join('')}${(s.who || []).length ? `<ul class="who">${s.who.map(([n, t]) => `<li><b>${esc(n)}</b>${esc(t)}</li>`).join('')}</ul>` : ''}${(s.li || []).length ? `<ul>${s.li.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</section>`;
  /* o：{ seat, skip, role 見 js/engine/prologue.js；me 沒有公開介紹時，故事給的自己的身分；bare 沒有背景時什麼都不寫 } */
  function html(id, o = {}) {
    const l = P.background(at(id), o); if (l.length) return l.map(sec).join(''); const e = GOT.get(key(id)); if (o.bare || !e || !e.done) return '';
    return (o.me ? sec({ k: 'me', h: '你扮演', p: [o.me] }) : '') + (o.skip ? '' : '<p class="prnone">作者沒有公開這部劇本的背景，第一輪寫好就開始。</p>');
  }
  /* 放在頁面裡的位置。背景比畫面晚讀到時，就地補上，不重畫整頁 */
  const slot = (id, o) => { OPT.set(id, o); return `<div class="prs" data-pro="${esc(id)}">${html(id, o)}</div>`; };
  function fill(id) {
    if (V.route === 'waiting' || V.route === 'seek') { if (html(id, { bare: true })) render(); return; }
    document.querySelectorAll('#view .prs').forEach(el => { if (el.dataset.pro === id) { const t = html(id, OPT.get(id)); if (el.innerHTML !== t) el.innerHTML = t; } });
  }
  /* 找玩伴還沒決定是哪一部時，先看可能會玩到的幾部 */
  const maybe = l => l.length ? `<h1>可能會玩到</h1><div class="prs">${l.slice(0, 6).map(s => `<section><h2>${esc(s.title)}</h2>${p(s.desc || '')}</section>`).join('')}</div>` : '';

  function recap(d, id) {
    const r = P.recap({ ...d, opening: (at(id) || {}).opening }); if (!r) return '';
    return `<div class="prs back"><section data-sec="back"><h2>前情提要</h2>${r.rows.map(x => `<h3>第 ${x.round} 輪</h3><ul class="did">${x.list.map(i => `<li><b>${i.auto ? 'AI 替' + esc(i.n) + '選' : esc(i.n)}</b>${esc(i.t)}</li>`).join('')}</ul>`).join('')}${r.now ? `<h3>現在${r.at ? `<small>${esc(r.at)}</small>` : ''}</h3>${p(r.now)}` : ''}</section></div>`;
  }
  /* 進到故事以後，收成一行，點了才打開 */
  const fold = (k, title, body) => body ? `<details class="prfold"${open === k ? ' open' : ''}><summary data-a="proFold" data-v="${esc(k)}">${title}${ic('down')}</summary>${/^<div class="prs/.test(body) ? body : `<div class="prs">${body}</div>`}</details>` : '';
  A.proFold = (k, el) => { const on = open !== k; open = on ? k : ''; el.parentNode.open = on; };

  /* ---------- 最下面一直看得到的狀態 ---------- */
  const leftText = n => n == null ? '' : n > 0 ? `思考時間剩 ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : '時間到了';
  /* o：{ err, note, retry 再試一次的動作, text 還在寫時的說明, ready 寫好了, more 接續的故事, go 按下去的動作, left 思考時間還剩幾秒，沒有倒數時是 null } */
  const bar = o => `<div class="prbar${o.ready ? ' rdy' : ''}">${o.err ? `<div role="alert"><p>${esc(o.err)}</p>${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}</div><button class="btn sm" data-a="${o.retry}">再試一次</button>`
    : o.ready ? `<p role="status"><b>${o.more ? '下一輪寫好了' : '第一輪寫好了'}</b><span id="pr-left"${o.left != null && o.left <= 10 ? ' class="low"' : ''}>${leftText(o.left)}</span></p><button class="btn sm" data-a="${o.go}">${o.more ? '接著看' : '開始'}</button>` : `<p class="stthink" role="status">${esc(o.text)}</p>`}</div>`;
  /* f 回傳還剩幾秒；沒有在等按「開始」，或沒有倒數時回傳 null */
  const use = (route, f) => { LEFT[route] = f; };
  setInterval(() => { const el = $('#pr-left'), f = LEFT[V.route]; if (!el || !f) return; const n = f(), t = leftText(n); el.classList.toggle('low', n != null && n <= 10); if (el.textContent !== t) el.textContent = t; }, 500);

  /* ---------- 看到哪裡 ---------- */
  const reading = () => $('#view').scrollTop > TOP, secs = box => [...box.querySelectorAll('[data-sec]')];
  /* 離開等待畫面時記下正在看哪一段，進到開場後接著看。「你扮演」在開場寫在最上面，所以接到下一段 */
  function mark(id) { const b = $('.prol.reads'); spot = null; if (!b || b.scrollTop <= TOP) return; const y = b.getBoundingClientRect().top + 60, s = secs(b).filter(x => x.getBoundingClientRect().top <= y).pop(); if (s) spot = { id, k: s.dataset.sec }; }
  function back(id) { const m = spot; spot = null; if (!m || m.id !== id) return false; const v = $('#view'), el = secs(v).find(x => x.dataset.sec === (m.k === 'me' ? 'goal' : m.k)); if (!el) return false; v.scrollTop += el.getBoundingClientRect().top - v.getBoundingClientRect().top - 84; return reading(); }
  /* 上面的內容變多或變少時（例如邀請碼收掉），正在看的那一行留在原處 */
  const hold = f => { const v = $('#view'), q = () => v.querySelector('.prs'), a = q(), y = a && reading() ? a.getBoundingClientRect().top : null; f(); const b = q(); if (y != null && b) v.scrollTop += b.getBoundingClientRect().top - y; };

  return { load, html, slot, maybe, recap, fold, bar, use, reading, mark, back, hold, has: (id, o) => !!html(id, { ...o, bare: true }), fromRoom: P.fromRoom, fromStory: P.fromStory };
};
