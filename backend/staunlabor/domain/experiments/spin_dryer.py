"""The washing machine that walks: one wet towel on one side of the drum, and
why springs keep the machine in its place.

The exhibit ``spindryer``: a washing machine seen from the front, its wash
pressed all round the drum but for one lump that nothing balances. The visitor
sets the lump, the spin speed, whether the drum's tub is bolted to the cabinet
(as in early machines) or hangs in springs and dampers, and how well the feet
hold the floor.

**The pull of the lump** (:func:`pull_n`). ``F = m_u·R·ω²``, English Wikipedia's
"Rotating unbalance" ("F=Uω²", "U=mass(unbalance)r"). Bolted, all of it reaches
the cabinet.

**The springs** (:func:`steady`). The tub, drum and wash together weigh ``m``
and hang in springs of stiffness ``k`` with dampers, alike in every direction,
as Nguyen, Nguyen and Choi (2014, *Asia Pacific Journal on Computational
Engineering* 1:3) write one direction: own angular speed ``ω_n = √(k/m)``,
``r = ω/ω_n``, the tub's swing ``X = (m_u·R/m)·r²/√((1 − r²)² + (2ζr)²)``
(their equation 13) and the share of the pull that reaches the cabinet
``√(1 + (2ζr)²)/√((1 − r²)² + (2ζr)²)`` (their equation 10). Their numbers are
this machine's: 40 kg, 10 kN/m; both give 151 turns a minute, and they say that
machines meet this resonance "around 100 to 200 rpm".

**The common centre of mass** (:func:`steady`). The cabinet's force is all that
moves the whole tub, so the centre of mass of tub and lump goes round on a
circle of ``F_T/(m·ω²)``: far above ``ω_n`` it all but stands still, and the drum
goes round it on a circle of ``m_u·R/m``.

**Walking** (:func:`hold_n`). The feet slip once the floor's friction is less
than the sideways push, COMSOL's "slip margin", ``μ·F_z − √(F_x² + F_y²)``, at
naught. A force ``F`` that goes round also lifts the machine: the worst moment
of a turn gives ``F·√(1 + μ²) = μ·W`` (derived), ``W`` the machine's weight.

**The run** (:func:`advance`). The motor speeds the drum up at an even rate; the
tub's swing is stepped by classical Runge-Kutta, the cabinet slides or sticks by
Coulomb friction, step by step. Which way and how fast it walks comes out of
that, not out of a formula. Bolted, it goes where a wheel turning like the drum would
roll; on springs that can be the reverse, as with 2 kg at 160 turns a minute, above
``ω_n``, but not at 140.

**Drying** (:func:`dryness_g`, :func:`moisture`). ``R·ω²/g``, and the water left as
German Wikipedia's "Wäscheschleuder" lists it at 1000, 1400 and 1600 turns a
minute, with straight lines between; nowhere else.

**This machine**. The cabinet's 26.8 kg are Nygårds and Berbyuk's (2011, table
4), and so is the 0.5 kg lump, of their parameter study; the drum's 50 cm the German
article's example. The damping, the friction and the pace of the run-up are assumed.

**What it leaves out.** The cabinet does not turn or tip on its feet, though a
real one may start by turning ("the critical speed for impending translational
slip is higher than that of rotational slip", COMSOL): a real machine can set
off earlier. It does not hop: where the pull is more than the weight, the floor's
push is set to naught and the machine stays on it. The tub never strikes the
cabinet, whatever its swing. The lump keeps its weight as it dries. The dampers are viscous;
real ones mostly rub. Gravity's pull on the lump (it swings the motor's load) and
the rubber of the feet are missing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace
from itertools import pairwise

#: Standard gravity, m/s².
G = 9.80665
#: The drum's inner radius, m: the wash lies against it.
DRUM_M = 0.25
#: The cabinet, kg.
HOUSING_KG = 26.8
#: How fast the motor speeds the drum up or slows it, turns a minute a second.
RAMP_RPM_S = 100.0
#: One step of the run, s: under a tenth of a radian at the fastest spin.
STEP_S = 0.0005
#: The fastest spin, turns a minute.
MOST_RPM = 1600
#: The water left in the wash, % of its dry weight, at three spin speeds.
MOISTURE = ((1000.0, 60.0), (1400.0, 50.0), (1600.0, 45.0))
BOLTED, SPRINGS = "bolted", "springs"


@dataclass(frozen=True)
class Setup:
    #: The tub "bolted" to the cabinet or on "springs".
    mount: str = SPRINGS
    #: The spin speed the motor goes to, turns a minute.
    rpm: float = 1400.0
    #: m_u: the wash on one side that nothing balances, kg.
    unbalance_kg: float = 0.5
    #: k: all the springs together, kN/m.
    stiffness_kn_m: float = 10.0
    #: ζ: the damping as a share of the critical one.
    damping: float = 0.1
    #: μ: the feet's friction on the floor.
    friction: float = 0.3
    #: m: tub, drum, wash and weights, the unbalance included, kg.
    tub_kg: float = 40.0

    def __post_init__(self) -> None:
        if self.mount not in (BOLTED, SPRINGS):
            raise ValueError("the tub is bolted or on springs")
        for value, low, high, what in (
            (self.rpm, 0, MOST_RPM, "the spin speed, turns a minute"),
            (self.unbalance_kg, 0, 3, "the unbalanced wash, kg"),
            (self.stiffness_kn_m, 1, 100, "the springs' stiffness, kN/m"),
            (self.damping, 0.02, 2, "the damping ratio"),
            (self.friction, 0.05, 1.5, "the friction"),
            (self.tub_kg, 10, 100, "the tub's mass, kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{what}, is {low:g} to {high:g}")


@dataclass(frozen=True)
class State:
    """One moment of a run: SI units, x to the right, y up."""

    t: float = 0.0
    #: The lump's angle, counter-clockwise from the right, and its rate.
    angle: float = 0.0
    omega: float = 0.0
    #: The tub's place and speed in the cabinet, from where it hangs at rest.
    x: float = 0.0
    y: float = 0.0
    vx: float = 0.0
    vy: float = 0.0
    #: The cabinet's place on the floor and its speed.
    place: float = 0.0
    speed: float = 0.0
    #: The tub's largest swing and how far the feet slid, to and fro, in the last :func:`advance`.
    swing: float = 0.0
    slid: float = 0.0


def omega_of(rpm: float) -> float:
    return rpm * 2 * math.pi / 60


def weight_n(s: Setup) -> float:
    return (HOUSING_KG + s.tub_kg) * G


def own_omega(s: Setup) -> float:
    """``ω_n = √(k/m)``, rad/s."""
    return math.sqrt(1000 * s.stiffness_kn_m / s.tub_kg)


def pull_n(s: Setup, rpm: float) -> float:
    """``F = m_u·R·ω²``."""
    return s.unbalance_kg * DRUM_M * omega_of(rpm) ** 2


def hold_n(s: Setup) -> float:
    """``μ·W/√(1 + μ²)``: the largest force going round that the feet still hold."""
    return s.friction * weight_n(s) / math.sqrt(1 + s.friction**2)


@dataclass(frozen=True)
class Steady:
    #: The tub's swing about its place at rest, m, and how far it lags behind the lump, rad.
    swing_m: float
    lag: float
    #: The circle of the common centre of mass, m.
    centre_m: float
    #: The force on the cabinet, N.
    force_n: float


def steady(s: Setup, rpm: float) -> Steady:
    """The drum turning evenly at ``rpm``, the cabinet standing."""
    offset = s.unbalance_kg * DRUM_M / s.tub_kg
    if s.mount == BOLTED:
        return Steady(0.0, 0.0, offset, pull_n(s, rpm))
    r = omega_of(rpm) / own_omega(s)
    rub = 2 * s.damping * r
    root = math.sqrt((1 - r * r) ** 2 + rub * rub)
    share = math.sqrt(1 + rub * rub) / root
    return Steady(
        swing_m=offset * r * r / root,
        lag=math.atan2(rub, 1 - r * r),
        centre_m=offset * share,
        force_n=pull_n(s, rpm) * share,
    )


def slips_from_rpm(s: Setup) -> int | None:
    """The slowest whole speed at which the feet slip, or ``None`` up to the fastest spin."""
    hold = hold_n(s)
    return next((n for n in range(1, MOST_RPM + 1) if steady(s, n).force_n > hold), None)


def dryness_g(rpm: float) -> float:
    """``R·ω²/g``: how many times its weight presses the water out."""
    return DRUM_M * omega_of(rpm) ** 2 / G


def moisture(rpm: float) -> float | None:
    """The water left, % of the dry wash; ``None`` where the source lists nothing."""
    for (n0, w0), (n1, w1) in pairwise(MOISTURE):
        if n0 <= rpm <= n1:
            return w0 + (w1 - w0) * (rpm - n0) / (n1 - n0)
    return None


def _swing_rates(
    s: Setup, state: State, rate: float, dt: float, base: float, q: tuple[float, float, float, float]
) -> tuple[float, float, float, float]:
    """The tub's rates ``dt`` into a step, the drum speeding up at ``rate``, the cabinet at ``base``."""
    x, y, vx, vy = q
    omega = state.omega + rate * dt
    angle = state.angle + state.omega * dt + rate * dt * dt / 2
    offset = s.unbalance_kg * DRUM_M / s.tub_kg
    own = own_omega(s)
    rub = 2 * s.damping * own
    cos, sin = math.cos(angle), math.sin(angle)
    ax = offset * (omega * omega * cos + rate * sin) - own * own * x - rub * vx - base
    ay = offset * (omega * omega * sin - rate * cos) - own * own * y - rub * vy
    return vx, vy, ax, ay


def _swung(s: Setup, state: State, rate: float, base: float) -> tuple[float, float, float, float]:
    """The tub one step on, by classical Runge-Kutta."""
    h = STEP_S
    q = (state.x, state.y, state.vx, state.vy)

    def on(k: tuple[float, float, float, float], by: float) -> tuple[float, float, float, float]:
        return q[0] + by * k[0], q[1] + by * k[1], q[2] + by * k[2], q[3] + by * k[3]

    k1 = _swing_rates(s, state, rate, 0.0, base, q)
    k2 = _swing_rates(s, state, rate, h / 2, base, on(k1, h / 2))
    k3 = _swing_rates(s, state, rate, h / 2, base, on(k2, h / 2))
    k4 = _swing_rates(s, state, rate, h, base, on(k3, h))
    x, y, vx, vy = (q[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i in range(4))
    return x, y, vx, vy


def _forces(s: Setup, state: State, rate: float) -> tuple[float, float]:
    """The drum's push on the cabinet, to the right and up, beyond the tub's weight."""
    if s.mount == BOLTED:
        u = s.unbalance_kg * DRUM_M
        cos, sin = math.cos(state.angle), math.sin(state.angle)
        square = state.omega * state.omega
        return u * (square * cos + rate * sin), u * (square * sin - rate * cos)
    own = own_omega(s)
    k, c = s.tub_kg * own * own, 2 * s.damping * s.tub_kg * own
    return k * state.x + c * state.vx, k * state.y + c * state.vy


def _step(s: Setup, state: State) -> State:
    h = STEP_S
    most = omega_of(RAMP_RPM_S) * h
    rate = min(most, max(-most, omega_of(s.rpm) - state.omega)) / h
    fx, fy = _forces(s, state, rate)
    mass = HOUSING_KG + (s.tub_kg if s.mount == BOLTED else 0.0)
    # Coulomb friction as an impulse: it can stop the cabinet within a step, never turn it round.
    pushed = state.speed + h * fx / mass
    held = h * s.friction * max(0.0, weight_n(s) + fy) / mass
    speed = math.copysign(max(0.0, abs(pushed) - held), pushed)
    x, y, vx, vy = 0.0, 0.0, 0.0, 0.0
    if s.mount == SPRINGS:
        x, y, vx, vy = _swung(s, state, rate, (speed - state.speed) / h)
    return State(
        t=state.t + h,
        angle=math.fmod(state.angle + state.omega * h + rate * h * h / 2, 2 * math.pi),
        omega=state.omega + rate * h,
        x=x,
        y=y,
        vx=vx,
        vy=vy,
        place=state.place + speed * h,
        speed=speed,
        swing=max(state.swing, math.hypot(x, y)),
        slid=state.slid + abs(speed) * h,
    )


def advance(s: Setup, state: State, steps: int) -> State:
    """The machine ``steps`` steps on, its largest swing and its sliding counted anew."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= 200_000:
        raise ValueError("a run goes naught to 200000 whole steps on")
    state = replace(state, swing=0.0, slid=0.0)
    for _ in range(steps):
        state = _step(s, state)
    return state


@dataclass(frozen=True)
class SpindryerFigures:
    #: The lump's pull and the mass that weighs as much.
    pull_n: float
    pull_kg: float
    #: What reaches the cabinet, what the feet hold, and whether they slip.
    force_n: float
    hold_n: float
    slips: bool
    slips_from_rpm: int | None
    #: The machine's weight, and whether the force would lift it.
    weight_n: float
    lifts: bool
    #: The speed of the tub's own swing on its springs.
    own_rpm: float
    swing_mm: float
    centre_mm: float
    dryness_g: float
    moisture: float | None


def figures(s: Setup, rpm: float) -> SpindryerFigures:
    """The page's numbers for ``s`` turning evenly at ``rpm``."""
    if not (math.isfinite(rpm) and 0 <= rpm <= MOST_RPM):
        raise ValueError(f"the drum turns naught to {MOST_RPM} times a minute")
    now, hold, weight, pull = steady(s, rpm), hold_n(s), weight_n(s), pull_n(s, rpm)
    return SpindryerFigures(
        pull_n=pull,
        pull_kg=pull / G,
        force_n=now.force_n,
        hold_n=hold,
        slips=now.force_n > hold,
        slips_from_rpm=slips_from_rpm(s),
        weight_n=weight,
        lifts=now.force_n > weight,
        own_rpm=own_omega(s) * 60 / (2 * math.pi),
        swing_mm=1000 * now.swing_m,
        centre_mm=1000 * now.centre_m,
        dryness_g=dryness_g(rpm),
        moisture=moisture(rpm),
    )
