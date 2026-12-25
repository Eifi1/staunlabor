"""Important, seen from where, checked: the lecture's web of four pages seen
from page 1, from pages 1 and 2 and from all four, against the numbers its slide
prints; what a link farm makes of the share that comes in, against its factor of
3.6; the shop's share when every page has a vote, against the same lecture's sum
with the term it drops as very small put back (derived); and two start pages
against Haveliwala's equation 10, the mean of their single views, each worked
out here round by round.

The slide cuts its two-digit numbers off instead of rounding them (0.118 stands
as 0.11), so those two cases allow a hundredth. Stanford's paper servers and vldb.org
did not serve the papers on 2026-12-25: the report of 1998 was read in the
University of Leipzig's copy, Haveliwala's paper in Northeastern University's,
and TrustRank's own paper was not read; what the page says of it is Wikipedia's
and the lecture's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import trusted_start as engine

_URL_SLIDES = "https://snap.stanford.edu/class/cs246-2023/slides/10-spam.pdf"
_CITE_SLIDES = "J. Leskovec, M. Ghashami, “Mining Massive Datasets” (CS246, Stanford, 2023), lecture 10"

_FOUR = Source(
    cite=f"{_CITE_SLIDES}, p. 13, “Example: Topic-Specific PageRank”",
    url=_URL_SLIDES,
    quote="Suppose S = {1}, β = 0.8 … stable 0.294 0.118 0.327 0.261 … S={1,2,3,4}, β=0.8: r=[0.13, 0.10, 0.39, 0.36] "
    "… S={1,2}, β=0.8: r=[0.26, 0.20, 0.29, 0.23]",
)
_JUMP = Source(
    cite=f"{_CITE_SLIDES}, p. 12",
    url=_URL_SLIDES,
    quote="A_ij = β M_ij + (1 − β)/|S| if i ∈ S; β M_ij + 0 otherwise … We weighted all pages in the teleport set S "
    "equally",
)
_REPORT = Source(
    cite="L. Page, S. Brin, R. Motwani, T. Winograd, “The PageRank Citation Ranking: Bringing Order to the Web” "
    "(1998), §6",
    url="https://www.informatik.uni-leipzig.de/~jtiepmar/lehre/ads/ss19/literature/Page%20et.al.%201998.pdf",
    quote="Intuitively the E vector corresponds to the distribution of web pages that a random surfer periodically "
    "jumps to. As we see below, it can be used to give broad general views of the Web or views which are focussed and "
    "personalized to a particular individual.",
)
_BOOST = Source(
    cite=f"{_CITE_SLIDES}, p. 57, “Analysis”",
    url=_URL_SLIDES,
    quote="y = x/(1 − β²) + c M/N where c = β/(1 + β) … For β = 0.85: y = 3.6 x + 0.46 M/N. Multiplier effect for "
    "acquired PageRank",
)
_SUM = Source(
    cite=f"{_CITE_SLIDES}, p. 56",
    url=_URL_SLIDES,
    quote="x: PageRank contributed by accessible pages; y: PageRank of target page t … Rank of each “owned” page = "
    "β y/M + (1 − β)/N … y = x + β M [β y/M + (1 − β)/N] + (1 − β)/N … Very small; ignore",
)
_BLEND = Source(
    cite="T. H. Haveliwala, “Topic-Sensitive PageRank: A Context-Sensitive Ranking Algorithm for Web Search”, "
    "IEEE Transactions on Knowledge and Data Engineering 15 (2003), §3.2, eq. 10",
    url="https://www.ccs.neu.edu/home/vip/teach/IRcourse/4_webgraph/lecture_notes/topic-sensitive-pagerank-tkde.pdf",
    quote="Let w_j be the coefficient used to weight the jth rank vector, with Σ_j w_j = 1 … Then note that the "
    "equality Σ_j [w_j PR(α, v_j)] = PR(α, Σ_j [w_j v_j]) holds, as shown in Appendix A.",
)

#: The site's web without its farm, written out again: who links to each page from A to J, and out of how many links.
_TOWN_INTO = (
    ((7, 3), (9, 1)),
    ((0, 2), (2, 2), (3, 1)),
    ((1, 1), (4, 2)),
    ((2, 2), (4, 2)),
    (),
    ((0, 2), (6, 2), (7, 3)),
    ((5, 1), (8, 1)),
    ((6, 2),),
    ((7, 3),),
    (),
)


def _by_rounds(start: int, page: int) -> float:
    """The share of ``page`` seen from ``start`` alone: 400 rounds of handing on, the bored part back to the start."""
    held = [0.0] * 10
    held[start] = 1.0
    for _ in range(400):
        held = [
            0.85 * sum(held[j] / out for j, out in into) + (0.15 if i == start else 0.0)
            for i, into in enumerate(_TOWN_INTO)
        ]
    return held[page]


def _farmed(d: float, m: int, pages: int) -> float:
    """The lecture's sum solved for ``y`` with nothing linking in and the shop's own jumps kept."""
    return ((1 - d) / pages) / (1 - d * d) + d / (1 + d) * m / pages


def _four(homes: tuple[int, ...]) -> engine.Web:
    return engine.Web(web="four", d=0.8, farm=0, homes=homes)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the web, ``d``, the farm, the page taken in, and the start pages by letter
    ("all" for every page)."""
    return {"web": "town", "d": 0.85, "farm": 8.0, "caught": 0.0, "homes": "all", **values}


def _boosted() -> float:
    f = engine.figures(engine.Web(caught=True, homes=(0,)))
    return f.shares[9] / f.entering


CASES: tuple[Case, ...] = (
    Case(
        key="one",
        unit="%",
        expected=lambda: 29.4,
        measured=lambda: 100 * engine.figures(_four((0,))).shares[0],
        # 5/17 = 0.29412 against three printed digits.
        tolerance=0.0017,
        sources=(_FOUR, _JUMP, _REPORT),
        setting=_setting(web="four", d=0.8, farm=0.0, homes="A"),
    ),
    Case(
        key="pair",
        unit="%",
        expected=lambda: 29.0,
        measured=lambda: 100 * engine.figures(_four((0, 1))).shares[2],
        # The slide cuts off after two digits: up to a hundredth of 0.29.
        tolerance=0.034,
        sources=(_FOUR, _JUMP),
        setting=_setting(web="four", d=0.8, farm=0.0, homes="AB"),
    ),
    Case(
        key="all",
        unit="%",
        expected=lambda: 39.0,
        measured=lambda: 100 * engine.figures(_four(())).shares[2],
        # Cut off after two digits: up to a hundredth of 0.39.
        tolerance=0.026,
        sources=(_FOUR,),
        setting=_setting(web="four", d=0.8, farm=0.0),
    ),
    Case(
        key="boost",
        unit="",
        expected=lambda: 3.6,
        measured=_boosted,
        # 1/(1 − 0.85²) = 3.6036 against the slide's two digits.
        tolerance=0.0015,
        sources=(_BOOST, _SUM),
        setting=_setting(caught=1.0, homes="A"),
    ),
    Case(
        key="farm",
        unit="%",
        # 3.6036 · 0.15/18 + 0.45946 · 8/18 = 0.23423.
        expected=lambda: 100 * _farmed(0.85, 8, 18),
        measured=lambda: 100 * engine.figures(engine.Web()).shares[9],
        # The same sum by another hand.
        tolerance=1e-9,
        sources=(_SUM, _BOOST),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="blend",
        unit="%",
        # Bread seen from soup, 35.56 %, and from the telescope, 5.93 %: the mean is 20.74 %.
        expected=lambda: 100 * (_by_rounds(2, 1) + _by_rounds(6, 1)) / 2,
        measured=lambda: 100 * engine.figures(engine.Web(farm=0, homes=(2, 6))).shares[1],
        # 0.85^400 is naught to every digit; rounding only.
        tolerance=1e-9,
        sources=(_BLEND,),
        setting=_setting(farm=0.0, homes="CG"),
    ),
)
