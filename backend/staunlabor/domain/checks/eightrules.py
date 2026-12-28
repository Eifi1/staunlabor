"""The eight rules, checked: the black cells of rule 30's middle column as Wolfram counted them, its rows and rule 90's as Wikipedia
counts them, rule 110's tenth row read as a number; and derived: the lace of rule 90 whole, 729 black cells in 64 rows.

The page draws the browser port (``simulate/eightrules.ts``), held to this engine by ``simulate/cases``. The expected values
are the sources' numbers, never the engine's. All are whole numbers and hold exactly.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import elementary_automaton as engine

_PRIZES = Source(
    cite='S. Wolfram, "Announcing the Rule 30 Prizes" (2019), Problem 2; each entry: steps, black, white, their ratio',
    url="https://writings.stephenwolfram.com/2019/10/announcing-the-rule-30-prizes/",
    quote="{100, 52, 48, 1.0833333333333333}, {1000, 481, 519, 0.9267822736030829}, {10000, 5032, 4968, 1.0128824476650564}",
)
_ROWS = Source(
    cite='Wikipedia, "Rule 30", section "Structure and properties"',
    url="https://en.wikipedia.org/wiki/Rule_30",
    quote="The number of black cells at generation n is given by the sequence 1, 3, 3, 6, 4, 9, 5, 12, 7, 12, 11, 14, 12, 19, "
    "13, 22, 15, 19, ...",
)
_NINETY = Source(
    cite='Wikipedia, "Rule 90", introduction',
    url="https://en.wikipedia.org/wiki/Rule_90",
    quote="This sequence counts the number of nonzero cells in each time step after starting Rule 90 with a single live cell. Its "
    "values are powers of two, with exponents equal to the number of nonzero digits in the binary representation of the step "
    "number.",
)
_HISTORY = Source(
    cite='Wikipedia, "Elementary cellular automaton", section "Rule 110"',
    url="https://en.wikipedia.org/wiki/Elementary_cellular_automaton",
    quote="The sequence generated is 1, 6, 28, 104, 496, 1568, 7360, 27520, 130304, 396800, ...",
)


def _setting(rule: int, rows: int) -> dict[str, float | str]:
    start = engine.Setup()
    return {"rule": rule, "rows": rows, "start": start.start, "seed": start.seed}


def _middle(cells: int) -> int:
    """Black cells among so many of rule 30's middle column."""
    return engine.middle(engine.Setup(), cells).count("1")


CASES: tuple[Case, ...] = (
    Case(
        key="thousand",
        unit="",
        expected=lambda: 481,
        measured=lambda: _middle(1000),
        tolerance=1e-9,
        sources=(_PRIZES,),
        setting=_setting(30, 64),
    ),
    Case(
        key="ten_thousand",
        unit="",
        expected=lambda: 5032,
        measured=lambda: _middle(10_000),
        tolerance=1e-9,
        sources=(_PRIZES,),
        # Nothing to set: the page looks at the first thousand cells only.
        setting={},
    ),
    Case(
        key="grown",
        unit="",
        expected=lambda: 19,
        measured=lambda: engine.figures(engine.Setup(rule=30, rows=18)).last,
        tolerance=1e-9,
        sources=(_ROWS,),
        setting=_setting(30, 18),
    ),
    Case(
        key="powers",
        unit="",
        expected=lambda: 2 ** (63).bit_count(),
        measured=lambda: engine.figures(engine.Setup(rule=90, rows=64)).last,
        tolerance=1e-9,
        sources=(_NINETY,),
        setting=_setting(90, 64),
    ),
    Case(
        key="universal",
        unit="",
        expected=lambda: 396_800,
        measured=lambda: int(engine.picture(engine.Setup(rule=110, rows=10))[-1], 2),
        tolerance=1e-9,
        sources=(_HISTORY,),
        setting=_setting(110, 10),
    ),
    Case(
        key="lace",
        unit="",
        expected=lambda: (1 + 2) ** 6,
        measured=lambda: engine.figures(engine.Setup(rule=90, rows=64)).all,
        tolerance=1e-9,
        sources=(_NINETY,),
        derived=True,
        setting=_setting(90, 64),
    ),
)
