"""Steering into a bend: a push on the handlebars, the lean it starts and the bend that follows.

The exhibit ``countersteer``: a motorbike or a bicycle rolls straight ahead; the
visitor pushes the bars to one side and the machine leans, and turns, to the
other. The model is J. Fajans's, "Steering in bicycles and motorcycles", Am. J.
Phys. 68 (7), 654-659 (2000), his equations (1)-(3) with the damping of the
rider's arms he adds to (1), both his machines with his own numbers, and his
push as his figures 2(a) and 3(a) draw it: half a second up, half a second
held, half a second down (read off the figure; he prints only its height).

His steering angle is positive to the left and his lean to the right; here
**everything is positive to the right**, so a push to the left is negative and
the lean it brings positive. Taking his fork torque out of (2) and (3) leaves

    I * lean''   = G * lean - A * steer - B * steer'
    I_s * steer'' = T + H * lean' + P * lean - Q * steer - D * steer'

with ``G = h*M*g`` (the weight of a leaning machine), ``A = (h*M*v^2 + 2*v*H)/L``
(the wheels turning away under it, and the wheels' spin), ``B = h*b*M*v/L + H``
(his "kink torque", and the spin), ``H = I0*v/r`` (a wheel's spin), and
``P = M*g*b*trail/L``, ``Q = M*b*v^2*trail/L^2`` (the trail). They are linear:
good for small angles, so a ride ends at 30 degrees of lean, where the page
says the model does.

The other way to ride is to force the bars at once to the angle the bend needs,
without leaning first: the steer is then given and only the first equation runs.

Left out: a shift of the hips (Fajans's other way into a bend), the tyres'
width and slip, the steering axis's tilt but for its trail, the frame's flex,
air drag, and every rider who sees where he is going: after the push the hands
only damp. From some 25 m/s on this motorbike's bars shake more and more in
these equations, arms and all; the page stops at 22.
g is not in the source; 9.81 m/s^2 is taken, and lands on its dotted lines.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import STEP_S, rk4

G_M_S2 = 9.81
#: The push: this long up, this long held, this long down again, s (Fajans, figures 2(a) and 3(a)).
PUSH_PART_S = 0.5
PUSH_S = 3 * PUSH_PART_S
#: Where a ride ends, degrees of lean: the equations are for small angles.
LEAN_END_DEG = 30.0
#: The least and the most push the engine takes, N*m, and how long a run may last, s.
LEAST_PUSH_N_M = 0.01
MOST_PUSH_N_M = 50.0
MOST_RUN_S = 30.0
#: The run the figures read the push's course from, s.
FIGURE_RUN_S = 5.0


@dataclass(frozen=True)
class Machine:
    """A machine with its rider, as the source gives it: the centre of mass's height ``h`` and its place ``b``
    ahead of the rear wheel, the wheelbase ``L``, the trail, the mass, a wheel's moment of inertia ``I0`` about
    its axle, the bars' and front wheel's about the steering axis and about the line of lean, the whole
    machine's about that line, the arms' damping, a wheel's radius, and the bend the source rides at its speed."""

    height_m: float
    ahead_m: float
    wheelbase_m: float
    trail_m: float
    mass_kg: float
    wheel_kg_m2: float
    bars_kg_m2: float
    fork_lean_kg_m2: float
    lean_kg_m2: float
    damping_n_m_s: float
    wheel_m: float
    bend_m: float
    slowest_m_s: float
    fastest_m_s: float


#: Fajans's example of a motorcycle (a Harley-Davidson XLH Sportster 883) and of a bicycle, each with a rider.
MOTORBIKE = Machine(0.60, 0.77, 1.54, 0.117, 300.0, 0.77, 0.57, 4.0, 118.0, 3.0, 0.29, 200.0, 10.0, 22.0)
BICYCLE = Machine(1.25, 0.33, 1.0, 0.02, 100.0, 0.095, 0.079, 0.84, 163.0, 0.65, 0.33, 25.0, 4.0, 10.0)
MACHINES = {"motorbike": MOTORBIKE, "bicycle": BICYCLE}


@dataclass(frozen=True)
class Setup:
    """The machine, its speed and how hard the bars are pushed, the source's motorbike by default."""

    machine: str = "motorbike"
    speed_m_s: float = 20.0
    push_n_m: float = 12.7

    def __post_init__(self) -> None:
        if self.machine not in MACHINES:
            raise ValueError("the machine is the motorbike or the bicycle")
        m = MACHINES[self.machine]
        if not m.slowest_m_s <= self.speed_m_s <= m.fastest_m_s:
            raise ValueError(f"this machine rolls at {m.slowest_m_s:g} to {m.fastest_m_s:g} m/s")
        if not LEAST_PUSH_N_M <= self.push_n_m <= MOST_PUSH_N_M:
            raise ValueError(f"the push is {LEAST_PUSH_N_M:g} to {MOST_PUSH_N_M:g} N*m")


@dataclass(frozen=True)
class Terms:
    """The two equations' coefficients at a speed, named as in the module's head."""

    lean_inertia: float
    gravity: float
    away: float
    kick: float
    spin: float
    trail_lean: float
    trail_steer: float


#: What moves: lean and its rate, steer and its rate, the heading (rad, rad/s) and the rear wheel's track, m aside.
State = tuple[float, ...]
UPRIGHT: State = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0)

#: A push begun at a time, s, with its height, N*m, positive to the right.
Push = tuple[float, float]


@dataclass(frozen=True)
class Sample:
    """A moment of a ride: the time, the hands' torque, both angles, and how far to the right of the old line the
    wheels' line under the centre of mass and the centre of mass itself are."""

    t_s: float
    torque_n_m: float
    lean_deg: float
    steer_deg: float
    wheels_m: float
    weight_m: float


@dataclass(frozen=True)
class CountersteerFigures:
    """What the page shows: the bend the machine's example rides, the lean and bars it needs, the hands' torque
    that holds it (against the bend), the wheels' spin's share of the torque that leans; how soon the machine lies
    at 30 degrees if the bars are forced into that bend; and of one push the bars' widest turn the way they are
    pushed, when they are back through straight, how far aside the wheels run that way, the most lean and when."""

    bend_m: float
    bend_lean_deg: float
    bend_steer_deg: float
    hold_n_m: float
    spin_share: float
    fall_s: float
    first_steer_deg: float
    back_s: float
    aside_cm: float
    most_lean_deg: float
    most_lean_s: float


def terms(s: Setup) -> Terms:
    m, v = MACHINES[s.machine], s.speed_m_s
    spin = m.wheel_kg_m2 * v / m.wheel_m
    return Terms(
        lean_inertia=m.lean_kg_m2 + m.fork_lean_kg_m2,
        gravity=m.height_m * m.mass_kg * G_M_S2,
        away=(m.height_m * m.mass_kg * v * v + 2 * v * spin) / m.wheelbase_m,
        kick=m.height_m * m.ahead_m * m.mass_kg * v / m.wheelbase_m + spin,
        spin=spin,
        trail_lean=m.mass_kg * G_M_S2 * m.ahead_m * m.trail_m / m.wheelbase_m,
        trail_steer=m.mass_kg * m.ahead_m * v * v * m.trail_m / m.wheelbase_m**2,
    )


def push_shape(since_s: float) -> float:
    """How much of a push's height the hands give this long after it began: up, held, down."""
    if since_s <= 0 or since_s >= PUSH_S:
        return 0.0
    edge = min(since_s, PUSH_S - since_s)
    return 1.0 if edge >= PUSH_PART_S else math.sin(math.pi / 2 * edge / PUSH_PART_S) ** 2


def torque_n_m(pushes: list[Push], t_s: float) -> float:
    """The hands' torque on the bars: pushes that overlap add."""
    return sum(height * push_shape(t_s - at) for at, height in pushes)


def bend_steer_rad(s: Setup) -> float:
    """The bars' angle in the machine's bend, ``L/radius``."""
    m = MACHINES[s.machine]
    return m.wheelbase_m / m.bend_m


def forced_start(s: Setup) -> State:
    """The bars wrenched at once to the bend's angle: the kick throws the machine the other way."""
    steer = bend_steer_rad(s)
    k = terms(s)
    return (0.0, -k.kick * steer / k.lean_inertia, steer, 0.0, 0.0, 0.0)


def step(s: Setup, pushes: list[Push], forced: bool, t_s: float, y: State) -> State:
    """A millisecond on, by the classical Runge-Kutta step; ``forced`` bars stay where they are."""
    m, k = MACHINES[s.machine], terms(s)

    def rates(t: float, y: State) -> State:
        lean, lean_rate, steer, steer_rate, heading, _ = y
        lean_acc = (k.gravity * lean - k.away * steer - k.kick * steer_rate) / k.lean_inertia
        steer_acc = (
            0.0
            if forced
            else (
                torque_n_m(pushes, t)
                + k.spin * lean_rate
                + k.trail_lean * lean
                - k.trail_steer * steer
                - m.damping_n_m_s * steer_rate
            )
            / m.bars_kg_m2
        )
        return (lean_rate, lean_acc, steer_rate, steer_acc, s.speed_m_s * steer / m.wheelbase_m, s.speed_m_s * heading)

    return rk4(rates, t_s, y, STEP_S)


def sample(s: Setup, pushes: list[Push], t_s: float, y: State) -> Sample:
    m = MACHINES[s.machine]
    wheels = y[5] + m.ahead_m * y[4]
    return Sample(
        t_s=t_s,
        torque_n_m=torque_n_m(pushes, t_s),
        lean_deg=math.degrees(y[0]),
        steer_deg=math.degrees(y[2]),
        wheels_m=wheels,
        weight_m=wheels + m.height_m * y[0],
    )


def run(s: Setup, pushes: list[Push], forced: bool, seconds: float) -> list[Sample]:
    """A ride from upright and straight, a sample every step, until its time is up or 30 degrees of lean are passed."""
    if not 0 < seconds <= MOST_RUN_S:
        raise ValueError(f"a ride lasts up to {MOST_RUN_S:g} s")
    y = forced_start(s) if forced else UPRIGHT
    out = [sample(s, pushes, 0.0, y)]
    for i in range(round(seconds / STEP_S)):
        y = step(s, pushes, forced, i * STEP_S, y)
        out.append(sample(s, pushes, (i + 1) * STEP_S, y))
        if abs(out[-1].lean_deg) >= LEAN_END_DEG:
            break
    return out


def _fall_s(s: Setup) -> float:
    """When the ride with forced bars passes 30 degrees, straight between its last two samples."""
    before, after = run(s, [], True, MOST_RUN_S)[-2:]
    share = (LEAN_END_DEG - abs(before.lean_deg)) / (abs(after.lean_deg) - abs(before.lean_deg))
    return before.t_s + share * (after.t_s - before.t_s)


def figures(s: Setup) -> CountersteerFigures:
    m, k = MACHINES[s.machine], terms(s)
    steer = bend_steer_rad(s)
    lean = k.away * steer / k.gravity
    # A push to the left, the page's way into a bend to the right.
    ride = run(s, [(0.0, -s.push_n_m)], False, FIGURE_RUN_S)
    widest = min(ride, key=lambda p: p.steer_deg)
    back = next(p.t_s for p in ride if p.t_s > widest.t_s and p.steer_deg >= 0)
    most = max(ride, key=lambda p: p.lean_deg)
    return CountersteerFigures(
        bend_m=m.bend_m,
        bend_lean_deg=math.degrees(lean),
        bend_steer_deg=math.degrees(steer),
        hold_n_m=k.trail_lean * lean - k.trail_steer * steer,
        spin_share=2 * s.speed_m_s * k.spin / (m.height_m * m.mass_kg * s.speed_m_s**2),
        fall_s=_fall_s(s),
        first_steer_deg=-widest.steer_deg,
        back_s=back,
        aside_cm=-100 * min(p.wheels_m for p in ride),
        most_lean_deg=most.lean_deg,
        most_lean_s=most.t_s,
    )
