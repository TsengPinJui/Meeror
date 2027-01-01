/* =====================================================================
 * 鏡伴 Meeror｜畫面：個人聊天室標題下面的那一行，以及換模式的面板
 * ---------------------------------------------------------------------
 * 原本劇本、四種模式、「誰在發言」各佔一排，使用者覺得太大片，2027-01-02 選了收成一行：
 *   1 雙人頭與模式  Twin 和本人的頭像，圈圈框住現在發言的人（使用者指定保留）。點開換成其他模式
 *   2 故事          這個聊天室的故事（js/stories.js 的 chip），沒有就空著
 *   3 最常用的一步  「我來回」馬上由本人接手；已經是本人在回覆時，同一個位置換成「交給 Twin」
 * 故事撐滿中間，左右兩顆固定在兩端（使用者 2027-01-02 選定）。放不下時先縮短故事，只剩封面；雙人頭、模式和接手不收。
 * 四種模式的說明收在換模式面板標題旁的「？」，在同一個面板裡展開和收起（使用者 2027-01-02 指定，原本是這一行的第四格、另一個面板）。
 * 群組和自己的 Twin 沒有這一行。有人退出或送花還沒回應時不能換模式，只留下故事。樣式在 css/chat-bar.css
 * ===================================================================== */
window.MEEROR_CHATBAR = function (C) {
  const { V, SHEETS, A, $, ic, av, duoMe, duoMode, twinStopped, renderSheet } = C;
  /* 代號、名稱、那一行用的短名稱、面板平常的一句話、按「？」展開後換成的說明 */
  const MODES = [
    ['watch', '旁觀', '旁觀', 'Twin 代你聊，你在旁邊看', 'Twin 代你聊，你在旁邊看，隨時可以接手。'],
    ['assist', '協作補充', '協作', 'Twin 代你聊，你私下補充', 'Twin 代你聊，你私下提供內容。你的補充只有 Twin 看得到。'],
    ['takeover', '真人接管', '接管', '由你本人回覆', '由你本人回覆，Twin 不會回覆，對方看到的是你本人。'],
    ['paused', '暫停 Twin', '暫停', '沒有人自動回覆', 'Twin 停止，也不會自動回覆。要換成其他模式才會繼續。']];
  const nameOf = k => MODES.find(x => x[0] === k)[1];
  /* 雙人頭：左邊 Twin、右邊本人（自己的照片，沒有照片就用預設頭像）。圈圈框住發言的人，虛線是沒有人發言 */
  const heads = (md, size) => `<span class="heads ${md}" style="--h:${size}px" aria-hidden="true">${av('', 260, size, 'ai')}${duoMe(size)}<i class="wr"></i></span>`;
  const act = md => md !== 'takeover' ? ['takeover', '我來回', '由你本人回覆'] : twinStopped() ? null : ['watch', '交給 Twin', '由 Twin 代你回覆'];   // Twin 在設定裡停住時，沒有人可以交
  /* c 聊天室、story 故事那一格的內容，沒有故事是空字串 */
  function row(c, story) {
    const on = !c.closing_at && !c.flower, md = duoMode(c), a = on && act(md); if (!on && !story) return ''; if (!on) return `<div class="chbar"><div class="cb-story">${story}</div></div>`;
    return `<div class="chbar" role="group" aria-label="由誰回覆與這個聊天室的故事"><button class="cb-mode" data-a="sheet" data-v="pairMode" aria-haspopup="dialog" aria-label="目前是${nameOf(md)}，換成其他模式"><span>${heads(md, 26)}<b>${MODES.find(x => x[0] === md)[2]}</b>${ic('down')}</span></button><div class="cb-story">${story}</div>${a ? `<button class="cb-act to-${a[0]}" data-a="twinMode" data-v="${a[0]}" aria-label="${a[1]}，${a[2]}"><span><b>${a[1]}</b></span></button>` : ''}</div>`;
  }
  /* 旁觀和暫停時不能輸入：輸入框換成一顆按鍵，點了就是換模式 */
  const locked = c => !c.closing_at && !c.flower && ['watch', 'paused'].includes(duoMode(c));
  const lockBtn = () => '<button type="button" class="inp grow cb-lock" data-a="sheet" data-v="pairMode" aria-haspopup="dialog">切換模式才能輸入</button>';

  /* s.help：展開說明。每一項的一句話換成完整的說明，同一句不出現兩次 */
  SHEETS.pairMode = (s = {}) => {
    const c = V.chat && V.chat.meta; if (!c) return ''; const md = duoMode(c), stop = twinStopped(), on = !!s.help;
    return `<div class="hqm"><h3 id="mp-t">這個聊天室由誰回覆？</h3><button class="qm" data-a="modeHelp" aria-label="四種模式的說明" aria-expanded="${on}"><i>?</i></button></div>${on ? '<p class="small">圈圈框住正在參與回覆的人，虛線代表沒有人回覆。</p>' : ''}
      <div class="mpick" role="radiogroup" aria-labelledby="mp-t">${MODES.map(([k, t, , d, more]) => `<button role="radio" aria-checked="${md === k}" class="${md === k ? 'on' : ''}" data-a="modePick" data-v="${k}" ${stop && (k === 'watch' || k === 'assist') ? 'disabled' : ''}>${heads(k, 30)}<span class="grow"><b>${t}</b><small>${on ? more : d}</small></span><i></i></button>`).join('')}</div>
      ${stop ? '<p class="note" style="margin-top:12px">Twin 已經在設定裡停止運作，恢復後才能選旁觀和協作補充。</p><button class="btn ghost block" style="margin-top:12px" data-a="twinSet">前往 Twin 設定</button>' : ''}${on ? '<p class="note" style="margin-top:14px">Twin 的訊息都會標示 AI。它不代表本人做任何承諾，遇到敏感或私人話題會停下來請本人處理。</p>' : ''}`;
  };
  /* 展開後面板往上長，原本「？」的位置會變成選項：剛按過的 400 毫秒內不換模式，連點兩下也不會誤觸 */
  A.modeHelp = () => { const s = V.sheet; if (!s || s.k !== 'pairMode') return; s.help = !s.help; s.at = Date.now(); renderSheet(); const b = $('#sheet .hqm .qm'); if (b) b.focus({ preventScroll: true }); };
  A.modePick = k => { if (V.sheet && Date.now() - (V.sheet.at || 0) < 400) return; return A.twinMode(k); };
  return { MODES, nameOf, row, locked, lockBtn };
};
