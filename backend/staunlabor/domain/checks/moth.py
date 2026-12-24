"""The moth that turned black, checked: one year of selection by the formula Cook and
Turner give for Haldane's; Haldane's fifty generations from 1 to 99 per cent; the dark
moths that hide a pale copy; the pale ones that newcomers keep up in sooty air
(derived); and two of the forty counts at Caldy Common, one from each of two papers.

Haldane's own paper of 1924 is not open; he is quoted by way of Cook and Turner's open
article on what he actually said. The page's setting was chosen to lie close to the
forty counts, so the two of them test the fit, not a forecast.

What is measured is the engine's
:func:`~staunlabor.domain.experiments.peppered_moth.figures` and
:func:`~staunlabor.domain.experiments.peppered_moth.run`, which the page shows through its
port (``simulate/moth.ts``, held to the engine by ``engine-cases.json``). The expected
values are the sources', worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import peppered_moth as engine

_CITE_HALDANE = (
    "L. M. Cook and J. R. G. Turner, “Fifty per cent and all that: what Haldane actually said”, Biological Journal "
    "of the Linnean Society 129, 765–771 (2020), p. {page}"
)
_URL_HALDANE = "https://eprints.whiterose.ac.uk/160446/1/blz169.pdf"

_STEP = Source(
    cite=_CITE_HALDANE.format(page=766),
    url=_URL_HALDANE,
    quote="If 1 + s dominant alleles contribute to the next generation for every recessive allele, then s is the "
    "selection coefficient. If the frequency of dominant alleles in generation n is qn then "
    "qn+1 = (1 + s)qn/[1 + s.qn(2 − qn)].",
)
_FIFTY = Source(
    cite=_CITE_HALDANE.format(page=766),
    url=_URL_HALDANE,
    quote="There is one generation per year. The literature suggested to Haldane (1924: 26) a frequency of perhaps 1% "
    "in 1848 and 99% 50 generations later; he concluded that whatever caused this change, ‘the fertility of the "
    "dominants must be 50% greater than that of the recessives’.",
)
_HIDDEN = Source(
    cite=_CITE_HALDANE.format(page=767),
    url=_URL_HALDANE,
    quote="During that period, the melanic frequency fell from 94.2 to 2.7%. … If the allele frequency of typical is "
    "estimated as the square root of the frequency of the typical phenotype then there would have been ~40% "
    "heterozygous melanics at the start",
)
_1985 = Source(
    cite="B. S. Grant and C. A. Clarke, “An examination of intraseasonal variation in the incidence of melanism in "
    "peppered moths”, Journal of the Lepidopterists' Society 53, 99–103 (1999), Table 1, the rows of 1985",
    url="https://images.peabody.yale.edu/lepsoc/jls/1990s/1999/1999-53(3)99-Grant.pdf",
    quote="June (=A) and July (=B) catch records of B. betularia phenotypes (Mel. = melanics, T + I = typicals and f. "
    "insularia) at Caldy Common between 1959 through 1998. … 85A 189 144 / 85B 271 256",
)
_1991 = Source(
    cite="C. A. Clarke, F. M. M. Clarke and B. Grant, “Biston betularia (Geometridae), the peppered moth, in Wirral, "
    "England”, Journal of the Lepidopterists' Society 47, 17–21 (1993), abstract",
    url="https://images.peabody.yale.edu/lepsoc/jls/1990s/1993/1993-47(1)17-Clarke.pdf",
    quote="The melanic form of the peppered moth, Biston betularia form “carbonaria,” has continued to decline in "
    "frequency, comprising only 25.8% of a sample of 933 moths trapped on the Wirral peninsula near Liverpool, "
    "England, in 1991.",
)

#: Haldane's place: no newcomers. And the page's.
_HALDANE = {"start": 0.01, "sooty": 1.5, "newcomers": 0.0, "clears": 1974}
_PAGE = {"start": 0.01, "sooty": 1.5, "clean": 0.85, "newcomers": 0.03, "clears": 1974}
#: So many newcomers that 94.2 % of the moths are dark in sooty air: 5.8 % pale is 3 m.
_NORTH = {**_PAGE, "newcomers": 0.058 / 3}


def _figures(setting: dict[str, float], year: int) -> engine.MothFigures:
    return engine.figures(engine.Place(**setting), year)


def _hand_year() -> float:
    """1 % dark moths after a year at s = 0.5, by the quoted formula."""
    q = 1 - math.sqrt(0.99)
    q = 1.5 * q / (1 + 0.5 * q * (2 - q))
    return 100 * (1 - (1 - q) ** 2)


def _years_to_99() -> float:
    shares = [engine.seen(genes) for genes in engine.run(engine.Place(**_HALDANE))]
    return float(next(i for i, share in enumerate(shares) if share >= 0.99))


CASES: tuple[Case, ...] = (
    Case(
        key="year",
        unit="%",
        expected=_hand_year,
        measured=lambda: 100 * _figures(_HALDANE, 1849).dark,
        tolerance=1e-9,
        sources=(_STEP,),
        setting={**_HALDANE, "year": 1849},
    ),
    Case(
        key="fifty",
        unit="",
        expected=lambda: 50.0,
        measured=_years_to_99,
        # Reckoned year by year, 50 generations need 43 % and not 50; the end is as soft: 98 % is
        # reached after 35 years. So an allowance and not a scatter.
        tolerance=0.15,
        sources=(_FIFTY,),
        setting={**_HALDANE, "year": 1898},
    ),
    Case(
        key="hidden",
        unit="%",
        expected=lambda: 40.0,
        measured=lambda: 100 * _figures(_NORTH, 1959).hidden,
        # "~40%": rounded to the ten, half of which is 5 of 40.
        tolerance=0.125,
        sources=(_HIDDEN,),
        setting={**_NORTH, "year": 1959},
    ),
    Case(
        key="floor",
        unit="%",
        # Derived: after a year the dark copies are (1 - m) w q/(w + (1 - w) p²). They stay as many
        # if w + (1 - w) p² = (1 - m) w, so p² = m w/(w - 1) = 0.03 · 1.5/0.5.
        expected=lambda: 100 * 0.03 * 1.5 / 0.5,
        measured=lambda: 100 * (1 - _figures(_PAGE, 1973).dark),
        tolerance=1e-6,
        sources=(_STEP,),
        derived=True,
        setting={**_PAGE, "year": 1973},
    ),
    Case(
        key="half",
        unit="%",
        # 189 + 271 dark ones, 144 + 256 others.
        expected=lambda: 100 * 460 / 860,
        measured=lambda: 100 * _figures(_PAGE, 1985).dark,
        # Chance alone scatters such a share by √(0.535 · 0.465/860) = 1.7 points; twice that is 6.4 % of it.
        tolerance=0.064,
        sources=(_1985,),
        setting={**_PAGE, "year": 1985},
    ),
    Case(
        key="quarter",
        unit="%",
        expected=lambda: 25.8,
        measured=lambda: 100 * _figures(_PAGE, 1991).dark,
        # √(0.258 · 0.742/933) = 1.4 points; twice that is 11 % of 25.8.
        tolerance=0.11,
        sources=(_1991,),
        setting={**_PAGE, "year": 1991},
    ),
)
