"""The tower of Hanoi, checked: the fewest moves for the exhibit's five discs,
against the doubling-plus-one of Lucas's instructions and Wikipedia's 2ⁿ − 1;
the shortest way for four discs, move by move against German Wikipedia's list;
the position after move 216 of eight discs, against English Wikipedia's worked
example of the binary solution; Lucas's eight discs at one move a second,
against his "more than four minutes"; the legend's sixty-four, against
Wikipedia's 585 billion years; and the fewest moves left from a scrambled
position (derived), against a breadth-first search over all 243 positions.

The task's references were written from memory. English Wikipedia's "Tower of
Hanoi" and German Wikipedia's "Türme von Hanoi" were read from their wikitext.
Lucas's own booklet of 1883 was read in P. K. Stockmeyer's English translation
of its two pages; the French scans at Gallica sit behind a bot challenge and
were not read.

There is no time loop: the page plays the browser port (``simulate/hanoi.ts``),
held to this engine by ``engine-cases.json``; what is measured here is what the
page shows, the engine's :func:`figures`, :func:`best_move`, :func:`pegs_after`
and :func:`count`. The expected values are the sources' rules worked by hand,
never the engine's closed forms.
"""

from __future__ import annotations

from collections import deque

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tower_hanoi as engine

_URL_EN = "https://en.wikipedia.org/wiki/Tower_of_Hanoi"
_URL_DE = "https://de.wikipedia.org/wiki/T%C3%BCrme_von_Hanoi"
_URL_LUCAS_1 = "https://www.cs.wm.edu/~pkstoc/page_1.html"
_URL_LUCAS_2 = "https://www.cs.wm.edu/~pkstoc/page_2.html"
_CITE_LUCAS = (
    "É. Lucas (as “N. Claus (de Siam)”), La Tour d'Hanoï (1883), the instructions in P. K. Stockmeyer's "
    "English translation"
)

_LEAST_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, introduction",
    url=_URL_EN,
    quote="With three disks, the puzzle can be solved in seven moves. The minimum number of moves required to solve a "
    "Tower of Hanoi puzzle is 2ⁿ − 1, where n is the number of disks.",
)
_RECURSION_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, §Logical analysis of the recursive solution",
    url=_URL_EN,
    quote="By mathematical induction, it is easily proven that the above procedure requires the minimum number of "
    "moves possible and that the produced solution is the only one with this minimum number of moves. Using "
    "recurrence relations, the exact number of moves that this solution requires can be calculated by: 2^h − 1. This "
    "result is obtained by noting that steps 1 and 3 take T_{h−1} moves, and step 2 takes one move, giving "
    "T_h = 2T_{h−1} + 1.",
)
_TABLE_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Zugfolge für größere Türme",
    url=_URL_DE,
    quote="Anzahl Scheiben | Anzahl Züge: 5 | 31 … 64 | 18 446 744 073 709 551 615. Die Zahl der bei optimaler Lösung "
    "nötigen Züge wächst exponentiell mit der Scheibenzahl. Für n Scheiben werden 2^n − 1 Züge benötigt.",
)
_DOUBLED = Source(
    cite=f"{_CITE_LUCAS}, page 2",
    url=_URL_LUCAS_2,
    quote="Now, in augmenting the tower by one disk, the number of moves is doubled, plus one, from the preceding "
    "game. For a tower of two disks, three moves are required; -three -- seven --- -four -- fifteen --- -5 -- 31 "
    "--- -6 -- 63 --- -7 -- 127 --- -8 -- 255 --- and so on.",
)
_FOUR_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Türme bis vier Scheiben",
    url=_URL_DE,
    quote="Für den Fall n = 4, also mit vier Scheiben, ergibt sich also die Zugfolge mit den 15 Lösungsschritten: "
    "S1 ⇒ A → B | S2 ⇒ A → C | S1 ⇒ B → C | S3 ⇒ A → B | S1 ⇒ C → A | S2 ⇒ C → B | S1 ⇒ A → B | S4 ⇒ A → C | "
    "S1 ⇒ B → C | S2 ⇒ B → A | S1 ⇒ C → A | S3 ⇒ B → C | S1 ⇒ A → B | S2 ⇒ A → C | S1 ⇒ B → C",
)
_RULES_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Zugfolgen",
    url=_URL_DE,
    quote="Zur Erläuterung wird die linke Stange (Start) mit A, die mittlere mit B und die rechte Stange (Ziel) mit C "
    "bezeichnet. Die Scheiben werden, von der kleinsten bis zur größten mit S1, S2 usw. bis Sn bezeichnet",
)
_BINARY_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, §Binary solution",
    url=_URL_EN,
    quote="Move 216₁₀ = 11011000. The largest disk bit is 1, so disk 8 is on the final peg (2). … Disk 7 is also 1, "
    "so it is stacked on top of disk 8 (11>8>7). Disk 6 is 0, so it is on another peg. … Therefore disk 6 is placed "
    "on peg 0 (9>6). Disk 5 is 1, so it is on another peg. Since peg 2 is now topped with 7, it cannot go there. "
    "Therefore disk 5 is placed on peg 1 (10>5). Disk 4 is also 1, so it is stacked on top of disk 5 (10>5>4). Disk 3 "
    "is 0, so it is on another peg. Since peg 2 is topped with 7, it cannot go there. Disk 3 is placed on peg 0 "
    "(9>6>3). Disks 2 and 1 are also 0, so they are stacked on top of disk 3 (9>3>2>1).",
)
_PEGS_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, §Binary solution",
    url=_URL_EN,
    quote="Let the disks be labeled n, n-1,…,1, in decreasing size. Let the pegs A, B, and C be labeled 0, 1, and 2 "
    "respectively, with 0 always being the starting peg and 2 always being the ending peg.",
)
_FOUR_MINUTES = Source(
    cite=f"{_CITE_LUCAS}, page 2",
    url=_URL_LUCAS_2,
    quote="At one move per second it requires more than four minutes to move a tower of eight disks.",
)
_EIGHT_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Geschichte",
    url=_URL_DE,
    quote="Das ursprüngliche Spiel hatte acht Scheiben.",
)
_LEGEND_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, §Origins",
    url=_URL_EN,
    quote="At a rate of one move per second, the minimum amount of time it would take to complete the 64 disks would "
    "be 2⁶⁴ − 1 seconds or 585 billion years, roughly 42 times the estimated current age of the universe.",
)
_LEGEND_LUCAS = Source(
    cite=f"{_CITE_LUCAS}, page 1",
    url=_URL_LUCAS_1,
    quote="We will say immediately that it would be necessary to perform successively a number of moves equal to "
    "18 446 744 073 709 551 615 which would require more than five billion centuries!",
)
_JULIAN = Source(
    cite="Wikipedia, “Julian year (astronomy)”, introduction",
    url="https://en.wikipedia.org/wiki/Julian_year_(astronomy)",
    quote="In astronomy, a Julian year (symbol: a or aj) is a unit of measurement of time defined as exactly 365.25 "
    "days of 86400 SI seconds each.",
)
_ONE_WAY_EN = Source(
    cite="Wikipedia, “Tower of Hanoi”, §Graphical representation",
    url=_URL_EN,
    quote="From every arbitrary distribution of disks, there is exactly one shortest way to move all disks onto one "
    "of the three pegs.",
)
_BOTTOM_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Optimalität der Algorithmen",
    url=_URL_DE,
    quote="Bevor die unterste Scheibe eines (Teil-)Turmes verschoben werden kann, müssen alle darüberliegenden "
    "Scheiben auf das Zwischenziel verschoben werden (dort müssen sie natürlich in geordneter Reihenfolge landen). "
    "Erst dann kann die unterste Scheibe auf den Zielstab verschoben werden.",
)
_POSITIONS_DE = Source(
    cite="Wikipedia (de), “Türme von Hanoi”, §Der Spielbaum und das Sierpiński-Dreieck",
    url=_URL_DE,
    quote="Die Anzahl der Knoten im Graph – also die Anzahl möglicher Spielstellungen – ist 3^n, denn jede Scheibe "
    "kann sich auf jedem Stab befinden und bei mehreren Scheiben auf demselben Stab ist deren Anordnung aufgrund ihrer "
    "Größe eindeutig gegeben.",
)

#: The pegs as the sources letter them: A the start, B the middle, C the right.
_PEG = {"A": 0, "B": 1, "C": 2}

#: German Wikipedia's fifteen moves for four discs: the disc, from, to.
_FOUR_MOVES = (
    (1, "A", "B"),
    (2, "A", "C"),
    (1, "B", "C"),
    (3, "A", "B"),
    (1, "C", "A"),
    (2, "C", "B"),
    (1, "A", "B"),
    (4, "A", "C"),
    (1, "B", "C"),
    (2, "B", "A"),
    (1, "C", "A"),
    (3, "B", "C"),
    (1, "A", "B"),
    (2, "A", "C"),
    (1, "B", "C"),
)

#: English Wikipedia's position after move 216 of eight discs: each disc's peg, disc 1 the smallest.
_AFTER_216 = {8: 2, 7: 2, 6: 0, 5: 1, 4: 1, 3: 0, 2: 0, 1: 0}

#: The scrambled position of the derived case, the smallest disc first: disc 1 on the right
#: peg, disc 2 and the largest on the middle one, discs 3 and 4 on the start.
_SCRAMBLED = "CBAAB"


def _doubled_plus_one(n: int) -> int:
    """Lucas's rule from one disc, one move: each disc more doubles the moves, plus one."""
    moves = 1
    for _ in range(n - 1):
        moves = 2 * moves + 1
    return moves


def _pegs(word: str) -> tuple[int, ...]:
    return tuple(_PEG[letter] for letter in word)


def _agreeing_four() -> float:
    """How many of the page's moves for four discs, from the start, are German
    Wikipedia's: the engine's best move from each position, played to the end."""
    pegs, played = (0, 0, 0, 0), []
    while (move := engine.figures(pegs).best) is not None:
        played.append((move.disc, move.source, move.target))
        pegs = engine.moved(pegs, move.source, move.target)
    listed = [(disc, _PEG[a], _PEG[b]) for disc, a, b in _FOUR_MOVES]
    return float(sum(p == q for p, q in zip(played, listed, strict=False))) if len(played) == len(listed) else -1.0


def _agreeing_216() -> float:
    """How many of the eight discs the page puts where English Wikipedia does after move 216."""
    after = engine.pegs_after(8, 216)
    return float(sum(after[disc - 1] == peg for disc, peg in _AFTER_216.items()))


def _searched(word: str) -> int:
    """The fewest moves from ``word`` to the whole tower on the middle or the
    right peg, by hand: a breadth-first search over every position, each move
    the top disc of a peg onto an empty peg or a larger disc."""
    start = _pegs(word)
    n = len(start)
    seen, queue = {start: 0}, deque([start])
    while queue:
        pegs = queue.popleft()
        if len(set(pegs)) == 1 and pegs[0] != 0:
            return seen[pegs]
        tops = {p: min((k for k in range(n) if pegs[k] == p), default=None) for p in range(3)}
        for source, disc in tops.items():
            for target, under in tops.items():
                if disc is None or source == target or (under is not None and under < disc):
                    continue
                after = tuple(target if k == disc else p for k, p in enumerate(pegs))
                if after not in seen:
                    seen[after] = seen[pegs] + 1
                    queue.append(after)
    raise AssertionError("every position reaches a tower")


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tower played (its discs, the
    shortest way's moves made from the start, or a position, the smallest disc
    first) and the tower counted."""
    out: dict[str, float | str] = {"discs": 5.0, "moves": 0.0, "count": 5.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="five",
        unit="",
        # 1, 3, 7, 15, 31: each disc doubles the moves, plus one.
        expected=lambda: float(_doubled_plus_one(5)),
        measured=lambda: float(engine.figures((0,) * 5).least),
        # Whole moves: nothing to round.
        tolerance=0.0,
        sources=(_DOUBLED, _LEAST_EN, _RECURSION_EN, _TABLE_DE),
        setting=_setting(),
    ),
    Case(
        key="four_discs",
        unit="",
        # The fifteen moves German Wikipedia lists, every one the page's.
        expected=lambda: float(len(_FOUR_MOVES)),
        measured=_agreeing_four,
        tolerance=0.0,
        sources=(_FOUR_DE, _RULES_DE, _RECURSION_EN),
        setting=_setting(discs=4.0, count=4.0),
    ),
    Case(
        key="move_216",
        unit="",
        # All eight discs where the worked example puts them.
        expected=lambda: float(len(_AFTER_216)),
        measured=_agreeing_216,
        tolerance=0.0,
        sources=(_BINARY_EN, _PEGS_EN),
        setting=_setting(discs=8.0, moves=216.0, count=8.0),
    ),
    Case(
        key="lucas_eight",
        unit="min",
        # 255 moves at one a second: 255 s, 4.25 minutes, more than four.
        expected=lambda: _doubled_plus_one(8) / 60,
        measured=lambda: engine.count(8).span.value,
        # The same division by another hand.
        tolerance=1e-12,
        sources=(_FOUR_MINUTES, _DOUBLED, _EIGHT_DE),
        setting=_setting(discs=8.0, count=8.0),
    ),
    Case(
        key="brahma",
        unit="a",
        # 18 446 744 073 709 551 615 s over 365.25 · 86 400 s: 584.5 billion years.
        expected=lambda: 18_446_744_073_709_551_615 / (365.25 * 86_400),
        measured=lambda: engine.count(64).years,
        # The same division by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_LEGEND_EN, _LEGEND_LUCAS, _TABLE_DE, _JULIAN),
        setting=_setting(count=64.0),
    ),
    Case(
        key="anywhere",
        unit="",
        # From disc 1 on C, 2 and 5 on B, 3 and 4 on A: 13 moves to the tower on B.
        expected=lambda: float(_searched(_SCRAMBLED)),
        measured=lambda: float(engine.figures(_pegs(_SCRAMBLED)).left),
        tolerance=0.0,
        sources=(_ONE_WAY_EN, _BOTTOM_DE, _POSITIONS_DE),
        derived=True,
        setting=_setting(pegs=_SCRAMBLED),
    ),
)
