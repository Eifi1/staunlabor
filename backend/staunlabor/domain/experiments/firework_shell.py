"""A firework shell bursts and throws its stars out: why the picture in the sky is a ball, and what the air does to it.

A *star* is a pellet of the burning, coloured mixture. The bursting charge throws the stars out in every direction. If each leaves
equally fast, each has gone equally far at any moment, and points equally far from one place make a sphere. Gravity adds the same
fall to every one, so it moves the ball as a whole and does not bend it.

**The air** (:func:`fly`). It pulls against the motion with the square of the speed, ``dv/dt = g − k|v|v`` with
``k = ½ρ·C_D·A/m``. ``C_D = 0.5`` is what Y. Ooki, D. Ding, M. Higaki and T. Yoshida ("Burning and air resistance of fireworks
stars", Sci. Tech. Energetic Materials 67, 43, 2006, https://jes.or.jp/mag/stem/Vol.67/documents/Vol.67,No.1,p.43-47.pdf) found
to fit a burning star of 22 mm, shot straight up and filmed; their air weighs 1.205 kg/m³ and their gravity is 9.8 m/s², so both
are kept here. T. Shimizu, who photographed bursting shells through a turning shutter ("Conditions for Designing Japanese
Fire-Display-Shells of Chrysanthemum Type", J. Industrial Explosives Society Japan 18, 123, 1957), has the same square law with a
constant 21 % larger. Runge and Kutta's step, sixty to a flight.

**The shells** (:data:`SHELLS`). Mass, diameter and burning time in flight are the means Ooki et al. measured on silver peony stars
for shells of size 2.5, 4, 5 and 6 (their tables 1 and 4). The shell's diameter, the height it bursts at and the width of its ball
are the middles of the ranges in a table of the Japan Pyrotechnics Association, as a paper of Japan's transport ministry reprints it
(https://www.mlit.go.jp/kaiji/kikenbutu/26-3-3-1-1.pdf).

**How fast the stars leave** (:func:`fitting_speed`) nobody states for these shells. It is worked out: the speed at which a star
gets as far as the table's ball is wide within its burning time. For the sizes 4 and 5 it comes to 60 and 97 m/s; Shimizu
calculated 50 to 130 m/s from his photographs of shells of these two sizes.

**What it leaves out**: the star's shrinking as it burns. It would grow lighter and be braked ever harder; with the same start and a
star that burns down evenly to nothing, the ball would stay a sixth smaller, or the start would have to be 28 to 48 %
faster: 141 m/s for size 5, above Shimizu's range. Ooki et al.
left it out as well when they fitted ``C_D``. Left out too are wind, the spin of the shell and the jolt of its case giving way at
one side first; the scatter of the speeds stands for that. The scatter is not random: each star has its own fixed share of it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: As Ooki et al. (2006) set them for their figure 7.
AIR_KG_M3 = 1.205
G_M_S2 = 9.8
DRAG = 0.5

#: What the page lets one set: the stars' speed, how unequal it is, and how fast the shell itself still flies sideways.
SPEED_M_S = (10.0, 150.0)
SCATTER = (0.0, 0.5)
DRIFT_M_S = (0.0, 40.0)

#: Stars drawn, points on the ball's outline, and steps in a flight.
STARS = 160
RIM = 72
STEPS = 60


@dataclass(frozen=True)
class Shell:
    """A shell: its diameter, a star's mass, diameter and burning time in flight, the height of the burst and the ball's width."""

    across_cm: float
    star_g: float
    star_mm: float
    burn_s: float
    height_m: float
    ball_m: float


SHELLS: dict[str, Shell] = {
    "2.5": Shell(6.9, 0.965, 10.78, 1.468, 85.0, 55.0),
    "4": Shell(11.4, 1.94, 13.47, 1.932, 165.0, 115.0),
    "5": Shell(14.2, 2.753, 15.19, 1.9, 195.0, 155.0),
    "6": Shell(17.1, 3.84, 16.88, 2.42, 220.0, 190.0),
}


@dataclass(frozen=True)
class Burst:
    """A burst: which shell, how fast its stars leave, by what share this differs from star to star, the shell's own speed, air."""

    shell: str = "5"
    speed_m_s: float = 97.0
    scatter: float = 0.0
    drift_m_s: float = 0.0
    air: bool = True


@dataclass(frozen=True)
class Figures:
    """The ball as its stars burn out; where its centre is, seen from the burst; the nearest and the farthest star from there."""

    width_m: float
    height_m: float
    free_m: float
    fall_m: float
    drift_m: float
    near_m: float
    far_m: float
    end_m_s: float
    burn_s: float


#: A star at a moment: sideways, up, towards the eye, and its speed.
Point = tuple[float, float, float, float]
Vector = tuple[float, float, float]


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{says} {bounds[0]:g} to {bounds[1]:g}")


def _check(burst: Burst) -> None:
    if burst.shell not in SHELLS:
        raise ValueError(f"the shell is one of {', '.join(SHELLS)}")
    _within(burst.speed_m_s, SPEED_M_S, "the stars' speed in m/s is")
    _within(burst.scatter, SCATTER, "the scatter is")
    _within(burst.drift_m_s, DRIFT_M_S, "the shell's speed in m/s is")


def drag_per_m(star_g: float, star_mm: float) -> float:
    """``k = ½ρ·C_D·A/m``: by what share of itself a star's speed falls on each metre."""
    return AIR_KG_M3 * DRAG * math.pi * (star_mm / 1000) ** 2 / 8 / (star_g / 1000)


def fitting_speed(shell: str) -> float:
    """The speed at which a star gets as far as the table's ball is wide, ``x = ln(1 + kvt)/k`` solved for ``v``."""
    s = SHELLS[shell]
    k = drag_per_m(s.star_g, s.star_mm)
    return math.expm1(k * s.ball_m / 2) / (k * s.burn_s)


def fly(k: float, start: Vector, time_s: float) -> list[Point]:
    """A star's way from the burst, gravity and the air upon it: ``STEPS`` steps, the start first."""
    h = time_s / STEPS

    def pull(v: Vector) -> Vector:
        brake = k * math.hypot(*v)
        return -brake * v[0], -G_M_S2 - brake * v[1], -brake * v[2]

    def on(v: Vector, by: float, a: Vector) -> Vector:
        return v[0] + by * a[0], v[1] + by * a[1], v[2] + by * a[2]

    at: Vector = (0.0, 0.0, 0.0)
    v = start
    way: list[Point] = [(*at, math.hypot(*v))]
    for _ in range(STEPS):
        a = pull(v)
        b = pull(on(v, h / 2, a))
        c = pull(on(v, h / 2, b))
        d = pull(on(v, h, c))
        at = on(on(on(on(at, h, v), h * h / 6, a), h * h / 6, b), h * h / 6, c)
        v = on(on(on(on(v, h / 6, a), h / 3, b), h / 3, c), h / 6, d)
        way.append((*at, math.hypot(*v)))
    return way


def _drag(burst: Burst) -> float:
    s = SHELLS[burst.shell]
    return drag_per_m(s.star_g, s.star_mm) if burst.air else 0.0


def stars(burst: Burst) -> list[list[Point]]:
    """Every star's way. They start evenly spread over all directions, on a spiral from pole to pole by the golden angle."""
    _check(burst)
    k = _drag(burst)
    golden = math.pi * (3 - math.sqrt(5))
    ways = []
    for i in range(STARS):
        up = 1 - (2 * i + 1) / STARS
        out = math.sqrt(1 - up * up)
        share = i * math.sqrt(2) - math.floor(i * math.sqrt(2))
        v = burst.speed_m_s * (1 + burst.scatter * (2 * share - 1))
        start = (v * out * math.cos(golden * i) + burst.drift_m_s, v * up, v * out * math.sin(golden * i))
        ways.append(fly(k, start, SHELLS[burst.shell].burn_s))
    return ways


def rim(burst: Burst) -> list[list[Point]]:
    """The ball's outline: the ways of stars that leave at exactly the set speed, all round in the upright plane."""
    _check(burst)
    k = _drag(burst)
    ways = []
    for i in range(RIM):
        a = 2 * math.pi * i / RIM
        start = (burst.speed_m_s * math.cos(a) + burst.drift_m_s, burst.speed_m_s * math.sin(a), 0.0)
        ways.append(fly(k, start, SHELLS[burst.shell].burn_s))
    return ways


def _box(outline: list[Point]) -> tuple[float, float, float, float]:
    """Width, height and centre of an outline."""
    xs, ys = [p[0] for p in outline], [p[1] for p in outline]
    left, right, low, high = min(xs), max(xs), min(ys), max(ys)
    return right - left, high - low, (left + right) / 2, (low + high) / 2


def growth(outline: list[list[Point]]) -> list[float]:
    """The ball's width at every step, from the ways of :func:`rim`."""
    return [_box([way[j] for way in outline])[0] for j in range(STEPS + 1)]


def figures(burst: Burst) -> Figures:
    """The page's numbers, all for the moment the stars burn out."""
    ends = [way[-1] for way in rim(burst)]
    width, height, x, y = _box(ends)
    away = [math.hypot(way[-1][0] - x, way[-1][1] - y, way[-1][2]) for way in stars(burst)]
    burn = SHELLS[burst.shell].burn_s
    return Figures(
        width_m=width,
        height_m=height,
        free_m=2 * burst.speed_m_s * burn,
        fall_m=-y,
        drift_m=x,
        near_m=min(away),
        far_m=max(away),
        end_m_s=ends[0][3],
        burn_s=burn,
    )
