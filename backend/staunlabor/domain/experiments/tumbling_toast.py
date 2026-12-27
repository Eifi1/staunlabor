"""The slice that tips over the table's edge and turns half round on its way down (the page ``toast``).

**The tipping** (M. E. Bacon, G. Heald, M. James, "A closer look at tumbling toast", Am. J. Phys. 69, 2001, eqs. 1 to 9;
R. A. J. Matthews, Eur. J. Phys. 16, 1995, had the first half of it). A stiff, even slab, ``2a`` long and ``b`` thick, lies
with its middle a distance ``δ`` beyond the edge. The edge pushes on its underside with ``N`` at right angles to it and
with the friction ``F`` along it. With the tilt ``α``, ``h = b/2`` and ``k² = (a² + h²)/3``, per unit of mass::

    along the slab    δ'' + h·α'' − δ·α'² = g·sin α − F
    across it         δ·α'' + 2·δ'·α' + h·α'² = g·cos α − N
    turning           k²·α'' = N·δ + F·h

While the edge holds (``|F| ≤ μ_s·N``) ``δ`` stays and the slab turns about the edge; after that it slides with
``F = μ_k·N`` against the sliding, and turns on. It is free once ``N`` is naught or its inner end passes the edge. A slab
that arrives with a speed slides from the start; if friction stops it, the edge holds it again.

**The fall.** From then on nothing turns it: it keeps its rate ``ω`` and falls freely until its lowest corner touches the
floor. Butter on top at the start is butter underneath where the whole turn has a negative cosine, from a quarter to three
quarters of a turn (Bacon: "The board will land butter-side down for 90° < α_T < 270°").

**The numbers.** The page's slab is Bacon's plywood board, "roughly the same dimensions as a piece of toast": 10.2 cm long,
1.3 cm thick, ``μ_s = 0.32``, ``μ_k = 0.24`` at the edge, 76 cm above the floor. For toast itself they measured only the
static friction, 0.62. :data:`SEEN` are the 17 drops of their Table II. Matthews let the slab go as soon as it slips and so
found a slower turn, and tables of some 3 m for a whole one; Bacon's film shows the faster turn this model has.

**What it leaves out.** The air; the butter's weight; crumbs, bending and a slab that arrives askew; the bounce and the last
tipping over on the floor, which decides where the slab lands nearly on its edge (:data:`EDGE_DEG`, chosen here).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.numerics import rk4

G0 = 9.80665
#: The time step on the edge, seconds.
STEP_S = 0.001
#: Halvings that find the instant a step's end has passed, and that of the landing.
HALVINGS = 50
#: Nearer than this to standing on edge, a landing may go either way: chosen here.
EDGE_DEG = 10.0

OVERHANG_CM = (0.1, 5.0)
PUSH_M_S = (0.0, 2.0)
HEIGHT_CM = (30.0, 350.0)
LENGTH_CM = (6.0, 20.0)
THICK_CM = (0.0, 3.0)
GRIP = (0.0, 1.0)

#: Bacon, Heald and James's Table II: the overhang in cm, and whether the board came to rest butter side down.
SEEN: tuple[tuple[float, bool], ...] = (
    (0.10, True),
    (0.30, True),
    (0.63, True),
    (0.79, True),
    (0.81, False),
    (0.85, False),
    (1.10, False),
    (1.30, False),
    (1.60, False),
    (1.85, False),
    (2.10, False),
    (2.35, False),
    (2.80, False),
    (3.03, True),
    (3.28, True),
    (3.40, True),
    (3.70, True),
)

State = tuple[float, ...]


@dataclass(frozen=True)
class Toast:
    #: δ₀: how far the middle lies beyond the edge as the slab begins to tip; the speed it then has outwards.
    overhang_cm: float = 0.5
    push_m_s: float = 0.0
    #: H: the edge above the floor.
    height_cm: float = 76.0
    #: 2a and b.
    length_cm: float = 10.2
    thick_cm: float = 1.3
    #: μ_s and μ_k at the edge.
    grip: float = 0.32
    slide: float = 0.24

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.overhang_cm, OVERHANG_CM, "the middle lies 0.1 to 5 cm beyond the edge"),
            (self.push_m_s, PUSH_M_S, "the push is 0 to 2 m/s"),
            (self.height_cm, HEIGHT_CM, "the table is 30 to 350 cm high"),
            (self.length_cm, LENGTH_CM, "the slice is 6 to 20 cm long"),
            (self.thick_cm, THICK_CM, "the slice is 0 to 3 cm thick"),
            (self.grip, GRIP, "the static friction is 0 to 1"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)
        if not (math.isfinite(self.slide) and 0 <= self.slide <= self.grip):
            raise ValueError("the sliding friction is 0 to the static one")
        if self.overhang_cm >= self.length_cm / 2:
            raise ValueError("the middle lies less than half a slice beyond the edge")


@dataclass(frozen=True)
class Moment:
    """The slab on the edge: the time, the middle's distance beyond the edge, m, the speed of its sliding, m/s, the tilt,
    rad, and the rate of its turning, rad/s."""

    t: float
    out_m: float
    slide_m_s: float
    tilt: float
    spin: float


@dataclass(frozen=True)
class Fall:
    #: On the edge, step by step; the last one is where it comes free.
    moments: tuple[Moment, ...]
    #: Where the edge first lets go of a slab that lay on it: the tilt and the rate; None if it slid all along.
    slip_tilt: float | None
    slip_spin: float | None
    #: From coming free to the floor, seconds, and how far the slab has turned by then, rad.
    fall_s: float
    turn: float
    butter_down: bool
    #: Within EDGE_DEG of standing on edge.
    on_edge: bool
    #: The tables, m, from which it would arrive after a quarter, three quarters and five quarters of a turn.
    quarter_m: float
    three_m: float
    five_m: float


@dataclass(frozen=True)
class Place:
    """Where the slab is: its middle beyond the edge and above it, m, and how far it has turned, rad."""

    x: float
    y: float
    angle: float


def _forces(c: Toast, way: int, state: State) -> tuple[State, float, float]:
    """The rates of ``(δ, δ', α, α')`` and the edge's push and friction per unit of mass; ``way`` is 1 sliding outwards,
    −1 inwards, 0 held."""
    out, speed, tilt, spin = state
    a, h = c.length_cm / 200, c.thick_cm / 200
    k2 = (a * a + h * h) / 3
    down, along = G0 * math.cos(tilt), G0 * math.sin(tilt)
    if way == 0:
        turn = (out * down + h * along) / (k2 + out * out + h * h)
        push = down - h * spin * spin - out * turn
        return (0.0, 0.0, spin, turn), push, along - h * turn + out * spin * spin
    arm = out + way * c.slide * h
    pressed = down - 2 * speed * spin - h * spin * spin
    turn = arm * pressed / (k2 + out * arm)
    push = pressed - out * turn
    rub = way * c.slide * push
    return (speed, along - rub - h * turn + out * spin * spin, spin, turn), push, rub


def _lets_go(c: Toast, state: State) -> int:
    """0 while the edge holds a slab at rest on it, else the way it begins to slide."""
    _, push, rub = _forces(c, 0, state)
    if abs(rub) <= c.grip * push:
        return 0
    return 1 if rub > 0 else -1


def _free(c: Toast, way: int, state: State) -> bool:
    return state[0] >= c.length_cm / 200 or _forces(c, way, state)[1] <= 0


def _first(step: Callable[[float], State], ended: Callable[[State], bool], h: float) -> float:
    """The first part of a step at whose end ``ended`` holds, by halving."""
    low, high = 0.0, h
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if ended(step(middle)):
            high = middle
        else:
            low = middle
    return high


def _tip(c: Toast) -> tuple[list[Moment], State | None]:
    """The slab on the edge until it comes free, and its state where the edge first let go of it."""
    state: State = (c.overhang_cm / 100, c.push_m_s, 0.0, 0.0)
    way = 1 if c.push_m_s > 0 else 0
    t, moments, slipped = 0.0, [], None
    while True:
        if way == 0 and (way := _lets_go(c, state)) != 0:
            slipped = slipped or state
        moments.append(Moment(t, *state))
        if _free(c, way, state):
            return moments, slipped

        def step(part: float, now: State = state, sliding: int = way) -> State:
            return rk4(lambda _t, y: _forces(c, sliding, y)[0], 0.0, now, part)

        def ended(ahead: State, sliding: int = way) -> bool:
            turned = _lets_go(c, ahead) != 0 if sliding == 0 else ahead[1] * sliding < 0
            return turned or _free(c, sliding, ahead)

        ahead = step(STEP_S)
        part = _first(step, ended, STEP_S) if ended(ahead) else STEP_S
        t, state = t + part, step(part)
        if way * state[1] < 0:
            way, state = 0, (state[0], 0.0, state[2], state[3])


def place(c: Toast, last: Moment, t: float) -> Place:
    """The slab's middle ``t`` seconds after ``last``, its last moment on the edge: a free fall, turning evenly."""
    h = c.thick_cm / 200
    sin, cos = math.sin(last.tilt), math.cos(last.tilt)
    along, across = last.slide_m_s + h * last.spin, last.out_m * last.spin
    return Place(
        x=last.out_m * cos + h * sin + (along * cos - across * sin) * t,
        y=h * cos - last.out_m * sin - (along * sin + across * cos) * t - G0 * t * t / 2,
        angle=last.tilt + last.spin * t,
    )


def _reach(c: Toast, last: Moment, t: float) -> float:
    """How far below the edge the slab's lowest corner is, m."""
    at = place(c, last, t)
    return (c.length_cm * abs(math.sin(at.angle)) + c.thick_cm * abs(math.cos(at.angle))) / 200 - at.y


def table_m(c: Toast, last: Moment, angle: float) -> float:
    """The table from which the slab arrives having turned by ``angle``, m; naught where it comes free further round."""
    if angle <= last.tilt:
        return 0.0
    return _reach(c, last, (angle - last.tilt) / last.spin)


def fall(c: Toast) -> Fall:
    """The slab from the edge to the floor."""
    moments, slipped = _tip(c)
    last = moments[-1]
    height = c.height_cm / 100
    # By this time it would have fallen the whole height from rest and more: its middle is under the floor.
    low, high = 0.0, math.sqrt(2 * (height + c.thick_cm / 200) / G0)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _reach(c, last, middle) >= height:
            high = middle
        else:
            low = middle
    turn = place(c, last, high).angle
    return Fall(
        moments=tuple(moments),
        slip_tilt=slipped[2] if slipped else None,
        slip_spin=slipped[3] if slipped else None,
        fall_s=high,
        turn=turn,
        butter_down=math.cos(turn) < 0,
        on_edge=abs(math.cos(turn)) < math.sin(math.radians(EDGE_DEG)),
        quarter_m=table_m(c, last, math.pi / 2),
        three_m=table_m(c, last, 3 * math.pi / 2),
        five_m=table_m(c, last, 5 * math.pi / 2),
    )


def trials() -> list[tuple[float, bool, float]]:
    """Bacon, Heald and James's drops: the overhang in cm, whether the butter was underneath, and the model's turn, rad."""
    return [(out, seen, fall(replace(Toast(), overhang_cm=out)).turn) for out, seen in SEEN]
