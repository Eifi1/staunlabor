"""The clock that runs slow in flight (the page ``muon``): a hundred muons fall
through the air, and more of them arrive than their short life allows, because
their clock runs slow for us, or, as they see it, because the way is short.

**The factor** (:func:`gamma`). A clock of two mirrors ``L`` apart ticks every
``T₀ = 2L/c``. Flying past sideways at ``v``, its light runs askew, and since
light is as fast for us as for anyone, Pythagoras' theorem gives
``(cT/2)² = L² + (vT/2)²``, so ``T = γ·T₀`` with ``γ = 1/√(1 − v²/c²)``
(Wikipedia, "Time dilation", §Simple inference).

**The muons** (:func:`figures`). They live ``τ`` = 2.197 µs on average (Particle
Data Group, 2024), on their own clock. From the height ``h`` at the speed ``v``
they need ``t = h/v`` on ours and ``t/γ`` on theirs, so ``e^(−t/(γτ))`` of them
arrive; if all clocks ran alike, ``e^(−t/τ)``. For the muons the way is ``h/γ``
long (length contraction), which gives the same time and the same share.

**The hundred drawn** (:func:`life_s`) decay exactly along that law: the ``k``-th
at the middle of its hundredth. Nature draws lots, and a real hundred scatters.

**What it leaves out.** The muons keep their speed; real ones are slowed by the
air, on Frisch and Smith's 1917 m from a factor of about 10.2 to 6.8
(:mod:`cloud_chamber` counts that in). They all fly straight down at one speed.
Gravity's own effect on clocks is not in it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

LIGHT_M_S = 299_792_458.0
#: The muon's mean life at rest (Particle Data Group, 2024).
LIFE_S = 2.1969811e-6
#: The muons drawn.
MUONS = 100
#: Mount Washington over the sea, and the middle of the speeds Frisch and Smith chose there (1963).
SUMMIT_M = 1917.0
SUMMIT_SPEED = 0.9952
#: Where muons are typically made (Particle Data Group, 2022).
MADE_M = 15_000.0
#: What the page offers: the speed as a share of light's, the height.
SPEEDS = (0.8, 0.9999)
HEIGHTS_M = (100.0, MADE_M)
#: The light clock drawn flies at 0.8 of light's speed: mirrors 3 apart, 4 on, light's way 5.
CLOCK_SPEED = 0.8


@dataclass(frozen=True)
class Setup:
    #: The muons' speed, as a share of light's.
    speed: float = SUMMIT_SPEED
    #: How high up they start (m).
    height_m: float = SUMMIT_M
    #: The share of the way they have come, 0 to 1.
    flown: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.speed) and SPEEDS[0] <= self.speed <= SPEEDS[1]):
            raise ValueError("the muons fly at 0.8 to 0.9999 of light's speed")
        if not (math.isfinite(self.height_m) and HEIGHTS_M[0] <= self.height_m <= HEIGHTS_M[1]):
            raise ValueError("the muons start 100 m to 15 km up")
        if not (math.isfinite(self.flown) and 0 <= self.flown <= 1):
            raise ValueError("the way flown is a share from 0 to 1")


@dataclass(frozen=True)
class MuonFigures:
    #: How many times slower the muons' clock runs for us.
    gamma: float
    #: The whole flight on our clock and on theirs.
    ours_s: float
    theirs_s: float
    #: The same up to now.
    ours_now_s: float
    theirs_now_s: float
    #: How long the way is for the muons.
    way_m: float
    #: How long a muon lives on average on our clock.
    life_s: float
    #: The share that arrives, and that would if all clocks ran alike.
    share: float
    share_alike: float
    #: How many of the hundred are left now, and would be if all clocks ran alike.
    left: int
    left_alike: int


def gamma(speed: float) -> float:
    """``γ = 1/√(1 − v²/c²)`` for a speed given as a share of light's."""
    if not (math.isfinite(speed) and 0 <= speed < 1):
        raise ValueError("a clock flies slower than light")
    return 1 / math.sqrt(1 - speed * speed)


def surviving(clock_s: float) -> float:
    """``e^(−t/τ)``: the share left once the muons' own clock shows ``clock_s``."""
    return math.exp(-clock_s / LIFE_S)


def life_s(k: int) -> float:
    """When the ``k``-th of the hundred decays, on its own clock."""
    return -LIFE_S * math.log(1 - (k + 0.5) / MUONS)


def _left(clock_s: float) -> int:
    return sum(1 for k in range(MUONS) if life_s(k) > clock_s)


def figures(setup: Setup) -> MuonFigures:
    """Everything the page shows for one flight."""
    slow = gamma(setup.speed)
    ours = setup.height_m / (setup.speed * LIGHT_M_S)
    now = setup.flown * ours
    return MuonFigures(
        gamma=slow,
        ours_s=ours,
        theirs_s=ours / slow,
        ours_now_s=now,
        theirs_now_s=now / slow,
        way_m=setup.height_m / slow,
        life_s=slow * LIFE_S,
        share=surviving(ours / slow),
        share_alike=surviving(ours),
        left=_left(now / slow),
        left_alike=_left(now),
    )
