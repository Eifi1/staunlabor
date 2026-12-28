"""The falling apple, checked: when the ball is under the branch, how high it meets the apple and the angle for an apple that stays, against
published formulas; the apple's fall in air, against the closed form for a body falling in air; and, derived, by how much the ball passes an apple
that lets go late, and by how much with air, summed up by hand in small steps.

No measured throw was found, so none of the cases holds the page against a real apple.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import falling_target as engine

_PROJECTILE = "https://en.wikipedia.org/wiki/Projectile_motion"
_TIME = Source(
    cite="Wikipedia, “Projectile motion”, Time of flight to the target's position",
    url=_PROJECTILE,
    quote="x = v₀ t cos(θ) … This equation will give the total time t the projectile must travel for to reach the target's horizontal "
    "displacement, neglecting air resistance.",
)
_HEIGHT = Source(
    cite="Wikipedia, “Projectile motion”, Displacement",
    url=_PROJECTILE,
    quote="At any time t, the projectile's horizontal and vertical displacement are: x(t) = v₀ t cos(θ), y(t) = v₀ t sin(θ) − ½gt².",
)
_SAME = Source(
    cite="Wikipedia, “Monkey and hunter”",
    url="https://en.wikipedia.org/wiki/Monkey_and_hunter",
    quote="Because the force of gravity accelerates the dart and the monkey equally, they fall the same distance in the same time",
)
_ANGLE = Source(
    cite="Wikipedia, “Projectile motion”, Angle θ required to hit coordinate (x, y)",
    url=_PROJECTILE,
    quote="θ = arctan((v² ± √(v⁴ − g(gx² + 2yv²)))/(gx))",
)
_FALL = Source(
    cite="Wikipedia, “Free fall”, Uniform gravitational field with air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="v∞ = √(2mg/(ρC_D A)). … y = y₀ + (v∞²/g) ln cosh(gt/v∞).",
)
_APPLE = Source(
    cite="K. Kheiralipour and others, “Some physical and hydrodynamic properties of two varieties of apple (Malus domestica Borkh L.)”, "
    "International Agrophysics 22 (2008) 225–229, table 1, Delbarstival",
    url="https://www.international-agrophysics.org/pdf-106498-37340?filename=Some-physical-and-hydrody.pdf",
    quote="Geometric mean diameter (mm) … 63.38±3.89 … Mass of fruit (g) … 118.43±20.97",
)
_SPHERE = Source(
    cite="Wikipedia, “Drag coefficient”",
    url="https://en.wikipedia.org/wiki/Drag_coefficient",
    quote="A smooth sphere, for example, has a c_d that varies from high values for laminar flow to 0.47 for turbulent flow.",
)
_BALL = Source(
    cite="R. Cross, “Ball Trajectories”, chapter 42 (author’s PDF, University of Sydney), Formula for drag force",
    url="https://www.physics.usyd.edu.au/~cross/TRAJECTORIES/42.%20Ball%20Trajectories.pdf",
    quote="For a relatively new tennis ball, Cd is about 0.55. … A standard new ball of radius 3.3 cm therefore experiences a "
    "backwards force F = 0.55 x 0.00342 x 1.21 x v²/2",
)
_NEWTON = Source(
    cite="Wikipedia, “Projectile motion”, Trajectory of a projectile with air resistance",
    url=_PROJECTILE,
    quote="Newton drag: F_air = −k |v|·v (for Re ≳ 1000)",
)

_PAGE = engine.Throw()
_G = 9.80665
_LINE = math.hypot(9.0, 4.0)
#: Until the page's ball is under the branch, without air, s.
_T = _LINE / 15.0
_LATE = replace(_PAGE, late_s=0.2)
_WINDY = replace(_PAGE, air="with")
_STAYS = replace(_PAGE, apple="stays", above_m=engine.figures(_PAGE).still_above_m or 0.0)
#: ½·ρ·C_D·A/m of ball and apple, 1/m.
_K_BALL = 0.55 * math.pi * 0.033**2 * 1.21 / 2 / 0.057
_K_APPLE = 0.47 * math.pi * (0.06338 / 2) ** 2 * 1.21 / 2 / 0.11843


def _passed(throw: engine.Throw) -> engine.Moment:
    """Ball and apple as the ball crosses the vertical under the branch."""
    shot = engine.shot(throw)
    return engine.moment(throw, shot.path, shot.pass_s or 0.0)


def _fallen_in_air(t: float) -> float:
    fastest = math.sqrt(_G / _K_APPLE)
    return fastest**2 / _G * math.log(math.cosh(_G * t / fastest))


def _gap_in_steps() -> float:
    """The page's throw in air, by hand: the midpoint rule, 20 µs a step, until the ball is 9 m away."""
    h = 2e-5
    x, y, u, w, t = 0.0, 0.0, 15.0 * 9 / _LINE, 15.0 * 4 / _LINE, 0.0
    while True:
        speed = math.hypot(u, w)
        um, wm = u - h / 2 * _K_BALL * speed * u, w - h / 2 * (_G + _K_BALL * speed * w)
        if x + h * um >= 9.0:
            rest = (9.0 - x) / um
            return y + rest * wm - (4.0 - _fallen_in_air(t + rest))
        x, y, t = x + h * um, y + h * wm, t + h
        speed = math.hypot(um, wm)
        u, w = u - h * _K_BALL * speed * um, w - h * (_G + _K_BALL * speed * wm)


CASES: tuple[Case, ...] = (
    Case(
        key="time",
        unit="s",
        expected=lambda: 9.0 / (15.0 * math.cos(math.atan2(4.0, 9.0))),
        measured=lambda: engine.shot(_PAGE).pass_s or 0.0,
        tolerance=1e-9,
        sources=(_TIME,),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="meeting",
        unit="m",
        expected=lambda: 15.0 * _T * math.sin(math.atan2(4.0, 9.0)) - _G * _T**2 / 2,
        # The apple's height there, not the ball's: the same, if the exhibit's claim holds.
        measured=lambda: _passed(_PAGE).apple_m,
        tolerance=1e-9,
        sources=(_HEIGHT, _SAME),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="angle",
        unit="°",
        expected=lambda: math.degrees(
            math.atan((15.0**2 - math.sqrt(15.0**4 - _G * (_G * 9.0**2 + 2 * 4.0 * 15.0**2))) / (_G * 9.0))
        ),
        measured=lambda: math.degrees(math.atan2(_STAYS.up_m + _STAYS.above_m, _STAYS.apart_m)),
        tolerance=1e-9,
        sources=(_ANGLE,),
        setting=dict(asdict(_STAYS)),
    ),
    Case(
        key="fall",
        unit="m",
        expected=lambda: _fallen_in_air(engine.shot(_WINDY).pass_s or 0.0),
        measured=lambda: _passed(_WINDY).fallen_m,
        tolerance=1e-9,
        sources=(_FALL, _APPLE, _SPHERE),
        setting=dict(asdict(_WINDY)),
    ),
    Case(
        key="late",
        unit="m",
        expected=lambda: -_G * 0.2 * (_T - 0.1),
        measured=lambda: engine.shot(_LATE).gap_m or 0.0,
        tolerance=1e-9,
        sources=(_HEIGHT, _SAME),
        setting=dict(asdict(_LATE)),
        derived=True,
    ),
    Case(
        key="air",
        unit="m",
        expected=_gap_in_steps,
        measured=lambda: engine.shot(_WINDY).gap_m or 0.0,
        tolerance=1e-6,
        sources=(_NEWTON, _BALL, _FALL),
        setting=dict(asdict(_WINDY)),
        derived=True,
    ),
)
