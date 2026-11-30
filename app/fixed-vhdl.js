(function(root){
  'use strict';
  const fmt=f=>`(${f.n},${f.m})`;
  const binary=(value,width)=>BigInt(value).toString(2).padStart(width,'0');
  function generate(input,output,rounding='nearest',overflow='saturate'){
    const ni=input.n,mi=input.m,no=output.n,mo=output.m,drop=mi-mo;
    const modeIndex={truncate:0,nearest:1,convergent:2}[rounding];
    const label={truncate:'truncate',nearest:'round',convergent:'convergent'}[rounding];
    const prefix=`fp_${label}_${overflow==='saturate'?'sat':'wrap'}`,nsName=prefix+'_ns',fxName=prefix+'_fx';
    const needsAdder=drop>0&&rounding!=='truncate';
    const wide=drop>0?Math.max(ni+(needsAdder?1:0),drop+1):ni+Math.max(0,-drop);
    const resultWidth=wide-Math.max(0,drop);
    const xHigh=ni-mi-1,outHigh=no-mo-1;
    const lines=[`  signal x_s : signed(${ni-1} downto 0);  -- ${fmt(input)}`];
    let scaleLines;
    if(drop>0){
      if(wide!==ni){
        lines.push(`  signal xr_s : signed(${wide-1} downto 0); -- (${wide},${mi})`);
        const half=2**(drop-1),resize=`resize(x_s, ${wide})`;
        if(rounding==='convergent'){
          scaleLines=`  -- Keep an even retained LSB at an exact midpoint; otherwise add half an LSB.
  xr_s <= ${resize} when x_s(${drop-1} downto 0) = "${binary(half,drop)}" and x_s(${Math.min(drop,ni-1)}) = '0' else
          ${resize} + ${half};
  r_s  <= xr_s(${wide-1} downto ${drop});`;
        }else scaleLines=`  xr_s <= ${resize}${needsAdder?' + '+half:''};${needsAdder?' -- add 1/2 output LSB':' -- sign extension only'}
  r_s  <= xr_s(${wide-1} downto ${drop}); -- drop fractional bits`;
      }else scaleLines=`  r_s <= x_s(${ni-1} downto ${drop}); -- truncate towards minus infinity`;
    }else if(drop<0)scaleLines=`  r_s <= shift_left(resize(x_s, ${wide}), ${-drop}); -- append fractional zeros`;
    else scaleLines='  r_s <= x_s; -- unchanged fractional precision';
    lines.push(`  signal r_s : signed(${resultWidth-1} downto 0); -- (${resultWidth},${mo})`,`  signal y_s : signed(${no-1} downto 0); -- ${fmt(output)}`);
    let outputLine;
    if(resultWidth<=no)outputLine=`  y_s <= resize(r_s, ${no}); -- no integer-bit loss`;
    else if(overflow==='wrap')outputLine=`  y_s <= r_s(${no-1} downto 0); -- wrap: keep low bits`;
    else{
      const highSlice=`r_s(${resultWidth-1} downto ${no-1})`,topWidth=resultWidth-no+1;
      const positive=topWidth===2?`${highSlice} = "01"`:`r_s(${resultWidth-1}) = '0' and ${highSlice} /= to_signed(0, ${topWidth})`;
      const negative=topWidth===2?`${highSlice} = "10"`:`r_s(${resultWidth-1}) = '1' and ${highSlice} /= to_signed(-1, ${topWidth})`;
      outputLine=`  y_s <= "0${'1'.repeat(no-1)}" when ${positive} else -- positive saturation
         "1${'0'.repeat(no-1)}" when ${negative} else -- negative saturation
         r_s(${no-1} downto 0);`;
    }
    const ns=`-- ${rounding==='nearest'?'Round to nearest':rounding==='convergent'?'Convergent rounding':'Truncate'} and ${overflow} with numeric_std
-- x: ${fmt(input)} -> y: ${fmt(output)}
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity ${nsName} is
  port (
    x : in  std_logic_vector(${ni-1} downto 0); -- ${fmt(input)}
    y : out std_logic_vector(${no-1} downto 0)  -- ${fmt(output)}
  );
end ${nsName};

architecture RTL of ${nsName} is
${lines.join('\n')}
begin
  x_s <= signed(x);
${scaleLines}
${outputLine}
  y <= std_logic_vector(y_s);
end RTL;
`;
    const fixedOverflow=overflow==='wrap'?'fixed_wrap':'fixed_saturate';
    const extra=needsAdder&&rounding==='nearest';
    const fxSignals=extra?`  signal x_ext, xr_f : sfixed(${xHigh+1} downto ${-mi}); -- (${ni+1},${mi})\n`:'';
    let fxConversion;
    if(extra)fxConversion=`  -- fixed_round ties to even; explicit half-LSB addition implements ties up.
  x_ext <= resize(x_f, x_ext, fixed_wrap, fixed_truncate);
  xr_f  <= resize(x_ext + to_sfixed(2.0**(${-mo-1}), x_ext), xr_f, fixed_wrap, fixed_truncate);
  y_f   <= resize(xr_f, y_f, ${fixedOverflow}, fixed_truncate);`;
    else if(rounding==='convergent'&&overflow==='saturate')fxConversion='  y_f <= resize(x_f, y_f); -- defaults: convergent + saturation';
    else fxConversion=`  y_f <= resize(x_f, y_f, ${fixedOverflow}, ${rounding==='convergent'?'fixed_round':'fixed_truncate'});`;
    const fx=`-- ${rounding} and ${overflow} with fixed_pkg (VHDL-2008)
-- x: ${fmt(input)} -> y: ${fmt(output)}
library ieee;
use ieee.std_logic_1164.all;
use ieee.fixed_float_types.all;
use ieee.fixed_pkg.all;

entity ${fxName} is
  port (
    x    : in  std_logic_vector(${ni-1} downto 0); -- ${fmt(input)}
    y    : out std_logic_vector(${no-1} downto 0); -- ${fmt(output)}, selected modes
    y_tw : out std_logic_vector(${no-1} downto 0)  -- ${fmt(output)}, truncate + wrap
  );
end ${fxName};

architecture RTL of ${fxName} is
  signal x_f : sfixed(${xHigh} downto ${-mi}); -- ${fmt(input)}
${fxSignals}  signal y_f, y_tw_f : sfixed(${outHigh} downto ${-mo}); -- ${fmt(output)}
begin
  x_f <= to_sfixed(x, x_f);
${fxConversion}
  y_tw_f <= resize(x_f, y_tw_f, fixed_wrap, fixed_truncate); -- low-cost option
  y      <= to_slv(y_f);
  y_tw   <= to_slv(y_tw_f);
end RTL;
`;
    const rw=Math.max(ni+Math.max(0,-drop)+2,no+2);
    const roundReference=drop>0?`    retained := shift_right(v, ${drop});
    guard_bit := v(${drop-1}) = '1';
${drop>1?`    for k in 0 to ${drop-2} loop
      if v(k) = '1' then sticky_bit := true; end if;
    end loop;\n`:''}    if guard_bit and (mode = 1 or (mode = 2 and (sticky_bit or retained(0) = '1'))) then
      retained := retained + 1;
    end if;`:drop<0?`    retained := shift_left(v, ${-drop});`:'    retained := v;';
    const tb=`library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use ieee.math_real.all;
use std.env.all;

entity tb_fp_round_sat is
end tb_fp_round_sat;

architecture test of tb_fp_round_sat is
  constant NI : positive := ${ni};
  constant NO : positive := ${no};
  constant RW : positive := ${rw};
  signal x : std_logic_vector(NI-1 downto 0) := (others => '0'); -- ${fmt(input)}
  signal y_ns, y_fx, y_tw : std_logic_vector(NO-1 downto 0); -- ${fmt(output)}

  function reference(sample : signed; mode : natural; saturate : boolean) return signed is
    variable v, retained : signed(RW-1 downto 0);
    variable lower_bound, upper_bound : signed(RW-1 downto 0);
    variable guard_bit, sticky_bit : boolean := false;
  begin
    v := resize(sample, RW);
${roundReference}
    lower_bound := shift_left(to_signed(-1, RW), NO-1);
    upper_bound := shift_left(to_signed(1, RW), NO-1) - 1;
    if saturate then
      if retained < lower_bound then retained := lower_bound; end if;
      if retained > upper_bound then retained := upper_bound; end if;
    else
      retained := resize(retained(NO-1 downto 0), RW);
    end if;
    return retained;
  end function;
begin
  dut_ns: entity work.${nsName}(RTL) port map (x => x, y => y_ns);
  dut_fx: entity work.${fxName}(RTL) port map (x => x, y => y_fx, y_tw => y_tw);

  stimulus: process
    variable seed1 : positive := 12345;
    variable seed2 : positive := 67890;
    variable r : real;
    variable sample : signed(NI-1 downto 0);
    variable checks, errors : natural := 0;
    procedure check_sample(constant value : signed) is
      variable expected, cheap : signed(RW-1 downto 0);
    begin
      x <= std_logic_vector(value);
      wait for 1 ns;
      expected := reference(value, ${modeIndex}, ${overflow==='saturate'?'true':'false'});
      cheap := reference(value, 0, false);
      checks := checks + 1;
      if resize(signed(y_ns), RW) /= expected or resize(signed(y_fx), RW) /= expected or resize(signed(y_tw), RW) /= cheap then
        errors := errors + 1;
        report "Mismatch for x=0x" & to_hstring(value) & "; ns=0x" & to_hstring(y_ns) &
          "; fx=0x" & to_hstring(y_fx) & "; expected=0x" & to_hstring(expected) severity warning;
      end if;
    end procedure;
  begin
${ni<=16?`    -- Exhaustive bit patterns, including negative two's-complement values.
    for sample_index in 0 to 2**NI-1 loop
      sample := signed(to_unsigned(sample_index, NI));
      check_sample(sample);
    end loop;`:`    -- Directed edge patterns, then reproducible random bit patterns.
    check_sample(to_signed(0, NI));
    check_sample(to_signed(-1, NI));
    check_sample(signed'("1${'0'.repeat(ni-1)}"));
    check_sample(signed'("0${'1'.repeat(ni-1)}"));
    for sample_index in 1 to 4096 loop
      for bit_index in 0 to NI-1 loop
        uniform(seed1, seed2, r);
        if r < 0.5 then sample(bit_index) := '0'; else sample(bit_index) := '1'; end if;
      end loop;
      check_sample(sample);
    end loop;`}
    report "Checks: " & integer'image(checks) & "; errors: " & integer'image(errors);
    assert errors = 0 report "Fixed-point verification failed" severity failure;
    stop;
    wait;
  end process;
end test;
`;
    return {nsName,fxName,ns,fx,testbench:tb};
  }
  const api={generate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FixedVHDL=api;
})(typeof window==='undefined'?globalThis:window);
