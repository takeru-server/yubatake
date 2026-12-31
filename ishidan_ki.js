// 光泉寺の石段の近くに立つ、立体の木（v148）。針葉樹2種・葉の落ちた広葉樹2種を、同じ形のくり返し（InstancedMesh）で14本。描く回数は4回、三角形は約3.4万
// 形と絵は tools/v148/make_ki.py で計算して描いた（写真の画素は使っていない）。枝ぶりと色は CC0写真 1130-02 を見てまねた。?v148=old で出さない
import { saki } from './yomi.js'; import { V164 } from './nishi.js'; import { V196, tooku, itaHerasu } from './karuku196.js';
// [種類, x, z, 高さの倍率, 向き]。場所・大きさ・樹種はすべて推定（写真で山門のまわりに見える木の並びに寄せ、石段・踊り場・山門・道・地図の建物の輪郭を避けた）
export const KI148 = [
  ['momi', -2.4, -105.2, .92, .4], ['sugi', 1.4, -108.2, .95, 1.9], ['momi', -7.0, -108.0, 1.02, 3.1], ['sugi', -11.4, -107.4, .92, 5.0], ['keyaki', -8.8, -103.4, .72, .9], ['sakura', -1.2, -101.4, .72, 2.2],   // 左の斜面
  ['momi', 14.4, -104.6, .76, 5.2], ['sakura', 12.6, -100.4, .42, 4.0], ['keyaki', 15.6, -108.8, .98, 2.7], ['sugi', 19.4, -109.2, .95, .2],   // 右の斜面
  ['momi', 3.2, -119.6, 1.0, 1.2], ['keyaki', 2.2, -124.4, .95, 4.4], ['sugi', 17.6, -122.4, 1.05, 3.6], ['momi', 24.6, -115.9, .95, 2.0]];   // 山門の後ろ（この辺りは地面の形が無い所があり、根元は山門の床と茂みの陰になる）
// v164：一井の裏の坂の右、土留めの上の木。前は1枚の絵の木で、近くで見ると点描のかたまりに見えていた。場所・大きさ・樹種は推定。その近くの絵の木（main.js の「山の広葉樹」）は、下の kesu で消す
export const KI164 = [['momi', 72.4, -35.2, .52, .7], ['keyaki', 73.4, -40.6, .62, 2.1], ['sugi', 72.2, -45.4, .66, 4.0], ['momi', 74.6, -48.2, .70, 1.5], ['keyaki', 72.6, -53.6, .66, 5.2], ['sugi', 76.6, -37.2, .62, 3.0], ['sugi', 73.2, -59.5, .74, .3]];
function kesu(scene) { scene.traverse(o => { const g = o.geometry, A = g?.attributes?.A, K = g?.attributes?.K; if (!A || !K || !g.isInstancedBufferGeometry) return; let n = 0; for (let i = 0; i < g.instanceCount; i++) { const x = A.getX(i), z = A.getZ(i); if (x > 70 && x < 90 && z > -62 && z < -34) continue; A.array.copyWithin(n * 4, i * 4, i * 4 + 4); K.array[n] = K.array[i]; n++; } g.instanceCount = n; A.needsUpdate = K.needsUpdate = true; }); }
// v187：山門の先まで地面を作ったので、そこの木の根元が標高どおり（約4m上）になる。池の側から見えるてっぺんの高さが変わらないよう、前からある4本は小さくし、山門の左右・先と、トイレ棟の裏の斜面に足す（場所・大きさ・樹種は推定）
import { V187 } from './chikei187.js';
if (V187) { const T = { 3.2: .80, 2.2: .72, 17.6: .88, 24.6: .86 }; for (const k of KI148) if (k[2] < -115 && T[k[1]]) k[3] = T[k[1]];
  KI148.push(['sugi', -3.4, -113.6, .82, .8], ['momi', -9.8, -115.6, .80, 2.6], ['keyaki', -15.2, -112.6, .74, 5.1], ['sugi', -7.4, -123.4, .72, 1.4], ['sugi', 18.8, -115.4, .72, 2.9], ['keyaki', 10.2, -131.5, .66, .3], ['momi', 23.4, -128.2, .66, 4.6], ['momi', -34.2, -106.2, .56, 1.1], ['sugi', -30.4, -106.8, .60, 3.3], ['keyaki', -38.6, -105.4, .52, 5.6], ['sugi', -26.2, -109.6, .62, 2.2]); }
export async function ishidanKi({ THREE, scene, U, ground }) {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('v148') === 'old') return null;
  const A = './assets/v148/', [J, B, im] = await Promise.all([saki(A + 'ki.json').then(r => r.json()), saki(A + 'ki.bin').then(r => r.arrayBuffer()), new THREE.ImageLoader().loadAsync(A + 'ki.webp')]);
  // 透明な所にも枝の色を入れる（縮めた絵で、枝のふちが黒や白に光らないように。naka.js の v107 と同じ）
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 1024, 1024); const D = x.getImageData(0, 0, 1024, 1024), d = D.data; for (let i = 0; i < 1048576; i++) if (d[i * 4 + 3] < 8) { const f = i < 496 * 1024; d[i * 4] = f ? 62 : 74; d[i * 4 + 1] = f ? 72 : 67; d[i * 4 + 2] = f ? 53 : 65; } c.width = c.height = 1;
  const t = new THREE.Texture(D); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  // 光の計算は自分で書く（色は写真に合わせた見え方で決め、丘の木 oka と同じ式で画面用に直す）。transparent は、雪の高さの地図に葉の板が写って石段に雪が積もらなくなるのを避けるため（yuki.js は透ける物を写さない）。奥行きは書く
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: true, forceSinglePass: true, fog: false });
  const uYu = { value: 0 }, Y188 = typeof location !== 'undefined' && new URLSearchParams(location.search).get('v188') === 'old' ? '.30,.80' : '.14,.74';   // v188：隣の茂みと同じくらい枝に積もらせる（量は推定）
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tKi: { value: t }, uNk: U.night, uAk: U.asa, uSk: U.uSd, uYu });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aN; attribute vec2 aT; uniform vec3 uSk; uniform float uAk; varying vec2 vT; varying vec3 vHi; varying float vTou, vIr, vYk;`).replace('#include <project_vertex>', `#include <project_vertex>
      { mat4 M=modelMatrix*instanceMatrix; vec3 n=normalize(mat3(M)*aN.xyz), w=(M*vec4(position,1.)).xyz; float o=aN.w*1.27, k=clamp(dot(n,uSk)*.75+.25,0.,1.); vT=aT/256.; vYk=n.y;
        vHi=vec3(.62,.70,.80)*(.35+.65*(n.y*.5+.5))*o*.52+vec3(1.80,1.62,1.34)*k*pow(max(o,.001),1.7)*mix(1.,.92,uAk)+.05;   // 空の明かり＋日の光。o＝幹に近いほど暗い（形に入れてある）
        vIr=fract(sin(dot(M[3].xz,vec2(12.9898,78.233)))*43758.5);
        vec3 a=vec3(5.8,13.3,-97.2), b=vec3(8.8,18.9,-108.6)-a, q=w-a; float l=length(q-b*clamp(dot(q,b)/dot(b,b),0.,1.)); vTou=(.4+.6*o)/(1.+l*l*.10); }   // 夜：石段の街灯の列（hotel.js の KOUTOU）からの近さ`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tKi; uniform float uNk,uYu; varying vec2 vT; varying vec3 vHi; varying float vTou, vIr, vYk;`).replace('#include <opaque_fragment>', `{ vec4 c=texture2D(tKi,vT,-.4); vec2 e=max(abs(dFdx(vT)),abs(dFdy(vT)))*1024.; float al=c.a*(1.+.42*clamp(log2(max(max(e.x,e.y),1.)),0.,4.5)); if(al<.36) discard;   // 縮めた絵では透ける率が上がり、遠くで枝が消えるので、その分だけ濃くする
        c.rgb*=mix(vec3(.88,.90,.90),vec3(1.12,1.08,1.02),vIr); { float s=uYu*smoothstep(${Y188},vYk+(c.g-.24)*2.2); c.rgb=mix(c.rgb,vec3(.78,.82,.88),s*.80); }   // 雪の日：上を向いた枝葉に積もる
        vec3 y=clamp(c.rgb*max(vHi,0.),0.,.945), a=2.51-2.43*y, b=.03-.59*y, d=(-b+sqrt(b*b+.56*a*y))/(2.*a)/1.22;
        outgoingLight=mix(d,c.rgb*(vec3(.024,.024,.034)+vec3(1.,.62,.30)*.16*max(vTou,0.))+vec3(.0009,.0009,.0021),uNk); diffuseColor.a=smoothstep(.33,.47,al); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'ki148';
  const G = new THREE.Group(), o = new THREE.Object3D(); G.name = 'ishidanKi';
  for (const KI of V164 ? [KI148, KI164] : [KI148]) for (const [na, q] of Object.entries(J.ki)) { const L = KI.filter(k => k[0] === na), g = new THREE.BufferGeometry(), P = new Int16Array(B, q.pos, q.n * 3); if (!L.length) continue;
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P, v => v * q.st), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(B, q.no, q.n * 4), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(B, q.uv, q.n * 2), 2)); { const I = new Uint16Array(B, q.ix, q.ni), P1 = g.attributes.position.array, F = V196 ? itaHerasu(P1, I, .15) : [], A2 = new Uint16Array(q.ni + F.length); A2.set(I); A2.set(F, q.ni); g.setIndex(new THREE.BufferAttribute(A2, 1));
      if (F.length && F.length < q.ni * .9) { const H = L.map(([, x, z, s]) => { const y = ground(x, z); return new THREE.Box3(new THREE.Vector3(x - q.R * s, y, z - q.R * s), new THREE.Vector3(x + q.R * s, y + q.H * s, z + q.R * s)); }); tooku(g, [0, q.ni], [q.ni, F.length], H, 75); } }   // v196：75mより遠い時は、板の折り目を減らした形（ずれは15cm未満＝画面の1〜2点）
    const M = new THREE.InstancedMesh(g, m, L.length); M.name = (KI === KI148 ? 'ki148_' : 'ki164_') + na; L.forEach(([, x, z, s, r], i) => { o.position.set(x, ground(x, z) - .1, z); o.rotation.set(0, r, 0); o.scale.set(s, s, s); o.updateMatrix(); M.setMatrixAt(i, o.matrix); }); M.computeBoundingSphere(); M.onBeforeRender = () => { uYu.value = window.__app?.tsumori ?? 0; }; G.add(M); }
  if (V164) { kesu(scene); const L = G.children.filter(o => o.name.startsWith('ki164_')); setInterval(() => { const A = window.__app, c = A?.camera?.position; if (!c || !A.junbiZumi) return; const v = c.x > 26 || c.y > 18; for (const o of L) o.visible = v; }, 300); }   // 坂の木は、湯畑のまわりの道からは建物に隠れて見えないので、近い時と空から見る時だけ描く
  scene.add(G); return G;
}
