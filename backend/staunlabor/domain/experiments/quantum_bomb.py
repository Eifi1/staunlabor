"""Testing without touching (the page ``bombtest``): single photons go through a chain of beam splitters, a
sensor that swallows every photon may stand in one of the two ways, and a click at the dark detector says that
it does, though the sensor has noticed nothing.

**The idea** is A. C. Elitzur and L. Vaidman, *Quantum mechanical interaction-free measurements*, Found. Phys.
23, 987 (1993), arXiv:hep-th/9305002, told there with a bomb: a Mach–Zehnder interferometer of two half-silvered
mirrors is set up so that one of its two detectors never clicks. Something opaque in one arm takes the
interference away, and now that detector clicks in a quarter of the tries.

**The chain** is P. G. Kwiat's (his page at the University of Illinois; the experiment is Kwiat and others,
arXiv:quant-ph/9909083, Phys. Rev. Lett. 83, 4725, 1999): ``N`` splitters that keep ``cos²(π/2N)`` of the light in
its row and let the rest cross into the other. With ``N = 2`` it is Elitzur and Vaidman's interferometer.

**One step** (:func:`course`). The photon's state is a pair of amplitudes, for the upper and the lower row. A splitter
turns the pair by ``α = 90°/N``. Between two splitters the sensor, if it is there, finds the photon in the lower
row with the chance ``sin² α`` and swallows it; otherwise the photon is wholly in the upper row again. Nothing in
the way: the turns add up to 90°, and every photon leaves below, at the bright detector.

**The loss**: in every passage between two splitters a share of the photons is lost in both rows alike, as in the
mirrors of a real apparatus. Kwiat and others found that this gives the number of rounds a best value.

**The efficiency** ``η`` is the share of dark clicks among dark clicks and swallowed photons (their figure of
merit). It is also the chance to find the sensor before it goes off, if one sends photons until one or the other happens.

**The photons** (:func:`fates`) are drawn from a seed (Mulberry32, as the other exhibits), one draw each.

**What it leaves out.** Rows of unequal length, splitters that do not fit, detectors that miss a photon or click without
one: a real dark detector is never quite dark. A sensor that lets some light through. What "without touching" means:
the model says what clicks how often, and its authors themselves tie the words to an interpretation. No route: the
page asks the port (``simulate/bombtest.ts``).
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: What stands in the lower row: the sensor, or nothing.
WAYS = ("sensor", "empty")
SPLITTERS = (2, 50)
#: The photons lost in a passage from one splitter to the next, in percent.
LOSS_PCT = (0.0, 10.0)
#: How many photons one draw holds.
PHOTONS = 2000

#: Below this a share is naught but for rounding.
ROUNDING = 1e-12


@dataclass(frozen=True)
class Setup:
    """What stands in the way, how many splitters the photon meets, and what is lost from one to the next."""

    way: str = "sensor"
    splitters: int = 2
    loss_pct: float = 0.0

    def __post_init__(self) -> None:
        if self.way not in WAYS:
            raise ValueError(f"in the way is one of {', '.join(WAYS)}")
        if self.splitters != int(self.splitters) or not SPLITTERS[0] <= self.splitters <= SPLITTERS[1]:
            raise ValueError(f"the splitters are a whole number from {SPLITTERS[0]} to {SPLITTERS[1]}")
        if not (math.isfinite(self.loss_pct) and LOSS_PCT[0] <= self.loss_pct <= LOSS_PCT[1]):
            raise ValueError(f"the loss is {LOSS_PCT[0]:g} to {LOSS_PCT[1]:g} percent")


@dataclass(frozen=True)
class Passage:
    """Between splitter ``k`` and the next, as shares of all photons sent."""

    #: On the way in the upper and in the lower row, right behind the splitter.
    upper: float
    lower: float
    #: Swallowed by the sensor, and lost, before the next splitter.
    swallowed: float
    lost: float


@dataclass(frozen=True)
class Course:
    """The passages in their order, and what comes out behind the last splitter: above dark, below bright."""

    passages: tuple[Passage, ...]
    dark: float
    bright: float


@dataclass(frozen=True)
class Figures:
    """What the page says of a setup: how photons end, in shares."""

    dark: float
    bright: float
    swallowed: float
    lost: float
    #: The share a splitter lets cross.
    crossing: float
    #: Dark clicks among dark clicks and swallowed photons; None with nothing in the way.
    efficiency: float | None


@dataclass(frozen=True)
class Fate:
    """How one photon ends, and behind which splitter."""

    #: ``dark`` or ``bright``: at that detector; ``swallowed`` by the sensor; ``lost`` on the way.
    end: str
    splitter: int


def course(setup: Setup) -> Course:
    """The photon's way, splitter by splitter."""
    turn = math.pi / (2 * setup.splitters)
    kept = 1 - setup.loss_pct / 100
    above, below, under_way = 1.0, 0.0, 1.0
    passages = []
    for k in range(1, setup.splitters + 1):
        above, below = (
            above * math.cos(turn) - below * math.sin(turn),
            above * math.sin(turn) + below * math.cos(turn),
        )
        upper, lower = under_way * above**2, under_way * below**2
        if k == setup.splitters:
            break
        swallowed = 0.0
        if setup.way == "sensor":
            swallowed = lower
            under_way = upper
            above, below = 1.0, 0.0
        passages.append(Passage(upper, lower, swallowed, under_way * (1 - kept)))
        under_way *= kept
    return Course(tuple(passages), dark=upper, bright=lower)


def figures(setup: Setup) -> Figures:
    """How the photons end."""
    way = course(setup)
    swallowed = sum(p.swallowed for p in way.passages)
    return Figures(
        dark=way.dark,
        bright=way.bright,
        swallowed=swallowed,
        lost=sum(p.lost for p in way.passages),
        crossing=math.sin(math.pi / (2 * setup.splitters)) ** 2,
        efficiency=way.dark / (way.dark + swallowed) if setup.way == "sensor" else None,
    )


def _uniforms(state: int) -> Iterator[float]:
    """Mulberry32 from ``state``: draws in [0, 1), as the browser makes them."""
    while True:
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        yield (t ^ (t >> 14)) / 4294967296


def _fate(way: Course, draw: float) -> Fate:
    """The end the number ``draw`` falls on, the ends laid side by side in the order of the way."""
    for k, passage in enumerate(way.passages, start=1):
        draw -= passage.swallowed
        if draw < 0:
            return Fate("swallowed", k)
        draw -= passage.lost
        if draw < 0:
            return Fate("lost", k)
    # With nothing in the way the dark detector's share is naught but for rounding (1e-33), and no draw may fall on it.
    end = "dark" if draw < way.dark and way.dark > ROUNDING else "bright"
    return Fate(end, len(way.passages) + 1)


def fates(setup: Setup, seed: int) -> tuple[Fate, ...]:
    """How each of a draw's photons ends, in the order they are sent."""
    if seed != int(seed) or not 0 <= seed < 2**32:
        raise ValueError("the seed is a whole number of 32 bits")
    way = course(setup)
    draws = _uniforms(seed)
    return tuple(_fate(way, next(draws)) for _ in range(PHOTONS))
