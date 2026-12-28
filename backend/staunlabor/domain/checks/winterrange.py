"""The electric car in winter, checked: the time until the cabin is warm and the power a standing car needs overnight, against the
German automobile club ADAC; what the cold adds on a short trip, against fifteen cars measured by Green NCAP; the denser air,
against a table; the harder tyres and the heat of warming up, worked out by hand (derived).

What is measured is the engine's :func:`ev_winter_range.figures`, which the browser port (``simulate/winterrange.ts``) is held to.
Three cases compare one made-up car with measured ones, and their tolerances are what separates the two, not a rounding: the
sources say "rund 25 Minuten" (5 %), the two standing cars lie 20 % to either side of their middle, and the fifteen cars' current
includes charging losses and mostly a battery that is warmed too, which the page leaves out (20 %). They are not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ev_winter_range as engine

_ADAC_HEAT = "https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/heizung-elektroauto/"
_ADAC_WINTER = "https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/info/elektroauto-reichweite-winter"
_HEATING = "ADAC, “Fahren, ohne zu frieren: Wie gut heizen Elektroautos?” (16 December 2022)"
_WINTER = "ADAC, “Elektroauto im Winter: So sinken die Reichweiten bei Eis und Schnee” (20 November 2024)"

_WARM_UP = Source(
    cite=_HEATING + ", seven cars at −10 °C",
    url=_ADAC_HEAT,
    quote="VW ID.3 und Hyundai Kona Elektro benötigten für das komplette Aufheizen rund 25 Minuten.",
)
_HOLDING = Source(
    cite=_HEATING + ", on holding 20 °C at −10 °C in a standing car",
    url=_ADAC_HEAT,
    quote="Die Heizleistung ist mit 1,5 bis 2 kW so gering, dass niemand Angst haben muss, im Elektroauto im Stau frieren zu "
    "müssen",
)
_HEATER = Source(
    cite="K. Humphries, A. Loiselle-Lapointe, World Electric Vehicle Journal 17 (2026) 168, conclusions",
    url="https://doi.org/10.3390/wevj17040168",
    quote="heating loads were very high on cold-start at low temperatures, between 4 and 5 kW on average throughout the "
    "cold-start UDDS cycles at the lowest temperatures.",
)
_NIGHT = Source(
    cite=_WINTER + ", two cars left standing overnight at −9 to −14 °C with 22 °C inside",
    url=_ADAC_WINTER,
    quote="Der Leistungsbedarf für den elektrischen Verbrauch lag also beim e-up im Schnitt bei rund 2 Kilowatt, beim "
    "Renault Zoe bei 3 Kilowatt.",
)
_FIFTEEN = Source(
    cite=_WINTER
    + ", Green NCAP's measurements: kWh for 100 km with charging losses at +23 °C and at −7 °C, and per cent more",
    url=_ADAC_WINTER,
    quote="Audi Q4 e-tron 50 20,7 30,4 46 BYD Atto 3 18,2 25,1 38 Cupra Born 58 kWh 18,6 32,0 72 Dacia Spring 45 16,2 22,5 39 "
    "Hyundai Ioniq 5 58 kWh 18,8 34,8 85 MG5 Maximum Range 19,0 33,1 74 Nio ET7 100 kWh 17,7 30,4 72 Nissan Ariya 87 kWh 19,3 "
    "31,2 62 Ora Funky Cat 18,1 26,4 46 Renault Kangoo E-Tech Electric 21,0 42,3 101 Renault Megane E-Tech Electric EV60 16,9 "
    "30,0 78 Tesla Model 3 16,5 28,5 73 Tesla Model S 18,7 30,8 65 VW ID.5 16,1 33,4 107 XPeng G9 19,3 32,4 68",
)
_CYCLE = Source(
    cite=_WINTER + ", on how Green NCAP drove",
    url=_ADAC_WINTER,
    quote="Zugrunde liegt der WLTP-Messzyklus mit einer Länge von 23 Kilometern und einer Dauer von 30 Minuten.",
)
_AIR = Source(
    cite="Wikipedia, “Density of air”, §Dry air, table for 101.325 kPa: °C, speed of sound, density in kg/m³, impedance",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="20 343.21 1.2041 413.3 … −10 325.18 1.3414 436.1",
)
_TYRES = Source(
    cite="Regulation No 117 of the UN Economic Commission for Europe, annex 6, 6.2 (OJ L 218, 12.8.2016)",
    url="https://eur-lex.europa.eu/eli/reg/2016/1350/oj/eng",
    quote="If measurements at temperatures other than 25 °C are unavoidable (only temperatures not less than 20 °C or more than "
    "30 °C are acceptable), then a correction for temperature shall be made using the following equation, with: F r25 is the "
    "rolling resistance at 25 °C, in Newton: F r25 = F r [1 + K(t amb – 25)] … K is equal to: 0,008 for Class C1 tyres",
)

#: The fifteen cars of the table, kWh for 100 km: at 23 °C and at −7 °C.
FIFTEEN = (
    (20.7, 30.4),
    (18.2, 25.1),
    (18.6, 32.0),
    (16.2, 22.5),
    (18.8, 34.8),
    (19.0, 33.1),
    (17.7, 30.4),
    (19.3, 31.2),
    (18.1, 26.4),
    (21.0, 42.3),
    (16.9, 30.0),
    (16.5, 28.5),
    (18.7, 30.8),
    (16.1, 33.4),
    (19.3, 32.4),
)

_PAGE = engine.Drive()
_LONG = replace(_PAGE, trip_km=100.0)
_SHORT = engine.Drive(outside_c=-7.0, trip_km=23.0, speed_km_h=46.0, cabin_c=23.0)
_FROST = replace(_PAGE, outside_c=-11.5, cabin_c=22.0)


def _setting(d: engine.Drive) -> dict[str, float | str]:
    """What the page's "Set it up" sets, the two switches as naught and one."""
    return {key: float(value) for key, value in asdict(d).items()}


def _heat_by_steps() -> float:
    """What it takes to bring the cabin from −10 to 20 °C, kWh: a tenth of a second at a time, the loss of the step's middle."""
    store, loss, heater, step = 170_000.0, 1750 / 30, 4500.0, 0.1
    cabin, seconds = -10.0, 0.0
    while True:
        middle = cabin + step / 2 * (heater - loss * (cabin + 10)) / store
        after = cabin + step * (heater - loss * (middle + 10)) / store
        if after >= 20:
            return heater * (seconds + step * (20 - cabin) / (after - cabin)) / 3.6e6
        cabin, seconds = after, seconds + step


def _whole_warm_up() -> float:
    """The page's own: what warming up costs beyond holding, and holding for as long."""
    shown = engine.figures(_LONG)
    return shown.trip_warming_kwh + shown.hold_kw * shown.warm_min / 60


CASES: tuple[Case, ...] = (
    Case(
        key="minutes",
        unit="min",
        expected=lambda: 25.0,
        measured=lambda: engine.figures(_PAGE).warm_min,
        # "Rund": the page's car takes 23.9 minutes.
        tolerance=0.05,
        sources=(_WARM_UP, _HOLDING, _HEATER),
        setting=_setting(_PAGE),
    ),
    Case(
        key="heat",
        unit="kWh",
        expected=_heat_by_steps,
        measured=_whole_warm_up,
        tolerance=1e-6,
        sources=(_HOLDING, _HEATER),
        derived=True,
        setting=_setting(_LONG),
    ),
    Case(
        key="night",
        unit="kW",
        # The middle of the two cars, 2 and 3 kW; the page's 2.45 is heating and what runs besides.
        expected=lambda: 2.5,
        measured=lambda: engine.figures(_FROST).hold_kw + engine.AUX_KW,
        tolerance=0.2,
        sources=(_NIGHT,),
        setting=_setting(_FROST),
    ),
    Case(
        key="short",
        unit="kWh",
        expected=lambda: sum(cold - warm for warm, cold in FIFTEEN) / len(FIFTEEN),
        measured=lambda: (
            engine.current(_SHORT).total_kwh - engine.current(replace(_SHORT, outside_c=_SHORT.cabin_c)).total_kwh
        ),
        # 10.8 against 12.5: the cars' figure has charging losses in it, and mostly the battery's own warming.
        tolerance=0.2,
        sources=(_FIFTEEN, _CYCLE),
        setting=_setting(_SHORT),
    ),
    Case(
        key="air",
        unit="",
        expected=lambda: 1.3414 / 1.2041,
        measured=lambda: engine.figures(_PAGE).now.air_kwh / engine.figures(_PAGE).summer.air_kwh,
        # The table rounds to four decimals.
        tolerance=1e-4,
        sources=(_AIR,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="tyres",
        unit="",
        # (1 − 0.008·5)/(1 − 0.008·35) = 0.96/0.72, the regulation's correction carried on far below its 20 °C.
        expected=lambda: 0.96 / 0.72,
        measured=lambda: engine.figures(_PAGE).now.tyres_kwh / engine.figures(_PAGE).summer.tyres_kwh,
        tolerance=1e-9,
        sources=(_TYRES,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
