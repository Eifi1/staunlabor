"""Brake to catch up (the page ``docking``): a ship behind a space station on the same round orbit, and what small pushes do
to the distance between them.

**The model.** The Clohessy–Wiltshire equations, the ship's motion as seen from the station to first order in the distance
(Wikipedia, "Clohessy–Wiltshire equations", with the closed solution as matrices; the same in MIT's course 16.346, lecture 26,
after W. H. Clohessy and R. S. Wiltshire, *J. Aerospace Sci.* 27 (1960) 653). ``ahead`` is counted along the orbit in the
direction of flight, ``up`` away from the Earth; ``n`` is the station's angular speed. Between two pushes the ship drifts by
the closed solution (:func:`drift`); a push changes its speed at once (:func:`fly`).

**What follows from it** (:func:`figures`). A push ``Δv`` along the orbit shifts the ship by ``3·Δv·T`` a lap, against the push:
forwards it falls behind, braked it gains. So a gap ``L`` closes in ``k`` laps after a brake of ``L/(3·k·T)``, and a second push
of the same size, forwards, stops the ship at the station, which it comes to from the front, having passed below it. After half a
lap it is ``4·Δv/n`` below. Pushed forwards it does come nearer at first, until ``cos nt = 3/4``, and is back at its old
distance at :data:`EVEN_RAD`. In a hurry the same equations
give the two pushes that bring it there within :data:`HURRY_MIN` ("Rendezvous and impulsive solutions", the same article).

**What it leaves out.** Terms of second order in the distance (for 5 km the brake is one part in 8500 more, which the check
``phasing`` finds from the orbits themselves), the air's drag, the Earth's bulge, a ship on another plane, pushes that last, and
all steering, docking and safety: a real approach goes in many small steps. Chosen here: that the ship counts as arrived within
:data:`THERE_M`, that the flight ends after :data:`MOST_LAPS`, and the ten minutes of the hurry.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth's pull, km³/s², and its radius at the equator, km.
MU_KM3_S2 = 398_600.4418
EARTH_KM = 6378.137

#: What can be set: the station's height, the gap, a push, and the laps the catching up may take.
HEIGHT_KM = (200.0, 1000.0)
GAP_KM = (1.0, 20.0)
PUSH_M_S = (0.01, 2.0)
LAPS = (1, 3)

#: Within so many metres of the station's middle the ship has arrived; chosen.
THERE_M = 50.0
#: The flight ends after so many laps; chosen.
MOST_LAPS = 5
#: The hurry the page compares with, minutes; chosen.
HURRY_MIN = 10.0
#: Pushed forwards the ship is as far away as at first when ``4 sin τ = 3τ``.
EVEN_RAD = 1.275698109281126

#: Along the orbit and up from the station, m, and the speeds, m/s.
State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Approach:
    """The station's height, the gap to the ship behind it, the size of a push, and the laps the catching up may take."""

    height_km: float = 400.0
    gap_km: float = 5.0
    push_m_s: float = 0.3
    laps: int = 1

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("height", self.height_km, HEIGHT_KM),
            ("gap", self.gap_km, GAP_KM),
            ("push", self.push_m_s, PUSH_M_S),
            ("number of laps", self.laps, LAPS),
        ):
            if not low <= value <= high:
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.laps != int(self.laps):
            raise ValueError("the laps are whole")


@dataclass(frozen=True)
class Push:
    """A push: how long after the first one, s, and what it adds to the speed, m/s."""

    at_s: float
    ahead_m_s: float
    up_m_s: float


@dataclass(frozen=True)
class DockingFigures:
    lap_min: float
    #: The station's speed, km/s.
    speed_km_s: float
    #: The brake that brings the ship there in the laps asked, both pushes together, and how far below it gets.
    brake_m_s: float
    both_m_s: float
    depth_m: float
    #: By how much one lap of the braked ship is shorter, s.
    shorter_s: float
    #: Pushed forwards instead by the push that is set: how much farther away after a lap, m, …
    lost_m: float
    #: … how much nearer it gets at first, m, when, and when it is as far away as it was, min.
    gain_m: float
    gain_min: float
    even_min: float
    #: Both pushes together that bring it there within ten minutes, m/s.
    hurry_m_s: float


def motion(height_km: float) -> float:
    """The station's angular speed, rad/s."""
    return math.sqrt(MU_KM3_S2 / (EARTH_KM + height_km) ** 3)


def drift(n: float, start: State, seconds: float) -> State:
    """Where the ship is so long after ``start`` when nothing pushes it: the closed solution."""
    ahead, up, v, u = start
    turn = n * seconds
    s, c = math.sin(turn), math.cos(turn)
    return (
        ahead + 6 * (s - turn) * up + (4 * s - 3 * turn) * v / n + 2 * (c - 1) * u / n,
        (4 - 3 * c) * up + 2 * (1 - c) * v / n + s * u / n,
        6 * n * (c - 1) * up + (4 * c - 3) * v - 2 * s * u,
        3 * n * s * up + 2 * s * v + c * u,
    )


def _legs(approach: Approach, pushes: tuple[Push, ...]) -> list[tuple[float, State]]:
    """When each push was given and how the ship flew right after it."""
    n = motion(approach.height_km)
    at, state = 0.0, (-1000 * approach.gap_km, 0.0, 0.0, 0.0)
    legs = [(at, state)]
    for push in pushes:
        if not push.at_s >= at:
            raise ValueError("the pushes come one after the other")
        ahead, up, v, u = drift(n, state, push.at_s - at)
        at, state = push.at_s, (ahead, up, v + push.ahead_m_s, u + push.up_m_s)
        legs.append((at, state))
    return legs


def fly(approach: Approach, pushes: tuple[Push, ...], seconds: float) -> State:
    """The ship as seen from the station so long after the first push; a push given at that very moment counts."""
    at, state = [leg for leg in _legs(approach, pushes) if leg[0] <= seconds][-1]
    return drift(motion(approach.height_km), state, seconds - at)


def meets_s(approach: Approach, pushes: tuple[Push, ...]) -> int | None:
    """The first whole second at which the ship is within :data:`THERE_M` of the station, up to :data:`MOST_LAPS`."""
    n = motion(approach.height_km)
    legs = _legs(approach, pushes)
    end = math.floor(MOST_LAPS * 2 * math.pi / n)
    leg = 0
    for second in range(end + 1):
        while leg + 1 < len(legs) and legs[leg + 1][0] <= second:
            leg += 1
        ahead, up, _, _ = drift(n, legs[leg][1], second - legs[leg][0])
        if ahead * ahead + up * up <= THERE_M * THERE_M:
            return second
    return None


def _hurry(n: float, gap_m: float) -> float:
    """The two pushes, m/s together, that bring the ship over the gap within :data:`HURRY_MIN` and stop it there."""
    turn = n * HURRY_MIN * 60
    s, c = math.sin(turn), math.cos(turn)
    both = s * (4 * s - 3 * turn) + 4 * (1 - c) ** 2
    v, u = gap_m * n * s / both, -2 * gap_m * n * (1 - c) / both
    _, _, v_there, u_there = drift(n, (-gap_m, 0.0, v, u), HURRY_MIN * 60)
    return math.hypot(v, u) + math.hypot(v_there, u_there)


def figures(approach: Approach) -> DockingFigures:
    """What the page tells beside the flight."""
    n = motion(approach.height_km)
    lap = 2 * math.pi / n
    speed = n * (EARTH_KM + approach.height_km)
    gap = 1000 * approach.gap_km
    brake = gap / (3 * approach.laps * lap)
    first = math.acos(0.75)
    return DockingFigures(
        lap_min=lap / 60,
        speed_km_s=speed,
        brake_m_s=brake,
        both_m_s=2 * brake,
        depth_m=4 * brake / n,
        shorter_s=approach.gap_km / (speed * approach.laps),
        lost_m=3 * approach.push_m_s * lap,
        gain_m=(4 * math.sin(first) - 3 * first) * approach.push_m_s / n,
        gain_min=first / n / 60,
        even_min=EVEN_RAD / n / 60,
        hurry_m_s=_hurry(n, gap),
    )
