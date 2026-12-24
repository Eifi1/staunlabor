"""How many kinds live on an island, checked: ten times the area against Darlington's rule; where the two straight curves
cross and how many kinds change there in a year, by hand; the time to nine tenths of it and the scatter about it against MacArthur
and Wilson's equations 13a and 17a; a far island, on which the area counts for more, as their paper predicts; and the
slope of the Galápagos' plants against the rule.

The task named two articles of Wikipedia, "Insular biogeography" and "Species–area relationship", which were read; the
numbers come from closer to the root. Read on 2026-12-24: R. H. MacArthur and E. O. Wilson, *Evolution* 17, 373 (1963),
in the copy a course at Humboldt offers; N. J. Gotelli and G. R. Graves, *Null Models in Ecology* (1996), chapter 8, on the
first author's page; K. Mitchell and J. Ryan, "The Species-Area Relation", with Darlington's table. Not read:
Darlington's book of 1957, and Johnson and Raven's paper of 1973, whose table is taken from the R package ``faraway``.

What is measured is the engine's (:mod:`~staunlabor.domain.experiments.island_biogeography`), the numbers the page
shows through its port (``simulate/islands.ts``, held to the engine by ``engine-cases.json``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import island_biogeography as engine

_URL_PAPER = "https://doi.org/10.1111/j.1558-5646.1963.tb03295.x"
_PAPER = (
    "R. H. MacArthur and E. O. Wilson, “An Equilibrium Theory of Insular Zoogeography”, Evolution 17, 373–387 (1963)"
)
_URL_NULL = "https://www.uvm.edu/~ngotelli/manuscriptpdfs/Null%20Models%20Chapter%208.pdf"
_NULL = "N. J. Gotelli and G. R. Graves, Null Models in Ecology, chapter 8 (1996)"

_RULE = Source(
    cite=f"{_NULL}, p. 207",
    url=_URL_NULL,
    quote="For oceanic archipelagoes, species number roughly doubles for every tenfold increase in island area "
    "(Darlington 1957).",
)
_ANTILLES = Source(
    cite="K. Mitchell and J. Ryan, “The Species-Area Relation”, §Darlington's Observation",
    url="https://math.hws.edu/~mitchell/SpeciesArea/speciesAreaText.html",
    quote="He did so because he noticed that for each tenfold increase in area, the number of species doubled.",
)
_BALANCE = Source(
    cite=f"{_PAPER}, p. 375 and 377",
    url=_URL_PAPER,
    quote="In case all of the species are equally likely to die out and this probability is independent of the number "
    "of other species present, the number of species becoming extinct in a unit of time is proportional to the number "
    "of species present, so that the curve would rise linearly with N. … The number of species on the island will be "
    "stabilized at s",
)
_STRAIGHT = Source(
    cite=f"{_NULL}, pp. 218–219",
    url=_URL_NULL,
    quote="If species extinctions are independent (a noninteractive community) and species immigrations are "
    "equiprobable, the curves are strictly linear.",
)
_NINETY = Source(
    cite=f"{_PAPER}, p. 381, equation (13a)",
    url=_URL_PAPER,
    quote="Finally, we can compute the time required to reach 90% (say) of the saturation value ŝ so that M(t)/ŝ = 0.9 "
    "or e^(−Ft) = 0.1. Therefore, t = 2.303/F",
)
_KRAKATAU = Source(
    cite=f"{_PAPER}, p. 383",
    url=_URL_PAPER,
    quote="Applying this estimate to equation (19a) and taking t (the time required to reach 90% of the equilibrium "
    "number) as 30 years, X, the annual extinction rate, is estimated to lie between 0.5 and 1.6 species per year.",
)
_SCATTER = Source(
    cite=f"{_PAPER}, p. 382, equation (17a)",
    url=_URL_PAPER,
    quote="At equilibrium λ_ŝ = μ_ŝ = x say and we have already symbolized the difference of the derivatives at s = ŝ by "
    "F (cf. eq. [13a]). Hence, at equilibrium var = X/F.",
)
_FARTHER = Source(
    cite=f"{_PAPER}, p. 378, prediction E",
    url=_URL_PAPER,
    quote="The number of species found on islands far from the source of colonization will grow more rapidly with "
    "island area than will the number on near islands.",
)
_DISTANCE = Source(
    cite=f"{_PAPER}, p. 379",
    url=_URL_PAPER,
    quote="In the simplest case, if the probability that a given propagule ceases its overseas voyage (e.g., it falls "
    "into the sea and dies) at any given instant in time remains constant, then the fraction of propagules reaching a "
    "given distance fits an exponential holding-time distribution.",
)
_PLANTS = Source(
    cite="R package faraway, data set “gala”, after M. P. Johnson and P. H. Raven, Science 179, 893–895 (1973)",
    url="https://search.r-project.org/CRAN/refmans/faraway/html/gala.html",
    quote="There are 30 Galapagos islands and 7 variables in the dataset. The relationship between the number of plant "
    "species and several geographic variables is of interest.",
)
_SLOPES = Source(
    cite=f"{_NULL}, p. 224",
    url=_URL_NULL,
    quote="May (1975a) derived slopes in the range of 0.15 to 0.39 for a variety of log normal distributions",
)

#: The page's start, written out again by hand: 10 km², 50 km off.
_ARRIVE = 0.05 * math.exp(-1)
_VANISH = 0.18 / math.sqrt(10)


def _settles(arrive: float, vanish: float) -> float:
    """Where ``i·(100 − S) = e·S``."""
    return 100 * arrive / (arrive + vanish)


def _far(area: float) -> float:
    """The balance 150 km off."""
    return _settles(0.05 * math.exp(-3), 0.18 / math.sqrt(area))


def _setting(area_km2: float, distance_km: float, years: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the island, the page's dice, and the year the run stands at."""
    return {"area_km2": area_km2, "distance_km": distance_km, "seed": engine.EXHIBIT_SEED, "years": years}


CASES: tuple[Case, ...] = (
    Case(
        key="tenfold",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Island()).tenfold,
        # The page's numbers are chosen to give about twice here: 2.07. "Roughly doubles" is held to 5 %.
        tolerance=0.05,
        sources=(_RULE, _ANTILLES),
        setting=_setting(10.0, 50.0, 100),
    ),
    Case(
        key="balance",
        unit="1/a",
        # 0.01839·(100 − S) = 0.05692·S at 24.42 kinds: 1.390 a year both ways.
        expected=lambda: _VANISH * _settles(_ARRIVE, _VANISH),
        measured=lambda: engine.figures(engine.Island()).turnover,
        tolerance=1e-9,
        sources=(_BALANCE, _STRAIGHT),
        setting=_setting(10.0, 50.0, 100),
        derived=True,
    ),
    Case(
        key="ninety",
        unit="a",
        # 2.303/0.07532 = 30.6 years; they took 30 for Krakatau's birds.
        expected=lambda: 2.303 / (_ARRIVE + _VANISH),
        measured=lambda: engine.figures(engine.Island()).ninety_years,
        # 2.303 is ln 10 = 2.302585 rounded: 1.8 in ten thousand.
        tolerance=2e-4,
        sources=(_NINETY, _KRAKATAU),
        setting=_setting(10.0, 50.0, 31),
    ),
    Case(
        key="scatter",
        unit="",
        # X = 0.05692·24.42 = 1.390 a year, F = 0.07532: var = 18.46, its root 4.296.
        expected=lambda: math.sqrt(_VANISH * _settles(_ARRIVE, _VANISH) / (_ARRIVE + _VANISH)),
        measured=lambda: engine.figures(engine.Island()).scatter,
        tolerance=1e-9,
        sources=(_SCATTER,),
        setting=_setting(10.0, 50.0, 200),
    ),
    Case(
        key="farther",
        unit="",
        # 12.15 against 4.19 kinds: 2.90 times, where 50 km off it is 2.07.
        expected=lambda: _far(100) / _far(10),
        measured=lambda: engine.figures(engine.Island(10.0, 150.0)).tenfold,
        tolerance=1e-9,
        sources=(_FARTHER, _DISTANCE),
        setting=_setting(10.0, 150.0, 200),
        derived=True,
    ),
    Case(
        key="galapagos",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: 10 ** engine.fit(engine.GALAPAGOS).z,
        # The rule is rough: May's steepest slope, 0.39, gives 2.45, 23 % over twice.
        tolerance=0.23,
        sources=(_PLANTS, _RULE, _SLOPES),
        setting=_setting(100.0, 50.0, 200),
    ),
)
