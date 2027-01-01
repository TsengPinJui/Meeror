/* =====================================================================
 * 我的紀錄。四種紀錄各自一頁，資料來源也各自獨立：
 *   rchat 聊天紀錄（chat_messages，保留 90 天）、rtwin Twin 互動紀錄（twin_activity_logs）、
 *   rmem AI 記憶（persona_memories）、rplay 劇本紀錄（由劇本系統保存）。
 * ===================================================================== */
window.MEEROR_RECORDS = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, CH, $, esc, ic, av, img, coverUrl, scriptById, ensureScript, subTop, toast, failToast, render, renderSheet, go, openChat } = C, R = window.MeerorEngine.social, DAY = window.MeerorEngine.day, KEEP = R.KEEP_DAYS;
  const T = { rchat: '聊天紀錄', rtwin: 'Twin 互動紀錄', rmem: 'AI 記憶', rplay: '劇本紀錄' }, WD = '日一二三四五六';
  const dayKey = iso => DAY.dayOf(iso);
  const dayName = iso => { const p = DAY.parts(iso); return `${p.y} 年 ${p.m} 月 ${p.d} 日（${WD[new Date(DAY.dayOf(iso)).getUTCDay()]}）`; };
  const hm = iso => { const p = DAY.parts(iso); return p.h + ':' + String(p.min).padStart(2, '0'); };
  const byDay = (l, at) => { const m = new Map(); l.forEach(x => { const k = dayKey(x[at]); if (!m.has(k)) m.set(k, []); m.get(k).push(x); }); return [...m.values()]; };
  const page = (r, html, back) => `<div class="psoc">${subTop(T[r], back || 'data-a="recBack"')}<div class="pad">${html}</div></div>`;
  /* 從哪裡進來就回到哪裡 */
  const enter = async (r, load) => { const from = T[V.route] ? V.rec.from : V.route === 'chatroom' ? 'chat' : V.route; V.sheet = null; renderSheet(); try { const data = await load(); V.rec = { from, ...data }; go(r); } catch (e) { failToast(e); } };
  A.recBack = () => go((V.rec || {}).from || 'persona');

  /* ---------- 聊天紀錄：先選對象，再依日期查看 ---------- */
  const rooms = l => l.filter(c => c.type !== 'group');
  A.recChat = () => enter('rchat', async () => ({ rooms: rooms(await API.chat.list()), day: '' }));
  A.recRoom = async id => { const c = V.rec.rooms.find(x => x.id === id), msgs = await API.chat.messages(id); await Promise.all(msgs.filter(m => m.script).map(m => ensureScript(m.script))); Object.assign(V.rec, { c, msgs, day: '' }); C.freshRoute(); render(); };
  A.recRooms = () => { Object.assign(V.rec, { c: null, msgs: null }); C.freshRoute(); render(); };
  CH.recDay = el => { V.rec.day = el.value; render(); };
  A.recDayAll = () => { V.rec.day = ''; render(); };
  A.recGo = id => openChat(id);
  const what = m => m.type === 'sticker' ? '貼圖' : m.type === 'image' ? '圖片' : m.type === 'story' ? `故事分享：《${(m.story || {}).title || '劇本'}》` : m.type === 'invite' ? `劇本邀請：《${(scriptById(m.script) || {}).title || '劇本'}》` : m.t || '';
  const who = (m, c) => m.type === 'system' ? '系統' : c.type === 'twin-self' ? m.me ? '你' : S.twin.name || '你的 Twin' : m.who === 'mine' ? '你的 Twin' : m.who === 'theirs' ? c.name + '的 Twin' : m.who === 'note' ? '你給 Twin 的補充' : m.me ? '你' : c.name;
  VIEWS.rchat = () => {
    const X = V.rec, c = X.c;
    if (!c) return page('rchat', `<p class="note">只有你看得到。訊息保留 ${KEEP} 天，到期後會自動刪除。你自己說的話，隔天會整理成 Persona，不會存下對話原文，可以在 AI 記憶關閉。</p>${X.rooms.map(r => `<button class="recr" data-a="recRoom" data-v="${esc(r.id)}">${av(r.type === 'twin-self' ? 'T' : r.name, r.hue, 48, r.type === 'twin-self' ? 'ai' : '')}<span class="grow"><b>${esc(r.type === 'twin-self' ? S.twin.name || '我的 Twin' : r.name)}</b><small>${r.count == null ? '' : r.count + ' 則・'}最後互動 ${esc(r.time)}</small></span>${ic('chev')}</button>`).join('') || '<p class="empty">還沒有聊天紀錄</p>'}`);
    const days = byDay(X.msgs.slice().sort((a, b) => a.sent_at < b.sent_at ? -1 : 1), 'sent_at'), l = X.day ? days.filter(d => dayKey(d[0].sent_at) === X.day) : days, min = dayKey(R.cutoff());
    return page('rchat', `<div class="row between"><h2 class="pfh" style="margin:0">${esc(c.type === 'twin-self' ? S.twin.name || '我的 Twin' : c.name)}</h2><button class="btn sm ghost" data-a="recGo" data-v="${esc(c.id)}">${ic('chat')}前往聊天室</button></div>
      <div class="row" style="margin-top:12px"><label class="grow"><span class="sr">選擇日期</span><input class="inp" type="date" min="${min}" max="${DAY.today()}" value="${X.day}" data-c="recDay"></label>${X.day ? '<button class="btn sm line" data-a="recDayAll">全部日期</button>' : ''}</div>
      ${l.map(d => `<h3 class="recd">${dayName(d[0].sent_at)}</h3>${d.map(m => `<div class="recm ${m.type === 'system' ? 'sys' : ''}"><div class="row between"><b>${esc(who(m, c))}${m.by_twin ? ' <span class="badge ai">AI</span>' : ''}</b><time>${hm(m.sent_at)}</time></div><p>${esc(what(m))}</p></div>`).join('')}`).join('') || `<p class="empty">${X.day ? '這一天沒有訊息' : `${KEEP} 天內沒有訊息`}</p>`}`, 'data-a="recRooms"');
  };

  /* ---------- Twin 互動紀錄 ---------- */
  const MODE = { watch: '旁觀', assist: '協作補充', takeover: '真人接管', paused: '暫停 Twin' }, RES = { reply: ['Twin 已代回', 'ai'], blocked: ['已停止代答', 'warn'], takeover: ['由你本人接管', 'ok'], paused: ['Twin 已暫停', ''], resume: ['Twin 恢復代聊', 'ai'] }, TF = [['', '全部'], ['reply', '代回'], ['takeover', '本人接管'], ['blocked', '權限停止']];
  A.twinLog = () => enter('rtwin', async () => ({ log: await API.twin.log(), f: '' }));
  A.recFilter = f => { V.rec.f = f; render(); };
  VIEWS.rtwin = () => {
    const X = V.rec, l = X.log.filter(x => !X.f || x.action === X.f);
    return page('rtwin', `<p class="note">記錄 Twin 什麼時候、在哪一段對話替你做了什麼，只有你看得到。回覆內容跟著聊天訊息保留 ${KEEP} 天，之後只剩時間與結果。</p>
      <div class="chips" style="margin-top:12px" role="group" aria-label="篩選">${TF.map(([k, t]) => `<button class="chip ${X.f === k ? 'on' : ''}" aria-pressed="${X.f === k}" data-a="recFilter" data-v="${k}">${t}</button>`).join('')}</div>
      ${byDay(l, 'at').map(d => `<h3 class="recd">${dayName(d[0].at)}</h3>${d.map(x => { const [t, k] = RES[x.action] || ['', '']; return `<article class="card recl"><div class="row between"><b>${esc(x.partner)}</b><time>${hm(x.at)}</time></div><p class="row recs"><span class="badge ${k}">${t}</span><span class="small mute">模式：${MODE[x.mode] || ''}</span></p>${x.action === 'reply' ? x.expired ? '<p class="note">回覆內容已超過保留期限</p>' : `<p class="recq">${esc(x.content || '')}</p>` : ''}${x.stop_reason ? `<p class="small">原因：${esc(R.STOP[x.stop_reason] || '權限限制')}</p>` : ''}</article>`; }).join('')}`).join('') || '<p class="empty">還沒有符合的紀錄</p>'}
      <button class="btn ghost block" style="margin-top:18px" data-a="twinSet">${ic('twin')}Twin 設定與權限</button>`);
  };

  /* ---------- AI 記憶 ---------- */
  const mems = async () => (S.mems = await API.memory.list());
  A.recMem = () => enter('rmem', async () => { await mems(); return {}; });
  VIEWS.rmem = () => { const on = S.twin.memory !== false, l = S.mems || [], learned = (S.persona.learned || []).length;
    return page('rmem', `<p class="note">你同意 Twin 長期記住的內容。和 Persona、聊天紀錄分開保存，沒有 ${KEEP} 天期限，可以隨時刪除。</p>
      <div class="card" style="margin-top:12px"><div class="row between"><span><b>允許 Twin 保留長期記憶</b><br><span class="use">關閉後不會新增，Twin 也不使用已有的記憶，Persona 也不再依聊天整理</span></span><button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="允許 Twin 保留長期記憶" data-a="memAllow"></button></div></div>
      ${l.map(m => `<div class="recm row"><span class="grow"><p>${esc(m.content)}</p><time>${esc(R.ago(m.created_at))}由你確認</time></span><button class="ibtn" data-a="memForget" data-v="${esc(m.id)}" aria-label="刪除這則記憶">${ic('close')}</button></div>`).join('') || '<p class="empty">還沒有記憶。和自己的 Twin 聊天時，點訊息下方的「記住」就會存到這裡。</p>' + (on ? `<div class="talkrow">${C.HINTS.talkBtn()}</div>` : '')}
      ${learned ? `<p class="note" style="margin-top:14px">另有 ${learned} 則「最近從聊天學到的」，可以在 Persona 查看，會一起刪除。</p>` : ''}
      <button class="btn danger block" style="margin-top:18px" data-a="sheet" data-v="delMem" ${l.length + learned ? '' : 'disabled'}>刪除 AI 記憶</button>`); };
  A.memAllow = async () => { S.twin.memory = S.twin.memory === false; render(); try { await API.twin.save(S.twin); } catch (e) { failToast(e); } };
  A.memForget = async id => { try { await API.memory.remove(id); await mems(); render(); toast('已刪除這則記憶'); } catch (e) { failToast(e); } };
  A.memKeep = async i => { const m = V.chat && V.chat.msgs[+i]; if (!m || !m.t) return; try { await API.memory.add(m.t); await mems(); render(); toast('已記住，可以在 AI 記憶查看或刪除'); } catch (e) { failToast(e); } };
  /* 自己的 Twin 聊天室裡，每則文字下方的「記住」。只有使用者按了才會存 */
  const keepBtn = (m, i) => !m.me || !m.t || !m.id || m.st === 'sending' || m.st === 'fail' || S.twin.memory === false ? '' : (S.mems || []).some(x => x.content === R.cleanMemory(m.t)) ? '<span class="kept">已記住</span>' : `<button class="kept" data-a="memKeep" data-v="${i}" aria-label="讓 Twin 記住這則訊息">記住</button>`;

  /* ---------- 劇本紀錄：資料由劇本系統保存，這裡只讀 ---------- */
  A.recPlay = () => enter('rplay', async () => { const [hist, cont, memo] = await Promise.all([API.rooms.history(), API.home.continueStories(), API.rooms.memories()]); await Promise.all(hist.concat(memo).map(x => ensureScript(x.script_id || x.script).catch(() => null))); return { hist, cont, memo }; });
  VIEWS.rplay = () => { const X = V.rec, th = id => `<span class="th">${img(coverUrl(scriptById(id)), '')}</span>`, name = id => esc(scriptById(id).title || '已移除的劇本');
    return page('rplay', `<p class="note">劇本的進度、選擇、結局與回憶由劇本系統保存，不受聊天 ${KEEP} 天期限影響。</p>
      <h2 class="pfh">進行中</h2>${X.cont.map(c => `<button class="recr" data-a="startRoom" data-v="${esc(c.script)}|player|${esc(c.id)}">${th(c.script)}<span class="grow"><b>${name(c.script)}</b><small>${c.with ? '和' + esc(c.with) + '・' : ''}第 ${c.round} 輪</small></span>${ic('play')}</button>`).join('') || '<p class="note">目前沒有進行中的故事</p>'}
      <h2 class="pfh">玩過的劇本</h2>${X.hist.map(h => `<details class="card recl"><summary><span class="grow"><b>${name(h.script_id)}</b><small>${h.completed_at ? esc(dayName(h.completed_at)) + '・' : ''}${h.cleared ? '內容已隨聊天室關閉刪除' : h.end ? '結局：' + esc(h.end) : '在途中結束'}</small></span>${ic('down')}</summary>${h.picks.length ? `<ol class="recp">${h.picks.map(x => `<li>${esc(typeof x === 'string' ? x : x.label || x.text || '')}</li>`).join('')}</ol>` : h.cleared ? '<p class="note">這個故事沒有保存，選擇與結局已經刪除。</p>' : '<p class="note">這次沒有留下選擇</p>'}</details>`).join('') || '<p class="note">還沒有完成的劇本</p>'}
      <h2 class="pfh">共同回憶</h2>${X.memo.map(m => `<button class="recr" data-a="openScript" data-v="${esc(m.script)}">${th(m.script)}<span class="grow"><b>${esc(m.title)}</b><small>結局：${esc(m.end)}${m.with ? '・和' + esc(m.with) : ''}</small></span>${ic('chev')}</button>`).join('') || '<p class="note">完成劇本後可以收藏成共同回憶</p>'}`); };

  return { keepBtn, load: mems };
};
