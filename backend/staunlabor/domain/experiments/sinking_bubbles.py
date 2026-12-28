"""The bubbles that sink (the page ``stoutbubbles``): why the small bubbles in a glass of stout go down along the wall, though they are
lighter than the beer.

**A bubble by itself** (:func:`figures`). Stout's bubbles are so small and so stiff with surfactants that they rise as rigid spheres do, by
Stokes's law, ``v = (ρ − ρ_b)·g·d²/(18·μ)``, with the beer's density and viscosity at 6 °C as Benilov, Cummins and Lee measured them ("Why do
bubbles in Guinness sink?", arXiv:1205.5233, 2012; Am. J. Phys. 81, 88, 2013).

**The clear film.** Bubbles rise straight up. If the glass widens upwards, its wall leans away from them, and they leave it at ``v·sin β``;
what stays at the wall is beer without bubbles. It is heavier than the beer full of bubbles beside it, so it runs down the wall as rain runs
down a pane: the Boycott effect. A film of thickness ``δ`` whose inner edge is dragged by nothing carries ``Δρ·φ·g·cos β·δ³/(3·μ)`` for each
metre of the wall's width, and at the distance ``s`` below the slope's upper end it must carry all the clear beer made above, ``v·sin β·s``. With
Stokes's law put in, viscosity and gravity drop out: ``δ³ = d²·s·tan β/(6·φ)``. The edge runs at ``U = Δρ·φ·g·cos β·δ²/(2·μ)``, and the
bubbles there go down at ``U − v·cos β``. The growth with the cube root of the way is Acrivos and Herbolzheimer's (J. Fluid Mech. 92, 435,
1979), read only as Peacock, Blanchette and Bush quote it (J. Fluid Mech. 529, 33, 2005); the prefactor is worked out here. The film is
there after ``δ/(v·sin β)``: until then it grows as if the wall had no upper end.

**The other way round.** Upright, no bubble leaves the wall and there is no film. If the glass narrows upwards, the bubbles crowd at the wall and
that layer rises (Benilov and others' calculation of a glass turned upside-down). How fast is not worked out here: the bubbles get only their own
speed along the wall, which is the least they do.

**What it leaves out.** The beer beside the film, which the film has to drag along and which must rise in turn: the edge is too fast here. The waves
that run down the film (Watamura and others, Sci. Rep. 9, 5718, 2019), the bubbles that stray into it, bubbles of several sizes that grow and
hinder one another, the glass's round shape, the pouring, and the foam.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: The beer at 6 °C and the gas in its bubbles, kg/m³; the beer's viscosity, Pa·s (Benilov, Cummins and Lee).
BEER_KG_M3 = 1007.0
GAS_KG_M3 = 1.223
VISCOSITY = 2.06e-3
#: The wall's slanting part, along the wall, m: in Watamura and others' pint glass from 30 to 70 mm. The figures hold at its lower end.
SLOPE_M = 0.04
#: The way up through the whole glass, m ("~150 mm", the same).
GLASS_M = 0.15

ANGLE_DEG = (-20.0, 20.0)
BUBBLE_UM = (30.0, 150.0)
GAS_PERCENT = (1.0, 10.0)


@dataclass(frozen=True)
class Setup:
    """The wall's lean, ° from upright, positive if the glass widens upwards; the bubbles' diameter, µm; the gas's share of the beer, %."""

    angle_deg: float = 15.0
    bubble_um: float = 61.0
    gas_percent: float = 8.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the wall's lean, °,", self.angle_deg, ANGLE_DEG),
            ("the bubbles, µm,", self.bubble_um, BUBBLE_UM),
            ("the gas, %,", self.gas_percent, GAS_PERCENT),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class BubbleFigures:
    """What the bubbles do by themselves, and at the wall."""

    #: A bubble's own speed upwards, mm/s, and its Reynolds number.
    own_mm_s: float
    reynolds: float
    #: The clear film at the slope's lower end, mm, and how long it takes to get there, s; both naught without one.
    film_mm: float
    ready_s: float
    #: The film's inner edge, mm/s down the wall.
    stream_mm_s: float
    #: The bubbles at that edge, or at the wall if there is no film, mm/s down the wall; below naught they rise.
    sinking_mm_s: float
    #: How long a bubble takes by itself from the bottom to the top, s.
    settle_s: float


def figures(setup: Setup) -> BubbleFigures:
    """The film, its stream and the bubbles in it, for the glass and the beer in ``setup``."""
    lean = math.radians(setup.angle_deg)
    size = setup.bubble_um * 1e-6
    share = setup.gas_percent / 100
    lift = (BEER_KG_M3 - GAS_KG_M3) * G
    own = lift * size**2 / (18 * VISCOSITY)
    film = stream = ready = 0.0
    if lean > 0:
        film = (size**2 * SLOPE_M * math.tan(lean) / (6 * share)) ** (1 / 3)
        stream = lift * share * math.cos(lean) * film**2 / (2 * VISCOSITY)
        ready = film / (own * math.sin(lean))
    return BubbleFigures(
        own_mm_s=1000 * own,
        reynolds=BEER_KG_M3 * own * size / VISCOSITY,
        film_mm=1000 * film,
        ready_s=ready,
        stream_mm_s=1000 * stream,
        sinking_mm_s=1000 * (stream - own * math.cos(lean)),
        settle_s=GLASS_M / own,
    )
