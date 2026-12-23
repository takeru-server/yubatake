// 近い所から読み込む仕組み（どの店・売店・自販機でも使える共通の部品）
// 近づいたら裏で読み、読み終わるまでは今の絵を見せ、そろったら約0.5秒でなじませて切り替える。離れたら描くのをやめて、今の絵に戻す。読めなければ、今の絵のまま
// 使い方：const c = chikaku({ camera });  c.toroku({ id, kyori: p => 距離(m), yomu: async () => mono })
//   mono = { dasu(k) … 細かい形を出す割合 k（0＝描かない、1＝全部）, mae(b) … 前の絵を b=true で見せる・false で隠す, suteru() … 描く物を手放す }
// 距離の決まり（m）。出す距離と消す距離を変えてあるのは、境目で行き来したときに、ちらちら切り替わらないため
export const KYORI = { yomu: 24, dasu: 20, kesu: 25 }, NAJIMU = 500, MATSU = 60e3;
export function chikaku({ camera, kyori = KYORI, najimu = NAJIMU, ima = () => performance.now(), saidai = 4, kankaku = 250, saisho = 3 }) {
  const L = []; let yomi = null, id = 0;
  const kiroku = m => ({ id: m.id, jotai: m.jotai, k: m.k, kai: m.kai });
  // 読むのは1つずつ、近い物から。失敗したら1分あけて、全部で3回まで試す
  async function yomu(m) { yomi = m; m.jotai = 'yomi'; try { m.mono = await m.o.yomu(); m.jotai = 'aru'; m.kai = 0; } catch (e) { m.jotai = 'mada'; m.kai++; m.tsugi = ima() + MATSU; console.warn(`chikaku.js：${m.id} が読めないので、前の絵のまま（${m.kai}回目）`, e); } finally { yomi = null; } }
  function miru() { const p = camera.position, t = ima(); let tsugi = null; for (const m of L) { m.d = m.o.kyori(p); if (m.jotai === 'mada' && m.d < kyori.yomu && m.kai < saisho && t >= m.tsugi && (!tsugi || m.d < tsugi.d)) tsugi = m;
      if (m.jotai === 'aru') { if (!m.deru && m.d < kyori.dasu) { m.deru = true; m.t = t; } else if (m.deru && m.d > kyori.kesu) { m.deru = false; m.t = t; m.mono.mae(true); m.maeAri = true; } } }
    if (tsugi && !yomi) yomu(tsugi);
    const a = L.filter(m => m.jotai === 'aru'); if (a.length > saidai) { const m = a.filter(m => !m.deru && !m.k).sort((x, y) => y.d - x.d)[0]; if (m && m.d > kyori.kesu * 1.6) { m.mono.suteru(); m.mono = null; m.jotai = 'mada'; } } }
  // なじませる：細かい形を網点で少しずつ出し、出きってから前の絵を隠す。戻すときは、前の絵を先に出す
  function susumu() { const t = ima(); for (const m of L) { if (m.jotai !== 'aru') continue; const k0 = m.k, q = Math.min(1, Math.max(0, (t - m.t) / najimu)), k = m.deru ? Math.max(k0, q) : Math.min(k0, 1 - q); if (k !== k0) { m.k = k; m.mono.dasu(k); } if (m.deru && k === 1 && m.maeAri) { m.mono.mae(false); m.maeAri = false; } } }
  const c = { toroku(o) { L.push({ o, id: o.id, jotai: 'mada', k: 0, kai: 0, tsugi: 0, t: 0, deru: false, maeAri: true, d: 1e9 }); return c; }, miru, susumu, get jotai() { return L.map(kiroku); }, ugokasu() { if (id) return c; const f = () => { if (typeof document === 'undefined' || !document.hidden) miru(); susumu(); const ugoki = L.some(m => m.jotai === 'aru' && m.k !== (m.deru ? 1 : 0)); id = setTimeout(f, ugoki ? 16 : kankaku); }; f(); return c; }, tomeru() { clearTimeout(id); id = 0; } };
  return c; }

/** 枠 F（o=原点, e=右向き）の中の座標 [s, y, d] に直す */
export const naka = (F, x, y, z) => { const a = x - F.o[0], b = z - F.o[2]; return [a * F.e[0] + b * F.e[1], y - F.o[1], b * F.e[0] - a * F.e[1]]; };
/** 正面の壁（s=a〜b, d=0）までの距離 */
export const shomen = (F, a, b, y = 1.5) => p => { const [s, h, d] = naka(F, p.x, p.y, p.z); return Math.hypot(Math.max(a - s, 0, s - b), h - y, d); };

/** 前の絵の片づけ：画面にまとめて置いてある形のうち、箱 kesu の中に3つの角が全部入る三角形だけを、つぶして見えなくする（元に戻せる）。箱 nokosu の中の物は残す
 *  箱＝[s0, s1, y0, y1, d0, d1]。描く回数は増えない。探すのは少しずつ（1回 ms ミリ秒まで）なので、歩いている間に画面が止まらない */
export async function sagasu(scene, F, kesu, nokosu = [], { ms = 4, yasumu = () => new Promise(r => setTimeout(r, 0)), ima = () => performance.now(), nozoku = () => false } = {}) {
  const E = .004, hairu = (B, s, y, d) => s > B[0] + E && s < B[1] - E && y > B[2] && y < B[3] && d > B[4] + E && d < B[5], R = [], O = [];
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const B of kesu) for (const s of [B[0], B[1]]) for (const d of [B[4], B[5]]) { const x = F.o[0] + F.e[0] * s - F.e[1] * d, z = F.o[2] + F.e[1] * s + F.e[0] * d; mn[0] = Math.min(mn[0], x); mx[0] = Math.max(mx[0], x); mn[2] = Math.min(mn[2], z); mx[2] = Math.max(mx[2], z); mn[1] = Math.min(mn[1], F.o[1] + B[2]); mx[1] = Math.max(mx[1], F.o[1] + B[3]); }
  scene.traverse(o => { const g = o.geometry, p = g?.attributes?.position; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !p || g.index && !g.userData.sakuin || p.isInterleavedBufferAttribute || !(p.array instanceof Float32Array) || nozoku(o)) return; const m = o.matrixWorld.elements; if (m[0] !== 1 || m[5] !== 1 || m[10] !== 1 || m[12] || m[13] || m[14]) return; const b = g.boundingSphere; if (b && b.radius > 0) for (let k = 0; k < 3; k++) { const c = b.center.getComponent(k); if (c + b.radius < mn[k] || c - b.radius > mx[k]) return; } O.push(g); });
  let t = ima(); for (const g of new Set(O)) { const p = g.attributes.position, a = p.array, ix = g.index, I = ix?.array, L = [], M = ix ? I.length * 3 : a.length, at = k => ix ? I[k] * 3 : k * 3;   /* ix＝点を番号で使い回す形（yose.js の sakuin）。その時は、点ではなく番号のほうをつぶす */ for (let i = 0; i + 8 < M; i += 9) { const t0 = i / 3;
      if (!(i % 9000) && ima() - t > ms) { await yasumu(); t = ima(); }
      const i0 = at(t0), x = a[i0], y = a[i0 + 1], z = a[i0 + 2]; if (x < mn[0] || x > mx[0] || y < mn[1] || y > mx[1] || z < mn[2] || z > mx[2]) continue;
      const q = [0, 1, 2].map(k => { const j = at(t0 + k); return naka(F, a[j], a[j + 1], a[j + 2]); }); if (kesu.some(B => q.every(v => hairu(B, ...v))) && !nokosu.some(B => q.every(v => v[0] > B[0] && v[0] < B[1] && v[1] > B[2] && v[1] < B[3] && v[2] > B[4] && v[2] < B[5]))) L.push(ix ? t0 : i); }
    if (L.length) R.push(ix ? { p: ix, L, n: 3, moto: Uint32Array.from(L.flatMap(i => [...I.subarray(i, i + 3)])) } : { p, L, n: 9, moto: Float32Array.from(L.flatMap(i => [...a.subarray(i, i + 9)])) }); }
  let ima_ = true; return { n: R.reduce((s, r) => s + r.L.length, 0), kazu: R.length, miseru(b) { if (b === ima_) return; ima_ = b; for (const { p, L, n, moto } of R) { const a = p.array, w = n / 3; L.forEach((i, k) => { for (let j = 0; j < n; j++) a[i + j] = b ? moto[k * n + j] : moto[k * n + j % w]; }); for (let k = 0; k < L.length;) { let e = k; while (e + 1 < L.length && L[e + 1] - L[e] <= 900) e++; p.addUpdateRange?.(L[k], L[e] + n - L[k]); k = e + 1; } p.needsUpdate = true; } } }; }
