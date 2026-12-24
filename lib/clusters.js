(function () {
  'use strict';

  // Вне носителя степень равна нулю. Обходим два упорядоченных списка.
  function distance(a,b) {
    let i = 0, j = 0, sum = 0;
    while (i < a.length || j < b.length) {
      const x = a[i]?.[0] ?? Infinity;
      const y = b[j]?.[0] ?? Infinity;
      if (x < y) sum += a[i++][1] ** 2;
      else if (x > y) sum += b[j++][1] ** 2;
      else sum += (a[i++][1] - b[j++][1]) ** 2;
    }
    return Math.sqrt(sum);
  }

  // Сначала каждый объект образует отдельную группу.
  function cluster(samples, {k, threshold} = {}) {
    const n = samples.length;
    if ((k === undefined) === (threshold === undefined))
      throw Error('Выберите один режим разбиения.');
    if (k !== undefined && (!Number.isInteger(k) || k < 1 || k > n))
      throw Error('Число групп должно быть целым от 1 до ' + n + '.');
    if (threshold !== undefined && (!Number.isFinite(threshold) || threshold < 0))
      throw Error('Порог должен быть неотрицательным.');
    const groups = samples.map((_,i) => ({indices:[i], diameter:0}));
    const d = samples.map(() => new Float64Array(n));
    for (let i = 0; i < n; i++)
      for (let j = 0; j < i; j++)
        d[i][j] = d[j][i] = distance(samples[i], samples[j]);

    // При равных расстояниях берём первую пару по исходным индексам.
    let count = n;
    while (count > (k ?? 1)) {
      let best = Infinity, left, right;
      for (let i = 0; i < n; i++) {
        if (!groups[i]) continue;
        for (let j = i+1; j < n; j++) {
          if (groups[j] && d[i][j] < best) {
            best = d[i][j];
            left = i;
            right = j;
          }
        }
      }
      if (best > (threshold ?? Infinity)) break;
      groups[left].indices.push(...groups[right].indices);
      groups[left].diameter = best;
      groups[right] = null;
      count--;

      // При полной связи обновляем расстояния по более далёкой из двух групп.
      for (let i = 0; i < n; i++) {
        if (groups[i] && i !== left)
          d[i][left] = d[left][i] = Math.max(d[left][i], d[right][i]);
      }
    }
    return groups.filter(Boolean);
  }

  const api = {distance, cluster};
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Clusters = api;
})();
