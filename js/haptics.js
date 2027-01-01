/* =====================================================================
 * 震動回饋。全 App 只用這裡的節奏，畫面程式只說「發生了什麼」，不自己寫毫秒數。
 * 數字是震動、停頓、震動……的毫秒數。低於 10 毫秒多數手機感覺不到，所以最短 12。
 *
 * 感覺得到的情況：Android 的 Chrome、Edge、Samsung Internet，而且手機不是靜音模式。
 * 感覺不到的情況：iPhone 與 iPad（Safari 沒有這個功能）、Android 的 Firefox、電腦。
 * 所以震動永遠只是加強，畫面上一定要有同樣意思的動效或文字。
 * 瀏覽器要求先點過畫面才能震動；還沒點過就不呼叫，免得主控台一直出現警告。
 * ===================================================================== */
window.MEEROR_HAPTICS = (function () {
  const KEY = 'meeror.haptics', can = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
  const P = {
    tick: 12, tap: 18, pick: 28, ok: [18, 60, 28], no: [36, 50, 36],                              // 一般操作
    pass: 16, like: [18, 50, 34], flower: [14, 45, 14, 45, 40], match: [30, 80, 30, 80, 120],      // 配對
    draw1: [0, 560, 24], draw2: [0, 560, 18, 242, 26], draw3: [0, 560, 18, 242, 18, 242, 30],      // 抽卡：每翻開一張一下，和 js/picks.js 的時間對齊
    ripple: 20, gate: [20, 840, 14, 469, 14, 469, 14], walk: [30, 70, 60], turn: 22, together: [28, 70, 28, 40, 80], apart: [34, 170, 34],   // 故事：點封面、進入鏡子（碰到鏡面、光圈繞第一圈）、走進鏡子（和 js/mirror.js 的時間對齊）、新的一輪、選得一樣、選得不同
    warn: 40, last: [20, 90, 34], end: [30, 110, 45, 110, 170],                                    // 倒數最後 10 秒、最後 5 秒、結局
    '緊張': [26, 110, 44, 420, 26, 110, 44], '危險': [70, 50, 110], '神秘': [12, 240, 12, 240, 20], '浪漫': [16, 130, 26], '溫馨': 24   // 場景的氣氛改變
  };
  /* 輕的震動不會打斷正在進行的重要節奏 */
  const SOFT = { tick: 1, tap: 1, turn: 1 };
  let on = true, until = 0; try { on = localStorage.getItem(KEY) !== '0'; } catch (e) {}
  const len = p => Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p;
  function play(name) {
    const p = P[name], now = performance.now(); if (!can || !on || !p || document.hidden || (SOFT[name] && now < until)) return false;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
    until = now + len(p); try { return navigator.vibrate(p); } catch (e) { return false; }
  }
  function stop() { if (can && until > performance.now()) { until = 0; try { navigator.vibrate(0); } catch (e) {} } }
  function set(v) { on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (!on) stop(); else play('ok'); }

  /* 全 App 共用的輕觸：開關、分頁、導覽列、星等、選項標籤與滑桿。其他按鈕不震，才不會到處都在動 */
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && b.matches('.sw,#nav button,.tabs button,.seg button,.modebar button,.stars button,.chip')) play('tick'); }, true);
  let at = 0, val = ''; addEventListener('input', e => { const r = e.target; if (r.type !== 'range') return; const n = performance.now(); if (r.value !== val && n - at > 70) { at = n; val = r.value; play('tick'); } }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return { play, stop, set, on: () => on, can, P };
})();
