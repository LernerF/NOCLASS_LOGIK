(function () {
  'use strict';
  const cutoff = 0.001;

  // Идём от моды в обе стороны, чтобы не вычислять факториалы.
  function poisson(lambda) {
    if (!Number.isFinite(lambda) || lambda < 0 || lambda > 100)
      throw Error('Введите λ от 0 до 100.');
    const m = Math.floor(lambda), points = [[m, 1]];
    let u = 1;
    for (let x = m; x > 0; x--) {
      u *= x / lambda;
      if (u < cutoff) break;
      points.push([x - 1, u]);
    }
    points.reverse();
    u = 1;
    for (let x = m + 1; ; x++) {
      u *= lambda / x;
      if (u < cutoff) break;
      points.push([x, u]);
    }
    return points;
  }

  // Для одинаковых результатов разных пар сохраняем наибольшую степень.
  function calculate(a, b, op) {
    const ops = {
      '+': (x,y) => x+y, '-': (x,y) => x-y,
      '*': (x,y) => x*y, '/': (x,y) => x/y
    };
    if (!Object.hasOwn(ops, op)) throw Error('Неизвестная операция');
    if (op === '/' && b.some(([y]) => y === 0))
      throw Error('В носителе B есть ноль. Для деления попробуйте λB = 10.');
    const result = new Map();
    for (const [x,u] of a) {
      for (const [y,v] of b) {
        const z = ops[op](x,y);
        result.set(z, Math.max(result.get(z) || 0, Math.min(u,v)));
      }
    }
    return [...result].sort(([x],[y]) => x-y);
  }

  // Ранжируем величины по центру тяжести.
  function center(points) {
    let mass = 0, moment = 0;
    for (const [x,u] of points) {
      mass += u;
      moment += x*u;
    }
    return moment / mass;
  }

  function compare(a,b) {
    const delta = center(a) - center(b);
    return Math.abs(delta) < 1e-10 ? '=' : delta < 0 ? '<' : '>';
  }

  // При том же зерне генератор повторит выборку.
  function generate(n, seed) {
    if (!Number.isInteger(n) || n < 100 || n > 300)
      throw Error('Количество должно быть целым от 100 до 300.');
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
      throw Error('Зерно должно быть целым от 0 до 4294967295.');
    return Array.from({length:n}, () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      const lambda = (100 + Math.floor(seed / 2**32 * 3901)) / 100;
      return {lambda, points:poisson(lambda)};
    });
  }

  const api = {poisson, calculate, center, compare, generate, cutoff};
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Fuzzy = api;
})();
