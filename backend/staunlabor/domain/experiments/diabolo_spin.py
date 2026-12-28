"""The diabolo stays level (the page ``diabolo``): a spool on a string, tipped by the string off its middle and set straight by
drawing one stick back. Still, it does what it is pushed to do. Spinning, its axle goes a quarter turn aside: what would tip it
turns it, and what would turn it tips it.

The model: a rigid spool of two thin cones, point to point, the mass even in their walls; its axle's near end may rise
(``tilt``) and swing to the player's left (``turn``). About the axle it has ``C = ½·m·r²``, across it ``A = m·(r²/4 + h²/2)``;
the two are equal for cones of half-angle ``arctan √2``, as Harold Crabtree has it ("An Elementary Treatment of the Theory of
Spinning Tops and Gyroscopic Motion", 1909, art. 132). The four sizes measured by von Drigalski and others (arXiv 2011.09068,
table I) give the page's three; the axle's thickness is that of Darren Jia's drawing (engrXiv 1896). Two torques act. The
string carries the weight at the axle's underside, ``e`` nearer the player than the middle: ``m·g·(e·cos θ + a·sin θ)`` lifts
the near end. A stick drawn back by ``b`` makes the string cross the axle at a slant: the two halves pull it to opposite sides
a quarter turn from its underside, ``½·m·g·a·b/l`` about the upright. The page's steady rates are Crabtree's ``K = I·ω·Ω``
(art. 34); the motion itself is the full equation of a spinning body, stepped by :func:`numerics.rk4`, with the hand and the
string reaching their places in about a third of a second. The mass cancels everywhere.

Left out: the spin's loss and its driving (it stays as set), friction that ends a nod, air, the string's give and its creeping
along the axle, bearings, thick rims, and the player turning late: he is taken to stay square behind the spool. The motion ends
when a cup touches the string, or when the spool swings round faster than he can walk.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: Gravity, m/s².
G0 = 9.80665
#: The spools by size: across the rim and from rim to rim, m (the paper's red, patterned and green diabolo).
SPOOLS: dict[str, tuple[float, float]] = {"big": (0.127, 0.143), "middle": (0.097, 0.114), "small": (0.082, 0.093)}
#: Half the narrowest part of the axle, m.
AXLE_M = 0.00475
#: From the axle up along each half of the string to its stick, m, and how far each half leans from the upright: chosen.
RUN_M = 0.5
SPREAD_DEG = 15.0
#: How fast the hand and the string reach their places, s: chosen.
REACH_S = 0.3
#: The spool swinging round faster than this is lost to the player, degrees a second: chosen.
FOLLOW_DEG_S = 180.0
#: The longest step of the motion, s.
STEP_S = 0.001

_RAD_S_PER_RPM = math.pi / 30


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Play:
    """The spool's size, its spin, turns a minute, positive counter-clockwise as the player sees it (right-handed), how far the
    string lies from the axle's middle, mm towards the player, how far the right stick is drawn back, cm (or the left one
    pushed forward), and how high the near end stands at the start, degrees."""

    size: str = "big"
    spin_rpm: float = 400.0
    off_mm: float = 2.0
    back_cm: float = 0.0
    tilt_deg: float = 0.0

    def __post_init__(self) -> None:
        if self.size not in SPOOLS:
            raise ValueError("size must be big, middle or small")
        _within("spin_rpm", self.spin_rpm, -3000, 3000)
        _within("off_mm", self.off_mm, -5, 5)
        _within("back_cm", self.back_cm, -30, 30)
        _within("tilt_deg", self.tilt_deg, -30, 30)


@dataclass(frozen=True)
class Motion:
    """The spool at one moment: the time, s, how high the near end stands and how far it has swung to the player's left, rad,
    how fast both change, rad/s, where string and stick are by now, m, and how it ended: ``""`` for not yet, ``"touches"`` for a cup on the string, ``"lost"`` for swinging round too fast."""

    t_s: float
    tilt: float
    turn: float
    tilt_rate: float
    turn_rate: float
    off_m: float
    back_m: float
    end: str


@dataclass(frozen=True)
class DiaboloFigures:
    """What the play comes to: the least spin that holds the spool up, turns a minute, how fast the string off the middle turns
    it to the left and how fast the stick lifts its near end, degrees a second (none below the least spin), and the tilt at
    which a cup touches the string, degrees."""

    least_rpm: float
    turn_deg_s: float | None
    lift_deg_s: float | None
    touch_deg: float


def inertias(radius_m: float, half_m: float) -> tuple[float, float]:
    """The two thin cones' moments of inertia for each kilogram, about the axle and across it through the middle, m²."""
    return radius_m**2 / 2, radius_m**2 / 4 + half_m**2 / 2


def _spool(play: Play) -> tuple[float, float, float]:
    """The two inertias for each kilogram, m², and the least spin that holds, rad/s: ``ω² > A·g·a/C²``."""
    across, long = SPOOLS[play.size]
    about, athwart = inertias(across / 2, long / 2)
    return about, athwart, math.sqrt(athwart * G0 * AXLE_M) / about


def _touch(play: Play) -> float:
    """The tilt at which the string lies on a cup, rad."""
    across, long = SPOOLS[play.size]
    return math.asin(long / math.hypot(across, long) / math.cos(math.radians(SPREAD_DEG)))


def _slant(back_m: float) -> float:
    """The torque of a stick drawn back, about the upright, towards the left, for each kilogram: ``½·g·a·b/l``."""
    return G0 * AXLE_M * back_m / (2 * RUN_M)


def figures(play: Play) -> DiaboloFigures:
    """The page's numbers for ``play``."""
    about, _, least = _spool(play)
    spin = play.spin_rpm * _RAD_S_PER_RPM
    holds = abs(spin) > least
    return DiaboloFigures(
        least_rpm=least / _RAD_S_PER_RPM,
        turn_deg_s=math.degrees(G0 * play.off_mm / 1000 / (about * spin)) + 0.0 if holds else None,
        lift_deg_s=math.degrees(-_slant(play.back_cm / 100) / (about * spin)) + 0.0 if holds else None,
        touch_deg=math.degrees(_touch(play)),
    )


def start(play: Play) -> Motion:
    """The spool as the play begins, the string still in the middle and the sticks level. A tilted one that spins fast enough
    turns already, as slowly as it does without a nod."""
    about, athwart, least = _spool(play)
    tilt = math.radians(play.tilt_deg)
    spin = play.spin_rpm * _RAD_S_PER_RPM
    rate = 0.0
    if abs(spin) > least:
        # The slow root of A·sin θ·cos θ·Ω² + C·ω·cos θ·Ω = g·a·sin θ.
        push, held = G0 * AXLE_M * math.sin(tilt), about * abs(spin)
        rate = math.copysign(
            2 * push / (math.cos(tilt) * (held + math.sqrt(held**2 + 4 * athwart * push * math.tan(tilt)))), spin * push
        )
    return Motion(0.0, tilt, 0.0, 0.0, rate, 0.0, 0.0, end="")


def step(play: Play, motion: Motion, dt_s: float) -> Motion:
    """The spool ``dt_s`` seconds later, under the play as it is set now; it stands once the play is over."""
    if not (math.isfinite(dt_s) and 0 <= dt_s <= 60):
        raise ValueError("dt_s must be 0 to 60")
    about, athwart, _ = _spool(play)
    touch = _touch(play)
    held = about * play.spin_rpm * _RAD_S_PER_RPM

    def rates(_t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        tilt, _, tilt_rate, turn_rate, off, back = y
        sin, cos = math.sin(tilt), math.cos(tilt)
        lift = G0 * (off * cos + AXLE_M * sin)
        return (
            tilt_rate,
            turn_rate,
            (lift - held * turn_rate * cos) / athwart - turn_rate**2 * sin * cos,
            (_slant(back) + held * tilt_rate * cos) / (athwart * cos**2) + 2 * tilt_rate * turn_rate * sin / cos,
            (play.off_mm / 1000 - off) / REACH_S,
            (play.back_cm / 100 - back) / REACH_S,
        )

    y: tuple[float, ...] = (motion.tilt, motion.turn, motion.tilt_rate, motion.turn_rate, motion.off_m, motion.back_m)
    t, end = motion.t_s, motion.end
    count = math.ceil(dt_s / STEP_S - 1e-9)
    for _ in range(count):
        if end:
            break
        y = rk4(rates, 0.0, y, dt_s / count)
        t += dt_s / count
        if abs(y[0]) >= touch:
            end = "touches"
        elif abs(y[3]) >= math.radians(FOLLOW_DEG_S):
            end = "lost"
    return Motion(t, *y, end=end)
