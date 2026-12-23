"""Through the wall: an electron too slow for a barrier, the wave that runs at
it, and how often the electron is found behind it.

A ball that is too slow for a hill rolls back, every time. An electron is
described by a wave, and the wave does not stop at the wall: inside it falls
off, and what is left at the far side runs on. The square of the wave's size
gives the chance of finding the electron at a place; each electron is found
whole, on one side or the other. What the wave *is* beyond that is read in
different ways to this day; the page says what is measured and what the theory
predicts, and stops there.

**One energy** (:func:`through`). Schrödinger's equation in one dimension with
a wall of height ``V`` and thickness ``a`` that rises at once has a closed
answer for a wave of one energy ``E``, the share that gets through: ``T = 1/(1 +
V²·sinh²(κa)/(4E(V − E)))``, ``κ = √(2m(V − E))/ħ``, below the wall's top; ``T =
1/(1 + V²·sin²(k₁a)/(4E(E − V)))`` above it, and ``T = 1/(1 + m·a²·V/(2ħ²))`` just
at it (Wikipedia, "Rectangular potential barrier"). For a wall that lets little
through that is nearly ``16·(E/V)·(1 − E/V)·e^(−2κa)`` (OpenStax, *University
Physics* 3, eq. 7.81): each layer lets the same share of what reaches it through
(:func:`layer_share`).

**The packet** (:func:`packet_share`). An electron that is somewhere is no wave
of one energy but a packet of many. The page's is a bell curve, ``σ`` = 1.5 nm
wide (the standard deviation of ``|ψ|²``), so its wave number spreads by
``1/(2σ)``, as Heisenberg's relation has it at the least. The faster parts get
through more easily, so the packet's share is not the one energy's: it is
``T`` averaged over the packet's wave numbers, by the trapezium rule over six
standard deviations each way. Beside it stands which part of that share had
more energy than the wall is high and would have got over it anyway.

**The wave in time** (:func:`begin`, :func:`step`). ``iħ ∂ψ/∂t = −ħ²/(2m) ψ″ +
Vψ`` on 1360 cells of 0.025 nm between two hard ends, by Crank and Nicolson's
rule, ``(1 + iHΔt/2ħ)ψ' = (1 − iHΔt/2ħ)ψ``, every 0.02 fs: a set of equations with
three terms a line, solved by one sweep up and one down. It keeps the sum of
``|ψ|²`` to rounding (van Dijk and Toyama 2007: "the solution is constrained to be
unitary at every time step"). On the grid a wave runs a little too slowly and
falls off a little wrongly in the wall, which costs the share up to a fifth; so
the hop between cells and the wall's height are set such that a wave of the
packet's mean energy has its right length outside and its right fall inside. What
is left is at most 5 % of the share for walls up to half a nanometre
(``test_experiment_tunnel``). Two things more: with a thick wall and an energy
near its top a slow part of the wave is still inside when the run ends, and
below a thousand-millionth the packet's cut-off ends show. The page's figures are
the average above; the run is its picture, and where the electrons are found.

**Finding the electron** (:func:`look`). A place drawn from ``|ψ|²`` as it is at
the end of the run, by a chance number of Mulberry32 from a seed. Every electron is
a new one, sent the same way.

**The ball** (:func:`ball_nm`) that stands for the old physics starts where the
packet's middle does, as fast; it bounces off a wall higher than its energy, stops
at one just as high and crosses a lower one more slowly. **A tennis ball**
(:func:`noughts`): the same ``e^(−2κa)`` for a mass of 58 g, a centimetre too low
for a wall a centimetre thick, as the number of noughts after the point.

**What it leaves out.** The two other dimensions; a wall whose top is not flat, as
the field between a microscope's tip and the metal makes it; the image charge,
the many electrons of a metal and how many places are free for them on the other
side, so the page gives a microscope's *change* with the distance and no current;
the electron's spin and its interaction with anything on the way. How long the
electron takes to cross is disputed, and the page names no such time.
"""

from __future__ import annotations

import cmath
import itertools
import math
from dataclasses import dataclass

__all__ = [
    "BALL_KG",
    "BALL_SHORT_M",
    "BALL_WALL_M",
    "CELLS",
    "CELL_NM",
    "ELECTRON_KG",
    "END_NM",
    "EXHIBIT_SEED",
    "FIRST",
    "G0",
    "HBAR2_M",
    "HBAR_EV_FS",
    "HBAR_J_S",
    "LEAST_EV",
    "LEFT_NM",
    "MOST_EV",
    "MOST_NM",
    "RIGHT_NM",
    "SIGMA_NM",
    "SPREADS",
    "START_NM",
    "STEP_FS",
    "STRIPS",
    "TENTH_NM",
    "Grid",
    "TunnelFigures",
    "Wall",
    "ball_nm",
    "begin",
    "behind",
    "cell_nm",
    "chances",
    "figures",
    "grid",
    "layer_share",
    "look",
    "noughts",
    "packet_share",
    "run",
    "run_steps",
    "speed",
    "step",
    "through",
    "wave_number",
]

#: CODATA 2022: ħ in J·s and in eV·fs, the electron's mass in kg.
HBAR_J_S = 1.054571817e-34
HBAR_EV_FS = 0.6582119569
ELECTRON_KG = 9.1093837139e-31
#: ħ²/m of the electron, in eV·nm² (the factors: 10⁻¹⁵ s a fs, 10¹⁸ nm² a m²).
HBAR2_M = HBAR_J_S * HBAR_EV_FS * 1e-15 / ELECTRON_KG * 1e18

#: The packet: its width (the standard deviation of |ψ|²) and where it starts and
#: is let run to, from the wall's near face, in nm.
SIGMA_NM = 1.5
START_NM = -9.0
END_NM = 9.0
#: The grid: its ends, a cell and a step.
LEFT_NM = -18.0
RIGHT_NM = 16.0
CELL_NM = 0.025
CELLS = 1360
FIRST = 720
STEP_FS = 0.02
#: The average over the packet: how far to each side, in standard deviations, and in how many strips.
SPREADS = 6
STRIPS = 1200
#: The step of thickness the page's figure "a tenth of a nanometre more" takes.
TENTH_NM = 0.1
#: The bounds: energies in eV, the thickness in nm.
LEAST_EV = 1.0
MOST_EV = 10.0
MOST_NM = 1.0

#: The seed of the page's chance: the year of Binnig and Rohrer's first exponential curve.
EXHIBIT_SEED = 1981
#: A tennis ball's mass (the rules allow 56.0 to 59.4 g), and by how much it
#: falls short of the wall's top and how thick that wall is, in m.
BALL_KG = 0.058
BALL_SHORT_M = 0.01
BALL_WALL_M = 0.01
G0 = 9.80665

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Wall:
    """The electron's energy, the wall's height (both eV) and its thickness in
    nm, a whole number of the grid's cells."""

    energy_ev: float = 4.0
    height_ev: float = 5.0
    width_nm: float = 0.5

    def __post_init__(self) -> None:
        for name, value in (("electron's energy", self.energy_ev), ("wall's height", self.height_ev)):
            if not (math.isfinite(value) and LEAST_EV <= value <= MOST_EV):
                raise ValueError(f"the {name} is {LEAST_EV:g} to {MOST_EV:g} eV")
        if not (math.isfinite(self.width_nm) and CELL_NM * 0.999 <= self.width_nm <= MOST_NM * 1.001):
            raise ValueError(f"the wall is {CELL_NM:g} to {MOST_NM:g} nm thick")
        cells = self.width_nm / CELL_NM
        if abs(cells - _whole(cells)) > 1e-6:
            raise ValueError(f"the wall is a whole number of cells of {CELL_NM:g} nm")


@dataclass(frozen=True)
class Grid:
    """What a step needs: the hop between two cells and, cell by cell, the sweep's divisors and factors."""

    hop: complex
    divide: tuple[complex, ...]
    back: tuple[complex, ...]


@dataclass(frozen=True)
class TunnelFigures:
    #: How fast the wave falls off in the wall, 1/nm; none where the energy reaches the top.
    kappa_per_nm: float | None
    #: The share through at exactly this energy, and of the packet.
    share: float
    packet_share: float
    #: Of the packet's share, the part with more energy than the wall is high.
    above: float
    #: How many times less gets through a wall a tenth of a nanometre thicker, at
    #: this energy; none where the energy reaches the top.
    tenth: float | None
    #: The packet's speed in nm/fs, its wavelength in nm, and the length of the run in fs.
    speed_nm_fs: float
    wavelength_nm: float
    run_fs: float


def _whole(x: float) -> int:
    """The nearest whole number, a half up, as the browser rounds."""
    return math.floor(x + 0.5)


def wave_number(energy_ev: float) -> float:
    """``k = √(2mE)/ħ``, in 1/nm; also ``κ`` for the energy that is missing."""
    return math.sqrt(2 * energy_ev / HBAR2_M)


def through(energy_ev: float, height_ev: float, width_nm: float) -> float:
    """The share of a wave of one energy that gets through a wall that rises at once."""
    if not (energy_ev > 0 and height_ev >= 0 and width_nm >= 0):
        raise ValueError("an energy above naught, a wall of naught or more")
    if energy_ev == height_ev:
        return 1 / (1 + width_nm * width_nm * height_ev / (2 * HBAR2_M))
    k = wave_number(abs(height_ev - energy_ev))
    turn = math.sinh(k * width_nm) if energy_ev < height_ev else math.sin(k * width_nm)
    return 1 / (1 + height_ev * height_ev * turn * turn / (4 * energy_ev * abs(height_ev - energy_ev)))


def layer_share(missing_ev: float) -> float:
    """What a layer of a tenth of a nanometre deep in the wall lets through, ``e^(−2κ·0.1 nm)``, for the energy missing."""
    return math.exp(-2 * wave_number(missing_ev) * TENTH_NM)


def packet_share(wall: Wall) -> tuple[float, float]:
    """:func:`through` averaged over the packet's wave numbers, a bell curve
    ``1/(2σ)`` wide, and which part of that comes from waves with more energy
    than the wall is high."""
    middle = wave_number(wall.energy_ev)
    spread = 1 / (2 * SIGMA_NM)
    total = 0.0
    above = 0.0
    weight = 0.0
    for i in range(STRIPS + 1):
        z = SPREADS * (2 * i / STRIPS - 1)
        k = middle + z * spread
        g = math.exp(-z * z / 2) * (0.5 if i in (0, STRIPS) else 1)
        energy = k * k * HBAR2_M / 2
        part = g * through(energy, wall.height_ev, wall.width_nm)
        weight += g
        total += part
        above += part if energy > wall.height_ev else 0
    return total / weight, above / total


def speed(wall: Wall) -> float:
    """``ħk/m`` in nm/fs: the ball's and the packet's middle's."""
    return HBAR2_M / HBAR_EV_FS * wave_number(wall.energy_ev)


def run_steps(wall: Wall) -> int:
    """The steps of a run: as long as the electron would take from start to end with no wall there."""
    return _whole((END_NM - START_NM) / speed(wall) / STEP_FS)


def grid(wall: Wall) -> Grid:
    """The step's equations, their sweep upwards worked out once."""
    k = wave_number(wall.energy_ev) * CELL_NM
    kinetic = wall.energy_ev / (2 * (1 - math.cos(k)))
    q = wave_number(abs(wall.height_ev - wall.energy_ev)) * CELL_NM
    inside = math.cosh(q) if wall.height_ev > wall.energy_ev else math.cos(q)
    height = 2 * kinetic * (inside - math.cos(k))
    half = STEP_FS / (2 * HBAR_EV_FS)
    hop = complex(0, -half * kinetic)
    last = FIRST + _whole(wall.width_nm / CELL_NM)
    divide = []
    back = []
    before = 0j
    for j in range(CELLS):
        own = complex(1, half * (2 * kinetic + (height if FIRST <= j < last else 0)))
        d = 1 / (own - hop * before)
        before = hop * d
        divide.append(d)
        back.append(before)
    return Grid(hop, tuple(divide), tuple(back))


def cell_nm(j: int) -> float:
    """The middle of cell ``j``, from the wall's near face."""
    return LEFT_NM + (j + 0.5) * CELL_NM


def begin(wall: Wall) -> list[complex]:
    """The packet at its start, the sum of ``|ψ|²`` over the cells one."""
    k = wave_number(wall.energy_ev)
    psi = []
    for j in range(CELLS):
        x = cell_nm(j) - START_NM
        psi.append(cmath.rect(math.exp(-((x / (2 * SIGMA_NM)) ** 2)), k * x))
    size = math.sqrt(sum(p.real * p.real + p.imag * p.imag for p in psi))
    return [p / size for p in psi]


def step(g: Grid, psi: list[complex]) -> list[complex]:
    """One step of Crank and Nicolson: ``(1 + iHΔt/2ħ)χ = ψ``, and ``ψ' = 2χ − ψ``."""
    swept = []
    before = 0j
    for p, d in zip(psi, g.divide, strict=True):
        before = (p - g.hop * before) * d
        swept.append(before)
    after = 0j
    out = []
    for p, s, b in zip(reversed(psi), reversed(swept), reversed(g.back), strict=True):
        after = s - b * after
        out.append(2 * after - p)
    out.reverse()
    return out


def run(wall: Wall) -> list[complex]:
    """The packet at the end of its run."""
    g = grid(wall)
    psi = begin(wall)
    for _ in range(run_steps(wall)):
        psi = step(g, psi)
    return psi


def chances(psi: list[complex]) -> list[float]:
    """``|ψ|²`` cell by cell: the chance of finding the electron in each."""
    return [p.real * p.real + p.imag * p.imag for p in psi]


def behind(wall: Wall, found: list[float]) -> float:
    """The chance of finding the electron past the wall's far face."""
    return sum(found[FIRST + _whole(wall.width_nm / CELL_NM) :])


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def look(found: list[float], seed: int, first: int, count: int) -> list[int]:
    """The cells in which ``count`` electrons are found, from the chance numbers ``first`` on."""
    if not (0 <= seed <= _MASK and first >= 0 and count >= 0):
        raise ValueError("a seed of 32 bits, and naught or more electrons")
    sums = list(itertools.accumulate(found))
    cells = []
    for i in range(first, first + count):
        aim = _draw(seed, i) * sums[-1]
        low, high = 0, CELLS - 1
        while low < high:
            middle = (low + high) // 2
            if sums[middle] > aim:
                high = middle
            else:
                low = middle + 1
        cells.append(low)
    return cells


def ball_nm(wall: Wall, t_fs: float) -> float:
    """Where a ball with the electron's energy is, ``t_fs`` after the start."""
    v = speed(wall)
    way = START_NM + v * t_fs
    if way <= 0:
        return way
    if wall.energy_ev < wall.height_ev:
        return -way
    slower = math.sqrt(1 - wall.height_ev / wall.energy_ev)
    if way * slower <= wall.width_nm:
        return way * slower
    return wall.width_nm + way - wall.width_nm / slower


def noughts(mass_kg: float, short_j: float, width_m: float) -> float:
    """How many noughts follow the point in ``e^(−2κa)``: its common logarithm, the sign turned."""
    if not (mass_kg > 0 and short_j > 0 and width_m > 0):
        raise ValueError("a mass, a missing energy and a wall above naught")
    return 2 * math.sqrt(2 * mass_kg * short_j) / HBAR_J_S * width_m / math.log(10)


def figures(wall: Wall) -> TunnelFigures:
    """What the page shows for a wall and an electron."""
    e, v, a = wall.energy_ev, wall.height_ev, wall.width_nm
    share = through(e, v, a)
    packet, above = packet_share(wall)
    return TunnelFigures(
        kappa_per_nm=wave_number(v - e) if v > e else None,
        share=share,
        packet_share=packet,
        above=above,
        tenth=share / through(e, v, a + TENTH_NM) if v > e else None,
        speed_nm_fs=speed(wall),
        wavelength_nm=2 * math.pi / wave_number(e),
        run_fs=run_steps(wall) * STEP_FS,
    )
