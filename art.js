/* Рисует блюдо сверху на тарелке (SVG) по составу продуктов. Без внешних файлов. */
(function (root) {
  const BG = '#e9dcc6';
  const f = n => Math.round(n * 10) / 10;
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mkRng(seed) {
    let a = seed;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const circ = (x, y, r, fill, st, sw) => '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width="' + (sw || .5) + '"' : '') + '/>';
  const ell = (x, y, rx, ry, rot, fill, st) => '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="rotate(' + f(rot) + ' ' + f(x) + ' ' + f(y) + ')" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width=".5"' : '') + '/>';
  const rect = (x, y, w, h, rot, fill, st, rx) => '<rect x="' + f(x - w / 2) + '" y="' + f(y - h / 2) + '" width="' + f(w) + '" height="' + f(h) + '" rx="' + f(rx || 1) + '" transform="rotate(' + f(rot) + ' ' + f(x) + ' ' + f(y) + ')" fill="' + fill + '"' + (st ? ' stroke="' + st + '" stroke-width=".6"' : '') + '/>';
  function slice(x, y, r, rot, col, inner) { // половинка дольки
    const p = (k) => 'M' + f(-r * k) + ',0 A' + f(r * k) + ',' + f(r * k) + ' 0 0 1 ' + f(r * k) + ',0 Z';
    return '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot) + ')"><path d="' + p(1) + '" fill="' + col + '"/><path d="' + p(.78) + '" fill="' + inner + '" transform="translate(0 .4)"/></g>';
  }
  function wavy(x, y, rot, col) {
    return '<path d="M-7,0 q2,-4 4,0 t4,0 t4,0 t4,0" transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot) + ')" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round"/>';
  }

  // каждый рисовальщик: (x, y, s, rnd) -> svg-строка кластера
  const J = (rnd, a) => (rnd() - .5) * a;
  const DRAW = {
    chicken(x, y, s, r) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 9 * s), cy = y + (i - 1) * 5.5 * s; o += rect(cx, cy, 12 * s, 6.5 * s, J(r, 50), '#d9a066', '#a8703a', 2.5) + rect(cx, cy, 8 * s, 1, J(r, 10), '#b98048', '', .5); } return o; },
    tuna(x, y, s, r) { let o = ''; for (let i = 0; i < 6; i++) o += ell(x + J(r, 12 * s), y + J(r, 10 * s), 3.6 * s, 2 * s, r() * 180, i % 2 ? '#cfa98d' : '#dcb99f', '#b58e72'); return o; },
    egg(x, y, s, r) { return ell(x, y, 8 * s, 6.5 * s, J(r, 40), '#fffdf6', '#e6dfc9') + circ(x + J(r, 2), y + J(r, 2), 3 * s, '#f6b52a', '#e09a14'); },
    rice(x, y, s, r) { let o = ''; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 8.5 * s; o += ell(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, 1.5 * s, .8 * s, r() * 180, '#fbf8ee', '#e0d9c4'); } return o; },
    bulgur(x, y, s, r) { let o = ''; for (let i = 0; i < 32; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 8.5 * s; o += circ(x + Math.cos(a) * d, y + Math.sin(a) * d * .85, 1 * s, i % 3 ? '#d6a458' : '#c28d3f'); } return o; },
    pasta(x, y, s, r) { let o = ''; for (let i = 0; i < 6; i++) o += wavy(x + J(r, 6 * s), y + (i - 2.5) * 2.6 * s, J(r, 30), i % 2 ? '#ecc866' : '#e3b957'); return o; },
    oats(x, y, s, r) { let o = circ(x, y, 10 * s, '#e4d2a8', '#c9b17f'); for (let i = 0; i < 14; i++) o += ell(x + J(r, 14 * s), y + J(r, 14 * s), 1.4 * s, .8 * s, r() * 180, '#cdb583'); return o; },
    potato(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) o += ell(x + J(r, 12 * s), y + J(r, 10 * s), 5 * s, 3 * s, r() * 180, '#eac45e', '#c4962e'); return o; },
    bread(x, y, s, r) { let o = ''; for (let i = 0; i < 2; i++) { const cx = x + (i - .5) * 6 * s, cy = y + (i - .5) * 3 * s; o += rect(cx, cy, 13 * s, 13 * s, J(r, 14), '#a97a45', '', 3 * s) + rect(cx, cy, 10.5 * s, 10.5 * s, 0, '#e8c995', '', 2 * s); } return o; },
    crisp(x, y, s, r) { let o = ''; for (let i = 0; i < 2; i++) { o += rect(x + (i - .5) * 4 * s, y + (i - .5) * 4 * s, 13 * s, 8 * s, J(r, 20), '#d8b078', '#b88a4e', 1.2); for (let k = 0; k < 4; k++) o += circ(x + J(r, 9 * s) + (i - .5) * 4 * s, y + J(r, 5 * s), .6, '#b88a4e'); } return o; },
    beans(x, y, s, r) { let o = ''; for (let i = 0; i < 9; i++) o += ell(x + J(r, 14 * s), y + J(r, 12 * s), 2.2 * s, 1.5 * s, r() * 180, '#f5ecd6', '#d9ccaa'); return o; },
    cucumber(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 3.6 * s, '#5fa84b') + circ(cx, cy, 2.9 * s, '#c9e6a4') + circ(cx, cy, 1.1 * s, '#e6f2c8'); } return o; },
    tomato(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) { const cx = x + J(r, 11 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 3.9 * s, '#e0453a') + circ(cx - 1.1 * s, cy - 1.1 * s, 1.1 * s, '#f2897f'); } return o; },
    greens(x, y, s, r) { let o = ''; for (let i = 0; i < 7; i++) o += ell(x + J(r, 12 * s), y + J(r, 10 * s), 2.6 * s, 1.2 * s, r() * 180, i % 2 ? '#4a9d46' : '#6ab85a'); return o; },
    avocado(x, y, s, r) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 10 * s), cy = y + J(r, 9 * s); o += ell(cx, cy, 5 * s, 3.2 * s, r() * 180, '#5d8f2f') + ell(cx, cy, 4.2 * s, 2.5 * s, 0, '#c4dc6b'); } return o; },
    banana(x, y, s, r) { let o = ''; for (let i = 0; i < 5; i++) { const cx = x + J(r, 13 * s), cy = y + J(r, 11 * s); o += circ(cx, cy, 3.4 * s, '#f6d867', '#d9b83e') + circ(cx, cy, 1 * s, '#e8c75a'); } return o; },
    apple(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) o += slice(x + J(r, 12 * s), y + J(r, 9 * s), 4.6 * s, r() * 360, '#d9453d', '#f6efc4'); return o; },
    pear(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) o += slice(x + J(r, 12 * s), y + J(r, 9 * s), 4.6 * s, r() * 360, '#a9c24d', '#f3efc0'); return o; },
    kiwi(x, y, s, r) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 9 * s), cy = y + J(r, 8 * s); o += circ(cx, cy, 4 * s, '#8b6a3a') + circ(cx, cy, 3.4 * s, '#8fc742') + circ(cx, cy, 1.1 * s, '#e9f0b5'); for (let k = 0; k < 6; k++) o += circ(cx + Math.cos(k) * 2 * s, cy + Math.sin(k) * 2 * s, .3, '#2b2b1a'); } return o; },
    mandarin(x, y, s, r) { let o = ''; for (let i = 0; i < 3; i++) { const cx = x + J(r, 10 * s), cy = y + J(r, 8 * s); o += circ(cx, cy, 5 * s, '#f28f2b', '#d9731a') + circ(cx - 1.4 * s, cy - 1.4 * s, 1.3 * s, '#f9bb74'); } return o; },
    almond(x, y, s, r) { let o = ''; for (let i = 0; i < 7; i++) o += ell(x + J(r, 11 * s), y + J(r, 9 * s), 2 * s, 1.2 * s, r() * 180, '#a9744a', '#7d522e'); return o; },
    walnut(x, y, s, r) { let o = ''; for (let i = 0; i < 4; i++) { const cx = x + J(r, 10 * s), cy = y + J(r, 9 * s); o += circ(cx, cy, 2.6 * s, '#bf9566', '#8f6a40') + '<path d="M' + f(cx - 1.6 * s) + ',' + f(cy) + ' q' + f(1.6 * s) + ',' + f(-1.6 * s) + ' ' + f(3.2 * s) + ',0" fill="none" stroke="#8f6a40" stroke-width=".5"/>'; } return o; },
    choc(x, y, s, r) { let o = ''; for (let i = 0; i < 3; i++) o += rect(x + (i - 1) * 4.5 * s, y + J(r, 4 * s), 4.2 * s, 4.2 * s, J(r, 20), '#4a2c20', '#2f1b13', .8); return o; },
  };

  function art(dish, FOODS, cls) {
    const rnd = mkRng(hash(dish.id));
    const skip = new Set(['oil', 'water', 'milk']);
    const hasWater = dish.ing.some(([f]) => f === 'water');
    const hasSauce = dish.ing.some(([f]) => f === 'passata');
    let parts = dish.ing.filter(([f]) => !skip.has(f) && f !== 'passata' && DRAW[f])
      .sort((a, b) => b[1] * (FOODS[b[0]].cook || 1) - a[1] * (FOODS[a[0]].cook || 1)).map(p => p[0]);
    const emoji = !parts.length ? (FOODS[dish.ing[0][0]] || {}).e || '🍽' : '';
    if (!parts.length) parts = ['oats'];
    // порядок рисования: «подложка» (зерно, паста, картофель, хлеб) ниже, мелочь выше
    const layer = f => ({rice: 0, bulgur: 0, pasta: 0, oats: 0, potato: 1, bread: 1, crisp: 1, beans: 2}[f] ?? 3);
    const cx = 50, cy = 52;
    const pos = [];
    if (parts.length === 1) pos.push([cx, cy, 2.3]);
    else if (parts.length === 2) { pos.push([cx - 14, cy, 1.8], [cx + 15, cy + 1, 1.8]); }
    else {
      pos.push([cx, cy, 1.7]);
      const ring = parts.length - 1;
      for (let i = 0; i < ring; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / ring + .3; pos.push([cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, ring > 4 ? 1.05 : 1.3]); }
    }
    const order = parts.map((p, i) => ({p, i})).sort((a, b) => layer(a.p) - layer(b.p));
    let o = '<svg viewBox="0 0 100 100" class="art ' + (cls || '') + '" role="img" aria-label="' + dish.n.replace(/"/g, '') + '" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="100" height="100" fill="' + BG + '"/>' +
      '<g opacity=".25">' + [0, 1, 2, 3, 4].map(i => '<rect x="0" y="' + (i * 22 + 4) + '" width="100" height="2" fill="#bba98a"/>').join('') + '</g>' +
      '<ellipse cx="52" cy="56" rx="42" ry="40" fill="#000" opacity=".12"/>' +
      circ(cx, cy, 42, '#ffffff', '#d7d2c6', .8) + circ(cx, cy, 34, '#f4f2ec', '#e5e1d6', .6);
    if (hasWater) o += circ(cx, cy, 33, '#e9b95a') + circ(cx, cy, 28, '#f0c874', '', 0).replace('/>', ' opacity=".7"/>');
    if (hasSauce) { o += circ(cx, cy + 1, 27, '#d94a30') + circ(cx - 5, cy - 6, 14, '#e5634a').replace('/>', ' opacity=".6"/>'); }
    if (emoji) o += '<text x="50" y="64" font-size="38" text-anchor="middle">' + emoji + '</text>';
    else order.forEach(({p, i}) => { const [x, y, s] = pos[i]; o += DRAW[p](x, y, s, rnd); });
    return o + '</svg>';
  }
  root.DishArt = {art};
})(typeof window !== 'undefined' ? window : globalThis);
