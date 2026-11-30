const assert=require('node:assert/strict');
const F=require('../app/fir-model.js');
const near=(a,b,tol=1e-12)=>assert(Math.abs(a-b)<tol,`${a} ≠ ${b}`);
near(F.besselI0(0),1);near(F.besselI0(1),1.2660658777520084);
near(F.kaiserBeta(75),.1102*(75-8.7));
const model=F.analyze();
assert.equal(model.config.n,61);assert.equal(model.config.structure,'transposed');
assert.equal(model.productWidth,24);assert.equal(model.multipliers,31);
assert.equal(model.critical,7);near(model.fmax,1000/7);
near(model.b.reduce((a,b)=>a+b,0),1);
assert.equal(Math.max(...model.integers.map(Math.abs)),2047);
for(let k=0;k<61;k++){assert.equal(model.b[k],model.b[60-k]);assert.equal(model.integers[k],model.integers[60-k]);}
const sample=F.analyze({structure:'transposed'},[-300,1200,2047,900]);
assert.equal(sample.bound.width,25);assert.equal(sample.naive,26);assert.equal(sample.bound.sumAbs,4447);
assert.equal(sample.bound.ymax,2048*4447);
const even=F.analyze({n:6,structure:'direct',symmetry:false});
assert.equal(even.config.n,6);assert.equal(even.multipliers,6);near(F.magnitude(even.b,1),0);assert.equal(even.critical,15);assert.equal(even.tree,11);
const half=F.analyze({n:11,halfBand:true,fp:.2});
assert.equal(half.multipliers,4);assert.equal(half.config.n,11);near(half.config.fp+half.config.fs,1);assert(half.config.symmetry);
for(let k=0;k<11;k++)if(k!==5&&(k-5)%2===0){assert.equal(half.b[k],0);assert.equal(half.integers[k],0);}
assert.equal(half.b[5],.5);
const zeroPhase=f=>half.b.reduce((sum,b,k)=>sum+b*Math.cos(Math.PI*f*(k-5)),0);
for(const f of [.13,.31,.49])near(zeroPhase(f)+zeroPhase(1-f),1);
assert.equal(F.configure({n:61,halfBand:true}).n,63);
assert.equal(F.configure({n:101,halfBand:true}).n,99);
assert.equal(F.configure({n:5,halfBand:true}).n,7);
const wide=F.analyze({n:101,bx:18,bb:18});assert(wide.bound.ymax>2**31);assert(wide.bound.ymax<2**(wide.bound.width-1));
const better=F.analyze({n:101});assert(better.peakFloat<model.peakFloat-30,'more taps achieve a sharper transition');
assert(model.peakFloat>-75,'target is not misreported as achieved for default fixed tap count');
for(const n of [5,6,11,61,100,101])for(const bb of [4,18]){
 const r=F.analyze({n,bb,bx:18});
 assert(r.integers.every(x=>Number.isInteger(x)&&x>=-(2**(bb-1))&&x<2**(bb-1)));
 assert(r.bound.width<=r.naive);
 // Exact representable input extrema for each coefficient fit the chosen width.
 const positive=r.integers.reduce((sum,b)=>sum+b*(b>=0?2**17-1:-(2**17)),0);
 const negative=r.integers.reduce((sum,b)=>sum+b*(b>=0?-(2**17):2**17-1),0);
 assert(positive<2**(r.bound.width-1)&&negative>=-(2**(r.bound.width-1)));
}
assert.equal(F.accumulatorWidth([-1,-1,0,0],12).width,14);
assert.equal(F.accumulatorWidth([1,1,0,0],12).width,13);
assert.equal(F.accumulatorWidth([0,0],12).width,1);
console.log('FIR numerical checks passed: Kaiser design, quantization, odd/even symmetry, half-band zeros, coefficient bounds, resource counts and timing.');
