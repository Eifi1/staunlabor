"""A roof cooler than the air in full sun (the page ``coolroof``): a very white roof takes up little sunlight and radiates heat into a sky
that sends less back.

**The balance.** The roof is taken as a thin skin, insulated below, at the temperature at which nothing is left over:
``(1 − R)·G + ε·ε_sky·σT_a⁴ + h·(T_a − T) = ε·σT⁴``. The first term is the sunlight not reflected, the second the sky's heat
radiation, the third the air's heat (a gain if the roof is the colder one), the right side the roof's own radiation. It is the
balance of the roofing standard's authors (H. Akbari, R. Levinson, P. Berdahl, "ASTM Standards for Measuring Solar Reflectance and
Infrared Emittance …", ACEEE Summer Study 1996, eq. 1), with the sky's temperature written as a share of the air's.

**The sky.** ``ε_sky = 0.727 + 0.0060·T_d``, ``T_d`` the dew point in °C: Berdahl and Fromberg's fit for clear skies by day (1982),
as D. Zhao and others list it (*Applied Physics Reviews* 6, 021306, 2019, table I). The page takes it at night as well, where their
own night line lies some 0.015 higher. The dew point is the mountain's (:mod:`lapse_rate`).

**The window.** What the sky sends less than a black body is put down wholly to 8 to 13 µm, the air's window: everywhere else the sky
counts as black. That is a simplification, for the chart of the spectrum only; the balance needs just the sum.

**The wind.** ``h = 8.3 + 2.5·v`` for the open surface and ``2.5 + 2.0·v`` under a thin polyethylene film, 1.5 cm above it, both
given for a surface of 0.58 m by 0.58 m (Zhao and others, eqs. 12 and 13; valid from 0 to 8 m/s).

**The day** is drawn, not measured: the sun as half a sine from 6 to 18 o'clock, the air equally warm and damp all day.

**What it leaves out**: clouds (a thick one closes the window), walls and trees that stand in the sky's way, dew and the heat it
sets free, dirt and ageing, the heat that comes up from the house, and that a paint does not emit equally at all wavelengths.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.lapse_rate import dew_point_c, saturation_pa
from staunlabor.domain.experiments.thermal_image import Band, band_share, exitance_w_m2, kelvin

#: The clear sky's emissivity by day: its share at a dew point of 0 °C, and what each degree adds.
SKY_AT_0 = 0.727
SKY_PER_C = 0.0060
#: The air's heat for each degree and square metre, W/(m²·K): in still air, and more for each m/s; the open surface, and under the film.
OPEN = (8.3, 2.5)
UNDER_FILM = (2.5, 2.0)
#: The air's window for heat radiation.
WINDOW = Band(8e-6, 13e-6)
#: Sunrise and sunset of the drawn day, hours.
SUNRISE_H = 6.0
SUNSET_H = 18.0
#: The balance is searched from so far below the air to so far above it, K, and the bracket halved so often.
_BELOW_K = 100.0
_ABOVE_K = 600.0
_HALVINGS = 60
#: What the engine takes: the two shares; the noon sun, W/m²; the air, °C; its relative humidity, %; the wind, m/s.
REFLECTS = (0.0, 1.0)
EMITS = (0.05, 1.0)
NOON_W_M2 = (0.0, 1_200.0)
AIR_C = (20.0, 45.0)
HUMIDITY_PCT = (20.0, 100.0)
WIND_M_S = (0.0, 8.0)


@dataclass(frozen=True)
class Roof:
    #: R: the share of the sunlight it reflects, 0.981 for the barium sulphate paint of X. Li and others (2021).
    reflects: float = 0.981
    #: ε: how much heat it radiates, as a share of a black body's; that paint's 0.95.
    emits: float = 0.95
    #: G at noon.
    noon_w_m2: float = 1000.0
    air_c: float = 30.0
    humidity_pct: float = 40.0
    wind_m_s: float = 1.0
    #: Under a thin film that lets heat radiation through and keeps the wind off.
    film: bool = False

    def __post_init__(self) -> None:
        if not REFLECTS[0] <= self.reflects <= REFLECTS[1]:
            raise ValueError("a roof reflects 0 to 1 of the sunlight")
        if not EMITS[0] <= self.emits <= EMITS[1]:
            raise ValueError("a roof's emissivity is 0.05 to 1")
        if not NOON_W_M2[0] <= self.noon_w_m2 <= NOON_W_M2[1]:
            raise ValueError("the noon sun gives 0 to 1200 W/m²")
        if not AIR_C[0] <= self.air_c <= AIR_C[1]:
            raise ValueError("the air is 20 to 45 °C")
        if not HUMIDITY_PCT[0] <= self.humidity_pct <= HUMIDITY_PCT[1]:
            raise ValueError("the humidity is 20 to 100 %")
        if not WIND_M_S[0] <= self.wind_m_s <= WIND_M_S[1]:
            raise ValueError("the wind is 0 to 8 m/s")


@dataclass(frozen=True)
class CoolroofFigures:
    #: What falls on the roof, and what of it stays, W/m².
    sun_w_m2: float
    absorbed_w_m2: float
    #: The sky's heat radiation taken up, and the roof's own given off, W/m².
    sky_w_m2: float
    emitted_w_m2: float
    #: The heat from the air, W/m²: below naught if the roof is the warmer one.
    air_w_m2: float
    #: The roof, °C.
    surface_c: float
    #: What would be left to cool with if the roof were as warm as the air, W/m²: below naught it gets warmer than the air.
    spare_w_m2: float
    #: How much of the sunlight a roof must reflect at least to stay below the air; None if even one that reflects nothing does.
    least_reflects: float | None
    dew_c: float
    #: The sky's radiation as a share of a black body's at the air's temperature.
    sky_share: float
    #: The window's share of a black body's radiation at the air's temperature, and the sky's emissivity in it.
    window_share: float
    window_sky: float


def _dew_c(roof: Roof) -> float:
    # In saturated air the air's own temperature, whatever the rounding makes of it.
    return min(roof.air_c, dew_point_c(roof.humidity_pct / 100 * saturation_pa(roof.air_c)))


def _sky_share(roof: Roof) -> float:
    return SKY_AT_0 + SKY_PER_C * _dew_c(roof)


def _sun_w_m2(roof: Roof, hour: float) -> float:
    if not 0 <= hour <= 24:
        raise ValueError("a day has the hours 0 to 24")
    if not SUNRISE_H < hour < SUNSET_H:
        return 0.0
    return roof.noon_w_m2 * math.sin(math.pi * (hour - SUNRISE_H) / (SUNSET_H - SUNRISE_H))


def _air_w_m2k(roof: Roof) -> float:
    still, by_wind = UNDER_FILM if roof.film else OPEN
    return still + by_wind * roof.wind_m_s


def surface_c(roof: Roof, hour: float) -> float:
    """The roof's temperature at ``hour``, °C: where what comes in goes out again, found by halving."""
    gains = (1 - roof.reflects) * _sun_w_m2(roof, hour)
    gains += _sky_share(roof) * exitance_w_m2(kelvin(roof.air_c), roof.emits)
    h = _air_w_m2k(roof)
    low, high = roof.air_c - _BELOW_K, roof.air_c + _ABOVE_K
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if gains + h * (roof.air_c - middle) > exitance_w_m2(kelvin(middle), roof.emits):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(roof: Roof, hour: float) -> CoolroofFigures:
    """The page's numbers at ``hour``."""
    sun, surface = _sun_w_m2(roof, hour), surface_c(roof, hour)
    absorbed = (1 - roof.reflects) * sun
    sky, black = _sky_share(roof), exitance_w_m2(kelvin(roof.air_c), roof.emits)
    window = band_share(kelvin(roof.air_c), WINDOW)
    spare = (1 - sky) * black
    return CoolroofFigures(
        sun_w_m2=sun,
        absorbed_w_m2=absorbed,
        sky_w_m2=sky * black,
        emitted_w_m2=exitance_w_m2(kelvin(surface), roof.emits),
        air_w_m2=_air_w_m2k(roof) * (roof.air_c - surface),
        surface_c=surface,
        spare_w_m2=spare - absorbed,
        least_reflects=1 - spare / sun if sun > spare else None,
        dew_c=_dew_c(roof),
        sky_share=sky,
        window_share=window,
        window_sky=1 - (1 - sky) / window,
    )
