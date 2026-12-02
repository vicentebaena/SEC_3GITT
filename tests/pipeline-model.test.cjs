const assert = require('node:assert/strict');
const P = require('../app/pipeline-model.js');
const expected = [[14, 0, [14]], [7, 3, [7, 7]], [5, 5, [5, 4, 5]], [5, 8, [5, 2, 2, 5]]];
for (let i = 0; i < 4; i++) {
  const c = { cuts: P.presets[i] }, t = P.timing(c), [clock, registers, delays] = expected[i];
  assert.equal(t.clock, clock); assert.equal(t.registers, registers);
  assert.deepEqual(t.stages.map(s => s.delay), delays);
  assert.equal(t.frequency, 1000 / clock); assert.equal(t.latencyCycles, i + 1);
  assert.equal(t.latencyNs, clock * (i + 1));
  const overhead = P.timing({ ...c, tP: .7, tS: .3 });
  assert.equal(overhead.clock, clock + 1); assert.equal(overhead.latencyNs, (clock + 1) * (i + 1));
  assert.equal(overhead.baseline, 15);
  let state = P.empty();
  assert.deepEqual(state.inputs, [0]); assert.deepEqual(state.output, [0]);
  for (const tag of Object.values(state.registers)) assert.deepEqual(tag, [0]);
  for (let edge = 1; edge <= 24; edge++) {
    state = P.step(c, state);
    assert.deepEqual(state.output, edge <= i + 1 ? [0] : [edge - (i + 1)]);
    if (edge <= i + 1) assert.deepEqual(state.history.at(-1), [0]);
  }
}
let state = P.empty(); const broken = { cuts: [0, 2], registerA: false };
for (let edge = 1; edge <= 12; edge++) {
  state = P.step(broken, state);
  if (edge > 3) assert.deepEqual(state.output, [edge - 3, edge - 2]);
}
// Every arbitrary cutset must balance both feed-forward lanes.
for (let mask = 0; mask < 8; mask++) {
  const cuts = [0, 1, 2].filter(k => mask & (1 << k)); let s = P.empty();
  for (let edge = 1; edge <= 20; edge++) {
    s = P.step({ cuts }, s);
    assert.deepEqual(s.output, edge <= cuts.length + 1 ? [0] : [edge - cuts.length - 1]);
  }
}
assert.equal(P.union(null, [1]), null);
assert.deepEqual(P.union([2, 1], [1, 3]), [1, 2, 3]);
console.log('Pipelining timing, register counts, coherent sample tags and deliberate misalignment passed.');
