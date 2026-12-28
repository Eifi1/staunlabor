"""The standing wave in the river, checked: the height of the step on water as fast and as deep as Wikipedia has it for the Eisbach, against
the middle of the two heights told of the wave there, which differ by a factor of two, so an order of magnitude only;
the depths' ratio at a Froude number of 2.5, against the table of hydraulic jumps; the speed of a step running upstream below the ramp,
against the surge of B. S. Murty's lecture notes; the lowest level at which the wave holds, against Bélanger's equation. Derived: how fast
the water is at the ramp's foot, and the power the wave takes, as what the river's energy lacks behind it.

The task's three Wikipedia articles ("River surfing", "Hydraulic jump", "Froude number") hold. The first gives the Froude numbers of 1.7 to
4.5 with a second half ("surpassing 4.5 results in direct standing wave") that its own source, D. Dietsche in TEC21, says the other way
round: from 4.5 on the classic, foaming jump begins. The page follows TEC21.

The expected values are the sources' numbers or their formulas worked by hand, the river's energy solved by bisection, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import river_wave as engine

_URL_JUMP = "https://en.wikipedia.org/wiki/Hydraulic_jump"
_URL_EISBACH = "https://en.wikipedia.org/wiki/Eisbach_(Isar)"

_FAST = Source(
    cite="Wikipedia, “River surfing”, §Germany",
    url="https://en.wikipedia.org/wiki/River_surfing",
    quote="the flow velocity of the icy water is about 5 meters per second, at a flow rate of 20 m³/s",
)
_HIGH = Source(
    cite="Wikipedia, “Eisbach (Isar)”, §Surfing",
    url=_URL_EISBACH,
    quote="The wave is about one metre high and is a popular river surfing spot. The water is cold and shallow—sometimes only 40 cm deep",
)
_HALF = Source(
    cite="Wikipedia (de), “Eisbach (Isar)”, §Eisbachwelle",
    url="https://de.wikipedia.org/wiki/Eisbach_(Isar)",
    quote="eine etwa halbmeterhohe stehende Welle",
)
_TABLE = Source(
    cite="Wikipedia, “Hydraulic jump”, §Hydraulic jumps in civil engineering, table",
    url=_URL_JUMP,
    quote="Froude number upstream of jump … Ratio of depth after to depth before jump … 1.7–2.5 … 2.0–3.1 … Small rollers develop on the "
    "surface, but downstream water is smooth (a “weak jump”) … 2.5–4.5 … 3.1–5.9",
)
_BELANGER = Source(
    cite="Wikipedia, “Hydraulic jump”, §The Bélanger equation and the Froude number",
    url=_URL_JUMP,
    quote="Combining these expressions gives the ratio h2/h1: h2/h1 = (√(1 + 8v1²/(gh1)) − 1)/2. This result is called the Bélanger "
    "equation.",
)
_TAILWATER = Source(
    cite="Wikipedia, “Hydraulic jump”, §Hydraulic jumps in civil engineering",
    url=_URL_JUMP,
    quote="In practice, the position of the hydraulic jump is governed by both the apron geometry and the downstream water depth "
    "(tailwater), which together determine whether the flow can remain supercritical.",
)
_LOSS = Source(
    cite="Wikipedia, “Hydraulic jump”, §Hydraulic jumps in civil engineering",
    url=_URL_JUMP,
    quote="Conservation of energy can be applied across the jump to calculate the dissipation of mechanical energy (the sum of kinetic and "
    "potential energy per unit mass of water).",
)
_SURGE = Source(
    cite="B. S. Murty, Hydraulics, Indian Institute of Technology Madras (NPTEL), 38.1 Surge Computation, eq. (38.12)",
    url="https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit38/38_1.pdf",
    quote="For rectangular channels, Eqs. (38.10) and (38.11) simplify to the following. Vw = V1 + √(gy2(y2 + y1)/(2y1))",
)

#: The sources' numbers and the page's river, written out again by hand.
_G = 9.80665
_FLOW = 5.0 * 0.4
_LEVEL = 1.5
_RAMP = 0.8
_LONG = 4.0


def _energy(depth_m: float) -> float:
    """The height the water's energy would lift it to: its depth and ``u²/(2g)``."""
    return depth_m + (_FLOW / depth_m) ** 2 / (2 * _G)


def _depth(energy_m: float, shallow: bool) -> float:
    """The depth of that energy by bisection, below or above the critical one, where the energy is least."""
    critical = (_FLOW**2 / _G) ** (1 / 3)
    least, most = (0.01, critical) if shallow else (critical, 10.0)
    for _ in range(80):
        middle = (least + most) / 2
        if (_energy(middle) > energy_m) == shallow:
            least = middle
        else:
            most = middle
    return (least + most) / 2


#: The river's energy above the sill, by the critical depth there: one and a half times it.
_SILL = 1.5 * (_FLOW**2 / _G) ** (1 / 3)
#: The depth at the ramp's foot.
_FOOT = _depth(_SILL + _RAMP, True)


def _behind(thin_m: float) -> float:
    """Bélanger's depth behind a standing jump."""
    return thin_m / 2 * (math.sqrt(1 + 8 * _FLOW**2 / (_G * thin_m**3)) - 1)


def _place(thin_m: float) -> tuple[float, float]:
    """Where on the ramp the water is ``thin_m`` deep, and the level below at which a jump stands there."""
    fallen = _energy(thin_m) - _SILL
    return _LONG * fallen / _RAMP, _depth(_energy(_behind(thin_m)) + _RAMP - fallen, False)


def _setting(level_m: float, front_m: float) -> dict[str, float | str]:
    return {"flow_m2_s": _FLOW, "level_m": level_m, "ramp_m": _RAMP, "front_m": front_m}


_EISBACH_X, _EISBACH_LEVEL = _place(0.4)
_TABLE_X, _TABLE_LEVEL = _place((_FLOW**2 / (_G * 2.5**2)) ** (1 / 3))


def _step(level_m: float) -> float:
    step = engine.figures(engine.Setup(level_m=level_m)).step_m
    assert step is not None
    return step


def _ratio() -> float:
    s = engine.Setup(level_m=_TABLE_LEVEL)
    place = engine.figures(s).stands_m
    assert place is not None
    at = engine.moment(s, place)
    return at.deep_m / at.thin_m


def _power() -> float:
    power = engine.figures(engine.Setup()).power_kw_m
    assert power is not None
    return power


def _stands() -> float:
    place = engine.figures(engine.Setup()).stands_m
    assert place is not None
    return place


CASES: tuple[Case, ...] = (
    Case(
        key="eisbach",
        unit="m",
        # Water of 5 m/s, 0.4 m deep: Bélanger's depth behind is 1.24 m, a step of 0.84 m. The English article says about one metre, the
        # German one about half a metre: their middle.
        expected=lambda: (0.5 + 1.0) / 2,
        measured=lambda: _step(_EISBACH_LEVEL),
        # A third reaches from the middle to either article: the case holds the order of magnitude, no more.
        tolerance=1 / 3,
        sources=(_HIGH, _HALF, _FAST),
        setting=_setting(_EISBACH_LEVEL, _EISBACH_X),
    ),
    Case(
        key="ratio",
        unit="",
        # The table's 3.1 at 2.5; the equation gives 3.07.
        expected=lambda: 3.1,
        measured=_ratio,
        # The table has two digits.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_setting(_TABLE_LEVEL, _TABLE_X),
    ),
    Case(
        key="surge",
        unit="m/s",
        # √(9.80665 · 1.5 · (1.5 + 0.36278)/(2 · 0.36278)) = 6.145 m/s over the water before it.
        expected=lambda: math.sqrt(_G * _LEVEL * (_LEVEL + _FOOT) / (2 * _FOOT)),
        measured=lambda: engine.moment(engine.Setup(), 5.0).wave_m_s,
        # The same formula on a depth found by another way.
        tolerance=1e-9,
        sources=(_SURGE,),
        setting=_setting(_LEVEL, 5.0),
    ),
    Case(
        key="lowest",
        unit="m",
        # Bélanger's depth behind the thinnest, fastest water, at the ramp's foot: 1.329 m.
        expected=lambda: _behind(_FOOT),
        measured=lambda: engine.figures(engine.Setup()).lowest_m,
        tolerance=1e-9,
        sources=(_BELANGER, _TAILWATER),
        setting=_setting(1.33, 4.0),
    ),
    Case(
        key="foot",
        unit="m/s",
        # From critical water on the sill, 0.7416 m deep, 0.8 m down: 0.36278 m deep, so 5.513 m/s.
        expected=lambda: _FLOW / _FOOT,
        measured=lambda: engine.moment(engine.Setup(), 4.0).water_m_s,
        tolerance=1e-9,
        sources=(_FAST, _LOSS),
        derived=True,
        setting=_setting(_LEVEL, 4.0),
    ),
    Case(
        key="power",
        unit="kW/m",
        # The river's energy height above the ramp, 1.9124 m, less that below, 1.5906 m: 0.3218 m of 2000 kg a second.
        expected=lambda: 1000 * _G * _FLOW * (_SILL + _RAMP - _energy(_LEVEL)) / 1000,
        measured=_power,
        tolerance=1e-9,
        sources=(_LOSS,),
        derived=True,
        setting=_setting(_LEVEL, _stands()),
    ),
)
