(function(root){
  'use strict';
  function integerLines(values,indent='    '){
    const lines=[];for(let k=0;k<values.length;k+=8)lines.push(indent+values.slice(k,k+8).join(', '));return lines.join(',\n');
  }
  const packageSource=`-- VHDL-93 compatible. Compile this package before the FIR and testbench.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

package fir_types is
  type coefficient_array_t is array (natural range <>) of integer;
  function ceil_log2(value : natural) return natural;
  function accumulator_width(coefficients : coefficient_array_t; input_bits : positive) return positive;
  function coefficient_fits(value : integer; bits : positive) return boolean;
end fir_types;

package body fir_types is
  function ceil_log2(value : natural) return natural is
    variable remaining : natural := value;
    variable bits : natural := 0;
  begin
    if remaining > 0 then remaining := remaining - 1; end if;
    while remaining > 0 loop
      bits := bits + 1;
      remaining := remaining / 2;
    end loop;
    return bits;
  end function;

  function integer_width return positive is
    variable remaining : natural := integer'high;
    variable bits : positive := 1;
  begin
    while remaining > 0 loop
      bits := bits + 1;
      remaining := remaining / 2;
    end loop;
    return bits;
  end function;

  function coefficient_fits(value : integer; bits : positive) return boolean is
    variable remaining : natural;
  begin
    if value < 0 then remaining := -(value + 1); else remaining := value; end if;
    for k in 1 to bits-1 loop
      remaining := remaining / 2;
    end loop;
    return remaining = 0;
  end function;

  function accumulator_width(coefficients : coefficient_array_t; input_bits : positive) return positive is
    constant SUM_BITS : positive := integer_width + ceil_log2(coefficients'length) + 1;
    variable total : unsigned(SUM_BITS-1 downto 0) := (others => '0');
    variable item : signed(SUM_BITS-1 downto 0);
    variable width : positive := input_bits;
    variable nonpositive : boolean := true;
    variable endpoint_bit : boolean;
  begin
    assert coefficients'length >= 2 report "FIR requires at least two coefficients" severity failure;
    for k in coefficients'range loop
      item := to_signed(coefficients(k), SUM_BITS);
      if item < 0 then total := total + unsigned(-item); else total := total + unsigned(item); end if;
      if coefficients(k) > 0 then nonpositive := false; end if;
    end loop;
    if total = 0 then return 1; end if;
    -- Wide constant arithmetic avoids overflowing the host integer type.
    endpoint_bit := nonpositive and ((total and (total - 1)) = 0);
    total := total - 1;
    while total /= 0 loop
      width := width + 1;
      total := shift_right(total, 1);
    end loop;
    -- All-nonpositive taps can attain the positive power-of-two endpoint.
    if endpoint_bit then width := width + 1; end if;
    return width;
  end function;
end fir_types;
`;
  function coefficientBank(){return `  type coef_t is array (0 to N-1) of signed(BB-1 downto 0);
  function signed_coefficients return coef_t is
    variable result : coef_t;
    variable source_index : natural;
  begin
    for k in 0 to N-1 loop
      if COEFS'ascending then source_index := COEFS'left + k;
      else source_index := COEFS'left - k;
      end if;
      assert coefficient_fits(COEFS(source_index), BB)
        report "Coefficient does not fit BB bits" severity failure;
      result(k) := to_signed(COEFS(source_index), BB);
    end loop;
    return result;
  end function;
  constant b : coef_t := signed_coefficients;`;
  }
  function generate(m){
    const c=m.config,n=c.n,bx=c.bx,bb=c.bb,direct=c.structure==='direct',name=direct?'fir_direct':'fir_transposed';
    const declarations=direct?`  type delay_t is array (0 to N-2) of signed(BX-1 downto 0);
  signal x_r  : signed(BX-1 downto 0); -- input register
  signal xd   : delay_t;              -- delay registers
  signal p_xd : delay_t;              -- next delay registers
  signal y_r  : signed(AW-1 downto 0); -- output register
  signal p_y  : signed(AW-1 downto 0); -- next output`:`  type sum_t is array (0 to N-1) of signed(AW-1 downto 0);
  signal x_r : signed(BX-1 downto 0);  -- input register
  signal s   : sum_t;                 -- partial sums (registers)
  signal p_s : sum_t;                 -- next partial sums`;
    const comb=direct?`  comb: process (x_r, xd)
    variable acc : signed(AW-1 downto 0);
  begin
    p_xd(0) <= x_r;
    for k in 1 to N-2 loop
      p_xd(k) <= xd(k-1);
    end loop;
    acc := resize(x_r * b(0), AW);
    for k in 1 to N-1 loop
      acc := acc + resize(xd(k-1) * b(k), AW);
    end loop;
    p_y <= acc;
  end process;`:`  comb: process (x_r, s)
  begin
    p_s(N-1) <= resize(x_r * b(N-1), AW);     -- last cell: product only
    for k in 0 to N-2 loop
      p_s(k) <= resize(x_r * b(k), AW) + s(k+1); -- product + delayed sum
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
    const source=`-- VHDL-93 compatible. Compile fir_types.vhd first.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use work.fir_types.all;

entity ${name} is
  generic (
    BX    : positive := ${bx};
    BB    : positive := ${bb};
    COEFS : coefficient_array_t := (
${integerLines(m.integers,'      ')}
    )
  );
  port (
    clk   : in  std_logic;
    reset : in  std_logic;
    x     : in  std_logic_vector(BX-1 downto 0); -- input, (BX,0)
    y     : out std_logic_vector(accumulator_width(COEFS, BX)-1 downto 0) -- full precision
  );
end ${name};

architecture rtl of ${name} is
  constant N  : positive := COEFS'length;
  constant AW : positive := accumulator_width(COEFS, BX);
${coefficientBank()}
${declarations}
begin
${comb}

  sinc: process (clk)
  begin
    if rising_edge(clk) then
      if reset = '1' then                        -- synchronous reset
${reset}
      else
${advance}
      end if;
    end if;
  end process;

  y <= std_logic_vector(${direct?'y_r':'s(0)'});
end rtl;
`;
    const testbench=`-- VHDL-93 compatible. Compile fir_types.vhd and ${name}.vhd first.
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use ieee.math_real.all;
use work.fir_types.all;

entity tb_${name} is
end tb_${name};

architecture test of tb_${name} is
  constant BX : positive := ${bx};
  constant BB : positive := ${bb};
  constant COEFS : coefficient_array_t := (
${integerLines(m.integers)}
  );
  constant N        : positive := COEFS'length;
  constant AW       : positive := accumulator_width(COEFS, BX);
  constant REF_BITS : positive := BX + BB + ceil_log2(N) + 2;
  constant X_MIN    : integer := -2**(BX-1);
  constant X_MAX    : integer := 2**(BX-1)-1;
${coefficientBank()}
  signal clk      : std_logic := '0';
  signal reset    : std_logic := '1';
  signal finished : boolean := false;           -- stop the clock at the end
  signal x : std_logic_vector(BX-1 downto 0) := (others => '0');
  signal y : std_logic_vector(AW-1 downto 0);

  function binary_string(value : std_logic_vector) return string is
    variable result : string(1 to value'length);
    variable position : positive := 1;
  begin
    for k in value'range loop
      case value(k) is
        when '0' => result(position) := '0';
        when '1' => result(position) := '1';
        when others => result(position) := 'X';
      end case;
      position := position + 1;
    end loop;
    return result;
  end function;
begin
  clk <= not clk after 5 ns when not finished else '0';
  dut: entity work.${name}(rtl)
    generic map (BX => BX, BB => BB, COEFS => COEFS)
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
      if resize(signed(y), REF_BITS) /= pending then
        errors := errors + 1;
        report "Mismatch at check " & integer'image(checks) &
          ": got " & binary_string(y) & ", expected " & binary_string(std_logic_vector(pending))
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
    for cycle in 0 to N+2 loop step(0); end loop;
    for cycle in 1 to 512 loop
      uniform(seed1, seed2, r);
      value := integer(floor(r * real(2**BX))) + X_MIN;
      step(value);
    end loop;
    -- Maximum positive output using representable input extremes.
    for k in N-1 downto 0 loop
      if b(k) >= to_signed(0, BB) then step(X_MAX); else step(X_MIN); end if;
    end loop;
    step(0);
    -- Maximum negative output using the opposite extremes.
    for k in N-1 downto 0 loop
      if b(k) >= to_signed(0, BB) then step(X_MIN); else step(X_MAX); end if;
    end loop;
    for cycle in 0 to N+2 loop step(0); end loop;
    report "Checks: " & integer'image(checks) & "; errors: " & integer'image(errors);
    assert errors = 0 report "FIR verification failed" severity failure;
    finished <= true;                           -- no more scheduled clock events
    wait;
  end process;
end test;
`;
    return {name,packageSource,source,testbench};
  }
  const api={generate};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FIRVHDL=api;
})(typeof window==='undefined'?globalThis:window);
