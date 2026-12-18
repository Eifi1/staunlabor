"""Power from the legs, checked: the heat that brings the page's cup of water
to the boil against water's specific heat capacity; the time the cup takes at
60 rpm with the heater against Newton's law of cooling with the heater's power
added, stepped by hand (derived); the food an hour at the fit adult's 100 W
against the muscles' quarter and the kilocalorie; the cup's heat from the
socket at the Electricity Commission's median for 2027; the power at the
pedals at 60 rpm against the generator's back EMF, its torque per ampere and
Joule's heat in its winding (derived); and the force on a pedal at the fit
adult's cadence against ``P = τ·ω`` and the commonest crank.

The task's references were written from memory. Wilson's *Bicycling Science*
was not read: the riders' powers are Wikipedia's "Human power" (Marks'
handbook's 75 W for a labourer's shift, 50 to 150 W for an hour of a fit
adult, 440 W for an elite cyclist's hour) and its "Electric generator" (75 W
for a "healthy human" over eight hours). The generator's efficiency is not
assumed as one number: it comes out of an assumed machine (``k``, ``R``,
``τ_f``), and its relations are sourced. ElCom's price is the one for 2027,
published on 8 September 2026.

There is no time loop on the server: the page draws the browser port
(``simulate/pedal.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`, the numbers the page shows. The
expected values are the sources' formulas worked by hand, never the engine's
closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pedal_generator as engine

_URL_HUMAN = "https://en.wikipedia.org/wiki/Human_power"
_URL_MOTOR = "https://en.wikipedia.org/wiki/Motor_constants"
_URL_NEWTON = "https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling"
_URL_ELCOM = "https://www.admin.ch/de/newnsb/1miE201yRzoA"
_CITE_ELCOM = "Eidgenössische Elektrizitätskommission ElCom, “Leicht sinkende Strompreise 2027”, 8 September 2026"

_WATER = Source(
    cite="Wikipedia, “Properties of water”, §Heat capacity and heats of vaporization and fusion",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="Water has a very high specific heat capacity of 4184 J/(kg·K) at 20 °C (4182 J/(kg·K) at 25 °C)",
)
_SPECIFIC = Source(
    cite="Wikipedia, “Specific heat capacity”, introduction",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="In thermodynamics, the specific heat capacity (symbol c) of a substance is the amount of heat that must be "
    "added to one unit of mass of the substance in order to cause an increase of one unit in temperature.",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §First-order transient response of lumped-capacitance objects",
    url=_URL_NEWTON,
    quote="dT(t)/dt = −(hA/C)(T(t) − T_env) = −(1/τ) ΔT(t), where the time constant of the system is τ = C/(hA). "
    "The heat capacitance C may be written in terms of the object's specific heat capacity, c (J/kg-K), and mass, "
    "m (kg). The time constant is then τ = mc/(hA).",
)
_SOLVED = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Standard formulation",
    url=_URL_NEWTON,
    quote="Solving the initial-value problem using separation of variables gives T(t) = T_env + (T(0) − T_env)e^{−rt}.",
)
_MUSCLE = Source(
    cite="Wikipedia, “Human power”, §Available power",
    url=_URL_HUMAN,
    quote="The efficiency can be as high as 56% in the first 30 seconds, then gradually declines to an average of 25% "
    "over many minutes.",
)
_FIT = Source(
    cite="Wikipedia, “Human power”, §Available power",
    url=_URL_HUMAN,
    quote="An adult of good fitness is more likely to average between 50 and 150 watts of mechanical power output "
    "power for an hour of vigorous exercise while generating roughly 150W to 450W of additional waste heat in the "
    "involved muscles.",
)
_CALORIE = Source(
    cite="Wikipedia, “Calorie”, introduction",
    url="https://en.wikipedia.org/wiki/Calorie",
    quote="in thermochemistry and nutrition it is now generally assumed that one (small) calorie (thermochemical "
    "calorie) is equal to exactly 4.184 J, and therefore one kilocalorie (one large calorie) is 4184 J or 4.184 kJ.",
)
_PRICE = Source(
    cite=_CITE_ELCOM,
    url=_URL_ELCOM,
    quote="Ein typischer Haushalt bezahlt im kommenden Jahr im Mittel (Median) 26.5 Rappen pro Kilowattstunde "
    "(Rp./kWh).",
)
_HOUSEHOLD = Source(
    cite=_CITE_ELCOM,
    url=_URL_ELCOM,
    quote="Gemäss den Berechnungen der ElCom stellen sich die mittleren Stromtarife bzw. Tarifkomponenten "
    "(Medianwerte) für einen typischen Haushalt in der Schweiz mit einem Verbrauch von 4‘500 kWh "
    "(Verbrauchsprofil H4) wie folgt dar:",
)
_KILOWATT_HOUR = Source(
    cite="Wikipedia, “Kilowatt-hour”, §Definition",
    url="https://en.wikipedia.org/wiki/Kilowatt-hour",
    quote="Because a watt is by definition one joule per second, and because there are 3,600 seconds in an hour, one "
    "kWh equals 3,600 kilojoules or 3.6 MJ.",
)
_BACK_EMF = Source(
    cite="Wikipedia, “Motor constants”, §Motor velocity constant, back EMF constant",
    url=_URL_MOTOR,
    quote="K_e = K_b = V_peak/ω_no-load = 1/K_v … By Lenz's law, a running motor generates a back-EMF proportional "
    "to the speed.",
)
_TORQUE_CONSTANT = Source(
    cite="Wikipedia, “Motor constants”, §Motor torque constant",
    url=_URL_MOTOR,
    quote="K_T is the torque produced divided by armature current. … The SI units for the torque constant are newton "
    "meters per ampere (N·m/A). Since 1 N·m = 1 J, and 1 A = 1 C/s, then 1 N·m/A = 1 J·s/C = 1 V·s (same units as "
    "back EMF constant).",
)
_JOULE = Source(
    cite="Wikipedia, “Joule heating”, §Direct current",
    url="https://en.wikipedia.org/wiki/Joule_heating",
    quote="P = IV = I²R = V²/R",
)
_DRIVE = Source(
    cite="Wikipedia, “Human power”, §Available power",
    url=_URL_HUMAN,
    quote="During a bicycle race, an elite cyclist can produce around 440 watts of mechanical power over an hour and "
    "track cyclists in short bursts over 2500 watts; modern racing bicycles have greater than 95% mechanical "
    "efficiency.",
)
_POWER = Source(
    cite="Wikipedia, “Torque”, §Relationship between torque, power, and energy",
    url="https://en.wikipedia.org/wiki/Torque",
    quote="P = τ · ω, where P is power, τ is torque, ω is the angular velocity, and · represents the scalar product. "
    "… if rotational speed (unit: revolution per minute or second; RPM or RPS) is used in place of angular speed "
    "(unit: radian per second), we must multiply by 2π radians per revolution.",
)
_CRANK = Source(
    cite="Wikipedia, “Crankset”, §Lengths",
    url="https://en.wikipedia.org/wiki/Crankset",
    quote="The larger bicycle component manufacturers typically offer crank lengths for adult riders from 165 to "
    "180 mm (6.5 to 7.1 in) long in 2.5 mm (0.098 in) increments, with 170 mm (6.7 in) cranks being the most common "
    "size.",
)

#: The sources' numbers and the page's assumptions, written out again by hand,
#: not taken from the engine.
_C_WATER = 4184.0
_KCAL = 4184.0
_KWH = 3.6e6
_RP_KWH = 26.5
_MUSCLE_SHARE = 0.25
_CRANK_M = 0.170
#: The page's cup: 250 g from 15 °C to 100 °C, a room at 20 °C, 0.5 W/K lost.
_CUP_KG = 0.25
_FROM_C = 15.0
_ROOM_C = 20.0
_LOSS_W_K = 0.5
#: The page's generator (assumed): k, its winding, its friction; the drive's
#: share and its gear; the cup's heater.
_K = 0.06
_R = 0.15
_FRICTION = 0.02
_DRIVE_SHARE = 0.95
_GEAR = 30.0
_HEATER = 1.2
#: The fit adult's power and the cadence the two hand cases are set to.
_FIT_W = 100.0
_RPM = 60.0
_HEATED = engine.Loads()
_CUP = engine.Cup()


def _generator(rpm: float) -> tuple[float, float]:
    """The heater's power and the pedals' power at ``rpm``, by hand: the
    generator at ``ω = 30·2π·n/60`` makes ``E = k·ω``; the current
    ``I = E/(R + R_h)`` heats the heater with ``I²·R_h`` and needs
    ``τ = k·I + τ_f`` at the shaft, ``P = τ·ω``, a 95 % drive before it."""
    omega = _GEAR * 2 * math.pi * rpm / 60
    current = _K * omega / (_R + _HEATER)
    return current**2 * _HEATER, (_K * current + _FRICTION) * omega / _DRIVE_SHARE


def _boil_by_hand(heat_w: float) -> float:
    """When the cup reaches 100 °C: ``m·c·dT/dt = P − hA·(T − T_R)`` stepped
    by classical Runge–Kutta every 50 ms, the crossing read off the last step
    by a straight line."""
    capacity = _CUP_KG * _C_WATER

    def rate(t: float) -> float:
        return (heat_w - _LOSS_W_K * (t - _ROOM_C)) / capacity

    step, now, at = 0.05, _FROM_C, 0.0
    while True:
        k1 = rate(now)
        k2 = rate(now + step / 2 * k1)
        k3 = rate(now + step / 2 * k2)
        k4 = rate(now + step * k3)
        after = now + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if after >= 100.0:
            return at + step * (100.0 - now) / (after - now)
        now, at = after, at + step


def _setting(cadence_rpm: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's cup of 250 g from 15 °C,
    the heater alone, and the pedals at ``cadence_rpm``, or as hard as the fit
    adult pedals."""
    out: dict[str, float | str] = {"water_kg": _CUP_KG, "start_c": _FROM_C, "loads": "heater"}
    if cadence_rpm is None:
        out["rider"] = "fit"
    else:
        out["cadence_rpm"] = cadence_rpm
    return out


def _fit() -> engine.PedalFigures:
    return engine.figures(_CUP, _HEATED, engine.cadence_for(_HEATED, _FIT_W))


CASES: tuple[Case, ...] = (
    Case(
        key="cup_heat",
        unit="J",
        # 0.25 kg · 4184 J/(kg·K) · (100 − 15) K = 88,910 J.
        expected=lambda: _CUP_KG * _C_WATER * (100.0 - _FROM_C),
        measured=lambda: _fit().heat_j,
        # The same product by another hand.
        tolerance=1e-12,
        sources=(_WATER, _SPECIFIC),
        setting=_setting(),
    ),
    Case(
        key="boil_time",
        unit="s",
        # At 60 rpm the heater gets 84.22 W: the cup boils after 1409.0 s, 23.5 minutes.
        expected=lambda: _boil_by_hand(_generator(_RPM)[0]),
        measured=lambda: engine.figures(_CUP, _HEATED, _RPM).boil_s or math.nan,
        # Runge–Kutta's own error and the straight line in the last 50 ms: 10⁻¹⁰.
        tolerance=1e-6,
        sources=(_NEWTON, _SOLVED, _WATER),
        derived=True,
        setting=_setting(_RPM),
    ),
    Case(
        key="food",
        unit="kcal",
        # 100 W · 3600 s / 0.25 / 4184 J = 344.17 kcal an hour.
        expected=lambda: _FIT_W * 3600 / _MUSCLE_SHARE / _KCAL,
        measured=lambda: _fit().hour_kcal,
        # The fit adult's 100 W solved back from the cadence: the last bits.
        tolerance=1e-12,
        sources=(_FIT, _MUSCLE, _CALORIE),
        setting=_setting(),
    ),
    Case(
        key="socket",
        unit="Rp.",
        # 88,910 J / 3.6 MJ · 26.5 Rp. = 0.6545 Rappen.
        expected=lambda: _CUP_KG * _C_WATER * (100.0 - _FROM_C) / _KWH * _RP_KWH,
        measured=lambda: _fit().socket_rp,
        tolerance=1e-12,
        sources=(_PRICE, _HOUSEHOLD, _KILOWATT_HOUR, _WATER),
        setting=_setting(),
    ),
    Case(
        key="generator",
        unit="W",
        # E = 0.06 · 188.50 = 11.310 V, I = 8.378 A, τ = 0.5227 N·m: 98.52 W at the shaft, 103.70 W at the pedals.
        expected=lambda: _generator(_RPM)[1],
        measured=lambda: engine.figures(_CUP, _HEATED, _RPM).point.crank_w,
        tolerance=1e-12,
        sources=(_BACK_EMF, _TORQUE_CONSTANT, _JOULE, _POWER, _DRIVE),
        derived=True,
        setting=_setting(_RPM),
    ),
    Case(
        key="pedal_force",
        unit="N",
        # 100 W / (2π · 58.898/60 s) / 0.17 m = 95.37 N along the pedal's circle.
        expected=lambda: _FIT_W / (2 * math.pi * _fit().point.cadence_rpm / 60) / _CRANK_M,
        measured=lambda: _fit().point.pedal_n,
        tolerance=1e-12,
        sources=(_POWER, _CRANK, _FIT),
        setting=_setting(),
    ),
)
