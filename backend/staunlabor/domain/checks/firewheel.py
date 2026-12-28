"""The Catherine wheel, checked: the rockets' torque, the speed at which the drag equation holds them, and the rocket equation without air,
each with a certified model rocket motor's figures; then one rocket instead of two, a bar that stands in the wind, and the time to the
standstill.

The three derived cases set the engine to a wheel on which one thing alone decides. What is measured is the engine's :func:`figures`, the
numbers the page shows. The rocket motor's figures are read in the sheet of the NAR's test of 1995.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rocket_wheel as engine

_NAR = Source(
    cite="NAR Standards and Testing, certification sheet of the Estes C6 (tested 25 March 1995, updated 8/96)",
    url="https://www.europerocketry.com/uploads/media/C6_01.pdf",
    quote="Propellant Type: Black Powder; Propellant Mass: 10.8 grams; Casing Dimensions: 18 mm × 70 mm; Total Impulse: 8.82 newton-seconds; "
    "Burn Time: 1.86 seconds; Average Thrust: 4.74 newtons; Mass After Firing: 9.4 grams",
)
_TORQUE = Source(
    cite="Wikipedia, Torque",
    url="https://en.wikipedia.org/wiki/Torque",
    quote="The torque about an axis can be calculated by multiplying the linear force applied perpendicularly to a lever multiplied by its "
    "distance from the lever's fulcrum (the length of the lever arm).",
)
_CHANGE = Source(
    cite="Wikipedia, Torque, § Relationship with the angular momentum",
    url="https://en.wikipedia.org/wiki/Torque",
    quote="The net torque on a body determines the rate of change of the body's angular momentum",
)
_DRAG = Source(
    cite="Wikipedia, Drag equation",
    url="https://en.wikipedia.org/wiki/Drag_equation",
    quote="the drag equation is a formula used to calculate the force of drag experienced by an object due to movement through a fully "
    "enclosing fluid. The equation is: F_d = ½ ρ u² c_d A",
)
_ROCKET = Source(
    cite="Wikipedia, Tsiolkovsky rocket equation",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation",
    quote="The maximum change of velocity of the vehicle, Δv (with no external forces acting) is: Δv = v_e ln (m_0/m_f)",
)

#: The sheet's: thrust, N, burn time, s, impulse, N·s, powder and what is left, g.
_THRUST, _BURN, _IMPULSE, _POWDER, _LEFT = 4.74, 1.86, 8.82, 10.8, 9.4
_AIR = 1.2
_FACE = math.pi * 0.009**2

#: Two such motors on a bar that neither weighs nor stands in the wind, on a pin without friction.
_BARE = engine.Setup(thrust_n=_THRUST, burn_s=_BURN, bar_mm=0.0, friction_mnm=0.0)
_VACUUM = engine.Setup(thrust_n=_THRUST, burn_s=_BURN, bar_mm=0.0, friction_mnm=0.0, air_kg_m3=0.0)
_PAIR = engine.Setup(friction_mnm=0.0)
_ONE = engine.Setup(rockets=1, friction_mnm=0.0)
#: A bar of 10 mm so long that a quarter of each half's face is three times a rocket's.
_LONG = 4 * 3 * _FACE / 0.010
_WITH_BAR = engine.Setup(radius_m=_LONG, friction_mnm=0.0)
_WITHOUT = engine.Setup(radius_m=_LONG, bar_mm=0.0, friction_mnm=0.0)
_COAST = engine.Setup(thrust_n=_THRUST, burn_s=_BURN, bar_mm=0.0, friction_mnm=50.0, air_kg_m3=0.0)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "rockets": s.rockets,
        "thrust_n": s.thrust_n,
        "burn_s": s.burn_s,
        "radius_m": s.radius_m,
        "bar_mm": s.bar_mm,
        "friction_mnm": s.friction_mnm,
        "air_kg_m3": s.air_kg_m3,
    }


def _standstill() -> float:
    """Seconds: the rockets' gain at the rim, less what the pin takes meanwhile, and then the pin alone."""
    gas, powder, left, radius, pin = _IMPULSE / (_POWDER / 1000), _THRUST * _BURN, _LEFT / 1000, 0.3, 0.050
    gain = gas * math.log(1 + powder / gas / left)
    omega = gain / radius * (1 - pin / (2 * _THRUST * radius))
    return _BURN + 2 * left * radius**2 * omega / pin


CASES: tuple[Case, ...] = (
    Case(
        key="torque",
        unit="N·m",
        expected=lambda: 2 * _THRUST * 0.3,
        measured=lambda: engine.figures(_BARE).push_nm,
        tolerance=1e-9,
        sources=(_TORQUE, _NAR),
        setting=_setting(_BARE),
    ),
    Case(
        key="air",
        unit="m/s",
        expected=lambda: math.sqrt(2 * _THRUST / (_AIR * 1.15 * _FACE)),
        measured=lambda: engine.figures(_BARE).top_m_s,
        tolerance=1e-9,
        sources=(_DRAG, _NAR),
        setting=_setting(_BARE),
    ),
    Case(
        key="vacuum",
        unit="m/s",
        # The sheet's thrust times its time is 8.816 N·s, not 8.82: the engine's powder is that much less.
        expected=lambda: _IMPULSE / (_POWDER / 1000) * math.log((_LEFT + _POWDER) / _LEFT),
        measured=lambda: engine.figures(_VACUUM).out_m_s,
        tolerance=0.001,
        sources=(_ROCKET, _NAR),
        setting=_setting(_VACUUM),
    ),
    Case(
        key="one",
        unit="",
        expected=lambda: 1 / math.sqrt(2),
        measured=lambda: engine.figures(_ONE).top_turns_s / engine.figures(_PAIR).top_turns_s,
        tolerance=1e-9,
        sources=(_DRAG, _TORQUE),
        derived=True,
        setting=_setting(_ONE),
    ),
    Case(
        key="bar",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_WITH_BAR).top_m_s / engine.figures(_WITHOUT).top_m_s,
        tolerance=1e-9,
        sources=(_DRAG, _TORQUE),
        derived=True,
        setting=_setting(_WITH_BAR),
    ),
    Case(
        key="coast",
        unit="s",
        expected=_standstill,
        measured=lambda: engine.figures(_COAST).stop_s,
        tolerance=1e-9,
        sources=(_CHANGE, _ROCKET, _NAR),
        derived=True,
        setting=_setting(_COAST),
    ),
)
