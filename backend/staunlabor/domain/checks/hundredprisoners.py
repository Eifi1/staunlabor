"""The hundred drawers' checks: the chance of a hundred and of ten players by the numbers, ten who search blind, a loop of
six among ten, two slips swapped in the worst order there is, and how many find theirs on average.

The expected values are worked out here from the sources' own sums, not by the engine's functions."""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hundred_drawers as engine

_CITE = "E. Curtin, M. Warshauer, “The Locker Puzzle”, The Mathematical Intelligencer 28 (1), 2006, 28–31, p. "
_URL = "https://www.cl.cam.ac.uk/~gw104/Locker_Puzzle.pdf"

_HUNDRED = Source(
    cite=f"{_CITE}29",
    url=_URL,
    quote="We can do the analogous computation and see that this pointer-following strategy works with probability "
    "1 − (1/51 + 1/52 + · · · + 1/100) ≈ .311828.",
)
_TEN = Source(
    cite=f"{_CITE}29",
    url=_URL,
    quote="This gives the probability that Team B will fail, so of course Team B wins with probability "
    "1 − 1627/2520 = 893/2520 ≈ 0.354365. Over 35% of the time, all 10 members of Team B find their own wallets!",
)
_BLIND = Source(
    cite=f"{_CITE}28",
    url=_URL,
    quote="Each individual will succeed in finding his own number with probability 1/2. If they act independently, they must "
    "get lucky 100 times in a row, and the team will win with probability only 1/2¹⁰⁰.",
)
_SIX = Source(
    cite=f"{_CITE}29",
    url=_URL,
    quote="So 1/6 of the 10! permutations have a 6-cycle, and a random permutation has a 6-cycle with probability 1/6.",
)
_SWAP = Source(
    cite="U. Mendlovic, “The Prisoners and the Swap: Less than Half is Enough”, arXiv 2407.07190 (2024), section 1.2",
    url="https://arxiv.org/abs/2407.07190",
    quote="This is achieved by instructing the spy to make a single swap that splits the largest cycle into two, ensuring no "
    "cycles larger than 50 remain.",
)
_ANY_LENGTH = Source(
    cite="Wikipedia, “Random permutation statistics”, section “Probability that a random element lies on a cycle of size m”",
    url="https://en.wikipedia.org/wiki/Random_permutation_statistics",
    quote="It follows that the probability that a random element lies on a cycle of length m is … 1/n, if n ≥ m",
)


def _setting(people: int, tries: int, plan: str, seed: int, swap: int = 0) -> dict[str, float | str]:
    return {"people": people, "tries": tries, "plan": plan, "seed": seed, "swap": swap}


CASES: tuple[Case, ...] = (
    Case(
        key="hundred",
        unit="%",
        expected=lambda: 100 * (1 - sum(1 / length for length in range(51, 101))),
        measured=lambda: engine.figures(engine.Setup(100, 50, "numbers", 8)).numbers_percent,
        tolerance=1e-9,
        sources=(_HUNDRED,),
        setting=_setting(100, 50, "numbers", 8),
    ),
    Case(
        key="ten",
        unit="%",
        expected=lambda: 100 * 893 / 2520,
        measured=lambda: engine.figures(engine.Setup(10, 5, "numbers", 0)).numbers_percent,
        tolerance=1e-9,
        sources=(_TEN,),
        setting=_setting(10, 5, "numbers", 0),
    ),
    Case(
        key="blind",
        unit="%",
        # Ten players instead of a hundred: lucky ten times in a row, 1/1024.
        expected=lambda: 100 / 2**10,
        measured=lambda: engine.figures(engine.Setup(10, 5, "blind", 0)).blind_percent,
        tolerance=1e-9,
        sources=(_BLIND,),
        setting=_setting(10, 5, "blind", 0),
    ),
    Case(
        key="six",
        unit="%",
        # The six in the loop fail, the four others have loops of four at most: exactly four find theirs.
        expected=lambda: 100 / 6,
        measured=lambda: engine.distribution(engine.Setup(10, 5, "numbers", 8))[4],
        tolerance=1e-9,
        sources=(_SIX,),
        setting=_setting(10, 5, "numbers", 8),
    ),
    Case(
        key="swap",
        unit="",
        expected=lambda: 100.0,
        measured=lambda: float(engine.figures(engine.Setup(100, 50, "numbers", 17, True)).found),
        tolerance=1e-9,
        sources=(_SWAP,),
        setting=_setting(100, 50, "numbers", 17, 1),
    ),
    Case(
        key="average",
        unit="",
        # A player's own loop has each length from 1 to 100 with the chance 1/100; thirty of them are short enough.
        expected=lambda: 100 * 30 * (1 / 100),
        measured=lambda: engine.figures(engine.Setup(100, 30, "numbers", 8)).average,
        tolerance=1e-9,
        sources=(_ANY_LENGTH,),
        derived=True,
        setting=_setting(100, 30, "numbers", 8),
    ),
)
