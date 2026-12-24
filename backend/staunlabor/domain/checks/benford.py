"""The one comes first most often, checked: a first 9 by Newcomb's equally
likely mantissae, worked out over the band of the nines (his table's 0.0458,
Benford's 0.046); a second nought, his second column's 0.1197, the ten bands
of the noughts added up; the first 96 powers of two, 29 of them starting with
1 as Wikipedia's table counts them, here in whole numbers; the house numbers
1 to 1999, 1111 of them with a first 1, near Hill's 5/9; a stick broken twice
(derived), its share of first ones from the product's distribution function
`z − z ln z` summed over the decades; and the χ² limit of the page's test,
eight degrees of freedom at 5 %, against Wikipedia's table.

The task's references were written from memory. Newcomb's note was read from
the Internet Archive's scan of the *American Journal of Mathematics* 4 (1881),
its table off the page's picture; Benford's paper from the Archive's scan of
the *Proceedings of the American Philosophical Society* 78 (1938). Hill's
paper behind Project Euclid's and Cal Poly's bot challenges was not got round:
it was read in the author's version of 20 March 1996, which MIT
OpenCourseWare keeps, and is cited by its DOI.

The expected values are the sources' statements worked here by other means
(the bands' edges, whole numbers, the product's distribution function, the
printed table); the measured side is the engine as the page asks it.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import benford as engine

_NEWCOMB = (
    "S. Newcomb, “Note on the Frequency of Use of the Different Digits in Natural Numbers”, "
    "American Journal of Mathematics 4 (1881), 39–40"
)
_NEWCOMB_URL = "https://archive.org/details/sim_american-journal-of-mathematics_1881_4/page/n41/mode/1up"
_HILL = (
    "T. P. Hill, “A Statistical Derivation of the Significant-Digit Law”, Statistical Science 10 (1995), "
    "354–363, doi:10.1214/ss/1177009869; read in the author's version of 20 March 1996"
)
_HILL_URL = (
    "https://ocw.mit.edu/courses/hst-508-quantitative-genomics-fall-2005/"
    "2336fc0608052c67fa90a24ddac62f6f_hill_stat_der_96.pdf"
)

_MANTISSAE = Source(
    cite=f"{_NEWCOMB}, p. 40 and its table",
    url=_NEWCOMB_URL,
    quote="The law of probability of the occurrence of numbers is such that all mantissæ of their logarithms are "
    "equally probable. In other words, every part of a table of anti-logarithms is entered with equal frequency. We "
    "thus find the required probabilities of occurrence in the case of the first two significant digits of a "
    "natural number to be: Dig. First Digit. Second Digit. 0 … 0.1197 1 0.3010 0.1139 2 0.1761 0.1088 3 0.1249 "
    "0.1043 4 0.0969 0.1003 5 0.0792 0.0967 6 0.0669 0.0934 7 0.0580 0.0904 8 0.0512 0.0876 9 0.0458 0.0850",
)
_BENFORD = Source(
    cite="F. Benford, “The Law of Anomalous Numbers”, Proceedings of the American Philosophical Society 78 "
    "(1938), no. 4, 551–572, p. 553 and eq. (1), p. 554",
    url="https://archive.org/details/sim_proceedings-of-the-american-philosophical-society_1938_78/page/553/mode/1up",
    quote="The frequency of first 1's is then seen to be 0.306, which is about equal to the common logarithm of 2. "
    "[…] These resemblances persist throughout, and finally there is 0.047 to be compared with log 10/9, or 0.046. "
    "The frequency of first digits thus follows closely the logarithmic relation F_a = log ((a + 1)/a), (1) where "
    "F_a is the frequency of the digit a in the first place of used numbers.",
)
_SECOND = Source(
    cite=f"{_HILL}, p. 2, eq. (2)",
    url=_HILL_URL,
    quote="The exact laws for the first two significant digits (also given by Newcomb) are (1) Prob(first "
    "significant digit = d) = log10(1 + d^−1) d = 1, 2, . . . , 9 and (2) Prob(second significant digit = d) = "
    "Σ_{k=1}^{9} log10(1 + (10k + d)^−1) d = 0, 1, 2, . . . , 9.",
)
_POWERS = Source(
    cite="Wikipedia, “Benford's law”, §Examples (revision 1388987920 of 2026-12-01)",
    url="https://en.wikipedia.org/w/index.php?title=Benford%27s_law&oldid=1388987920#Examples",
    quote="Another example is the leading digit of 2^n. The sequence of the first 96 leading digits (1, 2, 4, 8, 1, "
    "3, 6, 1, 2, 5, 1, 2, 4, 8, 1, 3, 6, 1, ... ) exhibits closer adherence to Benford's law than is expected for "
    "random sequences of the same length, because it is derived from a geometric sequence. Leading digit | "
    "Occurrence Count | Share | Per Benford's law: 1 | 29 | 30.2 % | 30.1 %",
)
_DENSITY = Source(
    cite=f"{_HILL}, p. 5",
    url=_HILL_URL,
    quote="The source of difficulty, and much of the fascination of the problem, is that this set {D1 = 1} does not "
    "have a natural density among the integers […] It is easy to see that the empirical density of {D1 = 1} "
    "oscillates repeatedly between 1/9 and 5/9, and thus it is theoretically possible to assign any number in "
    "[1/9, 5/9] as the “probability” of this set.",
)
_PRODUCT = Source(
    cite="Wikipedia, “Distribution of the product of two random variables”, §Uniformly distributed independent "
    "random variables (revision 1379327542 of 2026-10-09)",
    url="https://en.wikipedia.org/w/index.php?title=Distribution_of_the_product_of_two_random_variables"
    "&oldid=1379327542",
    quote="Let Z be the product of two independent variables Z = X_1 X_2 each uniformly distributed on the interval "
    "[0,1] […] First of all, letting Z_2 = X_1 X_2 its CDF is F_{Z_2}(z) = Pr[Z_2 ≤ z] = ∫_{x=0}^1 Pr[X_2 ≤ z/x] "
    "f_{X_1}(x) dx = ∫_{x=0}^z 1 dx + ∫_{x=z}^1 z/x dx = z − z log z, 0 < z ≤ 1",
)
_CHI2 = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Table of χ² values vs p-values (revision 1378642953 of "
    "2026-10-05), after Fisher and Yates, Statistical Tables, 6th ed., Table IV",
    url="https://en.wikipedia.org/w/index.php?title=Chi-squared_distribution&oldid=1378642953",
    quote="The table below gives a number of p-values matching to χ² for the first 10 degrees of freedom. […] 8 | "
    "2.73 | 3.49 | 4.59 | 5.53 | 7.34 | 9.52 | 11.03 | 13.36 | 15.51 | 20.09 | 26.12 […] p-value (probability) | "
    "0.95 | 0.90 | 0.80 | 0.70 | 0.50 | 0.30 | 0.20 | 0.10 | 0.05 | 0.01 | 0.001",
)

#: The figures the cases are worked for, written out again from the sources.
_POWERS_COUNTED = 96
_POWERS_ONES = 29
_STREET = 1999
_BREAKS = 2
_TABLE_LIMIT = 15.51
_FREEDOM = 8


def _band(lo: float, hi: float) -> float:
    """The share of the decade's mantissae from ``lo`` to ``hi``, by Newcomb's
    equally likely mantissae: the band's width over the decade's, in natural
    logarithms."""
    return (math.log(hi) - math.log(lo)) / math.log(10)


def _second_nought() -> float:
    """A second nought: the mantissae from ``a.0`` to ``a.1`` for every first ``a``."""
    return sum(_band(a, a + 0.1) for a in range(1, 10))


def _powers_ones() -> float:
    """The powers ``2⁰ … 2⁹⁵`` with a first 1, in whole numbers."""
    return float(sum(1 for n in range(_POWERS_COUNTED) if str(2**n)[0] == "1"))


def _two_breaks_ones() -> float:
    """``F(2·10⁻ⁿ) − F(10⁻ⁿ)`` summed over the decades, ``F(z) = z − z ln z``."""

    def cdf(z: float) -> float:
        return z - z * math.log(z)

    return sum(cdf(2 * 10.0**-n) - cdf(10.0**-n) for n in range(1, 60))


def _setting(**more: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its start, and what a case changes."""
    start = engine.Setup()
    return {
        "data": start.data,
        "position": float(start.position),
        "factor": start.factor,
        "group": start.group,
        "powers": float(start.powers),
        "houses": float(start.houses),
        "breaks": float(start.breaks),
        "seed": float(start.seed),
        **more,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="nine",
        unit="",
        # The band from 9 to 10: ln(10/9)/ln 10 = 0.045757, Newcomb's 0.0458.
        expected=lambda: _band(9, 10),
        measured=lambda: engine.law(1)[8],
        # Two ways to the same logarithm: rounding only.
        tolerance=1e-12,
        sources=(_MANTISSAE, _BENFORD),
        setting=_setting(),
    ),
    Case(
        key="second",
        unit="",
        # Σ_a ln((a + 0.1)/a)/ln 10 = 0.119679, Newcomb's 0.1197.
        expected=_second_nought,
        measured=lambda: engine.law(2)[0],
        # Nine bands added in another order: rounding only.
        tolerance=1e-12,
        sources=(_MANTISSAE, _SECOND),
        setting=_setting(position=2.0),
    ),
    Case(
        key="powers",
        unit="",
        expected=_powers_ones,
        measured=lambda: float(engine.counts(engine.powers(_POWERS_COUNTED))[0]),
        # A count: one power read wrong would make it 28 or 30.
        tolerance=1e-12,
        sources=(_POWERS,),
        setting=_setting(data="powers", powers=float(_POWERS_COUNTED)),
    ),
    Case(
        key="houses",
        unit="",
        expected=lambda: float(Fraction(5, 9)),
        measured=lambda: engine.counts(engine.houses(_STREET))[0] / _STREET,
        # 1111/1999 is 5/9 plus 4/17991, 0.04 % of it; a street of 19,999
        # houses would come within 0.004 %. A thousandth allows the 1999.
        tolerance=1e-3,
        sources=(_DENSITY,),
        setting=_setting(data="houses", houses=float(_STREET)),
    ),
    Case(
        key="two_breaks",
        unit="",
        # Σ_n F(2·10⁻ⁿ) − F(10⁻ⁿ) = 0.241348.
        expected=_two_breaks_ones,
        measured=lambda: engine.broken_law(_BREAKS)[0],
        # A closed distribution function against the gamma tail: rounding only.
        tolerance=1e-12,
        sources=(_PRODUCT,),
        derived=True,
        setting=_setting(data="stick", breaks=float(_BREAKS)),
    ),
    Case(
        key="limit",
        unit="",
        expected=lambda: _TABLE_LIMIT,
        measured=lambda: engine.limit(_FREEDOM),
        # The table's two decimals: 15.51 stands for 15.505 to 15.515, half a
        # hundredth, 3.2·10⁻⁴ of it.
        tolerance=3.3e-4,
        sources=(_CHI2,),
        setting=_setting(),
    ),
)
