(function(root){
  'use strict';
  const round = x => Math.sign(x) * Math.floor(Math.abs(x) + 0.5);
  const wrap = (x,w) => ((x+2**(w-1))%2**w+2**w)%2**w-(2**(w-1));
  const quantize = (x,w,f) => Math.max(-(2**(w-1)),Math.min(2**(w-1)-1,round(x*2**f)));
  function gcd(a,b){while(b){[a,b]=[b,a%b];}return a;}
  function fft(values){
    const re=Float64Array.from(values),im=new Float64Array(re.length),n=re.length;
    for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[re[i],re[j]]=[re[j],re[i]];}
    for(let len=2;len<=n;len*=2)for(let start=0;start<n;start+=len)for(let k=0;k<len/2;k++){
      const a=-2*Math.PI*k/len,c=Math.cos(a),s=Math.sin(a),e=start+k,o=e+len/2;
      const tr=c*re[o]-s*im[o],ti=s*re[o]+c*im[o];re[o]=re[e]-tr;im[o]=im[e]-ti;re[e]+=tr;im[e]+=ti;
    }
    return Array.from({length:n/2+1},(_,i)=>Math.hypot(re[i],im[i])/n);
  }
  function dds({accBits:N,droppedBits:D,romWordBits:M,phaseIncrement:inc,clockFrequencyMhz=100}){
    const P=N-D,modulus=2**N,periodSamples=modulus/gcd(modulus,inc),coherent=periodSamples<=65536;
    const sampleCount=coherent?Math.max(16384,periodSamples):65536,romSize=2**P,amplitudeMax=2**(M-1)-1;
    const rom=Array.from({length:romSize},(_,k)=>round(amplitudeMax*Math.cos(2*Math.PI*k/romSize)));
    const samples=Array.from({length:sampleCount},(_,n)=>{const phase=(n*inc)%modulus,address=Math.floor(phase/2**D),output=rom[address];return {n,phase,address,discarded:phase%2**D,output,normalized:output/amplitudeMax};});
    const values=samples.map((s,i)=>s.normalized*(coherent?1:0.35875-0.48829*Math.cos(2*Math.PI*i/(sampleCount-1))+0.14128*Math.cos(4*Math.PI*i/(sampleCount-1))-0.01168*Math.cos(6*Math.PI*i/(sampleCount-1))));
    const magnitudes=fft(values),carrier=magnitudes.reduce((best,v,i)=>v>magnitudes[best]?i:best,0),peak=magnitudes[carrier];
    // The four-term Blackman-Harris main lobe extends four bins either side.
    const exclusion=coherent?0:5;
    let spur=-1;for(let i=0;i<magnitudes.length;i++)if(Math.abs(i-carrier)>exclusion&&(spur<0||magnitudes[i]>magnitudes[spur]))spur=i;
    const largestSpur=spur<0?-Infinity:20*Math.log10(magnitudes[spur]/peak);
    return {accBits:N,droppedBits:D,addressBits:P,romWordBits:M,phaseIncrement:inc,clockFrequencyMhz,clockFrequency:clockFrequencyMhz*1e6,clockPeriod:1/(clockFrequencyMhz*1e6),outputFrequency:clockFrequencyMhz*1e6*inc/modulus,normalizedFrequency:inc/modulus,amplitudeMax,amplitudeMin:-(2**(M-1)),romSize,rom,samples,sampleCount,periodSamples,minPhaseIncrement:1,maxPeriodSamples:65536,coherent,truncationSpurs:inc%2**D!==0,spectrum:{magnitudes,carrier,spur,largestSpur,db:magnitudes.map(v=>20*Math.log10(Math.max(v/peak,1e-16)))},resolution:clockFrequencyMhz*1e6/modulus};
  }
  const atanTable=(L,N)=>Array.from({length:N},(_,i)=>round(Math.atan(2**-i)*2**(L-1)/Math.PI));
  function cordic(c){
    const {wordLength:W,fractionalBits:F,lutWidth:L,iterations:N,mode}=c;
    const table=atanTable(L,N),scale=2**(F+2),angleScale=2**(L-1)/Math.PI;
    let inverseGain=1;for(let i=0;i<N;i++)inverseGain/=Math.sqrt(1+2**(-2*i));
    const inputX=quantize(c.x0*(mode==='rotation'?inverseGain:1),W,F),inputY=quantize(c.y0*(mode==='rotation'?inverseGain:1),W,F);
    const inputZ=mode==='rotation'?quantize(c.targetRad/Math.PI,L-2,L-3):0;
    let x=inputX*4,y=inputY*4,z=inputZ*4;
    if(mode==='vectoring'&&x<0){const old=x;if(y>=0){x=y;y=-old;z=2**(L-2);}else{x=-y;y=old;z=-(2**(L-2));}}
    if(mode==='rotation'&&Math.abs(z)>2**(L-2)){const old=x;if(z>0){x=-y;y=old;z-=2**(L-2);}else{x=y;y=-old;z+=2**(L-2);}}
    const idealRotated={x:c.x0*Math.cos(c.targetRad)-c.y0*Math.sin(c.targetRad),y:c.x0*Math.sin(c.targetRad)+c.y0*Math.cos(c.targetRad)};
    const rows=[];
    function row(i,d){const rx=x/scale,ry=y/scale,rz=z/angleScale;rows.push({i,d,x:rx,y:ry,z:rz,rawX:x,rawY:y,rawZ:z,error:mode==='rotation'?Math.hypot(rx-idealRotated.x,ry-idealRotated.y):Math.abs(ry)});}
    row(0,0);
    for(let i=0;i<N;i++){const d=(mode==='rotation'?z>=0:y<0)?1:-1;const old=x;x=wrap(x-d*Math.floor(y/2**i),W+4);y=wrap(y+d*Math.floor(old/2**i),W+4);z=wrap(z-d*table[i],L);row(i+1,d);}
    return {...c,k:inverseGain,inputX,inputY,inputZ,rows,table,idealRotated,outX:Math.floor(x/4),outY:Math.floor(y/4),outZ:Math.floor(z/4)};
  }
  const api={round,wrap,quantize,dds,cordic,atanTable};
  if(typeof module!=='undefined')module.exports=api;else root.TeachingModels=api;
})(typeof window==='undefined'?globalThis:window);
