"""Floating on air: a flat disc on a table that blows air through its holes,
what lifts it, how high it floats and how far it glides once pushed.

The exhibit is a table whose top is full of small holes with air blown up
through them, as on an air-hockey table. A disc laid on it is lifted when the
pressure under it carries its weight; pushed, it glides with next to no
friction. The model follows one disc, round, flat, lying level.

**What lifts** (:func:`cushion_pa`). The air under the disc presses up with
its mean pressure over its area; it floats when that carries its weight,
``p = m·g/A``: Leishman's plenum hovercraft, "Δp_c = W/A_c" (*Introduction to
Aerospace Flight Vehicles*, ERAU, "Ground Effect Vehicles", eq. 6). Only the
weight per area counts: a sheet of office paper, 80 g/m² (Wikipedia's
"Grammage"), needs 0.78 Pa. The table can give no more than the pressure in
its box under the holes, ``p_s``: a disc that needs more lies on the table.

**The table's air** (:func:`feed_m_s`). Each hole lets air through as an
orifice, ``C_d·a·√(2Δp/ρ)`` (Wikipedia's "Discharge coefficient"), with
``C_d = 0.61``, a sharp-edged hole's ("around 0.6 to 0.63", "Orifice plate");
the holes 1.5 mm across, one every 25 mm in a square grid (assumed), so the
open share of the table is ``φ = π·d²/(4·s²)`` = 0.28 %. Under the disc the
air comes in evenly at ``q = φ·C_d·√(2(p_s − p)/ρ)`` (a speed: cubic metres a
second per square metre), the pressure taken at its mean ``p``.

**How high it floats** (:func:`gap_m`). The air leaves under the rim through
the gap ``h``; two losses in a row hold the pressure up. Through the thin
film, the flow of each ring outwards is plane Poiseuille flow, ``Q = G·h³/(12μ)``
per metre of width (Wikipedia's "Hagen–Poiseuille equation", §Plane
Poiseuille flow): with the air ``q·r/2`` a metre crossing the ring at ``r``
the pressure falls as ``3μq(R² − r²)/h³`` from the middle, ``3μqR²/(2h³)`` on
the mean. At the rim the air leaves with the speed ``V = Q/(2πR·h)``, the
pressure Bernoulli's ``ρV²/2`` (Leishman's eq. 9, "V_c = √(2Δp_c/ϱ)", taken as
at a hovercraft's skirt). So ``m·g/A = ρV²/2 + 3μqR²/(2h³)``, ``Q = q·π·R²``:
derived, the two losses added; solved for ``h`` by halving. On the page's puck
the film holds 97 % of the pressure, under the paper 69 %.

**The glide** (:func:`glide_m`). Pushed with ``v₀``, the floating disc is
braked by the film's shear, ``μ·v/h`` over its area (Couette flow, "the shear
stress is the product of this expression [U/h] and the (constant) fluid
viscosity"), and by the air in front of its rim, ``ρ·c_d·A_f·v²/2`` with
``A_f = D·t`` and ``c_d = 1`` ("a bluff body will have a c_d of approximately
1", Wikipedia's "Drag equation"). So ``m·dv/dt = −k·v − c·v²``, solved in
closed form: ``v = k·v₀·E/(k + c·v₀·(1 − E))``, ``E = e^(−k·t/m)``,
``x = (m/c)·ln(1 + (c·v₀/k)·(1 − E))``, on for ever to
``x∞ = (m/c)·ln(1 + c·v₀/k)``. On the bare table it slides with kinetic
friction ``μ_k = 0.3`` ("between 0.3 and 0.6", Wikipedia's "Friction") and
stops after ``v₀²/(2μ_k·g)`` (Wikipedia's "Braking distance").

**The air** at 20 °C: 1.2041 kg/m³ (Wikipedia's "Density of air") and
``η = 2.791·10⁻⁷·T^0.7355`` Pa·s = 18.2 µPa·s (Wikipedia's "Viscosity", §Air).

**The page's puck** (:class:`Disc`). 6 cm across, 15 g, 5 mm thick, on the
table at 150 Pa: it needs 52.0 Pa, floats 0.22 mm high on 3.7 litres of air a
minute, and pushed at 1 m/s glides 47.5 m on an endless level table, where on
the bare table it stops after 17 cm.

**What it leaves out.** The air the table feeds under the moving disc must be
brought to its speed: a hovercraft's momentum drag, at most ``ṁ·v``
(Leishman's eq. 40, "an order-of-magnitude estimate"); for the page's puck the
glide would be at most 20 % shorter, for the paper, light, wide and fed much
air, 84 %: there the figure is too long. The holes one by one (the feed spread
evenly: a disc that covers few holes is fed unevenly), and the pressure under
the middle above the table's own, where its holes then feed less. The table
level and flat (a slope of 1.6 mm a metre pulls on the puck as hard as its
film brakes it at 1 m/s), the disc flat and level, never tipping or turning;
the rails at the table's ends; the air's weight and the disc's buoyancy; how
quickly the cushion forms.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity.
G = 9.80665
#: The room: 20 °C; dry air there at 101.325 kPa (Wikipedia, "Density of air").
ROOM_K = 293.15
AIR_KG_M3 = 1.2041
#: Air's viscosity by Wikipedia's formula for −20 °C to 400 °C, at the room's temperature.
AIR_PA_S = 2.791e-7 * ROOM_K**0.7355
#: The table's holes: across, apart in a square grid (both assumed), and a
#: sharp-edged orifice's discharge coefficient.
HOLE_M = 0.0015
PITCH_M = 0.025
HOLE_CD = 0.61
#: The bare table's kinetic friction, and the drag coefficient of the rim in front.
FRICTION = 0.3
FRONT_CD = 1.0
#: Office paper's 80 g a square metre.
PAPER_KG_M2 = 0.080

#: The bounds of the engine's discs and tables.
LEAST_DIAMETER_M = 0.01
MOST_DIAMETER_M = 0.5
LEAST_MASS_KG = 1e-4
MOST_MASS_KG = 2.0
LEAST_THICKNESS_M = 5e-5
MOST_THICKNESS_M = 0.05
LEAST_SUPPLY_PA = 1.0
MOST_SUPPLY_PA = 2000.0
MOST_PUSH_M_S = 5.0

#: The page's start: the table's pressure and the push.
START_SUPPLY_PA = 150.0
START_PUSH_M_S = 1.0


@dataclass(frozen=True)
class Disc:
    #: D: across.
    diameter_m: float = 0.06
    #: m.
    mass_kg: float = 0.015
    #: t: how thick its rim is, which the air in front meets.
    thickness_m: float = 0.005

    def __post_init__(self) -> None:
        if not (math.isfinite(self.diameter_m) and LEAST_DIAMETER_M <= self.diameter_m <= MOST_DIAMETER_M):
            raise ValueError("a disc is 1 cm to 50 cm across")
        if not (math.isfinite(self.mass_kg) and LEAST_MASS_KG <= self.mass_kg <= MOST_MASS_KG):
            raise ValueError("a disc weighs 0.1 g to 2 kg")
        if not (math.isfinite(self.thickness_m) and LEAST_THICKNESS_M <= self.thickness_m <= MOST_THICKNESS_M):
            raise ValueError("a disc is 0.05 mm to 5 cm thick")


#: The page's three: a round sheet of office paper as large as an A4 sheet's
#: sixteenth of a square metre, near enough; the puck; a coin-like metal disc.
PAPER = Disc(diameter_m=0.28, mass_kg=PAPER_KG_M2 * math.pi * 0.14**2, thickness_m=1e-4)
PUCK = Disc()
COIN = Disc(diameter_m=0.031, mass_kg=0.013, thickness_m=0.0023)


def _supply(supply_pa: float) -> None:
    if not (math.isfinite(supply_pa) and LEAST_SUPPLY_PA <= supply_pa <= MOST_SUPPLY_PA):
        raise ValueError("the table blows with 1 to 2000 Pa")


def _push(push_m_s: float) -> None:
    if not (math.isfinite(push_m_s) and 0 <= push_m_s <= MOST_PUSH_M_S):
        raise ValueError("a push is naught to 5 m/s")


def _time(t_s: float) -> None:
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time runs from naught on")


def area_m2(d: Disc) -> float:
    """``A = π·D²/4``."""
    return math.pi * d.diameter_m**2 / 4


def rim_m(d: Disc) -> float:
    """``P = π·D``: the rim the air leaves under."""
    return math.pi * d.diameter_m


def front_m2(d: Disc) -> float:
    """``A_f = D·t``: the disc seen from the way it glides."""
    return d.diameter_m * d.thickness_m


def cushion_pa(d: Disc) -> float:
    """``p = m·g/A``: the mean pressure under the disc that carries it."""
    return d.mass_kg * G / area_m2(d)


def lifts(d: Disc, supply_pa: float) -> bool:
    """Whether the table's pressure is more than the disc needs."""
    _supply(supply_pa)
    return cushion_pa(d) < supply_pa


def open_share() -> float:
    """``φ = π·d²/(4·s²)``: the share of the table that is hole."""
    return math.pi * HOLE_M**2 / (4 * PITCH_M**2)


def feed_m_s(supply_pa: float, cushion: float) -> float:
    """``q = φ·C_d·√(2(p_s − p)/ρ)``: the air the holes let in under a cushion
    at ``cushion`` pascals, cubic metres a second for each square metre;
    naught where the cushion is as high as the table's pressure."""
    _supply(supply_pa)
    if not (math.isfinite(cushion) and cushion >= 0):
        raise ValueError("a cushion's pressure is naught or more")
    if cushion >= supply_pa:
        return 0.0
    return open_share() * HOLE_CD * math.sqrt(2 * (supply_pa - cushion) / AIR_KG_M3)


def flow_m3_s(d: Disc, supply_pa: float) -> float:
    """``Q = q·A``: the air under the disc, all of which leaves under its rim."""
    return feed_m_s(supply_pa, cushion_pa(d)) * area_m2(d)


def _losses(d: Disc, supply_pa: float) -> tuple[float, float]:
    """The two losses' factors, ``ρV²/2 = a/h²`` and ``3μqR²/(2h³) = b/h³``."""
    q = feed_m_s(supply_pa, cushion_pa(d))
    radius = d.diameter_m / 2
    a = AIR_KG_M3 / 2 * (q * area_m2(d) / rim_m(d)) ** 2
    b = 1.5 * AIR_PA_S * q * radius**2
    return a, b


def gap_m(d: Disc, supply_pa: float) -> float:
    """``h`` with ``m·g/A = ρV²/2 + 3μqR²/(2h³)``, ``V = Q/(π·D·h)``: how high
    the disc floats; naught where it does not lift. Both losses fall as ``h``
    grows, so the root is the only one: found by halving between where each
    loss alone would carry the disc and where each carries half of it, until
    the bracket cannot be halved."""
    if not lifts(d, supply_pa):
        return 0.0
    p = cushion_pa(d)
    a, b = _losses(d, supply_pa)
    inertial, viscous = math.sqrt(a / p), (b / p) ** (1 / 3)
    lo, hi = max(inertial, viscous), max(math.sqrt(2) * inertial, 2 ** (1 / 3) * viscous)
    while True:
        mid = (lo + hi) / 2
        if mid <= lo or mid >= hi:
            return hi
        if a / mid**2 + b / mid**3 > p:
            lo = mid
        else:
            hi = mid


def rim_speed_m_s(d: Disc, supply_pa: float) -> float:
    """``V = Q/(π·D·h)``: how fast the air leaves under the rim; naught where it lies."""
    h = gap_m(d, supply_pa)
    return 0.0 if h == 0 else flow_m3_s(d, supply_pa) / (rim_m(d) * h)


def exit_pa(d: Disc, supply_pa: float) -> float:
    """``ρV²/2``: the share of the pressure that speeds the air up at the rim."""
    return AIR_KG_M3 / 2 * rim_speed_m_s(d, supply_pa) ** 2


def film_pa(d: Disc, supply_pa: float) -> float:
    """``3μqR²/(2h³)``: the share the film's friction holds, on the mean."""
    h = gap_m(d, supply_pa)
    if h == 0:
        return 0.0
    _, b = _losses(d, supply_pa)
    return b / h**3


def pressure_pa(d: Disc, supply_pa: float, share: float) -> float:
    """``ρV²/2 + 3μq(R² − r²)/h³``: the pressure under the disc ``share`` of
    its radius from the middle; naught where it lies."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("a place under the disc is naught to its rim")
    h = gap_m(d, supply_pa)
    if h == 0:
        return 0.0
    q = feed_m_s(supply_pa, cushion_pa(d))
    radius = d.diameter_m / 2
    return exit_pa(d, supply_pa) + 3 * AIR_PA_S * q * radius**2 * (1 - share**2) / h**3


def film_n_s_m(d: Disc, supply_pa: float) -> float:
    """``k = μ·A/h``: the film's drag a metre a second; naught where it lies."""
    h = gap_m(d, supply_pa)
    return 0.0 if h == 0 else AIR_PA_S * area_m2(d) / h


def front_kg_m(d: Disc) -> float:
    """``c = ρ·c_d·A_f/2``: the air in front's drag over the speed squared."""
    return AIR_KG_M3 * FRONT_CD * front_m2(d) / 2


def momentum_kg_s(d: Disc, supply_pa: float) -> float:
    """``ṁ = ρ·Q``: Leishman's momentum drag over the speed, which the model
    leaves out; the figure says how much it could take."""
    return AIR_KG_M3 * flow_m3_s(d, supply_pa)


def _glide_parts(d: Disc, supply_pa: float, push_m_s: float, t_s: float) -> tuple[float, float, float, float]:
    _push(push_m_s)
    _time(t_s)
    k, c = film_n_s_m(d, supply_pa), front_kg_m(d)
    # 1 − e^(−k·t/m), written so it keeps its digits for a short time.
    gone = -math.expm1(-k * t_s / d.mass_kg)
    return k, c, gone, 1 - gone


def glide_speed_m_s(d: Disc, supply_pa: float, push_m_s: float, t_s: float) -> float:
    """``v = k·v₀·E/(k + c·v₀·(1 − E))``, ``E = e^(−k·t/m)``: the floating
    disc's speed ``t_s`` after the push. It must float."""
    if not lifts(d, supply_pa):
        raise ValueError("only a floating disc glides")
    k, c, gone, left = _glide_parts(d, supply_pa, push_m_s, t_s)
    return k * push_m_s * left / (k + c * push_m_s * gone)


def glide_m(d: Disc, supply_pa: float, push_m_s: float, t_s: float) -> float:
    """``x = (m/c)·ln(1 + (c·v₀/k)·(1 − E))``: how far it has glided."""
    if not lifts(d, supply_pa):
        raise ValueError("only a floating disc glides")
    k, c, gone, _ = _glide_parts(d, supply_pa, push_m_s, t_s)
    return d.mass_kg / c * math.log1p(c * push_m_s / k * gone)


def glide_total_m(d: Disc, supply_pa: float, push_m_s: float) -> float:
    """``x∞ = (m/c)·ln(1 + c·v₀/k)``: how far it glides in all, on an endless level table."""
    if not lifts(d, supply_pa):
        raise ValueError("only a floating disc glides")
    _push(push_m_s)
    k, c = film_n_s_m(d, supply_pa), front_kg_m(d)
    return d.mass_kg / c * math.log1p(c * push_m_s / k)


def tau_s(d: Disc, supply_pa: float) -> float:
    """``τ = m/k``: the film alone would take the speed to ``1/e`` in this time."""
    if not lifts(d, supply_pa):
        raise ValueError("only a floating disc glides")
    return d.mass_kg / film_n_s_m(d, supply_pa)


def tenth_s(d: Disc, supply_pa: float, push_m_s: float) -> float:
    """When the floating disc is down to a tenth of its push:
    ``E = (k + c·v₀)/(10k + c·v₀)``, ``t = −(m/k)·ln E``; naught without a push."""
    if not lifts(d, supply_pa):
        raise ValueError("only a floating disc glides")
    _push(push_m_s)
    k, c = film_n_s_m(d, supply_pa), front_kg_m(d)
    return -d.mass_kg / k * math.log((k + c * push_m_s) / (10 * k + c * push_m_s)) if push_m_s > 0 else 0.0


def slide_m(push_m_s: float) -> float:
    """``v₀²/(2μ_k·g)``: where it stops on the bare table."""
    _push(push_m_s)
    return push_m_s**2 / (2 * FRICTION * G)


def slide_s(push_m_s: float) -> float:
    """``v₀/(μ_k·g)``: when it stops there."""
    _push(push_m_s)
    return push_m_s / (FRICTION * G)


@dataclass(frozen=True)
class Motion:
    x_m: float
    v_m_s: float


def slide_at(push_m_s: float, t_s: float) -> Motion:
    """On the bare table: ``x = v₀t − μ_k·g·t²/2`` and ``v = v₀ − μ_k·g·t`` until it stops."""
    _time(t_s)
    stop = slide_s(push_m_s)
    if t_s >= stop:
        return Motion(x_m=slide_m(push_m_s), v_m_s=0.0)
    return Motion(x_m=push_m_s * t_s - FRICTION * G * t_s**2 / 2, v_m_s=push_m_s - FRICTION * G * t_s)


def motion(d: Disc, supply_pa: float, push_m_s: float, t_s: float) -> Motion:
    """The disc ``t_s`` after the push: gliding where it floats, sliding where it lies."""
    if not lifts(d, supply_pa):
        return slide_at(push_m_s, t_s)
    return Motion(
        x_m=glide_m(d, supply_pa, push_m_s, t_s),
        v_m_s=glide_speed_m_s(d, supply_pa, push_m_s, t_s),
    )


@dataclass(frozen=True)
class Drags:
    #: At one speed: the film's, the air in front's, both, and the bare table's friction.
    film_n: float
    front_n: float
    cushion_n: float
    friction_n: float


def drags(d: Disc, supply_pa: float, speed_m_s: float) -> Drags:
    """The forces that brake the disc at ``speed_m_s``: floating, and on the bare table."""
    if not (math.isfinite(speed_m_s) and speed_m_s >= 0):
        raise ValueError("a speed is naught or more")
    film = film_n_s_m(d, supply_pa) * speed_m_s
    front = front_kg_m(d) * speed_m_s**2
    return Drags(film_n=film, front_n=front, cushion_n=film + front, friction_n=FRICTION * d.mass_kg * G)


@dataclass(frozen=True)
class HoverFigures:
    #: p, what the disc needs, and whether the table's pressure carries it.
    cushion_pa: float
    lifts: bool
    #: The air under it: in from the holes (q), in all (Q, litres a minute), out at the rim (V).
    feed_m_s: float
    flow_l_min: float
    rim_speed_m_s: float
    #: h, and the pressure's two shares: the rim's and the film's.
    gap_m: float
    exit_pa: float
    film_pa: float
    #: The glide: τ, how far in all, when down to a tenth; None where it lies.
    tau_s: float | None
    glide_m: float | None
    tenth_s: float | None
    #: On the bare table: how far, how long.
    slide_m: float
    slide_s: float
    #: At the push's speed: the cushion's drag, the friction, and how many times weaker the first is.
    cushion_n: float
    friction_n: float
    weaker: float | None
    #: The momentum drag left out, ``ṁ·v`` at the push, and how much shorter the glide would be with it.
    momentum_n: float
    shorter: float | None


def _shorter(d: Disc, supply_pa: float, push_m_s: float) -> float | None:
    """How much shorter the glide would be with Leishman's ``ṁ·v`` added to the film's drag."""
    if push_m_s == 0:
        return None
    k, c, mdot = film_n_s_m(d, supply_pa), front_kg_m(d), momentum_kg_s(d, supply_pa)
    with_it = d.mass_kg / c * math.log1p(c * push_m_s / (k + mdot))
    return 1 - with_it / glide_total_m(d, supply_pa, push_m_s)


def figures(d: Disc, supply_pa: float, push_m_s: float) -> HoverFigures:
    """The page's numbers for ``d`` on the table at ``supply_pa``, pushed at ``push_m_s``."""
    _push(push_m_s)
    floats = lifts(d, supply_pa)
    at_push = drags(d, supply_pa, push_m_s)
    return HoverFigures(
        cushion_pa=cushion_pa(d),
        lifts=floats,
        feed_m_s=feed_m_s(supply_pa, cushion_pa(d)),
        flow_l_min=flow_m3_s(d, supply_pa) * 60_000,
        rim_speed_m_s=rim_speed_m_s(d, supply_pa),
        gap_m=gap_m(d, supply_pa),
        exit_pa=exit_pa(d, supply_pa),
        film_pa=film_pa(d, supply_pa),
        tau_s=tau_s(d, supply_pa) if floats else None,
        glide_m=glide_total_m(d, supply_pa, push_m_s) if floats else None,
        tenth_s=tenth_s(d, supply_pa, push_m_s) if floats else None,
        slide_m=slide_m(push_m_s),
        slide_s=slide_s(push_m_s),
        cushion_n=at_push.cushion_n,
        friction_n=at_push.friction_n,
        weaker=at_push.friction_n / at_push.cushion_n if floats and push_m_s > 0 else None,
        momentum_n=momentum_kg_s(d, supply_pa) * push_m_s,
        shorter=_shorter(d, supply_pa, push_m_s) if floats else None,
    )
