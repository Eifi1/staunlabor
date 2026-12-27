"""The twelve coins' checks: three weighings for twelve, four for thirteen, three again with a good coin beside them, what four
against four and six against six leave, and what the second weighing tells.

The expected values are the sources' own or worked out here from their formula, not by the engine's functions."""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import twelve_coins as engine

_WIKIPEDIA = "https://en.wikipedia.org/wiki/Balance_puzzle"
_MACKAY = "https://www.inference.org.uk/itprnn/book.pdf"
_CITE_MACKAY = "D. J. C. MacKay, Information Theory, Inference, and Learning Algorithms (Cambridge 2003), section 4.1"

_FORMULA = Source(
    cite="Wikipedia, “Balance puzzle”, table after C. A. B. Smith (1947)",
    url=_WIKIPEDIA,
    quote="Target coin is different from others, or all coins are the same … Identify if unique coin exists, and whether it is "
    r"lighter or heavier … \lceil\log_3(2c+3)\rceil",
)
#: The table's formula allows for no false coin as well; this is said of exactly one, as the page has it.
_NATURE = Source(
    cite="Wikipedia, “Balance puzzle”, on a single dissimilar coin",
    url=_WIKIPEDIA,
    quote="Note that with 3 weighings and 13 coins, it is not always possible to determine the nature of the last coin (whether it "
    "is heavier or lighter than the rest)",
)
_TWELVE = Source(
    cite="Tanya Khovanova, “Solution to the Counterfeit Coin Problem and its Generalization” (2013)",
    url="https://arxiv.org/abs/1310.7268",
    quote="There are 12 coins; one of them is fake. … Find the fake coin and figure out whether it is heavier or lighter in 3 "
    "weighings on a balance scale. The solution is well known and quite beautiful.",
)
_REFERENCE = Source(
    cite="Wikipedia, “Balance puzzle”, §With a reference coin",
    url=_WIKIPEDIA,
    quote="If there is one authentic coin for reference then the suspect coins can be thirteen.",
)
_EIGHTS = Source(
    cite=_CITE_MACKAY,
    url=_MACKAY,
    quote="The first weighing must divide the 24 possible hypotheses into three groups of eight. Then the second weighing must be "
    "chosen so that there is a 3:3:2 split of the hypotheses.",
)
_HALF = Source(
    cite=_CITE_MACKAY,
    url=_MACKAY,
    quote="these two sets of balls can never balance, so the only possible outcomes are ‘left heavy’ and ‘right heavy’. Such a "
    "binary outcome rules out only half of the possible hypotheses",
)


def _each(count: int) -> engine.Weighing:
    """So many of the twelve coins on each pan, first."""
    return engine.weighing("?" * 12, tuple(range(count)), tuple(range(count, 2 * count)))


def _second() -> engine.Weighing:
    """The page's second weighing, after four against four and the left pan down."""
    marks = _each(4).after[0]
    return engine.weighing(marks, *engine.best(marks))


CASES: tuple[Case, ...] = (
    Case(
        key="twelve",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.fewest("?" * 12)),
        tolerance=1e-9,
        sources=(_TWELVE,),
        setting={"coins": 12, "spare": 0, "each": 0},
    ),
    Case(
        key="thirteen",
        unit="",
        expected=lambda: float(math.ceil(math.log(2 * 13 + 3, 3))),
        measured=lambda: float(engine.fewest("?" * 13)),
        tolerance=1e-9,
        sources=(_FORMULA, _NATURE),
        setting={"coins": 13, "spare": 0, "each": 4},
    ),
    Case(
        key="reference",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(engine.fewest("?" * 13 + "=")),
        tolerance=1e-9,
        sources=(_REFERENCE,),
        setting={"coins": 13, "spare": 1, "each": 0},
    ),
    Case(
        key="eights",
        unit="",
        expected=lambda: 24 / 3,
        measured=lambda: float(max(_each(4).heaps)),
        tolerance=1e-9,
        sources=(_EIGHTS,),
        setting={"coins": 12, "spare": 0, "each": 4},
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 24 / 2,
        measured=lambda: float(max(_each(6).heaps)),
        tolerance=1e-9,
        sources=(_HALF,),
        setting={"coins": 12, "spare": 0, "each": 6},
    ),
    Case(
        key="second",
        unit="bit",
        # The source's split of eight cases 3 : 3 : 2, put into Shannon's entropy.
        expected=lambda: 2 * 3 / 8 * math.log2(8 / 3) + 2 / 8 * math.log2(8 / 2),
        measured=lambda: _second().bits,
        tolerance=1e-9,
        sources=(_EIGHTS,),
        derived=True,
        setting={"coins": 12, "spare": 0, "each": 4, "second": 1},
    ),
)
