(function (root) {
  'use strict';
  const presets = [[], [1], [0, 2], [0, 1, 2]];
  function config(input = {}) {
    const delay = (v, fallback, min) => Number.isFinite(Number(v)) ? Math.max(min, Number(v)) : fallback;
    return {
      cuts: [...new Set(input.cuts || presets[2])].filter(k => Number.isInteger(k) && k >= 0 && k < 3).sort(),
      registerA: input.registerA !== false,
      multiplier: delay(input.multiplier, 5, .01), adder: delay(input.adder, 2, .01),
      tP: delay(input.tP, 0, 0), tS: delay(input.tS, 0, 0),
    };
  }
  function timing(input) {
    const c = config(input), ops = [c.multiplier, c.adder, c.adder, c.multiplier];
    const ends = [...c.cuts, 3];
    let first = 0;
    const stages = ends.map(last => {
      const stage = { first, last, delay: c.tP + ops.slice(first, last + 1).reduce((a, b) => a + b, 0) + c.tS };
      first = last + 1; return stage;
    });
    const clock = Math.max(...stages.map(s => s.delay));
    const baseline = c.tP + 2 * c.multiplier + 2 * c.adder + c.tS;
    return { stages, clock, frequency: 1000 / clock, latencyCycles: stages.length,
      latencyNs: stages.length * clock, baseline, baselineFrequency: 1000 / baseline,
      registers: c.cuts.reduce((sum, k) => sum + 2 + (c.registerA && k < 2 ? 1 : 0), 0),
      operatorLimited: c.cuts.length > 0 && Math.abs(clock - (c.tP + Math.max(...ops) + c.tS)) < 1e-9,
      redundantCut: c.cuts.some(cut => {
        const remaining = c.cuts.filter(k => k !== cut); let begin = 0;
        const delays = [...remaining, 3].map(end => {
          const value = c.tP + ops.slice(begin, end + 1).reduce((a,b) => a+b, 0) + c.tS;
          begin = end + 1; return value;
        });
        return Math.abs(Math.max(...delays) - clock) < 1e-9;
      }) };
  }
  const union = (...tags) => tags.some(tag => tag === null) ? null : [...new Set(tags.flat())].sort((a, b) => a - b);
  // Tag 0 denotes the reset value, rather than a new input transaction.
  const empty = () => ({ cycle: 0, inputs: [0], registers: {
    m0: [0], m1: [0], m2: [0], a0: [0], a1: [0], c0: [0], c1: [0], c2: [0],
  }, output: [0], history: [] });
  function evaluate(input, state) {
    const c = config(input), captures = {}, traces = [];
    let a = state.inputs, b = state.inputs, cc = state.inputs, main;
    for (let k = 0; k < 4; k++) {
      main = k === 0 ? union(a, b) : union(main, k === 1 ? cc : k === 2 ? a : cc);
      const trace = { a, c: cc, before: main };
      if (c.cuts.includes(k)) {
        captures['m' + k] = main; captures['c' + k] = cc;
        main = state.registers['m' + k] ?? null;
        cc = state.registers['c' + k] ?? null;
        if (k < 2 && c.registerA) {
          captures['a' + k] = a; a = state.registers['a' + k] ?? null;
        }
      }
      traces.push({ ...trace, after: main, aAfter: a, cAfter: cc });
    }
    return { captures, traces, result: main };
  }
  function step(input, state) {
    const next = evaluate(input, state), cycle = state.cycle + 1;
    return { cycle, inputs: [cycle], registers: next.captures, output: next.result,
      history: next.result === null ? state.history : [...state.history, next.result].slice(-4) };
  }
  const api = { presets, config, timing, empty, evaluate, step, union };
  if (typeof module !== 'undefined') module.exports = api; else root.PipelineModel = api;
})(typeof window === 'undefined' ? globalThis : window);
