/* Рисует блюдо сверху на тарелке (SVG) по составу продуктов. Без внешних файлов.
   Реалистичность: объёмные градиенты, мягкие тени от каждой еды, блики, зернистость, деревянный стол. */
(function (root) {
  let N = 0;
  const f = n => Math.round(n * 10) / 10;
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mkRng(seed) {
    let a = seed;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const J = (rnd, a) => (rnd() - .5) * a;
  const T = (x, y, rot, inner) => '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot || 0) + ')">' + inner + '</g>';
  const circ = (x, y, r, fill, st, sw, op) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width="' + (sw || .4) + '"' : '') + (op != null ? ' opacity="' + op + '"' : '') + '/>';
  const ell = (x, y, rx, ry, rot, fill, st, op) => '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="rotate(' + f(rot) + ' ' + f(x) + ' ' + f(y) + ')" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width=".4"' : '') + (op != null ? ' opacity="' + op + '"' : '') + '/>';
  const rect = (x, y, w, h, rot, fill, st, rx) => '<rect x="' + f(x - w / 2) + '" y="' + f(y - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(rx || 1) + '" transform="rotate(' + f(rot) + ' ' + f(x) + ' ' + f(y) + ')" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width=".4"' : '') + '/>';
  const hl = (x, y, rx, ry, rot, op) => ell(x, y, rx, ry, rot, '#fff', '', op == null ? .5 : op);          // блик
  const blur = (g, fl) => '<g filter="url(#' + fl + ')">' + g + '</g>';

  // каждый рисовальщик: (x, y, s, rnd, P) -> svg-строка; P — префикс id градиентов, чтобы брать fill="url(#P-имя)"
  const DRAW = {
    chicken(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 3; i++) {
        const cx = x + J(r, 8 * s), cy = y + (i - 1) * 6 * s, rot = J(r, 40);
        o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ')">' +
          '<rect x="' + f(-6.4 * s) + '" y="' + f(-3.4 * s) + '" width="' + f(12.8 * s) + '" height="' + f(6.8 * s) + '" rx="' + f(2.8 * s) + '" fill="url(#' + P + '-chk)" stroke="#8a5424" stroke-width=".45"/>' +
          [-3, 0, 3].map(k => '<path d="M' + f(k * s - 1.5 * s) + ',' + f(-3 * s) + ' l' + f(3 * s) + ',' + f(6 * s) + '" stroke="#5b3216" stroke-width=".55" opacity=".5" stroke-linecap="round"/>').join('') +
          '<ellipse cx="' + f(-1.6 * s) + '" cy="' + f(-1.6 * s) + '" rx="' + f(3.4 * s) + '" ry="' + f(1 * s) + '" fill="#fff" opacity=".28"/></g>';
      }
      return o;
    },
    tuna(x, y, s, r, P) { let o = ''; for (let i = 0; i < 7; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s), rot = r() * 180; o += ell(cx, cy, 3.8 * s, 2.1 * s, rot, 'url(#' + P + '-tuna)', '#a07a5e') + ell(cx - .6, cy - .5, 2 * s, .5 * s, rot, '#fff', '', .35); } return o; },
    egg(x, y, s, r, P) {
      const rot = J(r, 40);
      return T(x, y, rot, '<path d="M' + f(-8.5 * s) + ',' + f(.5 * s) + ' C' + f(-9 * s) + ',' + f(-6 * s) + ' ' + f(-2 * s) + ',' + f(-8 * s) + ' ' + f(3 * s) + ',' + f(-6.5 * s) + ' C' + f(9 * s) + ',' + f(-5.5 * s) + ' ' + f(10 * s) + ',' + f(1 * s) + ' ' + f(7 * s) + ',' + f(5 * s) + ' C' + f(3 * s) + ',' + f(9 * s) + ' ' + f(-4 * s) + ',' + f(8 * s) + ' ' + f(-7 * s) + ',' + f(5 * s) + ' C' + f(-8.5 * s) + ',' + f(3.5 * s) + ' ' + f(-8.6 * s) + ',' + f(2 * s) + ' ' + f(-8.5 * s) + ',' + f(.5 * s) + ' Z" fill="#fffdf7" stroke="#e2d9bd" stroke-width=".5"/>' +
        circ(-.6 * s, -.4 * s, 3.3 * s, 'url(#' + P + '-yolk)', '#d9890a', .35) + circ(-1.6 * s, -1.6 * s, .9 * s, '#fff', '', 0, .75));
    },
    rice(x, y, s, r, P) {
      let o = ell(x, y + .6, 11 * s, 9 * s, 0, 'url(#' + P + '-mound)');
      for (let i = 0; i < 52; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 9.6 * s; o += ell(x + Math.cos(a) * d, y + Math.sin(a) * d * .82, 1.55 * s, .72 * s, r() * 180, i % 4 ? '#fffdf5' : '#f1ead6', '#d9d0b6'); }
      return o;
    },
    bulgur(x, y, s, r, P) {
      let o = ell(x, y + .6, 11 * s, 9 * s, 0, '#a9772f', '', .55);
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 9.6 * s; o += circ(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, 1.05 * s, ['#d9a85a', '#c8903f', '#e4bb72', '#b98234'][i % 4]) + circ(x + Math.cos(a) * d - .3, y + Math.sin(a) * d * .85 - .3, .35 * s, '#fff', '', 0, .35); }
      return o;
    },
    pasta(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 7; i++) {
        const yy = y + (i - 3) * 2.7 * s, xx = x + J(r, 5 * s), rot = J(r, 26);
        const d = 'M-8,0 q2,-4.2 4,0 t4,0 t4,0 t4,0';
        o += '<g transform="translate(' + f(xx) + ' ' + f(yy) + ') rotate(' + f(rot) + ') scale(' + f(s * 1.05) + ')"><path d="' + d + '" fill="none" stroke="#c99a3a" stroke-width="2.5" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#efd078" stroke-width="1.8" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#fff3c0" stroke-width=".5" stroke-linecap="round" opacity=".7" transform="translate(0 -.5)"/></g>';
      }
      return o;
    },
    oats(x, y, s, r, P) {
      let o = circ(x, y, 10.5 * s, 'url(#' + P + '-oat)', '#b99b62', .5);
      for (let i = 0; i < 22; i++) o += ell(x + J(r, 17 * s), y + J(r, 17 * s), 1.5 * s, .85 * s, r() * 180, '#d8bf8a', '#b99b62');
      return o + hl(x - 3 * s, y - 4 * s, 4 * s, 1.5 * s, -25, .35);
    },
    potato(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 5; i++) {
        const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s), rot = r() * 180;
        o += ell(cx, cy, 5 * s, 3.2 * s, rot, 'url(#' + P + '-pot)', '#a8761f') + ell(cx, cy, 2.6 * s, 1.3 * s, rot + 20, '#8a5a14', '', .35) + circ(cx + 1.2 * s, cy - .6 * s, .45 * s, '#4f8f3a') + hl(cx - 1.2 * s, cy - 1.3 * s, 1.8 * s, .7 * s, rot, .4);
      }
      return o;
    },
    bread(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 2; i++) {
        const cx = x + (i - .5) * 6 * s, cy = y + (i - .5) * 3.4 * s, rot = J(r, 14);
        o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ')"><rect x="' + f(-6.8 * s) + '" y="' + f(-6.8 * s) + '" width="' + f(13.6 * s) + '" height="' + f(13.6 * s) + '" rx="' + f(3.2 * s) + '" fill="#9a642c" stroke="#7a4a1c" stroke-width=".4"/>' +
          '<rect x="' + f(-5.7 * s) + '" y="' + f(-5.7 * s) + '" width="' + f(11.4 * s) + '" height="' + f(11.4 * s) + '" rx="' + f(2.4 * s) + '" fill="url(#' + P + '-crumb)"/>' +
          Array.from({length: 9}, () => circ((r() - .5) * 9 * s, (r() - .5) * 9 * s, .3 * s, '#b58a4c', '', 0, .8)).join('') + '</g>';
      }
      return o;
    },
    crisp(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 2; i++) {
        const cx = x + (i - .5) * 4 * s, cy = y + (i - .5) * 4 * s, rot = J(r, 22);
        o += rect(cx, cy, 13 * s, 8.4 * s, rot, 'url(#' + P + '-crisp)', '#9d7236', 1.4);
        for (let k = 0; k < 9; k++) o += '<g transform="rotate(' + f(rot) + ' ' + f(cx) + ' ' + f(cy) + ')">' + ell(cx + J(r, 10 * s), cy + J(r, 6 * s), .5, .3, r() * 180, k % 2 ? '#7b5424' : '#f0dcae') + '</g>';
      }
      return o;
    },
    beans(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 11; i++) { const cx = x + J(r, 15 * s), cy = y + J(r, 12 * s), rot = r() * 180; o += ell(cx, cy, 2.4 * s, 1.6 * s, rot, 'url(#' + P + '-bean)', '#cbb98e') + ell(cx - .5 * s, cy - .5 * s, .9 * s, .35 * s, rot, '#fff', '', .7); }
      return o;
    },
    cucumber(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 5; i++) { const cx = x + J(r, 12 * s), cy = y + J(r, 10 * s); o += circ(cx, cy, 3.8 * s, '#3f8a38') + circ(cx, cy, 3.2 * s, 'url(#' + P + '-cuc)') + circ(cx, cy, 1.2 * s, '#e8f3cd', '', 0, .8) + Array.from({length: 6}, (_, k) => circ(cx + Math.cos(k * 1.05) * 1.6 * s, cy + Math.sin(k * 1.05) * 1.6 * s, .28 * s, '#b8d98a')).join('') + hl(cx - 1 * s, cy - 1.4 * s, 1.4 * s, .5 * s, -30, .4); }
      return o;
    },
    tomato(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 4; i++) {
        const cx = x + J(r, 12 * s), cy = y + J(r, 9 * s);
        o += circ(cx, cy, 4.2 * s, 'url(#' + P + '-tom)', '#b52a22', .4) + hl(cx - 1.3 * s, cy - 1.6 * s, 1.3 * s, .7 * s, -35, .7) + '<path d="M' + f(cx) + ',' + f(cy - 3.6 * s) + ' l' + f(-1.2 * s) + ',' + f(.2 * s) + ' m' + f(1.2 * s) + ',' + f(-.2 * s) + ' l' + f(1.2 * s) + ',' + f(.3 * s) + ' m' + f(-1.2 * s) + ',' + f(-.3 * s) + ' l0,' + f(-1 * s) + '" stroke="#3f8a2e" stroke-width=".7" stroke-linecap="round" fill="none"/>';
      }
      return o;
    },
    greens(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 8; i++) {
        const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s), rot = r() * 360, L = 3.6 * s;
        o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ')"><path d="M' + f(-L) + ',0 Q0,' + f(-L * .8) + ' ' + f(L) + ',0 Q0,' + f(L * .8) + ' ' + f(-L) + ',0 Z" fill="url(#' + P + '-leaf)" stroke="#2f6d2c" stroke-width=".3"/><path d="M' + f(-L) + ',0 L' + f(L * .9) + ',0" stroke="#d3eab0" stroke-width=".35" opacity=".8"/></g>';
      }
      return o;
    },
    avocado(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 4; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s), rot = r() * 180; o += ell(cx, cy, 5.2 * s, 2.7 * s, rot, '#3f5d1f') + ell(cx, cy, 4.6 * s, 2.2 * s, rot, '#a9c24d') + ell(cx, cy, 3.9 * s, 1.7 * s, rot, 'url(#' + P + '-avo)') + hl(cx - .8 * s, cy - .6 * s, 1.8 * s, .4 * s, rot, .35); }
      return o;
    },
    banana(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 6; i++) { const cx = x + J(r, 14 * s), cy = y + J(r, 11 * s); o += circ(cx, cy, 3.5 * s, '#e3c35a') + circ(cx, cy, 3 * s, 'url(#' + P + '-ban)') + circ(cx, cy, .9 * s, '#c9a53c', '', 0, .55) + Array.from({length: 3}, (_, k) => circ(cx + Math.cos(k * 2.1 + 1) * 1.2 * s, cy + Math.sin(k * 2.1 + 1) * 1.2 * s, .2 * s, '#6b4a1a')).join('') + hl(cx - 1 * s, cy - 1.2 * s, 1.1 * s, .5 * s, -35, .5); }
      return o;
    },
    apple(x, y, s, r, P) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 9 * s), rot = r() * 360; o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ') scale(' + f(s) + ')"><path d="M-4.6,0 A4.6,4.6 0 0 1 4.6,0 Z" fill="#c9302c"/><path d="M-3.8,0 A3.8,3.8 0 0 1 3.8,0 Z" fill="url(#' + P + '-appf)"/><ellipse cx="0" cy="-.4" rx=".5" ry="1" fill="#8a5a28"/><ellipse cx="-1.2" cy="-1.6" rx="1.2" ry=".4" fill="#fff" opacity=".5"/></g>'; } return o; },
    pear(x, y, s, r, P) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 9 * s), rot = r() * 360; o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ') scale(' + f(s) + ')"><path d="M-4.6,0 A4.6,4.6 0 0 1 4.6,0 Z" fill="#9db63e"/><path d="M-3.8,0 A3.8,3.8 0 0 1 3.8,0 Z" fill="url(#' + P + '-pearf)"/><ellipse cx="0" cy="-.4" rx=".45" ry="1" fill="#7a5a28"/><ellipse cx="-1.2" cy="-1.6" rx="1.2" ry=".4" fill="#fff" opacity=".5"/></g>'; } return o; },
    kiwi(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 3; i++) { const cx = x + J(r, 10 * s), cy = y + J(r, 8 * s); o += circ(cx, cy, 4.2 * s, '#7a5a2c') + circ(cx, cy, 3.7 * s, 'url(#' + P + '-kiwi)') + circ(cx, cy, 1.1 * s, '#f1f6c8') + Array.from({length: 14}, (_, k) => ell(cx + Math.cos(k * .45) * 2.1 * s, cy + Math.sin(k * .45) * 2.1 * s, .4 * s, .18 * s, k * 26, '#1f2412')).join('') + hl(cx - 1.2 * s, cy - 1.6 * s, 1.3 * s, .5 * s, -35, .35); }
      return o;
    },
    mandarin(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 3; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 8 * s); o += circ(cx, cy, 5.1 * s, 'url(#' + P + '-man)', '#c9631a', .4) + Array.from({length: 10}, () => circ(cx + J(r, 7 * s), cy + J(r, 7 * s), .22 * s, '#d9731a', '', 0, .6)).join('') + hl(cx - 1.7 * s, cy - 2 * s, 1.6 * s, .8 * s, -35, .65) + ell(cx + .6 * s, cy - 4.3 * s, 1.3 * s, .6 * s, -20, '#4f9a37'); }
      return o;
    },
    almond(x, y, s, r, P) { let o = ''; for (let i = 0; i < 8; i++) { const cx = x + J(r, 12 * s), cy = y + J(r, 9 * s), rot = r() * 180; o += ell(cx, cy, 2.2 * s, 1.3 * s, rot, 'url(#' + P + '-alm)', '#6e4624') + ell(cx - .5 * s, cy - .4 * s, .8 * s, .3 * s, rot, '#fff', '', .4); } return o; },
    walnut(x, y, s, r, P) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 2.8 * s, 'url(#' + P + '-wal)', '#7a5430', .4) + '<path d="M' + f(cx - 1.8 * s) + ',' + f(cy) + ' q' + f(1.8 * s) + ',' + f(-1.7 * s) + ' ' + f(3.6 * s) + ',0 M' + f(cx - 1.4 * s) + ',' + f(cy + 1 * s) + ' q' + f(1.4 * s) + ',' + f(-1 * s) + ' ' + f(2.8 * s) + ',0" fill="none" stroke="#6a4824" stroke-width=".45"/>'; } return o; },

    beef(x, y, s, r, P) {
      let o = '';
      for (let i = 0; i < 4; i++) { const cx = x + J(r, 9 * s), cy = y + (i - 1.5) * 4.6 * s, rot = J(r, 40); o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ')"><rect x="' + f(-5.6 * s) + '" y="' + f(-2.8 * s) + '" width="' + f(11.2 * s) + '" height="' + f(5.6 * s) + '" rx="' + f(2.4 * s) + '" fill="url(#' + P + '-meat)" stroke="#5e2a14" stroke-width=".4"/><path d="M' + f(-3 * s) + ',' + f(-1 * s) + ' l' + f(6 * s) + ',' + f(.6 * s) + '" stroke="#e0a58a" stroke-width=".4" opacity=".6"/><ellipse cx="' + f(-1.6 * s) + '" cy="' + f(-1.4 * s) + '" rx="' + f(2.8 * s) + '" ry="' + f(.8 * s) + '" fill="#fff" opacity=".22"/></g>'; }
      return o;
    },
    beet(x, y, s, r, P) { let o = ''; for (let i = 0; i < 6; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s); o += rect(cx, cy, 3.6 * s, 3.6 * s, J(r, 50), 'url(#' + P + '-beet)', '#5b0f3a', .8) + hl(cx - .8 * s, cy - .9 * s, 1 * s, .4 * s, -30, .4); } return o; },
    cabbage(x, y, s, r, P) { let o = ''; for (let i = 0; i < 12; i++) o += '<path d="M' + f(x + J(r, 13 * s)) + ',' + f(y + J(r, 11 * s)) + ' q' + f(2 * s) + ',' + f(-2 * s) + ' ' + f(4 * s) + ',' + f(J(r, 3 * s)) + '" fill="none" stroke="' + (i % 2 ? '#bfe08a' : '#dff0b4') + '" stroke-width="' + f(1.4 * s) + '" stroke-linecap="round"/>'; return o; },
    sauerkraut(x, y, s, r, P) { let o = ''; for (let i = 0; i < 14; i++) o += '<path d="M' + f(x + J(r, 12 * s)) + ',' + f(y + J(r, 10 * s)) + ' q' + f(2 * s) + ',' + f(-1.6 * s) + ' ' + f(3.6 * s) + ',' + f(J(r, 3 * s)) + '" fill="none" stroke="' + (i % 2 ? '#e9e6a8' : '#f4f1c8') + '" stroke-width="' + f(1.1 * s) + '" stroke-linecap="round"/>'; return o; },
    carrot(x, y, s, r, P) { let o = ''; for (let i = 0; i < 6; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s); o += circ(cx, cy, 2.8 * s, 'url(#' + P + '-car)', '#c95f0a', .4) + circ(cx, cy, .9 * s, '#f9b25a', '', 0, .8) + hl(cx - .8 * s, cy - 1 * s, 1 * s, .4 * s, -30, .4); } return o; },
    onion(x, y, s, r, P) { let o = ''; for (let i = 0; i < 4; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 3 * s, '#e6d2e0', '#b896ad', .35) + circ(cx, cy, 2 * s, 'none', '#c8a8bd', .35) + circ(cx, cy, 1 * s, 'none', '#c8a8bd', .3); } return o; },
    mushroom(x, y, s, r, P) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 10 * s), rot = r() * 180; o += ell(cx, cy, 3.4 * s, 2.4 * s, rot, 'url(#' + P + '-mush)', '#b69a76') + ell(cx, cy, 1.1 * s, 1.3 * s, rot, '#c9b08a', '', .8); } return o; },
    pickle(x, y, s, r, P) { let o = ''; for (let i = 0; i < 4; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 3.2 * s, '#4f7d2e') + circ(cx, cy, 2.6 * s, '#9cbf6a') + circ(cx, cy, 1 * s, '#cfe0a8', '', 0, .8); } return o; },
    peas(x, y, s, r, P) { let o = ''; for (let i = 0; i < 16; i++) { const cx = x + J(r, 14 * s), cy = y + J(r, 11 * s); o += circ(cx, cy, 1.05 * s, '#6fb04a', '#4f8a32', .25) + circ(cx - .3 * s, cy - .3 * s, .3 * s, '#fff', '', 0, .5); } return o; },
    buckwheat(x, y, s, r, P) { let o = ell(x, y + .6, 11 * s, 9 * s, 0, '#5a3a1a', '', .5); for (let i = 0; i < 55; i++) { const a2 = r() * 6.28, d = Math.sqrt(r()) * 9.4 * s; o += ell(x + Math.cos(a2) * d, y + Math.sin(a2) * d * .85, 1.1 * s, .85 * s, r() * 180, ['#8a5a2b', '#74481f', '#9d6b36'][i % 3]); } return o; },
    cottage(x, y, s, r, P) { let o = ell(x, y + .5, 9 * s, 7 * s, 0, '#f1ecdc', '#d8d0b8', .85); for (let i = 0; i < 18; i++) o += circ(x + J(r, 13 * s), y + J(r, 10 * s), 1 * s, '#fffdf6', '#e4dcc3', .25); return o; },
    sourcream(x, y, s, r, P) { return ell(x + 1, y + 1.2, 6 * s, 4.2 * s, 0, '#e8e1cf', '', .7) + ell(x, y, 5.6 * s, 3.8 * s, 0, 'url(#' + P + '-cream)', '#e2dac3', .4) + hl(x - 1.6 * s, y - 1.4 * s, 2.2 * s, .8 * s, -20, .8); },
    herring(x, y, s, r, P) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 8 * s), cy = y + (i - 1) * 5 * s, rot = J(r, 30); o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ')"><rect x="' + f(-6 * s) + '" y="' + f(-2.2 * s) + '" width="' + f(12 * s) + '" height="' + f(4.4 * s) + '" rx="' + f(2 * s) + '" fill="url(#' + P + '-herr)" stroke="#8a6f66" stroke-width=".4"/><path d="M' + f(-5 * s) + ',' + f(-1.4 * s) + ' h' + f(10 * s) + '" stroke="#5b6b78" stroke-width=".7" opacity=".7"/><ellipse cx="' + f(-1.5 * s) + '" cy="' + f(-.4 * s) + '" rx="' + f(3 * s) + '" ry="' + f(.5 * s) + '" fill="#fff" opacity=".35"/></g>'; } return o; },
    cheese(x, y, s, r, P) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += rect(cx, cy, 5.6 * s, 4.2 * s, J(r, 40), 'url(#' + P + '-chz)', '#c99a1c', 1) + circ(cx, cy, .6 * s, '#d9a62c', '', 0, .7); } return o; },
    sausage(x, y, s, r, P) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 12 * s), cy = y + J(r, 10 * s); o += circ(cx, cy, 3 * s, '#c9776f', '#a05048', .4) + circ(cx, cy, 2.4 * s, '#e9a8a0') + hl(cx - .8 * s, cy - 1 * s, 1 * s, .4 * s, -30, .4); } return o; },
    salo(x, y, s, r, P) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 8 * s), cy = y + (i - 1) * 4 * s; o += rect(cx, cy, 11 * s, 3 * s, J(r, 12), '#f5ecdc', '#e0d1b4', 1) + rect(cx, cy - .6 * s, 8 * s, .7 * s, 0, '#e8a8a0', '', .3); } return o; },
    cherry(x, y, s, r, P) { let o = ''; for (let i = 0; i < 6; i++) { const cx = x + J(r, 12 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 2.5 * s, 'url(#' + P + '-cher)', '#5e0e1a', .4) + hl(cx - .8 * s, cy - .9 * s, .8 * s, .4 * s, -30, .7); } return o; },
    honey(x, y, s, r, P) { return ell(x, y, 5.2 * s, 3.4 * s, 0, '#e8a31c', '#b87510', .4) + hl(x - 1.4 * s, y - 1 * s, 1.8 * s, .6 * s, -20, .6); },
    special(x, y, s, r, P) {
      const k = DRAW._kind;
      let o = '';
      if (k === 'dumpl') { for (let i = 0; i < 6; i++) { const cx = x + J(r, 14 * s), cy = y + J(r, 11 * s), rot = r() * 360; o += '<g transform="translate(' + f(cx) + ' ' + f(cy) + ') rotate(' + f(rot) + ') scale(' + f(s) + ')"><path d="M-5,1.5 Q0,-6 5,1.5 Q0,4 -5,1.5 Z" fill="url(#' + P + '-dough)" stroke="#d3c19a" stroke-width=".4"/><path d="M-4.6,1.4 Q0,3.2 4.6,1.4" fill="none" stroke="#d3c19a" stroke-width=".6" stroke-dasharray=".8 .6"/><ellipse cx="-1.4" cy="-1.6" rx="2" ry=".8" fill="#fff" opacity=".6"/></g>'; } }
      else if (k === 'patty') { for (let i = 0; i < 4; i++) { const cx = x + J(r, 12 * s), cy = y + (i - 1.5) * 4.6 * s; o += ell(cx, cy, 7 * s, 4 * s, J(r, 30), 'url(#' + P + '-fry)', '#8e5a1e') + ell(cx - 1 * s, cy - .8 * s, 3.2 * s, 1 * s, 0, '#fff', '', .3); } }
      else if (k === 'crepe') { for (let i = 0; i < 3; i++) { const cx = x + J(r, 6 * s), cy = y + (i - 1) * 6 * s, rot = J(r, 25); o += rect(cx, cy, 13 * s, 5 * s, rot, 'url(#' + P + '-fry)', '#8e5a1e', 2 * s) + rect(cx, cy - .8 * s, 9 * s, 1 * s, rot, '#fff', '', .3); } }
      else if (k === 'cookie') { for (let i = 0; i < 5; i++) { const cx = x + J(r, 14 * s), cy = y + J(r, 11 * s); o += circ(cx, cy, 3.6 * s, 'url(#' + P + '-fry)', '#8a561c', .4) + circ(cx - .8 * s, cy - .8 * s, 1 * s, '#fff', '', 0, .3) + circ(cx + 1 * s, cy + .8 * s, .4 * s, '#6e4210'); } }
      else if (k === 'strudel') { o += '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(-18)"><rect x="' + f(-15 * s) + '" y="' + f(-4.6 * s) + '" width="' + f(30 * s) + '" height="' + f(9.2 * s) + '" rx="' + f(4 * s) + '" fill="url(#' + P + '-fry)" stroke="#8a561c" stroke-width=".5"/>' + Array.from({length: 6}, (_, i) => '<path d="M' + f((-12 + i * 4.6) * s) + ',' + f(-3.4 * s) + ' l' + f(2 * s) + ',' + f(6.8 * s) + '" stroke="#8a561c" stroke-width=".5" opacity=".5"/>').join('') + '<rect x="' + f(-13 * s) + '" y="' + f(-3.6 * s) + '" width="' + f(26 * s) + '" height="' + f(1.4 * s) + '" rx="' + f(.7 * s) + '" fill="#fff" opacity=".3"/></g>'; }
      return o;
    },
    choc(x, y, s, r, P) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + (i - 1) * 5 * s, cy = y + J(r, 4 * s), rot = J(r, 20); o += rect(cx, cy, 4.6 * s, 4.6 * s, rot, 'url(#' + P + '-choc)', '#24130c', .8) + '<g transform="rotate(' + f(rot) + ' ' + f(cx) + ' ' + f(cy) + ')"><rect x="' + f(cx - 1.8 * s) + '" y="' + f(cy - 1.8 * s) + '" width="' + f(3.6 * s) + '" height="' + f(3.6 * s) + '" fill="none" stroke="#6a3d2a" stroke-width=".35"/><path d="M' + f(cx - 2 * s) + ',' + f(cy - 2 * s) + ' h' + f(4 * s) + '" stroke="#fff" stroke-width=".4" opacity=".35"/></g>'; } return o; },
  };

  // градиенты и фильтры; P подставляется в id
  const DEFS = (P, hq) =>
    '<defs>' +
    '<radialGradient id="' + P + '-rim" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1eee6"/><stop offset="1" stop-color="#d9d4c6"/></radialGradient>' +
    '<radialGradient id="' + P + '-well" cx=".5" cy=".55" r=".6"><stop offset=".7" stop-color="#f7f5ef"/><stop offset="1" stop-color="#dcd7c9"/></radialGradient>' +
    '<linearGradient id="' + P + '-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8a272"/><stop offset=".5" stop-color="#b58a58"/><stop offset="1" stop-color="#9c7345"/></linearGradient>' +
    '<radialGradient id="' + P + '-vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>' +
    '<linearGradient id="' + P + '-chk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0bf7e"/><stop offset=".55" stop-color="#d4934f"/><stop offset="1" stop-color="#a8692f"/></linearGradient>' +
    '<linearGradient id="' + P + '-tuna" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c8ae"/><stop offset="1" stop-color="#c79b7c"/></linearGradient>' +
    '<radialGradient id="' + P + '-yolk" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffd24a"/><stop offset="1" stop-color="#f09a12"/></radialGradient>' +
    '<radialGradient id="' + P + '-mound" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fffdf6"/><stop offset="1" stop-color="#d6cdb4"/></radialGradient>' +
    '<radialGradient id="' + P + '-oat" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f1e2bd"/><stop offset="1" stop-color="#cfb27a"/></radialGradient>' +
    '<radialGradient id="' + P + '-pot" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#f6d77a"/><stop offset=".7" stop-color="#e0a93e"/><stop offset="1" stop-color="#b7791f"/></radialGradient>' +
    '<linearGradient id="' + P + '-crumb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2d9a2"/><stop offset="1" stop-color="#d6a964"/></linearGradient>' +
    '<linearGradient id="' + P + '-crisp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5c486"/><stop offset="1" stop-color="#c79a55"/></linearGradient>' +
    '<radialGradient id="' + P + '-bean" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fbf5e3"/><stop offset="1" stop-color="#e2d4ac"/></radialGradient>' +
    '<radialGradient id="' + P + '-cuc" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#e9f4cf"/><stop offset="1" stop-color="#a8d078"/></radialGradient>' +
    '<radialGradient id="' + P + '-tom" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#f26a52"/><stop offset=".65" stop-color="#dc3a2c"/><stop offset="1" stop-color="#a8231c"/></radialGradient>' +
    '<linearGradient id="' + P + '-leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7ec45a"/><stop offset="1" stop-color="#3f8d3a"/></linearGradient>' +
    '<radialGradient id="' + P + '-avo" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#e2ee93"/><stop offset="1" stop-color="#a9cb53"/></radialGradient>' +
    '<radialGradient id="' + P + '-ban" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#f1d06a"/></radialGradient>' +
    '<radialGradient id="' + P + '-appf" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#efe3a8"/></radialGradient>' +
    '<radialGradient id="' + P + '-pearf" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#fbf8d6"/><stop offset="1" stop-color="#e5e2a0"/></radialGradient>' +
    '<radialGradient id="' + P + '-kiwi" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#d6e98a"/><stop offset="1" stop-color="#7cb832"/></radialGradient>' +
    '<radialGradient id="' + P + '-man" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffb04a"/><stop offset=".7" stop-color="#f07f1c"/><stop offset="1" stop-color="#cc5f10"/></radialGradient>' +
    '<linearGradient id="' + P + '-alm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58f5c"/><stop offset="1" stop-color="#8f5c34"/></linearGradient>' +
    '<radialGradient id="' + P + '-wal" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d9b07c"/><stop offset="1" stop-color="#a47a48"/></radialGradient>' +
    '<linearGradient id="' + P + '-choc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5c3626"/><stop offset="1" stop-color="#34190f"/></linearGradient>' +
    '<radialGradient id="' + P + '-sauce" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ea6c4e"/><stop offset="1" stop-color="#bf3420"/></radialGradient>' +
    '<radialGradient id="' + P + '-broth" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="#f6d27a"/><stop offset="1" stop-color="#d9a13e"/></radialGradient>' +
    '<radialGradient id="' + P + '-roll" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#e9bd7e"/><stop offset=".7" stop-color="#cf9550"/><stop offset="1" stop-color="#a86d30"/></radialGradient>' +
    '<radialGradient id="' + P + '-beet" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#b3265f"/><stop offset="1" stop-color="#6b1240"/></radialGradient>' +
    '<radialGradient id="' + P + '-car" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffa84a"/><stop offset="1" stop-color="#e46f10"/></radialGradient>' +
    '<radialGradient id="' + P + '-mush" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#e9dcc2"/><stop offset="1" stop-color="#bda37c"/></radialGradient>' +
    '<radialGradient id="' + P + '-cream" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#ece5d0"/></radialGradient>' +
    '<linearGradient id="' + P + '-herr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3b4a6"/><stop offset="1" stop-color="#b98476"/></linearGradient>' +
    '<linearGradient id="' + P + '-chz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#f0b83a"/></linearGradient>' +
    '<radialGradient id="' + P + '-cher" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#d8283f"/><stop offset="1" stop-color="#7d0f22"/></radialGradient>' +
    '<linearGradient id="' + P + '-meat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8643e"/><stop offset="1" stop-color="#7d3a1e"/></linearGradient>' +
    '<radialGradient id="' + P + '-dough" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ecdcb8"/></radialGradient>' +
    '<linearGradient id="' + P + '-fry" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8b060"/><stop offset="1" stop-color="#bf7a30"/></linearGradient>' +
    '<radialGradient id="' + P + '-borsch" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="#c63a3a"/><stop offset="1" stop-color="#8a1c2a"/></radialGradient>' +
    '<filter id="' + P + '-sh" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx=".5" dy="1.1" stdDeviation=".9" flood-color="#2a1a08" flood-opacity=".42"/></filter>' +
    '<radialGradient id="' + P + '-ps" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="#1a0f05" stop-opacity=".42"/><stop offset="1" stop-color="#1a0f05" stop-opacity="0"/></radialGradient>' +
    (hq ? '<filter id="' + P + '-bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
    '<filter id="' + P + '-gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .09 0"/></filter>' : '') +
    '</defs>';

  // синабон: свёрнутая булочка с кремом
  function cinnabon(P, rnd) {
    let o = ell(52, 58, 29, 28, 0, '#000', '', .3);
    const bun = (cx, cy, R) => {
      let g = circ(cx, cy, R, 'url(#' + P + '-roll)', '#8c5722', .5);
      for (let k = 0; k < 3; k++) { const rr = R * (.82 - k * .26); g += '<path d="M' + f(cx - rr) + ',' + f(cy) + ' a' + f(rr) + ',' + f(rr) + ' 0 1 1 ' + f(rr * 1.2) + ',' + f(rr * .9) + '" fill="none" stroke="#7a3f14" stroke-width="' + f(1.3 - k * .25) + '" stroke-linecap="round" opacity=".7"/>'; }
      return g + circ(cx, cy, 1.4, '#a8682a');
    };
    o += '<g filter="url(#' + P + '-sh)">' + bun(50, 52, 26) + '</g>';
    // крем: тянущиеся белые потёки
    const cr = [[42, 44, 9], [58, 46, 8], [50, 58, 9.5], [38, 58, 6], [62, 60, 6], [50, 46, 6]];
    cr.forEach(([x, y, r]) => { o += '<g filter="url(#' + P + '-sh)">' + ell(x, y, r, r * .75, J(rnd, 60), '#fffaf0', '#efe3cc') + hl(x - r * .3, y - r * .3, r * .5, r * .22, -25, .8) + '</g>'; });
    for (let i = 0; i < 18; i++) o += circ(50 + J(rnd, 40), 52 + J(rnd, 40), .6, '#8c4a1c', '', 0, .55);
    return o;
  }

  const CACHE = new Map();
  let defsIn = false;
  function ensureDefs() {   // градиенты и фильтры лежат один раз на странице, а не в каждой картинке
    if (defsIn || typeof document === 'undefined' || !document.body) return;
    defsIn = true;
    document.body.insertAdjacentHTML('afterbegin', '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' + DEFS('g', true) + '</svg>');
  }
  function art(dish, FOODS, cls) {
    const key = dish.id + '|' + (cls || '');
    let raw = CACHE.get(key);
    if (!raw) { raw = build(dish, FOODS, cls); CACHE.set(key, raw); }
    ensureDefs();
    return raw;
  }
  function build(dish, FOODS, cls) {
    const hq = /hero/.test(cls || '');
    const P = 'g';
    const rnd = mkRng(hash(dish.id));
    const skip = new Set(['oil', 'water', 'milk']);
    const hasWater = dish.ing.some(([f, g]) => f === 'water' && g >= 150);
    const hasSauce = dish.ing.some(([f]) => f === 'passata');
    const kind = ['dumpl', 'patty', 'crepe', 'cookie', 'strudel'].find(k => (dish.tags || []).includes(k));
    DRAW._kind = kind;
    let parts = dish.ing.filter(([f]) => !skip.has(f) && f !== 'passata' && DRAW[f] && (!kind || !['flour', 'eggd'].includes(f)))
      .sort((a, b) => b[1] * (FOODS[b[0]].cook || 1) - a[1] * (FOODS[a[0]].cook || 1)).map(p => p[0]);
    if (kind) parts.unshift('special');
    const special = dish.id === 'cinnabon';
    const emoji = (!parts.length && !special) ? (FOODS[dish.ing[0][0]] || {}).e || '🍽' : '';
    if (!parts.length) parts = ['oats'];
    const layer = f => ({rice: 0, bulgur: 0, pasta: 0, oats: 0, potato: 1, bread: 1, crisp: 1, beans: 2}[f] ?? 3);
    const cx = 50, cy = 52;
    const pos = [];
    if (parts.length === 1) pos.push([cx, cy, 2.8]);
    else if (parts.length === 2) { pos.push([cx - 15, cy, 2.1], [cx + 16, cy + 1, 2.1]); }
    else {
      pos.push([cx, cy, 2]);
      const ring = parts.length - 1;
      for (let i = 0; i < ring; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / ring + .3; pos.push([cx + Math.cos(a) * 25, cy + Math.sin(a) * 25, ring > 4 ? 1.2 : 1.5]); }
    }
    const order = parts.map((p, i) => ({p, i})).sort((a, b) => layer(a.p) - layer(b.p));
    let o = '<svg viewBox="0 0 100 100" preserveAspectRatio="' + (hq ? 'xMidYMid slice' : 'xMidYMid meet') + '" class="art ' + (cls || '') + '" role="img" aria-label="' + dish.n.replace(/"/g, '') + '" xmlns="http://www.w3.org/2000/svg">' +
      // деревянный стол
      '<rect width="100" height="100" fill="url(#' + P + '-wood)"/>' +
      '<g opacity=".16" stroke="#6b4421" stroke-width=".5" fill="none">' + [8, 21, 36, 49, 63, 78, 91].map((y, i) => '<path d="M0,' + y + ' q25,' + (i % 2 ? 2 : -2) + ' 50,0 t50,0"/>').join('') + '</g>' +
      (hq ? '<rect width="100" height="100" filter="url(#' + P + '-gr)"/>' : '') +
      '<rect width="100" height="100" fill="url(#' + P + '-vig)"/>' +
      // тарелка
      (hq ? '<ellipse cx="53" cy="58" rx="42" ry="40" fill="#1a0f05" opacity=".38" filter="url(#' + P + '-bl)"/>' : '<ellipse cx="53" cy="58" rx="46" ry="44" fill="url(#' + P + '-ps)"/>') +
      circ(cx, cy, 42, 'url(#' + P + '-rim)', '#cbc5b4', .6) +
      '<path d="M18,30 A38,38 0 0 1 52,12" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      circ(cx, cy, 32.5, 'url(#' + P + '-well)', '#d4cfc0', .5);
    if (hasWater) o += circ(cx, cy, 31, 'url(#' + P + (dish.ing.some(([f]) => f === 'beet') ? '-borsch' : '-broth') + ')', '#c68d2e', .5) + Array.from({length: 9}, () => circ(cx + J(rnd, 40), cy + J(rnd, 40), .6 + rnd() * 1.2, '#fff3c4', '', 0, .55)).join('') + hl(cx - 10, cy - 14, 9, 2.6, -25, .3);
    if (hasSauce) o += circ(cx, cy + 1, 27, 'url(#' + P + '-sauce)', '#9e2a18', .4) + hl(cx - 8, cy - 12, 10, 3, -25, .3);
    if (special) o += cinnabon(P, rnd);
    else if (emoji) o += '<text x="50" y="64" font-size="38" text-anchor="middle">' + emoji + '</text>';
    else {
      let foods = '';
      order.forEach(({p, i}) => { const [x, y, s] = pos[i]; foods += DRAW[p](x, y, s, rnd, P); });
      o += '<g filter="url(#' + P + '-sh)">' + foods + '</g>';
    }
    return o + '</svg>';
  }
  root.DishArt = {art};
})(typeof window !== 'undefined' ? window : globalThis);
