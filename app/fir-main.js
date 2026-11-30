(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const ids={n:'firN',fp:'firFp',fs:'firFs',attenuation:'firAttenuation',bb:'firBb',bx:'firBx',structure:'firStructure',symmetry:'firSymmetry',halfBand:'firHalfBand',adderDelay:'firAdderDelay',multiplierDelay:'firMultiplierDelay'};
  const controls=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,$(id)]));
  const canvas=$('firCanvas'),ctx=canvas.getContext('2d');
  let model,generated,view='response';
  const help={
    n:['Number of coefficients','Odd and even lengths are supported. More taps generally sharpen the transition but increase products, registers and adders. Half-band requires N = 4K−1; the nearest allowed length is used.'],
    edges:['Frequency edges','Both edges are normalized to Nyquist (sample rate / 2). The sinc cutoff is halfway between them. fₚ < fₛ. Half-band locks fₛ = 1−fₚ, with its cutoff at half the Nyquist frequency.'],
    design:['Kaiser-windowed sinc','The attenuation target sets Kaiser β; it does not guarantee that a fixed N meets the target. Read the measured stopband peaks. A narrow transition or high target may require more taps.'],
    bb:['Coefficient quantization','S = (2^(Bᵦ−1)−1)/max|b|. Stored integers are round(S·b). Responses use b_int/S to compare the same gain. VHDL multiplies by b_int and outputs full-precision integers without gain correction.'],
    bx:['Input width','Signed integer inputs range from −2^(Bₓ−1) to 2^(Bₓ−1)−1. A full product needs Bₓ+Bᵦ bits. Increasing Bₓ changes hardware widths but not the frequency response.'],
    structure:['Direct versus transposed','Direct form sums delayed-input products through N−1 adders. Transposed form stores partial sums: each register-to-register path crosses one multiplier and one adder. The drawing summarizes N cells; the VHDL always follows the selected structure.'],
    symmetry:['Multiplier savings','A symmetric linear-phase FIR pairs b[k] with b[N−1−k]. A pre-adder allows one multiplier per pair: ceil(N/2). The pre-adder needs an extra input bit. Half-band also skips zero taps, giving (N+1)/4+1 multipliers. These are FIR Compiler IP savings; the basic VHDL retains the selected structure and every coefficient.'],
    halfBand:['Half-band constraints','Sets fₚ+fₛ=1, N=4K−1 and enables symmetry for the resource estimate. Every second tap is exactly zero except the centre coefficient, which is 1/2 before quantization. The centre multiplier is counted. No shift optimization is assumed.'],
    timing:['A teaching delay model','Direct chain: Tmult+(N−1)·Tadd. A balanced tree uses Tmult+ceil(log₂N)·Tadd. Transposed: Tmult+Tadd. fmax in MHz is 1000 / delay in ns. These estimates describe basic datapaths, without setup, routing, pre-adders or device timing; they are not measured Vivado results.'],
    accumulator:['Accumulator sizing','Naive width: Bₓ+Bᵦ+ceil(log₂N). Coefficient bound: y_max=2^(Bₓ−1)·Σ|b_int|, width=ceil(log₂ y_max)+1. For an all-nonpositive generic bank, an attainable positive power-of-two endpoint needs one extra bit. The conservative bound sizes every partial sum; it need not be attained with representable positive inputs. No product is truncated before resizing to this width.'],
    latency:['Two register stages','The generated hardware has an input register and an output/partial-sum register stage. A sample captured in x_r contributes to y after the following rising edge. The testbench checks this alignment. This pipeline latency is separate from the linear-phase group delay (N−1)/2 samples.'],
    response:['Stopband and quantization','The peak is the largest response over fₛ through Nyquist, sampled on a dense grid. Curves are drawn 8-bit first, selected precision next and unquantized last, so the unquantized curve stays visible. The −110 dB plot floor is only a display limit.'],
    impulse:['Stored integer coefficients','Each stem is a coefficient actually stored in the VHDL constant array. Hollow marks on zero are explicit zero taps, including half-band zeros. Pair symmetry is retained after quantization.'],
    reference:['8-bit comparison','Shows the same unquantized design independently quantized to 8 bits, with its own scale S. Only the selected Bᵦ is used for hardware metrics and VHDL.']
  };
  function showHelp(key){const h=help[key];if(h){$('firHelpTitle').textContent=h[0];$('firHelpText').textContent=h[1];}}
  function update(){
    const input=Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.type==='checkbox'?c.checked:c.tagName==='SELECT'?c.value:Number(c.value)]));
    model=FIRModel.analyze(input);
    const c=model.config;
    // Set bounds before values to avoid range-input clamping after leaving half-band.
    controls.n.min=c.halfBand?7:5;controls.n.max=c.halfBand?99:101;controls.n.step=c.halfBand?4:1;
    controls.fp.max=c.halfBand?.49:.98;controls.fs.disabled=c.halfBand;controls.symmetry.disabled=c.halfBand;
    for(const [k,el] of Object.entries(controls)){if(el.type==='checkbox')el.checked=c[k];else if(el.type!=='number'||el!==document.activeElement)el.value=c[k];}
    generated=FIRVHDL.generate(model);
    $('firPackageCode').textContent=generated.packageSource;$('firVhdlCode').textContent=generated.source;$('firTbCode').textContent=generated.testbench;
    $('firCompilerNote').hidden=!(c.symmetry||c.halfBand);
    $('firVhdlCaption').textContent=`${c.structure==='direct'?'Direct':'Transposed'} form · ${c.n} taps · Bₓ=${c.bx}, Bᵦ=${c.bb} · ${model.bound.width}-bit accumulator · generic coefficients (gain scale S=${model.scale.toFixed(3)}). Requires fir_types.vhd; N and the accumulator width follow COEFS automatically.`;
    render();
  }
  const text=(s,x,y,color='#a7bbb7',size=13)=>{ctx.fillStyle=color;ctx.font=`600 ${size}px Inter, sans-serif`;ctx.fillText(s,x,y);};
  function line(points,color='#29403f',width=1.3,dash=[]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);}
  function response(w,h){
    const left=55,right=w-22,top=w<440?95:72,bottom=h-50,x=f=>left+f*(right-left),y=db=>top+(5-Math.max(-110,Math.min(5,db)))/115*(bottom-top);
    for(let db=0;db>=-100;db-=20){line([[left,y(db)],[right,y(db)]]);text(String(db),12,y(db)+4);}
    text('−110',8,y(-110)+4);text('dB',14,top-13);
    for(let j=0;j<=5;j++){const f=j/5;line([[x(f),top],[x(f),bottom]]);text(f.toFixed(1),x(f)-9,bottom+21);}
    for(const [edge,label] of [[model.config.fp,'fₚ'],[model.config.fs,'fₛ']]){line([[x(edge),top],[x(edge),bottom]],'#ffc857',1.4,[5,4]);text(label,x(edge)+5,top+18,'#ffc857');}
    const curves=[];
    if($('firReference8').checked)curves.push([model.reference8,'#ff6b5f','8-bit reference']);
    curves.push([model.coefficients,'#48d6c8',`${model.config.bb}-bit coefficients`],[model.b,'#eef8f6','Unquantized']);
    curves.forEach(([b,color,label],i)=>{
      const cols=w<440?1:2;const xx=18+(i%cols)*(Math.max(170,w/2));const yy=22+Math.floor(i/cols)*23;
      line([[xx,yy-4],[xx+23,yy-4]],color,2);text(label,xx+30,yy,color,12);
      ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();
      line(Array.from({length:1601},(_,j)=>{const f=j/1600;return [x(f),y(20*Math.log10(Math.max(1e-15,FIRModel.magnitude(b,f))))];}),color,color==='#eef8f6'?2:1.6,color==='#eef8f6'?[5,3]:[]);ctx.restore();
    });
    text('Frequency / Nyquist',Math.max(left,w-170),h-9);
  }
  function impulse(w,h){
    const b=model.integers,left=55,right=w-24,top=40,bottom=h-50,max=Math.max(1,...b.map(Math.abs)),mid=top+(bottom-top)/2;
    const x=k=>left+k*(right-left)/(b.length-1),y=v=>mid-v/max*(bottom-top)*.43;
    text('Stored b_int[k]',left,22,'#eef8f6');line([[left,mid],[right,mid]],'#a7bbb7');
    text(String(max),5,y(max)+4);text('0',30,mid+4);text(String(-max),5,y(-max)+4);
    b.forEach((v,k)=>{line([[x(k),mid],[x(k),y(v)]],v?'#48d6c8':'#ffc857',1.5);ctx.beginPath();ctx.arc(x(k),y(v),v?2.6:3,0,2*Math.PI);if(v){ctx.fillStyle='#48d6c8';ctx.fill();}else{ctx.strokeStyle='#ffc857';ctx.stroke();}});
    const ticks=[0,Math.floor((b.length-1)/2),b.length-1];ticks.forEach(k=>text(String(k),x(k)-6,bottom+21));
    text('Coefficient index k',right-130,h-10);text('Hollow marks: exact zeros',left,h-10,'#ffc857',12);
  }
  function diagram(w,h){
    if(w<600){
      const c=model.config,red='#ff6b5f',left=28,bw=w-56;
      text(`${c.structure==='direct'?'DIRECT':'TRANSPOSED'} FORM · ${c.n} taps`,left,23,'#c8f560',14);
      const cells=c.structure==='direct'?
        [['x_r, xd[ ]','registered input samples'],['× b[k]',`${c.n} parallel products`],['Σ · serial adder chain',`${c.n-1} adders`],['y_r',`${model.bound.width}-bit output register`]]:
        [['x_r',`${c.bx}-bit input register`],['× b[k]','one product per cell'],['+ s[k+1]','delayed sum from next cell'],['s[k]',`${model.bound.width}-bit partial-sum register`]];
      cells.forEach(([title,detail],i)=>{
        const y=44+i*70;ctx.fillStyle='#101e22';ctx.fillRect(left,y,bw,49);
        ctx.strokeStyle=(i===1||i===2)?red:'#48d6c8';ctx.lineWidth=1.7;ctx.strokeRect(left,y,bw,49);
        text(title,left+12,y+20,'#eef8f6',14);text(detail,left+12,y+39,'#a7bbb7',12);
        if(i<3){const x=w/2,yy=y+49;line([[x,yy],[x,yy+19]],red,1.7);line([[x-4,yy+13],[x,yy+19],[x+4,yy+13]],red,1.7);}
      });
      text(`Critical: ${model.critical.toFixed(1)} ns · ${model.fmax.toFixed(1)} MHz`,left,345,red,13);
      text(c.structure==='direct'?`Tree alternative: ${model.tree.toFixed(1)} ns`:'One representative cell; repeated N times.',left,368,'#a7bbb7',12);
      return;
    }
    // A fixed logical drawing is fitted to the canvas; ellipses represent repeated cells.
    const scale=Math.min(w/820,h/400);ctx.save();ctx.translate((w-820*scale)/2,12);ctx.scale(scale,scale);
    const block=(x,y,bw,bh,title,detail,color='#48d6c8')=>{ctx.fillStyle='#101e22';ctx.fillRect(x,y,bw,bh);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(x,y,bw,bh);text(title,x+12,y+25,'#eef8f6',16);text(detail,x+12,y+49,color,13);};
    const wire=(points,color='#7cb7ff')=>{line(points,color,2);const p=points.at(-1),q=points.at(-2),a=Math.atan2(p[1]-q[1],p[0]-q[0]);line([[p[0]-9*Math.cos(a-.45),p[1]-9*Math.sin(a-.45)],p,[p[0]-9*Math.cos(a+.45),p[1]-9*Math.sin(a+.45)]],color,2);};
    const c=model.config,red='#ff6b5f';
    text(c.structure==='direct'?'DIRECT FORM · delayed inputs, then sum of products':'TRANSPOSED FORM · registered partial sums',25,22,'#c8f560',17);
    if(c.structure==='direct'){
      block(25,85,115,62,'x_r',`${c.bx}-bit input`);wire([[140,116],[185,116]]);
      block(185,85,175,62,'x_r, xd[ ]',`${c.n} delayed samples`);wire([[360,116],[400,116]],red);
      block(400,85,140,62,'× b[k]',`${c.n} products`,red);wire([[540,116],[580,116]],red);
      block(580,85,210,62,'Σ · serial adders',`${c.n-1} adders`,red);wire([[685,147],[685,210]],red);
      block(580,210,210,62,'y_r',`${model.bound.width}-bit output`);
      text('Critical: multiplier → N−1 adders → output register',30,215,red,17);
      text(`Adder-tree alternative: ceil(log₂N) = ${Math.ceil(Math.log2(c.n))} levels`,30,250,'#7cb7ff',16);
    }else{
      block(25,75,110,62,'x_r',`${c.bx}-bit input`);
      wire([[135,106],[200,106]],red);block(200,75,145,62,'× b[k]','one product',red);
      wire([[345,106],[400,106]],red);block(400,75,125,62,'+','partial sum',red);
      wire([[525,106],[590,106]],red);block(590,75,180,62,'s[k] register',`${model.bound.width} bits`);
      wire([[465,205],[465,137]]);block(385,205,190,62,'s[k+1]','delayed partial sum');
      wire([[770,237],[575,237]]);text('from next cell',620,265,'#7cb7ff',14);
      wire([[770,106],[805,106]]);text('to cell k−1 / y if k=0',590,161,'#7cb7ff',14);
      text('Repeated across N cells; the final cell has no adder.',30,315,'#a7bbb7',16);
      text('Critical: multiplier → one adder → partial-sum register',30,345,red,17);
    }
    text(`Critical path: ${model.critical.toFixed(1)} ns · estimated fmax: ${model.fmax.toFixed(1)} MHz`,30,382,red,17);
    ctx.restore();
  }
  function render(){
    if(!model)return;
    const c=model.config;
    $('firAttenuationOut').textContent=`${c.attenuation} dB`;$('firBbOut').textContent=`${c.bb} bits`;$('firBxOut').textContent=`${c.bx} bits`;
    const values={firPeakFloat:`${model.peakFloat.toFixed(1)} dB`,firPeakQuantized:`${model.peakQuantized.toFixed(1)} dB`,firProduct:`${model.productWidth} bits`,firNaive:`${model.naive} bits`,firActual:`${model.bound.width} bits`,firSaved:`${model.bitsSaved} bits`,firMultipliers:`${c.n} → ${model.multipliers}`,firCritical:`${model.critical.toFixed(1)} ns`,firFmax:`${model.fmax.toFixed(1)} MHz`,firTree:`${model.tree.toFixed(1)} ns · ${(1000/model.tree).toFixed(1)} MHz`,firScale:model.scale.toFixed(1)};
    for(const [id,value]of Object.entries(values))$(id).textContent=value;
    const met=model.peakFloat<=-c.attenuation;
    $('firRunStatus').textContent=`Kaiser β = ${model.beta.toFixed(2)}`;
    $('firDesignStatus').textContent=`${c.n} taps · linear-phase group delay ${(c.n-1)/2} samples · Σ|b_int| = ${model.bound.sumAbs} · sizing bound y_max = ${model.bound.ymax.toLocaleString('en-US')}. `+(met?'The unquantized design meets the requested stopband target on the evaluation grid.':'The unquantized design does not meet the requested stopband target: increase N, widen the transition or reduce the target. The target sets β; it is not a measured result.');
    const descriptions={response:['Coefficient quantization and frequency response','Fixed dB scale; unquantized response drawn last. Frequencies are normalized to Nyquist.'],impulse:['Integer coefficients stored in hardware','Quantized signed integers; zero taps remain visible.'],structure:['Structure and critical path','Basic selected structure. Optimized multiplier counts are reported separately.']};
    [$('firStageTitle').textContent,$('firStageSubtitle').textContent]=descriptions[view];
    $('firReferenceControl').hidden=view!=='response';
    document.querySelectorAll('.fir-view-tab').forEach(tab=>tab.classList.toggle('active',tab.dataset.firView===view));
    canvas.dataset.firHelp=view;canvas.setAttribute('aria-label',descriptions[view].join('. ')+` Float stopband ${model.peakFloat.toFixed(1)} dB; quantized ${model.peakQuantized.toFixed(1)} dB.`);
    if($('firLab').hidden)return;
    const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
    canvas.width=Math.max(1,Math.floor(rect.width*dpr));canvas.height=Math.max(1,Math.floor(rect.height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#071013';ctx.fillRect(0,0,rect.width,rect.height);
    if(view==='response')response(rect.width,rect.height);else if(view==='impulse')impulse(rect.width,rect.height);else diagram(rect.width,rect.height);
  }
  function download(kind){
    const data=kind==='package'?generated.packageSource:kind==='tb'?generated.testbench:generated.source;
    const filename=kind==='package'?'fir_types':kind==='tb'?`tb_${generated.name}`:generated.name;
    const blob=new Blob([data],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=filename+'.vhd';a.hidden=true;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  for(const [key,el]of Object.entries(controls)){
    el.addEventListener('input',()=>{if(el.type!=='number'||el.value!=='')update();});
    if(el.type==='number')el.addEventListener('blur',()=>{el.value=model.config[key];});
  }
  $('firReference8').addEventListener('change',render);
  $('firReset').addEventListener('click',()=>{
    controls.n.min=5;controls.n.max=101;controls.n.step=1;controls.fp.max=.98;
    for(const [k,el]of Object.entries(controls)){if(el.type==='checkbox')el.checked=FIRModel.defaults[k];else el.value=FIRModel.defaults[k];}
    $('firReference8').checked=false;showHelp('accumulator');update();
  });
  document.querySelectorAll('.fir-view-tab').forEach(tab=>tab.addEventListener('click',()=>{view=tab.dataset.firView;render();}));
  for(const event of ['mouseover','focusin'])$('firLab').addEventListener(event,e=>{const node=e.target.closest('[data-fir-help]');if(node)showHelp(node.dataset.firHelp);});
  $('firDownloadPackage').addEventListener('click',()=>download('package'));$('firDownload').addEventListener('click',()=>download('source'));$('firDownloadTb').addEventListener('click',()=>download('tb'));
  window.addEventListener('resize',()=>{if(!$('firLab').hidden)render();});
  window.FIRLab={render,showHelp:()=>showHelp('structure')};
  update();
})();
