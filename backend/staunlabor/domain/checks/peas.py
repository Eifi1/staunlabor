"""Mendel's peas, checked: the children all round and a quarter of the grandchildren
wrinkled, as Wikipedia's rules say; the 1850 wrinkled ones of Mendel's 7324; how many
of the round grandchildren hide the wrinkled copy, against his 372 of 565; the cross
back to the wrinkled parent, half and half, against his 102 of 208; and how often ten
peas in a row hide it, as Fisher reckoned.

Mendel's numbers were read in the German original (MendelWeb's text, which answers
without encryption only) and are quoted here from the open English translation of
2016. Fisher's paper of 1936 was read in the copy the University of Adelaide put
online; his own address for it no longer holds the file, so Wikipedia's archived link
to that copy is given.

What is measured is the engine's
:func:`~staunlabor.domain.experiments.mendel_peas.chances` and
:func:`~staunlabor.domain.experiments.mendel_peas.figures`, which the page shows through
its port (``simulate/peas.ts``, held to the engine by ``engine-cases.json``). The
expected values are the sources', worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mendel_peas as engine

_URL_MENDEL = "https://doi.org/10.1534/genetics.116.195198"
_CITE_MENDEL = (
    "G. Mendel, “Versuche über Pflanzen-Hybriden” (1866), translated by S. Abbott and D. J. Fairbanks as "
    "“Experiments on Plant Hybrids”, Genetics 204, 407–422 (2016)"
)

_UNIFORM = Source(
    cite="Wikipedia, “Mendelian inheritance”, §Law of dominance and uniformity",
    url="https://en.wikipedia.org/wiki/Mendelian_inheritance",
    quote="If two parents are mated with each other who differ in one genetic characteristic for which they are both "
    "homozygous (each pure-bred), all offspring in the first generation (F1) are equal to the examined "
    "characteristic in genotype and phenotype showing the dominant trait.",
)
_SQUARE = Source(
    cite="Wikipedia, “Punnett square”, §Monohybrid cross",
    url="https://en.wikipedia.org/wiki/Punnett_square",
    quote="The probability of an individual offspring's having the genotype BB is 25%, Bb is 50%, and bb is 25%. The "
    "ratio of the phenotypes is 3:1, typical for a monohybrid cross.",
)
_HARVEST = Source(
    cite=_CITE_MENDEL,
    url=_URL_MENDEL,
    quote="First experiment: Shape of the seeds. From 253 hybrids, 7324 seeds were obtained in the second "
    "experimental year. Of these seeds 5474 were round or somewhat rounded, and 1850 were angular wrinkled. The "
    "resulting ratio is 2.96:1.",
)
_SOWN = Source(
    cite=_CITE_MENDEL,
    url=_URL_MENDEL,
    quote="First experiment: Of 565 plants raised from round seeds of the first generation, 193 produced only round "
    "seeds and thus remained constant in this character; 372, however, simultaneously produced round and angular "
    "seeds in the ratio 3:1. Thus the number of hybrid types relative to the number of constant types is 1.93:1.",
)
_BACK = Source(
    cite=_CITE_MENDEL,
    url=_URL_MENDEL,
    quote="The fertilisations were … (2) the hybrid with the pollen of ab, … and (4) ab with the pollen of the hybrid. "
    "… in the second experiment, 31 round yellow, 26 round green, 27 angular yellow, and 26 angular green seeds; and "
    "in the fourth experiment, 24 round yellow, 25 round green, 22 angular yellow, and 27 angular green seeds.",
)
_TEN = Source(
    cite="R. A. Fisher, “Has Mendel's Work been Rediscovered?”, Annals of Science 1, 115–137 (1936), p. 125",
    url="https://web.archive.org/web/20110413101103/http://digital.library.adelaide.edu.au/dspace/bitstream/2440/"
    "15123/1/144.pdf",
    quote="If each offspring has an independent probability, .75, of displaying the dominant character, the "
    "probability that all ten will do so is (.75)^10, or .0563.",
)


def _setting(partner: str, seeds: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: pure grandparents, the first child, its partner and the harvest."""
    return {"mother": 0, "father": 2, "child": 1, "partner": partner, "seeds": seeds}


def _figures(partner: str, seeds: int) -> engine.PeasFigures:
    return engine.figures(engine.Bed(partner=partner, seeds=seeds))


def _hiding() -> float:
    """Of the round grandchildren, the share with a hidden copy."""
    pure, hidden, _ = engine.chances(1, 1)
    return hidden / (pure + hidden)


CASES: tuple[Case, ...] = (
    Case(
        key="children",
        unit="%",
        # RR gives only R, rr only r: every child is Rr, and round.
        expected=lambda: 100.0,
        measured=lambda: 100 * (1 - engine.chances(0, 2)[2]),
        tolerance=1e-12,
        sources=(_UNIFORM,),
        setting=_setting("self", engine.POD),
    ),
    Case(
        key="quarter",
        unit="%",
        expected=lambda: 25.0,
        measured=lambda: 100 * _figures("self", engine.POD).expected,
        tolerance=1e-12,
        sources=(_SQUARE,),
        setting=_setting("self", 100),
    ),
    Case(
        key="harvest",
        unit="",
        expected=lambda: 1850.0,
        measured=lambda: engine.MOST_SEEDS * _figures("self", engine.MOST_SEEDS).expected,
        # Chance alone scatters such a count by √(7324·¼·¾) = 37; twice that is 4 % of 1850.
        tolerance=0.04,
        sources=(_HARVEST,),
        setting=_setting("self", engine.MOST_SEEDS),
    ),
    Case(
        key="hiding",
        unit="%",
        # 372 of 565.
        expected=lambda: 100 * 372 / 565,
        measured=lambda: 100 * _hiding(),
        # √(⅔·⅓/565) = 1.98 percentage points; twice that is 6 % of 65.8.
        tolerance=0.06,
        sources=(_SOWN,),
        setting=_setting("self", 565),
    ),
    Case(
        key="back",
        unit="",
        # 27 + 26 of 110 and 22 + 27 of 98: 102 of 208.
        expected=lambda: 27.0 + 26 + 22 + 27,
        measured=lambda: 208 * _figures("wrinkled", 208).expected,
        # √(208·½·½) = 7.2; twice that is 14 % of 102.
        tolerance=0.14,
        sources=(_BACK,),
        setting=_setting("wrinkled", 208),
    ),
    Case(
        key="ten",
        unit="%",
        expected=lambda: 5.63,
        measured=lambda: 100 * _figures("self", 10).unseen,
        # Printed to three digits: half of the last, 0.005 of 5.63, is 0.09 %.
        tolerance=0.001,
        sources=(_TEN,),
        setting=_setting("self", 10),
    ),
)
