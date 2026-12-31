/* =====================================================================
 * 個人簡介：給別人看的資料。和 Persona（給 AI 用）分開儲存，互不覆蓋。
 *   profile 編輯自己的簡介；user 查看個人檔案（自己的預覽，或別人的公開簡介）。
 * 別人的資料一律來自後端過濾後的 publicProfile，畫面不自行決定能不能看。
 * ===================================================================== */
window.MEEROR_PROFILE = function (C) {
  const { API, S, V, VIEWS, SHEETS, A, F, I, CH, $, esc, ic, av, subTop, toast, failToast, render, renderSheet, go, openChat } = C, R = window.MeerorEngine.social, L = R.LIMIT;
  const HUES = [220, 190, 160, 40, 20, 340, 300, 265], words = t => [...new Set(String(t || '').split(/[、,，;；\n]/).map(x => x.trim()).filter(Boolean))];
  /* 頭像：插畫或自己上傳的照片。照片只接受後端檢查過的 data: 圖片 */
  const face = (a, name, size) => a && a.kind === 'photo' ? `<div class="av" style="width:${size}px;height:${size}px"><img src="${esc(a.photo)}" alt="${esc(name || '')}的頭像"></div>` : av(name || '', (a || {}).hue, size);
  const chips = l => `<div class="ptags">${l.map(t => `<span>#${esc(t)}</span>`).join('')}</div>`;
  const basicsOf = p => p.basics.length ? `<dl class="pfields">${p.basics.map(b => `<div><dt>${esc(b.label)}</dt><dd>${esc(b.value)}${b.unit ? ' ' + esc(b.unit) : ''}</dd></div>`).join('')}</dl>` : '';
  /* 簡介的主要內容，配對卡片、聊天對象與候選名單共用 */
  const body = (p, { bio = true, interests = true, recent = true } = {}) => `${bio ? `<p class="pbio">${esc(p.bio || '還沒有填寫簡介')}</p>` : ''}${recent ? now(p) : ''}${basicsOf(p)}${interests && p.interests.length ? `<h3>興趣</h3>${chips(p.interests)}` : ''}${p.tags.length ? `<h3>個人標籤</h3>${chips(p.tags)}` : ''}${p.extras.map(x => `<h3>${esc(x.label)}</h3><p>${esc(x.value)}</p>`).join('')}`;
  /* 眼睛看向右邊的微笑表情 */
  const LOOK = '<svg class="look" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#ffd35c"/><ellipse cx="9.6" cy="9.6" rx="2.6" ry="3" fill="#fff"/><ellipse cx="16.4" cy="9.6" rx="2.6" ry="3" fill="#fff"/><circle cx="10.9" cy="9.8" r="1.35" fill="#33260a"/><circle cx="17.7" cy="9.8" r="1.35" fill="#33260a"/><path d="M8.6 15.2c1.3 1.7 2.9 2.4 4.6 2.3 1.6-.1 3-.8 4-2.2" fill="none" stroke="#33260a" stroke-width="1.6" stroke-linecap="round"/></svg>';
  /* 最近與破冰話題：沒填的不顯示 */
  const now = p => `${p.recent ? `<h3 class="pnow">${LOOK}最近</h3><p>${esc(p.recent)}</p>` : ''}${(p.topics || []).length ? `<h3 class="pnow">破冰話題<small>我喜歡聊什麼</small></h3><ul class="ptop">${p.topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
  const full = p => `<div class="pface">${face(p.avatar, p.nickname, 104)}<h2>${esc(p.nickname)}</h2>${p.online ? '<span class="small mute">在線上</span>' : ''}</div><div class="card pview">${body(p)}</div>`;
  const refresh = async () => { S.profile = await API.profile.get(); return S.profile; };
  /* 目前生效的簡介：自己寫的優先，沒寫才是系統草稿 */
  const mine = () => R.effectiveProfile(S.profile, S.persona);

  /* ---------- 查看個人檔案 ---------- */
  VIEWS.user = () => { const u = V.up || {}, p = u.p; return `<div class="psoc">${subTop(u.me ? '別人看到的你' : '個人簡介', 'data-a="upBack"')}<div class="pad">${!p ? '<p class="empty">載入中…</p>' : `${u.me ? `<p class="note">${p.bio_draft ? '你還沒寫簡介，別人目前看到的是系統草稿。' : '只會顯示你在個人簡介打開的項目。'}</p>` : ''}${full(p)}${u.me ? `<button class="btn block" style="margin-top:16px" data-a="pfOpen">${ic('edit')}編輯個人簡介</button>` : '<p class="note" style="margin-top:12px">這是對方自己決定公開的內容。</p>'}`}</div></div>`; };
  async function openUser(id, back) {
    const me = id === 'me'; V.up = { me, id, back }; try { const p = await (me ? API.profile.preview() : API.profile.of(id)); V.up = { me, id, back, p }; go('user'); } catch (e) { V.up = null; failToast(e); }
  }
  A.userOpen = id => { const r = V.route, chat = V.chat && V.chat.meta.id; V.sheet = null; renderSheet(); return openUser(id, chat ? () => openChat(chat) : () => go(r === 'user' ? 'persona' : r)); };
  A.upBack = () => { const b = V.up && V.up.back; return b ? b() : go('persona'); };

  /* ---------- 編輯自己的簡介 ---------- */
  const copy = o => JSON.parse(JSON.stringify(o));
  /* 第一次編輯時，先帶入草稿已經公開的項目，存檔後才不會突然少掉 */
  const start = () => { const p = copy(S.profile); if (!p.own) { p.basics = copy(p.draft.basics); p.interests = p.draft.interests.slice(); } delete p.draft; return { ...p, recent: p.recent || '', topics: (p.topics || []).join('\n'), interests: p.interests.join('、'), tags: p.tags.join('、') }; };
  const out = f => ({ ...f, topics: f.topics.split('\n'), interests: words(f.interests), tags: words(f.tags) });
  const dirty = () => V.route === 'profile' && V.pf && JSON.stringify(V.pf.d) !== V.pf.was;
  A.pfOpen = async () => { V.sheet = null; try { await refresh(); } catch (e) { return failToast(e); } const d = start(); V.pf = { d, was: JSON.stringify(d), back: V.route === 'profile' ? 'persona' : V.route }; go('profile'); };
  const shows = on => on ? '公開：配對推薦、候選名單和聊天對象看得到' : '不顯示：只有你看得到';
  VIEWS.profile = () => {
    const d = V.pf.d, dr = S.profile.draft.bio, dt = R.topicsOf(words(d.interests));
    return `<div class="psoc">${subTop('編輯個人簡介', 'data-a="pfBack"', `<button class="btn sm ghost" data-a="pfPreview">${ic('eye')}預覽</button>`)}<form class="pad stack" data-s="profile" novalidate>
      <p class="note">這裡是給別人看的，和 Persona 分開。改這裡不會動到 Persona，也不影響配對條件。每項是否公開，之後可以在「設定 › 個人簡介」變更。</p>
      <div class="card"><div class="row">${face(d.avatar, d.nickname, 76)}<div class="grow"><b>頭像</b><p class="use">${shows(true)}</p><div class="row" style="margin-top:8px"><label class="btn sm ghost pfup">${ic('photo')}上傳照片<input type="file" accept="image/*" data-c="pfPhoto"></label>${d.avatar.kind === 'photo' ? '<button type="button" class="btn sm line" data-a="pfHue" data-v="220">改用插畫</button>' : ''}</div></div></div>
        ${d.avatar.kind === 'photo' ? '' : `<div class="hues" role="radiogroup" aria-label="插畫顏色">${HUES.map((h, i) => `<button type="button" role="radio" aria-checked="${d.avatar.hue === h}" aria-label="插畫 ${i + 1}" class="${d.avatar.hue === h ? 'on' : ''}" data-a="pfHue" data-v="${h}">${av('', h, 44)}</button>`).join('')}</div>`}</div>
      <div><label class="f" for="pf-name">暱稱</label><input class="inp" id="pf-name" maxlength="${L.nickname}" value="${esc(d.nickname)}" data-i="pf" data-v="nickname" aria-describedby="pf-name-u pf-err"><p class="use" id="pf-name-u">${shows(true)}</p><p class="ferr" id="pf-err" role="alert"></p></div>
      <div class="card pwrite"><b>請 AI 一起寫</b><p class="use">一次整理簡介、最近和破冰話題。只用這一頁會公開的內容，以及你設為公開的 Persona 資料，不會用到聊天和 AI 記憶。你看過、帶入並儲存後才會公開。</p><button type="button" class="btn sm ghost" data-a="pfWrite" ${V.pf.busy ? 'disabled' : ''}>${ic('twin')}${V.pf.busy ? '撰寫中…' : '生成草稿'}</button></div>
      <div><label class="f" for="pf-bio">簡介</label><textarea class="inp" id="pf-bio" maxlength="${L.bio}" placeholder="用自己的話介紹自己" data-i="pf" data-v="bio" aria-describedby="pf-bio-u">${esc(d.bio)}</textarea><p class="use" id="pf-bio-u">${shows(true)}</p>
        ${dr && !d.bio ? `<div class="pdraft" id="pd-bio"><b>系統草稿</b><p>${esc(dr)}</p><p class="use">依你設為公開的 Persona 資料，用固定句型整理。</p><button type="button" class="btn sm ghost" data-a="pfDraft">帶入草稿來改寫</button></div>` : ''}
</div>
      <div><label class="f pfl" for="pf-recent">${LOOK}最近</label><textarea class="inp pshort" id="pf-recent" maxlength="${L.recent}" placeholder="最近在忙什麼、迷上什麼" data-i="pf" data-v="recent" aria-describedby="pf-recent-u">${esc(d.recent)}</textarea><p class="use" id="pf-recent-u">公開：用在配對推薦和你的個人簡介。留空就不顯示，也不會自動代寫。</p></div>
      <div><label class="f" for="pf-topics">破冰話題（我喜歡聊什麼）</label><textarea class="inp pshort" id="pf-topics" placeholder="一行一個，最多 ${L.topics} 個，每個 ${L.topic} 字以內" data-i="pf" data-v="topics" aria-describedby="pf-topics-u">${esc(d.topics)}</textarea><p class="use" id="pf-topics-u">公開：用在配對推薦和你的個人簡介，配對成功後對方可以點來開場。</p>
        ${dt.length && !d.topics ? `<div class="pdraft" id="pd-topics"><b>系統草稿</b><p>${dt.map(esc).join('<br>')}</p><p class="use">依你公開的興趣，用固定句型整理。</p><button type="button" class="btn sm ghost" data-a="pfDraft" data-v="topics">帶入草稿來改寫</button></div>` : ''}
        <div class="row between" style="margin-top:12px"><span><b>沒寫時顯示草稿</b><br><span class="use">適用簡介和破冰話題。關閉後，沒寫的話題不顯示，簡介顯示「還沒有填寫簡介」</span></span><button type="button" class="sw ${d.autoBio !== false ? 'on' : ''}" role="switch" aria-checked="${d.autoBio !== false}" aria-label="沒寫時顯示草稿" data-a="pfAuto"></button></div></div>
      <h2 class="pfh">基本資料</h2>
      ${R.PROFILE_BASICS.map(b => { const x = d.basics[b.id] || { value: '', show: false }; return `<div class="pfb"><label class="f" for="pf-${b.id}">${b.label}${b.unit ? `（${b.unit}）` : ''}</label><div class="row">${b.options ? `<select class="inp grow" id="pf-${b.id}" data-c="pfBasic" data-v="${b.id}" aria-describedby="pf-${b.id}-u"><option value="">未填寫</option>${b.options.map(o => `<option ${o === x.value ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input class="inp grow" id="pf-${b.id}" maxlength="${b.max || 3}" ${b.whole ? 'inputmode="numeric"' : ''} value="${esc(x.value)}" data-i="pfBasic" data-v="${b.id}" aria-describedby="pf-${b.id}-u">`}<button type="button" class="sw ${x.show ? 'on' : ''}" role="switch" aria-checked="${!!x.show}" aria-label="公開${b.label}" data-a="pfShow" data-v="${b.id}"></button></div><p class="use" id="pf-${b.id}-u">${x.value ? shows(x.show) : '還沒填寫，不會顯示'}</p></div>`; }).join('')}
      <h2 class="pfh">興趣與標籤</h2>
      <div><label class="f" for="pf-int">興趣（用頓號分開，最多 ${L.interests} 個）</label><input class="inp" id="pf-int" value="${esc(d.interests)}" data-i="pf" data-v="interests"><p class="use">${shows(true)}</p></div>
      <div><label class="f" for="pf-tag">個人標籤（最多 ${L.tags} 個）</label><input class="inp" id="pf-tag" value="${esc(d.tags)}" placeholder="例如：慢熟、愛拍照" data-i="pf" data-v="tags"><p class="use">${shows(true)}</p></div>
      <h2 class="pfh">其他想展示的</h2>
      ${d.extras.map((x, i) => `<div class="card pfx"><div class="row"><input class="inp grow" maxlength="${L.extraLabel}" value="${esc(x.label)}" placeholder="標題，例如：最喜歡的書" aria-label="第 ${i + 1} 項標題" data-i="pfExtra" data-v="${i}|label"><button type="button" class="ibtn" data-a="pfExtraDel" data-v="${i}" aria-label="移除第 ${i + 1} 項">${ic('close')}</button></div><input class="inp" style="margin-top:8px" maxlength="${L.extraValue}" value="${esc(x.value)}" placeholder="內容" aria-label="第 ${i + 1} 項內容" data-i="pfExtra" data-v="${i}|value"></div>`).join('')}
      ${d.extras.length ? `<p class="use">${shows(true)}</p>` : ''}${d.extras.length < L.extras ? `<button type="button" class="btn line block" data-a="pfExtraAdd">${ic('plus')}新增一項</button>` : ''}
      <div class="isave"><span class="grow"><b id="pf-st" role="status">${dirty() ? '有未儲存的修改' : S.profile.own ? '已儲存' : '還沒儲存過'}</b></span><button class="btn" type="submit">儲存</button></div></form></div>`;
  };
  const st = () => { const e = $('#pf-st'); if (e) e.textContent = dirty() ? '有未儲存的修改' : S.profile.own ? '已儲存' : '還沒儲存過'; };
  I.pf = el => { V.pf.d[el.dataset.v] = el.value; const box = $('#pd-' + el.dataset.v); if (box) box.hidden = !!el.value; st(); };
  /* 填了值才決定要不要公開：第一次填寫時預設不顯示，由使用者打開 */
  const basic = (k, v) => { const x = V.pf.d.basics[k] = Object.assign({ value: '', show: false }, V.pf.d.basics[k]); x.value = v; const u = $(`#pf-${k}-u`); if (u) u.textContent = v ? shows(x.show) : '還沒填寫，不會顯示'; st(); };
  I.pfBasic = el => basic(el.dataset.v, el.value); CH.pfBasic = el => basic(el.dataset.v, el.value);
  I.pfExtra = el => { const [i, k] = el.dataset.v.split('|'); V.pf.d.extras[+i][k] = el.value; st(); };
  A.pfShow = k => { const x = V.pf.d.basics[k]; if (!x || !x.value) return toast('先填寫內容，才能公開'); x.show = !x.show; render(); };
  A.pfAuto = () => { V.pf.d.autoBio = V.pf.d.autoBio === false; render(); };
  const put = (k, v) => { V.pf.d[k] = k === 'topics' ? v.join('\n') : v; };
  A.pfDraft = k => { k = k === 'topics' ? k : 'bio'; put(k, k === 'bio' ? S.profile.draft.bio : R.topicsOf(words(V.pf.d.interests))); render(); const t = $('#pf-' + k); if (t) t.focus(); };
  /* AI 一起寫：先看結果，選了才帶入；帶入後仍要按儲存 */
  A.pfWrite = async () => {
    const pf = V.pf, d = clean(); if (!d || pf.busy) return; pf.busy = true; render();
    try { const w = await API.profile.write(d); if (V.route === 'profile' && V.pf === pf) V.sheet = { k: 'pfWrite', w, used: {} }; } catch (e) { failToast(e); }
    pf.busy = false; if (V.route === 'profile' && V.pf === pf) { render(); renderSheet(); }
  };
  const PARTS = [['bio', '簡介'], ['recent', '最近'], ['topics', '破冰話題']];
  SHEETS.pfWrite = s => `<h3>${s.w.ai ? 'AI 寫的草稿' : '系統草稿'}</h3><p class="note">${s.w.ai ? '內容可能不準確，請先看過。' : '目前沒有接上 AI，先用固定句型整理。'}帶入會取代原本的文字，按「儲存」後才會公開。</p>${PARTS.map(([k, t]) => { const v = s.w[k]; return `<div class="pwr"><div class="row between"><b>${t}</b>${v.length ? `<button class="btn sm ghost" data-a="pfUse" data-v="${k}" ${s.used[k] ? 'disabled' : ''}>${s.used[k] ? '已帶入' : '帶入'}</button>` : ''}</div>${v.length ? `<p>${k === 'topics' ? v.map(esc).join('<br>') : esc(v)}</p>` : `<p class="use">${k === 'recent' ? '你還沒寫近況，AI 不會替你編。先寫幾個字，再請它整理。' : '沒有可以用的公開內容。'}</p>`}</div>`; }).join('')}
    <div class="stack" style="margin-top:16px"><button class="btn block" data-a="pfUse" data-v="all">全部帶入</button><button class="btn line block" data-a="closeSheet">關閉</button></div>`;
  A.pfUse = k => { const s = V.sheet; PARTS.forEach(([p]) => { if ((k === 'all' || k === p) && s.w[p].length) { put(p, s.w[p]); s.used[p] = true; } }); if (k === 'all') { V.sheet = null; toast('已帶入，記得儲存'); } render(); renderSheet(); };
  A.pfHue = h => { V.pf.d.avatar = { kind: 'art', hue: +h }; render(); };
  A.pfExtraAdd = () => { V.pf.d.extras.push({ label: '', value: '' }); render(); const l = document.querySelectorAll('.pfx input'); if (l.length) l[l.length - 2].focus(); };
  A.pfExtraDel = i => { V.pf.d.extras.splice(+i, 1); render(); };
  /* 頭像裁成正方形並縮到 256px，重新編碼時會去掉拍攝地點等資訊 */
  CH.pfPhoto = async el => {
    const file = el.files[0]; if (!file) return; const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode(); const n = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); let photo = '';
      for (const [size, q] of [[256, .82], [224, .7], [160, .6], [128, .5]]) { c.width = c.height = size; c.getContext('2d').drawImage(im, (im.naturalWidth - n) / 2, (im.naturalHeight - n) / 2, n, n, 0, 0, size, size); photo = c.toDataURL('image/jpeg', q); if (photo.length <= L.avatar) break; }
      V.pf.d.avatar = { kind: 'photo', photo }; render();
    } catch (e) { toast('這張圖片無法使用，請換一張'); } finally { URL.revokeObjectURL(url); }
  };
  const clean = () => { try { return R.cleanProfile(out(V.pf.d)); } catch (e) { const box = $('#pf-err'), i = $('#pf-name'); if (/暱稱/.test(e.message)) { box.textContent = e.message; i.focus(); } else toast(e.message); } };
  A.pfPreview = () => { const d = clean(); if (!d) return; V.sheet = { k: 'pfPreview', p: R.publicProfile('me', d, S.persona) }; renderSheet(); };
  SHEETS.pfPreview = s => `<h3>別人會看到的樣子</h3><p class="note">${s.p.bio_draft ? '簡介還沒寫，這裡先顯示系統草稿。' : ''}儲存後才會生效。</p>${full(s.p)}<button class="btn block" style="margin-top:16px" data-a="closeSheet">繼續編輯</button>`;
  async function save() {
    const d = clean(); if (!d) return false; const was = JSON.stringify(V.pf.d) !== V.pf.was || !S.profile.own;
    try { S.profile = await API.profile.save(d); } catch (e) { failToast(e); return false; }
    const back = V.pf.back, n = start(); V.pf = { d: n, was: JSON.stringify(n), back }; toast('個人簡介已儲存'); if (was && typeof C.scanBody === 'function') C.scanBody(); return true;
  }
  F.profile = async () => { if (await save()) { V.pside = 'profile'; V.ptab = 'overview'; go('persona'); } };
  A.pfBack = () => go(V.pf.back === 'user' ? 'persona' : V.pf.back);
  /* 有未儲存的修改時先攔下 */
  const hold = next => { if (!dirty()) return false; V.sheet = { k: 'pfLeave', next }; renderSheet(); return true; };
  SHEETS.pfLeave = () => `<h3>還沒儲存個人簡介</h3><p class="small">離開後，這次的修改會消失。</p><div class="stack" style="margin-top:14px"><button class="btn block" data-a="pfLeave" data-v="save">儲存並離開</button><button class="btn danger block" data-a="pfLeave" data-v="drop">不儲存，直接離開</button><button class="btn line block" data-a="closeSheet">繼續編輯</button></div>`;
  A.pfLeave = async v => { const next = V.sheet.next; V.sheet = null; renderSheet(); if (v === 'save') { if (!await save()) return; } else V.pf.was = JSON.stringify(V.pf.d); next(); };
  addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

  return { face, now, body, full, chips, mine, refresh, hold };
};
