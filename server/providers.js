/* 模型的接口。用環境變數 AI_PROVIDER 選擇，引擎不需要知道是哪一家。
 *   anthropic（預設）：ANTHROPIC_API_KEY，AI_MODEL 預設 claude-opus-5-6
 *   openai-compatible：AI_BASE_URL、AI_API_KEY、AI_MODEL，適用提供 /chat/completions 的服務
 * 要加新的模型，回傳同樣的 { ready, complete } 即可。 */
const { fail } = require('../js/engine/llm.js');

function anthropic(env) {
  const model = env.AI_MODEL || 'claude-opus-5-6', key = env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN; let client = null, sdk = null;
  return {
    async ready() { return { ready: !!key, provider: key ? 'Claude（' + model + '）' : '', reason: key ? '' : '伺服器還沒有設定 ANTHROPIC_API_KEY' }; },
    async complete({ system, prompt, signal }) {
      if (!key) throw fail('ai_unavailable'); if (!client) { sdk = require('@anthropic-ai/sdk'); client = new (sdk.default || sdk)({ timeout: 180000 }); }
      const E = sdk.default || sdk; let r;
      try {
        /* 安全分類拒絕時，由 API 端改用備援模型回答；effort 用 low 縮短每輪等待，可用 AI_EFFORT 調整 */
        r = await client.beta.messages.stream({ model, max_tokens: 32000, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], messages: [{ role: 'user', content: prompt }], output_config: { effort: env.AI_EFFORT || 'low' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal }).finalMessage();
      } catch (e) {
        if (e instanceof E.APIUserAbortError) throw fail('cancelled'); if (e instanceof E.RateLimitError) throw fail('rate_limited'); if (e instanceof E.AuthenticationError) { console.error('[ai] 金鑰無效'); throw fail('ai_unavailable'); }
        console.error('[ai]', e.status || '', e.message); throw fail('upstream');
      }
      if (r.stop_reason === 'refusal') throw fail('refused'); if (r.stop_reason !== 'end_turn') throw fail('bad_output');
      console.log(`[ai] in=${r.usage.input_tokens} cached=${r.usage.cache_read_input_tokens || 0} out=${r.usage.output_tokens}`);
      return r.content.filter(b => b.type === 'text').map(b => b.text).join('');
    }
  };
}
function openaiCompatible(env) {
  const base = String(env.AI_BASE_URL || '').replace(/\/$/, ''), model = env.AI_MODEL, ok = !!(base && model);
  return {
    async ready() { return { ready: ok, provider: ok ? model : '', reason: ok ? '' : '伺服器還沒有設定 AI_BASE_URL 與 AI_MODEL' }; },
    async complete({ system, prompt, signal }) {
      if (!ok) throw fail('ai_unavailable'); let r;
      const cut = AbortSignal.timeout(180000);
      try { r = await fetch(base + '/chat/completions', { method: 'POST', signal: signal ? AbortSignal.any([signal, cut]) : cut, headers: { 'Content-Type': 'application/json', ...(env.AI_API_KEY ? { Authorization: 'Bearer ' + env.AI_API_KEY } : {}) }, body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], response_format: { type: 'json_object' } }) }); }
      catch (e) { throw fail(signal && signal.aborted ? 'cancelled' : 'upstream'); }
      if (r.status === 429) throw fail('rate_limited'); if (r.status === 401 || r.status === 403) throw fail('ai_unavailable'); if (!r.ok) { console.error('[ai]', r.status); throw fail('upstream'); }
      const c = ((await r.json()).choices || [])[0]; if (!c || c.finish_reason === 'length') throw fail('bad_output'); if (c.finish_reason === 'content_filter' || (c.message && c.message.refusal)) throw fail('refused'); return c.message.content || '';
    }
  };
}
module.exports = env => (env.AI_PROVIDER || 'anthropic') === 'openai-compatible' ? openaiCompatible(env) : anthropic(env);
