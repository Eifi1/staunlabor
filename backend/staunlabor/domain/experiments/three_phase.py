"""Three wires instead of six (the page ``threephase``): three alternating currents a third of a cycle apart, the way
back they share, and what becomes of it when the three houses do not draw alike.

A transformer has three windings of 230 V each, a third of a cycle apart, and each feeds a house. Six wires serve them as
three separate circuits; four, when the three ways back are joined into one; three, when that one is left out as well.

**The currents** (:func:`phasors`). A house is a resistance that takes its power at 230 V, so its current is in step with its
voltage. A current is written as a complex number, its length the effective value, its angle the lag behind the first
winding: naught, a third, two thirds of a cycle. What flows in the shared way back is their sum (Kirchhoff), of size
``√(I₁² + I₂² + I₃² − I₁I₂ − I₁I₃ − I₂I₃)`` (Wikipedia, "Mathematics of three-phase electric power", §Unbalanced systems):
nothing for three alike, and never more than the largest of the three.

**Without a way back** the three houses hang on one common point that nothing holds. Its voltage against the transformer's
middle is Millman's ``(ΣU_k/R_k)/(Σ1/R_k)``; each house gets its winding's voltage less that. The currents then add up to
nothing whatever the houses draw, but the voltages do not stay at 230 V: "Phases with higher relative loading will experience
reduced voltage, and phases with lower relative loading will experience elevated voltage, up to the line-to-line voltage"
(Wikipedia, "Three-phase electric power", §Single-phase loads).

**The power** of one house beats twice a cycle between naught and twice its mean. With ``V_k`` the complex voltage at a house
and ``G_k = 1/R_k``, the three together give ``ΣG_k|V_k|²`` on average and swing by ``|ΣG_k·V_k²|`` about it, which is
nothing for three alike: the constant power of a balanced load.

**The heat in the wires** goes with the current's square; all wires are taken alike. It is given as a share of what the same
houses would cost on six wires.

**What it leaves out.** The wires' own voltage drop (their heat is compared, not taken off), motors and coils, whose currents
lag, and devices with a rectifier, whose third harmonics add up in the shared way back instead of cancelling; the earth
wire; everything a real supply has to protect it. A house's resistance is kept whatever its voltage, which no real device
does exactly, and nothing breaks.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from typing import Literal

Wires = Literal["six", "four", "three"]
WIRES: tuple[Wires, ...] = ("six", "four", "three")

#: The effective voltage of one winding, V (Europe's 230/400 V).
PHASE_V = 230.0
#: The most a house may draw, kW: 52 A on one phase.
MOST_KW = 12.0


@dataclass(frozen=True)
class Setup:
    """Six wires, four or three, and what each of the three houses draws at 230 V, kW."""

    wires: Wires = "six"
    a_kw: float = 4.0
    b_kw: float = 4.0
    c_kw: float = 4.0

    def __post_init__(self) -> None:
        if self.wires not in WIRES:
            raise ValueError(f"the wires one of {', '.join(WIRES)}")
        for kw in (self.a_kw, self.b_kw, self.c_kw):
            if not (math.isfinite(kw) and 0 <= kw <= MOST_KW):
                raise ValueError(f"a house draws 0 to {MOST_KW:g} kW")


@dataclass(frozen=True)
class Phasors:
    """The effective voltages at the three houses, V, and their currents, A: real and imaginary part."""

    volts: tuple[tuple[float, float], ...]
    currents: tuple[tuple[float, float], ...]


@dataclass(frozen=True)
class Moment:
    """The currents now, A, their sum, and the power of the three houses together, W."""

    currents: tuple[float, ...]
    total: float
    power_w: float


@dataclass(frozen=True)
class Figures:
    #: The effective voltage at each house and between two of the wires, V.
    volts: tuple[float, ...]
    between_v: float
    #: The effective current of each wire that leads there, A, and of the three added up: what a shared way back carries.
    currents: tuple[float, ...]
    sum_a: float
    #: The lowest and the highest voltage at a house that draws anything; None if none does.
    lowest_v: float | None
    highest_v: float | None
    #: The power of all houses, its mean and how far it swings above and below, W.
    mean_w: float
    swing_w: float
    #: The heat in the wires, as a share of what the same houses cost on six; None if no house draws anything.
    heat_share: float | None


def _windings() -> list[complex]:
    return [cmath.rect(PHASE_V, -2 * math.pi * k / 3) for k in range(3)]


def _conductances(setup: Setup) -> list[float]:
    return [1000 * kw / PHASE_V**2 for kw in (setup.a_kw, setup.b_kw, setup.c_kw)]


def _solved(setup: Setup) -> tuple[list[complex], list[complex]]:
    """The complex voltage at each house and its current."""
    windings, g = _windings(), _conductances(setup)
    total = sum(g)
    shift = 0j
    if setup.wires == "three" and total > 0:
        shift = sum((each * u for each, u in zip(g, windings, strict=True)), 0j) / total
    volts = [u - shift for u in windings]
    return volts, [each * v for each, v in zip(g, volts, strict=True)]


def phasors(setup: Setup) -> Phasors:
    """The voltages at the houses and the currents, as arrows; their lengths are effective values."""
    volts, currents = _solved(setup)
    return Phasors(tuple((v.real, v.imag) for v in volts), tuple((i.real, i.imag) for i in currents))


def moment(setup: Setup, cycles: float) -> Moment:
    """What flows ``cycles`` cycles after the first winding's peak."""
    if not math.isfinite(cycles):
        raise ValueError("the moment must be a number")
    volts, currents = _solved(setup)
    turn = cmath.rect(math.sqrt(2), 2 * math.pi * (cycles % 1))
    now = [(i * turn).real for i in currents]
    power = sum((v * turn).real * i for v, i in zip(volts, now, strict=True))
    return Moment(tuple(now), sum(now), power)


def figures(setup: Setup) -> Figures:
    volts, currents = _solved(setup)
    windings, g = _windings(), _conductances(setup)
    felt = [abs(v) for v, each in zip(volts, g, strict=True) if each > 0]
    # Six wires: every current goes there and back, at the full 230 V.
    six = 2 * sum((each * PHASE_V) ** 2 for each in g)
    there = sum(abs(i) ** 2 for i in currents)
    total = abs(sum(currents, 0j))
    back = {"six": there, "four": total**2, "three": 0.0}[setup.wires]
    return Figures(
        volts=tuple(abs(v) for v in volts),
        between_v=abs(windings[0] - windings[1]),
        currents=tuple(abs(i) for i in currents),
        sum_a=total,
        lowest_v=min(felt, default=None),
        highest_v=max(felt, default=None),
        mean_w=sum(each * abs(v) ** 2 for each, v in zip(g, volts, strict=True)),
        swing_w=abs(sum((each * v * v for each, v in zip(g, volts, strict=True)), 0j)),
        heat_share=(there + back) / six if six > 0 else None,
    )
