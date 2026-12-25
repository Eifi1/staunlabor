"""Every key two tones, checked: the step from row to row, against Schenker's fixed ratio of 21 to 19; what the filter of the
second row says of the page's first press, against the plain sum of samples times sine and cosine; how much stronger the high
tone is, against the levels a European standard asks for; how long two neighbouring rows take to come apart, against the
resolution of the transform; what is left of a tone 1.5 % off pitch (derived); and what the noise alone makes a filter say
(derived).

The sum takes the engine's own samples: what it checks is the algorithm, not the noise. The decision's two limits are no case:
half the strongest filter is an example's threshold, the quarter the page's own. Recommendation Q.23 itself was not read; its
tolerance is quoted by the European standard.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import touch_tones as engine

_SCHENKER = Source(
    cite="L. Schenker, “Pushbutton Calling with a Two-Group Voice-Frequency Code”, Bell System Technical Journal 39 (1960), "
    "235–255, §4.1",
    url="https://www.repeater-builder.com/tech-info/dtmf/pdfs/bstj-39-01-pages-235-255.pdf",
    quote="A family of frequencies that avoids a large proportion of troublesome combinations and also meets all the other "
    "requirements discussed so far is as follows, the adjacent frequencies in each group being in the fixed ratio of 21:19, "
    "with one-and-a-half such an interval between the groups: Group A 697 cps, 770, 852, 941 …",
)
_AN5647 = (
    "STMicroelectronics, AN5647, “The Goertzel algorithm to compute individual terms of the discrete Fourier transform”"
)
_URL_ST = (
    "https://www.st.com/resource/en/application_note/an5647-the-goertzel-algorithm-to-compute-individual-terms-of-the-"
    "discrete-fourier-transform-dft-in-stm32-products-stmicroelectronics.pdf"
)
_SUM = Source(
    cite=f"{_AN5647}, §2.5",
    url=_URL_ST,
    quote="The generalized Goertzel algorithm is equivalent to IQ demodulation. … a = 2*pi*k/N*[0:N-1]; c = cos(a); % in-phase "
    "carrier; s = -sin(a); % quadrature carrier; I = sum(x.*c); Q = sum(x.*s);",
)
_POWER = Source(
    cite="Wikipedia, “Goertzel algorithm”, §Power-spectrum terms",
    url="https://en.wikipedia.org/wiki/Goertzel_algorithm",
    quote="Both cases lead to the following expression for the signal power represented by DFT term X[k]: X[k] X′[k] = … = "
    "s²[N−1] + s²[N−2] − 2 cos(2π k/N) s[N−1] s[N−2].",
)
_BIN = Source(
    cite=f"{_AN5647}, §3.1",
    url=_URL_ST,
    quote="fbin=Fs/N; % Goertzel frequency resolution, N must be high enough",
)
_LEVELS = Source(
    cite="ETSI ES 201 235-2 V1.2.1 (2002), “Specification of Dual Tone Multi-Frequency (DTMF) Transmitters and Receivers; "
    "Part 2: Transmitters”, §4.2.2",
    url="https://www.etsi.org/deliver/etsi_ES/201200_201299/20123502/01.02.01_60/es_20123502v010201p.pdf",
    quote="for the high frequency group: -9,0 dBV, +2,0 dB/-2,5 dB; for the low frequency group: -11,0 dBV, +2,5 dB/-2,0 dB.",
)
_TOLERANCE = Source(
    cite="ETSI ES 201 235-2 V1.2.1 (2002), §4.2.1",
    url="https://www.etsi.org/deliver/etsi_ES/201200_201299/20123502/01.02.01_60/es_20123502v010201p.pdf",
    quote="The tolerances of the output frequencies shall be within ±1,5 % of their nominal values.",
)

_PAGE = engine.Press()
_FOUR = engine.Press(key="4")
_OFF = engine.Press(key="3", noise_db=-30.0, off_percent=1.5)

#: The sources' numbers, written out again by hand: the line's samples a second, the page's samples, 25.6 ms of them.
_RATE = 8000
_N = 205


def _summed(samples: list[float], hz: float) -> float:
    """``2·|Σ x[n]·e^(−iωn)|/N``: the samples times cosine and sine, added up one by one."""
    turn = 2 * math.pi * hz / _RATE
    return 2 * abs(sum(x * cmath.exp(-1j * turn * n) for n, x in enumerate(samples))) / len(samples)


def _left(off_hz: float) -> float:
    """``|Σ e^(2πiΔn/f_s)|/N``: the arrows of a tone ``off_hz`` beside its filter, laid end to end."""
    return abs(sum(cmath.exp(2j * math.pi * off_hz * n / _RATE) for n in range(_N))) / _N


CASES: tuple[Case, ...] = (
    Case(
        key="step",
        unit="Hz",
        # 697 · 21/19 = 770.37 Hz; the telephone has 770, the whole hertz.
        expected=lambda: 697 * 21 / 19,
        measured=lambda: engine.figures(_FOUR).low_hz,
        # Half a hertz on 770.
        tolerance=7e-4,
        sources=(_SCHENKER,),
        setting=asdict(_FOUR),
    ),
    Case(
        key="sum",
        unit="",
        expected=lambda: _summed(engine.line(_PAGE, _N), 770),
        measured=lambda: engine.figures(_PAGE).strengths[1],
        tolerance=1e-9,
        sources=(_SUM, _POWER),
        setting=asdict(_PAGE),
    ),
    Case(
        key="twist",
        unit="",
        # −9 dBV against −11 dBV: 2 dB, 10^(2/20) = 1.2589.
        expected=lambda: 10 ** ((-9 - -11) / 20),
        measured=lambda: (lambda f: f.high_height / f.low_height)(engine.figures(_PAGE)),
        tolerance=1e-9,
        sources=(_LEVELS,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="apart",
        unit="ms",
        # f_s/N = 73 Hz: N = 109.6 samples, 13.70 ms.
        expected=lambda: 1000 * (_RATE / (770 - 697)) / _RATE,
        measured=lambda: engine.figures(_PAGE).apart_ms,
        tolerance=1e-9,
        sources=(_BIN,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="off",
        unit="",
        # 1.5 % of 1477 Hz are 22.2 Hz; 205 arrows, each turned 0.997° on the one before: 0.548 of their length.
        expected=lambda: _left(0.015 * 1477),
        measured=lambda: engine.figures(_OFF).kept,
        # 205 arrows added one by one against the closed form.
        tolerance=1e-9,
        sources=(_TOLERANCE, _SUM),
        derived=True,
        setting=asdict(_OFF),
    ),
    Case(
        key="noise",
        unit="",
        # 205 numbers of variance 1, each times cos² + sin² = 1: the sum's square is 205 on average; 2·√205/205 = 0.1397.
        expected=lambda: 2 * math.sqrt(sum(1.0 for _ in range(_N))) / _N,
        measured=lambda: engine.figures(_PAGE).noise_strength,
        tolerance=1e-9,
        sources=(_SUM,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
