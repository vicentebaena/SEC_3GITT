(function(){
  'use strict';
  const F=FixedModel,$=id=>document.getElementById(id);
  const ids={n:'N',m:'M',value:'Value',nb:'Nb',mb:'Mb',valueB:'ValueB',terms:'Terms',ni:'Ni',mi:'Mi',no:'No',mo:'Mo',conversion:'Conversion',rounding:'Rounding',overflow:'Overflow',amplitude:'Amplitude',sqnrBits:'SqnrBits',target:'Target'};
  const controls=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,$('fixed'+id)]));
  const canvas=$('fixedCanvas'),ctx=canvas.getContext('2d');
  let view='format',state,generated;
  const modeNames={truncate:'Truncate',nearest:'Nearest (ties up)',convergent:'Convergent (ties to even)'};
  const descriptions={
    format:['A bit pattern and its value','Format (N,M): N total bits, M fractional bits. Representation uses nearest (ties up) and saturation.'],
    arithmetic:['Keep the exact sum and product','Align the binary points before addition. Keep full precision before choosing a smaller output format.'],
    round:['Discarding fractional bits','Compare the three modes before and after the selected overflow policy. Bias is measured before overflow.'],
    overflow:['Integer-bit loss: saturate or wrap','The same input samples and rounding mode feed both overflow policies.'],
    sqnr:['How many bits for a sine?','Full-scale rounding, formats (N,N−1), N=7…20. Simulated points versus the high-resolution approximation.']
  };
  const help={
    notation:['Format (N,M)','N counts every bit, including the sign. M counts fractional bits. LSB=2⁻ᴹ; range=[−2^(N−M−1), 2^(N−M−1)−2⁻ᴹ]. The signed integer bit pattern is multiplied by 2⁻ᴹ. M=N is supported: the binary point is before all bits and the range starts at −0.5.'],
    representation:['Represent a real number','The number is first quantized to this input format with nearest (ties up) and saturation. The display reports clipping and the representation error. Subsequent arithmetic uses the represented bit pattern, not the original real number.'],
    alignment:['Align before adding','Choose max(MA,MB) fractional bits, append fractional zeros to the less precise operand and sign-extend both. Sum width=max(NA−MA,NB−MB)+max(MA,MB)+1. The exact product format is (NA+NB,MA+MB).'],
    growth:['Accumulator growth','K same-format terms need N+ceil(log₂K) total bits, with M unchanged. A chain can grow each partial sum only when needed: 2 terms add one bit; 3–4 add two; 5–8 add three.'],
    conversion:['From (N,M) to (N′,M′)','The input value is first represented in (N,M). Dropping fractional bits changes precision; dropping integer bits may overflow. Extending fractional precision simply appends zeros. The VHDL blocks use these conversion formats regardless of the other view being explored.'],
    rounding:['Three rounding rules','Truncate drops low bits, so it floors negative values too. Nearest adds half an output LSB and floors; ties go to +infinity. Convergent chooses the nearest value and resolves ties to an even retained integer. Midpoints are discarded bits 10…0; nearest and convergent differ only when the retained LSB is even.'],
    bias:['Bias before clipping','The bars use uniformly distributed input bit patterns, with a fixed seed (exhaustive for small formats). Truncation tends to −1/2 output LSB. On a finite grid its mean is −(1−2⁻ᵈ)/2 LSB; nearest has a small positive tie bias and convergent is approximately unbiased. No overflow is applied to this measurement.'],
    overflow:['Wrap versus saturation','Wrap keeps low output bits; discarded sign information can make a positive number negative. Saturation clips to the output range and costs comparison and selection logic. Rounding can overflow even when the integer width is unchanged: (8,2) value 31.75 rounds to 32, outside (6,0).'],
    sine:['Sine overflow demonstration','The sine is first quantized and clipped to the input format. Its represented samples then use the selected rounding mode with wrap or saturation. If the sine exceeds the input range this is reported separately. Use 32 → six bits for a wider input, or the rounding-overflow preset for the class example.'],
    sqnr:['About 6 dB per bit','The approximation is SQNR ≈ 6.02N+1.76 dB for a full-scale sine and high-resolution rounding. Simulations use M=N−1 and amplitude 1−2⁻ᴹ, with 32,768 reproducible random phases. At 40 dB the formula gives N=7; real designs add margin for signal backoff, noise and subsequent processing.']
  };
  function showHelp(key){const h=help[key];if(h){$('fixedHelpTitle').textContent=h[0];$('fixedHelpText').textContent=h[1];}}
  const num=x=>Number.isFinite(x)?Number(x.toPrecision(10)).toString():String(x);
  function bitRow(label,raw,n,m){
    const s=F.bits(raw,n,m).digits;
    let bits='';
    for(let i=0;i<n;i++){if(m&&i===n-m)bits+='<span class="fixed-point">.</span>';bits+=`<span class="fixed-bit ${i===0?'sign':i>=n-m?'fraction':''}">${s[i]}</span>`;}
    return `<div class="fixed-bit-row"><strong>${label} · (${n},${m}) · signed integer ${raw}</strong><div class="fixed-bit-pattern" aria-label="${F.bits(raw,n,m).text}">${bits}</div></div>`;
  }
  const legend='<div class="fixed-bit-legend"><span class="sign">Sign bit</span> · <span class="integer">integer bits</span> · <span class="fraction">fractional bits</span></div>';
  function table(headers,rows){return `<div class="table-wrap"><table><thead><tr>${headers.map(s=>`<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr${r.selected?' class="fixed-selected"':''}>${r.cells.map(s=>`<td>${s}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
  function read(){
    const c={};for(const [k,el]of Object.entries(controls))c[k]=['value','valueB','conversion','rounding','overflow'].includes(k)?el.value:Number(el.value);
    const aFormat=F.format(c.n,c.m),bFormat=F.format(c.nb,c.mb),input=F.format(c.ni,c.mi),output=F.format(c.no,c.mo);
    Object.assign(c,{n:aFormat.n,m:aFormat.m,nb:bFormat.n,mb:bFormat.m,ni:input.n,mi:input.m,no:output.n,mo:output.m});
    c.terms=Math.max(2,Math.min(16,Math.round(c.terms)));c.amplitude=Math.max(.01,Math.min(1e9,c.amplitude));c.sqnrBits=Math.max(7,Math.min(20,Math.round(c.sqnrBits)));c.target=Math.max(0,Math.min(140,c.target));
    return {c,aFormat,bFormat,input,output,a:F.represent(c.value,aFormat),b:F.represent(c.valueB,bFormat),x:F.represent(c.conversion,input)};
  }
  function update(){
    try{
      state=read();
      for(const [m,n]of [['m','n'],['mb','nb'],['mi','ni'],['mo','no']])controls[m].max=state.c[n];
      for(const [k,el]of Object.entries(controls))if(el!==document.activeElement&&!(el.tagName==='SELECT'))el.value=state.c[k];
      generated=FixedVHDL.generate(state.input,state.output,state.c.rounding,state.c.overflow);
      $('fixedNsCode').textContent=generated.ns;$('fixedFxCode').textContent=generated.fx;$('fixedTbCode').textContent=generated.testbench;
      $('fixedCodeCaption').textContent=`x: ${state.input.label} → y: ${state.output.label} · ${modeNames[state.c.rounding]} · ${state.c.overflow}. Combinational, no clock or processes.`;
      render();
    }catch(error){$('fixedStatus').textContent=error.message;}
  }
  const text=(s,x,y,color='#a7bbb7',size=13)=>{ctx.fillStyle=color;ctx.font=`600 ${size}px Inter, sans-serif`;ctx.fillText(s,x,y);};
  function line(points,color='#29403f',width=1.5,dash=[]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);}
  function numberLine(w,h){
    const {a,aFormat:f}=state,left=35,right=w-28,mid=h*.5;
    const raw=f.n<=6?Array.from({length:2**f.n},(_,i)=>f.lo+BigInt(i)):Array.from({length:11},(_,i)=>a.raw+BigInt(i-5)).filter(v=>v>=f.lo&&v<=f.hi);
    const first=Number(raw[0])*f.lsb,last=Number(raw.at(-1))*f.lsb,pad=f.lsb*.7,x=v=>left+(v-first+pad)/(last-first+2*pad)*(right-left);
    text(f.n<=6?'Every representable value':'Zoom around the represented value',left,28,'#eef8f6');line([[left,mid],[right,mid]],'#7cb7ff',2);
    raw.forEach((r,i)=>{const v=Number(r)*f.lsb,xx=x(v),chosen=r===a.raw;ctx.fillStyle=chosen?'#ffc857':'#48d6c8';ctx.beginPath();ctx.arc(xx,mid,chosen?6:3,0,2*Math.PI);ctx.fill();
      if(raw.length<=12||i===0||i===raw.length-1||chosen){ctx.save();ctx.translate(xx,mid+15);ctx.rotate(-.65);text(num(v),0,0,chosen?'#ffc857':'#a7bbb7',11);ctx.restore();}});
    const requested=Number(state.c.value);if(requested>=first-pad&&requested<=last+pad){line([[x(requested),mid-65],[x(requested),mid-12]],'#ff6b5f',2,[4,3]);text('Requested',Math.min(x(requested)+4,right-76),mid-71,'#ff6b5f',12);}
    text(`LSB = ${num(f.lsb)}`,left,h-28,'#c8f560');
  }
  function growth(w,h){
    const n=state.aFormat.n,left=44,right=w-25,top=32,bottom=h-48,x=k=>left+(k-2)/14*(right-left),y=bits=>bottom-(bits-n)/(5)*(bottom-top);
    text('Width of each partial sum',left,22,'#eef8f6');for(let add=1;add<=4;add++){line([[left,y(n+add)],[right,y(n+add)]]);text(String(n+add),8,y(n+add)+4);}
    const points=[];for(let k=2;k<=16;k++){const bits=n+Math.ceil(Math.log2(k));if(k>2)points.push([x(k),points.at(-1)[1]]);points.push([x(k),y(bits)]);text(String(k),x(k)-5,bottom+20,undefined,11);}
    line(points,'#48d6c8',2);const k=state.c.terms;ctx.fillStyle='#ffc857';ctx.beginPath();ctx.arc(x(k),y(n+Math.ceil(Math.log2(k))),5,0,2*Math.PI);ctx.fill();text('Terms in the partial sum',Math.max(left,w-180),h-10);
  }
  function biasPlot(w,h,bias){
    const left=42,right=w-20,top=45,bottom=h-50,center=(top+bottom)/2,scale=(bottom-top)/1.4;
    text('Mean error / output LSB · before overflow',left,25,'#eef8f6');
    for(const v of [-.5,0,.5]){const y=center-v*scale;line([[left,y],[right,y]],v===0?'#7cb7ff':'#29403f');text(v.toFixed(1),5,y+4);}
    ['#ff6b5f','#ffc857','#48d6c8'].forEach((color,i)=>{const x=left+(right-left)*(i+.5)/3,y=center-bias.normalized[i]*scale,bw=Math.min(75,(right-left)/5);ctx.fillStyle=color;ctx.fillRect(x-bw/2,Math.min(center,y),bw,Math.max(1,Math.abs(center-y)));text(bias.normalized[i].toFixed(4),x-25,Math.min(center,y)-10,color,12);text(['Truncate','Nearest','Convergent'][i],x-35,bottom+24,color,12);});
  }
  function sine(w,h){
    const {c,input,output}=state,left=48,right=w-22,top=50,bottom=h-40,mid=(top+bottom)/2,amp=c.amplitude,extent=Math.max(amp,Math.abs(output.min),output.max)*1.12,x=i=>left+i/511*(right-left),y=v=>mid-v/extent*(bottom-top)/2;
    const samples=Array.from({length:512},(_,i)=>{const ideal=amp*Math.sin(4*Math.PI*i/511),raw=F.overflow(BigInt(Math.floor(ideal/input.lsb+.5)),input,'saturate');return {source:Number(raw)*input.lsb,wrap:F.convert(raw,input,output,c.rounding,'wrap').value,sat:F.convert(raw,input,output,c.rounding,'saturate').value};});
    for(const v of [output.min,0,output.max]){line([[left,y(v)],[right,y(v)]],v?'#75613a':'#29403f',1,[4,4]);text(num(v),5,y(v)+4);}
    for(const [key,color,dash,label]of [['wrap','#ff6b5f',[],'Wrap'],['sat','#48d6c8',[],'Saturate'],['source','#eef8f6',[5,3],'Input']]){
      line(samples.map((s,i)=>[x(i),y(s[key])]),color,1.8,dash);const idx=['wrap','sat','source'].indexOf(key),xx=left+idx*Math.max(85,(right-left)/3);line([[xx,22],[xx+16,22]],color,2,dash);text(label,xx+23,26,color,12);
    }text('Two periods · same represented input samples',left,h-9,undefined,12);
  }
  function sqnrPlot(w,h){
    const points=F.sqnr(),left=46,right=w-23,top=45,bottom=h-46,x=n=>left+(n-7)/13*(right-left),y=db=>bottom-(db-35)/95*(bottom-top);
    for(let db=40;db<=120;db+=20){line([[left,y(db)],[right,y(db)]]);text(String(db),9,y(db)+4);}
    text('SQNR (dB)',left,23,'#eef8f6');line(points.map(p=>[x(p.n),y(p.theory)]),'#eef8f6',1.8,[5,4]);
    points.forEach(p=>{ctx.fillStyle=p.n===state.c.sqnrBits?'#ffc857':'#48d6c8';ctx.beginPath();ctx.arc(x(p.n),y(p.simulated),p.n===state.c.sqnrBits?5:3.5,0,2*Math.PI);ctx.fill();if(p.n%2===1||p.n===20)text(String(p.n),x(p.n)-6,bottom+20,undefined,11);});
    text('Total bits N · M=N−1',Math.max(left,w-165),h-9);text('Dots: simulation · dashed: 6.02N+1.76',left,top-5,'#48d6c8',11);
  }
  function render(){
    if(!state)return;
    const {c,a,aFormat:fa,b,bFormat:fb,x,input,output}=state;
    document.querySelectorAll('[data-fixed-group]').forEach(el=>el.hidden=!el.dataset.fixedGroup.split(' ').includes(view));
    document.querySelectorAll('.fixed-view-tab').forEach(el=>el.classList.toggle('active',el.dataset.fixedView===view));
    [$('fixedStageTitle').textContent,$('fixedStageSubtitle').textContent]=descriptions[view];
    $('fixedTermsOut').textContent=`${c.terms} terms`;$('fixedSqnrBitsOut').textContent=`(${c.sqnrBits},${c.sqnrBits-1})`;
    canvas.dataset.fixedHelp={format:'notation',arithmetic:'growth',round:'bias',overflow:'sine',sqnr:'sqnr'}[view];
    let readout='',extra='',status='',metrics=[],bias;
    if(view==='format'){
      readout=bitRow('Represented value',a.raw,fa.n,fa.m)+legend;
      metrics=[['Resolution (LSB)',num(fa.lsb)],['Range',`[${num(fa.min)}, ${num(fa.max)}]`],['Represented value',num(a.value)],['Quantization error',num(a.error)]];
      status=`${fa.label}: value = signed integer × 2⁻ᴹ. ${a.clipped?'The requested value is outside the input range and has been saturated.':'The number line shows the input-format grid.'}`;
    }else if(view==='arithmetic'){
      const r=F.arithmetic(a.raw,fa,b.raw,fb);
      readout=bitRow('A aligned',r.alignedA,r.sum.n,r.sum.m)+bitRow('B aligned',r.alignedB,r.sum.n,r.sum.m)+bitRow('Exact sum',r.sum.raw,r.sum.n,r.sum.m)+legend;
      readout+=`<p>A appends ${r.sum.m-fa.m} fractional zeros; B appends ${r.sum.m-fb.m}. Both are sign-extended before addition.</p>`;
      extra=bitRow('Exact product',r.product.raw,r.product.n,r.product.m)+table(['Terms K','Total bits','Format','Extra bits'],Array.from({length:15},(_,i)=>{const k=i+2,added=Math.ceil(Math.log2(k));return {selected:k===c.terms,cells:[k,`${fa.n}+${added} = ${fa.n+added}`,`(${fa.n+added},${fa.m})`,added]};}));
      metrics=[['Exact sum format',`(${r.sum.n},${r.sum.m})`],['Exact product format',`(${r.product.n},${r.product.m})`],['Sum value',num(Number(r.sum.raw)*2**(-r.sum.m))],['Product value',num(Number(r.product.raw)*2**(-r.product.m))]];
      status=`Operands are represented as A=${num(a.value)} in ${fa.label} and B=${num(b.value)} in ${fb.label}. The K-term table uses A's format; no result bits are discarded.`;
    }else if(view==='round'){
      const results=F.modes.map(mode=>F.convert(x.raw,input,output,mode,c.overflow)),selected=results[F.modes.indexOf(c.rounding)];
      readout=bitRow('Input',x.raw,input.n,input.m)+table(['Mode','Before overflow','After '+c.overflow,'Error','Output bits'],results.map((r,i)=>({selected:F.modes[i]===c.rounding,cells:[modeNames[F.modes[i]],num(r.unbounded),num(r.value),num(r.error),`<code>${F.bits(r.raw,output.n,output.m).text}</code>`]})));
      if(selected.midpoint){const differs=results[1].before!==results[2].before;readout+=`<p class="fixed-midpoint">Midpoint: discarded bits ${selected.discarded}. ${differs?'Retained LSB is even: nearest and convergent differ.':'Retained LSB is odd: both round up to the even result.'}</p>`;}
      else readout+=`<p>${selected.drop>0?`Discarded bits: ${selected.discarded} (not a midpoint).`:selected.drop<0?`${-selected.drop} fractional zeros appended; no rounding error.`:'No fractional bits discarded.'}</p>`;
      bias=F.bias(input,output);
      extra='<p>Truncate uses wiring; nearest costs one adder; convergent needs an adder and tie-detection logic. When no fractional bits are removed, the conversion is exact and these rounding costs disappear.</p><p>Truncation is usually enough. Rounding matters when the DC level matters, for example if an accumulator follows.</p>'+table(['Input (2 fractional bits)','Truncate','Nearest','Convergent'],['1.5','2.5','-1.25','-1.5'].map(value=>{const f=F.format(8,2),raw=F.represent(value,f).raw;return {cells:[value,...F.modes.map(mode=>F.convert(raw,f,F.format(6,0),mode).unbounded)]};}));
      metrics=[['Input → output',`${input.label} → ${output.label}`],['Selected · before overflow',num(selected.unbounded)],['Selected · after overflow',num(selected.value)],['Output error',num(selected.error)]];
      status=`Source represented as ${num(x.value)} in ${input.label}${x.clipped?' (input saturated)':''}. Bias: ${bias.count.toLocaleString('en-US')} uniform input patterns, before overflow. For ${Math.max(0,selected.drop)} discarded bits the finite-grid tie probabilities matter; −1/2 LSB is a limiting approximation.`;
    }else if(view==='overflow'){
      const wrap=F.convert(x.raw,input,output,c.rounding,'wrap'),sat=F.convert(x.raw,input,output,c.rounding,'saturate');
      readout=bitRow('Input',x.raw,input.n,input.m)+bitRow('Wrap',wrap.raw,output.n,output.m)+bitRow('Saturate',sat.raw,output.n,output.m)+legend;
      metrics=[['Rounded · before overflow',num(wrap.unbounded)],['Wrap value',num(wrap.value)],['Saturated value',num(sat.value)],['Integer bits removed',String(Math.max(0,(input.n-input.m)-(output.n-output.m)))]];
      status=`${modeNames[c.rounding]}. Wrap keeps low bits; saturation clips to [${num(output.min)}, ${num(output.max)}]. `+(c.amplitude>Math.min(-input.min,input.max)?'The sine exceeds the input range and is first clipped to the input format. Use 32 → six bits for a wider input.':'The sine fits the input range before output conversion.');
      extra='<p>Integer bits can be removed after filtering out a large interferer, after a product, or after rounding. Rounding can overflow without removing integer bits: in (8,2) → (6,0), 31.75 rounds to 32, then saturates to 31 or wraps to −32.</p><p>Wrap is wiring; saturation adds a comparator and a multiplexer.</p>';
    }else{
      const p=F.sqnr().find(p=>p.n===c.sqnrBits),required=Math.max(2,Math.ceil((c.target-1.76)/6.02));
      readout=`<p><strong>SQNR ≈ 6.02N + 1.76 dB</strong><br>For ${num(c.target)} dB: N ≥ ceil((${num(c.target)}−1.76)/6.02) = ${required} bits. In practice, add margin.</p>`;
      metrics=[['Bits from target formula',`${required} bits`],['Selected · theoretical SQNR',`${p.theory.toFixed(2)} dB`],['Selected · simulated SQNR',`${p.simulated.toFixed(2)} dB`],['Selected resolution',num(2**(-p.m))]];
      status=`Sine format (${p.n},${p.m}); amplitude 1−2⁻ᴹ = ${num(p.amplitude)}. Each bit adds about 6 dB. Plot: 7–20 bits, where the high-resolution approximation applies.`;
      extra='<p>Rounding noise is measured over 32,768 reproducible sine phases. The peak is representable. The formula assumes a nearly full-scale sine; lower signal levels, very few bits and other noise sources require more care.</p>';
    }
    $('fixedReadout').innerHTML=readout;$('fixedExtra').innerHTML=extra;$('fixedStatus').textContent=status;
    metrics.forEach(([label,value],i)=>{$('fixedMetricLabel'+i).textContent=label;$('fixedMetric'+i).textContent=value;$('fixedMetric'+i).parentElement.dataset.fixedHelp=canvas.dataset.fixedHelp;});
    canvas.setAttribute('aria-label',descriptions[view].join('. ')+'. '+status);
    if($('fixedLab').hidden)return;
    const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#071013';ctx.fillRect(0,0,rect.width,rect.height);
    if(view==='format')numberLine(rect.width,rect.height);else if(view==='arithmetic')growth(rect.width,rect.height);else if(view==='round')biasPlot(rect.width,rect.height,bias);else if(view==='overflow')sine(rect.width,rect.height);else sqnrPlot(rect.width,rect.height);
  }
  function preset(roundingExample){
    const values={ni:8,mi:roundingExample?2:0,no:6,mo:0,conversion:roundingExample?'31.75':'32',rounding:'nearest',overflow:'saturate',amplitude:roundingExample?40:48};
    for(const [key,value]of Object.entries(values))controls[key].value=value;update();
  }
  function download(kind){const value=kind==='ns'?generated.ns:kind==='fx'?generated.fx:generated.testbench,name=kind==='ns'?generated.nsName:kind==='fx'?generated.fxName:'tb_fp_round_sat';const blob=new Blob([value],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name+'.vhd';a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  for(const [key,el]of Object.entries(controls)){el.addEventListener('input',()=>{if(el.value!=='')update();});if(el.type==='number')el.addEventListener('blur',()=>{if(state)el.value=state.c[key];});}
  $('fixedReset').addEventListener('click',()=>{for(const [key,el]of Object.entries(controls))el.value=F.defaults[key];showHelp('notation');update();});
  $('fixedIntegerExample').addEventListener('click',()=>preset(false));$('fixedRoundingExample').addEventListener('click',()=>preset(true));
  document.querySelectorAll('.fixed-view-tab').forEach(el=>el.addEventListener('click',()=>{view=el.dataset.fixedView;showHelp({format:'notation',arithmetic:'alignment',round:'rounding',overflow:'overflow',sqnr:'sqnr'}[view]);render();}));
  for(const event of ['mouseover','focusin'])$('fixedLab').addEventListener(event,e=>{const node=e.target.closest('[data-fixed-help]');if(node)showHelp(node.dataset.fixedHelp);});
  for(const kind of ['Ns','Fx','Tb'])$('fixedDownload'+kind).addEventListener('click',()=>download(kind.toLowerCase()));
  window.addEventListener('resize',()=>{if(!$('fixedLab').hidden)render();});window.FixedLab={render,showHelp:()=>showHelp('notation')};update();
})();
