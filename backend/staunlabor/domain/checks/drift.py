"""Chance in heredity, checked: one draw of four copies against the sixteen
ways English Wikipedia lists; how far the shares of Buri's bottles spread after
nineteen generations against the value his own table gives; the bottles that still
held both kinds against his count; the chance of a variant that a fifth of the
copies carry against Wikipedia's rule; and the mean times until a new copy, and
one that half the copies carry, has taken over, against the diffusion formula.

The task's references were written from memory. Buri's paper (*Evolution* 10,
367, 1956) was read in the copy a Caltech course offers; its numbers are those of
series I, 107 bottles. Its table 13 was typed in from the page's picture and
agrees with its own sums (``tests/unit/test_experiment_drift.py``). Kimura and
Ohta (1969) was not read; Wikipedia credits them with ``4N``.

What is measured is the engine's
:func:`~staunlabor.domain.experiments.genetic_drift.outlook` and
:func:`~staunlabor.domain.experiments.genetic_drift.figures`, the numbers the page
shows through its port (``simulate/drift.ts``, held to the engine by
``engine-cases.json``). The expected values are the sources', worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import genetic_drift as engine

_URL_DRIFT = "https://en.wikipedia.org/wiki/Genetic_drift"
_URL_FIXATION = "https://en.wikipedia.org/wiki/Fixation_(population_genetics)"
_URL_BURI = "https://www.rpgroup.caltech.edu/embl_pboc_2023/assets/pdfs/buri1956.pdf"
_CITE_BURI = "P. Buri, “Gene Frequency in Small Populations of Mutant Drosophila”, Evolution 10, 367–402 (1956)"

_SIXTEEN = Source(
    cite="Wikipedia, “Genetic drift”, §Probability and allele frequency",
    url=_URL_DRIFT,
    quote="Since all bacteria in the original solution are equally likely to survive when the solution shrinks, the "
    "four survivors are a random sample from the original colony. The probability that each of the four survivors has "
    "a given allele is 1/2 … In other words, each of the 16 possible allele combinations is equally likely to occur, "
    "with probability 1/16.",
)
_BINOMIAL = Source(
    cite="Wikipedia, “Genetic drift”, §Wright–Fisher model",
    url=_URL_DRIFT,
    quote="The Wright–Fisher model (named after Sewall Wright and Ronald Fisher) assumes that generations do not "
    "overlap (for example, annual plants have exactly one generation per year) and that each copy of the gene found "
    "in the new generation is drawn independently at random from all copies of the gene in the old generation. The "
    "formula to calculate the probability of obtaining k copies of an allele that had frequency p in the last "
    "generation is then (2N)!/(k!(2N − k)!)·p^k·q^(2N − k)",
)
_SETUP = Source(
    cite=f"{_CITE_BURI}, p. 368",
    url=_URL_BURI,
    quote="Two culture series of 107 and 105 bottles respectively were initiated at a gene frequency of 0.50 by "
    "introducing 16 bw75/bw flies, 8 male and 8 female, into culture bottles … Each successive generation of each "
    "bottle was inititated with 16 flies chosen according to the genotypic array in a random sample of 16 flies, "
    "8 male and 8 female, drawn from among the F1 individuals of the preceding generation of the same culture.",
)
_VARIANCE = Source(
    cite=f"{_CITE_BURI}, p. 396 and table 17, p. 395",
    url=_URL_BURI,
    quote="The expected total variance of gene frequency among populations, including those fixed, is given for any "
    "generation by the formula: σ²_q = q₀(1 − q₀)[1 − (1 − 1/2Ne)^n] (Wright, 1942), where q₀ is the initial "
    "frequency and n the number of generations. … Theoretical values were calculated assuming 2Ne values of 18 and "
    "23 for series I and II respectively. … Gen. 19 … Total variance, Series I: σ²_th .166, σ²_A .170",
)
_EFFECTIVE = Source(
    cite=f"{_CITE_BURI}, p. 381",
    url=_URL_BURI,
    quote="genes, theoretically = 32 in the present case. … Values of 17.86 and 22.99 were obtained for series I and "
    "II respectively. These estimates of the average value of 2Ne for each of the two series can be used as a means "
    "of judging the homogeneity of the array of observed variances with respect to this parameter.",
)
_COUNTED = Source(
    cite=f"{_CITE_BURI}, table 13, p. 386, and p. 378",
    url=_URL_BURI,
    quote="Series I. Distributions of numbers of bw75 genes among the cultures of each generation … Generation 19 | "
    "Total fixed bw 30 | Total fixed bw75 28 | Total newly fixed 3 | Total frequency 52 … the ratio of fixation at "
    "the two extremes is 30 (bw): 28 (bw75), approaching equality as would be expected in the absence of selection.",
)
_CHANCE = Source(
    cite="Wikipedia, “Fixation (population genetics)”, §Neutral alleles",
    url=_URL_FIXATION,
    quote="Because the effect of natural selection is stipulated to be negligible, the probability at any given time "
    "that an allele will ultimately become fixed at its locus is simply its frequency p in the population at that "
    "time. For example, if a population includes allele A with frequency equal to 20%, and allele a with frequency "
    "equal to 80%, there is an 80% chance that after an infinite number of generations a will be fixed at the locus "
    "(assuming genetic drift is the only operating evolutionary force).",
)
_TIME = Source(
    cite="Wikipedia, “Genetic drift”, §Time to fixation or loss",
    url=_URL_DRIFT,
    quote="One forward-looking formula used for approximating the expected time before a neutral allele becomes fixed "
    "through genetic drift, according to the Wright–Fisher model, is T̄_fixed = −4Ne(1 − p)ln(1 − p)/p where T is the "
    "number of generations, Ne is the effective population size, and p is the initial frequency for the given allele.",
)
_FOUR_N = Source(
    cite="Wikipedia, “Fixation (population genetics)”, §Time",
    url=_URL_FIXATION,
    quote="Kimura and Ohta (1969) showed that a new mutation that eventually fixes will spend an average of 4Ne "
    "generations as a polymorphism in the population.",
)

#: Buri's numbers, written out again by hand.
_BOTTLES = 107
_DECIDED = 30 + 28
_LAST = 19


def _setting(animals: int, share: float, generation: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the bottles, the page's dice, and the generation they run to."""
    return {"animals": animals, "share": share, "seed": engine.EXHIBIT_SEED, "generation": generation}


CASES: tuple[Case, ...] = (
    Case(
        key="four",
        unit="%",
        # Of the sixteen ways two are all alike: 14/16 = 87.5 % still hold both.
        expected=lambda: 100 * (1 - 2 / 16),
        measured=lambda: 100 * engine.outlook(engine.Population(2, 0.5), 1).both[1],
        tolerance=1e-12,
        sources=(_SIXTEEN, _BINOMIAL),
        setting=_setting(2, 0.5, 1),
    ),
    Case(
        key="spread",
        unit="",
        # ¼·(1 − (17/18)^19) = 0.1656; the mean of x(1 − x) is ¼ less the variance.
        expected=lambda: 0.166,
        measured=lambda: 0.25 - engine.outlook(engine.Population(9, 0.5), _LAST).mixed[_LAST] / 2,
        # Printed to three digits: half of the last, 0.0005 of 0.166, is 0.30 %.
        tolerance=0.0031,
        sources=(_VARIANCE, _EFFECTIVE),
        setting=_setting(9, 0.5, _LAST),
    ),
    Case(
        key="buri",
        unit="",
        # 107 − 30 − 28 = 49 bottles; the model with nine flies expects 50.2.
        expected=lambda: _BOTTLES - _DECIDED,
        measured=lambda: _BOTTLES * engine.outlook(engine.Population(9, 0.5), _LAST).both[_LAST],
        # Chance alone scatters such a count by √(107·0.469·0.531) = 5.2; twice that is 21 % of 49.
        tolerance=0.21,
        sources=(_COUNTED, _SETUP, _EFFECTIVE),
        setting=_setting(9, 0.5, _LAST),
    ),
    Case(
        key="fifth",
        unit="%",
        # Four of twenty copies: 20 %.
        expected=lambda: 20.0,
        measured=lambda: 100 * engine.figures(engine.Population(10, 0.2)).takes_over,
        tolerance=1e-12,
        sources=(_CHANCE,),
        setting=_setting(10, 0.2, 0),
    ),
    Case(
        key="newcomer",
        unit="",
        # 4·50 = 200 generations; the draws themselves take 196.7.
        expected=lambda: 4 * 50.0,
        measured=lambda: engine.figures(engine.Population(50, 0.01)).decided_taken,
        # 4N is the limit of a share of naught, 0.5 % over the formula at 1/100, and the
        # formula takes time as flowing: about two generations of two hundred. 2 % in all.
        tolerance=0.02,
        sources=(_FOUR_N, _TIME),
        setting=_setting(50, 0.01, 0),
    ),
    Case(
        key="half",
        unit="",
        # −4·16·½·ln ½/½ = 64·ln 2 = 44.4 generations; the draws themselves take 42.7.
        expected=lambda: 64 * math.log(2),
        measured=lambda: engine.figures(engine.Population(16, 0.5)).decided_taken,
        # As above, some two generations, here of 44: 5 %.
        tolerance=0.05,
        sources=(_TIME,),
        setting=_setting(16, 0.5, 0),
    ),
)
