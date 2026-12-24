"""A reel on the floor, pulled by its thread (the page ``yoyo``): which way it rolls.

A reel stands on its two rims, ``R`` in radius; the thread is wound round its hub, ``r`` in radius, and leaves
it from below, towards the hand on the right, at an angle ``α`` over the floor. Pulled flat, the reel rolls to
the hand and winds the thread up; pulled steeply, it rolls away and lets the thread out.

**Rolling** (:func:`figures`). About the line where the rims touch the floor neither the weight nor the floor's
push nor the friction has a lever; the thread alone has one, ``R·cos α − r``. With the reel's moment of inertia
``c·m·R²`` about its middle, ``(1 + c)·m·R²`` about that line, ``a = T·(cos α − r/R)/((1 + c)·m)``, towards the
hand where it is above naught: N. Alberding's "Yo-yo Pull" (Simon Fraser University, 2013) and problem 10.11 of
MIT's 8.01L study guide have it so. The reel turns round at ``cos α = r/R`` (:func:`turning_deg`), where the
thread's line, drawn on, meets the floor just where the reel stands (:func:`meets_m`).

**The friction it takes.** What the thread pulls along the floor and the reel does not take up in speed the
floor holds: ``f = T·cos α − m·a = T·(c·cos α + r/R)/(1 + c)``, never more than ``μ·N``, ``N = m·g − T·sin α``.
So the rims slip from ``T = μ·m·g/((c·cos α + r/R)/(1 + c) + μ·sin α)`` on (:func:`slip_pull_n`; derived, as
the study guide says to do and does not write out).

**Slipping.** The friction is ``μ·N`` against the rims' slip, away from the hand, and speed and spin go their
own ways: ``m·a = T·cos α − μ·N``, ``c·m·R²·φ'' = T·r − μ·N·R``. One coefficient serves for sticking and for
slipping, so nothing jumps at the limit; real surfaces mostly hold a little less once they slip.

**The hand.** The thread runs off with the hub's edge, so while the reel rolls ``s`` the hand draws only
``s·(cos α − r/R)`` along the thread: the reel is always faster than the hand.

**The page's reel**: rims of 10 cm in radius, 1 kg, a solid disc (``c = ½``; the hub's own share is left out, as
in the study guide's yo-yo). These are assumed; the turning angle needs none of them but ``r/R``.

**What it leaves out.** Rolling resistance (a real reel stands still over a few degrees about the turning
angle), the thread's weight and thickness (the hub grows as it winds up), a hand that jerks, a reel that veers
off to the side, a thread that leaves the hub from above (the reel then always comes). From standing, the pull
and its angle stay as they are, so every motion is evenly accelerated and no time loop is needed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The reel: the rims' radius, m; its mass, kg; its moment of inertia as a share of m·R², a solid disc's.
RIM_M = 0.1
MASS_KG = 1.0
INERTIA = 0.5
#: Gravity, m/s².
G = 9.81
#: The sliders' ends: the thread's angle over the floor, degrees; the hub's radius, m; the pull, N, at most
#: less than the reel's weight, so it never lifts off; the friction coefficient of rims and floor.
ANGLE_DEG = (0.0, 90.0)
HUB_M = (0.01, 0.09)
PULL_N = (0.5, 8.0)
GRIP = (0.1, 1.0)
#: How far the reel runs on the page before it stops, m.
REACH_M = 0.4
#: Below this, a lever as a share of the rim or an acceleration in m/s² is rounding: the reel stays.
NAUGHT = 1e-9


@dataclass(frozen=True)
class Setup:
    #: α, degrees over the floor; r, m; T, N; μ.
    angle_deg: float = 20.0
    hub_m: float = 0.05
    pull_n: float = 1.0
    grip: float = 0.4

    def __post_init__(self) -> None:
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError("the thread is pulled between flat and straight up, 0 to 90 degrees")
        if not HUB_M[0] <= self.hub_m <= HUB_M[1]:
            raise ValueError("the hub is 1 to 9 cm in radius")
        if not PULL_N[0] <= self.pull_n <= PULL_N[1]:
            raise ValueError("the hand pulls with 0.5 to 8 newtons")
        if not GRIP[0] <= self.grip <= GRIP[1]:
            raise ValueError("the friction coefficient is 0.1 to 1")


def turning_deg(hub_m: float) -> float:
    """``α = arccos(r/R)``: the angle at which the reel rolls neither way."""
    return math.degrees(math.acos(hub_m / RIM_M))


def slip_pull_n(s: Setup) -> float:
    """``T = μ·m·g/((c·cos α + r/R)/(1 + c) + μ·sin α)``: the pull from which the rims slip."""
    angle = math.radians(s.angle_deg)
    held = (INERTIA * math.cos(angle) + s.hub_m / RIM_M) / (1 + INERTIA)
    return s.grip * MASS_KG * G / (held + s.grip * math.sin(angle))


def meets_m(s: Setup) -> float | None:
    """``(r − R·cos α)/sin α``: where the thread's line meets the floor, m from where the reel stands, towards the
    hand; ``None`` for a thread along the floor, which never does."""
    if s.angle_deg == 0:
        return None
    angle = math.radians(s.angle_deg)
    lever = s.hub_m / RIM_M - math.cos(angle)
    return 0.0 if abs(lever) < NAUGHT else RIM_M * lever / math.sin(angle)


@dataclass(frozen=True)
class YoyoFigures:
    #: Which way it goes: "toward" the hand, "away", or "still"; whether the rims slip.
    way: str
    slips: bool
    #: The angle at which it turns round, degrees; the pull from which the rims slip, N.
    turning_deg: float
    slip_pull_n: float
    #: The reel's acceleration towards the hand, m/s², and its spin's, letting the thread out, rad/s².
    accel_m_s2: float
    spin_rad_s2: float
    #: How long it takes over the page's 40 cm, s, and how fast it is then, m/s; None where it stays.
    reach_s: float | None
    end_m_s: float | None
    #: How far the reel rolls while the hand draws one length along the thread; None slipping or still.
    per_pull: float | None
    #: Where the thread's line meets the floor, m from the reel's foot; None for a flat thread.
    meets_m: float | None


def figures(s: Setup) -> YoyoFigures:
    """The page's numbers for a reel pulled from standing."""
    angle = math.radians(s.angle_deg)
    lever = math.cos(angle) - s.hub_m / RIM_M
    limit = slip_pull_n(s)
    slips = s.pull_n > limit
    if slips:
        friction = s.grip * (MASS_KG * G - s.pull_n * math.sin(angle))
        accel = (s.pull_n * math.cos(angle) - friction) / MASS_KG
        spin = (s.pull_n * s.hub_m - friction * RIM_M) / (INERTIA * MASS_KG * RIM_M**2)
    else:
        accel = 0.0 if abs(lever) < NAUGHT else s.pull_n * lever / ((1 + INERTIA) * MASS_KG)
        spin = 0.0 if accel == 0 else -accel / RIM_M
    still = abs(accel) < NAUGHT
    return YoyoFigures(
        way="still" if still else "toward" if accel > 0 else "away",
        slips=slips,
        turning_deg=turning_deg(s.hub_m),
        slip_pull_n=limit,
        accel_m_s2=accel,
        spin_rad_s2=spin,
        reach_s=None if still else math.sqrt(2 * REACH_M / abs(accel)),
        end_m_s=None if still else math.sqrt(2 * REACH_M * abs(accel)),
        per_pull=None if still or slips else 1 / lever,
        meets_m=meets_m(s),
    )
