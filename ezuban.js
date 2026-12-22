// 店の中や看板の絵を1枚（2048×2560）に集め、明かりの強さが近いものは同じ材質で描く（描く回数を減らす）
import * as THREE from 'three';
export const BASHO = { roji: [0, 0], mise: [1024, 0], seven: [0, 1024], omise: [1024, 1024], komono: [0, 2048] };
export const EW = 2048, EH = 2560; let c, g, t, M;
/** 絵 src を場所 k に写し、共通の材質を返す。naka=店の中（明るい）、kan=看板・障子、kabe=光らない壁、hi=明かり、gara=ガラス */
export function ezuban(src, k, plain, wallM) { if (!M) { c = document.createElement('canvas'); c.width = EW; c.height = EH; g = c.getContext('2d'); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mk = (hi, yo, e) => { const m = plain('#fff', .8); m.map = t; if (yo) { m.emissiveMap = t; m.emissive.set(e); m.emissiveIntensity = hi; Object.assign(m.userData, { town: 1, hiru: hi, yoru: yo }); wallM.push(m); } return m; }, hi = plain('#fff1d4', .6); hi.emissive.set('#ffdca4'); hi.emissiveIntensity = .7; Object.assign(hi.userData, { town: 1, hiru: .7, yoru: 1.8 }); wallM.push(hi);
  const gara = new THREE.MeshStandardMaterial({ color: '#0c1114', transparent: true, opacity: .25, roughness: .05, envMapIntensity: 3, depthWrite: false }); gara.userData.noShadow = 1; M = { naka: mk(.30, .84, '#ffe9c8'), kan: mk(.025, .22, '#ffe2b4'), kabe: mk(0, 0), hi, gara }; }
  g.drawImage(src, ...BASHO[k]); src.width = src.height = 1; t.needsUpdate = true; return M; }
export const uvB = (E, k) => { const [X, Y] = BASHO[k]; return (n, u, v) => { const [x, y, w, h] = E[n]; return [(X + x + 1.5 + u * (w - 3)) / EW, 1 - (Y + y + 1.5 + (1 - v) * (h - 3)) / EH]; }; };
