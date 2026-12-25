"""A push like two sheets of paper (the page ``iondrive``): an ion engine and a chemical one of the same tank push the same
spacecraft through empty space.

**The engine.** Xenon atoms each lose an electron and fall through a voltage ``V`` between two grids, which gives an ion
``v_i = √(2eV/M)``; the beam carries a current ``I`` and pushes with ``T = γ·√(2M/e)·I·√V`` (Goebel and Katz, *Fundamentals of
Electric Propulsion*, JPL 2008, eqs. 2.3-6 and 2.3-16). ``γ = 0.958`` is the book's worked example: a beam 10 degrees wide to
each side and a tenth of doubly charged ions. The power goes into the beam and into making the ions, ``P = I·(V + ε)``
(eqs. 2.5-1 and 2.5-2). What the ship gains from a kilogram of xenon is the exhaust speed ``v_e = γ·η·v_i``: a share ``1 − η``
of the xenon drifts out without ever having been an ion.

**Two numbers are fitted, not sourced:** ``ε = 221 V`` and ``η = 0.796`` come from the highest level of NASA's NSTAR engine,
the one Dawn flew (the book's Table 9-2: 2325 W, 92.7 mN, 3127 s; its beam 1.76 A at 1100 V). They hold there and are taken as
the same at every voltage and power; a real engine loses more where it is throttled (47 % efficiency at 659 W, against 62 %).

**The flight.** Tsiolkovsky's rocket equation with a steady flow: ``v = v_e·ln(m₀/m)`` and, integrated once more,
``s = v_e·(t − (m/ṁ)·ln(m₀/m))``. From rest, in a straight line, far from everything. The chemical engine is the R-4D of the
Apollo service module, 110 lbf and 312 s of specific impulse (Wikipedia, "R-4D"), with the same ship and as many kilograms of
propellant as the ion engine has xenon.

**What it leaves out.** The Sun and its pull, which is where most of Dawn's push went: it climbed away from the Sun and came to
rest beside Vesta and Ceres. The sunlight that grows weak on the way out, so that the engine must be throttled. The solar
panels' weight, which a chemical ship would not need, and the fuel of the small steering thrusters (Dawn's burnt hydrazine). Whether the grids can pass so much
current at a low voltage (the space charge) and stand a high one, and how long they last.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The elementary charge, C, and the atomic mass unit, kg (SI and CODATA), and xenon's atomic mass in it (Goebel and Katz).
CHARGE_C = 1.602176634e-19
UNIT_KG = 1.66053906660e-27
XENON_U = 131.29
#: Standard gravity: it turns a specific impulse in seconds into an exhaust speed, and grams of paper into a weight.
G0 = 9.80665

#: γ: what a beam that spreads and holds doubly charged ions keeps of its push.
BEAM_SHARE = 0.958
#: η: the share of the xenon that leaves as ions, and ε: the power beside the beam, watts per ampere. Fitted to NSTAR.
USED_SHARE = 0.796
MAKING_V = 221.0

#: The chemical engine: the R-4D's 110 lbf and 312 s.
CHEMICAL_N = 110 * 0.45359237 * G0
CHEMICAL_M_S = 312 * G0

#: A sheet of office paper: A4, 80 g/m².
SHEET_KG = 0.210 * 0.297 * 0.080

DAY_S = 86_400.0

#: The sliders' ends: the voltage, the power, the ship without its tank's content, the propellant.
LOWEST_V = 400.0
HIGHEST_V = 2500.0
WEAKEST_W = 1000.0
STRONGEST_W = 5000.0
LIGHTEST_KG = 300.0
HEAVIEST_KG = 3000.0
LEAST_KG = 50.0
MOST_KG = 600.0
#: The race goes on until the tank is empty, and at least this much past the overtaking.
PAST_CATCH = 1.3

#: Below this share of the ship burnt the way is summed as a series: the closed form would take two nearly equal numbers apart.
SMALL = 1e-3


@dataclass(frozen=True)
class Craft:
    """A spacecraft with an ion engine; Dawn at full power near the Earth as it is made."""

    #: V: the voltage the ions fall through.
    voltage_v: float = 1100.0
    #: P: the electric power that goes into the engine, W.
    power_w: float = 2325.0
    #: The ship without its propellant: Dawn's 1218 kg at launch less 425 kg of xenon.
    ship_kg: float = 793.0
    #: The xenon, and as much propellant for the chemical engine.
    xenon_kg: float = 425.0

    def __post_init__(self) -> None:
        for value, low, high, what in (
            (self.voltage_v, LOWEST_V, HIGHEST_V, "the voltage is 400 to 2500 V"),
            (self.power_w, WEAKEST_W, STRONGEST_W, "the engine gets 1000 to 5000 W"),
            (self.ship_kg, LIGHTEST_KG, HEAVIEST_KG, "the ship weighs 300 to 3000 kg"),
            (self.xenon_kg, LEAST_KG, MOST_KG, "the tank holds 50 to 600 kg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Engine:
    """What the flight needs of an engine: its exhaust speed, m/s, and its push, N."""

    exhaust_m_s: float
    thrust_n: float


@dataclass(frozen=True)
class Moment:
    """A ship after some time: its speed, m/s, its way, m, and the propellant burnt, kg."""

    speed_m_s: float
    way_m: float
    used_kg: float


@dataclass(frozen=True)
class Figures:
    #: One ion's speed, the exhaust speed and the beam's current.
    ion_m_s: float
    exhaust_m_s: float
    beam_a: float
    #: The push, in newtons and in sheets of office paper, and the xenon it takes.
    thrust_n: float
    sheets: float
    flow_kg_s: float
    #: Until the tank is empty: the time and the speed gained, for both engines.
    burn_s: float
    end_m_s: float
    chemical_burn_s: float
    chemical_end_m_s: float
    #: When the ion ship is as fast as the chemical one, and when it draws level with it.
    level_s: float
    catch_s: float
    #: How much propellant the chemical engine would need for the ion ship's speed.
    chemical_need_kg: float
    #: How long the race is shown.
    race_s: float


CHEMICAL = Engine(CHEMICAL_M_S, CHEMICAL_N)


def ion_speed_m_s(voltage_v: float) -> float:
    """``v_i = √(2eV/M)``: a xenon ion that has fallen through the voltage."""
    if not (math.isfinite(voltage_v) and voltage_v >= 0):
        raise ValueError("the voltage is naught or more")
    return math.sqrt(2 * CHARGE_C * voltage_v / (XENON_U * UNIT_KG))


def beam_a(craft: Craft) -> float:
    """``I = P/(V + ε)``: the current the power is good for."""
    return craft.power_w / (craft.voltage_v + MAKING_V)


def ion_engine(craft: Craft) -> Engine:
    """``T = γ·√(2M/e)·I·√V``, written as the ions' mass a second times their speed, and ``v_e = γ·η·v_i``."""
    speed = ion_speed_m_s(craft.voltage_v)
    ions_kg_s = beam_a(craft) * XENON_U * UNIT_KG / CHARGE_C
    return Engine(BEAM_SHARE * USED_SHARE * speed, BEAM_SHARE * ions_kg_s * speed)


def burn_s(craft: Craft, engine: Engine) -> float:
    """``t = m·v_e/T``: until the tank is empty."""
    return craft.xenon_kg * engine.exhaust_m_s / engine.thrust_n


def _burnt_way(x: float) -> float:
    """``x + (1 − x)·ln(1 − x)``: the way under thrust in units of ``v_e·m₀/ṁ``, ``x`` the share of the ship burnt."""
    if x < SMALL:
        return x * x * (1 / 2 + x * (1 / 6 + x * (1 / 12 + x * (1 / 20 + x / 30))))
    return x + (1 - x) * math.log1p(-x)


def moment(craft: Craft, engine: Engine, t_s: float) -> Moment:
    """The ship after ``t_s``: under thrust until the tank is empty, then coasting."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("the time is naught or more")
    whole = craft.ship_kg + craft.xenon_kg
    empty_at = burn_s(craft, engine)
    burning = min(t_s, empty_at)
    used = craft.xenon_kg * burning / empty_at
    x = used / whole
    speed = -engine.exhaust_m_s * math.log1p(-x)
    way = engine.exhaust_m_s * whole * empty_at / craft.xenon_kg * _burnt_way(x)
    return Moment(speed, way + speed * (t_s - burning), used)


def level_s(craft: Craft) -> float:
    """When the ion ship is as fast as the chemical one after its burn: ``m₀·(1 − (m₁/m₀)^(v_c/v_e))/ṁ``.

    It always gets there, long after the chemical engine has gone out: its exhaust is the faster one at every voltage here.
    """
    engine = ion_engine(craft)
    whole = craft.ship_kg + craft.xenon_kg
    burnt = -whole * math.expm1(math.log(craft.ship_kg / whole) * CHEMICAL_M_S / engine.exhaust_m_s)
    return burnt * engine.exhaust_m_s / engine.thrust_n


def catch_s(craft: Craft) -> float:
    """When the ion ship draws level with the chemical one, by halving: it lies behind until then and ahead ever after."""
    engine = ion_engine(craft)

    def ahead(t: float) -> bool:
        return moment(craft, engine, t).way_m >= moment(craft, CHEMICAL, t).way_m

    low = level_s(craft)
    high = 2 * low
    while not ahead(high):
        low, high = high, 2 * high
    for _ in range(60):
        middle = (low + high) / 2
        if ahead(middle):
            high = middle
        else:
            low = middle
    return high


def figures(craft: Craft) -> Figures:
    """What the page shows of a craft."""
    engine = ion_engine(craft)
    empty_at = burn_s(craft, engine)
    whole = craft.ship_kg + craft.xenon_kg
    end = moment(craft, engine, empty_at).speed_m_s
    chemical_burn = burn_s(craft, CHEMICAL)
    catch = catch_s(craft)
    return Figures(
        ion_m_s=ion_speed_m_s(craft.voltage_v),
        exhaust_m_s=engine.exhaust_m_s,
        beam_a=beam_a(craft),
        thrust_n=engine.thrust_n,
        sheets=engine.thrust_n / (SHEET_KG * G0),
        flow_kg_s=engine.thrust_n / engine.exhaust_m_s,
        burn_s=empty_at,
        end_m_s=end,
        chemical_burn_s=chemical_burn,
        chemical_end_m_s=CHEMICAL_M_S * math.log(whole / craft.ship_kg),
        level_s=level_s(craft),
        catch_s=catch,
        chemical_need_kg=craft.ship_kg * math.expm1(end / CHEMICAL_M_S),
        race_s=max(empty_at, PAST_CATCH * catch),
    )
