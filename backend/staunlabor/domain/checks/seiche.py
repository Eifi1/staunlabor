"""The lake that rocks, checked: an even Lake Geneva against Merian's formula; the
swing with two nodes against the 35 minutes recorded on the lake; the lake in two
basins against the 73 minutes recorded; Lake Erie under a gale against the wind's
set-up; the two basins against the joined basins solved (derived); and the fading
swing against the equations stepped in time (derived).

Read on 2026-12-25. Merian's and Forel's own works were not read: the formula is
quoted from Wikipedia, the recordings from Fischer's article on Sarasin's gauge.
No source read gives how fast a seiche fades, so the 24 h are assumed and no
check of the lake.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lake_seiche as engine

_MERIAN = Source(
    cite="Wikipedia, “Seiche”, §Causes and nature",
    url="https://en.wikipedia.org/wiki/Seiche",
    quote="For a surface seiche in an enclosed rectangular body of water this can be estimated using Merian's formula: "
    "T = 2L/√(gh), where T is the longest natural period, L and h are the length and average depth of the body of "
    "water, and g the acceleration of gravity. … The period of the second harmonic will be half the natural period",
)
_LEMAN = Source(
    cite="A. D. Le Thi and others, “Structure thermique et courantologie du Léman”, Archives des sciences 65 (2012) "
    "65–80, Table 1, after CIPEL (2006)",
    url="https://www.unige.ch/sphn/Publications/ArchivesSciences/AdS%202004-2015/AdS%202012%20Vol%2065%20Fasc%201/"
    "065-080_08a_Dao_65.pdf",
    quote="Petit-Lac, Grand-Lac, Léman: Surface (km²) 81.2, 498.9, 580.1; Profondeur moy. (m) 41, 172, 152.7; "
    "Longueur (km) 23.3, 49, 72.3",
)
_FISCHER = Source(
    cite="S. Fischer, “Le limnimètre enregistreur transportable d’Edouard Sarasin”, Archives des sciences 65 (2012) 43–50",
    url="https://unige.ch/sphn/Publications/ArchivesSciences/AdS%202004-2015/AdS%202012%20Vol%2065%20Fasc%201/"
    "043-050_07_Fischer_65.pdf",
    quote="Les grandes seiches longitudinales se produisent bel et bien par alternance dans les deux extrémités du lac "
    "toutes les 73 minutes environ. … Les mesures révèlent aussi l’existence d’un autre type de seiches évoquées par "
    "F.A. FOREL, celles dites binodales, d’une durée d’oscillations de 35 minutes environ qui se produisent "
    "simultanément aux deux extrémités du lac",
)
_SETUP = Source(
    cite="Wikipedia, “Wind setup”, §Calculation of wind setup",
    url="https://en.wikipedia.org/wiki/Wind_setup",
    quote="dh/dx = κu² cos φ/(gh) … Ippen suggests κ = 3.3*10⁻⁶ … To calculate the wind setup in a lake, the following "
    "solution for the differential equation is used: Δh = 0.5 κ u²/(gh) F cos φ",
)
_ERIE = Source(
    cite="Wikipedia, “Lake Erie”, the article's table",
    url="https://en.wikipedia.org/wiki/Lake_Erie",
    quote="length 241 mi; depth 62 ft",
)
_LONG_WAVE = Source(
    cite="Wikipedia, “Tidal resonance”, §Scale of the resonances",
    url="https://en.wikipedia.org/wiki/Tidal_resonance",
    quote="The speed of long waves in the ocean is given, to a good approximation, by √(gh), where g is the "
    "acceleration of gravity and h is the depth of the ocean.",
)

#: The sources' numbers, written out again by hand.
_G = 9.80665
_PETIT_KM, _PETIT_M, _PETIT_KM2 = 23.3, 41.0, 81.2
_GRAND_KM, _GRAND_M, _GRAND_KM2 = 49.0, 172.0, 498.9
_ERIE_KM, _ERIE_M = 388.0, 19.0


def _joined_min() -> float:
    """The slowest swing of the two even basins joined, each as wide as its surface over its length: the same level and
    the same flow on both sides of the joint, ``c₁b₁·tan ωt₁ + c₂b₂·tan ωt₂ = 0``, found by halving."""
    fast_1, fast_2 = math.sqrt(_G * _PETIT_M), math.sqrt(_G * _GRAND_M)
    wide_1, wide_2 = _PETIT_KM2 / _PETIT_KM, _GRAND_KM2 / _GRAND_KM
    way_1, way_2 = _PETIT_KM * 1000 / fast_1, _GRAND_KM * 1000 / fast_2

    def missing(omega: float) -> float:
        # The tangents' equation times both cosines, so that it has no poles.
        one = fast_1 * wide_1 * math.sin(omega * way_1) * math.cos(omega * way_2)
        return one + fast_2 * wide_2 * math.sin(omega * way_2) * math.cos(omega * way_1)

    slow, quick = 0.5 * math.pi / (way_1 + way_2), 1.5 * math.pi / (way_1 + way_2)
    for _ in range(100):
        middle = (slow + quick) / 2
        slow, quick = (middle, quick) if missing(middle) > 0 else (slow, middle)
    return 2 * math.pi / slow / 60


def _stepped_cm(hours: float, steps: int = 20000) -> float:
    """One swing with one node, its height at the right shore and its current in the middle stepped through the two
    equations by the classical Runge-Kutta scheme, cm."""
    length, depth, damping = 72300.0, 152.7, 2 / (24 * 3600)
    wave = math.pi / length
    dt = hours * 3600 / steps

    def slope(high: float, flow: float) -> tuple[float, float]:
        # η = −high·cos(πx/L), u = flow·sin(πx/L), put into both equations.
        return depth * wave * flow, -_G * wave * high - damping * flow

    high, flow = 3.3e-6 * 20**2 * length / (_G * depth) / 2, 0.0
    for _ in range(steps):
        a = slope(high, flow)
        b = slope(high + dt / 2 * a[0], flow + dt / 2 * a[1])
        c = slope(high + dt / 2 * b[0], flow + dt / 2 * b[1])
        d = slope(high + dt * c[0], flow + dt * c[1])
        high += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        flow += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
    return 100 * high


def _setting(swing: str = "wind", length_km: float = 72.3, depth_m: float = 152.7) -> dict:
    """What the page's "Set it up" sets."""
    return {"length_km": length_km, "depth_m": depth_m, "wind_m_s": 20.0, "fade_h": 24.0, "swing": swing}


CASES: tuple[Case, ...] = (
    Case(
        key="even",
        unit="min",
        # 2 · 72.3 km over √(9.80665 · 152.7) = 38.7 m/s: 62.3 min.
        expected=lambda: 2 * 72300 / math.sqrt(_G * 152.7) / 60,
        measured=lambda: engine.figures(engine.Lake()).period_min,
        tolerance=1e-9,
        sources=(_MERIAN, _LEMAN),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="min",
        # Recorded, "35 minutes environ"; the even lake gives 31.1.
        expected=lambda: 35.0,
        measured=lambda: engine.figures(engine.Lake(swing="two")).second_min,
        # The lake is no box: 11 % too quick.
        tolerance=0.12,
        sources=(_FISCHER, _LEMAN),
        setting=_setting("two"),
    ),
    Case(
        key="basins",
        unit="min",
        # Recorded, "73 minutes environ"; the two basins give 78.5.
        expected=lambda: 73.0,
        measured=lambda: engine.there_and_back_min(tuple(engine.BASINS.values())),
        # Two even basins are still no lake: 7.5 % too slow.
        tolerance=0.08,
        sources=(_FISCHER, _LEMAN),
        setting=_setting("one"),
    ),
    Case(
        key="erie",
        unit="m",
        # Twice Wikipedia's rise at the lee shore, for as much is missing at the other: 2.75 m.
        expected=lambda: 2 * 0.5 * 3.3e-6 * 20**2 / (_G * _ERIE_M) * _ERIE_KM * 1000,
        measured=lambda: engine.figures(engine.Lake(length_km=388.0, depth_m=19.0)).tilt_m,
        tolerance=1e-9,
        sources=(_SETUP, _ERIE),
        setting=_setting(length_km=388.0, depth_m=19.0),
    ),
    Case(
        key="matched",
        unit="min",
        expected=_joined_min,
        measured=lambda: engine.there_and_back_min(tuple(engine.BASINS.values())),
        # The sum leaves out what the step in the bed throws back: 0.95 %.
        tolerance=0.015,
        sources=(_LONG_WAVE, _LEMAN),
        derived=True,
        setting=_setting("one"),
    ),
    Case(
        key="fading",
        unit="cm",
        # The right shore ten hours after the wind: stepped 20 000 times.
        expected=lambda: _stepped_cm(10.0),
        measured=lambda: 100 * engine.level_m(engine.Lake(swing="one"), 1.0, 10.0),
        tolerance=1e-9,
        sources=(_LONG_WAVE, _LEMAN),
        derived=True,
        setting=_setting("one"),
    ),
)
