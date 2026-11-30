(function(root){
  'use strict';
  const modes=['truncate','nearest','convergent'];
  const defaults={n:8,m:2,value:'1.5',nb:8,mb:3,valueB:'-1.25',terms:8,ni:8,mi:2,no:6,mo:0,conversion:'31.75',rounding:'nearest',overflow:'saturate',amplitude:40,sqnrBits:7,target:40};
  function format(n,m){
    n=Math.max(2,Math.min(24,Math.round(Number(n))));m=Math.max(0,Math.min(n,Math.round(Number(m))));
    const lo=-(1n<<BigInt(n-1)),hi=(1n<<BigInt(n-1))-1n,lsb=2**(-m);
    return {n,m,lo,hi,lsb,min:Number(lo)*lsb,max:Number(hi)*lsb,label:`(${n},${m})`};
  }
  function floorDiv(a,b){let q=a/b;if(a<0n&&a%b!==0n)q--;return q;}
  function rounded(a,b,mode){
    const q=floorDiv(a,b),r=a-q*b;
    if(mode==='truncate')return q;
    if(2n*r>b)return q+1n;
    if(2n*r<b)return q;
    return mode==='nearest'||q%2n!==0n?q+1n:q;
  }
  function overflow(raw,f,mode){
    if(mode==='saturate')return raw<f.lo?f.lo:raw>f.hi?f.hi:raw;
    const modulus=1n<<BigInt(f.n),bits=((raw%modulus)+modulus)%modulus;
    return bits>f.hi?bits-modulus:bits;
  }
  function decimal(text){
    const match=String(text).trim().match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
    if(!match||!(match[2]||match[3]))throw new Error('Enter a finite decimal number.');
    const exponent=Number(match[4]||0)-(match[3]||'').length;
    if(Math.abs(exponent)>300)throw new Error('Decimal exponent must be within ±300.');
    let a=BigInt((match[2]||'0')+(match[3]||''));if(match[1]==='-')a=-a;
    return exponent>=0?{a:a*10n**BigInt(exponent),b:1n}:{a,b:10n**BigInt(-exponent)};
  }
  function represent(text,f,mode='nearest',policy='saturate'){
    const d=decimal(text),requested=rounded(d.a*(1n<<BigInt(f.m)),d.b,mode),raw=overflow(requested,f,policy);
    const value=Number(raw)*f.lsb;
    return {raw,requested,value,error:value-Number(text),clipped:raw!==requested};
  }
  function bits(raw,n,m){
    const modulus=1n<<BigInt(n),s=((raw%modulus+modulus)%modulus).toString(2).padStart(n,'0');
    return {digits:s,text:m?s.slice(0,n-m)+'.'+s.slice(n-m):s};
  }
  function convert(raw,input,output,mode='nearest',policy='saturate'){
    const drop=input.m-output.m;
    const divisor=drop>0?1n<<BigInt(drop):1n;
    const before=drop>0?rounded(raw,divisor,mode):raw<<BigInt(-drop);
    const result=overflow(before,output,policy),r=drop>0?raw-floorDiv(raw,divisor)*divisor:0n;
    return {raw:result,before,value:Number(result)*output.lsb,unbounded:Number(before)*output.lsb,
      error:Number(result)*output.lsb-Number(raw)*input.lsb,midpoint:drop>0&&r*2n===divisor,
      discarded:drop>0?r.toString(2).padStart(drop,'0'):'',drop,overflowed:result!==before};
  }
  function arithmetic(a,fa,b,fb){
    const m=Math.max(fa.m,fb.m),n=Math.max(fa.n-fa.m,fb.n-fb.m)+m+1;
    const alignedA=a<<BigInt(m-fa.m),alignedB=b<<BigInt(m-fb.m);
    return {sum:{n,m,raw:alignedA+alignedB},product:{n:fa.n+fb.n,m:fa.m+fb.m,raw:a*b},alignedA,alignedB};
  }
  function rng(seed=1234567){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296;};}
  function bias(input,output){
    const random=rng(),count=input.n<=12?2**input.n:16384;
    const sums=[0,0,0];
    for(let j=0;j<count;j++){
      const raw=input.n<=12?input.lo+BigInt(j):input.lo+BigInt(Math.floor(random()*2**input.n));
      for(let k=0;k<3;k++){
        const r=convert(raw,input,output,modes[k],'wrap');
        sums[k]+=Number(r.before)*output.lsb-Number(raw)*input.lsb;
      }
    }
    return {count,means:sums.map(s=>s/count),normalized:sums.map(s=>s/count/output.lsb)};
  }
  let sqnrCache;
  function sqnr(){
    if(sqnrCache)return sqnrCache;
    const random=rng(7654321),phases=Array.from({length:32768},()=>2*Math.PI*random());
    sqnrCache=Array.from({length:14},(_,i)=>{
      const n=i+7,m=n-1,lsb=2**(-m),amplitude=1-lsb;
      let signal=0,error=0;
      for(const phase of phases){const x=amplitude*Math.sin(phase),q=Math.floor(x/lsb+.5)*lsb;signal+=x*x;error+=(q-x)**2;}
      return {n,m,amplitude,simulated:10*Math.log10(signal/error),theory:6.020599913*n+1.760912591};
    });return sqnrCache;
  }
  const api={defaults,modes,format,floorDiv,rounded,overflow,decimal,represent,bits,convert,arithmetic,bias,sqnr,rng};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FixedModel=api;
})(typeof window==='undefined'?globalThis:window);
