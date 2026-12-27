"""The holes one does not see, checked: Abraham Wald's numerical example (the memoranda of 1943, part V), worked through
by the page's reckoning, against his own results for the whole plane, the engines and the fuselage; and the page's
means for its fleet, against sums over the number of hits done by hand (derived): how many planes come back, how many
holes their engines have, how many more an armour on the engines brings home.

The task named only the Wikipedia articles "Survivorship bias" and "Abraham Wald". The memoranda themselves were read in
the reprint of the Center for Naval Analyses, on its own site; the figures are quoted from its pages 60 to 65, with the
tables' columns joined by commas. Wald gives 0.850 as the root of his equation; the root is 0.847, so the page's
values lie up to 0.6 % off his. No source has a fleet with the page's mean of one hit, so the other three cases are
worked out from the Poisson distribution and Wald's assumptions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import survivorship_bias as engine

_URL = "https://www.cna.org/reports/1980/0204320000.pdf"
_CITE = "A. Wald, A Method of Estimating Plane Vulnerability Based on Damage of Survivors (1943), CRC 432 (1980)"

_DATA = Source(
    cite=f"{_CITE}, part V, p. 62",
    url=_URL,
    quote="Of 400 planes on a bombing mission, 359 return. Of these, 240 were not hit, 68 had one hit, 29 had two hits, "
    "12 had three hits, and 10 had four hits.",
)
_ROOT = Source(
    cite=f"{_CITE}, part V, p. 63",
    url=_URL,
    quote="As before, the probability that a single hit will not down the plane is given by the root of … and q₀ = .850",
)
_HOLES = Source(
    cite=f"{_CITE}, part V, p. 64",
    url=_URL,
    quote="The hits on the returning planes were distributed as follows: Part number, Number of hits observed on part … "
    "1, 39 … 2, 78 … 3, 31 … 4, 54",
)
_RESULT = Source(
    cite=f"{_CITE}, part V, p. 65",
    url=_URL,
    quote="Part, Probability of surviving a single hit (q(i)), Probability of being downed by a single hit (1 - q(i)) … "
    "Entire plane .85 .15, Engines .61 .39, Fuselage .95 .05, Fuel system .85 .15, Other parts .98 .02. Thus, for the "
    "observed data of this hypothetical example, the engine area is the most vulnerable in the sense that a hit there "
    "is most likely to down the plane.",
)
_ASSUMED = Source(
    cite=f"{_CITE}, part V, p. 62",
    url=_URL,
    quote="The probability that a hit will down the plane does not depend on the number of previous non-destructive "
    "hits. … Given that a shot has hit the plane, the probability that it hit a particular part is assumed to be known. "
    "In this example it is put equal to the ratio of the area of this part to the total surface area of the plane.",
)
_POISSON = Source(
    cite="Wikipedia, “Poisson distribution”, §Probability mass function",
    url="https://en.wikipedia.org/wiki/Poisson_distribution",
    quote="f(k; λ) = Pr(X=k) = λᵏ e^(−λ)/k!, where k is the number of occurrences (k = 0, 1, 2, …)",
)

#: Wald's parts by hand: square feet, and the chance to survive a hit there.
_AREA = {"engines": 35.0, "fuselage": 45.0, "fuel": 20.0, "rest": 30.0}
_SURVIVE = {"engines": 0.61, "fuselage": 0.95, "fuel": 0.85, "rest": 0.98}
_PLANES = 400


def _hit_survived(engines: float = 0.61) -> float:
    """The chance that a hit anywhere does not down the plane, the engines' own given."""
    kept = {**_SURVIVE, "engines": engines}
    return sum(_AREA[part] * kept[part] for part in _AREA) / 130


def _back(engines: float = 0.61) -> float:
    """Planes back from 400 with one hit on average: over every number of hits, all of them survived."""
    q = _hit_survived(engines)
    return _PLANES * sum(math.exp(-1) / math.factorial(n) * q**n for n in range(30))


def _engine_holes() -> float:
    """Holes in the returned planes' engines: of ``n`` hits any one may be there, and all are survived."""
    q, there = _hit_survived(), 35 / 130 * 0.61
    return _PLANES * sum(math.exp(-1) / math.factorial(n) * n * there * q ** (n - 1) for n in range(1, 30))


def _wald() -> engine.Reckoned:
    found = engine.reckon(engine.WALD_SENT, engine.WALD_BY_HITS, engine.WALD_SEEN)
    if found is None:
        raise ValueError("Wald's planes have holes")
    return found


def _setting(source: str, armour: str = "none") -> dict[str, float | str]:
    """What the page's "Set it up" sets: Wald's returned planes, or the page's fleet."""
    fleet = {"planes": 400.0, "hits": 1.0, "engines": 0.39, "fuselage": 0.05, "fuel": 0.15, "rest": 0.02}
    return {"source": source, **fleet, "armour": armour}


CASES: tuple[Case, ...] = (
    Case(
        key="wald_plane",
        unit="",
        expected=lambda: 0.850,
        measured=lambda: 1 - _wald().down,
        # Wald's 0.850 is not quite the root of his equation, which is 0.847.
        tolerance=0.005,
        sources=(_DATA, _ROOT),
        setting=_setting("wald"),
    ),
    Case(
        key="wald_engines",
        unit="",
        expected=lambda: 0.39,
        measured=lambda: _wald().parts[0],
        # The page has 0.393: the source has two digits, and the root above.
        tolerance=0.015,
        sources=(_HOLES, _RESULT),
        setting=_setting("wald"),
    ),
    Case(
        key="wald_fuselage",
        unit="",
        expected=lambda: 0.95,
        measured=lambda: 1 - _wald().parts[1],
        # The page has 0.944: the root above, and two digits.
        tolerance=0.01,
        sources=(_HOLES, _RESULT),
        setting=_setting("wald"),
    ),
    Case(
        key="back",
        unit="",
        # 400 · Σ e⁻¹/n! · 0.85ⁿ = 344.3.
        expected=_back,
        measured=lambda: engine.figures(engine.Fleet()).back,
        # The sum over thirty numbers of hits against the closed form.
        tolerance=1e-9,
        sources=(_POISSON, _ASSUMED),
        derived=True,
        setting=_setting("fleet"),
    ),
    Case(
        key="engine_holes",
        unit="",
        # 400 · Σ e⁻¹/n! · n · (35/130 · 0.61) · 0.85ⁿ⁻¹ = 56.5.
        expected=_engine_holes,
        measured=lambda: engine.figures(engine.Fleet()).seen[0],
        tolerance=1e-9,
        sources=(_POISSON, _ASSUMED),
        derived=True,
        setting=_setting("fleet"),
    ),
    Case(
        key="armour",
        unit="",
        # A hit on the engines then survived with 0.805: 362.8 back against 344.3.
        expected=lambda: _back(0.805) - _back(),
        measured=lambda: engine.figures(engine.Fleet(armour="engines")).saved,
        # A difference of two nearly equal sums: still rounding only.
        tolerance=1e-9,
        sources=(_POISSON, _ASSUMED),
        derived=True,
        setting=_setting("fleet", "engines"),
    ),
)
