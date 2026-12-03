(function() {
  'use strict';
  const $=id=>document.getElementById('ici'+id), root=document.getElementById('ofdmIciExperiment');
  const standard=document.getElementById('ofdmStandardExperiment');
  const tabs=[...document.querySelectorAll('[data-ofdm-experiment]')];
  let seed=1, experiment='standard', state;
  const descriptions={
    offset:['Frequency offset ε','ε = δf/Δf expresses the receiver frequency error in subcarrier spacings. At zero offset the neighbouring sinc responses are zero at the sampling point. An offset breaks this orthogonality; every FFT output contains contributions from other subcarriers.'],
    modulation:['Data constellation','All 64 subcarriers carry independent unit-average-power QPSK or 16QAM symbols. This experiment uses 16 OFDM symbols, giving 1024 received points. Changing modulation regenerates the data.'],
    noise:['Additive white Gaussian noise','AWGN is disabled by default to isolate ICI. When enabled, independent complex Gaussian noise is added to the received symbols. Its power is 10^(−SNR/10) relative to unit nominal carrier power. The readout divides this noise power by the attenuated wanted-carrier power.'],
    snr:['Nominal SNR','SNR refers to nominal unit-power subcarrier data before frequency-offset attenuation. Lowering SNR increases the noise spread. Noise and ICI are independent impairments: increasing SNR does not remove ICI. Disable AWGN to isolate the frequency-offset effect.'],
    data:['New data','Draws another reproducible set of 16 OFDM symbols and another noise realization. Adjusting offset or SNR keeps the underlying data and normalized noise realization unchanged.'],
    reset:['Reset ICI defaults','Restores ε = 0.10, 16QAM, AWGN off and SNR = 10 dB, with the original data realization. The waveform and channel subexperiment has separate controls.'],
    spectrum:['Shifted FFT sampling','Five signed sinc envelopes illustrate carriers k−2 through k+2. The yellow line is the shifted sampling point f_k + δf; coloured dots show that neighbouring envelopes no longer vanish there. The constellation uses the exact finite-64-point complex response, including contributions from all 64 carriers.'],
    constellation:['Received constellation','Cyan dots are 1024 received symbols; yellow crosses are ideal points. The common phase arg S(ε) is corrected, as it would be estimated from pilots. Wanted-carrier attenuation is retained: there is no amplitude correction. There is no multipath or insufficient cyclic prefix in this experiment.'],
    gain:['Wanted-carrier attenuation','The wanted carrier is multiplied by |S(ε)| after common phase correction. Its power is |S(ε)|², and its amplitude attenuation is 20 log10 |S(ε)| dB. The exact response is S(x) = sin(πx)/(64 sin(πx/64)) · exp(jπx·63/64).'],
    ratio:['ICI power relative to the wanted signal','For independent, unit-power data on every carrier, the exact ensemble ratio is (1−|S(ε)|²)/|S(ε)|². It is not a measurement of one random block. For small ε it is approximately (πε)²/3. At zero offset ICI is zero (−∞ dB). Common phase correction does not remove ICI.'],
    standard:['Waveform and channel','Explore the transmitted spectrum, cyclic prefix, multipath and channel equalization using the original OFDM controls.'],
    ici:['Frequency offset and ICI','Explore carrier-frequency offset with all 64 subcarriers loaded, common phase corrected, and optional AWGN. Compare the shifted sampling point with the received constellation.'],
  };
  function showHelp(key) {
    const item=Array.isArray(key)?key:descriptions[key];
    if(item){$('HelpTitle').textContent=item[0];$('HelpText').textContent=item[1];}
  }
  const text=(x,y,s,color='#a7bbb7',size=19,anchor='middle')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${s}</text>`;
  function spectrum() {
    const x=f=>55+(f+3.4)/6.8*500,y=a=>275-190*a;
    const sinc=v=>Math.abs(v)<1e-10?1:Math.sin(Math.PI*v)/(Math.PI*v);
    let svg='<title>Frequency offset breaks subcarrier orthogonality</title>';
    svg+=`<path d="M 40 ${y(0)} H 570" stroke="#a7bbb7"/>`;
    for(const [k,col] of [[-2,'#829394'],[2,'#829394'],[-1,'#48d6c8'],[1,'#48d6c8'],[0,'#ff6b5f']]) {
      let d='';for(let j=0;j<=500;j++){const f=-3.4+6.8*j/500;d+=(j?'L':'M')+x(f).toFixed(2)+','+y(sinc(f-k)).toFixed(2);}
      svg+=`<path d="M ${x(k)} 58 V 325" stroke="#a7bbb7" opacity=".35" stroke-dasharray="5 6"/><path d="${d}" stroke="${col}" stroke-width="${k===0?3.5:2}" fill="none"/>`;
      svg+=text(x(k),38,k===0?'f_k':`f_k${k<0?'−':'+'}${Math.abs(k)}`,'#eef8f6',18);
      const value=sinc(state.epsilon-k),sx=x(state.epsilon);
      if(k===0||Math.abs(value)>.001)svg+=`<circle cx="${sx}" cy="${y(value)}" r="${k===0?7:5}" fill="${col}" stroke="#071013" stroke-width="1.5"/>`;
    }
    const sx=x(state.epsilon);
    svg+=`<path d="M ${sx} 50 V 330" stroke="#ffc857" stroke-width="2" stroke-dasharray="7 5"/>`;
    svg+=text(sx,355,state.epsilon===0?'f_k':'f_k + δf','#ffc857',19);
    svg+=text(575,y(0)+22,'f / Δf','#a7bbb7',16);
    svg+=text(300,390,`δf / Δf = ${state.epsilon.toFixed(2)}`,'#eef8f6',20);
    $('Spectrum').innerHTML=svg;
  }
  function constellation() {
    const range=state.noise?3.5:1.6, scale=160/range, x=v=>300+v*scale,y=v=>190-v*scale;
    let svg='<title>Received constellation after common phase correction</title>';
    svg+='<defs><clipPath id="iciScatterClip"><rect x="140" y="30" width="320" height="320"/></clipPath></defs>';
    svg+='<rect x="140" y="30" width="320" height="320" fill="none" stroke="rgba(199,231,226,.25)"/><path d="M 140 190 H 460 M 300 30 V 350" stroke="rgba(199,231,226,.3)"/>';
    svg+='<g clip-path="url(#iciScatterClip)">';
    let clipped=0;
    for(const p of state.received){if(Math.abs(p.re)>range||Math.abs(p.im)>range)clipped++;svg+=`<circle cx="${x(p.re).toFixed(2)}" cy="${y(p.im).toFixed(2)}" r="2.8" fill="#48d6c8" opacity=".4"/>`;}
    for(const p of state.ideal)svg+=`<path d="M ${x(p.re)-7} ${y(p.im)} h 14 M ${x(p.re)} ${y(p.im)-7} v 14" stroke="#ffc857" stroke-width="2"/>`;
    svg+='</g>';
    svg+=text(480,180,'I','#eef8f6')+text(320,25,'Q','#eef8f6');
    svg+=text(140,375,`−${range}`,'#a7bbb7',17)+text(460,375,String(range),'#a7bbb7',17);
    svg+=text(300,397,`${state.received.length} points · ${state.noise?'ICI + AWGN':'ICI only'}${clipped?` · ${clipped} outside axes`:''}`,'#eef8f6',18);
    $('Constellation').innerHTML=svg;
  }
  const db=v=>v<1e-15?'None (−∞ dB)':`${(10*Math.log10(v)).toFixed(1)} dB`;
  function render() {
    state=OFDMICI.simulate({epsilon:Number($('Offset').value),modulation:$('Modulation').value,noise:$('Noise').checked,snr:Number($('Snr').value),seed});
    $('OffsetOut').textContent=state.epsilon.toFixed(2);$('SnrOut').textContent=`${state.snr} dB`;
    $('Snr').disabled=!state.noise;
    $('Gain').textContent=`× ${state.gain.toFixed(3)}`;
    $('Attenuation').textContent=`${(20*Math.log10(state.gain)).toFixed(2)} dB`;
    $('Ratio').textContent=db(state.iciRatio);$('NoiseRatio').textContent=db(state.noisePower/state.signalPower);
    $('Status').textContent=`64 occupied carriers · 16 symbols · common phase corrected; wanted-carrier attenuation retained. ${state.noise?'AWGN enabled.':'No noise.'} The ICI ratio is the ensemble prediction for independent unit-power carrier data.`;
    spectrum();constellation();
  }
  function select(name) {
    experiment=name==='ici'?'ici':'standard';standard.hidden=experiment!=='standard';root.hidden=experiment!=='ici';
    tabs.forEach(tab=>{const selected=tab.dataset.ofdmExperiment===experiment;tab.classList.toggle('active',selected);tab.setAttribute('aria-pressed',String(selected));});
    if(experiment==='ici')render();else window.dispatchEvent(new Event('resize'));
  }
  for(const tab of tabs) {
    tab.addEventListener('click',()=>select(tab.dataset.ofdmExperiment));
    for(const event of ['mouseover','focusin'])tab.addEventListener(event,()=>{
      const item=descriptions[tab.dataset.ofdmExperiment];
      if(experiment==='ici')showHelp(item);else {document.getElementById('ofdmHelpTitle').textContent=item[0];document.getElementById('ofdmHelpText').textContent=item[1];}
    });
  }
  for(const name of ['Offset','Modulation','Noise','Snr'])$(name).addEventListener('input',render);
  $('NewData').addEventListener('click',()=>{seed++;render();});
  $('Reset').addEventListener('click',()=>{seed=1;$('Offset').value=.1;$('Modulation').value='16qam';$('Noise').checked=false;$('Snr').value=10;render();});
  for(const event of ['mouseover','focusin'])root.addEventListener(event,e=>{const el=e.target.closest('[data-ici-help]');if(el)showHelp(el.dataset.iciHelp);});
  window.ICIExperiment={render,showHelp,isActive:()=>experiment==='ici'};
  render();
})();
