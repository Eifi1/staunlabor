"""Sinking with closed eyes (the page ``sinking``): what the inner ear tells a
visitor on a platform that sinks, and why it stops with a feeling of rising.

The exhibit: one stands on a platform, eyes closed, a hand on a post. The
platform sinks. One feels it start; then, while it goes on sinking, nothing;
and as it stops, one feels lifted.

**What is felt.** The otoliths of the inner ear, like an accelerometer, feel
the specific force: the support's push per kilogram, the acceleration relative
to free fall, ``f = g + a`` straight up (``a`` the platform's acceleration, up
positive). At rest and while sinking steadily it is ``g``, as standing on the
floor; the platform's start down makes one lighter, its braking heavier. The
brain takes ``f − g`` as the body's own acceleration. Below a threshold
(:data:`THRESHOLD_M_S2`) an acceleration goes unnoticed: Nesti et al. (2014)
found 0.065 m/s² for upward and 0.067 m/s² for downward movements, seated
upright in the dark, each a one-second cycle of acceleration; the engine takes
the downward one for the platform's start and its stop alike, as a dead zone,
the whole acceleration felt above it.

**The felt speed leaks away.** The felt speed is the felt acceleration added
up, but it does not last: perceived translation is a high-pass of the
otoliths' signal (Mayne's frequency segregation; Seidman 2008 on a sled),
which, added up, is one first-order equation,
``dv̂/dt = â − v̂/τ``. The time constant is :data:`TIME_CONSTANT_S`, the
somatogravic illusion's (Correia Grácio et al. 2013, "on the order of two
seconds"), the low-pass whose complement the high-pass is. So the platform's
start is felt as sinking, slower than the platform; while it sinks steadily,
the felt speed fades as ``e^(−t/τ)``; and its braking, an acceleration upwards,
builds a felt speed upwards from almost nothing, which reads as rising. In the
end the felt way up is as long as the felt way down: ``∫v̂ dt = τ·∫â dt`` once
the felt speed has gone, and the sensed start and stop cancel.

**Solved exactly.** The platform's acceleration is constant in each of its
phases (down at ``a``, steady at the top speed, braking at ``a``, at rest), so
each phase has the closed form ``v̂(t) = v̂₀·e^(−t/τ) + â·τ·(1 − e^(−t/τ))`` and
its integral; no time loop. A drop too short for the top speed brakes at the
peak ``√(a·H)``. With open eyes the felt is the true motion.

**When the page says "felt".** A felt speed below :data:`NOTICED_M_S` reads as
nothing: the peak speed of the faintest movement Nesti et al. noticed, their
one-second cycle at the threshold, ``a_th·T/π``. The page's line, not a
measured one.

What it leaves out: the feet's pressure, which also follows the specific force,
is lumped with the otoliths (one sense, one threshold); the joints' receptors
and the hand on the post, the sound and the air; that thresholds depend on the
movement's shape and duration (a jerk is felt sooner, Benson et al. 1986) and
differ between people; that the time constant was measured for sideways
acceleration and tilt, not for up and down.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The smallest acceleration noticed, m/s²: Nesti, Barnett-Cowan, MacNeilage &
#: Bülthoff (2014), downward movements, seated upright in the dark.
THRESHOLD_M_S2 = 0.067
#: The time constant of the felt speed's leak, s: the somatogravic illusion's,
#: "on the order of two seconds" (Correia Grácio et al. 2013).
TIME_CONSTANT_S = 2.0
#: The cycle of Nesti et al.'s movements, s (1 Hz).
THRESHOLD_CYCLE_S = 1.0
#: A felt speed below this reads as nothing, m/s: the peak speed of a one-second
#: cycle of acceleration at the threshold, ``a_th·T/π``.
NOTICED_M_S = THRESHOLD_M_S2 * THRESHOLD_CYCLE_S / math.pi

#: The engine's bounds: the drop, m; the platform's acceleration, m/s²; its top speed, m/s.
DROP_M = (0.1, 3.0)
ACCEL_M_S2 = (0.01, 2.0)
TOP_M_S = (0.02, 1.0)


@dataclass(frozen=True)
class Platform:
    #: ``H``: how far the platform sinks, m.
    drop_m: float = 0.6
    #: ``a``: how fast it starts and brakes, m/s².
    accel_m_s2: float = 0.3
    #: ``v_max``: its top speed, m/s.
    top_m_s: float = 0.1
    #: Open eyes see the motion: the felt is the true.
    eyes_open: bool = False

    def __post_init__(self) -> None:
        if not DROP_M[0] <= self.drop_m <= DROP_M[1]:
            raise ValueError("the platform sinks between 0.1 and 3 m")
        if not ACCEL_M_S2[0] <= self.accel_m_s2 <= ACCEL_M_S2[1]:
            raise ValueError("the platform starts and brakes at between 0.01 and 2 m/s²")
        if not TOP_M_S[0] <= self.top_m_s <= TOP_M_S[1]:
            raise ValueError("the platform's top speed is between 0.02 and 1 m/s")


@dataclass(frozen=True)
class Phase:
    """One stretch of constant acceleration, and the true motion at its start."""

    start_s: float
    duration_s: float
    #: The platform's acceleration, up positive, m/s².
    accel_m_s2: float
    #: Height below the start (negative) and speed (up positive) as it begins.
    z_m: float
    v_m_s: float


def peak_m_s(p: Platform) -> float:
    """The fastest the platform sinks: its top speed, or ``√(a·H)`` for a drop too short."""
    return min(p.top_m_s, math.sqrt(p.accel_m_s2 * p.drop_m))


def phases(p: Platform) -> tuple[Phase, Phase, Phase, Phase]:
    """Start, steady, braking, rest: each from the exact values where the last ends."""
    a = p.accel_m_s2
    peak = peak_m_s(p)
    ramp = peak / a
    ramp_m = peak * peak / (2 * a)
    steady = max(0.0, (p.drop_m - 2 * ramp_m) / peak)
    return (
        Phase(0.0, ramp, -a, 0.0, 0.0),
        Phase(ramp, steady, 0.0, -ramp_m, -peak),
        Phase(ramp + steady, ramp, a, -(p.drop_m - ramp_m), -peak),
        Phase(2 * ramp + steady, math.inf, 0.0, -p.drop_m, 0.0),
    )


def sensed_m_s2(accel_m_s2: float) -> float:
    """``â``: the acceleration as noticed, naught below the threshold."""
    return accel_m_s2 if abs(accel_m_s2) >= THRESHOLD_M_S2 else 0.0


def leak(felt_v: float, felt_z: float, sensed: float, dt: float) -> tuple[float, float]:
    """The felt speed and way ``dt`` on, the sensed acceleration constant:
    ``v̂ = v̂₀·e^(−t/τ) + â·τ·(1 − e^(−t/τ))``, ``ẑ = ẑ₀ + â·τ·t + (v̂₀ − â·τ)·τ·(1 − e^(−t/τ))``."""
    tau = TIME_CONSTANT_S
    kept = 1 - math.exp(-dt / tau)
    v = felt_v * (1 - kept) + sensed * tau * kept
    z = felt_z + sensed * tau * dt + (felt_v - sensed * tau) * tau * kept
    return v, z


@dataclass(frozen=True)
class State:
    t_s: float
    #: The platform's acceleration (up positive), m/s², height below the start, m, and speed, m/s.
    accel_m_s2: float
    z_m: float
    v_m_s: float
    #: ``f = g + a``: what the inner ear and the feet feel, m/s².
    specific_force_m_s2: float
    #: The acceleration noticed, the felt speed and the felt height, as the true ones.
    felt_accel_m_s2: float
    felt_v_m_s: float
    felt_z_m: float


def state(p: Platform, t_s: float) -> State:
    """The platform and what is felt ``t_s`` after it starts. At naught it still
    stands at the top; it starts just after."""
    if t_s < 0:
        raise ValueError("the platform starts at naught")
    if t_s == 0:
        return State(0.0, 0.0, 0.0, 0.0, G, 0.0, 0.0, 0.0)
    felt_v = felt_z = 0.0
    for ph in phases(p):
        sensed = sensed_m_s2(ph.accel_m_s2)
        dt = min(t_s - ph.start_s, ph.duration_s)
        felt_v, felt_z = leak(felt_v, felt_z, sensed, dt)
        if t_s < ph.start_s + ph.duration_s:
            break
    a = ph.accel_m_s2
    v = ph.v_m_s + a * dt
    z = ph.z_m + ph.v_m_s * dt + a * dt * dt / 2
    if p.eyes_open:
        sensed, felt_v, felt_z = a, v, z
    return State(t_s, a, z, v, G + a, sensed, felt_v, felt_z)


def direction(v_m_s: float, noticed_m_s: float = NOTICED_M_S) -> str:
    """``down``, ``up``, or ``still`` while the speed is naught or under ``noticed_m_s``."""
    if v_m_s == 0 or abs(v_m_s) < noticed_m_s:
        return "still"
    return "down" if v_m_s < 0 else "up"


def felt_direction(p: Platform, s: State) -> str:
    """What the visitor feels: the true direction with open eyes, else the felt speed's."""
    return direction(s.v_m_s, 0.0) if p.eyes_open else direction(s.felt_v_m_s)


def _lowest_felt_m(p: Platform) -> float:
    """The lowest the visitor feels, m: where the felt speed turns, in the
    braking, ``τ·ln((a·τ − v̂_b)/(a·τ))`` into it; naught if nothing is noticed."""
    if p.eyes_open:
        return -p.drop_m
    brake = phases(p)[2]
    begun = state(p, brake.start_s)
    sensed = sensed_m_s2(brake.accel_m_s2)
    if sensed == 0.0:
        return begun.felt_z_m
    turn = TIME_CONSTANT_S * math.log((sensed * TIME_CONSTANT_S - begun.felt_v_m_s) / (sensed * TIME_CONSTANT_S))
    return state(p, brake.start_s + min(turn, brake.duration_s)).felt_z_m


def _felt_for_s(felt_m_s: float) -> float:
    """How long a felt speed, left alone, stays above the line, s: ``τ·ln(|v̂|/v_n)``."""
    return TIME_CONSTANT_S * math.log(abs(felt_m_s) / NOTICED_M_S) if abs(felt_m_s) > NOTICED_M_S else 0.0


@dataclass(frozen=True)
class SinkingFigures:
    #: The fastest the platform sinks, m/s; the start's (and the braking's) time and the steady time, s.
    peak_m_s: float
    ramp_s: float
    steady_s: float
    #: When it stands still again, s.
    stop_s: float
    #: Whether its start is noticed at all.
    noticed: bool
    #: The specific force while it starts and while it brakes, m/s².
    start_force_m_s2: float
    brake_force_m_s2: float
    #: The felt speed as the start ends, as the braking begins and as it stands, m/s (up positive).
    felt_start_m_s: float
    felt_brake_m_s: float
    felt_stop_m_s: float
    #: How long into the steady sinking it is still felt, s, and how long the
    #: rising is felt after the stop, s.
    sinking_felt_s: float
    rising_felt_s: float
    #: The lowest the visitor feels, m (negative).
    lowest_felt_m: float


def figures(p: Platform) -> SinkingFigures:
    start, steady, brake, rest = phases(p)
    at_start = state(p, steady.start_s)
    at_brake = state(p, brake.start_s)
    at_stop = state(p, rest.start_s)
    return SinkingFigures(
        peak_m_s=-steady.v_m_s,
        ramp_s=start.duration_s,
        steady_s=steady.duration_s,
        stop_s=rest.start_s,
        noticed=sensed_m_s2(start.accel_m_s2) != 0.0,
        start_force_m_s2=G + start.accel_m_s2,
        brake_force_m_s2=G + brake.accel_m_s2,
        felt_start_m_s=at_start.felt_v_m_s,
        felt_brake_m_s=at_brake.felt_v_m_s,
        felt_stop_m_s=at_stop.felt_v_m_s,
        sinking_felt_s=0.0 if p.eyes_open else min(steady.duration_s, _felt_for_s(at_start.felt_v_m_s)),
        rising_felt_s=0.0 if p.eyes_open or at_stop.felt_v_m_s <= 0 else _felt_for_s(at_stop.felt_v_m_s),
        lowest_felt_m=_lowest_felt_m(p),
    )
