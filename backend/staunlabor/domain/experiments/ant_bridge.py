"""Ants on two bridges (the page ``ants``): between a colony's nest and its
food the way forks into two branches, one of them longer; within minutes
nearly every ant walks the shorter one, though none of them ever compares the
two.

**The experiment.** Goss, Aron, Deneubourg and Pasteels, "Self-organized
shortcuts in the Argentine ant" (*Naturwissenschaften* 76, 579, 1989), as
Dorigo, Bonabeau and Theraulaz reprint its figure ("Ant algorithms and
stigmergy", *Future Generation Computer Systems* 16, 851, 2000, Fig. 4): a
colony of *Linepithema humile* reaches its foraging area over a bridge whose
forks are 12.5 cm apart, one branch :data:`GOSS_RATIO` times as long as the
other. In 14 runs the short branch carried 80–100 % of the ants in 13 and
60–80 % in one (:data:`GOSS_BINS`, read off the figure's bars); in 18 runs
where the short branch was put in only 30 minutes after the long one, the
colony mostly stayed on the long branch (:data:`GOSS_LATE_BINS`). Neither
Goss et al.'s paper nor Deneubourg et al.'s of 1990 (*J. Insect Behav.* 3,
159) was read: both are behind the publisher's login.

**The choice** (:func:`choice`). An ant at a fork takes a branch with the
chance ``(k + A)ⁿ/((k + A)ⁿ + (k + B)ⁿ)``, ``A`` and ``B`` the marks of the
ants that passed there before on either branch (Dorigo, Di Caro and
Gambardella, *Artificial Life* 5, 137, 1999, eq. 1, after Goss et al. and
Pasteels, Deneubourg and Goss 1987; Perna et al., *PLoS Comput. Biol.* 8,
e1002592, 2012, eq. 1, after Deneubourg et al. 1990): ``k`` ≈ 20 and ``n`` ≈ 2
fit the experiments with equal branches. Perna et al. name ``n`` = 4 from a
corridor and ``n`` = 1, the linear choice: :data:`EXPONENTS`.

**The marks** (:func:`run`). Each ant marks the branch it walks, going and
coming back, and the marks never fade: "the amount of pheromone on a branch
is proportional to the number of ants that used the branch in the past", and
"the amount of pheromone evaporated" within the hour an experiment lasts "is
negligible" (Dorigo et al. 1999). What counts at a fork are the marks right
behind it (Dussutour et al., *Nature* 428, 70, 2004, eq. 1, ``C_ij`` "on
branch i immediately behind each choice point j"): an ant marks the fork it
leaves at once and the far fork only when it gets there, which is all that
tells the branches apart. The first ants back at the food's fork came by the
short branch, so its end is marked first ("the differential length effect",
Dorigo et al. 2000).

**The colony** (the page's own). One ant leaves the nest every ``60/f``
seconds (:func:`departure_tick`), walks :data:`SPEED_CM_S` (Perna et al.'s
Argentine ants "averaged to slightly less than 2 cm/s"), chooses at the
nest's fork, marks, crosses, marks the food's fork, turns there at once,
chooses again and walks home; the short branch is Goss et al.'s 12.5 cm, the
long one the reader's. Time runs in quarter seconds (:data:`TICK_S`), half a
centimetre a tick, so every crossing takes whole ticks; within a tick the
ants back at either fork mark first, then those at the food's fork choose in
the order they came, then those leaving the nest. Chance is Mulberry32
(galton's, wander's and forest's, written again here so a change there
unchecks nothing here), whose 32-bit steps a browser repeats bit for bit; the
choice is only ``+``, ``×`` and ``÷``, so the port lands on the same ants.

**What it leaves out.** The ants' errors and U-turns, ants that lose the
trail or explore; a stream that starts with a few scouts and swells as they
recruit (the model's stream is full from the first second); the food's
distance beyond the fork and the time at it; how the branches leave the fork
(Goss et al.'s short branch ran straight on); marks that fade or that differ
going out and coming back; crowding on the bridge (Dussutour et al.).
"""

from __future__ import annotations

import math
from collections import deque
from dataclasses import dataclass, field

#: Goss et al.'s short branch: the forks 12.5 cm apart (Dorigo et al. 2000, Fig. 4).
SHORT_CM = 12.5
#: Their long branch, ``r`` times the short one.
GOSS_RATIO = 2.0
#: An Argentine ant's speed, "slightly less than 2 cm/s" (Perna et al. 2012).
SPEED_CM_S = 2.0
#: The clock: a quarter second a tick, half a centimetre walked.
TICK_S = 0.25
TICKS_PER_MIN = 240
#: The choice's threshold ``k`` (Dorigo et al. 1999: "k ≈ 20 and h ≈ 2").
THRESHOLD = 20.0
#: The exponents the page offers: linear, the Argentine ant's, a corridor's.
EXPONENTS = (1, 2, 4)
MOST_EXPONENT = 4

#: The page's bridge: Goss et al.'s 25 cm long branch, one ant a second.
EXHIBIT_LONG_CM = 25.0
EXHIBIT_RATE = 60.0
EXHIBIT_EXPONENT = 2
#: The seed of the year Goss et al. published.
EXHIBIT_SEED = 1989
#: A run: half an hour; with the short branch put in late, it comes at 30
#: minutes (Goss et al.) and the run lasts an hour.
RUN_MIN = 30
LATE_MIN = 30
#: The share is counted over the run's last ten minutes.
WINDOW_MIN = 10
#: The runs of the page's histogram, and its bins of a fifth each.
RUNS = 100
BINS = 5
#: A minute counts as decided when one branch carries four fifths of it.
DECIDED = 0.8
#: Goss et al.'s runs, by the short branch's share in fifths, as Dorigo et al.
#: (2000) reprint their figure: 14 runs with both branches from the start
#: (bars of 93 and 7 %), 18 with the short one put in after 30 minutes (44, 33,
#: 11, 11 %), read off the bars.
GOSS_BINS = (0, 0, 0, 1, 13)
GOSS_LATE_BINS = (8, 6, 2, 2, 0)

#: The bounds of what the engine computes.
LONGEST_CM = 50.0
LEAST_RATE = 1.0
MOST_RATE = 600.0

#: The forks and the branches, as the log writes them.
NEST, FOOD = 0, 1
SHORT, LONG = 0, 1

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Bridge:
    """The double bridge and the colony on it."""

    #: The long branch, cm, on a grid of half centimetres; as long as the
    #: short one (12.5 cm) for two equal branches.
    long_cm: float = EXHIBIT_LONG_CM
    #: Ants leaving the nest a minute.
    ants_per_min: float = EXHIBIT_RATE
    #: ``n`` of the choice.
    exponent: int = EXHIBIT_EXPONENT
    #: The short branch put in only after :data:`LATE_MIN` minutes.
    late: bool = False
    seed: int = EXHIBIT_SEED

    def __post_init__(self) -> None:
        half = self.long_cm * 2
        if not (math.isfinite(self.long_cm) and SHORT_CM <= self.long_cm <= LONGEST_CM and half == math.floor(half)):
            raise ValueError(f"the long branch is {SHORT_CM:g} to {LONGEST_CM:g} cm in half centimetres")
        if not (math.isfinite(self.ants_per_min) and LEAST_RATE <= self.ants_per_min <= MOST_RATE):
            raise ValueError(f"{LEAST_RATE:g} to {MOST_RATE:g} ants leave the nest a minute")
        _exponent(self.exponent)
        if not isinstance(self.late, bool):
            raise ValueError("the short branch is there from the start or comes late")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= _MASK:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _exponent(exponent: int) -> None:
    if isinstance(exponent, bool) or not isinstance(exponent, int) or not 1 <= exponent <= MOST_EXPONENT:
        raise ValueError(f"the exponent n is a whole number from 1 to {MOST_EXPONENT}")


def crossing_ticks(cm: float) -> int:
    """The ticks an ant takes over a branch of ``cm``: half a centimetre a tick."""
    return round(cm / (SPEED_CM_S * TICK_S))


def ratio(b: Bridge) -> float:
    """``r``: the long branch over the short one."""
    return b.long_cm / SHORT_CM


def choice(short_marks: float, long_marks: float, exponent: int = EXHIBIT_EXPONENT) -> float:
    """The chance an ant at a fork takes the short branch:
    ``(k + A)ⁿ/((k + A)ⁿ + (k + B)ⁿ)``, by repeated products so a browser gets
    the same bits."""
    _exponent(exponent)
    if not (math.isfinite(short_marks) and math.isfinite(long_marks) and short_marks >= 0 and long_marks >= 0):
        raise ValueError("the marks are naught or more")
    a = THRESHOLD + short_marks
    b = THRESHOLD + long_marks
    pa, pb = a, b
    for _ in range(exponent - 1):
        pa *= a
        pb *= b
    return pa / (pa + pb)


def departure_tick(ant: int, ants_per_min: float) -> int:
    """The tick the ``ant``-th ant (from naught) leaves the nest: ``⌊i·240/f⌋``."""
    return math.floor(ant * TICKS_PER_MIN / ants_per_min)


def run_minutes(b: Bridge) -> int:
    """Half an hour, or an hour with the short branch put in late."""
    return LATE_MIN + RUN_MIN if b.late else RUN_MIN


@dataclass
class _Colony:
    """A run's moving parts: the marks behind each fork, the ants on each
    branch in either direction (the ticks they arrive, first first: on one
    branch they all walk alike), the generator's state and the log."""

    bridge: Bridge
    ticks: tuple[int, int]
    opens: int
    state: int
    marks: list[list[float]] = field(default_factory=lambda: [[0.0, 0.0], [0.0, 0.0]])
    going: tuple[deque[int], deque[int]] = field(default_factory=lambda: (deque(), deque()))
    coming: tuple[deque[int], deque[int]] = field(default_factory=lambda: (deque(), deque()))
    log: list[tuple[int, int, int]] = field(default_factory=list)
    late_chance: float | None = None

    def draw(self) -> float:
        self.state = (self.state + _STEP) & _MASK
        s = self.state
        t = ((s ^ (s >> 15)) * (s | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    def choose(self, fork: int, tick: int) -> None:
        """An ant at ``fork`` takes a branch, marks it there and sets off."""
        if tick < self.opens:
            branch = LONG
        else:
            chance = choice(self.marks[fork][SHORT], self.marks[fork][LONG], self.bridge.exponent)
            if fork == NEST and self.late_chance is None and self.bridge.late:
                self.late_chance = chance
            branch = SHORT if self.draw() < chance else LONG
        self.marks[fork][branch] += 1.0
        (self.going if fork == NEST else self.coming)[branch].append(tick + self.ticks[branch])
        self.log.append((tick, fork, branch))

    def arrivals(self, tick: int) -> int:
        """The ants that reach a fork at ``tick`` mark it; how many turn at the food."""
        turning = 0
        for branch in (SHORT, LONG):
            back = self.coming[branch]
            while back and back[0] == tick:
                back.popleft()
                self.marks[NEST][branch] += 1.0
            out = self.going[branch]
            while out and out[0] == tick:
                out.popleft()
                self.marks[FOOD][branch] += 1.0
                turning += 1
        return turning

    def next_tick(self, departure: int) -> int:
        heads = [q[0] for q in (*self.going, *self.coming) if q]
        return min([departure, *heads])


@dataclass(frozen=True)
class AntRun:
    bridge: Bridge
    minutes: int
    #: The crossings begun each minute on the short branch and on both, at either fork.
    short: tuple[int, ...]
    total: tuple[int, ...]
    #: Every choice in order: the tick, the fork chosen at, the branch taken.
    log: tuple[tuple[int, int, int], ...]
    #: The marks behind each fork at the run's end: ``marks[fork][branch]``.
    marks: tuple[tuple[float, float], tuple[float, float]]
    #: The chance the first ant offered the late short branch at the nest takes it.
    late_chance: float | None


def run(b: Bridge) -> AntRun:
    """The colony on the bridge for :func:`run_minutes`, ant by ant."""
    minutes = run_minutes(b)
    end = minutes * TICKS_PER_MIN
    colony = _Colony(
        bridge=b,
        ticks=(crossing_ticks(SHORT_CM), crossing_ticks(b.long_cm)),
        opens=LATE_MIN * TICKS_PER_MIN if b.late else 0,
        state=b.seed,
    )
    ant = 0
    departure = 0
    tick = 0
    while tick < end:
        for _ in range(colony.arrivals(tick)):
            colony.choose(FOOD, tick)
        while departure <= tick:
            colony.choose(NEST, tick)
            ant += 1
            departure = departure_tick(ant, b.ants_per_min)
        tick = colony.next_tick(departure)
    short = [0] * minutes
    total = [0] * minutes
    for t, _, branch in colony.log:
        total[t // TICKS_PER_MIN] += 1
        short[t // TICKS_PER_MIN] += branch == SHORT
    m = colony.marks
    return AntRun(
        bridge=b,
        minutes=minutes,
        short=tuple(short),
        total=tuple(total),
        log=tuple(colony.log),
        marks=((m[NEST][SHORT], m[NEST][LONG]), (m[FOOD][SHORT], m[FOOD][LONG])),
        late_chance=colony.late_chance,
    )


def marks_at(r: AntRun, tick: int) -> tuple[tuple[float, float], tuple[float, float]]:
    """The marks behind each fork after ``tick``: every ant that chose by then
    marked its fork, and the far one if it got there."""
    if isinstance(tick, bool) or not isinstance(tick, int) or tick < 0:
        raise ValueError("a moment is a whole tick, naught or more")
    ticks = (crossing_ticks(SHORT_CM), crossing_ticks(r.bridge.long_cm))
    m = [[0.0, 0.0], [0.0, 0.0]]
    for t, fork, branch in r.log:
        if t > tick:
            break
        m[fork][branch] += 1.0
        if t + ticks[branch] <= tick:
            m[1 - fork][branch] += 1.0
    return ((m[NEST][SHORT], m[NEST][LONG]), (m[FOOD][SHORT], m[FOOD][LONG]))


def share(r: AntRun) -> float:
    """The short branch's share of the crossings in the run's last
    :data:`WINDOW_MIN` minutes."""
    total = sum(r.total[-WINDOW_MIN:])
    return sum(r.short[-WINDOW_MIN:]) / total if total else 0.0


def decided_min(r: AntRun) -> int | None:
    """The minute from which every minute's crossings go four fifths or more
    one way, the same way; ``None`` if the last does not."""
    side = None
    since = None
    for minute, (s, n) in enumerate(zip(r.short, r.total, strict=True)):
        now = None if n == 0 else SHORT if s >= DECIDED * n else LONG if s <= (1 - DECIDED) * n else None
        if now is None or now != side:
            since = minute if now is not None else None
        side = now
    return since


@dataclass(frozen=True)
class AntFigures:
    ratio: float
    #: The crossing times, s, and how much later the long branch's ants arrive.
    short_s: float
    long_s: float
    lead_s: float
    crossings: int
    share: float
    short_wins: bool
    decided_min: int | None
    late_chance: float | None


def figures(b: Bridge, r: AntRun | None = None) -> AntFigures:
    """The page's numbers for the bridge ``b`` (its run if given)."""
    r = run(b) if r is None else r
    short_s = SHORT_CM / SPEED_CM_S
    long_s = b.long_cm / SPEED_CM_S
    s = share(r)
    return AntFigures(
        ratio=ratio(b),
        short_s=short_s,
        long_s=long_s,
        lead_s=long_s - short_s,
        crossings=len(r.log),
        share=s,
        short_wins=s > 0.5,
        decided_min=decided_min(r),
        late_chance=r.late_chance,
    )


@dataclass(frozen=True)
class Many:
    #: The runs by the short branch's share, in fifths: 0–20 % … 80–100 %.
    bins: tuple[int, ...]
    #: The runs in which the short branch carries more than half.
    wins: int
    mean_share: float


def bin_of(s: float) -> int:
    """The fifth a share falls in, a whole branch in the last."""
    return min(BINS - 1, math.floor(s * BINS))


def many(b: Bridge, runs: int = RUNS) -> Many:
    """``runs`` runs of the bridge from the seeds ``seed``, ``seed + 1``, …"""
    if isinstance(runs, bool) or not isinstance(runs, int) or not 1 <= runs <= 1000:
        raise ValueError("1 to 1000 runs")
    bins = [0] * BINS
    wins = 0
    total = 0.0
    for j in range(runs):
        s = share(run(Bridge(b.long_cm, b.ants_per_min, b.exponent, b.late, (b.seed + j) & _MASK)))
        bins[bin_of(s)] += 1
        wins += s > 0.5
        total += s
    return Many(bins=tuple(bins), wins=wins, mean_share=total / runs)
