"""How fast the molecules of a gas are, and why they are not all equally fast (the page ``gasspeeds``).

**The gas in the picture** (:func:`fresh`, :func:`advance`). Two hundred smooth balls in a flat box that hit one another and
the walls and lose nothing: the hard spheres of the kinetic theory. The box is less than two balls deep, so that no ball
passes behind another unseen, yet the balls move in all three directions, and their speeds spread as in a room
(Wikipedia, "Maxwell–Boltzmann distribution", which shows the same with discs in a plane). They begin far from any balance:
all equally fast (``equal``), or one in ten with all the energy and the others at rest (``few``). A step is
:data:`STEP`; balls that overlap after it and still approach swap the parts of their velocities along the line between
their centres. That keeps energy and momentum of the pair exactly; the place of the hit is off by a step at most.
The reckoning uses only sums, products and square roots, so the browser's run is the same to the last digits.

**Units.** A length is the box's height, a speed the root of the mean square speed, which the collisions cannot change. So
one run serves every gas and temperature: they only set how many metres a second the unit is, and how fast the film runs.

**The spread** (:func:`density`, :func:`share_above`) is Maxwell's of 1860, as Wikipedia writes it, and the **figures**
(:func:`figures`) follow from it: the most probable and the mean speed, ``√(2kT/m)`` and ``√(8kT/πm)``, and the mean free
path ``kT/(√2·π·d²·p)`` at normal pressure with the kinetic diameters of Wikipedia's "Kinetic diameter". Masses are twice
or once CIAAW's abridged atomic weights of 2024.

**What it leaves out.** That molecules attract one another, turn and vibrate. The balls are drawn far too large for their
distance. Air is a mixture; nitrogen stands for it. The time the picture's gas needs to settle, counted in collisions, is
that of this small box of balls.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: k, J/K, and Avogadro's number, both exact since 2019.
BOLTZMANN = 1.380649e-23
AVOGADRO = 6.02214076e23
#: Normal pressure, Pa.
PRESSURE = 101_325.0
ZERO_C = 273.15
#: Each gas: grams a mole and kinetic diameter, pm.
GASES = {
    "hydrogen": (2.016, 289.0),
    "helium": (4.0026, 260.0),
    "nitrogen": (28.014, 364.0),
    "oxygen": (31.998, 346.0),
    "carbon_dioxide": (44.009, 330.0),
    "xenon": (131.29, 396.0),
}
STARTS = ("equal", "few")
#: What the page may set: the temperature, °C, and from how many times the mean speed a molecule counts as fast.
TEMPERATURE_C = (-50.0, 200.0)
LIMIT = (1.0, 3.5)
MOST_SEED = 9999

#: The balls, in rows of so many; the box's half width; a ball's radius; how far the centres may lie in depth.
COUNT = 200
ROW = 20
HALF_WIDTH = 1.2
RADIUS = 0.02
DEPTH = 0.03
STEP = 0.005
#: At the start ``few``, one ball in so many has all the energy.
FEW = 10
#: The spread as it is drawn: bins of this width, in units of the root mean square, so that neither start lies on an edge;
#: looked at every so many steps; and
#: how many looks its running mean remembers.
BIN = 0.18
BINS = 20
LOOK = 10
MEMORY = 8
#: So many collisions a ball after the start the gas counts as settled.
SETTLED = 20

_MASK = 0xFFFFFFFF
_DRAW = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    gas: str = "nitrogen"
    temperature_c: float = 20.0
    #: From how many times the mean speed on a molecule counts as fast.
    limit: float = 2.0
    start: str = "equal"
    #: Which places and directions are drawn.
    seed: int = 1

    def __post_init__(self) -> None:
        if self.gas not in GASES:
            raise ValueError(f"the gas is one of {', '.join(GASES)}")
        if not TEMPERATURE_C[0] <= self.temperature_c <= TEMPERATURE_C[1]:
            raise ValueError(f"the gas is at {TEMPERATURE_C[0]:g} to {TEMPERATURE_C[1]:g} °C")
        if not LIMIT[0] <= self.limit <= LIMIT[1]:
            raise ValueError(f"fast begins at {LIMIT[0]:g} to {LIMIT[1]:g} times the mean speed")
        if self.start not in STARTS:
            raise ValueError(f"the balls start as one of {', '.join(STARTS)}")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass(frozen=True)
class Gas:
    #: Each ball: x from −1.2 to 1.2, y from 0 to 1, z, and the three parts of its velocity.
    balls: tuple[tuple[float, ...], ...]
    steps: int
    #: Collisions between two balls since the start.
    hits: int
    #: The running mean of the shares in the bins, and of the mean speed.
    shares: tuple[float, ...]
    mean: float


def _draw(state: int) -> tuple[int, float]:
    """Mulberry32: the next state and a draw in ``[0, 1)``."""
    state = (state + _DRAW) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


def _direction(state: int) -> tuple[int, float, float, float]:
    """Any direction in space, all alike: a point in the unit ball, drawn again until it is in it."""
    while True:
        state, u = _draw(state)
        state, v = _draw(state)
        state, w = _draw(state)
        a, b, c = 2 * u - 1, 2 * v - 1, 2 * w - 1
        r = math.sqrt(a * a + b * b + c * c)
        if 0.01 < r <= 1:
            return state, a / r, b / r, c / r


def _look(balls: list[list[float]]) -> tuple[list[float], float]:
    """This moment's shares in the bins, the last one with all that is faster, and its mean speed."""
    shares, total = [0.0] * BINS, 0.0
    for _, _, _, u, v, w in balls:
        speed = math.sqrt(u * u + v * v + w * w)
        shares[min(BINS - 1, math.floor(speed / BIN))] += 1 / COUNT
        total += speed
    return shares, total / COUNT


def fresh(setup: Setup) -> Gas:
    """The balls in rows, their depth and directions drawn."""
    state = setup.seed
    pitch, rise = 2 * HALF_WIDTH / ROW, ROW / COUNT
    balls: list[list[float]] = []
    for i in range(COUNT):
        state, depth = _draw(state)
        state, a, b, c = _direction(state)
        speed = 1.0
        if setup.start == "few":
            speed = math.sqrt(FEW) if i % FEW == FEW // 2 else 0.0
        x, y = (i % ROW + 0.5) * pitch - HALF_WIDTH, (i // ROW + 0.5) * rise
        balls.append([x, y, DEPTH * depth, speed * a, speed * b, speed * c])
    shares, mean = _look(balls)
    return Gas(tuple(tuple(b) for b in balls), 0, 0, tuple(shares), mean)


def _fly(balls: list[list[float]]) -> None:
    """One step straight on; the walls throw back like a mirror."""
    walls = ((RADIUS - HALF_WIDTH, HALF_WIDTH - RADIUS), (RADIUS, 1 - RADIUS), (0.0, DEPTH))
    for ball in balls:
        for axis, (low, high) in enumerate(walls):
            at = ball[axis] + ball[axis + 3] * STEP
            if at < low:
                at = 2 * low - at
                ball[axis + 3] = -ball[axis + 3]
            elif at > high:
                at = 2 * high - at
                ball[axis + 3] = -ball[axis + 3]
            ball[axis] = at


def _hit(p: list[float], q: list[float]) -> int:
    """Two balls that overlap and approach swap their speeds along the line between them: 1 if they did."""
    dx, dy, dz = q[0] - p[0], q[1] - p[1], q[2] - p[2]
    apart = dx * dx + dy * dy + dz * dz
    if apart >= 4 * RADIUS * RADIUS:
        return 0
    closing = (q[3] - p[3]) * dx + (q[4] - p[4]) * dy + (q[5] - p[5]) * dz
    if closing >= 0:
        return 0
    swap = closing / apart
    for axis, d in ((3, dx), (4, dy), (5, dz)):
        p[axis] += swap * d
        q[axis] -= swap * d
    return 1


def _collide(balls: list[list[float]]) -> int:
    """Every pair that touches, found from left to right: how many collisions."""
    row = sorted(balls, key=lambda b: b[0])
    hits = 0
    for i, p in enumerate(row):
        for j in range(i + 1, COUNT):
            q = row[j]
            if q[0] - p[0] >= 2 * RADIUS:
                break
            hits += _hit(p, q)
    return hits


def advance(gas: Gas, steps: int) -> Gas:
    """The gas ``steps`` steps on."""
    balls = [list(b) for b in gas.balls]
    hits, shares, mean = gas.hits, list(gas.shares), gas.mean
    for k in range(gas.steps + 1, gas.steps + steps + 1):
        _fly(balls)
        hits += _collide(balls)
        if k % LOOK == 0:
            now, speed = _look(balls)
            shares = [old + (new - old) / MEMORY for old, new in zip(shares, now, strict=True)]
            mean += (speed - mean) / MEMORY
    return Gas(tuple(tuple(b) for b in balls), gas.steps + steps, hits, tuple(shares), mean)


def collisions_each(gas: Gas) -> float:
    """How often a ball has hit another since the start, on average: each collision has two."""
    return 2 * gas.hits / COUNT


def settle(gas: Gas) -> Gas:
    """On until every ball has had :data:`SETTLED` collisions on average."""
    while collisions_each(gas) < SETTLED:
        gas = advance(gas, LOOK)
    return gas


def density(speed: float) -> float:
    """Maxwell's spread: the share per unit of speed, the root mean square being the unit."""
    return 4 / math.sqrt(math.pi) * 1.5**1.5 * speed * speed * math.exp(-1.5 * speed * speed)


def share_above(limit: float) -> float:
    """The share of the molecules faster than ``limit`` times the mean speed, summed by Simpson's rule: beyond four most
    probable speeds more nothing is left that counts."""
    low = 2 * limit / math.sqrt(math.pi)
    slices, width = 400, 4.0
    total = 0.0
    for i in range(slices + 1):
        x = low + i * width / slices
        weight = 1 if i in (0, slices) else 4 if i % 2 else 2
        total += weight * x * x * math.exp(-x * x)
    return total * width / slices / 3 * 4 / math.sqrt(math.pi)


@dataclass(frozen=True)
class Figures:
    #: The most probable, the mean and the root mean square speed, m/s.
    probable_ms: float
    mean_ms: float
    rms_ms: float
    #: The share faster than the limit.
    faster: float
    #: At normal pressure: the way between two collisions, nm, and how many a molecule has in a nanosecond.
    path_nm: float
    hits_ns: float


def figures(setup: Setup) -> Figures:
    """What the page says of the gas once it has settled."""
    grams, diameter_pm = GASES[setup.gas]
    warmth = BOLTZMANN * (setup.temperature_c + ZERO_C)
    square = warmth * AVOGADRO / (grams / 1000)
    mean = math.sqrt(8 * square / math.pi)
    diameter = diameter_pm * 1e-12
    path_nm = warmth / (math.sqrt(2) * math.pi * diameter * diameter * PRESSURE) * 1e9
    return Figures(
        probable_ms=math.sqrt(2 * square),
        mean_ms=mean,
        rms_ms=math.sqrt(3 * square),
        faster=share_above(setup.limit),
        path_nm=path_nm,
        hits_ns=mean / path_nm,
    )
