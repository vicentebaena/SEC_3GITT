const controls = {
  pipeline: document.querySelector("#cordicPipeline"),
  iterations: document.querySelector("#iterations"),
  wordLength: document.querySelector("#wordLength"),
  fractionalBits: document.querySelector("#fractionalBits"),
  lutWidth: document.querySelector("#lutWidth"),
  angle: document.querySelector("#angle"),
  inputX: document.querySelector("#inputX"),
  inputY: document.querySelector("#inputY"),
};

const ofdmControls = {
  nfft: document.querySelector("#ofdmNfft"),
  occupied: document.querySelector("#ofdmOccupied"),
  sampleRate: document.querySelector("#ofdmSampleRate"),
  cp: document.querySelector("#ofdmCp"),
  constellation: document.querySelector("#ofdmConstellation"),
  snr: document.querySelector("#ofdmSnr"),
  hermitian: document.querySelector("#ofdmHermitian"),
  channel: document.querySelector("#ofdmChannel"),
  delay: document.querySelector("#ofdmDelay"),
  amplitude: document.querySelector("#ofdmEchoAmplitude"),
  phase: document.querySelector("#ofdmEchoPhase"),
  noise: document.querySelector("#ofdmNoise"),
  paths: document.querySelector("#ofdmPaths"),
  decay: document.querySelector("#ofdmDecay"),
};

const ddsControls = {
  clockFrequency: document.querySelector("#ddsClockFrequency"),
  phaseIncrement: document.querySelector("#ddsPhaseIncrement"),
  accBits: document.querySelector("#ddsAccBits"),
  droppedBits: document.querySelector("#ddsDroppedBits"),
  romWordBits: document.querySelector("#ddsRomWordBits"),
};

const resetButtons = {
  cordic: document.querySelector("#cordicReset"),
  ofdm: document.querySelector("#ofdmReset"),
  dds: document.querySelector("#ddsReset"),
};

const defaultControls = {
  cordic: {
    pipeline: false,
    iterations: 12,
    wordLength: 16,
    fractionalBits: 13,
    lutWidth: 18,
    angle: 38,
    inputX: 0.85,
    inputY: 0.25,
  },
  ofdm: {
    nfft: 64,
    occupied: 25,
    sampleRate: 1000000,
    cp: 16,
    constellation: "qpsk",
    snr: 10,
    hermitian: false,
    channel: "ideal",
    delay: 8,
    paths: 4,
    decay: 6,
    amplitude: 0.65,
    phase: 0,
    noise: true,
  },
  dds: {
    clockFrequency: 100,
    phaseIncrement: 173,
    accBits: 12,
    droppedBits: 4,
    romWordBits: 8,
  },
};

const outputs = {
  iterations: document.querySelector("#iterationsOut"),
  wordLength: document.querySelector("#wordLengthOut"),
  fractionalBits: document.querySelector("#fractionalBitsOut"),
  lutWidth: document.querySelector("#lutWidthOut"),
  angle: document.querySelector("#angleOut"),
  helpTitle: document.querySelector("#helpTitle"),
  helpText: document.querySelector("#helpText"),
  runStatus: document.querySelector("#runStatus"),
  stageTitle: document.querySelector("#stageTitle"),
  stageSubtitle: document.querySelector("#stageSubtitle"),
  metricIteration: document.querySelector("#metricIteration"),
  metricAngleError: document.querySelector("#metricAngleError"),
  metricVectorError: document.querySelector("#metricVectorError"),
  metricGain: document.querySelector("#metricGain"),
  iterationTable: document.querySelector("#iterationTable"),
  busDiagram: document.querySelector("#busDiagram"),
  vhdlCode: document.querySelector("#vhdlCode"),
  playPause: document.querySelector("#playPause"),
};

const ofdmOutputs = {
  occupied: document.querySelector("#ofdmOccupiedOut"),
  sampleRate: document.querySelector("#ofdmSampleRateOut"),
  cp: document.querySelector("#ofdmCpOut"),
  snr: document.querySelector("#ofdmSnrOut"),
  deltaF: document.querySelector("#ofdmDeltaF"),
  usefulTime: document.querySelector("#ofdmUsefulTime"),
  symbolTime: document.querySelector("#ofdmSymbolTime"),
  bitrate: document.querySelector("#ofdmBitrate"),
  helpTitle: document.querySelector("#ofdmHelpTitle"),
  helpText: document.querySelector("#ofdmHelpText"),
  runStatus: document.querySelector("#ofdmRunStatus"),
  stageTitle: document.querySelector("#ofdmStageTitle"),
  stageSubtitle: document.querySelector("#ofdmStageSubtitle"),
};

const ddsOutputs = {
  clockFrequency: document.querySelector("#ddsClockFrequencyOut"),
  phaseIncrement: document.querySelector("#ddsPhaseIncrementOut"),
  accBits: document.querySelector("#ddsAccBitsOut"),
  droppedBits: document.querySelector("#ddsDroppedBitsOut"),
  romWordBits: document.querySelector("#ddsRomWordBitsOut"),
  metricFrequency: document.querySelector("#ddsMetricFrequency"),
  metricTime: document.querySelector("#ddsMetricTime"),
  metricAddress: document.querySelector("#ddsMetricAddress"),
  metricOutput: document.querySelector("#ddsMetricOutput"),
  helpTitle: document.querySelector("#ddsHelpTitle"),
  helpText: document.querySelector("#ddsHelpText"),
  runStatus: document.querySelector("#ddsRunStatus"),
  stageTitle: document.querySelector("#ddsStageTitle"),
  stageSubtitle: document.querySelector("#ddsStageSubtitle"),
  vhdlCode: document.querySelector("#ddsVhdlCode"),
  playPause: document.querySelector("#ddsPlayPause"),
};

const labTabs = [...document.querySelectorAll(".lab-tab")];
const labViews = {
  cordic: document.querySelector("#cordicLab"),
  ofdm: document.querySelector("#ofdmLab"),
  dds: document.querySelector("#ddsLab"),
  fir: document.querySelector("#firLab"),
  fixed: document.querySelector("#fixedLab"),
  pipeline: document.querySelector("#pipelineLab"),
};
const tabs = [...document.querySelectorAll(".cordic-tab")];
const cordicViewTabs = [...document.querySelectorAll(".cordic-view-tab")];
const ofdmViewTabs = [...document.querySelectorAll(".ofdm-view-tab")];
const ddsViewTabs = [...document.querySelectorAll(".dds-view-tab")];
const angleControl = document.querySelector('[data-help="angle"]');
const vectorCanvas = document.querySelector("#cordicCanvas");
const errorCanvas = document.querySelector("#errorCanvas");
const ofdmCanvas = document.querySelector("#ofdmCanvas");
const ddsCanvas = document.querySelector("#ddsCanvas");
const vectorCtx = vectorCanvas.getContext("2d");
const errorCtx = errorCanvas.getContext("2d");
const ofdmCtx = ofdmCanvas.getContext("2d");
const ddsCtx = ddsCanvas.getContext("2d");

const labHelp = {
  pipeline: {title: "Pipelining lab", text: "Explore register cuts, sample alignment, critical paths, clock frequency and latency in D = ((A·B + C) + A)·C."},
  fixed: {title: "Fixed-point lab", text: "Opens formats, bit growth, rounding, overflow and SQNR, with parameterized VHDL conversion blocks."},
  fir: {title: "FIR lab", text: "Opens FIR coefficient quantization, accumulator sizing, multiplier savings, structure timing and generated VHDL with a testbench."},
  cordic: {
    title: "CORDIC lab",
    text: "Opens the CORDIC laboratory for rotation and vectoring modes, fixed-point bus inspection, iteration error, and generated VHDL.",
  },
  ofdm: {
    title: "OFDM lab",
    text: "Opens the OFDM laboratory for subcarrier spectra, time-domain symbols, constellation noise, Hermitian symmetry, and raw rate estimation.",
  },
  dds: {
    title: "DDS lab",
    text: "Opens the DDS laboratory for phase accumulation, phase truncation, cosine ROM output, time-domain waveform, coherent FFT spectrum, and generated VHDL.",
  },
};

const help = {
  mode: {
    title: "CORDIC mode",
    text: "In rotation mode, the circuit consumes an angle z and rotates the input vector. In vectoring mode, it drives y toward zero and accumulates the vector angle in z. It is the same architecture with a different decision rule.",
  },
  rotationMode: {
    title: "Rotation mode",
    text: "Uses x, y, and a target z angle as inputs. Each iteration reduces z toward zero, so the output vector approaches the requested rotation.",
  },
  vectoringMode: {
    title: "Vectoring mode",
    text: "Uses x and y as inputs and measures the vector phase. Each iteration drives y toward zero while z accumulates the angle. The plotted vector is uncompensated: its magnitude grows toward K·|v₀|, where K is the CORDIC gain (about 1.647).",
  },
  architecture: {
    title: "CORDIC architecture",
    text: "Iterative reuses one cell for N updates after input loading: N+1 clocks, with start/busy/valid handshake. Pipeline registers the input and N cells: N+1-clock latency, one new input each clock. The input stage also pre-rotates when necessary to cover all quadrants.",
  },
  iterations: {
    title: "Number of iterations",
    text: "Each iteration adds one atan(2^-i) microrotation. More iterations reduce angular error, but increase latency, registers, and power. The plot shows when extra iterations stop paying off.",
  },
  wordLength: {
    title: "Word length",
    text: "W is the x/y input width. Internally x/y have 2 extra MSBs for growth and 2 extra LSBs for shifts; outputs drop only the two guard LSBs, retaining W+2 bits. Without guard bits, shift truncation can roughly double angle error; the effect depends on the input and precision.",
  },
  fractionalBits: {
    title: "Fractional bits",
    text: "Controls N in the fixed-point format (M,N). More fractional bits reduce the quantization step, but leave less integer headroom for large signals.",
  },
  lutWidth: {
    title: "atan LUT width",
    text: "L is the internal angle and atan-table width, with LSB = π/2^(L−1). External angle ports have L−2 bits and LSB = π/2^(L−3): two internal guard LSBs are dropped. LUT entries are round(atan(2^-i)·2^(L−1)/π).",
  },
  angle: {
    title: "Target angle",
    text: "Rotation-mode input angle. The CORDIC starts with this value in the z accumulator and drives z toward zero through microrotations.",
  },
  inputX: {
    title: "Initial X component",
    text: "Represents the x-register input. In communications, it can be the in-phase I component of a complex sample.",
  },
  inputY: {
    title: "Initial Y component",
    text: "Represents the y-register input. In communications, it can be the quadrature component of a complex sample. In vectoring mode, CORDIC tries to drive it to zero.",
  },
  cordicGraph: {
    title: "CORDIC graph",
    text: "Vector view shows the geometric microrotations. Angle steps view shows the accumulated angle after each iteration and the reference angle it is trying to reach.",
  },
  cordicVectorView: {
    title: "Vector view",
    text: "Shows the CORDIC operation geometrically: input vector, ideal result, current CORDIC vector, and the angle arc for the active iteration.",
  },
  cordicAngleView: {
    title: "Angle steps view",
    text: "Shows the accumulated angle as a staircase over iterations, with the highlighted segment following the simulation step by step.",
  },
  cordicPlay: {
    title: "Run CORDIC animation",
    text: "Starts or pauses the CORDIC iteration animation. You can also press Space when focus is not inside a form control.",
  },
  busData: {
    title: "Fixed-point data bus",
    text: "This bus carries an x or y component as a signed two's-complement integer. The format is written as (M,N): M is the total number of bus bits and N is the number of fractional bits. The real value is obtained by dividing the stored integer by 2^N.",
  },
  busAngle: {
    title: "Fixed-point angular bus",
    text: "Internal z is a signed L-bit value in units of π, with LSB π/2^(L−1). Hex and decimal values use this scaling. Angle outputs drop two guard LSBs, leaving L−2 bits. Angle differences wrap at ±π.",
  },
  busLut: {
    title: "atan LUT entry",
    text: "This value is atan(2^-i) quantized with the LUT width. In an iterative architecture, a different table entry is read every cycle and added to or subtracted from the z accumulator.",
  },
  busShift: {
    title: "Arithmetic shifter",
    text: "CORDIC avoids multipliers by using shifts. Shifting x or y by i positions is equivalent to multiplying by 2^-i while preserving the two's-complement sign.",
  },
  busDecision: {
    title: "Decision dᵢ",
    text: "The dᵢ signal selects whether the stage adds or subtracts. In rotation mode it depends on the sign of zᵢ; in vectoring mode it depends on the sign of yᵢ to drive y toward zero.",
  },
};

const ofdmHelp = {
  magnitudeScale: {title: "Channel magnitude scale", text: "dB shows 20 log₁₀|H(f)|, equivalent to 10 log₁₀ of the channel power gain. A unit gain is 0 dB. The display floor is −60 dB: deeper fades and exact nulls are drawn at that floor, without changing the channel or equalizer. Linear shows |H(f)| directly."},
  paths: {title: "Rayleigh paths", text: "Independent zero-mean complex Gaussian taps at evenly spaced integer delays from zero to the maximum delay. Their magnitudes have Rayleigh distributions. The path count cannot exceed the number of distinct integer delays. With zero delay there is one flat-fading tap. The channel stays static until you change its settings or request a new realization; there is no Doppler."},
  decay: {title: "Exponential mean power profile", text: "Drop in mean path power between the first and last delay, in dB. The mean powers follow an exponential profile and sum to one. Individual draws are not renormalized: their total power and the strongest path vary. This preserves Rayleigh fading; the last path is not necessarily the weakest in a particular draw."},
  realization: {title: "New Rayleigh realization", text: "Draws new independent complex path coefficients, keeping delays, transmitted symbols and receiver noise unchanged. CP and SNR changes keep the same channel realization. Reset defaults restores realization #1. This is a teaching profile, not a specific standardized 3GPP channel."},
  channel: {title: "Multipath channel", text: "Ideal, main path plus one echo, or a Rayleigh tapped-delay channel. Echo mode has unit total path power; Rayleigh has unit ensemble mean path power, with fading gain varying between draws. The channel is static; no Doppler or timing error is simulated. Hermitian symmetry makes the transmitted waveform real; a complex channel may make the received waveform complex."},
  delay: {title: "Echo excess delay", text: "Integer samples relative to the main path. With correct FFT timing, CP ≥ maximum excess delay avoids ISI and ICI for a static channel. A shorter CP lets the preceding symbol interfere. To isolate ISI and ICI from noise, uncheck Add receiver AWGN and inspect the equalized constellation: the residual spread remains even without noise. Changing sample rate changes the delay in seconds."},
  amplitude: {title: "Echo amplitude", text: "Echo amplitude relative to the main path. The coefficients are divided by sqrt(1+a²). Comparable paths can cancel at some frequencies; ZF then amplifies noise. An exact null cannot be inverted."},
  phase: {title: "Echo phase", text: "Phase of the echo coefficient relative to the main path, in degrees. Changing it moves channel notches across the occupied subcarriers."},
  noise: {title: "Receiver noise", text: "Complex AWGN is added after the channel. Disable it to isolate CP failure. Its deterministic realization at useful receiver samples is unchanged when CP or channel parameters change."},
  nfft: {
    title: "IFFT/FFT size",
    text: "NFFT sets the number of useful OFDM-symbol samples and the total number of available frequency bins. The subcarrier spacing is Δf = Fs/NFFT.",
  },
  occupied: {
    title: "Occupied carriers",
    text: "In normal mode the number is odd and the DC carrier is occupied. With Hermitian symmetry it becomes even, DC is left null, and positive carriers determine their negative conjugates.",
  },
  sampleRate: {
    title: "Sample rate",
    text: "Fs defines the time and frequency scale. With fixed NFFT, increasing Fs increases Δf and reduces the useful symbol duration.",
  },
  cp: {
    title: "Cyclic prefix",
    text: "The cyclic prefix copies the last samples of the useful symbol and prepends them. It helps against multipath, but reduces the useful rate because it adds samples without new bits.",
  },
  constellation: {
    title: "Constellation",
    text: "The constellation sets how many bits each occupied carrier transports: BPSK uses 1 bit, QPSK 2 bits, and 16QAM 4 bits per subcarrier symbol.",
  },
  snr: {
    title: "SNR",
    text: "Reference Es/N₀ in dB for unit-energy subcarrier symbols before channel fading. Complex FFT-domain noise variance is 10^(−SNR/10). ZF divides noise by Hₖ, so each carrier has a different output SNR. Prefix overhead is not included in this reference.",
  },
  hermitian: {
    title: "Hermitian symmetry",
    text: "Enables X[-k] = conj(X[k]) so the IFFT produces a real time-domain signal. It is useful in intensity-modulated optical systems, such as LiFi. In this mode DC is left null and the number of occupied carriers must be even.",
  },
  graph: {
    title: "Frequency/time/constellation view",
    text: "Frequency and Time show the transmitted signal. Channel shows the impulse response and channel magnitude in dB or linear scale. With a short CP, uncheck Add receiver AWGN to see ISI and ICI alone. Constellation compares the same received symbols before and after known-channel zero-forcing equalization on fixed axes. EVM is RMS error relative to transmitted symbol energy; exact channel nulls make post-ZF EVM undefined.",
  },
  deltaF: {
    title: "Subcarrier spacing Δf",
    text: "Distance in frequency between two adjacent OFDM subcarriers. It is computed as Δf = Fs/NFFT, so increasing the sample rate widens the spacing and increasing NFFT narrows it.",
  },
  usefulTime: {
    title: "Useful symbol time",
    text: "Duration of the IFFT output before adding the cyclic prefix. It equals NFFT/Fs, and it is the interval that carries new constellation symbols.",
  },
  symbolTime: {
    title: "Total OFDM symbol time",
    text: "Full transmitted symbol duration after adding the cyclic prefix. It equals (NFFT + CP)/Fs, so a longer prefix improves guard time but reduces useful throughput.",
  },
  bitrate: {
    title: "Raw transfer rate",
    text: "Approximate uncoded payload rate from occupied data carriers, bits per constellation symbol, and total OFDM symbol time. It does not include pilots, coding, framing, or protocol overhead.",
  },
};

const ddsHelp = {
  clockFrequency: {
    title: "Clock frequency",
    text: "Sampling clock that drives the DDS, entered in MHz. It converts the normalized tuning word into a real output frequency: fout = fclk * phase_increment / 2^N.",
  },
  phaseIncrement: {
    title: "Phase increment",
    text: "Unsigned tuning word added to the phase accumulator every clock cycle. A larger increment makes the accumulator wrap faster, so the output frequency increases according to fout = fclk * increment / 2^N.",
  },
  accBits: {
    title: "Accumulator bits",
    text: "N sets frequency resolution fclk/2^N. P = N − D address bits primarily set phase-truncation spurs; increasing N alone does not lower them when P stays fixed.",
  },
  droppedBits: {
    title: "Quantizer dropped bits",
    text: "D bits are discarded, leaving P = N − D ROM address bits. Each extra address bit reduces phase-truncation spurs by about 6 dB (largest spur ≈ −6.02P dBc). If the increment is divisible by 2^D, discarded bits always stay zero and truncation produces no spurs. Amplitude quantization can still produce spurs.",
  },
  romWordBits: {
    title: "ROM word width",
    text: "M-bit signed cosine samples. The approximate amplitude-quantization SNR is 6.02M + 1.76 dB for a full-scale tone. It is an integrated SNR estimate, not a noise level per FFT bin; deterministic amplitude spurs may occur.",
  },
  graph: {
    title: "DDS view",
    text: "Diagram view shows the value at each block for the current clock cycle. Output vs time shows the generated cosine samples. Spectrum uses a long coherent FFT when possible, otherwise a Blackman–Harris window.",
  },
  diagramView: {
    title: "Diagram view",
    text: "Δθ is the tuning word, acc the N-bit phase accumulator, P = N − D the retained MSBs, and M the ROM output width. The circle compares true and truncated phase. The cosine reference and generated y[n] samples advance with the same clock. This DDS uses a cosine table.",
  },
  timeView: {
    title: "Time view",
    text: "Plots the generated cosine samples in time, limited to at most five sine periods so the waveform stays readable.",
  },
  spectrumView: {
    title: "Spectrum view",
    text: "Uses 16384–65536 samples. When the exact phase period fits, coherent sampling puts the carrier on an FFT bin; otherwise a Blackman–Harris window limits leakage. Carrier and largest resolved spur are highlighted. Windowing can hide spurs close to the carrier. Frequencies above Nyquist fold into the displayed 0–fclk/2 band.",
  },
  ddsPlay: {
    title: "Run DDS animation",
    text: "Starts or pauses the DDS clock animation. Each tick advances one clock cycle and updates the datapath values. You can also press Space when focus is not inside a form control.",
  },
  sample: {
    title: "Current time",
    text: "Current clock-cycle time, computed from the sample index and clock frequency. Each tick advances by one clock period.",
  },
  frequency: {
    title: "Output frequency",
    text: "Generated cosine frequency in hertz. It depends on the clock frequency, accumulator width, and phase increment.",
  },
  phase: {
    title: "Phase word",
    text: "Current accumulator content after modular addition. It represents phase over one full cycle: 0 maps to 0 degrees and 2^N wraps back to 0.",
  },
  address: {
    title: "ROM address",
    text: "The most-significant phase bits after the quantizer. These bits select one cosine value from the lookup table.",
  },
  output: {
    title: "DDS output",
    text: "Signed fixed-width cosine sample read from the ROM. It is the quantized amplitude that would leave the DDS block.",
  },
};

let state = {};
let frames = [];
let activeStep = 0;
let playing = false;
let lastFrame = 0;
let audioContext = null;
let activeLab = "ofdm";
let ofdmState = {};
let ofdmChannelSeed = 1;
let ddsState = {};
let cordicMode = "rotation";
let cordicView = "vector";
let ofdmView = "frequency";
let ddsView = "diagram";
let ddsStep = 0;
let ddsPlaying = false;
let ddsLastFrame = 0;
const animationIntervalMs = 1450;

function ensureAudioContext() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return null;
  if (!audioContext) audioContext = new AudioEngine();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function playIterationTick() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(920, now);
  oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.045);
  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(0.075, now + 0.006);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.06);
}

function fixedInfo(value, fractionalBits, width) {
  const scale = 2 ** fractionalBits;
  const max = 2 ** (width - 1) - 1;
  const min = -(2 ** (width - 1));
  const raw = Math.max(min, Math.min(max, Math.round(value * scale)));
  const unsigned = raw < 0 ? 2 ** width + raw : raw;
  const hexDigits = Math.ceil(width / 4);
  const binary = unsigned.toString(2).padStart(width, "0");
  return {
    raw,
    hex: `0x${unsigned.toString(16).toUpperCase().padStart(hexDigits, "0")}`,
    binary: binary.replace(/(.{4})/g, "$1 ").trim(),
    q: `(${width},${fractionalBits})`,
  };
}

function unsignedHex(value, width) {
  const hexDigits = Math.ceil(width / 4);
  return `0x${Number(value).toString(16).toUpperCase().padStart(hexDigits, "0")}`;
}

function signedHex(value, width) {
  const modulo = 2 ** width;
  const unsigned = value < 0 ? modulo + value : value;
  return unsignedHex(unsigned, width);
}

function formatFrequency(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(3)} MHz`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(3)} kHz`;
  return `${value.toFixed(1)} Hz`;
}

function formatTime(seconds) {
  if (seconds >= 1e-3) return `${(seconds * 1e3).toFixed(3)} ms`;
  if (seconds >= 1e-6) return `${(seconds * 1e6).toFixed(3)} µs`;
  return `${(seconds * 1e9).toFixed(3)} ns`;
}

function formatBitrate(value) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(3)} Mb/s`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(3)} kb/s`;
  return `${value.toFixed(1)} b/s`;
}

function bitsPerSymbol(constellation) {
  return { bpsk: 1, qpsk: 2, "16qam": 4 }[constellation] || 1;
}

function seededUnit(seed) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function randomIndex(seed, size) {
  return Math.floor(seededUnit(seed) * size) % size;
}

function gaussianNoise(seed) {
  const u1 = Math.max(1e-9, seededUnit(seed));
  const u2 = seededUnit(seed + 19.37);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function constellationPoint(seed, constellation) {
  if (constellation === "bpsk") return { re: randomIndex(seed, 2) === 0 ? 1 : -1, im: 0 };
  if (constellation === "qpsk") {
    const points = [
      { re: 1, im: 1 },
      { re: -1, im: 1 },
      { re: -1, im: -1 },
      { re: 1, im: -1 },
    ];
    const point = points[randomIndex(seed, points.length)];
    return { re: point.re / Math.SQRT2, im: point.im / Math.SQRT2 };
  }
  const levels = [-3, -1, 3, 1];
  const point = randomIndex(seed, 16);
  return { re: levels[point % 4] / Math.sqrt(10), im: levels[Math.floor(point / 4) % 4] / Math.sqrt(10) };
}

function idealConstellationPoints(constellation) {
  if (constellation === "bpsk") return [{ re: -1, im: 0 }, { re: 1, im: 0 }];
  if (constellation === "qpsk") {
    return [
      { re: 1 / Math.SQRT2, im: 1 / Math.SQRT2 },
      { re: -1 / Math.SQRT2, im: 1 / Math.SQRT2 },
      { re: -1 / Math.SQRT2, im: -1 / Math.SQRT2 },
      { re: 1 / Math.SQRT2, im: -1 / Math.SQRT2 },
    ];
  }
  const levels = [-3, -1, 1, 3];
  return levels.flatMap((re) => levels.map((im) => ({ re: re / Math.sqrt(10), im: im / Math.sqrt(10) })));
}

function sinc(x) {
  if (Math.abs(x) < 1e-6) return 1;
  return Math.sin(Math.PI * x) / (Math.PI * x);
}

function occupiedBins(nfft, occupied, hermitian) {
  const bins = [];
  if (hermitian) {
    const half = occupied / 2;
    for (let k = -half; k < 0; k += 1) bins.push(k);
    for (let k = 1; k <= half; k += 1) bins.push(k);
    return bins.slice(0, occupied);
  }
  const half = Math.floor(occupied / 2);
  for (let k = -half; k <= half; k += 1) bins.push(k);
  return bins.slice(0, occupied);
}

function simulateOfdm() {
  const nfft = Number(ofdmControls.nfft.value);
  const hermitian = ofdmControls.hermitian.checked;
  const maxOccupied = hermitian ? nfft - 2 : nfft - 1;
  ofdmControls.occupied.max = maxOccupied;
  ofdmControls.occupied.min = hermitian ? 2 : 3;
  ofdmControls.occupied.step = 2;
  let occupied = Math.min(Number(ofdmControls.occupied.value), maxOccupied);
  if (hermitian && occupied % 2 !== 0) occupied -= 1;
  if (!hermitian && occupied % 2 === 0) occupied += 1;
  occupied = Math.max(hermitian ? 2 : 3, Math.min(occupied, maxOccupied));
  ofdmControls.occupied.value = occupied;
  ofdmControls.cp.max = Math.floor(nfft / 2);
  const cp = Math.min(Number(ofdmControls.cp.value), Math.floor(nfft / 2));
  ofdmControls.cp.value = cp;
  const sampleRate = Math.max(1, Number(ofdmControls.sampleRate.value));
  const constellation = ofdmControls.constellation.value;
  const snrDb = Number(ofdmControls.snr.value);
  const bins = occupiedBins(nfft, occupied, hermitian);
  const delay = Number(ofdmControls.delay.value);
  const amplitude = Number(ofdmControls.amplitude.value);
  const phase = Number(ofdmControls.phase.value);
  const maxPaths = Math.min(12, delay + 1);
  ofdmControls.paths.max = maxPaths;
  ofdmControls.paths.min = delay ? 2 : 1;
  const paths = Math.max(delay ? 2 : 1, Math.min(maxPaths, Number(ofdmControls.paths.value)));
  ofdmControls.paths.value = paths;
  const taps = OFDMChannel.channel({type: ofdmControls.channel.value, delay, amplitude, phase,
    paths, decay: Number(ofdmControls.decay.value), seed: ofdmChannelSeed});
  // Symbol identities do not depend on CP, channel or noise. The first frame supplies history.
  const spectra = Array.from({length: 65}, (_, frame) => {
    const spectrum = Array.from({length:nfft}, () => ({re:0, im:0}));
    bins.filter(bin => !hermitian || bin > 0).forEach((bin,index) => {
      const point = constellationPoint(4096 + frame * 128 + index, constellation);
      spectrum[(bin+nfft)%nfft] = point;
      if (hermitian) spectrum[nfft-bin] = {re:point.re, im:-point.im};
    });
    return spectrum;
  });
  const channelResult = OFDMChannel.simulate({spectra,bins,cp,taps,snr:snrDb,addNoise:ofdmControls.noise.checked});
  const {useful,waveform} = channelResult;
  const deltaF = sampleRate / nfft;
  const usefulTime = nfft / sampleRate;
  const symbolTime = (nfft + cp) / sampleRate;
  const independentCarriers = hermitian ? occupied / 2 : occupied;
  const bitrate = (independentCarriers * bitsPerSymbol(constellation)) / symbolTime;
  ofdmState = {
    nfft,
    occupied,
    sampleRate,
    cp,
    constellation,
    snrDb,
    hermitian,
    bins,
    useful,
    waveform,
    channelResult,
    deltaF,
    usefulTime,
    symbolTime,
    bitrate,
    independentCarriers,
  };
  renderOfdm();
}

function simulateDds() {
  const clockFrequencyMhz = Math.max(1, Number(ddsControls.clockFrequency.value));
  const accBits = Math.max(8, Math.min(32, Number(ddsControls.accBits.value)));
  ddsControls.accBits.value = accBits;
  ddsControls.droppedBits.min = Math.max(0, accBits - 12);
  ddsControls.droppedBits.max = accBits - 2;
  const droppedBits = Math.max(accBits - 12, Math.min(accBits - 2, Number(ddsControls.droppedBits.value)), 0);
  ddsControls.droppedBits.value = droppedBits;
  const romWordBits = Math.max(4, Math.min(16, Number(ddsControls.romWordBits.value)));
  ddsControls.phaseIncrement.min = 1;
  ddsControls.phaseIncrement.max = 2 ** accBits - 1;
  const phaseIncrement = Math.max(1, Math.min(2 ** accBits - 1, Math.round(Number(ddsControls.phaseIncrement.value)) || 1));
  ddsControls.phaseIncrement.value = phaseIncrement;
  ddsState = TeachingModels.dds({clockFrequencyMhz, accBits, droppedBits, romWordBits, phaseIncrement});
  ddsStep = Math.min(ddsStep, ddsState.sampleCount - 1);
  renderDds();
}

function simulate() {
  const wordLength = Number(controls.wordLength.value);
  const fractionalBits = Math.min(Number(controls.fractionalBits.value), wordLength - 3);
  controls.fractionalBits.value = fractionalBits;
  const angleDeg = Number(controls.angle.value);
  state = TeachingModels.cordic({
    mode: cordicMode, architecture: controls.pipeline.checked ? "pipeline" : "iterative",
    iterations: Number(controls.iterations.value), wordLength, fractionalBits,
    lutWidth: Number(controls.lutWidth.value), angleDeg, targetRad: angleDeg * Math.PI / 180,
    x0: Number(controls.inputX.value), y0: Number(controls.inputY.value),
  });
  frames = state.rows;
  activeStep = Math.min(activeStep, state.iterations);
  renderAll();
}

function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(rect.width * scale));
  canvas.height = Math.max(1, Math.floor(rect.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { width: rect.width, height: rect.height, scale };
}

function drawGrid(ctx, width, height, center, units) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#071013";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(199, 231, 226, 0.10)";
  ctx.lineWidth = 1;
  for (let x = center.x % units; x < width; x += units) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = center.y % units; y < height; y += units) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(238, 248, 246, 0.38)";
  ctx.beginPath();
  ctx.moveTo(0, center.y);
  ctx.lineTo(width, center.y);
  ctx.moveTo(center.x, 0);
  ctx.lineTo(center.x, height);
  ctx.stroke();
}

function drawReferenceCircle(ctx, center, radius) {
  ctx.save();
  ctx.strokeStyle = "rgba(238, 248, 246, 0.24)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(238, 248, 246, 0.72)";
  ctx.font = "800 16px Inter, sans-serif";
  const labelX = Math.min(center.x + radius + 12, ctx.canvas.clientWidth - 142);
  const labelY = Math.max(36, center.y - 16);
  ctx.fillText("unit circle", labelX, labelY);
  ctx.fillText("magnitude 1", labelX, labelY + 18);
  ctx.restore();
}

function drawVector(ctx, center, units, x, y, color, label, width = 4) {
  const end = { x: center.x + x * units, y: center.y - y * units };
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(center.x, center.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  const angle = Math.atan2(center.y - end.y, end.x - center.x);
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - 18 * Math.cos(angle - 0.42), end.y + 18 * Math.sin(angle - 0.42));
  ctx.lineTo(end.x - 18 * Math.cos(angle + 0.42), end.y + 18 * Math.sin(angle + 0.42));
  ctx.closePath();
  ctx.fill();
  ctx.font = "800 20px Inter, sans-serif";
  ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
  ctx.shadowBlur = 8;
  ctx.fillText(label, end.x + 16, end.y - 14);
  ctx.shadowBlur = 0;
}

function drawVectorScene() {
  const { width, height } = resizeCanvas(vectorCanvas);
  const center = { x: width * 0.5, y: height * 0.56 };
  const idealMagnitude =
    state.mode === "rotation"
      ? Math.hypot(state.idealRotated.x, state.idealRotated.y)
      : Math.hypot(state.x0, state.y0) / state.k;
  const maxMagnitude = Math.max(
    1,
    Math.hypot(state.x0, state.y0),
    idealMagnitude,
    ...state.rows.map((item) => Math.hypot(item.x, item.y)),
  );
  const units = (Math.min(width, height) * 0.42) / maxMagnitude;
  const row = frames[activeStep] || frames[0];
  drawGrid(vectorCtx, width, height, center, units / 2);
  drawReferenceCircle(vectorCtx, center, units);

  drawVector(vectorCtx, center, units, state.x0, state.y0, "#7cb7ff", "input", 3);
  if (state.mode === "rotation") {
    drawVector(vectorCtx, center, units, state.idealRotated.x, state.idealRotated.y, "#c8f560", "ideal", 3);
    drawVector(vectorCtx, center, units, row.x, row.y, "#ff6b5f", "CORDIC", 5);
  } else {
    drawVector(vectorCtx, center, units, idealMagnitude, 0, "#c8f560", "K·|v₀|", 3);
    drawVector(vectorCtx, center, units, row.x, row.y, "#ff6b5f", "iteration", 5);
  }

  const angle = state.mode === "rotation" ? state.targetRad - row.z : row.z;
  const vectorRadius = Math.hypot(state.x0, state.y0) * units;
  vectorCtx.strokeStyle = "rgba(255, 200, 87, 0.88)";
  vectorCtx.lineWidth = 4;
  vectorCtx.beginPath();
  vectorCtx.arc(center.x, center.y, Math.max(24, vectorRadius), 0, -angle, angle < 0);
  vectorCtx.stroke();

  vectorCtx.fillStyle = "rgba(238, 248, 246, 0.86)";
  vectorCtx.font = "900 28px Inter, sans-serif";
  vectorCtx.fillText(`z = ${radToDeg(row.z).toFixed(4)}°`, 28, 46);
  vectorCtx.font = "750 20px Inter, sans-serif";
  vectorCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  vectorCtx.fillText(`x=${row.x.toFixed(5)}  y=${row.y.toFixed(5)}  d=${row.d}`, 28, 78);
}

function drawCordicAngleSteps() {
  const { width, height } = resizeCanvas(vectorCanvas);
  const pad = { left: 72, right: 34, top: 50, bottom: 58 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const values =
    state.mode === "rotation"
      ? state.rows.map((row) => state.targetRad - row.z)
      : state.rows.map((row) => row.z);
  const reference = state.mode === "rotation" ? state.targetRad : Math.atan2(state.y0, state.x0);
  const allValues = [...values, reference, 0];
  const minValue = Math.min(...allValues);
  const maxValue = Math.max(...allValues);
  const margin = Math.max(((maxValue - minValue) || 0.2) * 0.18, (4 * Math.PI) / 180);
  const yMin = minValue - margin;
  const yMax = maxValue + margin;
  const xFor = (idx) => pad.left + (w * idx) / Math.max(1, values.length - 1);
  const yFor = (value) => pad.top + h - ((value - yMin) / (yMax - yMin)) * h;
  const activeIndex = Math.min(activeStep, values.length - 1);
  const activeValue = values[activeIndex] ?? values[0];
  const drawStepTrace = (lastIndex) => {
    vectorCtx.beginPath();
    values.slice(0, lastIndex + 1).forEach((value, idx) => {
      const x = xFor(idx);
      const y = yFor(value);
      if (idx === 0) {
        vectorCtx.moveTo(x, y);
      } else {
        vectorCtx.lineTo(x, yFor(values[idx - 1]));
        vectorCtx.lineTo(x, y);
      }
    });
    vectorCtx.stroke();
  };

  vectorCtx.clearRect(0, 0, width, height);
  vectorCtx.fillStyle = "#071013";
  vectorCtx.fillRect(0, 0, width, height);

  vectorCtx.strokeStyle = "rgba(199, 231, 226, 0.14)";
  vectorCtx.lineWidth = 1;
  vectorCtx.font = "700 13px Inter, sans-serif";
  vectorCtx.fillStyle = "rgba(167, 187, 183, 0.92)";
  for (let i = 0; i <= 4; i += 1) {
    const value = yMin + ((yMax - yMin) * i) / 4;
    const y = yFor(value);
    vectorCtx.beginPath();
    vectorCtx.moveTo(pad.left, y);
    vectorCtx.lineTo(width - pad.right, y);
    vectorCtx.stroke();
    vectorCtx.fillText(`${radToDeg(value).toFixed(1)}°`, 12, y + 4);
  }

  vectorCtx.strokeStyle = "rgba(238, 248, 246, 0.38)";
  vectorCtx.beginPath();
  vectorCtx.moveTo(pad.left, pad.top);
  vectorCtx.lineTo(pad.left, height - pad.bottom);
  vectorCtx.lineTo(width - pad.right, height - pad.bottom);
  vectorCtx.stroke();

  const refY = yFor(reference);
  vectorCtx.strokeStyle = "rgba(255, 200, 87, 0.90)";
  vectorCtx.lineWidth = 3;
  vectorCtx.setLineDash([12, 8]);
  vectorCtx.beginPath();
  vectorCtx.moveTo(pad.left, refY);
  vectorCtx.lineTo(width - pad.right, refY);
  vectorCtx.stroke();
  vectorCtx.setLineDash([]);

  vectorCtx.strokeStyle = "rgba(72, 214, 200, 0.18)";
  vectorCtx.lineWidth = 3;
  drawStepTrace(values.length - 1);

  vectorCtx.strokeStyle = "#48d6c8";
  vectorCtx.lineWidth = 5;
  drawStepTrace(activeIndex);

  values.forEach((value, idx) => {
    vectorCtx.fillStyle =
      idx === activeIndex ? "#ffc857" : idx < activeIndex ? "#c8f560" : "rgba(200, 245, 96, 0.25)";
    vectorCtx.beginPath();
    vectorCtx.arc(xFor(idx), yFor(value), idx === activeIndex ? 7 : 4, 0, Math.PI * 2);
    vectorCtx.fill();
  });

  vectorCtx.fillStyle = "rgba(238, 248, 246, 0.92)";
  vectorCtx.font = "900 24px Inter, sans-serif";
  vectorCtx.fillText(
    state.mode === "rotation" ? "Accumulated rotation angle" : "Accumulated vectoring angle",
    pad.left,
    32,
  );
  vectorCtx.font = "750 15px Inter, sans-serif";
  vectorCtx.fillStyle = "rgba(255, 200, 87, 0.95)";
  vectorCtx.fillText(
    state.mode === "rotation"
      ? `target = ${radToDeg(reference).toFixed(4)}°`
      : `true input angle = ${radToDeg(reference).toFixed(4)}°`,
    width - pad.right - 230,
    Math.max(26, refY - 10),
  );
  vectorCtx.fillStyle = "rgba(238, 248, 246, 0.86)";
  vectorCtx.fillText(`iteration ${activeStep}: ${radToDeg(activeValue).toFixed(4)}°`, pad.left, height - 22);
  vectorCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  vectorCtx.fillText("iteration", width - 116, height - 22);
  vectorCtx.fillText("angle", 18, pad.top - 18);
}

function drawErrorChart() {
  const { width, height } = resizeCanvas(errorCanvas);
  const pad = { left: 58, right: 24, top: 26, bottom: 42 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const errors = state.rows.map((row) => Math.max(row.error, 1e-8));
  const maxLog = Math.log10(Math.max(...errors));
  const minLog = Math.log10(Math.min(...errors));
  errorCtx.clearRect(0, 0, width, height);
  errorCtx.fillStyle = "#071013";
  errorCtx.fillRect(0, 0, width, height);
  errorCtx.strokeStyle = "rgba(199, 231, 226, 0.14)";
  errorCtx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (h * i) / 4;
    errorCtx.beginPath();
    errorCtx.moveTo(pad.left, y);
    errorCtx.lineTo(width - pad.right, y);
    errorCtx.stroke();
  }
  const xFor = (idx) => pad.left + (w * idx) / Math.max(1, errors.length - 1);
  const yFor = (err) => {
    const t = (Math.log10(err) - minLog) / Math.max(0.0001, maxLog - minLog);
    return pad.top + h - t * h;
  };
  errorCtx.strokeStyle = "#48d6c8";
  errorCtx.lineWidth = 4;
  errorCtx.beginPath();
  errors.forEach((err, idx) => {
    const x = xFor(idx);
    const y = yFor(err);
    if (idx === 0) errorCtx.moveTo(x, y);
    else errorCtx.lineTo(x, y);
  });
  errorCtx.stroke();

  errors.forEach((err, idx) => {
    errorCtx.fillStyle = idx === activeStep ? "#ffc857" : "#c8f560";
    errorCtx.beginPath();
    errorCtx.arc(xFor(idx), yFor(err), idx === activeStep ? 7 : 4, 0, Math.PI * 2);
    errorCtx.fill();
  });

  errorCtx.fillStyle = "rgba(238, 248, 246, 0.86)";
  errorCtx.font = "700 14px Inter, sans-serif";
  errorCtx.fillText("error", 12, pad.top + 8);
  errorCtx.fillText("iteration", width - 96, height - 12);
}

function drawOfdmAxes(ctx, width, height, pad, xLabel, yLabel) {
  ctx.strokeStyle = "rgba(238, 248, 246, 0.34)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, height - pad.bottom);
  ctx.lineTo(width - pad.right, height - pad.bottom);
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, height - pad.bottom);
  ctx.stroke();
  ctx.fillStyle = "rgba(238, 248, 246, 0.82)";
  ctx.font = "800 14px Inter, sans-serif";
  ctx.fillText(yLabel, 18, pad.top + 6);
  ctx.fillText(xLabel, width - pad.right - 96, height - 14);
}

function drawOfdmFrequency() {
  const { width, height } = resizeCanvas(ofdmCanvas);
  const pad = { left: 58, right: 28, top: 34, bottom: 54 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const { bins, nfft, occupied, deltaF } = ofdmState;
  const occupiedSet = new Set(bins);
  const allBins = Array.from({ length: nfft }, (_, index) => index - Math.floor(nfft / 2));
  const minBin = -Math.floor(nfft / 2) - 0.5;
  const maxBin = Math.ceil(nfft / 2) - 0.5;
  const span = maxBin - minBin;
  ofdmCtx.clearRect(0, 0, width, height);
  ofdmCtx.fillStyle = "#071013";
  ofdmCtx.fillRect(0, 0, width, height);
  drawOfdmAxes(ofdmCtx, width, height, pad, "frequency", "|S(f)|");

  const xFor = (bin) => pad.left + ((bin - minBin) / span) * w;
  const yFor = (amp) => pad.top + h - amp * h * 0.82;
  ofdmCtx.strokeStyle = "rgba(199, 231, 226, 0.13)";
  ofdmCtx.lineWidth = 1;
  allBins.forEach((k) => {
    const x = xFor(k);
    ofdmCtx.beginPath();
    ofdmCtx.moveTo(x, pad.top);
    ofdmCtx.lineTo(x, height - pad.bottom);
    ofdmCtx.stroke();
  });

  bins.forEach((bin, index) => {
    const hue = 175 + ((index % 7) - 3) * 13;
    ofdmCtx.strokeStyle = `hsla(${hue}, 78%, 62%, 0.42)`;
    ofdmCtx.lineWidth = 2;
    ofdmCtx.beginPath();
    for (let p = 0; p <= 420; p += 1) {
      const f = minBin + (span * p) / 420;
      const amp = Math.abs(sinc(f - bin));
      const x = xFor(f);
      const y = yFor(amp);
      if (p === 0) ofdmCtx.moveTo(x, y);
      else ofdmCtx.lineTo(x, y);
    }
    ofdmCtx.stroke();
  });

  ofdmCtx.strokeStyle = "rgba(167, 187, 183, 0.55)";
  ofdmCtx.lineWidth = 2;
  allBins
    .filter((bin) => !occupiedSet.has(bin))
    .forEach((bin) => {
      const x = xFor(bin);
      ofdmCtx.beginPath();
      ofdmCtx.moveTo(x, height - pad.bottom + 6);
      ofdmCtx.lineTo(x, height - pad.bottom - 12);
      ofdmCtx.stroke();
    });

  ofdmCtx.strokeStyle = "rgba(255, 200, 87, 0.95)";
  ofdmCtx.lineWidth = 4;
  bins.forEach((bin) => {
    const x = xFor(bin);
    ofdmCtx.beginPath();
    ofdmCtx.moveTo(x, height - pad.bottom + 8);
    ofdmCtx.lineTo(x, height - pad.bottom - 22);
    ofdmCtx.stroke();
  });

  const centerA = xFor(-0.5);
  const centerB = xFor(0.5);
  ofdmCtx.strokeStyle = "#ffc857";
  ofdmCtx.lineWidth = 2;
  ofdmCtx.beginPath();
  ofdmCtx.moveTo(centerA, pad.top + 22);
  ofdmCtx.lineTo(centerB, pad.top + 22);
  ofdmCtx.stroke();
  ofdmCtx.fillStyle = "#ffc857";
  ofdmCtx.font = "900 16px Inter, sans-serif";
  ofdmCtx.fillText(`Δf = ${formatFrequency(deltaF)}`, Math.min(centerA + 8, width - 170), pad.top + 16);
  ofdmCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  ofdmCtx.font = "700 14px Inter, sans-serif";
  const occupancyText = ofdmState.hermitian
    ? `${occupied} occupied carriers, null DC, ${ofdmState.independentCarriers} independent`
    : `${occupied} occupied carriers including DC`;
  ofdmCtx.fillText(occupancyText, pad.left, height - 18);
}

function drawOfdmTime() {
  const { width, height } = resizeCanvas(ofdmCanvas);
  const pad = { left: 58, right: 28, top: 34, bottom: 54 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const { waveform, cp, nfft } = ofdmState;
  const maxAmp = Math.max(1e-6, ...waveform.map((sample) => Math.max(Math.abs(sample.re), Math.abs(sample.im))));
  const mid = pad.top + h / 2;
  const xFor = (idx) => pad.left + (idx / Math.max(1, waveform.length - 1)) * w;
  const yFor = (value) => mid - (value / maxAmp) * h * 0.38;
  ofdmCtx.clearRect(0, 0, width, height);
  ofdmCtx.fillStyle = "#071013";
  ofdmCtx.fillRect(0, 0, width, height);
  drawOfdmAxes(ofdmCtx, width, height, pad, "samples", "I/Q");
  if (cp > 0) {
    ofdmCtx.fillStyle = "rgba(255, 200, 87, 0.14)";
    ofdmCtx.fillRect(pad.left, pad.top, xFor(cp) - pad.left, h);
    ofdmCtx.fillStyle = "#ffc857";
    ofdmCtx.font = "900 15px Inter, sans-serif";
    ofdmCtx.fillText(`cyclic prefix (${cp} samples)`, pad.left + 10, pad.top + 24);
  }
  ofdmCtx.strokeStyle = "rgba(238, 248, 246, 0.2)";
  ofdmCtx.beginPath();
  ofdmCtx.moveTo(pad.left, mid);
  ofdmCtx.lineTo(width - pad.right, mid);
  ofdmCtx.stroke();

  [
    { key: "re", color: "#48d6c8", label: "real part" },
    { key: "im", color: "#ff6b5f", label: "imaginary part" },
  ].forEach((series) => {
    ofdmCtx.strokeStyle = series.color;
    ofdmCtx.lineWidth = 3;
    ofdmCtx.beginPath();
    waveform.forEach((sample, idx) => {
      const x = xFor(idx);
      const y = yFor(sample[series.key]);
      if (idx === 0) ofdmCtx.moveTo(x, y);
      else ofdmCtx.lineTo(x, y);
    });
    ofdmCtx.stroke();
  });
  const usefulStart = xFor(cp);
  ofdmCtx.strokeStyle = "rgba(200, 245, 96, 0.85)";
  ofdmCtx.lineWidth = 2;
  ofdmCtx.setLineDash([6, 6]);
  ofdmCtx.beginPath();
  ofdmCtx.moveTo(usefulStart, pad.top);
  ofdmCtx.lineTo(usefulStart, height - pad.bottom);
  ofdmCtx.stroke();
  ofdmCtx.setLineDash([]);
  ofdmCtx.fillStyle = "#48d6c8";
  ofdmCtx.font = "900 15px Inter, sans-serif";
  ofdmCtx.fillText("real", width - pad.right - 132, pad.top + 22);
  ofdmCtx.fillStyle = "#ff6b5f";
  ofdmCtx.fillText("imaginary", width - pad.right - 84, pad.top + 22);
  ofdmCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  ofdmCtx.font = "700 14px Inter, sans-serif";
  ofdmCtx.fillText(`${nfft} useful samples + ${cp} prefix samples`, pad.left, height - 18);
}

function drawOfdmConstellation() {
  const {width,height} = resizeCanvas(ofdmCanvas);
  OFDMChannelView.draw(ofdmCtx,width,height,ofdmState,"constellation",idealConstellationPoints(ofdmState.constellation));
}

function drawOfdmChannel() {
  const {width,height} = resizeCanvas(ofdmCanvas);
  OFDMChannelView.draw(ofdmCtx,width,height,ofdmState,"channel",[],document.querySelector("#ofdmMagnitudeScale").value);
}

function drawDdsBlock(ctx, x, y, width, height, title, value, detail, color = "#48d6c8") {
  ctx.fillStyle = "rgba(255, 255, 255, 0.055)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(167, 187, 183, 0.95)";
  ctx.font = `800 ${Math.min(12, (width-16)/(title.length*0.65))}px Inter, sans-serif`;
  ctx.fillText(title.toUpperCase(), x + 8, y + 22);
  ctx.fillStyle = "#eef8f6";
  ctx.font = `900 ${Math.min(22, (width-16)/(String(value).length*0.65))}px Inter, sans-serif`;
  ctx.fillText(value, x + 8, y + 54);
  ctx.fillStyle = "#c8f560";
  ctx.font = `750 ${Math.min(13, (width-16)/(detail.length*0.59))}px Inter, sans-serif`;
  ctx.fillText(detail, x + 8, y + 78);
}

function drawDdsArrow(ctx, fromX, fromY, toX, toY) {
  ctx.strokeStyle = "rgba(238, 248, 246, 0.58)";
  ctx.fillStyle = "rgba(238, 248, 246, 0.76)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - 12 * Math.cos(angle - 0.45), toY - 12 * Math.sin(angle - 0.45));
  ctx.lineTo(toX - 12 * Math.cos(angle + 0.45), toY - 12 * Math.sin(angle + 0.45));
  ctx.closePath();
  ctx.fill();
}

function drawDdsDiagram() {
  const { width, height } = resizeCanvas(ddsCanvas);
  const row = ddsState.samples[ddsStep] || ddsState.samples[0];
  const gap = Math.max(10, Math.min(24, width * 0.02));
  const blockW = (width - 48 - 4 * gap) / 5;
  const blockH = 96;
  const startX = 24;
  const y = height * 0.37;
  const blocks = Array.from({ length: 5 }, (_, index) => ({
    x: startX + index * (blockW + gap),
    y,
  }));

  ddsCtx.clearRect(0, 0, width, height);
  ddsCtx.fillStyle = "#071013";
  ddsCtx.fillRect(0, 0, width, height);

  ddsCtx.fillStyle = "rgba(238, 248, 246, 0.92)";
  ddsCtx.font = "900 26px Inter, sans-serif";
  ddsCtx.fillText("Direct Digital Synthesizer", 34, 44);
  ddsCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  ddsCtx.font = "750 15px Inter, sans-serif";
  ddsCtx.fillText(
    `cycle ${row.n} · t = ${formatTime(row.n * ddsState.clockPeriod)} · fout = ${formatFrequency(ddsState.outputFrequency)}`,
    34,
    72,
  );

  drawDdsBlock(
    ddsCtx,
    blocks[0].x,
    y,
    blockW,
    blockH,
    "input",
    unsignedHex(ddsState.phaseIncrement, ddsState.accBits),
    `increment = ${ddsState.phaseIncrement}`,
    "#7cb7ff",
  );
  drawDdsBlock(
    ddsCtx,
    blocks[1].x,
    y,
    blockW,
    blockH,
    "accumulator",
    unsignedHex(row.phase, ddsState.accBits),
    `${ddsState.accBits}-bit phase`,
    "#48d6c8",
  );
  drawDdsBlock(
    ddsCtx,
    blocks[2].x,
    y,
    blockW,
    blockH,
    "quantizer",
    unsignedHex(row.address, ddsState.addressBits),
    `drops ${ddsState.droppedBits} LSBs`,
    "#ffc857",
  );
  drawDdsBlock(
    ddsCtx,
    blocks[3].x,
    y,
    blockW,
    blockH,
    "cos ROM",
    `cos[${row.address}]`,
    `${ddsState.romSize} words`,
    "#c8f560",
  );
  drawDdsBlock(
    ddsCtx,
    blocks[4].x,
    y,
    blockW,
    blockH,
    "output",
    signedHex(row.output, ddsState.romWordBits),
    `${row.output} signed`,
    "#ff6b5f",
  );

  for (let i = 0; i < 4; i += 1) {
    drawDdsArrow(
      ddsCtx,
      blocks[i].x + blockW + 4,
      y + blockH / 2,
      blocks[i + 1].x - 6,
      y + blockH / 2,
    );
  }

  const phaseBarX = 66;
  const phaseBarY = y + blockH + 78;
  const phaseBarW = width - 132;
  const phaseBarH = 24;
  const keptW = phaseBarW * (ddsState.addressBits / ddsState.accBits);
  ddsCtx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ddsCtx.fillRect(phaseBarX, phaseBarY, phaseBarW, phaseBarH);
  ddsCtx.fillStyle = "rgba(72, 214, 200, 0.42)";
  ddsCtx.fillRect(phaseBarX, phaseBarY, keptW, phaseBarH);
  ddsCtx.fillStyle = "rgba(255, 200, 87, 0.35)";
  ddsCtx.fillRect(phaseBarX + keptW, phaseBarY, phaseBarW - keptW, phaseBarH);
  ddsCtx.strokeStyle = "rgba(238, 248, 246, 0.32)";
  ddsCtx.strokeRect(phaseBarX, phaseBarY, phaseBarW, phaseBarH);
  ddsCtx.fillStyle = "#48d6c8";
  ddsCtx.font = "900 13px Inter, sans-serif";
  ddsCtx.fillText(
    `${ddsState.addressBits} address MSBs = ${unsignedHex(row.address, ddsState.addressBits)} (${row.address})`,
    phaseBarX,
    phaseBarY - 10,
  );
  ddsCtx.fillStyle = "#ffc857";
  ddsCtx.fillText(`${ddsState.droppedBits} discarded LSBs = ${row.discarded}`, phaseBarX, phaseBarY + 48);
}

function drawDdsOverview() {
  const { width, height } = resizeCanvas(ddsCanvas);
  const ctx = ddsCtx;
  const row = ddsState.samples[ddsStep] || ddsState.samples[0];
  const { accBits: N, addressBits: P, romWordBits: M } = ddsState;
  ctx.fillStyle = "#071013";
  ctx.fillRect(0, 0, width, height);
  const text = (value, x, y, color = "#eef8f6", size = 14) => {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px Inter, sans-serif`;
    ctx.fillText(value, x, y);
  };
  const narrow = width < 600;
  const gap = 12;
  const bw = (width - 32 - gap * 3) / 4;
  const labels = ["Δθ", "acc", "P MSBs", "cos ROM → y[n]"];
  const values = [ddsState.phaseIncrement, row.phase, row.address, row.output];
  const details = [`N = ${N}`, `N = ${N}`, `P = ${P}`, `M = ${M}`];
  for (let i = 0; i < 4; i++) {
    const x = 16 + i * (bw + gap);
    ctx.strokeStyle = i === 2 ? "#ffc857" : "#48d6c8";
    ctx.strokeRect(x, 16, bw, 86);
    text(labels[i], x + 7, 36, "#a7bbb7", narrow ? 11 : 14);
    text(String(values[i]), x + 7, 63, i === 2 ? "#ffc857" : "#eef8f6", narrow ? 16 : 21);
    text(details[i], x + 7, 88, "#a7bbb7", 12);
    if (i < 3) drawDdsArrow(ctx, x + bw, 59, x + bw + gap, 59);
  }
  // Feedback makes the modular accumulator explicit.
  const ax = 16 + bw + gap;
  ctx.strokeStyle = "#48d6c8";
  ctx.beginPath(); ctx.moveTo(ax + bw * .8, 102); ctx.lineTo(ax + bw * .8, 114);
  ctx.lineTo(ax + bw * .2, 114); ctx.lineTo(ax + bw * .2, 102); ctx.stroke();
  const top = 150;
  const circleWidth = narrow ? width : width * .37;
  const radius = Math.min(circleWidth * .31, narrow ? 76 : (height - top - 72) * .38);
  const cx = circleWidth / 2;
  const cy = top + radius + 10;
  const fullPhase = 2 * Math.PI * row.phase / 2 ** N;
  const truncatedPhase = 2 * Math.PI * row.address / 2 ** P;
  text(`acc · 2^P = ${ddsState.romSize} sectors`, 16, top - 10, "#a7bbb7", 13);
  ctx.strokeStyle = "rgba(199,231,226,.5)";
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 2 * Math.PI); ctx.stroke();
  const ticks = Math.min(ddsState.romSize, 256);
  for (let i = 0; i < ticks; i++) {
    const a = i * 2 * Math.PI / ticks;
    ctx.beginPath(); ctx.moveTo(cx + (radius - 5) * Math.cos(a), cy - (radius - 5) * Math.sin(a));
    ctx.lineTo(cx + radius * Math.cos(a), cy - radius * Math.sin(a)); ctx.stroke();
  }
  for (const [phase, color, filled] of [[fullPhase, "#48d6c8", false], [truncatedPhase, "#ffc857", true]]) {
    const x = cx + radius * Math.cos(phase), y = cy - radius * Math.sin(phase);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = filled ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, filled ? 4 : 7, 0, 2 * Math.PI);
    if (filled) ctx.fill(); else ctx.stroke();
  }
  ctx.lineWidth = 1;
  text("True phase", 16, cy + radius + 24, "#48d6c8", 12);
  text("Truncated to P bits", 16, cy + radius + 43, "#ffc857", 12);
  const left = narrow ? 46 : circleWidth + 34;
  const right = width - 18;
  const plotTop = narrow ? cy + radius + 85 : top + 12;
  const plotBottom = height - 50;
  const mid = (plotTop + plotBottom) / 2;
  const amp = (plotBottom - plotTop) * .44;
  const f = Math.max(1e-12, Math.min(ddsState.normalizedFrequency, 1 - ddsState.normalizedFrequency));
  const span = Math.max(1, Math.min(ddsState.samples.length - 1, 5 / f));
  const start = Math.max(0, row.n - Math.floor(span * .8));
  const xFor = n => left + (n - start) / span * (right - left);
  const yFor = v => mid - v * amp;
  ctx.strokeStyle = "rgba(199,231,226,.45)";
  ctx.beginPath(); ctx.moveTo(left, plotTop); ctx.lineTo(left, plotBottom);
  ctx.moveTo(left, mid); ctx.lineTo(right, mid); ctx.stroke();
  text("y[n]", left, plotTop - 12);
  text("n", right - 8, mid + 20, "#a7bbb7", 13);
  ctx.strokeStyle = "rgba(199,231,226,.3)";
  ctx.beginPath();
  for (let p = 0; p <= 600; p++) {
    const n = start + span * p / 600;
    const y = yFor(Math.cos(2 * Math.PI * ddsState.normalizedFrequency * n));
    if (p === 0) ctx.moveTo(xFor(n), y); else ctx.lineTo(xFor(n), y);
  }
  ctx.stroke();
  const first = Math.ceil(start), last = Math.min(row.n, Math.floor(start + span));
  const stride = Math.max(1, Math.ceil((last - first) / 200));
  for (let n = first; n <= last; n++) {
    if ((n - first) % stride && n !== row.n) continue;
    const sample = ddsState.samples[n];
    const x = xFor(n), y = yFor(sample.normalized);
    ctx.strokeStyle = ctx.fillStyle = n === row.n ? "#ffc857" : "#48d6c8";
    ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x, y); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, n === row.n ? 5 : 3, 0, 2 * Math.PI); ctx.fill();
  }
  text(`n = ${row.n} · y[n] = ${row.normalized.toFixed(4)}`, left, height - 25, "#ffc857", 12);
  text(`t = ${formatTime(row.n * ddsState.clockPeriod)}`, 16, height - 6, "#a7bbb7", 12);
}

function drawDdsTime() {
  const { width, height } = resizeCanvas(ddsCanvas);
  const pad = { left: 60, right: 30, top: 42, bottom: 58 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  const sinePeriodSamples = 1 / ddsState.normalizedFrequency;
  const displayCount = Math.min(ddsState.samples.length, Math.max(2, Math.ceil(sinePeriodSamples * 5)));
  const samples = ddsState.samples.slice(0, displayCount);
  const visibleStep = Math.min(ddsStep, samples.length - 1);
  const totalTime = (samples.length - 1) * ddsState.clockPeriod;
  const xFor = (idx) => pad.left + (w * idx) / Math.max(1, samples.length - 1);
  const yFor = (value) => pad.top + h / 2 - value * h * 0.42;
  ddsCtx.clearRect(0, 0, width, height);
  ddsCtx.fillStyle = "#071013";
  ddsCtx.fillRect(0, 0, width, height);
  ddsCtx.strokeStyle = "rgba(199, 231, 226, 0.14)";
  ddsCtx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (h * i) / 4;
    ddsCtx.beginPath();
    ddsCtx.moveTo(pad.left, y);
    ddsCtx.lineTo(width - pad.right, y);
    ddsCtx.stroke();
  }
  ddsCtx.strokeStyle = "rgba(238, 248, 246, 0.34)";
  ddsCtx.beginPath();
  ddsCtx.moveTo(pad.left, pad.top);
  ddsCtx.lineTo(pad.left, height - pad.bottom);
  ddsCtx.lineTo(width - pad.right, height - pad.bottom);
  ddsCtx.stroke();
  ddsCtx.strokeStyle = "#48d6c8";
  ddsCtx.lineWidth = 4;
  ddsCtx.beginPath();
  samples.forEach((sample, idx) => {
    const x = xFor(idx);
    const y = yFor(sample.normalized);
    if (idx === 0) ddsCtx.moveTo(x, y);
    else ddsCtx.lineTo(x, y);
  });
  ddsCtx.stroke();
  const markerStep = Math.max(1, Math.ceil(samples.length / 512));
  samples.forEach((sample, idx) => {
    if (idx % markerStep !== 0 && idx !== ddsStep) return;
    ddsCtx.fillStyle = idx === visibleStep ? "#ffc857" : "rgba(200, 245, 96, 0.55)";
    ddsCtx.beginPath();
    ddsCtx.arc(xFor(idx), yFor(sample.normalized), idx === visibleStep ? 7 : 3.5, 0, Math.PI * 2);
    ddsCtx.fill();
  });
  const row = samples[visibleStep] || samples[0];
  ddsCtx.font = "750 15px Inter, sans-serif";
  ddsCtx.fillStyle = "#ffc857";
  ddsCtx.fillText(`t = ${formatTime(row.n * ddsState.clockPeriod)} · sample ${row.n}: ${row.output}`, pad.left, height - 20);
  ddsCtx.fillStyle = "rgba(167, 187, 183, 0.95)";
  ddsCtx.fillText(`time (${formatTime(totalTime)}, max 5 sine periods)`, width - 286, height - 20);
  ddsCtx.fillText("output", 12, pad.top - 16);
}

function drawDdsSpectrum() {
  const {width, height} = resizeCanvas(ddsCanvas);
  const pad = {left: 65, right: 25, top: 62, bottom: 72};
  const w = width - pad.left - pad.right, h = height - pad.top - pad.bottom;
  const {db, carrier, spur, largestSpur} = ddsState.spectrum;
  const floor = -120;
  const xFor = i => pad.left + w * i / (db.length - 1);
  const yFor = value => pad.top + h * Math.max(0, Math.min(1, value / floor));
  ddsCtx.fillStyle = "#071013"; ddsCtx.fillRect(0, 0, width, height);
  ddsCtx.font = "700 12px Inter, sans-serif";
  for (let value = 0; value >= floor; value -= 20) {
    const y = yFor(value);
    ddsCtx.strokeStyle = "rgba(199,231,226,.14)";
    ddsCtx.beginPath(); ddsCtx.moveTo(pad.left, y); ddsCtx.lineTo(width-pad.right, y); ddsCtx.stroke();
    ddsCtx.fillStyle = "#a7bbb7"; ddsCtx.fillText(`${value}`, 20, y+4);
  }
  // Preserve the largest line in every display pixel; never skip a narrow spur.
  const columns = Math.max(1, Math.floor(w));
  const peaks = new Array(columns).fill(floor);
  db.forEach((value, i) => {const p = Math.min(columns-1, Math.floor(i * columns / db.length)); peaks[p] = Math.max(peaks[p], value);});
  ddsCtx.strokeStyle = "#48d6c8"; ddsCtx.lineWidth = 1;
  peaks.forEach((value, i) => {ddsCtx.beginPath(); ddsCtx.moveTo(pad.left+i, yFor(floor)); ddsCtx.lineTo(pad.left+i, yFor(value)); ddsCtx.stroke();});
  for (const [idx, color] of [[carrier,"#ffc857"],[spur,"#ff6b5f"]]) {
    if (idx < 0 || (idx === spur && largestSpur < -180)) continue;
    ddsCtx.strokeStyle = color; ddsCtx.lineWidth = 3;
    ddsCtx.beginPath(); ddsCtx.moveTo(xFor(idx),yFor(floor)); ddsCtx.lineTo(xFor(idx),yFor(db[idx])); ddsCtx.stroke();
    ddsCtx.fillStyle = color; ddsCtx.beginPath(); ddsCtx.arc(xFor(idx),yFor(db[idx]),4,0,2*Math.PI); ddsCtx.fill();
  }
  ddsCtx.font = "750 13px Inter, sans-serif";
  ddsCtx.fillStyle = "#ffc857";
  ddsCtx.fillText(`Carrier · ${formatFrequency(carrier * ddsState.clockFrequency / ddsState.sampleCount)}`, pad.left, 22);
  ddsCtx.fillStyle = "#ff6b5f";
  ddsCtx.fillText(largestSpur > -180 ? `Largest spur · ${largestSpur.toFixed(1)} dBc · ${formatFrequency(spur * ddsState.clockFrequency / ddsState.sampleCount)}` : "No spur above numerical floor", pad.left, 43);
  ddsCtx.fillStyle = "#a7bbb7";
  for (let tick = 0; tick <= 4; tick++) {
    const x = pad.left+w*tick/4;
    ddsCtx.textAlign = tick === 0 ? "left" : tick === 4 ? "right" : "center";
    ddsCtx.fillText(formatFrequency(ddsState.clockFrequency*tick/8),x,height-pad.bottom+23);
  }
  ddsCtx.textAlign = "left";
  ddsCtx.fillText("dBc",15, pad.top-14);
  ddsCtx.fillText(`FFT ${ddsState.sampleCount} · ${ddsState.coherent ? "coherent sampling" : "Blackman–Harris window"}`,pad.left,height-20);
}

function renderTable() {
  outputs.iterationTable.innerHTML = state.rows
    .map(
      (row) => `<tr class="${row.i === activeStep ? "active-row" : ""}">
        <td>${row.i}</td>
        <td>${row.d > 0 ? "+1" : row.d < 0 ? "-1" : "0"}</td>
        <td>${row.x.toFixed(5)}</td>
        <td>${row.y.toFixed(5)}</td>
        <td>${radToDeg(row.z).toFixed(4)}°</td>
        <td>${row.error.toExponential(2)}</td>
      </tr>`,
    )
    .join("");
}

function busChip(label, value, info, extra = "") {
  const isAngle = label.startsWith("z_");
  const isLut = label.startsWith("LUT");
  const helpKey = isLut ? "busLut" : isAngle ? "busAngle" : "busData";
  return `<div class="bus-chip ${isAngle ? "angle" : ""} ${isLut ? "lut" : ""}" data-help="${helpKey}" tabindex="0" title="${info.binary}">
    <span>${label}</span>
    <strong>${value}</strong>
    <code>${info.hex} · ${info.raw}</code>
    ${extra ? `<code>${extra}</code>` : ""}
  </div>`;
}

function renderBusDiagram() {
  const stage = Math.min(activeStep, state.iterations - 1);
  const input = state.rows[stage];
  const output = state.rows[stage + 1] || input;
  const decision = output.d;
  const dataFrac = state.fractionalBits + 2;
  const dataWidth = state.wordLength + 4;
  const angleFrac = state.lutWidth - 1;
  const angleWidth = state.lutWidth;
  const atanValue = state.table[stage] * Math.PI / 2 ** (state.lutWidth - 1);
  const shiftedX = Math.floor(input.rawX / 2 ** stage) / 2 ** dataFrac;
  const shiftedY = Math.floor(input.rawY / 2 ** stage) / 2 ** dataFrac;
  const xInfo = fixedInfo(input.x, dataFrac, dataWidth);
  const yInfo = fixedInfo(input.y, dataFrac, dataWidth);
  const zInfo = fixedInfo(input.z / Math.PI, angleFrac, angleWidth);
  const atanInfo = fixedInfo(atanValue / Math.PI, angleFrac, angleWidth);
  const outXInfo = fixedInfo(output.x, dataFrac, dataWidth);
  const outYInfo = fixedInfo(output.y, dataFrac, dataWidth);
  const outZInfo = fixedInfo(output.z / Math.PI, angleFrac, angleWidth);

  outputs.busDiagram.innerHTML = `
    ${busChip(`x_${stage}`, input.x.toFixed(5), xInfo, xInfo.q)}
    ${busChip(`y_${stage}`, input.y.toFixed(5), yInfo, yInfo.q)}
    ${busChip(`z_${stage}`, `${radToDeg(input.z).toFixed(4)}°`, zInfo, `${zInfo.q} × π`)}
    <div class="datapath-core">
      <div class="datapath-block" data-help="busShift" tabindex="0">
        <span>x shifter >>> ${stage}</span>
        <strong>${shiftedX.toFixed(5)}</strong>
        <code>${fixedInfo(shiftedX, dataFrac, dataWidth).hex}</code>
      </div>
      <div class="datapath-block" data-help="busDecision" tabindex="0">
        <span>d_${stage}</span>
        <strong>${decision > 0 ? "+1" : decision < 0 ? "-1" : "0"}</strong>
        <code>${state.mode === "rotation" ? "sign(z_i)" : "+1 if y_i < 0"}</code>
      </div>
      <div class="datapath-block" data-help="busShift" tabindex="0">
        <span>y shifter >>> ${stage}</span>
        <strong>${shiftedY.toFixed(5)}</strong>
        <code>${fixedInfo(shiftedY, dataFrac, dataWidth).hex}</code>
      </div>
    </div>
    ${busChip(`LUT atan(${stage})`, `${radToDeg(atanValue).toFixed(4)}°`, atanInfo, `${atanInfo.q} × π`)}
    ${busChip(`x_${stage + 1}`, output.x.toFixed(5), outXInfo, outXInfo.q)}
    ${busChip(`y_${stage + 1}`, output.y.toFixed(5), outYInfo, outYInfo.q)}
    ${busChip(`z_${stage + 1}`, `${radToDeg(output.z).toFixed(4)}°`, outZInfo, `${outZInfo.q} × π`)}
    <p class="datapath-note">${
      state.architecture === "pipeline"
        ? `This block shows elementary cell ${stage}: the pipeline architecture instantiates and connects ${state.iterations} cells like this.`
        : `This block represents one reused elementary cell: adders, shifters, and LUT entry ${stage} are selected over ${state.iterations} cycles.`
    }</p>
  `;
}

function renderMetrics() {
  const row = frames[activeStep] || frames[0];
  const angleError =
    state.mode === "rotation"
      ? Math.abs(radToDeg(row.z))
      : Math.abs(radToDeg(Math.atan2(Math.sin(Math.atan2(state.y0, state.x0) - row.z), Math.cos(Math.atan2(state.y0, state.x0) - row.z))));
  const vectorError =
    state.mode === "rotation"
      ? Math.hypot(row.x - state.idealRotated.x, row.y - state.idealRotated.y)
      : Math.abs(row.y);
  outputs.metricIteration.textContent = `${activeStep} / ${state.iterations}`;
  outputs.metricAngleError.textContent = `${angleError.toFixed(5)}°`;
  outputs.metricVectorError.textContent = vectorError.toExponential(2);
  outputs.metricGain.textContent = (1 / state.k).toFixed(5);
}

function downloadTeaching(lab, kind) {
  const current = lab === "dds" ? ddsState : state;
  const generated = current.generated || (current.generated = TeachingVHDL[lab](current));
  const blob = new Blob([generated[kind]], {type: "text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = kind === "tb" ? generated.tbFilename : generated.filename;
  anchor.hidden = true;
  document.body.append(anchor);
  anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function renderVhdl() {
  if (state.generated) return;
  state.generated = TeachingVHDL.cordic(state);
  outputs.vhdlCode.textContent = state.generated.source;
  document.querySelector("#cordicTbCode").textContent = state.generated.tb;
  document.querySelector("#vhdlCaption").textContent = `${state.mode} · ${state.architecture} · ${state.iterations + 1}-clock latency · x/y internal (${state.wordLength + 4},${state.fractionalBits + 2}), output (${state.wordLength + 2},${state.fractionalBits}) · angle internal ${state.lutWidth} bits, output ${state.lutWidth - 2} bits. Core includes gain K; rotation plots pre-scale x/y by 1/K. Pre-rotation covers all quadrants.`;
}

function renderDdsVhdl() {
  if (ddsState.generated) return;
  ddsState.generated = TeachingVHDL.dds(ddsState);
  ddsOutputs.vhdlCode.textContent = ddsState.generated.source;
  document.querySelector("#ddsTbCode").textContent = ddsState.generated.tb;
  document.querySelector("#ddsVhdlCaption").textContent = `N = ${ddsState.accBits}, P = ${ddsState.addressBits}, M = ${ddsState.romWordBits} · literal cosine ROM · one-clock phase-to-output latency. The diagram pairs each ROM address with the sample registered at the next edge.`;
}

function renderDds() {
  const sp = ddsState.spectrum;
  document.querySelector("#ddsLargestSpur").textContent = sp.largestSpur > -180 ? `${sp.largestSpur.toFixed(1)} dBc` : "Below numerical floor";
  document.querySelector("#ddsSpurRule").textContent = `≈ −${(6.02 * ddsState.addressBits).toFixed(1)} dBc`;
  document.querySelector("#ddsAmplitudeSnr").textContent = `≈ ${(6.02 * ddsState.romWordBits + 1.76).toFixed(1)} dB SNR`;
  document.querySelector("#ddsResolution").textContent = ddsState.resolution < 1 ? `${ddsState.resolution.toPrecision(4)} Hz` : formatFrequency(ddsState.resolution);
  document.querySelector("#ddsSpectrumNote").textContent = `${!ddsState.coherent && Math.min(ddsState.normalizedFrequency, 1-ddsState.normalizedFrequency)*ddsState.sampleCount < 6 ? "Carrier too close to DC to resolve spurs reliably at this FFT length. " : ""}${ddsState.sampleCount} samples · ${ddsState.coherent ? "coherent FFT (no window)" : "Blackman–Harris window; carrier main lobe excluded from the spur search, nearby spurs may be unresolved"}. ${ddsState.truncationSpurs ? "Phase truncation is active." : "No phase-truncation spurs: all discarded bits stay zero; amplitude-quantization spurs may remain."} Rules of thumb are approximate; amplitude SNR is not a per-bin floor.`;
  const row = ddsState.samples[ddsStep] || ddsState.samples[0];
  ddsOutputs.clockFrequency.textContent = `${ddsState.clockFrequencyMhz.toFixed(3)} MHz`;
  ddsOutputs.phaseIncrement.textContent = ddsState.phaseIncrement;
  ddsOutputs.accBits.textContent = `${ddsState.accBits} bits`;
  ddsOutputs.droppedBits.textContent = `${ddsState.droppedBits} bits`;
  ddsOutputs.romWordBits.textContent = `${ddsState.romWordBits} bits`;
  ddsOutputs.metricFrequency.textContent = formatFrequency(ddsState.outputFrequency);
  ddsOutputs.metricTime.textContent = formatTime(row.n * ddsState.clockPeriod);
  ddsOutputs.metricAddress.textContent = unsignedHex(row.address, ddsState.addressBits);
  ddsOutputs.metricOutput.textContent = `${row.output}`;
  ddsOutputs.runStatus.textContent = "Model updated";
  ddsOutputs.stageTitle.textContent =
    ddsView === "diagram" ? "DDS · phase and output" : "DDS spectrum";
  ddsOutputs.stageSubtitle.textContent =
    ddsView === "diagram"
      ? "Δθ → acc (N bits) → P MSBs → cosine ROM (M bits) → y[n]"
      : ddsView === "time"
        ? "The cosine ROM output is plotted over time; the highlighted sample follows the simulation clock."
        : "The FFT magnitude reveals the fundamental tone and quantization or phase-truncation spurs.";
  ddsViewTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.ddsView === ddsView));
  if (activeLab === "dds") {
    if (ddsView === "diagram") drawDdsOverview();
    else drawDdsSpectrum();
  }
  renderDdsVhdl();
}

function renderLabels() {
  outputs.iterations.textContent = state.iterations;
  outputs.wordLength.textContent = `${state.wordLength} bits`;
  outputs.fractionalBits.textContent = state.fractionalBits;
  outputs.lutWidth.textContent = `${state.lutWidth} bits`;
  outputs.angle.textContent = `${state.angleDeg}°`;
  angleControl.hidden = state.mode !== "rotation";
  controls.angle.disabled = state.mode !== "rotation";
  outputs.runStatus.textContent = "Model updated";
  outputs.stageTitle.textContent =
    cordicView === "vector"
      ? state.mode === "rotation"
        ? "Step-by-step rotation"
        : "Step-by-step vectoring"
      : "Angle steps over iterations";
  outputs.stageSubtitle.textContent =
    cordicView === "vector"
      ? state.mode === "rotation"
        ? "The vector approaches the requested angle using only additions, subtractions, and shifts."
        : "The uncompensated vector grows toward K·|v₀| while y approaches zero and z accumulates the phase."
      : state.mode === "rotation"
        ? "The staircase shows the accumulated microrotation angle converging to the target angle."
        : "The staircase shows the accumulated angle converging to the input vector phase.";
  tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === state.mode));
  cordicViewTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.cordicView === cordicView));
}

function renderOfdm() {
  ofdmOutputs.occupied.textContent = ofdmState.occupied;
  ofdmOutputs.sampleRate.textContent = formatFrequency(ofdmState.sampleRate);
  ofdmOutputs.cp.textContent = ofdmState.cp;
  ofdmOutputs.snr.textContent = `${ofdmState.snrDb} dB`;
  ofdmOutputs.deltaF.textContent = formatFrequency(ofdmState.deltaF);
  ofdmOutputs.usefulTime.textContent = formatTime(ofdmState.usefulTime);
  ofdmOutputs.symbolTime.textContent = formatTime(ofdmState.symbolTime);
  ofdmOutputs.bitrate.textContent = formatBitrate(ofdmState.bitrate);
  const m = ofdmState.channelResult;
  document.querySelector("#ofdmChannelDisplay").hidden = ofdmView !== "channel";
  ofdmControls.snr.disabled = !ofdmControls.noise.checked;
  const isRayleigh = ofdmControls.channel.value === "rayleigh";
  ofdmControls.delay.disabled = ofdmControls.channel.value === "ideal";
  [ofdmControls.amplitude,ofdmControls.phase].forEach(c=>c.disabled=ofdmControls.channel.value !== "echo");
  [ofdmControls.paths,ofdmControls.decay].forEach(c=>c.disabled=!isRayleigh);
  document.querySelector("#ofdmEchoControls").hidden = ofdmControls.channel.value !== "echo";
  document.querySelector("#ofdmRayleighControls").hidden = !isRayleigh;
  document.querySelector("#ofdmDelayLabel").textContent = isRayleigh ? "Maximum excess delay" : "Echo excess delay";
  document.querySelector("#ofdmPathsOut").textContent = `${ofdmControls.paths.value} ${Number(ofdmControls.paths.value) === 1 ? "path" : "paths"}`;
  document.querySelector("#ofdmDecayOut").textContent = `${ofdmControls.decay.value} dB end-to-start`;
  document.querySelector("#ofdmRealization").textContent = `New realization · #${ofdmChannelSeed}`;
  document.querySelector("#ofdmDelayOut").textContent = `${ofdmControls.delay.value} samples · ${(Number(ofdmControls.delay.value)/ofdmState.sampleRate*1e6).toFixed(2)} µs`;
  document.querySelector("#ofdmEchoAmplitudeOut").textContent = `${Number(ofdmControls.amplitude.value).toFixed(2)} × main`;
  document.querySelector("#ofdmEchoPhaseOut").textContent = `${ofdmControls.phase.value}°`;
  ofdmOutputs.runStatus.textContent = m.maxDelay <= ofdmState.cp ? "CP covers channel" : "CP too short";
  const fmt = value => value === null ? "undefined (channel null)" : `${(100*value).toFixed(2)} %`;
  document.querySelector("#ofdmChannelStatus").textContent =
    (isRayleigh ? `Rayleigh #${ofdmChannelSeed} · ${m.taps.length} ${m.taps.length === 1 ? "path" : "paths"} · total path power ${m.taps.reduce((p,t)=>p+t.re*t.re+t.im*t.im,0).toFixed(2)} · ` : "") +
    `CP ${ofdmState.cp} / delay ${m.maxDelay} samples · EVM before ${fmt(m.evmBefore)} / after ZF ${fmt(m.evmAfter)} · min |Hₖ| ${m.minGain.toFixed(3)}.` +
    (m.maxDelay > ofdmState.cp ? (" Insufficient CP: residual ISI and ICI remain after one-tap equalization." + (ofdmControls.noise.checked ? " Uncheck Add receiver AWGN to isolate them from noise." : " AWGN is disabled: the remaining spread is channel interference.")) : " CP covers delay: one-tap equalization removes channel distortion except at nulls.") +
    (m.erased ? ` ${m.erased} points omitted at channel nulls; those carriers are unrecoverable.` : m.minGain < .1 ? " Deep fading: ZF strongly amplifies noise." : "");
  const views = {
    frequency:["OFDM subcarrier spectrum",ofdmState.hermitian ? "Positive carriers contain data; negative conjugates produce a real transmitted waveform." : "Transmitted subcarriers: sinc zeros coincide with adjacent carrier centres; DC is occupied."],
    time:["Transmitted OFDM symbol","The highlighted prefix copies the end of the useful symbol. Reception uses a continuous sequence of 65 symbols."],
    channel:["Multipath channel",`CP versus excess delay; channel magnitude in ${document.querySelector("#ofdmMagnitudeScale").value === "db" ? "dB" : "linear scale"}. Yellow dots mark occupied subcarriers.`],
    constellation:["Before and after channel equalization","Same received symbols, identical fixed axes. ZF uses the known channel: X̂ₖ = Yₖ/Hₖ. Deep fades amplify noise."]
  };
  [ofdmOutputs.stageTitle.textContent,ofdmOutputs.stageSubtitle.textContent] = views[ofdmView];
  ofdmCanvas.setAttribute("role", "img");
  ofdmCanvas.setAttribute("aria-label", `${views[ofdmView].join(". ")} ${document.querySelector("#ofdmChannelStatus").textContent}`);
  ofdmViewTabs.forEach(tab=>tab.classList.toggle("active",tab.dataset.ofdmView===ofdmView));
  if(activeLab === "ofdm") {
    if(ofdmView === "frequency") drawOfdmFrequency();
    else if(ofdmView === "time") drawOfdmTime();
    else if(ofdmView === "channel") drawOfdmChannel();
    else drawOfdmConstellation();
  }
}

function renderAll() {
  renderLabels();
  if (cordicView === "vector") drawVectorScene();
  else drawCordicAngleSteps();
  drawErrorChart();
  renderBusDiagram();
  renderTable();
  renderMetrics();
  renderVhdl();
}

function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

function setMode(mode) {
  cordicMode = mode;
  activeStep = 0;
  simulate();
}

function applyControlDefaults(controlGroup, defaults) {
  Object.entries(defaults).forEach(([key, value]) => {
    const control = controlGroup[key];
    if (!control) return;
    if (control.type === "checkbox") control.checked = value;
    else control.value = value;
  });
}

function labFromHash() {
  const lab = window.location.hash.slice(1).toLowerCase();
  return Object.hasOwn(labViews, lab) ? lab : "ofdm";
}

function setLab(lab) {
  activeLab = lab;
  labTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.lab === lab));
  Object.entries(labViews).forEach(([name, view]) => {
    view.hidden = name !== lab;
    view.classList.toggle("active", name === lab);
  });
  if (lab === "cordic") renderAll();
  if (lab === "ofdm") renderOfdm();
  if (lab === "dds") renderDds();
  if (lab === "fir") window.FIRLab.render();
  if (lab === "fixed") window.FixedLab.render();
  if (lab === "pipeline") window.PipelineLab.render();
}

Object.values(controls).forEach((control) => {
  control.addEventListener("input", () => {
    activeStep = 0;
    simulate();
  });
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
});

cordicViewTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    cordicView = tab.dataset.cordicView;
    renderAll();
  });
});

labTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const hash = `#${tab.dataset.lab}`;
    if (window.location.hash === hash) setLab(tab.dataset.lab);
    else window.location.hash = hash;
  });
});

Object.values(ofdmControls).forEach((control) => {
  control.addEventListener("input", simulateOfdm);
});

Object.values(ddsControls).forEach((control) => {
  control.addEventListener("input", () => {
    ddsStep = 0;
    simulateDds();
  });
});

document.querySelector("#ofdmMagnitudeScale").addEventListener("change", renderOfdm);

ofdmViewTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    ofdmView = tab.dataset.ofdmView;
    renderOfdm();
  });
});

ddsViewTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    ddsView = tab.dataset.ddsView;
    renderDds();
  });
});

resetButtons.cordic.addEventListener("click", () => {
  applyControlDefaults(controls, defaultControls.cordic);
  cordicMode = "rotation";
  activeStep = 0;
  simulate();
});

document.querySelector("#ofdmRealization").addEventListener("click", () => {
  ofdmChannelSeed += 1;
  simulateOfdm();
});

resetButtons.ofdm.addEventListener("click", () => {
  ofdmChannelSeed = 1;
  document.querySelector("#ofdmMagnitudeScale").value = "db";
  // Restore range bounds before values, so a previously smaller FFT/delay cannot clamp defaults.
  ofdmControls.cp.max = defaultControls.ofdm.nfft / 2;
  ofdmControls.occupied.min = 3;
  ofdmControls.occupied.max = defaultControls.ofdm.nfft - 1;
  ofdmControls.occupied.step = 2;
  ofdmControls.paths.min = 2;
  ofdmControls.paths.max = Math.min(12, defaultControls.ofdm.delay + 1);
  applyControlDefaults(ofdmControls, defaultControls.ofdm);
  simulateOfdm();
});

resetButtons.dds.addEventListener("click", () => {
  ddsControls.droppedBits.min = 0;
  ddsControls.droppedBits.max = 30;
  applyControlDefaults(ddsControls, defaultControls.dds);
  ddsStep = 0;
  simulateDds();
});

function showHelp(helpKey) {
  const item = help[helpKey];
  if (!item) return;
  outputs.helpTitle.textContent = item.title;
  outputs.helpText.textContent = item.text;
}

function showOfdmHelp(helpKey) {
  const item = ofdmHelp[helpKey];
  if (!item) return;
  ofdmOutputs.helpTitle.textContent = item.title;
  ofdmOutputs.helpText.textContent = item.text;
}

function showDdsHelp(helpKey) {
  const item = ddsHelp[helpKey];
  if (!item) return;
  ddsOutputs.helpTitle.textContent = item.title;
  ddsOutputs.helpText.textContent = item.text;
}

function showActiveLabHelp(helpKey) {
  if (activeLab === "ofdm" && window.ICIExperiment?.isActive()) {
    const item = labHelp[helpKey];
    if (item) window.ICIExperiment.showHelp([item.title, item.text]);
    return;
  }
  if (activeLab === "pipeline") {
    const item = labHelp[helpKey];
    if (item) window.PipelineLab.showHelp([item.title, item.text]);
    return;
  }
  if (activeLab === "fixed") { window.FixedLab.showHelp(); return; }
  if (activeLab === "fir") { window.FIRLab.showHelp(); return; }
  const item = labHelp[helpKey];
  if (!item) return;
  if (activeLab === "cordic") {
    outputs.helpTitle.textContent = item.title;
    outputs.helpText.textContent = item.text;
  } else if (activeLab === "ofdm") {
    ofdmOutputs.helpTitle.textContent = item.title;
    ofdmOutputs.helpText.textContent = item.text;
  } else {
    ddsOutputs.helpTitle.textContent = item.title;
    ddsOutputs.helpText.textContent = item.text;
  }
}

document.addEventListener("mouseover", (event) => {
  const labNode = event.target.closest("[data-lab-help]");
  if (labNode) showActiveLabHelp(labNode.dataset.labHelp);
  const node = event.target.closest("[data-help]");
  if (node) showHelp(node.dataset.help);
  const ofdmNode = event.target.closest("[data-ofdm-help]");
  if (ofdmNode) showOfdmHelp(ofdmNode.dataset.ofdmHelp);
  const ddsNode = event.target.closest("[data-dds-help]");
  if (ddsNode) showDdsHelp(ddsNode.dataset.ddsHelp);
});

document.addEventListener("focusin", (event) => {
  const labNode = event.target.closest("[data-lab-help]");
  if (labNode) showActiveLabHelp(labNode.dataset.labHelp);
  const node = event.target.closest("[data-help]");
  if (node) showHelp(node.dataset.help);
  const ofdmNode = event.target.closest("[data-ofdm-help]");
  if (ofdmNode) showOfdmHelp(ofdmNode.dataset.ofdmHelp);
  const ddsNode = event.target.closest("[data-dds-help]");
  if (ddsNode) showDdsHelp(ddsNode.dataset.ddsHelp);
});

function toggleCordicPlayback() {
  playing = !playing;
  if (playing) ensureAudioContext();
  outputs.playPause.textContent = playing ? "Ⅱ" : "▶";
}

function toggleDdsPlayback() {
  ddsPlaying = !ddsPlaying;
  if (ddsPlaying) ensureAudioContext();
  ddsOutputs.playPause.textContent = ddsPlaying ? "Ⅱ" : "▶";
}

outputs.playPause.addEventListener("click", toggleCordicPlayback);

ddsOutputs.playPause.addEventListener("click", toggleDdsPlayback);

document.addEventListener("keydown", (event) => {
  if (event.code !== "Space") return;
  const editable = event.target.closest("input, select, textarea, button");
  if (editable) return;
  event.preventDefault();
  if (activeLab === "cordic") toggleCordicPlayback();
  if (activeLab === "dds") toggleDdsPlayback();
});

function tick(now) {
  if (playing && now - lastFrame > animationIntervalMs) {
    activeStep = activeStep >= state.iterations ? 0 : activeStep + 1;
    lastFrame = now;
    playIterationTick();
    renderAll();
  }
  if (ddsPlaying && now - ddsLastFrame > 520) {
    ddsStep = ddsStep >= ddsState.sampleCount - 1 ? 0 : ddsStep + 1;
    ddsLastFrame = now;
    playIterationTick();
    if (activeLab === "dds") renderDds();
  }
  requestAnimationFrame(tick);
}

ofdmCanvas.addEventListener("mousemove", () => showOfdmHelp("graph"));
ofdmCanvas.addEventListener("focus", () => showOfdmHelp("graph"));
ddsCanvas.addEventListener("mousemove", () => showDdsHelp("graph"));
ddsCanvas.addEventListener("focus", () => showDdsHelp("graph"));

window.addEventListener("resize", () => {
  if (activeLab === "cordic") renderAll();
  else if (activeLab === "ofdm") renderOfdm();
  else if (activeLab === "dds") renderDds();
});
simulate();
simulateOfdm();
simulateDds();
window.addEventListener("hashchange", () => setLab(labFromHash()));
setLab(labFromHash());
requestAnimationFrame(tick);

for (const lab of ["dds", "cordic"]) {
  document.querySelector(`#${lab}Download`).addEventListener("click", () => downloadTeaching(lab, "source"));
  document.querySelector(`#${lab}DownloadTb`).addEventListener("click", () => downloadTeaching(lab, "tb"));
}
