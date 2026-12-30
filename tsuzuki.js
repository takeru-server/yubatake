// 前回の続き（v151）：歩いた場所をこの端末の中だけに覚え、次に開いた時に「前回の場所へ」のボタンを出す。どこへも送らない。始まりはいつも滝の正面のまま。鬼ごっこのページでは使わない。?v151=old で出さない
const KAGI = 'yubatakeTsuzuki', num = Number.isFinite;
/** 覚えた物を読む。壊れていたり、30日より古かったりしたら null */
export function yomu(s, ima) { try { const o = JSON.parse(s); return o && [o.x, o.z, o.w, o.t].every(num) && Math.abs(o.x) < 500 && Math.abs(o.z) < 500 && ima - o.t < 30 * 864e5 && ima >= o.t ? o : null; } catch { return null; } }
if (typeof document !== 'undefined' && !/oni\.html$/.test(location.pathname) && new URLSearchParams(location.search).get('v151') !== 'old') { let mae = null; try { mae = yomu(localStorage.getItem(KAGI), Date.now()); } catch { }
  let b = null, ichi = null, n = 0; const kesu = () => { b?.remove(); b = null; };
  const t = setInterval(() => { const S = window.Sanpo, p = S?.getPose?.(); if (!p || !p.walking) return;
    if (!ichi) { ichi = [p.x, p.z]; if (mae && Math.hypot(mae.x - p.x, mae.z - p.z) > 6) { b = document.createElement('button'); b.id = 'bTsuzuki'; b.type = 'button'; b.textContent = '前回の場所へ'; b.onclick = () => { S.teleport(mae.x, mae.z, mae.w); kesu(); }; document.getElementById('sBar')?.append(b); } }
    const d = Math.hypot(p.x - ichi[0], p.z - ichi[1]); if (b && (d > 12 || ++n > 45)) kesu();   // 歩き始めるか、約1分半たったら消す
    if (!b && d > 3) try { localStorage.setItem(KAGI, JSON.stringify({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), w: +p.yaw.toFixed(2), t: Date.now() })); } catch { clearInterval(t); } }, 2000); }
