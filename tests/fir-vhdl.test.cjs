const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const F=require('../app/fir-model.js'),V=require('../app/fir-vhdl.js');
const fixtures=[
 {label:'reference',config:{},custom:[-300,1200,2047,900]},
 {label:'default',config:{n:61}},
 {label:'even',config:{n:6}},
 {label:'half',config:{n:11,halfBand:true}},
 {label:'wide',config:{n:101,bx:18,bb:18}},
 {label:'negative-endpoint',config:{},custom:[-1,-1,0,0]},
 {label:'positive-endpoint',config:{},custom:[1,1,0,0]},
 {label:'zero',config:{},custom:[0,0,0,0]},

];
const ghdl=process.env.GHDL||'ghdl',available=cp.spawnSync(ghdl,['--version'],{encoding:'utf8'}).status===0;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sec-fir93-hdl-'));
let count=0,syntheses=0;
for(const structure of ['direct','transposed'])for(const fixture of fixtures){
 const model=F.analyze({...fixture.config,structure},fixture.custom),g=V.generate(model);
 assert.equal((g.source.match(/\bprocess\s*\(/g)||[]).length,2);
 assert(g.source.includes('comb: process'));assert(g.source.includes('sinc: process (clk)'));
 assert(!/std_logic_(arith|unsigned|signed)/.test(g.source));
 assert(!/integer_vector|std\.env|to_hstring/.test(g.source+g.testbench));
 assert(g.source.includes('-- synchronous reset'));assert(g.source.includes('signal b : coef_t := ('));
 assert(!/fir_types|generic map|COEFS|use work\./.test(g.source+g.testbench));
 assert(g.testbench.includes('when not finished'));assert(g.testbench.includes('finished <= true'));
 assert(g.testbench.includes('variable reference : signed'));assert(!/for n in/i.test(g.testbench));
 const sync=g.source.split('sinc: process')[1];assert(!sync.includes('variable '));assert(!sync.includes(' * '));
 assert(g.source.includes(`y <= std_logic_vector(${structure==='direct'?'y_r':'s(0)'});`));
 if(fixture.label==='reference'){assert.equal(model.bound.width,25);assert.equal(model.naive,26);}
 if(!available)continue;
 const dir=path.join(tmp,`${structure}-${fixture.label}`);fs.mkdirSync(dir);
 const dut=g.source;
 let tb=g.testbench.replace('  begin\n    wait until rising_edge(clk);',`  begin\n    assert AW = ${model.bound.width} report "Accumulator width differs from model" severity failure;\n    wait until rising_edge(clk);`);
 fs.writeFileSync(path.join(dir,`${g.name}.vhd`),dut);fs.writeFileSync(path.join(dir,`tb_${g.name}.vhd`),tb);
 const run=args=>{const r=cp.spawnSync(ghdl,args,{cwd:dir,encoding:'utf8',timeout:60000,maxBuffer:12*1024*1024});assert.equal(r.status,0,`${structure}/${fixture.label}: ${r.error||''}\n${r.stdout}\n${r.stderr}`);return r;};
 run(['-a','--std=93',`${g.name}.vhd`,`tb_${g.name}.vhd`]);
 run(['-e','--std=93',`tb_${g.name}`]);
 const simulation=run(['-r','--std=93',`tb_${g.name}`,'--assert-level=error']);
 assert(simulation.stdout.includes('errors: 0'));
 run(['--synth','--std=93',g.name]);syntheses++;count++;

}
console.log(available?`FIR VHDL-93 checks passed: ${count} simulations with zero errors and natural termination, ${syntheses} synthesis checks, including local coefficient signals, zero coefficients and signed endpoint sizing.`:'FIR VHDL-93 structure checks passed. GHDL unavailable: simulation and synthesis skipped.');
