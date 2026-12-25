"""Maxwell's demon: a doorman who sorts molecules, and what his notes cost (the page ``maxwelldemon``).

Two boxes of gas, equally warm, with a small door between them. James Clerk Maxwell imagined in 1867 a "finite being"
that opens the door for fast molecules one way and for slow ones the other: one side grows warm, the other cold,
without work (quoted from his *Theory of Heat*, 1871, in Wikipedia, "Maxwell's demon"). The answer in use today was given
by Rolf Landauer (1961) and Charles Bennett (1982): the doorman must note what he saw, and wiping a note away gives
off at least ``k·T·ln 2`` of heat a bit (:data:`BOLTZMANN`, Wikipedia, "Landauer's principle"; Bérut, Petrosyan and
Ciliberto, *J. Stat. Mech.* 2015, P06015, measured it).

**The gas** (:func:`fresh`, :func:`advance`). Sixty points in a flat box, half on each side; they do not hit one
another, only the walls, so each keeps its speed. Both sides start with the same thirty energies, the middles of
thirty equally likely slices of the exponential law that a flat gas in balance has, in units of ``k·T`` of the start,
scaled so that their mean is 1. Ways and places are drawn (Mulberry32). The upper and lower wall and the partition
reflect like a mirror; from the outer walls a molecule leaves in a drawn direction (the cosine law) at its old speed,
so none runs past the door for ever. Between the walls the motion is exact, taken in steps of :data:`STEP`. A length
is the box's height, a time what a molecule of the energy ½ takes for that height.

**The doorman** (:data:`KEEPERS`). ``demon`` looks at each molecule that comes to the door, lets the fast through to
the right and the slow to the left, and notes one bit, open or shut. Once all are sorted he keeps the door shut and
looks no more. ``you``: the visitor holds the door; each arrival is a note as well. ``open``: nobody looks.

**The accounts** (:func:`figures`). A side's temperature is its mean energy, since a flat gas has ``k·T`` a molecule.
What the sorting is worth is the most work an engine could draw from it with surroundings at the start's temperature,
``W = T₀·ΔS``, with the entropy of an ideal flat gas, ``S = N·k·ln(T/N)`` and what does not change, each side taken as
settled (derived here). The price is ``k·T₀·ln 2`` a note: that of wiping them one by one, each as a full bit. It is not the
least for the whole notebook, since nearly all notes say "turned away".

**What it leaves out.** Molecules in a real gas collide and share their speeds anew all the time. The third dimension:
a gas in space sorted so ends at other temperatures. How the doorman sees, and any cost of that. Notes
written shorter than one bit a look before they are wiped. That a fast wipe costs more.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: k, J/K, exact since 2019.
BOLTZMANN = 1.380649e-23
#: A zeptojoule, J: the page's unit of energy.
ZEPTO = 1e-21
#: Molecules on each side at the start.
EACH = 30
#: The box's half width and the door's height, in heights of the box; the time of one step.
HALF_WIDTH = 1.2
DOOR = 0.25
STEP = 0.01
#: What the page may set: from which energy a molecule counts as fast, in means of the start; the start's temperature, K.
THRESHOLD = (0.5, 2.0)
TEMPERATURE_K = (100.0, 600.0)
MOST_SEED = 9999
KEEPERS = ("demon", "you", "open")
#: The notes kept for the drawing, the last ones.
NOTES = 40
#: Steps after which a run to the end gives up.
MOST_STEPS = 200_000

_MASK = 0xFFFFFFFF
_DRAW = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    #: From which energy on a molecule is fast, in means of the start.
    threshold: float = 1.0
    #: Both sides' temperature at the start, and that of the surroundings, K.
    temperature_k: float = 300.0
    #: Which start is drawn.
    seed: int = 2

    def __post_init__(self) -> None:
        if not THRESHOLD[0] <= self.threshold <= THRESHOLD[1]:
            raise ValueError(f"a molecule counts as fast from {THRESHOLD[0]} to {THRESHOLD[1]} times the mean energy")
        if not TEMPERATURE_K[0] <= self.temperature_k <= TEMPERATURE_K[1]:
            raise ValueError(f"the gas starts at {TEMPERATURE_K[0]:g} to {TEMPERATURE_K[1]:g} K")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass
class Molecule:
    x: float
    y: float
    vx: float
    vy: float
    #: Its energy in means of the start.
    energy: float
    #: −1 left of the partition, +1 right.
    side: int


@dataclass(frozen=True)
class Gas:
    molecules: tuple[Molecule, ...]
    time: float
    #: Mulberry32's state.
    state: int
    #: How often the doorman looked, and his last notes: 1 let through, 0 not.
    looks: int
    notes: tuple[int, ...]


def _draw(state: int) -> tuple[int, float]:
    """Mulberry32: the next state and a draw in ``[0, 1)``."""
    state = (state + _DRAW) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


def _direction(state: int) -> tuple[int, float, float]:
    """Any direction, all alike: a point in the unit circle, drawn again until it is in it."""
    while True:
        state, u = _draw(state)
        state, v = _draw(state)
        a, b = 2 * u - 1, 2 * v - 1
        r = math.sqrt(a * a + b * b)
        if 0.01 < r <= 1:
            return state, a / r, b / r


def energies() -> tuple[float, ...]:
    """The energies of one side's molecules, the slowest first, their mean 1."""
    raw = [-math.log(1 - (i + 0.5) / EACH) for i in range(EACH)]
    mean = sum(raw) / EACH
    return tuple(e / mean for e in raw)


def fresh(setup: Setup) -> Gas:
    """Both sides equally warm, places and directions drawn."""
    state = setup.seed
    molecules: list[Molecule] = []
    for side in (-1, 1):
        for energy in energies():
            state, u = _draw(state)
            state, y = _draw(state)
            state, a, b = _direction(state)
            speed = math.sqrt(2 * energy)
            molecules.append(Molecule(side * HALF_WIDTH * u, y, speed * a, speed * b, energy, side))
    return Gas(tuple(molecules), 0.0, state, 0, ())


def _astray(molecules: tuple[Molecule, ...], threshold: float) -> int:
    """How many are on the wrong side: fast ones left, slow ones right."""
    return sum((m.energy > threshold) != (m.side > 0) for m in molecules)


def advance(gas: Gas, setup: Setup, keeper: str, held: bool, steps: int) -> Gas:
    """The gas ``steps`` steps on. ``held``: whether the visitor holds the door open, read for ``you`` alone."""
    if keeper not in KEEPERS:
        raise ValueError(f"the door is kept by one of {', '.join(KEEPERS)}")
    molecules = tuple(replace(m) for m in gas.molecules)
    state, looks, notes = gas.state, gas.looks, list(gas.notes)
    astray = _astray(molecules, setup.threshold)
    for _ in range(steps):
        for m in molecules:
            x0, y0 = m.x, m.y
            m.x += m.vx * STEP
            m.y += m.vy * STEP
            if m.x * m.side < 0:
                through = False
                if abs(y0 + (m.y - y0) * x0 / (x0 - m.x) - 0.5) < DOOR / 2:
                    # All sorted: the demon keeps the door shut and looks no more.
                    resting = keeper == "demon" and astray == 0
                    wrong = (m.energy > setup.threshold) != (m.side > 0)
                    through = keeper == "open" or (held if keeper == "you" else wrong)
                    if keeper != "open" and not resting:
                        looks += 1
                        notes.append(int(through))
                    if through:
                        m.side = -m.side
                        astray += -1 if wrong else 1
                if not through:
                    m.x, m.vx = -m.x, -m.vx
            elif abs(m.x) > HALF_WIDTH:
                m.x = m.side * 2 * HALF_WIDTH - m.x
                speed = math.sqrt(2 * m.energy)
                state, u = _draw(state)
                across = 2 * u - 1
                m.vx, m.vy = -m.side * speed * math.sqrt(1 - across * across), speed * across
            if m.y < 0:
                m.y, m.vy = -m.y, -m.vy
            elif m.y > 1:
                m.y, m.vy = 2 - m.y, -m.vy
    return Gas(molecules, gas.time + steps * STEP, state, looks, tuple(notes[-NOTES:]))


def to_end(gas: Gas, setup: Setup) -> Gas:
    """The demon at the door until every molecule is on its side."""
    for _ in range(MOST_STEPS // 100):
        if _astray(gas.molecules, setup.threshold) == 0:
            break
        gas = advance(gas, setup, "demon", False, 100)
    return gas


@dataclass(frozen=True)
class Figures:
    left: int
    right: int
    #: The sides' temperatures, K; None where nobody is.
    left_k: float | None
    right_k: float | None
    #: Molecules on the wrong side.
    astray: int
    #: The most work the sorting is worth, the least heat of wiping all notes one by one, and that of one, 10⁻²¹ J.
    worth_zj: float
    price_zj: float
    bit_zj: float


def _worth(molecules: tuple[Molecule, ...]) -> float:
    """``ΔS/k``: by how much the entropy of the gas has fallen."""
    fallen = 0.0
    for side in (-1, 1):
        count, total = 0, 0.0
        for m in molecules:
            if m.side == side:
                count += 1
                total += m.energy
        if count:
            fallen -= count * math.log(total / count * EACH / count)
    # At the start both logarithms are of 1 up to the last digit, which is not worth anything.
    return fallen if fallen > 1e-9 else 0.0


def figures(gas: Gas, setup: Setup) -> Figures:
    """The accounts of this moment."""
    count, warmth = {-1: 0, 1: 0}, {-1: 0.0, 1: 0.0}
    for m in gas.molecules:
        count[m.side] += 1
        warmth[m.side] += m.energy
    unit = BOLTZMANN * setup.temperature_k / ZEPTO
    bit = unit * math.log(2)
    kelvin = {s: setup.temperature_k * warmth[s] / count[s] if count[s] else None for s in (-1, 1)}
    return Figures(
        left=count[-1],
        right=count[1],
        left_k=kelvin[-1],
        right_k=kelvin[1],
        astray=_astray(gas.molecules, setup.threshold),
        worth_zj=unit * _worth(gas.molecules),
        price_zj=bit * gas.looks,
        bit_zj=bit,
    )


def course(setup: Setup) -> tuple[tuple[int, float, float], ...]:
    """The demon's whole run from the start: after so many looks, the worth and the price, 10⁻²¹ J."""
    gas = fresh(setup)
    out = [(0, 0.0, 0.0)]
    for _ in range(MOST_STEPS // 10):
        if _astray(gas.molecules, setup.threshold) == 0:
            break
        before = gas.looks
        gas = advance(gas, setup, "demon", False, 10)
        if gas.looks > before:
            now = figures(gas, setup)
            out.append((gas.looks, now.worth_zj, now.price_zj))
    return tuple(out)
