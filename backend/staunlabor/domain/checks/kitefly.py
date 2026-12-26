"""The kite on its line, checked against NASA Glenn's pages on kites and a wind tunnel: the lift of a flat plate twice as wide as deep
(P. Gutierrez-Castillo and others, 2020, their Figure 2, read off by eye); four times the lift in twice the wind; the wind a kite feels
while its line is pulled in; and, derived from the same equations, the line's angle at 5 m/s, the least wind and the angle no wind takes
the line beyond.

The task named Wikipedia's "Kite" and "Aerodynamics": they name the forces and give no equation and no number for a kite. NASA's
correction of the lift for a short wing was not taken (see ``kite_equilibrium``), and no measured line angle of a real diamond kite was
found, so the three angles and winds are derived.

What is measured is the engine's :func:`figures` and :func:`moment`, which the page draws through its port (``simulate/kitefly.ts``).
The expected values are worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kite_equilibrium as engine

_NASA = "https://www.grc.nasa.gov/www/k-12/airplane"

_PLATE = Source(
    cite="P. Gutierrez-Castillo, J. Aguilar-Cabello, S. Alcalde-Morales, L. Parras, C. del Pino, “On the lift curve slope for "
    "rectangular flat plate wings at moderate Reynolds number”, preprint, 16 October 2020, Figure 2(a), read at 10° (about 0.43)",
    url="https://riuma.uma.es/bitstreams/bd7972ab-c995-401b-9be9-6341753861b7/download",
    quote="A flat plate of AR = 2 at Re = 160×10³ was used to compare the results with the well-known, established results of "
    "Pelletier and Mueller",
)
_HELMBOLD = Source(
    cite="the same preprint, equation (4)",
    url="https://riuma.uma.es/bitstreams/bd7972ab-c995-401b-9be9-6341753861b7/download",
    quote="assuming an elliptic span loading Helmbold derived the third equation that is widely used for wing design",
)
_LIFT = Source(
    cite="NASA Glenn Research Center, “Kite Lift Equations”",
    url=f"{_NASA}/kitelift.html",
    quote="The lift L is equal to a lift coefficient Cl times the projected surface area A times the air density r times one half the "
    "square of the wind velocity V .",
)
_SQUARE = Source(
    cite="NASA Glenn Research Center, “Kite Lift Equations”",
    url=f"{_NASA}/kitelift.html",
    quote="The lift changes with the square of the velocity .",
)
_PULLED = Source(
    cite="NASA Glenn Research Center, “Kite Lift Equations”",
    url=f"{_NASA}/kitelift.html",
    quote="if you pull on the control line the velocity is the wind speed plus the speed of your pull",
)
_DRAG = Source(
    cite="NASA Glenn Research Center, “Kite Drag Equations”",
    url=f"{_NASA}/kitedrag.html",
    quote="Cd = Cdo + Cl^2 / (.7 * pi * AR) ) where Cl is the lift coefficient , the .7 is an efficiency factor for rectangular wing "
    "shapes",
)
_PLATE_DRAG = Source(
    cite="NASA Glenn Research Center, “Kite Drag Equations”",
    url=f"{_NASA}/kitedrag.html",
    quote="the drag coefficient Cdo is equal to 1.28 times times the trigonometric sine, sin , of the angle a",
)
_ANGLE = Source(
    cite="NASA Glenn Research Center, “Control Line Equations”",
    url=f"{_NASA}/kitesag.html",
    quote="If the line were straight, we could determine an angle b which is the slope of the line: dY/dX = tan(b) = (L - W) / D",
)
_LAUNCH = Source(
    cite="NASA Glenn Research Center, “Kite Launch and Flight”",
    url=f"{_NASA}/kitefly.html",
    quote="To launch the kite (1), we have to create a lift force which is greater than the weight of the kite.",
)

#: At 15° for a kite twice as wide as deep, worked by hand: 2π · 0.261799/(√2 + 1) and 1.28 · 0.258819 + 0.681357²/(1.4π).
_LIFT_15 = 2 * math.pi * 0.2617993878 / (math.sqrt(2) + 1)
_DRAG_15 = 1.28 * 0.2588190451 + _LIFT_15**2 / (1.4 * math.pi)
#: ½ · 1.229 kg/m³ · 0.5 m², the kite's push at 1 m/s and a coefficient of 1; and the weight of 150 g.
_PUSH = 0.30725
_WEIGHT = 0.15 * 9.80665


def _setting(wind: float, tilt: float) -> dict[str, float | str]:
    """What "Set it up" sets: the wind, the tilt, and the page's kite."""
    return {"wind_m_s": wind, "tilt_deg": tilt, "mass_kg": 0.15}


def _pulled() -> float:
    """The wind felt by a kite that is drawn along the ground at 1 m/s in a wind of 2 m/s."""
    drawn = engine.State(x_m=30.0, y_m=0.0, vx_m_s=-1.0, vy_m_s=0.0, line_m=30.0)
    return engine.moment(engine.Setup(wind_m_s=2.0, reel_m_s=1.0), drawn, -1.0).felt_m_s


CASES: tuple[Case, ...] = (
    Case(
        key="plate",
        unit="",
        expected=lambda: 0.43,
        # 2π · 0.17453/(√2 + 1) = 0.454.
        measured=lambda: engine.figures(engine.Setup(tilt_deg=10.0)).lift_n / (_PUSH * 25),
        # A figure read by eye, and a formula that leaves out friction and the plate's edges.
        tolerance=0.08,
        sources=(_PLATE, _HELMBOLD),
        setting=_setting(5.0, 10.0),
    ),
    Case(
        key="square",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(engine.Setup(wind_m_s=10.0)).lift_n / engine.figures(engine.Setup()).lift_n,
        tolerance=1e-6,
        sources=(_SQUARE, _LIFT),
        setting=_setting(10.0, 15.0),
    ),
    Case(
        key="pulled",
        unit="m/s",
        expected=lambda: 3.0,
        measured=_pulled,
        tolerance=1e-6,
        sources=(_PULLED,),
        setting={**_setting(2.0, 15.0), "reel_m_s": 1.0},
    ),
    Case(
        key="angle",
        unit="°",
        # (5.234 − 1.471)/3.355 = 1.121, so 48.27°.
        expected=lambda: math.degrees(math.atan((_PUSH * 25 * _LIFT_15 - _WEIGHT) / (_PUSH * 25 * _DRAG_15))),
        measured=lambda: engine.figures(engine.Setup()).angle_deg,
        tolerance=1e-6,
        sources=(_ANGLE, _LIFT, _HELMBOLD, _PLATE_DRAG, _DRAG),
        derived=True,
        setting=_setting(5.0, 15.0),
    ),
    Case(
        key="least",
        unit="m/s",
        # √(1.471/(0.30725 · 0.6814)) = 2.651 m/s.
        expected=lambda: math.sqrt(_WEIGHT / (_PUSH * _LIFT_15)),
        measured=lambda: engine.figures(engine.Setup()).least_wind_m_s,
        tolerance=1e-6,
        sources=(_LAUNCH, _LIFT, _HELMBOLD),
        derived=True,
        setting=_setting(2.6, 15.0),
    ),
    Case(
        key="limit",
        unit="°",
        # 0.6814/0.4368 = 1.560, so 57.33°.
        expected=lambda: math.degrees(math.atan(_LIFT_15 / _DRAG_15)),
        measured=lambda: engine.figures(engine.Setup(wind_m_s=12.0)).limit_deg,
        tolerance=1e-6,
        sources=(_ANGLE, _HELMBOLD, _PLATE_DRAG, _DRAG),
        derived=True,
        setting=_setting(12.0, 15.0),
    ),
)
