"""The wind pushes the water sideways: a wind along a coast, the water that goes off at right angles to it, and the
cold water that comes up in its place (the page ``upwelling``).

The coast runs from south to north and the sea lies west of it, as off Peru: a warm layer ``H`` thick on deep cold
water. From day 0 on a steady wind blows along the coast.

**The push** (:func:`figures`). The wind's stress ``τ = ρ_a·C_D·U²`` with the drag of Yelland and Taylor, both as in
R. H. Stewart, *Introduction to Physical Oceanography* (2008), eq. 4.2 and 4.3. On the turning earth the water it
moves goes, summed over the depth, at right angles to it, ``M = τ/f`` (eq. 9.26) with ``f = 2Ω·sin φ``: to the right
of the wind in the north, to the left in the south. Divided by the water's density it is a volume a second and metre
of coast. No friction in the water stands in it.

**The rise** (:func:`layer_m`). The warm layer over deep resting water, G. T. Csanady's model of 1977 as B.
Cushman-Roisin, L. Asplin and H. Svendsen give it (*Continental Shelf Research* 14, 1701, 1994), here for one coast
and a very deep lower layer: everything hangs on the wind's impulse ``I = τ·t/(ρ·H)``. Up to ``I = √(g′H)`` the cold
water rises at the coast, within about ``R = √(g′H)/f`` of it; beyond, it lies at the surface as far as
``a = I/f − R`` (their eq. 49 and 50). The layer's profile follows from their eq. 21 and 24. Where a bit of the water
went (:func:`water_km`) follows from its volume, which stays.

**The spiral** (:func:`spiral`). Ekman's solution of 1905 (Stewart, eq. 9.9): the surface runs 45° off the wind, each
layer below more slowly and further round. How deep the wind reaches is taken as ``0.2·√(τ/ρ)/f``, the measure of
Cushman-Roisin and others (their p. 1707), and set equal to Ekman's own depth: that is this page's choice.

**The sea of the page** (:class:`Coast`). 15° south, a layer of 50 m and ``g′ = 0.02 m/s²``, the values R. Preller and
J. J. O'Brien took for the sea off Peru (*Journal of Physical Oceanography* 10, 1377, 1980); a wind of 6.5 m/s, whose
stress is about the highest monthly one measured there from satellites (Manay and others 2021).

**What it leaves out.** The shelf's slope, currents and waves along the coast, a wind that changes or is weaker near
the shore, the sun that warms the cold water again, mixing between the layers. The impulse is reckoned with the layer's first
thickness although it thins, and strictly holds for a short wind; the authors found it close to a numerical model with a lasting one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The earth's turning, rad/s.
OMEGA_RAD_S = 7.2921e-5
#: Stewart's density of the air; sea water's, kg/m³ (the value of his constants for Ekman's layer).
AIR_KG_M3 = 1.3
WATER_KG_M3 = 1027.0
#: g′: gravity times the share by which the cold water is heavier, m/s².
REDUCED_G = 0.02
#: How deep the wind reaches, in friction velocities over ``f``.
REACH = 0.2
DAY_S = 86_400.0
KM_M = 1000.0

#: What the model takes: the wind's speed (the drag's fit begins at 3 m/s), the latitude north or south, the layer, the days.
WIND_M_S = (3.0, 12.0)
LATITUDE_DEG = (10.0, 60.0)
LAYER_M = (20.0, 100.0)
MOST_DAYS = 40.0
FARTHEST_KM = 1000.0
#: Where the page's floats lie before the wind, km off the coast.
FLOATS_KM = (10.0, 40.0, 70.0, 100.0)
#: Halvings in the search for where a bit of water went: from 3000 km to a millionth of a millimetre.
HALVINGS = 60


@dataclass(frozen=True)
class Coast:
    #: U: the wind along the coast, positive to the north.
    wind_m_s: float = 6.5
    #: φ: positive in the north.
    latitude_deg: float = -15.0
    #: H: the warm layer before the wind.
    layer_m: float = 50.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the wind, m/s,", abs(self.wind_m_s), WIND_M_S),
            ("the latitude, degrees,", abs(self.latitude_deg), LATITUDE_DEG),
            ("the warm layer, m,", self.layer_m, LAYER_M),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} is {low:g} to {high:g}")


def _days(days: float) -> None:
    if not 0 <= days <= MOST_DAYS:
        raise ValueError(f"the wind blows 0 to {MOST_DAYS:g} days")


def _away(km: float) -> None:
    if not 0 <= km <= FARTHEST_KM:
        raise ValueError(f"the place is 0 to {FARTHEST_KM:g} km off the coast")


def coriolis_rad_s(coast: Coast) -> float:
    """``|f| = 2Ω·sin|φ|``."""
    return 2 * OMEGA_RAD_S * math.sin(math.radians(abs(coast.latitude_deg)))


def stress_pa(coast: Coast) -> float:
    """``τ = ρ_a·C_D·U²``, the drag after Yelland and Taylor in its two pieces."""
    u = abs(coast.wind_m_s)
    drag = 0.29 + 3.1 / u + 7.7 / u**2 if u < 6 else 0.60 + 0.071 * u
    return AIR_KG_M3 * drag / 1000 * u**2


def offshore(coast: Coast) -> bool:
    """Whether the water leaves the coast: to the left of the wind in the south, to its right in the north, the sea in
    the west."""
    return (coast.wind_m_s > 0) == (coast.latitude_deg < 0)


def _wave_m_s(coast: Coast) -> float:
    """``c = √(g′H)``: the impulse that brings the cold water to the surface."""
    return math.sqrt(REDUCED_G * coast.layer_m)


def _radius_m(coast: Coast) -> float:
    """``R = c/|f|``."""
    return _wave_m_s(coast) / coriolis_rad_s(coast)


def _impulse_m_s(coast: Coast, days: float) -> float:
    """``I = τ·t/(ρH)``, negative where the water is driven against the coast."""
    impulse = stress_pa(coast) * days * DAY_S / (WATER_KG_M3 * coast.layer_m)
    return impulse if offshore(coast) else -impulse


def _front_m(coast: Coast, days: float) -> float:
    """``a = I/|f| − R``, naught before the cold water is up."""
    return max(0.0, _impulse_m_s(coast, days) / coriolis_rad_s(coast) - _radius_m(coast))


def layer_m(coast: Coast, days: float, away_km: float) -> float:
    """How thick the warm layer is ``away_km`` off the coast after ``days``: ``H·(1 − (I/c)·e^(−x/R))`` before the cold
    water is up, then naught as far as the front and ``H·(1 − e^(−(x−a)/R))`` beyond."""
    _days(days)
    _away(away_km)
    front, radius = _front_m(coast, days), _radius_m(coast)
    x = away_km * KM_M - front
    if x <= 0 and front > 0:
        return 0.0
    share = min(1.0, _impulse_m_s(coast, days) / _wave_m_s(coast))
    return coast.layer_m * (1 - share * math.exp(-x / radius))


def water_km(coast: Coast, days: float, start_km: float) -> float:
    """Where the bit of the warm layer is after ``days`` that began ``start_km`` off the coast: as much warm water lies
    between it and the coast as before, found by halving."""
    _days(days)
    _away(start_km)
    front, radius = _front_m(coast, days), _radius_m(coast)
    share = min(1.0, _impulse_m_s(coast, days) / _wave_m_s(coast))
    start = start_km * KM_M
    low, high = 0.0, start + max(0.0, share) * radius
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle - share * radius * (1 - math.exp(-middle / radius)) < start:
            low = middle
        else:
            high = middle
    return (front + (low + high) / 2) / KM_M


def spiral(depth: float) -> tuple[float, float]:
    """Ekman's current at ``depth``, a share of the depth the wind reaches: its parts along the wind and at right
    angles to it, in shares of the current at the surface."""
    if not 0 <= depth <= 2:
        raise ValueError("the depth is 0 to 2 times as deep as the wind reaches")
    turn = math.pi / 4 - math.pi * depth
    fade = math.exp(-math.pi * depth)
    return fade * math.sin(turn), fade * math.cos(turn)


@dataclass(frozen=True)
class UpwellingFigures:
    stress_pa: float
    #: Whether the water leaves the coast, and how much a second for each metre of it, m³/s per m.
    offshore: bool
    transport_m2_s: float
    #: R: how far from the coast the layer is bent.
    radius_km: float
    #: How fast the cold water rises at the coast (or the warm sinks) until it is up, metres a day.
    rise_m_day: float
    #: When the cold water is up; None where the warm water is driven against the coast.
    surface_days: float | None
    #: The warm layer at the coast now, and the width of the cold strip.
    coast_m: float
    front_km: float
    #: How deep the wind reaches, and the speed of the water at the surface in Ekman's spiral.
    reach_m: float
    drift_m_s: float
    #: Where the floats of the page are now, km off the coast.
    floats_km: tuple[float, ...]


def figures(coast: Coast, days: float) -> UpwellingFigures:
    """The page's numbers after ``days`` of wind."""
    _days(days)
    f, stress = coriolis_rad_s(coast), stress_pa(coast)
    transport = stress / (WATER_KG_M3 * f)
    radius = _radius_m(coast)
    reach = REACH * math.sqrt(stress / WATER_KG_M3) / f
    away = offshore(coast)
    return UpwellingFigures(
        stress_pa=stress,
        offshore=away,
        transport_m2_s=transport,
        radius_km=radius / KM_M,
        rise_m_day=transport / radius * DAY_S,
        surface_days=radius * coast.layer_m / transport / DAY_S if away else None,
        coast_m=layer_m(coast, days, 0.0),
        front_km=_front_m(coast, days) / KM_M,
        reach_m=reach,
        drift_m_s=math.sqrt(2) * math.pi * transport / reach,
        floats_km=tuple(water_km(coast, days, start) for start in FLOATS_KM),
    )
