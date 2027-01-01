/* 模擬後端：玩完後加朋友。雙方都同意才成為朋友並開啟聊天室。
 * 只有一起玩到結束的人可以邀請；封鎖、檢舉或註銷的人不能加，也看不到卡片。
 * 玩劇本認識的人要一起玩完幾場才看得到卡片，規則在 js/engine/mates.js；看對方的每一條路都先問這裡的 gate。
 * 對方沒有接受時，邀請的人看到的狀態不變，也不會收到通知。 */
window.MOCK_FRIENDS = function (x) {
  const { D, db, save, clone, wait, emit, later, visible, isMatched, chatWith, startChat, publicProfile, hideProfiles } = x, ANSWER = 5000, MT = window.MeerorEngine.mates;
  const F = () => db().friends = db().friends || { list: [], sent: [], received: [] };
  const person = id => D.candidates.concat(D.players).find(p => p.id === id), now = () => new Date().toISOString(), has = (l, id) => l.some(r => r.userId === id);
  const ok = id => { const p = person(id); return !!p && visible(p); };
  const isFriend = id => has(F().list, id) || isMatched(id) || (c => !!c && !c.flower)(chatWith(id, (person(id) || {}).name));
  const befriend = id => { const f = F(), p = person(id); ['sent', 'received'].forEach(k => { f[k] = f[k].filter(r => r.userId !== id); }); if (!has(f.list, id)) f.list.push({ userId: id, at: now() }); delete startChat(p.name, p.hue, '嗨，很高興和你們一起玩完一個故事！我是 AI Twin，先代表我的主人來打招呼。').flower; save(); };
  /* 只認後端自己的完成紀錄，作者試玩的同伴是模擬的，不算 */
  const played = sid => db().sessions.find(s => s.id === sid && s.status === 'completed' && s.mate && !s.tryout && person(s.mate.id));
  const mate = sid => { const s = played(sid); if (!s) throw new Error('一起玩到結束後才能加朋友'); if (!ok(s.mate.id)) throw new Error('目前不能加這位玩家'); return s; };
  const status = id => !ok(id) ? 'unavailable' : isFriend(id) ? 'friend' : has(F().received, id) ? 'received' : has(F().sent, id) ? 'sent' : 'none';
  /* 和這個人一起玩完的場次，依完成的先後。配對頁的人本來就看得到卡片，不用算場數 */
  const games = id => db().sessions.filter(s => s.mate && s.mate.id === id && MT.counts(s)).sort((a, b) => (a.completed_at || '') < (b.completed_at || '') ? -1 : (a.completed_at || '') > (b.completed_at || '') ? 1 : 0), dating = id => D.candidates.some(p => p.id === id);
  const AUTHOR = '這部劇本的作者不開放查看玩家簡介';
  /* 能不能看這個人的卡片：{ open, lock, why }。script_id 是從哪一部劇本來看的。本人或劇本作者關閉的，再玩幾場也不會開，所以不給 lock */
  function gate(id, script_id) {
    const no = (why, lock) => ({ open: false, lock: lock || null, why }); if (!ok(id)) return no('找不到這位玩家'); const p = person(id); if (p.profile === false) return no(p.name + '沒有開放個人卡片'); if (script_id && hideProfiles(script_id)) return no(AUTHOR); if (dating(id)) return { open: true, lock: null, why: '' };
    const l = games(id), k = MT.lock(l.length); return k ? no(MT.say(p.name, k), k) : l.every(s => hideProfiles(s.script_id)) ? no(AUTHOR) : { open: true, lock: null, why: '' };
  }
  const must = (id, script_id) => { const g = gate(id, script_id); if (!g.open) throw Object.assign(new Error(g.why), { lock: g.lock }); };
  /* 示範玩家的回應：accepts 為 false 的人不會接受。重新整理後，已經到時間的邀請在下次讀取時補上 */
  const answer = id => { const r = F().sent.find(r => r.userId === id); if (!r || Date.now() - Date.parse(r.at) < ANSWER - 50 || person(id).accepts === false || !ok(id)) return; befriend(id); const p = person(id); emit('friends', { type: 'accepted', user_id: id, name: p.name }); };
  const settle = () => F().sent.map(r => r.userId).forEach(answer);
  return {
    received: () => F().received.filter(r => ok(r.userId)).map(r => { const p = person(r.userId); return { t: `${p.name}想加你為朋友`, time: '你們一起玩過劇本', friend: { user_id: p.id, name: p.name, hue: p.hue, online: !!p.online, card: gate(p.id).open, lock: gate(p.id).lock } }; }),
    gate, must,
    /* 封鎖或檢舉後，朋友關係與邀請一起取消 */
    drop(id) { const f = F(); ['list', 'sent', 'received'].forEach(k => { f[k] = f[k].filter(r => r.userId !== id); }); save(); },
    /* 示範：有些玩家玩完會先邀請你 */
    finished(id) { const p = person(id); if (p && p.asks && status(id) === 'none') { F().received.push({ userId: id, at: now() }); save(); } },
    api: {
      async mate(sid) { settle(); const s = played(sid); if (!s) return null; const p = person(s.mate.id), g = gate(p.id, s.script_id), c = chatWith(p.id, p.name), at = games(p.id)[MT.GAMES - 1];
        /* unlocked：就是這一場讓卡片開放的，值是一起玩完的場數。again：可以再邀他玩；聊天室正在倒數關閉時不行 */
        return { user_id: p.id, name: p.name, hue: p.hue, online: !!p.online, status: status(p.id), card: g.open, lock: g.lock, unlocked: g.open && !dating(p.id) && at && at.id === sid ? MT.GAMES : 0, again: ok(p.id) && !(c && c.closing_at) };
      },
      async add(sid) {
        const s = mate(sid), id = s.mate.id; await wait(120); const st = status(id);
        if (st === 'received') befriend(id); else if (st === 'none') { F().sent.push({ userId: id, at: now() }); save(); later('friend' + id, ANSWER, () => answer(id)); }
        return { status: status(id) };
      },
      async respond(id, accept) {
        await wait(120); if (!has(F().received, id) || !ok(id)) throw new Error('這個邀請已經失效');
        if (accept) befriend(id); else { F().received = F().received.filter(r => r.userId !== id); save(); } return { status: status(id) };
      },
      async card(id, sid) {
        const s = sid ? played(sid) : null; if (!ok(id) || !(s && s.mate.id === id) && !has(F().received, id)) throw new Error('找不到這位玩家');
        must(id, s && s.script_id); return Object.assign(clone(publicProfile(id, person(id).card)), { online: !!person(id).online });
      }
    }
  };
};
