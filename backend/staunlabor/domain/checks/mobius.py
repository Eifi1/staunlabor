"""The strip with one side, checked: the four half-twists of the band cut down the
middle, counted by the engine from the crossings of its edge with its middle line;
the long band out of the cut at a third and the two rings out of two half-twists,
against MathWorld's table; the one edge's length; a point of the surface; and
Schwartz' limit for paper. That last one holds the page's figure to the theorem
and tests no model: the engine computes no paper.

The task named two references from memory, and both hold. English Wikipedia's
"Möbius strip" gives the band out of the cut at a third "two half-twists" (after
Pickover) and the band out of the cut down the middle four, two from the paper's
own half-twist passed twice and two from the way its halves wrap round each other.
It is the same band: its edge winds twice round its middle line in both, which is
four half-twists once it is laid out as a plain ring, and about two along the band
as it is drawn. The page says both. The same article writes
that Schwartz' proof "still awaits peer review and publication"; the arXiv record's
note says the *Annals of Mathematics* accepted it. Of his paper the abstract was
read, not the proof.

There is no route: what is measured is the engine's own functions, which the
browser port (``simulate/mobius.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mobius_strip as engine

_WIKI = "https://en.wikipedia.org/wiki/M%C3%B6bius_strip"
_MATHWORLD = "https://mathworld.wolfram.com/MoebiusStrip.html"

_MIDDLE = Source(
    cite="Wikipedia, “Möbius strip”, §Properties",
    url=_WIKI,
    quote="Cutting a Möbius strip along the centerline with a pair of scissors yields one long strip with four "
    "half-twists in it (relative to an untwisted annulus or cylinder) rather than two separate strips.",
)
_EDGE = Source(
    cite="Wikipedia, “Möbius strip”, §Properties",
    url=_WIKI,
    quote="For a Möbius strip formed by gluing and twisting a rectangle, it has twice the length of the centerline "
    "of the strip.",
)
_SURFACE = Source(
    cite="E. W. Weisstein, “Möbius Strip”, MathWorld, eqs. (1)–(3)",
    url=_MATHWORLD,
    quote="A Möbius strip of half-width w with midcircle of radius R and at height z=0 can be represented "
    "parametrically by x = [R+scos(1/2t)]cost, y = [R+scos(1/2t)]sint, z = ssin(1/2t), for s in [-w,w] and t in "
    "[0,2pi).",
)
_TABLE = Source(
    cite="E. W. Weisstein, “Möbius Strip”, MathWorld, table of the paradromic rings",
    url=_MATHWORLD,
    quote="half-twists, cuts, divs., result: 1, 1, 3, 1 band, length 2, 1 Möbius strip, length 1",
)
_RINGS = Source(
    cite="E. W. Weisstein, “Möbius Strip”, MathWorld, table of the paradromic rings",
    url=_MATHWORLD,
    quote="half-twists, cuts, divs., result: 2, 1, 2, 2 bands, length 1",
)
_SHORTEST = Source(
    cite="R. E. Schwartz, “The Optimal Paper Moebius Band”, arXiv:2308.12641, abstract",
    url="https://arxiv.org/abs/2308.12641",
    quote="In this paper we prove that a smooth embedded paper Moebius band must have aspect ratio greater than √3.",
)

#: The page's strip, written out again (cm), and where on its edge the surface is compared: a third round.
_LENGTH = 40.0
_WIDTH = 5.0
_T = 2 * math.pi / 3


def _wound() -> float:
    """Half-twists of the long band, pulled apart: two for each time its edge winds round its middle line."""
    (piece,) = engine.pieces(1, "middle")
    lane = engine.lane_cm(piece.lane_cm, 1.0)
    middle = engine.curve(1, lane, piece.rounds)
    edge = engine.curve(1, lane + piece.width_cm / 2, piece.rounds)
    return 2.0 * abs(engine.linking(middle, edge))


def _off_axis() -> float:
    # The engine begins its strip half a round after the source.
    x, y, _ = engine.at(1, _T / (2 * math.pi) - 0.5, _WIDTH / 2)
    return math.hypot(x, y)


def _setting(twists: int = 1, cut: str = "none", way: float = 0.0, apart: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"twists": twists, "cut": cut, "way": way, "apart": apart}


CASES: tuple[Case, ...] = (
    Case(
        key="middle",
        unit="",
        expected=lambda: 4.0,
        measured=_wound,
        tolerance=1e-9,
        sources=(_MIDDLE,),
        setting=_setting(cut="middle", way=1.0, apart=1.0),
    ),
    Case(
        key="third",
        unit="cm",
        # "Length 2": twice the strip's 40 cm.
        expected=lambda: 2 * _LENGTH,
        measured=lambda: max(p.length_cm for p in engine.pieces(1, "third")),
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=_setting(cut="third", way=2.0, apart=1.0),
    ),
    Case(
        key="rings",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: float(len(engine.figures(engine.Strip(2, "middle", 1.0)).pieces)),
        tolerance=1e-9,
        sources=(_RINGS,),
        setting=_setting(twists=2, cut="middle", way=1.0, apart=1.0),
    ),
    Case(
        key="edge",
        unit="cm",
        expected=lambda: 2 * _LENGTH,
        measured=lambda: engine.figures(engine.Strip()).pieces[0].edge_cm,
        tolerance=1e-9,
        sources=(_EDGE,),
        setting=_setting(way=2.0),
    ),
    Case(
        key="surface",
        unit="cm",
        # R + w·cos(60°) = 6.366 + 1.25 cm from the axis of the ring.
        expected=lambda: _LENGTH / (2 * math.pi) + _WIDTH / 2 * math.cos(_T / 2),
        measured=_off_axis,
        tolerance=1e-9,
        sources=(_SURFACE,),
        setting=_setting(),
    ),
    Case(
        key="shortest",
        unit="cm",
        # √3 · 5 cm = 8.66 cm.
        expected=lambda: math.sqrt(3) * _WIDTH,
        measured=lambda: engine.SHORTEST_CM,
        tolerance=1e-9,
        sources=(_SHORTEST,),
        setting=_setting(),
    ),
)
