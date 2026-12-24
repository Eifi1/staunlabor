"""Why a cloud becomes a disc (the page ``disc``): clumps that circle a young star every which way bump into one another,
and what is left goes round in one plane, one way.

**The model** is André Brahic's (*The formation of disks by inelastic collisions of gravitating particles*, IAU Symposium
62, 1974, 83; *Numerical study of a gravitating system of colliding particles*, IAU Symposium 69, 1975, 287): clumps of one
size move in the pull of a mass in the middle, ``GM/r²``; their pull on one another is left out. When two touch, the part
of their velocity against each other along the line through their middles is multiplied by ``−k``, the part across it
stays. A clump that comes too near the middle is swallowed. Such a push acts along the line between the two, so it changes
neither their common momentum nor their common angular momentum, the *spin* of the page; of the energy of motion it takes
``(1 − k²)/4 · w²`` for each unit of a clump's mass, ``w`` the speed at which they closed in.

**The cloud** (:func:`cloud`) is this page's: :data:`CLUMPS` clumps fill the shell between half the cloud's radius and all
of it evenly, each on a circle through any plane whatever. A chosen share of them goes round the axis one way, the rest the
other way. They come in fours that share a distance and a tilt, two and two leaning to opposite sides, so the spins
across the axis cancel, and at half and half the whole spin is naught.

**The run** (:func:`later`): leapfrog steps, :data:`STEPS_A_ROUND` to a round at the cloud's rim, which keep each clump's
spin about the middle exactly; then whoever is within :data:`STAR_RADIUS` is swallowed and whoever is beyond
:data:`FAR` counts as flung out (Brahic took out those that were free to leave); then the bumps, the clumps sorted along
one axis so that only near ones are compared. Chance is Mulberry32 from a seed. Nothing but sums, products and roots goes
into the run, so the browser's port gives the same clumps to the last digit.

**Two that stick** (:func:`meeting`): two equal clumps on circles of one size, tilted by ``i`` to either side of a plane,
meet where the circles cross and stay together: up and down cancel, ``cos i`` of the speed is left. At first
that is a stretched orbit, at 45 degrees one that leads in to a third of the distance; once further bumps have rounded it
off at an unchanged spin, a circle of ``cos² i`` of the size is left.

**The solar system** (:func:`solar`): each planet's spin about the sun ``m√(GM·a(1 − e²))`` along its orbit's pole, from
JPL's elements for J2000 and masses; their sum is the common plane's pole. The sun's own spin is Iorio's mean of the
values from its vibrations, 1.92·10⁴¹ kg m²/s.

**What it leaves out**: the clumps' pull on one another, so the star is there from the start, the cloud does not collapse
by its own weight and no planet grows; gas pressure, which holds a real disc apart, and magnetic fields and turbulence,
which carry spin outwards; heat other than as a loss; clumps that break or stick. Real clouds are of gas, and there are far
more than 800 bumping parts in them.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, replace

#: The clumps, and how far apart two middles are when they touch; lengths in radii of the cloud, times such that a clump
#: on a circle at the rim takes ``2π`` for a round.
CLUMPS = 800
TOUCH = 0.06
#: The cloud's inner edge, the swallowing middle and the distance beyond which a clump counts as flung out.
INNER = 0.5
STAR_RADIUS = 0.1
FAR = 3.0
#: A bump counts from this closing speed on, a tenth of the speed at the rim: clumps that lie against each other in the
#: finished disc touch at every step, and those touches are no bumps worth counting.
HARD = 0.1
#: The time steps to a round at the rim, and the rounds a run takes.
STEPS_A_ROUND = 600
ROUNDS = 10
DT = 2 * math.pi / STEPS_A_ROUND

#: The page's start: of a hundred clumps so many go round one way; a bump gives nothing back; the first cloud.
SHARE_PCT = 80
BOUNCE = 0.0
SEED = 1
MOST_SEED = 2**32 - 1

#: Mulberry32's step and its 32 bits.
MULBERRY = 0x6D2B79F5
WORD = 0xFFFFFFFF

#: The sun: GM, m³/s², mass, 10²⁴ kg, and its own spin, kg m²/s; the astronomical unit, m.
SUN_GM = 1.32712e20
SUN_MASS = 1_988_400.0
SUN_SPIN = 1.92e41
AU_M = 1.495978707e11
#: Each planet's mass, 10²⁴ kg; half its orbit's length, au; eccentricity; tilt to the earth's path and the place where
#: it crosses that plane upwards, degrees: JPL's table for J2000.
PLANETS = {
    "mercury": (0.330103, 0.38709927, 0.20563593, 7.00497902, 48.33076593),
    "venus": (4.86731, 0.72333566, 0.00677672, 3.39467605, 76.67984255),
    "earth": (5.97217, 1.00000261, 0.01671123, -0.00001531, 0.0),
    "mars": (0.641691, 1.52371034, 0.09339410, 1.84969142, 49.55953891),
    "jupiter": (1898.125, 5.20288700, 0.04838624, 1.30439695, 100.47390909),
    "saturn": (568.317, 9.53667594, 0.05386179, 2.48599187, 113.66242448),
    "uranus": (86.8099, 19.18916464, 0.04725744, 0.77263783, 74.01692503),
    "neptune": (102.4092, 30.06992276, 0.00859048, 1.77004347, 131.78422574),
}


@dataclass(frozen=True)
class Setup:
    #: Of a hundred clumps, so many go round the axis one way.
    share_pct: int = SHARE_PCT
    #: k: the part of the closing speed a bump gives back.
    bounce: float = BOUNCE
    #: Which cloud.
    seed: int = SEED

    def __post_init__(self) -> None:
        if not (isinstance(self.share_pct, int) and 50 <= self.share_pct <= 100):
            raise ValueError("50 to 100 whole clumps of a hundred go round one way")
        if not (math.isfinite(self.bounce) and 0 <= self.bounce <= 1):
            raise ValueError("a bump gives back naught to all of the closing speed")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= MOST_SEED):
            raise ValueError("a seed is a whole number of 32 bits")


@dataclass
class State:
    """The cloud under way: each clump's place and velocity, and what has happened to the others."""

    clumps: list[list[float]]
    #: The whole spin about the axis at the start, and the energy of motion.
    start_spin: float
    start_motion: float
    steps: int = 0
    bumps: int = 0
    #: The energy the bumps took from the motion.
    heat: float = 0.0
    #: Swallowed by the middle and flung out: how many, and their spin about the axis.
    swallowed: int = 0
    flung: int = 0
    swallowed_spin: float = 0.0
    flung_spin: float = 0.0


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    a = seed

    def draw() -> float:
        nonlocal a
        a = (a + MULBERRY) & WORD
        t = ((a ^ (a >> 15)) * (a | 1)) & WORD
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & WORD)) & WORD
        return (t ^ (t >> 14)) / 2**32

    return draw


def _in_ball(draw: Callable[[], float]) -> tuple[float, float, float, float]:
    """A point anywhere in a ball of radius 1, and its distance from the middle, never quite naught."""
    while True:
        x, y, z = 2 * draw() - 1, 2 * draw() - 1, 2 * draw() - 1
        r = math.sqrt(x * x + y * y + z * z)
        if 0.01 <= r <= 1:
            return x, y, z, r


def _on_circle(draw: Callable[[], float], r: float, pole: tuple[float, float, float]) -> list[float]:
    """A clump anywhere on the circle of radius ``r`` about ``pole``, a unit vector, at the circle's speed ``1/√r``."""
    px, py, pz = pole
    while True:
        x, y, z, _ = _in_ball(draw)
        along = x * px + y * py + z * pz
        x, y, z = x - along * px, y - along * py, z - along * pz
        size = math.sqrt(x * x + y * y + z * z)
        if size >= 0.01:
            break
    x, y, z = x / size, y / size, z / size
    v = 1 / math.sqrt(r)
    return [r * x, r * y, r * z, v * (py * z - pz * y), v * (pz * x - px * z), v * (px * y - py * x)]


def cloud(setup: Setup) -> State:
    """The start: fours of clumps with one distance and one tilt, leaning to opposite sides by twos; the twos that go
    round the other way are the second twos of the first fours."""
    draw = _mulberry(setup.seed)
    fours = CLUMPS // 4
    # Whole twos, rounded the way the browser rounds.
    against = math.floor((100 - setup.share_pct) * 2 * fours / 100 + 0.5)
    clumps: list[list[float]] = []
    for four in range(fours):
        r = 0.0
        while r < INNER:
            _, _, _, r = _in_ball(draw)
        x, y, z, size = _in_ball(draw)
        pole = (x / size, y / size, abs(z) / size)
        for sign in (1, -1 if four < against else 1):
            for side in (1, -1):
                clumps.append(_on_circle(draw, r, (side * pole[0], side * pole[1], sign * pole[2])))
    return State(
        clumps,
        start_spin=sum(_spin(c) for c in clumps),
        start_motion=sum(c[3] * c[3] + c[4] * c[4] + c[5] * c[5] for c in clumps) / 2,
    )


def _spin(c: list[float]) -> float:
    """A clump's angular momentum about the axis, for each unit of its mass."""
    return c[0] * c[4] - c[1] * c[3]


def _move(c: list[float]) -> None:
    """A leapfrog step in the pull of the middle: half a kick, a drift, half a kick."""
    x, y, z = c[0], c[1], c[2]
    q = x * x + y * y + z * z
    g = DT / 2 / (q * math.sqrt(q))
    u, v, w = c[3] - g * x, c[4] - g * y, c[5] - g * z
    x, y, z = x + DT * u, y + DT * v, z + DT * w
    q = x * x + y * y + z * z
    g = DT / 2 / (q * math.sqrt(q))
    c[0], c[1], c[2], c[3], c[4], c[5] = x, y, z, u - g * x, v - g * y, w - g * z


def bump(a: list[float], b: list[float], bounce: float) -> float | None:
    """Two clumps that touch and close in: the closing speed along the line between them becomes ``−k`` of itself, half
    of the change to each. Gives back how fast they closed in; None, and nothing changes, if they do not."""
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    if dy > TOUCH or dy < -TOUCH:
        return None
    q = dx * dx + dy * dy + dz * dz
    if q > TOUCH * TOUCH:
        return None
    closing = (b[3] - a[3]) * dx + (b[4] - a[4]) * dy + (b[5] - a[5]) * dz
    if closing >= 0:
        return None
    g = (1 + bounce) / 2 * closing / q
    a[3], a[4], a[5] = a[3] + g * dx, a[4] + g * dy, a[5] + g * dz
    b[3], b[4], b[5] = b[3] - g * dx, b[4] - g * dy, b[5] - g * dz
    return -closing / math.sqrt(q)


def _step(state: State, bounce: float) -> None:
    """One step of the run: everyone moves, some are swallowed or flung out, and those that touch bump."""
    kept = []
    for c in state.clumps:
        _move(c)
        q = c[0] * c[0] + c[1] * c[1] + c[2] * c[2]
        if q < STAR_RADIUS * STAR_RADIUS:
            state.swallowed += 1
            state.swallowed_spin += _spin(c)
        elif q > FAR * FAR:
            state.flung += 1
            state.flung_spin += _spin(c)
        else:
            kept.append(c)
    kept.sort(key=lambda c: c[0])
    for i, a in enumerate(kept):
        for j in range(i + 1, len(kept)):
            b = kept[j]
            if b[0] - a[0] > TOUCH:
                break
            speed = bump(a, b, bounce)
            if speed is not None:
                state.heat += (1 - bounce * bounce) / 4 * speed * speed
                state.bumps += speed > HARD
    state.clumps = kept
    state.steps += 1


def later(state: State, bounce: float, steps: int) -> State:
    """The cloud ``steps`` steps on; ``state`` itself stays as it is."""
    if not 0 <= state.steps + steps <= ROUNDS * STEPS_A_ROUND:
        raise ValueError(f"a run takes naught to {ROUNDS * STEPS_A_ROUND} steps")
    after = replace(state, clumps=[list(c) for c in state.clumps])
    for _ in range(steps):
        _step(after, bounce)
    return after


@dataclass(frozen=True)
class DiscFigures:
    #: Rounds at the cloud's rim since the start.
    rounds: float
    #: The clumps still circling, swallowed and flung out.
    left: int
    swallowed: int
    flung: int
    #: Of those circling, the share that goes round the common way; None if none is left.
    same_way: float | None
    #: Half of those circling stand no further than this from the common plane, seen from the middle, degrees.
    angle_deg: float | None
    #: The spin of all, swallowed and flung out too, and the parts of it with the middle and with those circling, as
    #: shares of the start's; None where the start had none.
    spin: float | None
    swallowed_spin: float | None
    left_spin: float | None
    #: The bumps harder than ``HARD`` a clump of the start has had on average, and the energy all bumps took, over the start's energy of motion.
    bumps_each: float
    heat: float


def figures(setup: Setup, state: State) -> DiscFigures:
    """The page's numbers for a cloud under way."""
    n = len(state.clumps)
    heights = sorted(abs(c[2]) / math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]) for c in state.clumps)
    circling = sum(_spin(c) for c in state.clumps)
    whole = state.start_spin if setup.share_pct > 50 else None
    return DiscFigures(
        rounds=state.steps / STEPS_A_ROUND,
        left=n,
        swallowed=state.swallowed,
        flung=state.flung,
        same_way=sum(_spin(c) > 0 for c in state.clumps) / n if n else None,
        angle_deg=math.degrees(math.asin(heights[n // 2])) if n else None,
        spin=(circling + state.swallowed_spin + state.flung_spin) / whole if whole else None,
        swallowed_spin=state.swallowed_spin / whole if whole else None,
        left_spin=circling / whole if whole else None,
        bumps_each=2 * state.bumps / CLUMPS,
        heat=state.heat / state.start_motion,
    )


@dataclass(frozen=True)
class Meeting:
    #: The part of the speed that two clumps keep when they stick, and the size of the circle that has their spin, once
    #: further bumps have rounded their orbit off.
    speed: float
    size: float


def meeting(tilt_deg: float) -> Meeting:
    """Two clumps on circles tilted by ``tilt_deg`` to either side of a plane, met and stuck together."""
    if not (math.isfinite(tilt_deg) and 0 <= tilt_deg <= 90):
        raise ValueError("a circle is tilted by naught to 90 degrees")
    speed = math.cos(math.radians(tilt_deg))
    return Meeting(speed=speed, size=speed * speed)


@dataclass(frozen=True)
class SolarSystem:
    #: Each planet's tilt to the common plane, degrees, and its share of the whole spin; the sun's shares.
    tilts: dict[str, float]
    spins: dict[str, float]
    sun_spin: float
    sun_mass: float


def solar() -> SolarSystem:
    """The planets' common plane and who has the spin."""
    spins, poles = {}, {}
    for name, (mass, a, e, tilt, node) in PLANETS.items():
        spins[name] = mass * 1e24 * math.sqrt(SUN_GM * a * AU_M * (1 - e * e))
        i, o = math.radians(tilt), math.radians(node)
        poles[name] = (math.sin(i) * math.sin(o), -math.sin(i) * math.cos(o), math.cos(i))
    total = [sum(spins[name] * poles[name][axis] for name in PLANETS) for axis in range(3)]
    size = math.sqrt(sum(part * part for part in total))
    whole = size + SUN_SPIN
    along = {name: sum(p * t for p, t in zip(poles[name], total, strict=True)) / size for name in PLANETS}
    masses = sum(planet[0] for planet in PLANETS.values())
    return SolarSystem(
        tilts={name: math.degrees(math.acos(min(1.0, c))) for name, c in along.items()},
        spins={name: spins[name] * along[name] / whole for name in PLANETS},
        sun_spin=SUN_SPIN / whole,
        sun_mass=SUN_MASS / (SUN_MASS + masses),
    )
