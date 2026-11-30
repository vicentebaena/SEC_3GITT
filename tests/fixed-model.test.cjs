const assert=require('node:assert/strict'),F=require('../app/fixed-model.js');
const f=F.format(8,2),out=F.format(6,0);
assert.equal(f.min,-32);assert.equal(f.max,31.75);assert.equal(f.lsb,.25);
assert.equal(F.represent('1.5',f).raw,6n);assert.equal(F.bits(-6n,8,2).text,'111110.10');
assert.equal(F.format(2,2).min,-.5);assert.equal(F.format(2,2).max,.25);
assert.equal(F.bits(-2n,2,2).text,'.10');
const cases=[['1.5',[1,2,2]],['2.5',[2,3,2]],['-1.25',[-2,-1,-1]],['-1.5',[-2,-1,-2]]];
for(const [value,expected]of cases)assert.deepEqual(F.modes.map(mode=>F.convert(F.represent(value,f).raw,f,out,mode).unbounded),expected);
const x=F.represent('31.75',f).raw;
assert.equal(F.convert(x,f,out,'nearest').before,32n);
assert.equal(F.convert(x,f,out,'nearest','saturate').raw,31n);
assert.equal(F.convert(x,f,out,'nearest','wrap').raw,-32n);
assert.equal(F.overflow(32n,out,'wrap'),-32n);
assert.equal(F.convert(6n,f,out,'nearest').midpoint,true);
assert.equal(F.convert(5n,f,out,'nearest').midpoint,false);
assert.equal(F.represent('0.125',F.format(8,2)).raw,1n);
assert.equal(F.represent('-0.125',F.format(8,2)).raw,0n);
assert.equal(F.represent('1e2',F.format(16,3)).raw,800n);
const extended=F.convert(6n,f,F.format(12,6));assert.equal(extended.raw,96n);assert.equal(extended.error,0);
const ar=F.arithmetic(6n,f,-10n,F.format(8,3));
assert.deepEqual(ar.sum,{n:10,m:3,raw:2n});assert.deepEqual(ar.product,{n:16,m:5,raw:-60n});
assert.deepEqual(F.bias(f,out).normalized,[-.375,.125,0]);
const points=F.sqnr();for(let i=0;i<points.length;i++){
 const p=points[i];assert(Math.abs(p.simulated-p.theory)<.2,'SQNR follows the full-scale approximation within a fraction of a dB');
 if(i)assert(Math.abs(p.simulated-points[i-1].simulated-6.0206)<.2);
}
assert.equal(Math.ceil((40-1.76)/6.02),7);
// Independent Number arithmetic oracle for all patterns across small format combinations.
for(let ni=2;ni<=6;ni++)for(let mi=0;mi<=ni;mi++)for(let no=2;no<=5;no++)for(let mo=0;mo<=no;mo++){
 const input=F.format(ni,mi),output=F.format(no,mo);
 for(let raw=-(2**(ni-1));raw<2**(ni-1);raw++)for(const mode of F.modes){
  const exact=raw*2**(mo-mi),floor=Math.floor(exact),frac=exact-floor;
  const expected=mode==='truncate'?floor:frac<.5?floor:frac>.5?floor+1:mode==='nearest'||floor%2!==0?floor+1:floor;
  const sat=Math.max(Number(output.lo),Math.min(Number(output.hi),expected));
  const mod=2**no,wrapped=((expected+2**(no-1))%mod+mod)%mod-2**(no-1);
  assert.equal(F.convert(BigInt(raw),input,output,mode,'saturate').raw,BigInt(sat));
  assert.equal(F.convert(BigInt(raw),input,output,mode,'wrap').raw,BigInt(wrapped));
 }
}
console.log('Fixed-point numerical checks passed: notation, exact decimal conversion, all rounding examples, sign alignment, saturation/wrap, finite-grid bias and SQNR.');
