'use strict';
const el = id => document.getElementById(id);
const number = id => el(id).valueAsNumber;
const fmt = x => +x.toFixed(6);
const log = [];

// На экране оставляем сводку, в файл записываем все пары без округления.
function record(message, data) {
  const title = new Date().toISOString() + '  ' + message;
  log.push(title, JSON.stringify(data), '');
  const line = document.createElement('p');
  line.textContent = title;
  el('history').prepend(line);
}

el('save').onclick = () => {
  const file = new Blob(['\uFEFF', log.join('\r\n')], {type:'text/plain;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'poisson-15.log';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
};

function table(headers, rows) {
  const row = (cells, tag) => '<tr>' + cells.map(v => '<'+tag+'>'+v+'</'+tag+'>').join('') + '</tr>';
  return '<div class="scroll"><table><thead>' + row(headers,'th') +
    '</thead><tbody>' + rows.map(r => row(r,'td')).join('') + '</tbody></table></div>';
}

function details(label, points) {
  return '<details><summary>' + label + ' · точек ' + points.length + '</summary>' +
    table(['x','μ(x)'], points.map(pair => pair.map(fmt))) + '</details>';
}

// У каждой величины своя ось x, чтобы произведение не сжимало исходные графики.
function plot(label, points, color) {
  const lo = points[0][0], hi = points.at(-1)[0];
  const pos = x => hi === lo ? 440 : 50 + 780*(x-lo)/(hi-lo);
  let svg = '<div class="plot"><svg viewBox="0 0 880 155" role="img" aria-label="'+label+'">';
  svg += '<text x="8" y="16" fill="'+color+'" font-weight="bold">'+label+'</text>';
  for (const u of [0,0.5,1]) {
    const y = 124 - 94*u;
    svg += '<path stroke="#d7e2e8" d="M50 '+y+'h780"/><text x="6" y="'+(y+5)+'">'+u+'</text>';
  }
  for (const [x,u] of points) {
    svg += '<path stroke="'+color+'" stroke-width="'+(points.length > 100 ? 1 : 4)+
      '" d="M'+pos(x)+' 124v-'+(94*u)+'"><title>x = '+fmt(x)+', μ = '+fmt(u)+'</title></path>';
  }
  const ticks = hi === lo ? [lo] : [lo,(hi+lo)/2,hi];
  for (const x of ticks)
    svg += '<text text-anchor="middle" x="'+pos(x)+'" y="146">'+fmt(x)+'</text>';
  return svg + '<text x="864" y="146">x</text></svg></div>';
}

function calculate() {
  const a = number('a'), b = number('b'), op = el('op').value;
  const A = Fuzzy.poisson(a), B = Fuzzy.poisson(b);
  const C = op === '?' ? null : Fuzzy.calculate(A,B,op);
  const sign = Fuzzy.compare(A,B);
  const title = C ? 'A ' + op + ' B · центр тяжести ' + fmt(Fuzzy.center(C)) :
    'По центру тяжести A ' + sign + ' B';
  const display = (label, points, color) => {
    const name = label + ' · центр ' + fmt(Fuzzy.center(points));
    return plot(name,points,color) + details('Таблица ' + label, points);
  };
  el('result').innerHTML = '<strong>' + title.replace('<','&lt;') + '</strong>' +
    display('A',A,'#295eaa') + display('B',B,'#b35120') +
    (C ? display('Результат',C,'#007669') : '');
  record('λA = '+a+', λB = '+b+' · '+title, {a,b,op,A,B,C,sign,cutoff:Fuzzy.cutoff});
}

el('mode').onchange = () => {
  const fixed = el('mode').value === 'k';
  el('param').textContent = fixed ? 'Группы K' : 'Диаметр ≤';
  el('limit').value = fixed ? 4 : 2;
};

// Сохраняем исходные номера объектов при сортировке групп по λ.
function analyze() {
  const n = number('n'), seed = number('seed');
  const data = Fuzzy.generate(n,seed);
  const options = {[el('mode').value]:number('limit')};
  const groups = Clusters.cluster(data.map(item => item.points),options);
  const range = g => g.indices.map(i => data[i].lambda);
  groups.sort((a,b) => Math.min(...range(a)) - Math.min(...range(b)));
  const rows = groups.map((group,i) => {
    const values = range(group);
    for (const j of group.indices) data[j].group = i+1;
    return [i+1, values.length, Math.min(...values), Math.max(...values), fmt(group.diameter)];
  });
  const title = n+' объектов · зерно '+seed+' · '+ (options.k ? 'K = '+options.k :
    'порог '+options.threshold) + ' · групп '+groups.length;
  el('groups').innerHTML = '<strong>'+title+'</strong>' +
    table(['Группа','Размер','Мин. λ','Макс. λ','Диаметр'],rows) +
    '<details><summary>Состав выборки</summary>' +
    table(['№','λ','Центр','Группа'],data.map((v,i) => [i+1,v.lambda,fmt(Fuzzy.center(v.points)),v.group])) +
    '</details>';
  record(title,{seed,options,rows,data});
}

function bind(form, target, action) {
  el(form).onsubmit = event => {
    event.preventDefault();
    try {
      action();
    } catch (error) {
      el(target).innerHTML = '<p class="error"></p>';
      el(target).firstChild.textContent = error.message;
      record('Ошибка · '+error.message, Array.from(el(form).elements, field => field.value));
    }
  };
}

bind('calc','result',calculate);
bind('analysis','groups',analyze);
calculate();
analyze();
