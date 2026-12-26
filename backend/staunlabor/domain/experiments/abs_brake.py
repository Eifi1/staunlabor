"""Braking without a skid (the page ``stutterbrake``): two cars brake as hard as they can for the same obstacle and steer round
it, one with wheels that lock, one with an antilock system that lets the brake go and grips again some ten times a second.

**The wheel** (:func:`_rates`). A quarter of a car on one wheel, the "quarter car": ``m·v̇ = −F`` and ``J·ω̇ = r·F − M`` (M.-G.
Patrascan, U.P.B. Sci. Bull. D 77/4, 2015, eq. 1). The road drives the wheel round, the brake holds against it. Up to the
grip's peak more slip brings more grip and the wheel finds a balance; past the peak it brings less, and the wheel runs away
into a standstill within a tenth or two of a second. That is why something has to let go.

**The grip** (:func:`grip`) over the slip is Pacejka's Magic Formula with the constants of the page ``brakes`` for dry and wet
asphalt (:mod:`braking_distance`, x-engineer.org). Braking and steering share it (:func:`shares`): with the rim's speed ``u`` as
a share of the car's and the steer angle ``α`` the slips are ``s_L = 1 − u·cos α`` along the way and ``s_S = u·sin α`` across it,
the grip is taken at ``s = √(s_L² + s_S²)`` and points against the slip (Kiencke and Nielsen's model, as J. Svendenius tells it,
Lund 2003, p. 22). A wheel that stands has ``u = 0``, so ``s_S = 0``: nothing across, however far the wheels are turned.

**Gravel** is no measured curve. Its shape, without a peak before the standstill, stands for the wedge that a locked wheel
piles up; its stiffness is chosen so that the antilock's way comes out 27 % longer, the average of a study by the NHTSA as
English Wikipedia reports it ("Anti-lock braking system"). The study itself could not be read (the server refuses).

**The antilock** (:func:`brake`) knows two thresholds: above :data:`SLIP_HIGH` it lets the brake go, below :data:`SLIP_LOW` it grips
again; under :data:`OFF_KMH` it switches off. The thresholds and how fast the brake builds up and falls are our own choice, made
so that it works about ten times a second (German Wikipedia, "Antiblockiersystem"). Both lie
above the wet road's best slip of 9 %, so the way gained there is small; the same article has a real one shorten the way on wet
roads and at times lengthen it on dry road or loose ground. The other car's brake builds up as fast
and goes on to :data:`TORQUE_MOST`.

**The driver** steers as soon as he brakes: he holds the angle between wheel and travel, until the car is halfway over or turned
by :data:`TURN_DEG`, then takes it back, so that it ends up to :data:`LANE_M` to the side and straight again.

**What it leaves out.** The load's shift to the front wheels, four wheels that differ, the car's turning about its own axis (it
points where it travels), springs, the grip's change with speed, water and heat, a real antilock's holding phase and its sense
for the wheel's deceleration, the driver's reaction. The collision is not modelled: the speed at the obstacle is all it gives.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments import braking_distance

G0 = 9.80665
KMH = 3.6
#: Pacejka's B, C, D, E: asphalt as on the page ``brakes``; gravel chosen (see above).
ROADS: dict[str, tuple[float, float, float, float]] = {
    "dry": braking_distance.ROADS["dry"],
    "wet": braking_distance.ROADS["wet"],
    "gravel": (14.0, 1.0, 0.6, 0.0),
}
#: m, J, r: a quarter of a car, its wheel's moment of inertia and radius; round numbers of a middling car.
QUARTER_KG = 400.0
INERTIA = 1.0
RADIUS_M = 0.3
#: The brake's torque: how fast it builds up and falls, N·m/s, and where a stamped pedal ends, N·m.
UP_RATE = 12000.0
DOWN_RATE = 24000.0
TORQUE_MOST = 3000.0
#: The antilock lets go above the one slip and grips again below the other; under this speed it is off.
SLIP_HIGH = 0.18
SLIP_LOW = 0.10
OFF_KMH = 6.0
#: The driver: how far to the side he wants, and how far he lets the car turn.
LANE_M = 3.0
TURN_DEG = 12.0
#: Two cars' half widths and a hand's breadth or two: this far to the side it passes.
CLEAR_M = 2.0
#: The step, how many of them make a sample of the trace, and the speed that counts as standing.
STEP_S = 0.00025
SAMPLE = 20
STAND_M_S = 0.01
SPEED_LEAST = 20.0
SPEED_MOST = 130.0
STEER_MOST = 10.0
AHEAD_LEAST = 5.0
AHEAD_MOST = 150.0


@dataclass(frozen=True)
class Drive:
    #: The speed as the pedal goes down, km/h; the angle the driver steers, degrees.
    speed_kmh: float = 70.0
    steer_deg: float = 5.0
    #: How far ahead the obstacle stands, m.
    ahead_m: float = 22.0
    road: str = "wet"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.speed_kmh) and SPEED_LEAST <= self.speed_kmh <= SPEED_MOST):
            raise ValueError("the cars do 20 to 130 km/h")
        if not (math.isfinite(self.steer_deg) and 0 <= self.steer_deg <= STEER_MOST):
            raise ValueError("the driver steers by naught to 10 degrees")
        if not (math.isfinite(self.ahead_m) and AHEAD_LEAST <= self.ahead_m <= AHEAD_MOST):
            raise ValueError("the obstacle stands 5 to 150 metres ahead")
        if self.road not in ROADS:
            raise ValueError("the road is dry, wet or gravel")


@dataclass(frozen=True)
class Moment:
    time_s: float
    #: Along the road and to the side, m; the direction of travel, radians.
    along_m: float
    side_m: float
    turn: float
    #: The car's speed, the rim's, km/h, and the brake's torque, N·m.
    car_kmh: float
    rim_kmh: float
    torque_nm: float
    #: The angle the front wheels are turned by, radians.
    steer: float


@dataclass(frozen=True)
class Run:
    trace: tuple[Moment, ...]
    #: Where and when it would stand if nothing were in the way.
    stop_m: float
    stop_s: float
    #: At the obstacle, or where it stands before it: how far to the side; when it gets there (none: it stands before); the speed.
    side_m: float
    reach_s: float | None
    reach_kmh: float
    #: ``stops``, ``passes`` or ``hits``.
    outcome: str
    #: When the wheel first stood still; how often the antilock let go, and how often a second.
    lock_s: float
    releases: int
    per_second: float


def grip(road: str, slip: float) -> float:
    """``µ`` at a slip from 0, rolling freely, to 1, locked."""
    b, c, d, e = ROADS[road]
    x = b * slip
    return d * math.sin(c * math.atan(x - e * (x - math.atan(x))))


def shares(road: str, steer: float, rim: float) -> tuple[float, float]:
    """The grip along the way (braking) and across it (steering), as shares of the load; ``rim`` is the rim's speed over the car's."""
    along = 1 - rim * math.cos(steer)
    across = rim * math.sin(steer)
    slip = min(1.0, math.sqrt(along * along + across * across))
    if slip < 1e-12:
        return 0.0, 0.0
    mu = grip(road, slip)
    return mu * along / slip, mu * across / slip


#: v, the direction of travel, ω, along, across.
_State = tuple[float, float, float, float, float]


def _rates(road: str, steer: float, torque: float, state: _State) -> _State:
    v, turn, omega, _, _ = state
    braking, steering = shares(road, steer, omega * RADIUS_M / v)
    # What of both turns the wheel: the part in its own plane.
    driving = RADIUS_M * QUARTER_KG * G0 * (braking * math.cos(steer) - steering * math.sin(steer))
    spin = (driving - torque) / INERTIA
    if omega <= 0 and spin < 0:
        spin = 0.0  # the brake holds a standing wheel, it does not turn it backwards
    return -G0 * braking, G0 * steering / v, spin, v * math.cos(turn), v * math.sin(turn)


def _moved(state: _State, rates: _State, by: float) -> _State:
    v, turn, omega, x, y = (a + by * b for a, b in zip(state, rates, strict=True))
    return max(STAND_M_S / 10, v), turn, max(0.0, omega), x, y


def _step(road: str, steer: float, torques: tuple[float, float], state: _State) -> _State:
    """One step of classical Runge–Kutta, the torque running evenly from the one to the other."""
    first, last = torques
    middle = (first + last) / 2
    k1 = _rates(road, steer, first, state)
    k2 = _rates(road, steer, middle, _moved(state, k1, STEP_S / 2))
    k3 = _rates(road, steer, middle, _moved(state, k2, STEP_S / 2))
    k4 = _rates(road, steer, last, _moved(state, k3, STEP_S))
    v, turn, omega, x, y = (a + 2 * b + 2 * c + d for a, b, c, d in zip(k1, k2, k3, k4, strict=True))
    return _moved(state, (v, turn, omega, x, y), STEP_S / 6)


@dataclass
class _Driver:
    """Steers out, holds, steers back, straight on."""

    steer: float
    phase: int = 0
    gained: float = 0.0

    def angle(self, turn: float, side: float) -> float:
        if self.phase == 0 and (side >= LANE_M / 2 or turn >= math.radians(TURN_DEG)):
            self.phase, self.gained = 1, side
        if self.phase == 1 and side >= LANE_M - self.gained:
            self.phase = 2
        if self.phase == 2 and turn <= 0:
            self.phase = 3
        return (self.steer, 0.0, -self.steer, 0.0)[self.phase]


@dataclass
class _Antilock:
    """The valve: open for more brake, or letting it go."""

    works: bool
    opening: bool = True
    releases: int = 0
    first_s: float = 0.0
    last_s: float = 0.0

    def rate(self, time: float, v: float, omega: float) -> float:
        slip = 1 - omega * RADIUS_M / v
        if not self.works or v * KMH <= OFF_KMH:
            return UP_RATE
        if self.opening and slip > SLIP_HIGH:
            self.opening = False
            self.first_s = self.first_s if self.releases else time
            self.releases, self.last_s = self.releases + 1, time
        elif not self.opening and slip < SLIP_LOW:
            self.opening = True
        return UP_RATE if self.opening else -DOWN_RATE

    def per_second(self) -> float:
        return (self.releases - 1) / (self.last_s - self.first_s) if self.releases > 1 else 0.0


def brake(c: Drive, antilock: bool) -> Run:
    """One car from the pedal's stamp to its stand, step by step."""
    start = c.speed_kmh / KMH
    driver, valve = _Driver(math.radians(c.steer_deg)), _Antilock(antilock)
    # Freely rolling at that angle, straight ahead, the brake just touching.
    state: _State = (start, 0.0, start * math.cos(driver.steer) / RADIUS_M, 0.0, 0.0)
    torque, steps, lock_s = 0.0, 0, 0.0
    reached: tuple[float, float, float] | None = None
    trace: list[Moment] = []
    while state[0] > STAND_M_S:
        v, turn, omega, x, y = state
        time = steps * STEP_S
        steer = driver.angle(turn, y)
        if steps % SAMPLE == 0:
            trace.append(Moment(time, x, y, turn, v * KMH, omega * RADIUS_M * KMH, torque, steer))
        after = min(TORQUE_MOST, max(0.0, torque + valve.rate(time, v, omega) * STEP_S))
        state = _step(c.road, steer, (torque, after), state)
        torque, steps = after, steps + 1
        if lock_s == 0 and state[2] <= 0:
            lock_s = steps * STEP_S
        if reached is None and state[3] >= c.ahead_m:
            reached = (steps * STEP_S, state[4], state[0] * KMH)
    _, turn, _, x, y = state
    trace.append(Moment(steps * STEP_S, x, y, turn, 0.0, 0.0, torque, 0.0))
    side = reached[1] if reached else y
    return Run(
        trace=tuple(trace),
        stop_m=x,
        stop_s=steps * STEP_S,
        side_m=side,
        reach_s=reached[0] if reached else None,
        reach_kmh=reached[2] if reached else 0.0,
        outcome="stops" if reached is None else "passes" if side >= CLEAR_M else "hits",
        lock_s=lock_s,
        releases=valve.releases,
        per_second=valve.per_second(),
    )


@dataclass(frozen=True)
class BrakeFigures:
    locked: Run
    antilock: Run
    #: How much longer the antilock's way is than the locked wheels', %; negative: shorter.
    longer_pc: float
    #: The most the road can hold against the brake, N·m: any more and the wheel locks.
    hold_nm: float
    #: The grip across the way halfway between the thresholds, and with the wheel locked.
    side_grip: float
    brake_grip: float
    side_locked: float
    brake_locked: float


def figures(c: Drive) -> BrakeFigures:
    """The page's numbers."""
    locked, antilock = brake(c, False), brake(c, True)
    steer = math.radians(c.steer_deg)
    brake_grip, side_grip = shares(c.road, steer, 1 - (SLIP_LOW + SLIP_HIGH) / 2)
    brake_locked, side_locked = shares(c.road, steer, 0.0)
    # The peak D is reached only on asphalt; on gravel the grip is highest with the wheel locked.
    most = ROADS[c.road][2] if ROADS[c.road][1] > 1 else grip(c.road, 1.0)
    return BrakeFigures(
        locked=locked,
        antilock=antilock,
        longer_pc=100 * (antilock.stop_m / locked.stop_m - 1),
        hold_nm=RADIUS_M * QUARTER_KG * G0 * most,
        side_grip=side_grip,
        brake_grip=brake_grip,
        side_locked=side_locked,
        brake_locked=brake_locked,
    )
