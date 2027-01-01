/* =====================================================================
 * 鏡伴 Meeror｜模型介面
 * ---------------------------------------------------------------------
 * 劇本引擎只認得一種模型物件：
 *   { ready: async () => ({ ready, provider, reason }), complete: async ({ system, prompt, signal }) => 文字 }
 * 換模型只要換這個物件，引擎其他部分不用改。伺服器用的在 server/providers.js。
 * 這裡沒有任何假的模型：沒有接上時 ready 是 false，呼叫會直接失敗。
 * ===================================================================== */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else (root.MeerorEngine = root.MeerorEngine || {}).llm = make();
})(typeof self !== 'undefined' ? self : this, function () {
  class AIError extends Error { constructor(code, message) { super(message); this.code = code; this.ai = true; } }
  const COPY = {
    ai_unavailable: '目前沒有接上 AI，這個功能暫時不能用。設定可以先存成草稿。', not_granted: '你沒有允許使用 Claude，所以 AI 功能不能用。重新整理頁面後可以再次選擇。',
    rate_limited: 'AI 使用量到達上限，請稍後再試。進度已經保存。', refused: 'AI 無法處理這段內容，請換個方向再試。', cancelled: '已停止。', bad_output: 'AI 這次的回覆不完整，請再試一次。進度已經保存。', upstream: '暫時連不上 AI，請再試一次。進度已經保存。'
  };
  const fail = code => new AIError(code, COPY[code] || COPY.upstream);

  /* 取出回覆中的 JSON：容許前後多一句話或包在程式碼區塊裡 */
  function parse(text) {
    const s = String(text || ''), fence = /```(?:json)?\s*([\s\S]*?)```/.exec(s), tries = [s, fence && fence[1], s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)];
    for (const t of tries) { if (!t) continue; try { const v = JSON.parse(t); if (v && typeof v === 'object') return v; } catch (e) {} }
    return null;
  }
  /* 要一份 JSON，並用 check 檢查內容。check 回傳問題清單；有問題就把問題告訴模型重寫一次，仍不合格就失敗，不會拿不合格的內容湊數 */
  async function ask(model, { system, prompt, check, signal }) {
    let extra = '';
    for (let i = 0; i < 2; i++) {
      const text = await model.complete({ system, prompt: prompt + extra, signal }), v = parse(text), bad = v ? (check ? check(v) : []) : ['回覆不是完整的 JSON'];
      if (!bad.length) return v;
      extra = `\n\n<previous_attempt_problems>\n${bad.slice(0, 8).map(b => '- ' + b).join('\n')}\n</previous_attempt_problems>\n上一次的回覆有以上問題。請修正後重新輸出完整的 JSON。`;
      if (typeof console !== 'undefined' && console.warn) console.warn('[meeror] AI 回覆需要重寫：' + bad.join('；'));
    }
    throw fail('bad_output');
  }

  /* 操作版：使用開啟者自己的 Claude（Artifact 的 sample 功能） */
  function artifact(win) {
    let use = null; const get = () => use || (use = win.claude && win.claude.use ? Promise.resolve(win.claude.use('sample')).catch(() => null) : Promise.resolve(null));
    const MAP = { not_granted: 'not_granted', sampling_disabled: 'ai_unavailable', not_declared: 'ai_unavailable', capability_disabled: 'ai_unavailable', capability_removed: 'ai_unavailable', rate_limited: 'rate_limited', refused: 'refused', cancelled: 'cancelled', empty_completion: 'bad_output' };
    return {
      /* 沒有人回應時 use() 可能要等一分鐘以上，畫面不等它；之後接上了，下一次查詢就會是可用 */
      async ready() { const s = await Promise.race([get(), new Promise(r => setTimeout(r, 4000, null))]); return { ready: !!s, provider: s ? 'Claude（使用你的 Claude 帳號）' : '', reason: s ? '' : COPY.ai_unavailable }; },
      async complete({ system, prompt, signal }) {
        const s = await get(); if (!s) throw fail('ai_unavailable');
        try { const r = await s(system + '\n\n' + prompt, Object.assign({ cache: false }, signal ? { signal } : {})); if (r.truncated) throw fail('bad_output'); return r.text; }
        catch (e) { if (e && e.ai) throw e; throw fail(MAP[e && e.code] || 'upstream'); }
      }
    };
  }
  /* 整個 app 共用同一個，授權只會問一次 */
  let one = null; const local = win => one || (one = artifact(win));
  return { ask, parse, artifact, local, fail, AIError, COPY };
});
