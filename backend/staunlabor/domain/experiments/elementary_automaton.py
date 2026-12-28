"""Eight rules, a pattern without end (the page ``eightrules``): a row of cells, black or white, and eight small rules that say
what comes below each of the eight cases of a cell and its two neighbours. From one black cell some rule sets draw a
stripe, some a lace, and number 30 something that looks like chance.

**The model** is Stephen Wolfram's elementary cellular automata (1983), read in Wikipedia ("Elementary cellular automaton",
"Rule 30", "Rule 90", "Rule 110", "Rule 184") and in his "Announcing the Rule 30 Prizes" (2019). The eight answers, read as a
binary number from the case 111 down to 000, are the rule set's number, 0 to 255. It is exact: whole numbers, no rounding.

**Two starts.** One black cell on an endless white row: the window is as wide as the pattern can have grown, and what lies
outside it is of one colour, which an odd number turns black and is carried on with (:func:`rows`). Or a row by lot, every
cell black or white alike, closed into a ring of ``RING`` cells.

**The middle column**, the cells straight below the start's middle, is what Wolfram proposed as a random generator. The page
lays its surplus of black cells beside twice ``√n``, which a fair coin tossed ``n`` times stays within about 95 % of the time
(the usual normal approximation, ours), and looks for a repetition (:func:`period`): up to ``LONGEST`` steps long, in the
second half of ``COLUMN`` cells. That finds no repetition longer than that, and proves nothing about what comes later.

**What it leaves out**: more colours, more neighbours, two dimensions (the exhibit ``conway``), and any claim about nature: a
cone snail's shell looks like rule 30, which does not show how the snail does it.

The draws are Mulberry32's, as elsewhere on the site, written again here so that a change there unchecks nothing here.
"""

from __future__ import annotations

from dataclasses import dataclass

STARTS = ("one", "lot")
MOST_RULE = 255
#: How many rows the picture shows, the start's among them.
ROWS = (8, 128)
MOST_SEED = 0xFFFFFFFF
#: The ring's cells of a start by lot: as wide as the widest picture.
RING = 2 * ROWS[1] - 1
#: The cells of the middle column the page looks at, the start's among them, and the longest repetition it looks for.
COLUMN = 1000
LONGEST = 300

#: Told beside the model, not reckoned by it: black cells among the middle column's first thousand million, and the prize for
#: three questions about it, in dollars, since 2019 (Wolfram).
BLACK_IN_A_BILLION = 500_025_038
PRIZE_DOLLARS = 30_000

#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The rule set's number, the rows drawn, the start (``STARTS``) and, for a start by lot, the draw."""

    rule: int = 30
    rows: int = 64
    start: str = "one"
    seed: int = 1983

    def __post_init__(self) -> None:
        if not isinstance(self.rule, int) or not 0 <= self.rule <= MOST_RULE:
            raise ValueError("the rule's number is a whole number from 0 to 255")
        if not isinstance(self.rows, int) or not ROWS[0] <= self.rows <= ROWS[1]:
            raise ValueError("the picture has 8 to 128 rows, a whole number")
        if self.start not in STARTS:
            raise ValueError("the start is one black cell or a row by lot")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class RuleFigures:
    """What the page counts."""

    #: Black cells in the picture's last row and in the whole picture.
    last: int
    all: int
    #: Black cells among the middle column's ``COLUMN``.
    middle: int
    #: After how many steps the middle column's second half repeats; naught if no repetition was found.
    period: int


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _below(rule: int, left: int, here: int, right: int, mask: int) -> int:
    """The row below: every cell at once, each case of the eight that answers black."""
    row = 0
    for case in range(8):
        if rule >> case & 1:
            row |= (left if case & 4 else ~left) & (here if case & 2 else ~here) & (right if case & 1 else ~right)
    return row & mask


def rows(setup: Setup, count: int) -> tuple[int, list[int]]:
    """How many cells wide, and ``count`` rows from the start on, each a number whose highest bit is its leftmost cell."""
    ring = setup.start == "lot"
    wide = RING if ring else 2 * count - 1
    mask = (1 << wide) - 1
    row = sum(1 << wide - 1 - i for i in range(wide) if _draw(setup.seed, i) < 0.5) if ring else 1 << count - 1
    outside = 0
    out = [row]
    for _ in range(count - 1):
        # What lies beyond the edges: the other end of the ring, or the endless row's one colour.
        beyond_left = row & 1 if ring else outside
        beyond_right = row >> wide - 1 if ring else outside
        row = _below(setup.rule, row >> 1 | beyond_left << wide - 1, row, (row << 1 | beyond_right) & mask, mask)
        outside = setup.rule >> 7 * outside & 1
        out.append(row)
    return wide, out


def picture(setup: Setup) -> list[str]:
    """The rows drawn, as wide as a pattern from one cell can grow in them, black cells as ``1``."""
    wide, all_rows = rows(setup, setup.rows)
    shown = 2 * setup.rows - 1
    cut = (wide - shown) // 2
    return [format(row, f"0{wide}b")[cut : cut + shown] for row in all_rows]


def middle(setup: Setup, count: int = COLUMN) -> str:
    """The middle column's first ``count`` cells from the start down, black ones as ``1``."""
    wide, all_rows = rows(setup, count)
    return "".join(str(row >> wide // 2 & 1) for row in all_rows)


def period(column: str) -> int:
    """After how many steps the column's second half repeats, at most ``LONGEST``; naught if it does not."""
    half = column[len(column) // 2 :]
    return next((p for p in range(1, LONGEST + 1) if half[p:] == half[:-p]), 0)


def figures(setup: Setup) -> RuleFigures:
    """The page's numbers."""
    drawn = picture(setup)
    column = middle(setup)
    return RuleFigures(
        last=drawn[-1].count("1"),
        all=sum(row.count("1") for row in drawn),
        middle=column.count("1"),
        period=period(column),
    )
