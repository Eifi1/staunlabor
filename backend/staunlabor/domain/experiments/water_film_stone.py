"""The stone on a film of water: a column of granite, tonnes heavy, standing on a
film of water pumped in under it; one hand turns it, and it runs on for a long
time after the hand lets go.

**The bearing.** The column stands on a plinth with a shallow pocket in the
middle of its top; a pump presses water into the pocket, and the water flows
out between the column's flat foot and the plinth's rim, the land, and spills
over the edge. This is a hydrostatic thrust bearing with a circular step pad,
and the engine takes its formulas from Hamrock, *Fundamentals of Fluid Film
Lubrication* (NASA Reference Publication 1255, 1991), chapter 14. In the pocket
the pressure is ``p_r`` all over (the pocket is deep against the film); over the
land Reynolds' equation for a film of one thickness ``h`` gives
``p = p_r·ln(R/r)/ln(R/r_i)`` (eq. 14-2), falling to the air's at the edge. Its
force on the foot is the weight, ``W = π·p_r·(R² − r_i²)/(2·ln(R/r_i))``
(eq. 14-6): this fixes the pocket's pressure, whatever the water or the pump.
The flow through the film, ``Q = π·h³·p_r/(6·η·ln(R/r_i))`` (eq. 14-5), fixes
the film's thickness: the pump sets ``Q``, and the film settles where the water
it pushes out carries the weight. A heavier stone on the same pump thins its
film as the cube root, "self-compensating" (Hamrock's words). To lift the stone
off the plinth at first, before any water flows, the pocket's pressure alone
must carry it, ``p_r·π·r_i² = W`` (Hamrock's "lift-off"). The pump's power is
``p_r·Q`` (eq. 14-9); for a film of a given thickness it is least with a pocket
of 0.53 of the radius (Hamrock, :func:`best_pocket`), the page's. (At a given
flow a wider pocket only lowers the pressure; the film then thins.)

**The turning.** Turning, the foot drags the film along; the water's speed
grows straight across the film, from naught at the plinth to ``ω·r`` at the
foot, and its shear holds the stone back with ``T = π·η·ω·(R⁴ − r_i⁴)/(2·h)``
(Hamrock's eq. 14-7; the pocket, deep, adds next to nothing). Snoeijer and van
der Weele (*Am. J. Phys.* 82, 1029, 2014) work the same drag out for a granite
wheel on a film and set it against the stone's moment of inertia,
``T = I·dω/dt`` (their eq. 35), so the turning dies away exponentially. The
column is a solid cylinder of granite as wide as its foot, ``I = M·R²/2`` (their
eq. 35 again), its height what the mass needs at their 2750 kg/m³. A hand
pushing at the rim with ``F`` adds ``F·R``: ``I·dω/dt = F·R − c·ω``, ``c`` the
drag per unit of turning (:func:`spin`; derived: the sources have the drag
alone). Water as Snoeijer and van der Weele take it, 1.00 mPa·s and 1000 kg/m³.

**Without water** the foot rests on the land, pressed evenly, and stone on
stone holds it with the friction of a collar bearing,
``M = (2/3)·f·W·(R³ − r_i³)/(R² − r_i²)`` (Mechanics Map, "Disc Friction"), with
granite's ``f ≈ 0.6`` (Snoeijer and van der Weele). A hand that pushes with less
moves nothing; a stone turning when the pump stops is held back by that torque,
less the hand's, until it stands (:func:`spin`).

**The page's stone** (:class:`Stone`): 8 tonnes, like the museum's stele, on a
foot of 0.5 m radius with a pocket of 0.53 of it; 20 L/min (assumed: no source
gives a stele's pump); a hand pushing with 100 N for five seconds (assumed).

**What it leaves out.** The water's inertia: the film's water slows as it
spreads, and Bernoulli's suction pulls the stone down a little; Snoeijer and van
der Weele quote Armengol et al.'s correction for a flow between two discs (their
eq. 31), and integrated over the pocket and the land it takes
``27·ρ·Q²·ln(R/r_i)/(70·π·h²)`` of the weight's carrying (derived; a figure
only, :func:`suction_share`, under a percent on the page's stone). The water
leaving the edge with some of the turning, and the outflow's asymmetry it
brings, which Snoeijer and van der Weele leave aside too. The pocket's own drag,
the air's on the column's sides, a foot not quite flat or level, a pin that
keeps the column centred, the film's draining when the pump stops (the stone is
set down at once). Static and sliding friction are taken as one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Granite's density, kg/m³; water's viscosity, Pa·s, and density, kg/m³; granite
#: on granite's friction (all four Snoeijer and van der Weele's).
GRANITE_KG_M3 = 2750.0
WATER_PA_S = 1.00e-3
WATER_KG_M3 = 1000.0
FRICTION = 0.6

#: How long the hand pushes at each push, s (the page's assumption).
PUSH_S = 5.0

#: The engine's bounds: the stone's mass, kg; its foot's radius, m; the pocket's
#: radius as a share of it; the pump's flow, L/min (naught: the pump is off); the
#: hand's push at the rim, N.
MASS_KG = (500.0, 30_000.0)
RADIUS_M = (0.2, 1.5)
POCKET = (0.1, 0.9)
FLOW_L_MIN = (0.0, 120.0)
FORCE_N = (0.0, 1000.0)


@dataclass(frozen=True)
class Stone:
    """The stone, its pump and the hand that pushes it, as the page starts them."""

    #: M: the column's mass.
    mass_kg: float = 8000.0
    #: R: its foot's radius, the column's too.
    radius_m: float = 0.5
    #: r_i/R: the pocket's radius as a share of the foot's.
    pocket: float = 0.53
    #: Q: what the pump presses into the pocket; naught: the pump is off.
    flow_l_min: float = 20.0
    #: F: the hand's push at the rim, along it.
    force_n: float = 100.0

    def __post_init__(self) -> None:
        _within(self.mass_kg, MASS_KG, "the stone is 500 kg to 30 tonnes")
        _within(self.radius_m, RADIUS_M, "the foot's radius is 0.2 to 1.5 m")
        _within(self.pocket, POCKET, "the pocket is a tenth to nine tenths of the foot's radius")
        _within(self.flow_l_min, FLOW_L_MIN, "the pump presses naught to 120 L/min")
        _within(self.force_n, FORCE_N, "the hand pushes with naught to 1000 N")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Spin:
    """The stone some seconds on: how fast it turns, rad/s, and how far it turned, rad."""

    omega_rad_s: float
    angle_rad: float


def floats(stone: Stone) -> bool:
    """Whether water carries the stone: whenever the pump runs, however little
    it presses (Snoeijer and van der Weele: "As long as Q_in is positive")."""
    return stone.flow_l_min > 0


def weight_n(stone: Stone) -> float:
    """``W = M·g``."""
    return stone.mass_kg * G


def _inner_m(stone: Stone) -> float:
    return stone.pocket * stone.radius_m


def _log(stone: Stone) -> float:
    """``ln(R/r_i)``."""
    return math.log(1 / stone.pocket)


def _flow_m3_s(stone: Stone) -> float:
    return stone.flow_l_min / 60_000


def carry_pa(stone: Stone) -> float:
    """``p_r = 2·W·ln(R/r_i)/(π·(R² − r_i²))``: the pocket's pressure that
    carries the stone (Hamrock's eq. 14-6), whatever the flow."""
    r, ri = stone.radius_m, _inner_m(stone)
    return 2 * weight_n(stone) * _log(stone) / (math.pi * (r * r - ri * ri))


def lift_pa(stone: Stone) -> float:
    """``W/(π·r_i²)``: the pocket's pressure that first lifts the stone off the
    plinth, before any water flows under the land."""
    return weight_n(stone) / (math.pi * _inner_m(stone) ** 2)


def pressure_pa(stone: Stone, r_m: float) -> float:
    """The water's pressure over the air's under the foot at ``r_m`` from the
    middle: ``p_r`` in the pocket, ``p_r·ln(R/r)/ln(R/r_i)`` over the land
    (Hamrock's eq. 14-2); naught where the pump is off."""
    if not (math.isfinite(r_m) and 0 <= r_m <= stone.radius_m):
        raise ValueError("a point under the foot is naught to its radius from the middle")
    if not floats(stone):
        return 0.0
    if r_m <= _inner_m(stone):
        return carry_pa(stone)
    return carry_pa(stone) * math.log(stone.radius_m / r_m) / _log(stone)


def film_m(stone: Stone) -> float | None:
    """``h = (6·η·Q·ln(R/r_i)/(π·p_r))^(1/3)``: the film the pump's flow keeps
    (Hamrock's eq. 14-5); none where the pump is off."""
    if not floats(stone):
        return None
    return (6 * WATER_PA_S * _flow_m3_s(stone) * _log(stone) / (math.pi * carry_pa(stone))) ** (1 / 3)


def drag_n_m_s(stone: Stone) -> float | None:
    """``c = π·η·(R⁴ − r_i⁴)/(2·h)``: the film's torque per unit of turning,
    N·m per rad/s (Hamrock's eq. 14-7); none where the pump is off."""
    h = film_m(stone)
    if h is None:
        return None
    return math.pi * WATER_PA_S * (stone.radius_m**4 - _inner_m(stone) ** 4) / (2 * h)


def hold_n(stone: Stone, rim_m_s: float) -> float | None:
    """``c·v/R²``: the force at the rim the film holds the stone back with while
    the rim moves at ``rim_m_s``; none where the pump is off."""
    if not (math.isfinite(rim_m_s) and rim_m_s >= 0):
        raise ValueError("the rim moves one way, at naught or more")
    c = drag_n_m_s(stone)
    return None if c is None else c * rim_m_s / stone.radius_m**2


def inertia_kg_m2(stone: Stone) -> float:
    """``I = M·R²/2``: a solid cylinder about its axis."""
    return stone.mass_kg * stone.radius_m**2 / 2


def tau_s(stone: Stone) -> float | None:
    """``τ = I/c``: how long the turning takes to fall to 1/e; none without water."""
    c = drag_n_m_s(stone)
    return None if c is None else inertia_kg_m2(stone) / c


def height_m(stone: Stone) -> float:
    """``M/(ρ·π·R²)``: how tall the granite column of that mass and foot stands."""
    return stone.mass_kg / (GRANITE_KG_M3 * math.pi * stone.radius_m**2)


def dry_n_m(stone: Stone) -> float:
    """``(2/3)·f·W·(R³ − r_i³)/(R² − r_i²)``: stone on stone, the land pressed
    evenly, the torque friction holds it with (Mechanics Map's collar bearing)."""
    r, ri = stone.radius_m, _inner_m(stone)
    return 2 / 3 * FRICTION * weight_n(stone) * (r**3 - ri**3) / (r * r - ri * ri)


def pump_w(stone: Stone) -> float:
    """``p_r·Q``: the power the pump gives the water (Hamrock's eq. 14-9)."""
    return carry_pa(stone) * _flow_m3_s(stone) if floats(stone) else 0.0


def suction_share(stone: Stone) -> float | None:
    """``27·ρ·Q²·ln(R/r_i)/(70·π·h²·W)``: the share of the weight the water's
    inertia would take back, Armengol et al.'s correction (as Snoeijer and van
    der Weele's eq. 31 quotes it) over the land, with the pocket at the land's
    inner pressure; left out of the model, a figure of how little it leaves out."""
    h = film_m(stone)
    if h is None:
        return None
    pull = 27 * WATER_KG_M3 * _flow_m3_s(stone) ** 2 * _log(stone) / (70 * math.pi * h * h)
    return pull / weight_n(stone)


def best_pocket() -> float:
    """The pocket, as a share of the foot's radius, for which the pump's power
    is least at a given weight and film: ``ln(R/r_i) = (R²/r_i² − 1)/4``
    (Hamrock), by halving the bounds' bracket to the last bit."""
    lo, hi = POCKET

    def past(x: float) -> bool:
        # A small pocket's logarithm is the smaller side; past the best, the larger.
        return math.log(1 / x) > (1 / (x * x) - 1) / 4

    for _ in range(200):
        mid = (lo + hi) / 2
        if past(mid):
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


def _film_spin(stone: Stone, c: float, omega: float, pushing: bool, t_s: float) -> Spin:
    """``I·dω/dt = F·R − c·ω`` solved: towards ``ω_∞ = F·R/c`` with ``τ = I/c``."""
    tau = inertia_kg_m2(stone) / c
    top = stone.force_n * stone.radius_m / c if pushing else 0.0
    fade = math.exp(-t_s / tau)
    turned = top * t_s + (omega - top) * tau * (1 - fade)
    return Spin(omega_rad_s=top + (omega - top) * fade, angle_rad=turned)


def _dry_spin(stone: Stone, omega: float, pushing: bool, t_s: float) -> Spin:
    """Stone on stone: friction holds it at rest against a push that is less;
    a stone that turns or a push that is more meets the same torque turning."""
    hand = stone.force_n * stone.radius_m if pushing else 0.0
    rate = (hand - dry_n_m(stone)) / inertia_kg_m2(stone)
    if omega == 0 and rate <= 0:
        return Spin(omega_rad_s=0.0, angle_rad=0.0)
    # Slowing, it stops where the speed reaches naught, and stays.
    moving = t_s if rate >= 0 else min(t_s, -omega / rate)
    return Spin(omega_rad_s=omega + rate * moving, angle_rad=omega * moving + rate * moving**2 / 2)


def spin(stone: Stone, omega_rad_s: float, pushing: bool, t_s: float) -> Spin:
    """The stone ``t_s`` seconds after it turned at ``omega_rad_s``, the hand
    pushing it all that while or not: on water ``I·dω/dt = F·R − c·ω``, on
    stone against friction. The hand pushes one way, so the stone never turns
    back."""
    if not (math.isfinite(omega_rad_s) and omega_rad_s >= 0):
        raise ValueError("the stone turns one way, at naught or more")
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a moment is naught or more seconds on")
    c = drag_n_m_s(stone)
    if c is not None:
        return _film_spin(stone, c, omega_rad_s, pushing, t_s)
    return _dry_spin(stone, omega_rad_s, pushing, t_s)


def course(stone: Stone, omega_rad_s: float, push_s: float, t_s: float) -> Spin:
    """The stone ``t_s`` seconds after a push of ``push_s`` seconds began, from
    ``omega_rad_s``: pushed, then let go."""
    if not (math.isfinite(push_s) and push_s >= 0):
        raise ValueError("a push lasts naught or more seconds")
    if t_s <= push_s:
        return spin(stone, omega_rad_s, True, t_s)
    pushed = spin(stone, omega_rad_s, True, push_s)
    after = spin(stone, pushed.omega_rad_s, False, t_s - push_s)
    return Spin(omega_rad_s=after.omega_rad_s, angle_rad=pushed.angle_rad + after.angle_rad)


@dataclass(frozen=True)
class StoneFigures:
    #: Whether water carries it; its weight, height and moment of inertia.
    floats: bool
    weight_n: float
    height_m: float
    inertia_kg_m2: float
    #: The pocket's pressure carrying it, to lift it first, and the weight over the foot.
    carry_pa: float
    lift_pa: float
    mean_pa: float
    #: The film, its drag per unit of turning, the turning's time constant (none without water).
    film_m: float | None
    drag_n_m_s: float | None
    tau_s: float | None
    #: The pump's power; the share of the weight the water's inertia would take back.
    pump_w: float
    suction_share: float | None
    #: Stone on stone: the torque friction holds it with, and the push at the rim to beat it.
    dry_n_m: float
    dry_push_n: float
    #: After the page's push from rest: the speed, at the rim too, and the force
    #: the film then holds it back with at the rim.
    pushed_rad_s: float
    rim_m_s: float
    hold_n: float | None
    #: Let go: until it turns at a tenth of that (on water), and the turns until it stands.
    tenth_s: float | None
    turns: float


def _turns_after(stone: Stone, omega: float) -> float:
    """The turns a stone let go at ``omega`` makes until it stands: ``ω·τ`` on
    water, where it never quite stops, ``I·ω²/(2·M_f)`` on stone."""
    tau = tau_s(stone)
    angle = omega * tau if tau is not None else inertia_kg_m2(stone) * omega**2 / (2 * dry_n_m(stone))
    return angle / (2 * math.pi)


def figures(stone: Stone) -> StoneFigures:
    """The page's numbers for ``stone`` and a push of :data:`PUSH_S` from rest."""
    pushed = spin(stone, 0.0, True, PUSH_S).omega_rad_s
    c, tau = drag_n_m_s(stone), tau_s(stone)
    return StoneFigures(
        floats=floats(stone),
        weight_n=weight_n(stone),
        height_m=height_m(stone),
        inertia_kg_m2=inertia_kg_m2(stone),
        carry_pa=carry_pa(stone),
        lift_pa=lift_pa(stone),
        mean_pa=weight_n(stone) / (math.pi * stone.radius_m**2),
        film_m=film_m(stone),
        drag_n_m_s=c,
        tau_s=tau,
        pump_w=pump_w(stone),
        suction_share=suction_share(stone),
        dry_n_m=dry_n_m(stone),
        dry_push_n=dry_n_m(stone) / stone.radius_m,
        pushed_rad_s=pushed,
        rim_m_s=pushed * stone.radius_m,
        hold_n=hold_n(stone, pushed * stone.radius_m),
        tenth_s=None if tau is None else tau * math.log(10),
        turns=_turns_after(stone, pushed),
    )
