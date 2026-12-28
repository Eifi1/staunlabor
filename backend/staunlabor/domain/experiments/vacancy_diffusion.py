"""Atoms that wander through solid metal: how lead atoms hop into empty places of their lattice, how gold atoms slip between them, and how
deep either gets in a given time at a given temperature (the page ``atomhop``).

**How fast** (:func:`figures`). Both diffusion coefficients follow Arrhenius's law, ``D = D₀·e^(−Q/RT)``. Gold in lead: ``D₀ = 5.2·10⁻³ cm²/s``,
``Q = 9230 cal/mol``, measured from 60 to 300 °C (Decker, Melville and Vanfleet, *Phys. Rev. B* 20, 3036, 1979). Lead in lead, by a radioactive
kind of lead: ``D₀ = 0.281 cm²/s``, ``Q = 24 210 cal/mol``, 174 to 322 °C (Nachtrieb and Handler, *J. Chem. Phys.* 23, 1569, 1955). Below those
temperatures the formulas are carried on.

**How deep.** From a source that never runs out, the concentration in the lead is ``c/c₀ = erfc(x/(2√(D·t)))``; ``2√(D·t)`` is the depth the page
names, where 16 % of the concentration at the contact is reached (Wikipedia, "Fick's laws of diffusion"). :attr:`HopFigures.layers` is its mean over
the four slices of lead that W. C. Roberts-Austen cut and assayed after four years (*Proc. R. Soc.* 67, 101, 1900), against the first.

**How often.** A lead atom moves only when a neighbouring place is empty. ``D = f·d²·Γ/6`` gives its hops a second, ``Γ``, with ``d`` the distance of
two neighbours and ``f = 0.7815`` for vacancies in a face-centred cubic lattice (Mehrer and Stolwijk, *Diffusion Fundamentals* 11, 1, 2009).

**The picture** (:func:`picture`) is a flat lattice with one empty place, or with seven gold atoms in the gaps between the lead atoms, one hop after
the other drawn by Mulberry32. It shows the kind of motion, not the real lattice, the real share of empty places or the real pace.

**What it leaves out.** Grain boundaries, along which atoms run faster; the alloys gold and lead form at their contact, and lead going into the gold;
that much gold slows gold down; that most of the gold sits on places of the lattice and only the small part between them moves, which the measured
``D₀`` already contains; the change of ``d`` with the temperature.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: The gas constant, cal/(mol·K), and naught on the Celsius scale, K.
R_CAL = 8.314462618 / 4.184
ZERO_C_K = 273.15
YEAR_S = 365.25 * 86400
#: ``D₀``, cm²/s, and ``Q``, cal/mol.
GOLD = (5.2e-3, 9230.0)
LEAD = (0.281, 24210.0)
#: Two neighbours' distance in lead, cm: the lattice constant, 494.99 pm, over √2; and the correlation factor.
NEIGHBOUR_CM = 494.99e-10 / math.sqrt(2)
CORRELATION = 0.7815
#: Where Roberts-Austen's slices ended, mm from the gold: the first 0.75 mm thick, the others about 2.3 mm.
CUTS_MM = (0.0, 0.75, 3.05, 5.35, 7.65)

#: The page's ends: the temperature, °C (lead melts at 327.46), and the time, years.
CELSIUS = (0.0, 320.0)
YEARS = (0.01, 100.0)

#: The picture's lattice, how many hops it is drawn for, and the gold atoms, one to each gap of the first column.
COLUMNS = 14
ROWS = 8
MOST_HOPS = 2400
GOLD_ATOMS = ROWS - 1
MOST_SEED = 2**32 - 1
WAYS = ("lead", "gold")
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    #: What hops in the picture: ``lead`` into the empty place, or ``gold`` from gap to gap.
    way: str = "lead"
    celsius: float = 18.0
    years: float = 4.0
    #: The picture's draw.
    seed: int = 1896

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError("what hops is lead or gold")
        for name, value, (least, most) in (
            ("the temperature, °C,", self.celsius, CELSIUS),
            ("the time, years,", self.years, YEARS),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the draw is a whole number from 0 to {MOST_SEED}")


def _rate(metal: tuple[float, float], celsius: float) -> float:
    """``D = D₀·e^(−Q/RT)``, cm²/s."""
    return metal[0] * math.exp(-metal[1] / (R_CAL * (celsius + ZERO_C_K)))


def _under(z: float) -> float:
    """``z·erfc z − e^(−z²)/√π``, whose slope is ``erfc z``."""
    return z * math.erfc(z) - math.exp(-z * z) / math.sqrt(math.pi)


def share(x_mm: float, depth_mm: float) -> float:
    """``c/c₀ = erfc(x/(2√(D·t)))`` at ``x``, with ``depth = 2√(D·t)``."""
    if not (x_mm >= 0 and depth_mm > 0):
        raise ValueError("a place in the lead is naught or more from the contact, the depth more than naught")
    return math.erfc(x_mm / depth_mm)


@dataclass(frozen=True)
class HopFigures:
    #: The diffusion coefficients, cm²/s, and how many times as large gold's is.
    gold_cm2_s: float
    lead_cm2_s: float
    ratio: float
    #: ``2√(D·t)``, mm.
    gold_mm: float
    lead_mm: float
    #: How long a lead atom stays in its place on average, s.
    wait_s: float
    #: How long gold takes until ``2√(D·t)`` is 1 mm, s.
    gold_to_mm_s: float
    #: The gold in each of the four slices, against the first.
    layers: tuple[float, ...]


def figures(s: Setup) -> HopFigures:
    """The page's numbers for ``s``."""
    gold, lead = _rate(GOLD, s.celsius), _rate(LEAD, s.celsius)
    seconds = s.years * YEAR_S
    gold_mm, lead_mm = (20 * math.sqrt(rate * seconds) for rate in (gold, lead))
    means = [
        gold_mm * (_under(end / gold_mm) - _under(start / gold_mm)) / (end - start)
        for start, end in itertools.pairwise(CUTS_MM)
    ]
    return HopFigures(
        gold_cm2_s=gold,
        lead_cm2_s=lead,
        ratio=gold / lead,
        gold_mm=gold_mm,
        lead_mm=lead_mm,
        wait_s=CORRELATION * NEIGHBOUR_CM**2 / (6 * lead),
        gold_to_mm_s=0.01 / (4 * gold),
        layers=tuple(mean / means[0] for mean in means),
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _beside(place: int, columns: int, rows: int) -> list[int]:
    """The places left, right, above and below ``place`` that the picture has, counted row by row."""
    column, row = place % columns, place // columns
    near = []
    if column > 0:
        near.append(place - 1)
    if column < columns - 1:
        near.append(place + 1)
    if row > 0:
        near.append(place - columns)
    if row < rows - 1:
        near.append(place + columns)
    return near


@dataclass(frozen=True)
class Picture:
    #: The places of the marked lead atoms, or the gaps of the gold atoms, counted row by row.
    marked: tuple[int, ...]
    #: The empty place; ``None`` in the picture with gold.
    hole: int | None
    #: Where the last hop began and ended; ``None`` before the first and where no gold atom could move.
    last: tuple[int, int] | None
    #: Marked lead atoms in the right half; or the column of the gold atom furthest in, the first being 1.
    far: int


def _lead_picture(seed: int, hops: int) -> Picture:
    """The left half marked, the empty place at the right half's edge; each hop, one of its neighbours moves into it."""
    marked = {place for place in range(COLUMNS * ROWS) if place % COLUMNS < COLUMNS // 2}
    hole = ROWS // 2 * COLUMNS + COLUMNS // 2
    last = None
    for hop in range(hops):
        near = _beside(hole, COLUMNS, ROWS)
        mover = near[int(_draw(seed, hop) * len(near))]
        if mover in marked:
            marked.remove(mover)
            marked.add(hole)
        last = (mover, hole)
        hole = mover
    return Picture(tuple(sorted(marked)), hole, last, sum(place % COLUMNS >= COLUMNS // 2 for place in marked))


def _gold_picture(seed: int, hops: int) -> Picture:
    """Seven gold atoms in the first column of gaps; each hop, one of them moves to a free gap beside it, if there is one."""
    columns, rows = COLUMNS - 1, ROWS - 1
    atoms = [row * columns for row in range(GOLD_ATOMS)]
    last = None
    for hop in range(hops):
        one = int(_draw(seed, 2 * hop) * GOLD_ATOMS)
        free = [gap for gap in _beside(atoms[one], columns, rows) if gap not in atoms]
        last = None
        if free:
            last = (atoms[one], free[int(_draw(seed, 2 * hop + 1) * len(free))])
            atoms[one] = last[1]
    return Picture(tuple(sorted(atoms)), None, last, max(gap % columns for gap in atoms) + 1)


def picture(way: str, seed: int, hops: int) -> Picture:
    """The atoms after ``hops`` hops."""
    if isinstance(hops, bool) or not isinstance(hops, int) or not 0 <= hops <= MOST_HOPS:
        raise ValueError(f"the picture has 0 to {MOST_HOPS} hops")
    return _gold_picture(seed, hops) if way == "gold" else _lead_picture(seed, hops)
