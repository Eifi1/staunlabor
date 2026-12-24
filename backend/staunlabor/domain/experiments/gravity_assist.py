"""A boost from Jupiter: a probe falls towards the planet, swings round it and
flies on, faster or slower than it came, without a drop of fuel.

**The flight past** (:func:`at`). Seen from Jupiter the probe comes from far away
with the speed ``v`` and falls round the planet on a hyperbola: only Jupiter
pulls, ``GM/r²`` towards its centre. The path is known in closed form
(Wikipedia, "Hyperbolic trajectory"): the half axis ``a = GM/v²``; the
eccentricity ``e = √(1 + (B/a)²)``, ``B`` the distance by which the probe would
miss the centre if nothing pulled; the closest point ``a·(e − 1)`` from it; and
the time by Kepler's equation ``v·t/a = e·sinh H − H``, solved by Newton's method.
Far away again the probe has the speed ``v`` it came with; only its direction is
turned, by ``δ = 2·asin(1/e)``.

**Seen from the Sun** Jupiter moves, with ``u = 12.75`` km/s, and every speed is
the sum of two arrows: Jupiter's and the probe's round Jupiter. The second is
turned, so the sum gets longer or shorter. The change of the probe's velocity
points from the closest point through Jupiter's centre, so the probe gains
exactly if its closest point lies behind Jupiter, and loses if it lies in front
(derived here; NASA's "Basics of Space Flight", chapter 4, says "behind" and "in
front"). What the probe gains in momentum along Jupiter's way Jupiter loses: the
planet of 1.9·10²⁷ kg gets slower by some 10⁻²¹ m/s for a probe of a tonne.

**The start** (:class:`Flyby`) is Voyager 2 on 9 July 1979, rounded: by JPL's
Horizons system it came towards Jupiter at 7.62 km/s, 131.5° off Jupiter's own
direction, on a hyperbola of eccentricity 1.330.

**What it leaves out.** The Sun's pull, which slows a probe on its way out and
bends Jupiter's way, here straight and even, a few per cent over the weeks round a
flight past; the third dimension (Voyager 2's hyperbola was tilted 6° against
Jupiter's motion); the moons; Jupiter's flattening and its air: a path that
comes closer than the equator's radius ends there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Jupiter's GM, km³/s², as JPL's Horizons system reckons it for Voyager 2.
GM_KM3_S2 = 1.2668653190037040e8
#: Jupiter's radius at the equator, km.
RADIUS_KM = 71_492.0
#: How fast Jupiter flew round the Sun on 9 July 1979, km/s (Horizons).
PLANET_KM_S = 12.749
#: The constant of gravitation, m³/(kg·s²), CODATA; with it Jupiter's mass.
G_SI = 6.67430e-11
#: The probe Jupiter's own loss is reckoned for: a tonne.
PROBE_KG = 1000.0
#: Voyager 2's speed round the Sun 30 days before and after, 10 June and 9 August 1979, km/s (Horizons).
VOYAGER_KM_S = (9.961, 19.931)

MKM = 1e6
#: The bounds: how far past the centre the probe aims, millions of km; its speed; its direction.
MOST_AIM_MKM = 6.0
SPEED_KM_S = (4.0, 12.0)
ANGLE_DEG = (10.0, 170.0)
#: Half the flight shown lasts as long as probe and planet need for this way together, millions of km.
REACH_MKM = 14.0


@dataclass(frozen=True)
class Flyby:
    #: B: where the probe aims, millions of km beside Jupiter's centre; positive behind it, negative in front.
    aim_mkm: float = 1.92
    #: v: how fast it comes, from far away, seen from Jupiter.
    speed_km_s: float = 7.6
    #: α: how far its direction, seen from Jupiter, is off Jupiter's own.
    angle_deg: float = 131.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.aim_mkm) and abs(self.aim_mkm) <= MOST_AIM_MKM):
            raise ValueError("the probe aims at most 6 million km past Jupiter")
        if not (math.isfinite(self.speed_km_s) and SPEED_KM_S[0] <= self.speed_km_s <= SPEED_KM_S[1]):
            raise ValueError("the probe comes at 4 to 12 km/s")
        if not (math.isfinite(self.angle_deg) and ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]):
            raise ValueError("the probe comes 10 to 170 degrees off Jupiter's direction")


def half_axis_km(f: Flyby) -> float:
    """``a = GM/v²``."""
    return GM_KM3_S2 / f.speed_km_s**2


def eccentricity(f: Flyby) -> float:
    """``e = √(1 + (B/a)²)``: 1 for a probe aimed at the centre."""
    return math.hypot(1.0, f.aim_mkm * MKM / half_axis_km(f))


def _side(f: Flyby) -> int:
    """Which way the path turns: behind Jupiter clockwise, towards Jupiter's own direction."""
    return -1 if f.aim_mkm >= 0 else 1


def _nearest_rad(f: Flyby) -> float:
    """The direction from Jupiter to the closest point, from Jupiter's own direction."""
    return math.radians(f.angle_deg) - _side(f) * math.acos(1 / eccentricity(f))


def turn_rad(f: Flyby) -> float:
    """``δ = 2·asin(1/e)``: how far the probe's direction is turned, seen from Jupiter."""
    return 2 * math.asin(1 / eccentricity(f))


def _hyperbolic(e: float, mean: float) -> float:
    """``H`` with ``e·sinh H − H = mean``, by Newton's method. It starts at ``∛(6·mean)``, never
    short of the root, since ``sinh H − H ≥ H³/6``, and so comes down to it without a jump."""
    if mean == 0:
        return 0.0
    m = abs(mean)
    h = math.cbrt(6 * m)
    for _ in range(60):
        step = (e * math.sinh(h) - h - m) / (e * math.cosh(h) - 1)
        h -= step
        if abs(step) < 1e-14 * h:
            break
    return math.copysign(h, mean)


def half_span_s(f: Flyby) -> float:
    """Half the time shown: the flight runs from ``−T`` to ``T``, closest at naught."""
    return REACH_MKM * MKM / (PLANET_KM_S + f.speed_km_s)


def hit_s(f: Flyby) -> float | None:
    """When the probe reaches the clouds, seconds before it would be closest; ``None`` if it never does."""
    a, e = half_axis_km(f), eccentricity(f)
    if a * (e - 1) >= RADIUS_KM:
        return None
    h = math.acosh((RADIUS_KM / a + 1) / e)
    return -(e * math.sinh(h) - h) * a / f.speed_km_s


@dataclass(frozen=True)
class Moment:
    #: The probe seen from Jupiter, millions of km: x along Jupiter's way, y across it.
    x_mkm: float
    y_mkm: float
    #: Jupiter's own way since the closest moment, millions of km.
    planet_mkm: float
    #: The probe's speed seen from Jupiter and seen from the Sun.
    from_planet_km_s: float
    from_sun_km_s: float


def at(f: Flyby, t_s: float) -> Moment:
    """The flight ``t_s`` seconds after the closest moment; a probe that hits stays where it hit."""
    if not (math.isfinite(t_s) and abs(t_s) <= 1.0001 * half_span_s(f)):
        raise ValueError("the moment lies within the flight shown")
    hit = hit_s(f)
    t = t_s if hit is None else min(t_s, hit)
    a, e, side = half_axis_km(f), eccentricity(f), _side(f)
    h = _hyperbolic(e, f.speed_km_s * t / a)
    sinh, cosh, wide = math.sinh(h), math.cosh(h), abs(f.aim_mkm) * MKM / a
    nearest = _nearest_rad(f)
    px, py = math.cos(nearest), math.sin(nearest)
    qx, qy = -side * py, side * px
    along, across = a * (e - cosh), a * wide * sinh
    pace = f.speed_km_s / (e * cosh - 1)
    vx = pace * (-sinh * px + wide * cosh * qx)
    vy = pace * (-sinh * py + wide * cosh * qy)
    return Moment(
        x_mkm=(along * px + across * qx) / MKM,
        y_mkm=(along * py + across * qy) / MKM,
        planet_mkm=PLANET_KM_S * t / MKM,
        from_planet_km_s=math.hypot(vx, vy),
        from_sun_km_s=math.hypot(vx + PLANET_KM_S, vy),
    )


def planet_kg() -> float:
    """Jupiter's mass, from its GM."""
    return GM_KM3_S2 * 1e9 / G_SI


@dataclass(frozen=True)
class FlybyFigures:
    #: Whether the path ends in the clouds.
    hits: bool
    #: The speed seen from the Sun, far before and far after; none after a hit.
    before_km_s: float
    after_km_s: float | None
    #: δ, degrees; the closest point from Jupiter's centre, km, and the speed there, seen from Jupiter.
    turn_deg: float
    nearest_km: float
    nearest_km_s: float
    #: How far round Jupiter the closest point lies from straight behind it, 0 to 180 degrees.
    behind_deg: float
    #: How much faster along Jupiter's way the probe leaves, and by how much the whole arrow changed.
    along_km_s: float
    change_km_s: float
    #: What a kilogram gains in energy of motion seen from the Sun, MJ (a km²/s² is a MJ/kg).
    energy_mj_kg: float
    #: By how much Jupiter is slower after a probe of a tonne, m/s.
    planet_loss_m_s: float


def figures(f: Flyby) -> FlybyFigures:
    """The page's numbers for one flight past; those of the way out hold for a probe that does not hit."""
    a, e, v = half_axis_km(f), eccentricity(f), f.speed_km_s
    angle = math.radians(f.angle_deg)
    out = angle + _side(f) * turn_rad(f)
    along = v * (math.cos(out) - math.cos(angle))
    nearest = a * (e - 1)
    hits = nearest < RADIUS_KM
    return FlybyFigures(
        hits=hits,
        before_km_s=math.hypot(PLANET_KM_S + v * math.cos(angle), v * math.sin(angle)),
        after_km_s=None if hits else math.hypot(PLANET_KM_S + v * math.cos(out), v * math.sin(out)),
        turn_deg=math.degrees(turn_rad(f)),
        nearest_km=nearest,
        nearest_km_s=math.sqrt(v**2 + 2 * GM_KM3_S2 / max(nearest, RADIUS_KM)),
        behind_deg=math.degrees(math.acos(max(-1.0, min(1.0, -math.cos(_nearest_rad(f)))))),
        along_km_s=along,
        change_km_s=2 * v / e,
        energy_mj_kg=PLANET_KM_S * along,
        planet_loss_m_s=PROBE_KG * along * 1000 / planet_kg(),
    )
