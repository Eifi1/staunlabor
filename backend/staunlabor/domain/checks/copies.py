"""From one to billions, checked: thirty doublings from one piece; the pieces of the
wanted length after five rounds, counted out (derived); Svec's example of 80 %; the
3.33 rounds a tenth of the pieces costs; his measured series, a hundred thousandfold
thinner; and the copies Jansson and Hedman measured when the starters had run out.

The task's references were written from memory; they hold. A tenfold is 3.32 rounds,
which Svec prints as 3.33. That the starters end the copying is not agreed: it is
Jansson and Hedman's finding, against older views.

The page draws the browser port (``simulate/copies.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' formulas and readings by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dna_copies as engine

_URL_PCR = "https://en.wikipedia.org/wiki/Polymerase_chain_reaction"
_URL_QPCR = "https://en.wikipedia.org/wiki/Real-time_polymerase_chain_reaction"
_URL_SVEC = "https://pmc.ncbi.nlm.nih.gov/articles/PMC4822216/"
_URL_PLATEAU = "https://pmc.ncbi.nlm.nih.gov/articles/PMC6403077/"
_URL_MULLIS = "https://www.nobelprize.org/prizes/chemistry/1993/mullis/lecture/"
_CITE_SVEC = (
    "D. Svec et al., “How good is a PCR efficiency estimate: Recommendations for precise and robust qPCR efficiency "
    "assessments”, Biomolecular Detection and Quantification 3 (2015) 9–16"
)
_CITE_PLATEAU = (
    "L. Jansson, J. Hedman, “Challenging the proposed causes of the PCR plateau phase”, Biomolecular Detection and "
    "Quantification 17 (2019) 100082"
)

_THIRTY = Source(
    cite="Wikipedia, “Polymerase chain reaction”, §Procedure",
    url=_URL_PCR,
    quote="The formula used to calculate the number of DNA copies formed after a given number of cycles is 2ⁿ, where n is "
    "the number of cycles. Thus, a reaction set for 30 cycles results in 2³⁰, or 1,073,741,824 copies of the original "
    "double-stranded DNA target region.",
)
_MULLIS = Source(
    cite="K. B. Mullis, Nobel Lecture, 8 December 1993",
    url=_URL_MULLIS,
    quote="I confirmed that two to the tenth power was about a thousand and that two to the twentieth power was about a "
    "million, and that two to the thirtieth power was around a billion, close to the number of base pairs in the human "
    "genome.",
)
_SAME_SIZE = Source(
    cite="K. B. Mullis, Nobel Lecture, 8 December 1993",
    url=_URL_MULLIS,
    quote="I could make an arbitrarily large number of copies of any sequence I chose and what’s more, most of the "
    "copies after a few cycles would be the same size.",
)
_EIGHTY = Source(
    cite=f"{_CITE_SVEC}, §1",
    url=_URL_SVEC,
    quote="For example, let say a test tube contains 100 target molecules and after one amplification cycle it contains "
    "180 molecules, E = 80%, since 80% of the target molecules present were amplified.",
)
_SLOPE = Source(
    cite=f"{_CITE_SVEC}, §1",
    url=_URL_SVEC,
    quote="A plot of the Cq's versus the logarithm of the target concentrations is constructed and is expected to be "
    "linear with a negative slope. For a 10-fold dilution series the slope is −3.33 when E = 100%.",
)
_EIGHTFOLD = Source(
    cite="Wikipedia, “Real-time polymerase chain reaction”, §Modeling",
    url=_URL_QPCR,
    quote="For example, a DNA sample whose Cq precedes that of another sample by 3 cycles contained 2³ = 8 times more "
    "template.",
)
_READINGS = Source(
    cite=f"{_CITE_SVEC}, Supplement Table 1, column “18S Realplex”",
    url=_URL_SVEC,
    quote="Concentration 10: 25.64, 25.46, 25.57, 25.53 … Concentration 1000000: 8.31, 8.51, 8.1, 8.47. Measured Cq "
    "values used in the first data set in the study.",
)
_BEST = Source(
    cite=f"{_CITE_SVEC}, §2.2",
    url=_URL_SVEC,
    quote="Best estimate of E is expected with all four technical replicates. This gave E = 0.951 (Supplement Table 1).",
)
_YIELD = Source(
    cite=f"{_CITE_PLATEAU}, Tables 1 and 6, the first entry for 0.3 μM",
    url=_URL_PLATEAU,
    quote="invA assay 88 bp, Ex Taq HS, 1 U, 45 cycles, 1x: 299 ± 19 ng, 92%. … MW amplicon (Da): 54407",
)
_LIMIT = Source(
    cite=f"{_CITE_PLATEAU}, §2.6",
    url=_URL_PLATEAU,
    quote="Theoretical product yield (g), given that amplicon generation is limited by the primer amount: C primer × V × "
    "NA × MW amplicon × 1.660539 × 10⁻²⁴ where C primer is the primer concentration, 0.3 × 10⁻⁶–1.5 × 10⁻⁶ M; V is the "
    "reaction volume, 2.0 × 10⁻⁵ L",
)
_DEPLETION = Source(
    cite=f"{_CITE_PLATEAU}, §3.4",
    url=_URL_PLATEAU,
    quote="Our results indicate that primer depletion is the dominating limiting factor for continued product formation.",
)

#: The means of the four readings of the thinnest and of the strongest solution, by hand.
_THIN = (25.64 + 25.46 + 25.57 + 25.53) / 4
_STRONG = (8.31 + 8.51 + 8.10 + 8.47) / 4


def _setting(start: float, efficiency: float, rounds: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pieces at the start, the efficiency and the round."""
    return {"start": start, "efficiency": efficiency, "rounds": rounds}


def _after(start: float, efficiency: float, rounds: int) -> engine.Round:
    return engine.run(engine.Tube(start, efficiency), rounds)[-1]


def _later(efficiency: float, thin: float, strong: float) -> float:
    """By how many rounds the thinner tube shines later."""
    return engine.light_round(engine.Tube(thin, efficiency)) - engine.light_round(engine.Tube(strong, efficiency))


CASES: tuple[Case, ...] = (
    Case(
        key="billion",
        unit="",
        expected=lambda: 2.0**30,
        measured=lambda: _after(1.0, 1.0, 30).copies,
        # The page counts the starters used on the way: 0.015 % fewer copies.
        tolerance=0.001,
        sources=(_THIRTY, _MULLIS),
        setting=_setting(1.0, 1.0, 30.0),
    ),
    Case(
        key="wanted",
        unit="",
        # 32 double pieces, 10 of them with a longer strand: two for every round.
        expected=lambda: 2.0**5 - 2 * 5,
        measured=lambda: _after(1.0, 1.0, 5).short,
        # Rounding only.
        tolerance=1e-9,
        sources=(_SAME_SIZE,),
        derived=True,
        setting=_setting(1.0, 1.0, 5.0),
    ),
    Case(
        key="eighty",
        unit="",
        expected=lambda: 180.0,
        measured=lambda: _after(100.0, 0.8, 1).copies,
        tolerance=1e-9,
        sources=(_EIGHTY,),
        setting=_setting(100.0, 0.8, 1.0),
    ),
    Case(
        key="tenfold",
        unit="",
        expected=lambda: 3.33,
        measured=lambda: _later(1.0, 100.0, 1000.0),
        # Svec prints 3.33 for log₂10 = 3.3219: a quarter of a per cent.
        tolerance=0.003,
        sources=(_SLOPE, _EIGHTFOLD),
        setting=_setting(100.0, 1.0, 27.0),
    ),
    Case(
        key="diluted",
        unit="",
        expected=lambda: _THIN - _STRONG,
        measured=lambda: _later(engine.MEASURED_EFFICIENCY, 10.0, 1e6),
        # The readings of one solution lie up to 0.4 rounds apart, their means some 0.1 off: 0.2 of 17.2.
        tolerance=0.012,
        sources=(_READINGS, _BEST),
        setting=_setting(10.0, engine.MEASURED_EFFICIENCY, 32.0),
    ),
    Case(
        key="spent",
        unit="",
        # 299 ng, a copy weighing 54407 Da: 3.31·10¹².
        expected=lambda: 299e-9 / (54407 * 1.660539e-24),
        measured=lambda: _after(1000.0, 1.0, 45).copies,
        # Their six yields with 0.3 μM of starters are 82 to 114 % of what these allow.
        tolerance=0.2,
        sources=(_YIELD, _LIMIT, _DEPLETION),
        setting=_setting(1000.0, 1.0, 45.0),
    ),
)
