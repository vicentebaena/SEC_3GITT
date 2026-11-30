(function (root) {
  'use strict';
  const defaults = {n:61,fp:.2,fs:.3,attenuation:75,bb:12,bx:12,structure:'transposed',symmetry:true,halfBand:false,adderDelay:2,multiplierDelay:5};
  function besselI0(x) {
    let sum=1,term=1;
    for(let k=1;k<100;k++) {term*=x*x/(4*k*k);sum+=term;if(term<sum*1e-15)break;}
    return sum;
  }
  function kaiserBeta(a) {
    return a>50?.1102*(a-8.7):a>=21?.5842*(a-21)**.4+.07886*(a-21):0;
  }
  function configure(input={}) {
    const c={...defaults,...input};
    c.n=Math.max(5,Math.min(101,Math.round(c.n)));
    c.fp=Math.max(.01,Math.min(.98,Number(c.fp)));
    c.fs=Math.max(c.fp+.01,Math.min(.99,Number(c.fs)));
    if(c.halfBand) {
      c.n=Math.max(7,Math.min(99,4*Math.round((c.n+1)/4)-1));
      c.fp=Math.min(.49,c.fp);c.fs=1-c.fp;c.symmetry=true;
    }
    c.bb=Math.max(4,Math.min(18,Math.round(c.bb)));
    c.bx=Math.max(4,Math.min(18,Math.round(c.bx)));
    c.attenuation=Math.max(20,Math.min(120,Number(c.attenuation)));
    c.adderDelay=Math.max(.1,Number(c.adderDelay));
    c.multiplierDelay=Math.max(.1,Number(c.multiplierDelay));
    return c;
  }
  function design(c) {
    const beta=kaiserBeta(c.attenuation),mid=(c.n-1)/2,fc=(c.fp+c.fs)/2;
    const denom=besselI0(beta);
    const b=Array.from({length:c.n},(_,k)=>{
      const t=k-mid;
      if(c.halfBand&&t!==0&&t%2===0)return 0;
      const ideal=t===0?fc:Math.sin(Math.PI*fc*t)/(Math.PI*t);
      const w=besselI0(beta*Math.sqrt(Math.max(0,1-(2*k/(c.n-1)-1)**2)))/denom;
      return ideal*w;
    });
    // Preserve exact pair symmetry, and the half-band centre coefficient of 1/2.
    for(let k=0;k<Math.floor(c.n/2);k++)b[c.n-1-k]=b[k];
    if(!c.halfBand) {const dc=b.reduce((s,x)=>s+x,0);return b.map(x=>x/dc);}
    b[mid]=.5;
    return b;
  }
  function quantize(b,bits) {
    const scale=(2**(bits-1)-1)/Math.max(...b.map(Math.abs));
    const integers=b.map(x=>Math.round(x*scale)||0);
    return {scale,integers,coefficients:integers.map(x=>x/scale)};
  }
  function accumulatorWidth(integers,bx) {
    const sumAbs=integers.reduce((s,x)=>s+Math.abs(x),0);
    const ymax=2**(bx-1)*sumAbs;
    let width=ymax?Math.ceil(Math.log2(ymax))+1:1;
    // All-nonpositive taps may attain a positive endpoint that needs another sign bit.
    if(ymax===2**(width-1)&&!integers.some(b=>b>0))width++;
    return {sumAbs,ymax,width};
  }
  function magnitude(b,f) {
    let re=0,im=0;
    for(let k=0;k<b.length;k++) {const a=Math.PI*f*k;re+=b[k]*Math.cos(a);im-=b[k]*Math.sin(a);}
    return Math.hypot(re,im);
  }
  function stopbandPeak(b,edge) {
    let peak=0;
    for(let j=0;j<=4096;j++)peak=Math.max(peak,magnitude(b,edge+(1-edge)*j/4096));
    return 20*Math.log10(Math.max(peak,1e-15));
  }
  function analyze(input={},custom=null) {
    const c=configure(input),b=custom?custom.slice():design(c);
    if(custom)c.n=custom.length;
    const q=custom?{integers:custom.slice(),coefficients:custom.slice(),scale:1}:quantize(b,c.bb);
    const q8=quantize(b,8),bound=accumulatorWidth(q.integers,c.bx);
    const naive=c.bx+c.bb+Math.ceil(Math.log2(c.n));
    const serial=c.multiplierDelay+(c.n-1)*c.adderDelay;
    const tree=c.multiplierDelay+Math.ceil(Math.log2(c.n))*c.adderDelay;
    const transposed=c.multiplierDelay+c.adderDelay;
    const critical=c.structure==='direct'?serial:transposed;
    return {config:c,b,...q,reference8:q8.coefficients,beta:kaiserBeta(c.attenuation),bound,naive,
      bitsSaved:naive-bound.width,productWidth:c.bx+c.bb,
      multipliers:c.halfBand?(c.n+1)/4+1:c.symmetry?Math.ceil(c.n/2):c.n,
      serial,tree,transposed,critical,fmax:1000/critical,
      peakFloat:stopbandPeak(b,c.fs),peakQuantized:stopbandPeak(q.coefficients,c.fs)};
  }
  const api={defaults,configure,besselI0,kaiserBeta,design,quantize,accumulatorWidth,magnitude,stopbandPeak,analyze};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FIRModel=api;
})(typeof window==='undefined'?globalThis:window);
