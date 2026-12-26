"""A bump in the data (the page ``databump``): how a particle that nobody can see is found by counting.

Some particles fall apart at once into two flashes of light. The flashes' energies and the angle between them give back the
mass they came from, ``M² = 2·E₁·E₂·(1 − cos θ)`` (English Wikipedia, "Invariant mass"; units with c = 1). Most pairs of
flashes come from something else and have any mass, so a count over the mass falls smoothly. Those of the particle pile up at
one place. The page plays the search in which the Higgs boson was seen that way.

**The numbers** are the ATLAS collaboration's of summer 2012 (Phys. Lett. B 716, 1, arXiv:1207.7214), table 4, 2011 and 2012
together: 59,039 pairs between 100 and 160 GeV, 190.1 of them expected from a Higgs boson of 126.5 GeV, smeared by the
detector with ``σ = 1.6 GeV``. That much data is ``data = 1`` here; half as much holds half as many of both.

**The falling ground** (:func:`background`) is ``e^{−(m − 100)/43}``: the 43 GeV are read off the paper's figure 4(a), where the
count falls from some 3650 to 950 per 2 GeV. ATLAS fitted ten groups of pairs with curves of their own.

**The collisions** (:func:`collect`). A bin's count is Poisson's, with the ground's and the particle's expected number as its
mean. The data come in slices of a tenth, a hundred of them, so that more data keep what was there before. A draw is
Mulberry32's (galton's generator, written again here, so that a change there unchecks nothing), turned into a count by the
sums of the Poisson chances, which are built outwards from the likeliest count.

**The search** (:func:`look`). A window 4 GeV wide, about as wide as the smeared peak at half its height, goes over the whole
range in half GeV. With ``n`` pairs in it and ``b`` expected from the ground, its significance is
``Z = √(2·(n·ln(n/b) + b − n))`` (Cowan, Cranmer, Gross, Vitells, arXiv:1007.1727, eq. 96), naught where there is no excess. The
strongest window is what the page shows. The ground is taken as known.

**Looking everywhere** (:func:`empty_searches`). A thousand searches without a particle, each with ``data = 1``: how strong the
strongest bump of each is. That is the "straightforward way" of Gross and Vitells (arXiv:1005.1891) to see how often chance
alone makes a bump somewhere.

**What it leaves out**: how the detector sees a flash and what counts as one; the uncertainty of the ground and of the energies;
the ten groups of pairs, some of which show the particle better; the other ways the Higgs boson falls apart, which ATLAS
combined with this one; the peak's tails.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass
from itertools import accumulate

#: ATLAS, table 4: the pairs counted from 100 to 160 GeV, those expected of the particle, and the peak's σ, GeV.
PAIRS = 59_039
EXTRA = 190.1
SMEAR_GEV = 1.6
#: The range of masses, GeV, and over how many GeV the ground falls to 1/e (read off figure 4(a)).
RANGE_GEV = (100.0, 160.0)
FALL_GEV = 43.0
#: A bin is half a GeV wide; the window is eight bins, 4 GeV.
BIN_GEV = 0.5
BINS = 120
WINDOW = 8
#: The data come in tenths of what ATLAS had in summer 2012, up to ten times as much.
SLICES_PER_DATA = 10
SLICES = 100
#: What a setup may be.
DATA = (0.1, 10.0)
STRENGTH = (0.0, 2.0)
MASS_GEV = (110.0, 150.0)
MOST_SEED = 4_294_967_295
#: What physicists call a hint and a discovery, in sigma.
HINT = 3.0
DISCOVERY = 5.0
#: The searches without a particle, and the seed they are drawn from.
SEARCHES = 1000
SEARCHES_SEED = 1964

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    #: How much was collected; 1 is ATLAS's summer of 2012.
    data: float = 1.0
    #: How often the particle comes up: 1 as the theory expects, 0 never.
    strength: float = 1.0
    #: Where it hides.
    mass_gev: float = 126.5
    #: The draw (picked: at the start the strongest bump is chance's).
    seed: int = 8

    def __post_init__(self) -> None:
        _between(self.data, DATA, "the data are a tenth to ten times those of 2012")
        _between(self.strength, STRENGTH, "the particle is 0 to 2 times as frequent as expected")
        _between(self.mass_gev, MASS_GEV, "the particle's mass is 110 to 150 GeV")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= MOST_SEED):
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class Look:
    """The strongest bump of one amount of data."""

    #: The window's middle, GeV.
    at_gev: float
    #: The pairs in it, and those expected from the ground.
    seen: int
    ground: float
    #: Its significance, sigma.
    sigma: float


@dataclass(frozen=True)
class BumpFigures:
    #: All pairs so far.
    pairs: int
    #: How many of them are expected of the particle.
    extra: float
    #: What a window at the particle's place is expected to hold of the particle, and of the ground.
    window_extra: float
    window_ground: float
    #: The significance expected at the particle's place, and how much data would bring it to five sigma (None without one).
    expected_sigma: float
    needed_data: float | None
    #: The strongest bump, and whether the particle lies in its window.
    best: Look
    there: bool
    #: How many of the thousand searches without a particle had a bump at least as strong.
    alike: int


def _between(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


def tail(sigma: float) -> float:
    """How often a normally distributed number lies ``sigma`` or more above its mean."""
    return math.erfc(sigma / math.sqrt(2)) / 2


def background(low: float, high: float) -> float:
    """The pairs expected from the ground between two masses, for ``data = 1``."""
    whole = 1 - math.exp(-(RANGE_GEV[1] - RANGE_GEV[0]) / FALL_GEV)
    from_, to = (math.exp(-(m - RANGE_GEV[0]) / FALL_GEV) for m in (low, high))
    return (PAIRS - EXTRA) * (from_ - to) / whole


def peak(low: float, high: float, mass: float) -> float:
    """The pairs expected of the particle between two masses, for ``data = 1`` and ``strength = 1``."""
    a, b = (math.erf((m - mass) / (SMEAR_GEV * math.sqrt(2))) for m in (low, high))
    return EXTRA * (b - a) / 2


def _edge(k: int) -> float:
    return RANGE_GEV[0] + k * BIN_GEV


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _chances(mean: float) -> tuple[int, list[float]]:
    """The least count, and the running sums of the Poisson chances from it on, ten standard deviations either way."""
    middle, reach = math.floor(mean), math.ceil(10 * math.sqrt(mean)) + 10
    least = max(0, middle - reach)
    down = [1.0]
    for n in range(middle, least, -1):
        down.append(down[-1] * n / mean)
    up = [1.0]
    for n in range(middle + 1, middle + reach + 1):
        up.append(up[-1] * mean / n)
    sums = list(accumulate(down[::-1] + up[1:]))
    return least, [s / sums[-1] for s in sums]


def _count(table: tuple[int, list[float]], draw: float) -> int:
    return table[0] + bisect_right(table[1], draw)


def collect(setup: Setup) -> tuple[tuple[int, ...], ...]:
    """The bins' counts after each of the hundred slices, whatever ``setup.data`` says."""
    tables = []
    for k in range(BINS):
        low, high = _edge(k), _edge(k + 1)
        mean = background(low, high) + setup.strength * peak(low, high, setup.mass_gev)
        tables.append(_chances(mean / SLICES_PER_DATA))
    counts = [0] * BINS
    runs = []
    for i in range(SLICES):
        counts = [
            n + _count(t, _draw(setup.seed, i * BINS + k)) for k, (n, t) in enumerate(zip(counts, tables, strict=True))
        ]
        runs.append(tuple(counts))
    return tuple(runs)


def significance(seen: float, ground: float) -> float:
    """``Z = √(2·(n·ln(n/b) + b − n))``, naught without an excess."""
    if seen <= ground:
        return 0.0
    return math.sqrt(2 * (seen * math.log(seen / ground) + ground - seen))


def look(counts: tuple[int, ...], data: float) -> Look:
    """The strongest bump: every window of the range, the first of equals."""
    best = Look(at_gev=_edge(WINDOW // 2), seen=0, ground=0.0, sigma=-1.0)
    seen = sum(counts[:WINDOW])
    for k in range(BINS - WINDOW + 1):
        if k > 0:
            seen += counts[k + WINDOW - 1] - counts[k - 1]
        ground = data * background(_edge(k), _edge(k + WINDOW))
        sigma = significance(seen, ground)
        if sigma > best.sigma:
            best = Look(at_gev=_edge(k + WINDOW // 2), seen=seen, ground=ground, sigma=sigma)
    return best


def empty_searches() -> tuple[float, ...]:
    """The strongest bump, in sigma, of each of a thousand searches with ``data = 1`` and no particle."""
    tables = [_chances(background(_edge(k), _edge(k + 1))) for k in range(BINS)]
    return tuple(
        look(tuple(_count(t, _draw(SEARCHES_SEED, j * BINS + k)) for k, t in enumerate(tables)), 1.0).sigma
        for j in range(SEARCHES)
    )


def figures(setup: Setup, runs: tuple[tuple[int, ...], ...], empty: tuple[float, ...]) -> BumpFigures:
    """The page's numbers for one amount of data, to a tenth: ``runs`` are :func:`collect`'s, ``empty`` the empty searches'."""
    slices = math.floor(setup.data * SLICES_PER_DATA + 0.5)
    counts, data = runs[slices - 1], slices / SLICES_PER_DATA
    half = WINDOW * BIN_GEV / 2
    low, high = setup.mass_gev - half, setup.mass_gev + half
    extra = data * setup.strength * peak(low, high, setup.mass_gev)
    ground = data * background(low, high)
    expected = significance(ground + extra, ground)
    best = look(counts, data)
    return BumpFigures(
        pairs=sum(counts),
        extra=data * setup.strength * EXTRA,
        window_extra=extra,
        window_ground=ground,
        expected_sigma=expected,
        needed_data=data * (DISCOVERY / expected) ** 2 if expected > 0 else None,
        best=best,
        there=setup.strength > 0 and abs(best.at_gev - setup.mass_gev) <= half,
        alike=sum(z >= best.sigma for z in empty),
    )
