const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const F=require('../app/fixed-model.js'),V=require('../app/fixed-vhdl.js');
const ghdl=process.env.GHDL||'ghdl',available=cp.spawnSync(ghdl,['--version'],{encoding:'utf8'}).status===0;
const base=fs.mkdtempSync(path.join(os.tmpdir(),'sec-fixed-hdl-'));
const formats=[[8,2,6,0],[2,2,2,0],[5,5,3,2],[4,0,8,4],[6,3,3,3],[24,0,24,24],[24,24,2,0]];
let count=0;
for(const [ni,mi,no,mo]of formats)for(const mode of F.modes)for(const overflow of ['wrap','saturate']){
 const g=V.generate(F.format(ni,mi),F.format(no,mo),mode,overflow);
 assert(!/\bprocess\b/i.test(g.ns));assert(!/\bprocess\b/i.test(g.fx));
 assert(!/std_logic_(arith|signed|unsigned)/.test(g.ns+g.fx));
assert(g.fx.includes('fixed_truncate'));assert(g.testbench.includes('stop;'));
 if(!available)continue;
 const dir=path.join(base,`${ni}-${mi}-${no}-${mo}-${mode}-${overflow}`);fs.mkdirSync(dir);
 fs.writeFileSync(path.join(dir,g.nsName+'.vhd'),g.ns);fs.writeFileSync(path.join(dir,g.fxName+'.vhd'),g.fx);fs.writeFileSync(path.join(dir,'tb_fp_round_sat.vhd'),g.testbench);
 const run=args=>{const r=cp.spawnSync(ghdl,args,{cwd:dir,encoding:'utf8',timeout:60000,maxBuffer:8e6});assert.equal(r.status,0,`${dir}\n${r.stdout}\n${r.stderr}\n${r.error||''}`);return r;};
 run(['-a','--std=08',g.nsName+'.vhd',g.fxName+'.vhd','tb_fp_round_sat.vhd']);
 run(['-e','--std=08','tb_fp_round_sat']);
 const r=run(['-r','--std=08','tb_fp_round_sat','--assert-level=error']);assert(r.stdout.includes('errors: 0'));
 if(ni===8)assert(r.stdout.includes('Checks: 256;'));
 run(['--synth','--std=08',g.nsName]);count++;
 console.log(`Verified (${ni},${mi}) → (${no},${mo}), ${mode}, ${overflow}`);
}
console.log(available?`Fixed-point VHDL checks passed: ${count} simulations with zero errors and ${count} numeric_std synthesis checks.`:'Fixed-point source checks passed; GHDL unavailable, simulation and synthesis skipped.');
