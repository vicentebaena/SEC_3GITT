# SEC 3GITT

Educational web app for exploring digital building blocks used in communications.

The app includes a visual CORDIC lab with:

- Rotation mode and vectoring mode.
- Interactive controls with persistent contextual help.
- Geometric visualization of the iterations and angle-steps view.
- Internal register trace for `x`, `y`, `z`, and decision `d_i`.
- Error-vs-iterations plot.
- Teaching-oriented VHDL fragment parameterized by the selected configuration.

It also includes an OFDM lab with:

- Controls for `NFFT`, occupied carriers, sample rate, cyclic prefix, constellation, SNR, and Hermitian symmetry.
- Frequency view with the sinc curves of the occupied subcarriers and spacing `Δf`.
- Time view of the complex OFDM symbol with real part, imaginary part, and cyclic prefix.
- Received-constellation scatterplot with noise and ideal references.
- Raw transfer-rate calculation.

It also includes a DDS lab with:

- Controls for clock frequency, phase increment, accumulator width, phase truncation, and cosine-ROM word width.
- Datapath diagram for `input -> accumulator -> quantizer -> cosine ROM -> output`, showing current bus values.
- Time-domain cosine output view, limited to a readable number of periods.
- Coherent FFT spectrum view over exact accumulator periods to inspect quantization and phase-truncation spurs.
- Teaching-oriented VHDL for the parameterized DDS accumulator, quantizer, and cosine ROM.

Each lab includes a reset button to restore the default control values.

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

## Local Use

Open `index.html` directly in a browser.

## GitHub Pages

The app is published at:

https://vicentebaena.github.io/SEC_3GITT/

Direct links to each lab:

- [CORDIC](https://vicentebaena.github.io/SEC_3GITT/#cordic)
- [OFDM](https://vicentebaena.github.io/SEC_3GITT/#ofdm)
- [DDS](https://vicentebaena.github.io/SEC_3GITT/#dds)

Selecting a lab updates the URL, so it can be copied or bookmarked. Browser Back
and Forward restore the selected lab without resetting its controls. Empty or
unrecognized fragments open CORDIC. These links also work with a local copy.

## License

Code is licensed under the MIT License.

Educational content, explanations, text, diagrams, and visualizations are licensed under Creative Commons Attribution 4.0 International (CC BY 4.0). Please cite Vicente Baena when reusing or adapting this material.
