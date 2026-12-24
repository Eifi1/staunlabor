"""A click at the dark exit: single photons, two ways, and something standing in one of them.

The exhibit (the page ``twoways``) is the interferometer of Ludwig Zehnder (1891) and Ludwig Mach
(1892) with one photon in it at a time, used as Avshalom Elitzur and Lev Vaidman proposed (*Quantum
mechanical interaction-free measurements*, Found. Phys. 23, 987, 1993; read as arXiv:hep-th/9305002).
A half-silvered mirror opens two ways, two mirrors bring them together again at a second one, and
behind it are two exits, each with a detector.

**The ways** (:func:`amplitudes`). To each way belongs a complex number, the amplitude; what a
detector counts is the square of its size. After Elitzur and Vaidman a reflection turns the
amplitude by a quarter turn. The first mirror lets the share ``T`` through (way 1) and reflects
``R = 1 − T`` (way 2); the second is its counterpart and lets through ``R``, as in their equations 9
and 10. A factor both ways have in common is left out, so with way 2 later by the phase ``φ``::

    exit 1:  T + R·e^{iφ}          exit 2:  √(TR) − √(TR)·e^{iφ}

At ``φ = 0`` exit 2 is dark for every ``T``; for halves it takes ``sin²(φ/2)`` (Wikipedia,
"Mach–Zehnder interferometer").

**Something in one way** (:class:`Setup`, ``blocked``) takes that way's number out of both sums. In
way 2 it is hit with ``R``, exit 1 clicks with ``T²`` and exit 2 with ``TR``: for halves 1/2, 1/4, 1/4.
A click at the dark exit then says that something stands there, and this photon did not hit it.
Photons sent until one of the two happens find it unhit in ``TR/(TR + R) = T/(1 + T)`` of the cases,
a third for halves and below a half always (equations 5, 12; :func:`figures`).

**The photons** (:func:`photon`) are drawn one by one from a seed (Mulberry32). Whether the covered box holds
something is the page's own toss, no part of the model.

**What it leaves out.** Every photon arrives and every detector clicks for it; the thing swallows
all that meets it; the two ways are exactly as good as each other. In a real interferometer the dark
exit is never quite dark: Grangier, Roger and Aspect (1986) had fringes of more than 98 %. What a photon
does between the mirrors the model does not say: it has the probabilities only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

WAYS = ("none", "one", "two")
LEAST_THROUGH_PCT = 50.0
MOST_THROUGH_PCT = 95.0
MOST_PHASE_DEG = 360.0
MOST_PHOTONS = 100_000
#: Below this share of the photons an exit counts as dark.
DARK = 1e-12
#: The page's seed: of its first hundred photons with way 2 blocked, 50 are swallowed, 25 at each exit.
EXHIBIT_SEED = 1240


@dataclass(frozen=True)
class Setup:
    #: What the first mirror lets through, %; the second reflects as much.
    through_pct: float = 50.0
    #: How much later way 2 is, degrees: 360 are one wavelength.
    phase_deg: float = 0.0
    #: The way something stands in.
    blocked: Literal["none", "one", "two"] = "none"

    def __post_init__(self) -> None:
        if not (LEAST_THROUGH_PCT <= self.through_pct <= MOST_THROUGH_PCT):
            raise ValueError(f"the first mirror lets through {LEAST_THROUGH_PCT:g} to {MOST_THROUGH_PCT:g} %")
        if not (0 <= self.phase_deg <= MOST_PHASE_DEG):
            raise ValueError(f"way 2 is later by 0 to {MOST_PHASE_DEG:g} degrees")
        if self.blocked not in WAYS:
            raise ValueError("something stands in way one, in way two or in none")


@dataclass(frozen=True)
class Amplitudes:
    """What each way brings to each exit: a real number for way 1, for way 2 its two parts."""

    first_one: float
    first_two: tuple[float, float]
    second_one: float
    second_two: tuple[float, float]


def amplitudes(s: Setup) -> Amplitudes:
    through = s.through_pct / 100
    back = 1 - through
    both = math.sqrt(through * back)
    turn = math.radians(s.phase_deg)
    one, two = float(s.blocked != "one"), float(s.blocked != "two")
    return Amplitudes(
        first_one=one * through,
        first_two=(two * back * math.cos(turn), two * back * math.sin(turn)),
        second_one=one * both,
        second_two=(-two * both * math.cos(turn), -two * both * math.sin(turn)),
    )


@dataclass(frozen=True)
class Chances:
    """Where a photon ends, as shares of one."""

    exit_one: float
    exit_two: float
    hit: float


def chances(s: Setup) -> Chances:
    a = amplitudes(s)
    through = s.through_pct / 100
    return Chances(
        exit_one=(a.first_one + a.first_two[0]) ** 2 + a.first_two[1] ** 2,
        exit_two=(a.second_one + a.second_two[0]) ** 2 + a.second_two[1] ** 2,
        hit={"none": 0.0, "one": through, "two": 1 - through}[s.blocked],
    )


@dataclass(frozen=True)
class TwowaysFigures:
    exit_one: float
    exit_two: float
    hit: float
    #: With both ways open no photon comes to exit 2, so that a click there tells something.
    dark: bool
    #: Photons sent until exit 2 clicks or the thing is hit: in what share of such rounds exit 2 does,
    #: and how many photons a round takes; ``None`` where nothing stands in a way or exit 2 is not dark.
    found: float | None
    photons: float | None


def figures(s: Setup) -> TwowaysFigures:
    """The page's numbers for ``s``."""
    c = chances(s)
    dark = chances(Setup(s.through_pct, s.phase_deg)).exit_two < DARK
    told = c.exit_two + c.hit
    tells = dark and s.blocked != "none"
    return TwowaysFigures(
        exit_one=c.exit_one,
        exit_two=c.exit_two,
        hit=c.hit,
        dark=dark,
        found=c.exit_two / told if tells else None,
        photons=1 / told if tells else None,
    )


def _draw(seed: int, n: int) -> float:
    """Mulberry32's draw number ``n`` (from 1) after ``seed``, in [0, 1): its state only counts up, so
    any photon can be worked out alone."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    state = (seed + n * 0x6D2B79F5) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
    return (t ^ (t >> 14)) / 4294967296


def photon(s: Setup, seed: int, index: int) -> str:
    """Where photon number ``index`` (from 0) ends: ``hit``, ``exit_two`` or ``exit_one``."""
    if isinstance(index, bool) or not isinstance(index, int) or not 0 <= index < MOST_PHOTONS:
        raise ValueError(f"a photon has a number from 0 to below {MOST_PHOTONS}")
    c = chances(s)
    draw = _draw(seed, index + 1)
    if draw < c.hit:
        return "hit"
    return "exit_two" if draw < c.hit + c.exit_two else "exit_one"
