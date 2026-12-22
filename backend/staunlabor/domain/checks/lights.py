"""All the lights on, checked: the 5 × 5 grid's share of solvable starts
against Anderson and Feil's rank 23 and "one-fourth"; the fewest presses for
their configuration ``f`` against the four strategies they print, ``Rf`` and
it plus their quiet patterns ``n₁`` and ``n₂``; the ring of seven, every start
solvable, against Sitaraman's lemma (``n ≢ 0 (mod 3)``); the ring of six, a
quarter of the starts, from Sitaraman's quiet pattern ``1, 1, 0, 1, 1, 0`` and
the count ``2^(|V| − δ)`` of a seminar's notes (derived); the 9 × 9 grid's 256
ways from all on to all off against Anderson and Feil's table and OEIS A075462;
and the 5 × 5 grid's 15 presses from all on to all off against OEIS A075464 and
Jaap's Puzzle Page.

The task's references were written from memory. Anderson and Feil's article
holds as cited (*Mathematics Magazine* 71 (1998), no. 4, 300–303), read from
the archived scan; English Wikipedia's "Lights Out (game)" from its wikitext;
German Wikipedia has no article on the puzzle. The ring's solvability, wanted
"from a source", is Sitaraman's Lemma 3.4 (2016), read from the journal's PDF.
The commercial toy is not named on the page; the 5 × 5 grid is.

What is measured is the engine's
:func:`~staunlabor.domain.experiments.lights_out.figures`, the numbers the page
shows; the expected values are worked by hand from the sources' printed vectors
and statements, never from the engine's elimination.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lights_out as engine

_URL_AF = "https://web.archive.org/web/20140815155142/https://www.math.ksu.edu/math551/math551a.f06/lights_out.pdf"
_CITE_AF = "M. Anderson, T. Feil, “Turning Lights Out with Linear Algebra”, Mathematics Magazine 71 (1998), no. 4"
_URL_SITARAMAN = "https://pubs.lib.umn.edu/index.php/mjum/article/download/4127/2818/18923"
_CITE_SITARAMAN = (
    "M. Sitaraman, “Symmetrizing elements of the kernel to characterize the solvability of the σ+ Lights Out puzzle "
    "on various geometrical arrangements”, Minnesota Journal of Undergraduate Mathematics 2 (2016), no. 1"
)

_AF_OBSERVATIONS = Source(
    cite=f"{_CITE_AF}, p. 300",
    url=_URL_AF,
    quote="1. Pushing a button twice is equivalent to not pushing it at all. Hence, for any given configuration, we "
    "need consider only solutions in which each button is pushed no more than once. 2. The state of a button depends "
    "only on how often (whether even or odd) it and its neighbors have been pushed. Hence, the order in which the "
    "buttons are pushed is immaterial.",
)
_AF_RANK = Source(
    cite=f"{_CITE_AF}, p. 301",
    url=_URL_AF,
    quote="Having done this calculation, we see that the matrix E is of rank 23, with two free variables x5,4 and "
    "x5,5 in the last two columns.",
)
_AF_QUARTER = Source(
    cite=f"{_CITE_AF}, p. 302",
    url=_URL_AF,
    quote="THEOREM 1. A configuration b is winnable if and only if b is perpendicular to the two vectors n1 and n2. "
    "… Since the dimension of the null space is 2, and the scalar field is Z2, it follows from this theorem that of "
    "the 2²⁵ possible configurations, only one-fourth of them are winnable.",
)
_AF_VECTORS = Source(
    cite=f"{_CITE_AF}, pp. 301–302",
    url=_URL_AF,
    quote="n1 = (0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0)^T and "
    "n2 = (1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1)^T.",
)
_AF_STRATEGIES = Source(
    cite=f"{_CITE_AF}, p. 302",
    url=_URL_AF,
    quote="THEOREM 2. Suppose that b is a winnable configuration. Then the four winning strategies for b are Rb, "
    "Rb + n1, Rb + n2, Rb + n1 + n2. We observed above that the configuration f is winnable. To find a winning "
    "strategy, we compute Rf (where we reshape f as a column vector): Rf = (0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, "
    "0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0)^T.",
)
_AF_TABLE = Source(
    cite=f"{_CITE_AF}, p. 303, the table of Null(A_n)",
    url=_URL_AF,
    quote="Of course if the dimension of the null space is zero, every configuration is winnable and the solution "
    "unique (if no buttons are pressed more than once). … [n, Dimension of Null(A_n):] 2 0, 3 0, 4 4, 5 2, 6 0, "
    "7 0, 8 0, 9 8, 10 0, 11 6",
)
_WIKI = Source(
    cite="Wikipedia, “Lights Out (game)”, §Mathematics",
    url="https://en.wikipedia.org/wiki/Lights_Out_(game)",
    quote="Firstly, the order in which the lights are pressed does not matter, as the result will be the same. "
    "Secondly, in a minimal solution, each light needs to be pressed no more than once, because pressing a light "
    "twice is equivalent to not pressing it at all.",
)
_RING = Source(
    cite=f"{_CITE_SITARAMAN}, p. 9, Lemma 3.4",
    url=_URL_SITARAMAN,
    quote="Consider a ring (a line connected onto itself) of length n. Then the ring is completely solvable iff "
    "n ≢ 0 (mod 3).",
)
_COMPLETELY = Source(
    cite=f"{_CITE_SITARAMAN}, p. 1, abstract",
    url=_URL_SITARAMAN,
    quote="A geometrical arrangement is said to be completely solvable if every initial configuration of ‘on’ and "
    "‘off’ bulbs has a unique configuration of ‘switch flips’ to turn all the bulbs in the initial configuration off.",
)
_RING_KERNEL = Source(
    cite=f"{_CITE_SITARAMAN}, p. 9, proof of Lemma 3.4",
    url=_URL_SITARAMAN,
    quote="Arguing as before, the pattern must be 1, 1, 0, 1, 1, 0, ... and since v(n) = 0, we may find an element "
    "of the kernel if and only if n ≡ 0 (mod 3).",
)
_DEFICIENCY = Source(
    cite="“Lights Out on Graphs”, seminar notes (Ben-Gurion University, D. Berend's seminar, 5 January 2004), p. 2",
    url="https://www.math.bgu.ac.il/~berend/teaching/Past-Courses/Seminar-03/talks/03-nadav-lights-out.pdf",
    quote="More generally, the light deficiency δ(G) of G, is the dimension of the kernel of M(G). Thus, there "
    "exist 2^(|V|−δ(G)) configurations that can be reached.",
)
_OEIS_WAYS = Source(
    cite="OEIS A075462",
    url="https://oeis.org/A075462",
    quote="a(n) is the number of solutions to the all-ones lights out problem on an n X n square. … 1, 1, 1, 16, 4, "
    "1, 1, 1, 256, 1, 64, 1, 1, 16, 1, 256, 4",
)
_OEIS_FEWEST = Source(
    cite="OEIS A075464",
    url="https://oeis.org/A075464",
    quote="a(n) is the minimum number of nontrivial switch flippings needed to solve the all-ones lights out "
    "problem on an n X n square. … 1, 4, 5, 4, 15, 28, 33, 40, 25, 44, 55, 72",
)
_JAAP = Source(
    cite="Jaap's Puzzle Page, “Lights Out”, §The number of positions",
    url="https://www.jaapsch.net/puzzles/lights.htm",
    quote="There is no position that needs more than 15 button presses to solve.",
)

#: Anderson and Feil's printed vectors written out again, five rows of five from the top left.
_F = "0100000100010100110110000"
_G = "1001000100011010100010000"
_RF = "0011000001000010100010000"
_N1 = "0111010101110111010101110"
_N2 = "1010110101000001010110101"
#: The 5 × 5 grid's rank and lamps, as the article states them.
_RANK_5 = 23
_LAMPS_5 = 25
#: The table's dimension of the null space for 9 × 9, and OEIS A075464's fewest for 5 × 5.
_NULL_9 = 8
_FEWEST_5 = 15


def _bits(text: str) -> tuple[int, ...]:
    return tuple(int(ch) for ch in text)


def _plus(*vectors: str) -> tuple[int, ...]:
    """The vectors added mod 2."""
    out = [0] * len(vectors[0])
    for v in vectors:
        out = [a ^ b for a, b in zip(out, _bits(v), strict=True)]
    return tuple(out)


def _fewest_of_four() -> int:
    """Theorem 2's four strategies for ``f``, their presses counted: the fewest."""
    four = (_plus(_RF), _plus(_RF, _N1), _plus(_RF, _N2), _plus(_RF, _N1, _N2))
    return min(sum(v) for v in four)


def _turns_spanned(pattern: str) -> int:
    """How many key sets the turns of ``pattern`` round the ring make by adding,
    none included: the quiet patterns, ``2^δ``."""
    n = len(pattern)
    turns = {_bits(pattern[k:] + pattern[:k]) for k in range(n)}
    spanned = {(0,) * n}
    for t in turns:
        spanned |= {tuple(a ^ b for a, b in zip(s, t, strict=True)) for s in spanned}
    return len(spanned)


def _setting(shape: str, size: int, goal: str, lamps: str = "") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the board, the goal and the lamps (the
    page's start from its seed where none are given)."""
    out: dict[str, float | str] = {
        "shape": shape,
        "size": float(size),
        "goal": goal,
        "seed": float(engine.EXHIBIT_SEED),
    }
    if lamps:
        out["lamps"] = lamps
    return out


def _shown(shape: str, size: int, goal: str, lamps: str = "") -> engine.LightsFigures:
    board = engine.Board(shape=shape, size=size)
    pattern = _bits(lamps) if lamps else engine.deal(board, engine.EXHIBIT_SEED)
    return engine.figures(board, pattern, goal)


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        # Rank 23 of 25: 2²³ of the 2²⁵ starts, a quarter.
        expected=lambda: 2.0**_RANK_5 / 2.0**_LAMPS_5,
        measured=lambda: _shown("grid", 5, "off", _G).share,
        tolerance=0.0,
        sources=(_AF_RANK, _AF_QUARTER, _AF_OBSERVATIONS),
        setting=_setting("grid", 5, "off", _G),
    ),
    Case(
        key="four_ways",
        unit="",
        # Rf presses 6 keys, Rf + n₁ 14, Rf + n₂ and Rf + n₁ + n₂ 12 each: the fewest is 6.
        expected=lambda: float(_fewest_of_four()),
        measured=lambda: float(_shown("grid", 5, "off", _F).presses or 0),
        tolerance=0.0,
        sources=(_AF_STRATEGIES, _AF_VECTORS, _WIKI),
        setting=_setting("grid", 5, "off", _F),
    ),
    Case(
        key="ring_seven",
        unit="",
        # 7 ≢ 0 (mod 3), so the ring is completely solvable: all 2⁷ = 128 starts, each in one way.
        expected=lambda: 2.0**7,
        measured=lambda: 2.0 ** _shown("ring", 7, "on").rank,
        tolerance=0.0,
        sources=(_RING, _COMPLETELY),
        setting=_setting("ring", 7, "on"),
    ),
    Case(
        key="ring_six",
        unit="",
        # 110110 and its turns make 4 = 2² quiet patterns: 2^(6 − 2) = 16 of the 64 starts.
        expected=lambda: 2.0 ** (6 - math.log2(_turns_spanned("110110"))),
        measured=lambda: 2.0 ** _shown("ring", 6, "on", "100000").rank,
        tolerance=0.0,
        sources=(_RING, _RING_KERNEL, _DEFICIENCY),
        derived=True,
        setting=_setting("ring", 6, "on", "100000"),
    ),
    Case(
        key="nine",
        unit="",
        # The table's 8 for 9 × 9: 2⁸ = 256 ways from all on to all off, as OEIS A075462 counts them.
        expected=lambda: 2.0**_NULL_9,
        measured=lambda: float(_shown("grid", 9, "off", "1" * 81).ways),
        tolerance=0.0,
        sources=(_AF_TABLE, _OEIS_WAYS),
        setting=_setting("grid", 9, "off", "1" * 81),
    ),
    Case(
        key="fifteen",
        unit="",
        # OEIS A075464's 15 for 5 × 5, all on to all off: the most any position needs.
        expected=lambda: float(_FEWEST_5),
        measured=lambda: float(_shown("grid", 5, "off", "1" * 25).presses or 0),
        tolerance=0.0,
        sources=(_OEIS_FEWEST, _JAAP),
        setting=_setting("grid", 5, "off", "1" * 25),
    ),
)
