"""The machine of four rules: a head on an endless tape of squares, each 0 or 1,
and a few cards that say what to do.

**The machine** (:class:`Rule`, :func:`read_cards`). Turing (*On Computable
Numbers, with an Application to the Entscheidungsproblem*, Proc. London Math.
Soc. (2) 42 (1936), pp. 230–265, §1) lets a machine with finitely many
"m-configurations" see one square of a tape at a time, write on it, and shift
one square to the left or right. Radó (*On Non-Computable Functions*, Bell
System Technical Journal 41 (1962), pp. 877–884) takes two symbols and no
standing still, and calls the configurations cards, "since terms such as state
… had a mysterious connotation for beginners": the page does as he does. A card
has two lines, one for reading 0 and one for reading 1; a line says what to
write, which way to shift, and which card comes next, or ``H``, stop. The step
that says stop writes and shifts too, and counts. Cards are written as in the
Busy Beaver literature, ``1RB1LB_1LA1RH``: card A's two lines, then card B's.

**How many there are** (:func:`machines`): ``(4(n + 1))²ⁿ`` with ``n`` cards
(Radó, eq. 1), 20,736 with two. The bbchallenge collaboration (*Determination
of the fifth Busy Beaver value*, arXiv:2509.12337, §3) counts every stopping
line once and has ``(4n + 1)²ⁿ`` (:func:`machines_plain`).

**The longest ways** (:data:`RECORDS`). From an empty tape the longest any
stopping machine of ``n`` cards goes is ``S(n)``: 1, 6, 21, 107 and 47,176,870
steps; the most ones one leaves is ``Σ(n)``: 1, 4, 6, 13 and 4098 (ibid., §1.1
and Appendix B, where the machines stand). A machine still going after ``S(n)``
steps never stops.

**Does it ever stop?** (:func:`fate`). The machine is run for :data:`LOOK`
steps. If it stops, that is the answer. That it never stops can be proved in
two ways here. No card that card A leads to has a rule that says stop. Or a
stretch of its way comes back: at two steps the head stands on a square further
to the right than any before, on the same card, and every square it has visited
in between looked, counted from the head, as it does now. What lies ahead is
empty both times, so the same happens again and again (the "translated cyclers"
of the collaboration's §4.3, found here by comparing the tape, not the
transcript); the same to the left, and with no shift at all when the whole tape
is as it was. Otherwise the answer is "unknown", and no program can always do
better (Turing for a kindred question, Davis in the 1950s for this one; English
Wikipedia, "Halting problem", §Origin). For the 20,736 machines of two cards
(:func:`census`) it always can tell, which proves ``S(2) = 6`` and ``Σ(2) = 4``
over again.

**The champion of five cards** (:func:`laps`). From ``C(n)``, card A on an
empty square with ``n`` ones to its right, it comes after some steps to another
``C``: ``C(3k) → C(5k + 6)`` after ``5k² + 19k + 15``, ``C(3k + 1) → C(5k + 9)``
after ``5k² + 25k + 27``, and from ``C(3k + 2)`` it stops after ``6k + 12``
(Pascal Michel, *Behavior of busy beavers*, after Buro 1991). Fourteen laps, then 12,284
leaves the remainder 2: 47,176,870 steps, added up and not walked. The page
walks them (``simulate/turing.ts``).

**Antihydra** (:func:`hydra`). Six cards of which nobody knows whether they
stop: they do exactly if ``n → ⌊3n/2⌋`` from 8 ever has more than twice as many
odd as even numbers (the collaboration, Conjecture 1.1).

**What it leaves out.** Turing's own machines, with more symbols and figures on
every other square; the universal machine as a table (his §6 and §7); more than
two symbols; the 13 machines of five cards that needed proofs of their own;
everything a real computer has besides, and its limit: its memory is finite.
"""

from __future__ import annotations

from dataclasses import dataclass

#: The most cards a machine here may have, and how far from the start a one may stand on the tape beforehand.
MOST_CARDS = 6
REACH = 6
#: Squares to either side of the start: the tape's end on the page. The champion of five cards needs 12,289 in all.
HALF_TAPE = 16_384
#: How many steps :func:`fate` looks at before it gives up.
LOOK = 2_000
#: The card index that means stop.
STOP = -1

_LETTERS = "ABCDEF"
#: Where the head stands among the machine's cards, and what the tape says.
Tape = dict[int, int]


@dataclass(frozen=True)
class Rule:
    #: What is written, 0 or 1; the shift, 1 to the right and −1 to the left; the next card, or :data:`STOP`.
    write: int
    move: int
    card: int


#: Two rules a card: for reading 0 and for reading 1, card after card.
Cards = tuple[Rule, ...]

#: The machines the page offers: the longest-running of two to five cards; three
#: that reckon; one that never stops; and one of which nobody knows. ``sum`` and
#: ``next`` are written here, ``copy`` is Wikipedia's ("Turing machine examples",
#: §A copy subroutine), ``trail`` its machine of one card ("Busy beaver",
#: §Example), the others stand in the collaboration's Appendices B and C.
MACHINES: dict[str, str] = {
    "two": "1RB1LB_1LA1RH",
    "three": "1RB1RH_1LB0RC_1LC1LA",
    "four": "1RB1LB_1LA0LC_1RH1LD_1RD0RA",
    "five": "1RB1LC_1RC1RB_1RD0LE_1LA1LD_1RH0LA",
    "next": "1RH0LA",
    "sum": "1RB1RA_0LC1RB_0LH0RH",
    "copy": "0RH0RB_0RC1RB_1LD1RC_0LE1LD_1RA1LE",
    "trail": "1RA0RH",
    "antihydra": "1RB1RA_0LC1LE_1LD1LC_1LA0LB_1LF1RE_1RH0RA",
}
#: What stands on the tape for those that reckon, squares counted from the head.
TAPES: dict[str, tuple[int, ...]] = {
    # 1011 in binary, the head on the ones.
    "next": (-3, -1, 0),
    # Two strokes, an empty square, three strokes.
    "sum": (0, 1, 3, 4, 5),
    # Three strokes.
    "copy": (0, 1, 2),
}
#: The longest-running machine of n cards: its steps, and the most ones any leaves.
RECORDS: dict[int, tuple[int, int]] = {1: (1, 1), 2: (6, 4), 3: (21, 6), 4: (107, 13), 5: (47_176_870, 4_098)}


def read_cards(code: str) -> Cards:
    """The cards written as ``1RB1LB_1LA1RH``."""
    parts = code.split("_")
    if not 1 <= len(parts) <= MOST_CARDS or any(len(part) != 6 for part in parts):
        raise ValueError(f"one to {MOST_CARDS} cards of two rules, each as 1RB")
    known = _LETTERS[: len(parts)]
    out = []
    for part in parts:
        for rule in (part[:3], part[3:]):
            if rule[0] not in "01" or rule[1] not in "LR" or rule[2] not in f"{known}H":
                raise ValueError("a rule writes 0 or 1, goes L or R, and calls one of the cards or H")
            out.append(Rule(int(rule[0]), 1 if rule[1] == "R" else -1, known.find(rule[2])))
    return tuple(out)


def write_cards(cards: Cards) -> str:
    """The same cards as text."""
    rules = [f"{r.write}{'R' if r.move > 0 else 'L'}{'H' if r.card == STOP else _LETTERS[r.card]}" for r in cards]
    return "_".join(rules[i] + rules[i + 1] for i in range(0, len(rules), 2))


@dataclass(frozen=True)
class Machine:
    """What the reader sets: the cards, and the ones on the tape beforehand."""

    code: str = MACHINES["two"]
    ones: tuple[int, ...] = ()

    def __post_init__(self) -> None:
        read_cards(self.code)
        if list(self.ones) != sorted(set(self.ones)) or any(abs(at) > REACH for at in self.ones):
            raise ValueError(f"ones on squares from −{REACH} to {REACH}, each once and in order")


@dataclass(frozen=True)
class Shown:
    steps: int
    #: The card in the machine, or :data:`STOP`; where the head stands; the ones on the tape.
    card: int
    at: int
    ones: tuple[int, ...]
    #: The squares the head has stood on when it was to read: the leftmost and the rightmost.
    left: int
    right: int
    #: The head has come to the end of the page's tape.
    off: bool


def run(machine: Machine, most: int) -> Shown:
    """The machine after ``most`` steps, or where it stopped before."""
    if isinstance(most, bool) or not isinstance(most, int) or most < 0:
        raise ValueError("the steps: a whole number, not negative")
    cards = read_cards(machine.code)
    tape: Tape = dict.fromkeys(machine.ones, 1)
    card = at = left = right = steps = 0
    while card != STOP and steps < most and abs(at) < HALF_TAPE:
        rule = cards[2 * card + tape.get(at, 0)]
        tape[at] = rule.write
        at += rule.move
        card = rule.card
        steps += 1
        if card != STOP:
            left, right = min(left, at), max(right, at)
    ones = tuple(sorted(x for x, symbol in tape.items() if symbol))
    return Shown(steps, card, at, ones, left, right, abs(at) >= HALF_TAPE)


# ── does it ever stop? ───────────────────────────────────────────────────────


@dataclass(frozen=True)
class Fate:
    #: "stops"; "repeats" and "no_stop", both of which mean never; or "unknown".
    kind: str
    #: Stops: its steps. Repeats: the step from which its way repeats. Unknown: the steps looked at.
    steps: int = 0
    #: Repeats: how many steps later it is the same again, and how many squares further along.
    period: int = 0
    shift: int = 0


@dataclass
class _Record:
    """The machine at a step at which the head came to a new outermost square."""

    step: int
    card: int
    at: int
    tape: Tape
    #: The square visited since that lies furthest back from it.
    back: int


#: How many records are kept on either side: a way that repeats itself does so soon.
_KEPT = 12


def _can_stop(cards: Cards) -> bool:
    """Whether any card that A leads to, whatever is read, has a rule that says stop."""
    seen, waiting = {0}, [0]
    while waiting:
        card = waiting.pop()
        for rule in cards[2 * card : 2 * card + 2]:
            if rule.card == STOP:
                return True
            if rule.card not in seen:
                seen.add(rule.card)
                waiting.append(rule.card)
    return False


def _same(before: Tape, at: int, after: Tape, then: int, reach: tuple[int, int]) -> bool:
    """Whether the squares of ``reach``, counted from ``at`` then and ``then`` now, say the same."""
    return all(before.get(at + x, 0) == after.get(then + x, 0) for x in range(reach[0], reach[1] + 1))


def _again(records: list[_Record], now: _Record) -> Fate | None:
    """The head stands on a new outermost square: has it stood so before, the
    same behind it, as far back as it has been since?"""
    for old in reversed(records):
        back = old.back - old.at
        if old.card == now.card and _same(old.tape, old.at, now.tape, now.at, (min(back, 0), max(back, 0))):
            return Fate("repeats", old.step, now.step - old.step, now.at - old.at)
    return None


def fate(machine: Machine, look: int = LOOK) -> Fate:
    """Whether the machine ever stops, as far as ``look`` steps can tell."""
    cards = read_cards(machine.code)
    if not _can_stop(cards):
        return Fate("no_stop")
    tape: Tape = dict.fromkeys(machine.ones, 1)
    # A square is new only beyond everything written beforehand.
    left, right = min((0, *machine.ones)), max((0, *machine.ones))
    lefts: list[_Record] = []
    rights: list[_Record] = []
    # The whole machine as it was at a power of two: the same again, and it goes round.
    mark = _Record(0, 0, 0, dict(tape), 0)
    card = at = 0
    for step in range(1, look + 1):
        rule = cards[2 * card + tape.get(at, 0)]
        tape[at] = rule.write
        at += rule.move
        card = rule.card
        if card == STOP:
            return Fate("stops", step)
        for old in rights:
            old.back = min(old.back, at)
        for old in lefts:
            old.back = max(old.back, at)
        if at < left or at > right:
            records = lefts if at < left else rights
            left, right = min(left, at), max(right, at)
            now = _Record(step, card, at, dict(tape), at)
            if found := _again(records, now):
                return found
            records.append(now)
            del records[:-_KEPT]
        elif (card, at) == (mark.card, mark.at) and _same(mark.tape, 0, tape, 0, (left, right)):
            return Fate("repeats", mark.step, step - mark.step)
        if step >= 2 * mark.step:
            mark = _Record(step, card, at, dict(tape), at)
    return Fate("unknown", look)


# ── all of them ──────────────────────────────────────────────────────────────


def machines(cards: int) -> int:
    """Radó's ``N(n) = (4(n + 1))²ⁿ``: each of the 2n rules is one of 2·2·(n + 1)."""
    if not 1 <= cards <= MOST_CARDS:
        raise ValueError(f"1 to {MOST_CARDS} cards")
    return (4 * (cards + 1)) ** (2 * cards)


def machines_plain(cards: int) -> int:
    """``(4n + 1)²ⁿ``: the same with every rule that stops counted once."""
    if not 1 <= cards <= MOST_CARDS:
        raise ValueError(f"1 to {MOST_CARDS} cards")
    return (4 * cards + 1) ** (2 * cards)


#: The twelve rules a machine of two cards can have, in the map's order.
PAIR_RULES: tuple[Rule, ...] = tuple(Rule(w, d, c) for c in (0, 1, STOP) for w in (0, 1) for d in (-1, 1))
#: The map's side: 12 · 12 rules of card A across, those of card B down.
SIDE = len(PAIR_RULES) ** 2


def pair(index: int) -> Cards:
    """The machine of two cards on the map's square ``index``, row after row."""
    if not 0 <= index < SIDE * SIDE:
        raise ValueError(f"a square of the map: 0 to {SIDE * SIDE - 1}")
    down, across = divmod(index, SIDE)
    return tuple(PAIR_RULES[i] for i in (*divmod(across, 12), *divmod(down, 12)))


#: How many steps are looked at for each of them; none needs more than eight to tell.
CENSUS_LOOK = 20


def census() -> tuple[int, ...]:
    """All 20,736 machines of two cards, square after square: the steps until
    each stops, 0 if it never does, −1 if that could not be told."""
    fates = (fate(Machine(write_cards(pair(index))), CENSUS_LOOK) for index in range(SIDE * SIDE))
    return tuple(-1 if f.kind == "unknown" else f.steps if f.kind == "stops" else 0 for f in fates)


# ── the champion of five cards, and the one nobody knows ─────────────────────


@dataclass(frozen=True)
class Lap:
    #: ``C(n)`` at its start, and the steps to the next, or to the end.
    n: int
    steps: int


def laps() -> tuple[Lap, ...]:
    """The champion's way in laps, from ``C(0)``, the empty tape."""
    out, n = [], 0
    while True:
        k, rest = divmod(n, 3)
        if rest == 2:
            return (*out, Lap(n, 6 * k + 12))
        out.append(Lap(n, 5 * k * k + (19 * k + 15 if rest == 0 else 25 * k + 27)))
        n = 5 * k + (6 if rest == 0 else 9)


def hydra(count: int) -> tuple[int, ...]:
    """``n → ⌊3n/2⌋`` from 8: the first ``count`` numbers."""
    out = [8]
    while len(out) < count:
        out.append(3 * out[-1] // 2)
    return tuple(out[:count])
