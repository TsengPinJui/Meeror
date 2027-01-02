/* =====================================================================
 * 個人卡片：配對頁和「我的」的卡片編輯共用，兩邊看到的順序與樣式才會一致。
 *   view(p, o)：p 是後端過濾後的 publicProfile。
 *     p.photos 每項和 avatar 同格式，第 0 項是主照片；p.ideal 只有本人設為公開的條件。
 *   p.recs 是推薦的劇本編號，接在喜歡的主題和標籤下面（PROFILE.recs）。
 *   o：mark 主照片右下角的條件標示、cond 展開後的條件明細（接在照片 1 下方）、over 疊在主照片上、foot 放最後、common 共同興趣、genres 我公開的主題和標籤、fit 我符合對方哪些公開條件、
 *     badge 主照片左上角、wrap(key, html) 包住每一段（沒內容時 html 是空字串）、id／cls／label。
 * 順序：照片 1（右下角是條件）、最近、基本資訊、興趣、喜歡的主題和標籤、個人簡介、破冰話題、標籤與其他、照片 2 以後、理想型
 * ===================================================================== */
window.MEEROR_CARD = function (C) {
  const { esc, ic, cicon, portrait, traitIcon, PROFILE } = C;
  const photosOf = p => p.photos && p.photos.length ? p.photos : [p.avatar || { kind: 'art', hue: 220 }];
  /* 一張照片。插畫是示範人物用的：v 是換角度，t 是以興趣為主題的示意圖 */
  const shot = (a, name, i) => {
    if (a.kind === 'photo') return `<img src="${esc(a.photo)}" alt="${esc(name)}的照片${i ? ` ${i + 1}` : ''}" ${i ? 'loading="lazy"' : ''}>`;
    if (a.t) return `<div class="ptheme" style="--h:${+a.hue || 0}" role="img" aria-label="示意圖：${esc(a.t)}">${ic(traitIcon(a.t))}<span>${esc(a.t)}</span></div>`;
    return a.v ? `<div class="pturn">${portrait({ name, hue: a.hue })}</div>` : portrait({ name, hue: a.hue });
  };
  const { shownBasics } = window.MeerorEngine.social;
  const basics = p => p.basics.length ? `<h3>基本資訊</h3><dl class="pfields">${shownBasics(p.basics).map(b => `<div><dt>${esc(b.label)}</dt><dd>${esc(b.value)}${b.unit ? ' ' + esc(b.unit) : ''}</dd></div>`).join('')}</dl>` : '';
  const interests = (p, common) => p.interests.length ? `<h3>興趣</h3><div class="chips">${p.interests.slice().sort((a, b) => common.includes(b) - common.includes(a)).map(x => `<span class="chip ${common.includes(x) ? 'same' : ''}">${ic(traitIcon(x))}${esc(x)}${common.includes(x) ? '<small>共同</small>' : ''}</span>`).join('')}</div>` : '';
  const genres = (p, mine, own) => ((p.genres || []).length ? `<h3>喜歡的主題和標籤</h3><div class="chips">${p.genres.slice().sort((a, b) => mine.includes(b) - mine.includes(a)).map(x => `<span class="chip ${mine.includes(x) ? 'same' : ''}">${esc(x)}${mine.includes(x) ? '<small>共同</small>' : ''}</span>`).join('')}</div>` : '') + PROFILE.recs(p, own);
  /* 對方公開的理想型。fit 有值時標出我符不符合；不寫總數，也不提有沒有未公開的條件 */
  const ideal = (p, fit) => {
    const l = p.ideal || []; if (!l.length) return '';
    const set = (t, k) => { const a = l.filter(x => (x.level === 'must') === k); return a.length ? `<h4>${t}</h4><ul class="cgrid">${a.map(x => `<li class="${(fit || {})[x.id] || ''}">${fit && fit[x.id] ? cicon(fit[x.id]) : ''}<span>${esc(x.label)}${x.value ? `<small>${esc(x.value)}</small>` : ''}</span></li>`).join('')}</ul>` : ''; };
    return `<h3>理想型</h3>${fit ? '<p class="note">圖示是你符不符合，只用你公開的資料比對。</p>' : ''}<div class="pideal">${set('必要條件', true)}${set('加分條件', false)}</div>`;
  };
  function view(p, o = {}) {
    const ph = photosOf(p), wrap = o.wrap || ((k, h) => h ? `<section class="csec">${h}</section>` : '');
    const parts = {
      cond: o.cond || '', recent: p.recent ? PROFILE.now({ recent: p.recent }) : '', basics: basics(p), interests: interests(p, o.common || []), genres: genres(p, o.genres || [], !!o.wrap),
      bio: `<h3>個人簡介</h3><p class="pbio">${esc(p.bio || '還沒有填寫簡介')}</p>`, topics: (p.topics || []).length ? PROFILE.now({ topics: p.topics }) : '',
      tags: p.tags.length ? `<h3>個人標籤</h3>${PROFILE.chips(p.tags)}` : '', extras: p.extras.map(x => `<h3>${esc(x.label)}</h3><p>${esc(x.value)}</p>`).join(''),
      photos: ph.length > 1 ? `<div class="pmore">${ph.slice(1).map((a, i) => `<div class="pic2">${shot(a, p.nickname, i + 1)}</div>`).join('')}</div>` : '', ideal: ideal(p, o.fit)
    };
    const over = o.over == null ? `<div class="ov"><h2><span class="nm">${esc(p.nickname)}</span>${p.online ? '<i class="on" role="img" aria-label="在線上"></i>' : ''}</h2></div>` : o.over;
    return `<article class="mperson ${o.cls || ''}" ${o.id ? `data-id="${esc(o.id)}"` : ''} aria-label="${esc(o.label || p.nickname)}"><div class="pic" ${o.frame || ''}>${shot(ph[0], p.nickname, 0)}${o.badge || ''}${over}${o.mark || ''}</div>
      <div class="in">${Object.keys(parts).map(k => wrap(k, parts[k])).join('')}${o.foot || ''}</div></article>`;
  }
  return { view, shot, photosOf, ideal };
};
