"""What can be left out, checked: the threshold in quiet at 100 Hz, the threshold a tone of
1000 Hz and 80 dB raises at its own pitch, above it and below it, a CD's bits a second, and the
bits one tone needs (derived), against the formulas as T. Painter and A. Spanias print them for
MPEG-1's psychoacoustic model 1, Zwicker's bands and the rule of 6.02 dB a bit.

The task's references were written from memory. It named Schroeder's spreading function of 1979;
the page uses the one of MPEG-1's model 1 instead, from the same paper: it knows how loud the
masking tone is, so a loud tone hides further up, and it is what audio coders of mp3's family are
built on. Painter and Spanias were read as a university's course copy of the printed paper. The
standard itself, ISO/IEC 11172-3, was not read (it is sold).

There is no time loop: the page draws the browser port (``simulate/masking.ts``), held to this
engine by ``engine-cases.json``. The expected values are the sources' formulas worked by hand,
one tone at a time, without the threshold in quiet the engine adds under them.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import auditory_masking as engine

_PAPER = "T. Painter, A. Spanias, “Perceptual coding of digital audio”, Proc. IEEE 88(4), 451–515 (2000)"
_DOI = "https://doi.org/10.1109/5.842996"

_QUIET = Source(
    cite=f"{_PAPER}, §II-A, eq. (1)",
    url=_DOI,
    quote="The quiet (absolute) threshold is well approximated [46] by the nonlinear function T_q(f) = "
    "3.64(f/1000)^−0.8 − 6.5e^(−0.6(f/1000−3.3)²) + 10^−3(f/1000)⁴ (dB SPL) which is representative of a young "
    "listener with acute hearing.",
)
_BARK = Source(
    cite=f"{_PAPER}, §II-B, eq. (3)",
    url=_DOI,
    quote="The function [42] z(f) = 13 arctan(0.00076f) + 3.5 arctan[(f/7500)²] (Bark) is often used to convert from "
    "frequency in hertz to the Bark scale",
)
_TONE = Source(
    cite=f"{_PAPER}, §II-F, step 4, eq. (30)",
    url=_DOI,
    quote="Tonal masker thresholds T_TM(i, j) are given by T_TM(i, j) = P_TM(j) − 0.275z(j) + SF(i, j) − 6.025 "
    "(dB SPL) where P_TM(j) denotes the SPL of the tonal masker in frequency bin j, z(j) denotes the Bark frequency "
    "of bin j",
)
_SPREAD = Source(
    cite=f"{_PAPER}, §II-F, step 4, eq. (31)",
    url=_DOI,
    quote="SF(i, j) = 17Δz − 0.4P_TM(j) + 11, −3 ≤ Δz < −1; (0.4P_TM(j) + 6)Δz, −1 ≤ Δz < 0; −17Δz, 0 ≤ Δz < 1; "
    "(0.15P_TM(j) − 17)Δz − 0.15P_TM(j), 1 ≤ Δz < 8 (dB SPL), i.e., as a piecewise linear function of masker level "
    "P(j) and Bark maskee-masker separation Δz = z(i) − z(j).",
)
_CD = Source(
    cite="Wikipedia, “MP3”, §Bit rate and sampling rates",
    url="https://en.wikipedia.org/wiki/MP3",
    quote="Uncompressed audio as stored on an audio-CD has a bit rate of 1,411.2 kbit/s, (16 bit/sample × 44,100 "
    "samples/second × 2 channels / 1,000 bits/kilobit), so the bit rates 128, 160, and 192 kbit/s represent "
    "compression ratios of approximately 11:1, 9:1 and 7:1 respectively.",
)
_BANDS = Source(
    cite="Wikipedia, “Bark scale”, §Bark scale critical bands",
    url="https://en.wikipedia.org/wiki/Bark_scale",
    quote="Number | Center frequency (Hz) | Cut-off frequency (Hz) | Bandwidth (Hz): 9 | 1000 | 1080 | 160",
)
_BIT = Source(
    cite="Wikipedia, “Quantization (signal processing)”, §Quantization noise model",
    url="https://en.wikipedia.org/wiki/Quantization_(signal_processing)",
    quote="SQNR = 20 log10(2^Q) ≈ 6.02 · Q dB",
)
_LOWEST = Source(
    cite=f"{_PAPER}, §II-C",
    url=_DOI,
    quote="For the band under consideration, the minimum masking threshold denotes the spreading function in-band "
    "minimum.",
)

#: The sound of the cases: 1000 Hz at 80 dB hides or does not hide a second tone.
_LOUD_HZ, _LOUD_DB = 1000.0, 80.0


def _z(hz: float) -> float:
    """Eq. (3), by hand."""
    return 13 * math.atan(0.00076 * hz) + 3.5 * math.atan((hz / 7500) ** 2)


def _above(hz: float) -> float:
    """Eqs. (30) and (31) between one and eight Bark above the loud tone."""
    dz = _z(hz) - _z(_LOUD_HZ)
    assert 1 <= dz < 8
    return _LOUD_DB - 0.275 * _z(_LOUD_HZ) - 6.025 + (0.15 * _LOUD_DB - 17) * dz - 0.15 * _LOUD_DB


def _below(hz: float) -> float:
    """Eqs. (30) and (31) between three and one Bark below the loud tone."""
    dz = _z(hz) - _z(_LOUD_HZ)
    assert -3 <= dz < -1
    return _LOUD_DB - 0.275 * _z(_LOUD_HZ) - 6.025 + 17 * dz - 0.4 * _LOUD_DB + 11


def _one_tone_kbit() -> float:
    """The band from 920 to 1080 Hz: lowest at its lower edge, less than one Bark below the tone."""
    dz = _z(920.0) - _z(_LOUD_HZ)
    lowest = _LOUD_DB - 0.275 * _z(_LOUD_HZ) - 6.025 + (0.4 * _LOUD_DB + 6) * dz
    bits = math.ceil((_LOUD_DB - lowest) / 6.02)
    return 2 * 160 * bits / 1000


def _setting(**changes: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {"kind": "two", "a_hz": _LOUD_HZ, "a_db": _LOUD_DB, "b_hz": 1200.0, "b_db": 50.0}
    out.update(changes)
    return out


def _limit(which: int, **changes: float) -> float:
    """The threshold the page shows at tone A (0) or B (1)."""
    pitches = {"a_hz": _LOUD_HZ, "a_db": _LOUD_DB, "b_hz": 1200.0, "b_db": 50.0} | changes
    return engine.figures(engine.Sound(**pitches)).tones[which].threshold_db


CASES: tuple[Case, ...] = (
    Case(
        key="quiet",
        unit="dB",
        # 3.64·0.1^−0.8 − 6.5·e^(−0.6·3.2²) + 0.0000001 = 22.97 − 0.01 = 22.95 dB.
        expected=lambda: 3.64 * 0.1**-0.8 - 6.5 * math.exp(-0.6 * (0.1 - 3.3) ** 2) + 1e-3 * 0.1**4,
        measured=lambda: _limit(0, a_hz=100.0),
        # The same sum by another hand.
        tolerance=1e-9,
        sources=(_QUIET,),
        setting=_setting(a_hz=100.0),
    ),
    Case(
        key="same",
        unit="dB",
        # 80 − 0.275·8.51 − 6.025 = 71.63 dB, SF(0) = 0.
        expected=lambda: _LOUD_DB - 0.275 * _z(_LOUD_HZ) - 6.025,
        measured=lambda: _limit(1, b_hz=_LOUD_HZ),
        # The threshold in quiet, 68 dB lower, adds less than a millionth of a decibel.
        tolerance=1e-6,
        sources=(_TONE, _BARK),
        setting=_setting(b_hz=_LOUD_HZ),
    ),
    Case(
        key="above",
        unit="dB",
        # 71.63 − 5·4.59 − 12 = 36.67 dB, 4.59 Bark above.
        expected=lambda: _above(2000.0),
        measured=lambda: _limit(1, b_hz=2000.0),
        # The threshold in quiet adds 0.0009 dB.
        tolerance=1e-4,
        sources=(_SPREAD, _TONE, _BARK),
        setting=_setting(b_hz=2000.0),
    ),
    Case(
        key="below",
        unit="dB",
        # 71.63 − 17·1.369 − 32 + 11 = 27.36 dB, 1.369 Bark below.
        expected=lambda: _below(800.0),
        measured=lambda: _limit(1, b_hz=800.0),
        # The threshold in quiet adds 0.02 dB.
        tolerance=1e-3,
        sources=(_SPREAD, _TONE, _BARK),
        setting=_setting(b_hz=800.0),
    ),
    Case(
        key="cd",
        unit="kbit/s",
        # 16 · 44,100 · 2 = 1,411,200 bits a second.
        expected=lambda: 16 * 44_100 * 2 / 1000,
        measured=lambda: engine.cd_kbit(),
        tolerance=1e-12,
        sources=(_CD,),
        setting=_setting(),
    ),
    Case(
        key="one_tone",
        unit="kbit/s",
        # (80 − 51.7)/6.02 = 4.7, so 5 bits, 2·160 times a second: 1.6 kbit/s.
        expected=_one_tone_kbit,
        # The softer tone at 0 dB is hidden and costs nothing.
        measured=lambda: engine.figures(engine.Sound(b_db=0.0)).rate_kbit,
        tolerance=1e-9,
        sources=(_BIT, _LOWEST, _TONE, _SPREAD, _BANDS),
        derived=True,
        setting=_setting(b_db=0.0),
    ),
)
