"""The taller, the better it draws: why a chimney pulls air through a fire, and how much.

The exhibit is a flue open below and above, warm air inside, colder air outside. The reader sets how tall and wide it is,
how warm it is inside and outside, how much stands in the air's way, and whether the wall is sooty or smooth.

**The pull** (Wikipedia, "Stack effect"; Rankine, *A Manual of the Steam Engine*, article 233). Two columns of air
of one height stand on the same ground, and the warm one weighs less: ``Δp = g·H·(ρ_o − ρ_i)``, each density that of dry
air at sea level, ``ρ = p·M/(R·T)``. The outside air pushes in below with that much more. It grows in step with the height.

**The flow** (Péclet's formula as Rankine gives it, his equation 4; the Engineering ToolBox writes the same for a duct). The
pull is used up by what stands in the way: ``Δp = ½·ρ_i·v²·(ζ + λ·H/D)``. In ``ζ`` are the 1 for the motion the leaving
air takes with it and the hearth's share, 12 for the coal grates Péclet measured; ``λ`` is the wall's friction, for sooty
walls four times Péclet's 0.012, which he takes over a quarter of the diameter. Because the wall is as long as the
chimney is tall, height cancels in the end: no chimney of this width is faster than ``√(2·g·(D/λ)·(T_i/T_o − 1))``.

**The best heat** (Rankine's equations 10 and 11). The mass goes as ``√(ρ_i·(ρ_o − ρ_i))``, most where the gas inside is
half as dense as the air outside. For air that is twice the outside temperature in kelvin. Rankine has 25 to 12, because
he counts the burnt fuel in his gas and gets it four hundredths heavier than air.

**Colder inside than outside** the pull changes its sign and the air comes down; the same resistance is assumed then.

**What it leaves out.** The gas cools on its way up: ``T_i`` is the mean, and a very tall chimney would lose more of it
than the model knows. Wind over the top, the burnt fuel and its water in the gas, the thinner air higher up, a ``λ`` that
depends on the flow, the cold air's lower resistance in the hearth, a house too tight to let air in.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

G0 = 9.80665
#: The air's pressure at sea level, its mass a mole and the gas constant.
SEA_PA = 101_325.0
MOLAR_KG_MOL = 0.0289644
GAS_J_MOL_K = 8.31432
ZERO_C_K = 273.15

#: What the reader may set.
HEIGHTS_M = (2.0, 200.0)
DIAMETERS_M = (0.1, 12.0)
INSIDE_C = (0.0, 800.0)
OUTSIDE_C = (-30.0, 45.0)
LOSSES = (1.0, 30.0)

#: The wall's friction ``λ``: soot, 4 · 0.012 after Péclet; smooth sheet metal, as the Engineering ToolBox takes it.
FRICTION = {"soot": 0.048, "sheet": 0.019}


@dataclass(frozen=True)
class Chimney:
    """Height and width of the flue, the mean temperature inside and the one outside, ``ζ`` for all that is in the way but
    the wall, and the wall. The start: a house's chimney on a cold day over a hearth like Péclet's grates."""

    height_m: float = 8.0
    diameter_m: float = 0.2
    inside_c: float = 150.0
    outside_c: float = 5.0
    losses: float = 13.0
    wall: str = "soot"

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("height, m,", self.height_m, HEIGHTS_M),
            ("width, m,", self.diameter_m, DIAMETERS_M),
            ("inside, °C,", self.inside_c, INSIDE_C),
            ("outside, °C,", self.outside_c, OUTSIDE_C),
            ("resistance", self.losses, LOSSES),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.wall not in FRICTION:
            raise ValueError("the wall is soot or sheet")


@dataclass(frozen=True)
class ChimneyFigures:
    #: What a square metre of each column weighs, kg: the outside air's and the flue's, both as tall as the chimney.
    outside_kg_m2: float
    inside_kg_m2: float
    #: Δp, the pull, and v, the speed in the flue: both below naught where the air comes down.
    pull_pa: float
    speed_m_s: float
    #: The air through the flue, by mass, with the speed's sign.
    flow_kg_min: float
    #: The temperature inside at which the most air passes, and today's flow as a share of that one, 0 to 1.
    best_c: float
    best_share: float
    #: The speed no chimney of this width and these temperatures passes, however tall.
    limit_m_s: float
    #: The wall's part of all the resistance, 0 to 1.
    wall_share: float


def density_kg_m3(celsius: float) -> float:
    """Dry air's at sea level, ``ρ = p·M/(R·T)``."""
    return SEA_PA * MOLAR_KG_MOL / (GAS_J_MOL_K * (celsius + ZERO_C_K))


def flow_kg_min(chimney: Chimney) -> float:
    """``ρ_i·v·A``, a minute: up is above naught."""
    return 60 * density_kg_m3(chimney.inside_c) * speed_m_s(chimney) * math.pi * chimney.diameter_m**2 / 4


def pull_pa(chimney: Chimney) -> float:
    """``Δp = g·H·(ρ_o − ρ_i)``."""
    return G0 * chimney.height_m * (density_kg_m3(chimney.outside_c) - density_kg_m3(chimney.inside_c))


def speed_m_s(chimney: Chimney) -> float:
    """``v = √(2·Δp/(ρ_i·(ζ + λ·H/D)))``, down where the pull is."""
    pull = pull_pa(chimney)
    resistance = chimney.losses + FRICTION[chimney.wall] * chimney.height_m / chimney.diameter_m
    return math.copysign(math.sqrt(2 * abs(pull) / (density_kg_m3(chimney.inside_c) * resistance)), pull)


def figures(chimney: Chimney) -> ChimneyFigures:
    """The page's numbers for ``chimney``."""
    height, friction = chimney.height_m, FRICTION[chimney.wall]
    outside, inside = density_kg_m3(chimney.outside_c), density_kg_m3(chimney.inside_c)
    wall = friction * height / chimney.diameter_m
    flow = flow_kg_min(chimney)
    # Twice the outside temperature in kelvin: for every one the reader may set within what the inside may be.
    best_c = 2 * (chimney.outside_c + ZERO_C_K) - ZERO_C_K
    return ChimneyFigures(
        outside_kg_m2=outside * height,
        inside_kg_m2=inside * height,
        pull_pa=pull_pa(chimney),
        speed_m_s=speed_m_s(chimney),
        flow_kg_min=flow,
        best_c=best_c,
        best_share=abs(flow) / flow_kg_min(replace(chimney, inside_c=best_c)),
        limit_m_s=math.sqrt(2 * G0 * chimney.diameter_m / friction * abs(outside / inside - 1)),
        wall_share=wall / (chimney.losses + wall),
    )
