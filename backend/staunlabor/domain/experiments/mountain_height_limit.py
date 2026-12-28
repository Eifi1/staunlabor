"""How high a mountain can get before the rock under it gives way (the page ``highestmountain``).

**The load and the strength** (:func:`stress_mpa`). A mountain of height ``h`` loads the ground with ``ρ·g·h``. Somewhere below it the rock
must bear a stress difference of a half to a third of that, whatever is inside (Jeffreys' theorem, as H. J. Melosh states it in *Planetary
Surface Processes*, 2011, § 3.3.2). Melosh takes the half, and so does this module: ``σ = ρ·g·h/2``. Where ``σ`` would pass the rock's strength
``Y``, it gives way, so ``h = 2Y/(ρ·g)`` is the limit (:func:`limit_km`). With 100 MPa, "about the crushing strength of granite", and 2700 kg/m³
that is some 8 km on Earth, and the more the weaker gravity is.

**When a body is round** (:func:`relief_share`). A body of one density all through has ``g = 4/3·π·G·ρ·R``, so the limit's share of the radius
is ``3Y/(2π·G·ρ²·R²)``: a small body may be a potato, a large one is a ball. C. H. Lineweaver and M. Norman (arXiv:1004.1091) draw the line
where the longest axis is a tenth over the mean radius, and take 10 MPa for the warm rock of the early days; :data:`ROUND_SHARE` is that tenth.

**What it leaves out.** That strength is not one number: it changes with pressure, heat, time and cracks. What builds a mountain and what takes
it away (plates, volcanoes, ice, rain), which is why the Moon's stay far below its limit; that a mountain floats on the mantle with a root;
the water around a mountain that stands in the sea; the mountain's shape. The limit is an estimate, good to some tens of per cent at best.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The constant of gravitation, m³/(kg·s²), and the rock's density, kg/m³ (Melosh's for the crust).
GRAVITATION = 6.6743e-11
ROCK_KG_M3 = 2700.0
#: The stress difference under a load, as a share of it.
JEFFREYS = 0.5
#: Gravity on Earth, m/s² (NASA's fact sheet).
EARTH_M_S2 = 9.82
#: A body counts as round where its highest bump is no more than this share of its radius.
ROUND_SHARE = 0.1

#: The page's ends: the height piled up, km, gravity, m/s², and the rock's strength, MPa.
HEIGHT = (1.0, 60.0)
GRAVITY = (1.0, 12.0)
STRENGTH = (10.0, 300.0)


@dataclass(frozen=True)
class Setup:
    #: So high the rock is piled up, km.
    height: float = 3.0
    #: The gravity of the world it stands on, m/s².
    gravity: float = EARTH_M_S2
    #: The stress at which the rock gives way, MPa.
    strength: float = 100.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the height, km,", self.height, HEIGHT),
            ("gravity, m/s²,", self.gravity, GRAVITY),
            ("the strength, MPa,", self.strength, STRENGTH),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


def stress_mpa(height: float, gravity: float) -> float:
    """``σ = ρ·g·h/2``: what the rock under a mountain of ``height`` km has to bear."""
    return JEFFREYS * ROCK_KG_M3 * gravity * height / 1000


def limit_km(strength: float, gravity: float) -> float:
    """``h = 2Y/(ρ·g)``: the height at which rock of that strength gives way."""
    return 1000 * strength / (JEFFREYS * ROCK_KG_M3 * gravity)


def relief_share(radius_km: float, strength: float) -> float:
    """The highest bump of a ball of rock as a share of its radius, its gravity that of its own mass."""
    if not radius_km > 0:
        raise ValueError("the radius must be more than naught")
    gravity = 4 / 3 * math.pi * GRAVITATION * ROCK_KG_M3 * radius_km * 1000
    return limit_km(strength, gravity) / radius_km


@dataclass(frozen=True)
class MountainFigures:
    #: The stress under the height piled up, MPa, and the height at which the rock gives way, km.
    stress_mpa: float
    limit_km: float
    #: So high the mountain stands: what is piled up over the limit spreads, km.
    stands_km: float
    #: The limit against the Earth's for the same rock.
    times_earth: float
    #: From this radius on a body of this rock is round, km.
    round_km: float


def figures(s: Setup) -> MountainFigures:
    """The page's numbers for ``s``."""
    limit = limit_km(s.strength, s.gravity)
    return MountainFigures(
        stress_mpa=stress_mpa(s.height, s.gravity),
        limit_km=limit,
        stands_km=min(s.height, limit),
        times_earth=EARTH_M_S2 / s.gravity,
        round_km=math.sqrt(relief_share(1.0, s.strength) / ROUND_SHARE),
    )
