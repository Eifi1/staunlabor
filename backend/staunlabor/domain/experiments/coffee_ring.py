"""Why a dried drop of coffee has a dark rim (the page ``coffeering``): the edge holds, most water leaves there, and what
flows after it carries the coffee along.

**The drop.** A flat cap of radius ``R`` whose edge is held fast ("pinned"): ``h(r, t) = θ(t)·(R² − r²)/(2R)`` (Popov, Phys.
Rev. E 71, 036313, 2005, arXiv:cond-mat/0408106, Eq. 5). It cannot shrink sideways, so it only gets flatter, and the angle at
its edge falls evenly with time, ``θ = θ₀·(1 − t/T)`` (Eq. 42).

**The evaporation.** In open air the vapour has to diffuse away, and it does so most easily from the edge: ``J(r) =
(2/π)·D·Δc/√(R² − r²)`` (Eq. 11). Over the drop that is ``4·D·Δc·R``, and the drop is dry after ``T = π·ρ·R²·θ₀/(16·D·Δc)``
(Eq. 32). ``Δc`` is what the air could still take up: the saturated vapour at 20 °C less what the humidity has put there.

**The flow** (:func:`_flow`). Where more evaporates than the surface sinks, water has to flow in from the middle (Deegan et
al., Phys. Rev. E 62, 756, 2000, Eq. 2). The grains move with the depth's average speed. Whatever lay outside a radius that
runs inwards is in the rim: of all coffee the share ``[1 − (1 − t/T)^(3/4)]^(4/3)`` (Popov's Eq. 44, Deegan's Eq. 11).

**Three airs** (``EXPONENT``). Deegan's group dried three equal drops: one in open air, one with a bath of water round it, so
that it evaporated about evenly, one under a lid with a small hole over its middle. Here ``J`` goes as ``(1 − r²/R²)^(−λ)``
with ``λ`` = 1/2, 0 and −1. The first two are Deegan's; −1 is this engine's reading of "qualitatively similar to the profile of
the drop": then the surface sinks exactly where the water leaves, and nothing flows. The solution for any ``λ`` is worked out
as Deegan's Eq. 11 and Popov's Eq. 43 are for theirs. All three airs are given the open drop's drying time (assumed: the
papers do not say how long the others took).

**What it leaves out.** The angle's part in ``λ`` (0.455 at 15° against 1/2 for a flat drop, Deegan) and in the volume (5 % at
30°); gravity, which flattens large drops; the cooling by evaporation and the flows it drives along the surface (Marangoni);
grains that sink, spread, or are caught on the surface: with grains of 1 µm Deegan's group found only about half as much at
the edge as computed, early on. The rim's width (Popov computes it), and the moment an edge lets go. Long grains, which cling
together on the surface and stay (Yunker et al., Nature 476, 308, 2011), are told on the page and not computed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The vapour's diffusion in air, m²/s, and water's density, kg/m³, as Marín et al. take them (arXiv:1107.0618).
DIFFUSION = 24e-6
DENSITY = 998.0
#: The saturated vapour at 20 °C, kg/m³ (Wikipedia, "Humidity").
SATURATED = 0.0173

#: λ in ``J ~ (1 − r²/R²)^(−λ)``: open air, a bath of water round the drop, a lid with a hole over its middle.
EXPONENT = {"open": 0.5, "bath": 0.0, "hole": -1.0}

#: How far from the edge the page reads the flow's speed, mm.
FROM_EDGE_MM = 0.1

#: The drops the page dries: the radius, mm, the angle at the edge, degrees, the humidity, %.
RADIUS_MM = (1.0, 5.0)
ANGLE_DEG = (5.0, 30.0)
HUMIDITY = (0.0, 90.0)


@dataclass(frozen=True)
class Drop:
    radius_mm: float = 3.0
    #: θ₀: between the surface and the table, at the edge.
    angle_deg: float = 15.0
    #: The air's relative humidity, %.
    humidity: float = 50.0
    #: Where the vapour gets away: one of ``EXPONENT``.
    air: str = "open"

    def __post_init__(self) -> None:
        if not RADIUS_MM[0] <= self.radius_mm <= RADIUS_MM[1]:
            raise ValueError("a drop is 1 to 5 mm in radius")
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError("the edge's angle is 5 to 30 degrees")
        if not HUMIDITY[0] <= self.humidity <= HUMIDITY[1]:
            raise ValueError("the air's humidity is naught to 90 %")
        _power(self.air)


def _power(air: str) -> float:
    """``q = (1 + λ)/2``, the power of the time left; naught where nothing flows."""
    if air not in EXPONENT:
        raise ValueError("the air is open, bath or hole")
    return (1 + EXPONENT[air]) / 2


def _share(value: float, name: str) -> None:
    if not 0 <= value <= 1:
        raise ValueError(f"the {name} is a share from naught to one")


def _swept(air: str, done: float) -> float:
    """``V = 1 − r₀²/R²`` for the radius ``r₀`` from which grains are just reaching the edge."""
    q = _power(air)
    return 0.0 if q == 0 else (1 - (1 - done) ** q) ** (1 / (2 * q))


def ring_share(air: str, done: float) -> float:
    """The share of all coffee that lies in the rim once the share ``done`` of the drying time is over: ``V²``, what the
    drop held outside ``r₀`` at the start."""
    _share(done, "time")
    return _swept(air, done) ** 2


def place(air: str, done: float, start: float) -> float:
    """Where a grain is, as a share of the radius, that began at ``start``: 1 once it lies in the rim.

    With ``V = 1 − r²/R²`` the flow makes ``1 − V^(2q)`` grow as ``(1 − t/T)^(−q)``; at 1 the grain has arrived."""
    _share(done, "time")
    _share(start, "place")
    q = _power(air)
    if q == 0 or done == 0:
        return start
    if done == 1:
        return 1.0
    u = 1 - (1 - (1 - start**2) ** (2 * q)) / (1 - done) ** q
    return 1.0 if u <= 0 else math.sqrt(max(0.0, 1 - u ** (1 / (2 * q))))


def evaporation(air: str, at: float) -> float:
    """What leaves at the share ``at`` of the radius, over the drop's average; without bound at the edge in open air."""
    if not 0 <= at < 1:
        raise ValueError("the place is a share of the radius below one")
    _power(air)
    lam = EXPONENT[air]
    return (1 - lam) * (1 - at**2) ** -lam


def _flow(air: str, at: float, done: float) -> float:
    """How fast the water flows outwards at ``at``, in radii a drying time: ``(V^(−λ) − V)/(4·x·(1 − t/T))``."""
    v = 1 - at**2
    return (v ** -EXPONENT[air] - v) / (4 * at * (1 - done))


@dataclass(frozen=True)
class CoffeeringFigures:
    #: T: how long the drop takes to dry, s, and how much water leaves a second, µg.
    dry_s: float
    loss_ug_s: float
    #: What the drop held at the start, µl, and how high its middle stands now, mm.
    volume_ul: float
    height_mm: float
    #: The share of the coffee in the rim, and from how far out it has all arrived there, mm.
    ring: float
    origin_mm: float
    #: The flow's speed 0.1 mm from the edge, µm/s; None once the drop is dry.
    speed_um_s: float | None
    #: Where as much evaporates as the surface sinks, a share of the radius; None where that is so everywhere.
    balance: float | None


def figures(drop: Drop, done: float) -> CoffeeringFigures:
    """The page's numbers for ``drop`` once the share ``done`` of its drying time is over."""
    ring = ring_share(drop.air, done)
    radius, angle = drop.radius_mm / 1000, math.radians(drop.angle_deg)
    missing = SATURATED * (1 - drop.humidity / 100)
    dry = math.pi * DENSITY * radius**2 * angle / (16 * DIFFUSION * missing)
    near = 1 - FROM_EDGE_MM / drop.radius_mm
    lam = EXPONENT[drop.air]
    level = ((1 - lam) / 2) ** (1 / (1 + lam)) if lam > -1 else None
    return CoffeeringFigures(
        dry_s=dry,
        loss_ug_s=4 * DIFFUSION * missing * radius * 1e9,
        volume_ul=math.pi * radius**3 * angle / 4 * 1e9,
        height_mm=drop.radius_mm * angle / 2 * (1 - done),
        ring=ring,
        origin_mm=drop.radius_mm * math.sqrt(1 - _swept(drop.air, done)),
        speed_um_s=None if done == 1 else _flow(drop.air, near, done) * drop.radius_mm * 1000 / dry,
        balance=None if level is None else math.sqrt(1 - level),
    )
