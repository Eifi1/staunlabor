"""An atom afloat: the ion trap of Wolfgang Paul, the page ``iontrap``.

One charged atom between four rods. A voltage on the rods makes a saddle of
electrical energy, uphill towards one pair and downhill towards the other. Held
still, the saddle loses the ion down its slope (Earnshaw's theorem: a charge has
no resting place in a still electric field in empty space). With an alternating
voltage uphill and downhill change places again and again, and at the right
voltage and frequency the ion stays.

**The field** (Wikipedia, "Ion trap", §Paul trap; Wineland and others 1998, eq. 1):
``φ = V₀/(2·r₀²)·cos(Ωt)·(x² − y²)`` between rods whose surfaces are ``r₀`` from
the axis, for one positive elementary charge of mass ``m``. The two directions do
not mix: ``x'' = −(e·V₀/(m·r₀²))·cos(Ωt)·x``, ``y''`` the same with the other sign.
Counted in flips of the field, ``τ = f·t``, that is ``x'' = −(2π)²·(q/2)·cos(2πτ)·x``
with ``q = 2·e·V₀/(m·r₀²·Ω²)``: Mathieu's equation with ``a = 0``, one number deciding.

**Held or lost** (:func:`trace`). One flip takes ``(x, x')`` to a matrix times itself;
its determinant is 1, so what stays small is what has ``|trace| < 2`` (Floquet). At
``a = 0`` that holds from naught up to ``q = 0.90805`` (:data:`EDGE_Q`, found by halving in
:func:`edge_q`); Paul's lecture reads "0.92" off its figure. The slow swing's rate is
``β·f/2`` with ``cos(π·β) = trace/2``; for small ``q`` it is ``q·f/(2√2)``
(:func:`simple_mhz`), as in an ordinary bowl. That bowl is ``q·V₀/8`` deep at the rods
(half of ``m·ω²·r₀²`` with that rate, derived), Paul's formula for his round trap.

**The path** (:func:`track`): classical Runge-Kutta, 100 steps a flip, from rest,
``START_X`` and ``START_Y`` of the way to the rods, over ``FLIPS`` flips or until it
meets a rod. With the field still, the voltage stands at its peak.

**The exhibit's trap** is Innsbruck's (Schmidt-Kaler and others, Appl. Phys. B 77, 789
(2003), arXiv quant-ph/0312162): calcium-40, ``r₀`` about 0.8 mm, 23.5 MHz, "a few kVpp",
observed 5.0 MHz across and 1.2 MHz along. The 1600 V are ours, chosen so that the
swing comes out near theirs.

**Two ions** (:func:`pair_um`) along the axis, held at 1.2 MHz there: their push apart
against the trap's pull, ``d = (e²/(2π·ε₀·m·ω²))^(1/3)``, twice James' ``(1/2)^(2/3)·ℓ``
(Appl. Phys. B 66, 181 (1998), arXiv quant-ph/9702053, eq. 2.4 and 2.6).

**Left out.** The end tips' own field, which also pushes the ion outwards a little
(``a`` of about −0.005 here); the real rods' shape (blades, not hyperbolas: a factor of
order one on the voltage); gravity, which is nothing beside these forces; stray fields
that push the ion off the middle; the laser that cools it and makes it glow; and quantum
mechanics, which an ion cooled nearly to rest follows.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.numerics import rk4

ELEMENTARY_C = 1.602176634e-19
ATOMIC_MASS_KG = 1.66053906892e-27
EPSILON_0 = 8.8541878188e-12

#: Atomic masses in units of ``u`` (Wikipedia's isotope tables): magnesium-24, calcium-40,
#: barium-138. The missing electron, a two-thousandth of a unit, is not taken off.
IONS = {"magnesium": 23.985041689, "calcium": 39.962590850, "barium": 137.90524706}
FIELDS = ("flip", "still")

#: From the axis to the rods, m, and the rate along the axis, MHz: Innsbruck's trap.
ROD_M = 0.8e-3
ALONG_MHZ = 1.2
#: The rate across which Innsbruck observed, MHz.
INNSBRUCK_MHZ = 5.0

LEAST_VOLTS = 100.0
MOST_VOLTS = 3000.0
#: Not below 12 MHz: the lightest ion then stays under ``q = 7.5``, where Mathieu's equation has
#: another, narrow stretch that holds, and "past the edge it is lost" stays true on the page.
LEAST_MHZ = 12.0
MOST_MHZ = 40.0

#: The largest ``q`` that holds: :func:`edge_q`, written out so that no page has to search for it.
EDGE_Q = 0.908046334
#: Where the ion is let go, at rest, as shares of the way to the rods. Far wider than a
#: cooled ion ever swings, so that the path can be seen.
START_X = 0.25
START_Y = 0.12
#: The flips of the field that a path covers, and the steps in one.
FLIPS = 24
STEPS_PER_FLIP = 100
#: The steps of a path in a still field.
STILL_STEPS = 400
HALVINGS = 50


@dataclass(frozen=True)
class Trap:
    ion: str = "calcium"
    #: V₀: the peak of the voltage between the two pairs of rods, V.
    volts: float = 1600.0
    #: f: how often the field goes there and back, a second, in millions.
    mhz: float = 23.5
    field: str = "flip"

    def __post_init__(self) -> None:
        if self.ion not in IONS:
            raise ValueError("the ion is magnesium, calcium or barium")
        if self.field not in FIELDS:
            raise ValueError("the field flips or stands still")
        if not LEAST_VOLTS <= self.volts <= MOST_VOLTS:
            raise ValueError(f"the voltage is {LEAST_VOLTS:g} to {MOST_VOLTS:g} V")
        if not LEAST_MHZ <= self.mhz <= MOST_MHZ:
            raise ValueError(f"the field flips at {LEAST_MHZ:g} to {MOST_MHZ:g} MHz")


def mass_kg(ion: str) -> float:
    return IONS[ion] * ATOMIC_MASS_KG


def volts_per_q(ion: str, mhz: float) -> float:
    """``m·r₀²·Ω²/(2e)``: the voltage at which ``q`` would be 1."""
    return mass_kg(ion) * ROD_M**2 * (2 * math.pi * mhz * 1e6) ** 2 / (2 * ELEMENTARY_C)


def q_of(trap: Trap) -> float:
    """``q = 2·e·V₀/(m·r₀²·Ω²)``, the one number that decides."""
    return trap.volts / volts_per_q(trap.ion, trap.mhz)


def _across(q: float, still: bool) -> Callable[[float, list[float]], list[float]]:
    """``(x, x', y, y')'`` in flips of the field: ``y`` always feels the opposite of ``x``."""
    k = (2 * math.pi) ** 2 * q / 2

    def rhs(t: float, s: list[float]) -> list[float]:
        push = k if still else k * math.cos(2 * math.pi * t)
        return [s[1], -push * s[0], s[3], push * s[2]]

    return rhs


def trace(q: float) -> float:
    """The trace of the matrix one flip of the field multiplies ``(x, x')`` by: from the
    two starts ``(1, 0)`` and ``(0, 1)``, stepped through one flip."""
    k = (2 * math.pi) ** 2 * q / 2

    def rhs(t: float, s: list[float]) -> list[float]:
        push = k * math.cos(2 * math.pi * t)
        return [s[1], -push * s[0], s[3], -push * s[2]]

    h = 1 / (4 * STEPS_PER_FLIP)
    s = [1.0, 0.0, 0.0, 1.0]
    for i in range(4 * STEPS_PER_FLIP):
        s = rk4(rhs, i * h, s, h)
    return s[0] + s[3]


def edge_q() -> float:
    """The largest ``q`` with ``|trace| < 2``, by halving between 0.5 and 1."""
    low, high = 0.5, 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if abs(trace(middle)) < 2:
            low = middle
        else:
            high = middle
    return low


def swing_mhz(q: float, mhz: float) -> float | None:
    """The slow swing's rate, ``β·f/2`` with ``cos(π·β) = trace/2``; ``None`` where nothing holds."""
    if q >= EDGE_Q:
        return None
    return math.acos(max(-1.0, min(1.0, trace(q) / 2))) / math.pi * mhz / 2


def simple_mhz(q: float, mhz: float) -> float:
    """``q·f/(2√2)``: the rate in the bowl the flipping field amounts to while ``q`` is small."""
    return q * mhz / (2 * math.sqrt(2))


def depth_ev(q: float, volts: float) -> float:
    """``q·V₀/8``: how high that bowl reaches at the rods, eV for one elementary charge."""
    return q * volts / 8


def pair_um(ion: str) -> float:
    """``(e²/(2π·ε₀·m·ω²))^(1/3)``: how far apart two cold ions rest along the axis, µm."""
    omega = 2 * math.pi * ALONG_MHZ * 1e6
    return (ELEMENTARY_C**2 / (2 * math.pi * EPSILON_0 * mass_kg(ion) * omega**2)) ** (1 / 3) * 1e6


@dataclass(frozen=True)
class Track:
    #: The time between two points, in flips of the field.
    step: float
    #: x and y, shares of the way to the rods, from the start on; the last is at the rod if it hit one.
    x: list[float]
    y: list[float]
    #: When the ion met a rod, in flips; ``None`` if it did not in the time watched.
    hit: float | None


def track(trap: Trap) -> Track:
    """The ion's path from rest until it meets a rod, at most ``FLIPS`` flips long; in a still
    field, where it always does, up to a quarter past that moment's closed form."""
    q = q_of(trap)
    still = trap.field == "still"
    rhs = _across(q, still)
    if still:
        steps = STILL_STEPS
        h = 1.25 * math.acosh(1 / START_Y) / (2 * math.pi * math.sqrt(q / 2)) / steps
    else:
        steps, h = FLIPS * STEPS_PER_FLIP, 1 / STEPS_PER_FLIP
    s = [START_X, 0.0, START_Y, 0.0]
    xs, ys = [s[0]], [s[2]]
    for i in range(steps):
        after = rk4(rhs, i * h, s, h)
        far = max(abs(after[0]), abs(after[2]))
        if far >= 1:
            before = abs(s[0]) if abs(after[0]) >= abs(after[2]) else abs(s[2])
            part = (1 - before) / (far - before)
            xs.append(s[0] + part * (after[0] - s[0]))
            ys.append(s[2] + part * (after[2] - s[2]))
            return Track(step=h, x=xs, y=ys, hit=(i + part) * h)
        s = after
        xs.append(s[0])
        ys.append(s[2])
    return Track(step=h, x=xs, y=ys, hit=None)


@dataclass(frozen=True)
class TrapFigures:
    q: float
    #: Whether every small start stays small.
    holds: bool
    #: The voltage past which this ion is lost at this frequency, V.
    edge_volts: float
    #: The slow swing, MHz, and what the simple bowl gives; ``None`` where nothing holds.
    swing_mhz: float | None
    simple_mhz: float | None
    #: How deep the bowl is, eV; ``None`` where nothing holds.
    depth_ev: float | None
    #: When the ion let go at the page's start meets a rod, ns; ``None`` if it does not.
    hit_ns: float | None
    #: How far apart two such ions rest, µm.
    pair_um: float


def figures(trap: Trap) -> TrapFigures:
    """The page's numbers for ``trap``."""
    q = q_of(trap)
    swing = swing_mhz(q, trap.mhz) if trap.field == "flip" else None
    holds = swing is not None
    hit = track(trap).hit
    return TrapFigures(
        q=q,
        holds=holds,
        edge_volts=EDGE_Q * volts_per_q(trap.ion, trap.mhz),
        swing_mhz=swing,
        simple_mhz=simple_mhz(q, trap.mhz) if holds else None,
        depth_ev=depth_ev(q, trap.volts) if holds else None,
        hit_ns=None if hit is None else hit / trap.mhz * 1000,
        pair_um=pair_um(trap.ion),
    )
