// v179：樋の口の濃い湯気（写真 1129-08・17）、樋の木の色（1129-17・1130-02・11）、夜の樋の金色のかすみ（1128-16）。?v179=old で前の姿
export const V179 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v179') === 'old');
/** 樋の口に足す湯気の板 [x, y, z, 幅, 高さ, 濃さ, 位相]。位置は写真を見て決めた推定。乱数を使わないので、ほかの湯気の並びは変わらない */
export const KUCHI = [[-.2, 4.3, 16.6, 5.5, 4.6, .95, .21], [-2.7, 4.3, 17.2, 6, 5.2, 1, .67], [1.7, 4.4, 14.4, 5, 4.2, .8, .43], [-1.2, 4.5, 13, 6.5, 5, .95, .88]];
/** 目が滝つぼの側にある時は0：滝の正面の見え方を変えず、描く手間も増やさない */
export const kuchiW = z => { const t = Math.min(1, Math.max(0, (25 - z) / 5)); return t * t * (3 - 2 * t); };
/** 湯気の式への差し込み。切れ間を埋め、薄い縁は薄いまま濃い所だけを濃くする（板の縁を目立たせない） */
export const IKI = V179 ? 'float me=smoothstep(25.,20.,cameraPosition.z), kc=me*smoothstep(8.,13.,vP.z)*smoothstep(20.5,17.5,vP.z)*smoothstep(8.,6.,abs(vP.x-.5)), toi=night*smoothstep(-24.,-20.,vP.z)*mix(smoothstep(16.,12.,vP.z),smoothstep(21.,18.,vP.z),kc)*smoothstep(7.5,4.5,abs(vP.x+.7)); yb1=max(yb1,max(2.6*kc,2.*toi*me));' : '';   // me＝目が滝つぼの側にある時は0（滝の正面の見え方を変えない）、kc＝樋の口のまわり、toi＝夜の湯樋の上。絵のぼけた段を読み、もこもこした固い輪郭をかすみにする
export const GAP = V179 ? 'gap=mix(gap,.95,max(kc*.6,toi*.85*me));' : '';
export const KOI = V179 ? 'a=min(1.-pow(1.-a,1.+max(1.3*kc,mix(.75,vB.w>1.5?3.5:2.2,me)*toi)),.90);' : '';
export const KIN = 'nit=mix(nit,vec3(.66,.47,.28)*(1.05-.35*u.y)*(.70+.36*s.g),toi*.94);';
/** 夜の灯り：芯を小さくし、まわりへ広くにじませる */
import { V197 } from './taki197.js';
export const NIJI = V197 ? '*mix(1.25,1.35,vK)+vec3(1.,.84,.56)*vK*(1.5*exp(-r*r*300.)+.62*exp(-r*r*22.))*smoothstep(1.,.7,r)+vec3(1.,.66,.33)*vK*.20*pow(max(1.-r,0.),1.6)' : '*mix(.55,1.35,vK)+vec3(1.,.84,.56)*vK*(1.0*exp(-r*r*230.)+.46*exp(-r*r*20.))*smoothstep(1.,.7,r)';
/** 樋の湯：夜は灯りの色（黄緑を抑える）、昼の樋の口は白っぽい青緑 */
export const YUG = V179 ? '{ float tz=smoothstep(20.,17.8,vP.z), kz=smoothstep(16.0,16.3,vP.z)*tz; col=mix(col,dot(col,vec3(.3,.59,.11))*vec3(1.30,.94,.60),night*tz*.85); col*=mix(vec3(1.),vec3(.97,1.04,1.20),kz*(1.-night)); }' : '';
/** 湯樋の側板：樋の口に近い所だけ、ぬれて色あせた灰茶へ寄せる。中ほどから北は写真でも赤茶 */
export const ITA = V179 ? ' diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.59,.11))*vec3(1.34,1.,.76),.55*smoothstep(3.,14.,vK84.z));' : '';
/** 同じ材質の帯をまとめて、描く回数を減らす */
export function matome(THREE, L) { const g = new THREE.BufferGeometry(), I = []; let n = 0; for (const m of L) { for (const i of m.geometry.index.array) I.push(i + n); n += m.geometry.attributes.position.count; }
  for (const k of ['position', 'uv', 'info']) { const a = L.flatMap(m => [...m.geometry.attributes[k].array]); g.setAttribute(k, new THREE.Float32BufferAttribute(a, L[0].geometry.attributes[k].itemSize)); } g.setIndex(I); for (const m of L.slice(1)) { m.removeFromParent(); m.geometry.dispose(); } L[0].geometry.dispose(); L[0].geometry = g; return L[0]; }
