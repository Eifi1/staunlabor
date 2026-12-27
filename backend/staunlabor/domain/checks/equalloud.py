"""Equally loud is not equally strong, checked: a contour's level worked from the standard's equation and one row of its
table; the threshold, which must come out as 2.4 phon at the lowest pitch too; the A-weighting against Wikipedia's rounded
formula and against the 60 phon contour it is said to lie near; the million of the title (derived) and what thirty
decibels do to a bass tone (derived).

The expected values are worked from the sources' numbers, never from the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import equal_loudness as engine

_REVIEW = (
    "Y. Suzuki, H. Takeshima, K. Kurakata, “Revision of ISO 226 ‘Normal Equal-Loudness-Level Contours’ from 2003 to 2023 "
    "edition: The background and results”, Acoustical Science and Technology 45 (2024) 1"
)
_REVIEW_URL = "https://doi.org/10.1250/ast.e23.66"

_EQUATION = Source(
    cite=f"{_REVIEW}, section 2.3, notation of the 2003 edition (its commas are decimal points)",
    url=_REVIEW_URL,
    quote="L_p = (10/α_f · lg A_f) dB − L_U + 94 dB, where A_f = 4,47 × 10⁻³ × (10^(0,025 L_N) − 1,15) + "
    "[0,4 × 10^((T_f + L_U)/10 − 9)]^α_f",
)
_THRESHOLD = Source(
    cite=f"{_REVIEW}, section 5",
    url=_REVIEW_URL,
    quote="The threshold of hearing at 1 kHz is 2.4 dB, not 0 dB.",
)
_TABLE = Source(
    cite="University of Surrey, IoSR Matlab Toolbox, iosr.auditory.iso226 (ISO 226:2003); 20 Hz is the first number of "
    "each row, 50 Hz the fifth",
    url="https://github.com/IoSR-Surrey/MatlabToolbox/blob/master/%2Biosr/%2Bauditory/iso226.m",
    quote="params.alpha_f = [0.532 0.506 0.480 0.455 0.432 […] params.L_U = [-31.6 -27.2 -23.0 -19.1 -15.9 […] "
    "params.T_f = [78.5 68.7 59.5 51.1 44.0",
)
_A = Source(
    cite="Wikipedia, “A-weighting”, §Function realisation of some common weightings",
    url="https://en.wikipedia.org/wiki/A-weighting",
    quote="R_A(f) = 12194² f⁴ / ((f² + 20.6²) √((f² + 107.7²)(f² + 737.9²)) (f² + 12194²)), […] "
    "A(f) ≈ 20 log₁₀(R_A(f)) + 2.00",
)
_SIXTY = Source(
    cite="Wikipedia, “A-weighting”, §Deficiencies",
    url="https://en.wikipedia.org/wiki/A-weighting",
    quote="Subsequent research has demonstrated that A-weighting is in closer agreement with the updated 60-phon contour "
    "incorporated into ISO 226:2003 than with the 40-phon Fletcher-Munson contour",
)


def _level(alpha: float, transfer: float, threshold: float, phon: float) -> float:
    """The quoted equation, for one row of the quoted table."""
    a = 4.47e-3 * (10 ** (0.025 * phon) - 1.15) + (0.4 * 10 ** ((threshold + transfer) / 10 - 9)) ** alpha
    return 10 / alpha * math.log10(a) - transfer + 94


def _fifty(phon: float) -> float:
    return _level(0.432, -15.9, 44.0, phon)


def _a_fifty() -> float:
    """The A-weighting at 50 Hz as Wikipedia rounds it."""
    f2 = 50.0**2
    r = 12194**2 * f2**2 / ((f2 + 20.6**2) * math.sqrt((f2 + 107.7**2) * (f2 + 737.9**2)) * (f2 + 12194**2))
    return 20 * math.log10(r) + 2.00


def _turned() -> float:
    """The loudness level at 50 Hz whose level is 30 dB under that of 80 phon, by halving the interval."""
    low, high = 20.0, 80.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _fifty(middle) < _fifty(80) - 30 else (low, middle)
    return low


def _setting(hz: float, loud_phon: float, down_db: float) -> dict[str, float | str]:
    return {"hz": hz, "loud_phon": loud_phon, "down_db": down_db}


def _now(hz: float, loud_phon: float, down_db: float) -> engine.EqualloudFigures:
    return engine.figures(engine.Knob(hz, loud_phon, down_db))


CASES: tuple[Case, ...] = (
    Case(
        key="contour",
        unit="dB",
        expected=lambda: _fifty(40),
        measured=lambda: _now(50.0, 40.0, 0.0).needed_db,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EQUATION, _TABLE),
        setting=_setting(50.0, 40.0, 0.0),
    ),
    Case(
        key="threshold",
        unit="phon",
        expected=lambda: 2.4,
        # 31 dB under its 60 phon a tone of 20 Hz stands at its threshold, to a hundredth of a decibel.
        measured=lambda: _now(20.0, 60.0, 31.0).phon,
        tolerance=0.01,
        sources=(_THRESHOLD, _TABLE),
        setting=_setting(20.0, 60.0, 31.0),
    ),
    Case(
        key="weight",
        unit="dB",
        expected=_a_fifty,
        measured=lambda: _now(50.0, 80.0, 30.0).weight_db,
        # The 2.00 is rounded.
        tolerance=1e-3,
        sources=(_A,),
        setting=_setting(50.0, 80.0, 30.0),
    ),
    Case(
        key="sixty",
        unit="dB",
        expected=lambda: -_a_fifty(),
        measured=lambda: _now(50.0, 60.0, 0.0).extra_db,
        # "In closer agreement", no more: 0.3 dB apart at this pitch.
        tolerance=0.02,
        sources=(_SIXTY, _A),
        setting=_setting(50.0, 60.0, 0.0),
    ),
    Case(
        key="million",
        unit="",
        expected=lambda: 10 ** ((_level(0.532, -31.6, 78.5, 40) - 40) / 10),
        measured=lambda: _now(20.0, 40.0, 0.0).power,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EQUATION, _TABLE),
        derived=True,
        setting=_setting(20.0, 40.0, 0.0),
    ),
    Case(
        key="turned",
        unit="phon",
        expected=_turned,
        measured=lambda: _now(50.0, 80.0, 30.0).phon,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EQUATION, _TABLE),
        derived=True,
        setting=_setting(50.0, 80.0, 30.0),
    ),
)
