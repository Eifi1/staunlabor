"""The egg that grows in water (the page ``osmosis``): a bag whose skin lets water
through and dissolved things not, in water, salt water or sugar water.

**The pressure** (:func:`osmotic_bar`). Van 't Hoff: ``Π = c·R·T``, with ``c`` the
dissolved particles in a litre, whatever they are, so a molecule of table salt, which
parts into two ions, counts twice (:func:`particles_mol_l`). OpenStax, *Chemistry 2e*
(2019), §11.4: 0.30 mol/L of glucose at 37 °C, 7.6 atm; van 't Hoff's Nobel lecture
(1901): "with a 1% sugar solution they are equal to no less than 2/3 atm".

**The cell** (:func:`speed`, :func:`run`). Water flows by the difference of the pressures:
``dv/dt = κ·(n/(v − b) − c − P/(R·T))``, with ``v`` the volume as a share of the cell's
own, ``b`` the part of it that takes no share in the osmosis, ``n = c₀·(1 − b)`` the
particles held inside and ``P`` the push of a wall, ``ε·(v − 1)`` beyond the cell's own
size and naught below it. The balance (:func:`balance`) in closed form: without a wall
``v = b + n/c``, and in pure water none at all. Stepped by Runge and Kutta's rule.

**Three cells** (:data:`CELLS`).

* The red blood cell: Mlekoday, Moore and Levitt (J. Gen. Physiol. 81, 1983, 213): 137 µm²
  of skin round 104 µm³, 290 mosmol, water permeability 0.02 cm/s at 23 °C. ``b`` = 0.46
  is their fitted part; what is not water they measured apart, 0.39. It keeps its skin's
  area (assumed), so it can swell until it is a ball, 1.45 times its volume, and then
  bursts: at 4.6 g of salt in a litre. Siqueira et al. (2019, arXiv:1910.03491) studied 71
  people; in a group of 25 of the 45 women, picked in the central range, half of the cells
  burst at 4.2 to 4.7 g, in others lower or higher.
* The leaf cell: Büchner, Zimmermann and Bentrup (Planta 151, 1981, 95) on *Chenopodium
  rubrum*, a goosefoot: 3 to 5 bar of turgor, a wall of 20 to 50 bar, half-time 20 ± 10 s.
  Its 0.2 mol/L are chosen here so that its turgor in water, 4.3 bar with a wall of 30,
  lies in that range; it is no lettuce's measured value. It starts full of water.
* The egg without its shell: its white freezes at −0.45 °C (Smith, J. Exp.
  Biol. 11, 1934, 228), so 0.24 mol/L; a quarter of an egg is not water. Its pace is
  fitted to one egg of a school experiment (Carolina Biological Supply): 75.5 g, and
  110.0 g after 24 hours in distilled water. So that egg checks nothing, and another
  experiment (University of British Columbia) had eggs drink three times as fast.

**What it leaves out.** Strong solutions: ``c·R·T`` is the law of thin ones, 7 % too high
for sea water already, and syrup is far beyond it. That the egg's skin holds small ions
back for a while only, and tears. How the water gets through: that it is not simply
diffusion "from more water to less" is Manning and Kay's subject (J. Gen. Physiol. 155,
2023, e202313332). The layer of still water at the skin, and what a living cell does.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gas constant, L·bar/(mol·K), and 0 °C.
R_BAR = 0.0831446261815324
ZERO_C = 273.15

#: What is dissolved: grams a mole, and the particles one molecule becomes in water.
SOLUTES: dict[str, tuple[float, int]] = {"salt": (58.44, 2), "sugar": (342.30, 1), "glucose": (180.16, 1)}

#: Mlekoday, Moore and Levitt 1983: the red cell's skin, volume, water permeability.
RED_AREA_UM2 = 137.0
RED_VOLUME_UM3 = 104.0
RED_PF_CM_S = 0.02
WATER_CM3_MOL = 18.07
#: Büchner, Zimmermann and Bentrup 1981: the leaf cell's half-time.
LEAF_HALF_S = 20.0
#: The egg: its white's freezing point, water's 1.86 °C a mole in a kilogram, and the school's egg.
EGG_FREEZES_C = 0.45
KF = 1.86
EGG_G = 75.5
EGG_DAY_G = 110.0
DAY_S = 86400.0

#: The bounds: grams in a litre, °C, seconds.
GRAMS_L = (0.0, 120.0)
CELSIUS = (0.0, 40.0)
TIME_S = (0.0, 172800.0)
#: A volume this near the cell's own counts as kept.
KEPT = 0.05
#: The steps of a run and the points of it that are kept.
STEPS = 4000
POINTS = 200


@dataclass(frozen=True)
class Cell:
    """A bag: particles inside, mol/L, the part that takes no share in the osmosis, the
    wall, bar (naught: none), the volume at which it bursts, its pace, L/(mol·s), and
    how long a run lasts."""

    inside_mol_l: float
    dry: float
    wall_bar: float
    burst: float | None
    pace: float
    span_s: float


def _thermal(celsius: float) -> float:
    """``R·T``, L·bar/mol."""
    return R_BAR * (ZERO_C + celsius)


def _walled(cell_mol_l: float, dry: float, wall_bar: float, c: float, celsius: float) -> float:
    """Where a cell pressed against its wall comes to rest: ``e·v² + (c − e − e·b)·v + e·b − c·b − n = 0``."""
    e = wall_bar / _thermal(celsius)
    n = cell_mol_l * (1 - dry)
    half = (c - e - e * dry) / 2
    return (-half + math.sqrt(half * half - e * (e * dry - c * dry - n))) / e


def _red() -> Cell:
    ball = RED_AREA_UM2**1.5 / (6 * math.sqrt(math.pi))
    pace = RED_PF_CM_S * WATER_CM3_MOL * (RED_AREA_UM2 / RED_VOLUME_UM3) * 1e4 / 1000
    return Cell(0.29, 0.46, 0.0, ball / RED_VOLUME_UM3, pace, 10.0)


def _leaf() -> Cell:
    inside, wall = 0.2, 30.0
    full = _walled(inside, 0.0, wall, 0.0, 20.0)
    pace = math.log(2) / LEAF_HALF_S / (inside / full**2 + wall / _thermal(20.0))
    return Cell(inside, 0.0, wall, None, pace, 180.0)


def _egg() -> Cell:
    inside, dry = EGG_FREEZES_C / KF, 0.25
    after = EGG_DAY_G / EGG_G - dry
    pace = (after**2 - (1 - dry) ** 2) / (2 * inside * (1 - dry) * DAY_S)
    return Cell(inside, dry, 0.0, None, pace, 2 * DAY_S)


CELLS: dict[str, Cell] = {"egg": _egg(), "red": _red(), "leaf": _leaf()}


@dataclass(frozen=True)
class Bath:
    """A cell in a glass: what is dissolved in the water, how much, how warm, for how long."""

    cell: str = "egg"
    solute: str = "salt"
    grams_l: float = 0.0
    celsius: float = 20.0
    time_s: float = 0.0

    def __post_init__(self) -> None:
        if self.cell not in CELLS:
            raise ValueError(f"the cell is one of {', '.join(CELLS)}")
        if self.solute not in SOLUTES:
            raise ValueError(f"the water holds one of {', '.join(SOLUTES)}")
        for value, (low, high), what in (
            (self.grams_l, GRAMS_L, "grams in a litre"),
            (self.celsius, CELSIUS, "°C"),
            (self.time_s, TIME_S, "seconds"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the glass takes {low:g} to {high:g} {what}")


@dataclass(frozen=True)
class OsmosisFigures:
    """What the page shows: particles and pressure outside and inside at the start, bar;
    the volume at the start, now and in balance (none: it never comes to rest), as shares of
    the cell's own; the wall's push now and in balance; half-time near the balance; the
    grams a litre as strong as the cell, and those at which it bursts; when it burst."""

    outside_mol_l: float
    outside_bar: float
    inside_bar: float
    start: float
    now: float
    balance: float | None
    turgor_bar: float
    turgor_end_bar: float
    half_s: float | None
    same_g_l: float
    burst_g_l: float | None
    burst_s: float | None
    outcome: str


def particles_mol_l(solute: str, grams_l: float) -> float:
    """Dissolved particles in a litre: ``i·m/M``."""
    grams_mol, parts = SOLUTES[solute]
    return parts * grams_l / grams_mol


def osmotic_bar(mol_l: float, celsius: float) -> float:
    """Van 't Hoff's pressure of so many dissolved particles in a litre."""
    return mol_l * _thermal(celsius)


def turgor_bar(cell: Cell, v: float) -> float:
    """The wall's push on a cell of volume ``v``: none until it lies against it."""
    return cell.wall_bar * max(0.0, v - 1)


def _inside(cell: Cell, v: float) -> float:
    return cell.inside_mol_l * (1 - cell.dry) / (v - cell.dry)


def speed(cell: Cell, c: float, celsius: float, v: float) -> float:
    """``dv/dt``: the pressure inside, less that outside and the wall's."""
    return cell.pace * (_inside(cell, v) - c - turgor_bar(cell, v) / _thermal(celsius))


def balance(cell: Cell, c: float, celsius: float) -> float | None:
    """The volume at which no more water flows; ``None``: it swells without end."""
    if c >= cell.inside_mol_l or (cell.wall_bar == 0 and c > 0):
        return cell.dry + cell.inside_mol_l * (1 - cell.dry) / c
    if cell.wall_bar == 0:
        return None
    return _walled(cell.inside_mol_l, cell.dry, cell.wall_bar, c, celsius)


def start_volume(cell: Cell, celsius: float) -> float:
    """A cell with a wall starts full of water, the others at their own size."""
    if cell.wall_bar == 0:
        return 1.0
    return _walled(cell.inside_mol_l, cell.dry, cell.wall_bar, 0.0, celsius)


def run(bath: Bath) -> tuple[list[float], float | None]:
    """The volume at :data:`POINTS` + 1 even moments of the cell's span, and when it burst."""
    cell = CELLS[bath.cell]
    c = particles_mol_l(bath.solute, bath.grams_l)
    h = cell.span_s / STEPS
    v = start_volume(cell, bath.celsius)
    burst: float | None = None
    points = [v]
    for step in range(1, STEPS + 1):
        if burst is None:
            k1 = speed(cell, c, bath.celsius, v)
            k2 = speed(cell, c, bath.celsius, v + h / 2 * k1)
            k3 = speed(cell, c, bath.celsius, v + h / 2 * k2)
            k4 = speed(cell, c, bath.celsius, v + h * k3)
            v += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            if cell.burst is not None and v >= cell.burst:
                v, burst = cell.burst, step * h
        if step % (STEPS // POINTS) == 0:
            points.append(v)
    return points, burst


def volume_at(cell: Cell, points: list[float], time_s: float) -> float:
    """The volume at a moment, straight between two points of a run; after it, its last."""
    at = min(time_s / cell.span_s, 1.0) * POINTS
    k = min(int(at), POINTS - 1)
    return points[k] + (at - k) * (points[k + 1] - points[k])


def _outcome(cell: Cell, end: float | None) -> str:
    if cell.wall_bar > 0:
        return "crisp" if end is not None and end > 1 else "limp"
    if cell.burst is not None and (end is None or end >= cell.burst):
        return "bursts"
    if end is None:
        return "endless"
    if abs(end - 1) < KEPT:
        return "keeps"
    return "swells" if end > 1 else "shrinks"


def figures(bath: Bath) -> OsmosisFigures:
    """The page's figures for a glass and a moment."""
    cell = CELLS[bath.cell]
    c = particles_mol_l(bath.solute, bath.grams_l)
    grams_mol, parts = SOLUTES[bath.solute]
    points, burst = run(bath)
    now = volume_at(cell, points, bath.time_s)
    end = balance(cell, c, bath.celsius)
    outcome = _outcome(cell, end)
    half = None
    if end is not None and outcome != "bursts":
        wall = cell.wall_bar / _thermal(bath.celsius) if end > 1 else 0.0
        half = math.log(2) / (cell.pace * (_inside(cell, end) / (end - cell.dry) + wall))
    burst_g_l = None if cell.burst is None else _inside(cell, cell.burst) * grams_mol / parts
    return OsmosisFigures(
        outside_mol_l=c,
        outside_bar=osmotic_bar(c, bath.celsius),
        inside_bar=osmotic_bar(_inside(cell, points[0]), bath.celsius),
        start=points[0],
        now=now,
        balance=None if outcome == "bursts" else end,
        turgor_bar=turgor_bar(cell, now),
        turgor_end_bar=0.0 if end is None else turgor_bar(cell, end),
        half_s=half,
        same_g_l=cell.inside_mol_l * grams_mol / parts,
        burst_g_l=burst_g_l,
        burst_s=burst,
        outcome=outcome,
    )
