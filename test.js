const assert = require('node:assert/strict');
const {poisson, calculate, compare, generate, center} = require('./lib/poisson');
const {distance, cluster} = require('./lib/clusters');

// Для λ = 2 обе соседние моды должны быть равны единице.
assert.deepEqual(poisson(2).slice(0,3), [[0,0.5],[1,1],[2,1]]);
assert.deepEqual(poisson(0), [[0,1]]);
for (const x of [-1,NaN,101]) assert.throws(() => poisson(x));
assert.equal(compare(poisson(4),poisson(10)), '<');
assert.equal(compare(poisson(4),poisson(4)), '=');
assert.equal(compare(poisson(10),poisson(4)), '>');

// Сумму 3 дают две пары с разными степенями.
const a = [[0,0.5],[1,1]], b = [[2,1],[3,0.3]];
assert.deepEqual(calculate(a,b,'+'), [[2,0.5],[3,1],[4,0.3]]);
assert.deepEqual(calculate(a,b,'-'), [[-3,0.3],[-2,0.5],[-1,1]]);
assert.deepEqual(calculate(a,b,'*'), [[0,0.5],[2,1],[3,0.3]]);
assert.deepEqual(calculate(a,b,'/'), [[0,0.5],[1/3,0.3],[0.5,1]]);
assert.throws(() => calculate(b,a,'/'), /ноль/);
for (const n of [99,301,150.5]) assert.throws(() => generate(n,15));
assert.deepEqual(generate(100,15),generate(100,15));
assert.equal(distance(a,b),Math.sqrt(2.34));
const sample = generate(300,15).map(v => v.points);
assert.equal(cluster(sample,{k:1}).length,1);
assert.equal(cluster(sample,{k:300}).length,300);
assert.throws(() => cluster(sample,{k:301}));
assert.throws(() => cluster(sample,{threshold:-1}));
assert.equal(cluster([a,a,b],{threshold:0}).length,2);

// Проверяем диаметр прямым перебором всех пар в каждой группе.
const data = generate(150,15);
const points = data.map(v => v.points);
for (const options of [{k:4},{threshold:2}]) {
  const groups = cluster(points,options);
  if (options.k) assert.equal(groups.length,4);
  assert.deepEqual(groups.flatMap(g => g.indices).sort((a,b) => a-b), points.map((_,i) => i));
  for (const {indices,diameter} of groups) {
    let max = 0;
    for (const i of indices)
      for (const j of indices) max = Math.max(max,distance(points[i],points[j]));
    assert.equal(max,diameter);
    if (options.threshold) assert.ok(max <= options.threshold);
    const values = indices.map(i => data[i].lambda);
    console.log(indices.length,Math.min(...values),Math.max(...values),diameter.toFixed(6));
  }
  console.log(options,groups.length);
}
for (const op of ['+','-','*','/']) {
  const result = calculate(poisson(4),poisson(10),op);
  console.log(op,result.length,center(result));
}
console.log('Проверки пройдены');
