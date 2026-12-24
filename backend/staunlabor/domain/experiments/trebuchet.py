"""The falling weight that throws: a trebuchet, a beam with a heavy box on its
short arm and a ball in a sling on its long one.

The box falls a metre or two, never fast; the ball leaves at fifty metres a
second. What lies between is three pendulums hung on one another, and a hook
that lets the sling go at one chosen angle.

**The machine** (:class:`Machine`, :class:`Setup`) is Horsdal's
(arXiv:2303.01306, "The swinging counterweight trebuchet. On scaling and
optimization"): a rigid beam on an axle at the height ``H = L₁·cos θ_i``, its
long arm ``L₁`` down on the ground at the start, its short arm ``L₂`` up; the
weight ``M`` hung from the short arm by a stiff arm ``L₃``; the ball ``m`` in a
sling ``L₄`` at the long arm's end, lying in a level trough. Weight and ball are
points; the beam is a thin rod (``I = m_b·(L₁² − L₁L₂ + L₂²)/3`` about the
axle) unless its balance point and inertia are given. :data:`MACHINE` is one of
the machines that paper computes (its table 3, last row: 50 kg over 250 m).

**The motion** (:func:`run`). Three angles: the beam's ``θ`` from hanging
straight down, the weight's arm ``ψ`` from the vertical, the sling's ``φ`` from
the horizontal. Lagrange's equations with ``T − U`` give three coupled equations
(the paper's (A.1) to (A.5), written here with the masses and lengths left in);
while the ball slides, the trough pushes up on it with just the force that keeps
it level, and the ball lifts off when that push has fallen to nothing. Stepped
with the classical Runge–Kutta step.

**The hook** (``hook_deg``) lets go when the sling stands square to it, as in
arXiv:2502.19442 (its §2.1 and §3.7), which is when ``φ − θ`` equals its
angle to the beam: naught lets go while the sling is still square to the beam,
90° when it stretches the beam out.

**After that** the ball flies (:func:`range_m`, the paper's (B.1), without air;
:func:`air_range_m` with the air's drag as that paper takes it, ``½·C·ρ·A·v²``
with ``C = ½`` for a round stone), and the beam and the weight swing on
(:func:`swing`).

Held against those papers in the tests: the laboratory machine of
arXiv:2502.19442 (42.8 m and 32.2 m without air) and Denny's large standard
machine (425 m, 64 m/s, 48.4 %) come out to the last digit printed.

**Left out**: friction at the axle and the hinge (the laboratory's machine lost
about 5 % of its energy to it and to the air on the sling, and its field ranges
fell short of the computed ones), the beam's bending, the ropes' and the pouch's
weight, the moment the ring takes to slide off the hook, and the frame, which
stands still here. A sling that would go slack is refused, not modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from itertools import pairwise

from staunlabor.domain.experiments.constants import G
from staunlabor.domain.experiments.numerics import rk4

#: The step of the motion: a throw takes about a second.
STEP_S = 1e-3
#: No throw takes longer than this; one that does is stuck.
MOST_THROW_S = 5.0
#: The hook's angles: from square to the beam to along it.
MOST_HOOK_DEG = 90.0
#: How finely the best hook is looked for, as the page's slider goes.
HOOK_STEP_DEG = 0.5
#: The ball in the air: a round stone's drag, the air's density and the stone's, kg/m³ (arXiv:2502.19442, (B.5)).
DRAG = 0.5
AIR = 1.225
STONE = 2700.0
#: The step of the flight through the air, and the longest swing after a throw.
FLIGHT_STEP_S = 0.01
MOST_SWING_S = 60.0

#: θ, ψ, φ and their rates.
State = tuple[float, float, float, float, float, float]


@dataclass(frozen=True)
class Machine:
    """What is built: the beam's two arms and the weight's arm, m; the beam's
    mass, kg; its angle to the vertical at the start. ``balance_m`` (the axle to
    the beam's balance point, towards the long end) and ``inertia`` (kg·m²,
    about the axle) are a thin even rod's where left out."""

    long_m: float
    short_m: float
    hanger_m: float
    beam_kg: float
    start_deg: float
    balance_m: float | None = None
    inertia: float | None = None

    def __post_init__(self) -> None:
        if not (0 < self.short_m < self.long_m <= 50):
            raise ValueError("the short arm is shorter than the long one, which has 50 m at most")
        if not (0 < self.hanger_m <= 50 and 0 < self.beam_kg <= 1e6):
            raise ValueError("the weight's arm and the beam's mass are above naught")
        if not (5 <= self.start_deg <= 80):
            raise ValueError("the beam starts 5 to 80 degrees from the vertical")

    @property
    def height_m(self) -> float:
        """The axle's height: the long arm's end starts on the ground."""
        return self.long_m * math.cos(math.radians(self.start_deg))

    @property
    def balance(self) -> float:
        return (self.long_m - self.short_m) / 2 if self.balance_m is None else self.balance_m

    @property
    def beam_inertia(self) -> float:
        if self.inertia is not None:
            return self.inertia
        return self.beam_kg * (self.long_m**2 - self.long_m * self.short_m + self.short_m**2) / 3


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the weight and the ball, kg, the sling, m, and the
    hook's angle to the beam, degrees."""

    weight_kg: float = 5160.0
    ball_kg: float = 50.0
    sling_m: float = 4.19
    hook_deg: float = 60.5

    def __post_init__(self) -> None:
        if not (0 < self.weight_kg <= 1e6 and 0 < self.ball_kg <= 1e5):
            raise ValueError("the weight and the ball have a mass above naught")
        if not (0 < self.sling_m <= 50):
            raise ValueError("the sling is above naught and 50 m at most")
        if not (0 <= self.hook_deg <= MOST_HOOK_DEG):
            raise ValueError(f"the hook stands at 0 to {MOST_HOOK_DEG:g} degrees to the beam")


#: The page's machine: arXiv:2303.01306, table 3, its fourth row (θ_i = 30°; the weight's arm is ⅔ of the
#: axle's height less the short arm).
MACHINE = Machine(
    long_m=4.72,
    short_m=0.85,
    hanger_m=2 / 3 * 4.72 * math.cos(math.radians(30.0)) - 0.85,
    beam_kg=242.0,
    start_deg=30.0,
)


@dataclass(frozen=True)
class Moment:
    """The machine at a time of the throw, and whether the ball still slides."""

    t: float
    y: State
    sliding: bool


@dataclass(frozen=True)
class Energies:
    """Where the energy is, J: still to fall in the weight, in its motion, in
    the beam (moving and raised), in the ball (moving and raised)."""

    to_fall: float
    weight: float
    beam: float
    ball: float


@dataclass(frozen=True)
class ThrowFigures:
    """The page's numbers for a throw."""

    release_s: float
    range_m: float
    air_range_m: float
    speed: float
    climb_deg: float
    height_m: float
    flight_s: float
    efficiency: float
    ball_kj: float
    fell_m: float
    weight_top: float
    weight_speed: float
    pull: float
    best_hook_deg: float
    best_range_m: float


# ── the machine's motion ─────────────────────────────────────────────────────


def _accelerations(b: Machine, s: Setup, y: State, sliding: bool) -> tuple[float, float, float, float]:
    """``θ″, ψ″, φ″`` and the trough's push on the ball, N (naught once it is up)."""
    theta, psi, phi, w, u, v = y
    l1, l2, l3, l4 = b.long_m, b.short_m, b.hanger_m, s.sling_m
    big, m = s.weight_kg, s.ball_kg
    # ψ″ = pa·θ″ + pb, the weight on its arm.
    cd, sd = math.cos(theta - psi), math.sin(theta - psi)
    pa = l2 * cd / l3
    pb = (-l2 * sd * w * w - G * math.sin(psi)) / l3
    # φ″ = fa·θ″ + fb and push = na·θ″ + nb: the sling, level in the trough or free.
    sf, cf = math.sin(phi - theta), math.cos(phi - theta)
    if sliding:
        run_up = l4 * math.cos(phi)
        fa = l1 * math.sin(theta) / run_up
        fb = (l1 * math.cos(theta) * w * w + l4 * math.sin(phi) * v * v) / run_up
        na = -m * (l1 * sf + l4 * fa) / math.cos(phi)
        nb = m * (G * math.cos(phi) + l1 * cf * w * w - l4 * fb) / math.cos(phi)
    else:
        fa = -l1 * sf / l4
        fb = (l1 * cf * w * w + G * math.cos(phi)) / l4
        na = nb = 0.0
    # The beam: everything that turns it over everything that turns with it.
    lever = l1 * math.sin(theta)
    inertia = b.beam_inertia + big * l2 * (l2 - l3 * cd * pa) + m * l1 * (l1 + l4 * sf * fa) - na * lever
    turning = (
        (big * l2 - b.beam_kg * b.balance) * G * math.sin(theta)
        + big * l2 * l3 * (sd * u * u + cd * pb)
        - m * G * lever
        - m * l1 * l4 * (cf * v * v + sf * fb)
        + nb * lever
    )
    a = turning / inertia
    return a, pa * a + pb, fa * a + fb, na * a + nb


def _step(b: Machine, s: Setup, y: State, h: float, sliding: bool) -> State:
    def rates(_t: float, z: tuple[float, ...]) -> tuple[float, ...]:
        a = _accelerations(b, s, z, sliding)  # type: ignore[arg-type]
        return (z[3], z[4], z[5], a[0], a[1], a[2])

    return rk4(rates, 0.0, y, h)  # type: ignore[return-value]


def ball_at(b: Machine, s: Setup, y: State) -> tuple[float, float, float, float]:
    """Where the ball is, m from the axle towards the target and over the
    ground, and its two speeds, m/s."""
    theta, _, phi, w, _, v = y
    l1, l4 = b.long_m, s.sling_m
    return (
        l4 * math.cos(phi) - l1 * math.sin(theta),
        b.height_m - l1 * math.cos(theta) - l4 * math.sin(phi),
        -l4 * math.sin(phi) * v - l1 * math.cos(theta) * w,
        l1 * math.sin(theta) * w - l4 * math.cos(phi) * v,
    )


def weight_at(b: Machine, y: State) -> tuple[float, float, float, float]:
    """Where the weight is, m from the axle towards the target and over the
    ground, and its two speeds, m/s."""
    theta, psi, _, w, u, _ = y
    l2, l3 = b.short_m, b.hanger_m
    return (
        l2 * math.sin(theta) - l3 * math.sin(psi),
        b.height_m + l2 * math.cos(theta) - l3 * math.cos(psi),
        l2 * math.cos(theta) * w - l3 * math.cos(psi) * u,
        l3 * math.sin(psi) * u - l2 * math.sin(theta) * w,
    )


def pull_n(b: Machine, s: Setup, y: State, sliding: bool) -> float:
    """The sling's pull on the ball, N: its mass times its acceleration along
    the sling, less gravity's and the trough's part."""
    theta, _, phi, w, _, v = y
    a, _, _, push = _accelerations(b, s, y, sliding)
    inwards = b.long_m * (math.sin(phi - theta) * w * w + math.cos(phi - theta) * a) + s.sling_m * v * v
    return s.ball_kg * inwards + math.sin(phi) * (s.ball_kg * G - push)


def _started(b: Machine) -> State:
    return (math.radians(b.start_deg), 0.0, 0.0, 0.0, 0.0, 0.0)


def run(b: Machine, s: Setup) -> list[Moment]:
    """The throw from the loaded machine to the hook's angle, a moment a step;
    the last one is the release. ``ValueError`` if the sling goes slack or the
    machine sticks before that."""
    target = math.radians(s.hook_deg)
    y, t, sliding = _started(b), 0.0, True
    out = [Moment(t, y, sliding)]
    while t < MOST_THROW_S:
        after = _step(b, s, y, STEP_S, sliding)
        h = STEP_S
        lifts = False
        if sliding:
            before, then = _accelerations(b, s, y, True)[3], _accelerations(b, s, after, True)[3]
            lifts = then <= 0
            if lifts:
                h = STEP_S * max(before, 0.0) / (max(before, 0.0) - then)
        gap, rest = target - (y[2] - y[0]), target - (after[2] - after[0])
        released = gap > 0 >= rest and STEP_S * gap / (gap - rest) <= h
        if released:
            h = STEP_S * gap / (gap - rest)
        if h < STEP_S:
            after = _step(b, s, y, h, sliding)
        y, t = after, t + h
        sliding = sliding and not lifts
        out.append(Moment(t, y, sliding))
        if released:
            return out
        if pull_n(b, s, y, sliding) <= 0:
            raise ValueError("the sling goes slack: this machine does not throw")
    raise ValueError("the hook never lets go: this machine does not throw")


def _swing_accelerations(b: Machine, s: Setup, y: tuple[float, ...]) -> tuple[float, ...]:
    """The beam and the weight once the ball is gone."""
    theta, psi, w, u = y
    l2, l3, big = b.short_m, b.hanger_m, s.weight_kg
    cd, sd = math.cos(theta - psi), math.sin(theta - psi)
    pa = l2 * cd / l3
    pb = (-l2 * sd * w * w - G * math.sin(psi)) / l3
    turning = (big * l2 - b.beam_kg * b.balance) * G * math.sin(theta) + big * l2 * l3 * (sd * u * u + cd * pb)
    a = turning / (b.beam_inertia + big * l2 * (l2 - l3 * cd * pa))
    return (w, u, a, pa * a + pb)


def swing(b: Machine, s: Setup, released: State, seconds: float) -> State:
    """The machine ``seconds`` after it let go; the sling's angle stays as it was."""
    if not (0 <= seconds <= MOST_SWING_S):
        raise ValueError(f"the machine swings on for naught to {MOST_SWING_S:g} s")
    steps = max(1, math.ceil(seconds / STEP_S - 1e-9))
    y: tuple[float, ...] = (released[0], released[1], released[3], released[4])
    for _ in range(steps):
        y = rk4(lambda _t, z: _swing_accelerations(b, s, z), 0.0, y, seconds / steps)
    return (y[0], y[1], released[2], y[2], y[3], 0.0)


# ── the energy ───────────────────────────────────────────────────────────────


def invested_j(b: Machine, s: Setup) -> float:
    """``ΔU = (M·L₂ − m_b·L_CM)·g·(1 + cos θ_i)``: what the machine gives back
    between its start and hanging at rest, the most a ball can take."""
    return (s.weight_kg * b.short_m - b.beam_kg * b.balance) * G * (1 + math.cos(math.radians(b.start_deg)))


def energies(b: Machine, s: Setup, y: State) -> Energies:
    """The energy's four places; their sum stays what it was at the start."""
    _, wy, wu, wv = weight_at(b, y)
    _, by, bu, bv = ball_at(b, s, y)
    lowest = b.height_m - b.short_m - b.hanger_m
    raised = b.balance * (math.cos(math.radians(b.start_deg)) - math.cos(y[0]))
    return Energies(
        to_fall=s.weight_kg * G * (wy - lowest),
        weight=0.5 * s.weight_kg * (wu * wu + wv * wv),
        beam=0.5 * b.beam_inertia * y[3] ** 2 + b.beam_kg * G * raised,
        ball=0.5 * s.ball_kg * (bu * bu + bv * bv) + s.ball_kg * G * by,
    )


# ── the flight ───────────────────────────────────────────────────────────────


def flight_s(height: float, up: float) -> float:
    """How long a ball flies that starts ``height`` over the ground at ``up`` m/s."""
    return (up + math.sqrt(up * up + 2 * G * max(height, 0.0))) / G


def range_m(b: Machine, s: Setup, y: State) -> float:
    """Where the ball lands if the sling lets go now, m from the axle, no air."""
    x, height, u, v = ball_at(b, s, y)
    return x + u * flight_s(height, v)


def air_path(b: Machine, s: Setup, y: State) -> list[tuple[float, float]]:
    """The flight through the air, a point every hundredth of a second, the
    last one on the ground."""
    x, height, u, v = ball_at(b, s, y)
    radius = (3 * s.ball_kg / (4 * math.pi * STONE)) ** (1 / 3)
    k = 0.5 * DRAG * AIR * math.pi * radius**2 / s.ball_kg

    def rates(_t: float, z: tuple[float, ...]) -> tuple[float, ...]:
        speed = math.hypot(z[2], z[3])
        return (z[2], z[3], -k * speed * z[2], -G - k * speed * z[3])

    z: tuple[float, ...] = (x, max(height, 0.0), u, v)
    out = [(z[0], z[1])]
    while z[1] > 0 or z[3] > 0:
        after = rk4(rates, 0.0, z, FLIGHT_STEP_S)
        if after[1] <= 0:
            share = z[1] / (z[1] - after[1])
            out.append((z[0] + share * (after[0] - z[0]), 0.0))
            break
        z = after
        out.append((z[0], z[1]))
    return out


def air_range_m(b: Machine, s: Setup, y: State) -> float:
    """Where the ball lands with the air's drag, m from the axle."""
    return air_path(b, s, y)[-1][0]


# ── the best hook, and no sling at all ───────────────────────────────────────


def best(b: Machine, s: Setup) -> tuple[float, float]:
    """The hook's angle that throws farthest, in steps of half a degree, and
    that range, m: one throw to the last hook, asked at each angle where the
    ball would land. Each counts where the sling first passes it, though it may
    come back: there the hook has let go."""
    farthest, hook, tried = -math.inf, 0.0, 0
    moments = run(b, replace(s, hook_deg=MOST_HOOK_DEG))
    for before, after in pairwise(moments):
        from_angle, to_angle = before.y[2] - before.y[0], after.y[2] - after.y[0]
        while tried * HOOK_STEP_DEG <= MOST_HOOK_DEG and math.radians(tried * HOOK_STEP_DEG) <= to_angle:
            share = (math.radians(tried * HOOK_STEP_DEG) - from_angle) / (to_angle - from_angle)
            y = tuple(p + share * (q - p) for p, q in zip(before.y, after.y, strict=True))
            reach = range_m(b, s, y)  # type: ignore[arg-type]
            if reach > farthest:
                farthest, hook = reach, tried * HOOK_STEP_DEG
            tried += 1
    return hook, farthest


def without_sling_m(b: Machine, s: Setup) -> float:
    """The farthest the same machine throws with the ball lying at the beam's
    end instead of in a sling, let go at the best moment, m."""
    l1, l2, l3, m, big = b.long_m, b.short_m, b.hanger_m, s.ball_kg, s.weight_kg
    farthest = -math.inf

    def rates(_t: float, z: tuple[float, ...]) -> tuple[float, ...]:
        theta, psi, w, u = z
        cd, sd = math.cos(theta - psi), math.sin(theta - psi)
        pa = l2 * cd / l3
        pb = (-l2 * sd * w * w - G * math.sin(psi)) / l3
        turning = (big * l2 - b.beam_kg * b.balance - m * l1) * G * math.sin(theta)
        turning += big * l2 * l3 * (sd * u * u + cd * pb)
        a = turning / (b.beam_inertia + m * l1 * l1 + big * l2 * (l2 - l3 * cd * pa))
        return (w, u, a, pa * a + pb)

    z: tuple[float, ...] = (math.radians(b.start_deg), 0.0, 0.0, 0.0)
    for _ in range(round(MOST_THROW_S / STEP_S)):
        z = rk4(rates, 0.0, z, STEP_S)
        theta, _, w, _ = z
        if theta >= math.pi or w <= 0:
            break
        height = b.height_m - l1 * math.cos(theta)
        reach = -l1 * math.sin(theta) - l1 * math.cos(theta) * w * flight_s(height, l1 * math.sin(theta) * w)
        farthest = max(farthest, reach)
    return farthest


# ── the page's numbers ───────────────────────────────────────────────────────


def figures(b: Machine, s: Setup) -> ThrowFigures:
    """The page's numbers: the release, the flight, the share of the energy in
    the ball, how little the weight does, and the best hook."""
    moments = run(b, s)
    last = moments[-1]
    _, height, u, v = ball_at(b, s, last.y)
    speeds = [math.hypot(*weight_at(b, moment.y)[2:]) for moment in moments]
    ball = energies(b, s, last.y).ball
    hook, farthest = best(b, s)
    return ThrowFigures(
        release_s=last.t,
        range_m=range_m(b, s, last.y),
        air_range_m=air_range_m(b, s, last.y),
        speed=math.hypot(u, v),
        climb_deg=math.degrees(math.atan2(v, u)),
        height_m=height,
        flight_s=flight_s(height, v),
        efficiency=ball / invested_j(b, s),
        ball_kj=ball / 1000,
        fell_m=weight_at(b, moments[0].y)[1] - weight_at(b, last.y)[1],
        weight_top=max(speeds),
        weight_speed=speeds[-1],
        pull=max(pull_n(b, s, moment.y, moment.sliding) for moment in moments) / (s.ball_kg * G),
        best_hook_deg=hook,
        best_range_m=farthest,
    )
