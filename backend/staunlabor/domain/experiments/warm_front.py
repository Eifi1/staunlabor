"""The warm front (the page ``front``): cold air runs under warm air and lifts
it; where the lifted air reaches its dew point, a cloud forms.

At the exhibit, a long tank holds two bodies of air side by side, cold on one
side and warm on the other, fog making the warm one visible, a gate between
them. Lifted, the gate lets the cold air run along the floor under the warm,
while the warm runs along the ceiling over the cold: two fronts leave the gate.
In the weather the same happens kilometres deep, and the warm air the cold
lifts may cool until its water vapour condenses: a cloud.

**The front's speed.** A lock exchange: a channel ``H`` deep and
:data:`LENGTH_DEPTHS` depths long, the gate in the middle, both bodies of air
at rest. At one pressure air's density goes as ``1/T`` (an ideal gas,
``ρ = p/(R·T)``), so the two densities' difference over their mean is exactly
``2(T_w − T_k)/(T_w + T_k)``, the temperature difference over the mean
absolute temperature: the reduced gravity ``g′ = g·ΔT/T̄``. As Boussinesq's
approximation has it, the difference matters only for the weight, not for the
inertia. Without losses, only one current is possible in a channel: it fills
half the depth (Benjamin, *J. Fluid Mech.* 31, 1968) and runs at
``U = ½·√(g′H)``, the exact shallow-water solution of the full lock exchange
(Politis & Priede 2022), which conserves mass, momentum and energy. Both
fronts leave the gate at ``U``, the cold one along the floor, the warm one
along the ceiling; between them the cold air lies under half the depth and the
warm air over it, and both fronts reach the end walls together, ``2H/U``
after the gate went up. The model ends there. The front's place is a closed
form, ``x = U·t``; no steps in time.

**The cloud.** The warm air lying on the floor ahead of the cold front is
lifted over the front's nose to the top of the cold air, ``H/2``, and moves
back over it. Rising, it cools at the dry adiabatic rate ``Γ_d = g/c_p``
(Wikipedia, "Lapse rate": 9.8 °C/km; ``c_p`` its 1003.5 J/(kg·K) for dry air,
9.77 K/km), while its dew point falls by about 1.8 K/km (Wikipedia, "Lifting
condensation level", after Espy). The two meet at the cloud base,
``z_B = (T − T_d)/(Γ_d − Γ_τ)``, 125.4 m per kelvin between the temperature
and the dew point at the ground. If the cold air is deeper than that,
``z_B < H/2``, the lifted air condenses: a cloud lies on the cold air.

**What it leaves out.** Real fronts' gentle slopes (a warm front climbs about
1 in 200, Wikipedia, "Warm front"), where the lock exchange's front is steep;
the Earth's turning, which steers a real front; the mixing at the interface,
which in experiments slows the current by a few percent (Shin, Dalziel &
Linden, *J. Fluid Mech.* 521, 2004); the lid: the real atmosphere has none at
``H``; the head's shape (the page draws it); the humidity of the warm air
above the ground (only the air from the ground is followed); the heat
condensation releases, which makes the cloudy air cool more slowly above its
base; the cloud's thickness; and what happens once the fronts reach the walls.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Kelvin at 0 °C.
KELVIN = 273.15

#: Dry air's specific heat at constant pressure, J/(kg·K) (Wikipedia, "Lapse
#: rate", the table under the moist adiabatic lapse rate).
C_P_DRY_J_KG_K = 1003.5
#: How fast a rising parcel's dew point falls, K/m: "about 1.8 K/km"
#: (Wikipedia, "Lifting condensation level", Espy's equation).
DEW_LAPSE_K_M = 0.0018

#: Benjamin's energy-conserving current in a channel: ``U = ½·√(g′H)``.
FROUDE = 0.5
#: The tank is this many depths long, the gate in the middle.
LENGTH_DEPTHS = 4.0
#: A warm front's slope in the weather, "1:200" (Wikipedia, "Warm front"),
#: left out by the model and said so.
WARM_FRONT_SLOPE = 1 / 200

#: The page's two depths, m: a tank as a museum shows it, and the weather's.
TANK_M = 0.5
WEATHER_M = 2000.0
SCALES: tuple[tuple[str, float], ...] = (("tank", TANK_M), ("weather", WEATHER_M))

#: The page's air: warm at 20 °C, 8 K colder on the other side, the warm air's
#: dew point 15 °C.
WARM_C = 20.0
CONTRAST_K = 8.0
DEW_C = 15.0

#: The engine's bounds: a channel 10 cm to 5 km deep, warm air 0 to 35 °C,
#: 0.5 to 20 K between the two, the dew point at most 20 K below the warm air.
DEPTH_MIN_M = 0.1
DEPTH_MAX_M = 5000.0
WARM_MIN_C = 0.0
WARM_MAX_C = 35.0
CONTRAST_MIN_K = 0.5
CONTRAST_MAX_K = 20.0
SPREAD_MAX_K = 20.0


@dataclass(frozen=True)
class Front:
    """The exhibit: the channel's depth, the warm air's temperature, how much
    colder the cold air is, and the warm air's dew point at the ground."""

    depth_m: float = WEATHER_M
    warm_c: float = WARM_C
    contrast_k: float = CONTRAST_K
    dew_c: float = DEW_C

    def __post_init__(self) -> None:
        if not DEPTH_MIN_M <= self.depth_m <= DEPTH_MAX_M:
            raise ValueError("a channel 0.1 m to 5 km deep")
        if not WARM_MIN_C <= self.warm_c <= WARM_MAX_C:
            raise ValueError("warm air of 0 to 35 °C")
        if not CONTRAST_MIN_K <= self.contrast_k <= CONTRAST_MAX_K:
            raise ValueError("cold air 0.5 to 20 K colder than the warm")
        if not 0 <= self.warm_c - self.dew_c <= SPREAD_MAX_K:
            raise ValueError("a dew point at most the air's temperature and at most 20 K below it")


def cold_c(front: Front) -> float:
    """The cold air's temperature, °C."""
    return front.warm_c - front.contrast_k


def mean_k(front: Front) -> float:
    """The two bodies of air's mean absolute temperature, K."""
    return (front.warm_c + cold_c(front)) / 2 + KELVIN


def reduced_gravity_m_s2(front: Front) -> float:
    """``g′ = g·ΔT/T̄``, m/s²: the densities' difference over their mean at
    one pressure, ``2(T_w − T_k)/(T_w + T_k)``, times gravity."""
    return G * front.contrast_k / mean_k(front)


def front_speed_m_s(front: Front) -> float:
    """Benjamin's current, ``U = ½·√(g′H)``, m/s: both fronts' speed."""
    return FROUDE * math.sqrt(reduced_gravity_m_s2(front) * front.depth_m)


def half_length_m(front: Front) -> float:
    """From the gate to an end wall, m: half the tank's length."""
    return LENGTH_DEPTHS * front.depth_m / 2


def wall_s(front: Front) -> float:
    """When both fronts reach the end walls, s: ``2H/U``, the model's end."""
    return half_length_m(front) / front_speed_m_s(front)


def front_m(front: Front, t_s: float) -> float:
    """How far each front is from the gate ``t_s`` after it went up, m:
    ``U·t``, until the wall."""
    if t_s < 0:
        raise ValueError("a time from the gate's lifting on")
    return min(front_speed_m_s(front) * t_s, half_length_m(front))


def dry_lapse_k_m() -> float:
    """The dry adiabatic lapse rate ``Γ_d = g/c_p``, K/m."""
    return G / C_P_DRY_J_KG_K


def cloud_base_m(warm_c: float, dew_c: float) -> float:
    """Where air from the ground, lifted, reaches its dew point, m:
    ``z_B = (T − T_d)/(Γ_d − Γ_τ)``."""
    if dew_c > warm_c:
        raise ValueError("a dew point at most the air's temperature")
    return (warm_c - dew_c) / (dry_lapse_k_m() - DEW_LAPSE_K_M)


def lift_m(front: Front) -> float:
    """How high the cold air lifts the warm air from the ground: to its top,
    half the channel's depth, m."""
    return front.depth_m / 2


def parcel_c(front: Front, height_m: float) -> tuple[float, float]:
    """The air from the ground lifted to ``height_m``, unsaturated: its
    temperature and its dew point, °C."""
    if height_m < 0:
        raise ValueError("a height from the ground up")
    return (front.warm_c - dry_lapse_k_m() * height_m, front.dew_c - DEW_LAPSE_K_M * height_m)


def clouds(front: Front) -> bool:
    """Whether a cloud forms: the cloud base lies below the top of the cold
    air, which lifts the warm air there."""
    return cloud_base_m(front.warm_c, front.dew_c) < lift_m(front)


@dataclass(frozen=True)
class FrontFigures:
    """What the page states of a front: the cold air's temperature, the
    reduced gravity, the fronts' speed, the way to the wall and the time it
    takes, the lift, the cloud base, and whether a cloud forms."""

    cold_c: float
    reduced_gravity_m_s2: float
    speed_m_s: float
    half_length_m: float
    wall_s: float
    lift_m: float
    cloud_base_m: float
    clouds: bool


def figures(front: Front) -> FrontFigures:
    return FrontFigures(
        cold_c=cold_c(front),
        reduced_gravity_m_s2=reduced_gravity_m_s2(front),
        speed_m_s=front_speed_m_s(front),
        half_length_m=half_length_m(front),
        wall_s=wall_s(front),
        lift_m=lift_m(front),
        cloud_base_m=cloud_base_m(front.warm_c, front.dew_c),
        clouds=clouds(front),
    )
