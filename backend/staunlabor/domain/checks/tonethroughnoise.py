"""The tone behind the noise, checked: what a gap without noise hides, against the threshold in quiet; what a wide noise
hides at 1000 Hz, against Hirsh's three listeners of 1948 and against the ear's filter width (derived); what the page's noise
hides, the filter summed up hertz by hertz (derived); a noise an octave too high, by the formula's one side (derived); and how
much louder it gets in the ear's filter if a tone that is just hidden goes on (derived).

Read on 2026-12-25: Warren, Obusek and Ackroff 1972 (a course's scan at MIT), the chapters I and II of Verschuure's thesis, Patterson
and Rice's annex on the auditory filterbank, a course's slides at New York University. Riecke, van Opstal and Formisano's filter model
of the illusion (2008) could not be read: the publisher asks for a sign-in and PubMed Central stood behind a browser check. That
one hears the tone go on is not checked here as a number: Warren's curves are drawn, not printed as figures.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import continuity_illusion as engine

_QUIET = Source(
    cite="T. Painter, A. Spanias, “Perceptual coding of digital audio”, Proc. IEEE 88(4), 451–515 (2000), §II-A, eq. (1)",
    url="https://doi.org/10.1109/5.842996",
    quote="The quiet (absolute) threshold is well approximated [46] by the nonlinear function T_q(f) = "
    "3.64(f/1000)^−0.8 − 6.5e^(−0.6(f/1000−3.3)²) + 10^−3(f/1000)⁴ (dB SPL) which is representative of a young "
    "listener with acute hearing.",
)
_HIRSH = Source(
    cite="I. J. Hirsh, “The influence of interaural phase on interaural summation and inhibition”, J. Acoust. Soc. Am. 20, "
    "536 (1948), table I",
    url="https://doi.org/10.1121/1.1906407",
    quote="Thresholds of pure tones masked by white noise (59.1 db S.P.L. per cycle). … Frequency of tone 100 200 500 "
    "1000 2000 5000 … [tone 0, noise 0] S.P.L. 74.9 74.0 74.9 74.2 75.9 81.3",
)
_FILTER = Source(
    cite="R. D. Patterson, P. Rice, “A preliminary study of the feasibility of a hardware version of the auditory filterbank”, "
    "Annex A of the SVOS final report (1987), table 1 and §I.A.2",
    url="https://www.pdn.cam.ac.uk/system/files/documents/SVOSAnnexA1988.pdf",
    quote="Shape: auditory, roex(p): W(g) = (1 + pg)exp(-pg), g = abs[(fc-f)/fc] … At any given frequency the threshold "
    "curve is the integral of the product of the noise spectrum and the auditory filter.",
)
_WIDTH = Source(
    cite="Wikipedia, “Equivalent rectangular bandwidth”, §Approximations (Glasberg and Moore 1990)",
    url="https://en.wikipedia.org/wiki/Equivalent_rectangular_bandwidth",
    quote="ERB(f) = 24.7 · (4.37 · f + 1) … The approximation is applicable at moderate sound levels and for values "
    "of f between 100 and 10 000 Hz.",
)
_SLOPE = Source(
    cite="“Investigations of Auditory Filters Based Excitation Patterns for Assessment of Noise Induced Hearing Loss”, "
    "arXiv:1705.10805, §2.3",
    url="https://arxiv.org/abs/1705.10805",
    quote="To calculate the input level at each equivalent rectangular bandwidth (ERB), p in Eq. (3) is set to be 4f/ERB.",
)
_RATIO = Source(
    cite="“Critical band class”, lecture slides, New York University, “Model of masking: Power spectrum model”",
    url="https://www.cns.nyu.edu/~msl/courses/2223/Lectures/Poeppel/Critical_band_class.pdf",
    quote="The threshold corresponds to some signal-to-noise ratio K at the output of the filter. … (Fletcher estimated K=1; "
    "Scharf, 1970, revised that to about 0.4)",
)

_PAGE = engine.Setup()
_SILENT = replace(_PAGE, fill="silence")
_WIDE = replace(_PAGE, noise_db=80.0, wide_oct=3.0)
_HIGH = replace(_PAGE, noise_hz=2000.0)
#: By hand: the threshold in quiet at 1000 Hz, dB, the filter's width there, Hz, and its slope.
_QUIET_DB = 3.64 - 6.5 * math.exp(-0.6 * (1 - 3.3) ** 2) + 1e-3
_ERB = 24.7 * (4.37 + 1)
_P = 4 * 1000 / _ERB


def _per_hertz(level_db: float, middle_hz: float, octaves: float) -> float:
    """The noise's power in one hertz: its whole power over the width of its band."""
    return 10 ** (level_db / 10) / (middle_hz * (2 ** (octaves / 2) - 2 ** (-octaves / 2)))


def _hidden_db(per_hertz: float, width_hz: float) -> float:
    return 10 * math.log10(0.4 * per_hertz * width_hz + 10 ** (_QUIET_DB / 10))


def _summed_hz(low: float, high: float) -> float:
    """``W`` added up in twenty thousand strips."""
    strips = 20_000
    step = (high - low) / strips
    shares = (abs(low + (i + 0.5) * step - 1000) / 1000 * _P for i in range(strips))
    return step * sum((1 + x) * math.exp(-x) for x in shares)


def _above_db() -> float:
    """From 1414 to 2828 Hz: ``(f/p)·[(2 + p·g)·e^(−p·g)]`` between the two edges."""
    near, far = _P * (math.sqrt(2) - 1), _P * (2 * math.sqrt(2) - 1)
    passed = 1000 / _P * ((2 + near) * math.exp(-near) - (2 + far) * math.exp(-far))
    return _hidden_db(_per_hertz(70, 2000, 1), passed)


#: The loudest tone the page's noise still hides.
_JUST = replace(_PAGE, tone_db=engine.figures(_PAGE).limit_db)

CASES: tuple[Case, ...] = (
    Case(
        key="silence",
        unit="dB",
        # 3.64 − 6.5·e^(−0.6·2.3²) + 0.001 = 3.37 dB.
        expected=lambda: _QUIET_DB,
        measured=lambda: engine.figures(_SILENT).limit_db,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_QUIET,),
        setting=asdict(_SILENT),
    ),
    Case(
        key="hirsh",
        unit="dB",
        # 80 − 10·lg(2474.9) = 46.06 dB in one hertz, and 74.2 − 59.1 = 15.1 dB more: 61.16 dB.
        expected=lambda: 10 * math.log10(_per_hertz(80, 1000, 3)) + 74.2 - 59.1,
        measured=lambda: engine.figures(_WIDE).limit_db,
        # Three listeners against a rule for everyone: 2 dB apart, 3 dB allowed.
        tolerance=0.05,
        sources=(_HIRSH,),
        setting=asdict(_WIDE),
    ),
    Case(
        key="wide",
        unit="dB",
        # 46.06 + 10·lg(132.64) + 10·lg(0.4) = 46.06 + 21.23 − 3.98 = 63.31 dB.
        expected=lambda: 10 * math.log10(0.4 * _per_hertz(80, 1000, 3) * _ERB),
        measured=lambda: engine.figures(_WIDE).limit_db,
        # The threshold in quiet and the filter's tails beyond the noise, both left out by hand: under a hundred-thousandth of a decibel.
        tolerance=1e-6,
        sources=(_RATIO, _WIDTH),
        derived=True,
        setting=asdict(_WIDE),
    ),
    Case(
        key="page",
        unit="dB",
        # 70 − 10·lg(707.1) + 10·lg(132.58) − 3.98 = 58.75 dB.
        expected=lambda: _hidden_db(_per_hertz(70, 1000, 1), _summed_hz(1000 / math.sqrt(2), 1000 * math.sqrt(2))),
        measured=lambda: engine.figures(_PAGE).limit_db,
        # Twenty thousand strips against the closed form.
        tolerance=1e-6,
        sources=(_FILTER, _SLOPE, _WIDTH, _RATIO),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="above",
        unit="dB",
        # 0.0018 Hz of the noise pass, 7.1 dB with the 0.4; the threshold in quiet added: 8.62 dB.
        expected=_above_db,
        measured=lambda: engine.figures(_HIGH).limit_db,
        tolerance=1e-9,
        sources=(_FILTER, _SLOPE, _WIDTH, _RATIO, _QUIET),
        derived=True,
        setting=asdict(_HIGH),
    ),
    Case(
        key="louder",
        unit="dB",
        # 10·lg(1 + 0.4) = 1.46 dB.
        expected=lambda: 10 * math.log10(1.4),
        measured=lambda: engine.figures(_JUST).louder_db,
        tolerance=1e-9,
        sources=(_RATIO,),
        derived=True,
        setting=asdict(_JUST),
    ),
)
