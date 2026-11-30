const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const M=require('../app/teaching-models.js'),V=require('../app/teaching-vhdl.js');
const ghdl=process.env.GHDL||'ghdl',available=cp.spawnSync(ghdl,['--version']).status===0;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sec-dds-cordic-'));
let simulations=0,syntheses=0;
function verify(name,g){
 assert.equal((g.source.match(/\bprocess\s*\(/g)||[]).length,2);
 assert(g.source.includes('comb: process'));assert(g.source.includes('sinc: process (clk)'));
 assert(g.source.includes('-- synchronous reset'));assert(!/math_real|std_logic_(arith|unsigned|signed)|process\s*\(all\)/i.test(g.source));
 assert(!/for n in/i.test(g.tb));assert(g.tb.includes('finished <= true'));assert(!/std\.env|to_hstring|\bstop;/.test(g.tb));
 if(!available)return;
 const dir=path.join(tmp,name);fs.mkdirSync(dir);fs.writeFileSync(path.join(dir,g.filename),g.source);fs.writeFileSync(path.join(dir,g.tbFilename),g.tb);
 function run(args){const r=cp.spawnSync(ghdl,args,{cwd:dir,encoding:'utf8',timeout:60000,maxBuffer:25e6});assert.equal(r.status,0,`${name}: ${r.error||''}\n${r.stdout}\n${r.stderr}`);return r.stdout;}
 // Every downloadable file is analyzed, simulated and synthesized as VHDL-93.
 run(['-a','--std=93',g.filename,g.tbFilename]);run(['-e','--std=93',g.tbFilename.slice(0,-4)]);
 const result=run(['-r','--std=93',g.tbFilename.slice(0,-4),'--assert-level=error']);assert(result.includes('errors=0'));simulations++;
 run(['--synth','--std=93',g.filename.slice(0,-4)]);syntheses++;
 return result;
}
assert.equal(M.round(-1.5),-2);assert.equal(M.round(1.5),2);
assert.deepEqual(M.atanTable(18,12),[32768,19344,10221,5188,2604,1303,652,326,163,81,41,20]);
for(const [P,expected] of [[8,-48.1],[12,-72.2]]){
 const s=M.dds({accBits:32,droppedBits:32-P,romWordBits:16,phaseIncrement:901*65536});
 assert.equal(s.sampleCount,65536);assert(s.coherent&&s.truncationSpurs);assert(Math.abs(s.spectrum.largestSpur-expected)<.05);
 console.log(`DDS P=${P}: ${s.spectrum.largestSpur.toFixed(3)} dBc`);
 if(P===12)verify('dds-reference',V.dds(s));
}
for(const c of [{accBits:12,droppedBits:4,romWordBits:8,phaseIncrement:173},{accBits:8,droppedBits:0,romWordBits:4,phaseIncrement:16},{accBits:32,droppedBits:30,romWordBits:16,phaseIncrement:4294967295}]){
 const s=M.dds(c);if(c.droppedBits===0)assert.equal(s.truncationSpurs,false);
 if(c.phaseIncrement===4294967295)assert.equal(s.coherent,false);
 verify('dds-'+c.phaseIncrement,V.dds(s));
}
const clean=M.dds({accBits:12,droppedBits:4,romWordBits:8,phaseIncrement:16});assert(!clean.truncationSpurs);assert(clean.spectrum.largestSpur<-45);
const base={wordLength:16,fractionalBits:13,lutWidth:18,iterations:12,angleDeg:38,targetRad:38*Math.PI/180,x0:.85,y0:.25};
for(const mode of ['rotation','vectoring'])for(const architecture of ['pipeline','iterative']){
 for(const [label,override] of [['default',{}],['reference',{fractionalBits:15}],['narrow',{wordLength:8,fractionalBits:4,lutWidth:8,iterations:20,x0:-1.75,y0:-1.75}],['wide',{wordLength:24,fractionalBits:20,lutWidth:28,iterations:4,x0:-1.75,y0:1.75}],['zero',{x0:0,y0:0}]]){
  const s=M.cordic({...base,...override,mode,architecture});
  const result=verify(`cordic-${mode}-${architecture}-${label}`,V.cordic(s));
  if(result&&label==='reference'&&mode==='vectoring'){
   const angle=Number(result.match(/Max angle error \(rad\)=([^;]+)/)[1]);assert(angle<6.2e-4&&angle>4e-4);
   console.log(`${mode}/${architecture}: max angle error ${angle} rad`);
  }
 }
}
// JS datapath agrees with signed VHDL for the current sample (not just a shared TB reference).
if(available)for(const mode of ['rotation','vectoring'])for(const architecture of ['pipeline','iterative']){
 const s=M.cordic({...base,mode,architecture,x0:-1.75,y0:.5}),g=V.cordic(s);
 const condition=mode==='rotation'?`to_integer(signed(x_out)) = ${s.outX} and to_integer(signed(y_out)) = ${s.outY} and to_integer(signed(z_out)) = ${s.outZ}`:`to_integer(signed(mag)) = ${s.outX} and to_integer(signed(ang)) = ${s.outZ}`;
 g.tb=g.tb.replace('      checks := checks + 1;',`      if case_idx = 5 then assert ${condition} report "JS/VHDL mismatch" severity failure; end if;\n      checks := checks + 1;`);
 verify(`js-${mode}-${architecture}`,g);
}
console.log(available?`DDS/CORDIC: ${simulations} simulations with zero errors, ${syntheses} synthesis checks; all files use VHDL-93.`:'DDS/CORDIC numerical and structure tests passed; HDL simulation skipped (set GHDL to enable).');
