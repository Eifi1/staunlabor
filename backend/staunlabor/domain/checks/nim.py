"""Who takes the last match, checked: how many starts are lost for whoever begins, against
Bouton's closed form; his own example of a move, ten matches from the third heap; the
encyclopaedia's nim-sum of 3, 4 and 5; every position of three small heaps played to the end by
trying all moves, without the rule; the one place where the rule changes when the last match
loses; and who only guesses, on a start small enough for all its games to be written down.

The page runs the browser port (``simulate/nim.ts``), held to this engine by
``engine-cases.json``. The expected values are worked by hand here.
"""

from __future__ import annotations

from functools import cache
from itertools import product

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import nim_game as engine

_CITE = "C. L. Bouton, “Nim, A Game with a Complete Mathematical Theory”, Annals of Mathematics 3 (1901–1902), 35–39"
_BOUTON = "https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf"
_WIKIPEDIA = "https://en.wikipedia.org/wiki/Nim"

_COUNT = Source(
    cite=f"{_CITE}, §3 and §4",
    url=_BOUTON,
    quote="The number of safe combinations in the same case is (2ⁿ⁻¹ − 1)(2ⁿ − 1)/3 … The following are the 35 safe "
    "combinations all of whose piles are less than 16",
)
_EXAMPLE = Source(
    cite=f"{_CITE}, §2",
    url=_BOUTON,
    quote="Hence A must leave two in the pile which contains twelve, or draw ten from that pile, and by doing so he "
    "leaves a safe combination.",
)
_SUM = Source(
    cite="Wikipedia, “Nim”, §Mathematical theory",
    url=_WIKIPEDIA,
    quote="The nim-sum of heaps A, B, and C, 3 ⊕ 4 ⊕ 5 = 2",
)
_THEOREM = Source(
    cite="Wikipedia, “Nim”, §Proof of the winning formula",
    url=_WIKIPEDIA,
    quote="In a normal nim game, the player making the first move has a winning strategy if and only if the nim-sum of "
    "the sizes of the heaps is not zero. Otherwise, the second player has a winning strategy.",
)
_MISERE = Source(
    cite=f"{_CITE}, §6",
    url=_BOUTON,
    quote="They are 1, 1, n where n > 1, and 1, n, 0 where n > 1. In the first case A leaves 1, 1, 1 and in the second "
    "1, 0, 0.",
)


@cache
def _wins(heaps: tuple[int, ...]) -> bool:
    """Whether the player to move can win, by trying every move to the end; no rule."""
    return any(
        not _wins(tuple(sorted(left if k == at else h for k, h in enumerate(heaps))))
        for at, held in enumerate(heaps)
        for left in range(held)
    )


def _lost_by_trying() -> float:
    return float(sum(not _wins(tuple(sorted(heaps))) for heaps in product(range(8), repeat=3)))


def _lost_by_rule() -> float:
    return float(sum(engine.safe((a, b, c, 0), "wins") for a, b, c in product(range(8), repeat=3)))


def _setting(start: engine.Start) -> dict[str, float | str]:
    return {
        "a": float(start.a),
        "b": float(start.b),
        "c": float(start.c),
        "d": float(start.d),
        "last": start.last,
    }


_LAST_LOSES = engine.Start(1, 1, 5, 0, "loses")

CASES: tuple[Case, ...] = (
    Case(
        key="sum",
        unit="",
        # 011, 100 and 101 in columns: one four and one four, one two alone, one one and one one.
        expected=lambda: 0.0 * 4 + 1.0 * 2 + 0.0 * 1,
        measured=lambda: float(engine.nim_sum(engine.heaps_of(engine.Start()))),
        tolerance=0.0,
        sources=(_SUM,),
        setting=_setting(engine.Start()),
    ),
    Case(
        key="move",
        unit="",
        # 111 and 101 want 010: two are left of twelve.
        expected=lambda: 12.0 - 2.0,
        measured=lambda: float(engine.reply((7, 5, 12, 0), "wins")[1]),
        tolerance=0.0,
        sources=(_EXAMPLE,),
        setting=_setting(engine.Start(7, 5, 12)),
    ),
    Case(
        key="count",
        unit="",
        # n = 4: heaps below sixteen.
        expected=lambda: (2.0**3 - 1) * (2**4 - 1) / 3,
        measured=lambda: float(engine.safe_starts(16)[0]),
        tolerance=0.0,
        sources=(_COUNT,),
        setting=_setting(engine.Start(5, 9, 12)),
    ),
    Case(
        key="trying",
        unit="",
        expected=_lost_by_trying,
        measured=_lost_by_rule,
        tolerance=0.0,
        sources=(_THEOREM,),
        setting=_setting(engine.Start(2, 5, 7)),
    ),
    Case(
        key="misere",
        unit="",
        # One of five is left, not none: 1, 1, 1.
        expected=lambda: 5.0 - 1.0,
        measured=lambda: float(engine.reply((1, 1, 5, 0), "loses")[1]),
        tolerance=0.0,
        sources=(_MISERE,),
        setting=_setting(_LAST_LOSES),
    ),
    Case(
        key="guess",
        unit="%",
        # 1, 1, 2 has four moves. Only the two from the third heap leaves two single matches, of which
        # the other takes one and the guesser the last; after each of the three others the rule wins.
        expected=lambda: 100.0 * 1 / 4,
        measured=lambda: 100.0 * engine.guess_chance((1, 1, 2, 0), "wins"),
        tolerance=0.0,
        sources=(_THEOREM,),
        setting=_setting(engine.Start(1, 1, 2)),
        derived=True,
    ),
)
