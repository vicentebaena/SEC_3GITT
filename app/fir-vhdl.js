(function(root){
  'use strict';
  function coefficientLines(integers,bits,indent='    ') {
    const lines=[];
    for(let i=0;i<integers.length;i+=3)
      lines.push(indent+integers.slice(i,i+3).map(x=>`to_signed(${x}, ${bits})`).join(', '));
    return lines.join(',\n');
  }
  function generate(m) {
    const c=m.config,n=c.n,bx=c.bx,bb=c.bb,aw=m.bound.width;
    const direct=c.structure==='direct',name=direct?'fir_direct':'fir_transposed';
    const declarations=direct?`  type delay_t is array (0 to ${n-2}) of signed(${bx-1} downto 0);
  signal x_r  : signed(${bx-1} downto 0);        -- input register
  signal xd   : delay_t;                       -- delay registers
  signal p_xd : delay_t;                       -- next delay registers
  signal y_r  : signed(${aw-1} downto 0);        -- output register
  signal p_y  : signed(${aw-1} downto 0);        -- next output`:`  type sum_t is array (0 to ${n-1}) of signed(${aw-1} downto 0);
  signal x_r : signed(${bx-1} downto 0);         -- input register
  signal s   : sum_t;                          -- partial sums (registers)
  signal p_s : sum_t;                          -- next partial sums`;
    const comb=direct?`  comb: process (x_r, xd)
    variable acc : signed(${aw-1} downto 0);
  begin
    p_xd(0) <= x_r;
    for k in 1 to ${n-2} loop
      p_xd(k) <= xd(k-1);
    end loop;
    acc := resize(x_r * b(0), ${aw});
    for k in 1 to ${n-1} loop
      acc := acc + resize(xd(k-1) * b(k), ${aw});
    end loop;
    p_y <= acc;
  end process;`:`  comb: process (x_r, s)
  begin
    p_s(${n-1}) <= resize(x_r * b(${n-1}), ${aw});  -- last cell: product only
    for k in 0 to ${n-2} loop
      p_s(k) <= resize(x_r * b(k), ${aw}) + s(k+1); -- product + delayed partial sum
    end loop;
  end process;`;
    const reset=direct?`        x_r <= (others => '0');
        xd  <= (others => (others => '0'));
        y_r <= (others => '0');`:`        x_r <= (others => '0');
        s   <= (others => (others => '0'));`;
    const advance=direct?`        x_r <= signed(x);
        xd  <= p_xd;
        y_r <= p_y;`:`        x_r <= signed(x);
        s   <= p_s;`;
    const source=`library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity ${name} is
  port (
    clk   : in  std_logic;
    reset : in  std_logic;
    x     : in  std_logic_vector(${bx-1} downto 0);  -- input, (${bx},0)
    y     : out std_logic_vector(${aw-1} downto 0)   -- output, full precision
  );
end ${name};

architecture rtl of ${name} is
  type coef_t is array (0 to ${n-1}) of signed(${bb-1} downto 0);
  constant b : coef_t := (
${coefficientLines(m.integers,bb)}
  );
${declarations}
begin
${comb}

  sinc: process (clk)
  begin
    if rising_edge(clk) then
      if reset = '1' then                      -- synchronous reset
${reset}
      else
${advance}
      end if;
    end if;
  end process;

  y <= std_logic_vector(${direct?'y_r':'s(0)'});
end rtl;
`;
    const refBits=Math.max(m.naive+2,aw+2);
    const testbench=`library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use ieee.math_real.all;
use std.env.all;

entity tb_${name} is
end tb_${name};

architecture test of tb_${name} is
  constant N        : positive := ${n};
  constant BX       : positive := ${bx};
  constant BB       : positive := ${bb};
  constant AW       : positive := ${aw};
  constant REF_BITS : positive := ${refBits};
  constant X_MIN    : integer := -2**(BX-1);
  constant X_MAX    : integer := 2**(BX-1)-1;
  type coef_t is array (0 to N-1) of signed(BB-1 downto 0);
  constant b : coef_t := (
${coefficientLines(m.integers,bb)}
  );
  signal clk   : std_logic := '0';
  signal reset : std_logic := '1';
  signal x     : std_logic_vector(BX-1 downto 0) := (others => '0');
  signal y     : std_logic_vector(AW-1 downto 0);
begin
  clk <= not clk after 5 ns;
  dut: entity work.${name}(rtl)
    port map (clk => clk, reset => reset, x => x, y => y);

  stimulus: process
    type history_t is array (0 to N-1) of signed(BX-1 downto 0);
    variable history : history_t := (others => (others => '0'));
    variable pending : signed(REF_BITS-1 downto 0) := (others => '0');
    variable seed1   : positive := 12345;
    variable seed2   : positive := 67890;
    variable r       : real;
    variable value   : integer;
    variable checks  : natural := 0;
    variable errors  : natural := 0;

    procedure step(constant sample_value : in integer) is
      variable reference : signed(REF_BITS-1 downto 0);
    begin
      wait until falling_edge(clk);
      x <= std_logic_vector(to_signed(sample_value, BX));
      wait until rising_edge(clk);
      wait for 1 ns;                            -- allow register updates
      checks := checks + 1;
      -- Two register stages: x_r, then output/partial sums.
      -- The output matches the convolution accepted at the previous rising edge.
      if resize(signed(y), REF_BITS) /= pending then
        errors := errors + 1;
        report "Mismatch at check " & integer'image(checks) &
          ": got 0x" & to_hstring(y) & ", expected 0x" & to_hstring(pending)
          severity warning;
      end if;
      for k in N-1 downto 1 loop
        history(k) := history(k-1);
      end loop;
      history(0) := to_signed(sample_value, BX);
      reference := (others => '0');
      for k in 0 to N-1 loop
        reference := reference + resize(history(k) * b(k), REF_BITS);
      end loop;
      pending := reference;
    end procedure;
  begin
    wait until rising_edge(clk);
    wait until rising_edge(clk);
    wait for 1 ns;
    assert signed(y) = to_signed(0, AW) report "Reset failed" severity failure;
    reset <= '0';
    step(X_MAX);                                -- impulse response
    for cycle in 0 to N+2 loop
      step(0);
    end loop;
    for cycle in 1 to 512 loop
      uniform(seed1, seed2, r);
      value := integer(floor(r * real(2**BX))) + X_MIN;
      step(value);
    end loop;
    -- Maximum positive output using representable signed-input extremes.
    for k in N-1 downto 0 loop
      if b(k) >= to_signed(0, BB) then step(X_MAX); else step(X_MIN); end if;
    end loop;
    step(0);
    -- Maximum negative output using the opposite extremes.
    for k in N-1 downto 0 loop
      if b(k) >= to_signed(0, BB) then step(X_MIN); else step(X_MAX); end if;
    end loop;
    for cycle in 0 to N+2 loop
      step(0);
    end loop;
    report "Checks: " & integer'image(checks) & "; errors: " & integer'image(errors);
    assert errors = 0 report "FIR verification failed" severity failure;
    stop;
    wait;
  end process;
end test;
`;
    return {name,source,testbench};
  }
  const api={generate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FIRVHDL=api;
})(typeof window==='undefined'?globalThis:window);
