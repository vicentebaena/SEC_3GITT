const assert=require('node:assert/strict'),I=require('../app/ofdm-ici-model.js');
for(const modulation of ['qpsk','16qam']) {
  const s=I.simulate({epsilon:0,modulation});
  assert.equal(s.received.length,1024);assert.equal(s.gain,1);assert.equal(s.iciPower,0);
  for(let n=0;n<s.received.length;n++)assert(Math.hypot(s.received[n].re-s.transmitted[n].re,s.received[n].im-s.transmitted[n].im)<1e-12);
}
for(const epsilon of [.001,.1,.3]) {
  const power=Array.from({length:64},(_,i)=>I.kernel(i+epsilon)).reduce((sum,w)=>sum+w.re*w.re+w.im*w.im,0);
  assert(Math.abs(power-1)<1e-12,'finite-N kernel preserves total power');
}
const s=I.simulate({epsilon:.1,modulation:'qpsk'});
let err=0;for(let i=0;i<s.clean.length;i++)err+=(s.clean[i].re-s.gain*s.transmitted[i].re)**2+(s.clean[i].im-s.gain*s.transmitted[i].im)**2;
assert(Math.abs(err/s.clean.length/s.iciPower-1)<.12,'measured ICI follows full-loading theory');
const small=I.simulate({epsilon:.001});assert(Math.abs(small.iciRatio/((Math.PI*.001)**2/3)-1)<.001);
// Independent time-domain oracle: IFFT, CFO multiplication, FFT, then CPE correction.
const X=s.transmitted.slice(0,64),time=[];
for(let n=0;n<64;n++) {
 let re=0,im=0;for(let l=0;l<64;l++){const a=2*Math.PI*l*n/64;re+=X[l].re*Math.cos(a)-X[l].im*Math.sin(a);im+=X[l].re*Math.sin(a)+X[l].im*Math.cos(a);}
 const a=2*Math.PI*s.epsilon*n/64;time.push({re:(re*Math.cos(a)-im*Math.sin(a))/64,im:(re*Math.sin(a)+im*Math.cos(a))/64});
}
for(let k=0;k<64;k++) {
 let re=0,im=0;for(let n=0;n<64;n++){const a=-2*Math.PI*k*n/64;re+=time[n].re*Math.cos(a)-time[n].im*Math.sin(a);im+=time[n].re*Math.sin(a)+time[n].im*Math.cos(a);}
 const cr=Math.cos(s.phase),ci=Math.sin(s.phase);
 assert(Math.hypot(re*cr+im*ci-s.clean[k].re,im*cr-re*ci-s.clean[k].im)<1e-12);
}
const noisy=I.simulate({epsilon:.1,modulation:'qpsk',noise:true,snr:10});
assert.deepEqual(noisy.transmitted,s.transmitted);
const measured=noisy.received.reduce((p,x,i)=>p+(x.re-s.clean[i].re)**2+(x.im-s.clean[i].im)**2,0)/1024;
assert(Math.abs(measured/noisy.noisePower-1)<.12);
assert.notDeepEqual(I.simulate({seed:2}).transmitted,s.transmitted);
console.log('ICI: zero offset, power conservation, small-offset theory, independent IFFT/CFO/FFT oracle and AWGN passed.');
