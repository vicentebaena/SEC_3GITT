(function(root){
  'use strict';
  const model=typeof module!=='undefined'?require('./teaching-models.js'):root.TeachingModels;
  const libraries=`library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
`;
  const tbLibraries=libraries+`use ieee.math_real.all;
`;
  function lines(values,format=x=>x){const result=[];for(let i=0;i<values.length;i+=6)result.push('    '+values.slice(i,i+6).map(format).join(', '));return result.join(',\n');}
  function alignComments(source){
    return source.split('\n').map(line=>{
      const match=line.match(/^(\s*\S.*?)\s+-- (.*)$/);
      return match ? match[1].padEnd(Math.max(64, match[1].length+2), ' ') + '-- ' + match[2] : line;
    }).join('\n');
  }
  function dds(s){
    const {accBits:N,addressBits:P,droppedBits:D,romWordBits:M}=s;
    const source=`-- DDS cosine: VHDL-93 compatible, two-process RTL.
-- y uses the OLD accumulator value; the phase-to-output latency is one clock.
${libraries}
entity dds is
  port (
    clk    : in  std_logic;                         -- 1 bit, clock
    reset  : in  std_logic;                         -- 1 bit, synchronous active high
    dtheta : in  std_logic_vector(${N-1} downto 0);   -- ${N} bits, unsigned phase increment
    y      : out std_logic_vector(${M-1} downto 0)    -- (${M},${M-1}), cosine output
  );
end dds;

architecture rtl of dds is
  type lut_t is array (0 to ${2**P-1}) of signed(${M-1} downto 0);
  constant COS_LUT : lut_t := (
${lines(s.rom,x=>`to_signed(${x}, ${M})`)}
  );
  signal acc, p_acc : unsigned(${N-1} downto 0);    -- ${N} bits, one turn = 2**${N}
  signal y_r, p_y   : signed(${M-1} downto 0);      -- (${M},${M-1}), output register and next value
begin
  comb: process (acc, dtheta)
  begin
    p_acc <= acc + unsigned(dtheta);
    p_y   <= COS_LUT(to_integer(acc(${N-1} downto ${D})));
  end process;

  sinc: process (clk)
  begin
    if rising_edge(clk) then
      if reset = '1' then                           -- synchronous reset
        acc <= (others => '0');
        y_r <= (others => '0');
      else
        acc <= p_acc;
        y_r <= p_y;
      end if;
    end if;
  end process;

  y <= std_logic_vector(y_r);
end rtl;
`;
    const tb=`-- VHDL-93 compatible testbench. Compile dds.vhd first; run until completion.
${tbLibraries}
entity tb_dds is
end tb_dds;

architecture test of tb_dds is
  constant N : positive := ${N};                     -- phase width
  constant P : positive := ${P};                     -- ROM address width
  constant M : positive := ${M};                     -- output width
  signal finished : boolean := false;               -- stop clock after verification
  signal clk    : std_logic := '0';                  -- 1 bit
  signal reset  : std_logic := '1';                  -- 1 bit, synchronous active high
  signal dtheta : std_logic_vector(N-1 downto 0) := "${s.phaseIncrement.toString(2).padStart(N,'0')}"; -- N bits
  signal y      : std_logic_vector(M-1 downto 0);     -- (M,M-1)
begin
  clk <= not clk after 5 ns when not finished else '0';
  dut: entity work.dds port map (clk => clk, reset => reset, dtheta => dtheta, y => y);

  stimulus: process
    variable ref_acc : unsigned(N-1 downto 0) := (others => '0'); -- N bits, modulo phase
    variable wide_sum : unsigned(N downto 0);       -- N+1 bits, includes carry
    variable expected : signed(M-1 downto 0);       -- (M,M-1)
    variable addr : natural;                       -- P-bit table index
    variable checks, errors, wraps : natural := 0;  -- counters
  begin
    wait until rising_edge(clk);
    wait until rising_edge(clk);
    wait for 1 ns;
    assert signed(y) = 0 report "Reset did not clear y" severity failure;
    reset <= '0';
    for sample_idx in 0 to 19999 loop
      -- Calculate from OLD ref_acc, before incrementing it (one-cycle lag).
      addr := to_integer(ref_acc(N-1 downto N-P));
      expected := to_signed(integer(round(real(2**(M-1)-1) * cos(2.0*MATH_PI*real(addr)/real(2**P)))), M);
      wide_sum := resize(ref_acc, N+1) + resize(unsigned(dtheta), N+1);
      if wide_sum(N) = '1' then wraps := wraps + 1; end if;
      ref_acc := resize(wide_sum, N);
      wait until rising_edge(clk);
      wait for 1 ns;
      checks := checks + 1;
      if signed(y) /= expected then
        errors := errors + 1;
        report "DDS mismatch at sample " & integer'image(sample_idx) severity error;
      end if;
    end loop;
    report "DDS checks=" & integer'image(checks) & " errors=" & integer'image(errors) & " wraps=" & integer'image(wraps);
    assert errors = 0 report "DDS verification failed" severity failure;
    finished <= true;                          -- no further clock events
    wait;
  end process;
end test;
`;
    return {source:alignComments(source),tb:alignComments(tb),filename:'dds.vhd',tbFilename:'tb_dds.vhd'};
  }
  function cordic(s){
    const {wordLength:W,fractionalBits:F,lutWidth:L,iterations:N}=s;
    const pipeline=s.architecture==='pipeline',rotation=s.mode==='rotation';
    const A=L-2,I=W+4,C=Math.ceil(Math.log2(N+1));
    const lut=model.atanTable(L,N);
    const outputs=rotation?`    x_out : out std_logic_vector(${W+1} downto 0); -- (${W+2},${F}), growth MSBs retained
    y_out : out std_logic_vector(${W+1} downto 0); -- (${W+2},${F}), growth MSBs retained
    z_out : out std_logic_vector(${A-1} downto 0)  -- ${A} bits, LSB = pi/2**${L-3}`:`    mag   : out std_logic_vector(${W+1} downto 0); -- (${W+2},${F}), includes CORDIC gain K
    ang   : out std_logic_vector(${A-1} downto 0)  -- ${A} bits, LSB = pi/2**${L-3}`;
    const portInputs=`    clk   : in std_logic;                        -- 1 bit, clock
    reset : in std_logic;                        -- 1 bit, synchronous active high
${pipeline?'':`    start : in std_logic;                        -- 1 bit, ignored while busy
    busy  : out std_logic;                       -- 1 bit, operation in progress
    valid : out std_logic;                       -- 1 bit, one-cycle result strobe
`}    x_in  : in std_logic_vector(${W-1} downto 0);  -- (${W},${F})
    y_in  : in std_logic_vector(${W-1} downto 0);  -- (${W},${F})
${rotation?`    z_in  : in std_logic_vector(${A-1} downto 0);  -- ${A} bits, LSB = pi/2**${L-3}\n`:''}`;
    const load=`vx := shift_left(resize(signed(x_in), ${I}), 2);
    vy := shift_left(resize(signed(y_in), ${I}), 2);
    vz := ${rotation?`shift_left(resize(signed(z_in), ${L}), 2)`:`(others => '0')`};
${rotation?`    -- Pre-rotate by +/-90 degrees to cover the full input-angle range.
    if vz > to_signed(${2**(L-2)}, ${L}) then
      temp := vx; vx := -vy; vy := temp;
      vz := vz - to_signed(${2**(L-2)}, ${L});
    elsif vz < to_signed(${-(2**(L-2))}, ${L}) then
      temp := vx; vx := vy; vy := -temp;
      vz := vz + to_signed(${2**(L-2)}, ${L});
    end if;`:`    -- Pre-rotate when x < 0; covers all four input quadrants.
    if vx < 0 then
      temp := vx;
      if vy >= 0 then
        vx := vy; vy := -temp; vz := to_signed(${2**(L-2)}, ${L});
      else
        vx := -vy; vy := temp; vz := to_signed(${-(2**(L-2))}, ${L});
      end if;
    end if;`}`;
    const common=`  constant N : positive := ${N};                    -- iteration count
  subtype xy_word_t is signed(${I-1} downto 0);      -- (${I},${F+2}), 2 MSB + 2 LSB guards
  subtype z_word_t is signed(${L-1} downto 0);       -- ${L} bits, LSB = pi/2**${L-1}
  type lut_t is array (0 to N-1) of integer;
  constant ATAN_LUT : lut_t := (
${lines(lut)}
  );
`;
    function iteration(x,y,z,destX,destY,destZ,idx,indent){return `${indent}if ${rotation?z+' >= 0':y+' < 0'} then             -- d = +1
${indent}  ${destX} <= ${x} - shift_right(${y}, ${idx});
${indent}  ${destY} <= ${y} + shift_right(${x}, ${idx});
${indent}  ${destZ} <= ${z} - to_signed(ATAN_LUT(${idx}), ${L});
${indent}else                                    -- d = -1
${indent}  ${destX} <= ${x} + shift_right(${y}, ${idx});
${indent}  ${destY} <= ${y} - shift_right(${x}, ${idx});
${indent}  ${destZ} <= ${z} + to_signed(ATAN_LUT(${idx}), ${L});
${indent}end if;`;}
    const outAssign=(x,y,z)=>rotation?`  x_out <= std_logic_vector(${x}(${I-1} downto 2));
  y_out <= std_logic_vector(${y}(${I-1} downto 2));
  z_out <= std_logic_vector(${z}(${L-1} downto 2));`:`  mag <= std_logic_vector(${x}(${I-1} downto 2));
  ang <= std_logic_vector(${z}(${L-1} downto 2));`;
    const source=`-- VHDL-93 compatible, ${rotation?'rotation':'vectoring'}, ${pipeline?'unrolled pipeline':'iterative cell'}.
-- x/y outputs retain two growth MSBs; only the two guard LSBs are dropped.
-- L = internal angle/table width; external angle width = L-2 (two guard LSBs).
-- Core is unscaled: output includes gain K. The rotation plot pre-scales inputs by 1/K.
-- Latency: ${N+1} clocks from input load to result.${pipeline?'':' Start is ignored while busy.'}
${libraries}
entity cordic is
  port (
${portInputs}${outputs}
  );
end cordic;

architecture rtl of cordic is
${common}${pipeline?`  type xy_t is array (0 to N) of xy_word_t;
  type z_t is array (0 to N) of z_word_t;
  signal x, y, p_x, p_y : xy_t;                    -- (N+1) x (${I},${F+2})
  signal z, p_z : z_t;                            -- (N+1) x ${L} angle bits
begin
  comb: process (x, y, z, x_in, y_in${rotation?', z_in':''})
    variable vx, vy, temp : xy_word_t;            -- (${I},${F+2}), input pre-rotation
    variable vz : z_word_t;                       -- ${L} angle bits
  begin
    ${load}
    p_x(0) <= vx;
    p_y(0) <= vy;
    p_z(0) <= vz;
    for stage_idx in 0 to N-1 loop
${iteration('x(stage_idx)','y(stage_idx)','z(stage_idx)','p_x(stage_idx+1)','p_y(stage_idx+1)','p_z(stage_idx+1)','stage_idx','      ')}
    end loop;
  end process;

  sinc: process (clk)
  begin
    if rising_edge(clk) then
      if reset = '1' then                         -- synchronous reset
        x <= (others => (others => '0'));
        y <= (others => (others => '0'));
        z <= (others => (others => '0'));
      else
        x <= p_x;
        y <= p_y;
        z <= p_z;
      end if;
    end if;
  end process;

${outAssign('x(N)','y(N)','z(N)')}`:`  signal x_r, y_r, p_x, p_y : xy_word_t;          -- (${I},${F+2}), cell registers/next values
  signal z_r, p_z : z_word_t;                     -- ${L} angle bits
  signal i_r, p_i : unsigned(${C-1} downto 0);      -- ${C} bits, iteration counter 0..N
  signal busy_r, p_busy : std_logic;              -- 1 bit, busy state/next value
  signal valid_r, p_valid : std_logic;            -- 1 bit, result strobe/next value
begin
  comb: process (x_r, y_r, z_r, i_r, busy_r, valid_r, start, x_in, y_in${rotation?', z_in':''})
    variable vx, vy, temp : xy_word_t;            -- (${I},${F+2}), input pre-rotation
    variable vz : z_word_t;                       -- ${L} angle bits
    variable stage_idx : natural range 0 to N;    -- iteration index
  begin
    p_x <= x_r; p_y <= y_r; p_z <= z_r;
    p_i <= i_r; p_busy <= busy_r; p_valid <= '0';
    ${load}
    if busy_r = '0' then
      if start = '1' then
        p_x <= vx; p_y <= vy; p_z <= vz;
        p_i <= (others => '0'); p_busy <= '1';
      end if;
    else
      stage_idx := to_integer(i_r);
${iteration('x_r','y_r','z_r','p_x','p_y','p_z','stage_idx','      ')}
      p_i <= i_r + 1;
      if i_r = to_unsigned(N-1, ${C}) then
        p_busy <= '0'; p_valid <= '1';
      end if;
    end if;
  end process;

  sinc: process (clk)
  begin
    if rising_edge(clk) then
      if reset = '1' then                         -- synchronous reset
        x_r <= (others => '0');
        y_r <= (others => '0');
        z_r <= (others => '0');
        i_r <= (others => '0');
        busy_r <= '0'; valid_r <= '0';
      else
        x_r <= p_x; y_r <= p_y; z_r <= p_z;
        i_r <= p_i; busy_r <= p_busy; valid_r <= p_valid;
      end if;
    end if;
  end process;

  busy <= busy_r;
  valid <= valid_r;
${outAssign('x_r','y_r','z_r')}`}
end rtl;
`;
    const outDeclarations=rotation?`  signal x_out, y_out : std_logic_vector(${W+1} downto 0); -- (${W+2},${F})
  signal z_out : std_logic_vector(${A-1} downto 0); -- ${A} angle bits`:`  signal mag : std_logic_vector(${W+1} downto 0); -- (${W+2},${F})
  signal ang : std_logic_vector(${A-1} downto 0); -- ${A} angle bits`;
    const tb=`-- VHDL-93 compatible testbench. Compile cordic.vhd first; run until completion.
-- Bit-true signed reference, fixed vectors, all quadrants and seeded random cases.
${tbLibraries}
entity tb_cordic is
end tb_cordic;

architecture test of tb_cordic is
${common}  constant F : natural := ${F};                   -- input/output fractional bits
  constant K : real := ${1/s.k};                 -- uncompensated CORDIC growth
  constant RADIUS : real := ${Math.min(.75,(2**(W-1)-1)/2**F*.7)}; -- safe fixed/random input magnitude
  signal finished : boolean := false;            -- stop clock after verification
  signal clk : std_logic := '0';                 -- 1 bit
  signal reset : std_logic := '1';               -- 1 bit, synchronous active high
  signal x_in, y_in : std_logic_vector(${W-1} downto 0) := (others => '0'); -- (${W},${F})
${rotation?`  signal z_in : std_logic_vector(${A-1} downto 0) := (others => '0'); -- ${A} angle bits\n`:''}${pipeline?'':`  signal start : std_logic := '0';               -- 1 bit, launch
  signal busy, valid : std_logic;                -- 1 bit each
`}${outDeclarations}

  function clamp_input(value : real) return signed is
    variable raw : integer;                     -- quantized (${W},${F}) input
  begin
    raw := integer(round(value * real(2**F)));
    if raw < ${-(2**(W-1))} then raw := ${-(2**(W-1))}; end if;
    if raw > ${2**(W-1)-1} then raw := ${2**(W-1)-1}; end if;
    return to_signed(raw, ${W});
  end function;

  function clamp_angle(value : real) return signed is
    variable raw : integer;                     -- ${A} angle bits
  begin
    raw := integer(round(value*real(2**${L-3})/MATH_PI));
    if raw < ${-(2**(A-1))} then raw := ${-(2**(A-1))}; end if;
    if raw > ${2**(A-1)-1} then raw := ${2**(A-1)-1}; end if;
    return to_signed(raw, ${A});
  end function;

  function angle_difference(a, b : real) return real is
    variable result : real := a-b;              -- radians, wrapped to [-pi,pi]
  begin
    while result > MATH_PI loop result := result-2.0*MATH_PI; end loop;
    while result < -MATH_PI loop result := result+2.0*MATH_PI; end loop;
    return abs(result);
  end function;

  procedure reference(constant ix, iy : in signed; constant iz : in signed;
                      variable rx, ry : out xy_word_t; variable rz : out z_word_t) is
    variable vx, vy, temp : xy_word_t;            -- (${I},${F+2}), guarded data
    variable vz : z_word_t;                      -- ${L} angle bits
    variable wide_x, wide_y : signed(${I} downto 0); -- ${I+1} bits, carry kept before resize
  begin
    vx := shift_left(resize(ix, ${I}), 2);
    vy := shift_left(resize(iy, ${I}), 2);
    vz := ${rotation?`shift_left(resize(iz, ${L}), 2)`:`(others => '0')`};
${load.slice(load.indexOf('    --'))}
    for stage_idx in 0 to N-1 loop
      if ${rotation?'vz >= 0':'vy < 0'} then
        wide_x := resize(vx, ${I+1}) - resize(shift_right(vy, stage_idx), ${I+1});
        wide_y := resize(vy, ${I+1}) + resize(shift_right(vx, stage_idx), ${I+1});
        vz := vz - to_signed(ATAN_LUT(stage_idx), ${L});
      else
        wide_x := resize(vx, ${I+1}) + resize(shift_right(vy, stage_idx), ${I+1});
        wide_y := resize(vy, ${I+1}) - resize(shift_right(vx, stage_idx), ${I+1});
        vz := vz + to_signed(ATAN_LUT(stage_idx), ${L});
      end if;
      vx := resize(wide_x, ${I}); vy := resize(wide_y, ${I});
    end loop;
    rx := vx; ry := vy; rz := vz;
  end procedure;
begin
  clk <= not clk after 5 ns when not finished else '0';
  dut: entity work.cordic port map (
    clk => clk, reset => reset, x_in => x_in, y_in => y_in${rotation?', z_in => z_in':''},
${pipeline?'':`    start => start, busy => busy, valid => valid,\n`}${rotation?'    x_out => x_out, y_out => y_out, z_out => z_out':'    mag => mag, ang => ang'});

  stimulus: process
    variable ix, iy : signed(${W-1} downto 0);     -- (${W},${F}), applied input
    variable iz : signed(${A-1} downto 0);         -- ${A} angle bits
    variable rx, ry : xy_word_t;                 -- (${I},${F+2}), bit-true result
    variable rz : z_word_t;                      -- ${L} angle bits
    variable checks, errors : natural := 0;      -- counters
    variable seed1 : positive := 73;             -- deterministic uniform seed
    variable seed2 : positive := 129;            -- deterministic uniform seed
    variable u, theta, x_real, y_real : real;     -- random case and input values
    variable out_x, out_y, out_angle : real;     -- output values in physical units
    variable ideal_x, ideal_y, ideal_angle : real; -- ideal reference
    variable mag_error, cart_error, ang_error : real := 0.0; -- current errors
    variable max_mag, max_cart, max_angle : real := 0.0;     -- maximum errors
  begin
    wait until rising_edge(clk);
    wait until rising_edge(clk);
    wait for 1 ns;
    assert ${rotation?'signed(x_out) = 0 and signed(y_out) = 0 and signed(z_out) = 0':'signed(mag) = 0 and signed(ang) = 0'} report "CORDIC reset failed" severity failure;
    reset <= '0';
    for case_idx in 0 to 205 loop
      case case_idx is
        when 0 => theta := 0.0;
        when 1 => theta := MATH_PI/4.0;
        when 2 => theta := -MATH_PI/4.0;
        when 3 => theta := 89.0*MATH_PI/180.0;
        when 4 => theta := -89.0*MATH_PI/180.0;
        when others => uniform(seed1, seed2, u); theta := (2.0*u-1.0)*MATH_PI;
      end case;
${rotation?`      ix := clamp_input(RADIUS); iy := clamp_input(0.0);
      iz := clamp_angle(theta);`:`      ix := clamp_input(RADIUS*cos(theta)); iy := clamp_input(RADIUS*sin(theta));
      iz := (others => '0');`}
      if case_idx = 5 then                       -- current lab input, already quantized
        ix := to_signed(${s.inputX}, ${W}); iy := to_signed(${s.inputY}, ${W});
        iz := to_signed(${s.inputZ}, ${A});
      end if;
      reference(ix, iy, iz, rx, ry, rz);
      wait until falling_edge(clk);
      x_in <= std_logic_vector(ix); y_in <= std_logic_vector(iy);
${rotation?`      z_in <= std_logic_vector(iz);\n`:''}${pipeline?`      for cycle_idx in 0 to N loop wait until rising_edge(clk); end loop;
      wait for 1 ns;`:`      start <= '1';
      wait until rising_edge(clk); wait for 1 ns;
      assert busy = '1' and valid = '0' report "Start handshake failed" severity failure;
      start <= '0';
      -- A fresh start while busy must be ignored.
      for cycle_idx in 1 to N loop
        if cycle_idx = 2 then start <= '1'; else start <= '0'; end if;
        wait until rising_edge(clk); wait for 1 ns;
        if cycle_idx < N then
          assert busy = '1' and valid = '0' report "Early valid" severity failure;
        end if;
      end loop;
      start <= '0';
      assert valid = '1' and busy = '0' report "Missing valid" severity failure;`}
      checks := checks + 1;
      if ${rotation?`signed(x_out) /= rx(${I-1} downto 2) or signed(y_out) /= ry(${I-1} downto 2) or signed(z_out) /= rz(${L-1} downto 2)`:`signed(mag) /= rx(${I-1} downto 2) or signed(ang) /= rz(${L-1} downto 2)`} then
        errors := errors + 1;
        report "Bit-true mismatch at case " & integer'image(case_idx) severity error;
      end if;
      x_real := real(to_integer(ix))/real(2**F);
      y_real := real(to_integer(iy))/real(2**F);
${rotation?`      theta := real(to_integer(iz))*MATH_PI/real(2**${L-3});
      out_x := real(to_integer(signed(x_out)))/real(2**F);
      out_y := real(to_integer(signed(y_out)))/real(2**F);
      ideal_x := K*(x_real*cos(theta)-y_real*sin(theta));
      ideal_y := K*(x_real*sin(theta)+y_real*cos(theta));
      cart_error := sqrt((out_x-ideal_x)**2+(out_y-ideal_y)**2);
      mag_error := abs(sqrt(out_x**2+out_y**2)-K*sqrt(x_real**2+y_real**2));
      if x_real /= 0.0 or y_real /= 0.0 then
        ang_error := angle_difference(arctan(out_y,out_x), arctan(y_real,x_real)+theta);
      else ang_error := 0.0; end if;`:`      out_x := real(to_integer(signed(mag)))/real(2**F);
      out_angle := real(to_integer(signed(ang)))*MATH_PI/real(2**${L-3});
      mag_error := abs(out_x-K*sqrt(x_real**2+y_real**2));
      cart_error := mag_error;
      if x_real /= 0.0 or y_real /= 0.0 then
        ideal_angle := arctan(y_real,x_real);
        ang_error := angle_difference(out_angle, ideal_angle);
      else ang_error := 0.0; end if;`}
      if ang_error > max_angle then max_angle := ang_error; end if;
      if mag_error > max_mag then max_mag := mag_error; end if;
      if cart_error > max_cart then max_cart := cart_error; end if;
${pipeline?'':`      wait until rising_edge(clk); wait for 1 ns;
      assert valid = '0' report "valid must last one cycle" severity failure;\n`}    end loop;
    report "CORDIC checks=" & integer'image(checks) & " errors=" & integer'image(errors);
    report "Max angle error (rad)=" & real'image(max_angle) &
           "; iteration bound=" & real'image(arctan(2.0**(-(N-1)))) &
           "; output angle LSB=" & real'image(MATH_PI/real(2**${L-3}));
    report "Max magnitude error=" & real'image(max_mag) & "; max Cartesian error=" & real'image(max_cart);
    -- The iteration bound excludes input, LUT, shift and output quantization.
    assert errors = 0 report "CORDIC verification failed" severity failure;
    finished <= true;                          -- no further clock events
    wait;
  end process;
end test;
`;
    return {source:alignComments(source),tb:alignComments(tb),filename:'cordic.vhd',tbFilename:'tb_cordic.vhd'};
  }
  const api={dds,cordic};if(typeof module!=='undefined')module.exports=api;else root.TeachingVHDL=api;
})(typeof window==='undefined'?globalThis:window);
