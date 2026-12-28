"""The light that never goes out, checked: one watt for a year, a video recorder, California's homes, a litre in the kettle, ten
litres of shower water, and the water one watt could boil in a day (derived).

What is measured is the engine's :func:`standby.figures`, which the browser port (``simulate/standbypower.ts``) is held to. Two cases
compare with rounded or measured figures of real water, and their tolerances are the difference: 7.5 % for the kettle, whose source says
"about 0.1 kWh", and 11 % for the shower, whose study does not say how cold the water came in. They are not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import standby as engine

_MEIER = "A. Meier and B. Nordman, “Low Power Mode Energy Use in California Homes”, ACEEE Summer Study 2008, "
_ACEEE = "https://www.aceee.org/files/proceedings/2008/data/papers/9_78.pdf"
_FACTOR = Source(cite=_MEIER + "p. 9-214", url=_ACEEE, quote="The term 8.76 converts the watts into kWh/year.")
_HOMES = Source(
    cite=_MEIER + "p. 9-214; “lopomo” is their word for low power mode",
    url=_ACEEE,
    quote="California’s lopomo energy use is 112 W per home (or 982 kWh/year).",
)
_PRODUCTS = Source(
    cite=_MEIER + "p. 9-215",
    url=_ACEEE,
    quote="The average California home contains about 44 products with lopomo energy use.",
)
_RECORDER = Source(
    cite="R. Paschotta, RP-Energie-Lexikon, “Bereitschaftsverluste”, on a video recorder",
    url="https://www.energie-lexikon.info/bereitschaftsverluste.html",
    quote="In Bereitschaft (Standby) benötigt er nur 4 W, dies aber für 8760 Stunden pro Jahr, was pro Jahr einen Verbrauch von "
    "35 kWh bedeutet.",
)
_KETTLE = Source(
    cite="Wikipedia, “Kilowatt-hour”, Examples",
    url="https://en.wikipedia.org/wiki/Kilowatt-hour",
    quote="Raising the temperature of 1 litre of water from room temperature to the boiling point with an electric kettle takes "
    "about 0.1 kWh.",
)
_SHOWER = Source(
    cite="Swiss Federal Office of Energy, “Wer bewusst duscht, duscht kürzer” (2017), on V. Tiefenbeck's study at ETH Zurich",
    url="https://pubdb.bfe.admin.ch/de/publication/download/8561",
    quote="Entsprechend sank der Verbrauch an 36- bis 38grädigem Warmwasser, nämlich von 45 auf 35 Liter. Pro Duschvorgang wurden so "
    "nicht nur Wasservorräte, sondern im Durchschnitt auch 0,35 kWh Energie gespart",
)
_HEAT = Source(
    cite="Wikipedia, “Specific heat capacity”",
    url="https://en.wikipedia.org/wiki/Specific_heat_capacity",
    quote="Liquid water has one of the highest specific heat capacities among common substances, about 4184 J⋅kg−1⋅K−1 at 20 °C",
)

_WATT = engine.Setup(devices=1)
_FOUR = engine.Setup(devices=1, power_w=4.0)
_CALIFORNIA = engine.Setup(devices=44, power_w=112 / 44)
_LITRE = engine.Setup(days=1)
#: The study's shower before and after: 45 and 35 litres.
_BEFORE = engine.Setup(shower_min=45 / engine.SHOWER_L_MIN, days=1)
_AFTER = replace(_BEFORE, shower_min=35 / engine.SHOWER_L_MIN)

CASES: tuple[Case, ...] = (
    Case(
        key="watt",
        unit="kWh",
        expected=lambda: 8.76,
        measured=lambda: engine.figures(_WATT).standby_kwh,
        tolerance=1e-6,
        sources=(_FACTOR,),
        setting=asdict(_WATT),
    ),
    Case(
        key="recorder",
        unit="kWh",
        expected=lambda: 35.0,
        measured=lambda: engine.figures(_FOUR).standby_kwh,
        # The source rounds: 35.04.
        tolerance=0.002,
        sources=(_RECORDER,),
        setting=asdict(_FOUR),
    ),
    Case(
        key="california",
        unit="kWh",
        expected=lambda: 982.0,
        measured=lambda: engine.figures(_CALIFORNIA).standby_kwh,
        # The source rounds its watts: 981.12.
        tolerance=0.001,
        sources=(_HOMES, _PRODUCTS),
        setting=asdict(_CALIFORNIA),
    ),
    Case(
        key="litre",
        unit="kWh",
        expected=lambda: 0.1,
        measured=lambda: engine.figures(_LITRE).kettle_kwh,
        # "About", and with what the kettle itself takes up: 0.093 for the water alone.
        tolerance=0.075,
        sources=(_KETTLE,),
        setting=asdict(_LITRE),
    ),
    Case(
        key="shower",
        unit="kWh",
        expected=lambda: 0.35,
        measured=lambda: engine.figures(_BEFORE).shower_kwh - engine.figures(_AFTER).shower_kwh,
        # 0.314 for water that comes in at 10 °C; the study does not say how cold it was.
        tolerance=0.11,
        sources=(_SHOWER,),
        setting=asdict(_BEFORE),
    ),
    Case(
        key="cup",
        unit="L",
        expected=lambda: 86_400 / (4184 * 80),
        measured=lambda: engine.figures(_WATT).litres,
        tolerance=1e-6,
        sources=(_HEAT,),
        derived=True,
        setting=asdict(_WATT),
    ),
)
