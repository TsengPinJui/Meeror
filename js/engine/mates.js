/* =====================================================================
 * 鏡伴 Meeror｜一起玩過的人：玩完幾場，才能看對方的個人卡片
 * ---------------------------------------------------------------------
 * 瀏覽器的模擬後端與伺服器共用，規則只寫在這裡。要改場數，只改 GAMES。
 *   使用者 2027-01-02 確認：同一位同伴一起玩完 2 場，才能看對方的個人卡片；玩完 1 場時引導兩人再來一場。
 *   暫定：哪一部劇本都算，誰邀誰都算，這個規則上線以前玩完的也算。在配對頁認識的人，卡片本來就公開，不受影響。
 * 一起玩完：走到結局、雙方同意結束，或其中一位的角色死亡後離開。
 * 不算：同伴中途離開、「結束並保存」、最後是一個人「自己繼續」走完的，以及作者試玩。
 * lock 是還沒開放時給畫面的資料：{ left 還差幾場, need 總共要幾場 }；已經開放，或不是因為場數而看不到時是 null。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).mates = make();
})(typeof self !== 'undefined' ? self : this, function () {
  const GAMES = 2, BROKEN = ['partner_left', 'away', 'left'];
  /* s：一次遊玩的紀錄 { status, ended_by, tryout, alone }。alone 是結束時只剩一位玩家自己繼續 */
  const counts = s => !!s && s.status === 'completed' && !s.tryout && !s.alone && !BROKEN.includes(s.ended_by);
  const lock = games => games >= GAMES ? null : { left: GAMES - Math.max(0, games), need: GAMES };
  const say = (name, k) => `${k.left < k.need ? '再' : ''}一起玩完 ${k.left} 場，就能看${name}的個人卡片`;
  const pairKey = (a, b) => [a, b].sort().join('|');
  /* 伺服器：兩個人一起玩完一個連線的故事，就記一筆，id 是故事編號。只記是哪兩位和時間，沒有故事內容，所以聊天室關閉、故事刪除後仍然保留 */
  const TABLES = { play_pairs: { cols: ['pair_key', 'at'], json: [] } }, INDEX = { play_pairs: ['pair_key'] };
  return { GAMES, TABLES, INDEX, counts, lock, say, pairKey };
});
