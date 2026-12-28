"""Catching a high ball, checked: two of McLeod and Dienes' three balls at a man 45 m away, against where they say they come down; their
steeper ball with the air's drag and without it; Chapman's even rate for a parabola that lands at the eyes (derived); and the runner by the
rule, who must stand where the ball comes down as it does.

The sources were read on 2026-12-28. McLeod and Dienes (1996) in the author's copy; the scan's letters are set right (``α``, ``t²``).
Chapman's paper of 1968 is behind a paywall and is quoted as they report it. The expected values are the sources' own numbers, or their
formula worked by hand.

What is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import catching_fly_ball as engine

_URL = "https://users.sussex.ac.uk/~dienes/McLeod%20&%20Dienes%201996.pdf"
_CITE = (
    "P. McLeod, Z. Dienes, “Do Fielders Know Where to Go to Catch the Ball or Only How to Get There?”, J. Exp. Psychol.: "
    "Human Perception and Performance 22 (1996), 531–543"
)

_BALLS = Source(
    cite=f"{_CITE}, p. 531",
    url=_URL,
    quote="Figure 1 shows the trajectories of three balls projected at 45° and approximately 22, 24, and 26 m/s toward a stationary "
    "fielder 45 m away. They will land 5 m in front of, at, or 5 m behind the fielder, respectively.",
)
_DRAG = Source(
    cite=f"{_CITE}, Figure 1",
    url=_URL,
    quote="The trajectories of three balls projected at 45° and a velocity (v) of 22.3, 24.0, and 25.7 m/s, respectively, toward a "
    "fielder 45 m away. They experienced a deceleration due to aerodynamic drag proportional to v². The constant of proportionality was "
    "0.007 m⁻¹, a value typical of objects such as cricket balls (Daish, 1972).",
)
_STEEP = Source(
    cite=f"{_CITE}, footnote 6",
    url=_URL,
    quote="For example, the ball projected at 64° and 24 m/s in Experiment 2 traveled 36 m. In parabolic flight, it would have traveled "
    "about 46 m.",
)
_CHAPMAN = Source(
    cite=f"{_CITE}, p. 531, on S. Chapman, “Catching a baseball”, Am. J. Phys. 36 (1968), 868–870",
    url=_URL,
    quote="He showed that if α is the angle of elevation of gaze from the fielder to the ball, then the acceleration of the tangent of α, "
    "d²(tan α)/dt², will be zero if, and only if, the fielder is standing at the place where the ball will land.",
)
_RULE = Source(
    cite=f"{_CITE}, abstract",
    url=_URL,
    quote="They ran at a speed that kept the acceleration of the tangent of the angle of elevation of gaze to the ball at 0. This "
    "algorithm does not tell fielders where or when the ball will land, but it ensures that they run through the place where the ball "
    "drops to catch height at the precise moment that the ball arrives there. The algorithm leads to interception of the ball "
    "irrespective of the effect of wind resistance on the trajectory of the ball.",
)

#: The speed at which a parabola at 45° lands 45 m off: v² = g·45 m.
_LEVEL_M_S = math.sqrt(9.81 * 45)


def _figures(speed: float, angle: float = 45.0, drag: float = 0.007, runner: str = "rule") -> engine.CatchFigures:
    throw = engine.Throw(speed_m_s=speed, angle_deg=angle, drag_per_m=drag, runner=runner)
    balls = engine.flight(throw)
    return engine.figures(throw, balls, engine.run(throw, balls))


def _setting(speed: float, angle: float = 45.0, drag: float = 0.007, runner: str = "rule") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's runner and the case's ball."""
    return {"speed_m_s": speed, "angle_deg": angle, "drag_per_m": drag, "top_m_s": 7.0, "wait_s": 0.5, "runner": runner}


CASES: tuple[Case, ...] = (
    Case(
        key="front",
        unit="m",
        # 45 m − 5 m.
        expected=lambda: 45.0 - 5.0,
        measured=lambda: _figures(22.3).land_m,
        # The source gives whole metres: half a one is 1.3 %; the engine is 0.24 % off.
        tolerance=0.0125,
        sources=(_BALLS, _DRAG),
        setting=_setting(22.3),
    ),
    Case(
        key="behind",
        unit="m",
        # 45 m + 5 m.
        expected=lambda: 45.0 + 5.0,
        measured=lambda: _figures(25.7).land_m,
        # Half a metre of 50.
        tolerance=0.01,
        sources=(_BALLS, _DRAG),
        setting=_setting(25.7),
    ),
    Case(
        key="steep",
        unit="m",
        expected=lambda: 36.0,
        measured=lambda: _figures(24.0, 64.0).land_m,
        # A measured flight, its drag the ball's own and not given; with 0.007 a metre the engine is 3.0 % short.
        tolerance=0.04,
        sources=(_STEEP, _DRAG),
        setting=_setting(24.0, 64.0),
    ),
    Case(
        key="no_air",
        unit="m",
        expected=lambda: 46.0,
        measured=lambda: _figures(24.0, 64.0, 0.0).land_m,
        # "About 46 m": half a metre is 1.1 %; the engine is 0.6 % over.
        tolerance=0.011,
        sources=(_STEEP,),
        setting=_setting(24.0, 64.0, 0.0),
    ),
    Case(
        key="even",
        unit="1/s",
        # g/(2·v·cos 45°) = 9.81/(2 · 14.86) = 0.3302 a second.
        expected=lambda: 9.81 / (2 * _LEVEL_M_S * math.cos(math.radians(45))),
        measured=lambda: _figures(_LEVEL_M_S, drag=0.0, runner="stand").rate_end or 0.0,
        # The engine steps the parabola exactly: rounding only, magnified by the short way left.
        tolerance=1e-9,
        sources=(_CHAPMAN,),
        derived=True,
        setting=_setting(_LEVEL_M_S, drag=0.0, runner="stand"),
    ),
    Case(
        key="meets",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: _figures(25.7).miss_m,
        # A centimetre: the steps of a 240th of a second; the engine is under a millimetre off.
        tolerance=0.01,
        sources=(_RULE, _DRAG),
        setting=_setting(25.7),
    ),
)
