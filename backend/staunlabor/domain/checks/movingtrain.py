"""The ball in the moving train, checked: the time of the fall, Galileo's landing at the foot at the greatest speed, the way seen from the
platform and its parabola, and the landing in a train that brakes or comes to a stand meanwhile.

What is measured is the engine's :func:`figures` and :func:`moment`, the numbers the page shows. The two derived cases with a braking train
work the ways of train and ball out apart and take their difference.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import galilean_relativity as engine

_FALL = Source(
    cite="Wikipedia, Free fall, § Uniform gravitational field without air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="v(t) = −gt and y_0 − y(t) = ½gt²",
)
_GRAVITY = Source(
    cite="Wikipedia, Standard gravity",
    url="https://en.wikipedia.org/wiki/Standard_gravity",
    quote="It is a constant defined by ISO standard 80000 as 9.80665 m/s²",
)
_SHIP = Source(
    cite="Wikipedia, Galileo's ship, § 1632 thought experiment",
    url="https://en.wikipedia.org/wiki/Galileo%27s_ship",
    quote="a person on a uniformly moving ship has no sense of movement and so a cannonball dropped from the top of the mast would fall "
    "directly to the foot",
)
_PROJECTILE = Source(
    cite="Wikipedia, Projectile motion",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="the horizontal motion occurs at a constant velocity, while the vertical motion experiences uniform acceleration",
)
_FRAMES = Source(
    cite="Wikipedia, Galilean invariance, § Formulation",
    url="https://en.wikipedia.org/wiki/Galilean_invariance",
    quote="Consider a point object whose position is given by functions r′(t) in S′ and r(t) in S. We see that r(t) = r′(t) + vt.",
)
_BRAKES = Source(
    cite="Wikipedia, London Underground S Stock",
    url="https://en.wikipedia.org/wiki/London_Underground_S_Stock",
    quote="1.15 m/s² (service); 1.4 m/s² (emergency)",
)

#: The S Stock's service braking, m/s².
_SERVICE = 1.15

_START = engine.Setup()
_FAST = engine.Setup(speed_km_h=300.0, height_m=2.0)
_BRAKING = engine.Setup(ride="brakes", change_m_s2=_SERVICE)
#: Slow enough that the train stands before the ball is down.
_STANDS = engine.Setup(speed_km_h=3.6, ride="brakes", change_m_s2=2.5)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {"speed_km_h": s.speed_km_h, "ride": s.ride, "change_m_s2": s.change_m_s2, "height_m": s.height_m}


CASES: tuple[Case, ...] = (
    Case(
        key="fall",
        unit="s",
        expected=lambda: math.sqrt(2 * 1.5 / 9.80665),
        measured=lambda: engine.figures(_START).fall_s,
        tolerance=1e-9,
        sources=(_FALL, _GRAVITY),
        setting=_setting(_START),
    ),
    Case(
        key="foot",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_FAST).ahead_m,
        tolerance=1e-9,
        sources=(_SHIP,),
        setting=_setting(_FAST),
    ),
    Case(
        key="way",
        unit="m",
        expected=lambda: 100 / 3.6 * math.sqrt(2 * 1.5 / 9.80665),
        measured=lambda: engine.figures(_START).ball_m,
        tolerance=1e-9,
        sources=(_PROJECTILE, _FALL),
        setting=_setting(_START),
    ),
    Case(
        key="quarter",
        unit="m",
        # Half the way there and a quarter of the way down: the parabola.
        expected=lambda: 0.75 * 1.5,
        measured=lambda: engine.moment(_START, engine.figures(_START).fall_s / 2).height_m,
        tolerance=1e-9,
        sources=(_FALL, _PROJECTILE),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="brake",
        unit="m",
        expected=lambda: _SERVICE / 9.80665 * 1.5,
        measured=lambda: engine.figures(_BRAKING).ahead_m,
        tolerance=1e-9,
        sources=(_FALL, _FRAMES, _BRAKES),
        derived=True,
        setting=_setting(_BRAKING),
    ),
    Case(
        key="stands",
        unit="m",
        # The ball flies on at 1 m/s; the train needs 1²/(2·2.5) = 0.2 m to stand.
        expected=lambda: 1.0 * math.sqrt(2 * 1.5 / 9.80665) - 1.0**2 / (2 * 2.5),
        measured=lambda: engine.figures(_STANDS).ahead_m,
        tolerance=1e-9,
        sources=(_FALL, _PROJECTILE),
        derived=True,
        setting=_setting(_STANDS),
    ),
)
