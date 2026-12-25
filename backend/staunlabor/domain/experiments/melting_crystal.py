"""When the lattice gives way (the page ``melting``): a flat sheet of 224 argon atoms, warmed until it melts.

The page asks what happens when something melts. A sheet of atoms, each with six neighbours, is given heat at a set rate.
At first it grows warmer and the atoms tremble more. Then the six-fold order is gone within moments, and while the heater
goes on the thermometer does not rise: the heat now goes into pulling neighbours apart, not into motion. Heated on, the
molten sheet warms again, sooner or later from one start to the next.

**The force** (:func:`_forces`). Every two atoms have the Lennard-Jones potential ``V = 4ε((σ/r)¹² − (σ/r)⁶)`` (Wikipedia,
"Lennard-Jones potential"), cut at ``2.5σ`` and shifted to naught there, the "truncated & shifted" form of the same article.
For argon the article gives ``ε/k = 120 K`` and ``σ = 0.34 nm``. Inside, the engine counts in ``ε``, ``σ`` and the atom's
mass; outside in kelvin, kilojoules a mole and nanoseconds.

**The sheet.** 14 atoms in each of 16 rows at the spacing that costs no force (:data:`SPACING`, from the three nearest
rings of neighbours). What leaves the picture on one side comes in on the other, so the whole sheet has no edge. The box
breathes, so that the sheet is under no outside pressure: Newton's equations with the box's rate of growth ``η`` as one more
unknown, ``dη/dt = (2K(1 + 1/N) + W)/M``, ``W`` the forces' virial, after Martyna, Tobias and Klein. The sum of motion, stored
energy and ``Mη²/2`` changes only by the heat, and the unit test holds it to that.

**The heat** (:func:`advance`). After every step all speeds are stretched alike, so that the motion gains exactly the heat of
that step; a negative rate takes it out. The heater goes off by itself above :data:`TOP`, since the liquid sheet would soon
tear and boil, and the cooler below :data:`COLD_K`.

**The reading** (:class:`Reading`), every 400 steps (8.6 ps). The temperature is the mean energy of motion, ``K = N·k·T`` in two
dimensions. The order is the share of atoms with six neighbours nearer than ``1.5σ``; the trembling the scatter of the
distances of such neighbours over their mean, in the manner of the Lindemann index, which takes it over time.

**With a hole.** Nineteen atoms left out in the middle give the sheet an edge. The whole one is heated past its melting
temperature before it gives way, and then cools itself; with the hole it overshoots far less. Two runs at the page's start
are recorded (:data:`WHOLE`, :data:`HOLE`), a row for every 1200 steps, and the port replays them in ``simulate.test.ts``.

**What it is held to.** Asenjo and others, arXiv:1101.4337 (2011): such atoms, 36 864 in most runs and 90 000 in some, melt at no
pressure at ``0.40815 ε/k``, 49.0 K with our 120 K, with a jump of the enthalpy. Patrykiejew, arXiv:1207.2995 (2012), give 49.7 K as
measured for a single layer of argon on graphite.

**What it leaves out.** The third dimension (solid argon melts at 83.8 K), the quantum of the vibrations, which makes real
argon's heat capacity smaller when cold, and size: with 224 atoms the melting is spread over a range of heat, and where it
begins differs from one start to the next. Whether a flat crystal melts in one step or two is argued about; 224 atoms cannot
tell. And a stove takes incomparably longer than half a nanosecond.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: Argon in the potential, as Wikipedia's article has it; its atom's mass, atomic mass units.
EPS_K = 120.0
SIGMA_NM = 0.34
MASS_U = 39.948
#: The SI's constants: J/K, atoms a mole; the atomic mass unit, kg.
BOLTZMANN = 1.380649e-23
AVOGADRO = 6.02214076e23
U_KG = 1.66053906892e-27
#: One ε for every atom, kJ/mol, and the engine's unit of time, ns.
KJ_MOL = EPS_K * BOLTZMANN * AVOGADRO / 1000
UNIT_NS = SIGMA_NM * math.sqrt(MASS_U * U_KG / (EPS_K * BOLTZMANN))

#: The sheet: atoms in a row, rows, atoms left out for the hole.
COLUMNS = 14
ROWS = 16
HOLE_ATOMS = 19
#: Where the potential is cut, how much further a pair is kept in the list, and the potential's value at the cut.
CUT = 2.5
SKIN = 0.4
SHIFT = 4 * (1 / CUT**12 - 1 / CUT**6)
#: The spacing without force: ``(2·S₁₂/S₆)^(1/6)``, ``S_n = 1 + 3^(−n/2) + 2^(−n)``. Written out, so that the port starts from
#: the same bits; the unit test works it out.
SPACING = 1.1132013035564605
#: Nearer than this two atoms are neighbours.
NEAR = 1.5

#: A step, 0.01 of the unit of time (21.5 fs); a reading; the steps before the first; the box's inertia for every atom.
STEP = 0.01
READING = 400
SETTLE = 800
INERTIA = 4.0
#: The motion the resting lattice is given; half of it goes into the springs.
GIVEN_K = 20.0
#: The heater goes off above this energy an atom, in ε, and the cooler below this temperature.
TOP = -1.65
COLD_K = 5.0
#: The page's bounds; the steps one call may take.
HEAT = (-4.0, 4.0)
MOST_SEED = 4_294_967_295
MOST_STEPS = 5000


#: Two recorded runs at the page's start, whole and with the hole, a row for every 1200 steps (three readings, their mean): the
#: heat put in, kJ/mol, the temperature, K, the share of atoms with six neighbours, and the energy stored, kJ/mol.
WHOLE = (
    (0.0344, 11.17, 1.0000, 0.0141),
    (0.0861, 14.15, 1.0000, 0.0417),
    (0.1377, 17.00, 1.0000, 0.0697),
    (0.1893, 19.76, 1.0000, 0.0983),
    (0.2410, 22.57, 1.0000, 0.1269),
    (0.2926, 25.22, 1.0000, 0.1564),
    (0.3442, 27.78, 1.0000, 0.1866),
    (0.3959, 30.40, 1.0000, 0.2167),
    (0.4475, 32.77, 1.0000, 0.2480),
    (0.4991, 35.32, 1.0000, 0.2789),
    (0.5508, 37.70, 0.9970, 0.3108),
    (0.6024, 39.96, 0.9881, 0.3443),
    (0.6540, 41.96, 0.9792, 0.3789),
    (0.7057, 44.01, 0.9911, 0.4133),
    (0.7573, 46.14, 0.9494, 0.4475),
    (0.8089, 47.85, 0.9494, 0.4854),
    (0.8606, 49.60, 0.9256, 0.5219),
    (0.9122, 50.79, 0.8333, 0.5642),
    (0.9638, 52.25, 0.8051, 0.6042),
    (1.0155, 53.09, 0.7188, 0.6490),
    (1.0671, 50.15, 0.6295, 0.7254),
    (1.1187, 48.79, 0.4717, 0.7878),
    (1.1704, 48.11, 0.4033, 0.8456),
    (1.2220, 47.69, 0.3229, 0.9005),
    (1.2736, 49.18, 0.3408, 0.9397),
    (1.3253, 49.07, 0.2411, 0.9920),
    (1.3597, 48.92, 0.2857, 1.0337),
)
HOLE = (
    (0.0344, 11.18, 0.9122, 0.0138),
    (0.0861, 14.10, 0.9122, 0.0413),
    (0.1377, 16.90, 0.9122, 0.0695),
    (0.1893, 19.72, 0.9122, 0.0983),
    (0.2410, 22.42, 0.9122, 0.1273),
    (0.2926, 25.11, 0.9122, 0.1566),
    (0.3442, 27.62, 0.9106, 0.1875),
    (0.3959, 30.17, 0.9122, 0.2182),
    (0.4475, 32.73, 0.9057, 0.2488),
    (0.4991, 34.78, 0.8992, 0.2831),
    (0.5508, 37.19, 0.8894, 0.3147),
    (0.6024, 39.37, 0.8943, 0.3481),
    (0.6540, 41.22, 0.8846, 0.3844),
    (0.7057, 42.81, 0.8341, 0.4228),
    (0.7573, 44.38, 0.8423, 0.4614),
    (0.8089, 46.53, 0.8146, 0.4959),
    (0.8606, 47.41, 0.7691, 0.5400),
    (0.9122, 48.28, 0.6927, 0.5845),
    (0.9638, 47.96, 0.6293, 0.6385),
    (1.0155, 45.82, 0.4992, 0.7081),
    (1.0671, 46.50, 0.4146, 0.7547),
    (1.1187, 46.57, 0.3902, 0.8054),
    (1.1704, 48.44, 0.3382, 0.8407),
    (1.2220, 50.89, 0.3317, 0.8730),
    (1.2679, 51.01, 0.2862, 0.9207),
)
#: Below this share the order counts as gone.
GONE = 0.5


@dataclass(frozen=True)
class Setup:
    #: The heat put in, kJ/mol a nanosecond; negative: taken out.
    heat_kj_mol_ns: float = 2.0
    #: Whether 19 atoms are left out in the middle.
    hole: bool = False
    #: The first pushes' draw.
    seed: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.heat_kj_mol_ns) and HEAT[0] <= self.heat_kj_mol_ns <= HEAT[1]):
            raise ValueError(f"the heater gives {HEAT[0]:g} to {HEAT[1]:g} kJ/mol a nanosecond")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass(frozen=True)
class Reading:
    #: The mean temperature over the last 400 steps.
    kelvin: float
    #: The heat put in since the start and what of it is stored between the atoms, kJ/mol.
    heat: float
    stored: float
    #: The share of atoms with six neighbours, and every atom's neighbours.
    order: float
    neighbours: tuple[int, ...]
    #: The neighbours' distances: their scatter over their mean.
    tremble: float
    #: The sheet's area over the resting lattice's, for every atom.
    area: float
    #: The heater's own stop: too hot to heat on, too cold to cool on.
    hot: bool
    cold: bool


@dataclass
class Run:
    x: list[float]
    y: list[float]
    vx: list[float]
    vy: list[float]
    fx: list[float]
    fy: list[float]
    #: The box's width; its height is always ``RATIO`` of it. Its rate of growth.
    box: float
    growth: float
    #: The energy of motion, the stored energy and the virial, of all atoms together, in ε.
    motion: float
    stored: float
    virial: float
    #: The pairs in the list, and where the atoms and the box stood when it was made.
    pairs: list[int]
    listed_x: list[float]
    listed_y: list[float]
    listed_box: float
    steps: int
    #: The heat so far, in ε an atom, and the motion and stored energy summed since the last reading.
    heat: float
    motion_sum: float
    stored_sum: float
    #: The stored energy an atom at the first reading.
    base: float
    reading: Reading | None


#: The box's height over its width.
RATIO = ROWS * (math.sqrt(3) / 2) / COLUMNS
#: The resting lattice's area for every atom.
AREA = SPACING * SPACING * math.sqrt(3) / 2


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state, mask = seed, 0xFFFFFFFF
    while True:
        state = (state + 0x6D2B79F5) & mask
        t = ((state ^ (state >> 15)) * (state | 1)) & mask
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & mask)) & mask) ^ t
        yield ((t ^ (t >> 14)) & mask) / 4294967296


def _places(hole: bool) -> tuple[list[float], list[float]]:
    """The lattice's places, those of the middle's 19 atoms left out: an atom and its two rings."""
    high = SPACING * (math.sqrt(3) / 2)
    middle_x, middle_y = SPACING * (COLUMNS / 2), high * (ROWS / 2)
    xs, ys = [], []
    for row in range(ROWS):
        for column in range(COLUMNS):
            x, y = SPACING * (column + (row % 2) / 2), high * row
            dx, dy = x - middle_x, y - middle_y
            if hole and dx * dx + dy * dy < 4.5 * SPACING * SPACING:
                continue
            xs.append(x)
            ys.append(y)
    return xs, ys


def _list_pairs(run: Run) -> None:
    """Every atom back into the box, and the pairs nearer than the cut and the skin."""
    wide, high = run.box, run.box * RATIO
    x = [v - wide * math.floor(v / wide) for v in run.x]
    y = [v - high * math.floor(v / high) for v in run.y]
    reach = (CUT + SKIN) * (CUT + SKIN)
    half_w, half_h = wide / 2, high / 2
    pairs: list[int] = []
    for i in range(1, len(x)):
        xi, yi = x[i], y[i]
        for j in range(i):
            dy = yi - y[j]
            if dy > half_h:
                dy -= high
            elif dy < -half_h:
                dy += high
            dx = xi - x[j]
            if dx > half_w:
                dx -= wide
            elif dx < -half_w:
                dx += wide
            if dx * dx + dy * dy < reach:
                pairs.append(i)
                pairs.append(j)
    run.x, run.y, run.pairs = x, y, pairs
    run.listed_x, run.listed_y, run.listed_box = list(x), list(y), wide


def _stale(run: Run) -> bool:
    """Whether an atom or the box has moved so far that a pair may be missing from the list."""
    if not run.pairs:
        return True
    grown = run.box / run.listed_box
    if grown > 1.015 or grown < 0.985:
        return True
    for x, y, x0, y0 in zip(run.x, run.y, run.listed_x, run.listed_y, strict=True):
        dx, dy = x - x0 * grown, y - y0 * grown
        if dx * dx + dy * dy > 0.022:
            return True
    return False


def _forces(run: Run) -> None:
    """The force on every atom, the stored energy and the virial, from the pairs nearer than the cut."""
    if _stale(run):
        _list_pairs(run)
    wide, high = run.box, run.box * RATIO
    half_w, half_h, cut = wide / 2, high / 2, CUT * CUT
    x, y, pairs = run.x, run.y, run.pairs
    fx, fy = [0.0] * len(x), [0.0] * len(x)
    stored = virial = 0.0
    for m in range(0, len(pairs), 2):
        i, j = pairs[m], pairs[m + 1]
        dx, dy = x[i] - x[j], y[i] - y[j]
        if dx > half_w:
            dx -= wide
        elif dx < -half_w:
            dx += wide
        if dy > half_h:
            dy -= high
        elif dy < -half_h:
            dy += high
        r2 = dx * dx + dy * dy
        if r2 < cut:
            q = 1 / r2
            s = q * q * q
            stored += 4 * s * (s - 1) - SHIFT
            w = 24 * s * (2 * s - 1)
            virial += w
            f = w * q
            fx[i] += f * dx
            fy[i] += f * dy
            fx[j] -= f * dx
            fy[j] -= f * dy
    run.fx, run.fy, run.stored, run.virial = fx, fy, stored, virial


def _kick(run: Run) -> float:
    """Half a step of the forces and of the box's drag; the energy of motion after it."""
    half = STEP / 2
    c = STEP / 8 * run.growth * (1 + 1 / len(run.x))
    drag = (1 - c) / (1 + c)
    motion = 0.0
    for i in range(len(run.x)):
        a = (run.vx[i] * drag + half * run.fx[i]) * drag
        b = (run.vy[i] * drag + half * run.fy[i]) * drag
        run.vx[i], run.vy[i] = a, b
        motion += (a * a + b * b) / 2
    return motion


def _breathe(run: Run) -> None:
    """Half a step of the box's rate of growth, driven by the pressure."""
    n = len(run.x)
    run.growth += STEP / 2 * (2 * run.motion * (1 + 1 / n) + run.virial) / (INERTIA * n)


def _step(run: Run, power: float) -> None:
    """One step, the same forwards and backwards, and its heat: ``power`` in ε an atom and unit of time."""
    n = len(run.x)
    _breathe(run)
    _kick(run)
    c = STEP / 2 * run.growth
    stretch, drift = (1 + c) / (1 - c), STEP / (1 - c)
    for i in range(n):
        run.x[i] = run.x[i] * stretch + drift * run.vx[i]
        run.y[i] = run.y[i] * stretch + drift * run.vy[i]
    run.box *= stretch
    _forces(run)
    run.motion = _kick(run)
    _breathe(run)
    if power != 0:
        more = math.sqrt((run.motion + power * STEP * n) / run.motion)
        run.vx = [v * more for v in run.vx]
        run.vy = [v * more for v in run.vy]
        run.motion *= more * more
        run.heat += power * STEP
    run.steps += 1
    run.motion_sum += run.motion
    run.stored_sum += run.stored


def _neighbours(run: Run) -> tuple[list[int], float]:
    """Every atom's neighbours nearer than ``1.5σ``, and the scatter of their distances over the mean."""
    wide, high = run.box, run.box * RATIO
    count, total, squares = [0] * len(run.x), 0.0, 0.0
    for m in range(0, len(run.pairs), 2):
        i, j = run.pairs[m], run.pairs[m + 1]
        dx, dy = run.x[i] - run.x[j], run.y[i] - run.y[j]
        dx -= wide * math.floor(dx / wide + 0.5)
        dy -= high * math.floor(dy / high + 0.5)
        r2 = dx * dx + dy * dy
        if r2 < NEAR * NEAR:
            count[i] += 1
            count[j] += 1
            total += math.sqrt(r2)
            squares += r2
    bonds = sum(count) / 2
    mean = total / bonds
    return count, math.sqrt(max(0.0, squares / bonds - mean * mean)) / mean


def _read(run: Run) -> None:
    """The reading at the end of 400 steps, and the sums begun again."""
    n = len(run.x)
    count, tremble = _neighbours(run)
    kelvin = EPS_K * run.motion_sum / (READING * n)
    stored = run.stored_sum / (READING * n)
    if run.reading is None:
        run.base = stored
    energy = (run.motion + run.stored + INERTIA * n * run.growth * run.growth / 2) / n
    run.reading = Reading(
        kelvin=kelvin,
        heat=KJ_MOL * run.heat,
        stored=KJ_MOL * (stored - run.base),
        order=sum(1 for c in count if c == 6) / n,
        neighbours=tuple(count),
        tremble=tremble,
        area=run.box * run.box * RATIO / (n * AREA),
        hot=energy >= TOP,
        cold=kelvin <= COLD_K,
    )
    run.motion_sum = run.stored_sum = 0.0


def begin(setup: Setup) -> Run:
    """The resting lattice, its atoms given 20 K of motion in random directions, settled for 800 steps without heat."""
    x, y = _places(setup.hole)
    n = len(x)
    draw = _draws(setup.seed)
    vx, vy = [], []
    # Added up one by one: Python's own ``sum`` corrects its rounding, and the port could not follow it bit by bit.
    mean_x = mean_y = 0.0
    for _ in range(n):
        vx.append(next(draw) - 0.5)
        vy.append(next(draw) - 0.5)
        mean_x += vx[-1] / n
        mean_y += vy[-1] / n
    vx, vy = [v - mean_x for v in vx], [v - mean_y for v in vy]
    motion = 0.0
    for a, b in zip(vx, vy, strict=True):
        motion += (a * a + b * b) / 2
    more = math.sqrt(GIVEN_K / EPS_K * n / motion)
    nil = [0.0] * n
    run = Run(
        x=x,
        y=y,
        vx=[v * more for v in vx],
        vy=[v * more for v in vy],
        fx=nil,
        fy=nil,
        box=COLUMNS * SPACING,
        growth=0.0,
        motion=GIVEN_K / EPS_K * n,
        stored=0.0,
        virial=0.0,
        pairs=[],
        listed_x=[],
        listed_y=[],
        listed_box=1.0,
        steps=0,
        heat=0.0,
        motion_sum=0.0,
        stored_sum=0.0,
        base=0.0,
        reading=None,
    )
    _forces(run)
    for _ in range(SETTLE - READING):
        _step(run, 0.0)
    run.motion_sum = run.stored_sum = 0.0
    for _ in range(READING):
        _step(run, 0.0)
    _read(run)
    run.steps = 0
    return run


def advance(run: Run, setup: Setup, steps: int) -> Run:
    """``run`` after ``steps`` more, heated at the setup's rate unless the heater has gone off by itself."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= MOST_STEPS:
        raise ValueError(f"one call goes on by 0 to {MOST_STEPS} steps")
    after = Run(**vars(run))
    after.x, after.y, after.vx, after.vy = list(run.x), list(run.y), list(run.vx), list(run.vy)
    power = setup.heat_kj_mol_ns * UNIT_NS / KJ_MOL
    for _ in range(steps):
        now = after.reading
        off = now is not None and (now.hot if power > 0 else now.cold)
        _step(after, 0.0 if off else power)
        if after.steps % READING == 0:
            _read(after)
    return after


def melt_k(rows: tuple[tuple[float, float, float, float], ...]) -> float:
    """The mean temperature of a recorded run from the row where the order is gone to the heater's own stop."""
    gone = [kelvin for _, kelvin, order, _ in rows if order < GONE]
    return sum(gone) / len(gone)
