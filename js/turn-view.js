/* =====================================================================
 * 鏡伴 Meeror｜畫面：每一輪怎麼送出行動，以及同伴離開、回來、角色死亡時的提示
 * ---------------------------------------------------------------------
 * 房間（js/play.js）和 AI 故事（js/studio.js）共用，兩邊看到的字和按鍵才會一樣。規則在 js/engine/turns.js。
 * 選項與自訂行動都要按「行動」才送出（使用者 2027-01-01 確認）：點選項只是選起來，再點一次取消；開始打字就改成送出自己寫的。
 *   C.TURN.use(route, h)  h：{ get() 目前的 { sel, text }，沒有在選時是 null；set(o)；send(d, el)；answer(a)；back()；fall(stay) }
 * ===================================================================== */
window.MEEROR_TURN = function (C) {
  const { V, A, F, I, H, $, esc, ic, toast } = C, SRC = {}, src = () => SRC[V.route], KEY = 'ABCD';
  const ready = s => s.sel != null || !!s.text.trim(), hint = s => s.sel != null ? `按「行動」送出 ${KEY[s.sel]}` : s.text.trim() ? '按「行動」送出你寫的內容' : '選一個，或寫下自己的，再按「行動」';
  /* 自訂行動的輸入框和唯一的「行動」鍵。選項由各自的畫面畫，按鈕用 data-a="goPick" */
  const composer = s => `<form class="stcomp gocomp${s.sel != null ? ' off' : ''}" data-s="goSend"><label class="sr" for="go-own">自訂行動</label><textarea class="inp" id="go-own" rows="2" maxlength="200" placeholder="或者，寫下你自己的行動" data-i="goText">${esc(s.text)}</textarea><button class="btn" id="go-btn" aria-describedby="go-hint" ${ready(s) ? '' : 'disabled'}>行動</button></form><p class="gohint" id="go-hint" role="status">${hint(s)}</p>`;
  /* 只改按鍵的樣子，不重畫整頁，輸入框不會失去焦點 */
  function paint() {
    const h = src(), s = h && h.get(), f = $('.gocomp'); if (!s || !f) return; document.querySelectorAll('#view [data-a=goPick]').forEach(b => { const on = +b.dataset.v === s.sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    f.classList.toggle('off', s.sel != null); $('#go-btn').disabled = !ready(s); const t = hint(s), n = $('#go-hint'); if (n.textContent !== t) n.textContent = t;
  }
  A.goPick = v => { const h = src(), s = h && h.get(); if (!s) return; H.play('tap'); h.set({ sel: s.sel === +v ? null : +v }); paint(); };
  I.goText = el => { const h = src(), s = h && h.get(); if (!s) return; h.set({ text: el.value, ...(el.value.trim() ? { sel: null } : {}) }); paint(); };
  F.goSend = () => { const h = src(), s = h && h.get(); if (!s) return; if (!ready(s)) return toast('先選一個行動，或寫下你想做的事'); return s.sel != null ? h.send({ index: s.sel }, $(`#view [data-a=goPick][data-v="${s.sel}"]`)) : h.send({ text: s.text.trim() }); };

  /* ---------- 同伴沒有回應：最後 20 秒問一次 ---------- */
  const secs = at => Math.max(0, Math.ceil((at - Date.now()) / 1000)), BTN = { ai: 'AI 代替選擇', wait: '繼續等待', solo: '我自己繼續', end: '結束並保存' };
  /* q：{ kind: ai｜go, name, ends_at 毫秒 } */
  function ask(q) {
    const nm = esc(q.name), go = q.kind === 'go', b = (k, cls) => `<button class="btn grow ${cls}" data-a="goAnswer" data-v="${k}">${BTN[k]}</button>`;
    return `<section class="goask" role="alert" aria-label="${nm}還沒有回應"><div class="row between"><b>${go ? `${nm}一直沒有回應` : `${nm}還沒有回來`}</b><span class="goleft" data-end="${q.ends_at}">${secs(q.ends_at)} 秒</span></div>
      <p>${go ? `自己繼續的話，${nm}的角色會由 AI 決定，${nm}回來後從下一輪接上。` : `可以先請 AI 替${nm}選最保守的行動，或等到倒數結束。`}</p><div class="row">${go ? b('solo', '') + b('end', 'glass') : b('ai', '') + b('wait', 'glass')}</div></section>`;
  }
  setInterval(() => document.querySelectorAll('.goleft').forEach(el => { const t = secs(+el.dataset.end) + ' 秒'; if (el.textContent !== t) el.textContent = t; }), 500);
  /* 只換提示那一塊，不重畫整頁：正在打字、選到一半都不受影響。第一次出現時提醒一下 */
  function slot(id, html) { const el = $('#' + id); if (!el) return; const had = !!el.querySelector('.goask'); el.innerHTML = html; const b = el.querySelector('.goask'); if (b && !had) { H.play('warn'); b.scrollIntoView({ block: 'nearest', behavior: C.calm() ? 'auto' : 'smooth' }); } }
  let sending = false; const once = f => async v => { if (sending) return; sending = true; try { await f(v); } catch (e) { C.failToast(e); } sending = false; };
  A.goAnswer = once(a => { H.play('tap'); return src().answer(a); }); A.goBack = once(() => src().back()); A.goFall = once(v => src().fall(v === 'stay')); A.goLog = () => C.openLog();

  /* ---------- 回來：前情提要 ---------- */
  const recap = (l, bare) => !l || !l.length ? '' : `<section class="gorecap" role="status"><b>AI 剛剛替你選擇了</b><ul>${l.slice(-3).map(x => `<li><span>第 ${x.round} 輪</span>${esc(x.text)}</li>`).join('')}</ul>${bare ? '' : `<button class="btn sm glass" data-a="goLog">${ic('book')}查看紀錄</button>`}</section>`;
  /* 同伴自己繼續時，離開的人看到的。back：已經按了回來 */
  const away = (name, back) => `<section class="goaway"><p>${back ? '已經回來了，下一輪就會接上。' : `${esc(name)}正在自己繼續，你的角色先由 AI 決定。`}</p>${back ? '' : '<button class="btn block" data-a="goBack">回到故事</button>'}</section>`;
  /* 留下來的人看到的一行說明 */
  const alone = (name, back) => `<p class="gonote">${back ? `${esc(name)}回來了，下一輪接上。` : `${esc(name)}不在，角色由 AI 決定。回來後會從下一輪接上。`}</p>`;
  const paused = '<p class="gonote" role="status">兩個人都沒有回應，故事先停在這裡。選好行動就會繼續。</p>';

  /* ---------- 角色死亡 ---------- */
  /* f：{ cause, round, out 沒有復活環節, stay }。me 是自己的角色 */
  function fallen(f, me, name, end) {
    if (!f) return ''; const why = f.cause ? `<p>${esc(f.cause)}</p>` : '';
    if (!me) return end ? '' : `<p class="gonote">${esc(name)}的角色死亡了${f.out ? '，位置會留著，不會換成別人。' : '，正在等待復活。'}</p>`;
    if (!f.out) return `<p class="gonote">你的角色死亡了。這部劇本有復活環節，你的選項會推進復活。</p>`;
    if (end) return ''; if (f.stay) return `<p class="gonote">你的角色已經死亡，正在觀戰。<button class="lnk" data-a="goFall" data-v="out">退出遊戲</button></p>`;
    return `<section class="gofall" role="group" aria-label="你的角色死亡了"><h2>你的角色死亡了</h2>${why}<p>這部劇本沒有復活環節。你可以留在房間看完故事，位置會替你留著，其他人不能取代。</p><div class="row"><button class="btn grow" data-a="goFall" data-v="stay">留在房間</button><button class="btn grow glass" data-a="goFall" data-v="out">退出遊戲</button></div></section>`;
  }
  /* 同伴選了「結束並保存」，離開的人回來時看到的 */
  const over = name => `<h1>已結束遊戲</h1><p class="goover">${name ? esc(name) + '等不到你，' : ''}選擇結束並保存。到目前為止的故事都留著。</p>`;
  return { use: (r, h) => { SRC[r] = h; }, composer, paint, slot, ask, recap, away, alone, paused, fallen, over, secs };
};
