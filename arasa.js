// v150：歩くと岩の模様がザラザラ・チカチカするのを直す。?v150=old で前の姿
// 原因：岩のでこぼこの向きを、画面の隣の画素との差（dFdx・dFdy）から作っていた。この差は縦横2画素の組ごとに1つの値になるので、
//       岩ではなく画面に固定された2×2画素の升目の模様になり、カメラが1cm動くたびに値が入れ替わっていた
// 直し：岩の上で日の当たる側へ約1.4cmずらした所の高さを読み、その差で面を傾ける。模様は岩に固定される。
//       読む絵は画素の大きさに合わせて平均された物（ミップ）なので、遠くて画素より細かくなった凹凸は、差が0に近づいて自然に消える
export const V150 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v150') === 'old');
const ATAMA = 'uniform vec3 uS150; vec3 bt=vec3(0.);\nfloat yo150(sampler2D t,vec3 p,vec3 w,vec3 x,vec3 y){ return w.x>max(w.y,w.z)?textureGrad(t,p.zy,x.zy,y.zy).r:w.y>w.z?textureGrad(t,p.xz,x.xz,y.xz).r:textureGrad(t,p.xy,x.xy,y.xy).r; }\n';
/** 高さの差を求める式。t：絵 k：くり返しの細かさ b：ぼかし（1で画素と同じ） e：ずらす長さ(m) */
const SA = (t, k, b, e) => `{ vec3 L=uS150-n*dot(uS150,n), X=dFdx(vIw)*${(k * b).toFixed(3)}, Y=dFdy(vIw)*${(k * b).toFixed(3)}; bt=L*(yo150(${t},(vIw+L*${e})*${k.toFixed(3)},w,X,Y)-yo150(${t},vIw*${k.toFixed(3)},w,X,Y)); }`;
/** 傾ける式。K：強さ m：傾きの上限 */
const KATAMUKE = (K, m) => `{ vec3 g=bt*${K.toFixed(2)}; g*=min(1.,${m.toFixed(2)}/max(length(g),1e-6)); normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz); }`;
export const TUYOSA = { k83: 2, m83: .21, k53: 1.6, m53: .22, kc: 1.5, mc: .2, b: 1.8 };
/** 岩の描き方の式 t を書きかえる。合わない式はそのまま返す */
export function kaeru150(t, T = TUYOSA) {
  let n = 0; const R = (a, b) => { if (!t.includes(a)) return; n++; t = t.replace(a, () => b); };
  if (t.includes('uniform sampler2D tDt,tRk,tJr')) { // 池と岸の岩（iwa83）
    R('iH=d*.60+jl*.16;', 'iH=d*.60+jl*.16; ' + SA('tDt', .55, T.b, '.014'));
    R('normal=normalize(abs(t)*normal-g); }', '}'); R('normal=normalize(abs(t)*normal-g);', KATAMUKE(T.k83, T.m83));
  } else if (t.includes('varying vec3 vIw,vIn,vAk;')) { // 灯籠のまわりの岩（iwa_v53）
    R('diffuseColor.rgb=c*vAk.x; }', 'diffuseColor.rgb=c*vAk.x; ' + SA('tYg', .85, T.b, '.014') + ' }'); R('normal=normalize(abs(t)*normal-g);', KATAMUKE(T.k53, T.m53));
  } else if (t.includes('iH,iWet')) { // 滝つぼの仕切りの岩（iwa_chikai）
    R('float ko=smoothstep(.47,.68', SA('tDt', .80, T.b + .6, '.018') + ' float ko=smoothstep(.47,.68'); R('normal=normalize(abs(t)*normal-g);', KATAMUKE(T.kc, T.mc));
  } else return t;
  if (n < 2) console.warn('v150: 岩の式が見つからない'); else if (!t.includes(ATAMA)) t = t.replace('#include <common>', () => '#include <common>\n' + ATAMA);
  return t; }
/** 岩の材質に入れる。uSd：日の向き（世界） */
export function arasa(m, uSd) { if (!V150 || m.userData.v150) return; m.userData.v150 = true; const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.uS150 = uSd; s.fragmentShader = kaeru150(s.fragmentShader); }; }
