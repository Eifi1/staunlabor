"""The ringing Earth, checked: the slowest tone's and the breathing one's period against the values seismologists used for the quake of
26 December 2004, their fading against measurements after it, the hours in which the slowest shape goes round once against the rhythm in a
record, and, derived, the swing in Zürich as the sum of five tones, each worked out by itself.

The frequencies and fadings the page uses are an Earth model's (PREM). Only ``half``, ``long`` and ``turn`` stand against measurements, and
allow the measurement's own error (``long`` twice that). That the shape moves is the page's reading of the 60 hours; Weidner doubts it.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import earth_free_oscillations as engine

_OKAL_URL = "https://www.earth.northwestern.edu/people/emile/PDF/EAO196.pdf"
_WEIDNER_URL = "https://arxiv.org/abs/1012.3259"
_PERIOD = Source(
    cite="E. A. Okal and S. Stein, “Observations of ultra-long period normal modes from the 2004 Sumatra–Andaman earthquake”, Physics of the "
    "Earth and Planetary Interiors 175 (2009) 53–62 (author’s PDF), table 1",
    url=_OKAL_URL,
    quote="Mode, Period (s) … ₀S₂ 3232 … ₀S₃ 2134 … ₀S₄ 1545 … ₀S₀ 1227",
)
_RADIAL = Source(
    cite="E. A. Okal and S. Stein, the same paper, section 6",
    url=_OKAL_URL,
    quote="we compute a Hilbert-transform envelope, and best-fit a straight line to its logarithm, which yields Q = 5579 ± 140.",
)
_HALF = Source(
    cite="H. Weidner, “Envelope reconstruction of the 0S2 – free oscillation of the earth” (2010), Damping and Q factor",
    url=_WEIDNER_URL,
    quote="The mean of the half-life of one hundred of individual measurements is 98.28 ± 5.60 hours.",
)
_RHYTHM = Source(
    cite="H. Weidner, the same paper, on figure 1, the record of Strasbourg",
    url=_WEIDNER_URL,
    quote="one can see a regular pattern that is repeated at intervals of (60 ± 0.5) hours.",
)
_FIVE = Source(
    cite="H. Weidner, the same paper, Summary of the Results",
    url=_WEIDNER_URL,
    quote="Frequency (µHz) … 299.97592 … 304.63819 … 309.25705 … 313.85119 … 318.46686",
)
_TABLE = Source(
    cite="T. G. Masters and R. Widmer, “Free Oscillations: Frequencies and Attenuations”, Global Earth Physics, AGU Reference Shelf 1 (1995), "
    "table 1 and section 1",
    url="https://mahi.ucsd.edu/Guy/sio224/mode_lect1.pdf",
    quote="₀S₂ … f_PREM 309.28 … q_PREM 1.962 … a sum of decaying cosinusoids",
)
_ADDITION = Source(
    cite="Wikipedia, “Spherical harmonics”, Addition theorem",
    url="https://en.wikipedia.org/wiki/Spherical_harmonics",
    quote="P_ℓ(x·y) = 4π/(2ℓ+1) Σ_{m=−ℓ}^{ℓ} Y_ℓ^m(y) Y_ℓ^m*(x)",
)

_PAGE = engine.Listener()
_BREATHING = replace(_PAGE, tone="breathing")
#: The case's moment, half a turn of the shape after the quake, days.
_LATER = 1.25


def _hours_round() -> float:
    """The hours until the shape's axis stands where it began, found on the engine by halving."""

    def past(hours: float) -> float:
        ahead = engine.moment(_PAGE, hours / 24).axis_lon_deg - engine.QUAKES["sumatra"][1]
        return (ahead + 180) % 360 - 180

    low, high = 50.0, 70.0
    for _ in range(60):
        middle = (low + high) / 2
        if past(middle) > 0:
            low = middle
        else:
            high = middle
    return low


def _five_tones() -> float:
    """The page's slowest tone in Zürich 30 hours on: the five tones by themselves, each with the strength its own shape has at the quake and in
    Zürich, added up."""
    quake, here = math.radians(3.316), math.radians(47.4)
    apart = math.radians(8.5 - 95.854)
    shapes = {
        0: lambda a: (3 * math.sin(a) ** 2 - 1) / 2,
        1: lambda a: 3 * math.sin(a) * math.cos(a),
        2: lambda a: 3 * math.cos(a) ** 2,
    }
    seconds = _LATER * 86400
    total = 0.0
    for m in range(-2, 3):
        k = abs(m)
        strength = math.factorial(2 - k) / math.factorial(2 + k) * shapes[k](quake) * shapes[k](here)
        off_hz = m * (318.46686 - 299.97592) / 4 * 1e-6
        total += strength * math.cos(m * apart + 2 * math.pi * off_hz * seconds)
    return 100 * total * math.exp(-math.pi * 309.28e-6 * seconds * 1.962e-3)


CASES: tuple[Case, ...] = (
    Case(
        key="slowest",
        unit="min",
        expected=lambda: 3232 / 60,
        measured=lambda: engine.figures(_PAGE).period_min,
        # The model's 3233.3 s against the seismologists' 3232 s.
        tolerance=1e-3,
        sources=(_PERIOD,),
        setting={**asdict(_PAGE), "days": 0.0},
    ),
    Case(
        key="breathing",
        unit="min",
        expected=lambda: 1227 / 60,
        measured=lambda: engine.figures(_BREATHING).period_min,
        tolerance=1e-3,
        sources=(_PERIOD,),
        setting={**asdict(_BREATHING), "days": 0.0},
    ),
    Case(
        key="half",
        unit="h",
        expected=lambda: 98.28,
        measured=lambda: 24 * engine.figures(_PAGE).half_days,
        # The source's own ± 5.60 h.
        tolerance=0.057,
        sources=(_HALF,),
        setting={**asdict(_PAGE), "days": 4.0},
    ),
    Case(
        key="long",
        unit="d",
        expected=lambda: math.log(2) * 5579 * 1227 / math.pi / 86400,
        measured=lambda: engine.figures(_BREATHING).half_days,
        # Two of the source's ± 140 in 5579.
        tolerance=0.05,
        sources=(_RADIAL, _PERIOD),
        setting={**asdict(_BREATHING), "days": 17.0},
    ),
    Case(
        key="turn",
        unit="h",
        expected=lambda: 60.0,
        measured=_hours_round,
        # The source's own ± 0.5 h.
        tolerance=0.0083,
        sources=(_RHYTHM, _FIVE),
        setting={**asdict(_PAGE), "days": 2.5},
    ),
    Case(
        key="five",
        unit="%",
        expected=_five_tones,
        measured=lambda: 100 * engine.moment(_PAGE, _LATER).here,
        tolerance=1e-9,
        sources=(_FIVE, _TABLE, _ADDITION),
        setting={**asdict(_PAGE), "days": _LATER},
        derived=True,
    ),
)
