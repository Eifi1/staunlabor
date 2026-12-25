"""The maple seed that spins as it falls (the page ``mapleseed``): a wing with its weight at one end, sinking steadily
because it turns, beside the same wing sinking flat without turning, and how far the wind takes both.

**The steady fall** (:func:`figures`). D. Lentink and others ("Leading-edge vortices elevate lift of autorotating plant
seeds", Science 324, 1438, 2009) relate the sink speed to the weight on each square metre of the seed and a descent
factor, as G. J. Nave and others print it ("Wind dispersal of natural and biomimetic maple samaras", arXiv 2010.12553, eq.
(6)): ``v = √((W/S)/(0.61·DF))``, 0.61 being half the air's density. For Norway maple they found ``DF ≈ 3``, and for
natural and printed seeds together ``v/(RΩ)`` close to 0.4 (natural Norway maple alone: 1.10/3.20 m/s, a tip 2.9 times
as fast as the fall, with which this model would turn 12.3 instead of 10.5 times a second), ``R`` the way from the centre of mass, 28.5 % of the length from the heavy end,
to the tip.

**Why it turns** (:func:`along`). A strip of the wing ``r`` from the axis meets the air at ``√(v² + (Ωr)²)``, from below and
from ahead. Across that stream it is lifted (``C_L``), along it held back (``C_D``); the lift leans forward and pulls the
wing round. The wing is a rectangle as large as the seed from the axis to the tip, flat, with one ``C_L`` and one ``C_D``
everywhere. **Derived**: these two are not measured but follow from the two found numbers above, one turn that keeps its
speed at ``RΩ = 2.5·v`` and a braking of 3. Close to the axis the air drives the wing, further out it holds it back.

**The start** (:func:`start_curve`). The seed is let go at rest: ``m·dv/dt = m·g − T``, ``I·dΩ/dt = Q``, with the same two
coefficients, and the moment of inertia of a heavy point at one end of an even wing, whose shares follow from the centre
of mass. In the speeds' own units (``v/v_s``, ``z·g/v_s²``) every seed starts along one curve, worked out once by Runge
and Kutta. At first the wing meets the air broadside, where one coefficient is rough.

**Without turning** (:func:`flat_at`). The same weight on a flat plate of the same area square to the air, ``C_D = 1.28``
(NASA's "Shape Effects on Drag"). It is the page's comparison: a real seed held from turning would not stay flat, since its
weight is at one end.

**The wind.** ``d = C_w·u·t`` (their eq. (3)), with the mean windage 0.87 measured for natural Norway maple, one wind at every
height; the flat wing is given the same windage, which is the page's assumption.

**Left out**: the cone the wing draws, the seed's own downwash as a flow of its own (it is inside the two fitted
coefficients), how the wing's pitch sets itself, gusts and eddies. Loaded with wax, real seeds turned with a flatter cone and
sank far less faster than the square root says (B. M. Schaeffer and others, Communications Biology 7, 201, 2024); the
model has the square root.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

#: Twice the 0.61 of Lentink's formula, kg/m³, and the pull of the earth.
AIR_KG_M3 = 1.22
G_M_S2 = 9.81
#: Nave and others: the descent factor, the tip's speed over the sink speed (1/0.4), the centre of mass from the heavy end
#: as a share of the length, the windage.
DESCENT_FACTOR = 3.0
TIP_OVER_SINK = 2.5
CENTRE = 0.285
WINDAGE = 0.87
#: NASA's flat plate square to the stream.
PLATE_CD = 1.28

#: The start's steps and its end, in units of ``v_s/g``.
STEP = 0.01
END = 30.0
#: The seed has settled when speed and turning stay within so much of their steady values.
SETTLED = 0.05
#: Below this the wing's three sums are taken from their series: the closed forms lose their digits there.
SMALL = 0.05

#: What can be asked: lowest and highest.
MASS_MG = (30.0, 400.0)
AREA_CM2 = (2.0, 6.0)
LENGTH_CM = (4.5, 8.0)
HEIGHT_M = (1.0, 40.0)
WIND_M_S = (0.0, 10.0)


@dataclass(frozen=True)
class Seed:
    #: The whole seed, nut and wing: Norway maple's mean.
    mass_mg: float = 102.4
    #: Its area seen from above; with the mass it gives their 2.09 N/m².
    area_cm2: float = 4.8
    #: From the heavy end to the tip.
    length_cm: float = 5.65
    #: Where it is let go, above the ground.
    height_m: float = 18.0
    wind_m_s: float = 3.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.mass_mg, MASS_MG, "the seed weighs 30 to 400 mg"),
            (self.area_cm2, AREA_CM2, "its area is 2 to 6 square centimetres"),
            (self.length_cm, LENGTH_CM, "it is 4.5 to 8 cm long"),
            (self.height_m, HEIGHT_M, "it falls from 1 to 40 m"),
            (self.wind_m_s, WIND_M_S, "the wind blows at 0 to 10 m/s"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class SeedMoment:
    t_s: float
    #: How far it has fallen and how far the wind has taken it.
    fallen_m: float
    drift_m: float
    sink_m_s: float
    #: Turns a second; naught for the flat wing.
    turns_s: float


@dataclass(frozen=True)
class MapleseedFigures:
    #: The weight on each square metre of the seed.
    loading_n_m2: float
    #: The steady sink speed, turning and flat.
    sink_m_s: float
    flat_m_s: float
    turns_s: float
    tip_m_s: float
    #: The fastest it falls before the turning has caught it, and where and when it has settled.
    peak_m_s: float
    settled_m: float
    settled_s: float
    #: The whole fall and the way with the wind, turning and flat.
    time_s: float
    flat_time_s: float
    drift_m: float
    flat_drift_m: float
    #: The two coefficients of the wing, fitted.
    lift: float
    drag: float
    #: As a share of the way from the axis to the tip: so far out the air drives the wing.
    drives_to: float
    #: The outer half's share of the braking.
    outer_half: float
    #: So many times its own area a flat plate would need to brake as well.
    as_plate: float
    #: The seed's share of the circle its tip draws.
    of_circle: float


def _sums(a: float) -> tuple[float, float, float]:
    """``∫₀¹ sⁿ·√(1 + a²s²) ds`` for n = 0, 1, 2: the air's speed along the wing, ``a`` the tip's over the sink speed."""
    if a < SMALL:
        return 1 + a**2 / 6 - a**4 / 40, 1 / 2 + a**2 / 8 - a**4 / 48, 1 / 3 + a**2 / 10 - a**4 / 56
    root = math.sqrt(1 + a**2)
    arc = math.asinh(a)
    return (root + arc / a) / 2, (root**3 - 1) / (3 * a**2), (a * (1 + 2 * a**2) * root - arc) / (8 * a**3)


def coefficients() -> tuple[float, float]:
    """``C_L`` and ``C_D`` of the model wing: no torque at the found tip speed, and the found descent factor."""
    a = TIP_OVER_SINK
    s0, s1, s2 = _sums(a)
    glide = a * s2 / s1
    drag = DESCENT_FACTOR / (glide * a * s1 + s0)
    return glide * drag, drag


def along(share: float) -> tuple[float, float]:
    """At ``share`` of the way from the axis to the tip, in the steady fall: the braking there over its mean along the
    wing, and the turning force times its arm in the same unit (above naught it drives, below it holds back)."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a place on the wing is 0 to 1")
    lift, drag = coefficients()
    a = TIP_OVER_SINK * share
    air = math.sqrt(1 + a**2) / DESCENT_FACTOR
    return air * (lift * a + drag), share * air * (lift - drag * a)


def _outer_half() -> float:
    lift, drag = coefficients()
    s0, s1, _ = _sums(TIP_OVER_SINK / 2)
    # The inner half is a wing of half the length whose tip goes half as fast.
    return 1 - (lift * TIP_OVER_SINK * s1 / 4 + drag * s0 / 2) / DESCENT_FACTOR


def _rates(v: float, w: float) -> tuple[float, float]:
    """The start's right-hand side in its own units: ``v`` in steady sink speeds, ``w`` the tip's speed in the same."""
    if v <= 0:
        return 1.0, 0.0
    lift, drag = coefficients()
    s0, s1, s2 = _sums(w / v)
    # The moment of inertia over m·R²: a point at the heavy end, an even wing along the whole length.
    inertia = (2 * CENTRE / 3 - CENTRE**2) / (1 - CENTRE) ** 2
    brake = v * (lift * w * s1 + drag * v * s0) / DESCENT_FACTOR
    turn = v * (lift * v * s1 - drag * w * s2) / DESCENT_FACTOR
    return 1 - brake, turn / inertia


@lru_cache(maxsize=1)
def start_curve() -> tuple[tuple[float, float, float], ...]:
    """The fall from rest, one row every ``STEP``: the way, the sink speed and the tip's, in the seed's own units."""
    z = v = w = 0.0
    rows = [(z, v, w)]
    h = STEP
    for _ in range(round(END / STEP)):
        a1, b1 = _rates(v, w)
        a2, b2 = _rates(v + h * a1 / 2, w + h * b1 / 2)
        a3, b3 = _rates(v + h * a2 / 2, w + h * b2 / 2)
        a4, b4 = _rates(v + h * a3, w + h * b3)
        z += h * v + h**2 * (a1 + a2 + a3) / 6
        v += h * (a1 + 2 * a2 + 2 * a3 + a4) / 6
        w += h * (b1 + 2 * b2 + 2 * b3 + b4) / 6
        rows.append((z, v, w))
    return tuple(rows)


def _settled_row() -> int:
    """The first row from which speed and turning stay near their steady values."""
    rows = start_curve()
    row = len(rows) - 1
    while abs(rows[row][1] - 1) <= SETTLED and abs(rows[row][2] / TIP_OVER_SINK - 1) <= SETTLED:
        row -= 1
    return row + 1


def _loading(seed: Seed) -> float:
    return seed.mass_mg * 1e-6 * G_M_S2 / (seed.area_cm2 * 1e-4)


def _steady(seed: Seed, factor: float) -> float:
    """``√((W/S)/(½ρ·factor))``: the speed at which the air carries the weight."""
    return math.sqrt(_loading(seed) / (AIR_KG_M3 / 2 * factor))


def _radius_m(seed: Seed) -> float:
    return (1 - CENTRE) * seed.length_cm / 100


def _fall_time(seed: Seed) -> float:
    """When the turning seed reaches the ground: along the start's curve, past its end at the steady speed."""
    rows = start_curve()
    sink = _steady(seed, DESCENT_FACTOR)
    way = seed.height_m * G_M_S2 / sink**2
    low, high = 0, len(rows) - 1
    if way >= rows[high][0]:
        return (high * STEP + way - rows[high][0]) * sink / G_M_S2
    while high - low > 1:
        middle = (low + high) // 2
        if rows[middle][0] <= way:
            low = middle
        else:
            high = middle
    share = (way - rows[low][0]) / (rows[high][0] - rows[low][0])
    return (low + share) * STEP * sink / G_M_S2


def _flat_time(seed: Seed) -> float:
    """``z = (v²/g)·ln cosh(g·t/v)`` turned round, written so that a long fall does not overflow."""
    speed = _steady(seed, PLATE_CD)
    x = seed.height_m * G_M_S2 / speed**2
    return speed / G_M_S2 * (x + math.log1p(math.sqrt(-math.expm1(-2 * x))))


def _since(t_s: float) -> None:
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")


def spinning_at(seed: Seed, t_s: float) -> SeedMoment:
    """The turning seed ``t_s`` after it was let go; from the ground on, as it arrived."""
    _since(t_s)
    rows = start_curve()
    sink = _steady(seed, DESCENT_FACTOR)
    t = min(t_s, _fall_time(seed))
    at = t * G_M_S2 / sink / STEP
    row = min(math.floor(at), len(rows) - 2)
    share = min(at - row, 1.0)
    z, v, w = (a + share * (b - a) for a, b in zip(rows[row], rows[row + 1], strict=True))
    z += (at - row - share) * STEP
    return SeedMoment(
        t_s=t,
        fallen_m=min(seed.height_m, z * sink**2 / G_M_S2),
        drift_m=WINDAGE * seed.wind_m_s * t,
        sink_m_s=v * sink,
        turns_s=w * sink / _radius_m(seed) / (2 * math.pi),
    )


def flat_at(seed: Seed, t_s: float) -> SeedMoment:
    """The same wing flat and without turning, ``t_s`` after it was let go."""
    _since(t_s)
    speed = _steady(seed, PLATE_CD)
    t = min(t_s, _flat_time(seed))
    y = G_M_S2 * t / speed
    fallen = speed**2 / G_M_S2 * (y + math.log1p(math.exp(-2 * y)) - math.log(2))
    return SeedMoment(
        t_s=t,
        fallen_m=min(seed.height_m, max(0.0, fallen)),
        drift_m=WINDAGE * seed.wind_m_s * t,
        sink_m_s=speed * math.tanh(y),
        turns_s=0.0,
    )


def figures(seed: Seed) -> MapleseedFigures:
    """The page's numbers for one seed."""
    rows = start_curve()
    sink = _steady(seed, DESCENT_FACTOR)
    radius = _radius_m(seed)
    settled = _settled_row()
    lift, drag = coefficients()
    time, flat_time = _fall_time(seed), _flat_time(seed)
    return MapleseedFigures(
        loading_n_m2=_loading(seed),
        sink_m_s=sink,
        flat_m_s=_steady(seed, PLATE_CD),
        turns_s=TIP_OVER_SINK * sink / radius / (2 * math.pi),
        tip_m_s=TIP_OVER_SINK * sink,
        peak_m_s=max(v for _, v, _ in rows) * sink,
        settled_m=rows[settled][0] * sink**2 / G_M_S2,
        settled_s=settled * STEP * sink / G_M_S2,
        time_s=time,
        flat_time_s=flat_time,
        drift_m=WINDAGE * seed.wind_m_s * time,
        flat_drift_m=WINDAGE * seed.wind_m_s * flat_time,
        lift=lift,
        drag=drag,
        drives_to=lift / drag / TIP_OVER_SINK,
        outer_half=_outer_half(),
        as_plate=DESCENT_FACTOR / PLATE_CD,
        of_circle=seed.area_cm2 * 1e-4 / (math.pi * radius**2),
    )
