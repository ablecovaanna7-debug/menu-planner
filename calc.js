/* Чистая логика: пересчёт блюда под калорийность, форматирование мер. Без DOM. */
(function (root) {
  const FRAC = {0.25: '¼', 0.5: '½', 0.75: '¾'};

  function roundStep(x, step) { return Math.round(x / step) * step; }

  function per(food, g) {
    const m = g / 100;
    return {k: food.k * m, p: food.p * m, f: food.f * m, c: food.c * m};
  }

  function baseKcal(dish, FOODS) {
    return dish.ing.reduce((s, [f, g]) => s + FOODS[f].k * g / 100, 0);
  }

  /* Пересчитывает блюдо под target ккал. Возвращает граммовки (округлённые под кухонные весы)
     и ФАКТИЧЕСКИЕ ккал/БЖУ — их и надо показывать, а не цель. */
  function scaleDish(dish, target, FOODS) {
    const k0 = baseKcal(dish, FOODS);
    const k = k0 > 0 ? target / k0 : 1;
    const items = dish.ing.map(([f, g0]) => {
      const food = FOODS[f];
      let g = roundStep(g0 * k, food.step);
      if (g < food.step) g = food.step;
      return {f, g};
    });
    const sumK = () => items.reduce((s, it) => s + FOODS[it.f].k * it.g / 100, 0);

    // Докрутка: двигаем «корректирующий» продукт, чтобы попасть в цель точнее
    const adj = items.find(it => it.f === dish.adj);
    if (adj) {
      const food = FOODS[adj.f];
      if (food.k > 0) {
        for (let i = 0; i < 2; i++) {
          const err = target - sumK();
          const dg = roundStep(err / (food.k / 100), food.step);
          if (dg === 0) break;
          adj.g = Math.max(food.step, adj.g + dg);
        }
      }
    }

    let tk = 0, tp = 0, tf = 0, tc = 0, weight = 0;
    const out = items.map(it => {
      const food = FOODS[it.f];
      const n = per(food, it.g);
      tk += n.k; tp += n.p; tf += n.f; tc += n.c;
      const cooked = Math.round(it.g * (food.cook || 1));
      if (!food.oil) weight += cooked;
      return {f: it.f, g: it.g, cooked, kcal: Math.round(n.k)};
    });
    return {
      items: out, kcal: Math.round(tk), p: Math.round(tp), fat: Math.round(tf), c: Math.round(tc),
      weight, k, k0, target,
    };
  }

  function plural(n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  function fmtNum(q) {
    const whole = Math.floor(q + 1e-9);
    const frac = Math.round((q - whole) * 4) / 4;
    if (frac === 0) return {text: String(whole), frac: false, whole};
    if (frac === 1) return {text: String(whole + 1), frac: false, whole: whole + 1};
    return {text: (whole ? whole : '') + FRAC[frac], frac: true, whole};
  }

  /* «≈ 2 ломтика» — бытовая мера, чтобы не взвешивать всё до грамма */
  function household(food, g) {
    if (food.oil) {
      if (g >= 12) { const q = Math.round(g / 13.5 * 2) / 2; return '≈ ' + fmtNum(q).text + ' ст. л.'; }
      const q = Math.max(0.5, Math.round(g / 4.5 * 2) / 2);
      return '≈ ' + fmtNum(q).text + ' ч. л.';
    }
    const u = food.unit;
    if (!u) return '';
    let q;
    if (u.g <= 5) q = Math.max(1, Math.round(g / u.g));
    else if (u.half) q = Math.round(g / u.g * 2) / 2;
    else q = Math.round(g / u.g * 4) / 4;
    if (q <= 0) return '';
    const num = fmtNum(q);
    const form = num.frac ? u.n[1] : plural(num.whole, u.n);
    return '≈ ' + num.text + ' ' + form;
  }

  function fmtQty(food, g) {
    const v = Math.round(g * 10) / 10;
    return (Number.isInteger(v) ? v : String(v).replace('.', ',')) + (food.ml ? ' мл' : ' г');
  }

  const api = {scaleDish, baseKcal, household, fmtQty, plural, roundStep};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof window !== 'undefined' ? window : globalThis);
