// 鬼ごっこのつなぎ方。どれも同じ形（okuru・tojiru）の物を返すので、oni.js の呼び先を替えるだけで取り替えられる
/** 同じ機械・同じブラウザの中の画面どうしだけをつなぐ（試し用。外へは何も送らない） */
export function konoNaka(heya, uke, jotai = () => { }) { const c = new BroadcastChannel('yubatake-oni-' + heya); c.onmessage = e => uke(e.data); jotai('tsunagatta'); return { okuru: m => c.postMessage(m), tojiru: () => c.close() }; }

/** 離れた人とつなぐ（WebRTC の P2P）。最初に相手を見つける時だけ、PeerJS の無料サーバーを使う（渡るのは部屋の名前から作った番号と、つなぐための情報。名前と位置は渡らない）
 *  部屋で最初の1人が「真ん中」になり、ほかの人は真ん中とだけつながる。真ん中は、受け取った物をほかの人へ回す。真ん中が抜けたら、残りの人がなり直す */
export function toku(heya, uke, jotai = () => { }, { WS = globalThis.WebSocket, RTC = globalThis.RTCPeerConnection, sa = 'wss://0.peerjs.com/peerjs', hayasa = 1 } = {}) {
  const MANNAKA = 'yubatake-oni-' + heya, rnd = () => Math.random().toString(36).slice(2, 12), ice = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }, NIN = 7;
  let ws = null, boku = false, owari = false, dan = 0, dame = 0, sin = 0; const sen = new Map();   // sen=つながっている相手（番号→線）。真ん中なら全員、ほかの人なら真ん中の1本だけ。dan=つなぎ直した回数（古い知らせを捨てる）
  const nuke = L => { if (!L || L.owari) return; L.owari = true; clearTimeout(L.t); if (sen.get(L.dst) === L) sen.delete(L.dst); try { L.pc.close(); } catch { } if (boku && L.id) { const m = { k: 'bai', id: L.id }; uke(m); mawasu(m, L); } if (!boku && !owari) naosu(); };
  const naosu = () => { clearTimeout(sin); if (owari) return; dan++; for (const L of [...sen.values()]) { L.owari = true; clearTimeout(L.t); try { L.pc.close(); } catch { } } sen.clear(); try { ws?.close(); } catch { } ws = null; boku = false; dame++; jotai(dame > 5 ? 'dame' : 'tsunagichu'); sin = setTimeout(hajime, Math.min(6000, 300 + 500 * dame + Math.random() * 700) * hayasa); };
  const dasu = (L, s, hayai) => { const c = hayai ? L.c[1] : L.c[0]; if (c.readyState === 'open' && c.bufferedAmount < 65536) try { c.send(s); } catch { } };
  const mawasu = (m, kara) => { const s = JSON.stringify(m); for (const L of sen.values()) if (L !== kara) dasu(L, s, m.k === 'pos'); };
  const tegami = (type, dst, payload) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); };
  function tsukuru(dst, cid) { const pc = new RTC(ice), L = { dst, cid, pc, id: null, mati: [], owari: false }; sen.set(dst, L); L.c = [pc.createDataChannel('t', { negotiated: true, id: 0 }), pc.createDataChannel('p', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 })];   // 1本目=必ず届く線、2本目=位置用（遅れた分は捨てる線）
    for (const c of L.c) { c.onmessage = e => { if (L.owari || typeof e.data !== 'string' || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m.id !== 'string') return; if (boku) { L.id ??= m.id; if (m.id !== L.id) return; /* ほかの人のふりはできない */ mawasu(m, L); if (m.k === 'bai') L.id = null; } uke(m); }; c.onclose = () => nuke(L); }
    L.c[0].onopen = () => { clearTimeout(L.t); dame = 0; jotai('tsunagatta'); if (!boku) { const w = ws; ws = null; try { w?.close(); } catch { } } };   // つながったら、見つけるためのサーバーからは離れる（真ん中だけ残る）
    pc.onicecandidate = e => { if (e.candidate) tegami('CANDIDATE', dst, { candidate: e.candidate, type: 'data', connectionId: cid }); }; pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) nuke(L); }; L.t = setTimeout(() => nuke(L), 15000 * hayasa); return L; }
  async function todoku(m) { const p = m.payload; if (m.type === 'EXPIRE' || m.type === 'LEAVE') { const L = sen.get(m.src); if (L && L.c[0].readyState !== 'open') nuke(L); return; }
    if (typeof m.src !== 'string' || !p || typeof p !== 'object') return; let L = sen.get(m.src);
    try { if (m.type === 'OFFER' && boku) { if (L) nuke(L); if (sen.size >= NIN) return; L = tsukuru(m.src, p.connectionId); await L.pc.setRemoteDescription(p.sdp); await L.pc.setLocalDescription(await L.pc.createAnswer()); tegami('ANSWER', m.src, { sdp: L.pc.localDescription, type: 'data', connectionId: p.connectionId }); }
      else if (m.type === 'ANSWER' && L && !boku && p.connectionId === L.cid) await L.pc.setRemoteDescription(p.sdp);
      else if (m.type === 'CANDIDATE' && L && p.connectionId === L.cid) { if (!L.pc.remoteDescription) { if (L.mati.length < 40) L.mati.push(p.candidate); return; } await L.pc.addIceCandidate(p.candidate); return; } else return;
      for (const c of L.mati.splice(0)) await L.pc.addIceCandidate(c); } catch (e) { console.warn('つなぐ途中で失敗', e); if (L && L.c[0].readyState !== 'open') nuke(L); } }
  function akeru(id, hiraita, toru) { const d = dan, w = ws = new WS(`${sa}?key=peerjs&id=${encodeURIComponent(id)}&token=${rnd()}&version=1.5.4`); let ok = false; const hb = setInterval(() => { if (w.readyState === 1) w.send('{"type":"HEARTBEAT"}'); }, 5000), t = setTimeout(() => { if (!ok) w.close(); }, 10000 * hayasa);
    w.onmessage = e => { if (d !== dan) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.type === 'OPEN') { ok = true; hiraita(); } else if (m.type === 'ID-TAKEN') { ok = true; ws = null; w.close(); toru(); } else if (m.type === 'ERROR' || m.type === 'INVALID-KEY') w.close(); else todoku(m); };
    w.onclose = () => { clearInterval(hb); clearTimeout(t); if (d !== dan || owari || ws !== w) return; ws = null; if (boku && [...sen.values()].some(L => L.c[0].readyState === 'open')) sin = setTimeout(() => { if (d === dan) akeru(MANNAKA, () => { }, naosu); }, 3000 * hayasa); /* 真ん中は、今の相手を切らずに受付だけ開き直す */ else naosu(); }; }
  function hajime() { if (owari) return; jotai(dame > 5 ? 'dame' : 'tsunagichu'); akeru(MANNAKA, () => { boku = true; dame = 0; jotai('tsunagatta'); }, () => akeru('yubatake-' + rnd() + rnd(), async () => { const L = tsukuru(MANNAKA, 'dc_' + rnd()); try { await L.pc.setLocalDescription(await L.pc.createOffer()); tegami('OFFER', MANNAKA, { sdp: L.pc.localDescription, type: 'data', connectionId: L.cid, label: L.cid, serialization: 'raw', reliable: true }); } catch { nuke(L); } }, naosu)); }
  hajime();
  return { okuru: m => mawasu(m, null), tojiru() { owari = true; clearTimeout(sin); for (const L of [...sen.values()]) nuke(L); try { ws?.close(); } catch { } }, get mannaka() { return boku; }, get kazu() { return [...sen.values()].filter(L => L.c[0].readyState === 'open').length; } };
}
