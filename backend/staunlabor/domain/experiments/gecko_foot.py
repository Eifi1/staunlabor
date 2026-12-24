"""The gecko on the pane (the page ``gecko``): one foot, a pane of glass overhead, and the
question into how many tips the foot's sole has to be divided before it holds.

**One tip.** Atoms that come close enough attract each other whatever they are made of, the
van der Waals force. A round tip of radius ``R`` pressed to a flat face comes off at the pull
``3/2·π·W·R`` (Johnson, Kendall and Roberts, 1971; as Autumn et al., PNAS 99, 12252, 2002, and
Arzt, Gorb and Spolenak, PNAS 100, 10603, 2003, use it), ``W`` being the work it takes to part
a square metre. ``W`` is taken as 55 mJ/m², the middle of the 50 to 60 that Autumn et al. call
typical of surfaces held by van der Waals forces (:data:`ADHESION_J_M2`): a chosen number, and
every force here goes with it.

**Many tips** (:func:`foot_force`). ``n`` round tips packed side by side share the same sole
``A = n·π·R²``, so each is ``√n`` times smaller, holds ``√n`` times less, and there are ``n`` of
them: together they hold ``√n`` times more, ``F = 3/2·W·√(π·A·n)``. That is the contact
splitting of Arzt et al., their equation 4. ``share`` of the tips touch; what does not is taken
off the sum, on average, also where that leaves less than one whole tip.

**The gecko.** A foot with half a million hairs on a sole of 1 cm² (Autumn et al., Nature 405,
681, 2000), each hair split into some 500 tips (the source: hundreds, 100 to 1000), makes
2.5·10⁸, a quarter of the thousand million the same paper gives the four feet. The animal is
the 70 g of Wikipedia's "Gecko".

**What it leaves out.** The hairs are hooks as much as tips: a real one holds only once it has
been pressed on and drawn along the glass, and lets go when it stands steeper than about 30° to
it. Here the pull is straight down and the tips hold at once. The tips are half balls (the real
ones are flat blades of 0.2 µm), all pull alike and let go together; the glass is smooth; the
water every surface in ordinary air carries, which helps, is not in it; nor is a soft sole or a
glue, which would flow until it touched everywhere.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: W: the work that parts a square metre of two surfaces held by van der Waals forces.
ADHESION_J_M2 = 0.055
#: A: the sole of one foot.
SOLE_M2 = 1.0e-4
GECKO_KG = 0.070
#: The tips on a tokay's foot: 500 000 hairs of 500 tips.
GECKO_TIPS = 2.5e8
MOST_TIPS = 1.0e10
MOST_LOAD_KG = 5.0


@dataclass(frozen=True)
class Setup:
    #: n: into how many tips the sole is divided.
    tips: float = 1.0
    #: What hangs from the gecko.
    load_kg: float = 0.0
    #: How many of a hundred tips touch the glass.
    touching_pct: float = 100.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.tips) and 1 <= self.tips <= MOST_TIPS):
            raise ValueError("the sole is divided into 1 to 10 000 million tips")
        if not (math.isfinite(self.load_kg) and 0 <= self.load_kg <= MOST_LOAD_KG):
            raise ValueError("the load is naught to 5 kg")
        if not (math.isfinite(self.touching_pct) and 1 <= self.touching_pct <= 100):
            raise ValueError("1 to 100 per cent of the tips touch")


def foot_force(tips: float, touching_pct: float) -> float:
    """What the whole foot holds, N, its sole divided into ``tips``."""
    radius = math.sqrt(SOLE_M2 / (tips * math.pi))
    return touching_pct / 100 * tips * 1.5 * math.pi * ADHESION_J_M2 * radius


@dataclass(frozen=True)
class GeckoFigures:
    #: How wide one tip is.
    tip_width_m: float
    #: What the foot holds, and what pulls at it: the gecko and its load.
    foot_n: float
    weight_n: float
    holds: bool
    #: The whole mass the foot holds, the gecko's own included.
    carries_kg: float
    #: The fewest tips that hold this gecko with this load.
    needed_tips: float


def figures(s: Setup) -> GeckoFigures:
    """The page's numbers for ``s``."""
    foot = foot_force(s.tips, s.touching_pct)
    weight = (GECKO_KG + s.load_kg) * G0
    return GeckoFigures(
        tip_width_m=2 * math.sqrt(SOLE_M2 / (s.tips * math.pi)),
        foot_n=foot,
        weight_n=weight,
        holds=foot >= weight,
        carries_kg=foot / G0,
        needed_tips=(weight / foot_force(1, s.touching_pct)) ** 2,
    )
