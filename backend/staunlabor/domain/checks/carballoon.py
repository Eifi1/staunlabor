"""The balloon that leans forwards, checked: the strings' slant and the pressure between the
cabin's ends, against the pressure field Pickett gives for an accelerated vessel; helium's
lift, against the figure for a cubic metre; the bend with the same lean, against the formula
for the acceleration on a circle; and the balloon's period, against the simple pendulum's
formula with the pull and the moved mass worked by hand.

Read on 2026-12-25: Pickett's paper (arXiv, a draft; its eq. 9 leaves the fluid's density out,
its eq. 5 has it), Purdue University's demonstration page and Wikipedia's articles. No source
read gives a measured angle of a balloon in a car: the page compares with none. The expected
values are the sources' formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import balloon_in_car as engine

_FIELD = Source(
    cite="G. T. Pickett, “Volume Integral of the Pressure Gradient and Archimede’s Principle”, arXiv:1407.7562 (2014), "
    "text around eq. 9",
    url="https://arxiv.org/abs/1407.7562",
    quote="A pressure field is immediately set up in the fluid (on the timescale it would take a shockwave to traverse "
    "the bottle) with a large pressure at the rear of the bottle, and a smaller pressure at the front.",
)
_PARADOX = Source(
    cite="Purdue University, Department of Physics and Astronomy, demonstration 1E-02 “Balloon Paradox”",
    url="https://www.physics.purdue.edu/demos/display_page.php?item=1E-02",
    quote='A helium balloon suspended from the bottom of the box will thus float "upward" along that direction and an '
    'air-filled balloon will hang "downward," i.e. downward and to the left.',
)
_LIFT = Source(
    cite="Wikipedia, “Lifting gas”, § Hydrogen versus helium (at sea level and 0 °C)",
    url="https://en.wikipedia.org/wiki/Lifting_gas",
    quote="The amount of mass that can be lifted by helium in air at sea level is: (1.292 − 0.178) kg/m3 = 1.114 kg/m3",
)
_CIRCLE = Source(
    cite="Wikipedia, “Centripetal force”, § Formulae (the rate given there: v²/r)",
    url="https://en.wikipedia.org/wiki/Centripetal_force",
    quote="From the kinematics of curved motion it is known that an object moving at tangential speed v along a path "
    "with radius of curvature r accelerates toward the center of curvature at a rate",
)
_CURVE = Source(
    cite="Wikipedia, “Archimedes’ principle”, example of a helium balloon in a moving car",
    url="https://en.wikipedia.org/wiki/Archimedes%27_principle",
    quote="When increasing speed or driving in a curve, the air moves in the opposite direction to the car's "
    'acceleration. However, due to buoyancy, the balloon is pushed "out of the way" by the air and will drift in the '
    "same direction as the car's acceleration.",
)
_ADDED = Source(
    cite="Wikipedia, “Added mass”, on a sphere of radius r",
    url="https://en.wikipedia.org/wiki/Added_mass",
    quote="which is half the volume of the sphere times the density of the fluid.",
)
_PENDULUM = Source(
    cite="Wikipedia, “Pendulum”, § Period of oscillation, eq. 1 (T ≈ 2π·√(L/g))",
    url="https://en.wikipedia.org/wiki/Pendulum",
    quote="The period of swing of a simple gravity pendulum depends on its length, the local strength of gravity, and to "
    "a small extent on the maximum angle that the pendulum swings away from vertical, θ0, called the amplitude.",
)

#: The numbers, written out again by hand: gravity, air and helium at 20 °C, the balloon of 28 cm.
_G = 9.80665
_AIR = 1.2041
_COOL = 273.15 / 293.15
_VOLUME = math.pi / 6 * 0.28**3
_START = engine.Drive()
_BRAKE = engine.Drive(accel_ms2=-6.0)
_BUS = engine.Drive(accel_ms2=1.2)


def _expected_period() -> float:
    """T = 2π·√(l·M/(N·g′)): the lift N·g′ pulls back what has the moved mass M."""
    balloon = 0.003 + 0.1786 * _COOL * _VOLUME
    moved = balloon + _AIR * _VOLUME / 2
    lift = _AIR * _VOLUME - balloon
    return 2 * math.pi * math.sqrt(0.6 * moved / (lift * math.sqrt(_G**2 + 3**2)))


def _setting(drive: engine.Drive) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "accel_ms2": drive.accel_ms2,
        "push_s": drive.push_s,
        "string_m": drive.string_m,
        "diameter_m": drive.diameter_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="slant",
        unit="°",
        # Along the string the pressure falls fastest: atan(3 / 9.80665) = 17.01°.
        expected=lambda: math.degrees(math.atan(3 / _G)),
        measured=lambda: engine.figures(_START).lean_deg,
        # The same formula by another hand: only the last bits may differ. So below, but for the lift.
        tolerance=1e-9,
        sources=(_FIELD, _PARADOX),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="pressure",
        unit="Pa",
        # 1.2041 · (−6) · 2.5 = −18.06 Pa: braking, it is higher at the front.
        expected=lambda: -1.2041 * 6 * 2.5,
        measured=lambda: engine.figures(_BRAKE).pressure_pa,
        tolerance=1e-9,
        sources=(_FIELD,),
        derived=True,
        setting=_setting(_BRAKE),
    ),
    Case(
        key="lift",
        unit="g",
        # 1.114 kg/m³ at 0 °C, thinner by 273.15/293.15 at 20 °C, times 11.49 l, less the 3 g of skin: 8.93 g.
        expected=lambda: 1000 * (1.114 * _COOL * _VOLUME - 0.003),
        measured=lambda: engine.figures(_START).lift_g,
        # The source rounds both densities to a gram per cubic metre.
        tolerance=1e-3,
        sources=(_LIFT,),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="bend",
        unit="m",
        # (50/3.6)² / 1.2 = 160.8 m.
        expected=lambda: (50 / 3.6) ** 2 / 1.2,
        measured=lambda: engine.figures(_BUS).bend_m or 0.0,
        tolerance=1e-9,
        sources=(_CIRCLE, _CURVE),
        setting=_setting(_BUS),
    ),
    Case(
        key="period",
        unit="s",
        expected=_expected_period,
        measured=lambda: engine.figures(_START).period_s,
        tolerance=1e-9,
        sources=(_PENDULUM, _ADDED),
        derived=True,
        setting=_setting(_START),
    ),
)
