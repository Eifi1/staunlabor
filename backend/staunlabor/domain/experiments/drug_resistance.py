"""The one that is left (the page ``resistance``): where the bacteria come from
that a drug does not kill.

Salvador Luria and Max Delbrück grew many small cultures of *Escherichia coli*
side by side, each from a few cells, and then gave every one a virus that kills
the bacterium (*Genetics* 28, 491, 1943). If the virus made survivors, every
culture would have about as many; if they had been there before, a culture whose
mutant came early would have a whole family of them. The paper itself could not be
opened (its free copies stand behind a bot check), so its experiment 23 is taken
from two papers that use it: Zheng (*J. Microbiol. Biol. Educ.* 25, e00161-23,
2024) has its 87 cultures, 29 of them without a mutant, and its 2.4·10⁸ cells
(:data:`CULTURES`, :data:`LD_EMPTY`, :data:`LD_CELLS`); Holmes, Ghafari, Abbas,
Saravanan and Nemenman (*Phys. Biol.* 14, 055004, 2017, arXiv:1701.05627) draw its
cultures by the number of survivors, read off the points of their figure 5
(:data:`LD_BINS`; the counts add up to 87), and reckon with 135 cells at the start
(:data:`START_CELLS`).

**The model** is Lea and Coulson's (1949), as Zheng (*Math. Biosci.* 162, 1, 1999)
writes it: the culture grows from ``N₀`` to ``N`` by doubling, every new cell turns
resistant with the chance ``μ``, and a resistant one's offspring are resistant and
multiply as fast, each at its own random moments. So a culture has a Poisson number
of mutations of mean ``m = μ(N − N₀)`` (:func:`mutations`); a mutation falls when the
culture had the share ``u`` of its last size, ``u`` even between ``N₀/N`` and 1, and
its family is then ``k`` with the chance ``u(1 − u)^(k−1)``. The dice are
Mulberry32's from a seed (:func:`grow`). A family is read at any moment of the growth
from one and the same throw (:func:`family`): right at each moment by itself, and it
never shrinks. Without a throw, the distribution of the survivors is built up family
by family (:func:`distribution`), and its mean and variance are closed forms.

**The other story**, that the drug makes the resistant, has every one of the ``N``
cells turn with the same chance ``μ`` as the drug comes: the same throw, the same
number of mutations, but each leaves one survivor only (:func:`survivors`), and the
counts are a Poisson's.

**Two drugs at once** (:func:`both_drugs`): a cell is proof against one with the share
``μ·ln(N/N₀)`` in the mean, against both with its square if the two mutations have
nothing to do with one another (derived).

Left out: that the drug takes time and leaves some sensitive cells alive; that a
resistant cell may grow more slowly; cells that die; genes for resistance handed over
from one bacterium to another; mutations that help against several drugs at once.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

#: Luria and Delbrück's experiment 23: its cultures, those without a survivor, the cells in each.
CULTURES = 87
LD_EMPTY = 29
LD_CELLS = 2.4e8
#: The cells a culture starts from, as Holmes et al. take it.
START_CELLS = 135.0
#: The bins the survivors are counted in, by the least number of each: 0, 1, 2, 3–5,
#: 6–20, 21–100, 101–500 and more.
BINS = (0, 1, 2, 3, 6, 21, 101, 501)
#: Experiment 23's cultures in those bins, after Holmes et al.'s figure 5.
LD_BINS = (29, 17, 4, 8, 11, 12, 6, 0)

#: A bacterium's doubling at its fastest, in minutes.
DOUBLING_MIN = 20.0
#: How far the distribution is worked out, one by one.
MOST_COUNTED = 1_000
LEAST_RATE, MOST_RATE = 1e-11, 1e-6
LEAST_CELLS, MOST_CELLS = 1e5, 1e10
MOST_MEAN = 100.0
#: More mutations than any throw gives at a mean of a hundred.
MOST_MUTATIONS = 300
#: The page's rate at the start, Zheng's from experiment 23, and its dice: the year of the paper.
EXHIBIT_RATE = 4.58e-9
EXHIBIT_SEED = 1943

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5
#: Throws a culture may use: its number of mutations, then two for each.
_STRIDE = 2 * MOST_MUTATIONS + 1


@dataclass(frozen=True)
class Culture:
    """The cultures of a tray, all alike."""

    #: μ: the chance that a new cell is resistant.
    rate: float = EXHIBIT_RATE
    #: N: the cells in each when the drug comes.
    cells: float = LD_CELLS

    def __post_init__(self) -> None:
        if not (math.isfinite(self.rate) and LEAST_RATE <= self.rate <= MOST_RATE):
            raise ValueError("one cell in a million to one in a hundred thousand million turns resistant")
        if not (math.isfinite(self.cells) and LEAST_CELLS <= self.cells <= MOST_CELLS):
            raise ValueError("a culture grows to between a hundred thousand and ten thousand million cells")
        if self.mutations > MOST_MEAN:
            raise ValueError("a culture has a hundred mutations at most in the mean")

    @property
    def mutations(self) -> float:
        """m = μ(N − N₀): a culture's mutations in the mean."""
        return self.rate * (self.cells - START_CELLS)

    @property
    def doublings(self) -> float:
        """How often the culture doubles from ``N₀`` to ``N``."""
        return math.log2(self.cells / START_CELLS)


@dataclass(frozen=True)
class Mutation:
    #: The doubling, from 0, in which it fell.
    born: float
    #: The throw its family's size is read from.
    luck: float


@dataclass(frozen=True)
class Tally:
    """A tray counted after the drug."""

    #: The cultures by :data:`BINS`.
    bins: tuple[int, ...]
    empty: int
    most: int
    mean: float
    #: The variance over the mean, or ``None`` where nobody is left.
    spread: float | None
    #: The rate worked out from the empty dishes, or ``None`` where all or none are empty.
    rate: float | None


@dataclass(frozen=True)
class ResistanceFigures:
    #: m, and the doublings of a culture.
    mutations: float
    doublings: float
    #: The share of cultures nobody survives in.
    empty: float
    #: The survivors of a culture in the mean, their variance, and the count half the cultures stay at or under
    #: (``None`` past :data:`MOST_COUNTED`).
    mean: float
    variance: float
    median: int | None
    #: The cells of a culture proof against two drugs, in the mean.
    both: float
    #: The doublings from one survivor back to ``N``, and the hours they take at the fastest.
    refill: float
    refill_h: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def mutations(c: Culture, throw: float) -> int:
    """The Poisson number of a culture's mutations for one throw in [0, 1)."""
    term = math.exp(-c.mutations)
    total, k = term, 0
    while throw >= total and k < MOST_MUTATIONS:
        k += 1
        term *= c.mutations / k
        total += term
    return k


def grow(c: Culture, seed: int) -> tuple[tuple[Mutation, ...], ...]:
    """Every culture's mutations: how many, when each fell and its family's throw."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    least = START_CELLS / c.cells
    tray = []
    for i in range(CULTURES):
        at = i * _STRIDE
        tray.append(
            tuple(
                Mutation(
                    born=c.doublings + math.log2(least + (1 - least) * _draw(seed, at + 1 + 2 * j)),
                    luck=_draw(seed, at + 2 + 2 * j),
                )
                for j in range(mutations(c, _draw(seed, at)))
            )
        )
    return tuple(tray)


def family(m: Mutation, doubling: float) -> int:
    """How many a mutation's family counts at ``doubling``: none before it fell."""
    if doubling < m.born:
        return 0
    share = 2.0 ** (m.born - doubling)
    if share >= 1:
        return 1
    return 1 + math.floor(math.log1p(-m.luck) / math.log1p(-share))


def present(tray: tuple[tuple[Mutation, ...], ...], doubling: float) -> tuple[int, ...]:
    """The resistant cells in each culture at ``doubling`` of its growth."""
    return tuple(sum(family(m, doubling) for m in culture) for culture in tray)


def survivors(c: Culture, tray: tuple[tuple[Mutation, ...], ...], before: bool) -> tuple[int, ...]:
    """Who is left in each culture when the drug has come: with ``before`` the
    families of the mutations that fell as it grew, else one for each mutation,
    made by the drug."""
    if not before:
        return tuple(len(culture) for culture in tray)
    return present(tray, c.doublings)


def rate_from_empty(empty: int, cultures: int, cells: float) -> float | None:
    """Luria and Delbrück's rate from the cultures without a survivor, ``−ln(empty/cultures)/N``."""
    if not 0 <= empty <= cultures or cultures < 1:
        raise ValueError("no more cultures are empty than there are")
    if empty in (0, cultures):
        return None
    return -math.log(empty / cultures) / cells


def _bin_of(count: int) -> int:
    return max(i for i, least in enumerate(BINS) if count >= least)


def tally(c: Culture, counts: tuple[int, ...]) -> Tally:
    """A tray's survivors counted."""
    n = len(counts)
    bins = [0] * len(BINS)
    for k in counts:
        bins[_bin_of(k)] += 1
    mean = sum(counts) / n
    variance = sum((k - mean) ** 2 for k in counts) / (n - 1)
    return Tally(
        bins=tuple(bins),
        empty=bins[0],
        most=max(counts),
        mean=mean,
        spread=variance / mean if mean > 0 else None,
        rate=rate_from_empty(bins[0], n, c.cells),
    )


def distribution(c: Culture, before: bool, most: int = MOST_COUNTED) -> tuple[float, ...]:
    """The chance of 0, 1, … ``most`` survivors in a culture. A family counts ``j``
    with the chance ``a^(j−1)/j − a^j/(j+1)``, ``a = 1 − N₀/N``; the sum over a
    Poisson number of families is built up from ``p₀ = e^(−m)`` by
    ``p_n = (m/n)·Σ j·q_j·p_(n−j)``. Made by the drug, every family is one."""
    if not 1 <= most <= MOST_COUNTED:
        raise ValueError(f"the distribution is worked out up to {MOST_COUNTED}")
    m = c.mutations
    p = [math.exp(-m)]
    if not before:
        for n in range(1, most + 1):
            p.append(p[-1] * m / n)
        return tuple(p)
    a = 1 - START_CELLS / c.cells
    jq = [0.0]
    power = 1.0
    for j in range(1, most + 1):
        jq.append(power * (1 - a * j / (j + 1)))
        power *= a
    for n in range(1, most + 1):
        total = 0.0
        for j in range(1, n + 1):
            total += jq[j] * p[n - j]
        p.append(m * total / n)
    return tuple(p)


def expected_bins(p: tuple[float, ...]) -> tuple[float, ...]:
    """The share of cultures the model has in each of :data:`BINS`."""
    if len(p) <= BINS[-1]:
        raise ValueError("the distribution must reach the last bin")
    inner = [sum(p[a:b]) for a, b in itertools.pairwise(BINS)]
    return (*inner, max(0.0, 1 - sum(inner)))


def both_drugs(c: Culture, before: bool) -> float:
    """The cells of a culture proof against two drugs in the mean: ``N·(μ·ln(N/N₀))²``,
    or ``N·μ²`` where the drugs themselves make them."""
    share = c.rate * math.log(c.cells / START_CELLS) if before else c.rate
    return c.cells * share**2


def figures(c: Culture, before: bool) -> ResistanceFigures:
    """What the page states of the cultures, without a throw."""
    m = c.mutations
    log = math.log(c.cells / START_CELLS)
    total, median = 0.0, None
    for k, share in enumerate(distribution(c, before)):
        total += share
        if total >= 0.5:
            median = k
            break
    mean = c.rate * c.cells * log if before else m
    refill = math.log2(c.cells)
    return ResistanceFigures(
        mutations=m,
        doublings=c.doublings,
        empty=math.exp(-m),
        mean=mean,
        variance=2 * c.rate * c.cells * (c.cells / START_CELLS - 1) - mean if before else m,
        median=median,
        both=both_drugs(c, before),
        refill=refill,
        refill_h=refill * DOUBLING_MIN / 60,
    )
