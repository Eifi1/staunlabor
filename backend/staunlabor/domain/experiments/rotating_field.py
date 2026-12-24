"""The field that turns (the page ``rotor``): coils that stand still make a field
that goes round, and the field takes a wheel along that nothing touches.

**The field** (:func:`field`). Every coil's field points along the coil's own axis
and swings to and fro with its current. Three coils 120° apart, their currents a
third of a cycle apart, add up to a field of the constant strength 3/2 of one
coil's, which goes round once a cycle (Wikipedia, "Drehfeld", §"Drehfeld als Summe
von drei Wechselfeldern"). Two coils at right angles with currents a quarter of a
cycle apart, Ferraris' arrangement, give one coil's strength. A single coil's field
only swings, which is the same as two fields of half its strength turning against
each other (:func:`halves`). Two wires swapped, and the field goes the other way.
With one pair of poles it turns ``60·f`` times a minute (:func:`synchronous_rpm`).

**The torque** (:func:`torque`). In the wheel's short-circuited bars the field drives
a current only while it goes past them, so the wheel has to lag: by the slip
``s = (n₀ − n)/n₀``. Kloss' formula gives the torque,

    ``M = M_k·2/(s/s_k + s_k/s)``,

with the breakdown torque ``M_k`` at the breakdown slip ``s_k``; it neglects the
resistance of the stator's winding. The torque goes with the square of the field, so
an arrangement whose field is weaker than three coils' has ``(B/1.5)²`` of it. Of a
single coil both halves pull, each at its own slip, ``s`` and ``2 − s``: they cancel
while the wheel stands.

**The run** (:func:`advance`): ``J·ω' = M − M_L``, the load a brake of constant
torque that works against the motion and holds a standing wheel as long as the motor
does not overcome it. Classical Runge–Kutta, 0.5 ms a step at most.

**The numbers.** ``M_k`` = 131.8 Nm and ``s_k`` = 12.4 % are the motor of an exercise
of the University of Rostock (10 kW at 1450 turns a minute, two pairs of poles;
``M_k`` is twice its rated 65.9 Nm). Here it has one pair, so that field and drawing go
round together; the formula knows only the slip. The wheel's moment of inertia, 0.05 kg·m²,
is our choice.

**What it leaves out**: iron that saturates, the harmonics of a real winding and
their dips in the curve, the skin effect that lets real cage motors pull harder from
rest than the formula, the stator's losses, the currents' own transients as the motor is
switched on, the shaking of a single coil's torque at twice the mains' frequency, and
that in a real single-phase motor the running wheel's own currents weaken the half that
turns backwards.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

#: The currents' frequency, Hz.
F0 = 50.0
#: J: the wheel and what hangs on it, kg·m².
INERTIA = 0.05
#: The strength of three coils' field, in one coil's.
THREE = 1.5
#: The bounds of a setup.
MOST_LOAD_NM = 150.0
LEAST_BREAKDOWN_NM = 60.0
MOST_BREAKDOWN_NM = 200.0
LEAST_SLIP = 0.04
MOST_SLIP = 0.6
#: The longest step of a run, s, and the longest run.
STEP_S = 5e-4
MOST_RUN_S = 20.0
#: How often a speed is halved in on.
HALVINGS = 60
#: The run-up counts as over at this share of the speed the wheel settles at.
ARRIVED = 0.95
RPM = 60 / (2 * math.pi)


@dataclass(frozen=True)
class Setup:
    #: How many coils carry a current: 1, 2 (at right angles) or 3 (120° apart).
    phases: int = 3
    #: Whether two wires are swapped.
    swapped: bool = False
    #: M_L: the load, a brake of constant torque, Nm.
    load_nm: float = 10.0
    #: M_k: the breakdown torque with three coils, Nm.
    breakdown_nm: float = 131.8
    #: s_k: the slip it is reached at.
    breakdown_slip: float = 0.124

    def __post_init__(self) -> None:
        if isinstance(self.phases, bool) or self.phases not in (1, 2, 3):
            raise ValueError("one, two or three coils carry a current")
        if not 0 <= self.load_nm <= MOST_LOAD_NM:
            raise ValueError(f"the load is naught to {MOST_LOAD_NM:g} Nm")
        if not LEAST_BREAKDOWN_NM <= self.breakdown_nm <= MOST_BREAKDOWN_NM:
            raise ValueError(f"the breakdown torque is {LEAST_BREAKDOWN_NM:g} to {MOST_BREAKDOWN_NM:g} Nm")
        if not LEAST_SLIP <= self.breakdown_slip <= MOST_SLIP:
            raise ValueError(f"the breakdown slip is {LEAST_SLIP:g} to {MOST_SLIP:g}")


@dataclass(frozen=True)
class Coil:
    #: Where the coil's axis points, as a share of a turn.
    axis: float
    #: By how much of a cycle its current lags the first coil's.
    lag: float


def coils(s: Setup) -> tuple[Coil, ...]:
    """The coils that carry a current. Swapped, the second and the third change their
    currents; of two coils the second's is turned round."""
    way = -1.0 if s.swapped else 1.0
    if s.phases == 3:
        return Coil(0.0, 0.0), Coil(1 / 3, way / 3), Coil(2 / 3, 2 * way / 3)
    if s.phases == 2:
        return Coil(0.0, 0.0), Coil(1 / 4, way / 4)
    return (Coil(0.0, 0.0),)


def currents(s: Setup, cycles: float) -> tuple[float, ...]:
    """The coils' currents ``cycles`` after the first one's peak, in shares of the peak."""
    if not math.isfinite(cycles):
        raise ValueError("the time in cycles is a number")
    return tuple(math.cos(2 * math.pi * (cycles - c.lag)) for c in coils(s))


@dataclass(frozen=True)
class Field:
    #: Along the first coil's axis and a quarter of a turn on, in one coil's peak field.
    x: float
    y: float


def field(s: Setup, cycles: float) -> Field:
    """The sum of the coils' fields, each along its own axis."""
    pairs = tuple(zip(coils(s), currents(s, cycles), strict=True))
    return Field(
        sum(i * math.cos(2 * math.pi * c.axis) for c, i in pairs),
        sum(i * math.sin(2 * math.pi * c.axis) for c, i in pairs),
    )


def halves(s: Setup) -> tuple[float, float]:
    """The two evenly turning fields the sum is made of, the one that goes the arrangement's
    way and the one against it, in one coil's peak field."""
    if s.phases == 3:
        return THREE, 0.0
    return (1.0, 0.0) if s.phases == 2 else (0.5, 0.5)


def synchronous_rpm(frequency_hz: float, pole_pairs: int) -> float:
    """``60·f/p``: how often a minute the field goes round."""
    if not (math.isfinite(frequency_hz) and 0 < frequency_hz <= 1000):
        raise ValueError("the frequency is above naught and at most 1000 Hz")
    if isinstance(pole_pairs, bool) or not isinstance(pole_pairs, int) or not 1 <= pole_pairs <= 50:
        raise ValueError("a winding has 1 to 50 pairs of poles")
    return 60 * frequency_hz / pole_pairs


#: The field's turns a minute here, with one pair of poles.
SYNC_RPM = synchronous_rpm(F0, 1)


def kloss(slip: float, breakdown_slip: float) -> float:
    """``2/(s/s_k + s_k/s)``: the torque in shares of the breakdown torque; written
    ``2·s·s_k/(s² + s_k²)``, which holds at no slip too."""
    return 2 * slip * breakdown_slip / (slip * slip + breakdown_slip * breakdown_slip)


def _pull(s: Setup, share: float) -> float:
    """The torque in the field's direction at ``share`` of the field's speed, Nm."""
    ahead, against = halves(s)
    k = s.breakdown_slip
    return s.breakdown_nm * ((ahead / THREE) ** 2 * kloss(1 - share, k) - (against / THREE) ** 2 * kloss(1 + share, k))


def torque(s: Setup, rpm: float) -> float:
    """The motor's torque at ``rpm`` turns a minute, Nm; both positive from coil 1
    towards coil 2."""
    if not math.isfinite(rpm):
        raise ValueError("the speed is a number")
    way = -1.0 if s.swapped else 1.0
    return way * _pull(s, way * rpm / SYNC_RPM)


@dataclass(frozen=True)
class State:
    #: The time in the currents' cycles.
    cycles: float
    #: The wheel's turns since the start, and its turns a minute, signed as in :func:`torque`.
    turns: float
    rpm: float


REST = State(0.0, 0.0, 0.0)


def _step(s: Setup, y: State, h: float) -> State:
    drive = torque(s, y.rpm)
    # The brake works against the motion; a standing wheel starts only past it.
    if y.rpm == 0 and abs(drive) <= s.load_nm:
        return State(y.cycles + F0 * h, y.turns, 0.0)
    way = math.copysign(1.0, y.rpm if y.rpm != 0 else drive)

    def rhs(_t: float, now: tuple[float, ...]) -> tuple[float, ...]:
        return now[1] / 60, RPM * (torque(s, now[1]) - way * s.load_nm) / INERTIA

    turns, rpm = rk4(rhs, 0.0, (y.turns, y.rpm), h)
    # Braked to a stop within the step: it stands, and the next step decides.
    return State(y.cycles + F0 * h, turns, 0.0 if way * rpm < 0 else rpm)


def advance(s: Setup, y: State, seconds: float) -> State:
    """The state ``seconds`` later."""
    if not 0 <= seconds <= MOST_RUN_S:
        raise ValueError(f"a run is up to {MOST_RUN_S:g} s long")
    steps = math.ceil(seconds / STEP_S - 1e-9)
    for _ in range(steps):
        y = _step(s, y, seconds / steps)
    return y


def _strongest(s: Setup) -> float:
    """The share of the field's speed at which the motor pulls hardest: at ``s_k`` where one
    field turns; with two halves a little faster, where the curve's slope is halved in on."""
    if halves(s)[1] == 0:
        return 1 - s.breakdown_slip
    low, high, eps = 0.0, 1.0, 1e-6
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _pull(s, mid + eps) > _pull(s, mid - eps):
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _settles(s: Setup, strongest: float) -> float | None:
    """The share of the field's speed at which motor and load balance, on the steep side
    of the curve; None where the load is more than the motor can pull."""
    if s.load_nm > _pull(s, strongest):
        return None
    low, high = strongest, 1.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _pull(s, mid) > s.load_nm:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _run_up(s: Setup, goal_rpm: float) -> float | None:
    """How long from rest to :data:`ARRIVED` of ``goal_rpm``, s; None if it takes longer than
    the longest run."""
    y = REST
    for i in range(1, round(MOST_RUN_S / STEP_S) + 1):
        y = _step(s, y, STEP_S)
        if abs(y.rpm) >= ARRIVED * goal_rpm:
            return i * STEP_S
    return None


@dataclass(frozen=True)
class RotorFigures:
    #: The torque on the standing wheel and the most the motor can pull, Nm.
    start_nm: float
    most_nm: float
    #: The load above which a standing wheel stays, and the running one is pulled to a stop.
    starts: bool
    carries: bool
    #: Where the running wheel settles: turns a minute, slip, power to the load, W; None
    #: where it cannot carry the load.
    run_rpm: float | None
    slip: float | None
    power_w: float | None
    #: From rest to 95 % of that speed, s; None where it does not start.
    run_up_s: float | None


def figures(s: Setup) -> RotorFigures:
    """The page's numbers, whichever way the wheel turns."""
    start = _pull(s, 0.0)
    strongest = _strongest(s)
    settles = _settles(s, strongest)
    starts = start > s.load_nm
    rpm = None if settles is None else settles * SYNC_RPM
    return RotorFigures(
        start_nm=start,
        most_nm=_pull(s, strongest),
        starts=starts,
        carries=settles is not None,
        run_rpm=rpm,
        slip=None if settles is None else 1 - settles,
        power_w=None if rpm is None else s.load_nm * rpm / RPM,
        run_up_s=_run_up(s, rpm) if starts and rpm is not None else None,
    )
