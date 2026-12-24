"""Chain line or parabola, checked: a bare chain's length and the pull at its hook, against the formulas of Wikipedia's
"Catenary"; a cable's height halfway and the pull in its middle, against the Golden Gate Bridge as the statics chapter on
the bridge district's site reckons it; the same cable with its own weight, against the balance of forces stepped along
the span (derived); and how hard a nearly straight rope is pulled (derived).

The chapter's numbers are those of its simplified model, a cable of straight links between hangers 160 m apart; the
page's cable is smooth, so the pull differs by 0.8 %. The derived pull does not use the engine's integrals over ``u``:
it steps the slope along the level by Runge and Kutta and seeks the pull by halving. No route: what is measured is the
engine's :func:`figures`, which the browser port (``simulate/suspension.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hanging_cable as engine

_URL = "https://en.wikipedia.org/wiki/Catenary"
_STATICS = "https://www.goldengate.org/assets/1/6/ggb-exhibit-chapter-statistics3.pdf"
_BOOK = (
    "S. D. Sheppard and B. H. Tongue, “Statics: Analysis and Design of Systems in Equilibrium” (Wiley), chapter 3, "
    "“The Golden Gate Bridge”, on the bridge district's site"
)

_LENGTH = Source(
    cite="Wikipedia, “Catenary”, §Determining parameters (L the chain's length, H the hooks' distance)",
    url=_URL,
    quote="L = 2a sinh(H/2a)",
)
_SAG = Source(
    cite="Wikipedia, “Catenary”, §Determining parameters (h the sag)",
    url=_URL,
    quote="H = 2a arcosh((h + a)/a)",
)
_TENSION = Source(cite="Wikipedia, “Catenary”, §Tension relations", url=_URL, quote="T = wy = wa cosh(x/a)")
_PARABOLA = Source(
    cite="Wikipedia, “Catenary”, §Suspension bridge curve",
    url=_URL,
    quote="If the weight of the roadway per unit length is w and the weight of the cable and the wire supporting the "
    "bridge is negligible in comparison, then the weight on the cable … from c to r is wx where x is the horizontal "
    "distance between c and r. … y = (w/2T₀)x² + β and so the cable follows a parabola.",
)
_BETWEEN = Source(
    cite="Wikipedia, “Catenary”, §Catenary bridges",
    url=_URL,
    quote="If the cable is heavy then the resulting curve is between a catenary and a parabola.",
)
_HEIGHTS = Source(
    cite=f"{_BOOK}, table 3.1 (metres above the deck, metres from the bridge's middle)",
    url=_STATICS,
    quote="I 10.0 0 … K 45.8 320 … M 153.0 640",
)
_PULL = Source(
    cite=f"{_BOOK}, §3.2, answer to question 2",
    url=_STATICS,
    quote="cos α = 160/160.25 = 0.998 and sin α = 8.9/160.25 = 0.0556. From (3.3) and our known value "
    "‖T_suspender‖ = 26.4 MN, we see that ‖F_IJ‖ = ‖F_IJ*‖ = 237 MN.",
)
_BRIDGE = Source(
    cite=f"{_BOOK}, table 3.2",
    url=_STATICS,
    quote="Length of main span (distance between towers) 1280 m … Maximum sag in main cable 144 m … Weight of cable per "
    "one horizontal meter 48.7 kN/m … Weight per unit length of bridge deck 330 kN/m",
)

#: A chain of 2 m between its hooks with a = 1 m, and one with a = 0.5 m: their sags, as shares of the span.
_LONG = (math.cosh(1) - 1) / 2
_DEEP = 0.5 * (math.cosh(2) - 1) / 2
_GATE = engine.GOLDEN_GATE


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets: all four."""
    return {"span_m": s.span_m, "sag": s.sag, "road": s.road, "load_kn_m": s.load_kn_m}


def _stepped_mn(s: engine.Setup, steps: int = 400) -> float:
    """The pull in the middle, MN, by another way than the engine's: from the lowest point out, a stretch ``h`` of level
    adds ``(rope·√(1 + slope²) + road)·h`` to the weight, the slope is that weight over the pull, and the pull is halved
    in on until the rope comes out at the tower's height."""
    rope, road = (1 - s.road) * s.load_kn_m, s.road * s.load_kn_m
    h = s.span_m / 2 / steps

    def height(pull: float) -> float:
        def grows(slope: float) -> float:
            return (rope * math.hypot(1, slope) + road) / pull

        slope = y = 0.0
        for _ in range(steps):
            k1 = grows(slope)
            k2 = grows(slope + h * k1 / 2)
            k3 = grows(slope + h * k2 / 2)
            k4 = grows(slope + h * k3)
            y += h * slope + h * h * (k1 + k2 + k3) / 6
            slope += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        return y

    low, high = 1e4, 1e7
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if height(middle) > s.sag * s.span_m else (low, middle)
    return low / 1000


_CHAIN = engine.Setup(2.0, _LONG, 0.0, 0.01)
_CHAIN_DEEP = engine.Setup(2.0, _DEEP, 0.0, 0.01)
_TABLE = engine.Setup(1280.0, 143.0 / 1280.0, 1.0, 165.0)
_ROAD_ONLY = engine.Setup(1280.0, 144.0 / 1280.0, 1.0, 165.0)
_FLAT = engine.Setup(2.0, 0.01, 1.0, 0.01)

CASES: tuple[Case, ...] = (
    Case(
        key="length",
        unit="m",
        expected=lambda: 2 * math.sinh(1),
        measured=lambda: engine.figures(_CHAIN).length_m,
        tolerance=1e-6,
        sources=(_LENGTH, _SAG),
        setting=_setting(_CHAIN),
    ),
    Case(
        key="hook",
        unit="N",
        # 10 N a metre times 0.5 m times cosh 2.
        expected=lambda: 5 * math.cosh(2),
        measured=lambda: 1000 * engine.figures(_CHAIN_DEEP).tower_kn,
        tolerance=1e-6,
        sources=(_TENSION, _SAG),
        setting=_setting(_CHAIN_DEEP),
    ),
    Case(
        key="halfway",
        unit="",
        expected=lambda: (45.8 - 10.0) / (153.0 - 10.0),
        measured=lambda: engine.figures(_TABLE).halfway,
        # The table's heights are rounded to 0.1 m, which is 0.3 % of 35.8 m.
        tolerance=0.003,
        sources=(_HEIGHTS, _PARABOLA),
        setting=_setting(_TABLE),
    ),
    Case(
        key="gate",
        unit="MN",
        # The level part of the pull in the middle link.
        expected=lambda: 237.0 * 160 / 160.25,
        measured=lambda: engine.figures(_ROAD_ONLY).middle_kn / 1000,
        # Straight links of 160 m against a smooth cable, and a sag of 143 m in the one table, 144 m in the other.
        tolerance=0.015,
        sources=(_PULL, _BRIDGE, _PARABOLA),
        setting=_setting(_ROAD_ONLY),
    ),
    Case(
        key="heavy",
        unit="MN",
        expected=lambda: _stepped_mn(_GATE),
        measured=lambda: engine.figures(_GATE).middle_kn / 1000,
        tolerance=1e-6,
        sources=(_BRIDGE, _BETWEEN),
        derived=True,
        setting=_setting(_GATE),
    ),
    Case(
        key="flat",
        unit="",
        # In the middle L/(8f) = 12.5 times the weight, upright at each tower half of it.
        expected=lambda: math.hypot(12.5, 0.5),
        measured=lambda: engine.figures(_FLAT).times,
        tolerance=1e-6,
        sources=(_PARABOLA,),
        derived=True,
        setting=_setting(_FLAT),
    ),
)
