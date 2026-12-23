"""Who goes with whom, checked: the paper's three stable placings; its example without a
first wish for anybody; the last wish for all who are asked; the ten rounds it promises;
the 21 asks five on each side can need; and the two rounds of the Nobel committee's
doctors.

The task's figures were written from memory. ``n² − n + 1`` is the most asks, not the most
rounds: Gale and Shapley have ``n² − 2n + 2`` rounds (read on 2026-12-23 in a course's copy
of the paper). Their men and women are the page's apprentices and firms.

The page runs the browser port (``simulate/matching.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stable_matching as engine

_GALE_SHAPLEY = "https://uvammm.github.io/s19/docs/gale-shapley.pdf"
_PAPER = "D. Gale and L. S. Shapley, “College Admissions and the Stability of Marriage”, Amer. Math. Monthly 69 (1962)"
_THREE = Source(
    cite=f"{_PAPER}, p. 11, Example 1",
    url=_GALE_SHAPLEY,
    quote="There are six possible sets of marriages; of these, three are stable. One of these is realized by giving "
    "each man his first choice […]. Note that although each woman gets her last choice, the arrangement is "
    "nevertheless stable. Alternatively one may let the women have their first choices […].",
)
_FOUR = Source(
    cite=f"{_PAPER}, p. 12, Example 2 (circled: 3,2 – 2,2 – 2,2 – 2,2)",
    url=_GALE_SHAPLEY,
    quote="There is only the one stable set of marriages indicated by the circled entries in the matrix. Note that "
    "in this situation no one can get his or her first choice if stability is to be achieved.",
)
_ROUNDS = Source(
    cite=f"{_PAPER}, p. 12, proof of Theorem 1",
    url=_GALE_SHAPLEY,
    quote="Eventually (in fact, in at most n² − 2n + 2 stages) every girl will have received a proposal",
)
_TEN = Source(
    cite=f"{_PAPER}, p. 13",
    url=_GALE_SHAPLEY,
    quote="The reader may amuse himself by applying the procedure of the proof to solve the problems of Examples 1 "
    "and 2, or the following example which requires ten iterations",
)
_WAYNE = Source(
    cite="K. Wayne, slides to Kleinberg and Tardos, Algorithm Design, “1. Stable Matching”, slide 13 "
    "(five lists on each side)",
    url="https://www.cs.princeton.edu/~wayne/kleinberg-tardos/pdf/01StableMatching.pdf",
    quote="n(n-1) + 1 proposals",
)
_NOBEL = Source(
    cite="The Royal Swedish Academy of Sciences, “Stable matching: Theory, evidence, and practical design” (2012), p. 3",
    url="https://www.nobelprize.org/uploads/2018/06/popular-economicsciences2012.pdf",
    quote="When the doctors make offers, they all first choose hospital a, which accepts doctor 1 (the hospital’s "
    "first choice). In a second stage, doctor 2 makes an offer to hospital b, and doctor 3 to hospital c, "
    "which gives a stable matching.",
)


def _setting(lists: str, ask: str = "apprentices") -> dict[str, float | str]:
    return {"lists": lists, "ask": ask}


def _end(lists: str) -> engine.Asking:
    return engine.to_the_end(engine.EXAMPLES[lists], "apprentices")


def _apprentices_place_when_firms_ask() -> float:
    wishes = engine.EXAMPLES["three"]
    apprentices, _ = engine.places(wishes, engine.placing_of("firms", engine.to_the_end(wishes, "firms")))
    return sum(apprentices) / len(apprentices)


CASES: tuple[Case, ...] = (
    Case(
        key="three",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(len(engine.stable(engine.EXAMPLES["three"]))),
        tolerance=0.0,
        sources=(_THREE,),
        setting=_setting("three"),
    ),
    Case(
        key="turned",
        unit="",
        expected=lambda: (3.0 + 3 + 3) / 3,
        measured=_apprentices_place_when_firms_ask,
        tolerance=0.0,
        sources=(_THREE,),
        setting=_setting("three", "firms"),
    ),
    Case(
        key="four",
        unit="",
        expected=lambda: 3.0 + 2 + 2 + 2,
        measured=lambda: float(_end("four").asked),
        tolerance=0.0,
        sources=(_FOUR,),
        setting=_setting("four"),
        derived=True,
    ),
    Case(
        key="doctors",
        unit="",
        expected=lambda: 3.0 + 2,
        measured=lambda: float(_end("doctors").asked),
        tolerance=0.0,
        sources=(_NOBEL,),
        setting=_setting("doctors"),
    ),
    Case(
        key="ten",
        unit="",
        expected=lambda: 4.0**2 - 2 * 4 + 2,
        measured=lambda: float(_end("ten").rounds),
        tolerance=0.0,
        sources=(_TEN, _ROUNDS),
        setting=_setting("ten"),
    ),
    Case(
        key="slowest",
        unit="",
        expected=lambda: 5.0 * (5 - 1) + 1,
        measured=lambda: float(_end("slowest").asked),
        tolerance=0.0,
        sources=(_WAYNE,),
        setting=_setting("slowest"),
    ),
)
