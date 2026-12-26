"""A hump on a rope and what the rope's end makes of it (the page ``ropewave``).

A hand flicks one end of a rope 6 m long once up and back. The hump runs to the other end, which is a knot in a wall, a
light ring that slides on a pole, or a knot to a second rope. From there it comes back: upside down, upright, or in part.

**The rope** (:func:`_speed_m_s`). A taut rope of ``μ`` a metre under the pull ``T`` obeys the wave equation
``y_tt = v²·y_xx`` with ``v = √(T/μ)`` (OpenStax, *University Physics 1*, 16.3; the slopes taken as small). Its solutions
are shapes running right and left that pass through each other unchanged (d'Alembert, Wikipedia's "Wave equation").

**The end** (:func:`_returned`). Two ropes under one pull share the height and the slope at their knot. So a wave of
height 1 sends back ``r = (v₂ − v₁)/(v₂ + v₁)`` and passes on ``t = 2·v₂/(v₂ + v₁) = 1 + r`` (Wikipedia, "Wave
equation", "Reflection and transmission at the boundary of two media"; Russell writes the same with ``Z = μ·v``). The
wall is ``v₂ = 0``, ``r = −1``; the loose ring ``v₂ → ∞``, ``r = +1``: both limits are named there. The energy splits as
``r²`` and ``t²·v₁/v₂``, which add up to one.

**The hump** (:func:`_flick_m`). The hand's height is ``A·sin²(π·t/τ)`` for ``0 < t < τ``, 10 cm high; the shape is this
page's choice, and the law of the end holds for any. The hump is ``v·τ`` long, on the second rope ``v₂·τ``.

**The rope at any moment** (:func:`displacement_m`) is the sum of the wave going out and the one coming back, as if that
came from a second hand as far behind the end: ``y = f(t − x/v) + r·f(t − (2L − x)/v)``. No time loop. The run ends when
the front is back at the hand (``2L/v``); the second rope is taken as so long that nothing returns from its far end.

**What it leaves out.** Every loss, in the rope, in the air and at the end; the rope's stiffness, by which a sharp hump
spreads; its weight, which lets it sag; the weight of the knot and of the ring; the give of the wall; slopes that are not
small (the arriving hump gets as steep as 0.63, 32°, and steeper at the end). Held at the hand, the wave would turn over
there again; the run ends before.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The first rope's length, m, and how high the hand flicks, m.
LENGTH_M = 6.0
HEIGHT_M = 0.1
ENDS = ("wall", "ring", "rope")
#: The settings' ends: the pull, N, each rope's mass, g a metre, and how long the flick takes, s.
BOUNDS: dict[str, tuple[float, float]] = {
    "tension_n": (5.0, 20.0),
    "rope_g_m": (50.0, 200.0),
    "second_g_m": (5.0, 5000.0),
    "flick_s": (0.1, 0.2),
}


@dataclass(frozen=True)
class Setup:
    #: What the rope is tied to: a wall, a ring on a pole or a second rope.
    end: str = "wall"
    tension_n: float = 10.0
    rope_g_m: float = 100.0
    #: The second rope's; it counts only with ``end == "rope"``.
    second_g_m: float = 400.0
    flick_s: float = 0.15

    def __post_init__(self) -> None:
        if self.end not in ENDS:
            raise ValueError("the rope ends at a wall, a ring or a second rope")
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def _speed_m_s(tension_n: float, g_m: float) -> float:
    """``v = √(T/μ)``."""
    return math.sqrt(tension_n / (g_m / 1000))


def _returned(setup: Setup) -> float:
    """``r``: the returning wave's height as a share of the arriving one's, below naught upside down."""
    if setup.end == "wall":
        return -1.0
    if setup.end == "ring":
        return 1.0
    first, second = _speed_m_s(setup.tension_n, setup.rope_g_m), _speed_m_s(setup.tension_n, setup.second_g_m)
    return (second - first) / (second + first)


def _flick_m(setup: Setup, since_s: float) -> float:
    """The hand's height ``since_s`` after the flick began."""
    if not 0 < since_s < setup.flick_s:
        return 0.0
    return HEIGHT_M * math.sin(math.pi * since_s / setup.flick_s) ** 2


def waves_m(setup: Setup, x_m: float, t_s: float) -> tuple[float, float]:
    """The wave going out and the one coming back, ``x_m`` from the hand, each as if it ran on through the end: behind it
    they are the mirror's, not the rope's."""
    v = _speed_m_s(setup.tension_n, setup.rope_g_m)
    back = _returned(setup) * _flick_m(setup, t_s - (2 * LENGTH_M - x_m) / v)
    return _flick_m(setup, t_s - x_m / v), back


def displacement_m(setup: Setup, x_m: float, t_s: float) -> float:
    """The rope's height ``x_m`` from the hand ``t_s`` after the flick began; past the end the second rope's, or naught
    where there is none."""
    if not (math.isfinite(x_m) and x_m >= 0 and math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a place on the rope and a time are naught or more")
    if x_m <= LENGTH_M:
        return sum(waves_m(setup, x_m, t_s))
    if setup.end != "rope":
        return 0.0
    arrive = LENGTH_M / _speed_m_s(setup.tension_n, setup.rope_g_m)
    on = 1 + _returned(setup)
    return on * _flick_m(setup, t_s - arrive - (x_m - LENGTH_M) / _speed_m_s(setup.tension_n, setup.second_g_m))


@dataclass(frozen=True)
class RopeFigures:
    #: v on the first rope and on the second, m/s; None without a second.
    speed_m_s: float
    second_m_s: float | None
    #: r and t, of the arriving height; t None without a second rope.
    back: float
    on: float | None
    #: The shares of the energy: back and on.
    energy_back: float
    energy_on: float
    #: When the front reaches the end, when the hump has wholly turned, and when the front is back at the hand, s.
    arrive_s: float
    turned_s: float
    home_s: float
    #: The hump's length on the first rope and on the second, m.
    hump_m: float
    second_hump_m: float | None
    #: The highest the end itself gets, m.
    end_m: float


def figures(setup: Setup) -> RopeFigures:
    """The page's numbers for ``setup``."""
    v = _speed_m_s(setup.tension_n, setup.rope_g_m)
    second = _speed_m_s(setup.tension_n, setup.second_g_m) if setup.end == "rope" else None
    r = _returned(setup)
    arrive = LENGTH_M / v
    return RopeFigures(
        speed_m_s=v,
        second_m_s=second,
        back=r,
        on=None if second is None else 1 + r,
        energy_back=r * r,
        energy_on=0.0 if second is None else (1 + r) ** 2 * v / second,
        arrive_s=arrive,
        turned_s=arrive + setup.flick_s,
        home_s=2 * arrive,
        hump_m=v * setup.flick_s,
        second_hump_m=None if second is None else second * setup.flick_s,
        end_m=(1 + r) * HEIGHT_M,
    )
