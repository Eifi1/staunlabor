"""Why ice is slippery, checked against the measurements of Weber and others (2018): the friction at −100 °C and the temperature of the
least friction; Joly's melting pressure of 1886; and where, for Liefferink and others (2021), pressure melting takes over from yielding
when a ball is pushed in slowly (all sourced). Derived: the groove's friction from the shape it pushes aside, and how far the push carries.

The measured friction at −7 °C, 0.01, is no case: the formula of 2021 gives 0.027 there, and the page says so.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ice_friction as engine

_WEBER = "B. Weber and others, “Molecular Insight into the Slipperiness of Ice”, J. Phys. Chem. Lett. 9, 2838 (2018)"
_WEBER_URL = "https://doi.org/10.1021/acs.jpclett.8b01188"
_LIEFFERINK = (
    "R. W. Liefferink, F.-C. Hsia, B. Weber and D. Bonn, “Friction on Ice: How Temperature, Pressure, and Speed Control the "
    "Slipperiness of Ice”, Phys. Rev. X 11, 011025 (2021)"
)
_LIEFFERINK_URL = "https://doi.org/10.1103/PhysRevX.11.011025"
_COLD = Source(
    cite=_WEBER,
    url=_WEBER_URL,
    quote="the measured friction coefficient of μ = 0.5 at −100 °C is typical for dry friction such as that between the same steel "
    "sphere and a glass surface",
)
_BEST = Source(
    cite=_WEBER,
    url=_WEBER_URL,
    quote="from very low temperatures to roughly −7 °C, the friction coefficient steeply decreases, but above −7 °C, the friction "
    "coefficient rises sharply again",
)
_BALL = Source(
    cite=f"{_WEBER}, text and figure 1",
    url=_WEBER_URL,
    quote="We employ steel-on-ice sliding experiments over a large range of temperatures by using a 2.4 mm radius sphere-on-flat "
    "contact geometry … a normal force N = 1 N",
)
_JOLY = Source(
    cite="R. Rosenberg, “Why Is Ice Slippery?”, Physics Today 58 (12), 50 (2005)",
    url="https://physicstoday.aip.org/features/why-is-ice-slippery",
    quote="He calculated a pressure of 466 atmospheres and a corresponding melting point of −3.5 °C, a temperature that creates a film "
    "of water on which the skater slides",
)
_YIELD = Source(
    cite=f"{_LIEFFERINK}, appendix A",
    url=_LIEFFERINK_URL,
    quote="For temperatures higher than −1.5 °C, the pressure necessary for pressure melting is lower than the penetration hardness.",
)
_HARDNESS = Source(
    cite=f"{_LIEFFERINK}, appendix A",
    url=_LIEFFERINK_URL,
    quote="For a constant indentation speed of vind = 3.8 μm/s, as used in Figs. 2(a) and 6, this fit results in a penetration hardness that linearly decreases with temperature as Ph = (−1.01T + 19.2) × 10⁶",
)
_SPEED = Source(
    cite=f"{_LIEFFERINK}, section III.D",
    url=_LIEFFERINK_URL,
    quote="Remarkably, the penetration hardness is highly speed dependent; for increasing indentation speed, the penetration hardness "
    "increases",
)
_GROOVE = Source(
    cite=f"{_LIEFFERINK}, appendix B",
    url=_LIEFFERINK_URL,
    quote="This contact area, the projected area of contact in the normal direction, which is in contact with the ice surface, is "
    "Ac = ½πr², with r the radius of the ploughing track. The final depth of indentation δ can be written, with the use of "
    "δ ≈ (r²/2R) for δ ≪ R",
)
_FIT = Source(
    cite=f"{_LIEFFERINK}, equation (1)",
    url=_LIEFFERINK_URL,
    quote="with fitting parameter c = 1.5 × 10⁻⁴ and activation energy ΔE = 11.5 kJ/mol",
)

_START = engine.Setup()
_FROZEN = engine.Setup(temperature_c=-100.0)
_AT_BEST = engine.Setup(temperature_c=-7.0)
_JOLY_ICE = engine.Setup(temperature_c=-3.5)
_LAST_DEGREES = engine.Setup(temperature_c=-1.5)
#: The small ball of silicon carbide, at −10 °C.
_SMALL = engine.Setup(temperature_c=-10.0, radius_mm=0.75, load_n=2.5)


def _groove() -> float:
    """The ice pushed aside, summed over the groove's width, times the hardness, over the load."""
    hardness = 1.01 * 10 + 19.2
    r = math.sqrt(2 * 2.5 / (math.pi * hardness))
    # Simpson's rule is exact for the parabola (r² − y²)/2R.
    area = 2 * r / 6 * (0 + 4 * r * r / (2 * 0.75) + 0)
    return area * hardness / 2.5


def _way() -> float:
    """v²/(2·μ·g) at −20 °C, 253.15 K, in mm."""
    friction = 1.5e-4 * math.exp(11_500 / (8.314462618 * 253.15))
    return 1000 * 0.1**2 / (2 * friction * 9.80665)


CASES: tuple[Case, ...] = (
    Case(
        key="cold",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_FROZEN).friction,
        # Given to one digit; the formula was fitted to other balls, three years later.
        tolerance=0.12,
        sources=(_COLD, _FIT),
        setting=asdict(_FROZEN),
    ),
    Case(
        key="best",
        unit="°C",
        expected=lambda: -7.0,
        measured=lambda: engine.figures(_AT_BEST).best_c,
        # "Roughly −7 °C": half a degree.
        tolerance=0.07,
        sources=(_BEST, _BALL),
        setting=asdict(_AT_BEST),
    ),
    Case(
        key="joly",
        unit="MPa",
        expected=lambda: 466 * 0.101325,
        measured=lambda: engine.figures(_JOLY_ICE).melting_mpa,
        # Joly's melting point has two digits.
        tolerance=0.015,
        sources=(_JOLY,),
        setting=asdict(_JOLY_ICE),
    ),
    Case(
        key="yields",
        unit="°C",
        expected=lambda: -1.5,
        measured=lambda: -engine.HARDNESS_MPA / (engine.MELTING_PER_C - engine.HARDNESS_PER_C),
        tolerance=0.035,
        sources=(_YIELD, _HARDNESS, _SPEED),
        setting=asdict(_LAST_DEGREES),
    ),
    Case(
        key="groove",
        unit="",
        expected=_groove,
        measured=lambda: engine.figures(_SMALL).friction,
        tolerance=1e-9,
        sources=(_GROOVE, _HARDNESS),
        setting=asdict(_SMALL),
        derived=True,
    ),
    Case(
        key="way",
        unit="mm",
        expected=_way,
        measured=lambda: engine.figures(_START).ice_mm,
        tolerance=1e-9,
        sources=(_FIT,),
        setting=asdict(_START),
        derived=True,
    ),
)
