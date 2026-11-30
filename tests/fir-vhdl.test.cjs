const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const F=require('../app/fir-model.js'),V=require('../app/fir-vhdl.js');
const fixtures=[
 {label:'reference',config:{},custom:[-300,1200,2047,900]},
 {label:'default',config:{n:61}},
 {label:'even',config:{n:6}},
 {label:'half',config:{n:11,halfBand:true}},
 {label:'wide',config:{n:101,bx:18,bb:18}}
];
const ghdl=process.env.GHDL||'ghdl';
const available=cp.spawnSync(ghdl,['--version'],{encoding:'utf8'}).status===0;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sec-fir-hdl-'));
let count=0;
for(const structure of ['direct','transposed'])for(const fixture of fixtures){
 const model=F.analyze({...fixture.config,structure},fixture.custom),g=V.generate(model);
 assert.equal((g.source.match(/\bprocess\s*\(/g)||[]).length,2);
 assert(g.source.includes('comb: process'));assert(g.source.includes('sinc: process (clk)'));
 assert(!/std_logic_(arith|unsigned|signed)/.test(g.source));
 assert(g.source.includes('-- synchronous reset'));
 assert(g.source.includes(`entity fir_${structure} is`));
 assert(g.testbench.includes('std.env.all'));assert(g.testbench.includes('stop;'));
 assert(g.testbench.includes('variable reference : signed'));assert(!/for n in/i.test(g.testbench));
 const sync=g.source.split('sinc: process')[1];assert(!sync.includes('variable '));assert(!sync.includes(' * '));
 assert(g.source.includes(`y <= std_logic_vector(${structure==='direct'?'y_r':'s(0)'});`));
 if(fixture.label==='reference'){assert.equal(model.bound.width,25);assert(g.source.includes('24 downto 0'));}
 if(!available)continue;
 const dir=path.join(tmp,`${structure}-${fixture.label}`);fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,`${g.name}.vhd`),g.source);fs.writeFileSync(path.join(dir,`tb_${g.name}.vhd`),g.testbench);
 const run=args=>{
  const r=cp.spawnSync(ghdl,args,{cwd:dir,encoding:'utf8',timeout:60000,maxBuffer:12*1024*1024});
  assert.equal(r.status,0,`${structure}/${fixture.label}: ${r.error||''}\n${r.stdout}\n${r.stderr}`);return r;
 };
 run(['-a','--std=08',`${g.name}.vhd`,`tb_${g.name}.vhd`]);
 run(['-e','--std=08',`tb_${g.name}`]);
 const simulation=run(['-r','--std=08',`tb_${g.name}`,'--assert-level=error']);
 assert(simulation.stdout.includes('errors: 0'));
 run(['--synth','--std=08',g.name]);count++;
}
console.log(available?`FIR VHDL checks passed: ${count} GHDL simulations with zero errors and ${count} synthesis checks (reference, default, even, half-band and 18-bit limits; both structures).`:'FIR VHDL structure checks passed. GHDL not available: simulation and synthesis skipped.');
