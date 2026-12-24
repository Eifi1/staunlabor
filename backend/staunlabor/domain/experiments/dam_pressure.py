"""The wall that feels only the depth (the page ``dam``): a lake against a gravity dam, and how thick
the wall has to be at its foot to stay where it is.

Everything is reckoned for one metre of the wall's length, as gravity dams are designed: "each section of
the dam is stable and independent of any other dam section" (Wikipedia, "Gravity dam").

**The push** (:func:`figures`). Water presses with ``p = ρ·g·y`` at the depth ``y``, so a lake ``h`` deep
pushes with ``F = ½·ρ·g·h²``, as if in one point a third of the depth above the ground. The lake's length
does not enter: "completely independent of the width and length of the lake" (OpenStax, *College Physics 2e*,
example 11.3). It is kept only to say how much water lies there.

**The wall** (:class:`Dam`). Upright on the water's side, ``c`` wide at the crest, ``b`` at the foot: of
concrete, 2400 kg/m³ (the manual's 150 lb a cubic foot). Its weight is ``W = ρ_c·g·H·(b + c)/2``.

**The water under it.** It seeps into the joint and presses upwards, on a straight line "from headwater at
the heel to zero … at the toe" where nothing drains it (US Army Corps of Engineers, EM 1110-2-2200, *Gravity
Dam Design*, 1995, 3-3 d); ``u`` is the share of that which is left: ``U = ½·u·ρ·g·h·b``. The manual counts on
drains taking away 25 to 50 per cent; the page starts at the half, with the drains taken as right at the heel.

**What makes it give way.** It *slides* where ``F > μ·(W − U)``; ``μ = 0.7``, mass concrete on clean sound
rock (UFC 3-220-20, 2025, table 4-1). It *tips* where the sum of all forces meets the ground beyond the toe.
Before that its heel *opens*: once the sum meets the ground outside the middle third, a part of the joint
carries nothing, which the manual forbids for the usual load. Both conditions and the depths at which the
wall slides or tips follow in closed form or by halving (:func:`needed_m`, :func:`gives_way_m`); the algebra
is derived here.

**What it leaves out.** That more water presses into an opened heel; the grip of concrete that sticks to the
rock, which the manual counts, and its margin of two against sliding; the concrete's strength, joints inside
the wall, water on the air side, waves, ice, silt, earthquakes and heat; and an arch that leans on the valley's
flanks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity; the densities of water and of mass concrete, kg/m³, and their ratio.
G0 = 9.80665
WATER_KG_M3 = 1000.0
CONCRETE_KG_M3 = 2400.0
HEAVIER = CONCRETE_KG_M3 / WATER_KG_M3

#: What the page lets one set.
LEAST_HEIGHT_M = 10.0
MOST_HEIGHT_M = 300.0
LEAST_BASE_M = 5.0
MOST_BASE_M = 400.0
MOST_CREST_M = 30.0
LEAST_FRICTION = 0.55
MOST_FRICTION = 1.0
LEAST_LAKE_M = 10.0
MOST_LAKE_M = 10_000.0

#: How often the depth at which the wall tips is halved: to a float's last digit.
HALVINGS = 60


@dataclass(frozen=True)
class Dam:
    #: H, h: the wall's height and the water's depth.
    height_m: float = 100.0
    depth_m: float = 100.0
    #: b, c: the wall's width at the foot and at the crest.
    base_m: float = 75.0
    crest_m: float = 10.0
    #: u: how much of the lake's pressure is left under the wall.
    uplift: float = 0.5
    #: μ: the friction between the concrete and the rock.
    friction: float = 0.7
    #: How far the lake reaches back.
    lake_m: float = 10_000.0

    def __post_init__(self) -> None:
        bounds = (
            ("the wall's height", self.height_m, LEAST_HEIGHT_M, MOST_HEIGHT_M, " m"),
            ("the wall's foot", self.base_m, LEAST_BASE_M, MOST_BASE_M, " m"),
            ("the wall's crest", self.crest_m, 0.0, MOST_CREST_M, " m"),
            ("the share of the pressure under the wall", self.uplift, 0.0, 1.0, ""),
            ("the friction", self.friction, LEAST_FRICTION, MOST_FRICTION, ""),
            ("the lake's length", self.lake_m, LEAST_LAKE_M, MOST_LAKE_M, " m"),
        )
        for name, value, low, high, unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}{unit}")
        if not (math.isfinite(self.depth_m) and 0 <= self.depth_m <= self.height_m):
            raise ValueError("the water reaches from the ground to the crest at most")
        if self.crest_m > self.base_m:
            raise ValueError("the wall is no wider at its crest than at its foot")


def needed_m(d: Dam) -> float:
    """The narrowest foot with which the wall, its height, crest and lake kept, neither slides nor opens at its
    heel. The heel stays shut where ``(s·H − u·h)·b² + s·H·c·b ≥ s·H·c² + h³``, with ``s`` the concrete's density
    over the water's; it does not slide where ``(s·H − u·h)·b ≥ h²/μ − s·H·c``."""
    wall = HEAVIER * d.height_m
    kept = wall - d.uplift * d.depth_m
    half = wall * d.crest_m / 2
    shut = (math.sqrt(half**2 + kept * (wall * d.crest_m**2 + d.depth_m**3)) - half) / kept
    held = (d.depth_m**2 / d.friction - wall * d.crest_m) / kept
    return max(shut, held, d.crest_m)


def _slides_at(d: Dam) -> float:
    """The depth from which the wall slides: ``h² + μ·u·b·h = μ·s·H·(b + c)``."""
    half = d.friction * d.uplift * d.base_m / 2
    return math.sqrt(half**2 + d.friction * HEAVIER * d.height_m * (d.base_m + d.crest_m)) - half


def _tips_at(d: Dam) -> float:
    """The depth from which it tips: ``h³ + 2·u·b²·h = s·H·(2b² + 2b·c − c²)``, whose left side only grows."""
    b, c = d.base_m, d.crest_m
    slope = 2 * d.uplift * b**2
    goal = HEAVIER * d.height_m * (2 * b**2 + 2 * b * c - c**2)
    low, high = 0.0, goal ** (1 / 3)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle**3 + slope * middle < goal:
            low = middle
        else:
            high = middle
    return (low + high) / 2


@dataclass(frozen=True)
class DamFigures:
    #: What the wall does with the lake at its depth: "stands", "opens" at its heel, "slides" or "tips".
    state: str
    #: The pressure at the lake's bottom, kPa.
    bottom_kpa: float
    #: On each metre of the wall, N: the lake's push, the wall's weight, the water's push from below.
    push_n: float
    weight_n: float
    uplift_n: float
    #: Where the sum of all forces meets the ground, as a share of the foot from the heel: 1 is the toe.
    meets: float
    #: The friction it would take to hold the wall: F/(W − U).
    grip: float
    #: The foot it needs, and the depth at which this wall gives way; None where it holds to its crest.
    needed_m: float
    gives_way_m: float | None
    #: The water behind each metre of the wall, tonnes, in a trough as deep all the way.
    lake_t: float


def figures(d: Dam) -> DamFigures:
    """The page's numbers for one wall and its lake."""
    b, c, h = d.base_m, d.crest_m, d.depth_m
    bottom = WATER_KG_M3 * G0 * h
    push = bottom * h / 2
    weight = CONCRETE_KG_M3 * G0 * d.height_m * (b + c) / 2
    uplift = d.uplift * bottom * b / 2
    # Moments about the heel: the wall's weight, the push a third up, the water from below.
    centre = (b**2 + b * c + c**2) / (3 * (b + c))
    meets = (weight * centre + push * h / 3 - uplift * b / 3) / ((weight - uplift) * b)
    slides, tips = _slides_at(d), _tips_at(d)
    first = min(slides, tips)
    given_way = "slides" if slides <= tips else "tips"
    upright = "opens" if meets > 2 / 3 else "stands"
    return DamFigures(
        state=given_way if h > first else upright,
        bottom_kpa=bottom / 1000,
        push_n=push,
        weight_n=weight,
        uplift_n=uplift,
        meets=meets,
        grip=push / (weight - uplift),
        needed_m=needed_m(d),
        gives_way_m=first if first < d.height_m else None,
        lake_t=WATER_KG_M3 * h * d.lake_m / 1000,
    )
