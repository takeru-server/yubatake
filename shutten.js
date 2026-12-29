// 出典の表示。画面の下には出さず、大東舘の奥の棟の屋上（いちばん高い小屋の屋根）に白い塗り文字で書く。下の道からは屋根の陰で見えず、真上から見ると読める（利用者の決定、2026-12-23）
import * as THREE from 'three';
const GYO = [['出典・ライセンス', 1.5], ['', .5], ['地図', 1], ['© OpenStreetMap contributors', .92], ['', .4], ['地形', 1], ['国土地理院 標高タイル', .92], ['（基盤地図情報数値標高モデル）', .92], ['を加工して作成', .92], ['', .4], ['大東舘・平の家・湯畑草菴の外観', .92], ['© 2026 Google', .92], ['', .4], ['鬼ごっこの人：Rocketbox', .92], ['© 2020 Microsoft（MIT License）', .92]];
/** 屋根は x -62〜-52、z 30.3〜38.0、高さ 31.88（tools/make_daitokan.py）。字の上は湯畑から遠い側（-x） */
export function okujo(scene) {
  const W = 768, H = 1024, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = s => `700 ${s}px "Yu Gothic","Hiragino Sans","Noto Sans JP",sans-serif`, S = 54, T = GYO.reduce((a, [, k]) => a + k * S * 1.4, 0); let y = (H - T) / 2;
  for (const [t, k] of GYO) { const h = k * S * 1.4; if (t) { let s = k * S; g.font = F(s); const w = g.measureText(t).width; if (w > W - 40) { s *= (W - 40) / w; g.font = F(s); } g.fillText(t, W / 2, y + h / 2); } y += h; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // 光を受けない材質：受けると、夜は街の明かりの影で字がまだらに暗くなる
  const m = new THREE.Mesh(new THREE.PlaneGeometry(7.05, 9.4).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8d8d8, map: t, transparent: true, depthWrite: false }));
  m.position.set(-57, 31.96, 34.2); m.name = 'shutten'; scene.add(m); return m;
}
