"""The drop that defies the hammer, checked: the squeeze measured at real drops' heads and how deep it reaches there; the squeeze of a slow
quench, the moment the middle freezes and the skin of a thin tail, each worked by hand; and how long the break takes, which only divides two of the
sources' numbers.

Read on 2026-12-28: A. Aronen's thesis, D. Gusenkova and others, Purdue University's release with the abstract of H. Aben and others 2016,
N. Hirata and others 2022 (open, the parts used). H. Aben and others 2016 itself is behind a paywall: only its abstract was read, and
the skin's tenth of the head's thickness is phys.org's report of it. Hirata and others write out Timoshenko and
Goodier's stress of a ball.

The two measured cases have wide tolerances: the first spans the range that was measured, 400 to 700 MPa; in the second the model's skin is
two fifths deeper than the measured one, and that is said. The expected values are worked here from the sources' numbers, never by the
engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import prince_rupert as engine

_THESIS = "A. Aronen, “Modelling of Deformations and Stresses in Glass Tempering”, thesis, Tampere University of Technology (2012)"
_THESIS_URL = "https://trepo.tuni.fi/bitstream/10024/115007/1/aronen.pdf"
_SQUEEZE = Source(
    cite="H. Aben et al., “On the extraordinary strength of Prince Rupert's drops”, Applied Physics Letters 109, 231903 (2016), abstract",
    url="https://doi.org/10.1063/1.4971339",
    quote="We show here that the high strength of a PRD comes from large surface compressive stresses in the range of 400–700 MPa, "
    "determined using techniques of integrated photoelasticity.",
)
_SKIN = Source(
    cite="L. Zyga, “Scientists solve 400-year-old mystery of Prince Rupert's drops”, phys.org (9 May 2017), on H. Aben et al. 2016",
    url="https://phys.org/news/2017-05-scientists-year-old-mystery-prince-rupert.html",
    quote="This surface compressive layer is also thin, about 10% of the diameter of the head of a drop.",
)
_GLASS = Source(
    cite=f"{_THESIS}, table 2.2 (EN 572-1)",
    url=_THESIS_URL,
    quote="Density 2500 kg/m3 … Young’s modulus E 70 GPa … Poisson’s ratio 0.2 … Thermal expansion coefficient 9 10-6 1/K … "
    "Specific heat cp 720 J/kgK … Thermal conductivity k 1 W/mK",
)
_MELT = Source(
    cite=f"{_THESIS}, § 3",
    url=_THESIS_URL,
    quote="In a liquid state the expansion coefficient is about three times the expansion coefficient in a glassy state for a soda-lime glass "
    "and it has a major influence on stress forming.",
)
_FREEZE = Source(
    cite=f"{_THESIS}, § 1",
    url=_THESIS_URL,
    quote="The model assumes that the change between viscous and elastic state takes place instantaneously at the transition temperature.",
)
_BALL = Source(
    cite="N. Hirata et al., “Disruption of Saturn's ring particles by thermal stress”, arXiv:2205.05219 (2022), eq. (13)",
    url="https://arxiv.org/abs/2205.05219",
    quote="σt(r) = E/(1−ν) (2/R³ ∫₀ᴿ αl T(r) r² dr + 1/r³ ∫₀ʳ αl T(r) r² dr − αl T(r))",
)
_SERIES = Source(
    cite="Wikipedia, “Heisler chart”, Sphere",
    url="https://en.wikipedia.org/wiki/Heisler_chart",
    quote="The Heisler chart for a sphere is based on the first term in the exact Fourier series solution",
)
_POINT = Source(
    cite="Wikipedia, “Tempered glass”, Manufacturing",
    url="https://en.wikipedia.org/wiki/Tempered_glass",
    quote="a furnace that heats it well above its glass transition temperature of 564 °C",
)
_SPEED = Source(
    cite="D. Gusenkova et al., “Resistive method for measuring the disintegration speed of Prince Rupert's drops”, arXiv:1602.06801 (2016), "
    "table 1",
    url="https://arxiv.org/abs/1602.06801",
    quote="soda-lime (cold water) 2.084 ± 0.107 [km/s]",
)
_LONG = Source(
    cite="Purdue University, “Research solves centuries-old riddle of Prince Rupert's drops” (10 May 2017)",
    url="https://www.purdue.edu/newsroom/archive/releases/2017/Q2/research-solves-centuries-old-riddle-of-prince-ruperts-drops.html",
    quote="the drops form in a tadpole shape with bulbous head and long threadlike tail, which combined, are about four inches long.",
)

#: How well glass passes heat on, m²/s, and the squeeze a kelvin of hindered shrinking makes, MPa.
_KAPPA = 1.0 / (2500 * 720)
_PER_KELVIN = 9e-6 * 70_000 / 0.8


def _slow_mpa(radius_m: float, cooling: float) -> float:
    """``σ = 3·(2/5)·αE/(1−ν)·ΔT``, with ``ΔT = hR/(2k)·(T_g − T_w)`` from the middle to the surface as the surface freezes."""
    return 3 * 0.4 * _PER_KELVIN * cooling * radius_m / 2 * (564 - 20)


def _middle_freezes_s(radius_m: float, cooling: float) -> float:
    """When the exact series for a cooling ball puts its middle at 564 °C: ``1 − ζ·cot ζ = hR/k`` gives the terms, halving gives the time."""
    biot = cooling * radius_m
    roots = []
    for n in range(20):
        low, high = n * math.pi + 1e-9, (n + 1) * math.pi - 1e-9
        for _ in range(80):
            middle = (low + high) / 2
            low, high = (middle, high) if 1 - middle / math.tan(middle) < biot else (low, middle)
        roots.append(low)
    terms = [(z, 4 * (math.sin(z) - z * math.cos(z)) / (2 * z - math.sin(2 * z))) for z in roots]
    low, high = 0.05, 20.0
    for _ in range(80):
        middle = (low + high) / 2
        left = sum(c * math.exp(-z * z * middle) for z, c in terms)
        low, high = (middle, high) if left > (564 - 20) / (1000 - 20) else (low, middle)
    return low * radius_m**2 / _KAPPA


def _figures(s: engine.Setup) -> engine.DropFigures:
    return engine.figures(s, engine.quench(s.head_mm, s.cooling))


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"head_mm": s.head_mm, "tail_mm": s.tail_mm, "cooling": s.cooling, "depth_mm": s.depth_mm}


_PAGE = engine.Setup()
_SLOW = engine.Setup(head_mm=5.0, cooling=100.0)
_THICK = engine.Setup(tail_mm=3.0)

CASES: tuple[Case, ...] = (
    Case(
        key="squeeze",
        unit="MPa",
        # The middle of the measured range, and the range as the tolerance.
        expected=lambda: (400 + 700) / 2,
        measured=lambda: _figures(_PAGE).squeeze_mpa,
        tolerance=150 / 550,
        sources=(_SQUEEZE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="skin",
        unit="mm",
        expected=lambda: 0.1 * 10,
        measured=lambda: _figures(_PAGE).head_skin_mm,
        # The model's skin is two fifths deeper than the measured one.
        tolerance=0.45,
        sources=(_SKIN,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="slow",
        unit="MPa",
        expected=lambda: _slow_mpa(0.0025, 100.0),
        measured=lambda: _figures(_SLOW).squeeze_mpa,
        # A limit for ever slower quenches, met by sixty shells and six hundred steps.
        tolerance=0.01,
        sources=(_BALL, _MELT, _FREEZE, _GLASS),
        setting=_setting(_SLOW),
        derived=True,
    ),
    Case(
        key="freezes",
        unit="s",
        expected=lambda: _middle_freezes_s(0.005, 700.0),
        measured=lambda: _figures(_PAGE).frozen_s,
        # Sixty shells and six hundred steps against the exact series.
        tolerance=0.005,
        sources=(_SERIES, _GLASS, _POINT),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="tail",
        unit="mm",
        # A parabola 1 − x² has the mean 1/2 over a round cut and equals it at x = √(1/2).
        expected=lambda: (1 - math.sqrt(0.5)) * 1.5,
        measured=lambda: _figures(_THICK).tail_skin_mm,
        tolerance=1e-6,
        sources=(_FREEZE,),
        setting=_setting(_THICK),
        derived=True,
    ),
    Case(
        key="burst",
        unit="µs",
        expected=lambda: 0.1 / 2084 * 1e6,
        measured=lambda: _figures(_PAGE).burst_us,
        tolerance=1e-6,
        sources=(_SPEED, _LONG),
        setting=_setting(_PAGE),
        # The engine divides the same two numbers: no measurement of the time itself was found.
        derived=True,
    ),
)
