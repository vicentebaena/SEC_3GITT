(function(root){
  'use strict';
  function draw(ctx,width,height,state,view,ideal,scale="db") {
    const m=state.channelResult;
    ctx.clearRect(0,0,width,height);ctx.fillStyle='#071013';ctx.fillRect(0,0,width,height);
    const text=(s,x,y,color='#a7bbb7',size=13)=>{ctx.fillStyle=color;ctx.font=`600 ${size}px Inter, sans-serif`;ctx.fillText(s,x,y);};
    const line=(points,color,dash=[])=>{ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.setLineDash(dash);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);};
    const box=(x,y,w,h)=>{ctx.strokeStyle='rgba(199,231,226,.17)';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);};
    if(view==='channel') {
      const left=58,right=width-26,w=right-left,row=(height-94)/3;
      const delaySpan=Math.max(state.nfft/2,m.maxDelay,state.cp,1),xDelay=d=>left+w*d/delaySpan;
      text('Impulse response |h[d]| · CP shaded',left,25,'#eef8f6');
      const top=43,h=row-50,base=top+h;
      ctx.fillStyle='rgba(255,200,87,.12)';ctx.fillRect(left,top,xDelay(state.cp)-left,h);box(left,top,w,h);
      const summed=new Map();m.taps.forEach(t=>{const a=summed.get(t.delay)||{re:0,im:0};summed.set(t.delay,{re:a.re+t.re,im:a.im+t.im});});
      const max=Math.max(1,...[...summed.values()].map(t=>Math.hypot(t.re,t.im)));
      summed.forEach((t,d)=>{const a=Math.hypot(t.re,t.im),x=xDelay(d),y=base-h*.8*a/max;line([[x,base],[x,y]],'#48d6c8');ctx.fillStyle='#48d6c8';ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();text(a.toFixed(2),Math.min(x+5,right-33),Math.max(top+16,y-8));});
      line([[xDelay(state.cp),top],[xDelay(state.cp),base]],'#ffc857',[5,4]);
      text(`0`,left,base+18);text(`${delaySpan} samples`,right-88,base+18);
      text(`CP = ${state.cp}`,Math.min(xDelay(state.cp)+5,right-80),top+16,'#ffc857');
      const xFor=f=>left+(f+.5)*w;
      // Include exact FFT frequencies so deep carrier nulls lie on the plotted curve.
      const frequencies=[...new Set([
        ...Array.from({length:1201},(_,j)=>-.5+j/1200),
        ...Array.from({length:state.nfft},(_,k)=>(k-Math.floor(state.nfft/2))/state.nfft)
      ])].sort((a,b)=>a-b);
      const magnitudes=frequencies.map(f=>{
        const h=root.OFDMChannel.response(m.taps,f);
        return Math.hypot(h.re,h.im);
      });
      const db=scale === "db",floor=-60;
      const peak=Math.max(...magnitudes);
      const upper=db?Math.max(10,10*Math.ceil((20*Math.log10(Math.max(peak,1e-12))+1)/10)):Math.max(2.1,peak*1.05);
      const lower=db?floor:0;
      const magnitudeValue=a=>db?Math.max(floor,20*Math.log10(Math.max(a,1e-12))):a;
      const y=43+row,ph=height-70-y;
      text(db?'Magnitude |H(f)| (dB)':'Magnitude |H(f)| (linear)',left,y-12,'#eef8f6');
      box(left,y,w,ph);
      const yFor=v=>y+ph-(v-lower)/(upper-lower)*ph;
      const ticks=db?[floor,-40,-20,0,upper]:[0,upper/2,upper];
      ticks.forEach(v=>{
        const yy=yFor(v);
        line([[left,yy],[right,yy]],'rgba(199,231,226,.12)');
        text(db?String(v):v.toFixed(1),db?20:8,Math.max(y+10,yy+4));
      });
      line(magnitudes.map((a,j)=>[xFor(frequencies[j]),yFor(magnitudeValue(a))]),'#48d6c8');
      state.bins.forEach(bin=>{
        const H=m.H[(bin+state.nfft)%state.nfft];
        ctx.fillStyle='#ffc857';ctx.beginPath();
        ctx.arc(xFor(bin/state.nfft),yFor(magnitudeValue(Math.hypot(H.re,H.im))),3,0,2*Math.PI);ctx.fill();
      });
      text('−Fs/2',left,y+ph+18);text('0',xFor(0)-3,y+ph+18);text('+Fs/2',right-42,y+ph+18);
      if(db)text('20 log₁₀|H(f)| · display floor −60 dB',left,y+ph+40,'#a7bbb7',12);
      text(`Max delay: ${m.maxDelay} samples · ${formatDelay(m.maxDelay/state.sampleRate)}`,left,height-12);
      return;
    }
    const stacked=width<620,columns=stacked?1:2,rows=stacked?2:1;
    const cellW=width/columns,cellH=(height-38)/rows;
    ['Before equalization','After equalization · ZF'].forEach((title,index)=>{
      const cx=(index%columns)*cellW,cy=Math.floor(index/columns)*cellH;
      text(title,cx+18,cy+23,'#eef8f6',14);
      const side=Math.min(cellW-68,cellH-76),left=cx+(cellW-side)/2,top=cy+38,midX=left+side/2,midY=top+side/2,scale=side/4;
      box(left,top,side,side);line([[left,midY],[left+side,midY]],'#29403f');line([[midX,top],[midX,top+side]],'#29403f');
      text('−2',left,top+side+18);text('+2 I',left+side-25,top+side+18);text('Q',left+side+6,top+12);
      let clipped=0;
      ctx.save();ctx.beginPath();ctx.rect(left,top,side,side);ctx.clip();
      m.samples.forEach(s=>{const p=index?s.z:s.y;if(!p)return;if(Math.abs(p.re)>2||Math.abs(p.im)>2)clipped++;
        ctx.fillStyle=`hsla(${175+90*s.bin/state.nfft},75%,62%,.38)`;ctx.beginPath();ctx.arc(midX+p.re*scale,midY-p.im*scale,2,0,2*Math.PI);ctx.fill();});
      ideal.forEach(p=>{const x=midX+p.re*scale,y=midY-p.im*scale;line([[x-5,y],[x+5,y]],'#ffc857');line([[x,y-5],[x,y+5]],'#ffc857');});ctx.restore();
      if(clipped)text(`${clipped} points outside fixed axes`,cx+18,cy+cellH-5,'#ffc857',12);
    });
    text(width<620?'Crosses: ideal · dots: received · axes ±2':'Crosses: transmitted ideals · dots: received · identical fixed axes (±2)',18,height-17,'#a7bbb7',12);
  }
  function formatDelay(t){return `${(t*1e6).toFixed(2)} µs`;}
  root.OFDMChannelView={draw};
})(window);
