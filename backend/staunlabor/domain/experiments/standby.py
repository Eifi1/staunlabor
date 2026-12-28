"""The light that never goes out (the page ``standbypower``): what devices on standby use in a year, beside a kettle and a shower.

**The model.** Energy is power times time. ``devices`` things in the household each draw the same small power, all day but for the
hours they are unplugged; a day later the same again. Beside them stand the heat in the water boiled in a day, from room
temperature to 100 °C, and the heat in the water of a day's shower: ``mass · c · warming``. A year has 365 days, 8760 hours, so one watt
kept up is 8.76 kWh, the factor A. Meier and B. Nordman use for California's homes (ACEEE Summer Study 2008).

**From the sources.** Water takes 4184 J/(kg·K) at 20 °C (Wikipedia, "Specific heat capacity"). A kettle is rated 2 to 3 kW (Wikipedia,
"Kettle"); the lower end is taken, and only the time it runs hangs on it. A shower: 45 litres of 36 to 38 °C in four minutes, the mean of V.
Tiefenbeck's study at ETH Zurich before a display was fitted. The household: 2190 kWh a year, two people in a flat, the Swiss
Federal Office of Energy's typical one, without electric heating of rooms or water.

**Assumed here:** the cold water at 10 °C, the room at 20 °C, a litre as a kilogram.

**Left out:** what the kettle's own body and the water heater lose, how the shower's heat is made (it is heat, not electricity: a heat
pump draws only part of it from the mains), devices whose standby power rises and falls, and that standby power warms the room.
"""

from __future__ import annotations

from dataclasses import dataclass

DAY_H = 24.0
YEAR_DAYS = 365
#: Water: the heat for a kilogram and a degree, J/(kg·K).
WATER_J_KG_K = 4184.0
#: The kettle: how many degrees the water warms (20 to 100 °C), and the power it runs at, W.
KETTLE_K = 80.0
KETTLE_W = 2000.0
#: The shower: 45 litres in four minutes, warmed from 10 to 37 °C.
SHOWER_L_MIN = 45 / 4
SHOWER_K = 27.0
#: A typical two-person household in a Swiss flat, kWh a year.
HOME_KWH = 2190.0

DEVICES = (0, 50)
POWER_W = (0.1, 10.0)
OFF_H = (0.0, 24.0)
KETTLE_L = (0.0, 5.0)
SHOWER_MIN = (0.0, 30.0)
DAYS = (1, YEAR_DAYS)


@dataclass(frozen=True)
class Setup:
    """The devices on standby, what each draws, W, and how many hours a day they are unplugged; the water boiled, litres a day; the
    shower, minutes a day; and how many days of the year have gone by."""

    devices: int = 10
    power_w: float = 1.0
    off_h: float = 0.0
    kettle_l: float = 1.0
    shower_min: float = 4.0
    days: int = YEAR_DAYS

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the devices", self.devices, DEVICES),
            ("each one's power, W,", self.power_w, POWER_W),
            ("the hours unplugged", self.off_h, OFF_H),
            ("the water boiled, litres,", self.kettle_l, KETTLE_L),
            ("the shower, minutes,", self.shower_min, SHOWER_MIN),
            ("the days", self.days, DAYS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")
        if self.devices % 1 or self.days % 1:
            raise ValueError("devices and days are whole numbers")


@dataclass(frozen=True)
class StandbypowerFigures:
    #: What all the devices draw together while they are plugged in, W.
    standby_w: float
    #: Used up after so many days, kWh.
    standby_kwh: float
    kettle_kwh: float
    shower_kwh: float
    #: The standby as a part of what a typical household uses in the same days.
    home_share: float
    #: What a day's standby would do instead: boil so many litres, or run the shower so many seconds.
    litres: float
    shower_s: float
    #: How long the kettle runs in a day, minutes, and the power of the shower's heat, W.
    kettle_min: float
    shower_w: float


def figures(s: Setup) -> StandbypowerFigures:
    standby_w = s.devices * s.power_w
    boil_j = WATER_J_KG_K * KETTLE_K
    shower_w = SHOWER_L_MIN / 60 * WATER_J_KG_K * SHOWER_K
    # A day's worth of each, J.
    standby_j = standby_w * (DAY_H - s.off_h) * 3600
    kettle_j = s.kettle_l * boil_j
    shower_j = s.shower_min * 60 * shower_w
    to_kwh = s.days / 3.6e6
    return StandbypowerFigures(
        standby_w=standby_w,
        standby_kwh=standby_j * to_kwh,
        kettle_kwh=kettle_j * to_kwh,
        shower_kwh=shower_j * to_kwh,
        home_share=standby_j * YEAR_DAYS / 3.6e6 / HOME_KWH,
        litres=standby_j / boil_j,
        shower_s=standby_j / shower_w,
        kettle_min=kettle_j / KETTLE_W / 60,
        shower_w=shower_w,
    )
