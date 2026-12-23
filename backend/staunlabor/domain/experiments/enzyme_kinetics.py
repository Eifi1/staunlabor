"""A helper with only two hands (the page ``enzyme``): why an enzyme works faster
with more sugar, and then no faster.

The enzyme is invertase, which splits table sugar (sucrose) into glucose and
fructose; Leonor Michaelis and Maud Menten measured it in Berlin in 1913. Their
paper was read as K. A. Johnson and R. S. Goody present it ("The Original
Michaelis Constant", *Biochemistry* 50 (2011) 8264, doi:10.1021/bi201284u,
PMC3381512), with its last table of measurements and its constants; the rest is
English Wikipedia's "Michaelis–Menten kinetics" and "Competitive inhibition".

**One helper** is one place on the enzyme that holds one piece of sugar. It is
empty, holds sugar, or is blocked by fructose, which fits the place and is not
split. Sugar comes to an empty place ``k₁·S`` times a second; from there it is let
go again unsplit (``k₋₁``) or split (``k_cat``), after which the place is empty.

**The law** (:func:`figures`). Holding steady, a place is busy the share
``S/(S + K_m·(1 + F/K_F))`` of its time, with ``K_m = (k₋₁ + k_cat)/k₁`` (Briggs and
Haldane) and ``K_F`` the constant of the fructose; it splits ``k_cat`` times that a
second. Per piece split it holds sugar ``1/k_cat`` and does not hold any
``K_m·(1 + F/K_F)/(k_cat·S)``, for whatever ``k₋₁``: more sugar shortens only
the second (derived; the law turned over, which is Lineweaver and Burk's).

**The numbers.** ``K_m`` 16.7 mM for the sugar, ``K_F`` 58.8 mM for fructose,
``K_G`` 91 mM for glucose are Michaelis and Menten's. Nobody could count the
enzyme in 1913, so the paper has no ``k_cat``; the clock here runs in units of
it: a second in the picture is the mean time a piece takes, ``1/k_cat``. ``k₋₁`` is
taken as large as ``k_cat``, so every other piece is let go unsplit; the
fructose stays a second on average. Both are assumed, and neither moves the law.

**The helpers one by one** (:func:`begin`, :func:`advance`). Each place changes by
chance at the rates above: the next change of any of them comes after an
exponential time, and its kind is drawn by the rates' shares (Gillespie's direct
method); Mulberry32 from a seed. They start as the law has them on average, so
the count is not off at the start.

**The jar of 1913** (:func:`jar_minutes`). Left to itself the
sugar runs down and its two halves pile up, both in the way: ``dP/dt =
C·S/(S + K_m·(1 + P/K_F + P/K_G))`` with ``S = S₀ − P``. Michaelis and Menten solved
it for ``C/K_m`` and found the same 0.0454 a minute all through their five jars.

**The equations behind the law** (:func:`full_equations`). The law takes the
number of busy places as steady. The mass-action equations without that
assumption are stepped here by Runge–Kutta, to say how good it is: very good
while sugar far outnumbers the enzyme, wrong where they are as many.

**What it leaves out.** Warmth and acidity, which change both numbers of an
enzyme; the water that takes part; glucose in the helpers' picture (only in the
jar's); products going back to sugar; enzymes with several places that sense each
other (:mod:`oxygen_binding` has such a one); the crowd inside a cell.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from dataclasses import dataclass, replace
from types import MappingProxyType

#: Michaelis and Menten's constants, mM: the sugar's, the fructose's, the glucose's.
KM_MM = 16.7
KF_MM = 58.8
KG_MM = 91.0
#: The one constant they found in all their jars, C/K_m, a minute.
CONST_PER_MIN = 0.0454
#: Their last table: per jar's sugar at the start (mM) the minutes and the share split.
JARS: Mapping[str, tuple[float, tuple[tuple[float, float], ...]]] = MappingProxyType(
    {
        "a": (20.8, ((17, 0.331), (27, 0.452), (38, 0.611), (62, 0.736), (95, 0.860), (1372, 0.990))),
        "b": (
            41.6,
            (
                (10.25, 0.1147),
                (30.75, 0.3722),
                (61.75, 0.615),
                (90.75, 0.747),
                (112.7, 0.850),
                (132.7, 0.925),
                (154.7, 0.940),
            ),
        ),
        "c": (83.0, ((49.5, 0.352), (90.0, 0.575), (125.0, 0.690), (151.0, 0.766), (208.0, 0.900))),
        "d": (166.7, ((8, 0.0350), (16, 0.0636), (28, 0.1080), (52, 0.1980), (82, 0.3000), (103, 0.3780))),
        "e": (
            333.0,
            ((7, 0.0164), (14, 0.0316), (26, 0.0528), (49, 0.0923), (75, 0.1404), (117, 0.2137), (1052, 0.9834)),
        ),
    }
)

#: The picture's rates, a second: splitting, letting go unsplit, the fructose leaving.
SPLIT_PER_S = 1.0
LET_GO_PER_S = 1.0
RIVAL_OFF_PER_S = 1.0

LEAST_SUGAR, MOST_SUGAR = 0.1, 1024.0
MOST_FRUCTOSE = 1000.0
MOST_HELPERS = 48
#: How far the picture's clock runs, seconds.
MOST_S = 20_000.0
#: The seed of the page's chance: the year of the paper.
EXHIBIT_SEED = 1913

#: What a place holds.
EMPTY, BUSY, BLOCKED = 0, 1, 2

#: The step the full equations are taken in, seconds of the picture's clock.
_FULL_STEP_S = 0.002

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Bench:
    #: S: the sugar, kept at this, mM.
    sugar_mm: float = 2.0
    #: The enzyme's places in the picture.
    helpers: int = 12
    #: F: the fructose, mM.
    fructose_mm: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.sugar_mm) and LEAST_SUGAR <= self.sugar_mm <= MOST_SUGAR):
            raise ValueError(f"the sugar is {LEAST_SUGAR:g} to {MOST_SUGAR:g} mM")
        if not (math.isfinite(self.fructose_mm) and 0 <= self.fructose_mm <= MOST_FRUCTOSE):
            raise ValueError(f"the fructose is naught to {MOST_FRUCTOSE:g} mM")
        if isinstance(self.helpers, bool) or not isinstance(self.helpers, int) or not 1 <= self.helpers <= MOST_HELPERS:
            raise ValueError(f"the helpers are 1 to {MOST_HELPERS}, whole")


@dataclass(frozen=True)
class EnzymeFigures:
    #: The sugar at which a helper is busy half its time: K_m, more with fructose.
    half_mm: float
    #: The shares of its time a helper holds sugar, is blocked, is empty.
    busy: float
    blocked: float
    empty: float
    #: Pieces split a second by all the helpers; one splits ``busy`` of one.
    all_per_s: float
    #: How many times as fast with twice the sugar.
    doubled: float
    #: Per piece split: the seconds with sugar in hand and without.
    work_s: float
    wait_s: float


def figures(b: Bench) -> EnzymeFigures:
    """The law's numbers for the bench ``b``, holding steady."""
    rival = b.fructose_mm / KF_MM
    half = KM_MM * (1 + rival)
    whole = b.sugar_mm + half
    busy = b.sugar_mm / whole
    return EnzymeFigures(
        half_mm=half,
        busy=busy,
        blocked=KM_MM * rival / whole,
        empty=KM_MM / whole,
        all_per_s=SPLIT_PER_S * busy * b.helpers,
        doubled=2 * whole / (2 * b.sugar_mm + half),
        work_s=1 / SPLIT_PER_S,
        wait_s=half / (SPLIT_PER_S * b.sugar_mm),
    )


# ── the helpers one by one ───────────────────────────────────────────────────


@dataclass(frozen=True)
class Shift:
    """The helpers at a moment of the picture's clock."""

    seed: int
    #: The draws used so far.
    draws: int
    clock_s: float
    #: When the next change of any helper comes.
    next_s: float
    #: What each holds: EMPTY, BUSY or BLOCKED.
    holds: tuple[int, ...]
    #: When each last split a piece; None before its first.
    split_at: tuple[float | None, ...]
    #: The pieces split, all helpers.
    split: int


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def _rates(b: Bench) -> tuple[float, float, float]:
    """How often something happens to an empty, a busy and a blocked place, a
    second: ``k₁·S + k₂·F``, ``k₋₁ + k_cat`` and the fructose's leaving."""
    busy = LET_GO_PER_S + SPLIT_PER_S
    sugar = busy / KM_MM * b.sugar_mm
    return sugar + RIVAL_OFF_PER_S / KF_MM * b.fructose_mm, busy, RIVAL_OFF_PER_S


def _pause(rates: tuple[float, float, float], holds: tuple[int, ...] | list[int], u: float) -> float:
    """The time to the next change of any of them, ``−ln(1 − u)/R``."""
    total = 0.0
    for held in holds:
        total += rates[held]
    return -math.log(1 - u) / total


def begin(b: Bench, seed: int) -> Shift:
    """The helpers at the clock's naught, each holding what the law gives it on average."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    f = figures(b)
    draws = [_draw(seed, k) for k in range(b.helpers)]
    holds = tuple(BUSY if u < f.busy else BLOCKED if u < f.busy + f.blocked else EMPTY for u in draws)
    first = _pause(_rates(b), holds, _draw(seed, b.helpers))
    return Shift(seed, b.helpers + 1, 0.0, first, holds, (None,) * b.helpers, 0)


def advance(b: Bench, shift: Shift, until_s: float) -> Shift:
    """The helpers at ``until_s`` on the clock, change by change. The same place
    is reached in one step or in many: the next change is drawn once and kept."""
    if len(shift.holds) != b.helpers:
        raise ValueError("a shift goes on with the helpers it began with")
    if not (math.isfinite(until_s) and shift.clock_s <= until_s <= MOST_S):
        raise ValueError(f"the clock runs on, to {MOST_S:g} s at most")
    rates = _rates(b)
    sugar = (LET_GO_PER_S + SPLIT_PER_S) / KM_MM * b.sugar_mm
    holds, split_at = list(shift.holds), list(shift.split_at)
    draws, now, split = shift.draws, shift.next_s, shift.split
    while now <= until_s:
        total = 0.0
        for held in holds:
            total += rates[held]
        left = _draw(shift.seed, draws) * total
        who = 0
        # The last place takes what rounding leaves over.
        while who < b.helpers - 1 and left >= rates[holds[who]]:
            left -= rates[holds[who]]
            who += 1
        if holds[who] == EMPTY:
            holds[who] = BUSY if left < sugar else BLOCKED
        elif holds[who] == BUSY and left < SPLIT_PER_S:
            holds[who], split_at[who] = EMPTY, now
            split += 1
        else:
            # Let go unsplit, or the fructose gone.
            holds[who] = EMPTY
        now += _pause(rates, holds, _draw(shift.seed, draws + 1))
        draws += 2
    return replace(
        shift,
        draws=draws,
        clock_s=until_s,
        next_s=now,
        holds=tuple(holds),
        split_at=tuple(split_at),
        split=split,
    )


# ── the jar of 1913 ──────────────────────────────────────────────────────────


def jar_minutes(start_mm: float, share: float) -> float:
    """The minutes until ``share`` of a jar's sugar is split: Michaelis and Menten's
    integral, ``C/K_m·t = S₀·(1/S₀ + 1/K_F + 1/K_G)·ln(S₀/(S₀ − P)) + P·(1/K_m − 1/K_F
    − 1/K_G)``, at the one constant they found."""
    if not (math.isfinite(start_mm) and 0 < start_mm <= MOST_SUGAR):
        raise ValueError(f"a jar starts with up to {MOST_SUGAR:g} mM of sugar")
    if not (math.isfinite(share) and 0 <= share < 1):
        raise ValueError("the share split is naught to under one")
    halves = 1 / KF_MM + 1 / KG_MM
    grown = -(1 + start_mm * halves) * math.log(1 - share) + start_mm * share * (1 / KM_MM - halves)
    return grown / CONST_PER_MIN


# ── the equations behind the law ─────────────────────────────────────────────


def full_equations(sugar_mm: float, enzyme_mm: float) -> float:
    """The largest share of the enzyme that is ever busy, by the mass-action
    equations with nothing taken as steady: ``Ṡ = −k₁·E·S + k₋₁·X`` and ``Ẋ = k₁·E·S
    − (k₋₁ + k_cat)·X`` with ``E = E₀ − X``, from sugar and empty enzyme on, by
    classical Runge–Kutta until ``X`` falls. The page does not run it (no port)."""
    if not (math.isfinite(sugar_mm) and LEAST_SUGAR <= sugar_mm <= MOST_SUGAR):
        raise ValueError(f"the sugar is {LEAST_SUGAR:g} to {MOST_SUGAR:g} mM")
    if not (math.isfinite(enzyme_mm) and 0 < enzyme_mm <= 100):
        raise ValueError("the enzyme is up to 100 mM")
    catch = (LET_GO_PER_S + SPLIT_PER_S) / KM_MM

    def slope(s: float, x: float) -> tuple[float, float]:
        caught = catch * (enzyme_mm - x) * s
        return LET_GO_PER_S * x - caught, caught - (LET_GO_PER_S + SPLIT_PER_S) * x

    s, x, most, h = sugar_mm, 0.0, -1.0, _FULL_STEP_S
    while x > most:
        most = x
        s1, x1 = slope(s, x)
        s2, x2 = slope(s + h / 2 * s1, x + h / 2 * x1)
        s3, x3 = slope(s + h / 2 * s2, x + h / 2 * x2)
        s4, x4 = slope(s + h * s3, x + h * x3)
        s += h / 6 * (s1 + 2 * s2 + 2 * s3 + s4)
        x += h / 6 * (x1 + 2 * x2 + 2 * x3 + x4)
    return most / enzyme_mm
