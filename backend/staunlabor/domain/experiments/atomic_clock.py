"""The clock whose pendulums are all alike: a caesium fountain, asked twice.

The exhibit (the page ``atomclock``). What the clock counts is the swings of a microwave made by
a generator; after 9,192,631,770 of them a second is over (:data:`CAESIUM_HZ`, the SI's
definition). The atoms only say whether the generator has the right pitch. A cloud of cold
caesium atoms, all in one state, is tossed up through a small box with the microwave in it and
falls back through the same box. The more exactly the microwave swings as the atoms do, the more
of them are in the other state afterwards; the clock turns the generator until it fits.

**The toss** (:func:`waiting_s`). Up and down again from the box takes ``T = 2·√(2h/g)``. PTB's
fountain CSF2 throws its atoms 36.5 cm above the box: 0.545 s (Weyers et al., Metrologia 55, 789,
2018, arXiv:1809.03362: "TR = 545 ms, yielding an 0.92 Hz FWHM central Ramsey fringe").

**One flash** (:func:`one_flash`), Rabi's formula: a flash of the length ``τ`` and just strong
enough to turn every atom at the right pitch turns
``(b/Ω)²·sin²(Ωτ/2)`` of them, ``Ω² = b² + Δ²``, ``b = π/τ``, ``Δ = 2πδ``, when the microwave is
``δ`` off.

**Two flashes** (:func:`two_flashes`), Ramsey's: each turns an atom half-way, and between them
atom and microwave swing on by themselves. Hard, short flashes give ``cos²(πδT)``, a comb of
fringes ``1/T`` apart and each ``1/(2T)`` wide; with flashes of the length ``τ`` it is
``4(b/Ω)²·sin²(Ωτ/2)·[cos(Ωτ/2)·cos(πδF) − (Δ/Ω)·sin(Ωτ/2)·sin(πδF)]²``, ``b = π/(2τ)``, ``F`` the
time without a flash. ``T`` is counted from the middle of one flash to the middle of the other,
``F = T − τ``. The tests step the two-state equations through it.

**Chance** (:func:`ask`, :func:`toss_error`). Each atom answers one way or the other; of ``N``
atoms that each change with the chance ``p`` the count scatters by ``√(N·p·(1−p))``, drawn from a
seed (Mulberry32; above :data:`COUNTED` atoms by the bell curve). On the flank of the middle
fringe, where the clock asks, a toss reads the pitch to ``1/(2·√N·slope)``, for hard flashes
``1/(2πT·√N)``: Wynands and Weyers' ``1/(π·Q·√N)`` (Metrologia 42, S64, 2005, eq. 1, the first
term). It falls with the root of the number of tosses.

**The clock** (:func:`regulate`) asks half a width too low and half a width too high in turn and
turns the generator by the difference over twice the slope, as fountains do ("the atoms are probed
alternately on the left and right sides of the central Ramsey fringe"). Started more than a width
off, it settles on a neighbouring fringe, some ``1/T`` away, and does not notice.

**Height** (:func:`redshift`): ``g·h/c²``, a clock's gain by standing ``h`` higher.

Assumed: each flash lasts 10 ms (:data:`FLASH_S`), the field constant during it; every toss takes
1.6 s (:data:`CYCLE_S`, the Paris fountain FO2's cycle), however high; one height for all atoms.
Left out: the generator's own flutter, the cloud's spreading, noise of the counting, and all that
shifts the caesium's pitch itself (magnetic field, heat radiation, height, collisions), which real
clocks measure and take off. PTB and Paris are only the sources of numbers; no clock is copied.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The caesium atom's pitch by the SI's definition of the second, Hz.
CAESIUM_HZ = 9_192_631_770
GRAVITY = 9.80665
LIGHT_M_S = 299_792_458.0
#: How long the microwave acts on an atom each time it passes the box, s (assumed).
FLASH_S = 0.010
#: From one toss to the next, s (the Paris fountain FO2).
CYCLE_S = 1.6
#: The box and the counting beam above where the cloud is made, m (PTB's CSF2).
BOX_M = 0.635
COUNT_M = 0.30
DAY_S = 86_400.0
#: Up to so many atoms each is drawn by itself; above, their number by the bell curve.
COUNTED = 1000
#: So many of the clock's first pairs of tosses are for finding the pitch and count in no mean.
SETTLING = 10
LEAST_HEIGHT_CM = 5.0
MOST_HEIGHT_CM = 100.0
MOST_ATOMS = 10_000_000
MOST_OFFSET_HZ = 5.0
MOST_PAIRS = 5000
EXHIBIT_SEED = 133


@dataclass(frozen=True)
class Setup:
    """The clock: one flash or two, the toss, the cloud, and how far off the microwave is."""

    flashes: int = 2
    #: How far above the box the atoms turn round, cm.
    height_cm: float = 36.5
    atoms: int = 10_000
    #: The microwave's pitch less the caesium's, Hz.
    offset_hz: float = 0.3

    def __post_init__(self) -> None:
        if isinstance(self.flashes, bool) or self.flashes not in (1, 2):
            raise ValueError("the atoms get one flash or two")
        if not LEAST_HEIGHT_CM <= self.height_cm <= MOST_HEIGHT_CM:
            raise ValueError(f"the atoms rise {LEAST_HEIGHT_CM:g} to {MOST_HEIGHT_CM:g} cm above the box")
        if isinstance(self.atoms, bool) or not isinstance(self.atoms, int) or not 1 <= self.atoms <= MOST_ATOMS:
            raise ValueError(f"a cloud has 1 to {MOST_ATOMS} atoms")
        if not -MOST_OFFSET_HZ <= self.offset_hz <= MOST_OFFSET_HZ:
            raise ValueError(f"the microwave is up to {MOST_OFFSET_HZ:g} Hz off")


def waiting_s(height_cm: float) -> float:
    """``2·√(2h/g)``: up from the box and back into it."""
    return 2 * math.sqrt(2 * height_cm / 100 / GRAVITY)


def cloud_m(height_cm: float, t: float) -> float:
    """How high the cloud is ``t`` seconds after the toss, above where it was made; never below."""
    v = math.sqrt(2 * GRAVITY * (BOX_M + height_cm / 100))
    return max(0.0, v * t - GRAVITY * t * t / 2)


def passes_s(height_cm: float) -> tuple[float, float, float]:
    """When the cloud passes the box going up, the box again coming down, and the counting beam."""
    top = BOX_M + height_cm / 100
    apex = math.sqrt(2 * top / GRAVITY)
    half = waiting_s(height_cm) / 2
    return apex - half, apex + half, apex + math.sqrt(2 * (top - COUNT_M) / GRAVITY)


def one_flash(offset_hz: float) -> float:
    """The share of the atoms a single flash turns, the microwave ``offset_hz`` off."""
    b = math.pi / FLASH_S
    omega = math.hypot(b, 2 * math.pi * offset_hz)
    return (b / omega * math.sin(omega * FLASH_S / 2)) ** 2


def two_flashes(offset_hz: float, waiting: float) -> float:
    """The share two half flashes turn, their middles ``waiting`` seconds apart."""
    delta = 2 * math.pi * offset_hz
    b = math.pi / 2 / FLASH_S
    omega = math.hypot(b, delta)
    turn, wait = omega * FLASH_S / 2, delta * (waiting - FLASH_S) / 2
    inner = math.cos(turn) * math.cos(wait) - delta / omega * math.sin(turn) * math.sin(wait)
    return (2 * b / omega * math.sin(turn) * inner) ** 2


def share(s: Setup, offset_hz: float) -> float:
    """The share of the atoms that change, this clock's microwave ``offset_hz`` off."""
    return one_flash(offset_hz) if s.flashes == 1 else two_flashes(offset_hz, waiting_s(s.height_cm))


def width_hz(s: Setup) -> float:
    """The middle fringe's width at half its height, halved down to it between naught and the
    first pitch at which no atom changes."""
    low, high = 0.0, (1 / FLASH_S if s.flashes == 1 else 1 / (2 * waiting_s(s.height_cm)))
    for _ in range(50):
        middle = (low + high) / 2
        if share(s, middle) > 0.5:
            low = middle
        else:
            high = middle
    return low + high


def slope_per_hz(s: Setup) -> float:
    """By how much the share falls for each hertz, at half the middle fringe's height."""
    at = width_hz(s) / 2
    step = at * 1e-4
    return (share(s, at - step) - share(s, at + step)) / (2 * step)


def toss_error(s: Setup) -> float:
    """What chance alone leaves open after one toss, as a share of the caesium's pitch."""
    return 1 / (2 * math.sqrt(s.atoms) * slope_per_hz(s)) / CAESIUM_HZ


def error_after(s: Setup, seconds: float) -> float:
    """The same after ``seconds`` of tosses: it falls with the root of their number."""
    return toss_error(s) * math.sqrt(CYCLE_S / seconds)


def redshift(height_m: float) -> float:
    """``g·h/c²``: by what share of itself a clock ``height_m`` higher runs faster."""
    return GRAVITY * height_m / LIGHT_M_S**2


def _draws(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: a function that gives the next draw in [0, 1)."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
        return (t ^ (t >> 14)) / 4294967296

    return draw


def _changed(p: float, atoms: int, draw: Callable[[], float]) -> int:
    """How many of ``atoms`` change, each with the chance ``p``."""
    if atoms <= COUNTED:
        return sum(draw() < p for _ in range(atoms))
    # Box and Muller's bell curve from two draws; 1 − u is never naught.
    bell = math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())
    count = math.floor(atoms * p + math.sqrt(atoms * p * max(0.0, 1 - p)) * bell + 0.5)
    return min(atoms, max(0, count))


def ask(s: Setup, offset_hz: float, seed: int) -> float:
    """One toss with the microwave ``offset_hz`` off: the share of the atoms counted as changed."""
    return _changed(share(s, offset_hz), s.atoms, _draws(seed)) / s.atoms


def regulate(s: Setup, pairs: int, seed: int) -> tuple[float, ...]:
    """The clock left to itself: how far off its microwave is, Hz, at the start and after each
    pair of tosses, one asked half a width low and one half a width high."""
    if isinstance(pairs, bool) or not isinstance(pairs, int) or not 1 <= pairs <= MOST_PAIRS:
        raise ValueError(f"the clock turns itself 1 to {MOST_PAIRS} times")
    draw = _draws(seed)
    half, slope = width_hz(s) / 2, slope_per_hz(s)
    at = s.offset_hz
    out = [at]
    for _ in range(pairs):
        low = _changed(share(s, at - half), s.atoms, draw)
        high = _changed(share(s, at + half), s.atoms, draw)
        at -= (low - high) / s.atoms / (2 * slope)
        out.append(at)
    return tuple(out)


@dataclass(frozen=True)
class ClockFigures:
    """What the page shows beside the drawing."""

    waiting_s: float
    width_hz: float
    #: The next fringe's distance, twice the width, as between a cosine's; none with one flash.
    neighbour_hz: float | None
    share: float
    #: What chance leaves open after one toss and after a day, as shares of the caesium's pitch.
    toss_error: float
    day_error: float
    #: When the counting beam sees the cloud, seconds after the toss.
    counted_s: float


def figures(s: Setup) -> ClockFigures:
    width = width_hz(s)
    return ClockFigures(
        waiting_s=waiting_s(s.height_cm),
        width_hz=width,
        neighbour_hz=2 * width if s.flashes == 2 else None,
        share=share(s, s.offset_hz),
        toss_error=toss_error(s),
        day_error=error_after(s, DAY_S),
        counted_s=passes_s(s.height_cm)[2],
    )
