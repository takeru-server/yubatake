// v197：写真 1129-17・08・07・15・10・13 と見比べた残りの直し（灯籠の左を流れる湯・手前の平らな岩・横から見た崖・縁から垂れる湯気）。?v197=old で前の姿
import { kataE, kataT } from './taki193.js';
export const V197 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('v197') === 'old');
export { kataE };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 灯籠の左を流れる湯（waki.js の uwa の中。p＝上から見た位置(m)） ----------
/** 粒の模様をやめ、なめらかな湯の花の面の上を、石の塊の両わきへ分かれて湯が流れる姿にする。塊の場所と湯の幅は、写真 1129-17・1129-08 の画素から出した位置を元にした推定 */
export const NAGARE = `float w7=smoothstep(4.35,4.6,p.x)*smoothstep(18.1,18.3,p.y), al7=0.; if(w7>0.){ vec3 e7=textureLod(tW,p*.33+.21,5.).rgb-.5, i7=textureLod(tW,p*1.15+.4,4.2).rgb-.5; float dl=min(p.x-5.02-.17*sin(p.y*2.9+.6),6.28-p.x+.4*max(p.y-19.6,0.))+e7.r*1.9+i7.g*.7, dc=length((p-vec2(5.66,19.72))/vec2(.52,.74))-1.+e7.g*1.1+i7.b*.35, s7=min(dl*1.6,dc);
      vec3 h7=mix(vec3(.55,.60,.24),vec3(.92,.91,.58),smoothstep(-.20,.06,e7.b+i7.r*.55)); h7*=.93+.12*sin(p.y*31.+e7.r*30.+i7.b*9.+p.x*7.)*smoothstep(.02,.005,length(px)); h7=mix(h7,vec3(.15,.24,.06),smoothstep(.10,.0,abs(s7-.03))*smoothstep(.02,.16,i7.r+e7.g*.6)*.6);
      vec3 m7=mix(vec3(.34,.56,.42),vec3(.60,.75,.52),smoothstep(.35,.65,a.b)); h7=mix(h7,m7,smoothstep(.10,.42,s7)*.85); h7=mix(h7,vec3(.92,.94,.78),smoothstep(.50,.74,a.b*.6+b.b*.4+.10*otiru)*.55*smoothstep(.0,.18,s7)); c=mix(c,h7,w7); al7=smoothstep(18.32,18.6,p.y)*smoothstep(-.14,.02,dl)*mix(.35,.97,smoothstep(-.30,.0,dc)); }
    `;
export const uwa197 = t => { const R = (a, b) => { if (!t.includes(a)) console.warn('v197: 見つからない', a); t = t.replace(a, () => b); };
  R('vec3 n=normalize(vec3((a.r-.5)*.50', NAGARE + 'vec3 n=normalize(vec3((a.r-.5)*.50'); R('float fuchi=', 'al=mix(al,al7,w7); float fuchi=(1.-w7)*'); R('nure=smoothstep(', 'nure=(1.-w7)*smoothstep('); return t; };

// ---------- 手前の平らな岩 ----------
const TA = .62, zc = x => 16.63 - .42 * Math.max(0, 6.5 - x) ** 1.6;   // 絵の1枚が約1.6m。zc＝緑の藻の帯の中心（1129-07 の画素から計算）
/** 割れた塊の高さと、藻の帯のくぼみ */
export const waru197 = (x, z) => .085 * (kataT(x * TA + .13, z * TA) - .5) - .07 * ss(.30, .08, Math.abs(z - zc(x)));
/** 岩の色：角ばった塊・黒い割れ目・緑の藻の帯とさび色のふち。d197＝面の傾き */
export const HIRA197 = `if(vAk.y<-.5){ vec4 a=texture2D(tK197,vIw.xz*${TA}+vec2(.13,0.)), b=texture2D(tK197,vIw.zx*1.75+.4); a.rg-=.5; b.rg-=.5; float ja=smoothstep(.42,.58,g.b*.6+k.r*.4), wa=mix(.25,1.,smoothstep(.02,.55,a.a))*mix(1.,smoothstep(.02,.45,b.a),.70); d197=vec3(a.r,0.,a.g)*.34+vec3(b.g,0.,b.r)*mix(.95,.45,ja);
        float j2=dot(texture2D(tJr,vIw.xz*1.05+.7).rgb,vec3(1.733)), t=clamp(-.42+a.b*.34+b.b*.52+jl*.40+j2*.32,0.,1.); c=mix(vec3(.070,.066,.070),vec3(.56,.54,.53),t); c*=mix(.12,1.,wa)*mix(.55,1.25,smoothstep(.34,.60,g.r*.6+a.b*.4));
        float zc=16.63-.42*pow(max(6.5-vIw.x,0.),1.6), d=abs(vIw.z-zc)+(g.b-.5)*.30+(b.b-.5)*.10, mo=smoothstep(.24,.15,d), sa=smoothstep(.34,.26,d)*(1.-mo); c=mix(c,vec3(.22,.135,.055)*mix(.5,1.25,b.b)*mix(.4,1.,wa),sa*.70); c=mix(c,mix(vec3(.052,.078,.034),vec3(.27,.31,.17),clamp(k.r*.9+b.b*.5-.2,0.,1.))*mix(.45,1.,wa),mo*.85);
        float su=1.-smoothstep(.0,.13,vAk.z+(g.b-.5)*.12); c=mix(c,vec3(.60,.62,.42)*mix(.5,1.1,t),su*.75); iH=jl*.07; }`;
export const HIRA197N = 'if(vAk.y<-.5) normal=normalize(normal+(viewMatrix*vec4(d197,0.)).xyz);';

// ---------- 横から見た崖（昼）：細く鋭い割れ目 ----------
/** taki194.js の GK194 の先頭（h4 が決まった後）に入れる。正面からは絵を読まない（重くしないため）。h4＝昼に横から見る時の強さ */
export const WARE = `{ vec3 z7=vW*.71+.37, x7=dFdx(z7), y7=dFdy(z7); w197=1.; if(h4>.004){ vec4 e7=j==0?textureGrad(tK193,z7.zy,x7.zy,y7.zy):j==1?textureGrad(tK193,z7.xz,x7.xz,y7.xz):textureGrad(tK193,z7.xy,x7.xy,y7.xy); e7.rg-=.5; w197=mix(1.,mix(mix(.88,.12,smoothstep(.36,.62,g.b*.6+k.b*.4)),1.,smoothstep(.02,.32,e7.a))*mix(.84,1.14,e7.b),h4); d193+=h4*.55*(j==0?vec3(0.,e7.g,e7.r):j==1?vec3(e7.r,0.,e7.g):vec3(e7.rg,0.)); } }`;

/** 中央の滝：細い筋の束をやめ、溝の幅いっぱいの透ける膜に、まばらな粒を混ぜる。MAKU の後ろに足す */
export const MAKU197 = ' { s=mix(s,.55,.75*min(h4*1.5,1.)); float n7=naka*(1.-night), g7=smoothstep(1.,.35,e+(w0.g-.5)*.5); al=mix(al,clamp(g7*(.16+.20*smoothstep(.25,.75,s)+.10*w0.r+.14*ami+.55*tb)*mix(.75,1.9,h4),0.,.8),n7*.85); br=mix(br,clamp(.34+.25*s+.30*tb+.10*ami+.30*h4,0.,1.),n7*.7); }';
export const HABA = [.34, .05];   // 中央の滝の半分の幅と、下での広がり(m)

// ---------- 縁から崖の前へ垂れる湯気 ----------
/** [x, y, z, 幅, 高さ, 濃さ, 位相]。上が濃く、下へほどける（warm 3.5 が印）。位置は写真 1129-10・13 を見て決めた推定 */
export const TARE = [[1.7, 1.25, 25.1, 7.5, 3.7, .50, .44], [4.3, 1.45, 24.2, 6, 3.4, .36, .73]];
export const YGT = 'if(vB.w>3.2) { float n4=.5+((n1-.5)*.95+(n2-.5)*.32)*1.7; s=vec3(clamp(.5+(n2-n1)*1.1,0.,1.),.5,smoothstep(.22,1.05,n4+.10*u.y)*e*smoothstep(.10,.85,u.y+(n1-.5)*.7)*smoothstep(.03,.62,u.y+(n2-.5)*.45*u.y)*smoothstep(1.,.78,u.y)); } ', YGI = 'if(vB.w>3.2) day*=.92; ';

// ---------- 夜の一井の1階：写真 1128-16 は、白い灯りで中が白くとび、品物の色はほとんど見えない ----------
export const MISE197 = 'if(gN>0.){ float l7=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,1.,.96)*(.20+1.15*l7),.72*gN); }';
