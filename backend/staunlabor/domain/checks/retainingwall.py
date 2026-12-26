"""The wall against the slope, checked: the soil's share and the water's pressure by the US Federal Highway Administration's manual, how
surely the page's wall stands without water by its formula, the doubled push of soaked soil by hand, and the water at which a wall slides
and at which one tips (derived), the second with the pressures summed in thin strips.

Read on 2026-12-26: *Soils and Foundations Reference Manual*, volume II (FHWA NHI-06-089, 2006), chapter 10.

The expected values are the source's formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import retaining_wall as engine

_URL = "https://rosap.ntl.bts.gov/view/dot/53656/dot_53656_DS2.pdf"
_MANUAL = "N. C. Samtani, E. A. Nowatzki, “Soils and Foundations Reference Manual”, volume II, FHWA NHI-06-089 (2006)"
_SHARE = Source(
    cite=f"{_MANUAL}, equation 10-4: Ka = (1 − sin φ′)/(1 + sin φ′) = tan²(45 − φ′/2)",
    url=_URL,
    quote="the earth pressures computed by using these equations are commonly known as the Rankine earth pressures.",
)
_WATER = Source(
    cite=f"{_MANUAL}, §10.3 and example 10-1: 12 ft (62.4 pcf) = 748.8 psf",
    url=_URL,
    quote="By analogy to lateral earth pressure coefficients, the lateral water pressure coefficient = 1.0.",
)
_BOTH = Source(
    cite=f"{_MANUAL}, §10.3",
    url=_URL,
    quote="The lateral pressure due to the water is added to the active lateral earth pressure to obtain the total lateral pressure "
    "on the wall.",
)
_SLIDING = Source(
    cite=f"{_MANUAL}, figure 10-17: FSs = W·tan δb/Ph without cohesion; table 10-1: 0.55 to 0.60 for mass concrete on “clean gravel, "
    "gravel sand mixtures, coarse sand”",
    url=_URL,
    quote="Sliding resistance along the base of the wall is evaluated by using the same procedures as for spread footing design",
)

#: Written out again: water, kN/m³; the soil drained and with its pores full, and the wall, all over water.
_W, _SOIL, _SOAKED, _WALL = 9.81, 1.8, 2.0, 2.4


def _double() -> float:
    """One third of the grains' buoyant weight and all of the water's, over one third of the drained soil's."""
    return ((_SOAKED - 1) / 3 + 1) / (_SOIL / 3)


def _half() -> float:
    """0.55·(3.36 − h/2) = 1.2 + (11/30)·h², all over water's weight, solved for h."""
    a, b, c = 11 / 30, 0.55 / 2, 1.2 - 0.55 * _WALL * 1.4
    return (-b + math.sqrt(b * b - 4 * a * c)) / (2 * a)


def _tips_over(level: float) -> float:
    """What turns the wall 0.7 m wide at the foot over its front edge, less what holds it, the pressures summed in strips."""
    height, foot, strips = 2.0, 0.7, 2000
    turning = 0.0
    for top, bottom in ((0.0, height - level), (height - level, height)):
        step = (bottom - top) / strips
        for i in range(strips):
            depth = top + (i + 0.5) * step
            under = max(0.0, depth - (height - level))
            grains = (_SOIL * (depth - under) + (_SOAKED - 1) * under) / 3
            turning += (grains + under) * (height - depth) * step
    step = foot / strips
    turning += sum(level * (i + 0.5) / strips * (i + 0.5) * step * step for i in range(strips))
    # The slab 0.4 m thick at the back, and the wedge of 0.3 m before it.
    return turning - _WALL * (0.4 * 2 * 0.5 + 0.3 * 2 / 2 * 0.2)


def _tips() -> float:
    low, high = 0.5, 1.5
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (low, middle) if _tips_over(middle) > 0 else (middle, high)
    return (low + high) / 2


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "height_m": setup.height_m,
        "foot_m": setup.foot_m,
        "friction_deg": setup.friction_deg,
        "density": setup.density,
        "grip": setup.grip,
    }


_PAGE = engine.Setup()
_TWELVE_FEET = engine.Setup(height_m=3.66, foot_m=2.0)
_NARROW = engine.Setup(foot_m=0.7, grip=0.7)


CASES: tuple[Case, ...] = (
    Case(
        key="share",
        unit="",
        expected=lambda: math.tan(math.radians(45 - 30 / 2)) ** 2,
        measured=lambda: engine.figures(_PAGE).share,
        tolerance=1e-9,
        sources=(_SHARE,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="pressure",
        unit="kPa",
        # 748.8 pounds a square foot, of 47.880 Pa each.
        expected=lambda: 748.8 * 0.04788026,
        measured=lambda: engine.figures(_TWELVE_FEET).bottom_kpa,
        # 62.4 pounds a cubic foot are 9.802 kN/m³, not 9.81; twelve feet are 3.658 m.
        tolerance=0.002,
        sources=(_WATER,),
        setting=_setting(_TWELVE_FEET),
    ),
    Case(
        key="double",
        unit="",
        # (1/3 + 1)/0.6.
        expected=_double,
        measured=lambda: engine.figures(_PAGE).ratio,
        tolerance=1e-9,
        sources=(_SHARE, _BOTH),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="slides",
        unit="",
        # 1.4 m² of concrete, 32.96 kN, against 11.77 kN.
        expected=lambda: 0.55 * (_WALL * _W * 1.4) / (_SOIL * _W * 2**2 / 2 / 3),
        measured=lambda: engine.moment(_PAGE, 0.0).slide,
        tolerance=1e-9,
        sources=(_SLIDING, _SHARE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="half",
        unit="m",
        expected=_half,
        measured=lambda: engine.figures(_PAGE).critical_m or 0.0,
        tolerance=1e-9,
        sources=(_SLIDING, _BOTH),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="tips",
        unit="m",
        expected=_tips,
        measured=lambda: engine.figures(_NARROW).critical_m or 0.0,
        tolerance=1e-6,
        sources=(_SHARE, _BOTH),
        derived=True,
        setting=_setting(_NARROW),
    ),
)
