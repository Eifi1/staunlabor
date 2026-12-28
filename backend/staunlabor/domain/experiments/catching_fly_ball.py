"""Catching a high ball (the page ``outfielder``): a ball flies towards a runner 45 m away, and he runs so that its image climbs at a
steady rate. That takes him to the place where it comes down, at the moment it does, though he never learns where that is.

**The ball** (:func:`flight`). A point under gravity and a drag as the square of its speed, ``a = −g·ŷ − k·v·v⃗``, thrown towards the runner at
the height of his eyes and caught there. ``k`` = 0.007 a metre is a cricket ball's, as P. McLeod and Z. Dienes take it ("Do Fielders Know
Where to Go to Catch the Ball or Only How to Get There?", *J. Exp. Psychol.: Human Perception and Performance* 22, 531–543, 1996, after
Daish 1972). Their three balls at 45° and 22.3, 24.0 and 25.7 m/s come down 5 m in front of, at and 5 m behind a man 45 m away: here at
40.1, 45.0 and 50.0 m. The fourth-order Runge–Kutta method, 240 steps a second, the landing between two steps by a straight line.

**The image.** On a pane one metre in front of the eye the ball stands ``tan α = y/r`` metres above the horizon, ``y`` its height over the
eye, ``r`` how far in front of the runner it is. S. Chapman ("Catching a baseball", *Am. J. Phys.* 36, 868–870, 1968, as McLeod and Dienes
report him; the paper itself was not to be had) showed that for a parabola this grows evenly just where the ball will land:
``tan α = g·t/(2·v_x)``.

**The runners** (:func:`run`), each on his feet after ``wait_s``, with the same legs: at most ``top_m_s`` and :data:`LEGS_M_S2`.

* ``rule``: keeps the rate he sees when he sets off, ``d²(tan α)/dt² = 0``. Put in ``y/r`` and differentiated twice this asks for the
  acceleration ``z̈ = a_x + r·a_y/y − 2·v_y·ṙ/y + 2·ṙ²/r``. McLeod and Dienes: any rate that is kept leads to the ball, whatever the air does.
* ``angle``: keeps the angle itself (Wikipedia, "Gaze heuristic"), ``ṙ = v_y·r/y``. McLeod and Dienes: it can send him the wrong way.
* ``parabola``: knows place and velocity of the ball exactly when he sets off, reckons the landing without air, runs there and stops.
* ``stand``: stays where he is; what he sees tells the way he ought to run.

He has the ball if it comes down within :data:`REACH_M` of his eyes ("arm reach is about 1 m", McLeod and Dienes).

**What it leaves out.** The way to the side: the ball comes straight at him. How well an eye sees that a motion speeds up: the runner sees
without error or delay after the wait. Spin, wind, the last grasp of the hand. The legs' two bounds and the way they are used are chosen,
not measured; real runners' speeds are not claimed to be these.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

G = 9.81
#: From the thrower to where the runner starts, McLeod and Dienes' field, m.
START_M = 45.0
#: How hard the runner can speed up or brake, m/s²: chosen.
LEGS_M_S2 = 4.0
#: How far from his eyes he can still take the ball, m.
REACH_M = 1.0
STEPS_PER_S = 240
#: The rate at the end is read so long before the catch, as McLeod and Dienes end their curves, s.
BEFORE_S = 0.24
RUNNERS = ("rule", "angle", "parabola", "stand")


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Throw:
    #: The ball's speed at the start and how steeply it goes up.
    speed_m_s: float = 22.3
    angle_deg: float = 45.0
    #: k: the drag's deceleration over the speed's square; naught: no air.
    drag_per_m: float = 0.007
    #: The runner's highest speed and how long he only looks.
    top_m_s: float = 7.0
    wait_s: float = 0.5
    runner: str = "rule"

    def __post_init__(self) -> None:
        _within("speed_m_s", self.speed_m_s, 18, 30)
        _within("angle_deg", self.angle_deg, 30, 75)
        _within("drag_per_m", self.drag_per_m, 0, 0.02)
        _within("top_m_s", self.top_m_s, 2, 10)
        _within("wait_s", self.wait_s, 0.2, 1.5)
        if self.runner not in RUNNERS:
            raise ValueError(f"runner must be one of {', '.join(RUNNERS)}")


@dataclass(frozen=True)
class Ball:
    """The ball at one moment: its way from the thrower, its height over the eyes, its velocity."""

    t: float
    x: float
    y: float
    vx: float
    vy: float


@dataclass(frozen=True)
class Step:
    """The runner at the same moment: where he is, how fast he runs (away from the thrower positive), and ``tan α`` with its rate, ``None``
    once the ball is no longer in front of him."""

    z: float
    u: float
    image: float | None
    rate: float | None


def _drag(k: float, vx: float, vy: float) -> tuple[float, float]:
    v = math.hypot(vx, vy)
    return -k * v * vx, -G - k * v * vy


def _next(k: float, b: Ball, dt: float) -> Ball:
    """One step of the classical Runge–Kutta method."""
    ax1, ay1 = _drag(k, b.vx, b.vy)
    ax2, ay2 = _drag(k, b.vx + dt / 2 * ax1, b.vy + dt / 2 * ay1)
    ax3, ay3 = _drag(k, b.vx + dt / 2 * ax2, b.vy + dt / 2 * ay2)
    ax4, ay4 = _drag(k, b.vx + dt * ax3, b.vy + dt * ay3)
    return Ball(
        t=b.t + dt,
        x=b.x + dt * (b.vx + dt / 6 * (ax1 + ax2 + ax3)),
        y=b.y + dt * (b.vy + dt / 6 * (ay1 + ay2 + ay3)),
        vx=b.vx + dt / 6 * (ax1 + 2 * ax2 + 2 * ax3 + ax4),
        vy=b.vy + dt / 6 * (ay1 + 2 * ay2 + 2 * ay3 + ay4),
    )


def flight(throw: Throw) -> list[Ball]:
    """The ball every 240th of a second, the last moment the landing: back at the height of the eyes."""
    dt = 1 / STEPS_PER_S
    a = math.radians(throw.angle_deg)
    balls = [Ball(0.0, 0.0, 0.0, throw.speed_m_s * math.cos(a), throw.speed_m_s * math.sin(a))]
    while True:
        b = balls[-1]
        after = _next(throw.drag_per_m, b, dt)
        if after.y > 0:
            balls.append(after)
            continue
        share = b.y / (b.y - after.y)
        balls.append(_next(throw.drag_per_m, b, share * dt))
        return balls


def parabola_m(b: Ball) -> float:
    """Where the ball would come down from here on without air: ``x + v_x·(v_y + √(v_y² + 2·g·y))/g``."""
    return b.x + b.vx * (b.vy + math.sqrt(b.vy * b.vy + 2 * G * b.y)) / G


def _wanted(throw: Throw, b: Ball, z: float, u: float, aim: float, dt: float) -> float:
    """The acceleration the runner would like, before his legs have their say."""
    r, closing = z - b.x, u - b.vx
    if throw.runner == "parabola":
        gap = aim - z
        # No faster than he can still brake before the place.
        speed = min(throw.top_m_s, math.sqrt(2 * LEGS_M_S2 * abs(gap)))
        return (math.copysign(speed, gap) - u) / dt
    if r <= 0:
        # The ball is over his head: after it.
        return LEGS_M_S2
    if throw.runner == "angle":
        return (b.vx + b.vy * r / b.y - u) / dt
    ax, ay = _drag(throw.drag_per_m, b.vx, b.vy)
    return ax + (r * ay - 2 * b.vy * closing) / b.y + 2 * closing * closing / r


def _seen(b: Ball, z: float, u: float) -> Step:
    r = z - b.x
    if r <= 0:
        return Step(z, u, None, None)
    return Step(z, u, b.y / r, (b.vy * r - b.y * (u - b.vx)) / (r * r))


def run(throw: Throw, balls: list[Ball]) -> list[Step]:
    """The runner at each of ``balls``' moments."""
    z, u, aim = START_M, 0.0, None
    steps = [_seen(balls[0], z, u)]
    for b, after in itertools.pairwise(balls):
        dt = after.t - b.t
        # A step short of nothing at the landing asks for no new speed.
        if throw.runner != "stand" and b.t >= throw.wait_s - 1e-9 and dt > 1e-9:
            if aim is None:
                aim = parabola_m(b)
            a = max(-LEGS_M_S2, min(LEGS_M_S2, _wanted(throw, b, z, u, aim, dt)))
            new = max(-throw.top_m_s, min(throw.top_m_s, u + a * dt))
        else:
            new = u
        z += dt * (u + new) / 2
        u = new
        steps.append(_seen(after, z, u))
    return steps


@dataclass(frozen=True)
class CatchFigures:
    #: Where and when the ball comes down, how high it went over the eyes, and where it would come down without air.
    land_m: float
    flight_s: float
    height_m: float
    vacuum_m: float
    #: The runner's eyes past the ball as it comes down: positive, it falls in front of him; negative, behind.
    miss_m: float
    caught: bool
    #: His speed then and the highest on the way, backwards or forwards.
    end_m_s: float
    most_m_s: float
    #: The image's rate, metres a second on a pane 1 m off, as he sets off and just before the end; None once the ball is behind him.
    rate_start: float | None
    rate_end: float | None


def figures(throw: Throw, balls: list[Ball], steps: list[Step]) -> CatchFigures:
    """The page's numbers for ``throw``, its flight and its run."""
    last, end = balls[-1], steps[-1]
    miss = end.z - last.x
    first = next(i for i, b in enumerate(balls) if b.t >= throw.wait_s - 1e-9)
    late = next(i for i, b in enumerate(balls) if b.t >= last.t - BEFORE_S)
    return CatchFigures(
        land_m=last.x,
        flight_s=last.t,
        height_m=max(b.y for b in balls),
        vacuum_m=parabola_m(balls[0]),
        miss_m=miss,
        caught=abs(miss) <= REACH_M,
        end_m_s=end.u,
        most_m_s=max(abs(s.u) for s in steps),
        rate_start=steps[first].rate,
        rate_end=steps[late].rate,
    )
