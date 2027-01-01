// „Pokaż karty”: gdy pewne() mówi „tak”, gra przeciw WSZYSTKIM odpowiedziom w losowych układach – ani jedna lewa nie może przepaść.
// node narzedzia/test_pokaz.cjs [ziarno]
const T = require('../silnik.js'); let x = +(process.argv[2] || 1) * 7919; const R = () => { x = x + 0x6D2B79F5 | 0; let q = Math.imul(x ^ x >>> 15, 1 | x); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 2 ** 32; };
const tas = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, ALL = [...Array(24).keys()];
let tak = 0, nie = 0, zle = 0, swiaty = 0, przegap = 0; const t0 = Date.now(), moc = (c) => c % 6 + R() * 5;
while (Date.now() - t0 < 20000) {
  const n = 2 + (R() * 7 | 0), at = (R() * 5 | 0) - 1; let t = tas([...ALL]); if (R() < 0.7) t.sort((a, b) => moc(b) - moc(a)); const h0 = T.maska(t.slice(0, n)), obce = tas(t.slice(n)).slice(0, 2 * n), bylo = T.WSZ & ~h0 & ~T.maska(obce);
  const z = { ...T.ZAS, przebij: R() < 0.7, atut: R() < 0.7, pierwszy: R() < 0.7 }, s = { h0, bylo, at: n === 8 ? -1 : at, kto: 0, stol: [], koniec: false }, p = T.pewne(s, z);
  if (!p) { nie++; if (n <= 3) { let ok = true; for (let i = 0; i < 40 && ok; i++) { const o = tas([...obce]), v = T.rozwiaz([h0, T.maska(o.slice(0, n)), T.maska(o.slice(n))], 0, 0, [], s.at, -1, 999, z); if (v < T.pkt(h0 | T.maska(obce))) ok = false; } if (ok) przegap++; } continue; }
  tak++; if (T.maska(p.kol) !== h0 || p.kol.length !== n) zle++;
  for (let i = 0; i < 6; i++) { const o = tas([...obce]); let wezly = 0; swiaty++;
    const gra = (k, a, b, atu, m) => { if (k === n) return m + T.pkt(h0 | T.maska(obce)) === p.pkt; const c = p.kol[k], f = c % 6, kol = c / 6 | 0, mam = T.maska(p.kol.slice(k)); if ((f === 2 || f === 3) && mam >> (kol * 6 + 5 - f) & 1 && (z.pierwszy || bylo || k)) { atu = kol; m += T.MELD[kol]; }
      let la = tas(T.lista(T.wolno(a, [c], atu, z))); if (wezly > 3000) la = la.slice(0, 1); for (const q of la) { if (T.bije(q, c, atu)) return false; let lb = tas(T.lista(T.wolno(b, [c, q], atu, z))); if (wezly > 3000) lb = lb.slice(0, 1); for (const w of lb) { wezly++; if (T.bije(w, c, atu) || !gra(k + 1, a & ~(1 << q), b & ~(1 << w), atu, m)) return false; } } return true; };
    if (!gra(0, T.maska(o.slice(0, n)), T.maska(o.slice(n)), s.at, 0)) { zle++; if (zle < 4) console.log('ŹLE', p, s, o); } } }
console.log(zle || tak < 50 ? 'ŹLE' : 'OK ', `pewnych ${tak}, niepewnych ${nie}, układów ${swiaty}, błędów ${zle}, być może przegapionych (2–3 karty) ${przegap}`); process.exit(zle || tak < 50 ? 1 : 0);
