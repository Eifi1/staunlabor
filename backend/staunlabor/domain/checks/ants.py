"""The ants on two bridges, checked: the chance at the nest's fork after the
page's first minute against Deneubourg's choice worked by hand; equal branches
taken each way in half the runs; the short branch's runs against Goss et
al.'s 13 of 14; a linear choice that never settles on one branch; and the
first ant offered a short branch put in late, against the formula with the
marks the long one holds by then.

The task's references were written from memory. Goss, Aron, Deneubourg and
Pasteels (1989) and Deneubourg, Aron, Goss and Pasteels (1990) were not read
(the publisher's login; ULB's repository holds no full text): their figure
comes through Dorigo, Bonabeau and Theraulaz (2000), their choice and its
``k`` ≈ 20, ``n`` ≈ 2 through Dorigo, Di Caro and Gambardella (1999), Dorigo,
Birattari and Stützle (2006) and Perna et al. (2012), each read from an open
copy. English Wikipedia's "Ant colony optimization algorithms" describes no
double bridge; German Wikipedia's "Ameisenalgorithmus" does, in words.

What is measured is the engine as the page runs it: its run, the marks it
shows and its hundred runs (:func:`~staunlabor.domain.experiments.ant_bridge.many`).
The expected values are the sources' formulas and figures worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ant_bridge as engine

_URL_1999 = "https://staff.washington.edu/paymana/swarm/dorigo99-al.pdf"
_URL_2000 = "https://lia.disi.unibo.it/Courses/AI/fundamentalsAI2008-09/papers/stigmergy.pdf"
_URL_2006 = "https://www.cs.princeton.edu/courses/archive/fall24/cos597C/bib2/Ant_colony_optimization.pdf"
_URL_PERNA = "https://arxiv.org/abs/1201.5827"

_CHOICE = Source(
    cite="M. Dorigo, G. Di Caro, L. M. Gambardella, “Ant Algorithms for Discrete Optimization”, Artificial Life 5 "
    "(1999) 137–172, §2, eq. (1), doi:10.1162/106454699568728",
    url=_URL_1999,
    quote="The probability PU(m) with which the (m + 1)-th ant chooses the upper branch is PU(m) = (Um + k)^h / "
    "((Um + k)^h + (Lm + k)^h) … Monte Carlo simulations were run to test the correspondence between this model "
    "and the real data: Results of simulations were in agreement with the experiments with real ants when "
    "parameters were set to k ≈ 20 and h ≈ 2 [83].",
)
_PERNA = Source(
    cite="A. Perna et al., “Individual Rules for Trail Pattern Formation in Argentine Ants (Linepithema humile)”, "
    "PLoS Comput. Biol. 8 (2012) e1002592, eq. (1), doi:10.1371/journal.pcbi.1002592, read as arXiv:1201.5827",
    url=_URL_PERNA,
    quote="In Deneubourg’s model, when individual ants face a bifurcating trail, their behaviour depends on "
    "pheromone concentrations on the trails ahead with a function of the form PL = (h + L)^a / ((h + L)^a + "
    "(h + R)^a) … In ref. [1] it was found that an exponent a ≃ 2 reproduces experimental results",
)
_LINEAR = Source(
    cite="A. Perna et al., PLoS Comput. Biol. 8 (2012) e1002592, Introduction, read as arXiv:1201.5827",
    url=_URL_PERNA,
    quote="If a = 1 the ants react in a linear, proportional manner to pheromone concentration. … At the beginning "
    "of the experimental trials, ants took both branches in similar numbers, but ultimately selected one of the "
    "two bridges [1,19]. Selection of one single branch is only possible if the choice function has a sigmoidal "
    "shape,i.e. when a > 1.",
)
_HALF = Source(
    cite="M. Dorigo, M. Birattari, T. Stützle, “Ant Colony Optimization”, IEEE Computational Intelligence Magazine "
    "1(4) (2006) 28–39, §I and note 1, doi:10.1109/MCI.2006.329691",
    url=_URL_2006,
    quote="However, due to random fluctuations, after some time one of the two bridges presents a higher "
    "concentration of pheromone than the other and, therefore, attracts more ants. … Deneubourg and co-workers "
    "repeated the experiment a number of times and observed that each of the two bridges is used in about 50% of "
    "the cases.",
)
_GOSS = Source(
    cite="M. Dorigo, E. Bonabeau, G. Theraulaz, “Ant algorithms and stigmergy”, Future Generation Computer Systems 16 "
    "(2000) 851–871, Fig. 4b after Goss et al. 1989, its first graph (n=14, r=2) with bars at 60–80 and 80–100 %, "
    "read off as 1 and 13 runs, doi:10.1016/S0167-739X(00)00042-X",
    url=_URL_2000,
    quote="(b) Distribution of the percentage of ants that selected the shorter branch over n experiments. The longer "
    "branch is r times longer than the short branch.",
)
_WORDS = Source(
    cite="Wikipedia (de), “Ameisenalgorithmus”",
    url="https://de.wikipedia.org/wiki/Ameisenalgorithmus",
    quote="Verbindet man in einem Experiment eine Futterquelle mit zwei unterschiedlich langen Wegen mit dem Nest, so "
    "betreten die Ameisen auf ihrer Suche nach Futter beide Wege etwa gleich häufig. Die Ameisen auf dem kürzeren "
    "Weg kehren jedoch schneller von der Futterstelle zurück, so dass mit der Zeit auf dem kürzesten Pfad eine "
    "höhere Pheromonkonzentration als auf dem anderen vorherrscht.",
)
_TRAPPED = Source(
    cite="M. Dorigo, E. Bonabeau, G. Theraulaz, Future Generation Computer Systems 16 (2000), Fig. 4, after Goss et "
    "al. 1989",
    url=_URL_2000,
    quote="The second graph (n = 18, r = 2) corresponds to an experiment in which the short branch is presented to "
    "the colony 30 min after the long branch: the short branch is not selected, and the colony remains trapped on "
    "the long branch.",
)
_COUNTS = Source(
    cite="M. Dorigo, G. Di Caro, L. M. Gambardella, Artificial Life 5 (1999), §2",
    url=_URL_1999,
    quote="We first make the assumption that the amount of pheromone on a branch is proportional to the number of "
    "ants that used the branch in the past. This assumption implies that pheromone evaporation is not taken into "
    "account. Given that an experiment typically lasts approximately one hour, it is plausible to assume that the "
    "amount of pheromone evaporated in this time period is negligible.",
)

#: ``k`` and ``n``, written out again by hand.
_K = 20.0
_N = 2
#: The page's marks at the nest's fork after its first minute, as it shows them.
_MINUTE_TICK = 240
_SHORT_MARKS, _LONG_MARKS = 77.0, 30.0
#: Goss et al.'s runs with the short branch at 80–100 %, of 14.
_GOSS_TOP, _GOSS_RUNS = 13, 14
#: What 14 runs leave open: the lower end of the 95 % (Clopper–Pearson) interval of 13 of 14.
_GOSS_LOWEST = 0.6613
#: The late case's colony by hand: one ant every 4 ticks for 30 minutes (ants 0 to 1799) and the long branch's 50
#: ticks each way: back at the nest's fork by tick 7200 are those that left by tick 7100 (ants 0 to 1775).
_LEFT_BY_30, _BACK_BY_30 = 1800, 1776

_PAGE = engine.Bridge()
_EQUAL = engine.Bridge(long_cm=engine.SHORT_CM)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Goss et al.'s bridge, one ant a second,
    ``n`` = 2, both branches from the start, the page's first run; and what the
    case changes."""
    out: dict[str, float | str] = {
        "long_cm": engine.EXHIBIT_LONG_CM,
        "ants_per_min": engine.EXHIBIT_RATE,
        "exponent": float(engine.EXHIBIT_EXPONENT),
        "late": "off",
        "seed": float(engine.EXHIBIT_SEED),
    }
    out.update(values)
    return out


def _choice_by_hand(a: float, b: float, n: int = _N) -> float:
    return (_K + a) ** n / ((_K + a) ** n + (_K + b) ** n)


def _page_chance() -> float:
    nest, _ = engine.marks_at(engine.run(_PAGE), _MINUTE_TICK)
    return engine.choice(nest[engine.SHORT], nest[engine.LONG], _PAGE.exponent)


def _settled(m: engine.Many) -> float:
    """The share of the runs that end with four fifths or more on one branch."""
    return (m.bins[0] + m.bins[-1]) / sum(m.bins)


def _late_chance() -> float:
    chance = engine.run(engine.Bridge(late=True)).late_chance
    if chance is None:  # pragma: no cover - a late bridge always offers its short branch
        raise AssertionError("no late short branch")
    return chance


CASES: tuple[Case, ...] = (
    Case(
        key="choice",
        unit="",
        # After a minute 77 marks on the short branch and 30 on the long: 97²/(97² + 50²) = 0.790.
        expected=lambda: _choice_by_hand(_SHORT_MARKS, _LONG_MARKS),
        measured=_page_chance,
        # The same products and quotient: exact.
        tolerance=1e-12,
        sources=(_CHOICE, _PERNA),
        setting=_setting(),
    ),
    Case(
        key="equal",
        unit="",
        # Two branches of 12.5 cm: each taken in half the runs.
        expected=lambda: 0.5,
        measured=lambda: engine.many(_EQUAL).wins / engine.RUNS,
        # 100 runs scatter by 5 of them; allowed 20 %, two of that scatter.
        tolerance=0.2,
        sources=(_HALF, _CHOICE),
        setting=_setting(long_cm=engine.SHORT_CM),
    ),
    Case(
        key="goss",
        unit="",
        # Goss et al.'s 13 of 14 runs with the short branch at 80–100 %, against the page's 100 runs.
        expected=lambda: _GOSS_TOP / _GOSS_RUNS,
        measured=lambda: engine.many(_PAGE).bins[-1] / engine.RUNS,
        # 14 runs leave 66 % to 99.8 % open (95 %): allowed down to 66 %, 28.8 % off.
        tolerance=(_GOSS_TOP / _GOSS_RUNS - _GOSS_LOWEST) / (_GOSS_TOP / _GOSS_RUNS),
        sources=(_GOSS, _WORDS),
        setting=_setting(),
    ),
    Case(
        key="linear",
        unit="",
        # n = 1, equal branches: no run ends with four fifths on one branch.
        expected=lambda: 0.0,
        measured=lambda: _settled(engine.many(engine.Bridge(long_cm=engine.SHORT_CM, exponent=1))),
        # None of 100; allowed 5 of them.
        tolerance=0.05,
        sources=(_LINEAR,),
        setting=_setting(long_cm=engine.SHORT_CM, exponent=1.0),
    ),
    Case(
        key="trapped",
        unit="",
        # 3576 marks on the long branch after 30 minutes: 20²/(20² + 3596²), one ant in 32,300.
        expected=lambda: _choice_by_hand(0.0, _LEFT_BY_30 + _BACK_BY_30),
        measured=_late_chance,
        tolerance=1e-12,
        sources=(_TRAPPED, _COUNTS, _CHOICE),
        setting=_setting(late="on"),
        derived=True,
    ),
)
