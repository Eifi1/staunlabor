"""Soap bubbles as metal: why a row with a gap slips so much more easily than a perfect one.

Bragg and Nye ("A dynamical model of a crystal structure", Proc. R. Soc. A 190, 1947, 474) let equal soap bubbles, up to
hundreds of thousands, float side by side as the atoms of a metal lie. Such a raft yields "by slip along one of the
three equally inclined directions of closely packed rows", and not all at once: "The movement is not simultaneous along
the whole row but begins at one end with the appearance of a 'dislocation' … This dislocation then runs along the slip
line from one side of the crystal to the other, the final result being a slip by one 'inter-atomic' distance."

**The row** (:func:`advance`) is the model of Frenkel and Kontorova (1938; Wikipedia, "Frenkel–Kontorova model"): a
chain of :data:`BUBBLES` bubbles, each held to its neighbours by a spring, over the valleys of the row below, whose
resistance goes as a sine. Lengths are bubble widths, forces the most one valley resists with. A bubble ``u`` past its
valley feels ``k(u₊ − 2u + u₋) − sin 2πu + f``: ``k`` is how firmly the bubbles hold together, ``f`` the push, the same
on each. The bubbles creep, their speed as the force on them, since the liquid brakes them: no inertia. The seconds
are the picture's.

**Without a gap** all bubbles climb out of their valleys together: at a quarter of a width, and only at the full
force, 100 % (DoITPoMS, University of Cambridge, "Slip via dislocation motion": the same sine, "This maximum occurs
when u = b/4").

**With a gap** the bubbles to its right sit one valley further, and the gap is spread over some bubbles: in the smooth
limit ``u = (2/π)·arctan(exp(x/ℓ))`` with ``ℓ = √(k/2π)`` (the kink of Wikipedia's article). The push at which it runs
(:func:`stations`) is the end of the resting state: followed with Newton's method as the push grows until no stable rest
is left. A firmer foreign bubble below makes the gap stop once more; that stop is followed the same way.

**In copper** (:func:`figures`): the perfect crystal's shear strength ``G/2π`` (Wikipedia, "Dislocation"), Taylor's
``τ = α·G·b·√ρ`` for the resistance dislocations put in each other's way (``α ≈ 0.3``, ``G``, ``b`` from Fan and others,
arXiv 2003.09560), and the bend whose curvature alone needs that many, ``ρ = 1/(r·b)`` (Wikipedia, "Geometrically
necessary dislocations").

**Left out:** the rest of the raft, which in the drawing moves with its row and in truth bends too; new dislocations,
so once the gap has left the row is perfect again; heat, which helps real atoms over; the third dimension.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The rows: without a gap, with one, with one and a foreign bubble below that holds more firmly.
ROWS = ("perfect", "gap", "foreign")
#: Bubbles in the pushed row; the first bubble right of the gap; the bubble over the foreign one.
BUBBLES = 24
GAP = 14
FOREIGN = 7
#: The step of the time loop, in the picture's seconds.
DT = 0.03
#: The sliders' ends: how firmly the bubbles hold together, the push, the foreign bubble's surplus, dislocations a m².
SOFTEST = 1.0
STIFFEST = 8.0
MOST_PUSH = 110.0
LEAST_FOREIGN = 5.0
MOST_FOREIGN = 100.0
FEWEST = 1e10
DENSEST = 1e16
#: Copper: shear modulus, Pa; a dislocation's step, m; Taylor's factor (Fan and others, arXiv 2003.09560).
SHEAR_PA = 54.6e9
STEP_M = 0.25e-9
TAYLOR = 0.3
#: The climb: first and last stride of the push; the push added to leave a stop; the speed that counts as rest; the time
#: steps the first guess creeps; the most time steps between two stops.
STRIDE = 0.05
FINEST = 1e-9
NUDGE = 5e-4
REST = 1e-7
CREEP = 300
LONGEST = 20_000


@dataclass(frozen=True)
class Raft:
    row: str = "gap"
    #: k: the pull of a neighbour a bubble width off its place, as a multiple of a valley's most.
    stiffness: float = 4.0
    #: f: the push on each bubble, percent of a valley's most.
    push_percent: float = 6.0
    #: By how much the foreign bubble holds more firmly, percent.
    foreign_percent: float = 50.0
    #: ρ: dislocations a square metre of copper.
    per_m2: float = 1e12


@dataclass(frozen=True)
class RaftFigures:
    #: The push at which the gap starts, and at which the row slips by one bubble, percent.
    starts_percent: float
    needed_percent: float
    #: Over how many bubbles the gap is spread, from a tenth of a width to nine tenths; naught without a gap.
    spread: float


@dataclass(frozen=True)
class CopperFigures:
    #: G/2π, the perfect crystal; α·G·b·√ρ with the dislocations; the radius of a bend that needs them all.
    ideal_pa: float
    strength_pa: float
    bend_m: float


def _check(raft: Raft) -> None:
    if raft.row not in ROWS:
        raise ValueError(f"the row is one of {', '.join(ROWS)}")
    if not SOFTEST <= raft.stiffness <= STIFFEST:
        raise ValueError("the bubbles hold together with 1 to 8")
    if not 0 <= raft.push_percent <= MOST_PUSH:
        raise ValueError("the push is 0 to 110 percent")
    if not LEAST_FOREIGN <= raft.foreign_percent <= MOST_FOREIGN:
        raise ValueError("the foreign bubble holds 5 to 100 percent more firmly")


def _hold(raft: Raft, i: int) -> float:
    """The most the valley under bubble ``i`` resists with: 1, more over the foreign bubble."""
    return 1 + raft.foreign_percent / 100 if raft.row == "foreign" and i == FOREIGN else 1.0


def _force(raft: Raft, u: list[float], i: int, push: float) -> float:
    left = u[i - 1] - u[i] if i > 0 else 0.0
    right = u[i + 1] - u[i] if i < BUBBLES - 1 else 0.0
    return raft.stiffness * (left + right) - _hold(raft, i) * math.sin(2 * math.pi * u[i]) + push


def _settle(raft: Raft, start: list[float], push: float) -> list[float] | None:
    """The stable rest near ``start`` under ``push``, by Newton's method; None where there is none. The row's equations
    link neighbours only, so each step is one sweep there and back, and a pivot of naught or less says unstable."""
    u = start
    k = raft.stiffness
    for _ in range(40):
        pivots: list[float] = []
        sums: list[float] = []
        for i in range(BUBBLES):
            ends = 1 if i in (0, BUBBLES - 1) else 2
            pivot = k * ends + _hold(raft, i) * 2 * math.pi * math.cos(2 * math.pi * u[i])
            total = _force(raft, u, i, push)
            if i > 0:
                pivot -= k * k / pivots[-1]
                total += k * sums[-1] / pivots[-1]
            if pivot <= 0:
                return None
            pivots.append(pivot)
            sums.append(total)
        change = [0.0] * BUBBLES
        for i in range(BUBBLES - 1, -1, -1):
            change[i] = (sums[i] + (k * change[i + 1] if i < BUBBLES - 1 else 0.0)) / pivots[i]
        most = max(abs(c) for c in change)
        if most > 0.5:
            return None
        u = [a + b for a, b in zip(u, change, strict=True)]
        if most < 1e-12:
            return u
    return None


def at_rest(raft: Raft) -> list[float]:
    """The row before it is pushed: each bubble in its valley, those right of the gap one valley further."""
    _check(raft)
    if raft.row == "perfect":
        return [0.0] * BUBBLES
    length = math.sqrt(raft.stiffness / (2 * math.pi))
    guess = [2 / math.pi * math.atan(math.exp((i - GAP + 0.5) / length)) for i in range(BUBBLES)]
    # The smooth limit's shape is not quite a rest of single bubbles: let them creep into one first.
    let_go = Raft(raft.row, raft.stiffness, 0.0, raft.foreign_percent)
    settled = _settle(raft, advance(let_go, guess, CREEP), 0.0)
    if settled is None:
        raise ValueError("no rest was found")
    return settled


def advance(raft: Raft, row: list[float], steps: int) -> list[float]:
    """The row ``steps`` time steps on under the raft's push."""
    push = raft.push_percent / 100
    u = row
    for _ in range(steps):
        u = [u[i] + DT * _force(raft, u, i, push) for i in range(BUBBLES)]
    return u


def slipped(row: list[float]) -> bool:
    """Whether every bubble has come one valley on."""
    return min(row) >= 1


def _climb(raft: Raft, row: list[float], push: float) -> tuple[list[float], float]:
    """The last rest before the row gives way, from a rest under ``push``: the push grows by strides that halve
    wherever no rest is found."""
    stride = STRIDE
    while stride > FINEST:
        further = _settle(raft, row, push + stride)
        if further is None:
            stride /= 2
        else:
            row, push = further, push + stride
    return row, push


def stations(raft: Raft) -> list[float]:
    """The pushes, in percent, at which the gap leaves its stops, until it is out: one stop without a foreign bubble
    (all valleys are alike), more before one."""
    _check(raft)
    if raft.row == "perfect":
        return [100.0]
    row, push = _climb(raft, at_rest(raft), 0.0)
    out = [100 * push]
    while raft.row == "foreign":
        push += NUDGE
        pushed = Raft(raft.row, raft.stiffness, 100 * push, raft.foreign_percent)
        for _ in range(LONGEST):
            further = advance(pushed, row, 1)
            moved = max(abs(a - b) for a, b in zip(further, row, strict=True))
            row = further
            if slipped(row) or moved < REST * DT:
                break
        if slipped(row) or push > MOST_PUSH / 100:
            break
        row, push = _climb(raft, row, push)
        out.append(100 * push)
    return out


def _crossing(row: list[float], level: float) -> float:
    """Where the row, drawn straight from bubble to bubble, passes ``level``."""
    i = next(n for n in range(1, BUBBLES) if row[n] >= level)
    return i - 1 + (level - row[i - 1]) / (row[i] - row[i - 1])


def figures(raft: Raft) -> RaftFigures:
    """What the raft needs; the push itself does not enter."""
    stops = stations(raft)
    rest = at_rest(raft)
    spread = 0.0 if raft.row == "perfect" else _crossing(rest, 0.9) - _crossing(rest, 0.1)
    return RaftFigures(starts_percent=stops[0], needed_percent=max(stops), spread=spread)


def leaning(push_percent: float) -> float:
    """How far a perfect row leans out of its valleys under a push it withstands, in bubble widths: at most a quarter."""
    return math.asin(min(1.0, push_percent / 100)) / (2 * math.pi)


def copper(per_m2: float) -> CopperFigures:
    if not FEWEST <= per_m2 <= DENSEST:
        raise ValueError("copper holds 1e10 to 1e16 dislocations a square metre")
    return CopperFigures(
        ideal_pa=SHEAR_PA / (2 * math.pi),
        strength_pa=TAYLOR * SHEAR_PA * STEP_M * math.sqrt(per_m2),
        bend_m=1 / (per_m2 * STEP_M),
    )
