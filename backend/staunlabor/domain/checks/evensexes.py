"""As many males as females, checked: the balance the herd comes to, with every male a father and with one in ten, and with dear sons; and
the figures of a single generation: what a son brings where he is rare, what his sisters are worth to the herd, and the share of sons in a fig.

The page draws the browser port (``simulate/evensexes.ts``), held to this engine by ``simulate/cases``. The expected values are worked
from the sources' numbers and sentences, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fisher_sex_ratio as engine

_FISHER = "https://en.wikipedia.org/wiki/Fisher%27s_principle"
_BALANCE = Source(
    cite='Wikipedia, "Fisher\'s principle", Basic explanation, after W. D. Hamilton, Extraordinary sex ratios, Science 156, 477 (1967)',
    url=_FISHER,
    quote="The same reasoning holds if females are substituted for males throughout. Therefore 1:1 is the equilibrium ratio.",
)
_HALF = Source(
    cite='R. A. Fisher, The Genetical Theory of Natural Selection (1930), chapter 6, as quoted in Wikipedia, "Fisher\'s principle"',
    url=_FISHER,
    quote="the total reproductive value of the males in this group is exactly equal to the total value of all the females, because each sex "
    "must supply half the ancestry of all future generations of the species",
)
_COST = Source(
    cite='Wikipedia, "Sex allocation"',
    url="https://en.wikipedia.org/wiki/Sex_allocation",
    quote="Females would increase in the population until the sex ratio was 2 females: 1 male, meaning that a male could have twice the "
    "offspring a female could.",
)
_HERD = Source(
    cite='Wikipedia, "Fisher\'s principle", Development of the argument',
    url=_FISHER,
    quote="the genes of a parental organism produce offspring of the less frequent sex in order to maximize their transmission to "
    "subsequent generations but at substantial cost to the group growth rate",
)
_FIG = Source(
    cite="J. M. Greeff, F. Kjellberg, Pollinating fig wasps' simple solutions to complex sex ratio problems: a review, "
    "Frontiers in Zoology 19, 3 (2022)",
    url="https://doi.org/10.1186/s12983-021-00447-4",
    quote="We consider the fitness of a focal female when the non-focal female lays the ESS strategy of 3/14",
)


def _lasting_pct(setup: engine.Setup) -> float:
    """The share of males over the last hundred generations, %."""
    return sum(engine.course(setup)[-100:])


def _setting(setup: engine.Setup, generation: int) -> dict[str, float | str]:
    return {
        "start_pct": setup.start_pct,
        "cost": setup.cost,
        "fathers_pct": setup.fathers_pct,
        "seed": setup.seed,
        "generation": generation,
    }


_ALL = engine.Setup(fathers_pct=100)
_FEW = engine.Setup()
_DEAR = engine.Setup(start_pct=50, cost=2.0, fathers_pct=100)

CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="%",
        expected=lambda: 50,
        measured=lambda: _lasting_pct(_ALL),
        # A drawn herd sways about the balance.
        tolerance=0.03,
        sources=(_BALANCE,),
        setting=_setting(_ALL, engine.GENERATIONS),
    ),
    Case(
        key="harem",
        unit="%",
        expected=lambda: 50,
        measured=lambda: _lasting_pct(_FEW),
        # With few fathers it sways more.
        tolerance=0.05,
        sources=(_HALF,),
        derived=True,
        setting=_setting(_FEW, engine.GENERATIONS),
    ),
    Case(
        key="cost",
        unit="%",
        expected=lambda: 100 / 3,
        measured=lambda: _lasting_pct(_DEAR),
        tolerance=0.05,
        sources=(_COST,),
        setting=_setting(_DEAR, engine.GENERATIONS),
    ),
    Case(
        key="prospects",
        unit="",
        # The same hundred young, shared among 20 males and among 80 females.
        expected=lambda: (100 / 20) / (100 / 80),
        measured=lambda: engine.prospects(0.2, 1.0, 10).worth,
        tolerance=1e-9,
        sources=(_HALF,),
        derived=True,
        setting=_setting(_FEW, 0),
    ),
    Case(
        key="herd",
        unit="",
        expected=lambda: 80 / 50,
        measured=lambda: engine.prospects(0.2, 1.0, 10).growth,
        tolerance=1e-9,
        sources=(_HERD,),
        derived=True,
        setting=_setting(_FEW, 0),
    ),
    Case(
        key="fig",
        unit="%",
        expected=lambda: 300 / 14,
        measured=lambda: 100 * engine.fig_share(2),
        tolerance=1e-9,
        sources=(_FIG,),
        # Nothing to set: the page's herd has no figs.
        setting={},
    ),
)
