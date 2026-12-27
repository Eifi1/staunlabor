"""The bungee jump: a jumper falls from a bridge on an elastic rope, falls
freely until the rope is straight, is stopped by its stretch and thrown back:
how far down, how hard the rope pulls, and why the jumper first falls a little
faster than a stone.

The exhibit is a bridge with a jumper on a rope of rubber cords tied to it.
The rope hangs folded beside the jumper until it is straight, then stretches,
stops the jumper and throws them back up, bounce after bounce, until they hang
still.

**The rope** (:func:`stiffness_n`, :func:`rope_kg`). Cords of the U.S.
military's shock cord (MIL-C-5651D), a few twisted together, as MIT's RELATE
example designs a jump ("Bungee Jump", Pawl): each cord's force constant times
its unstretched length is "in the range kL ~ 800-1500 N", the example's 800 N
taken here; three cords for 100–150 lb, four for 150–200 lb, five for
200–250 lb. A cord weighs 14 lb per 100 ft, 0.208 kg a metre (*How Products
Are Made*, vol. 2, "Bungee Cord": the 0.62-inch mil-spec cord). So ``n`` cords
of length ``L`` pull as a spring of ``k = n·kL/L`` and weigh ``n·L·λ``: a longer
rope of the same cords is softer and heavier.

**The fall while the rope is slack** (:func:`slack_acceleration`). The rope
hangs from the bridge in a fold: its fixed side down to the bend, its free side
up to the jumper. Heck, Uylings and Kędzierska (*Phys. Educ.* 45, 63, 2010) let
the free side fall with the jumper and its links come to rest in the bend,
which moves at half the speed: with ``μ = m/M``, the rope's mass over the
jumper's, ``a = g + ½·μ·v²/(μ·(L − y) + 2L)`` (their eq. 7), and solved for the
speed over the depth ``v² = g·y·(4L + μ·(2L − y))/(2L + μ·(L − y))`` (eq. 10).
At the rope's end the jumper falls with ``a = g·(1 + μ·(4 + μ)/8)`` (their eq. 1,
after Kagan and Kott 1996), faster than ``g``: the rope's own fall, ``m·g·L/4``,
goes into the jumper (eq. 10 at ``y = L``: ``v² = 2g·L·(1 + μ/4)``). The time to
the rope's end (:func:`taut_s`) is eq. 10 integrated, ``t = ∫dy/v``, by
Simpson's rule after ``y = L·s²``, which leaves a smooth integrand; Heck et
al.'s limits are ``√(2L/g)`` for a massless rope and ``0.847·√(2L/g)`` for a
chain alone (their eq. 12). Without the rope's mass the fall is free.

**The stretch** (:func:`stretch_m`). Once straight, the rope is a massless
spring that only pulls, the potential ``½·k·(r − l)²`` for ``r ≥ l`` (the TU
Delft's sample problem "Bungee jumping", AE3-914); MIT's example ignores air
and losses and finds the lowest point from the energy: here
``½·k·x² = M·g·(L·(1 + μ/4) + x)``, the rope's own fall included (derived). The
pull there is ``k·x``, ``2·(L·(1 + μ/4) + x)/x`` times the weight: how far the
rope stretched, as a share of its length, alone sets the jerk, and a longer rope
of the same cords stretches as far in proportion, so it pulls as hard.

**The bounces** (:func:`run`). The jumper's depth stepped by Runge–Kutta every
millisecond: Heck et al.'s eq. 7 until the rope is first straight, that moment
placed within its step by halving; then ``a = g − T/M`` with the rope's pull
``T = k·x + c·min(v, 0)``, never below naught; while the rope is slack again,
``a = g``. The rubber gives back less than it took: on its way back (``v < 0``,
up) it pulls less by ``c·|v|``, ``c = 2ζ·√(k·M)`` with ``ζ = 0.1`` (assumed: no
source read measures a bungee rope's loss), and on its way down none, so the
first fall is the energy balance's. The jumper comes to hang where the pull is
the weight, ``L + M·g/k``.

**What it leaves out.** The air's drag (a skydiver's falls at some 55 m/s, so
it would take a tenth or so off a fall of 20 m/s). The rope's mass once it is
straight: its weight and its motion while it stretches, and its fold after the
first fall. Rubber's real curve: stiffer at its natural length, softer
further, its loss with the speed and the temperature (Kockelman and Hubbard
2005, not read, name the rubber's viscoelasticity the largest error). The
jumper's push off the bridge, their size and swing, the harness. The measured
loads are lower than this model's: 2.7 times the weight on average, 3.0 at
most, at the hip of ten jumpers (Fehren, Stallkamp and Nicol, ISBS 1998), on
ropes unknown.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.constants import G

#: The avoirdupois pound and the foot, exact.
LB_KG = 0.45359237
FOOT_M = 0.3048
#: kL of one cord: its force constant times its unstretched length (MIT's 800 N).
CORD_KL_N = 800.0
#: λ: one cord's mass a metre, 14 lb per 100 ft.
CORD_KG_M = 14 * LB_KG / (100 * FOOT_M)
#: How far the head hangs below the feet, where the rope is tied and every depth of the model
#: is counted (assumed: a grown person, arms at the side).
HEAD_M = 1.8
#: ζ: the rope's damping while it contracts (assumed).
DAMPING = 0.1
#: The step, the halvings that place an event within it, the samples a second.
STEP_S = 1e-3
HALVINGS = 40
SAMPLES_PER_S = 50
#: The longest run, and the page's.
MOST_S = 300.0
RUN_S = 60.0
#: Simpson's rule's intervals for the time to the rope's end.
SIMPSON_N = 200
#: The engine's bounds.
LEAST_JUMPER_KG = 20.0
MOST_JUMPER_KG = 200.0
LEAST_ROPE_M = 2.0
MOST_ROPE_M = 100.0
MOST_CORDS = 12
LEAST_HEIGHT_M = 5.0
MOST_HEIGHT_M = 500.0


@dataclass(frozen=True)
class Jump:
    #: M: the jumper.
    jumper_kg: float = 75.0
    #: L: the rope's unstretched length.
    rope_m: float = 20.0
    #: n: the cords twisted into the rope.
    cords: int = 4
    #: Whether the rope's own mass is counted.
    rope_mass: bool = True
    #: H: the bridge over the water.
    height_m: float = 50.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.jumper_kg) and LEAST_JUMPER_KG <= self.jumper_kg <= MOST_JUMPER_KG):
            raise ValueError(f"the jumper weighs {LEAST_JUMPER_KG:g} to {MOST_JUMPER_KG:g} kg")
        if not (math.isfinite(self.rope_m) and LEAST_ROPE_M <= self.rope_m <= MOST_ROPE_M):
            raise ValueError(f"the rope is {LEAST_ROPE_M:g} to {MOST_ROPE_M:g} m long")
        if isinstance(self.cords, bool) or not isinstance(self.cords, int) or not 1 <= self.cords <= MOST_CORDS:
            raise ValueError(f"the rope is 1 to {MOST_CORDS} whole cords")
        if not isinstance(self.rope_mass, bool):
            raise ValueError("the rope's mass is counted or not")
        if not (math.isfinite(self.height_m) and LEAST_HEIGHT_M <= self.height_m <= MOST_HEIGHT_M):
            raise ValueError(f"the bridge is {LEAST_HEIGHT_M:g} to {MOST_HEIGHT_M:g} m high")


@dataclass(frozen=True)
class State:
    t_s: float
    #: y: below the bridge; v: downwards.
    depth_m: float
    speed_m_s: float
    #: Whether the rope has been straight once: from then on its mass is left out.
    taut: bool


#: What happened within a step: when, what (``taut``: the rope first straight,
#: with the speed; ``low`` and ``high``: a turning point, with its depth).
Event = tuple[float, str, float]


def stiffness_n(jump: Jump) -> float:
    """``n·kL``: the pull that would double the rope's length."""
    return jump.cords * CORD_KL_N


def spring_n_m(jump: Jump) -> float:
    """``k = n·kL/L``."""
    return stiffness_n(jump) / jump.rope_m


def rope_kg(jump: Jump) -> float:
    """``m = n·L·λ``, or naught where the rope's mass is not counted."""
    return jump.cords * jump.rope_m * CORD_KG_M if jump.rope_mass else 0.0


def ratio(jump: Jump) -> float:
    """``μ = m/M``."""
    return rope_kg(jump) / jump.jumper_kg


def damping_n_s_m(jump: Jump) -> float:
    """``c = 2ζ·√(k·M)``."""
    return 2 * DAMPING * math.sqrt(spring_n_m(jump) * jump.jumper_kg)


def slack_speed_sq(jump: Jump, depth_m: float) -> float:
    """``v² = g·y·(4L + μ·(2L − y))/(2L + μ·(L − y))``: the speed's square at
    ``depth_m`` while the rope is slack (Heck et al., eq. 10)."""
    length = jump.rope_m
    if not (math.isfinite(depth_m) and 0 <= depth_m <= length):
        raise ValueError("the rope is slack from the bridge down to its length")
    mu = ratio(jump)
    return G * depth_m * (4 * length + mu * (2 * length - depth_m)) / (2 * length + mu * (length - depth_m))


def slack_acceleration(jump: Jump, depth_m: float, speed_m_s: float) -> float:
    """``a = g + ½·μ·v²/(μ·(L − y) + 2L)`` (Heck et al., eq. 7)."""
    mu = ratio(jump)
    return G + 0.5 * mu * speed_m_s * speed_m_s / (mu * (jump.rope_m - depth_m) + 2 * jump.rope_m)


def tension_n(jump: Jump, s: State) -> float:
    """``T = k·x + c·min(v, 0)``, never below naught: the rope's pull, its loss
    only while it contracts; naught while it is slack."""
    x = s.depth_m - jump.rope_m
    if x <= 0:
        return 0.0
    pull = spring_n_m(jump) * x
    if s.speed_m_s < 0:
        pull += damping_n_s_m(jump) * s.speed_m_s
    return max(pull, 0.0)


def acceleration(jump: Jump, s: State) -> float:
    """The jumper's acceleration, downwards: eq. 7 while the rope has not yet
    been straight, then ``g − T/M``."""
    # Eq. 7 also a little past the rope's length while not yet straight: a
    # Runge–Kutta stage there belongs to the fall, and the moment is placed
    # and the step split there; with the pull instead the speed at the rope's
    # end came out a millionth low.
    if not s.taut:
        return slack_acceleration(jump, s.depth_m, s.speed_m_s)
    return G - tension_n(jump, s) / jump.jumper_kg


def _rk4(jump: Jump, s: State, h: float) -> State:
    """One classical Runge–Kutta step of ``y'' = a(y, y')``."""
    y, v = s.depth_m, s.speed_m_s
    a1 = acceleration(jump, s)
    y2, v2 = y + h / 2 * v, v + h / 2 * a1
    a2 = acceleration(jump, replace(s, depth_m=y2, speed_m_s=v2))
    y3, v3 = y + h / 2 * v2, v + h / 2 * a2
    a3 = acceleration(jump, replace(s, depth_m=y3, speed_m_s=v3))
    y4, v4 = y + h * v3, v + h * a3
    a4 = acceleration(jump, replace(s, depth_m=y4, speed_m_s=v4))
    return replace(
        s,
        t_s=s.t_s + h,
        depth_m=y + h / 6 * (v + 2 * v2 + 2 * v3 + v4),
        speed_m_s=v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4),
    )


def _past_taut(jump: Jump, s: State) -> bool:
    return not s.taut and s.depth_m >= jump.rope_m


def _turned(before: State, after: State) -> bool:
    a, b = before.speed_m_s, after.speed_m_s
    return a != 0 and (b == 0 or (a < 0) != (b < 0))


def _locate(passed: Callable[[float], bool]) -> float:
    """The least share of a step found, by halving, after which ``passed(share)``
    holds; it holds at the whole step."""
    lo, hi = 0.0, 1.0
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if passed(mid):
            hi = mid
        else:
            lo = mid
    return hi


def advance(jump: Jump, s: State, h: float) -> tuple[State, list[Event]]:
    """``s`` stepped on by ``h`` (at most a step): the moment the rope is first
    straight placed within it and the step split there (the acceleration jumps
    there from eq. 7 to ``g``), and the turning points passed, placed too."""
    if not (math.isfinite(h) and 0 < h <= STEP_S):
        raise ValueError(f"a step lasts more than nothing and at most {STEP_S * 1000:g} ms")
    events: list[Event] = []
    nxt = _rk4(jump, s, h)
    if _past_taut(jump, nxt):
        share = _locate(lambda u: _past_taut(jump, _rk4(jump, s, h * u)))
        at = replace(_rk4(jump, s, h * share), taut=True)
        events.append((at.t_s, "taut", at.speed_m_s))
        if share < 1:
            nxt, rest = advance(jump, at, h * (1 - share))
            return nxt, events + rest
        return at, events
    if _turned(s, nxt):
        share = _locate(lambda u: _turned(s, _rk4(jump, s, h * u)))
        at = _rk4(jump, s, h * share)
        events.append((at.t_s, "low" if s.speed_m_s > 0 else "high", at.depth_m))
    return nxt, events


@dataclass(frozen=True)
class BungeeRun:
    #: Samples, SAMPLES_PER_S a second: the time, the depth, the speed, the
    #: acceleration in g and the rope's pull in weights.
    t_s: list[float]
    depth_m: list[float]
    speed_m_s: list[float]
    accel_g: list[float]
    pull: list[float]
    #: The rope first straight, every turning point, in order.
    events: list[Event]
    end: State
    #: When the rope was first straight and the speed then; the acceleration
    #: in g just before (eq. 7 at the rope's length); None if never.
    taut_s: float | None
    taut_speed_m_s: float | None
    taut_g: float | None
    #: The first lowest point and the rope's pull there; None if not reached.
    lowest_m: float | None
    peak_pull_n: float | None
    #: The top of the first bounce; None if not reached.
    rebound_m: float | None


def _first(events: list[Event], kind: str) -> Event | None:
    return next((e for e in events if e[1] == kind), None)


def run(jump: Jump, duration_s: float = RUN_S) -> BungeeRun:
    """The jumper let go from the bridge at rest, for ``duration_s``."""
    if not (math.isfinite(duration_s) and 0 < duration_s <= MOST_S):
        raise ValueError(f"a run lasts more than nothing and at most {MOST_S:g} s")
    s = State(t_s=0.0, depth_m=0.0, speed_m_s=0.0, taut=False)
    every = round(1 / (SAMPLES_PER_S * STEP_S))
    steps = round(duration_s / STEP_S)
    weight = jump.jumper_kg * G
    t: list[float] = []
    depth: list[float] = []
    speed: list[float] = []
    accel: list[float] = []
    pull: list[float] = []
    events: list[Event] = []
    for i in range(steps + 1):
        if i % every == 0:
            t.append(s.t_s)
            depth.append(s.depth_m)
            speed.append(s.speed_m_s)
            accel.append(acceleration(jump, s) / G)
            pull.append(tension_n(jump, s) / weight)
        if i == steps:
            break
        s, happened = advance(jump, s, STEP_S)
        events.extend(happened)
    taut, low, high = _first(events, "taut"), _first(events, "low"), _first(events, "high")
    taut_g = None
    if taut is not None:
        taut_g = slack_acceleration(jump, jump.rope_m, taut[2]) / G
    peak = None
    if low is not None:
        peak = spring_n_m(jump) * (low[2] - jump.rope_m)
    return BungeeRun(
        t_s=t,
        depth_m=depth,
        speed_m_s=speed,
        accel_g=accel,
        pull=pull,
        events=events,
        end=s,
        taut_s=None if taut is None else taut[0],
        taut_speed_m_s=None if taut is None else taut[2],
        taut_g=taut_g,
        lowest_m=None if low is None else low[2],
        peak_pull_n=peak,
        rebound_m=None if high is None else high[2],
    )


@dataclass(frozen=True)
class Moment:
    depth_m: float
    speed_m_s: float
    accel_g: float
    pull: float


def moment(r: BungeeRun, t_s: float) -> Moment:
    """The run at ``t_s``, between its samples by a straight line; its first or
    last sample outside them."""
    if not math.isfinite(t_s):
        raise ValueError("a moment is a finite time")
    times = r.t_s
    if t_s <= times[0]:
        i, u = 0, 0.0
    elif t_s >= times[-1]:
        i, u = len(times) - 1, 0.0
    else:
        i = min(len(times) - 2, int(t_s * SAMPLES_PER_S))
        while i > 0 and times[i] > t_s:
            i -= 1
        while times[i + 1] < t_s:
            i += 1
        u = (t_s - times[i]) / (times[i + 1] - times[i])

    def at(values: list[float]) -> float:
        if u == 0:
            return values[i]
        return values[i] + (values[i + 1] - values[i]) * u

    return Moment(depth_m=at(r.depth_m), speed_m_s=at(r.speed_m_s), accel_g=at(r.accel_g), pull=at(r.pull))


def free_s(jump: Jump) -> float:
    """``√(2L/g)``: a stone's fall through the rope's length."""
    return math.sqrt(2 * jump.rope_m / G)


def taut_s(jump: Jump) -> float:
    """``∫dy/v`` from the bridge to the rope's length, ``v`` from eq. 10: after
    ``y = L·s²`` the integrand ``2·√(L/g)·√((2 + μ·(1 − s²))/(4 + μ·(2 − s²)))``,
    by Simpson's rule."""
    mu = ratio(jump)
    scale = 2 * math.sqrt(jump.rope_m / G)

    def f(s: float) -> float:
        q = 1 - s * s
        return scale * math.sqrt((2 + mu * q) / (4 + mu * (1 + q)))

    h = 1 / SIMPSON_N
    total = f(0.0) + f(1.0)
    for i in range(1, SIMPSON_N):
        total += (4 if i % 2 else 2) * f(i * h)
    return total * h / 3


def end_speed_m_s(jump: Jump) -> float:
    """Eq. 10 at the rope's length, ``√(2g·L·(1 + μ/4))``."""
    return math.sqrt(slack_speed_sq(jump, jump.rope_m))


def end_g(jump: Jump) -> float:
    """``1 + μ·(4 + μ)/8``: the acceleration at the rope's length, in g (eq. 1)."""
    mu = ratio(jump)
    return 1 + mu * (4 + mu) / 8


def stretch_m(jump: Jump) -> float:
    """``x``: the root of ``½·k·x² = M·g·(L·(1 + μ/4) + x)``."""
    k, w = spring_n_m(jump), jump.jumper_kg * G
    drop = jump.rope_m * (1 + ratio(jump) / 4)
    return (w + math.sqrt(w * w + 2 * k * w * drop)) / k


def pull_weights_at(stretched: float, mu: float) -> float:
    """``k·x/(M·g) = 2·(1 + μ/4 + ε)/ε``, ``ε = stretched − 1``: the pull at the
    lowest point in weights, from how many times its length the rope stretched
    to alone (the energy balance divided by ``M·g·x``)."""
    if not (math.isfinite(stretched) and stretched > 1):
        raise ValueError("a rope stretched at the lowest point is longer than it was")
    if not (math.isfinite(mu) and mu >= 0):
        raise ValueError("the rope's mass over the jumper's is naught or more")
    e = stretched - 1
    return 2 * (1 + mu / 4 + e) / e


def hang_m(jump: Jump) -> float:
    """``L + M·g/k``: where the jumper comes to hang."""
    return jump.rope_m + jump.jumper_kg * G / spring_n_m(jump)


def period_s(jump: Jump) -> float:
    """``2π·√(M/k)``: a small bounce on the straight rope, without loss."""
    return 2 * math.pi * math.sqrt(jump.jumper_kg / spring_n_m(jump))


@dataclass(frozen=True)
class BungeeFigures:
    #: The rope: n·kL, k, its mass m, μ, the damping c.
    stiffness_n: float
    spring_n_m: float
    rope_kg: float
    ratio: float
    damping_n_s_m: float
    #: The fall through the rope's length: a stone's time and speed, the
    #: jumper's, how much earlier, and the acceleration at its end in g.
    free_s: float
    taut_s: float
    earlier_s: float
    free_speed_m_s: float
    end_speed_m_s: float
    end_g: float
    #: The stretch x, the lowest point L + x and its share of L, the water's
    #: clearance under it (below naught: the jumper meets the water).
    stretch_m: float
    lowest_m: float
    stretched: float
    clearance_m: float
    #: The same two for the head, :data:`HEAD_M` further down: what first meets the water.
    head_m: float
    head_clearance_m: float
    #: The rope's pull at the lowest point, and in weights.
    pull_n: float
    pull_weights: float
    #: Where the jumper comes to hang, and a small bounce's period there.
    hang_m: float
    period_s: float


def figures(jump: Jump) -> BungeeFigures:
    """The page's numbers for ``jump`` that need no run."""
    x = stretch_m(jump)
    k = spring_n_m(jump)
    free, taut = free_s(jump), taut_s(jump)
    lowest = jump.rope_m + x
    return BungeeFigures(
        stiffness_n=stiffness_n(jump),
        spring_n_m=k,
        rope_kg=rope_kg(jump),
        ratio=ratio(jump),
        damping_n_s_m=damping_n_s_m(jump),
        free_s=free,
        taut_s=taut,
        earlier_s=free - taut,
        free_speed_m_s=math.sqrt(2 * G * jump.rope_m),
        end_speed_m_s=end_speed_m_s(jump),
        end_g=end_g(jump),
        stretch_m=x,
        lowest_m=lowest,
        stretched=lowest / jump.rope_m,
        clearance_m=jump.height_m - lowest,
        head_m=lowest + HEAD_M,
        head_clearance_m=jump.height_m - (lowest + HEAD_M),
        pull_n=k * x,
        pull_weights=pull_weights_at(lowest / jump.rope_m, ratio(jump)),
        hang_m=hang_m(jump),
        period_s=period_s(jump),
    )
