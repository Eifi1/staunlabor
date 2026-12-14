"""The felt temperature: what "−5 °C, feels like −13 °C" in a weather report means.

The exhibit is a weather-report classic: −5 °C and a wind of 30 km/h, and the
weather app says it feels like −13 °C. A thermometer held in that wind still
shows −5 °C; what the wind changes is how fast a warm face loses heat.

**The index** (the wind chill index of 2001, used in Canada, the United States
and the United Kingdom since November 2001): ``T_wc = 13.12 + 0.6215·T −
11.37·V^0.16 + 0.3965·T·V^0.16``, ``T`` the air's temperature in °C and ``V``
the wind at the weather station's 10 m in km/h. It is a fit (a multiple
linear regression, Bluestein and Osczevski) to a model of a face, and it is
defined only at or below 10 °C and above 4.8 km/h. It is the temperature of
still air, a walker's 1.34 m/s, in which the face would lose heat as fast as
in the wind. The weather services report it to whole degrees; Environment
Canada's bands of risk read the reported number (−28 to −39: exposed skin can
freeze in 10 to 30 minutes, and so on).

**The face** (Bluestein and Osczevski, the index's basis): the windward half
of a vertical cylinder 18 cm across, facing the wind. Heat flows from inside,
held at 38 °C, through the tissue (0.091 m²·K/W, the 95th percentile of their
trial's twelve volunteers) to the skin, and from the skin to the air by
convection and radiation side by side:
``Q = (38 − T)/(0.091 + 1/(h_c + h_r))`` and ``T_s = 38 − 0.091·Q``. The wind
at the face is two thirds of the station's, and a walker's 1.34 m/s into it
is added. The felt temperature is the still air's (1.34 m/s alone) in which
the same skin loses the same ``Q``: ``Q = (h_c0 + h_r0)·(T_s − T_wc)``. Both
steady states are found by repeating each equation with the coefficients of
the last answer, as they did; forty steps leave nothing to change.

**What this model takes otherwise.** Bluestein and Osczevski computed the
convection at mid-cheek, 50° from the wind, by Kreith's method, a value about
the average over the front 160°. Here the convection is Churchill and
Bernstein's average over the whole cylinder (Wikipedia, "Churchill–Bernstein
equation"), which grows faster with the wind: so the model's face agrees with
the index in shape (the felt temperature falling with the air and with the
wind, steeply over the first km/h and ever more slowly, and the air's own
with no wind at all) but runs colder the stronger the wind, by 1.8 °C at
5 km/h and 5.7 °C at 30 km/h at −5 °C. The air's
properties are taken at 0 °C and 1 bar whatever its temperature (Engineering
ToolBox), the skin's emissivity is 0.98 (Wikipedia's table, 0.97–0.999), and
the surroundings radiate at the air's temperature.

**What it leaves out.** The sun (the index assumes a clear night sky; the
National Weather Service says bright sunshine may raise it by 10 to 18 °F);
how fast the skin cools on the way to the steady state, which sets the
frostbite times (those are Environment Canada's, by band, not computed here);
wet skin; the air's properties changing with its temperature; a face turned
away from the wind or sheltered by others, by a town or by a hood. The steady
state is what the index is: a heat loss told as a temperature.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The index of 2001, °C and km/h at 10 m: ``13.12 + 0.6215·T − 11.37·V^0.16 +
#: 0.3965·T·V^0.16``.
WCT_BASE = 13.12
WCT_AIR = 0.6215
WCT_WIND = 11.37
WCT_BOTH = 0.3965
WCT_POWER = 0.16
#: Where the index is defined: air at or below 10 °C, wind from 4.8 km/h (3 mph).
WARMEST_AIR_C = 10.0
CALMEST_WIND_KMH = 4.8
#: The page's range: the coldest air of the index's tables, and a storm's wind.
COLDEST_AIR_C = -50.0
STRONGEST_WIND_KMH = 100.0

#: Environment Canada's bands of risk, each by its warmest reported value:
#: low 0 to −9, moderate −10 to −27, high −28 to −39, very high −40 to −47,
#: severe −48 to −54, extreme −55 or colder.
RISKS: tuple[tuple[str, int], ...] = (
    ("low", 0),
    ("moderate", -10),
    ("high", -28),
    ("very_high", -40),
    ("severe", -48),
    ("extreme", -55),
)
#: The minutes in which exposed skin can freeze, by band (Environment Canada):
#: 10 to 30, 5 to 10, 2 to 5, under 2.
FREEZE_MINUTES: tuple[tuple[str, float, float], ...] = (
    ("high", 10.0, 30.0),
    ("very_high", 5.0, 10.0),
    ("severe", 2.0, 5.0),
    ("extreme", 0.0, 2.0),
)

#: The Beaufort forces 1 to 12 by their lowest speed, km/h (Wikipedia,
#: "Beaufort scale": light air 1–5, light breeze 6–11, … hurricane force ≥ 118).
BEAUFORT_KMH: tuple[float, ...] = (1.0, 6.0, 12.0, 20.0, 29.0, 39.0, 50.0, 62.0, 75.0, 89.0, 103.0, 118.0)

#: The face: a cylinder 18 cm across, 38 °C inside, 0.091 m²·K/W of tissue to
#: the skin, a walker's 1.34 m/s, the wind at the face two thirds of the
#: station's (Bluestein and Osczevski).
FACE_DIAMETER_M = 0.18
CORE_C = 38.0
TISSUE_M2K_W = 0.091
WALK_M_S = 1.34
FACE_SHARE = 2.0 / 3.0
KMH_PER_M_S = 3.6

#: Air at 0 °C and 1 bar (Engineering ToolBox): kinematic viscosity, m²/s;
#: thermal conductivity, W/(m·K); dynamic viscosity, Pa·s; heat capacity,
#: J/(kg·K); and Prandtl's number from them, ``μ·c_p/k``.
AIR_NU_M2_S = 13.49e-6
AIR_K_W_MK = 0.02435
AIR_MU_PA_S = 17.22e-6
AIR_CP_J_KGK = 1006.0
AIR_PR = AIR_MU_PA_S * AIR_CP_J_KGK / AIR_K_W_MK

#: Skin's emissivity (Wikipedia, "Emissivity": 0.97–0.999) and Stefan and
#: Boltzmann's constant, W/(m²·K⁴) (CODATA).
SKIN_EMISSIVITY = 0.98
SIGMA = 5.670374419e-8
ZERO_C = 273.15

#: Churchill and Bernstein's correlation holds for ``Re·Pr ≥ 0.2``.
LEAST_RE_PR = 0.2
#: The steps of each steady state: each shrinks the error at least sevenfold.
STEPS = 40


def in_range(air_c: float, wind_kmh: float) -> bool:
    """Whether the index is defined there: at or below 10 °C, from 4.8 km/h."""
    return air_c <= WARMEST_AIR_C and wind_kmh >= CALMEST_WIND_KMH


def wind_chill_c(air_c: float, wind_kmh: float) -> float:
    """The index, °C: ``13.12 + 0.6215·T − 11.37·V^0.16 + 0.3965·T·V^0.16``."""
    if not (math.isfinite(air_c) and math.isfinite(wind_kmh)):
        raise ValueError("a temperature and a wind speed, both finite")
    if not in_range(air_c, wind_kmh):
        raise ValueError("the index is defined at or below 10 °C and from 4.8 km/h of wind")
    x = wind_kmh**WCT_POWER
    return WCT_BASE + WCT_AIR * air_c - WCT_WIND * x + WCT_BOTH * air_c * x


def reported(felt_c: float) -> int:
    """The index as the weather services report it: to whole degrees, a half up."""
    return math.floor(felt_c + 0.5)


def risk(felt_c: float) -> str:
    """Environment Canada's band for the reported index; ``"none"`` above 0."""
    shown = reported(felt_c)
    if shown > 0:
        return "none"
    band = RISKS[0][0]
    for name, warmest in RISKS:
        if shown <= warmest:
            band = name
    return band


def freeze_minutes(band: str) -> tuple[float, float] | None:
    """The minutes in which exposed skin can freeze in a band, or ``None``
    where Environment Canada gives none."""
    for name, low, high in FREEZE_MINUTES:
        if name == band:
            return low, high
    return None


def beaufort(wind_kmh: float) -> int:
    """The Beaufort force of a wind, 0 (calm) to 12."""
    if not wind_kmh >= 0:
        raise ValueError("a wind speed from naught")
    return sum(1 for low in BEAUFORT_KMH if wind_kmh >= low)


def face_wind_m_s(wind_kmh: float) -> float:
    """The air past the face, m/s: two thirds of the station's wind, and the
    walker's own 1.34 m/s into it."""
    if not wind_kmh >= 0:
        raise ValueError("a wind speed from naught")
    return FACE_SHARE * wind_kmh / KMH_PER_M_S + WALK_M_S


def reynolds(speed_m_s: float) -> float:
    """The cylinder's Reynolds number, ``v·D/ν``."""
    return speed_m_s * FACE_DIAMETER_M / AIR_NU_M2_S


def nusselt(re: float, pr: float = AIR_PR) -> float:
    """Churchill and Bernstein's surface-averaged Nusselt number of a cylinder
    in cross flow: ``0.3 + 0.62·Re^½·Pr^⅓/[1 + (0.4/Pr)^⅔]^¼ ·
    [1 + (Re/282000)^⅝]^⅘``."""
    if not re * pr >= LEAST_RE_PR:
        raise ValueError("the correlation holds for Re·Pr from 0.2")
    laminar = 0.62 * re**0.5 * pr ** (1 / 3) / (1 + (0.4 / pr) ** (2 / 3)) ** 0.25
    return 0.3 + laminar * (1 + (re / 282_000) ** (5 / 8)) ** 0.8


def convection_w_m2k(speed_m_s: float) -> float:
    """The face's convective heat transfer coefficient, W/(m²·K): ``Nu·k/D``."""
    return nusselt(reynolds(speed_m_s)) * AIR_K_W_MK / FACE_DIAMETER_M


def radiation_w_m2k(skin_c: float, air_c: float) -> float:
    """The skin's radiative heat transfer coefficient, W/(m²·K), the
    surroundings at the air's temperature: ``ε·σ·(T_s + T_a)·(T_s² + T_a²)``."""
    s = skin_c + ZERO_C
    a = air_c + ZERO_C
    return SKIN_EMISSIVITY * SIGMA * (s + a) * (s * s + a * a)


def most_loss_w_m2(air_c: float) -> float:
    """The most the face can lose, however strong the wind, W/m²: the tissue
    alone between 38 °C and the air, ``(38 − T)/0.091``."""
    return (CORE_C - air_c) / TISSUE_M2K_W


def _check_air(air_c: float) -> None:
    if not COLDEST_AIR_C <= air_c <= WARMEST_AIR_C:
        raise ValueError("the face is modelled from −50 to 10 °C")


def still_felt_c(skin_c: float, loss_w_m2: float, air_c: float) -> float:
    """The still air's temperature, °C, in which a walker's skin at ``skin_c``
    loses ``loss_w_m2``: ``Q = (h_c0 + h_r0)·(T_s − T_felt)``, the radiation's
    coefficient taken anew at each answer, from the air's temperature on."""
    still = convection_w_m2k(WALK_M_S)
    felt = air_c
    for _ in range(STEPS):
        felt = skin_c - loss_w_m2 / (still + radiation_w_m2k(skin_c, felt))
    return felt


@dataclass(frozen=True)
class Face:
    """The face's steady state in a wind: the air past it, m/s; the
    coefficients of convection and radiation, W/(m²·K); the skin's
    temperature, °C; the heat it loses, W/m²; and the felt temperature this
    model gives, °C."""

    face_wind_m_s: float
    convection_w_m2k: float
    radiation_w_m2k: float
    skin_c: float
    loss_w_m2: float
    felt_c: float


def face(air_c: float, wind_kmh: float) -> Face:
    """The face in the station's wind ``wind_kmh`` and air at ``air_c``: the
    skin's temperature and heat loss by repeating ``Q = (38 − T)/(0.091 +
    1/(h_c + h_r))``, ``T_s = 38 − 0.091·Q``, then the still air's
    temperature with the same loss."""
    _check_air(air_c)
    speed = face_wind_m_s(wind_kmh)
    convection = convection_w_m2k(speed)
    skin = (CORE_C + air_c) / 2
    loss = 0.0
    for _ in range(STEPS):
        loss = (CORE_C - air_c) / (TISSUE_M2K_W + 1 / (convection + radiation_w_m2k(skin, air_c)))
        skin = CORE_C - TISSUE_M2K_W * loss
    return Face(
        face_wind_m_s=speed,
        convection_w_m2k=convection,
        radiation_w_m2k=radiation_w_m2k(skin, air_c),
        skin_c=skin,
        loss_w_m2=loss,
        felt_c=still_felt_c(skin, loss, air_c),
    )


def limit_felt_c(air_c: float) -> float:
    """The felt temperature this model gives in an endless wind, °C: the skin
    at the air's temperature, the tissue's most loss."""
    _check_air(air_c)
    return still_felt_c(air_c, most_loss_w_m2(air_c), air_c)


@dataclass(frozen=True)
class Chill:
    """The page's weather: the air's temperature, °C, and the wind at 10 m, km/h."""

    air_c: float = -5.0
    wind_kmh: float = 30.0

    def __post_init__(self) -> None:
        if not COLDEST_AIR_C <= self.air_c <= WARMEST_AIR_C:
            raise ValueError("the air is −50 to 10 °C")
        if not CALMEST_WIND_KMH <= self.wind_kmh <= STRONGEST_WIND_KMH:
            raise ValueError("the wind is 4.8 to 100 km/h")


@dataclass(frozen=True)
class ChillFigures:
    """What the page states of a weather: the index and how it is reported,
    its band of risk, the wind's Beaufort force, the face's steady state, the
    most it can lose and the model's felt temperature in an endless wind."""

    felt_c: float
    reported_c: int
    risk: str
    beaufort: int
    face: Face
    most_loss_w_m2: float
    limit_felt_c: float


def figures(chill: Chill) -> ChillFigures:
    felt = wind_chill_c(chill.air_c, chill.wind_kmh)
    return ChillFigures(
        felt_c=felt,
        reported_c=reported(felt),
        risk=risk(felt),
        beaufort=beaufort(chill.wind_kmh),
        face=face(chill.air_c, chill.wind_kmh),
        most_loss_w_m2=most_loss_w_m2(chill.air_c),
        limit_felt_c=limit_felt_c(chill.air_c),
    )
