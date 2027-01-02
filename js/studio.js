/* =====================================================================
 * 鏡伴 Meeror｜畫面：劇本創建（自行設定、AI 訪談、預覽生成）與 AI 即時推進的故事
 * 欄位、選項、說明都來自 js/engine/schema.js，新增欄位不用改這裡。
 * 資料一律經過 API.studio；AI 沒有接上時直接說明，不用範本內容代替。
 * ===================================================================== */
window.MEEROR_STUDIO = function (C) {
  const { H, FEEL, M, API, S, V, VIEWS, SHEETS, A, F, I, CH, $, esc, ic, img, coverUrl, scriptById, ensureScript, refreshScripts, subTop, toast, failToast, render, renderSheet, go, startRate, freshRoute, sleep } = C;
  const D = window.MeerorEngine.schema, MOD = D.MODULES, X = API.studio;
  const sheet = s => { V.sheet = s; renderSheet(); }, open = r => { V.sheet = null; freshRoute(); go(r); }, top = () => { $('#view').scrollTop = 0; };
  const nl = t => esc(t).replace(/\n/g, '<br>'), para = t => String(t || '').split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('');
  let ai = { ai: { ready: false, provider: '', reason: '' }, online: false }, known = false, ST = null, AS = null; const INFO = {};
  const TH = C.TH, DRESS = C.DRESS, coverSrc = DRESS.src;
  const noAI = () => ai.ai.ready ? '' : `<p class="stnote" role="status">這裡還沒有接上 AI。你可以先填寫並儲存設定；AI 協助、訪談、生成和遊玩要接上後才能使用。</p>`;

  /* 進入 App 與每次離開創作時更新 */
  async function refresh() { X.status().then(x => { const was = ai.ai.ready + '' + ai.online; ai = x; known = true; if (was !== x.ai.ready + '' + x.online && V.route === 'studio') render(); if (V.sheet && V.sheet.k === 'script') renderSheet(); }).catch(e => console.warn(e.message)); [S.drafts] = await Promise.all([X.list(), DRESS.load()]); }

  /* =====================================================================
   * 我的創作：草稿
   * ===================================================================== */
  const drafts = () => { const l = S.drafts || []; return (ai.online ? '<button class="stskip" data-a="stJoinAsk">有朋友的邀請碼？加入故事</button>' : '') + (l.length ? `<div class="sec" style="margin:24px 0 6px"><h2>製作中</h2></div>${l.map(d => `<div class="wrow"><button class="grow" data-a="stOpen" data-v="${d.id}"><span class="th">${img(coverSrc(d), '')}</span><span class="grow"><b>${esc(d.title || '還沒命名的劇本')}</b><span class="small mute">${d.interview ? `AI 訪談中，已確認 ${d.facts} 項` : '自行設定'}${d.parent_title ? `・衍生自《${esc(d.parent_title)}》` : ''}</span></span></button><button class="ibtn" data-a="stDelAsk" data-v="${d.id}" aria-label="刪除「${esc(d.title || '還沒命名的劇本')}」">${ic('close')}</button></div>`).join('')}` : ''); };
  SHEETS.stDel = s => `<h3>刪除這份草稿？</h3><p class="small">設定和訪談內容都會刪除，無法復原。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="stDel" data-v="${s.id}">確定刪除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.stDelAsk = id => sheet({ k: 'stDel', id });
  A.stDel = async id => { try { await X.remove(id); await Promise.all([refresh(), C.SERIES.load()]); V.sheet = null; render(); toast('已刪除草稿'); } catch (e) { failToast(e); } };

  /* =====================================================================
   * 進入創建
   * ===================================================================== */
  const start = (view, s, more) => { ST = Object.assign({ view, s, step: 0, open: '', iv: null, dirty: {}, saved: '', busy: '', err: '' }, more); open('create'); };
  A.createStart = async from => {
    try {
      ai = await X.status(); let parent = null;
      if (from) { const l = await API.scripts.lineage(from), w = l.script, root = l.ancestors[l.ancestors.length - 1] || w; S.other[w.id] = w; if (!w.rights.derive) return toast('這部作品的授權不允許衍生'); parent = { id: w.id, title: w.title, canon: `《${root.title}》${root.desc}`, theme: w.theme, tags: w.tags, look: C.LOOKS.of(w), mode: w.mode === '雙人' ? 'duo' : 'solo', cover: w.cover }; }
      start('mode', null, { parent });
    } catch (e) { failToast(e); }
  };
  A.stMode = async k => {
    if (ST.busy) return; if (k === 'talk' && !ai.ai.ready) return toast('AI 訪談需要先接上 AI'); ST.busy = 'create';
    try { ST.s = await X.create(ST.parent ? { parent: ST.parent } : {}); ST.view = k; ST.busy = ''; render(); top(); } catch (e) { ST.busy = ''; failToast(e); }
  };
  A.stOpen = async id => {
    try { ai = await X.status(); const s = await X.get(id), iv = s.interview && s.interview !== 'applied' ? await X.interview(id) : null; start(iv ? iv.status === 'review' ? 'review' : 'talk' : 'form', s, { iv }); } catch (e) { failToast(e); }
  };
  /* 生成後的作品：複製成新草稿，原作品不變 */
  A.stRevise = id => sheet({ k: 'stRevise', id });
  SHEETS.stRevise = s => `<h3>調整並重新生成</h3><p class="small">生成後的劇本不能直接修改。會用目前的設定建立一份新草稿，調整後再重新生成；原本的作品和玩過的故事都不會改變。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="stReviseGo" data-v="${s.id}">建立新草稿</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.stReviseGo = async id => { try { const s = await X.revise(id); await refresh(); start('form', s); } catch (e) { failToast(e); } };
  A.stExit = async () => { try { if (ST && ST.s && !(await flush())) return; await Promise.all([refresh(), refreshScripts()]); } catch (e) { console.warn(e); } ST = null; open('studio'); };

  VIEWS.create = () => { if (!ST) return `<div class="lib">${subTop('創建劇本', 'data-a="go" data-v="studio"')}<p class="empty">請從「我的創作」開始</p></div>`; return { mode: vMode, form: vForm, talk: vTalk, review: vReview, preview: vPreview, busy: vBusy, done: vDone }[ST.view](); };
  const vMode = () => `<div class="lib">${subTop(ST.parent ? `衍生《${esc(ST.parent.title)}》` : '創建新劇本', 'data-a="stExit"')}<div class="pad stmode">
    <h1>想怎麼開始？</h1>${ST.parent ? '<p class="note">原作的核心世界觀會保留，AI 也不能違反。</p>' : ''}${noAI()}
    <button data-a="stMode" data-v="talk" ${ai.ai.ready ? '' : 'disabled'}><b>和 AI 聊聊</b><span>說出腦中的畫面，AI 一次問一件事，再幫你整理成完整設定。</span>${ic('chev')}</button>
    <button data-a="stMode" data-v="form"><b>自己填寫</b><span>已經想好了，就依步驟填。卡住的欄位可以請 AI 提議。</span>${ic('chev')}</button>
    <p class="note">兩種方式可以隨時切換，內容會自動儲存。</p></div></div>`;
  const vBusy = () => `<div class="lib cbusy" aria-live="polite"><i class="spin"></i><b>AI 正在讀你的設定</b><p class="small mute">檢查矛盾、準備開場和角色的打算。可能需要一兩分鐘，請不要關閉畫面。</p></div>`;

  /* =====================================================================
   * 自行設定
   * ===================================================================== */
  const key = (m, k, c) => m + '|' + k + '|' + (c || ''), rec = (m, c) => m === 'characters' ? ST.s.characters.find(x => x.id === c) || {} : ST.s[m];
  const val = (m, k, c) => { const q = key(m, k, c); return q in ST.dirty ? ST.dirty[q] : rec(m, c)[k]; };
  /* 儲存：依模組分開送出，只更新改過的欄位。失敗時內容留在畫面上，下次再送 */
  let line = Promise.resolve(true), timer;
  const mark = t => { if (!ST) return; ST.saved = t; const el = $('#st-save'); if (el) el.textContent = t; };
  function flush() {
    clearTimeout(timer); const me = ST;
    return line = line.then(async () => {
      const groups = {}; Object.entries(me.dirty).forEach(([q, v]) => { const [m, k, c] = q.split('|'), g = m + '|' + c; (groups[g] = groups[g] || {})[k] = v; });
      if (!Object.keys(groups).length) return true; mark('儲存中');
      for (const [g, data] of Object.entries(groups)) {
        const [m, c] = g.split('|');
        try { me.s = c ? await X.patchCharacter(me.s.id, c, data) : await X.patch(me.s.id, m, data); Object.entries(data).forEach(([k, v]) => { const q = key(m, k, c); if (me.dirty[q] === v) delete me.dirty[q]; }); } catch (e) { mark('還沒儲存'); failToast(e); return false; }
      }
      mark('已儲存'); return true;
    });
  }
  const put = (el, v, now) => { const [m, k, c] = el.dataset.f.split('|'); ST.dirty[key(m, k, c)] = v; mark('還沒儲存'); clearTimeout(timer); if (now) return flush(); timer = setTimeout(flush, 900); };
  const read = el => el.dataset.t === 'list' ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value;
  I.stText = el => { put(el, read(el)); }; CH.stText = el => { put(el, read(el), true); };
  A.stPick = async (v, el) => { const [m, k, c] = el.dataset.f.split('|'), d = D.field(m, k), cur = val(m, k, c); let n = cur === v && !d.fallback ? '' : v; if (d.type === 'picks') { n = cur.includes(v) ? cur.filter(x => x !== v) : cur.concat(v); if (n.length > d.limit) return toast(`最多選 ${d.limit} 個`); } put(el, n, true); render(); await line; if (V.route === 'create') render(); };
  /* 結局 */
  const endKey = key('story', 'endings');
  const ends = () => (val('story', 'endings') || []).map(e => ({ ...e })), putEnds = (l, now) => { ST.dirty[endKey] = l; mark('還沒儲存'); clearTimeout(timer); if (now) return flush(); timer = setTimeout(flush, 900); };
  A.stEndAdd = t => { const l = ends(); if (l.length >= MOD.story.fields.endings.limit) return toast('結局數量已經到達上限'); putEnds(l.concat({ id: 'e' + Date.now().toString(36), type: t, name: '', condition: '' })); render(); };
  A.stEndDel = async id => { const p = putEnds(ends().filter(e => e.id !== id), true); render(); await p; };
  I.stEnd = el => { const [id, k] = el.dataset.v.split('|'), l = ends(), e = l.find(x => x.id === id); if (e) { e[k] = el.value; putEnds(l); } };

  const TAG = { interview: '來自訪談', ai_accepted: 'AI 提議，你已採用' };
  function fieldUI(m, k, c) {
    const d = D.field(m, k), v = val(m, k, c), f = `${m}|${k}|${c || ''}`, id = `st-${m}-${k}-${c || ''}`, conf = c ? null : ST.s.confirmed[m + '.' + k], base = c ? 'characters.' + c : m;
    const sug = ST.s.suggestions.find(x => x.module === base && x.field === k), wait = ST.busy === f || ST.busy === base, helps = !D.isDress(m, k) && m !== 'license' && m !== 'interaction' && !(c && k === 'name');
    const tag = conf && TAG[conf.source] || (!conf && d.fallback && m !== 'license' ? '預設值' : '');
    const chips = (l, by = id + '-l') => `<div class="chips" role="${d.type === 'pick' ? 'radiogroup' : 'group'}" aria-labelledby="${by}">${l.map(([x, t]) => { const on = d.type === 'picks' ? v.includes(x) : v === x; return `<button type="button" class="chip ${on ? 'on' : ''}" ${d.type === 'pick' ? `role="radio" aria-checked="${on}"` : `aria-pressed="${on}"`} data-a="stPick" data-f="${f}" data-v="${x}">${t}</button>`; }).join('')}</div>`;
    let body;
    if (k === 'cover') body = DRESS.cover(dress.get()); else if (m === 'basic' && k === 'backdrop') body = DRESS.backdrop(dress.get()); else if (k === 'music') body = DRESS.music(dress.get()); else if (k === 'look') body = C.LOOKS.field(dress.get());
    else if (k === 'tags') body = `<p class="note" role="status">已選 ${v.length}／${d.limit}</p>` + TH.TAG_GROUPS.map((g, i) => `<h4 class="qh" id="${id}-g${i}">${g.name}</h4>${chips(g.tags.map(([t]) => [t, t]), `${id}-g${i}`)}`).join('');
    else if (k === 'theme') body = chips(d.options) + (TH.themeOf(v) ? `<p class="note" role="status">${TH.themeOf(v).name}：${TH.themeOf(v).line}。</p>` : '');
    else if (d.type === 'pick' || d.type === 'picks') body = chips(d.options);
    else if (d.type === 'endings') body = `${v.map(e => `<div class="stend"><div class="row between"><b>${(D.ENDINGS.find(o => o[0] === e.type) || [0, ''])[1]}結局</b><button type="button" class="ibtn" data-a="stEndDel" data-v="${esc(e.id)}" aria-label="移除這個結局">${ic('close')}</button></div><input class="inp" aria-label="結局名稱" maxlength="40" placeholder="名稱" data-i="stEnd" data-v="${esc(e.id)}|name" value="${esc(e.name)}"><textarea class="inp" rows="2" aria-label="達成條件" maxlength="200" placeholder="達成條件" data-i="stEnd" data-v="${esc(e.id)}|condition">${esc(e.condition)}</textarea></div>`).join('')}<div class="chips">${D.ENDINGS.map(([x, t]) => `<button type="button" class="chip" data-a="stEndAdd" data-v="${x}">${ic('plus')}${t}</button>`).join('')}</div>`;
    else if (d.type === 'text') body = `<input class="inp" id="${id}" maxlength="${d.max}" placeholder="${esc(d.ph || '')}" data-i="stText" data-c="stText" data-f="${f}" value="${esc(v)}">`;
    else body = `<textarea class="inp" id="${id}" rows="3" ${d.type === 'list' ? 'data-t="list"' : `maxlength="${d.max}"`} placeholder="${esc(d.ph || '')}" data-i="stText" data-c="stText" data-f="${f}">${esc(d.type === 'list' ? v.join('\n') : v)}</textarea>`;
    return `<div class="stf"><div class="stl"><label id="${id}-l" ${['text', 'long', 'list'].includes(d.type) && !D.isDress(m, k) ? `for="${id}"` : ''}>${d.label}${d.need && !(k === 'background' && ST.s.canon) ? '<em>必填</em>' : ''}</label>${tag ? `<span class="sttag">${tag}</span>` : ''}${helps && ai.ai.ready ? `<button type="button" class="sthelp" data-a="stAssist" data-v="${f}" ${ST.busy ? 'disabled' : ''} aria-label="請 AI 提議${d.label}">${wait ? 'AI 思考中' : 'AI 提議'}</button>` : ''}</div>
      ${d.hint ? `<p class="note">${d.hint}</p>` : ''}${body}${sug ? sugUI(sug, d) : ''}</div>`;
  }
  const sugUI = (x, d) => `<div class="stsug" role="group" aria-label="AI 提議"><span class="small">AI 提議，還沒採用</span><p>${nl(d ? D.show(d, x.value) : Object.entries(x.value).filter(([k, v]) => D.field('characters', k) && v).map(([k, v]) => D.field('characters', k).label + '：' + v).join('\n'))}</p>${x.reason ? `<p class="note">${esc(x.reason)}</p>` : ''}<div class="row"><button type="button" class="btn sm" data-a="stDecide" data-v="${x.id}|1">採用</button><button type="button" class="btn sm line" data-a="stDecide" data-v="${x.id}|">不要</button></div></div>`;
  A.stAssist = async f => {
    const [m, k, c] = f.split('|'); if (!(await flush())) return; const me = ST; me.busy = k ? f : c ? 'characters.' + c : m; render();
    try { me.s = await X.assist(me.s.id, { module: m, ...(k ? { field: k } : {}), ...(c ? { character_id: c } : {}) }); } catch (e) { failToast(e); } me.busy = ''; if (V.route === 'create' && ST === me) render();
  };
  A.stDecide = async v => { const [id, ok] = v.split('|'), x = ST.s.suggestions.find(x => x.id === id); try { if (!(await flush())) return; ST.s = await X.decide(ST.s.id, id, { accept: !!ok }); if (ok && x && x.module === 'characters') ST.open = (ST.s.characters[ST.s.characters.length - 1] || {}).id; render(); } catch (e) { failToast(e); } };

  /* 封面、背景、音樂與介面風格（js/dress.js）讀寫的地方：目前這份草稿 */
  const dress = { server: true, get: () => Object.fromEntries(D.DRESS.concat('theme', 'tags', 'title', 'summary').map(k => [k, val('basic', k)])), async set(k, v) { ST.dirty[key('basic', k)] = v; mark('還沒儲存'); await flush(); dress.paint(); }, paint: () => { if (V.route === 'create' && ST && ST.s) render(); } };

  /* 最後一步「狀態與資訊」不是欄位模組，畫面在 js/tracks-form.js */
  const TF = window.MEEROR_TRACKS_FORM(C, { X, st: () => ST, flush: () => flush(), set: s => { ST.s = s; mark('已儲存'); }, ai: () => ai.ai.ready });
  const STEPS = D.STEPS.filter(m => m !== 'license').concat('tracks'), STEP = { ...MOD, tracks: { label: '狀態與資訊', hint: '遊玩時要記住、讓玩家隨時查看的事。可以先跳過。', fields: {} } };
  /* 套用目前的遊玩方式決定要不要顯示雙人欄位，未儲存的選擇也算 */
  const now = () => ({ ...ST.s, basic: { ...ST.s.basic, players: val('basic', 'players') }, interaction: { ...ST.s.interaction, mode: val('interaction', 'mode'), decision: val('interaction', 'decision') } });
  const shownFields = m => Object.keys(MOD[m].fields).filter(k => D.applies(MOD[m].fields[k], now()) && !(D.isDress(m, k) && k.endsWith('_scope')));   // 範圍和背景、音樂畫在一起
  function vForm() {
    const m = STEPS[ST.step], M = STEP[m], s = ST.s, miss = x => s.missing.some(y => y.module === x);
    const chars = () => `${s.characters.map((c, i) => `<div class="stchar ${ST.open === c.id ? 'on' : ''}"><div class="row between"><button type="button" class="grow" data-a="stChar" data-v="${c.id}" aria-expanded="${ST.open === c.id}"><b>${esc(val(m, 'name', c.id) || `第 ${i + 1} 位角色`)}</b><span class="small mute">${esc(val(m, 'identity', c.id) || '還沒有身分')}</span></button><button type="button" class="ibtn" data-a="stCharDel" data-v="${c.id}" aria-label="移除這位角色">${ic('close')}</button></div>${ST.open === c.id ? `<div class="stack">${ai.ai.ready ? `<button type="button" class="btn sm line" data-a="stAssist" data-v="characters||${c.id}" ${ST.busy ? 'disabled' : ''}>${ST.busy === 'characters.' + c.id ? 'AI 思考中' : '請 AI 補上空白欄位'}</button>` : ''}${Object.keys(M.fields).map(k => fieldUI(m, k, c.id)).join('')}</div>` : ''}</div>`).join('')}
      ${s.suggestions.filter(x => x.module === 'characters').map(x => sugUI(x)).join('')}<div class="row"><button type="button" class="btn line grow" data-a="stCharAdd">${ic('plus')}新增角色</button>${ai.ai.ready ? `<button type="button" class="btn line grow" data-a="stAssist" data-v="characters||" ${ST.busy ? 'disabled' : ''}>${ST.busy === 'characters' ? 'AI 思考中' : '請 AI 提議角色'}</button>` : ''}</div>`;
    return `<div class="lib cask">${subTop(s.parent_title ? `衍生《${esc(s.parent_title)}》` : '創建劇本', 'data-a="stExit"', `<span class="small mute stsave" id="st-save" role="status">${ST.saved}</span>`)}
      <nav class="ststeps" aria-label="步驟">${STEPS.map((x, i) => `<button data-a="stGo" data-v="${i}" class="${i === ST.step ? 'on' : ''}${miss(x) ? ' miss' : ''}" ${i === ST.step ? 'aria-current="step"' : ''} aria-label="${STEP[x].label}${miss(x) ? '，還有必填' : ''}"><i></i></button>`).join('')}</nav>
      <div class="pad grow stform"><p class="small mute">第 ${ST.step + 1} 步，共 ${STEPS.length} 步</p><h1>${M.label}</h1><p class="note">${M.hint}</p>${ST.step ? '' : noAI()}
      ${ai.ai.ready ? `<div class="row stways">${ST.step === 0 ? `<button type="button" class="btn sm line" data-a="stTalk">${s.interview ? '回到 AI 訪談' : '改用 AI 訪談'}</button>` : ''}${['characters', 'interaction', 'tracks'].includes(m) ? '' : `<button type="button" class="btn sm line" data-a="stAssist" data-v="${m}||" ${ST.busy ? 'disabled' : ''}>${ST.busy === m ? 'AI 思考中' : '請 AI 補上空白欄位'}</button>`}</div>` : ''}
      ${m === 'world' && s.canon ? `<div class="stcanon"><b>原作的核心世界觀</b>${para(s.canon)}<p class="note">會一起交給 AI，不能修改。</p></div>` : ''}
      ${m === 'characters' ? chars() : m === 'tracks' ? TF.step() : shownFields(m).map(k => fieldUI(m, k)).join('')}${m === 'basic' ? C.SERIES.field(s.id) : ''}
      ${m === 'interaction' ? `<p class="note">自訂行動會比 AI 選項多花點數，費率還沒公布，目前不會扣點。劇本頁會顯示玩家的平均體驗輪數。</p>` : ''}</div>
      <div class="cfoot row">${ST.step ? `<button class="btn line" data-a="stGo" data-v="${ST.step - 1}">上一步</button>` : ''}<button class="btn grow" data-a="stGo" data-v="${ST.step + 1}">${ST.step === STEPS.length - 1 ? '預覽劇本' : '下一步'}</button></div></div>`;
  }
  A.stGo = async i => { await flush(); ST.step = Math.min(+i, STEPS.length); if (ST.step === STEPS.length) { ST.step--; ST.view = 'preview'; } else ST.view = 'form'; V.sheet = null; render(); top(); };
  A.stChar = async id => { await flush(); ST.open = ST.open === id ? '' : id; render(); };
  A.stCharAdd = async () => { if (!(await flush())) return; try { ST.s = await X.addCharacter(ST.s.id, {}); ST.open = ST.s.added; render(); const el = $(`#st-characters-name-${ST.open}`); if (el) el.focus(); } catch (e) { failToast(e); } };
  A.stCharDel = id => { const c = ST.s.characters.find(x => x.id === id) || {}; sheet({ k: 'stCharDel', id, name: val('characters', 'name', id) || c.name || '這位角色' }); };
  SHEETS.stCharDel = s => `<h3>移除${esc(s.name)}？</h3><p class="small">這位角色的設定會一起刪除。</p><div class="stack" style="margin-top:14px"><button class="btn danger block" data-a="stCharDelGo" data-v="${s.id}">確定移除</button><button class="btn line block" data-a="closeSheet">取消</button></div>`;
  A.stCharDelGo = async id => { Object.keys(ST.dirty).forEach(q => { if (q.endsWith('|' + id)) delete ST.dirty[q]; }); try { ST.s = await X.removeCharacter(ST.s.id, id); V.sheet = null; render(); } catch (e) { failToast(e); } };

  /* =====================================================================
   * AI 訪談：一次只談一件事。目前的問題放大顯示，談過的內容往上收
   * ===================================================================== */
  A.stTalk = async () => { if (!(await flush())) return; try { ST.iv = await X.interview(ST.s.id); ST.view = 'talk'; render(); down(); } catch (e) { failToast(e); } };
  const down = () => { const v = $('#view'), q = $('#st-q'); if (q) v.scrollTop = Math.max(0, q.offsetTop - 120); };
  function vTalk() {
    const iv = ST.iv, busy = ST.busy === 'talk', head = (extra = '') => subTop('AI 訪談', 'data-a="stExit"', extra);
    const composer = (ph, label) => `<form class="stcomp" data-s="stSay"><label class="sr" for="st-say">${label}</label><textarea class="inp" id="st-say" rows="2" maxlength="1000" placeholder="${ph}" data-i="stSay" ${busy ? 'disabled' : ''}>${esc(ST.say || '')}</textarea><button class="btn" ${busy ? 'disabled' : ''}>${iv ? '回答' : '開始'}</button></form>`;
    if (!iv) return `<div class="lib sttalk">${head()}<div class="pad grow"><h1 class="stq">你腦中的故事，<br>最先出現的是什麼？</h1><p class="note">一個畫面、一個人、一句話都可以。${ST.s.canon ? '原作的核心世界觀會保留。' : ''}</p>${busy ? '<p class="stthink" role="status">AI 正在讀你的想法</p>' : ''}${ST.err ? `<p class="stnote" role="alert">${esc(ST.err)}</p>` : ''}</div><div class="cfoot">${composer('例如：每個人都忘了昨天，只有我記得', '你的想法')}</div></div>`;
    const ms = iv.messages, lastAi = !iv.waiting && ms[ms.length - 1], old = lastAi ? ms.slice(0, -1) : ms, q = iv.question;
    const said = lastAi ? q ? lastAi.text.replace(q.text, '').trim() : lastAi.text : '';
    return `<div class="lib sttalk">${head(`<button class="btn sm line" data-a="stNotes">故事筆記 ${iv.facts.length}</button>`)}<div class="pad grow">
      <div class="stlog">${old.map(m => m.role === 'user' ? `<div class="me"><p>${nl(m.text)}</p><button data-a="stEditAsk" data-v="${m.seq}" ${busy || iv.waiting ? 'disabled' : ''}>修改${m.edited ? '（已改過）' : ''}</button></div>` : `<div class="ai">${para(m.text)}</div>`).join('')}</div>
      <div id="st-q" aria-live="polite">${busy ? '<p class="stthink">AI 正在想</p>' : iv.waiting ? `<div class="stnote" role="alert"><p>${esc(ST.err || 'AI 還沒有回應你的上一段話。')}你的回答已經存好。</p><button class="btn sm" data-a="stRetry">再試一次</button></div>`
        : `${said ? `<div class="ai">${para(said)}</div>` : ''}<h1 class="stq">${esc(q ? q.text : '要談的都談過了')}</h1>${q ? `${(q.options || []).length ? `<div class="chips">${q.options.map(o => `<button class="chip" data-a="stSayOpt" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}<button class="stskip" data-a="stSkip">先跳過這題</button>` : ''}`}</div></div>
      <div class="cfoot">${iv.waiting && !busy ? '' : composer(q ? '說說你的想法' : '還想補充什麼都可以說', '你的回答')}<button class="btn line block" data-a="stFinish" ${busy || iv.waiting || !iv.facts.length ? 'disabled' : ''}>整理成劇本設定</button></div></div>`;
  }
  I.stSay = el => { ST.say = el.value; };
  async function talk(fn, keep) {
    const me = ST; if (me.busy) return; me.busy = 'talk'; me.err = ''; render(); down();
    try { me.iv = await fn(); me.say = ''; } catch (e) { me.err = e.message; try { const iv = await X.interview(me.s.id); if (iv) { me.iv = iv; if (iv.waiting && !keep) me.say = ''; } } catch (x) { console.warn(x); } if (!(me.iv && me.iv.waiting)) failToast(e); }
    me.busy = ''; if (V.route === 'create' && ST === me) { render(); down(); }
  }
  const say = t => { const x = String(t || '').trim(); if (!x) return toast('先寫一點內容'); ST.say = x; return talk(() => ST.iv ? X.answer(ST.s.id, { text: x }) : X.startInterview(ST.s.id, { idea: x })); };
  F.stSay = f => say(f.querySelector('textarea').value); A.stSayOpt = v => say(v); A.stRetry = () => talk(() => X.answer(ST.s.id, {})); A.stSkip = () => talk(() => X.skip(ST.s.id));
  A.stEditAsk = seq => { const m = ST.iv.messages.find(x => x.seq === +seq); sheet({ k: 'stEdit', seq: +seq, text: m.text }); };
  SHEETS.stEdit = s => `<h3>修改這段回答</h3><form data-s="stEdit" class="stack"><textarea class="inp" name="t" rows="5" maxlength="1000" aria-label="你的回答">${esc(s.text)}</textarea><p class="note">由這段回答整理出的設定會重新整理。</p><button class="btn block">儲存並重新整理</button></form>`;
  F.stEdit = f => { const seq = V.sheet.seq, t = f.t.value.trim(); if (!t) return toast('先寫一點內容'); V.sheet = null; renderSheet(); return talk(() => X.editAnswer(ST.s.id, seq, { text: t }), true); };
  /* 故事筆記：已確認、AI 推測、還沒談到，三者分開 */
  A.stNotes = () => sheet({ k: 'stNotes' });
  const factRow = (x, guess) => `<div class="stfact ${guess ? 'guess' : ''}"><span class="small">${esc(x.label)}</span><p>${nl(x.text)}</p>${guess ? x.reason ? `<p class="note">${esc(x.reason)}</p>` : '' : x.quote ? `<p class="note">你說：「${esc(x.quote)}」</p>` : x.source === 'ai_accepted' ? '<p class="note">AI 推測，你已採用</p>' : ''}<div class="row">${guess ? `<button class="btn sm" data-a="stFact" data-v="accept|${esc(x.path)}">採用</button>` : ''}<button class="btn sm line" data-a="stFactEdit" data-v="${esc(x.path)}">修改</button><button class="btn sm line" data-a="stFact" data-v="remove|${esc(x.path)}">${guess ? '不要' : '移除'}</button></div></div>`;
  SHEETS.stNotes = () => { const iv = ST.iv; return `<h3>故事筆記</h3><p class="note">只有「已確認」會寫進劇本。</p><h4 class="sth4">已確認 ${iv.facts.length}</h4>${iv.facts.map(x => factRow(x)).join('') || '<p class="note">還沒有</p>'}<h4 class="sth4">AI 推測，等你確認 ${iv.guesses.length}</h4>${iv.guesses.map(x => factRow(x, 1)).join('') || '<p class="note">目前沒有</p>'}<h4 class="sth4">還沒談到</h4><p class="small mute">${iv.todo.map(x => esc(x.label)).join('、') || '都談過了'}</p>`; };
  const repaint = () => { render(); if (V.sheet) renderSheet(); };
  A.stFact = async v => { const i = v.indexOf('|'), act = v.slice(0, i), path = v.slice(i + 1); try { ST.iv = await X.setFact(ST.s.id, { path, [act]: true }); repaint(); } catch (e) { failToast(e); } };
  const defOf = p => { const a = p.split('.'); return D.field(a[0], a[a.length - 1]); };
  A.stFactEdit = path => { const x = ST.iv.facts.concat(ST.iv.guesses).find(x => x.path === path); sheet({ k: 'stFact', path, label: x.label, value: JSON.parse(JSON.stringify(x.value)), back: V.sheet ? 'stNotes' : '' }); };
  SHEETS.stFact = s => { const d = defOf(s.path); return `<h3>${esc(s.label)}</h3><form data-s="stFact" class="stack">${d.type === 'pick' || d.type === 'picks' ? `<div class="chips">${d.options.map(([x, t]) => { const on = d.type === 'pick' ? s.value === x : s.value.includes(x); return `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="stFactPick" data-v="${x}">${t}</button>`; }).join('')}</div>`
    : d.type === 'endings' ? s.value.map((e, i) => `<div class="stend"><b>${(D.ENDINGS.find(o => o[0] === e.type) || [0, ''])[1]}結局</b><input class="inp" name="n${i}" maxlength="40" aria-label="結局名稱" value="${esc(e.name)}"><textarea class="inp" name="c${i}" rows="2" maxlength="200" aria-label="達成條件">${esc(e.condition)}</textarea></div>`).join('')
    : `<textarea class="inp" name="t" rows="5" ${d.type === 'list' ? '' : `maxlength="${d.max}"`} aria-label="${esc(s.label)}">${esc(d.type === 'list' ? s.value.join('\n') : s.value)}</textarea>${d.type === 'list' ? '<p class="note">一行一條</p>' : ''}`}<button class="btn block">儲存為已確認</button></form>`; };
  A.stFactPick = v => { const s = V.sheet, d = defOf(s.path); s.value = d.type === 'pick' ? v : s.value.includes(v) ? s.value.filter(x => x !== v) : s.value.concat(v).slice(-d.limit); renderSheet(); };
  F.stFact = async f => {
    const s = V.sheet, d = defOf(s.path), value = d.type === 'pick' || d.type === 'picks' ? s.value : d.type === 'endings' ? s.value.map((e, i) => ({ ...e, name: f['n' + i].value, condition: f['c' + i].value })) : d.type === 'list' ? f.t.value.split('\n') : f.t.value;
    try { ST.iv = await X.setFact(ST.s.id, { path: s.path, value }); V.sheet = s.back ? { k: s.back } : null; repaint(); } catch (e) { failToast(e); }
  };
  A.stFinish = async () => { const me = ST; await talk(() => X.finishInterview(me.s.id)); if (ST === me && me.iv.status === 'review') { me.view = 'review'; render(); top(); } };

  /* 訪談整理：逐項預覽、修改、確認 */
  const group = p => p.split('.')[0];
  function vReview() {
    const iv = ST.iv;
    return `<div class="lib cask">${subTop('確認設定', 'data-a="stBackTalk"')}<div class="pad grow stform"><h1>這是你的故事嗎？</h1><p class="note">你親口說過的已經確認。AI 推測的內容要按「採用」才會寫進劇本。</p>
      ${D.STEPS.filter(m => iv.facts.concat(iv.guesses).some(x => group(x.path) === m)).map(m => { const g = iv.guesses.filter(x => group(x.path) === m); return `<section class="strev"><div class="row between"><h2>${MOD[m].label}</h2>${g.length > 1 ? `<button class="btn sm line" data-a="stAll" data-v="${m}">採用這組的 ${g.length} 項推測</button>` : ''}</div>${iv.facts.filter(x => group(x.path) === m).map(x => factRow(x)).join('')}${g.map(x => factRow(x, 1)).join('')}</section>`; }).join('')}</div>
      <div class="cfoot">${iv.guesses.length ? `<p class="note">還有 ${iv.guesses.length} 項推測沒有採用，不會寫進劇本。</p>` : ''}<button class="btn block" data-a="stApply" ${iv.facts.length && !ST.busy ? '' : 'disabled'}>填入劇本設定</button></div></div>`;
  }
  A.stBackTalk = () => { ST.view = 'talk'; render(); down(); };
  A.stAll = async m => { try { for (const x of ST.iv.guesses.filter(x => group(x.path) === m)) ST.iv = await X.setFact(ST.s.id, { path: x.path, accept: true }); } catch (e) { failToast(e); } render(); };
  A.stApply = async () => { ST.busy = 'apply'; try { ST.s = await X.applyInterview(ST.s.id, { items: ST.iv.facts.map(x => ({ path: x.path })) }); ST.view = 'preview'; ST.busy = ''; render(); top(); toast('已填入各步驟，可以繼續修改'); } catch (e) { ST.busy = ''; failToast(e); } };

  /* =====================================================================
   * 預覽與正式生成
   * ===================================================================== */
  function vPreview() {
    const s = ST.s, w = now(), lic = MOD.license.fields, edit = m => `<button class="sthelp" data-a="stGo" data-v="${STEPS.indexOf(m)}" aria-label="修改${STEP[m].label}">修改</button>`;
    const sec = (t, m, body) => `<section class="strev"><div class="row between"><h2>${t}</h2>${edit(m)}</div>${body}</section>`, dl = (m, keys, quiet) => { const l = keys.filter(k => D.applies(D.field(m, k), w) && !D.isEmpty(s[m][k])); return l.length ? `<dl class="dinfo">${l.map(k => `<div><dt>${D.field(m, k).label}</dt><dd>${D.field(m, k).type === 'list' ? s[m][k].map(x => esc(x)).join('<br>') : nl(D.show(D.field(m, k), s[m][k]))}</dd></div>`).join('')}</dl>` : quiet ? '' : '<p class="note">還沒有填寫</p>'; };
    return `<div class="lib cask">${subTop('劇本預覽', `data-a="stGo" data-v="${STEPS.length - 1}"`, `<span class="small mute stsave" id="st-save" role="status">${ST.saved}</span>`)}<div class="stcover">${img(coverSrc(s.basic), '')}<div><h1>${esc(s.basic.title || '還沒命名')}</h1><p>${esc([...new Set(TH.all(s.basic)), D.isDuo(s) ? '雙人' : '單人'].join('・'))}</p></div></div>
      <div class="pad grow stform">${s.missing.length ? `<div class="stnote"><p>生成前還需要：</p><div class="chips">${s.missing.map(x => `<button class="chip" ${x.field === 'look' ? 'data-a="lkJump"' : `data-a="stGo" data-v="${STEPS.indexOf(x.module)}"`}>${x.label}</button>`).join('')}</div></div>` : ''}
      ${sec('劇本摘要', 'basic', `${para(s.basic.summary) || '<p class="note">沒有填寫，AI 會依設定寫一段。</p>'}${dl('basic', ['style', 'keywords', 'players', 'duration'], 1)}<dl class="dinfo"><div><dt>遊玩背景</dt><dd>${DRESS.backdropText(s.basic)}</dd></div><div><dt>背景音樂</dt><dd>${DRESS.musicText(s.basic)}</dd></div></dl>`)}
      <section class="strev" id="st-look">${fieldUI('basic', 'look')}</section>
      ${sec('世界觀', 'world', `${s.canon ? `<div class="stcanon"><b>原作的核心世界觀</b>${para(s.canon)}</div>` : ''}${dl('world', Object.keys(MOD.world.fields))}`)}
      ${sec('角色', 'characters', s.characters.map(c => `<div class="stfact"><p><b>${esc(c.name || '還沒命名')}</b>${c.identity ? '・' + esc(c.identity) : ''}</p><p class="small mute">${esc([c.personality, c.goal && '目標：' + c.goal].filter(Boolean).join('　'))}</p></div>`).join('') || '<p class="note">沒有設定角色，AI 會在故事需要時安排路人。</p>')}
      ${sec('開場', 'story', dl('story', ['opening', 'incident']))}
      ${sec('玩家任務與核心衝突', 'story', dl('story', ['player_a', 'player_b', 'bond', 'goal', 'stages', 'conflict', 'events']))}
      ${sec('互動規則', 'interaction', `${dl('interaction', ['mode', 'decision', 'decider', 'think_seconds'])}<p class="note">每輪三個 AI 選項加一個自訂行動，沒有固定總輪數。</p>`)}
      ${sec('AI 敘事', 'ai', dl('ai', Object.keys(MOD.ai.fields)))}
      ${sec('狀態與資訊', 'tracks', TF.preview())}
      ${sec('結局條件', 'story', `${s.story.endings.length ? s.story.endings.map(e => `<div class="stfact"><p><b>${esc(e.name || '未命名')}</b>・${(D.ENDINGS.find(o => o[0] === e.type) || [0, ''])[1]}</p><p class="small mute">${esc(e.condition)}</p></div>`).join('') : '<p class="note">沒有設定，AI 會依劇情自然收尾。</p>'}${dl('story', ['death', 'betrayal', 'leave', 'hidden'], 1)}`)}
      <section class="strev"><h2>發布與授權</h2><p class="note">${MOD.license.hint}</p>${Object.keys(lic).map(k => fieldUI('license', k)).join('')}${C.SERIES.field(s.id)}</section></div>
      <div class="cfoot"><button class="btn block" data-a="stGenAsk" ${s.missing.length || !ai.ai.ready ? 'disabled' : ''}>確認並正式生成</button>${ai.ai.ready ? '' : '<p class="note">接上 AI 後才能生成，設定已經存成草稿。</p>'}</div></div>`;
  }
  A.stGenAsk = async () => { if (await flush()) sheet({ k: 'stGen' }); };
  SHEETS.stGen = () => `<h3>正式生成這部劇本？</h3><p class="small">生成後，內容會固定下來，不能直接修改；要改就得重新生成。發布與授權之後仍然可以調整。</p><p class="note">生成收費還沒定案，目前不會扣點。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="stGen">確認生成</button><button class="btn line block" data-a="closeSheet">再看看</button></div>`;
  /* 生成成功後才放進我的創作，草稿、試玩、發布、授權、分享、衍生都沿用既有流程 */
  async function adopt(s) {
    const w = await API.scripts.adopt({ id: s.id, title: s.basic.title, desc: s.basic.summary || (s.blueprint ? s.blueprint.intro : ''), theme: s.basic.theme, tags: s.basic.tags, keywords: s.basic.keywords, ...Object.fromEntries(D.DRESS.map(k => [k, s.basic[k]])), mode: D.isDuo(s) ? '雙人' : '單人', think_seconds: +s.interaction.think_seconds, parent_id: s.parent_id, license_policy: s.license.license_policy, share: s.license.share === 'yes' });
    let note = ''; if (s.license.publication === 'public') try { await API.scripts.publish(w.id); } catch (e) { note = e.message; }
    await refreshScripts(); await syncLicense(w.id); return note;
  }
  A.stGen = async () => {
    const me = ST; V.sheet = null; me.view = 'busy'; render();
    try { if (me.s.parent_id && !(await API.scripts.get(me.s.parent_id)).rights.derive) throw Object.assign(new Error('原作的授權已經改變，目前不能衍生'), { user: true }); me.s = await X.generate(me.s.id); me.note = await adopt(me.s); me.view = 'done'; await refresh(); }
    catch (e) { me.view = me.s.status === 'generated' ? 'done' : 'preview'; me.stuck = me.s.status === 'generated'; failToast(e); }
    if (V.route === 'create' && ST === me) { render(); top(); }
  };
  A.stAdopt = async () => { try { ST.note = await adopt(ST.s); ST.stuck = false; render(); } catch (e) { failToast(e); } };
  const vDone = () => { const s = ST.s, b = s.blueprint || {}; return `<div class="lib">${subTop('生成完成', 'data-a="stExit"')}<div class="stcover">${img(coverSrc(s.basic), '')}<div><h1>${esc(s.basic.title)}</h1></div></div><div class="pad stform">${para(b.intro)}
    ${(b.issues || []).length ? `<div class="stnote"><p>AI 讀設定時發現幾處可能互相矛盾：</p><ul>${b.issues.map(x => `<li>${esc(typeof x === 'string' ? x : x.text || '')}</li>`).join('')}</ul><p class="note">不影響遊玩。想修正可以用「調整並重新生成」。</p></div>` : ''}${ST.note ? `<p class="stnote">作品已保存，但沒有公開：${esc(ST.note)}</p>` : ''}
    <div class="stack" style="margin-top:18px">${ST.stuck ? '<button class="btn block" data-a="stAdopt">放進我的創作</button>' : `<button class="btn block" data-a="stPlayAsk" data-v="${s.id}">${ic('play')}自己試玩</button>`}<button class="btn line block" data-a="stExit">回到我的創作</button></div></div></div>`; };
  /* 劇本庫的授權、封面、背景、音樂與介面風格是遊玩與衍生的依據；引擎那份跟著更新 */
  async function syncLicense(id) { const w = await API.scripts.get(id); if (w.engine !== 'ai' || !w.mine) return; await X.patch(id, 'license', { publication: w.publication_status === 'public' ? 'public' : 'private', license_policy: w.license_policy, share: w.share_permission ? 'yes' : 'no' }); await X.patch(id, 'basic', Object.fromEntries(D.DRESS.filter(k => k !== 'look' || w.look).map(k => [k, w[k] || '']))); }

  /* =====================================================================
   * 劇本頁
   * ===================================================================== */
  async function info(id) { try { INFO[id] = await X.stories(id); } catch (e) { INFO[id] = { items: [], stats: { avg_rounds: null } }; console.warn(e.message); } if (V.sheet && V.sheet.k === 'script' && V.sheet.id === id) renderSheet(); }
  let asked = '';
  function actions(w) {
    const x = INFO[w.id], k = w.id + (V.sheet && V.sheet.t || (V.sheet ? V.sheet.t = Date.now() : '')); if (asked !== k) { asked = k; info(w.id); }
    const going = x ? x.items.filter(i => i.status === 'playing') : [], duo = w.mode === '雙人';
    return `<p class="small dmeta">${!x ? '正在讀取遊玩紀錄' : x.stats.avg_rounds == null ? '平均體驗輪數：還沒有人玩完' : `平均體驗 ${x.stats.avg_rounds} 輪・${x.stats.finished} 次完成`}</p>${ai.ai.ready ? '' : '<p class="note">這裡還沒有接上 AI，暫時不能開始新的一輪。</p>'}
      ${going.slice(0, 3).map(i => `<button class="btn block" data-a="stResume" data-v="${i.id}">${ic('play')}接著玩（第 ${i.round} 輪）</button>`).join('')}<button class="btn block ${going.length ? 'glass' : ''}" data-a="stPlayAsk" data-v="${w.id}">${going.length ? '開始新的故事' : `${ic('play')}${duo ? '開始雙人體驗' : '開始單人體驗'}`}</button>${duo && ai.online ? `<button class="btn block glass" data-a="stJoinAsk">輸入邀請碼加入</button>` : ''}`;
  }
  async function readAI(w, only) { V.rd = { ai: await (w.engine === 'ai' ? X.publicView(w.id) : API.scripts.story(w.id)), w, only: !!only, from: ['studio', 'series'].includes(V.route) ? V.route : 'scripts' }; open('reader'); }
  VIEWS.reader = () => {
    if (!V.rd) return ''; const r = V.rd.ai, w = V.rd.w, dl = l => l.length ? `<dl class="dinfo">${l.map(x => `<div><dt>${esc(x.label)}</dt><dd>${nl(x.text)}</dd></div>`).join('')}</dl>` : '<p>作者沒有補充</p>';
    return `<div class="lib longread">${subTop('劇本介紹', 'data-a="readBack"', C.readBtn)}<article class="pad read"><h1>${esc(w.title)}</h1><p class="note">這部劇本由 AI 依玩家的選擇即時推進，沒有固定的分支。角色秘密、隱藏內容和結局條件不會顯示。</p>${para(r.intro)}
      ${r.canon ? `<section><h2>原作的核心世界觀</h2>${para(r.canon)}</section>` : ''}<section><h2>世界觀</h2>${dl(r.world)}</section>${r.characters.length ? `<section><h2>角色</h2>${r.characters.map(c => `<p><b>${esc(c.name)}</b>${c.identity ? '・' + esc(c.identity) : ''}<br>${esc([c.appearance, c.personality].filter(Boolean).join('　'))}</p>`).join('')}</section>` : ''}
      <section><h2>開場</h2>${para(r.opening)}<p><b>你要做的事：</b>${esc(r.goal)}</p>${r.players.map((p, i) => `<p><b>${r.players.length > 1 ? `第${'一二'[i]}位玩家` : '你的身分'}：</b>${esc(p)}</p>`).join('')}</section><section><h2>互動與 AI 敘事</h2>${dl(r.interaction.concat(r.ai))}</section>${V.rd.only ? C.brandMark() : C.SERIES.related(w)}</article></div>`;
  };

  /* =====================================================================
   * AI 即時推進的故事
   * ===================================================================== */
  A.stPlayAsk = async id => { ai = await X.status(); if (!ai.ai.ready) return toast('這裡還沒有接上 AI，暫時不能遊玩'); const w = await ensureScript(id); if (w.mode !== '雙人') return begin(id, { link: 'local' }); sheet({ k: 'stPlay', id, link: 'local' }); };
  const N = window.MeerorEngine.schema, myName = () => N.fitName((S.profile || {}).nickname || (S.user || {}).name);   // 故事裡用的名字，長度規則和暱稱相同
  SHEETS.stPlay = s => `<h3>兩個人怎麼玩？</h3><form data-s="stPlay" class="stack">${ai.online ? `<div class="seg"><button type="button" class="${s.link === 'local' ? 'on' : ''}" data-a="stLink" data-v="local">同一台裝置</button><button type="button" class="${s.link === 'online' ? 'on' : ''}" data-a="stLink" data-v="online">各用各的裝置</button></div>` : '<p class="note">目前可以用同一台裝置輪流玩。各用各的裝置要先接上伺服器。</p>'}
    <label class="f" for="st-na">${s.link === 'local' ? '第一位玩家' : '你的名字'}</label><input class="inp" id="st-na" name="a" maxlength="60" value="${esc(myName())}"><p class="use">${N.NAME_HINT}</p>${s.link === 'local' ? '<label class="f" for="st-nb">第二位玩家</label><input class="inp" id="st-nb" name="b" maxlength="60">' : '<p class="note">開始後會得到一組邀請碼，傳給對方就能加入。</p>'}<button class="btn block">開始</button></form>`;
  A.stLink = v => { V.sheet.link = v; renderSheet(); };
  F.stPlay = f => begin(V.sheet.id, { link: V.sheet.link, name: f.a.value, ...(f.b ? { name_b: f.b.value } : {}) });
  A.stJoinAsk = () => sheet({ k: 'stJoin' });
  SHEETS.stJoin = () => `<h3>輸入邀請碼</h3><form data-s="stJoin" class="stack"><label class="f" for="st-code">邀請碼</label><input class="inp" id="st-code" name="code" maxlength="12" autocapitalize="characters" autocomplete="off"><label class="f" for="st-jn">你的名字</label><input class="inp" id="st-jn" name="name" maxlength="60" value="${esc(myName())}"><p class="use">${N.NAME_HINT}</p><button class="btn block">加入故事</button></form>`;
  F.stJoin = async f => { try { enter(await X.join({ code: f.code.value, name: f.name.value }), true); } catch (e) { failToast(e); } };
  async function begin(id, d) { PRO.load(id, true); try { const st = await X.startStory(id, d); if (API.scripts.markPlayed) API.scripts.markPlayed(id).catch(e => console.warn(e.message)); await door(st, id); } catch (e) { failToast(e); } }
  /* 走進 AI 故事也用同一個入口，門後是劇本的封面 */
  /* 這個故事目前的背景。由引擎決定並跟著故事保存，所以兩位玩家看到同一張；有背景庫以前的故事才在這裡現找 */
  const SCN = window.MEEROR_SCENE, bgOf = async st => { const r = st.rounds[st.rounds.length - 1]; if (!r) return null; try { return st.background || (await API.scenes.resolve(r.scene)).background; } catch (e) { console.warn(e.message); return null; } }, pic = (b, ms) => b ? SCN.load([API.scenes.url(b), API.scenes.url(b.backup_uri)], ms) : '';
  const opening = async st => { const bg = await bgOf(st); return { bg, url: await pic(bg, 2500) }; };
  async function door(st, id) { const url = C.coverUrl(scriptById(id)), a = $('#app'), src = M.pick($('#sheet .poster')) || (url && { url, rect: { left: '0px', top: '0px', width: a.clientWidth + 'px', height: a.clientHeight * .8 + 'px' } }); let went = false; await M.gate(src, async show => { const first = show ? await opening(st) : null; if (show && !(await show())) return; went = true; enter(st, false, first); }); if (went && st.phase === 'settling') return advance(); }
  A.stResume = async id => { try { ai = await X.status(); const st = await X.story(id); await door(st, st.script_id); } catch (e) { failToast(e); } };
  function enter(st, run, first) { FEEL.reset(); clearTimeout(AS && AS.poll); PRO.load(st.script_id, true); AS = { st, busy: false, err: '', seat: '', text: '', sel: null, next: null, lead: !st.rounds.length ? 'new' : st.phase === 'settling' ? 'back' : '', back: st.rounds.length ? st.round + (st.phase === 'settling') : 0, skew: st.now ? Date.now() - Date.parse(st.now) : 0, scene: (first && first.url) || (st.rounds.length ? '' : coverUrl(scriptById(st.script_id))) || '', bg: first && first.bg, from: V.route === 'aistory' ? 'studio' : V.route === 'create' ? 'studio' : V.route }; if (V.route === 'create') ST = null; open('aistory'); paintScene(); watch(); if (run && st.phase === 'settling') return advance(); }
  const live = me => V.route === 'aistory' && AS === me, sig = st => JSON.stringify({ ...st, now: '' });   // now 每次讀取都不同，不算有變化
  async function paintScene() { const me = AS, n = me.st.round, bg = await bgOf(me.st); if (!bg) return; const url = await pic(bg); if (me.st.round !== n) return; me.bg = bg; me.scene = url; if (live(me)) { const el = $('#as-bg'); if (el && el.dataset.s !== SCN.key(bg, url)) await swap(el, me); if (live(me) && $('#as-bg')) FEEL.scene($('#as-bg'), sceneNow()); } }
  /* 換場：新的場景載好後才淡入，和真人房間相同 */
  const own = (u, b) => !!u && !!b && u === API.scenes.url(b), lay = (u, b) => `<div class="aslay">${u ? `<img src="${esc(u)}" alt="" style="${esc(SCN.css(b))}">` : ''}${own(u, b) ? SCN.lights(b) : ''}${SCN.fog(b)}</div>`;
  async function swap(el, me) {
    const url = me.scene, old = [...el.querySelectorAll('.aslay')], t = document.createElement('template'); k = SCN.key(me.bg, url); t.innerHTML = lay(url, me.bg); const n = t.content.firstChild, im = n.querySelector('img'), same = im && old.some(o => o.querySelector('img') && o.querySelector('img').src === im.src); el.dataset.s = k; if (im) { im.loading = 'eager'; await Promise.race([im.decode().catch(() => {}), sleep(600)]); }
    if (el.dataset.s !== k || !el.isConnected) return; el.prepend(n); old.forEach(o => { n.before(o); }); const f = old.some(o => o.firstChild) ? M.an(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'linear' }) : null; if (im && !same) M.an(im, [{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 2400, easing: M.E.std }); M.over(f).then(() => old.forEach(o => o.remove())); if (own(url, me.bg) && me.bg.video_uri) SCN.play(n, me.bg, API.scenes.url(me.bg.video_uri));
  }
  /* 只有連線的故事需要等對方：定時讀取，離開畫面就停 */
  function watch() {
    const me = AS; clearTimeout(me.poll); if (me.st.link !== 'online' || me.st.status !== 'playing') return;
    me.poll = setTimeout(async () => { if (!live(me)) return; if (!me.busy) try { const due = await overdue(me), st = due || await X.story(me.st.id); if (!me.busy && live(me) && sig(st) !== sig(me.st)) await took(me, st); if (due && due.phase === 'settling' && live(me)) await advance(); } catch (e) { console.warn(e.message); } watch(); }, 4000);
  }
  /* 等 AI 寫的時候先看劇本背景（lead：new）或前情提要（lead：back），見 js/prologue-view.js。寫好時人還在看，就先留著（next），等他按「開始」。思考時間到了、或這一輪已經往下走，就直接進去 */
  const PRO = C.PRO, nextLeft = () => { const t = AS && AS.next && AS.next.turn, c = t && t.clock; return c ? Math.ceil((Date.parse(c.ends_at) + (AS.skew || 0) - Date.now()) / 1000) : null; };
  const holds = (me, st) => !!me.lead && live(me) && st.status === 'playing' && st.phase === 'choosing' && st.round === me.st.round + 1 && (!!me.next || PRO.reading());
  const about = (st, o) => PRO.html(st.script_id, { seat: st.mine.length < 2 ? st.mine[0] : '', both: st.mine.length > 1, bare: true, ...o }), past = (st, now) => PRO.recap({ rows: PRO.fromStory(st, x => shortOf(st, x)), state: now ? st.state : null }, st.script_id);
  const leadBar = () => { const st = AS.st, back = AS.lead === 'back'; return PRO.bar(st.phase === 'waiting' ? { text: '正在等對方加入' } : AS.next ? { ready: true, more: back, go: 'asGo', left: nextLeft() } : AS.err ? { err: AS.err, note: back ? '你的選擇已經存好，再試一次會從這裡繼續。' : '再試一次就會繼續。', retry: 'asRetry' } : working() ? { text: back ? `故事正在回應${st.mode === 'duo' ? '你們' : '你'}的選擇` : '故事正在開始' } : { err: back ? '上一次的結算還沒有完成。' : '第一輪還沒有寫好。', retry: 'asRetry' }); };
  const working = () => AS.busy || (AS.since && Date.now() - AS.since < 9e4);
  PRO.use('aistory', nextLeft); A.asGo = () => { const me = AS, st = me && me.next; if (!st) return null; me.next = null; me.lead = ''; return took(me, st); };
  async function took(me, st) {
    me.skew = st.now ? Date.now() - Date.parse(st.now) : 0; if (holds(me, st)) { const had = me.next; me.next = st; if (!had) H.play('ok'); return T.slot('as-lead', leadBar()); }
    const was = me.st; me.st = st; me.next = null; const next = st.round !== was.round; if (next) { me.seat = ''; me.text = ''; me.sel = null; me.since = 0; me.lead = ''; } if (st.phase === 'settling' && !me.since) me.since = Date.now();
    if (live(me)) { if (me.lead) PRO.hold(render); else render(); if (next || st.status !== was.status) top(); paintScene(); if (next || st.status !== was.status) arrive(st, was); }
    if (was.status === 'playing' && st.status !== 'playing' && st.rounds.length) try { await API.scripts.recordPlay({ script_id: st.script_id, end: st.ending ? st.ending.name : st.ended_by === 'away' ? '同伴沒有回來' : '由玩家結束', ended_by: st.ended_by, picks: [] }); await refreshScripts(); const w = scriptById(st.script_id); if (w.id && !w.mine && w.publication_status !== 'draft') { startRate(w.id); me.rate = true; } delete INFO[st.script_id]; if (live(me)) render(); } catch (e) { console.warn(e.message); }
  }
  /* 新的一輪：文字一段一段出現，最後才是選項；場景的氣氛改變時畫面跟著變 */
  function arrive(st, was) {
    const v = $('#view'), r = st.rounds[st.rounds.length - 1]; if (st.status !== 'playing') return FEEL.ending(() => $('.asend h1'));
    if (st.round === was.round || !r) return; M.beat(v, r.round === 1, { lines: '.asbeats>*', acts: '.asact>*' }); FEEL.turn(r.scene, $('#as-bg'), false); C.LED.turn(ledger());
  }
  /* 畫面重畫後把短片放回背景 */
  const move = () => { const l = [...document.querySelectorAll('#as-bg .aslay')].pop(); if (l && AS && own(AS.scene, AS.bg) && AS.bg.video_uri) SCN.play(l, AS.bg, API.scenes.url(AS.bg.video_uri)); };
  const sceneNow = () => { const r = AS && AS.st.rounds[AS.st.rounds.length - 1], b = AS && AS.bg; return r ? b ? SCN.air({ category: b.category, subcategory: b.subcategory, weather: b.weather, mood: b.mood, visual_effects: b.effects }, b) : r.scene : null; };
  async function advance() {
    const me = AS; if (me.busy) return; me.busy = true; me.err = ''; if (live(me)) { render(); const v = $('#view'); if (!me.lead) v.scrollTop = v.scrollHeight; }
    let st = null; try { st = await X.advance(me.st.id); } catch (e) { if (e.status === 409) me.since = Date.now(); else me.err = e.message; }
    me.busy = false; if (st) await took(me, st); else if (live(me)) render();
  }
  A.asRetry = () => advance();
  async function choose(d) {
    const me = AS; if (me.busy) return; me.busy = true; let st = null;
    try { st = await X.choose(me.st.id, { ...d, round: me.st.round, ...(me.st.mine.length > 1 ? { seat: turn(me.st) } : {}) }); } catch (e) { failToast(e); }
    me.busy = false; if (!st) { if (live(me)) render(); return; } me.text = ''; me.sel = null; me.seat = ''; await took(me, st); if (st.phase === 'settling') return advance(); if (live(me)) render();
  }
  /* 選項與自訂行動都按「行動」才送出（js/turn-view.js） */
  const T = C.TURN, foe = st => shortOf(st, (st.players.find(p => !st.mine.includes(p.seat)) || {}).seat) || '同伴', act = f => async (...a) => { const me = AS, st = await f(me.st, ...a); if (st && AS === me) { await took(me, st); if (st.phase === 'settling' && live(me)) await advance(); else if (live(me)) render(); } };
  T.use('aistory', {
    get: () => AS && AS.st.status === 'playing' && AS.st.phase === 'choosing' && !AS.busy && turn(AS.st) ? { sel: AS.sel, text: AS.text } : null, set: o => Object.assign(AS, o),
    send: (d, el) => { if (AS.busy) return; if (el) { FEEL.pick(el); el.parentNode.classList.add('sent'); } else H.play('pick'); return choose(d); },
    answer: act(async (st, a) => { const x = await X.answerAway(st.id, { round: st.round, answer: a }); if (a === 'end') { const r = await C.keepStory('ai', st.id); toast(r ? '已結束，故事存進我的故事了' : '已結束'); } return x; }),
    back: act(async st => { const x = await X.comeBack(st.id); if (x.turn && x.turn.back) toast('下一輪就會接上'); return x; }),
    fall: async stay => { const me = AS, st = await X.fallen(me.st.id, { stay }); if (AS !== me) return; me.st = st; if (!stay) return A.asLeave(); render(); toast('你會留在房間觀戰，位置替你留著'); }
  });
  A.asExtend = act(st => X.extend(st.id, { round: st.round }));
  A.asSeat = v => { AS.seat = v; render(); };
  const turn = st => st.need.find(x => st.mine.includes(x) && !st.chosen.includes(x)) || '', nameOf = (st, x) => (st.players.find(p => p.seat === x) || {}).name || '', shortOf = (st, x) => N.shortName(nameOf(st, x));
  const beats = l => l.map(b => b.who === 'narrator' ? para(b.text) : `<p class="say"><b>${esc(b.who)}</b>${nl(b.text)}</p>`).join('');
  /* 各自的劇情：自己的接在共同的後面；對方的選完才看得到，標出是誰那邊 */
  const sideHtml = (st, r, seats) => seats.filter(x => r.sides && r.sides[x] && r.sides[x].beats.length).map(x => { const own = st.mine.length < 2 && st.mine.includes(x); return `${own ? '' : `<h4 class="sideh">${esc(shortOf(st, x))}那邊</h4>`}<div class="${own ? '' : 'away'}">${beats(r.sides[x].beats)}</div>`; }).join('');
  const byMine = st => ['A', 'B'].sort((a, b) => st.mine.includes(b) - st.mine.includes(a));
  const picks = (st, r) => r.decisions.length ? `<div class="aspick">${r.decisions.map(d => `<p><b>${d.kind === 'auto' ? 'AI 替' + esc(st.mine.length < 2 && st.mine.includes(d.seat) ? '你' : shortOf(st, d.seat)) + '選' : st.mode === 'duo' ? esc(shortOf(st, d.seat)) : '你'}</b>${esc(d.text)}</p>`).join('')}</div>` : '';

  /* 雙人故事的思考時間。連線時以伺服器的期限為準，到了就往下走，沒有選的人由 AI 選最保守的；同一台裝置時從輪到自己開始倒數，只提醒 */
  const endsAt = me => me.st.turn && me.st.turn.clock ? Date.parse(me.st.turn.clock.ends_at) + (me.skew || 0) : 0;
  async function overdue(me) { const st = me.st, at = endsAt(me); if (st.phase !== 'choosing' || !at || Date.now() < at) return null; try { return await X.timeout(st.id, { round: st.round }); } catch (e) { if (e.status !== 409) throw e; return null; } }
  const remain = () => { const st = AS.st, at = endsAt(AS); if (at) return Math.ceil((at - Date.now()) / 1000); const k = st.round + turn(st); if (AS.tk !== k) { AS.tk = k; AS.t0 = Date.now(); } return Math.ceil(st.think_seconds - (Date.now() - AS.t0) / 1000); };
  const left = () => { const n = remain(); return n > 0 ? `思考時間還有 ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : AS.st.link === 'online' ? '時間到了，AI 會替沒有選的人選最保守的行動' : '思考時間到了，請儘快決定'; };
  /* 最後 20 秒才問同伴要不要先往下走。時間由伺服器給，這裡只決定什麼時候顯示 */
  const asking = () => { const q = AS.st.turn && AS.st.turn.ask; return q && AS.st.mine.includes(q.to) && !AS.busy && Date.now() >= Date.parse(q.at) + (AS.skew || 0) ? q : null; };
  const askBox = () => { const q = asking(); return q ? T.ask({ ...q, name: shortOf(AS.st, q.seat), ends_at: endsAt(AS) }) : ''; };
  setInterval(() => {
    if (!AS || V.route !== 'aistory') return; if (AS.next && nextLeft() != null && nextLeft() <= 0) return void A.asGo().catch(console.error); const el = $('#as-time'); if (el) { const t = left(); if (el.textContent !== t) el.textContent = t; if (turn(AS.st)) FEEL.clock(Math.max(0, remain()), el); }
    if (!!asking() !== !!$('.goask')) T.slot('as-ask', askBox());
  }, 500);
  const clockRow = st => { const c = st.turn && st.turn.clock, me = st.mine[0], can = c && st.mine.length < 2 && !c.used[me] && !st.chosen.includes(me) && st.need.includes(me); return `<div class="row between astime"><p class="note" id="as-time" role="timer">${left()}</p>${can ? '<button class="lnk" data-a="asExtend">延長 60 秒</button>' : ''}</div>`; };
  /* 輪次的提示：死亡、同伴自己繼續、停下來等人 */
  const downOf = (st, mine) => (st.fallen || []).find(f => st.mine.includes(f.seat) === mine);
  const notes = st => { const me = st.mine.length < 2 && downOf(st, true), mate = st.mine.length < 2 ? downOf(st, false) : null, t = st.turn || {}, seat = st.mine[0], gone = t.solo && !st.mine.includes(t.solo);
    return (st.mine.length > 1 ? (st.fallen || []).filter(f => f.out).map(f => `<p class="gonote">${esc(shortOf(st, f.seat))}的角色死亡了${f.cause ? '：' + esc(f.cause) : ''}</p>`).join('') : '') + (me ? T.fallen(me, true) : '') + (mate ? T.fallen(mate, false, foe(st)) : '') + (gone && !(me && me.out) ? T.away(foe(st), t.back === seat) : t.solo && !gone && !(mate && mate.out) ? T.alone(foe(st), !!t.back) : '') + (t.paused && turn(st) ? T.paused : ''); };

  VIEWS.aistory = () => {
    if (!AS) return `<div class="lib">${subTop('故事', 'data-a="go" data-v="scripts"')}<p class="empty">請從劇本頁開始</p></div>`;
    const st = AS.st, r = st.rounds[st.rounds.length - 1], who = turn(st), duoHere = st.mode === 'duo' && st.mine.length > 1, end = st.status !== 'playing', other = st.players.find(p => !st.mine.includes(p.seat));
    const settle = () => AS.err ? `<div class="stnote" role="alert"><p>${esc(AS.err)}</p><p class="note">你的選擇已經存好，再試一次會從這裡繼續。</p><button class="btn sm" data-a="asRetry">再試一次</button></div>` : working() ? `<p class="stthink" role="status">${st.round ? '故事正在回應你們的選擇'.replace('你們', st.mode === 'duo' ? '你們' : '你') : '故事正在開始'}</p>` : `<div class="stnote"><p>上一次的結算還沒有完成。</p><button class="btn sm" data-a="asRetry">繼續故事</button></div>`;
    const t = st.turn || {}, gone = t.solo && !st.mine.includes(t.solo), down = st.mine.length < 2 && downOf(st, true), waitFor = st.need.find(x => !st.chosen.includes(x));
    const ask = () => !who ? gone || down && down.out && !down.stay ? '' : `<p class="stthink" role="status">${st.need.some(x => st.mine.includes(x)) ? '你已經選好了，' : ''}正在等${esc(shortOf(st, waitFor) || '對方')}選擇</p>${t.clock ? clockRow(st) : ''}`
      : duoHere && st.need.length > 1 && AS.seat !== who ? `<div class="aspass"><h2>輪到${esc(shortOf(st, who))}</h2><p class="note">${st.chosen.length ? '上一位已經選好，內容會在兩位都選完後揭曉。' : '接下來是各自的劇情與選項，另一位先不要看。'}</p><button class="btn block" data-a="asSeat" data-v="${who}">我是${esc(shortOf(st, who))}</button></div>`
      : `${duoHere && r.sides ? `<article class="asbeats asown">${beats(r.sides[who].beats)}</article>` : ''}<h2 class="asask">${esc(r.sides && r.sides[who].facing) || `${duoHere ? esc(shortOf(st, who)) + '，' : ''}你要怎麼做？`}</h2>${t.clock || st.link !== 'online' && st.think_seconds && st.need.length > 1 ? clockRow(st) : ''}<div class="asopts">${(r.sides ? r.sides[who].choices : r.choices).map((c, i) => `<button class="${AS.sel === i ? 'on' : ''}" aria-pressed="${AS.sel === i}" data-a="goPick" data-v="${i}"><em class="key">${'ABC'[i]}</em>${esc(c)}</button>`).join('')}</div>
        ${T.composer({ sel: AS.sel, text: AS.text })}<p class="note">自訂行動會多花點數，費率還沒公布，目前不會扣點。</p>`;
    return `<div class="lib asview"><div class="asbg" id="as-bg" data-s="${esc(SCN.key(AS.bg, AS.scene))}">${lay(AS.scene, AS.bg)}${C.LOOKS.plate({ title: st.title, note: [st.round ? `第 ${st.round} 輪` : '', end ? '結局' : ''], place: st.state.place, time: st.state.time })}</div><div class="asbody">${subTop(esc(st.title), 'data-a="asLeave"', end ? C.LED.button({ id: st.id }, 'ibtn') : `${C.musicBtn()}${C.LED.button({ id: st.id }, 'ibtn')}<button class="ibtn" data-a="asMenu" aria-label="更多">${ic('more')}</button>`)}
      <div class="asplace"><b>${esc(st.state.place || '')}</b><span>${[st.round ? `第 ${st.round} 輪` : '', st.state.time].filter(Boolean).map(esc).join('・')}</span></div>
      ${st.rounds.length > 1 ? `<button class="stskip aslog" data-a="asLog">回顧前面的故事</button>` : ''}
      ${st.phase === 'waiting' ? `<div class="aspass"><h2>邀請對方加入</h2>${st.join_code ? `<p class="ascode">${esc(st.join_code)}</p><button class="btn block" data-a="asCopy">複製邀請碼</button>` : ''}<p class="note">對方加入後，故事就會開始。</p></div>` : ''}
      ${AS.lead === 'back' ? past(st, true) : end || AS.lead ? '' : (AS.back === st.round && PRO.fold(st.id + st.round, '前情提要', past(st))) || (st.round === 1 ? PRO.fold(st.id + 1, '劇本背景', about(st)) : '')}${!end ? T.recap(st.missed) : ''}${!r && AS.lead && !end ? `<article class="asbeats">${PRO.slot(st.script_id, { seat: st.mine.length < 2 ? st.mine[0] : '', both: st.mine.length > 1, me: (st.players.find(p => p.me) || {}).identity })}</article>` : ''}${r ? `${st.rounds.length > 1 ? picks(st, st.rounds[st.rounds.length - 2]) : ''}<article class="asbeats">${beats(r.beats)}${duoHere && st.phase === 'choosing' && !end ? '' : sideHtml(st, r, byMine(st))}</article>` : ''}
      ${other && other.wants_end && !end ? `<div class="stnote"><p>${esc(N.shortName(other.name))}想結束故事。</p><button class="btn sm line" data-a="asEndGo">同意結束</button></div>` : ''}
      <div class="asact" aria-live="polite">${end && st.ended_by === 'away' && st.missed.length ? `<div class="asend">${T.over(foe(st))}${T.recap(st.missed, true)}<button class="btn block" data-a="goLog">${ic('book')}查看故事紀錄</button>${C.keepBox(st.id, 'ai')}<button class="btn line block" data-a="asLeave">離開</button></div>` : end ? `<div class="asend"><span class="small">${st.ending ? (D.ENDINGS.find(o => o[0] === st.ending.type) || [0, ''])[1] + '結局' : st.ended_by === 'away' ? '同伴沒有回來，已結束並保存' : '由玩家結束'}</span><h1>${esc(st.ending ? st.ending.name : '故事停在這裡')}</h1>${st.ending ? para(st.ending.reason) : ''}<p class="note">一共走過 ${st.round} 輪。</p>${C.keepBox(st.id, 'ai')}<button class="btn ghost block" data-a="asLog">回顧整個故事</button>${AS.rate ? `<button class="btn line block" data-a="reviewsOpen" data-v="${st.script_id}">評價這部劇本</button>` : ''}<button class="btn line block" data-a="asLeave">離開</button></div>` : st.phase === 'settling' ? `${r ? picks(st, r) : ''}${AS.lead ? '' : settle()}` : st.phase === 'choosing' ? `${notes(st)}${ask()}` : ''}</div>${st.phase === 'choosing' && !end ? `<div id="as-ask" class="goslot">${askBox()}</div>` : ''}${AS.lead && !end ? `<div id="as-lead" class="goslot">${leadBar()}</div>` : ''}</div></div>`;
  };
  A.asLeave = async () => { const f = AS.from; FEEL.reset(); clearTimeout(AS.poll); if (f === 'studio') { try { await refresh(); } catch (e) { console.warn(e.message); } } open(['studio', 'scripts', 'home', 'derive'].includes(f) ? f : 'scripts'); };
  A.asCopy = async () => { try { await navigator.clipboard.writeText(AS.st.join_code); toast('已複製邀請碼'); } catch (e) { toast('無法自動複製，請手動抄下邀請碼'); } };
  A.asLog = () => sheet({ k: 'asLog' });
  SHEETS.asLog = () => `<h3>${esc(AS.st.title)}</h3>${logHtml()}`;
  /* 手冊（js/ledger.js）：狀態、資訊、筆記與紀錄 */
  const logHtml = () => AS.st.rounds.length ? `<div class="asbeats">${AS.st.rounds.map(r => `<h4 class="sth4">第 ${r.round} 輪</h4>${beats(r.beats)}${sideHtml(AS.st, r, AS.st.phase === 'choosing' && AS.st.mine.length > 1 && r.round === AS.st.round ? [] : byMine(AS.st))}${picks(AS.st, r)}`).join('')}</div>` : '', ledger = () => AS && { id: AS.st.id, book: AS.st.book, state: AS.st.state, round: AS.st.round, mine: AS.st.mine, names: { A: shortOf(AS.st, 'A'), B: shortOf(AS.st, 'B') }, notes: true, about: () => about(AS.st), log: logHtml };
  C.LED.use('aistory', ledger);
  A.asMenu = () => sheet({ k: 'asMenu' });
  SHEETS.asMenu = () => { const st = AS.st, mine = st.players.find(p => p.me), on = st.link === 'online'; return `<h3>故事選單</h3>${C.READ.rows()}<div class="setgrp"><div>${C.feelRows()}</div></div><p class="small mute" style="margin-top:14px">離開時進度會自動保存，之後可以從劇本頁接著玩。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="asLeave">先離開</button>${on && mine && mine.wants_end ? '<button class="btn line block" data-a="asEndCancel">取消結束的請求</button>' : `<button class="btn danger block" data-a="asEndGo">${on && st.players.length > 1 ? '提出結束故事' : '結束這個故事'}</button>`}</div>${on && st.players.length > 1 ? '<p class="note">兩位玩家都同意才會結束。</p>' : ''}`; };
  A.asEndGo = async () => { const me = AS; try { const st = await X.end(me.st.id, {}); V.sheet = null; await took(me, st); render(); if (st.status === 'playing') toast('已送出，等對方同意'); } catch (e) { failToast(e); } };
  A.asEndCancel = async () => { try { AS.st = await X.end(AS.st.id, { cancel: true }); V.sheet = null; render(); } catch (e) { failToast(e); } };

  /* 刪除還沒公開的作品時，引擎裡的設定和試玩紀錄一起刪除 */
  const removeWork = id => X.remove(id);
  const playing = () => AS && AS.st.status === 'playing' ? { ...scriptById(AS.st.script_id), key: AS.st.id, now: AS.st.music || '' } : null;   // 背景音樂用
  const looking = () => AS ? AS.st.look ? AS.st : scriptById(AS.st.script_id) : null;   // 介面風格用
  return { looking, dress, ready: () => !known || ai.ai.ready, refresh, removeWork, drafts, actions, read: readAI, syncLicense, playing, title: () => AS ? AS.st.title : '', sceneNow, move };
};
