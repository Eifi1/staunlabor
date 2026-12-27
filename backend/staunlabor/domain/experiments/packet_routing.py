"""A picture sent in pieces over a small net (the page ``packets``): every piece goes its own way, the net may lose any of
them, and the two ends make the picture whole again.

**The net** (:data:`LINES`). A sender, six routers and a receiver. A line sends one piece after the other, then the piece
travels: an inner line takes 3 ms to send one (1500 bytes, the largest piece Ethernet takes, at 4 Mbit/s), the two lines at
the ends 1 ms, and the way another 2 to 6 ms. All these figures are chosen, none is a measured net's. The clock goes in
whole milliseconds.

**The way** (:func:`_choice`). A router looks at one piece at a time and gives it to the line over which it would arrive
soonest, the pieces already waiting there counted. "Because routing is dynamic, meaning every packet is treated
independently, … different packets may be routed to the same destination via different paths" (Wikipedia, "Internet
Protocol"). Here a router knows at once which lines are cut; in a real net that news takes time. And
RFC 2991 advises routers to keep the pieces of one transfer on one way, since pieces that overtake each other look lost.

**What gets lost.** With the chance set, a piece vanishes on one of its first three inner lines, drawn as it is sent
(Mulberry32, a draw a piece); at a router from which no line leads on, or where all
of them already have :data:`WAITING` pieces waiting; and on a
line that is cut while it is there or waits for it.

**The answers.** The receiver answers each piece by its number (as TCP's selective acknowledgment). The answers are small:
they take no turn at a line, never wait, and only a cut loses them.

**The sender** keeps at most ``window`` pieces under way without an answer (RFC 5681, in whole pieces, not bytes). The window
starts at 1 and grows by 1 with every answer until ``threshold``, so it doubles from round to round; above that it grows by
``1/window``. A piece counts as lost once three pieces sent after it have been answered; then the window falls to half of
what is under way, two at least, once for all pieces lost in the same window. If no answer comes for :data:`TIMEOUT_MS`,
everything under way counts as lost, the window starts at 1 again, and the waiting time doubles (RFC 6298).

**What it leaves out.** Pieces damaged on the way (they count as lost); the greeting before the first piece; the measuring of
the round trip, from which TCP sets its waiting time (RFC 6298 asks for 1 s at least, here it is a fixed 0.1 s); the
first window of two to four pieces that RFC 5681 allows; other people's traffic; that TCP's receiver mostly answers every second piece.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

#: The picture's pieces: twelve by twelve.
PIECES = 144
SENDER, RECEIVER = 0, 7
#: The lines: from, to, ms on the way, ms to send a piece. Nodes 1 to 6 are the routers.
LINES: tuple[tuple[int, int, int, int], ...] = (
    (0, 1, 2, 1),
    (1, 2, 4, 3),
    (1, 3, 5, 3),
    (2, 3, 3, 3),
    (2, 4, 6, 3),
    (3, 5, 5, 3),
    (4, 5, 3, 3),
    (4, 6, 4, 3),
    (5, 6, 5, 3),
    (6, 7, 2, 1),
)
#: Pieces that can wait for a line at a router, each way.
WAITING = 4
#: No answer for so long, ms, and all under way counts as lost.
TIMEOUT_MS = 100
#: So many later pieces answered, and a piece counts as lost.
LATER = 3

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The share of pieces lost by chance, percent; the most pieces under way at once; the seed of the chance."""

    loss_percent: float = 2.0
    most: int = 64
    seed: int = 4

    def __post_init__(self) -> None:
        if not 0 <= self.loss_percent <= 20:
            raise ValueError("the loss is from 0 to 20 percent")
        if not (1 <= self.most <= 64 and self.most == int(self.most)):
            raise ValueError("at most 1 to 64 whole pieces are under way")
        if not (0 <= self.seed <= 999_999 and self.seed == int(self.seed)):
            raise ValueError("the seed is a whole number from 0 to 999999")


@dataclass
class Flight:
    """A piece, or the answer to one, on a line: which piece, the how-manieth sending, from where to where, when the line
    takes it, how long it is on it, its lines so far, on which of them it vanishes (-1: on none)."""

    piece: int
    order: int
    answer: bool
    start: int
    end: int
    enters: int
    takes: int
    hop: int
    doom: int


@dataclass(frozen=True)
class Loss:
    """A piece lost: when, by what (``chance``, ``router``, ``cut``), and where: the share of its line done."""

    ms: int
    cause: str
    start: int
    end: int
    share: float


@dataclass
class Transfer:
    """The picture under way at ``time`` ms. ``under_way`` has, for each piece the sender waits for, its sending's number
    and how many later ones were answered."""

    setup: Setup
    cut: list[bool]
    time: int = 0
    window: float = 1.0
    threshold: float = 64.0
    timeout: int = TIMEOUT_MS
    deadline: int = TIMEOUT_MS
    #: Sendings so far, and the first sending after the window last fell.
    sent: int = 0
    mended: int = 0
    fresh: int = 0
    again: list[int] = field(default_factory=list)
    under_way: dict[int, list[int]] = field(default_factory=dict)
    answered: list[bool] = field(default_factory=lambda: [False] * PIECES)
    arrived: list[bool] = field(default_factory=lambda: [False] * PIECES)
    flights: list[Flight] = field(default_factory=list)
    #: When each line is free again, there and back.
    free: list[list[int]] = field(default_factory=lambda: [[0, 0] for _ in LINES])
    losses: list[Loss] = field(default_factory=list)
    #: Pieces that arrived although they were there already.
    twice: int = 0
    #: When the receiver had every piece, ms; -1 before.
    whole_ms: int = -1
    #: The window whenever it changed: ms and pieces.
    history: list[tuple[int, float]] = field(default_factory=lambda: [(0, 1.0)])


@dataclass(frozen=True)
class Odds:
    """By chance alone: the pieces sent on average if only lost ones go again; the chance that the whole picture comes
    through at one go; and the pieces sent on average if the whole picture goes again for every loss."""

    in_pieces: float
    whole_chance: float
    as_whole: float


def odds(setup: Setup) -> Odds:
    """What sending in pieces saves, by the chance of loss alone."""
    through = 1 - setup.loss_percent / 100
    chance = through**PIECES
    return Odds(in_pieces=PIECES / through, whole_chance=chance, as_whole=PIECES / chance)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _least(cut: list[bool], goal: int, without: int, answer: bool) -> list[float]:
    """From every node the least time to ``goal`` over the lines that are not cut, no queue counted, never through
    ``without``. An answer takes no time to send."""
    least = [math.inf] * (RECEIVER + 1)
    least[goal] = 0
    for _ in range(RECEIVER):
        for i, (a, b, way, send) in enumerate(LINES):
            if cut[i] or without in (a, b):
                continue
            takes = way if answer else way + send
            least[a] = min(least[a], least[b] + takes)
            least[b] = min(least[b], least[a] + takes)
    return least


def _choice(state: Transfer, node: int, came_from: int, answer: bool) -> tuple[int, int]:
    """The line and the node over which one gets to the end soonest from ``node``; back where it came from only if nothing
    else is left. ``(-1, -1)`` if no line leads on or none has room."""
    if node == SENDER:
        return 0, 1
    if node == RECEIVER:
        return len(LINES) - 1, RECEIVER - 1
    least = _least(state.cut, SENDER if answer else RECEIVER, node, answer)
    best, found = (math.inf, math.inf), (-1, -1)
    for i, (a, b, way, send) in enumerate(LINES):
        if state.cut[i] or node not in (a, b):
            continue
        to = b if node == a else a
        wait = 0 if answer else max(0, state.free[i][int(node == b)] - state.time)
        time = wait + way + (0 if answer else send) + least[to]
        if wait > WAITING * send or time == math.inf:
            continue
        rank = (float(to == came_from), time)
        if rank < best:
            best, found = rank, (i, to)
    return found


def _launch(state: Transfer, node: int, came_from: int, flight: Flight) -> bool:
    """Puts a piece or an answer on its next line, if there is one."""
    line, to = _choice(state, node, came_from, flight.answer)
    if line < 0:
        return False
    a, _, way, send = LINES[line]
    flight.start, flight.end = node, to
    flight.enters, flight.takes = state.time, way
    if not flight.answer:
        back = int(node != a)
        flight.enters = max(state.time, state.free[line][back])
        flight.takes = way + send
        state.free[line][back] = flight.enters + send
    state.flights.append(flight)
    return True


def _note(state: Transfer, window: float) -> None:
    """The window from now on, never more than the reader allows."""
    state.window = min(window, float(state.setup.most))
    state.history.append((state.time, state.window))


def _shrink(state: Transfer, order: int, flying: int) -> None:
    """The window halved for the loss of the sending ``order``, unless it has fallen since that was sent."""
    if order < state.mended:
        return
    state.threshold = max(flying / 2, 2.0)
    state.mended = state.sent
    _note(state, state.threshold)


def _answer(state: Transfer, piece: int, order: int) -> None:
    """The sender hears that ``piece`` has arrived."""
    if state.answered[piece]:
        return
    state.answered[piece] = True
    state.under_way.pop(piece, None)
    if piece in state.again:
        state.again.remove(piece)
    state.timeout = TIMEOUT_MS
    state.deadline = state.time + state.timeout
    if order >= state.mended:
        _note(state, state.window + (1 if state.window < state.threshold else 1 / state.window))
    flying = len(state.under_way)
    for other, entry in sorted(state.under_way.items()):
        if entry[0] < order:
            entry[1] += 1
            if entry[1] >= LATER:
                del state.under_way[other]
                state.again.append(other)
                _shrink(state, entry[0], flying)
    state.again.sort()


def _land(state: Transfer, flight: Flight) -> None:
    """The end of a line: a loss, the next line, the receiver or the sender."""
    if flight.hop == flight.doom:
        state.losses.append(Loss(state.time, "chance", flight.start, flight.end, 0.5))
        return
    node, came_from = flight.end, flight.start
    if flight.answer and node == SENDER:
        _answer(state, flight.piece, flight.order)
        return
    if not flight.answer and node == RECEIVER:
        if state.arrived[flight.piece]:
            state.twice += 1
        state.arrived[flight.piece] = True
        if state.whole_ms < 0 and all(state.arrived):
            state.whole_ms = state.time
        _launch(state, node, -1, Flight(flight.piece, flight.order, True, node, node, 0, 0, 0, -1))
        return
    flight.hop += 1
    if not _launch(state, node, came_from, flight) and not flight.answer:
        state.losses.append(Loss(state.time, "router", node, node, 0.0))


def _send(state: Transfer) -> None:
    """Pieces go out, the lost ones first, until the window is full."""
    chance = state.setup.loss_percent / 100
    while len(state.under_way) < math.floor(state.window):
        if state.again:
            piece = state.again.pop(0)
        elif state.fresh < PIECES:
            piece = state.fresh
            state.fresh += 1
        else:
            return
        if not state.under_way:
            state.deadline = state.time + state.timeout
        drawn = _draw(state.setup.seed, state.sent)
        doom = 1 + math.floor(3 * drawn / chance) if drawn < chance else -1
        state.under_way[piece] = [state.sent, 0]
        _launch(state, SENDER, -1, Flight(piece, state.sent, False, SENDER, SENDER, 0, 0, 0, doom))
        state.sent += 1


def begin(setup: Setup, cut: tuple[int, ...] = ()) -> Transfer:
    """The sender's first piece on its way at 0 ms, the inner lines ``cut`` (1 to 8) cut from the start."""
    if any(line not in range(1, len(LINES) - 1) for line in cut):
        raise ValueError("only the inner lines, 1 to 8, can be cut")
    state = Transfer(setup=setup, cut=[i in cut for i in range(len(LINES))])
    _send(state)
    return state


def finished(state: Transfer) -> bool:
    """Whether the sender knows that every piece has arrived."""
    return all(state.answered)


def advance(state: Transfer, ms: int) -> None:
    """The transfer ``ms`` milliseconds on, or to its end."""
    for _ in range(ms):
        if finished(state):
            return
        state.time += 1
        flights, state.flights = state.flights, []
        landing = []
        for f in flights:
            there = f.enters + (f.takes // 2 if f.hop == f.doom else f.takes)
            (landing if there <= state.time else state.flights).append(f)
        for flight in landing:
            _land(state, flight)
        if state.under_way and state.time >= state.deadline:
            if state.timeout == TIMEOUT_MS:
                state.threshold = max(len(state.under_way) / 2, 2.0)
            state.again = sorted([*state.again, *state.under_way])
            state.under_way = {}
            state.mended = state.sent
            state.timeout *= 2
            _note(state, 1.0)
        _send(state)


def toggle(state: Transfer, line: int) -> None:
    """An inner line cut, with all that is on it or waits for it, or mended."""
    if line not in range(1, len(LINES) - 1):
        raise ValueError("only the inner lines, 1 to 8, can be cut")
    state.cut[line] = not state.cut[line]
    if not state.cut[line]:
        return
    ends = set(LINES[line][:2])
    for f in state.flights:
        if not f.answer and {f.start, f.end} == ends:
            share = max(0, state.time - f.enters) / f.takes
            state.losses.append(Loss(state.time, "cut", f.start, f.end, share))
    state.flights = [f for f in state.flights if {f.start, f.end} != ends]
    state.free[line] = [state.time, state.time]
