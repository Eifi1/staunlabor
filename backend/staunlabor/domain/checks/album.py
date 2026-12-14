"""The sticker album, checked: fifty single stickers against the 224.9603
Wikipedia states for ``n·H_n``, and their spread against its variance; Sardy &
Velenik's 930.84 packets of five for an album of 660 against their alternating
sum, and the 657 different stickers they give after 699 packets; the
exhibit's 680 stickers by the same sum (derived); and the chance to need more
than twice the mean against the union bound (derived).

The expected values are the sources' formulas, worked here in exact fractions
where they are sums; the engine's chain of the number of different stickers
in the album is the measured side. The note of Sardy & Velenik (Université de
Genève, 2010) is quoted from its PDF, its displayed formula written out in
LaTeX, and the publisher's name, the brand the site does not print, left out
of the quotes and the title.
"""

from __future__ import annotations

import math
from fractions import Fraction

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sticker_album as engine

_COUPON = "https://en.wikipedia.org/wiki/Coupon_collector%27s_problem"
_SV = "S. Sardy and Y. Velenik, “[…]: sticker rarity and cost-effective strategy”, Université de Genève (2010)"
_SV_URL = "https://www.unige.ch/~velenik/Vulg/Paninimania.pdf"

_FIFTY = Source(
    cite="Wikipedia, “Coupon collector's problem”, introduction and its note",
    url=_COUPON,
    quote="For example, when n = 50 it takes about 225 trials on average to collect all 50 coupons. […] E(50) = "
    "50(1 + 1/2 + 1/3 + ... + 1/50) = 224.9603, the expected number of trials to collect all 50 coupons.",
)
_EXPECTATION = Source(
    cite="Wikipedia, “Coupon collector's problem”, §Calculating the expectation",
    url=_COUPON,
    quote="Observe that the probability of collecting the i-th new coupon is p_i = \\frac{n - (i - 1)}{n} = "
    "\\frac{n - i + 1}n. Therefore, t_i has geometric distribution with expectation \\frac{1}{p_i} = "
    "\\frac n{n - i + 1}. […] \\operatorname{E}(T) = n \\cdot H_n = n \\log n + \\gamma n + \\frac{1}{2} + "
    "O(1/n)",
)
_VARIANCE = Source(
    cite="Wikipedia, “Coupon collector's problem”, §Calculating the variance",
    url=_COUPON,
    quote="Using the independence of random variables t_i, we obtain: \\operatorname{Var}(T) = "
    "\\operatorname{Var}(t_1 + \\cdots + t_n) […] = n^2 \\cdot \\left(\\frac{1}{1^2} + \\frac{1}{2^2} + \\cdots + "
    "\\frac{1}{n^2} \\right) - n \\cdot \\left(\\frac{1}{1} + \\frac{1}{2} + \\cdots + \\frac{1}{n} \\right) < "
    "\\frac{\\pi^2}{6} n^2",
)
_SV_SINGLES = Source(
    cite=f"{_SV}, §1 and §3.1",
    url=_SV_URL,
    quote="buying one packet of 5 different stickers for CHF 1; […] The album comprises 660 different stickers. […] "
    "This problem can easily be solved explicitly, yielding in particular an expected number of required purchases "
    "equal to n(1 + 1/2 + · · · + 1/n) ≃ n(log n + 0.577). In particular for n = 660, this leads to approximately "
    "4666.3 stickers, or CHF 933.27.",
)
_SV_PACKETS = Source(
    cite=f"{_SV}, §3.1, citing W. Stadje, “The collector's problem with group drawings”, Adv. Appl. Probab. 22 "
    "(1990) 866–882, and I. Adler and S. M. Ross, J. Appl. Probab. 38 (2001) 737–746",
    url=_SV_URL,
    quote="In our case, the situation is slightly more complicated, since 5 different stickers are obtained each "
    "time a packet is purchased. Of course, one should not expect the latter constraint to affect significantly the "
    "conclusion […] This situation has also been treated analytically [4, 2] yielding for example an expectation of "
    "the number of required packets of five stickers equal to \\binom{660}{5} \\sum_{j=1}^{660} (-1)^{j+1} "
    "\\frac{\\binom{660}{j}}{\\binom{660}{5} - \\binom{660-j}{5}} \\simeq 930.84.",
)
_SV_TABLE = Source(
    cite=f"{_SV}, §2.2 and Table 1",
    url=_SV_URL,
    quote="Consider first the situation where a single person buys independent packets of five stickers. The "
    "average number of packets he needs to complete the album is 931 as one can read on Figure 2. And on average, "
    "with one fourth (i.e., 233 packets), he can obtain 550 different stickers; with another 233 packets, he can "
    "obtain 640 different stickers; with another 233 packets, 657 different stickers; finally another 233 packets "
    "are needed to complete the album with 660 different stickers.",
)
_UNION = Source(
    cite="Wikipedia, “Coupon collector's problem”, §Tail estimates, revision of 8 October 2026 (the section was "
    "taken out of the article on 11 October 2026)",
    url="https://en.wikipedia.org/w/index.php?title=Coupon_collector%27s_problem&oldid=1379115808#Tail_estimates",
    quote="Let {Z}_i^r denote the event that the i-th coupon was not picked in the first r trials. Then P\\left [ "
    "{Z}_i^r \\right ] = \\left(1-\\frac{1}{n}\\right)^r \\le e^{-r / n}. […] Via a union bound over the n "
    "coupons, we obtain P\\left [ T > \\beta n \\log n \\right ] = P \\left [ \\bigcup_i {Z}_i^{\\beta n \\log n} "
    "\\right ] \\le n \\cdot P [ {Z}_1^{\\beta n \\log n} ] \\le n^{-\\beta + 1}.",
)
_PRICE = Source(
    cite="E. Price, CS 388R Randomized Algorithms, Lecture 5: Coupon Collector; Balls and Bins (UT Austin, "
    "Fall 2019), §1",
    url="https://www.cs.utexas.edu/~ecprice/courses/randomized/fa19/notes/lec5.pdf",
    quote="P[element i not seen by time T ] = (1 − 1/n)^T, so by union bound P[any element not seen by time T ] ≤ "
    "n(1 − 1/n)^T ≈ ne^{−T/n}.",
)


def _harmonic(n: int, power: int = 1) -> Fraction:
    return sum((Fraction(1, i**power) for i in range(1, n + 1)), Fraction(0))


def _mean_singles(n: int) -> Fraction:
    """Wikipedia's ``n·H_n``."""
    return n * _harmonic(n)


def _sd_singles(n: int) -> float:
    """The square root of Wikipedia's ``n²·H_n^(2) − n·H_n``."""
    return math.sqrt(n * n * _harmonic(n, 2) - n * _harmonic(n))


def _packets(n: int, k: int) -> Fraction:
    """Sardy & Velenik's alternating sum for packets of ``k`` different
    stickers, ``C(n, k)·Σ_j (−1)^(j+1)·C(n, j)/(C(n, k) − C(n − j, k))``."""
    whole = math.comb(n, k)
    total = Fraction(0)
    for j in range(1, n + 1):
        total += Fraction((-1) ** (j + 1) * math.comb(n, j), whole - math.comb(n - j, k))
    return whole * total


#: The rounds of Sardy & Velenik's table: three quarters of their 931.
_TABLE_PACKETS = 699
#: Their 657, rounded to a whole sticker.
_TABLE_STICKERS = 657


def _table_measured() -> float:
    return engine.share(660, 5, 1, _TABLE_PACKETS)[-1] * 660


def _twice() -> int:
    """More than twice the exhibit's mean: past this many packets."""
    return math.floor(2 * engine.spread(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET).mean)


def _union() -> float:
    """The union bound with packets: each sticker is missing from ``t``
    packets with ``(1 − k/n)^t``, and the album short with at most ``n`` times
    that."""
    n, k = engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET
    return n * (1 - k / n) ** _twice()


def _setting(stickers: int, packet: int, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the album, a packet and, for a case
    that opens packets, how many."""
    return {"stickers": stickers, "packet": packet, "collectors": 1, **more}


CASES: tuple[Case, ...] = (
    Case(
        key="fifty",
        unit="",
        expected=lambda: float(_mean_singles(50)),
        measured=lambda: engine.spread(50, 1).mean,
        # Fractions on one side, a chain of fifty floats on the other: rounding only.
        tolerance=1e-12,
        sources=(_FIFTY, _EXPECTATION),
        setting=_setting(50, 1),
    ),
    Case(
        key="fifty_spread",
        unit="",
        expected=lambda: _sd_singles(50),
        measured=lambda: engine.spread(50, 1).sd,
        tolerance=1e-10,
        sources=(_VARIANCE,),
        setting=_setting(50, 1),
    ),
    Case(
        key="packets",
        unit="",
        expected=lambda: float(_packets(660, 5)),
        measured=lambda: engine.spread(660, 5).mean,
        tolerance=1e-12,
        sources=(_SV_PACKETS, _SV_SINGLES),
        setting=_setting(660, 5),
    ),
    Case(
        key="table",
        unit="",
        expected=lambda: float(_TABLE_STICKERS),
        measured=_table_measured,
        # The note's whole stickers: half a sticker either way.
        tolerance=0.5 / _TABLE_STICKERS,
        sources=(_SV_TABLE,),
        setting=_setting(660, 5, rounds=_TABLE_PACKETS),
    ),
    Case(
        key="exhibit",
        unit="",
        expected=lambda: float(_packets(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET)),
        measured=lambda: engine.spread(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET).mean,
        tolerance=1e-12,
        sources=(_SV_PACKETS,),
        derived=True,
        setting=_setting(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET),
    ),
    Case(
        key="twice",
        unit="",
        expected=_union,
        measured=lambda: engine.beyond(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET, _twice()),
        # The bound counts an album short of two stickers twice; here those
        # are some 2 in 10 000 of the short ones: a part in a thousand allows that.
        tolerance=1e-3,
        sources=(_UNION, _PRICE),
        derived=True,
        setting=_setting(engine.EXHIBIT_STICKERS, engine.EXHIBIT_PACKET, rounds=_twice()),
    ),
)
