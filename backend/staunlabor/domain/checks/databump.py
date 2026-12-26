"""The bump in the data, checked: five sigma, against the chance Cowan, Cranmer, Gross and Vitells give for it; the
Higgs boson's 5.1 sigma over the whole range, against ATLAS's own number; the strongest bump of the page's start, by their
equation 96 with the ground worked out by hand; what two years of data were expected to show in pairs of flashes, against
ATLAS's table 7; how much data five sigma take (derived); and how much a wide search weakens the bump of 2015 (derived).

The random draws are held to nothing outside: the unit test compares them with the Poisson distribution. The page draws
the browser port (``simulate/databump.ts``), held to this engine by ``simulate/cases``. The expected values are worked from
the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import particle_bump as engine

_COWAN = "G. Cowan, K. Cranmer, E. Gross, O. Vitells, Asymptotic formulae for likelihood-based tests of new physics, Eur. Phys. J. C 71, 1554 (2011)"
_FIVE = Source(
    cite=f"{_COWAN}, §1",
    url="https://arxiv.org/abs/1007.1727",
    quote="For a signal process such as the Higgs boson, the particle physics community has tended to regard rejection of "
    "the background hypothesis with a significance of at least Z = 5 as an appropriate level to constitute a discovery. "
    "This corresponds to p = 2.87 × 10−7.",
)
_COUNTING = Source(
    cite=f"{_COWAN}, eq. (96)",
    url="https://arxiv.org/abs/1007.1727",
    quote="For sufficiently large b we can use the asymptotic formula (53) for the significance, "
    "Z0 = √q0 = √(2 (n ln(n/b) + b − n)), µ̂ ≥ 0; 0, µ̂ < 0.",
)
_MEDIAN = Source(
    cite=f"{_COWAN}, eq. (97)",
    url="https://arxiv.org/abs/1007.1727",
    quote="we replace n by the Asimov value s + b to obtain med[Z0|1] = √q0,A = √(2 ((s + b) ln(1 + s/b) − s)).",
)
_ATLAS = "ATLAS Collaboration, Observation of a new particle in the search for the Standard Model Higgs boson, Phys. Lett. B 716, 1 (2012)"
_GLOBAL = Source(
    cite=f"{_ATLAS}, §9",
    url="https://arxiv.org/abs/1207.7214",
    quote="Taking into account the entire mass range of the search, 110–600 GeV, the global significance of the excess is "
    "5.1 σ, which corresponds to p0 = 1.7 × 10−7.",
)
_TABLE_4 = Source(
    cite=f"{_ATLAS}, table 4",
    url="https://arxiv.org/abs/1207.7214",
    quote="Number of events in the data (ND) and expected number of signal events (NS) for mH = 126.5 GeV from the H → γγ "
    "analysis, for each category in the mass range 100−160 GeV. … All categories (inclusive) 23788 79.6 35251 110.5 3.9",
)
_TABLE_7 = Source(
    cite=f"{_ATLAS}, table 7, the row H → γγ, 7 & 8 TeV: mmax, Zl, E(Zl)",
    url="https://arxiv.org/abs/1207.7214",
    quote="7 & 8 TeV 126.5 4.5 2.5",
)
_BUMP_2015 = Source(
    cite="ATLAS Collaboration, Search for resonances in diphoton events at √s = 13 TeV with the ATLAS detector, "
    "JHEP 09 (2016) 001, §9",
    url="https://arxiv.org/abs/1606.03833",
    quote="It corresponds to a local excess over the background-only hypothesis with a significance of 3.9 standard "
    "deviations for a width of 45 GeV. … The global significance evaluated using the search region of 200–2000 GeV in mass "
    "and 0%–10% in ΓX/mX is 2.1 standard deviations.",
)
_TRIALS = Source(
    cite="E. Gross, O. Vitells, Trial factors for the look elsewhere effect in high energy physics, Eur. Phys. J. C 70, 525 (2010)",
    url="https://arxiv.org/abs/1005.1891",
    quote="The effect can be quantified in terms of a trial factor, which is the ratio between the probability of observing "
    "the excess at some fixed mass point, to the probability of observing it anywhere in the range.",
)

_PAGE = engine.Setup()
#: The first amount of data at which the page's draw passes five sigma.
_FOUND = engine.Setup(data=4.2)
_EMPTY = engine.Setup(strength=0.0)
#: Half a window in units of √2·σ: 2 GeV over 1.6 GeV.
_HALF = 2 / 1.6 / math.sqrt(2)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {"data": setup.data, "strength": setup.strength, "mass_gev": setup.mass_gev, "seed": setup.seed}


def _ground(low: float, high: float) -> float:
    """What is left of 59,039 pairs without 190.1 falls by e every 43 GeV from 100 to 160 GeV."""
    fall = [math.exp(-(m - 100) / 43) for m in (low, high, 160)]
    return (59_039 - 190.1) * (fall[0] - fall[1]) / (1 - fall[2])


def _strongest() -> float:
    """2687 pairs lie between 143 and 147 GeV."""
    b = _ground(143, 147)
    return math.sqrt(2 * (2687 * math.log(2687 / b) + b - 2687))


def _needed() -> float:
    """``Z²`` grows as the data do: 5² over its value for one summer."""
    s, b = 190.1 * math.erf(_HALF), _ground(124.5, 128.5)
    return 25 / (2 * ((s + b) * math.log(1 + s / b) - s))


def _above(sigma: float) -> float:
    """The area under the bell curve from ``sigma`` to ``sigma + 8``, by Simpson's rule."""
    steps, h = 2000, 8 / 2000
    bell = [math.exp(-((sigma + i * h) ** 2) / 2) for i in range(steps + 1)]
    return h / 3 * (bell[0] + 4 * sum(bell[1:-1:2]) + 2 * sum(bell[2:-1:2]) + bell[-1]) / math.sqrt(2 * math.pi)


def _figures(setup: engine.Setup) -> engine.BumpFigures:
    return engine.figures(setup, engine.collect(setup), ())


CASES: tuple[Case, ...] = (
    Case(
        key="five",
        unit="",
        expected=lambda: 2.87e-7,
        measured=lambda: engine.tail(engine.DISCOVERY),
        # The paper gives three digits.
        tolerance=2e-3,
        sources=(_FIVE,),
        setting=_setting(_FOUND),
    ),
    Case(
        key="higgs",
        unit="",
        expected=lambda: 1.7e-7,
        measured=lambda: engine.tail(5.1),
        # The paper gives two digits.
        tolerance=0.01,
        sources=(_GLOBAL,),
        setting=_setting(_FOUND),
    ),
    Case(
        key="strongest",
        unit="σ",
        expected=_strongest,
        measured=lambda: _figures(_PAGE).best.sigma,
        tolerance=1e-9,
        sources=(_COUNTING, _TABLE_4),
        setting=_setting(_PAGE),
    ),
    Case(
        key="expected",
        unit="σ",
        expected=lambda: 2.5,
        measured=lambda: _figures(_PAGE).expected_sigma,
        # ATLAS sorted the pairs into ten groups and fitted each; the page counts them all together in one window.
        tolerance=0.08,
        sources=(_TABLE_7, _TABLE_4),
        setting=_setting(_PAGE),
    ),
    Case(
        key="needed",
        unit="",
        expected=_needed,
        measured=lambda: _figures(_PAGE).needed_data or 0.0,
        tolerance=1e-9,
        sources=(_MEDIAN, _TABLE_4),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="anywhere",
        unit="",
        expected=lambda: _above(2.1) / _above(3.9),
        measured=lambda: engine.tail(2.1) / engine.tail(3.9),
        tolerance=1e-6,
        sources=(_TRIALS, _BUMP_2015),
        derived=True,
        setting=_setting(_EMPTY),
    ),
)
