// 湯畑の自然音。録音素材は使わず、すべて計算で作る。普通の script でも module でも読める（window.Oto を用意する）
// 前半＝ブラウザに頼らない純粋な計算（Oto.core。node の書き出しも同じものを使う）、後半＝WebAudio での再生
(function (root) {
  'use strict';
  const SR = 32000, TAU = Math.PI * 2;                       // 材料の音は 32kHz で作る（16kHz まで入る。容量と計算を抑えるため）
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dB = x => 10 ** (x / 20), cl = (x, a, b) => x < a ? a : x > b ? b : x;

  // ───── 部品 ─────
  // WebAudio の BiquadFilter と同じ式（lowpass / highpass の Q は dB、bandpass の Q は比）
  function coef(type, f, Q, sr) {
    const w = TAU * cl(f, 5, sr * .49) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * (type === 'bp' ? Q : 10 ** (Q / 20))), a0 = 1 + al; let b0, b1, b2;
    if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; } else { b0 = al; b1 = 0; b2 = -al; }
    return [b0 / a0, b1 / a0, b2 / a0, -2 * c / a0, (1 - al) / a0];
  }
  function filt(type, f, Q, sr) { const [b0, b1, b2, a1, a2] = coef(type, f, Q, sr); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; }
  // なめらかな不規則ゆらぎ。周期を持たない（hz＝1秒に何回向きを変えるか）。平均0、おおむね -1..1
  function wob(r, hz, sr) { let a = r() * 2 - 1, b = r() * 2 - 1, p = r(), st = hz / sr; return () => { p += st; if (p >= 1) { p -= 1; a = b; b = r() * 2 - 1; st = hz / sr * (.6 + .8 * r()); } return a + (b - a) * p * p * (3 - 2 * p); }; }
  // 雑音の層：帯域を絞り、速さの違う2つのゆらぎで強さを変える
  function* noise(out, r, { lo, hi, g, slow = .3, fast = 6, ds = .3, df = .3, pink = 0 }) {
    const h = filt('hp', lo, -3, SR), l = filt('lp', hi, -3, SR), w1 = wob(r, slow, SR / 16), w2 = wob(r, fast, SR / 16); let k = 0, e = 1, de = 0;
    for (let i = 0; i < out.length; i++) { if (!(i & 15)) de = (Math.exp(ds * w1() + df * w2()) - e) / 16; e += de; let x = r() * 2 - 1; if (pink) { k += .03 * (x - k); x = k * 6 * pink + x * (1 - pink); } out[i] += g * l(h(x)) * e; if (!(i & 4095)) yield; }
  }
  // 水の泡の共鳴：減衰する短い正弦波で、高さが少し上がる。高さは対数で一様、大きさは対数正規（小さい泡ほど多い）
  function* bubbles(out, r, { rate, f0, f1, g, rise = .12, tilt = .5, spread = .8, slow = .5, ds = .5 }) {
    const w = wob(r, slow, 100); let t = 0, n = 0, wt = 0, v = 1;
    for (;;) {
      t -= Math.log(1 - r()) / (rate * v); const i0 = t * SR | 0; if (i0 >= out.length) return; while (wt < t) { v = Math.exp(ds * w()); wt += .01; }
      const f = f0 * (f1 / f0) ** r(), d = .13 * f + .0072 * f ** 1.5 * .35, a = g * (f0 / f) ** tilt * Math.exp(spread * (r() + r() + r() - 1.5) * 1.6), len = Math.min(out.length - i0, 5 / d * SR | 0), up = rise * r() * d, at = f / SR * 1.5;
      const w0 = TAU * f / SR, k = Math.exp(-d / SR); let ph = 0, e = a; for (let i = 0; i < len; i++) { ph += w0 * (1 + Math.min(up * i / SR, .6)); out[i0 + i] += e * (i * at < 1 ? i * at : 1) * Math.sin(ph); e *= k; }
      if (!(++n & 63)) yield;
    }
  }

  // ───── 音の層 ─────  sec＝材料の長さ（全部ちがう）、ch＝左右を別々に作るなら2、rms＝そろえる大きさ
  const LAYERS = {
    // 湯滝は、実物の動画2本を測った値（tools/oto_説明.md）に合わせ、とぎれない雑音を主にして「ザー」にする。泡は、わずかなざらつきに残すだけ
    todoro: { bus: 0, sec: 13.7, ch: 2, g: dB(3.4), make: function* (o, r) {        // 湯滝の轟き（低い音〜中くらいの音）
      yield* noise(o, r, { lo: 40, hi: 110, g: .14, slow: .5, fast: 5, ds: .12, df: .12 }); yield* noise(o, r, { lo: 110, hi: 260, g: 1, slow: .5, fast: 5, ds: .1, df: .1 }); yield* noise(o, r, { lo: 240, hi: 560, g: .85, slow: .8, fast: 9, ds: .08, df: .1 }); yield* noise(o, r, { lo: 500, hi: 1300, g: .72, slow: .6, fast: 13, ds: .07, df: .13 });
      yield* bubbles(o, r, { rate: 60, f0: 250, f1: 900, g: .07, rise: .2, tilt: .3 }); } },
    shibuki: { bus: 0, sec: 11.9, ch: 2, g: dB(3.6), make: function* (o, r) {      // 湯滝のしぶき（高い音）
      yield* noise(o, r, { lo: 1200, hi: 3000, g: .247, slow: .7, fast: 19, ds: .08, df: .15 }); yield* noise(o, r, { lo: 2800, hi: 7000, g: .18, slow: .9, fast: 43, ds: .13, df: .3 }); yield* noise(o, r, { lo: 6500, hi: 15000, g: .33, slow: .7, fast: 47, ds: .13, df: .28 });
      yield* bubbles(o, r, { rate: 150, f0: 1200, f1: 6500, g: .035, rise: .15, tilt: .05, spread: .8 }); } },
    sudare: { bus: 1, sec: 12.7, ch: 1, g: dB(-3), make: function* (o, r) {         // 細かいすだれ状の落水。滝より少しだけ粒を残す
      yield* noise(o, r, { lo: 700, hi: 3000, g: .16, slow: .4, fast: 17, ds: .12, df: .2 }); yield* noise(o, r, { lo: 2800, hi: 13000, g: .16, slow: .5, fast: 29, ds: .12, df: .22 }); yield* bubbles(o, r, { rate: 300, f0: 900, f1: 7000, g: .09, rise: .12, tilt: 0, spread: .9 }); } },
    nagare: { bus: 2, bus2: 3, sec: 14.9, ch: 1, g: dB(-8), make: function* (o, r) { // 弱い流れ2本（同じ材料の別の場所を使う）
      yield* noise(o, r, { lo: 400, hi: 2400, g: .05, slow: .5, fast: 13, ds: .3, df: .6 }); yield* bubbles(o, r, { rate: 190, f0: 500, f1: 4200, g: .2, rise: .2, tilt: .05, spread: .9 }); } },
    sarasara: { bus: 4, sec: 15.7, ch: 2, g: dB(-8), make: function* (o, r) {      // 湯樋の浅い湯
      yield* noise(o, r, { lo: 900, hi: 5000, g: .06, slow: .35, fast: 9, ds: .4, df: .5 }); yield* bubbles(o, r, { rate: 130, f0: 550, f1: 4800, g: .2, rise: .25, tilt: .05, spread: .95, slow: .8, ds: .7 }); yield* bubbles(o, r, { rate: 8, f0: 380, f1: 1100, g: .17, rise: .35, tilt: .3, spread: .9, slow: 1.1, ds: .9 }); } },
    yudamari: { bus: 5, sec: 10.9, ch: 2, g: dB(-17), make: function* (o, r) {      // 源泉池の湯面（泡は GRAIN で1つずつ）
      yield* noise(o, r, { lo: 120, hi: 700, g: .12, slow: .4, fast: 4, ds: .4, df: .5, pink: .6 }); yield* bubbles(o, r, { rate: 30, f0: 350, f1: 2200, g: .10, rise: .3, tilt: .15, spread: 1 }); } },
    kaze: { bus: 6, sec: 17.3, ch: 2, g: dB(-24), make: function* (o, r) {          // 弱い風
      yield* noise(o, r, { lo: 90, hi: 380, g: .5, slow: .22, fast: .9, ds: .8, df: .3, pink: .7 }); yield* noise(o, r, { lo: 500, hi: 1500, g: .05, slow: .3, fast: 1.3, ds: 1, df: .4 }); } },
    machi: { bus: 7, sec: 16.1, ch: 2, g: dB(-23), make: function* (o, r) {         // 昼の遠い環境音。声に聞こえないよう、声の高さの山や音節の速さのゆらぎは入れない
      yield* noise(o, r, { lo: 70, hi: 240, g: .5, slow: .15, fast: .5, ds: .3, df: .2, pink: .5 }); } },
  };
  const NAMES = Object.keys(LAYERS), RMS = .1;
  function* makeLayer(name, seed = 1) { // → [左, 右] または [1本]
    const L = LAYERS[name], out = []; let e = 0;
    for (let c = 0; c < L.ch; c++) { const o = new Float32Array(L.sec * SR | 0); yield* L.make(o, rng(seed * 7919 + NAMES.indexOf(name) * 101 + c * 17 + 1)); for (const v of o) e += v * v; out.push(o); yield; }
    const k = RMS / Math.sqrt(e / L.ch / out[0].length); for (const o of out) { for (let i = 0; i < o.length; i++) o[i] *= k; yield; } return out;
  }
  // 源泉の「ぽこっ」。1粒に1〜4個の泡。粒ごとに高さ・長さ・左右がちがう
  const NG = 36, GRAIN_G = dB(-13);
  function makeGrain(k, seed = 1) {
    const r = rng(seed * 6151 + k * 37 + 5), n = 1 + (r() * r() * 4 | 0), L = new Float32Array(SR * .42 | 0), R = new Float32Array(L.length), base = 150 * 5 ** (r() ** 1.2), p = r() * 1.2 - .6, gl = Math.cos((p + 1) * Math.PI / 4), gr = Math.sin((p + 1) * Math.PI / 4); let t0 = .004, pk = 0;
    for (let j = 0; j < n; j++) {
      const f = base * (.8 + .7 * r()), T = .035 + .075 * r() * (300 / f) ** .4, up = .15 + .65 * r(), a = j ? .3 + .5 * r() : 1, i0 = t0 * SR | 0, m = Math.min(L.length - i0, T * 1.6 * SR | 0); let ph = 0, lp = 0;
      for (let i = 0; i < m; i++) { const u = i / SR / T; ph += TAU * f * (1 + up * u * u) / SR; const sp = (r() * 2 - 1); lp += .12 * (sp - lp); const v = a * (Math.min(1, u * 9) * Math.exp(-3.2 * u) * (Math.sin(ph) + .18 * Math.sin(2 * ph)) + .25 * lp * Math.exp(-9 * u)) * Math.min(1, (m - i) / 160); L[i0 + i] += v * gl; R[i0 + i] += v * gr; }
      t0 += T * (.5 + 1.1 * r());
    }
    for (let i = 0; i < L.length; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < L.length; i++) { L[i] /= pk; R[i] /= pk; } return [L, R];
  }

  // 足音1つ：石は低い「コッ」と短いざらつき、木は板が鳴る「コト」。計算で作る（形は推定）。最大値を1にそろえる
  const ASHI = .085; let migi = false;
  function makeAshi(kind, seed = 1) { const r = rng(seed * 131 + (kind === 'ki' ? 7 : 3)), n = SR * (kind === 'ki' ? .20 : .11) | 0, o = new Float32Array(n), ki = kind === 'ki', M = ki ? [[150 + 25 * r(), 1, .045], [310 + 60 * r(), .55, .032], [640 + 120 * r(), .22, .016]] : [[125 + 25 * r(), .8, .016], [420 + 90 * r(), .35, .008]], f1 = filt('lp', ki ? 1500 : 2900, -3, SR), f2 = filt('hp', ki ? 180 : 420, -3, SR), t2 = ki ? .034 + .012 * r() : .020 + .008 * r(); let pk = 0;
    for (let i = 0; i < n; i++) { const t = i / SR; let v = 0; for (const [f, a, d] of M) { v += a * Math.sin(TAU * f * t) * Math.exp(-t / d); if (t > t2) v += .45 * a * Math.sin(TAU * f * 1.07 * (t - t2)) * Math.exp(-(t - t2) / d); } const w = f2(f1(r() * 2 - 1)); v += w * (ki ? .55 : 1.5) * (Math.exp(-t / (ki ? .006 : .010)) + (t > t2 ? .5 * Math.exp(-(t - t2) / .012) : 0)); o[i] = v * Math.min(1, i / 40) * Math.min(1, (n - i) / 300); pk = Math.max(pk, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] /= pk; return o; }

  // ───── 位置から、各音源の大きさ・こもり・左右を決める ─────
  const BUS = [ // r0＝この距離までは弱まらない目安(m)
    { x: -3, z: 28, r0: 4.5 }, { x: 5.4, z: 22.5, r0: 2.5 }, { x: .7, z: 24, r0: 2 }, { x: 2.9, z: 24, r0: 2 }, { hi: 1, r0: 2 }, { x: -3, z: -28, r0: 4 }, { amb: 1 }, { amb: 1 }];
  const HI = { n: 7, x0: -4.26, x1: 2.72, z0: -22, z1: 16 }, TARGET = .15, BASE = 1.35;   // BASE＝全体の大きさ、TARGET＝近くで重なったときの上限
  const busP = BUS.map(() => 0); for (const n of NAMES) { const L = LAYERS[n]; busP[L.bus] += (L.g * RMS) ** 2; if (L.bus2) busP[L.bus2] += (L.g * RMS) ** 2; }
  const newMix = () => ({ master: 1, bus: BUS.map(() => ({ g: 0, fc: 16000, pan: 0 })) });
  function mixAt(p, night, m = newMix()) {
    const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); let P = 0;
    for (let i = 0; i < BUS.length; i++) {
      const b = BUS[i], o = m.bus[i];
      if (b.amb) { o.g = i === 6 ? (night ? .6 : 1) : night ? 0 : 1; o.fc = 16000; o.pan = 0; }
      else {
        const dx = (b.hi ? cl(p.x, HI.x0, HI.x1) : b.x) - p.x, dz = (b.hi ? cl(p.z, HI.z0, HI.z1) : b.z) - p.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, 1.2), right = (dz * sy - dx * cy) / d, front = (dx * sy + dz * cy) / d;   // 右＝(-cos yaw, sin yaw)
        // 点の音源は距離2倍で約-6dB、長い湯樋は近くで約-3dB・遠くで約-6dB
        o.g = b.hi ? (1 + (d / b.r0) ** 2) ** -.25 * (1 + (d / 14) ** 2) ** -.25 : 1 / Math.sqrt(1 + (d / b.r0) ** 2);
        o.fc = 15000 / (1 + d / 14) ** 1.35 * (1 - .3 * Math.max(0, -front)); o.pan = cl(right * .85 * dh / (dh + 1.5), -.85, .85);  // 真後ろは少しこもらせる
      }
      P += busP[i] * o.g * o.g;
    }
    m.master = Math.min(BASE, TARGET / Math.sqrt(P)); return m;
  }

  // ───── いつ・材料のどこを鳴らすか ─────  材料をそのまま輪にせず、毎回ちがう場所を5〜8秒ずつ切り出して重ねつなぐ（決まった周期を作らない）
  const FADE = 1.1, SILENT = .002;
  function makeScheduler(seed) {
    const r = rng(seed), tr = []; for (const n of NAMES) { tr.push({ n, bus: LAYERS[n].bus, t: 0 }); if (LAYERS[n].bus2) tr.push({ n, bus: LAYERS[n].bus2, t: 0 }); } let tg = 0, burst = 0;
    return {
      tracks: tr,
      next(now, aheadL, aheadG, mix, ready, emit) {
        for (const q of tr) { if (!ready(q.n) || mix.bus[q.bus].g * mix.master * LAYERS[q.n].g < SILENT) continue; if (q.t < now) q.t = now + .03;
          while (q.t < now + aheadL) { const dur = 5 + 3 * r(), rate = .94 + .12 * r(); emit({ n: q.n, bus: q.bus, t: q.t, dur, rate, off: r() * (LAYERS[q.n].sec - dur * rate - .05), g: LAYERS[q.n].g, fade: FADE }); q.t += dur - FADE; } }
        if (tg < now) tg = now + .05;
        if (!ready('grain') || mix.bus[5].g * mix.master < .02) return;
        while (tg < now + aheadG) { const k = r() * NG | 0; emit({ n: 'grain', k, bus: 5, t: tg, dur: .42, rate: .75 + .55 * r(), off: 0, g: GRAIN_G * dB(-20 * r() ** 1.3), fade: 0 }); if (burst > 0) { burst--; tg += .05 + .13 * r(); } else { if (r() < .22) burst = 2 + r() * 5 | 0; tg += -.27 * Math.log(1 - r() * .98) + .03; } }   // ときどき続けて湧き、ときどき間があく
      } };
  }
  // 音割れ防止：0.7 までは何も変えず、超えた分だけ丸め、0.97 を超えない
  const LIM_IN = 3, limit = x => { const a = Math.abs(x), y = a < .7 ? a : .7 + .27 * Math.tanh((a - .7) / .27); return x < 0 ? -y : y; };
  const limCurve = () => Float32Array.from({ length: 4097 }, (_, i) => limit((i / 2048 - 1) * LIM_IN));
  const TC = .12;   // 位置が変わったときに音が追いつく速さ（秒）
  const core = { SR, LAYERS, NAMES, NG, RMS, BUS, HI, makeLayer, makeGrain, makeAshi, ASHI, mixAt, newMix, makeScheduler, coef, limit, limCurve, LIM_IN, TC, FADE };

  // ───── ブラウザでの再生 ─────
  let ctx = null, wanted = false, muted = false, night = false, vol = .8, bus, master, user, sched, timer = 0, sleepT = 0, building = false, lastT = -1, live = 0, peak = 0;
  const L = { x: 0, z: 40, yaw: Math.PI }, mix = newMix(), sent = BUS.map(() => ({ g: -1, fc: -1, pan: 9 })), buf = {}, seed = Math.random() * 1e9 | 0; let sentM = -1, fUp, fDn;
  const audible = () => wanted && !muted && !document.hidden;
  const toBuf = a => { const b = ctx.createBuffer(a.length, a[0].length, SR); a.forEach((d, c) => b.getChannelData(c).set(d)); return b; };
  function graph() {
    user = ctx.createGain(); user.gain.value = 0; const pre = ctx.createGain(), sh = ctx.createWaveShaper(); pre.gain.value = 1 / LIM_IN; sh.curve = limCurve(); master = ctx.createGain(); master.connect(pre); pre.connect(sh); sh.connect(user); user.connect(ctx.destination);
    bus = BUS.map(b => { const g = ctx.createGain(); if (b.amb) { g.connect(master); return { g, in: g }; } const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.connect(g); let p = null; if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); g.connect(p); p.connect(master); } else g.connect(master); return { g, f, p, in: f }; });
    const N = 33; fUp = Float32Array.from({ length: N }, (_, i) => Math.sin(i / (N - 1) * Math.PI / 2)); fDn = fUp.slice().reverse();
  }
  const set = (p, v, first, tc = TC) => first ? p.setValueAtTime(v, ctx.currentTime) : p.setTargetAtTime(v, ctx.currentTime, tc);
  function push(first) { // 変わった分だけ送る
    mixAt(L, night, mix); if (first || Math.abs(mix.master - sentM) > .004) set(master.gain, sentM = mix.master, first);
    for (let i = 0; i < bus.length; i++) { const m = mix.bus[i], s = sent[i], b = bus[i]; if (first || Math.abs(m.g - s.g) > .012 * m.g + 1e-5) { set(b.g.gain, s.g = m.g, first, b.f ? TC : 1); } if (!b.f) continue; if (first || Math.abs(m.fc - s.fc) > .02 * m.fc) set(b.f.frequency, s.fc = m.fc, first); if (b.p && (first || Math.abs(m.pan - s.pan) > .012)) set(b.p.pan, s.pan = m.pan, first); }
  }
  function play(e) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = Math.max(e.t, ctx.currentTime + .01); s.buffer = e.n === 'grain' ? buf.grain[e.k] : buf[e.n]; s.playbackRate.value = e.rate; s.connect(g); g.connect(bus[e.bus].in);
    if (e.fade) { g.gain.setValueAtTime(0, 0); g.gain.setValueCurveAtTime(fUp.map(v => v * e.g), t, e.fade); g.gain.setValueCurveAtTime(fDn.map(v => v * e.g), t + e.dur - e.fade - .005, e.fade); s.start(t, e.off, e.dur * e.rate); } else { g.gain.value = e.g; s.start(t); }
    peak = Math.max(peak, ++live); s.onended = () => { live--; s.disconnect(); g.disconnect(); };
  }
  const ready = n => !!buf[n];
  const tick = () => { if (!ctx || ctx.state !== 'running') return; push(false); sched.next(ctx.currentTime, 2.5, .9, mix, ready, play); };
  function build() { // 画面が止まらないよう、1回あたり約5ミリ秒ずつ作る。近くで鳴る層から先に作る
    if (building) return; building = true; const now = () => performance.now(), v = n => mix.bus[LAYERS[n].bus].g * LAYERS[n].g, todo = NAMES.slice().sort((a, b) => v(b) - v(a)); let it = null, cur, k = 0; const gr = [];
    const step = () => { const t = now(); try { while (now() - t < 5) { if (it) { const q = it.next(); if (q.done) { buf[cur] = toBuf(q.value); it = null; } } else if (todo.length) { cur = todo.shift(); it = makeLayer(cur, seed % 1000 + 1); } else if (k < NG) gr.push(toBuf(makeGrain(k++, seed % 1000 + 1))); else { buf.grain = gr; return; } } } catch (e) { console.warn('Oto:', e); return; } setTimeout(step, 4); }; step();
  }
  function apply() { // 鳴らす／止めるを、今の状態（開始・消音・画面が見えているか）に合わせる
    if (!ctx) return; clearTimeout(sleepT);
    const t = ctx.currentTime, g = user.gain; if (audible()) { { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } g.setTargetAtTime(vol, t, .25); if (!timer) timer = setInterval(tick, 200); tick(); }
    else { g.setTargetAtTime(0, t, .06); const off = () => { clearInterval(timer); timer = 0; if (ctx.state === 'running') { const p = ctx.suspend(); if (p && p.catch) p.catch(() => {}); } }; if (document.hidden) off(); else sleepT = setTimeout(() => { if (!audible()) off(); }, 400); }
  }
  const Oto = {
    core,
    /** 画面を押したイベントの中で呼ぶ。鳴らせない環境なら false */
    start() {
      try {
        wanted = true;
        if (!ctx) {
          const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false; ctx = new AC({ latencyHint: 'playback' }); graph(); sched = makeScheduler(seed); push(true);
          const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0);   // iPhone は、押した瞬間に何か鳴らすと以後の音が許可される
          document.addEventListener('visibilitychange', apply); root.addEventListener('pagehide', () => { try { ctx.suspend(); } catch (e) {} }); root.addEventListener('pageshow', apply);
          for (const n of ['touchend', 'click', 'keydown']) root.addEventListener(n, () => { if (audible() && ctx.state !== 'running') apply(); }, { passive: true });   // 電話などで止められたあと、次に押したときに戻す
          ctx.onstatechange = () => { if (ctx.state === 'running') tick(); }; build();
        }
        apply(); return true;
      } catch (e) { console.warn('Oto:', e); return false; }
    },
    stop() { wanted = false; apply(); },
    /** 毎コマ呼んでよい。値を覚えるだけで、音への反映は1秒に最大15回 */
    setListener(p) { L.x = p.x; L.z = p.z; L.yaw = p.yaw; if (!timer) return; const t = ctx.currentTime; if (t - lastT > .066 || t < lastT) { lastT = t; push(false); } },
    setMuted(b) { b = !!b; if (b === muted) return; muted = b; apply(); },
    /** 足音を1つ鳴らす。kind='ki'（木の床・階段）か 'ishi'（石畳・道）、g=強さ。湯の音より小さくする */
    ashioto(kind, g = 1) { if (!ctx || ctx.state !== 'running' || !audible()) return; const A = buf.ashi ??= { ki: [0, 1, 2, 3].map(i => toBuf([makeAshi('ki', seed % 997 + i)])), ishi: [0, 1, 2, 3].map(i => toBuf([makeAshi('ishi', seed % 997 + i + 9)])) }, s = ctx.createBufferSource(), v = ctx.createGain(); migi = !migi; s.buffer = A[kind][Math.random() * 4 | 0]; s.playbackRate.value = .92 + .16 * Math.random(); v.gain.value = ASHI * g * (.72 + .45 * Math.random()); s.connect(v); let p = null; if (ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = (migi ? 1 : -1) * (.10 + .10 * Math.random()); v.connect(p); p.connect(user); } else v.connect(user); s.start(); s.onended = () => { s.disconnect(); v.disconnect(); p?.disconnect(); }; },
    setNight(b) { night = !!b; if (timer) push(false); },
    setVolume(v) { vol = cl(+v || 0, 0, 1); if (ctx && audible()) user.gain.setTargetAtTime(vol, ctx.currentTime, .08); },
    /** 確認用：状態と、いま鳴っている部品の数 */
    info() { return { state: ctx ? ctx.state : 'none', muted, night, volume: vol, ready: Object.keys(buf), playing: live, peakPlaying: peak, fixedNodes: bus ? 4 + bus.reduce((a, b) => a + 1 + !!b.f + !!b.p, 0) : 0, mix }; },
  };
  root.Oto = Oto;
})(typeof window !== 'undefined' ? window : globalThis);
