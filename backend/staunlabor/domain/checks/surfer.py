"""The surfer who throws dice, checked: Wikipedia's eleven pages against the
exact fractions printed with their drawing, and at ``d = 0.5`` against the
formula for any ``d`` printed there too; the three pages of Page, Brin, Motwani
and Winograd's own figure; the link farm of the textbook on a ring of six pages;
the factor the rounds shrink by, after Haveliwala and Kamvar; and a run of the
dice against the share.

The task's references were written from memory; all were read on 2026-12-22. The
Stanford hosts did not answer that day, so the papers and the textbook's chapter
were read as the Internet Archive keeps them, and their addresses here are the
archive's. The figure's numbers are read off the page image.

What is measured is what the page shows: the engine's shares, its rounds, its
run. Only the farm's case is derived: the textbook gives ``y = x/(1 − β²) +
c·m/n`` for any ``x`` from outside, and drops the target's own ``(1 − β)/n``;
the case puts that and the ring's five pages into ``x``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import page_rank as engine

_URL_FILE = "https://commons.wikimedia.org/wiki/File:PageRanks-Example.svg"
_URL_ANATOMY = "https://web.archive.org/web/20201231220419/http://infolab.stanford.edu/~backrub/google.html"
_URL_REPORT = "https://web.archive.org/web/20161229073427/http://ilpubs.stanford.edu:8090/422/1/1999-66.pdf"
_URL_SECOND = "https://web.archive.org/web/20101128042625/http://nlp.stanford.edu/pubs/secondeigenvalue.pdf"
_URL_MINING = "https://web.archive.org/web/20210225045936/http://infolab.stanford.edu/~ullman/mmds/ch5.pdf"

_EXACT = Source(
    cite="Wikimedia Commons, “PageRanks-Example.svg” (the drawing in Wikipedia's “PageRank”), the description",
    url=_URL_FILE,
    quote="Numeric examples of PageRank values in a small graph with a damping factor of 0.85. The exact solution is: "
    "R = [PR(A), PR(B), …, PR(K)] = 1/579662461 · (19002201, 222822800, 198772220, 22657320, 46886400, 22657320, "
    "9372840, 9372840, 9372840, 9372840, 9372840)",
)
_ANY_D = Source(
    cite="Wikimedia Commons, “PageRanks-Example.svg”, the description, the fifth row",
    url=_URL_FILE,
    quote="And here’s the solution for any arbitrary damping factor d: R_d = 1/((d+1)·(7 d⁴ + 28 d² + 12 d − 132)) · "
    "[… 12 (d+1)(4 d² − 3 d − 1) …]",
)
_FORMULA = Source(
    cite="Wikipedia, “PageRank”, §Damping factor",
    url="https://en.wikipedia.org/wiki/PageRank",
    quote="PR(p_i) = (1−d)/N + d Σ_{p_j ∈ M(p_i)} PR(p_j)/L(p_j) … When calculating PageRank, pages with no outbound "
    "links are assumed to link out to all other pages in the collection.",
)
_THREE = Source(
    cite="L. Page, S. Brin, R. Motwani and T. Winograd, “The PageRank Citation Ranking: Bringing Order to the Web”, "
    "Stanford technical report 1999-66, §2.4 and figure 3",
    url=_URL_REPORT,
    quote="Figure 3 shows a consistent steady state solution for a set of pages. [Figure 3: A 0.4, B 0.2, C 0.4; "
    "A → B 0.2, A → C 0.2, B → C 0.2, C → A 0.4]",
)
_FARM = Source(
    cite="J. Leskovec, A. Rajaraman and J. D. Ullman, “Mining of Massive Datasets”, §5.4.2",
    url=_URL_MINING,
    quote="Let there be n pages on the Web in total, and let some of them be a spam farm … with a target page t and m "
    "supporting pages. … y = x/(1 − β²) + c m/n where c = β(1 − β)/(1 − β²) = β/(1 + β).",
)
_RATE = Source(
    cite="T. H. Haveliwala and S. D. Kamvar, “The Second Eigenvalue of the Google Matrix”, Stanford technical report "
    "(2003), abstract and the section on convergence",
    url=_URL_SECOND,
    quote="For any matrix A = [cP + (1 − c)E]^T … the second eigenvalue of A has modulus |λ₂| ≤ c. … For PageRank, the "
    "typical value of c has been given as 0.85; for this value of c, Theorem 2 thus implies that the convergence rate "
    "of the power method |λ₂/λ₁| for any web link matrix A is 0.85.",
)
_SURFER = Source(
    cite="S. Brin and L. Page, “The Anatomy of a Large-Scale Hypertextual Web Search Engine” (1998), §2.1.2",
    url=_URL_ANATOMY,
    quote='We assume there is a "random surfer" who is given a web page at random and keeps clicking on links, never '
    'hitting "back" but eventually gets bored and starts on another random page. The probability that the random '
    "surfer visits a page is its PageRank.",
)

_ELEVEN = engine.NETWORKS["eleven"]


def _farm() -> float:
    d, n, m = 0.85, 12, 6
    # The ring's pages A to E hold t, t(1 + d), … t(1 + d + … + d⁴), with t = (1 − d)/n;
    # with the target's own t, d times E's share comes to x = t(1 + … + d⁵).
    x = (1 - d**6) / n
    return 100 * (x / (1 - d**2) + d / (1 + d) * m / n)


def _run() -> float:
    walk = engine.surf(_ELEVEN, 0.85, engine.begin(_ELEVEN, 1998), 100_000)
    return 100 * walk.visits[1] / walk.clicks


def _rate() -> float:
    wrong = engine.rounds(_ELEVEN, 0.85, 60)
    return wrong[60] / wrong[59]


CASES: tuple[Case, ...] = (
    Case(
        key="eleven",
        unit="%",
        expected=lambda: 100 * 222_822_800 / 579_662_461,
        measured=lambda: 100 * engine.shares(_ELEVEN, 0.85)[1],
        # Both exact but for the doubles' last digits.
        tolerance=1e-9,
        sources=(_EXACT, _FORMULA),
        setting={"network": "eleven", "d": 0.85},
    ),
    Case(
        key="half",
        unit="%",
        # The fifth row over its denominator, d + 1 cancelled: 12 · (−1.5)/(−118.5625).
        expected=lambda: 100 * 12 * (4 * 0.5**2 - 3 * 0.5 - 1) / (7 * 0.5**4 + 28 * 0.5**2 + 12 * 0.5 - 132),
        measured=lambda: 100 * engine.shares(_ELEVEN, 0.5)[4],
        tolerance=1e-9,
        sources=(_ANY_D,),
        setting={"network": "eleven", "d": 0.5},
    ),
    Case(
        key="three",
        unit="%",
        expected=lambda: 40.0,
        measured=lambda: 100 * engine.shares(engine.NETWORKS["three"], 1.0)[0],
        # d = 1 is taken 10⁻⁹ short of it, which moves the share by about as much.
        tolerance=1e-7,
        sources=(_THREE,),
        setting={"network": "three", "d": 1.0},
    ),
    Case(
        key="farm",
        unit="%",
        expected=_farm,
        measured=lambda: 100 * engine.shares(engine.web(engine.NETWORKS["ring"], 6), 0.85)[5],
        tolerance=1e-9,
        sources=(_FARM,),
        setting={"network": "ring", "farm": 6.0, "d": 0.85},
        derived=True,
    ),
    Case(
        key="rate",
        unit="",
        expected=lambda: 0.85,
        measured=_rate,
        # After sixty rounds the faster parts are gone; about 10⁻⁵ of the share is left to compare.
        tolerance=1e-6,
        sources=(_RATE,),
        setting={"network": "eleven", "d": 0.85},
    ),
    Case(
        key="run",
        unit="%",
        expected=lambda: 100 * 222_822_800 / 579_662_461,
        measured=_run,
        # A run of dice: over 100 000 clicks B's count scatters by some 0.12 points of 38.4, 0.3 %; three times that.
        tolerance=0.01,
        sources=(_SURFER, _EXACT),
        setting={"network": "eleven", "d": 0.85, "seed": 1998.0, "clicks": 100_000.0},
    ),
)
