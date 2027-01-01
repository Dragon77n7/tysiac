// Silnik doradcy do Tysiąca. Karta = kolor*6 + figura; kolory: 0 ♠40, 1 ♣60, 2 ♦80, 3 ♥100; figury: 0=9, 1=W, 2=D, 3=K, 4=10, 5=A.
// Gracze: 0 = ja, 1 = następny po mnie (z lewej), 2 = z prawej. Zbiory kart to maski 24-bitowe.
const TYS = (() => {
  'use strict';
  const PKT = [0, 2, 3, 4, 10, 11], MELD = [40, 60, 80, 100], WSZ = (1 << 24) - 1, KOL = (s) => 63 << (s * 6);
  const ile = (m) => { m -= (m >>> 1) & 0x55555555; m = (m & 0x33333333) + ((m >>> 2) & 0x33333333); return (((m + (m >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
  const lista = (m) => { const l = []; for (let c = 0; c < 24; c++) if (m >> c & 1) l.push(c); return l; };
  const maska = (l) => l.reduce((a, c) => a | 1 << c, 0), pkt = (m) => lista(m).reduce((a, c) => a + PKT[c % 6], 0);
  const ZAS = { przebij: true, atut: true, pierwszy: true };
  const wyzsze = (c) => KOL(c / 6 | 0) & ~((2 << c) - 1); // karty tego samego koloru starsze od c
  /** Co wolno zagrać: r – ręka, l – karty leżące na stole po kolei, at – atut (−1 brak). */
  function wolno(r, l, at, z = ZAS) {
    if (!l.length) return r; const s = l[0] / 6 | 0; let b = l[0]; for (const c of l) if (bije(c, b, at)) b = c;
    const w = r & KOL(s), bs = b / 6 | 0;
    if (w) { if (bs !== s || !z.przebij) return w; return w & wyzsze(b) || w; }
    if (at >= 0 && z.atut) { const a = r & KOL(at); if (a) return bs === at && z.przebij ? a & wyzsze(b) || a : a; }
    return r;
  }
  const bije = (c, b, at) => { const s = c / 6 | 0, t = b / 6 | 0; return s === t ? c > b : s === at; };
  // ── dokładne rozwiązanie rozdania przy odkrytych kartach: ile punktów dobierze jeszcze rozgrywający d (dwaj pozostali grają przeciw)
  const N = 1 << 17, TK = new Int32Array(N), TG = new Int32Array(N), LO = new Int16Array(N), HI = new Int16Array(N); let gen = 0, d = 0, Z = ZAS; const H = [0, 0, 0]; let wezly = 0;
  const KOLEJ = [5, 4, 3, 2, 1, 0];
  function graj(p, n, c1, c2, at, a, b) {
    let i = 0, k = 0; const a0 = a, b0 = b, R = H[p];
    if (n === 0) {
      const rem = H[0] | H[1] | H[2]; if (!rem) return 0;
      k = rem | p << 24 | (at + 1) << 26; i = Math.imul(k, 0x9E3779B1) >>> 15;
      if (TG[i] === gen && TK[i] === k) { if (LO[i] >= b) return LO[i]; if (HI[i] <= a) return HI[i]; if (LO[i] === HI[i]) return LO[i]; if (LO[i] > a) a = LO[i]; if (HI[i] < b) b = HI[i]; }
      wezly++;
    }
    let ok; if (!n) ok = R; else {
      const s = c1 / 6 | 0, best = n === 2 && bije(c2, c1, at) ? c2 : c1, w = R & KOL(s), bs = best / 6 | 0;
      if (w) ok = bs !== s || !Z.przebij ? w : w & wyzsze(best) || w;
      else { const t = at >= 0 && Z.atut ? R & KOL(at) : 0; ok = t ? (bs === at && Z.przebij ? t & wyzsze(best) || t : t) : R; }
    }
    const max = p === d; let v = max ? -1 : 9999; const q = p === 2 ? 0 : p + 1, meldOk = !n && (Z.pierwszy || (H[0] | H[1] | H[2]) !== WSZ);
    // kolejność: przegrywający oddaje tanie, wygrywający bierze drogie – dzięki temu odcina się dużo gałęzi
    const best = n === 2 && bije(c2, c1, at) ? c2 : c1;
    for (let f = 0; f < 2; f++) for (let ri = 0; ri < 6; ri++) for (let s = 3; s >= 0; s--) {
      const fig = f || !n ? KOLEJ[n ? 5 - ri : ri] : KOLEJ[ri], c = s * 6 + fig; if (!(ok >> c & 1)) continue;
      let meld = 0; if (!n) { if (meldOk && (fig === 2 || fig === 3) && R >> (s * 6 + 5 - fig) & 1) meld = MELD[s]; if ((meld || fig === 5) !== !f && (meld > 0 || fig === 5) !== !f) continue; } else if (bije(c, best, at) !== !f) continue;
      H[p] = R & ~(1 << c); let w;
      const na = meld ? s : at, zysk = max && meld ? meld : 0;
      if (n < 2) w = zysk + graj(q, n + 1, n ? c1 : c, c, na, a - zysk, b - zysk);
      else { const wyg = bije(c, best, at) ? p : best === c2 && c2 !== c1 ? (p + 2) % 3 : (p + 1) % 3, g = wyg === d ? PKT[c1 % 6] + PKT[c2 % 6] + PKT[fig] : 0; w = g + graj(wyg, 0, 0, 0, at, a - g, b - g); }
      H[p] = R;
      if (max) { if (w > v) v = w; if (v > a) a = v; } else { if (w < v) v = w; if (v < b) b = v; }
      if (a >= b) { f = 2; ri = 6; break; }
    }
    if (!n) { if (TG[i] !== gen || TK[i] !== k) { TG[i] = gen; TK[i] = k; LO[i] = 0; HI[i] = 999; } if (v < b0 && v > a0) LO[i] = HI[i] = v; else if (v >= b0) { if (v > LO[i]) LO[i] = v; } else if (v < HI[i]) HI[i] = v; }
    return v;
  }
  /** Wartość pozycji: h – trzy ręce, l – karty na stole, p – kto teraz gra. */
  function rozwiaz(h, dek, p, l, at, a = -1, b = 999, z = ZAS, nowe = true) { if (nowe) gen++; d = dek; Z = z; H[0] = h[0]; H[1] = h[1]; H[2] = h[2]; return graj(p, l.length, l[0] ?? 0, l[1] ?? 0, at, a, b); }
  // ── stan gry z zapisu zagrań
  /** r = { reka (8 kart po wymianie), dek, kontrakt, wiem: [0,m1,m2], graja: [{p,c,m}] } */
  function stan(r, z = ZAS) {
    const s = { h0: r.reka, at: -1, kto: r.dek, stol: [], stolP: [], pkt: [0, 0, 0], ban: [0, 0, 0], wiem: [0, r.wiem[1], r.wiem[2]], ile: [8, 8, 8], bylo: 0, lewy: [], meldy: [] };
    for (const { p, c, m } of r.graja) {
      const k = c / 6 | 0, f = c % 6, l = s.stol, bit = 1 << c;
      if (!l.length) { const para = f === 2 || f === 3 ? k * 6 + 5 - f : -1; if (m) { s.at = k; s.pkt[p] += MELD[k]; s.meldy.push([p, k]); if (p) s.wiem[p] |= 1 << para; } else if (para >= 0 && p && (z.pierwszy || s.bylo) && !(s.bylo >> para & 1)) s.ban[p] |= 1 << para; }
      else if (p) { let b = l[0]; for (const x of l) if (bije(x, b, s.at)) b = x; const ks = l[0] / 6 | 0, bs = b / 6 | 0; if (k !== ks) { s.ban[p] |= KOL(ks); if (s.at >= 0 && z.atut) { if (k !== s.at) s.ban[p] |= KOL(s.at); else if (z.przebij && bs === s.at && c < b) s.ban[p] |= wyzsze(b); } } else if (z.przebij && bs === ks && c < b) s.ban[p] |= wyzsze(b); }
      if (p) s.wiem[p] &= ~bit; else s.h0 &= ~bit; s.bylo |= bit; s.ile[p]--; l.push(c); s.stolP.push(p); s.kto = (p + 1) % 3;
      if (l.length === 3) { let b = 0; for (let i = 1; i < 3; i++) if (bije(l[i], l[b], s.at)) b = i; const w = s.stolP[b]; s.pkt[w] += pkt(maska(l)); s.lewy.push({ w, l: [...l], p: [...s.stolP] }); s.kto = w; s.stol = []; s.stolP = []; }
    }
    s.wolne = WSZ & ~s.h0 & ~s.bylo & ~s.wiem[1] & ~s.wiem[2]; s.koniec = s.lewy.length === 8; return s;
  }
  const los = { r: Math.random }, tasuj = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = los.r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** Losowy układ kart przeciwników zgodny ze wszystkim, co wiadomo. */
  function swiat(s) {
    let a = s.wiem[1], b = s.wiem[2]; const na = s.ile[1] - ile(a), nb = s.ile[2] - ile(b); let t1 = s.wolne & s.ban[2] & ~s.ban[1], t2 = s.wolne & s.ban[1] & ~s.ban[2], ob = s.wolne & ~t1 & ~t2;
    if (ile(t1) > na || ile(t2) > nb) { t1 = t2 = 0; ob = s.wolne; }
    a |= t1; b |= t2; const l = tasuj(lista(ob)); let k = na - ile(t1); for (const c of l) if (k-- > 0) a |= 1 << c; else b |= 1 << c; return [s.h0, a, b];
  }
  /** Siła kart rozgrywającego (szybka ocena, używana do wstępnego wyboru). */
  function sila(m) { let v = 0; for (let s = 0; s < 4; s++) { const x = m >> (s * 6) & 63, n = ile(x), A = x >> 5 & 1, T = x >> 4 & 1; if (A) v += 15; if (T) v += A ? 13 : n > 1 ? 7 : 2; if ((x & 12) === 12) v += MELD[s] + 12 + n * 3; else v += (x >> 3 & 1) * 3 + (x >> 2 & 1) * 2; if (n > 3) v += (n - 3) * 6; if (A && T && x >> 3 & 1) v += 6; } return v; }
  // prosta gra „na oko” – do szacowania własnych punktów obrońcy
  function naOko(r, l, at, dek, p, z) { const w = lista(wolno(r, l, at, z)); if (w.length === 1) return w[0]; if (!l.length) { let n = w[0], v = -99; for (const c of w) { const f = c % 6, s = c / 6 | 0, para = (f === 2 || f === 3) && r >> (s * 6 + 5 - f) & 1; const q = para ? MELD[s] + f : f === 5 ? 50 : f === 4 ? -10 : -f - (s === at ? 3 : 0); if (q > v) { v = q; n = c; } } return n; } let b = l[0]; for (const c of l) if (bije(c, b, at)) b = c; const bi = w.filter((c) => bije(c, b, at)); if (bi.length) return l.length === 2 ? bi.reduce((x, c) => PKT[c % 6] > PKT[x % 6] ? c : x) : bi.reduce((x, c) => c % 6 > x % 6 ? c : x); return w.reduce((x, c) => PKT[c % 6] < PKT[x % 6] ? c : x); }
  function dogrywka(h, p, l, at, dek, z) { h = [...h]; l = [...l]; const o = [0, 0, 0]; let g = (p - l.length + 3) % 3; while (h[0] | h[1] | h[2] || l.length) { const c = naOko(h[p], l, at, dek, p, z), f = c % 6, s = c / 6 | 0; if (!l.length && (f === 2 || f === 3) && h[p] >> (s * 6 + 5 - f) & 1 && (z.pierwszy || (h[0] | h[1] | h[2]) !== WSZ)) { at = s; o[p] += MELD[s]; } h[p] &= ~(1 << c); l.push(c); p = (p + 1) % 3; if (l.length === 3) { let b = 0; for (let i = 1; i < 3; i++) if (bije(l[i], l[b], at)) b = i; p = (g + b) % 3; o[p] += pkt(maska(l)); g = p; l = []; } } return o; }
  /** Najlepsza karta. Zwraca posortowaną listę { c, szansa, pkt, moje } i liczbę zbadanych układów. */
  function doradz(r, { ms = 1500, max = 4000, z = ZAS, licz = true } = {}) {
    const s = stan(r, z); if (s.koniec || s.kto) return null; const ruchy = lista(wolno(s.h0, s.stol, s.at, z)).map((c) => ({ c, ok: 0, pkt: 0, moje: 0 })), t = Date.now() + ms; let n = 0; const jaGram = r.dek === 0, tn = r.kontrakt - s.pkt[r.dek];
    if (ruchy.length === 1 && ms > 300) ms = 300;
    while (n < max && (n < 4 || Date.now() < t)) { let h = swiat(s); if (!jaGram) { const g = swiat(s); if (sila(g[r.dek]) > sila(h[r.dek]) && los.r() < 0.7) h = g; }
      let nowe = true; for (const q of ruchy) { const f = q.c % 6, k = q.c / 6 | 0, m = !s.stol.length && (f === 2 || f === 3) && s.h0 >> (k * 6 + 5 - f) & 1 && (z.pierwszy || s.bylo), at = m ? k : s.at, g = [s.h0 & ~(1 << q.c), h[1], h[2]], l = [...s.stol, q.c]; let zysk = m && jaGram ? MELD[k] : 0, p = 1, mj = m ? MELD[k] : 0, stol = l; if (l.length === 3) { let b = 0; for (let i = 1; i < 3; i++) if (bije(l[i], l[b], at)) b = i; p = (b + 1) % 3; if (p === r.dek) zysk += pkt(maska(l)); if (!p) mj += pkt(maska(l)); stol = []; }
        const v = zysk + rozwiaz(g, r.dek, p, stol, at, -1, 999, z, nowe); nowe = false; q.pkt += v; if (v >= tn) q.ok++; if (!jaGram && licz) q.moje += mj + dogrywka(g, p, stol, at, r.dek, z)[0]; } n++; }
    return ocen(ruchy, n, s, r, licz);
  }
  function ocen(ruchy, n, s, r, licz) { const jaGram = r.dek === 0; ruchy = ruchy.map((q) => ({ ...q, sur: { c: q.c, ok: q.ok, pkt: q.pkt, moje: q.moje } })); for (const q of ruchy) { q.szansa = q.ok / n; q.pkt = q.pkt / n + s.pkt[r.dek]; q.moje = q.moje / n + s.pkt[0]; q.u = jaGram ? q.szansa * r.kontrakt * 2 + q.pkt * 0.08 : (1 - q.szansa) * r.kontrakt + q.moje * (licz ? 1 : 0) - q.pkt * 0.15; }
    ruchy.sort((a, b) => b.u - a.u); return { ruchy, n, s };
  }
  /** Po musiku: 10 kart → co oddać komu i jaki kontrakt. */
  function oddaj(m10, min = 100, { ms = 3000, z = ZAS, ilePar = 7, max = 400 } = {}) {
    const l = lista(m10), pary = []; for (const a of l) for (const b of l) if (a < b) pary.push([a, b, sila(m10 & ~(1 << a) & ~(1 << b)) - (PKT[a % 6] + PKT[b % 6]) * 0.6]); pary.sort((a, b) => b[2] - a[2]);
    const op = pary.slice(0, ilePar).flatMap(([a, b]) => [[a, b], [b, a]]).map(([a, b]) => ({ l: a, p: b, v: [] })), poza = lista(WSZ & ~m10), t = Date.now() + ms; let n = 0;
    while (n < max && (n < 3 || Date.now() < t)) { const q = tasuj([...poza]), x = maska(q.slice(0, 7)), y = maska(q.slice(7)); for (const o of op) o.v.push(rozwiaz([m10 & ~(1 << o.l) & ~(1 << o.p), x | 1 << o.l, y | 1 << o.p], 0, 0, [], -1, -1, 999, z)); n++;
      if (n === 12 || n === 40) { for (const o of op) o.u = najlepszy(o.v, min).ev; op.sort((a, b) => b.u - a.u); op.length = Math.min(op.length, n === 12 ? 6 : 3); } }
    return { op: ocenOddaj(op, min), n };
  }
  function ocenOddaj(op, min) { for (const o of op) { Object.assign(o, najlepszy(o.v, min)); o.u = o.ev; } return op.sort((a, b) => b.u - a.u); }
  const maMeld = (m) => [0, 1, 2, 3].some((s) => (m >> (s * 6) & 12) === 12);
  const POPR = { v: 0 }; // poprawka na to, że prawdziwi gracze nie widzą kart (dobrana w symulacji)
  const szansa = (v, k) => v.filter((x) => x + POPR.v >= k).length / v.length;
  function najlepszy(v, min) { let b = { k: min, sz: szansa(v, min), ev: -999 }; const sr = v.reduce((a, x) => a + x, 0) / v.length; for (let k = min; k <= 400; k += 10) { const sz = szansa(v, k), ev = k * (2 * sz - 1); if (k === min || ev > b.ev + 3) b = { k, sz, ev }; if (!sz) break; } b.ev += sr * 0.05; b.sr = sr; return b; }
  /** Licytacja: 7 kart → do ilu warto. */
  function licytuj(m7, { ms = 2500, z = ZAS, max = 600, prog = 12 } = {}) {
    const poza = lista(WSZ & ~m7), v = [], t = Date.now() + ms; while (v.length < max && (v.length < 20 || Date.now() < t)) { const q = tasuj([...poza]), m10 = m7 | maska(q.slice(0, 3)), l = lista(m10); let w = null, bs = -999; for (const a of l) for (const b of l) if (a < b) { const x = sila(m10 & ~(1 << a) & ~(1 << b)) - (PKT[a % 6] + PKT[b % 6]) * 0.6; if (x > bs) { bs = x; w = [a, b]; } } v.push(rozwiaz([m10 & ~(1 << w[0]) & ~(1 << w[1]), maska(q.slice(3, 10)) | 1 << w[0], maska(q.slice(10)) | 1 << w[1]], 0, 0, [], -1, -1, 999, z)); }
    return ocenLic(m7, v, prog);
  }
  function ocenLic(m7, v, prog = 12) {
    const meld = maMeld(m7), t2 = []; let do_ = 0; for (let k = 100; k <= (meld ? 400 : 120); k += 10) { const sz = szansa(v, k), ev = k * (2 * sz - 1); t2.push({ k, sz, ev }); if (ev >= prog) do_ = k; if (sz < 0.05) break; } return { do: do_, t: t2, n: v.length, v, meld, sr: v.reduce((a, x) => a + x, 0) / v.length };
  }
  /** Czy wychodząc biorę wszystkie pozostałe lewy przy KAŻDYM układzie cudzych kart? Zwraca { kol – kolejność wyjść, pkt – ile jeszcze dostanę } albo null.
   * W każdym kolorze liczy, ile kart może mieć najwyżej jeden przeciwnik: każde moje wyjście w ten kolor zabiera mu jedną (musi dołożyć). */
  function pewne(s, z = ZAS) {
    if (s.koniec || s.kto || s.stol.length || !s.h0) return null; const obce = WSZ & ~s.h0 & ~s.bylo, mam = [0, 1, 2, 3].map((k) => ile(s.h0 & KOL(k))), ich = [0, 1, 2, 3].map((k) => ile(obce & KOL(k))), M = new Map();
    const zost = (r, k) => Math.max(0, ich[k] - mam[k] + ile(r & KOL(k)));
    const szuk = (r, at) => { if (!r) return { m: 0, kol: [] }; const kl = r + '/' + at; if (M.has(kl)) return M.get(kl); let w = null;
      for (const c of lista(r).reverse()) { const k = c / 6 | 0, f = c % 6, meld = (f === 2 || f === 3) && r >> (k * 6 + 5 - f) & 1 && (z.pierwszy || s.bylo || r !== s.h0), a = meld ? k : at;
        if (obce & wyzsze(c) && zost(r, k) || a >= 0 && a !== k && zost(r, a)) continue; const d = szuk(r & ~(1 << c), a), m = d && d.m + (meld ? MELD[k] : 0); if (d && (!w || m > w.m)) w = { m, kol: [c, ...d.kol] }; }
      M.set(kl, w); return w; };
    const w = szuk(s.h0, s.at); return w && { kol: w.kol, pkt: w.m + pkt(s.h0 | obce) };
  }
  return { pewne, PKT, MELD, WSZ, KOL, ZAS, POPR, ile, lista, maska, pkt, wolno, bije, rozwiaz, stan, swiat, sila, naOko, dogrywka, doradz, ocen, oddaj, ocenOddaj, licytuj, ocenLic, maMeld, los, tasuj, wezly: () => wezly };
})();
if (typeof module !== 'undefined') module.exports = TYS;
