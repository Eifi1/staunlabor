"""How old the man from the ice is (the page ``carbon``): a piece of something that once
lived, the carbon-14 left in it counted by its decays or atom by atom, and the count
turned into an age with its error, and into years of the calendar.

**The clock** (:func:`share_at`, :func:`age_of`). While it lives, a plant or an animal
takes in carbon that holds a trace of radioactive carbon-14; from its death on none comes
in, and what is there decays. A conventional radiocarbon age is ``t = −8033·ln F``, ``F``
the share left of a fresh sample's (M. Stuiver, H. Polach, "Discussion: Reporting of 14C
Data", Radiocarbon 19 (1977) 355–363). The 8033 years are the mean life of Libby's
half-life of 5568 years, kept by agreement; the half-life measured since is 5700 ± 30
(the NUBASE2020 evaluation, as English Wikipedia's "Radiocarbon dating" quotes it).

**Counting decays** (:data:`DECAYS`). A gram of fresh carbon has 0.226 Bq, 13.56 decays a
minute (Stenström and others, "A guide to radiocarbon units and calculations", Lund 2011).
The page's counter is the Zagreb laboratory's for benzene: 50.30 counts a minute from 4.5 g
of fresh carbon and 0.87 a minute with none at all (N. Horvatinčić and others,
Radiocarbon 46 (2004) 105–116, Table 1).

**Counting atoms** (:data:`ATOMS`). An accelerator mass spectrometer does not wait for a
decay: it sorts the carbon's atoms by mass and counts those of mass 14. The page's is the
Alfred Wegener Institute's: about 3·10⁵ of them in 8 runs of 6 minutes from a target of
Oxalic Acid II, which holds 1.3407 times what a fresh sample does, and 0.18 % of a fresh
sample's in carbon that ought to have none (G. Mollenhauer and others, Nuclear Instruments
and Methods B 496 (2021) 45–51). That blank gets in while the sample is prepared, so
nothing below it is told from it (:attr:`Method.floor`).

**The count** (:func:`run`). Each step's counts are drawn from a Poisson distribution, the
sample's with the background and, as long, a blank's: up to a mean of 30 by inversion,
above it as a normal draw rounded to a whole number, from Mulberry32 (written again here,
so a change elsewhere unchecks nothing). A seed is the same run here and in the browser.

**The error** (:func:`measure`). The share is ``(N − B)/(r·t)``, its error
``√(N + B)/(r·t)``, the age's ``8033·σ_F/F``. A share under twice its error is no age but
"older than" that of ``F + 2σ`` and an age under 200 years is "modern" (both Stuiver and
Polach). The standard's rate is taken as known exactly.

**The calendar** (:func:`calibrate`). The air has not always held the same share of
carbon-14, so the age is compared with wood of known years: a piece of IntCal20
(``radiocarbon_curve.py``). Every tenth year is weighed by how well its wood's age fits
the one measured, ``exp(−(t − T)²/2(σ² + σ_c²))``, and the best years that make up 95.4 %
are named. ``σ_c`` is one value for the whole piece, 16 years, its mean there.

**What it leaves out.** The correction for the carbon-13 a living thing prefers or avoids;
seas and lakes, whose carbon is older than the air's; the standard's own error and the
laboratory's others (for one sample the ETH's 60 to 70 years are more than counting
alone would leave); the carbon-14 of the bomb tests; the curve outside 4200 to 6400
years before 1950.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.radiocarbon_curve import CURVE_AGES, CURVE_FROM, CURVE_STEP

#: The mean life a conventional age is reckoned with, by agreement, years.
LIBBY_MEAN_LIFE = 8033.0
#: The half-life as measured since, years.
HALF_LIFE = 5700.0
#: What a gram of fresh carbon decays, a minute: 0.226 Bq.
MODERN_PER_MIN = 0.226 * 60
YEAR_MIN = 365.25 * 24 * 60
#: "Before present" is before 1950; there is no year 0 between 1 BC and AD 1.
PRESENT = 1950

#: What the ETH found for Ötzi, the mean of tissue, bone and grass (Bonani and others,
#: Radiocarbon 36 (1994) 247–250): years before 1950 and their error.
ICEMAN_AGE = 4550.0
ICEMAN_ERROR = 27.0

#: How many steps a measurement has: five days of decays, 48 minutes of atoms.
STEPS = 240
#: A share under twice its error is no age; an age under this is "modern", years.
SIGMAS = 2.0
MODERN_AGE = 200.0
#: The calibration curve's own error, years, and what its years are to make up.
CURVE_ERROR = 16.0
CERTAIN = 0.954

#: Up to this mean a count is drawn by inversion, above it as a rounded normal draw.
_INVERSION_MEAN = 30.0
_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Method:
    """A way to count: what a fresh sample gives a minute (for each gram, if ``by_mass``),
    what comes with no carbon-14 at all, a step's minutes, and the share of a fresh
    sample's below which nothing is told from the blank."""

    fresh_per_min: float
    blank_per_min: float
    step_min: float
    by_mass: bool
    floor: float


#: Zagreb's scintillation counter for 4.5 g of carbon as benzene.
DECAYS = Method(50.30 / 4.5, 0.87, 30.0, by_mass=True, floor=0.0)
#: The Alfred Wegener Institute's accelerator, 48 minutes for a milligram.
_FRESH_ATOMS = 3e5 / 1.3407 / 48
ATOMS = Method(_FRESH_ATOMS, 0.0018 * _FRESH_ATOMS, 0.2, by_mass=False, floor=0.0018)
METHODS = {"decays": DECAYS, "atoms": ATOMS}


@dataclass(frozen=True)
class Sample:
    #: The conventional radiocarbon age of the carbon that belongs to it.
    age: float = ICEMAN_AGE
    #: The carbon in the counter, g; the accelerator takes a milligram of any.
    grams: float = 4.5
    #: How much of the carbon is fresh carbon that got in later, per cent.
    fresh_percent: float = 0.0
    #: Coal: no carbon-14 of its own at all, whatever ``age`` says.
    dead: bool = False

    def __post_init__(self) -> None:
        if not (math.isfinite(self.age) and 0 <= self.age <= 60_000):
            raise ValueError("a sample is 0 to 60000 years old")
        if not (math.isfinite(self.grams) and 0.001 <= self.grams <= 10):
            raise ValueError("the counter takes 0.001 to 10 g of carbon")
        if not (math.isfinite(self.fresh_percent) and 0 <= self.fresh_percent <= 50):
            raise ValueError("0 to 50 % of the carbon got in later")


def share_at(age: float) -> float:
    """``F = e^(−t/8033)``: the share of a fresh sample's carbon-14 at that age."""
    if not (math.isfinite(age) and age >= 0):
        raise ValueError("an age is 0 or more")
    return math.exp(-age / LIBBY_MEAN_LIFE)


def age_of(share: float) -> float:
    """``t = −8033·ln F``: the conventional radiocarbon age of a share, years before 1950;
    below 0 for more carbon-14 than a fresh sample has."""
    if not (math.isfinite(share) and share > 0):
        raise ValueError("only a share above 0 has an age")
    return -LIBBY_MEAN_LIFE * math.log(share)


def share_in(s: Sample) -> float:
    """``F·(1 − c) + c``: the share in the carbon that is counted, fresh carbon included."""
    fresh = s.fresh_percent / 100
    own = 0.0 if s.dead else share_at(s.age)
    return own * (1 - fresh) + fresh


def atoms_in(grams: float, share: float) -> float:
    """The carbon-14 atoms in ``grams`` of carbon: the decays a minute times the mean life."""
    return MODERN_PER_MIN * grams * share * (HALF_LIFE / math.log(2)) * YEAR_MIN


def fresh_rate(s: Sample, m: Method) -> float:
    """What a fresh sample of the same mass would give a minute, the blank's not counted."""
    return m.fresh_per_min * (s.grams if m.by_mass else 1.0)


def oldest(s: Sample, m: Method, steps: int = STEPS) -> float:
    """The age whose counts are just twice the blank's scatter, ``F = 2·√(2·b·t)/(r·t)``,
    after ``steps`` steps, and not above the age of the method's floor."""
    _steps(steps)
    minutes = steps * m.step_min
    least = SIGMAS * math.sqrt(2 * m.blank_per_min * minutes) / (fresh_rate(s, m) * minutes)
    return max(0.0, age_of(max(least, m.floor)))


def _steps(steps: int) -> None:
    if isinstance(steps, bool) or not isinstance(steps, int) or not 1 <= steps <= STEPS:
        raise ValueError(f"a measurement has 1 to {STEPS} whole steps")


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK))) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4_294_967_296


def _poisson(mean: float, seed: int, index: int) -> int:
    """How many counts come where ``mean`` are due: draws ``2·index`` and the next."""
    u = _draw(seed, 2 * index)
    if mean > _INVERSION_MEAN:
        normal = math.sqrt(-2 * math.log(1 - u)) * math.cos(2 * math.pi * _draw(seed, 2 * index + 1))
        return max(0, math.floor(mean + math.sqrt(mean) * normal + 0.5))
    count, term = 0, math.exp(-mean)
    below = term
    # 200 is far beyond any count a mean of 30 gives; it stops a sum that rounds to under u.
    while u >= below and count < 200:
        count += 1
        term *= mean / count
        below += term
    return count


@dataclass(frozen=True)
class Run:
    """One measurement, step by step from its start: all the counts so far, those of the
    sample with its background and those of a blank counted as long."""

    counts: tuple[int, ...]
    blanks: tuple[int, ...]


def run(s: Sample, m: Method, seed: int) -> Run:
    """The whole measurement from one seed; entry ``k`` is after ``k`` steps."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    due = (fresh_rate(s, m) * share_in(s) + m.blank_per_min) * m.step_min
    counts, blanks = [0], [0]
    for k in range(STEPS):
        counts.append(counts[-1] + _poisson(due, seed, 2 * k))
        blanks.append(blanks[-1] + _poisson(m.blank_per_min * m.step_min, seed, 2 * k + 1))
    return Run(tuple(counts), tuple(blanks))


@dataclass(frozen=True)
class Dated:
    """What a count says: ``age`` with its error, ``modern`` (under 200 years), ``older``
    than ``age``, or ``nothing`` yet."""

    kind: Literal["nothing", "modern", "age", "older"]
    share: float
    share_error: float
    age: float
    age_error: float


def measure(s: Sample, m: Method, counts: int, blanks: int, steps: int) -> Dated:
    """The share and the age that ``counts`` and ``blanks`` after ``steps`` steps stand for."""
    _steps(steps)
    fresh = fresh_rate(s, m) * steps * m.step_min
    share = (counts - blanks) / fresh
    # Nothing counted is not nothing there: the error is never under a single count's.
    error = math.sqrt(max(1, counts + blanks)) / fresh
    if share < SIGMAS * error or share < m.floor:
        # Two errors over the share, never under the floor: the oldest age still excluded.
        most = max(max(share, 0.0) + SIGMAS * error, m.floor)
        if most >= 1:
            return Dated("nothing", share, error, 0.0, 0.0)
        return Dated("older", share, error, age_of(most), 0.0)
    age = age_of(share)
    return Dated("modern" if age < MODERN_AGE else "age", share, error, age, LIBBY_MEAN_LIFE * error / share)


@dataclass(frozen=True)
class Span:
    """Calendar years that belong together, before 1950, and how likely the true one is there."""

    earliest: int
    latest: int
    weight: float


@dataclass(frozen=True)
class Calendar:
    """Each tenth year's weight, from ``CURVE_FROM`` before 1950 back; the spans that make
    up 95.4 %, the earliest first; the mean year, before 1950."""

    weights: tuple[float, ...]
    spans: tuple[Span, ...]
    mean: float


def calibrate(age: float, error: float) -> Calendar | None:
    """The calendar years a conventional age fits; ``None`` where three errors reach
    beyond the piece of the curve the page has."""
    if not (math.isfinite(age) and math.isfinite(error) and error >= 0):
        raise ValueError("an age and an error of 0 or more")
    wide = math.sqrt(error**2 + CURVE_ERROR**2)
    if age - 3 * wide < min(CURVE_AGES) or age + 3 * wide > max(CURVE_AGES):
        return None
    raw = [math.exp(-((age - at) ** 2) / (2 * wide**2)) for at in CURVE_AGES]
    total = sum(raw)
    weights = tuple(w / total for w in raw)
    kept: set[int] = set()
    held = 0.0
    for k in sorted(range(len(weights)), key=lambda k: (-weights[k], k)):
        if held >= CERTAIN:
            break
        kept.add(k)
        held += weights[k]
    spans: list[Span] = []
    first = None
    for k in range(len(weights)):
        if k in kept and first is None:
            first = k
        if first is not None and k + 1 not in kept:
            years = (CURVE_FROM + CURVE_STEP * k, CURVE_FROM + CURVE_STEP * first)
            spans.append(Span(*years, weight=sum(weights[first : k + 1])))
            first = None
    mean = sum(w * (CURVE_FROM + CURVE_STEP * k) for k, w in enumerate(weights))
    return Calendar(weights, tuple(reversed(spans)), mean)


def year_bc(before_present: float) -> float:
    """The year BC of a number of years before 1950: 1 BC is 1950 before it, for lack of
    a year 0."""
    return before_present - (PRESENT - 1)


#: What the page opens with: Ötzi's age, 4.5 g for the counter, and the year he was found.
START_SAMPLE = Sample()
START_SEED = 1991
