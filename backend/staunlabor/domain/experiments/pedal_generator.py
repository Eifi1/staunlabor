"""Power from the legs: a bicycle on a stand turns a generator, and a cup of
water, a light bulb or an LED lamp takes what the legs give.

The exhibit is a bicycle whose back wheel turns a generator. Switched to the
cup, its heater brings a cup of water to the boil; switched to the lamps, they
light. With nothing switched on the pedals spin almost freely; switch on a
load and they grow heavy at once. How long must one pedal to boil a cup, and
what would the same energy cost from the socket?

**The rider** (:data:`RIDERS`). Three, from Wikipedia's "Human power": "Over an
8-hour work shift, an average, healthy, well-fed and motivated manual laborer
may sustain a mechanical power output of around 75 watts" (75 W); "An adult of
good fitness is more likely to average between 50 and 150 watts of mechanical
power output power for an hour of vigorous exercise" (the middle, 100 W; who
keeps up to 150 W for an hour is counted with them); "an elite cyclist can
produce around 440 watts of mechanical power over an hour" (440 W). The muscles
turn food into work at about a quarter (ibid.: "an average of 25% over many
minutes"; "Bicycle performance": 18–26 %), so the food is the work over
:data:`MUSCLE`, counted in kilocalories of 4184 J ("Calorie").

**The drive** (:func:`point`). The pedals turn at the cadence ``n`` (rpm); a
chain and a roller turn the generator :data:`GEAR` times as fast (assumed),
losing :data:`DRIVE` of the power (assumed 5 %: "modern racing bicycles have
greater than 95% mechanical efficiency", "Human power"). The pedals' torque is
the power over the crank's angular speed, ``P = τ·ω`` (Wikipedia, "Torque"),
and the force on a pedal that torque over the crank, 170 mm ("Crankset": "with
170 mm cranks being the most common size"): the average along the pedal's
circle; a real stroke pushes harder going down.

**The generator** (:data:`GENERATOR`, ``dc_machine.py``): a permanent-magnet
machine, ``k`` = 0.06 V·s, a 0.15 Ω winding, 0.02 N·m of friction, all assumed
for a small 12 V machine. Its loads, in parallel at its terminals: the cup's
immersion heater, 1.2 Ω (assumed); a 60 W light bulb made for 12 V, a fixed
2.4 Ω ("Incandescent lamps are nearly pure resistive loads", Wikipedia,
"Incandescent light bulb"); an LED lamp with about the same light, 9 W at 12 V
(Wikipedia, "LED lamp": an equivalent of a 60 W bulb "must have a minimum light
output of 806 lumens"; its table's LED equivalents draw 8.5 to 9.5 W), taken as
a fixed 16 Ω too. A lamp's share of its rated power is ``(V/12 V)²``.

**The cup** (:class:`Cup`, :func:`temperature_c`). 2.5 dl of water (250 g)
from 15 °C, 4184 J/(kg·K) ("Properties of water": "4184 J/(kg·K) at 20 °C").
Brought to 100 °C it takes ``Q = m·c·ΔT``, 88.9 kJ. Heated with ``P`` it also
loses heat to the room at 20 °C, ``hA·(T − T_R)`` with ``hA`` = 0.5 W/K (the
coffee's mug, ``coffee.py``: assumed), so ``C·dT/dt = P − hA·(T − T_R)``,
Newton's law of cooling with a heater: the water tends to ``T_R + P/hA`` as
Newton's solution tends to its surroundings, ``T(t) = T_∞ + (T₀ − T_∞)·e^(−t/τ)``,
``τ = mc/hA`` (Wikipedia, "Newton's law of cooling"; the heater's shift of
``T_env`` is derived, and the page says so). It boils at ``τ·ln((T_∞ −
T₀)/(T_∞ − 100))``, and never where ``T_∞`` is not above 100 °C.

**The socket** (:data:`PRICE_RP_KWH`). The Swiss Federal Electricity
Commission's median for 2027, for a typical household of 4500 kWh a year:
"Ein typischer Haushalt bezahlt im kommenden Jahr im Mittel (Median) 26.5
Rappen pro Kilowattstunde (Rp./kWh)" (ElCom, 8 September 2026); a kWh is
3.6 MJ. A kettle of 2 kW ("Kettle": "a power rating of 2–3 kW") boils the cup
in 45 s.

**What it shows** (the fit adult, 100 W, the heater alone). The pedals turn at
58.9 rpm with 95 N on each; the heater gets 81 W, the generator and the drive
lose the rest; the cup boils after 24.7 minutes, 142 kcal of food. The
labourer's 75 W take 39.2 minutes and 168 kcal, the cyclist's 440 W 4.3 minutes
and 108 kcal: the slower, the more the cup loses on the way. From the socket
its heat costs 0.65 Rappen. The 60 W bulb at its 12 V needs 72 W at the pedals,
the LED lamp 14 W, most of it the generator's friction.

**What it leaves out.** A stroke's uneven push; a rider's fatigue (each keeps
their power for their hours, a minute or eight hours alike); the drive's and
the generator's losses beyond the assumed ones; a lamp's cold filament, about
a fifteenth of its hot resistance, and an LED's driver, which holds its power
over a range of voltage; the water's evaporation, which makes a hot cup lose
faster than in proportion to its warmth; boiling itself, the water's
temperature held at 100 °C (:func:`temperature_c` stops there); the kettle's
own loss beyond the cup's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.dc_machine import (
    DcMachine,
    current_a,
    emf_v,
    shaft_nm,
    speed_for,
    terminal_v,
)

#: Water's specific heat capacity at 20 °C, J/(kg·K); a kilocalorie, J; a kWh, J.
WATER_J_KG_K = 4184.0
KCAL_J = 4184.0
KWH_J = 3.6e6
#: ElCom's median for a typical household, 2027, Rappen a kWh, and its 4500 kWh
#: a year; a year of 365.25 days, hours.
PRICE_RP_KWH = 26.5
HOUSEHOLD_KWH = 4500.0
YEAR_H = 8766.0
#: The muscles' share of the food that becomes work.
MUSCLE = 0.25

#: The riders: their power at the pedals and how many hours they keep it up.
RIDERS: dict[str, tuple[float, float]] = {"labourer": (75.0, 8.0), "fit": (100.0, 1.0), "cyclist": (440.0, 1.0)}
#: The most an adult of good fitness keeps up for an hour, the top of their range.
FIT_MOST_W = 150.0

#: The drive: the share of the power it passes on, the generator's turns per
#: turn of the pedals, the crank's length, the fastest the page pedals.
DRIVE = 0.95
GEAR = 30.0
CRANK_M = 0.17
MOST_RPM = 130.0

#: The generator and its loads: the lamps are made for 12 V.
GENERATOR = DcMachine(k_v_s=0.06, resistance_ohm=0.15, friction_nm=0.02)
LAMP_V = 12.0
BULB_W = 60.0
LED_W = 9.0
HEATER_OHM = 1.2

#: The cup's room, its boiling point and its loss to the room per kelvin.
ROOM_C = 20.0
BOIL_C = 100.0
LOSS_W_K = 0.5
#: A kettle from the socket.
KETTLE_W = 2000.0
#: The page's start: the fit adult with the heater alone.
START_RIDER = "fit"


@dataclass(frozen=True)
class Cup:
    #: m: the water in the cup.
    water_kg: float = 0.25
    #: T₀: the water as it is poured.
    start_c: float = 15.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.water_kg) and 0.05 <= self.water_kg <= 2):
            raise ValueError("the cup holds 0.05 to 2 kg of water")
        if not (math.isfinite(self.start_c) and 0 <= self.start_c <= BOIL_C):
            raise ValueError(f"the water is poured at 0 to {BOIL_C:g} °C")


@dataclass(frozen=True)
class Loads:
    """What is switched on at the generator's terminals."""

    heater: bool = True
    bulb: bool = False
    led: bool = False


def load_ohms(loads: Loads) -> dict[str, float]:
    """Each load switched on and its resistance; a lamp's from its rating at 12 V."""
    every = {"heater": HEATER_OHM, "bulb": LAMP_V**2 / BULB_W, "led": LAMP_V**2 / LED_W}
    return {name: ohm for name, ohm in every.items() if getattr(loads, name)}


def load_ohm(loads: Loads) -> float | None:
    """The loads in parallel, ``1/R_L = Σ 1/R_i``; ``None`` with none switched on."""
    ohms = load_ohms(loads)
    return 1 / sum(1 / r for r in ohms.values()) if ohms else None


def _cadence(cadence_rpm: float) -> None:
    if not (math.isfinite(cadence_rpm) and 0 <= cadence_rpm <= MOST_RPM):
        raise ValueError(f"the pedals turn at 0 to {MOST_RPM:g} rpm")


def crank_rad_s(cadence_rpm: float) -> float:
    """The pedals' angular speed: ``2π·n/60``."""
    return cadence_rpm * 2 * math.pi / 60


def pedal_force_n(crank_w: float, cadence_rpm: float) -> float:
    """``F = P/(ω·L)``: the force along the pedal's circle that gives ``crank_w``
    at ``cadence_rpm`` (``P = τ·ω``); naught at rest."""
    if not (math.isfinite(crank_w) and crank_w >= 0):
        raise ValueError("a rider's power is naught or more")
    _cadence(cadence_rpm)
    return 0.0 if cadence_rpm == 0 else crank_w / crank_rad_s(cadence_rpm) / CRANK_M


@dataclass(frozen=True)
class PedalPoint:
    cadence_rpm: float
    #: E, the terminals' V, the current.
    emf_v: float
    volts: float
    current_a: float
    #: The power each load gets (naught when off) and all of them.
    heater_w: float
    bulb_w: float
    led_w: float
    loads_w: float
    #: Lost in the winding, in the generator's friction, in the drive.
    copper_w: float
    friction_w: float
    drive_w: float
    #: At the pedals: the power, the torque, the force on a pedal.
    crank_w: float
    crank_nm: float
    pedal_n: float
    #: The loads' share of the pedals' power.
    efficiency: float
    #: A lamp's power over its rating, ``(V/12 V)²``.
    lamp_share: float


def point(loads: Loads, cadence_rpm: float) -> PedalPoint:
    """Everything at the pedals' cadence ``cadence_rpm`` with ``loads`` switched on."""
    _cadence(cadence_rpm)
    speed = crank_rad_s(cadence_rpm) * GEAR
    current = current_a(GENERATOR, speed, load_ohm(loads))
    volts = terminal_v(GENERATOR, speed, current)
    each = {name: volts**2 / ohm for name, ohm in load_ohms(loads).items()}
    shaft_w = shaft_nm(GENERATOR, speed, current) * speed
    crank_w = shaft_w / DRIVE
    loads_w = sum(each.values())
    return PedalPoint(
        cadence_rpm=cadence_rpm,
        emf_v=emf_v(GENERATOR, speed),
        volts=volts,
        current_a=current,
        heater_w=each.get("heater", 0.0),
        bulb_w=each.get("bulb", 0.0),
        led_w=each.get("led", 0.0),
        loads_w=loads_w,
        copper_w=current**2 * GENERATOR.resistance_ohm,
        friction_w=GENERATOR.friction_nm * speed if speed > 0 else 0.0,
        drive_w=crank_w - shaft_w,
        crank_w=crank_w,
        crank_nm=0.0 if cadence_rpm == 0 else crank_w / crank_rad_s(cadence_rpm),
        pedal_n=pedal_force_n(crank_w, cadence_rpm),
        efficiency=loads_w / crank_w if crank_w > 0 else 0.0,
        lamp_share=(volts / LAMP_V) ** 2,
    )


def cadence_for(loads: Loads, crank_w: float) -> float:
    """The cadence at which a rider giving ``crank_w`` at the pedals turns them,
    at most :data:`MOST_RPM`: with too light a load the rider cannot put the
    power in."""
    speed = speed_for(GENERATOR, load_ohm(loads), crank_w * DRIVE)
    return min(MOST_RPM, speed / GEAR * 60 / (2 * math.pi))


def cadence_at_volts(loads: Loads, volts: float) -> float | None:
    """The cadence at which the terminals stand at ``volts``: ``E = V·(1 + R/R_L)``,
    ``ω = E/k``; ``None`` with nothing on or past :data:`MOST_RPM`."""
    if not (math.isfinite(volts) and volts >= 0):
        raise ValueError("a voltage is naught or more")
    ohm = load_ohm(loads)
    if ohm is None:
        return None
    speed = volts * (1 + GENERATOR.resistance_ohm / ohm) / GENERATOR.k_v_s
    rpm = speed / GEAR * 60 / (2 * math.pi)
    return rpm if rpm <= MOST_RPM else None


def keeps_up(crank_w: float) -> str:
    """Who keeps ``crank_w`` up: the labourer a shift, the fit adult (to 150 W)
    or the elite cyclist an hour; past the cyclist, ``"nobody"`` for long."""
    # A hair over, so a rider's own power, solved back from its cadence, is still theirs.
    within = crank_w * (1 - 1e-9)
    if within <= RIDERS["labourer"][0]:
        return "labourer"
    if within <= FIT_MOST_W:
        return "fit"
    return "cyclist" if within <= RIDERS["cyclist"][0] else "nobody"


def heat_capacity_j_k(cup: Cup) -> float:
    """``C = m·c``."""
    return cup.water_kg * WATER_J_KG_K


def heat_j(cup: Cup) -> float:
    """``Q = m·c·(100 °C − T₀)``: what the water takes to reach the boil, nothing lost."""
    return heat_capacity_j_k(cup) * (BOIL_C - cup.start_c)


def tau_s(cup: Cup) -> float:
    """``τ = m·c/hA``: how long the cup takes to lose ``1 − 1/e`` of its excess."""
    return heat_capacity_j_k(cup) / LOSS_W_K


def _heat(heat_w: float) -> None:
    if not (math.isfinite(heat_w) and heat_w >= 0):
        raise ValueError("a heater's power is naught or more")


def hottest_c(heat_w: float) -> float:
    """``T_∞ = T_R + P/hA``: where the cup would settle, losing what it gets."""
    _heat(heat_w)
    return ROOM_C + heat_w / LOSS_W_K


def temperature_c(cup: Cup, from_c: float, heat_w: float, t_s: float) -> float:
    """``T(t) = T_∞ + (T − T_∞)·e^(−t/τ)``: the water ``t_s`` after it stood at
    ``from_c``, heated with ``heat_w``; held at the boil once it gets there."""
    if not (math.isfinite(from_c) and 0 <= from_c <= BOIL_C):
        raise ValueError(f"the water is at 0 to {BOIL_C:g} °C")
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a time is naught or more")
    if from_c >= BOIL_C:
        return BOIL_C
    settle = hottest_c(heat_w)
    return min(BOIL_C, settle + (from_c - settle) * math.exp(-t_s / tau_s(cup)))


def boil_s(cup: Cup, from_c: float, heat_w: float) -> float | None:
    """``t = τ·ln((T_∞ − T)/(T_∞ − 100 °C))``: how long the water at ``from_c``
    takes to boil; ``None`` where it never gets there."""
    if not (math.isfinite(from_c) and 0 <= from_c <= BOIL_C):
        raise ValueError(f"the water is at 0 to {BOIL_C:g} °C")
    if from_c >= BOIL_C:
        return 0.0
    settle = hottest_c(heat_w)
    if settle <= BOIL_C:
        return None
    return tau_s(cup) * math.log((settle - from_c) / (settle - BOIL_C))


def food_kcal(crank_w: float, t_s: float) -> float:
    """The food the muscles burn for ``crank_w`` at the pedals over ``t_s``:
    the work over :data:`MUSCLE`, in kilocalories."""
    if not (math.isfinite(crank_w) and crank_w >= 0 and math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a power and a time are naught or more")
    return crank_w * t_s / MUSCLE / KCAL_J


def socket_rp(energy_j: float) -> float:
    """What ``energy_j`` costs from the socket, in Rappen."""
    if not (math.isfinite(energy_j) and energy_j >= 0):
        raise ValueError("an energy is naught or more")
    return energy_j / KWH_J * PRICE_RP_KWH


def rider_boil_s(cup: Cup, rider: str) -> float | None:
    """How long ``rider`` takes to boil the cup with the heater alone."""
    heater = Loads()
    p = point(heater, cadence_for(heater, RIDERS[rider][0]))
    return boil_s(cup, cup.start_c, p.heater_w)


def kettle_s(cup: Cup) -> float:
    """How long a kettle of :data:`KETTLE_W` takes to boil the cup; it always
    gets there, 4000 K over the room."""
    return tau_s(cup) * math.log((hottest_c(KETTLE_W) - cup.start_c) / (hottest_c(KETTLE_W) - BOIL_C))


@dataclass(frozen=True)
class PedalFigures:
    point: PedalPoint
    #: Who keeps the pedals' power up, and for how many hours.
    keeps_up: str
    #: Q, τ, the hottest the heater brings the cup to; None with the heater off.
    heat_j: float
    tau_s: float
    hottest_c: float | None
    #: How long the cup takes to boil, the food for it, the heater's energy;
    #: None where it never boils.
    boil_s: float | None
    food_kcal: float | None
    heater_j: float | None
    #: The cup's heat from the socket, a kettle's time for it, and each
    #: rider's with the heater alone.
    socket_rp: float
    kettle_s: float
    riders_boil_s: dict[str, float | None]
    #: The cadence at which the terminals stand at the lamps' 12 V; None with
    #: nothing on, or past the fastest cadence.
    rated_rpm: float | None
    #: The food an hour at this pace takes; hours at the pedals for a kWh into
    #: the loads, what an hour's pedalling is worth from the socket, how many
    #: such riders a household's year takes, day and night; None with nothing
    #: switched on.
    hour_kcal: float
    kwh_hours: float | None
    hour_rp: float
    household_riders: float | None


def figures(cup: Cup, loads: Loads, cadence_rpm: float) -> PedalFigures:
    """The page's numbers for ``cup`` and ``loads`` at ``cadence_rpm``."""
    p = point(loads, cadence_rpm)
    boil = boil_s(cup, cup.start_c, p.heater_w) if loads.heater else None
    household_w = HOUSEHOLD_KWH * 1000 / YEAR_H
    return PedalFigures(
        point=p,
        keeps_up=keeps_up(p.crank_w),
        heat_j=heat_j(cup),
        tau_s=tau_s(cup),
        hottest_c=hottest_c(p.heater_w) if loads.heater else None,
        boil_s=boil,
        food_kcal=None if boil is None else food_kcal(p.crank_w, boil),
        heater_j=None if boil is None else p.heater_w * boil,
        socket_rp=socket_rp(heat_j(cup)),
        kettle_s=kettle_s(cup),
        riders_boil_s={rider: rider_boil_s(cup, rider) for rider in RIDERS},
        rated_rpm=cadence_at_volts(loads, LAMP_V),
        hour_kcal=food_kcal(p.crank_w, 3600.0),
        kwh_hours=KWH_J / p.loads_w / 3600 if p.loads_w > 0 else None,
        hour_rp=socket_rp(p.loads_w * 3600),
        household_riders=household_w / p.loads_w if p.loads_w > 0 else None,
    )
