// 店の前の道：アスファルトの色と大きなむら、実物の画像から位置を読み取った白線・矢印・マンホール・排水溝（tools/make_hyouji.py）
import * as THREE from 'three';
import { V52 } from './yuka52.js';
let big; const vary = () => { if (!big) { big = new THREE.TextureLoader().load('./assets/kuro/asphL.webp'); big.wrapS = big.wrapT = THREE.RepeatWrapping; big.anisotropy = 8; } return big; };
// 同じ模様のくり返しが見えないよう、16m角のむらを重ねる
// v78：土台のアスファルトは、日なたの写真では隣の道と同じ明るさなのに、3Dでは約1/5だった。隣の道（main.js の road）の色（平均 .128,.126,.120）に合わせる。k＝明るさと色合い、y＝夜だけ足す明るさ（地面を明るくした分だけ減らす）。?v78=old で前の姿
export const V78 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v78') !== 'old';
export const JI78 = { k: { value: V78 ? new THREE.Vector3(1.78, 1.67, 1.56) : new THREE.Vector3(.55, .55, .55) }, y: { value: V78 ? .05 : .24 }, p: { value: V78 ? new THREE.Vector3(1.08, 1, .93) : new THREE.Vector3(1, 1, 1) } };
export const asphalt = m => { m.onBeforeCompile = h => { h.uniforms.uAk = JI78.k; h.uniforms.tAL = { value: vary() }; h.vertexShader = 'varying vec2 vAw;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vAw = ( modelMatrix * vec4( position, 1. ) ).xz;'); h.fragmentShader = 'varying vec2 vAw; uniform sampler2D tAL; uniform vec3 uAk;\n' + h.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n { float q = texture2D( tAL, vAw / 16. ).r * 2.; diffuseColor.rgb *= q * q * uAk; }`); }; m.customProgramCacheKey = () => 'asph'; return m; };
export function buildMichi({ scene, H, put, wood }) {
  // 木の車止め：位置と高さ（6本とも約83cm）はストリートビューP1から計算。太さは推定
  const con = new THREE.MeshStandardMaterial({ color: '#8b8782', roughness: .95 }); if (!V52) for (const [x, z] of [[-18.35, 10.52], [-17.85, 11.99], [-16.88, 15.32], [-16.35, 16.84], [-15.65, 19.01], [-15.08, 20.34]]) { const y = H(x, z), a = new THREE.CylinderGeometry(.105, .105, .70, 14), b = new THREE.CylinderGeometry(.11, .115, .22, 14); a.translate(x, y + .48, z); b.translate(x, y + .05, z); put(a, wood); put(b, con); }
  const X0 = -24, Z0 = 6, W = 10, D = 22, nx = 20, nz = 44, p = [], uv = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + W * i / nx, z = Z0 + D * j / nz; p.push(x, H(x, z) + .065, z); uv.push(i / nx, 1 - j / nz); if (i && j && !(V52 && j <= 3)) { const a = (j - 1) * (nx + 1) + i - 1, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const t = new THREE.TextureLoader().load('./assets/kuro/hyouji.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .85, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; m.renderOrder = 1.5; scene.add(m);
}
