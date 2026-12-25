"""When a gas turns liquid (the page ``condensing``): 216 argon atoms in a box that is squeezed, held warm or cool.

The page asks why a gas turns liquid. Atoms fly about in a box; the visitor sets the box's width and the temperature. Above
argon's critical temperature, 150.7 K, the atoms crowd as the box shrinks and stay a gas all over. Well below it they fall into
a drop with thin gas around it, and the pressure hardly rises as the box shrinks on. Nobody told the model that there are
liquids: it has the atoms' motion, and an attraction that reaches two and a half atoms' widths.

**The force** (:func:`_forces`). Every two atoms have the Lennard-Jones potential, cut at ``2.5σ`` and shifted to naught there
(Wikipedia, "Lennard-Jones potential"). ``σ = 0.34 nm`` is that article's for argon. The well's depth is set here so that the
model's critical temperature, ``1.0779 ε/k`` (Vrabec and others, as Horsch and others quote it, arXiv:1001.2681), is
argon's, 150.687 K (Wikipedia, "Argon"): ``ε/k = 139.8 K``. So the critical temperature is put in; the pressures and densities come out.

**The box.** A cube without walls: what leaves on one side comes in on the other. A new width is reached a step at a time, every
place shrinking or growing with it, at most by one part in 5000 a step.

**The heat bath** (:func:`_step`). After every step all speeds are stretched alike, a little towards the temperature set
(Berendsen's way), so the heat of the squeeze and of the condensing is led away.

**The reading** (:class:`Reading`), every 400 steps: temperature from the motion, pressure from the motion and the forces' virial,
``p = (N·k·T + W/3)/V``, and the share of atoms with at least :data:`CROWD` others nearer than ``1.5σ``.

**Van der Waals** (:func:`vdw_bar`, :func:`vdw_saturation`). His equation of 1873, ``(p + a/v²)(v − b) = RT``, for carbon dioxide with
the constants of German Wikipedia's table; its critical point ``T = 8a/(27Rb)``, ``p = a/(27b²)``. Below that temperature its curve has a
loop no substance follows; Maxwell's line, which cuts off equal areas, stands in its place.

**What it leaves out.** Quantum physics, the attraction beyond 0.85 nm, walls and dust on which real vapour condenses first, and
size: with 216 atoms the drop holds nearly all there is, its curved surface raises the pressure around it, and near the
critical temperature drops come and go. A real squeeze takes incomparably longer than a billionth of a second.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Iterator
from dataclasses import dataclass

#: The SI's constants: J/K, atoms a mole, their product J/(mol·K); the atomic mass unit, kg.
BOLTZMANN = 1.380649e-23
AVOGADRO = 6.02214076e23
GAS = BOLTZMANN * AVOGADRO
U_KG = 1.66053906892e-27
#: Argon: its critical temperature, K, and the potential's, in ε/k; so the depth of its well, K. σ, nm; the atom's mass, u.
CRITICAL_K = 150.687
CRITICAL = 1.0779
EPS_K = CRITICAL_K / CRITICAL
SIGMA_NM = 0.34
MASS_U = 39.948
#: The engine's unit of time, ns, and of pressure, bar; litres a mole for one σ³ an atom.
UNIT_NS = SIGMA_NM * math.sqrt(MASS_U * U_KG / (EPS_K * BOLTZMANN))
UNIT_BAR = EPS_K * BOLTZMANN / (SIGMA_NM * 1e-9) ** 3 / 1e5
UNIT_L_MOL = (SIGMA_NM * 1e-9) ** 3 * AVOGADRO * 1000

#: Atoms along an edge at the start, and all of them.
EDGE = 6
ATOMS = EDGE * EDGE * EDGE
#: Where the potential is cut, how much further a pair is kept in the list, and the potential's value at the cut.
CUT = 2.5
SKIN = 0.5
SHIFT = 4 * (1 / CUT**12 - 1 / CUT**6)
#: Nearer than this two atoms are neighbours; with so many an atom counts as crowded.
NEAR = 1.5
CROWD = 6

#: A step, 0.01 of the unit of time (20 fs); a reading; the bath's time and the box's fastest change a step.
STEP = 0.01
READING = 400
BATH = 0.5
SQUEEZE = 0.0002
#: The page's bounds: the temperature, K, and the box's width, nm; the steps one call may take.
KELVIN = (95.0, 220.0)
WIDTH_NM = (3.2, 7.5)
MOST_SEED = 4_294_967_295
MOST_STEPS = 5000

#: Carbon dioxide in van der Waals' equation, L²·bar/mol² and L/mol.
CO2_A = 3.637
CO2_B = 0.0427
#: The gas constant in the same units, L·bar/(mol·K).
GAS_L_BAR = GAS / 100
#: Maxwell's line is sought from this temperature on, K, up to this volume, L/mol, and from this pressure, bar, by so many halvings.
VDW_COLDEST_K = 230.0
FARTHEST_L = 20.0
LEAST_BAR = 1.0
HALVINGS = 60

#: Two recorded squeezes, one bath cool and one warm, K. A row a width, nm: the volume, L/mol, the pressure, bar, and the share of
#: crowded atoms. Every row is a run of its own from :func:`begin` at that width with seed 1: 20 000 steps to settle, then the mean
#: of 50 readings.
COOL_K = 120.0
COOL = (
    (7.5, 1.1762, 7.58, 0.000),
    (6.5, 0.7657, 10.90, 0.000),
    (5.7, 0.5163, 14.22, 0.005),
    (5.0, 0.3485, 17.85, 0.033),
    (4.5, 0.2541, 19.15, 0.079),
    (4.0, 0.1784, 17.24, 0.305),
    (3.6, 0.1301, 14.17, 0.409),
    (3.2, 0.0914, 5.46, 0.556),
)
WARM_K = 180.0
WARM = (
    (7.5, 1.1762, 12.08, 0.000),
    (6.5, 0.7657, 18.13, 0.000),
    (5.7, 0.5163, 25.84, 0.000),
    (5.0, 0.3485, 36.32, 0.002),
    (4.5, 0.2541, 46.84, 0.005),
    (4.0, 0.1784, 60.30, 0.021),
    (3.6, 0.1301, 75.18, 0.056),
    (3.2, 0.0914, 93.47, 0.184),
)


@dataclass(frozen=True)
class Setup:
    #: The temperature the bath holds, K.
    kelvin: float = 120.0
    #: The width the box goes to, nm.
    width_nm: float = 7.5
    #: The first pushes' draw.
    seed: int = 1

    def __post_init__(self) -> None:
        if not (math.isfinite(self.kelvin) and KELVIN[0] <= self.kelvin <= KELVIN[1]):
            raise ValueError(f"the bath holds {KELVIN[0]:g} to {KELVIN[1]:g} K")
        if not (math.isfinite(self.width_nm) and WIDTH_NM[0] <= self.width_nm <= WIDTH_NM[1]):
            raise ValueError(f"the box is {WIDTH_NM[0]:g} to {WIDTH_NM[1]:g} nm wide")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass(frozen=True)
class Reading:
    #: The mean temperature and pressure over the last 400 steps, and the volume at their end, L/mol.
    kelvin: float
    bar: float
    volume: float
    #: The share of crowded atoms, and every atom's neighbours.
    crowded: float
    neighbours: tuple[int, ...]


@dataclass
class Run:
    #: Places and speeds, three an atom, in σ and the unit of speed; the forces.
    x: list[float]
    v: list[float]
    f: list[float]
    box: float
    #: The energy of motion, the stored energy and the virial, of all atoms together, in ε.
    motion: float
    stored: float
    virial: float
    #: The pairs in the list, where the atoms and the box stood when it was made.
    pairs: list[int]
    listed: list[float]
    listed_box: float
    steps: int
    #: The motion and the pressure summed since the last reading.
    motion_sum: float
    push_sum: float
    reading: Reading


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state, mask = seed, 0xFFFFFFFF
    while True:
        state = (state + 0x6D2B79F5) & mask
        t = ((state ^ (state >> 15)) * (state | 1)) & mask
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & mask)) & mask) ^ t
        yield ((t ^ (t >> 14)) & mask) / 4294967296


def _list_pairs(run: Run) -> None:
    """Every atom back into the box, and the pairs nearer than the cut and the skin."""
    box, half = run.box, run.box / 2
    x = [c - box * math.floor(c / box) for c in run.x]
    reach = (CUT + SKIN) * (CUT + SKIN)
    pairs: list[int] = []
    for i in range(3, len(x), 3):
        xi, yi, zi = x[i], x[i + 1], x[i + 2]
        for j in range(0, i, 3):
            dx = xi - x[j]
            if dx > half:
                dx -= box
            elif dx < -half:
                dx += box
            dy = yi - x[j + 1]
            if dy > half:
                dy -= box
            elif dy < -half:
                dy += box
            dz = zi - x[j + 2]
            if dz > half:
                dz -= box
            elif dz < -half:
                dz += box
            if dx * dx + dy * dy + dz * dz < reach:
                pairs.append(i)
                pairs.append(j)
    run.x, run.pairs, run.listed, run.listed_box = x, pairs, list(x), box


def _stale(run: Run) -> bool:
    """Whether an atom or the box has moved so far that a pair may be missing from the list."""
    if not run.listed:
        return True
    grown = run.box / run.listed_box
    # A box shrunk by 1.5 % brings a pair at the list's edge 0.045σ nearer; the atoms may use up 0.2σ each.
    if grown > 1.015 or grown < 0.985:
        return True
    x, old = run.x, run.listed
    for i in range(0, len(x), 3):
        dx, dy, dz = x[i] - old[i] * grown, x[i + 1] - old[i + 1] * grown, x[i + 2] - old[i + 2] * grown
        if dx * dx + dy * dy + dz * dz > 0.04:
            return True
    return False


def _forces(run: Run) -> None:
    """The force on every atom, the stored energy and the virial, from the pairs nearer than the cut."""
    if _stale(run):
        _list_pairs(run)
    box, half, cut = run.box, run.box / 2, CUT * CUT
    x, pairs = run.x, run.pairs
    f = [0.0] * len(x)
    stored = virial = 0.0
    for m in range(0, len(pairs), 2):
        i, j = pairs[m], pairs[m + 1]
        dx, dy, dz = x[i] - x[j], x[i + 1] - x[j + 1], x[i + 2] - x[j + 2]
        if dx > half:
            dx -= box
        elif dx < -half:
            dx += box
        if dy > half:
            dy -= box
        elif dy < -half:
            dy += box
        if dz > half:
            dz -= box
        elif dz < -half:
            dz += box
        r2 = dx * dx + dy * dy + dz * dz
        if r2 < cut:
            q = 1 / r2
            s = q * q * q
            stored += 4 * s * (s - 1) - SHIFT
            w = 24 * s * (2 * s - 1)
            virial += w
            g = w * q
            f[i] += g * dx
            f[i + 1] += g * dy
            f[i + 2] += g * dz
            f[j] -= g * dx
            f[j + 1] -= g * dy
            f[j + 2] -= g * dz
    run.f, run.stored, run.virial = f, stored, virial


def _step(run: Run, warm: float, wide: float) -> None:
    """One step of Newton's law, half a push, the way, half a push; the box towards ``wide``; the bath towards ``warm``, in ε/k."""
    half = STEP / 2
    v, f = run.v, run.f
    ratio = wide / run.box
    if ratio > 1 + SQUEEZE:
        ratio = 1 + SQUEEZE
    elif ratio < 1 - SQUEEZE:
        ratio = 1 - SQUEEZE
    x = run.x
    for i in range(len(x)):
        v[i] += half * f[i]
        x[i] = (x[i] + STEP * v[i]) * ratio
    run.box *= ratio
    _forces(run)
    f = run.f
    motion = 0.0
    for i in range(len(v)):
        v[i] += half * f[i]
        motion += v[i] * v[i] / 2
    aim = 1.5 * (len(v) / 3) * warm
    more = math.sqrt(1 + STEP / BATH * (aim / motion - 1))
    for i in range(len(v)):
        v[i] *= more
    run.motion = motion * more * more
    run.steps += 1
    run.motion_sum += run.motion
    run.push_sum += (2 * run.motion + run.virial) / (3 * run.box * run.box * run.box)


def _read(run: Run, steps: int) -> None:
    """The reading over the last ``steps``, and the sums begun again."""
    n = len(run.x) // 3
    count = [0] * n
    box, x = run.box, run.x
    for m in range(0, len(run.pairs), 2):
        i, j = run.pairs[m], run.pairs[m + 1]
        r2 = 0.0
        for k in range(3):
            d = x[i + k] - x[j + k]
            d -= box * math.floor(d / box + 0.5)
            r2 += d * d
        if r2 < NEAR * NEAR:
            count[i // 3] += 1
            count[j // 3] += 1
    run.reading = Reading(
        kelvin=EPS_K * run.motion_sum / (1.5 * steps * n),
        bar=UNIT_BAR * run.push_sum / steps,
        volume=UNIT_L_MOL * box * box * box / n,
        crowded=sum(1 for c in count if c >= CROWD) / n,
        neighbours=tuple(count),
    )
    run.motion_sum = run.push_sum = 0.0


def begin(setup: Setup) -> Run:
    """The atoms in rows, evenly through a box of the set width, pushed at random with the set temperature's motion."""
    n, box = ATOMS, setup.width_nm / SIGMA_NM
    x = [box * (place + 0.5) / EDGE for i in range(n) for place in (i % EDGE, (i // EDGE) % EDGE, i // (EDGE * EDGE))]
    draw = _draws(setup.seed)
    v = [next(draw) - 0.5 for _ in range(3 * n)]
    # Added up one by one: Python's own ``sum`` corrects its rounding, and the port could not follow it bit by bit.
    mean = [0.0, 0.0, 0.0]
    for i in range(3 * n):
        mean[i % 3] += v[i] / n
    motion = 0.0
    for i in range(3 * n):
        v[i] -= mean[i % 3]
        motion += v[i] * v[i] / 2
    aim = 1.5 * n * setup.kelvin / EPS_K
    more = math.sqrt(aim / motion)
    run = Run(
        x=x,
        v=[c * more for c in v],
        f=[],
        box=box,
        motion=aim,
        stored=0.0,
        virial=0.0,
        pairs=[],
        listed=[],
        listed_box=box,
        steps=0,
        motion_sum=0.0,
        push_sum=0.0,
        reading=Reading(0.0, 0.0, 0.0, 0.0, ()),
    )
    _forces(run)
    run.motion_sum = run.motion
    run.push_sum = (2 * run.motion + run.virial) / (3 * box * box * box)
    _read(run, 1)
    return run


def advance(run: Run, setup: Setup, steps: int) -> Run:
    """``run`` after ``steps`` more in the setup's bath, its box on the way to the setup's width."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= MOST_STEPS:
        raise ValueError(f"one call goes on by 0 to {MOST_STEPS} steps")
    after = Run(**vars(run))
    after.x, after.v = list(run.x), list(run.v)
    warm, wide = setup.kelvin / EPS_K, setup.width_nm / SIGMA_NM
    for _ in range(steps):
        _step(after, warm, wide)
        if after.steps % READING == 0:
            _read(after, READING)
    return after


def vdw_bar(kelvin: float, volume: float) -> float:
    """Van der Waals' pressure of carbon dioxide, bar, at ``volume`` L/mol."""
    if not (volume > CO2_B and kelvin > 0):
        raise ValueError("more volume than the molecules' own, and more than 0 K")
    return GAS_L_BAR * kelvin / (volume - CO2_B) - CO2_A / (volume * volume)


def vdw_critical() -> tuple[float, float]:
    """The critical temperature, K, and pressure, bar, of van der Waals' equation with carbon dioxide's constants."""
    return 8 * CO2_A / (27 * GAS_L_BAR * CO2_B), CO2_A / (27 * CO2_B * CO2_B)


def _halve(low: float, high: float, more: Callable[[float], bool]) -> float:
    """Where ``more`` turns from true to false between ``low`` and ``high``."""
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if more(middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def vdw_saturation(kelvin: float) -> tuple[float, float, float]:
    """Maxwell's line for carbon dioxide: the pressure, bar, and the liquid's and the gas's volume, L/mol, at its two ends.

    Between them the loop above the line has the area of the loop below it."""
    if not VDW_COLDEST_K <= kelvin < vdw_critical()[0]:
        raise ValueError(f"a line from {VDW_COLDEST_K:g} K to below the critical temperature")

    def falls(volume: float) -> bool:
        """Whether the curve falls there: ``RT/(v − b)² > 2a/v³``."""
        free = volume - CO2_B
        return GAS_L_BAR * kelvin * volume**3 > 2 * CO2_A * free * free

    dip = _halve(CO2_B, 3 * CO2_B, falls)
    peak = _halve(3 * CO2_B, FARTHEST_L, lambda v: not falls(v))

    def ends(bar: float) -> tuple[float, float]:
        liquid = _halve(CO2_B * (1 + 1e-9), dip, lambda v: vdw_bar(kelvin, v) > bar)
        return liquid, _halve(peak, FARTHEST_L, lambda v: vdw_bar(kelvin, v) > bar)

    def too_low(bar: float) -> bool:
        """Whether more area lies above the line than below it."""
        liquid, gas = ends(bar)
        free = math.log((gas - CO2_B) / (liquid - CO2_B))
        area = GAS_L_BAR * kelvin * free + CO2_A * (1 / gas - 1 / liquid)
        return area > bar * (gas - liquid)

    bar = _halve(max(LEAST_BAR, vdw_bar(kelvin, dip)), vdw_bar(kelvin, peak), too_low)
    return bar, *ends(bar)
