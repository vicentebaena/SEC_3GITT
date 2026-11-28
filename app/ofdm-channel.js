(function (root) {
  'use strict';
  const zero = () => ({re:0,im:0});
  function transform(input, inverse=false) {
    const n=input.length, out=Array.from({length:n},zero);
    for(let k=0;k<n;k++) for(let j=0;j<n;j++) {
      const angle=(inverse?1:-1)*2*Math.PI*k*j/n, c=Math.cos(angle), s=Math.sin(angle);
      out[k].re+=(input[j].re*c-input[j].im*s)/(inverse?n:1);
      out[k].im+=(input[j].re*s+input[j].im*c)/(inverse?n:1);
    }
    return out;
  }
  function channel({type='ideal',delay=8,amplitude=.65,phase=0,paths=4,decay=6,seed=1}) {
    if(type==='ideal') return [{delay:0,re:1,im:0}];
    if(type==='rayleigh') {
      const maxDelay=Math.max(0,Math.round(delay));
      const count=Math.max(1,Math.min(Math.round(paths),maxDelay+1));
      const delays=Array.from({length:count},(_,i)=>count===1?0:Math.round(i*maxDelay/(count-1)));
      const powers=delays.map(d=>10**(-decay*(maxDelay?d/maxDelay:0)/10));
      const total=powers.reduce((a,b)=>a+b,0);
      let state=seed>>>0;
      const uniform=()=>{
        state=(state+0x6D2B79F5)>>>0;
        let t=state;t=Math.imul(t^(t>>>15),t|1);
        t^=t+Math.imul(t^(t>>>7),t|61);
        return ((t^(t>>>14))>>>0)/4294967296;
      };
      return delays.map((d,i)=>{
        const radius=Math.sqrt(-2*Math.log(Math.max(1e-12,uniform())));
        const angle=2*Math.PI*uniform(),meanPower=powers[i]/total;
        const scale=Math.sqrt(meanPower/2)*radius;
        // Normalize ensemble mean power, never each draw: every tap remains complex Gaussian.
        return {delay:d,re:scale*Math.cos(angle),im:scale*Math.sin(angle),meanPower};
      });
    }
    const norm=Math.sqrt(1+amplitude*amplitude), angle=phase*Math.PI/180;
    return [{delay:0,re:1/norm,im:0},{delay,re:amplitude*Math.cos(angle)/norm,im:amplitude*Math.sin(angle)/norm}];
  }
  function response(taps, frequency) {
    return taps.reduce((h,t)=>{
      const a=-2*Math.PI*frequency*t.delay,c=Math.cos(a),s=Math.sin(a);
      return {re:h.re+t.re*c-t.im*s,im:h.im+t.re*s+t.im*c};
    },zero());
  }
  function noise(seed) {
    const unit=x=>{const v=Math.sin(x*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
    return Math.sqrt(-2*Math.log(Math.max(1e-12,unit(seed))))*Math.cos(2*Math.PI*unit(seed+19.37));
  }
  function simulate({spectra,bins,cp,taps,snr=30,addNoise=true}) {
    const n=spectra[0].length, tx=[], useful=spectra.map(x=>transform(x,true));
    useful.forEach(x=>{if(cp) tx.push(...x.slice(n-cp));tx.push(...x);});
    // Linear convolution over consecutive OFDM symbols, including the preceding symbol.
    const rx=tx.map((_,i)=>taps.reduce((y,t)=>{
      const x=tx[i-t.delay];if(!x)return y;
      y.re+=t.re*x.re-t.im*x.im;y.im+=t.re*x.im+t.im*x.re;return y;
    },zero()));
    // Unit-energy data symbols: FFT-domain complex noise variance = 10^(-SNR/10).
    const sigma=addNoise?Math.sqrt(10**(-snr/10)/(2*n)):0;
    // Index by frame and useful-sample position, keeping receiver noise fixed when CP changes.
    rx.forEach((y,i)=>{const frame=Math.floor(i/(n+cp)),j=i%(n+cp)-cp;
      const seed=100000+frame*4096+j*2;
      y.re+=sigma*noise(seed);y.im+=sigma*noise(seed+12345);
    });
    const H=Array.from({length:n},(_,k)=>response(taps,k/n));
    const maxDelay=Math.max(0,...taps.filter(t=>Math.hypot(t.re,t.im)>1e-12).map(t=>t.delay));
    const firstKept=Math.max(1,Math.ceil(maxDelay/n));
    const samples=[];let before=0,after=0,energy=0,erased=0;
    for(let frame=firstKept;frame<spectra.length;frame++) {
      const start=frame*(n+cp)+cp, Y=transform(rx.slice(start,start+n));
      for(const bin of bins) {
        const k=(bin+n)%n,x=spectra[frame][k],y=Y[k],h=H[k],power=h.re*h.re+h.im*h.im;
        const z=power>1e-12?{re:(y.re*h.re+y.im*h.im)/power,im:(y.im*h.re-y.re*h.im)/power}:null;
        before+=(y.re-x.re)**2+(y.im-x.im)**2;energy+=x.re*x.re+x.im*x.im;
        if(z)after+=(z.re-x.re)**2+(z.im-x.im)**2;else erased++;
        samples.push({bin,x,y,z});
      }
    }
    return {samples,H,taps,maxDelay,useful:useful[1],waveform:[...(cp?useful[1].slice(n-cp):[]),...useful[1]],
      evmBefore:Math.sqrt(before/energy),evmAfter:erased?null:Math.sqrt(after/energy),erased,
      minGain:Math.min(...bins.map(bin=>Math.hypot(H[(bin+n)%n].re,H[(bin+n)%n].im)))};
  }
  const api={transform,channel,response,simulate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.OFDMChannel=api;
})(typeof window==='undefined'?globalThis:window);
