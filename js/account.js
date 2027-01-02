/* =====================================================================
 * 刪除資料與註銷帳號（「我的」右上角的設定最下面）。三種範圍不同：
 *   delMem  刪除 AI 記憶：只清 Twin 的記憶與從聊天整理的內容
 *   delAll  刪除我的所有資料：內容清空，帳號還在，不會登出
 *   delAcct 註銷帳號：帳號和所有資料都刪除並登出，分兩步確認
 * 說明文字要和後端行為一致，改其中一邊時另一邊一起改。
 * ===================================================================== */
window.MEEROR_ACCOUNT = function (C) {
  const { API, S, V, SHEETS, A, ic, toast, failToast, render, renderSheet, go } = C, REC = C.REC;
  const guest = () => !!S.user && S.user.email === 'guest@local', NAME = () => guest() ? '結束訪客並刪除資料' : '註銷帳號';
  const btns = (...l) => `<div class="stack" style="margin-top:14px">${l.join('')}</div>`, cancel = '<button class="btn line block" data-a="closeSheet">取消</button>';
  const memCount = () => (S.mems || []).length + ((S.persona || {}).learned || []).length;
  const entry = () => `<button class="acctdel" data-a="sheet" data-v="delAcct">${NAME()}</button>`;

  SHEETS.delMem = () => memCount() ? `<h3>刪除 AI 記憶？</h3><p class="small">Twin 會忘記你同意它記住的內容，以及「最近從聊天學到的」。刪除後無法復原。</p><p class="small" style="margin-top:8px">只刪除 AI 記憶。Persona 的資料與描述、聊天紀錄都不受影響。</p>${btns('<button class="btn danger block" data-a="delMem">刪除 AI 記憶</button>', cancel)}`
    : `<h3>刪除 AI 記憶</h3><p class="small">目前沒有 AI 記憶可以刪除。</p>${btns('<button class="btn line block" data-a="closeSheet">關閉</button>')}`;
  SHEETS.delAll = () => `<h3>刪除所有資料？</h3><p class="small">個人簡介、Persona、理想型、Twin 設定、配對、聊天、故事與所有紀錄都會清空，你創作的劇本也會刪除。無法復原。</p>
    <p class="small" style="margin-top:8px"><b>${guest() ? '你會繼續以訪客身分使用。' : '帳號會保留，不會登出。'}</b>封鎖名單與檢舉紀錄也會保留，避免那些人再出現。</p>${btns('<button class="btn danger block" data-a="delAll">確定刪除</button>', cancel)}`;
  const GOES = ['個人簡介、照片與還沒公開的草稿', 'Persona、理想型與隱私設定', 'Twin 設定、AI 記憶與互動紀錄', '喜歡、配對、朋友與聊天', '我的故事、劇本進度、回憶與評價', '你創作的劇本，已發布的會下架'];
  SHEETS.delAcct = () => `<h3>${NAME()}？</h3><p class="small">${guest() ? '訪客身分' : '帳號'}和下列資料都會刪除並登出，無法復原。</p><ul class="acctlist">${GOES.map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="small"><b>別人會看到什麼</b><br>你不再出現在配對名單。和你聊過的人會看到「已註銷的使用者」，不能再傳訊息，聊天室 72 小時後關閉並刪除。</p>
    <p class="small" style="margin-top:8px">只想清空內容、留著${guest() ? '訪客身分' : '帳號'}，可以改用「刪除我的所有資料」。</p>
    ${btns(`<button class="btn ghost block" data-a="acctExport">${ic('import')}先匯出我的資料</button>`, `<button class="btn ghost block" data-a="myStories">${ic('book')}到我的故事下載故事</button>`, '<button class="btn danger block" data-a="sheet" data-v="delAcctOk">繼續</button>', cancel)}
    ${API.isMock ? '<p class="note" style="margin-top:10px">目前是原型，只會刪除這台裝置上的資料。</p>' : ''}`;
  SHEETS.delAcctOk = () => `<h3>確定要${NAME()}？</h3><p class="small">按下後立刻刪除並登出，無法復原。</p>${btns(`<button class="btn danger block" data-a="delAcct">確定${NAME()}</button>`, '<button class="btn line block" data-a="sheet" data-v="delAcct">返回</button>')}`;

  /* 執行中停用按鍵，避免連按。失敗時留在原本的畫面，不當作已刪除 */
  let busy = false; const once = f => async (v, el) => { if (busy) return; busy = true; if (el) el.disabled = true; try { await f(); } catch (e) { failToast(e); if (el) el.disabled = false; } finally { busy = false; } };
  /* 畫面上還留著的內容也要清掉 */
  const forget = () => { Object.assign(V, { idraft: null, chat: null, rec: null, mine: null, sr: null, sum: null, played: false, theme: '', tags: [], fsort: '', fkind: '', stab: 'rec', ptab: 'overview', q: '', sheet: null }); S.mems = []; try { ['meeror.ui', 'meeror.digest'].forEach(k => localStorage.removeItem(k)); } catch (e) {} };
  A.delMem = once(async () => { await API.persona.deleteMemory(); await REC.load(); S.persona = await API.persona.get(); V.sheet = null; render(); toast('AI 記憶已刪除'); });
  A.delAll = once(async () => { await API.persona.deleteAll(); forget(); S.user = await API.auth.me(); await C.loadAll(); go('home'); toast('資料已刪除，帳號還在'); });
  A.delAcct = once(async () => {
    const was = guest(); await API.auth.deleteAccount(); forget();
    try { ['meeror.picks', 'meeror.tour', 'meeror.tour.twin', 'meeror.skiptip'].forEach(k => localStorage.removeItem(k)); } catch (e) {}
    S.user = null; V.authMode = 'login'; V.auEmail = ''; go('auth'); toast(was ? '訪客資料已刪除' : '帳號已註銷，資料已刪除');
  });
  A.acctExport = async () => { try { const d = await API.persona.exportData(); V.sheet = { k: 'exportData', json: JSON.stringify(d, null, 2), back: 'delAcct' }; renderSheet(); } catch (e) { failToast(e); } };
  return { entry, memCount };
};
