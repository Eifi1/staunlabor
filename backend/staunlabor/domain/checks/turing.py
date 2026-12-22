"""The machine of four rules, checked: the longest way of two cards, found among
all 20,736 machines; the champions of three and four cards, run; the champion
of five, its laps added up; Wikipedia's copying machine, 15 steps for two
strokes; and the number of machines with five cards.

The task's references were written from memory. Read were Turing's paper of
1936 (a scan at the University of Virginia), Radó's of 1962 (a scan at
gwern.net), the bbchallenge collaboration's (arXiv, version 2), Pascal Michel's
page on how the champions behave, and Wikipedia's articles from their wikitext.
The collaboration's own wiki answers a script with a check for bots and was
left alone.

The page runs the browser port (``simulate/turing.ts``), held to this engine by
``engine-cases.json``; there the champion of five cards is walked, all
47,176,870 steps, and here its laps are added.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import turing_machine as engine

_URL_PAPER = "https://arxiv.org/abs/2509.12337"
_CITE_PAPER = "The bbchallenge Collaboration, Determination of the fifth Busy Beaver value (arXiv:2509.12337v2, 2026)"

_VALUES = Source(
    cite=f"{_CITE_PAPER}, §1.1",
    url=_URL_PAPER,
    quote="Prior to this work, only the first four values of S had been proved: S(1) = 1, S(2) = 6, S(3) = 21, and "
    "S(4) = 107.",
)
_RADO = Source(
    cite="T. Radó, “On Non-Computable Functions”, Bell System Technical Journal 41 (1962), p. 883",
    url="https://gwern.net/doc/cs/computable/1962-rado.pdf",
    quote="Thus S(n) is the maximum of the shift-numbers of the n-card stoppers.",
)
_WINNERS = Source(
    cite=f"{_CITE_PAPER}, Appendix B",
    url=_URL_PAPER,
    quote="S(3) = 21 is achieved by 1 winner: 1RB1RZ_1LB0RC_1LC1LA; … S(4) = 107 is achieved by 1 winner: "
    "1RB1LB_1LA0LC_1RZ1LD_1RD0RA; … S(5) = 47,176,870 is achieved by 1 winner: 1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RZ0LA",
)
_FIFTH = Source(
    cite=f"{_CITE_PAPER}, abstract",
    url=_URL_PAPER,
    quote="We prove that S(5) = 47, 176, 870 using the Coq proof assistant.",
)
_LAPS = Source(
    cite="P. Michel, Behavior of busy beavers, “Marxen and Buntrock's winner” (after M. Buro 1991)",
    url="https://bbchallenge.org/~pascal.michel/beh",
    quote="C(3k) --( 5k 2 + 19k + 15 )--> C(5k + 6); C(3k + 1) --( 5k 2 + 25k + 27 )--> C(5k + 9); "
    "C(3k + 2) --( 6k + 12 )--> . . . 01(H0)1(001) k+1 10 . . .",
)
_COPY = Source(
    cite="Wikipedia, “Turing machine examples”, §A copy subroutine",
    url="https://en.wikipedia.org/wiki/Turing_machine_examples",
    quote="A “run” of the machine sequences through 16 machine-configurations (aka Turing states).",
)
_COUNT = Source(
    cite=f"{_CITE_PAPER}, §1.1, Structure of the proof",
    url=_URL_PAPER,
    quote="… which drastically reduces the search space's size: from 16,679,880,978,201 5-state machines to “only” "
    "181,385,789",
)


def _run(name: str) -> float:
    """The steps after which the page's machine of that name stops, walked one by one; none if it does not."""
    shown = engine.run(engine.Machine(engine.MACHINES[name]), engine.LOOK)
    return float(shown.steps) if shown.card == engine.STOP else 0.0


def _copied() -> float:
    """The copying machine's steps from two strokes, if it stops with two and two on the tape."""
    shown = engine.run(engine.Machine(engine.MACHINES["copy"], (0, 1)), engine.LOOK)
    return float(shown.steps) if shown.card == engine.STOP and shown.ones == (0, 1, 3, 4) else 0.0


# Every value is a whole number: nothing to round, no tolerance.
CASES: tuple[Case, ...] = (
    Case(
        key="two",
        unit="",
        expected=lambda: 6.0,
        measured=lambda: float(max(engine.census())),
        tolerance=0.0,
        sources=(_VALUES, _RADO),
        setting={"machine": "two"},
    ),
    Case(
        key="three",
        unit="",
        expected=lambda: 21.0,
        measured=lambda: _run("three"),
        tolerance=0.0,
        sources=(_WINNERS,),
        setting={"machine": "three"},
    ),
    Case(
        key="four",
        unit="",
        expected=lambda: 107.0,
        measured=lambda: _run("four"),
        tolerance=0.0,
        sources=(_WINNERS,),
        setting={"machine": "four"},
    ),
    Case(
        key="five",
        unit="",
        expected=lambda: 47_176_870.0,
        measured=lambda: float(sum(lap.steps for lap in engine.laps())),
        tolerance=0.0,
        sources=(_FIFTH, _LAPS),
        setting={"machine": "five"},
    ),
    Case(
        key="copy",
        unit="",
        # 16 configurations, the first before any step.
        expected=lambda: 16.0 - 1,
        measured=_copied,
        tolerance=0.0,
        sources=(_COPY,),
        setting={"machine": "copy", "strokes": 2.0},
    ),
    Case(
        key="count",
        unit="",
        expected=lambda: 16_679_880_978_201.0,
        measured=lambda: float(engine.machines_plain(5)),
        tolerance=0.0,
        sources=(_COUNT,),
        setting={"machine": "five"},
    ),
)
