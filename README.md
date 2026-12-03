# SEC 3GITT

Educational web app for exploring digital building blocks used in communications.

The app includes a visual CORDIC lab with:

- Rotation mode and vectoring mode.
- Interactive controls with persistent contextual help.
- Geometric visualization of the iterations and angle-steps view.
- Internal register trace for `x`, `y`, `z`, and decision `d_i`.
- Error-vs-iterations plot.
- Downloadable two-process CORDIC RTL and a bit-true, self-checking testbench for the selected mode and architecture.

It also includes an OFDM lab with:

- Controls for `NFFT`, occupied carriers, sample rate, cyclic prefix, constellation, SNR, and Hermitian symmetry.
- Frequency view with the sinc curves of the occupied subcarriers and spacing `Δf`.
- Time view of the complex OFDM symbol with real part, imaginary part, and cyclic prefix.
- Received-constellation scatterplot with noise and ideal references.
- Raw transfer-rate calculation.
- An ICI subexperiment comparing frequency-offset sampling with received QPSK/16QAM constellations, with optional AWGN.

It also includes a DDS lab with:

- Controls for clock frequency, phase increment, accumulator width, phase truncation, and cosine-ROM word width.
- Datapath diagram for `input -> accumulator -> quantizer -> cosine ROM -> output`, showing current bus values.
- Time-domain cosine output view, limited to a readable number of periods.
- Long FFT spectrum (16384–65536 samples), coherent when possible or Blackman–Harris windowed, with carrier and largest-spur markers, spur/SNR estimates and frequency resolution.
- Downloadable DDS RTL with a literal cosine ROM and a self-checking testbench.

It also includes a FIR lab with:

- Kaiser-windowed sinc design with odd or even tap counts, normalized passband
  and stopband edges, and a configurable attenuation target.
- Floating-point and quantized dB responses, an optional 8-bit reference,
  stored-integer impulse response, and direct/transposed structure diagrams.
- Product and accumulator widths, multiplier savings, and educational delay
  and fmax estimates.
- Downloadable self-contained VHDL-93 FIR and self-terminating testbench matching the selected structure, with coefficients declared inside the block.

The Fixed point lab adds formats, exact sum/product alignment, fractional-bit
rounding, saturation/wrap and a simulated SQNR-versus-bits comparison, with
numeric_std and fixed_pkg VHDL conversion blocks and a shared testbench.

Each lab includes a reset button to restore the default control values.

## OFDM frequency offset and ICI

Inside **OFDM**, select **ICI** to explore `ε = δf/Δf` from 0 to 0.30.
Five neighbouring sinc envelopes illustrate the shifted FFT sampling point.
The received constellation uses the exact finite-64-point complex response
over 16 fully loaded OFDM symbols (1024 received points), with common phase
corrected and wanted-carrier attenuation retained.

The readouts show `|S(ε)|`, its attenuation, and the ensemble ICI-to-wanted-signal
power ratio `(1 − |S(ε)|²)/|S(ε)|²`. Optional complex AWGN uses nominal unit
subcarrier power and a separate SNR control; offset and SNR changes preserve
the underlying data and normalized noise realization. **New data** regenerates
both. Multipath, CP shortage and Hermitian symmetry are excluded from this
isolated experiment; **Waveform & channel** retains the original OFDM controls.

Model checks: `node --test tests/ofdm-ici.test.cjs`, including an independent
time-domain IFFT/CFO/FFT reference, zero-offset recovery and power conservation.

## OFDM multipath experiment

Select **Main path + one echo**, then compare **Channel** and **Constellation**.
Echo excess delay is an integer number of samples; amplitude is relative to the
main path and phase is adjustable. The path coefficients are normalized by
`sqrt(1 + amplitude²)`, giving unit total path power before coherent addition.
The ideal channel remains the default. A multipath Rayleigh channel uses the
same receiver and tapped-channel structure.

The receiver processes a sequence of 65 distinct OFDM symbols through linear
convolution. Startup symbols are discarded until the channel history is full.
It removes the CP at the known symbol boundary, applies an FFT, and compares
received points before and after known-channel zero-forcing (`Y[k]/H[k]`).
There is no Doppler, carrier offset, timing error or channel estimation error.
Hermitian symmetry makes the transmitted signal real; complex channel taps may
still make the received signal complex.

- With CP at least as long as the maximum excess delay, a static channel causes
  no ISI or ICI. Equalization removes its distortion, except on exact channel nulls.
- With a shorter CP, interference remains even with receiver noise disabled.
- Near channel nulls, ZF amplifies noise. Exact nulls are omitted from the
  equalized scatterplot and flagged; post-ZF EVM is then undefined.
- Both constellation panels use fixed ±2 axes and report clipped points. EVM
  uses all samples, including those outside the visible axes.

SNR is a reference subcarrier Es/N₀ for unit-energy data before channel fading;
FFT-domain complex noise variance is `10^(-SNR/10)`. It excludes CP overhead.
Bits and the noise at useful receiver samples stay fixed when CP or channel
settings change, so comparisons isolate those settings. Disable AWGN to study
CP failure alone. The Channel view shows the impulse-response magnitude, CP
coverage, frequency-response magnitude and occupied carriers. The phase plot is omitted
to give more space to magnitude. Magnitude defaults to dB (`20 log10 |H(f)|`)
with a −60 dB display floor; exact nulls are drawn at that floor. A selector
switches to linear amplitude without changing the channel, noise or equalizer.
With insufficient CP, uncheck **Add receiver AWGN** to isolate the residual
ISI and ICI in the equalized constellation.

### Multipath Rayleigh

Select **Multipath Rayleigh** to generate independent zero-mean complex Gaussian
path coefficients. Their magnitudes have Rayleigh distributions. Integer delays
are spread evenly from zero to the selected maximum delay, with no collisions.
The number of paths is limited to the available delays (at most 12); zero maximum
delay produces a single flat-fading coefficient.

**Mean power decay** specifies the end-to-start drop in the exponential power
profile, in dB. The expected path powers sum to one. Individual channel draws
are deliberately not renormalized, preserving Gaussian taps and Rayleigh
amplitudes; total path power varies across realizations and is shown in the
status text. The final path need not be the weakest in an individual realization.
Channel-magnitude axes expand if a draw exceeds their usual range; constellation
axes remain fixed.

**New realization** changes only the complex path coefficients. Bits, receiver
noise and path delays remain fixed. Changing CP or SNR preserves the channel.
Reset restores the ideal channel, default controls and realization #1. Channels
are static over the entire symbol sequence, with no Doppler. This exponential
profile is didactic and does not implement a specific 3GPP TDL profile.

Model checks: `node tests/ofdm-channel.test.cjs`.

## FIR hardware experiment

Open `#fir`. Defaults are N=61, edges 0.2/0.3 of Nyquist, a 75 dB Kaiser target,
12-bit coefficients and inputs, and transposed form. The attenuation target
sets Kaiser beta; a fixed length may not achieve it. The app reports the
measured stopband peak and explicitly identifies unmet targets. Responses use
`b_int/S`, while generated hardware uses the stored integer coefficients and
outputs the full-precision integer result, without gain correction.

Accumulator sizing compares `Bx + Bb + ceil(log2 N)` with the coefficient bound
`y_max = 2^(Bx-1) * sum(abs(b_int))`, `ceil(log2 y_max) + 1` bits. The supplied
four-tap example `[-300, 1200, 2047, 900]` with 12-bit inputs/coefficients requires
25 bits rather than the naive 26. Tests also check the exact representable
positive and negative extrema across supported widths. If an externally supplied
all-nonpositive generic bank can attain a positive power-of-two endpoint, one
extra bit is kept to represent that endpoint safely. An all-zero bank uses one
output bit.

Half-band sets `fp + fs = 1`, chooses the nearest permitted `N = 4K-1` length,
and makes alternating taps exactly zero except the centre coefficient of 1/2.
It enables symmetry for the resource estimate: `(N+1)/4 + 1` multipliers,
including the centre multiplier (N=11 gives 4). General symmetric designs use
`ceil(N/2)` multipliers with pre-adders; the extra pre-adder input bit must be
allowed when configuring an optimized IP.

The VHDL always follows the selected direct or transposed structure, including
half-band zero coefficients. It uses `numeric_std`, exactly two processes
(`comb` and `sinc`), a synchronous active-high reset, and the coefficient-bound
accumulator width. Symmetry/half-band multiplier savings refer to FIR Compiler
IP optimizations; the educational VHDL shows the basic selected structure.
The two register stages are input and output/partial-sum registers, separate
from the filter group delay `(N-1)/2`. The testbench uses a sufficiently wide
signed direct-form reference, reproducible random inputs and representable
worst-case sequences and checks pipeline alignment. Both FIR files are
**VHDL-93 compatible**, including the testbench: it stops its own clock using a
`finished` flag, then waits without scheduling further events. Diagnostics use
a local binary-string function rather than VHDL-2008 formatting functions.

Compile the two downloadable files in this order:

1. `fir_direct.vhd` or `fir_transposed.vhd`: the selected structure. The
   architecture declares BX, BB, N and AW locally and holds its literal signed
   coefficients in signal `b`; no support package or coefficient generic is needed.
2. `tb_fir_direct.vhd` or `tb_fir_transposed.vhd`: a self-contained reference
   with a matching coefficient list.

To edit coefficients manually, change signal `b` in the block and the reference
list in the testbench. Check BB, N, AW and the entity port widths after editing;
the app calculates these for the currently selected coefficients. The coefficient
signal has fixed initial values and no runtime loading port; synthesis treats it
as fixed taps. Changing the controls regenerates both files consistently.

Timing is a teaching model: serial direct form has one multiplier and N-1
adders; the tree alternative has ceil(log2 N) adder levels; transposed form has
one multiplier and one adder. The estimates exclude routing, setup and device
mapping and are not Vivado timing results.

Checks:

- `node tests/fir-model.test.cjs`
- `node tests/fir-vhdl.test.cjs`

The VHDL test detects GHDL (or uses the executable in `GHDL`) and uses
`--std=93` for analysis, elaboration, simulation and synthesis. It covers both
structures for the four-tap reference, N=61 defaults, an even length, half-band
N=11, N=101 with 18-bit data, zero taps and signed endpoint cases. All 16
simulations terminate naturally with zero errors, and 16 synthesis checks run.
Without GHDL it reports simulation/synthesis as skipped. GHDL is only a
development check; the website has no additional runtime dependencies.

## Fixed-point experiment

Open `#fixed`. The class notation is always **(N,M)**: N total two's-complement
bits and M fractional bits. Resolution is `2^(-M)` and the range is
`[-2^(N-M-1), 2^(N-M-1) - 2^(-M)]`. Formats up to 24 bits, including M=N, are
supported. Decimal input parsing and bit conversions use exact integer/rational
arithmetic; displayed decimal errors and analog source plots use JavaScript
numbers.

The five views cover:

- **Format**: coloured sign/integer/fractional bits, binary point, range,
  resolution, represented value, error, and a complete or zoomed number line.
- **Sum and product**: sign extension and fractional-zero alignment, full-width
  results, and the 2–16-term growth table `N + ceil(log2 K)` with unchanged M.
- **Truncate and round**: floor, nearest with ties to positive infinity, and
  convergent ties to even. The reference table includes negative examples and
  the midpoint indicator distinguishes when the two rounding rules differ.
- **Saturate or wrap**: the same represented sine samples under both policies,
  with separate notices for clipping in the input format. Presets demonstrate
  `32 -> -32 / +31` in six bits and `(8,2) -> (6,0)` rounding overflow.
- **How many bits?**: reproducible rounded full-scale sine simulations for
  N=7–20, M=N-1 and amplitude `1 - 2^(-M)`, compared with `6.02N + 1.76 dB`.
  The formula gives 7 bits for 40 dB; real designs add margin.

Bias is computed before overflow, over all bit patterns for small input formats
or 16,384 seeded uniform patterns for larger ones. On a finite grid with d
fractional bits removed, truncation bias is `-(1 - 2^(-d))/2` output LSB:
removing two bits gives -0.375 LSB, approaching -0.5 as d increases. Nearest
has a positive tie bias; convergent suppresses this bias when retained parity
is balanced. Truncation is often sufficient; rounding matters when subsequent
accumulation makes DC error significant.

The conversion controls in Truncate and round / Saturate or wrap configure the
three downloadable files. Other views keep their own teaching parameters and
do not silently change the conversion formats shown above the VHDL.
Both DUTs are combinational concurrent assignments with std_logic_vector ports
and signed/sfixed arithmetic. Integer-bit extension uses resize; wrapping uses
low bits. Intermediate guard widths preserve rounding overflow. fixed_pkg's
primary output follows the selected modes; y_tw always uses truncate + wrap.
Its convergent/saturate branch uses the package defaults. Nearest with ties up
requires explicit half-LSB addition followed by truncation; this is why it cannot
use the same default resize as convergent rounding.

Defaults differ between libraries: IEEE fixed_pkg uses convergent rounding and
saturation; Vitis HLS ap_fixed uses AP_TRN (floor) and AP_WRAP. See the
[AMD documentation](https://docs.amd.com/r/2025.1-English/ug1399-vitis-hls/Overview-of-Arbitrary-Precision-Fixed-Point-Data-Types)
and the [IEEE package distributed by GHDL](https://github.com/ghdl/ghdl/blob/master/libraries/ieee2008/fixed_pkg.vhdl).

Checks:

- `node tests/fixed-model.test.cjs`: reference examples, exact decimal parsing,
  small-format conversions against an independent arithmetic oracle, bias and
  SQNR within a fraction of a dB of the high-resolution line.
- `node tests/fixed-vhdl.test.cjs`: with GHDL available (or selected via `GHDL`),
  simulates 42 configurations covering all three rounding and both overflow
  modes, fractional extension, no fractional loss, M=N and 24-bit formats.
  Each compares numeric_std, fixed_pkg and the cheap output with an independent
  wide signed reference, then synthesizes numeric_std. The generated testbench
  is exhaustive for N<=16 and uses directed plus random patterns otherwise.
  Without GHDL, source checks run and HDL simulation/synthesis are reported as
  skipped.

## Local Use

Open `index.html` directly in a browser.

## GitHub Pages

The app is published at:

https://vicentebaena.github.io/SEC_3GITT/

Direct links to each lab:

- [CORDIC](https://vicentebaena.github.io/SEC_3GITT/#cordic)
- [OFDM](https://vicentebaena.github.io/SEC_3GITT/#ofdm)
- [DDS](https://vicentebaena.github.io/SEC_3GITT/#dds)
- [FIR](https://vicentebaena.github.io/SEC_3GITT/#fir)
- [Fixed point](https://vicentebaena.github.io/SEC_3GITT/#fixed)

Selecting a lab updates the URL, so it can be copied or bookmarked. Browser Back
and Forward restore the selected lab without resetting its controls. Empty or
unrecognized fragments open OFDM. These links also work with a local copy.

## License

Code is licensed under the MIT License.

Educational content, explanations, text, diagrams, and visualizations are licensed under Creative Commons Attribution 4.0 International (CC BY 4.0). Please cite Vicente Baena when reusing or adapting this material.


## DDS and CORDIC HDL

Both labs provide `Download VHDL` and `Download testbench`, with the same
buttons as FIR. RTL is **VHDL-93 compatible**, with `numeric_std`, vector ports,
literal tables, and `comb` / `sinc` processes with synchronous active-high reset.
DDS and CORDIC testbenches are also **VHDL-93 compatible**: a `finished` flag
stops the clock, then the stimulus waits without scheduling further events.
Compile the block first, then the testbench, and run until completion in Vivado.
FIR also uses a VHDL-93-compatible testbench. The Fixed point fixed_pkg
example and its shared testbench intentionally retain VHDL-2008.

DDS supports accumulator widths N up to 32 bits, P = N − D address bits up to
12, and ROM word widths M up to 16. Its output is a registered cosine of the
**old** accumulator value. The testbench checks 20000 samples and counts wraps
with an N+1-bit unsigned sum, including 32-bit increments above the integer range.
A coherent FFT uses an integer number of exact phase periods. Otherwise the
spectrum uses a four-term Blackman–Harris window and excludes the carrier main
lobe from the spur search; nearby spurs may be unresolved. A carrier close to DC
can require more than 65536 samples for reliable spur measurement.

For N = 32, increment = 901 × 65536, M = 16 and 65536 samples:

| ROM address bits P | Largest spur |
| --- | --- |
| 8 | −48.13 dBc |
| 12 | −72.19 dBc |

The phase-truncation estimate −6.02P dBc is approximate. If the increment is
an exact multiple of 2^D, no phase-truncation spurs occur; amplitude-quantization
spurs may remain. The amplitude estimate 6.02M + 1.76 dB is an integrated SNR,
not a per-bin spectrum floor. Increasing N chiefly improves tuning resolution.

CORDIC x/y inputs use (W,F); internal registers use (W+4,F+2), and outputs
retain the two growth MSBs, using (W+2,F). L denotes the **internal** angle/LUT
width, with angle LSB π/2^(L−1). External angle ports use L−2 bits with LSB
π/2^(L−3). All outputs drop the two guard LSBs. The register trace and datapath
show the internal guarded values. Input pre-rotation covers all quadrants.
The hardware includes growth K; the rotation visualization pre-scales its inputs
by 1/K, and the generated testbench uses those quantized input values for the
current example. Pipeline latency is N+1 clocks (input stage plus N cells).
The iterative cell uses the same latency, ignores start while busy and pulses
valid for one clock. The testbench compares exact signed results and reports
maximum error against the ideal K-scaled result. The iteration bound excludes
input, table, shift and output quantization; a zero vector has no defined angle.

Developer checks: `node tests/teaching.test.cjs`. With GHDL available (or selected
via `GHDL`), the tests analyze and run both RTL and testbenches as VHDL-93 and
synthesize both CORDIC modes/architectures and DDS, including narrow/wide formats,
zero vectors and the numerical reference cases. The vectoring reference
(W=16, F=15, L=18, N=12) has maximum angular error about 5.74e−4 rad, versus the
iteration bound 4.88e−4 rad and output angle LSB 9.59e−5 rad.
