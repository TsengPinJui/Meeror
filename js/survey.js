/* =====================================================================
 * 故事喜好調查：註冊導覽的最後一段，也從「設定 > 修改故事喜好」和重看導覽打開。樣式在 css/survey.css。
 * 使用者 2027-01-03 確認：先在一頁內直接選，再滑劇本庫裡真的熱門劇本，最後馬上看到推薦。
 *   pick  一頁選完：主題、標籤、玩法、不想看到的。下方固定一排，推薦跟著選擇馬上變；上方四個名稱可以直接跳到那一段，也看得出下面還有什麼
 *   deck  滑劇本：往右喜歡、往左不喜歡，也可以按按鍵或鍵盤左右鍵。顯示第幾張、共幾張（使用者指定；配對頁滑對象不顯示，兩邊是不同的元件）
 *   done  先看看這幾部：依答案排最前面的三部，標出符合的喜好，可以收藏
 * 每一步都能跳過。滑幾張、計分和挑哪幾部都在 js/engine/taste.js，這裡只有畫面。
 * V.ob 的欄位：part 哪一步、picks 與 avoid 勾選的、keep 以前的調查留下、現在不再問的答案、cards 滑過的、deck 這次要滑的編號、at 滑到第幾張、log 復原用
 * ===================================================================== */
window.MEEROR_SURVEY = function (C) {
  const { V, S, API, A, TH, M, H, $, esc, ic, img, coverUrl, render, go, toast, failToast, calm } = C, E = window.MeerorEngine, TS = E.taste;
  /* 進度要不要顯示由用到的地方決定 */
  const PROGRESS = true;
  /* 每個主題的小圖。之後加的主題還沒有小圖時，用那個主題的預設封面 */
  const PIC = ['romance', 'suspense', 'ancient', 'heartwarming', 'scifi', 'thriller', 'adventure', 'period', 'disaster'];
  const picOf = n => { const t = TH.themeOf(n); return PIC.includes(t.key) ? `assets/survey/${t.key}.webp` : API.scenes.url(E.covers.asset({ theme: n }, E.scenes.SEED_ASSETS)); };
  const STEP = 2, PARTS = [['theme', '主題'], ['tags', '標籤'], ['mode', '玩法'], ['no', '不想看到']], MODES = [['雙人', '兩個人', ['雙人共遊']], ['單人', '自己玩', ['單人沉浸']], ['any', '都可以', ['雙人共遊', '單人沉浸']]], PLAY = TS.STYLES.filter(x => !TS.MODE[x]);
  const on = m => Object.keys(m).filter(k => m[k]), map = l => Object.fromEntries((l || []).map(x => [x, true])), known = x => TH.LIKES.includes(x) || TS.STYLES.includes(x);
  const personal = () => !S.twin || S.twin.scriptPersonal !== false;   // 關掉「依劇本行為個人化推薦」時，滑卡不會用到，所以也不請人滑

  /* ---------- 答案 ---------- */
  /* V.ob 開始調查時要有的欄位。S.interests 是上次存的 */
  function fields() {
    const d = S.interests || {}, l = d.picks || []; return { part: 'pick', all: false, picks: map(l.filter(known)), keep: l.filter(x => !known(x)), avoid: map(d.avoid), cards: (d.cards || []).slice(), deck: [], at: 0, log: [] };
  }
  /* 主題在前，再來是標籤、玩法，最後是以前留下的 */
  const answer = o => { const p = on(o.picks); return TS.clean({ picks: TH.LIKES.concat(TS.STYLES).filter(x => p.includes(x)).concat(p.filter(x => !known(x)), o.keep), avoid: on(o.avoid), cards: o.cards }); };
  const likes = o => TH.LIKES.filter(x => o.picks[x]), themes = o => likes(o).filter(x => TH.LIKE_THEMES.includes(x));
  /* 一筆一筆存，不會後面的先寫進去。滑卡每滑一張就存，中途關掉也不會不見 */
  let line = Promise.resolve(); const save = o => { const d = answer(o); return line = line.catch(() => {}).then(async () => { await API.interests.save(d); S.interests = d; }); };
  const mark = o => C.markOb({ stories: TS.isEmpty(answer(o)) ? 'skipped' : 'done' });
  const played = id => (S.played || []).some(p => p.script_id === id) || (S.cont || []).some(c => c.script === id);
  const pile = o => personal() ? TS.deck(S.scripts.filter(s => !s.rights || s.rights.play), answer(o), { skip: played }).map(s => s.id) : [];
  const script = id => S.scripts.find(s => s.id === id);

  /* ---------- 1 一頁選完 ---------- */
  const back = t => `<button class="iprev" data-a="obBack" aria-label="${t}">${ic('back')}</button>`;
  const chip = (x, sel, act, no) => `<button class="chip${sel ? ' on' : ''}${no ? ' no' : ''}" data-a="${act}" data-v="${esc(x)}" aria-pressed="${!!sel}">${sel ? ic(no ? 'close' : 'tick') : ''}${esc(x)}</button>`;
  const part = (k, t, sub, body) => `<section class="svsec" id="sv-${k}" aria-labelledby="sv-h-${k}"><h2 id="sv-h-${k}" tabindex="-1">${t}${sub ? `<small>${sub}</small>` : ''}</h2>${body}</section>`;
  const count = o => ({ theme: themes(o).length, tags: likes(o).length - themes(o).length, mode: (TS.modeOf({ picks: on(o.picks) }) ? 1 : 0) + PLAY.filter(x => o.picks[x]).length, no: on(o.avoid).length });
  function tray(o) {
    const d = answer(o), some = likes(o).length || on(o.avoid).length || TS.modeOf(d), l = some ? TS.preview(S.scripts.filter(s => !s.mine), d).slice(0, 3) : [], hit = l.filter(s => s.hits.length).length, want = likes(o);
    const t = !some ? ['還沒選', '選一個主題，這裡會出現合你口味的劇本'] : !l.length ? ['目前沒有符合的劇本', '可以少選幾個不想看到的'] : want.length && !hit ? ['目前還沒有完全符合的', '先推薦其他受歡迎的劇本'] : ['會先推薦這幾部', l.map(s => s.title).join('、')];
    return `<div class="svtray"><div class="svcov" aria-hidden="true">${[0, 1, 2].map(i => `<span${l[i] ? '' : ' class="none"'}>${l[i] ? img(coverUrl(l[i]), '') : ''}</span>`).join('')}</div><p role="status"><b>${t[0]}</b><small>${esc(t[1])}</small></p></div>`;
  }
  function pick(o) {
    const n = count(o), sel = likes(o), th = themes(o), near = TS.nearOf(th), first = TS.firstTags(th, sel), mode = TS.modeOf({ picks: on(o.picks) }), cards = o.cards.length, size = pile(o).length;
    const tags = o.all ? TH.LIKE_GROUPS.slice(1).map(g => `<h3>${g.name}</h3><div class="chips">${g.tags.map(x => chip(x, o.picks[x], 'svPick')).join('')}</div>`).join('') : `<div class="chips">${first.map(x => chip(x, o.picks[x], 'svPick')).join('')}</div>`;
    return `<div class="ob obsv"><header class="svtop">${back(o.solo ? '回首頁' : '上一步')}<span class="svstep">${o.solo ? '' : '第 1 步，共 2 步'}</span>${o.solo ? '<button class="svskip go" data-a="svSave">儲存</button>' : '<button class="svskip" data-a="obSkipStory">稍後再選</button>'}</header>
      <h1 tabindex="-1">你喜歡哪些<em>故事？</em></h1><p class="obsub">選一選，推薦馬上跟著變。每一項都可以不選。</p>
      <nav class="svnav" aria-label="這一頁的四個部分">${PARTS.map(([k, t]) => `<button data-a="svTo" data-v="${k}">${t}${n[k] ? `<b aria-label="，已選 ${n[k]} 個">${n[k]}</b>` : ''}</button>`).join('')}</nav>
      ${part('theme', '主題', '', `<div class="svth">${TH.LIKE_THEMES.map(x => `<button data-a="svPick" data-v="${esc(x)}" aria-pressed="${!!o.picks[x]}" class="${o.picks[x] ? 'on' : ''}"><span><img src="${esc(picOf(x))}" alt="" width="62" height="62">${o.picks[x] ? `<i>${ic('tick')}</i>` : ''}</span>${esc(x)}</button>`).join('')}</div>`)}
      ${part('tags', '標籤', near.length ? `和${esc(th.slice(0, 3).join('、'))}${th.length > 3 ? '等主題' : ''}相近的在前面` : '', `${tags}<button class="obmore" data-a="svAll" aria-expanded="${!!o.all}">${o.all ? '只看常選的' : '看全部標籤'}${ic(o.all ? 'up' : 'down')}</button>`)}
      ${part('mode', '玩法', '', `<div class="svseg" role="group" aria-label="想幾個人玩">${MODES.map(([k, t]) => `<button data-a="svMode" data-v="${k}" aria-pressed="${mode === k}" class="${mode === k ? 'on' : ''}">${t}</button>`).join('')}</div><div class="chips">${PLAY.map(x => chip(x, o.picks[x], 'svPick')).join('')}</div>`)}
      ${part('no', '不想看到', '選了就不推薦，搜尋還是找得到', `<div class="chips">${TS.noList(sel, on(o.avoid)).map(x => chip(x, o.avoid[x], 'svNo', true)).join('')}</div>`)}
      ${o.solo && cards ? part('cards', '滑過的劇本', '', `<div class="row svrow"><p class="grow">喜歡 ${o.cards.filter(c => c.v > 0).length} 部，不喜歡 ${o.cards.filter(c => c.v < 0).length} 部${personal() ? '' : '。你關掉了個人化推薦，目前不會用到'}</p><button class="btn ghost sm" data-a="svWipe">清除</button></div>`) : ''}
      ${o.solo && o.keep.length ? part('old', '以前的其他答案', '目前不影響推薦，點一下可以拿掉', `<div class="chips">${o.keep.map(x => chip(x, true, 'svOld')).join('')}</div>`) : ''}
      <p class="use svuse">只用來推薦劇本和玩伴，不會顯示給別人。之後可以在設定變更。</p>
      <footer class="svfoot">${tray(o)}<button class="ibig" data-a="svNext">${size ? `<span>下一步<small>滑 ${size} 部熱門劇本</small></span>` : o.solo ? '儲存' : '看我的推薦'}${ic('next')}</button></footer></div>`;
  }

  /* ---------- 2 滑劇本 ---------- */
  const WORD = { 1: '喜歡', '-1': '不喜歡' };
  function card(s, o, top) {
    const sel = likes(o), was = top && (o.cards.find(c => c.id === s.id) || {}).v, tag = [s.theme].concat(s.tags || []).filter((x, i, l) => x && x !== TH.OTHER && l.indexOf(x) === i);
    return `<article class="svcard${top ? ' top' : ''}" ${top ? `aria-label="${esc(s.title)}"` : 'aria-hidden="true"'}>${img(coverUrl(s), '')}<div class="svin"><h2>${esc(s.title)}</h2><div class="svtags"><span>${ic(s.mode === '單人' ? 'user' : 'users')}${esc(s.mode)}</span>${tag.map(x => `<span class="${sel.includes(x) ? 'hit' : ''}">${esc(x)}</span>`).join('')}</div><p>${esc(s.desc)}</p></div>
      ${top ? `<b class="svmark yes" aria-hidden="true">${ic('heart')}喜歡</b><b class="svmark nope" aria-hidden="true">${ic('close')}不喜歡</b>${was ? `<span class="svwas">上次你滑了${WORD[was]}</span>` : ''}` : ''}</article>`;
  }
  const progress = (i, n) => `<div class="svprog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i}" aria-valuetext="第 ${i} 張，共 ${n} 張"><span>第 ${i} 張，共 ${n} 張</span><i><u style="width:${i / n * 100}%"></u></i></div>`;
  function swipePage(o) {
    const s = script(o.deck[o.at]), next = script(o.deck[o.at + 1]), n = o.deck.length;
    return `<div class="ob obdeck"><header class="svtop">${back('回到選喜好')}${PROGRESS ? progress(o.at + 1, n) : '<span class="grow"></span>'}<button class="svskip" data-a="svEnd">${o.at ? '看推薦' : '跳過'}</button></header>
      <h1 tabindex="-1">合你<em>口味</em>嗎？</h1><p class="obsub">往右滑喜歡，往左滑不喜歡</p>
      <div class="svdeck">${next ? card(next, o) : ''}${card(s, o, true)}</div>
      <div class="svacts"><button class="sm" data-a="svUndo" ${o.at ? '' : 'disabled'}><i>${ic('undo')}</i>上一張</button><button class="no" data-a="svCard" data-v="-1" aria-label="不喜歡《${esc(s.title)}》"><i>${ic('close')}</i>不喜歡</button><button class="yes" data-a="svCard" data-v="1" aria-label="喜歡《${esc(s.title)}》"><i>${ic('heart')}</i>喜歡</button><button class="sm" data-a="svCard" data-v="0" aria-label="跳過《${esc(s.title)}》"><i>${ic('minus')}</i>沒感覺</button></div>
      <p class="use svuse">只用來調整推薦，不會加入收藏。<span class="svkey">也可以按鍵盤的左右鍵。</span></p><p class="sr" id="sv-say" role="status"></p></div>`;
  }

  /* ---------- 3 推薦 ---------- */
  const best = () => S.scripts.filter(s => !s.mine && TS.fair(s)).sort(TS.byFit).slice(0, 3);
  const polar = `<div class="svart" aria-hidden="true"><span><img src="assets/intro_boy.webp" alt=""></span><span><img src="assets/intro_girl.webp" alt=""></span><i>${ic('heart')}</i></div>`;
  function done(o) {
    const l = best(), any = !TS.isEmpty(answer(o));
    return `<div class="ob obend">${polar}<h1 tabindex="-1">先看看這<em>幾部</em></h1><p class="obsub">${any ? '依你的答案挑的。按愛心可以先收藏。' : '你還沒有選喜好，先從這幾部開始。'}</p>
      <ul class="svres">${l.map(s => `<li><span class="im">${img(coverUrl(s), '')}</span><div class="grow"><b>${esc(s.title)}</b><small>${esc([s.mode, s.card > 0 && '你滑過喜歡'].filter(Boolean).join('・'))}</small><div class="svhits">${TH.brief(s, 3).filter(x => x !== TH.OTHER).map(x => `<span class="${(s.hits || []).includes(x) ? 'hit' : ''}">${esc(x)}</span>`).join('')}</div></div><button class="ibtn${s.fav ? ' on' : ''}" data-a="fav" data-v="${s.id}" aria-label="${s.fav ? '取消收藏' : '收藏'}《${esc(s.title)}》" aria-pressed="${!!s.fav}">${ic('heart')}</button></li>`).join('')}</ul>
      <footer class="svfoot end"><button class="ibig" data-a="svDone">${o.solo || o.replay ? '完成' : '開始使用'}${ic('tick')}</button><button class="obskip" data-a="svAgain">改答案</button></footer></div>`;
  }
  const view = o => o.part === 'deck' && script(o.deck[o.at]) ? swipePage(o) : o.part === 'done' ? done(o) : pick(o);

  /* ---------- 動作 ---------- */
  const here = () => V.route === 'onboard' && V.ob.step === STEP, aim = q => { const e = $(q); if (e) e.focus({ preventScroll: true }); };
  const redraw = (act, v) => { render(); aim(`[data-a="${act}"][data-v="${CSS.escape(v)}"]`); };
  const turn = part => { V.ob.part = part; $('#view').scrollTop = 0; render(); $('#view').scrollTop = 0; aim('.ob h1'); };
  A.svPick = x => { const o = V.ob; o.picks[x] = !o.picks[x]; if (o.picks[x]) delete o.avoid[x]; H.play('tick'); redraw('svPick', x); };
  A.svNo = x => { const o = V.ob; o.avoid[x] = !o.avoid[x]; if (o.avoid[x]) delete o.picks[x]; H.play('tick'); redraw('svNo', x); };
  A.svMode = k => { const o = V.ob, was = TS.modeOf({ picks: on(o.picks) }); Object.keys(TS.MODE).forEach(x => delete o.picks[x]); if (was !== k) MODES.find(m => m[0] === k)[2].forEach(x => { o.picks[x] = true; }); H.play('tick'); redraw('svMode', k); };
  A.svAll = () => { V.ob.all = !V.ob.all; render(); aim('[data-a=svAll]'); };
  A.svOld = x => { V.ob.keep = V.ob.keep.filter(k => k !== x); render(); };
  A.svWipe = () => { V.ob.cards = []; render(); toast('已清除，儲存後生效'); };
  A.svTo = k => { const e = $('#sv-' + k); if (!e) return; e.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); aim('#sv-h-' + k); };
  let busy = false; const once = async f => { if (busy) return; busy = true; try { await f(); } catch (e) { failToast(e); } finally { busy = false; } };
  const home = () => { toast('故事喜好已儲存'); go('home'); };
  A.svSave = () => once(async () => { const o = V.ob; await save(o); await mark(o); await C.refreshScripts(); home(); });
  /* 存好這一頁再開始滑。玩過的劇本不再拿來滑 */
  A.svNext = () => once(async () => {
    const o = V.ob; await save(o); await mark(o); if (o.solo || o.replay) await C.loadPlayed().catch(e => console.warn(e.message)); if (V.ob !== o || !here()) return;
    Object.assign(o, { deck: pile(o), at: 0, log: [] }); if (o.deck.length) return turn('deck'); await end(o);
  });
  async function end(o) { await line; await mark(o); await C.refreshScripts(); if (V.ob !== o || !here()) return; if (o.solo && !personal()) return home(); turn('done'); }
  A.svEnd = () => once(() => end(V.ob));
  A.svAgain = () => turn('pick');
  A.svDone = () => once(async () => { const o = V.ob; if (o.solo || o.replay) return home(); return C.afterSurvey(); });
  /* 跳過整段。重看導覽時保留原本存好的 */
  A.obSkipStory = () => once(async () => {
    const o = V.ob; if (o.replay) return go('home'); const had = !TS.isEmpty(S.interests); Object.assign(o, fields()); if (!had) { await save(o); await mark(o); } return C.afterSurvey();
  });
  /* 從調查裡按返回。回傳 true 表示已經處理 */
  function prev() { const o = V.ob; if (!here() || o.part === 'pick') return false; turn('pick'); return true; }

  /* ---------- 滑 ---------- */
  /* FAR 滑過卡片寬度的比例、FLICK 甩的速度（px/ms），達到其中一個就算；TILT 最多歪幾度 */
  const FAR = .3, FLICK = .45, TILT = 9; let g = null;
  const pose = (el, d, y = 0) => { const q = Math.max(-1, Math.min(1, d / (el.offsetWidth * FAR || 1))); el.style.transform = d || y ? `translate(${d}px,${y}px) rotate(${calm() ? 0 : q * TILT}deg)` : ''; el.style.setProperty('--yes', Math.max(0, q).toFixed(2)); el.style.setProperty('--no', Math.max(0, -q).toFixed(2)); };
  /* v：1 喜歡、-1 不喜歡、0 沒感覺（不留紀錄） */
  function act(v) {
    const o = V.ob, id = o.deck[o.at], el = $('.svcard.top'); if (!here() || o.part !== 'deck' || !id || busy) return;
    o.log.push({ id, cards: o.cards }); o.cards = TS.swipe({ cards: o.cards }, id, v, new Date().toISOString()).cards; o.at++; H.play(v > 0 ? 'like' : v ? 'pass' : 'tick');
    save(o).catch(failToast); const foc = (document.activeElement && document.activeElement.dataset || {}).v, from = el && getComputedStyle(el).transform; if (o.at >= o.deck.length) { fly(el, v, from); return once(() => end(o)); }
    render(); fly(el, v, from); if (foc) aim(`[data-a=svCard][data-v="${foc}"]`); const s = script(o.deck[o.at]), say = $('#sv-say'); if (say && s) say.textContent = `${v ? WORD[v] : '跳過'}。第 ${o.at + 1} 張，${s.title}`;
  }
  /* 離開的那一張：留一個複本飛出去，下面的已經是新的一張 */
  function fly(el, v, from) {
    const box = $('.svdeck'); if (!el || !box || calm()) return; el.classList.add('gone'); el.setAttribute('aria-hidden', 'true'); el.inert = true; el.style.transform = ''; box.append(el);
    const a = M.an(el, [{ transform: from && from !== 'none' ? from : 'none', opacity: 1 }, v ? { transform: `translate(${v * 130}%,20px) rotate(${v * 16}deg)`, opacity: 1 } : { transform: 'translateY(-24px) scale(.96)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'both' }); if (!a) return el.remove(); a.finished.then(() => el.remove(), () => el.remove());
  }
  A.svCard = v => act(+v);
  A.svUndo = () => { const o = V.ob, l = o.log.pop(); if (!l || busy) return; o.cards = l.cards; o.at--; H.play('tick'); save(o).catch(failToast); render(); aim('[data-a=svUndo]:not(:disabled)'); };
  const root = $('#view');
  root.addEventListener('pointerdown', e => { const el = e.target.closest && e.target.closest('.svcard.top'); g = null; if (!el || !e.isPrimary || e.button || V.sheet || busy) return; g = { el, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, t: e.timeStamp, v: 0, on: false }; });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const x = e.clientX - g.x, y = e.clientY - g.y;
    if (!g.on) { if (Math.hypot(x, y) < 7) return; if (Math.abs(y) > Math.abs(x) * 1.2) { g = null; return; } g.on = true; g.el.classList.add('drag'); try { g.el.setPointerCapture(g.id); } catch (x2) { void x2; } }
    const dt = Math.max(1, e.timeStamp - g.t); g.v = .6 * (e.clientX - g.lx) / dt + .4 * g.v; g.lx = e.clientX; g.t = e.timeStamp; pose(g.el, x, y * .25);
  });
  const up = (e, ok) => { if (!g || e.pointerId !== g.id) return; const o = g, d = e.clientX - o.x; g = null; if (!o.on) return; o.el.classList.remove('drag'); const v = e.timeStamp - o.t > 90 ? 0 : o.v, s = Math.sign(d); if (ok && o.el.isConnected && s && v * s > -.1 && (Math.abs(d) > o.el.offsetWidth * FAR || Math.abs(v) > FLICK && Math.abs(d) > 24)) return act(s); pose(o.el, 0); };
  addEventListener('pointerup', e => up(e, true)); addEventListener('pointercancel', e => up(e, false));
  addEventListener('keydown', e => { const v = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!v || !here() || V.ob.part !== 'deck' || V.sheet || e.altKey || e.ctrlKey || e.metaKey || e.repeat || $('.tour')) return; e.preventDefault(); act(v); });
  return { view, fields, prev, answer, pile };
};
