"""A motor that counts (the page ``steppermotor``): a stepping motor drags a printer's head along a belt, step by
step, and nobody measures where the head is: the machine only counts the steps it has asked for.

The motor is the usual one with two windings and 200 full steps a turn (Wikipedia, "Stepper motor": "example 1.8
degrees per full step or 200 full steps per revolution"). Its numbers are the data sheet's of a common one, the
17HS4401S: 43 N·cm holding torque, 54 g·cm² in the rotor, 1.7 A a winding. A pulley of 20 teeth and a belt of 2 mm
pitch make 40 mm of a turn, 0.2 mm of a full step.

**The pull** (:func:`push_n`). The windings pull the rotor to a resting place, and the pull goes with the sine of how
far it is off, one period in four steps (D. W. Jones, *Control of Stepping Motors*, "Stepping Motor Physics": ``T =
−h·sin((π/2)/S·θ)``). With both windings at their full current it is the holding torque ``h``; with one it is ``h/√2``
(the same, ``h₂ = √2·h₁``). All is reckoned at the head: angles in full steps ``q``, torques as the belt's force.

**The drives** (:func:`field`). Full steps: always both windings, the resting place jumps a step. Half steps: both and
one in turn, half a step at a time. Sixteenths: the currents follow a cosine and a sine, no winding above its rated
current, so the pull is one winding's.

**The head** (:func:`advance`). ``m_eff·s″ = F(n − q) − b·s′ − F_pull``: the head's mass and the rotor's, brought to
the belt; a braking proportional to the speed; a steady pull backwards, as a weight on a string gives it. Runge–Kutta
at 50 µs, the resting place held within a tick. The rail has a stop at either end, where the head stays without
bouncing.

**The order** (:func:`order`). So many steps on or back, at a rate from the first step on, or speeding up and slowing
down by 10 000 steps/s² (2 m/s²) with the ramp.

**Chosen, not sourced:** the braking 0.002 N·m·s (a twentieth of the critical one with 300 g), the head's 300 g, the
ramp, the rail. **Left out:** the windings' inductance and the voltage the turning rotor makes, which take the torque
away at high rates (at 24 V a current needs some 0.2 ms to rise, :func:`figures`' ``rise_ms``; a step at the highest
rate here lasts 0.67 ms), friction that holds a standing head, the detent torque without a current, the belt's stretch,
iron that saturates.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Full steps a turn; the torque's period is four of them.
STEPS = 200
PERIOD = 4
#: The holding torque with both windings on, N·m, and the rotor's moment of inertia, kg·m² (17HS4401S).
HOLD_NM = 0.43
ROTOR_KGM2 = 5.4e-6
#: The winding's inductance, H, its rated current, A (the same sheet), and the supply's voltage, chosen.
INDUCTANCE_H = 2.8e-3
CURRENT_A = 1.7
SUPPLY_V = 24.0
#: The pulley's teeth and the belt's pitch, mm: what the head goes in a turn and in a full step.
TEETH = 20
PITCH_MM = 2.0
TURN_MM = TEETH * PITCH_MM
STEP_MM = TURN_MM / STEPS
#: The pulley's radius, m: the torque over it is the belt's force.
RADIUS_M = TURN_MM / 1000 / (2 * math.pi)
#: The braking, N·m·s (chosen), and the ramp, steps/s² (chosen).
BRAKE_NMS = 0.002
RAMP = 10_000.0
#: A tick of the run, s.
TICK_S = 5e-5
#: The parts of a full step each drive goes at a time.
PARTS = {"full": 1, "half": 2, "micro": 16}
#: The orders' and the rail's ends, full steps.
MOST_COUNT = 600
RAIL_LOW = -200.0
RAIL_HIGH = 800.0
#: The settings' ends.
LEAST_RATE = 50.0
MOST_RATE = 1500.0
LEAST_MASS_KG = 0.1
MOST_MASS_KG = 1.0
MOST_PULL_N = 60.0
#: At rest: this near the resting place, steps, and this slow, steps/s.
NEAR = 1e-5
SLOW = 1e-2
#: The longest run waited for, ticks (20 s).
MOST_TICKS = 400_000


@dataclass(frozen=True)
class Setup:
    #: "full", "half" or "micro" (sixteenths).
    drive: str = "full"
    #: Full steps a second, whatever the drive.
    rate: float = 500.0
    #: Whether it speeds up and slows down.
    ramp: bool = False
    mass_kg: float = 0.3
    #: The steady pull backwards at the head, N.
    pull_n: float = 0.0

    def __post_init__(self) -> None:
        if self.drive not in PARTS:
            raise ValueError("the drive is full, half or micro")
        if not (math.isfinite(self.rate) and LEAST_RATE <= self.rate <= MOST_RATE):
            raise ValueError(f"the rate is {LEAST_RATE:g} to {MOST_RATE:g} steps a second")
        if not (math.isfinite(self.mass_kg) and LEAST_MASS_KG <= self.mass_kg <= MOST_MASS_KG):
            raise ValueError(f"the head weighs {LEAST_MASS_KG:g} to {MOST_MASS_KG:g} kg")
        if not (math.isfinite(self.pull_n) and 0 <= self.pull_n <= MOST_PULL_N):
            raise ValueError(f"the pull is naught to {MOST_PULL_N:g} N")


@dataclass(frozen=True)
class State:
    #: Where the head is, full steps from the start, and its speed, steps/s.
    q: float = 0.0
    v: float = 0.0
    #: The steps asked for in all: what the machine counts to.
    count: int = 0
    #: How far the order is carried out, steps, and how fast it goes now, steps/s.
    done: float = 0.0
    speed: float = 0.0


def field(setup: Setup, state: State) -> float:
    """``n``: the resting place the windings pull to, full steps. The next part of a step is on at once."""
    parts = PARTS[setup.drive]
    if state.done < state.count:
        return min(float(state.count), (math.floor(state.done * parts + 1e-9) + 1) / parts)
    if state.done > state.count:
        return max(float(state.count), (math.ceil(state.done * parts - 1e-9) - 1) / parts)
    return float(state.count)


def strength(setup: Setup, n: float) -> float:
    """The share of the holding torque the windings have at ``n``: 1 with both on, ``1/√2`` with one or with
    sixteenths, whose currents are a cosine and a sine of the rated one."""
    if setup.drive == "micro" or (setup.drive == "half" and n % 1 != 0):
        return math.sqrt(0.5)
    return 1.0


def currents(setup: Setup, n: float) -> tuple[float, float]:
    """The two windings' currents at the resting place ``n``, in shares of the rated one."""
    phase = math.pi / 2 * n + math.pi / 4
    size = math.sqrt(2) * strength(setup, n)
    return size * math.cos(phase), size * math.sin(phase)


def push_n(setup: Setup, n: float, q: float) -> float:
    """``F = F₀·sin(π/2·(n − q))``: the windings' force on the head, N."""
    return HOLD_NM / RADIUS_M * strength(setup, n) * math.sin(math.pi / 2 * (n - q))


def moving_kg(setup: Setup) -> float:
    """The head and the rotor, brought to the belt: ``m + J/r²``."""
    return setup.mass_kg + ROTOR_KGM2 / (RADIUS_M * RADIUS_M)


def _command(setup: Setup, state: State) -> tuple[float, float]:
    """``(done, speed)`` a tick on: at the rate, or on the ramp up to it and down before the end."""
    left = abs(state.count - state.done)
    speed = setup.rate
    if setup.ramp:
        speed = min(speed, state.speed + RAMP * TICK_S, math.sqrt(2 * RAMP * left))
    if speed * TICK_S >= left - 1e-9:
        return float(state.count), 0.0
    return state.done + math.copysign(speed * TICK_S, state.count - state.done), speed


def _tick(setup: Setup, state: State) -> State:
    n = field(setup, state)
    done, speed = (state.done, 0.0) if state.done == state.count else _command(setup, state)
    peak = HOLD_NM / RADIUS_M * strength(setup, n)
    kg_step = moving_kg(setup) * STEP_MM / 1000
    brake = BRAKE_NMS / (RADIUS_M * RADIUS_M) * STEP_MM / 1000

    def rate(q: float, v: float) -> float:
        return (peak * math.sin(math.pi / 2 * (n - q)) - brake * v - setup.pull_n) / kg_step

    h, q, v = TICK_S, state.q, state.v
    a1 = rate(q, v)
    v2 = v + h / 2 * a1
    a2 = rate(q + h / 2 * v, v2)
    v3 = v + h / 2 * a2
    a3 = rate(q + h / 2 * v2, v3)
    v4 = v + h * a3
    a4 = rate(q + h * v3, v4)
    q += h / 6 * (v + 2 * v2 + 2 * v3 + v4)
    v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    if q <= RAIL_LOW or q >= RAIL_HIGH:
        q, v = min(max(q, RAIL_LOW), RAIL_HIGH), 0.0
    return State(q, v, state.count, done, speed)


def advance(setup: Setup, state: State, ticks: int) -> State:
    """The state so many ticks on."""
    if isinstance(ticks, bool) or not isinstance(ticks, int) or not 0 <= ticks <= MOST_TICKS:
        raise ValueError(f"a run is naught to {MOST_TICKS} ticks")
    for _ in range(ticks):
        state = _tick(setup, state)
    return state


def order(state: State, steps: int) -> State:
    """So many full steps more, or back, within what the rail is counted to."""
    if isinstance(steps, bool) or not isinstance(steps, int):
        raise ValueError("an order is a whole number of steps")
    return replace(state, count=min(MOST_COUNT, max(0, state.count + steps)))


def lag(setup: Setup) -> float | None:
    """``(2/π)·asin(F/F₀)``: how far the pull draws a standing head off its resting place, steps; ``None`` where
    it is stronger than the windings."""
    share = setup.pull_n / (HOLD_NM / RADIUS_M * strength(setup, 0.0))
    return 2 / math.pi * math.asin(share) if share < 1 else None


def missing(setup: Setup, state: State) -> int:
    """The steps the head is behind the count, the pull's own lag not counted; negative where it is ahead."""
    return math.floor(state.count - (lag(setup) or 0.0) - state.q + 0.5)


def settled(setup: Setup, state: State) -> bool:
    """Whether nothing moves any more: the order done and the head in a resting place, or held at the rail's end."""
    if state.done != state.count or abs(state.v) > SLOW:
        return False
    force = push_n(setup, float(state.count), state.q) - setup.pull_n
    if (state.q == RAIL_LOW and force <= 0) or (state.q == RAIL_HIGH and force >= 0):
        return True
    behind = lag(setup)
    if behind is None:
        return False
    off = (state.count - behind - state.q) / PERIOD
    return abs(off - math.floor(off + 0.5)) * PERIOD < NEAR


def finish(setup: Setup, state: State) -> State:
    """The order carried out and the head come to rest."""
    for _ in range(MOST_TICKS):
        if settled(setup, state):
            break
        state = _tick(setup, state)
    return state


@dataclass(frozen=True)
class StepperFigures:
    #: What the head goes in one part of a step as the drive makes it, mm.
    part_mm: float
    #: The pull that tears a standing head away, and the one it still climbs against step by step, N.
    hold_n: float
    slow_n: float
    #: How far the pull draws the standing head back, mm.
    lag_mm: float | None
    #: The standing head's own beat, swings a second: at so many full steps a second each comes in time with it.
    beat_hz: float
    #: The head's speed at the rate, mm/s.
    speed_mm_s: float
    #: What a current needs to rise in a winding at the supply's voltage, ms.
    rise_ms: float


def figures(setup: Setup) -> StepperFigures:
    hold = HOLD_NM / RADIUS_M * strength(setup, 0.0)
    one = HOLD_NM / RADIUS_M * math.sqrt(0.5)
    behind = lag(setup)
    stiff = hold * math.pi / 2 / (STEP_MM / 1000)
    return StepperFigures(
        part_mm=STEP_MM / PARTS[setup.drive],
        hold_n=hold,
        # Between two resting places the pull is at its least where their curves cross; for whole and half steps
        # that is one winding's peak.
        slow_n=one * math.cos(math.pi / 4 / PARTS["micro"]) if setup.drive == "micro" else one,
        lag_mm=None if behind is None else behind * STEP_MM,
        beat_hz=math.sqrt(stiff / moving_kg(setup)) / (2 * math.pi),
        speed_mm_s=setup.rate * STEP_MM,
        rise_ms=1000 * INDUCTANCE_H * CURRENT_A / SUPPLY_V,
    )


def trace(setup: Setup, steps: int, seconds: float, points: int) -> list[tuple[float, float, float]]:
    """``(t, counted, head)`` of an order from rest: seconds, and full steps, at ``points`` moments after the start."""
    if not (math.isfinite(seconds) and 0 < seconds <= MOST_TICKS * TICK_S and 1 <= points <= 1000):
        raise ValueError("a trace is up to 20 s in 1 to 1000 points")
    state = order(State(), steps)
    each = max(1, math.floor(seconds / TICK_S / points + 0.5))
    out = [(0.0, 0.0, 0.0)]
    for i in range(1, points + 1):
        state = advance(setup, state, each)
        out.append((i * each * TICK_S, state.done, state.q))
    return out
