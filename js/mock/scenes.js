/* =====================================================================
 * 模擬場景素材：把 mock://scene/xxx 轉成原型內建的向量背景圖。
 * 正式版的 asset_uri 會是 CDN 網址，這個檔案可整個刪除。
 * ===================================================================== */
window.MOCK_SCENES = (function () {
  function stars(n, seed, h) {
    let s = seed, out = '';
    const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < n; i++) {
      out += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(r() * 2.2 + .4).toFixed(1)}" fill="#fff" opacity="${(r() * .7 + .3).toFixed(2)}"/>`;
    }
    return out;
  }
  function pair(x, y, c) {
    return `<g fill="${c}"><circle cx="${x}" cy="${y - 150}" r="22"/><path d="M${x - 30} ${y} q0-118 30-118 q30 0 30 118z"/>
      <circle cx="${x + 78}" cy="${y - 140}" r="20"/><path d="M${x + 50} ${y} q0-108 28-108 q28 0 28 108z"/></g>`;
  }
  const wrap = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
  const lg = (id, a, b, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rg = (id, a, b) => `<radialGradient id="${id}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`;

  const art = {
    space: () => wrap(lg('k', '#0b1440', '#8a63b8') + rg('g', '#f3a6b4', '#a678d8') + rg('m', '#b9c8ff', '#6f86ff'),
      `<rect width="1600" height="900" fill="url(#k)"/><g transform="rotate(-38 980 260)"><ellipse cx="980" cy="260" rx="620" ry="90" fill="url(#m)" opacity=".4"/><ellipse cx="1040" cy="250" rx="380" ry="34" fill="url(#m)" opacity=".5"/></g>${stars(420, 7, 640)}
       <ellipse cx="800" cy="640" rx="620" ry="170" fill="url(#g)" opacity=".75"/><circle cx="800" cy="612" r="9" fill="#ffe9d6"/>
       <path d="M0 640 L220 560 380 610 560 540 760 632 900 610 1080 550 1260 615 1420 560 1600 620 V900 H0z" fill="#4a3f86" opacity=".8"/><path d="M0 710 Q400 650 800 690 T1600 680 V900 H0z" fill="#231f55"/><path d="M0 780 Q500 730 1000 770 T1600 760 V900 H0z" fill="#0b0e2b"/>
       <g fill="#0a0b22"><circle cx="655" cy="420" r="33"/><path d="M612 640c-6-70-8-176 43-180 51 4 49 110 43 180l-8 150h-30l-5-120-5 120h-30z"/><circle cx="945" cy="408" r="33"/><path d="M902 632c-6-70-8-180 43-184 51 4 49 114 43 184l-8 158h-30l-5-126-5 126h-30z"/></g>`),
    nebula: () => wrap(lg('k', '#05030f', '#1c0f3d') + rg('a', '#2878F0', '#2878F0') + rg('b', '#c03bd8', '#c03bd8'),
      `<rect width="1600" height="900" fill="url(#k)"/><ellipse cx="500" cy="380" rx="520" ry="300" fill="url(#a)" opacity=".5"/><ellipse cx="1150" cy="520" rx="480" ry="280" fill="url(#b)" opacity=".4"/>${stars(260, 13, 900)}
       <g fill="#2a2238"><circle cx="1250" cy="200" r="46"/><circle cx="300" cy="700" r="70"/><circle cx="980" cy="760" r="30"/></g><g fill="#41365a"><circle cx="1240" cy="190" r="32"/><circle cx="290" cy="690" r="50"/></g>`),
    fogcity: () => wrap(lg('k', '#1b2230', '#4a5568') + lg('f', '#cfd6e0', '#cfd6e0'),
      `<rect width="1600" height="900" fill="url(#k)"/><circle cx="1220" cy="190" r="70" fill="#e8ecf2" opacity=".55"/>
       <g fill="#2b3342"><rect x="80" y="380" width="180" height="520"/><rect x="290" y="300" width="140" height="600"/><rect x="1100" y="340" width="200" height="560"/><rect x="1330" y="420" width="190" height="480"/></g>
       <g fill="#1a202b"><rect x="640" y="160" width="120" height="740"/><path d="M640 160 L700 70 L760 160z"/><circle cx="700" cy="260" r="40" fill="#d9c98a" opacity=".7"/></g>
       <g fill="#f6d77a" opacity=".7"><rect x="120" y="450" width="24" height="34"/><rect x="190" y="520" width="24" height="34"/><rect x="330" y="400" width="24" height="34"/><rect x="1150" y="420" width="24" height="34"/><rect x="1380" y="500" width="24" height="34"/></g>
       <rect y="520" width="1600" height="380" fill="url(#f)" opacity=".35"/><rect y="700" width="1600" height="200" fill="#d5dbe3" opacity=".35"/>`),
    forest: () => wrap(lg('k', '#f5b26b', '#7a4b8c') + rg('s', '#ffe3a1', '#ffe3a1'),
      `<rect width="1600" height="900" fill="url(#k)"/><circle cx="800" cy="520" r="160" fill="url(#s)" opacity=".9"/>
       <path d="M0 620 Q300 520 600 600 T1200 580 T1600 600 V900 H0z" fill="#5b3a63"/>
       ${[80, 260, 420, 1120, 1300, 1480].map((x, i) => `<path d="M${x} ${900} L${x} ${560 - i % 2 * 60} M${x - 90} 700 L${x} ${430 - i % 2 * 60} L${x + 90} 700z" fill="#2c1d38" stroke="#2c1d38" stroke-width="18"/>`).join('')}
       <path d="M0 780 Q800 720 1600 780 V900 H0z" fill="#1f1428"/>${pair(740, 820, '#150d1c')}`),
    sea: () => wrap(lg('k', '#ffd2c2', '#8fb7ff') + lg('w', '#4f86e8', '#1c3f8f'),
      `<rect width="1600" height="560" fill="url(#k)"/><circle cx="1100" cy="520" r="110" fill="#fff4d6" opacity=".9"/>
       <rect y="540" width="1600" height="360" fill="url(#w)"/>
       ${[600, 650, 700, 760].map((y, i) => `<path d="M0 ${y} Q400 ${y - 14} 800 ${y} T1600 ${y}" stroke="#bcd5ff" stroke-width="${4 - i * .6}" fill="none" opacity=".6"/>`).join('')}
       <path d="M0 800 Q500 760 900 820 T1600 790 V900 H0z" fill="#f1d9b8"/>${pair(560, 860, '#3a2b3e')}`),
    temple: () => wrap(lg('k', '#0e1433', '#3b2a5c'),
      `<rect width="1600" height="900" fill="url(#k)"/>${stars(120, 21, 420)}<circle cx="300" cy="170" r="60" fill="#e9e3ff" opacity=".8"/>
       <g fill="#1d1836"><path d="M450 330 L800 170 L1150 330z"/><rect x="480" y="330" width="640" height="40"/>
       ${[520, 640, 760, 880, 1000].map(x => `<rect x="${x}" y="370" width="60" height="380"/>`).join('')}<rect x="420" y="750" width="760" height="40"/><rect x="380" y="790" width="840" height="110"/></g>
       <rect x="770" y="420" width="60" height="330" fill="#8B5CF6" opacity=".35"/><circle cx="800" cy="260" r="26" fill="#8B5CF6" opacity=".7"/>`),
    room: () => wrap(lg('k', '#3a2418', '#1a120d') + rg('l', '#ffcf86', '#ffcf86'),
      `<rect width="1600" height="900" fill="url(#k)"/><circle cx="800" cy="300" r="420" fill="url(#l)" opacity=".45"/>
       <rect x="1050" y="140" width="360" height="300" rx="8" fill="#0f1a33"/><g fill="#fff">${[[1090, 180], [1180, 220], [1300, 170], [1370, 260], [1120, 380], [1280, 340], [1340, 400]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g><path d="M1230 140 V440 M1050 290 H1410" stroke="#3a2418" stroke-width="14"/>
       <path d="M780 0 V140" stroke="#5a4030" stroke-width="6"/><path d="M730 140 h100 l-20 60 h-60z" fill="#e7b66b"/>
       <rect x="380" y="560" width="840" height="40" rx="10" fill="#5c3b26"/><rect x="420" y="600" width="30" height="300" fill="#4a2f1e"/><rect x="1150" y="600" width="30" height="300" fill="#4a2f1e"/>
       <rect x="200" y="300" width="200" height="420" fill="#2a1a12"/>${[0, 1, 2, 3].map(i => `<rect x="215" y="${320 + i * 100}" width="170" height="10" fill="#5a3b26"/>`).join('')}`)
  };
  const cache = {};
  return {
    /* 把 mock://scene/xxx 轉成可直接放進 <img src> 的 data URI */
    toUrl(uri) {
      const k = String(uri).replace('mock://scene/', '');
      if (!art[k]) return '';
      if (!cache[k]) cache[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art[k]());
      return cache[k];
    }
  };
})();
