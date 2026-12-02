(function () {
  'use strict';
  const P = PipelineModel, $ = id => document.getElementById('pipeline' + id);
  const root = $('Lab');
  const controls = { multiplier: $('Multiplier'), adder: $('Adder'), tP: $('TP'), tS: $('TS'), registerA: $('RegisterA') };
  const colors = ['#ffc857', '#48d6c8', '#b77b93', '#7cb7ff'];
  let c = P.config(), state = P.empty(), timer = null, flashTimer = null;
  const help = {
    stages: ['Pipeline stages', 'Choose a lecture preset or toggle any cut in the diagram. A cut registers every crossing path, keeping A, B and C from the same sample aligned. More stages increase latency in clocks; only a shorter critical stage raises the maximum clock frequency.'],
    registerA: ['Align the A branch', 'A bypasses M1 and S1 before entering S2. It needs one delay register at each earlier cut. Removing those registers lets a newer A meet an older partial result: D then contains mixed sample numbers.'],
    delays: ['Operator propagation delay', 'Each multiplier and adder has the selected delay. The delay of a stage is the sum of its operator delays plus clock-to-output and setup time. Wire and routing delays are neglected.'],
    registerTiming: ['Register timing', 't_P is the launching register clock-to-output delay; t_S is the receiving register setup time. T_clk must be at least t_P + combinational delay + t_S for every stage. Both are zero in the lecture example.'],
    play: ['Play / Pause', 'Advances one clock edge every 1.3 seconds. All registers capture simultaneously using values from before that edge. Colours and tags identify samples, not numeric results.'],
    step: ['One clock edge', 'Loads a new input sample and advances every pipeline register and D by one clock. Sample 1 enters on edge 1 and reaches D on edge 1 + the number of stages.'],
    clear: ['Reset the simulation', 'Sets all input, pipeline and output registers to zero, clears output history and returns to cycle 0. D outputs reset zeros while the pipeline fills. The current cuts and delays are retained.'],
    cut: ['Feed-forward cut', 'Toggle this cut to insert or remove registers on all crossing paths. The main and C paths always cross each cut. A crosses the first two cuts because it is consumed at S2.'],
    tags: ['Sample tags', 'Zero in grey is the register reset value. Positive numbers identify input transactions, beginning with sample 1 at the first edge. Matching colours travel together. A red tag such as 3/4 means different transactions have been combined and the result is wrong.'],
    timing: ['Clock and throughput', 'The longest stage sets T_clk and f_max = 1000/T_clk MHz. After filling the pipeline, one result leaves per clock. Latency is the number of stages multiplied by T_clk. Registers added on bypass lanes preserve sample alignment.'],
  };
  function showHelp(key) {
    const item = Array.isArray(key) ? key : help[key];
    if (item) { $('HelpTitle').textContent = item[0]; $('HelpText').textContent = item[1]; }
  }
  const fmt = n => Number(n.toFixed(3)).toString();
  const color = tag => tag === null || (tag.length === 1 && tag[0] === 0) ? '#657477' : tag.length > 1 ? '#ff6b5f' : colors[(tag[0] - 1) % colors.length];
  const label = tag => tag === null ? '—' : tag.join('/');
  const txt = (x, y, value, fill = '#eef8f6', size = 17, anchor = 'middle') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}">${value}</text>`;
  const wire = (points, tag) => `<polyline points="${points}" fill="none" stroke="${color(tag)}" stroke-width="4" stroke-linejoin="round"/>`;
  function reg(x, y, tag, added = false) {
    return `<g class="pipeline-register" data-help="tags"><rect x="${x-25}" y="${y-22}" width="50" height="44" rx="3" fill="${added ? '#332c21' : '#101e22'}" stroke="${added ? '#b77b93' : '#a7bbb7'}" stroke-width="2"/><rect x="${x-19}" y="${y-15}" width="38" height="30" rx="4" fill="${color(tag)}"/>${txt(x,y+6,label(tag),tag && tag.length > 1 ? '#071013' : '#071013',tag && tag.length > 1 ? 12 : 17)}</g>`;
  }
  function diagram(t) {
    const e = P.evaluate(c, state), tr = e.traces;
    const opX = [270, 470, 670, 870], cutX = [360, 560, 760];
    const top = 72, mid = 200, bottom = 328;
    let svg = '<title>Pipeline sample waves</title><desc>D = ((A times B plus C) plus A) times C. Numbers are sample tags.</desc>';
    let start = 126;
    for (const stage of t.stages) {
      const end = stage.last === 3 ? 961 : cutX[stage.last];
      const critical = Math.abs(stage.delay - t.clock) < 1e-8;
      svg += `<rect x="${start}" y="20" width="${end-start}" height="350" rx="6" fill="${critical ? 'rgba(183,123,147,.13)' : 'rgba(72,214,200,.035)'}"/>`;
      svg += txt((start+end)/2, 393, `${critical ? 'critical: ' : ''}${fmt(stage.delay)} ns`, critical ? '#dba1b8' : '#a7bbb7', 14);
      start = end;
    }
    svg += wire(`100,${mid} 246,${mid}`, state.inputs);
    svg += wire(`100,${top} 270,${top} 270,176`, state.inputs);
    // A is consumed at S2; C continues to M2. Each cut splits a wire colour.
    for (const [lane, y, endOp] of [['a', top, 2], ['c', bottom, 3]]) {
      let x = 100, tag = state.inputs;
      for (let k = 0; k < endOp; k++) {
        const cut = c.cuts.includes(k) && (lane === 'c' || c.registerA);
        const at = cutX[k];
        svg += wire(`${x},${y} ${at},${y}`, tag);
        tag = lane === 'a' ? tr[k].aAfter : tr[k].cAfter;
        if (cut) svg += reg(at, y, state.registers[lane+k] ?? null, true);
        x = at;
      }
      svg += wire(`${x},${y} ${opX[endOp]},${y} ${opX[endOp]},${endOp === 2 ? 176 : 224}`, tag);
    }
    svg += wire(`470,${bottom} 470,224`, tr[1].c);
    for (let k = 0; k < 4; k++) {
      const x = opX[k], next = k === 3 ? 1000 : opX[k+1]-24;
      if (c.cuts.includes(k)) {
        svg += wire(`${x+24},${mid} ${cutX[k]},${mid}`, tr[k].before);
        svg += wire(`${cutX[k]},${mid} ${next},${mid}`, tr[k].after);
        svg += reg(cutX[k], mid, state.registers['m'+k] ?? null, true);
      } else svg += wire(`${x+24},${mid} ${next},${mid}`, tr[k].before);
      svg += `<circle cx="${x}" cy="${mid}" r="24" fill="#101e22" stroke="#a7bbb7" stroke-width="2"/>`;
      svg += txt(x,mid+7,k === 0 || k === 3 ? '×' : '+','#eef8f6',25);
      svg += txt(x,154,`${['M1','S1','S2','M2'][k]} · ${fmt(k === 0 || k === 3 ? c.multiplier : c.adder)} ns`,'#a7bbb7',14);
    }
    for (const [name,y] of [['A',top],['B',mid],['C',bottom]]) svg += reg(75,y,state.inputs) + txt(32,y+6,name);
    svg += reg(1000,mid,state.output) + txt(1044,mid+6,'D');
    for (let k = 0; k < 3; k++) {
      const enabled = c.cuts.includes(k), x = cutX[k];
      svg += `<g class="pipeline-cut" tabindex="0" role="button" aria-label="Toggle cut after ${['M1','S1','S2'][k]}" aria-pressed="${enabled}" data-cut="${k}" data-help="cut"><title>Cut after ${['M1','S1','S2'][k]}</title><rect x="${x-20}" y="405" width="40" height="23" rx="4" fill="${enabled ? '#48d6c8' : '#213337'}" stroke="#657477"/>${txt(x,422,enabled ? 'ON' : 'OFF',enabled ? '#071013' : '#eef8f6',12)}</g>`;
    }
    svg += txt(1045,274,'D · newest right','#a7bbb7',13);
    state.history.forEach((tag,i) => {const x=960+i*48;svg+=`<rect x="${x-21}" y="288" width="42" height="28" rx="4" fill="${color(tag)}"/>`+txt(x,308,label(tag),'#071013',tag.length>1?12:16);});
    svg += txt(1080,350,'Sample tags','#a7bbb7',13);
    $('Diagram').innerHTML = svg;
  }
  function timingChart(t) {
    const max = Math.max(t.baseline, t.clock) * 1.15, x = v => 100 + v / max * 500;
    const bottom = 218;
    let svg = '<title>Delay per pipeline stage</title>';
    t.stages.forEach((s,i) => {
      const y = 24+i*43, critical = Math.abs(s.delay-t.clock)<1e-8;
      svg += txt(8,y+18,`Stage ${i+1}`,'#a7bbb7',15,'start');
      svg += `<rect x="100" y="${y}" width="${x(s.delay)-100}" height="26" rx="3" fill="${critical?'#b77b93':'#48d6c8'}"/>`;
      svg += txt(x(s.delay)+8,y+18,`${fmt(s.delay)} ns`,'#eef8f6',14,'start');
    });
    for (const [v,label,color] of [[t.clock,'T_clk','#ffc857'],[t.baseline,'No pipeline','#a7bbb7']]) {
      svg += `<path d="M ${x(v)} 12 V ${bottom}" stroke="${color}" stroke-dasharray="5 5"/>` + txt(x(v),label === 'T_clk' ? 10 : 258,label,color,12);
    }
    svg += `<path d="M 100 ${bottom} H 600" stroke="#a7bbb7"/>`;
    for(let i=0;i<=5;i++)svg+=txt(x(max*i/5),242,fmt(max*i/5),'#a7bbb7',13);
    $('Timing').innerHTML = svg;
  }
  function render() {
    const t = P.timing(c);
    $('Stages').value = t.latencyCycles;
    controls.registerA.disabled = c.cuts.length === 0;
    $('Cycle').textContent = `Cycle ${state.cycle}`;
    $('Warning').hidden = !c.cuts.length || c.registerA;
    $('Warning').textContent = 'No register on A: A arrives early and D mixes samples.';
    $('Limit').textContent = t.operatorLimited ? 'Another cut does not raise f_max: the slowest stage is an operator that is not split.' : t.redundantCut ? 'This additional cut does not raise f_max: another stage still sets the clock period.' : '';
    $('Metrics').innerHTML = [['T_clk',`${fmt(t.clock)} ns`],['f_max',`${t.frequency.toFixed(1)} MHz`],['Latency',`${t.latencyCycles} cycles · ${fmt(t.latencyNs)} ns`],['Added registers',t.registers]].map(([k,v])=>`<div data-help="timing" tabindex="0"><span>${k}</span><strong>${v}</strong></div>`).join('');
    $('Baseline').textContent = `One result per clock after filling · Without pipelining: ${fmt(t.baseline)} ns, ${t.baselineFrequency.toFixed(1)} MHz, 1 cycle.`;
    diagram(t); timingChart(t);
  }
  function stop() { clearInterval(timer); timer = null; $('Play').textContent = 'Play'; $('Play').setAttribute('aria-pressed','false'); }
  function clear() { stop(); state = P.empty(); root.classList.remove('pipeline-edge'); render(); }
  function cycle() {
    state = P.step(c,state); render(); root.classList.add('pipeline-edge');
    clearTimeout(flashTimer); flashTimer = setTimeout(()=>root.classList.remove('pipeline-edge'),260);
  }
  function toggle() {
    if(timer)stop();else { $('Play').textContent='Pause';$('Play').setAttribute('aria-pressed','true');timer=setInterval(cycle,1300); }
  }
  function toggleCut(k) { c.cuts = c.cuts.includes(k) ? c.cuts.filter(v=>v!==k) : [...c.cuts,k].sort(); clear(); }
  $('Stages').addEventListener('change',()=>{c.cuts=[...P.presets[Number($('Stages').value)-1]];clear();});
  for(const [key,el] of Object.entries(controls))el.addEventListener('input',()=>{c=P.config({...c,[key]:el.type==='checkbox'?el.checked:Number(el.value)});el.type==='checkbox'?el.checked=c[key]:el.value=c[key];clear();});
  $('Defaults').addEventListener('click',()=>{c=P.config();for(const [key,el]of Object.entries(controls))if(el.type==='checkbox')el.checked=c[key];else el.value=c[key];clear();});
  $('Play').addEventListener('click',toggle);$('Step').addEventListener('click',cycle);$('Clear').addEventListener('click',clear);
  $('Diagram').addEventListener('click',e=>{const cut=e.target.closest('[data-cut]');if(cut)toggleCut(Number(cut.dataset.cut));});
  $('Diagram').addEventListener('keydown',e=>{const cut=e.target.closest('[data-cut]');if(cut&&['Enter',' '].includes(e.key)){e.preventDefault();toggleCut(Number(cut.dataset.cut));}});
  for(const event of ['mouseover','focusin'])root.addEventListener(event,e=>{const node=e.target.closest('[data-help]');if(node)showHelp(node.dataset.help);});
  window.addEventListener('hashchange',()=>{if(location.hash!=='#pipeline')stop();});
  window.PipelineLab={render,showHelp,stop};render();
})();
