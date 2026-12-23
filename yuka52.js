// 西の歩道と滝の前の床（筋の入った石の市松、波、うろこ、放射状の花）、歩道の黒い四角い杭、月乃井の向かいの木の水盤と長椅子。?v52=old で無くなる
// 形・色・場所はストリートビュー（Google 撮影、2026年10月）の3地点。滝の前だけは投稿写真（2022年7月）。場所は写真の画素を地面に当てた計算
// 推定：模様の1区画の大きさと並び順、筋の間隔（波 約7cm、市松 約20cm角）、z=0〜-9 の杭の位置（人に隠れて数えられない）、水盤の上の金具の形
// 描く回数：床は今の石畳の材質を描き替えるだけなので増えない。杭と水盤で1回増える
import * as THREE from 'three';
export const V52 = typeof location === 'undefined' || new URLSearchParams(location.search).get('v52') !== 'old';
const F32 = THREE.Float32BufferAttribute;

// 杭 [x, z, 向き, 反射板]。北の5本と z=8.7〜0.5 は写真から計算。南の列は白線の約0.5m内側
const minami = z => -17.9 + (-8.9 - z) * .1840 + .5;
export const KUI52 = [[-15.08, 20.34], [-15.65, 19.01], [-16.35, 16.84], [-16.88, 15.32], [-17.77, 11.95], [-18.35, 8.68], [-18.85, 4.93], [-18.95, .5]].map(([x, z]) => [x, z, z > 9 ? .31 : .1, 1])
  .concat([[-18.8, -2.7], [-18.15, -5.9]].map(([x, z]) => [x, z, -.2, 0]), [-8.8, -10.5, -12.4, -14.2, -15.6, -16.9, -18.4, -19.6, -21.05, -22.5, -24.1, -25.75, -27.4, -29.15, -30.4, -32].map(z => [minami(z), z, -.182, 0]));
// 水盤：C=道側の手前の角、e=幅の向き、b=奥（北）の向き
const HAKO = { C: [-12.9, -26.45], e: [.985, .17], b: [-.17, .985], W: 1.05, D: .6, L: 2.25 };
export const v52Kabe = () => { if (!V52) return []; const { C, e, b, W, L } = HAKO, p = t => [C[0] + e[0] * W / 2 + b[0] * t, C[1] + e[1] * W / 2 + b[1] * t]; return [...KUI52.map(([x, z]) => ({ p: [[x, z], [x, z]], w: .09 })), { p: [p(W / 2), p(L - W / 2)], w: W / 2 }]; };

// w=世界のx,z。ypM=この模様にする割合。tex は水の絵（むらに使う）
export const YUKA_GLSL = tex => `
  { vec2 w=vHk, dw=fwidth(w); ypM=smoothstep(29.5,30.5,w.y)*(1.-smoothstep(11.4,12.,w.x))*(1.-smoothstep(49.,50.,w.y)); ypM=max(ypM,1.-smoothstep(6.4,7.2,w.x)); if(ypM>.004){
    float px=max(dw.x,dw.y), g=1., f=0.; float a=textureLod(${tex},w*.041,1.).r*.6+textureLod(${tex},w*.17+.3,1.).g*.4, y2=textureLod(${tex},w*.09,5.).g-.5;
    float bx=w.y<2.4?mix(-19.6,-18.95,clamp((w.y+3.)/5.4,0.,1.)):w.y<9.65?mix(-18.95,-18.05,(w.y-2.4)/7.25):w.y<12.26?mix(-18.05,-17.1,(w.y-9.65)/2.61):w.y<13.1?mix(-17.1,-16.5,(w.y-12.26)/.84):w.y<26.?99.:-99.;
    if(w.x<bx&&w.x<-9.&&w.y>-3.){ vec2 q=vec2(w.x*.956-w.y*.292,w.y*.956+w.x*.292)/.2, i=floor(q), c=fract(q); float l=mod(i.x+i.y,2.)<.5?c.x:c.y; f=1.-smoothstep(.10,.30,px/.2);
      float s=abs(fract(l*4.)-.5)*2., e=max(abs(c.x-.5),abs(c.y-.5)); g=smoothstep(.05,.55,s)*(1.-smoothstep(.455,.49,e)); g=mix(g,.62,1.-f); g*=.90+.2*fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5); f=1.; }
    else { f=1.-smoothstep(.20,.62,px/.07); if(f>.004){ vec2 S=(w+.34*vec2(sin(w.y*2.3+w.x*.7),sin(w.x*2.1-w.y*.9)))/2.1, I=floor(S), id=I; vec2 cc=S; float d1=9., d2=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 n=I+vec2(float(i),float(j)), h=fract(sin(vec2(dot(n,vec2(127.1,311.7)),dot(n,vec2(269.5,183.3))))*43758.5), p=n+.18+.64*h; float d=length(S-p); if(d<d1){ d2=d1; d1=d; id=n; cc=p; } else if(d<d2) d2=d; }
        float h=fract(sin(dot(id,vec2(41.3,289.1)))*9137.3), h2=fract(h*57.3), an=(h2<.55?.31:h2<.8?1.88:1.1)+.25*(h-.5); vec2 v=w-cc*2.1, q=vec2(v.x*cos(an)-v.y*sin(an),v.y*cos(an)+v.x*sin(an)); float r=length(v), ph;
        if(h<.26&&r<.98){ float t=atan(v.y,v.x), n=r<.2?6.:r<.45?16.:r<.72?30.:46.; ph=t*n/6.28319+(r<.2?0.:1.1*sin(r*7.+h*9.)); g=smoothstep(.04,.50,abs(fract(ph)-.5)*2.); g*=smoothstep(.0,.03,abs(r-.2))*smoothstep(.0,.025,abs(r-.45))*smoothstep(.0,.025,abs(r-.72)); g=mix(g,1.,step(r,.06)); }
        else if(h<.52){ float k=.46, u=fract(q.x/k)*2.-1., m=mod(floor(q.x/k),2.); ph=(q.y+(m<.5?1.:-1.)*(.17*u*u-.05*u)+.06*y2)/.066; g=smoothstep(.04,.55,abs(fract(ph)-.5)*2.); g*=smoothstep(.0,.07,1.-abs(u)); }
        else { float la=step(.62,q.y); ph=(q.x+.030*sin(q.y*13.5+q.x*.9+la)+.016*sin(q.y*6.1+q.x*2.1)+.09*y2)/.070; g=smoothstep(.04,.55,abs(fract(ph)-.5)*2.); }
        g*=mix(.72,1.,smoothstep(.0,.05,(d2-d1)*2.1)); } g=mix(.66,g,f); }
    vec3 st=mix(vec3(.152,.143,.133),vec3(.212,.196,.174),smoothstep(31.,34.,w.y)); st*=mix(vec3(.74,.76,.79),vec3(1.20,1.14,1.05),smoothstep(.30,.70,a))*(.86+.28*textureLod(${tex},w*1.7,1.).g);
    diffuseColor.rgb=mix(diffuseColor.rgb,st*mix(.42,1.10,g),ypM); } }`;

/** 今の石畳の材質に、上の模様をかぶせる。まだ描かれる前（組み上げの途中）に呼ぶ */
export function yuka52(m, U) { if (!V52 || !m) return; const f = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.tY52 = U.tW;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tY52; float ypM=0.;').replace('#include <color_fragment>', '#include <color_fragment>\n' + YUKA_GLSL('tY52')).replace('#include <normal_fragment_maps>', 'vec3 ypN=normal;\n#include <normal_fragment_maps>\n  if(ypM>.004) normal=normalize(mix(normal,ypN,ypM));'); }; m.customProgramCacheKey = () => k + 'y52'; m.needsUpdate = true; }

export function buildYuka52({ scene, ground, U, hikari }) {
  if (!V52) return;
  const P = [], N = [], T = [], C = [], c = new THREE.Color(), g0 = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), q = g0.attributes.position, n0 = g0.attributes.normal;
  // 箱：O=足元の中心 [x,y,z]、e=幅の向き。w,h,d=幅・高さ・奥行き、k=木目の種類（0=金物・石は木目なし）
  const box = (O, e, w, h, d, X, Y, Z, col, k = 0) => { const b = [-e[1], e[0]]; c.set(col); const sd = (P.length * .37) % 7; for (let i = 0; i < q.count; i++) { const x = X + q.getX(i) * w, y = Y + q.getY(i) * h, z = Z + q.getZ(i) * d, nx = n0.getX(i), ny = n0.getY(i), nz = n0.getZ(i); P.push(O[0] + e[0] * x + b[0] * z, O[1] + y, O[2] + e[1] * x + b[1] * z); N.push(e[0] * nx + b[0] * nz, ny, e[1] * nx + b[1] * nz); const yoko = k === 2; T.push(k ? (yoko ? (ny ? z : y) : nx ? z : x) + sd : -99, yoko ? x : y + sd); C.push(c.r, c.g, c.b); } };
  for (const [x, z, a, h] of KUI52) { const O = [x, ground(x, z), z], e = [Math.cos(a), Math.sin(a)]; box(O, e, .15, .98, .15, 0, .37, 0, '#30281f', 1); box(O, e, .157, .115, .157, 0, .055, 0, '#6d6e70'); box(O, e, .164, .022, .164, 0, .868, 0, '#77787b'); if (h) for (const s of [-1, 1]) box(O, e, .055, .02, .006, 0, .835, s * .078, '#d99a1c'); }
  { const { C: [x, z], e, b, W, D, L } = HAKO, O = [x, Math.max(ground(x, z), ground(x + b[0] * L, z + b[1] * L)), z], ki = ['#5f4333', '#694a38', '#573c2d', '#634736'];
    box(O, e, W - .2, .5, D - .16, W / 2, -.11, D / 2, '#4b4a49'); box(O, e, W - .03, .6, D - .03, W / 2, .43, D / 2, '#3a2a20');
    const n = 11, w = W / n, m = 6, v = D / m; for (let i = 0; i < n; i++) for (const s of [0, D]) box(O, e, w - .008, .62, .02, (i + .5) * w, .43, s, ki[(i * 7 + (s ? 1 : 0)) % 4], 1); for (let i = 0; i < m; i++) for (const s of [0, W]) box(O, e, .02, .62, v - .008, s, .43, (i + .5) * v, ki[(i * 5 + (s ? 2 : 0)) % 4], 1);
    for (const s of [.045, D - .045]) box(O, e, W + .09, .05, .16, W / 2, .765, s, '#6a4c3a', 2); for (const s of [.045, W - .045]) box(O, e, .16, .05, D - .2, s, .765, D / 2, '#624636', 1);   // 上の枠
    box(O, e, W - .2, .02, D - .2, W / 2, .735, D / 2, '#1d2322'); box(O, e, .30, .10, .10, W / 2, .80, D - .17, '#5c5d5e'); box(O, e, .34, .03, .16, W / 2, .86, D - .18, '#6d6e6f');   // 水の面と、湯の出る金具
    box(O, e, W - .24, .5, L - D - .14, W / 2, .09, (D + L) / 2 - .05, '#33251d'); for (let i = 0; i < 7; i++) box(O, e, W / 7 - .01, .06, L - D, (i + .5) * W / 7, .41, (D + L) / 2 + .01, ki[(i * 3) % 4], 1); box(O, e, W, .13, .03, W / 2, .345, L - .01, '#5c4231', 2); for (const s of [.015, W - .015]) box(O, e, .03, .13, L - D, s, .345, (D + L) / 2, '#5c4231', 1); }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new F32(a, s));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84 }); m.onBeforeCompile = s => { s.uniforms.t52 = U.tW; s.vertexShader = 'varying vec2 vKi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vKi=uv;'); s.fragmentShader = 'varying vec2 vKi; uniform sampler2D t52;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if(vKi.x>-50.){ float a=texture2D(t52,vec2(vKi.x*3.1,vKi.y*.16)).r, b=texture2D(t52,vec2(vKi.x*7.3+.4,vKi.y*.35)).g; diffuseColor.rgb*=mix(.42,1.5,smoothstep(.32,.68,a*.55+b*.45)); }`); }; m.customProgramCacheKey = () => 'yuka52ki';
  const o = new THREE.Mesh(g, hikari ? hikari(m, 'y52k') : m); o.name = 'yuka52'; o.castShadow = o.receiveShadow = true; scene.add(o);
}
