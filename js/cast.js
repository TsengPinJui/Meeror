/* =====================================================================
 * 鏡伴 Meeror｜招募廣播
 * 除了邀請認識的人，也能向所有人公開招募玩伴。廣播在首頁、劇本庫、聊天列表的最上方以跑馬燈顯示。
 * 跑馬燈放在捲動區外，捲動時固定在頂端；這三頁之間切換不會從頭跑。
 * 時間上限與每人同時一則由伺服器決定（模擬版在 js/mock/play.js 的 RULES）。
 * ===================================================================== */
window.MEEROR_CAST = function (C) {
  const { API, S, V, A, SHEETS, H, $, esc, ic, av, img, coverUrl, scriptById, toast, failToast, render, renderSheet, calm } = C;
  const PAGES = { home: 1, scripts: 1, chat: 1 }, QUIET = { waiting: 1, room: 1, aistory: 1 }, SPEED = 48;   // SPEED：每秒跑幾 px
  const box = $('#cast'), hidden = new Set(); let list = [], key = '', timer = 0, asked = 0;
  const until = t => new Date(t).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
  const shown = () => list.filter(c => !hidden.has(c.id) && (!c.ends_at || c.ends_at > Date.now()));
  const text = c => { const t = `《${esc(c.script.title)}》`; return c.kind === 'ready' ? `<b>${esc(c.mate)}</b>加入了${t}，回房間確認` : c.kind === 'mine' ? `<b>你</b>正在招募${t}的玩伴` : `<b>${esc(c.host.name)}</b>招募${t}玩伴・${esc(c.script.genres[0] || '雙人')}・還缺 1 人`; };

  async function load() {
    asked = Date.now(); try { list = await API.rooms.broadcasts(); } catch (e) { console.warn(e.message); list = []; }
    clearTimeout(timer); const next = Math.min(...list.map(c => c.ends_at || Infinity)); if (next < Infinity) timer = setTimeout(expire, Math.max(1000, next - Date.now() + 200));
    sync();
  }
  async function expire() { await load(); const r = V.wr; if (r && r.cast) { const n = await API.rooms.get(r.id).catch(() => null); if (n && V.wr && V.wr.id === n.id) C.showWr(n); } }
  /* 內容沒變就不重畫，跑馬燈才不會一直從頭開始 */
  function sync() {
    const l = S.user && PAGES[V.route] ? shown() : [], k = l.map(c => c.id).join() + calm(); box.hidden = !l.length;
    if (PAGES[V.route] && S.user && Date.now() - asked > 60000) load();
    if (!l.length || k === key) return; key = k;
    const row = copy => `<div class="cgrp"${copy ? ' aria-hidden="true"' : ''}>${l.map(c => `<button class="citm ${c.kind}" data-a="castOpen" data-v="${esc(c.id)}"${copy ? ' tabindex="-1"' : ''}><span>${text(c)}</span></button>`).join('')}</div>`;
    box.innerHTML = `<i class="chorn">${ic('horn')}</i><div class="crun${calm() ? ' still' : ''}"><div class="ctrk">${row()}${calm() ? '' : row(true)}</div></div><button class="cx" data-a="castHide" aria-label="收起這些招募廣播">${ic('close')}</button>`;
    const g = box.querySelector('.cgrp'); box.querySelector('.ctrk').style.animationDuration = Math.max(8, g.offsetWidth / SPEED) + 's';
  }
  A.castHide = () => { shown().forEach(c => hidden.add(c.id)); sync(); };   // 只收起目前這幾則，之後有新的廣播仍會出現

  /* ---------- 看別人的招募 ---------- */
  A.castOpen = id => { const c = list.find(x => x.id === id); if (!c) return; if (c.kind !== 'open') return A.goRoom(c.room_id); S.other[c.script.id] = S.other[c.script.id] || c.script; V.sheet = { k: 'castOpen', c }; renderSheet(); };
  SHEETS.castOpen = ({ c }) => { const more = shown().filter(x => x.kind === 'open' && x.id !== c.id);
    return `<h3>招募玩伴</h3><div class="row castw">${av(c.host.name, c.host.hue, 44)}<span class="grow"><b>${esc(c.host.name)}</b><span class="small mute">房主・開放到 ${until(c.ends_at)}</span></span></div>
      <button class="srow" data-a="openScript" data-v="${esc(c.script.id)}"><span class="th">${img(coverUrl(c.script), '')}</span><span class="grow"><b>${esc(c.script.title)}</b><span class="small mute">${esc(c.script.genres.join('・'))}・約 ${c.script.mins} 分鐘</span><span class="small mute">你的角色：${esc(c.role)}</span></span>${ic('chev')}</button>
      <p class="note castn">${c.visibility === 'public' ? '公開房間，其他人可以觀戰。' : '私人房間，不開放觀戰。'}加入後，雙方都確認才會開始。</p><button class="btn block" data-a="castJoin" data-v="${esc(c.room_id)}">加入房間</button>
      ${more.length ? `<h4 class="qh">其他招募</h4><div class="stack">${more.map(x => `<button class="srow" data-a="castOpen" data-v="${esc(x.id)}"><span class="th">${img(coverUrl(x.script), '')}</span><span class="grow"><b>${esc(x.script.title)}</b><span class="small mute">${esc(x.host.name)}・${esc(x.script.genres.join('・'))}</span></span>${ic('chev')}</button>`).join('')}</div>` : ''}`; };
  A.castJoin = async id => { try { C.waitIn(await API.rooms.join(id)); } catch (e) { failToast(e); V.sheet = null; renderSheet(); load(); } };

  /* ---------- 發送 ---------- */
  /* 放在各個邀請清單最上面的入口。只有能建立房間的雙人劇本才有 */
  const entry = (script, room) => !C.duos().some(s => s.id === script) ? '' : `<button class="srow caste" data-a="${room ? 'castRoom' : 'castNew'}"${room ? '' : ` data-v="${esc(script)}"`}><i>${ic('horn')}</i><span class="grow"><b>發送招募廣播</b><span class="small mute">讓所有人都能看到並加入</span></span>${ic('chev')}</button>`;
  A.castNew = id => { V.sheet = { k: 'castNew', id: id || '' }; renderSheet(); };
  A.castRoom = () => { V.sheet = { k: 'castNew', id: V.wr.script.id, room: V.wr.id }; renderSheet(); };
  SHEETS.castNew = s => { if (!s.id) return `<h3>招募哪一部劇本的玩伴？</h3><div class="stack">${C.duos().map(w => `<button class="srow" data-a="castNew" data-v="${w.id}"><span class="th">${img(coverUrl(w), '')}</span><span class="grow"><b>${esc(w.title)}</b><span class="small mute">${esc(w.genres.join('・'))}・約 ${w.mins} 分鐘</span></span>${ic('chev')}</button>`).join('')}</div>`;
    const w = scriptById(s.id); return `<h3>發送招募廣播</h3><p class="castp">${ic('horn')}<span>${text({ kind: 'open', host: { name: S.user.name }, script: w })}</span></p>
      <ul class="tips"><li>會在所有人的首頁、劇本和聊天頁最上方顯示你的名字和劇本。</li><li>第一位加入的人就是你的玩伴，雙方都確認後才開始。</li><li>最多 10 分鐘，有人加入或關閉房間就結束。一次只能有一則。</li>${s.room ? '' : '<li>會先建立一間私人房間，不開放觀戰。</li>'}</ul><button class="btn block" style="margin-top:16px" data-a="castSend">送出廣播</button>`; };
  let busy = false;
  A.castSend = async () => { const s = V.sheet; if (busy) return; busy = true; try { const r = await API.rooms.broadcast(s.room ? { roomId: s.room } : { scriptId: s.id }); H.play('ok'); C.waitIn(r); toast('已送出招募廣播'); } catch (e) { failToast(e); } finally { busy = false; } };
  A.castStop = async id => { try { const r = await API.rooms.stopBroadcast(id); if (V.wr && V.wr.id === id) C.showWr(r); toast('已停止招募廣播'); } catch (e) { failToast(e); } };

  API.realtime.subscribe('broadcasts', e => { if (!S.user) return; if (e.type === 'joined' && !QUIET[V.route]) { H.play('ok'); toast(`${e.name}加入了你招募的《${e.title}》`); } load(); });
  return { load, sync, entry, until };
};
