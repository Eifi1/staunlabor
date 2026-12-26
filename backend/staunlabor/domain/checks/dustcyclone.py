"""The vacuum cleaner without a bag, checked: a Penn State lecture's worked example (the cut size and the share caught) and its four small
cyclones for one large; the pressure lost, against a measured cyclone of nearly this shape; the way to the wall, walked in small
steps with the grain's inertia (derived); and a newer formula for the cut size, fitted to measurements (derived).

``newer`` is the weak place and meant to show: the page's formula is the simple one and puts the cut size 31 % higher. The lecture's
pressure is not used: its factor, 40.96·ρv², is over ten times what measured cyclones lose: 7.6 times ρv²/2 one of nearly
this shape, 5.7 and 6.5 two with the same inlet but a pipe reaching 1.5·D down, 0.625·D here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dust_cyclone as engine

_L12 = "https://www.me.psu.edu/cimbala/me433/Lesson_Notes/ME433_Lesson_12_B_Lapple_Cyclones.pdf"
_L29 = "https://www.me.psu.edu/cimbala/me433web_Spring_2015/Lectures/Tablet_PC_notes/ME433_Lecture_29.pdf"
_OSTI = "https://www.osti.gov/servlets/purl/6273743"
_WIKI = "https://en.wikipedia.org/wiki/Cyclonic_separation"
_LESSON = "J. M. Cimbala, Penn State, ME 433, lesson 12 B, “Lapple Cyclones”"
_GIVEN = (
    "The main body diameter of the cyclone is D2 = 45.0 cm (0.450 m). Particle density ρp = 730 kg/m3. Bulk volume flow rate of air "
    "Q = 0.550 m3/s. Air is at SATP: ρ = 1.184 kg/m3, µ = 1.849×10-5 kg/(m s)"
)
_LEITH = (
    "G. Ramachandran, J. Dirgo and D. Leith, “Cyclone Optimization Based on a New Empirical Model for Pressure Drop”, "
    "DOE/PC/79922-T5 (1990)"
)
_CUT = Source(
    cite=f"{_LESSON}, the example (the answer in handwriting)", url=_L12, quote=f"{_GIVEN} … Dp,cut = 5.60 µm"
)
_SHARE = Source(
    cite=f"{_LESSON}, the example (the answer in handwriting)", url=_L12, quote=f"{_GIVEN} … η(10-µm) = 76.1%"
)
_FOUR = Source(
    cite="J. M. Cimbala, Penn State, ME 433, lecture 29 (in handwriting)",
    url=_L29,
    quote=(
        "D2 = 0.12352 m … = 24313.7 W … Let's try m = 4 … Keep same requirement → 80% removal @ 2.5 µm … D2 = 0.07782 m … "
        "Total Power requirement = 4 · 2.412 kW = 9.649 kW"
    ),
)
_HEADS = Source(
    cite=f"{_LEITH}, table 1, source 31, and equation 4",
    url=_OSTI,
    quote="De 0.500, a 0.500, b 0.250, S 0.600, H 3.750, h 1.750, B 0.400, ΔH 7.6",
)
_STOKES = Source(
    cite="Wikipedia, “Cyclonic separation”, “Cyclone theory”",
    url=_WIKI,
    quote=(
        "Determining the outward radial motion of each particle is found by setting Newton's second law of motion equal to the sum "
        "of these forces"
    ),
)
_SHAPE = Source(
    cite=f"{_LESSON}, the standard cyclone",
    url=_L12,
    quote="W = Dd = D2/4, H = De = D2/2, L3 = D2/8, Ne ≈ 6",
)
_NEWER = Source(
    cite=f"{_LEITH}, appendix, equations A1 to A5, after Iozia and Leith",
    url=_OSTI,
    quote=(
        "Subsequently, Iozia and Leith (1990) developed an improved method to predict cyclone aerodynamic cut diameter, d50. … "
        "d50 = {(9 µ Q) / (π ρp zc Vtmax²)}^1/2"
    ),
)

_PAGE: dict[str, float | str] = {"grain_um": 3.0, "cyclones": 1, "wide_cm": 10.0, "air_l_s": 17.0, "dust_kg_m3": 1500.0}
_SHOP: dict[str, float | str] = {
    "grain_um": 10.0,
    "cyclones": 1,
    "wide_cm": 45.0,
    "air_l_s": 550.0,
    "dust_kg_m3": 730.0,
}
_ETA, _AIR, _DUST, _D, _Q = 1.849e-5, 1.184, 1500.0, 0.1, 0.017


def _watts(cyclones: int, wide_cm: float) -> float:
    return engine.figures(engine.Setup(2.5, cyclones, wide_cm, 111.0, 1500.0)).power_w or 0.0


def _walked_um() -> float:
    """The size of the grain that gets from the inlet's middle to the wall in just six turns, by halving: each grain starts without any
    outward speed and is walked in 6000 steps, pull and drag at the radius where it is."""
    speed = _Q / (_D / 4 * _D / 2)

    def reached(d: float) -> bool:
        slow = _DUST * d * d / (18 * _ETA)
        r, out, step = 3 * _D / 8, 0.0, 12 * math.pi / 6000
        for _ in range(6000):
            dt = step * r / speed
            settled = slow * (1 - _AIR / _DUST) * speed**2 / r
            r += settled * dt + (out - settled) * slow * -math.expm1(-dt / slow)
            out = settled + (out - settled) * math.exp(-dt / slow)
        return r >= _D / 2

    low, high = 1e-6, 5e-6
    for _ in range(30):
        middle = (low + high) / 2
        low, high = (low, middle) if reached(middle) else (middle, high)
    return 1e6 * high


def _newer_um() -> float:
    """Equations A1 to A5 for the page's cyclone, all lengths in its width."""
    inlet, pipe, tall, sunk, foot = 1 / 8, 1 / 2, 4.0, 5 / 8, 1 / 4
    fastest = 6.1 * _Q / (inlet * _D**2) * inlet**0.61 * pipe**-0.74 * tall**-0.33
    core = 0.47 * inlet**-0.25 * pipe**1.4
    long = (tall - sunk) - (tall - sunk) / (1 / foot - 1) * (core / foot - 1)
    return 1e6 * math.sqrt(9 * _ETA * _Q / (math.pi * _DUST * long * _D * fastest**2))


CASES: tuple[Case, ...] = (
    Case(
        key="cut",
        unit="µm",
        expected=lambda: 5.6,
        measured=lambda: engine.figures(engine.Setup(10.0, 1, 45.0, 550.0, 730.0)).cut_um or 0.0,
        # The lecture gives three digits.
        tolerance=0.001,
        sources=(_CUT,),
        setting=_SHOP,
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 76.1,
        measured=lambda: 100 * (engine.figures(engine.Setup(10.0, 1, 45.0, 550.0, 730.0)).caught or 0.0),
        tolerance=0.001,
        sources=(_SHARE,),
        setting=_SHOP,
    ),
    Case(
        key="four",
        unit="",
        # The power of four small ones over that of one large one with the same cut size: the lecture's too large factor cancels.
        expected=lambda: 9.649 / 24.3137,
        measured=lambda: _watts(4, 7.782) / _watts(1, 12.352),
        tolerance=0.001,
        sources=(_FOUR,),
        setting={"grain_um": 2.5, "cyclones": 4, "wide_cm": 7.782, "air_l_s": 111.0, "dust_kg_m3": 1500.0},
    ),
    Case(
        key="pressure",
        unit="",
        expected=lambda: 7.6,
        measured=lambda: (engine.figures(engine.Setup()).pressure_pa or 0.0) / (_AIR * 13.6**2 / 2),
        # A single measured cyclone of nearly this shape; two others in the table with the same inlet have 5.7 and 6.5.
        tolerance=0.15,
        sources=(_HEADS,),
        setting=_PAGE,
    ),
    Case(
        key="walk",
        unit="µm",
        expected=_walked_um,
        measured=lambda: engine.figures(engine.Setup()).cut_um or 0.0,
        # The formula has the grain at its drift from the start, the walk gets it there from rest.
        tolerance=0.001,
        sources=(_STOKES, _SHAPE),
        derived=True,
        setting=_PAGE | {"grain_um": 2.33},
    ),
    Case(
        key="newer",
        unit="µm",
        expected=_newer_um,
        measured=lambda: engine.figures(engine.Setup()).cut_um or 0.0,
        # The simple formula is not fitted to this; the difference is the point of the case.
        tolerance=0.35,
        sources=(_NEWER, _SHAPE),
        derived=True,
        setting=_PAGE | {"grain_um": 2.33},
    ),
)
