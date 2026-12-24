"""Antibodies: cells that each carry one key cut at random, a germ nobody planned for, and the copies made of the one
key that fits (the page ``antibody``).

**The key** (:func:`cell`). A B cell carries one sort of antibody ("each B cell can produce antibodies containing only
one kind of variable chain", Wikipedia's "Antibody"). Its gene is put together by chance from pieces: one V, one D and
one J for the heavy chain, one V and one J for the light one, kappa or lambda. VBASE counts the pieces of a human that
work: 51, 25 and 6; 40 and 5; 31 and 4, "the known maximum number". That gives 2 478 600 combinations
(:data:`COMBINATIONS`), derived: the source gives the counts, not the product. Where pieces meet, letters are lost and
added at random, which "accounts for most of the diversity" (Altan-Bonnet, Mora and Walczak 2020). Nobody can compute
the shape from the letters, so the model draws the shape at random too: a key of ``cuts`` cuts, each of
:data:`DEPTHS` depths, all equally likely. It fits if every cut is as deep as the germ's.

**The chance** (:func:`fit_chance`). Five cuts of ten depths fit once in 10⁵, which is what the same review gives for a
random receptor and a random antigen ("thought to be around 10⁻⁵"); the five and the ten are this model's, chosen for
that. That none of ``n`` cells fits has the chance ``(1 − p)ⁿ ≈ e^(−pn)`` (:func:`none_chance`; the review's equation 44).

**The draws** (:func:`first_fit`, :func:`fits_among`). Every cell shown is drawn: the site's mulberry32
(``stroop_effect.draw``) from the germ's seed, its draw 0 the germ's lock, draws ``2k − 1`` and ``2k`` the key and the
pieces of cell ``k``, so any cell can be asked for without those before it.

**The copies** (:func:`days_to`). The cell that fits divides, all its daughters too: ``N = N₀·2^(t/T)``. The time ``T``
is 4 to 8 hours for B cells dividing fast (Pape and others 2003). How many cells are enough is set by the reader, a
million at first: assumed. At a second meeting ``memory`` times as many fitting cells are waiting: assumed as well.

**What it leaves out.** That a key may fit more or less well; that a germ has many places to grip; that cells which
grip the own body are removed; that not every piece is taken equally often; the day or so before the first division,
the help of T cells, cells that die or stop dividing and turn into factories for antibodies; the improvement of the keys
by mutation and choice, some thousandfold in binding (the same review); so the days are the shortest possible, not a
forecast.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The pieces that work, VBASE's counts for a human: V, D and J of the heavy chain, V and J of kappa and of lambda.
HEAVY = (51, 25, 6)
KAPPA = (40, 5)
LAMBDA = (31, 4)
#: Heavy chains, light chains, and pairs of them, from the pieces alone.
HEAVY_CHAINS = HEAVY[0] * HEAVY[1] * HEAVY[2]
LIGHT_CHAINS = KAPPA[0] * KAPPA[1] + LAMBDA[0] * LAMBDA[1]
COMBINATIONS = HEAVY_CHAINS * LIGHT_CHAINS
#: The depths a cut can have.
DEPTHS = 10
#: B cells in the blood, the lower end of Georgiou and others' "2-4 × 10⁹".
BLOOD_CELLS = 2e9
#: The bounds: cuts in a key, hours a division takes, cells that are enough, times as many at the second meeting.
CUTS = (3, 6)
DIVISION_H = (4.0, 24.0)
NEEDED = (1e4, 1e9)
MEMORY = (1.0, 1000.0)
#: The most cells drawn for one germ.
MOST_CELLS = 20_000_000
#: The first germ of the page.
GERM = 20

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: The cuts of a key.
    cuts: int = 5
    #: T: the time from one division to the next, hours.
    division_h: float = 8.0
    #: M: how many fitting cells are enough (assumed).
    needed: float = 1e6
    #: k: how many times as many fitting cells wait at the second meeting (assumed).
    memory: float = 100.0

    def __post_init__(self) -> None:
        if isinstance(self.cuts, bool) or not isinstance(self.cuts, int) or not CUTS[0] <= self.cuts <= CUTS[1]:
            raise ValueError("a key has 3 to 6 cuts")
        if not DIVISION_H[0] <= self.division_h <= DIVISION_H[1]:
            raise ValueError("a division takes 4 to 24 hours")
        if not NEEDED[0] <= self.needed <= NEEDED[1]:
            raise ValueError("ten thousand to a thousand million cells are enough")
        if not MEMORY[0] <= self.memory <= MEMORY[1]:
            raise ValueError("1 to 1000 times as many cells wait at the second meeting")


def _seeded(germ: int) -> None:
    if isinstance(germ, bool) or not isinstance(germ, int) or not 0 <= germ <= _MASK:
        raise ValueError("a germ is a whole number of 32 bits")


def _counted(cells: int) -> None:
    if isinstance(cells, bool) or not isinstance(cells, int) or not 0 <= cells <= MOST_CELLS:
        raise ValueError(f"naught to {MOST_CELLS} whole cells")


def _cut(number: int, cuts: int) -> list[int]:
    """A key's number as the depths of its cuts, the first cut first."""
    return [number // DEPTHS**place % DEPTHS for place in reversed(range(cuts))]


def lock(cuts: int, germ: int) -> list[int]:
    """The depths a key must have to fit the germ."""
    _seeded(germ)
    return _cut(math.floor(draw(germ, 0) * DEPTHS**cuts), cuts)


@dataclass(frozen=True)
class Cell:
    #: The depths of its key's cuts, and how many of them are the germ's.
    key: list[int]
    same: int
    fits: bool
    #: Which pieces, counted from 1: V, D, J of the heavy chain; the light chain's sort, its V and its J.
    heavy: list[int]
    light: str
    light_pieces: list[int]


def cell(cuts: int, germ: int, k: int) -> Cell:
    """Cell number ``k``, from 1: its key and the pieces its gene is made of."""
    _counted(k)
    wanted = lock(cuts, germ)
    key = _cut(math.floor(draw(germ, 2 * k - 1) * DEPTHS**cuts), cuts)
    same = sum(a == b for a, b in zip(key, wanted, strict=True))
    chain, light = divmod(math.floor(draw(germ, 2 * k) * COMBINATIONS), LIGHT_CHAINS)
    vd, j = divmod(chain, HEAVY[2])
    v, d = divmod(vd, HEAVY[1])
    kappas = KAPPA[0] * KAPPA[1]
    is_kappa = light < kappas
    lv, lj = divmod(light, KAPPA[1]) if is_kappa else divmod(light - kappas, LAMBDA[1])
    return Cell(key, same, same == cuts, [v + 1, d + 1, j + 1], "kappa" if is_kappa else "lambda", [lv + 1, lj + 1])


def first_fit(cuts: int, germ: int) -> int | None:
    """The number of the first cell whose key fits, ``None`` if there is none among :data:`MOST_CELLS`."""
    _seeded(germ)
    keys = DEPTHS**cuts
    wanted = math.floor(draw(germ, 0) * keys)
    for k in range(1, MOST_CELLS + 1):
        if math.floor(draw(germ, 2 * k - 1) * keys) == wanted:
            return k
    return None


def fits_among(cuts: int, germ: int, cells: int) -> int:
    """How many of the first ``cells`` cells carry a key that fits."""
    _seeded(germ)
    _counted(cells)
    keys = DEPTHS**cuts
    wanted = math.floor(draw(germ, 0) * keys)
    return sum(math.floor(draw(germ, 2 * k - 1) * keys) == wanted for k in range(1, cells + 1))


def fit_chance(cuts: int) -> float:
    """``p = 1/10^c``: the chance that a key cut at random fits."""
    return 1 / DEPTHS**cuts


def none_chance(cuts: int, cells: float) -> float:
    """``(1 − p)ⁿ``: the chance that none of ``cells`` random keys fits."""
    if not (math.isfinite(cells) and cells >= 0):
        raise ValueError("naught or more cells")
    return math.exp(cells * math.log1p(-fit_chance(cuts)))


def cells_for(cuts: int, chance: float) -> int:
    """The fewest cells of which at least one fits with ``chance``."""
    if not 0 < chance < 1:
        raise ValueError("a chance between naught and one")
    return math.ceil(math.log1p(-chance) / math.log1p(-fit_chance(cuts)))


def days_to(setup: Setup, start: float) -> float:
    """``T·log₂(M/N₀)`` in days: until ``start`` fitting cells have become enough."""
    return setup.division_h / 24 * math.log2(setup.needed / start)


def clone(setup: Setup, start: float, days: float) -> float:
    """``N₀·2^(t/T)``: the fitting cells after ``days``."""
    if not (math.isfinite(days) and days >= 0):
        raise ValueError("naught or more days")
    return start * 2 ** (24 * days / setup.division_h)


@dataclass(frozen=True)
class AntibodyFigures:
    #: p, and the different keys there are.
    chance: float
    keys: float
    #: The cells of which one fits in half of all cases, and in 99 of 100.
    half_cells: int
    sure_cells: int
    #: How many of the blood's B cells would fit, all keys drawn afresh.
    blood_fits: float
    #: log₂ M: the divisions from one cell to enough, and the days; the days at the second meeting, and those saved.
    doublings: float
    first_days: float
    second_days: float
    saved_days: float


def figures(setup: Setup) -> AntibodyFigures:
    """The page's numbers for ``setup``."""
    chance = fit_chance(setup.cuts)
    first, second = days_to(setup, 1.0), days_to(setup, setup.memory)
    return AntibodyFigures(
        chance=chance,
        keys=float(DEPTHS**setup.cuts),
        half_cells=cells_for(setup.cuts, 0.5),
        sure_cells=cells_for(setup.cuts, 0.99),
        blood_fits=chance * BLOOD_CELLS,
        doublings=math.log2(setup.needed),
        first_days=first,
        second_days=second,
        saved_days=first - second,
    )


@dataclass(frozen=True)
class Moment:
    #: The cell looked at last, ``None`` before the first; how many of the cells so far fit; the chance that none does.
    cell: Cell | None
    fits: int
    none: float
    #: The cells grown from one, and from those waiting at a second meeting.
    first: float
    second: float


def moment(setup: Setup, germ: int, cells: int, days: float) -> Moment:
    """What the page says after ``cells`` cells drawn, and ``days`` after a fitting cell met the germ."""
    return Moment(
        cell=cell(setup.cuts, germ, cells) if cells else None,
        fits=fits_among(setup.cuts, germ, cells),
        none=none_chance(setup.cuts, cells),
        first=clone(setup, 1.0, days),
        second=clone(setup, setup.memory, days),
    )
