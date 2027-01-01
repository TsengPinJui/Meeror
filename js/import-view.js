/* =====================================================================
 * 從其他 AI 匯入 Persona 的畫面。註冊時的匯入頁與「匯入 Persona」面板共用同一份。
 * 提示詞、解析與寫入的規則都在 js/engine/import.js；每一項都由本人勾選，按下「加入」才會存。
 * 貼上的文字只放在這個畫面的記憶體裡，不寫進任何儲存；加入之後就清掉。
 * ===================================================================== */
window.MEEROR_IMPORT = function (C) {
  const { API, S, V, A, CH, I, SHEETS, $, esc, ic, render, renderSheet, toast, failToast, copy, go, sleep, calm, H, PRIV, useNote } = C, E = window.MeerorEngine.importer;
  const blank = () => ({ text: '', busy: false, err: '', got: null, res: null });
  /* 目前在用的那一份：面板開著就是面板的，否則是註冊頁的 */
  const cur = () => V.sheet && V.sheet.k === 'import' ? V.sheet.im = V.sheet.im || blank() : V.ob.im = V.ob.im || blank();
  const paint = () => V.sheet && V.sheet.k === 'import' ? renderSheet() : render(), picks = () => (S.interests && S.interests.picks) || [];
  const count = r => E.chosen(r).length, goText = n => n ? `加入勾選的 ${n} 項` : '勾選要加入的項目';

  /* ---------- 三個步驟 ---------- */
  const promptBox = () => `<div class="row between"><b>1. 複製提示詞</b><button class="btn sm ghost" data-a="imCopy">${ic('copy')}複製</button></div>
      <p class="imn">貼給你常用的 AI，${E.AIS} 都可以。</p><pre class="prompt imprompt" tabindex="0" role="region" aria-label="提示詞全文">${esc(E.PROMPT)}</pre>`;
  const pasteBox = (im, id) => `<label for="${id}"><b>2. 貼上 AI 的回答</b></label>
      <textarea class="inp" id="${id}" data-i="imText" ${im.err ? `aria-invalid="true" aria-describedby="${id}-e"` : ''} placeholder="把整段回答貼在這裡">${esc(im.text)}</textarea>${im.err ? `<p class="ferr" id="${id}-e" role="alert">${esc(im.err)}</p>` : ''}
      <p class="imn">原文只用來整理，不會保存。下一步由你勾選要留下哪些。</p>`;
  /* 每一項下面照目前的權限寫出用在哪裡，和其他輸入資料的地方一致 */
  const useLine = x => { const f = x.id !== 'story' && S.persona.fields.find(f => f.id === x.id); return f ? `<small class="use">${ic(PRIV[f.priv].i)}${useNote(x.id, f.priv)}</small>` : `<small class="use">${ic('clap')}只用來推薦劇本，不會顯示給別人</small>`; };
  const row = (b, x, i, on) => `<label class="imi"><input type="checkbox" data-c="imPick" data-v="${b}:${i}" ${on ? 'checked' : ''}><span class="grow"><span class="imv">${x.label ? `<b>${esc(x.label)}</b>` : ''}${esc(x.value)}</span>${x.now != null ? `<small class="imw">會取代目前的「${esc(x.now)}」</small>` : ''}${x.soft ? '<small class="imw">這一項比較私人，想加入再勾選</small>' : ''}${useLine(x)}</span></label>`;
  const TITLE = { facts: '你說過或確認過的', confirmed: '你確認過的推論', unconfirmed: 'AI 推測的' };
  const bucket = (r, b) => !r[b].length ? '' : `<div class="bucket"><div class="row between"><h4>${TITLE[b]}</h4>${b === 'unconfirmed' && r[b].length > 2 ? `<button class="imall" data-a="imAll" aria-pressed="${r.sel[b].every(Boolean)}">${r.sel[b].every(Boolean) ? '全部取消' : '全部勾選'}</button>` : ''}</div>${b === 'unconfirmed' ? '<p class="imn">勾選才會加入，不符合的留空就好。</p>' : ''}${r[b].map((x, i) => row(b, x, i, r.sel[b][i])).join('')}</div>`;
  const notes = r => [r.had && `有 ${r.had} 項 Persona 裡已經有了，沒有再列出。`, r.dropped && `有 ${r.dropped} 項是密碼、聯絡方式或地址這類資料，已經拿掉。`, r.left && `內容比較多，先列出前 ${E.LIMIT.items} 項。`, r.unknown.length && `AI 還不清楚的：${r.unknown.map(esc).join('、')}。之後和 Twin 聊聊，或在「資料與權限」補上。`].filter(Boolean).map(t => `<p class="imn">${t}</p>`).join('');
  const list = r => `<b class="imh" tabindex="-1">3. 確認要加入的項目</b>${E.BUCKETS.map(b => bucket(r, b)).join('')}${notes(r)}<p class="imn">每項資料的權限，之後都可以在「設定 › 隱私權限」變更。</p>`;
  const okBtn = (r, cls) => `<button class="${cls}" data-a="imOk" ${count(r) ? '' : 'disabled'}>${goText(count(r))}</button>`;
  const readBtn = (im, cls) => `<button class="${cls}" data-a="imRead" ${im.busy ? 'disabled' : ''}>${im.busy ? '整理中…' : '整理回答'}</button>`;

  /* 註冊頁 */
  const page = form => { const im = V.ob.im = V.ob.im || blank(), r = im.got; return form({ title: '匯入 <em>Persona</em>', sub: '讓其他 AI 說說它認識的你，再由你決定留下哪些。',
    body: `<div class="obcard">${promptBox()}</div><div class="obcard">${pasteBox(im, 'ob-paste')}</div>${r ? `<div class="obcard imres">${list(r)}</div>` : ''}`, foot: r ? okBtn(r, 'ibig') : readBtn(im, 'ibig') }); };
  /* 面板 */
  SHEETS.import = s => { const im = s.im = s.im || blank(), r = im.got; if (im.res) return result(im.res);
    return `<h3>匯入 Persona</h3><p class="mute small">讓其他 AI 說說它認識的你，再由你決定留下哪些。</p><div class="imsec">${promptBox()}</div><div class="imsec">${pasteBox(im, 'im-paste')}</div>${r ? `<div class="imsec imres">${list(r)}</div><div class="imfoot">${okBtn(r, 'btn block')}</div>` : readBtn(im, 'btn block')}`; };
  /* 加入之後：寫清楚放到哪裡，再給下一步 */
  const result = ({ done, left }) => { const where = x => x.id === 'story' ? '故事喜好' : x.id === 'extra' ? '性格補充' : '', on = !S.twin.paused && !S.twin.revoked;
    return `<h3 class="imh" tabindex="-1">已加入 ${done.length} 項</h3><ul class="imdone">${done.map(x => `<li>${ic('tick')}<span>${x.label ? `<b>${esc(x.label)}</b>` : ''}${esc(x.value)}${where(x) ? `<small>放在「${where(x)}」</small>` : ''}</span></li>`).join('')}</ul>
      ${left.length ? `<p class="imn">「性格補充」或興趣的字數滿了，這 ${left.length} 項還沒放進去：${left.map(x => esc((x.label ? x.label + '：' : '') + x.value)).join('；')}</p>` : ''}
      <p class="imn">${on ? `Twin 馬上就能參考這些資料${done.some(x => (S.persona.fields.find(f => f.id === x.id) || {}).priv === 'private') ? '，設為完全私人的除外' : ''}。` : ''}Persona 的描述要按${S.persona.desc ? '「更新 Persona」' : '「生成 Persona」'}才會跟著改。</p>
      <div class="stack" style="margin-top:14px"><button class="btn block" data-a="imRegen">${ic('twin')}${S.persona.desc ? '更新' : '生成'} Persona</button>${on ? `<button class="btn ghost block" data-a="imTalk">${ic('chat')}和 Twin 聊聊</button>` : ''}<button class="btn line block" data-a="closeSheet">完成</button></div>`; };

  /* ---------- 動作 ---------- */
  A.imCopy = () => copy(E.PROMPT);
  I.imText = el => { const im = cur(); im.text = el.value; if (im.err) { im.err = ''; el.removeAttribute('aria-invalid'); const p = el.parentElement.querySelector('.ferr'); if (p) p.remove(); } };
  const show = q => { const el = [...document.querySelectorAll(q)].pop(); if (!el) return; el.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); };
  A.imRead = async () => {
    const im = cur(); if (im.busy) return; if (!im.text.trim()) { toast('先把 AI 的回答貼上來'); const t = $(V.sheet ? '#im-paste' : '#ob-paste'); if (t) t.focus(); return; }
    Object.assign(im, { busy: true, err: '', got: null }); paint();
    /* 失敗時留著貼上的文字，直接寫原因，不用重貼 */
    try { const r = E.review(await API.persona.importParse(im.text), S.persona, picks()); if (!E.BUCKETS.some(b => r[b].length)) im.err = r.had ? '這些 Persona 裡都已經有了，沒有新的項目。' : r.dropped ? '裡面只有密碼或聯絡方式這類資料，已經拿掉，沒有可以加入的項目。' : '沒有可以加入的項目。'; else im.got = r; }
    catch (e) { console.warn(e.message); im.err = /^API /.test(e.message) ? '沒有整理成功，請再試一次' : e.message; }
    im.busy = false; if (V.sheet ? V.sheet.im !== im : V.route !== 'onboard' || V.ob.im !== im) return; paint(); if (im.got) { await sleep(60); show('.imres .imh'); } else H.play('no');
  };
  const recount = r => { const b = [...document.querySelectorAll('[data-a=imOk]')].pop(), n = count(r); if (b) { b.disabled = !n; b.textContent = goText(n); } };
  CH.imPick = el => { const r = cur().got, [b, i] = el.dataset.v.split(':'); r.sel[b][+i] = el.checked; recount(r); const all = [...document.querySelectorAll('[data-a=imAll]')].pop(), on = r.sel.unconfirmed.every(Boolean); if (all) { all.textContent = on ? '全部取消' : '全部勾選'; all.setAttribute('aria-pressed', on); } };
  A.imAll = () => { const r = cur().got, on = !r.sel.unconfirmed.every(Boolean); r.sel.unconfirmed = r.sel.unconfirmed.map(() => on); paint(); const b = [...document.querySelectorAll('[data-a=imAll]')].pop(); if (b) b.focus({ preventScroll: true }); };
  /* 存進 Persona。故事類型：註冊中先勾在下一頁讓人再看一次，其他時候直接併進故事喜好 */
  async function keep(im) {
    const out = E.apply(S.persona, E.chosen(im.got), picks()), story = out.done.find(x => x.id === 'story'), later = V.route === 'onboard' && !V.ob.solo && !V.sheet;
    S.persona = await API.persona.save(out.persona);
    if (story && later) story.value.split('、').forEach(g => { V.ob.picks[g] = true; }); else if (story) { const d = { ...(S.interests || {}), picks: out.picks }; delete d.skipped; await API.interests.save(d); S.interests = d; await C.markOb({ stories: 'done' }); }
    if (C.HINTS) C.HINTS.did('import'); return out;
  }
  A.imOk = async () => {
    const im = cur(); if (im.busy || !im.got || !count(im.got)) return; im.busy = true; const btn = [...document.querySelectorAll('[data-a=imOk]')].pop(); if (btn) btn.disabled = true;
    let out; try { out = await keep(im); } catch (e) { im.busy = false; if (btn) btn.disabled = false; return failToast(e); }
    im.busy = false; if (!V.sheet) { V.ob.im = null; return C.obImported(out); }
    if (S.onb) await C.markOb({ persona: 'done' }); if (!V.sheet || V.sheet.im !== im) return toast(`已加入 ${out.done.length} 項資料`); Object.assign(im, { text: '', got: null, res: out }); render(); show('#sheet .imh');
  };
  A.imRegen = () => { V.sheet = null; V.ptab = 'overview'; C.saveUi(); go('persona'); $('#view').scrollTop = 0; return A.regen(); };
  A.imTalk = () => { V.sheet = null; renderSheet(); return A.twinChat(); };
  return { page, AIS: E.AIS, reset: () => { V.ob.im = null; } };
};
