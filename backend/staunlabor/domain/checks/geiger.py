"""The clicks of a Geiger counter, checked: how many of Rutherford and Geiger's 2608 intervals chance leaves empty, against
their own calculation; the scatter of their counts against chance's; the part of the gaps shorter than half the mean and
the scatter of a minute's clicks against the textbook forms; the mean gap of a counter with a dead time; and the time for
one per cent (derived).

There is no route: the page asks the port (``simulate/geiger.ts``), held to this engine by ``engine-cases.json``. The
expected values are the sources' numbers and formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import geiger_statistics as engine

_CITE = (
    "E. Rutherford, H. Geiger, H. Bateman, “The Probability Variations in the Distribution of α Particles”, Phil. Mag."
)
_PAPER = "https://doi.org/10.1080/14786441008636955"

_TABLE = Source(
    cite=f"{_CITE} 20, 698 (1910), table on p. 701",
    url=_PAPER,
    quote="Number of α particles. 0 1 2 3 4 … Sum 57 203 383 525 532 … Theoretical values. 54 210 407 525 508",
)
_CHANCE = Source(
    cite=f"{_CITE} 20, 698 (1910), p. 704",
    url=_PAPER,
    quote="As far as the experiments have gone, there is no evidence that the variation in number of α particles from "
    "interval to interval is greater than would be expected in a random distribution.",
)
_VARIANCE = Source(
    cite="Wikipedia, “Poisson distribution”, §Definitions",
    url="https://en.wikipedia.org/wiki/Poisson_distribution",
    quote="The positive real number λ is equal to the expected value of X and also to its variance.",
)
_GAPS = Source(
    cite="Wikipedia, “Exponential distribution”, §Cumulative distribution function",
    url="https://en.wikipedia.org/wiki/Exponential_distribution",
    quote="The cumulative distribution function is given by F(x;λ) = 1 − e^(−λx) for x ≥ 0",
)
_SIGMA = Source(
    cite="Pennsylvania State University, Astronomy 485, “The Geiger Counter and Counting Statistics” (1999), p. 5",
    url="https://personal.science.psu.edu/wnb3/astro485/derivations/geiger1.pdf",
    quote="For a Poisson distribution σ = √µ, so that a counting measurement is 68% likely to be within ±σ of the true "
    "population mean µ.",
)
_DEAD = Source(
    cite="Wikipedia, “Dead time”, §Non-paralyzable analysis",
    url="https://en.wikipedia.org/wiki/Dead_time",
    quote="The expected time between measurements is then ⟨t_m⟩ = ∫ t P_m(t) dt = ⟨t⟩ + τ",
)

#: Their 10,097 particles in 2608 intervals of 7.5 s, as a rate.
_THEIRS = 10_097 / (2608 * 7.5)


def _setting(rate_s: float, dead_ms: float = 0.0) -> dict[str, float | str]:
    return {"rate_s": rate_s, "dead_ms": dead_ms}


CASES: tuple[Case, ...] = (
    Case(
        key="none",
        unit="",
        # Their own calculation, a whole number: 2608 · e^(−3.87) = 54.4.
        expected=lambda: 54.0,
        measured=lambda: engine.intervals(engine.RUTHERFORD)[0],
        # Half a unit of the last place they give is 0.9 %.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=_setting(_THEIRS),
    ),
    Case(
        key="scatter",
        unit="",
        # Chance: the variance is the mean, so their ratio is 1.
        expected=lambda: 1.0,
        measured=lambda: engine.scatter_ratio(engine.RUTHERFORD),
        # A measurement: with 2608 intervals the ratio scatters by √(2/2608) = 2.8 % itself; twice that.
        tolerance=0.056,
        sources=(_CHANCE, _VARIANCE),
        setting=_setting(_THEIRS),
    ),
    Case(
        key="short",
        unit="",
        # x = half the mean gap, 1/(2λ): 1 − e^(−1/2) = 0.39347.
        expected=lambda: 1 - math.exp(-0.5),
        measured=lambda: engine.figures(engine.Counter()).short_share,
        tolerance=1e-9,
        sources=(_GAPS,),
        setting=_setting(2.0),
    ),
    Case(
        key="minute",
        unit="",
        # √120 = 10.954.
        expected=lambda: math.sqrt(120),
        measured=lambda: engine.figures(engine.Counter()).scatter,
        tolerance=1e-9,
        sources=(_SIGMA,),
        setting=_setting(2.0),
    ),
    Case(
        key="dead",
        unit="s",
        # 1/10 s between the particles and 0.1 s of blindness: 0.2 s.
        expected=lambda: 1 / 10 + 0.1,
        measured=lambda: engine.figures(engine.Counter(10.0, 100.0)).mean_gap_s,
        tolerance=1e-9,
        sources=(_DEAD,),
        setting=_setting(10.0, 100.0),
    ),
    Case(
        key="percent",
        unit="s",
        # σ/µ = 1/√µ = 0.01 asks for 10,000 clicks; two a second take 5000 s.
        expected=lambda: 1 / 0.01**2 / 2,
        measured=lambda: engine.figures(engine.Counter()).one_per_cent_s,
        tolerance=1e-9,
        sources=(_SIGMA,),
        derived=True,
        setting=_setting(2.0),
    ),
)
