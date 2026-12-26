"""Hovering between up and down, checked: what the compressed water gives back, what a denser layer carries, and how fast a boat
12,000 pounds too heavy sinks, against A. C. Redfield's report of 1946 (sourced); how fast a small distance from the balance
doubles, how slowly a boat swings in a layer, and how fast it is at 90 m (derived).

The boat's drag is fitted to another line of the same table (3,100 pounds, 30 feet a minute), so the sinking case tests only that
the drag grows as the speed's square: the report has 50 feet a minute, the model 59. The table's two lightest rows, 500 and 1,000
pounds, are far slower than the model's settled speeds, and no case hides that; the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import submarine_ballast as engine

_URL = "https://archive.org/details/DTIC_AD0200785"
_REPORT = "A. C. Redfield, “Methods of Submarine Buoyancy Control”, Summary Technical Report of Division 6, NDRC, vol. 6B (1946)"

_WATER = Source(
    cite=f"{_REPORT}, §4.6",
    url=_URL,
    quote="Only the pressure hull, which has a displacement of about 3.6 x 10⁶ pounds resists compression. Consequently the "
    "buoyancy of a submarine is increased 14.2 x 10⁻⁵ x 3.6 x 10⁶ = 512 pounds per 100 feet of increased depth as a result of the "
    "compression of the displaced sea water.",
)
_LAYER = Source(
    cite=f"{_REPORT}, table 1 of chapter 5 (a measurement between 65 and 265 feet)",
    url=_URL,
    quote="Density Change (Δρts) +0.0004 … Density Effect (5.4 X 10⁶Δρts) +2,160 lb",
)
_SINKING = Source(
    cite=f"{_REPORT}, §8.4 and its table 1",
    url=_URL,
    quote="When 12,000 pounds heavy and falling 50 feet per minute the vessel was brought back into balance by blowing ballast "
    "from the negative tank which had been flooded.",
)
_UNSTABLE = Source(
    cite=f"{_REPORT}, chapter 8",
    url=_URL,
    quote="Any small deviation from the depth at which net buoyancy is zero will produce changes in buoyancy which cause the "
    "vessel to move in a direction which leads to still greater changes in buoyancy.",
)
_STABLE = Source(
    cite=f"{_REPORT}, chapter 8",
    url=_URL,
    quote="if the density of the sea water increases with depth sufficiently, the influence of compression on buoyancy is "
    "outweighed by the density gradient and the submarine becomes lighter as it descends and heavier as it ascends.",
)
_HULLS = Source(
    cite=f"{_REPORT}, table 3 of chapter 5 (pounds per 100 feet)",
    url=_URL,
    quote="Light hull including T and Gato class … Average: 2,090",
)
_ADDED = Source(
    cite="Wikipedia, “Added mass”",
    url="https://en.wikipedia.org/wiki/Added_mass",
    quote="A simple formulation of the added mass for a spherical body permits Newton’s classical second law to be written in the "
    "form F = m a becomes F = (m + m_added) a.",
)

_LB = 0.45359237
_FT = 0.3048
_G = 9.80665

_PAGE = engine.Setup()
_RIGID = replace(_PAGE, squeeze_kg_m=0.0)
_IN_LAYER = replace(_PAGE, layer_kg_m3=1.0)
_HEAVY = replace(_PAGE, offset_m=0.0, ballast_kg=5443.0)

#: The page's hull by hand: 38.7 kg a metre less the 512 (511.2) pounds per 100 feet of the water; the boat twice over; the drag.
_NET = 38.7 - 14.2e-7 * 3.6e6 * _LB / _FT
_INERTIA = 2 * 5.4e6 * _LB
_DRAG = 3100 * _LB * _G / (30 * _FT / 60) ** 2


def _layer_carries_kg() -> float:
    """What a layer of 0.4 kg/m³ changes between its two edges, on the page's boat."""
    layered = replace(_PAGE, layer_kg_m3=0.4)
    top, base = engine.LAYER_M

    def across(setup: engine.Setup) -> float:
        return engine.excess_kg(setup, base, 0.0) - engine.excess_kg(setup, top, 0.0)

    return across(_PAGE) - across(layered)


def _doubling_run_s() -> float:
    """Let go a micrometre too deep and stepped as the page steps it for ten minutes: δ = δ₀·cosh(λt) read back as ln 2/λ."""
    off = 1e-6
    state = engine.State(engine.TRIM_M + off, 0.0, 0.0)
    steps = round(600 / engine.STEP_S)
    for _ in range(steps):
        state = engine.step(_PAGE, state, 0.0)
    return math.log(2) * 600 / math.acosh((state.depth_m - engine.TRIM_M) / off)


def _swing_run_s() -> float:
    """Let go a micrometre too deep in the layer: the first time it stands still again is half a swing."""
    state = engine.State(engine.TRIM_M + 1e-6, 0.0, 0.0)
    clock = 0.0
    while True:
        after = engine.step(_IN_LAYER, state, 0.0)
        if clock > 0 and after.speed_m_s >= 0:
            part = state.speed_m_s / (state.speed_m_s - after.speed_m_s)
            return 2 * (clock + part * engine.STEP_S)
        state, clock = after, clock + engine.STEP_S


def _speed_hand_cm_s() -> float:
    """From rest a metre too deep to 40 m too deep. With u = v² over the way x: u′ + βu = 2·net·g·x/I, β = 2b/I, so
    u = (net·g/b)·(x − 1/β) + C·e^(−βx), and C from u(1) = 0."""
    beta = 2 * _DRAG / _INERTIA
    slope = _NET * _G / _DRAG
    end = slope * (40 - 1 / beta) - slope * (1 - 1 / beta) * math.exp(-beta * 39)
    return 100 * math.sqrt(end)


CASES: tuple[Case, ...] = (
    Case(
        key="water",
        unit="kg",
        # 512 pounds over 100 feet, 232.2 kg; the factors as printed make 511.2 pounds.
        expected=lambda: 512 * _LB,
        measured=lambda: -engine.figures(_RIGID).slope_kg_m * 100 * _FT,
        tolerance=2e-3,
        sources=(_WATER,),
        setting=asdict(_RIGID),
    ),
    Case(
        key="layer",
        unit="kg",
        # 2,160 pounds, 979.8 kg.
        expected=lambda: 2160 * _LB,
        measured=_layer_carries_kg,
        tolerance=1e-9,
        sources=(_LAYER,),
        setting=asdict(replace(_PAGE, layer_kg_m3=0.4)),
    ),
    Case(
        key="sinking",
        unit="cm/s",
        # 50 feet a minute, 25.4 cm/s; the model settles at 30.0.
        expected=lambda: 100 * 50 * _FT / 60,
        measured=lambda: engine.figures(_HEAVY).settled_cm_s,
        tolerance=0.2,
        sources=(_SINKING,),
        setting=asdict(_HEAVY),
    ),
    Case(
        key="doubling",
        unit="s",
        # ln 2·√(4.90·10⁶ kg/(31.1 kg/m · 9.81 m/s²)) = 87.9 s.
        expected=lambda: math.log(2) * math.sqrt(_INERTIA / (_NET * _G)),
        measured=_doubling_run_s,
        # The drag grows with the distance: 5·10⁻⁷ of the time after ten minutes from a micrometre.
        tolerance=1e-6,
        sources=(_UNSTABLE, _HULLS, _ADDED),
        derived=True,
        setting=asdict(replace(_PAGE, offset_m=0.1)),
    ),
    Case(
        key="swing",
        unit="s",
        # 2π·√(4.90·10⁶ kg/((122.5 − 31.1) kg/m · 9.81 m/s²)) = 465 s.
        expected=lambda: 2 * math.pi * math.sqrt(_INERTIA / ((5.4e6 * _LB / 1000 / 20 - _NET) * _G)),
        measured=_swing_run_s,
        # The turn is read off between two half-second steps by a straight line.
        tolerance=1e-5,
        sources=(_STABLE, _LAYER, _ADDED),
        derived=True,
        setting=asdict(_IN_LAYER),
    ),
    Case(
        key="speed",
        unit="cm/s",
        # √((31.1·9.81/594,000)·(40 − 4.1 + …)) = 13.6 cm/s.
        expected=_speed_hand_cm_s,
        measured=lambda: engine.figures(_PAGE).reach_cm_s or 0.0,
        tolerance=1e-6,
        sources=(_UNSTABLE, _HULLS, _SINKING),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
