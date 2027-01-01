/* =====================================================================
 * 鏡伴 Meeror｜換日：全 app 唯一判斷「今天是哪一天」的地方
 * ---------------------------------------------------------------------
 * 瀏覽器與伺服器共用。每日更新的內容一律在 00:00 換日，要用到「今天」「昨天」時都從這裡拿，不要自己用 getDate() 算。
 * 時區暫定台灣時間，要改只改 ZONE 這一行。日期一律是 'YYYY-MM-DD' 字串，可以直接比大小。
 * 以經過時間計算的期限（聊天室 72 小時、聊天紀錄 90 天、略過後 7 天）不用這裡。
 *   today()          今天
 *   dayOf(time)      某個時間點屬於哪一天
 *   parts(time)      { y, m, d, h, min }，顯示日期與時刻用
 *   shift(day, n)    往後 n 天
 *   startOf(day)     那一天 00:00 的時間戳
 *   hello(time)      首頁的招呼語。只有這個照裝置自己的時鐘，不用上面的時區
 *   watch(fn)        換日時呼叫 fn(今天, 之前那天)；fn 回傳 false 或失敗表示還不能換，稍後再試。回傳 { check, stop }
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).day = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const ZONE = 'Asia/Taipei', p2 = n => String(n).padStart(2, '0'), fmt = {};
  const format = zone => fmt[zone] || (fmt[zone] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  function parts(time = Date.now(), zone = ZONE) {
    const o = {}; format(zone).formatToParts(new Date(time)).forEach(x => { o[x.type] = +x.value; }); return { y: o.year, m: o.month, d: o.day, h: o.hour, min: o.minute, s: o.second };
  }
  const dayOf = (time, zone) => { const p = parts(time, zone); return `${p.y}-${p2(p.m)}-${p2(p.d)}`; }, today = () => dayOf(Date.now());
  const shift = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  function startOf(day, zone) {
    const want = Date.parse(day + 'T00:00:00Z'), off = t => { const p = parts(t, zone); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - t; }; const t = want - off(want); return want - off(t);
  }
  /* 計時器在手機休眠時會停，所以最多每 30 秒重新核對一次；回到 app 時由畫面再呼叫 check */
  function watch(fn) {
    let last = today(), timer = 0, busy = false, off = false;
    const arm = () => { clearTimeout(timer); if (off) return; const now = today(); timer = setTimeout(check, now === last ? Math.min(3e4, startOf(shift(now, 1)) - Date.now() + 20) : 3e3); if (timer && timer.unref) timer.unref(); };
    async function check() {
      if (busy || off) return; const now = today();
      if (now !== last) { busy = true; try { if (await fn(now, last) !== false) last = now; } catch (e) { console.warn('[換日]', e.message); } busy = false; }
      arm();
    }
    arm(); return { check, stop() { off = true; clearTimeout(timer); } };
  }
  /* 人在哪裡就照那裡的時間打招呼。「晚安」多半是睡前道別，半夜說「早安」也不對，所以傍晚到清晨都說「嗨」；讀不到時間時也是 */
  function hello(time = Date.now()) { const h = new Date(time).getHours(); return h >= 5 && h < 11 ? '早安' : h >= 11 && h < 17 ? '午安' : '嗨'; }
  return { ZONE, today, dayOf, parts, shift, startOf, hello, watch };
});
