"""The load hangs still, checked: after half a small swing (Huygens's law) the load is under its trolley again; two halves with that wait
between them leave nothing (Singh and Singhose); how far the wait may be off with two and with three pushes (Manning's thesis); and,
derived, how far the load swings after one single push and how much later the trolley gets there with two."""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import input_shaping as engine

_TUTORIAL = "https://code.eng.buffalo.edu/tdf/papers/acc_tut.pdf"
_TUTORIAL_CITE = "T. Singh and W. Singhose, “Tutorial on Input Shaping/Time Delay Control of Maneuvering Flexible Structures”, Section 2.1"
_HALF = Source(
    cite=_TUTORIAL_CITE,
    url=_TUTORIAL,
    quote="they occur at multiples of the half period of vibration. To cancel the vibration in the shortest amount of time, "
    "choose the smallest value for t2",
)
_HUYGENS = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, Eq. for the period at small angles, T₀ = 2π√(ℓ/g)",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="which is known as Christiaan Huygens's law for the period.",
)
_CANCEL = Source(
    cite="Wikipedia, “Input shaping”, Example",
    url="https://en.wikipedia.org/wiki/Input_shaping",
    quote="if the original step input is applied at half magnitude, and again at half magnitude 0.5 seconds later (which for "
    "1 Hz is half the period of the resonant frequency), the resulting oscillations in the system are out of phase and cancel entirely.",
)
_WIDTH = Source(
    cite="R. C. Manning, “Improving the Control of Two-Mode Flexible Systems with Input Shaping”, Master's thesis, Georgia "
    "Institute of Technology (2008), Section 1.2",
    url="https://repository.gatech.edu/server/api/core/bitstreams/9d7cdf7b-378b-403d-8607-d33beba02be9/content",
    quote="ZV input shapers have a very small insensitivity, 0.06 (±3%), around the modeled frequency, ωm. By enforcing (7), "
    "the insensitivity increases to 0.29 (±14.5%).",
)
_MODEL = Source(
    cite="K. Sorensen, W. Singhose and S. Dickerson, “A Controller Enabling Precise Positioning and Sway Reduction in Cranes "
    "with On-Off Actuation”, IFAC World Congress (2005), Section 4",
    url="https://skoge.folk.ntnu.no/prost/proceedings/ifac2005/Fullpapers/05030.pdf",
    quote="The state, q2, represents the relative horizontal displacement between the overhead support point and the payload.",
)
_LONGER = Source(
    cite="R. C. Manning, Master's thesis, Georgia Institute of Technology (2008), Section 1.2",
    url=_WIDTH.url,
    quote="When using an input shaper, the command is extended by the duration of the shaper, in this example, 0.5 seconds.",
)

_HALF_S = math.pi * math.sqrt(5.5 / 9.81)
_ONE = engine.Setup(pushes=1)
_TWO = engine.Setup(wait_s=_HALF_S)
_THREE = replace(_TWO, pushes=3)


def _root(f: Callable[[float], float], low: float, high: float) -> float:
    """Where ``f`` changes its sign between ``low`` and ``high``, by halving."""
    below = f(low) < 0
    for _ in range(60):
        middle = (low + high) / 2
        if (f(middle) < 0) == below:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _width(s: engine.Setup) -> float:
    """The band of rope lengths' rhythms, as a share of the one the wait is made for, in which at most 5 % of the swing is left."""

    def over(ratio: float) -> float:
        # The wait stays; a rope whose rhythm is `ratio` times as fast.
        return engine.figures(replace(s, rope_m=s.rope_m / ratio**2)).share - 0.05

    return _root(over, 1.0, 1.3) - _root(over, 1.0, 0.8)


def _widest() -> float:
    """The load's farthest from the trolley in the run after one push, m, looked for in steps of a millisecond."""
    end = engine.figures(_ONE).end_s
    return max(abs(engine.at(_ONE, k / 1000).ahead_m) for k in range(round(1000 * end)))


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="s",
        expected=lambda: _HALF_S,
        # Behind the trolley, then ahead of it: in between it is under it.
        measured=lambda: _root(lambda t: engine.at(_ONE, t).ahead_m, 1.2, 3.5),
        tolerance=1e-9,
        sources=(_HUYGENS,),
        setting=dict(asdict(_ONE)),
    ),
    Case(
        key="still",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_TWO).left_m,
        tolerance=1e-12,
        sources=(_HALF, _CANCEL),
        setting=dict(asdict(_TWO)),
    ),
    Case(
        key="two",
        unit="",
        expected=lambda: 0.06,
        measured=lambda: _width(_TWO),
        # The thesis gives two decimals: 0.055 to 0.065.
        tolerance=0.084,
        sources=(_WIDTH,),
        setting=dict(asdict(_TWO)),
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: 0.29,
        measured=lambda: _width(_THREE),
        # The thesis gives two decimals: 0.285 to 0.295.
        tolerance=0.018,
        sources=(_WIDTH,),
        setting=dict(asdict(_THREE)),
    ),
    Case(
        key="swing",
        unit="m",
        expected=lambda: 1.5 * math.sqrt(5.5 / 9.81),
        measured=_widest,
        tolerance=1e-6,
        sources=(_MODEL,),
        setting=dict(asdict(_ONE)),
        derived=True,
    ),
    Case(
        key="later",
        unit="s",
        expected=lambda: _HALF_S / 2,
        # How far the trolley is behind the one that went in one go, after 10 s, over its speed.
        measured=lambda: (engine.at(_ONE, 10).trolley_m - engine.at(_TWO, 10).trolley_m) / 1.5,
        tolerance=1e-9,
        sources=(_LONGER,),
        setting=dict(asdict(_TWO)),
        derived=True,
    ),
)
