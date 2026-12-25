"""Curls that hate water, checked: what a curl keeps right after its release and after three years at 65 per cent humidity,
against Wortmann, Stapels and Chandra (2010), whose two values are calculated from their fitted ``K`` and ``τ`` by the same
equations, so that these cases check the port of their model and not hair; after three years in damp air against the straight line they fit; when a curl is
down to half, a perm in dry air and where the hair turns soft, worked out another way (the last four derived).

All sources were read on 2026-12-25; of the paper on the glass transition only the abstract (Europe PMC). There is no time
loop: the page draws the browser port (``simulate/haircurl.ts``), held to this engine by ``simulate/cases``; what is measured
here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hair_bonds as engine

_PAPER = (
    "F.-J. Wortmann, M. Stapels and L. Chandra, “Modeling the time-dependent water wave stability of human hair”, "
    "Journal of Cosmetic Science 61, 31–38 (2010)"
)
_TABLE = Source(
    cite=f"{_PAPER}, table I",
    url="https://library.scconline.org/v061n01/33",
    quote="RH (%) w (%) K log τr R0 … 65 13.0 4.7 0.031 0.18 … 82 17.3 2.4 −0.01 0.29 … R0 is the value of the initial "
    "recovery, given by equation 9.",
)
_AGED = Source(
    cite=f"{_PAPER}, p. 35",
    url="https://library.scconline.org/v061n01/34",
    quote="all recovery curves approach a narrow range of final recovery values around Rf ≈ 0.6 for very long recovery times",
)
_LINE = Source(
    cite=f"{_PAPER}, p. 36",
    url="https://library.scconline.org/v061n01/35",
    quote="The straight line fit predicts Rf = 0.32 for dry hair and total recovery at a water content of about 25%. The latter "
    "value is in good agreement with the maximum water content of hair.",
)
_PERM = Source(
    cite="F.-J. Wortmann and N. Kure, “Bending relaxation properties of human hair and permanent waving performance”, Journal of "
    "the Society of Cosmetic Chemists 41, 123–139 (1990), table II",
    url="https://library.scconline.org/v041n02/41",
    quote="Experimental Data for … Fiber Bending Recovery R … 0.3 M TGA 0.58 0.37 0.36",
)
_GLASS = Source(
    cite="F.-J. Wortmann, M. Stapels, R. Elliott and L. Chandra, “The effect of water on the glass transition of human hair”, "
    "Biopolymers 81, 371–375 (2006), abstract",
    url="https://doi.org/10.1002/bip.20429",
    quote="The relationship between the data is suitably described by the Fox equation, yielding for human hair a glass "
    "transition temperature of T(g) = 144 degrees C",
)
_WATER = Source(
    cite="S. Capaccioli and K. L. Ngai, “Resolving the controversy on the glass transition temperature of water?”, "
    "arXiv:1106.5978, abstract",
    url="https://arxiv.org/abs/1106.5978",
    quote="the traditional value of 136 K",
)
_DRYING = Source(
    cite="“Thermal styling: Efficacy, convenience, damage tradeoffs”, Journal of Cosmetic Science 62 (2), 2011, p. 144",
    url="https://library.scconline.org/v062n02/60",
    quote="When wet, the glass transition temperature is below 0°C, and so the fiber acts like a viscoelastic fluid. "
    "As the fiber dries, the transition temperature increases, passing through room temperature and slowly rising to 50° "
    "or even 100°C, depending on the relative humidity.",
)

_YEARS = 1.0e8


def _setting(rh: float, held: float, time: float) -> dict[str, float | str]:
    return {"rh_pct": rh, "held_s": held, "time_s": time}


def _figures(rh: float, held: float, time: float) -> engine.CurlFigures:
    return engine.figures(engine.Curl(rh, held, time))


def _matrix(waited: float) -> float:
    """At 65 %, by hand from the table's row: 4.7·exp(−(ln(1 + t/t_A)/10^0.031)^0.28)."""
    return 4.7 * math.exp(-((math.log(1 + waited) / 10**0.031) ** 0.28))


def _half_by_halving() -> float:
    """The days at which 4.7·Ψ has come down to 1, after an hour on the rod, by halving the logarithm of the time."""
    low, high = 1.0, 1e6
    for _ in range(80):
        middle = math.sqrt(low * high)
        low, high = (middle, high) if _matrix(middle) > 1 else (low, middle)
    return low / 24


def _perm_by_balance() -> float:
    """The curvature at which the matrix's pull to the rod's shape and the filaments' to 0.63 of it cancel, by halving, %."""
    pull = _matrix(24)
    low, high = 0.0, 1.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if pull * (1 - middle) > middle - 0.63 else (low, middle)
    return 100 * low


CASES: tuple[Case, ...] = (
    Case(
        key="start",
        unit="%",
        # Recovered 0.18 at once, so 0.82 is kept.
        expected=lambda: 100 * (1 - 0.18),
        measured=lambda: 100 * _figures(65.0, 86_400.0, 10.0).wave,
        # The table's value is for the moment of the cut; the page's clock begins 10 s after it.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(65.0, 86_400.0, 10.0),
    ),
    Case(
        key="years",
        unit="%",
        # The part lost, "Rf ≈ 0.6".
        expected=lambda: 60.0,
        measured=lambda: 100 * (1 - _figures(65.0, 600.0, _YEARS).wave),
        # The source writes one digit.
        tolerance=0.05,
        sources=(_AGED, _TABLE),
        setting=_setting(65.0, 600.0, _YEARS),
    ),
    Case(
        key="damp",
        unit="%",
        # The straight line from 0.32 without water to 1 at 25 %: 0.32 + 0.68·17.3/25 = 0.79 at 82 % humidity.
        expected=lambda: 100 * (0.32 + 0.68 * 17.3 / 25),
        measured=lambda: 100 * (1 - _figures(82.0, 600.0, _YEARS).wave),
        # The line is drawn for some 3000 years, the page's clock stops after three.
        tolerance=0.05,
        sources=(_LINE, _TABLE),
        derived=True,
        setting=_setting(82.0, 600.0, _YEARS),
    ),
    Case(
        key="half",
        unit="d",
        expected=_half_by_halving,
        measured=lambda: (_figures(65.0, 3600.0, 10.0).half_s or math.nan) / 86_400,
        tolerance=1e-9,
        sources=(_TABLE,),
        derived=True,
        setting=_setting(65.0, 3600.0, 592_071.0),
    ),
    Case(
        key="perm",
        unit="%",
        expected=_perm_by_balance,
        measured=lambda: 100 * _figures(65.0, 3600.0, 86_400.0).perm,
        tolerance=1e-9,
        sources=(_PERM, _TABLE),
        derived=True,
        setting=_setting(65.0, 3600.0, 86_400.0),
    ),
    Case(
        key="soft",
        unit="°C",
        # 0.13/136 K + 0.87/417.15 K = 1/328.8 K.
        expected=lambda: 1 / (0.13 / 136 + 0.87 / 417.15) - 273.15,
        measured=lambda: _figures(65.0, 3600.0, 10.0).soft_c,
        tolerance=1e-9,
        sources=(_GLASS, _WATER, _DRYING),
        derived=True,
        setting=_setting(65.0, 3600.0, 10.0),
    ),
)
