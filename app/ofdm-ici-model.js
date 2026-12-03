(function(root) {
  'use strict';
  const N = 64, symbols = 16;
  function kernel(x) {
    const denominator = N * Math.sin(Math.PI * x / N);
    if (Math.abs(denominator) < 1e-12) return { re: 1, im: 0 };
    const a = Math.sin(Math.PI * x) / denominator, phase = Math.PI * x * (N - 1) / N;
    return { re: a * Math.cos(phase), im: a * Math.sin(phase) };
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => { s = (1664525 * s + 1013904223) >>> 0; return (s + .5) / 4294967296; };
  }
  function levels(modulation) {
    return modulation === 'qpsk' ? [-1,1].map(x=>x/Math.SQRT2) : [-3,-1,1,3].map(x=>x/Math.sqrt(10));
  }
  function simulate(input = {}) {
    const epsilon = Math.max(0, Math.min(.3, Number(input.epsilon ?? .1)));
    const modulation = input.modulation === 'qpsk' ? 'qpsk' : '16qam';
    const snr = Math.max(0, Math.min(40, Number(input.snr ?? 10)));
    const noise = input.noise === true, seed = input.seed ?? 1;
    const rng = random(seed), noiseRng = random(seed + 98531), L = levels(modulation);
    const data = Array.from({length: symbols}, () => Array.from({length:N}, () => ({re:L[Math.floor(rng()*L.length)],im:L[Math.floor(rng()*L.length)]})));
    const weights = Array.from({length:2*N-1},(_,i)=>kernel(i-N+1+epsilon));
    const desired = kernel(epsilon), gain = Math.hypot(desired.re,desired.im);
    const phase = Math.atan2(desired.im,desired.re), cr = Math.cos(phase), ci = Math.sin(phase);
    const noisePower = noise ? 10 ** (-snr/10) : 0;
    const sigma = Math.sqrt(noisePower/2);
    const gaussian = () => Math.sqrt(-2*Math.log(noiseRng()))*Math.cos(2*Math.PI*noiseRng());
    const received = [], clean = [], transmitted = data.flat();
    for (const X of data) for(let k=0;k<N;k++) {
      let re=0,im=0;
      for(let l=0;l<N;l++) {const w=weights[l-k+N-1], x=X[l];re+=x.re*w.re-x.im*w.im;im+=x.re*w.im+x.im*w.re;}
      const point={re:re*cr+im*ci,im:im*cr-re*ci};
      clean.push(point);
      received.push({re:point.re+sigma*gaussian(),im:point.im+sigma*gaussian()});
    }
    const signalPower=gain*gain, iciPower=Math.max(0,1-signalPower);
    return { N, symbols, epsilon, modulation, snr, noise, seed, gain, phase, signalPower, iciPower,
      iciRatio:iciPower/signalPower, noisePower, transmitted, clean, received,
      ideal:L.flatMap(re=>L.map(im=>({re,im}))) };
  }
  const api={N,symbols,kernel,levels,simulate};
  if(typeof module!=='undefined')module.exports=api;else root.OFDMICI=api;
})(typeof window==='undefined'?globalThis:window);
