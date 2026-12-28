"""The milk drives on, checked: how often the milk of a gentle wave goes there and back at three levels in the tank of Kandasamy and
others (2010), who took the numbers from Abramson; that nothing moves in a full tank; and, derived, that the tilted milk at rest pushes the
lorry with its mass times the braking, and that a tank 30 % full and one 70 % full are equally much moved."""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tank_sloshing as engine

_PAPER = "https://www.benthamopen.com/contents/pdf/TOTJ/TOTJ-4-23.pdf"
_CITE = (
    "T. Kandasamy, S. Rakheja and A. K. W. Ahmed, “An Analysis of Baffles Designs for Limiting Fluid Slosh in Partly Filled "
    "Tank Trucks”, The Open Transportation Journal 4, 23 (2010)"
)
_TANK = Source(
    cite=f"{_CITE}, Section 2.2",
    url=_PAPER,
    quote="A 7.55 m long circular cross-section tank of 1.015m radius and 25.525 m3 volume is considered for the analyses of fluid "
    "slosh and baffles designs.",
)
_BEATS = Source(
    cite=f"{_CITE}, Section 3.1",
    url=_PAPER,
    quote="The analyses revealed fundamental slosh frequencies in the pitch plane of 0.15, 0.20 and 0.26 Hz under fill conditions of "
    "40, 60 and 80%, respectively. These frequencies compare very well with those reported by Abramson [8] for a cylindrical tank with "
    "flat end caps (0.16, 0.21 and 0.26 Hz).",
)
_FULL = Source(
    cite="Wikipedia, “Free surface effect”, Stability and equilibrium",
    url="https://en.wikipedia.org/wiki/Free_surface_effect",
    quote="If a compartment or tank is either empty or full, there is no change in the craft's center of mass as it rolls from side to side",
)
_TILT = Source(
    cite="G. Bar-Meir, “Fluid Mechanics”, Section 4.4.1, Example 4.9 (Engineering LibreTexts)",
    url="https://eng.libretexts.org/Bookshelves/Civil_Engineering/Fluid_Mechanics_(Bar-Meir)/04%3A_Fluids_Statics/"
    "4.4%3A_Fluid_in_an_Accelerated_System/4.4.1%3A_Fluid_in_a_Linearly_Accelerated_System",
    quote="What is the relative angle of the liquid surface for a container in an accelerated system of a=5[m/sec]? […] The solution is "
    "obtained by finding the effective angle body force.",
)
_PAGE = engine.Setup()


def _share(height: float) -> float:
    """The share of a lying round tank's volume below ``height``, a share of its diameter; the paper gives its fills so."""
    half = math.acos(1 - 2 * height)
    return (half - math.sin(half) * math.cos(half)) / math.pi


def _beat(key: str, height: float, hertz: float, tolerance: float) -> Case:
    setup = replace(_PAGE, fill=round(_share(height), 4))
    return Case(
        key=key,
        unit="Hz",
        expected=lambda: hertz,
        measured=lambda: 1 / (engine.figures(setup).period_s or math.inf),
        tolerance=tolerance,
        sources=(_BEATS, _TANK),
        setting=dict(asdict(setup)),
    )


def _wall_kn(level: float) -> float:
    """The push of still milk on a round end wall, its surface ``level`` over the bottom or, under the roof, the pressure as if it were
    so high: summed over 20 000 level strips."""
    r, strips = engine.RADIUS_M, 20_000
    dz = 2 * r / strips
    total = 0.0
    for k in range(strips):
        z = (k + 0.5) * dz
        total += max(0.0, level - z) * 2 * math.sqrt(z * (2 * r - z)) * dz
    return engine.DENSITY_T_M3 * engine.G * total


def _held_kn() -> float:
    """Front wall less rear wall, the surface tilted as in the engine's :func:`~engine.rest`."""
    middle = engine.rest(_PAGE).middle_m
    rise = _PAGE.brake_m_s2 / engine.G * engine.LENGTH_M / 2
    return _wall_kn(middle + rise) - _wall_kn(middle - rise)


CASES: tuple[Case, ...] = (
    # The source's two decimals, and half its rounding on top.
    _beat("low", 0.4, 0.16, 0.03),
    _beat("middle", 0.6, 0.21, 0.03),
    # At the highest level the milk is a ninth of the wave's length deep: its wave is a little slower than the long waves reckoned here.
    _beat("high", 0.8, 0.26, 0.05),
    Case(
        key="full",
        unit="t·m",
        expected=lambda: 0.0,
        measured=lambda: engine.rest(replace(_PAGE, fill=1.0)).moved_tm,
        tolerance=1e-9,
        sources=(_FULL,),
        setting=dict(asdict(replace(_PAGE, fill=1.0))),
    ),
    Case(
        key="balance",
        unit="kN",
        expected=lambda: 0.5 * math.pi * 1.015**2 * 7.55 * 3,
        measured=_held_kn,
        # Not 1e-6: the engine sums the tilted surface over 200 pieces.
        tolerance=1e-4,
        sources=(_TILT, _TANK),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
    Case(
        key="swap",
        unit="t·m",
        expected=lambda: engine.rest(replace(_PAGE, fill=0.7)).moved_tm,
        measured=lambda: engine.rest(replace(_PAGE, fill=0.3)).moved_tm,
        tolerance=1e-6,
        sources=(_TILT,),
        setting=dict(asdict(replace(_PAGE, fill=0.3))),
        derived=True,
    ),
)
