"""A pellet against a heap of coal, checked: a 10-gram pellet's heat against a nuclear engineer's own sum; the share of split atoms
against Wikipedia's rule for converting a burn-up; and, derived, an atom split against an atom burnt, the pellet's share of a power
station's year, a household's pellets, and the burn-up at which the page's pellet is worth a whole tonne of coal.

Told on the page: "one pellet, one tonne of coal" is the usual saying, and the World Nuclear Association has it; the start's pellet
gives 0.68 of a tonne. Wikipedia's "Nuclear fuel" has "about 100 million" for an atom against an atom; its own two energies give 50.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import uranium_pellet as engine

_TOURAN = Source(
    cite="N. Touran, “How much coal/gas/oil matches the energy of a single nuclear fuel pellet?”, What is Nuclear? (2020, updated 2023)",
    url="https://whatisnuclear.com/calcs/energy-equivalents-of-one-fuel-pellet.html",
    quote="A single uranium oxide fuel pellet weighs about 10 grams. This has 8.8 grams of uranium in it (the rest is oxygen), so, "
    'using energy density values, it contains 35,000 MJ in a typical reactor … units -1 --digits 2 "46 MW*d/kg * 10 grams * '
    '238/(238+32)" "MJ" 3.5e4',
)
_BURNUP = "https://en.wikipedia.org/wiki/Burnup"
_KAPPA = Source(
    cite="Wikipedia, “Burnup”, §Measures of burnup",
    url=_BURNUP,
    quote="A typical value is 193.7 MeV (3.1×10−11 J) of thermal energy per fission … With this value, the maximum burnup of "
    "100%FIMA, which includes fissioning not just fissile content but also the other fissionable nuclides, is equivalent to about "
    "909 GWd/t.",
)
_PLANT = Source(
    cite="Wikipedia, “Burnup”, §Measures of burnup",
    url=_BURNUP,
    quote="if a 3000 MW thermal (equivalent to 1000 MW electric at 33% efficiency, which is typical of US LWRs) plant uses 24 tonnes "
    "of enriched uranium (tU) and operates at full power for 1 year, the average burnup of the fuel is (3000 MW·365 d)/24 metric "
    "tonnes = 45.63 GWd/t",
)
_FISSION = Source(
    cite="Wikipedia, “Uranium-235”, §Fission properties",
    url="https://en.wikipedia.org/wiki/Uranium-235",
    quote="The fission of one atom of uranium-235 releases 202.5 MeV (3.24×10−11 J) inside the reactor.",
)
_CARBON = Source(
    cite="Wikipedia, “Heat of combustion”, table of higher heating values (MJ/kg, BTU/lb, kJ/mol)",
    url="https://en.wikipedia.org/wiki/Heat_of_combustion",
    quote="Carbon 32.8 14,100 393.5",
)
_DIOXIDE = Source(
    cite="Wikipedia, “Uranium dioxide”, table of properties",
    url="https://en.wikipedia.org/wiki/Uranium_dioxide",
    quote="Molar mass 270.03 g/mol … Density 10.97 g/cm3",
)
_HOUSEHOLD = Source(
    cite="cash.ch, “Strompreise sinken nächstes Jahr auf hohem Niveau leicht” (8 September 2026), on ElCom's prices",
    url="https://www.cash.ch/news/strompreise-sinken-nachstes-jahr-auf-hohem-niveau-leicht-966943",
    quote="Im Mittel bezahlt ein Vier-Personen-Haushalt mit einem Jahresverbrauch von 4500 Kilowattstunden 2027 26,45 Rappen pro "
    "Kilowattstunde.",
)
_TCE = Source(
    cite="United Nations, Energy Statistics Yearbook 2023, “Units of measurement and conversion”",
    url="https://unstats.un.org/unsd/energystats/pubs/yearbook/2023/07umc.pdf",
    quote="One TCE, in turn, is defined as 0.0293076 TJ, or 29307.6 MJ. This is derived from the standard coal equivalency of 7000 "
    "calories per gram (which corresponds to a high grade of coal and should not be confused with the average or default coal "
    "quality).",
)


def _uranium_g(diameter_mm: float, length_mm: float) -> float:
    """The uranium in a pellet at 95 % of the crystal's density, by hand."""
    return math.pi * (diameter_mm / 20) ** 2 * (length_mm / 10) * 0.95 * 10.97 * 238.03 / 270.03


#: A pellet of 10.00 g: 9.8 mm across, and as long as that takes.
_TEN_GRAMS = engine.Setup(
    diameter_mm=9.8, length_mm=10 / (0.95 * 10.97 * math.pi * 0.49**2) * 10, burnup_gwd_t=46.0, coal_mj_kg=30.0
)
#: Five per cent of all atoms by Wikipedia's 909 GWd/t.
_FIVE = engine.Setup(burnup_gwd_t=909 / 20)
_YEAR = engine.Setup(burnup_gwd_t=3 * 365 / 24)
#: Where the page's pellet gives what a tonne of coal at 29.3 MJ/kg does: 29.3 GJ over its grams, in kWh, 24 to a GWd/t.
_TONNE = engine.Setup(burnup_gwd_t=29.3e3 / 3.6 / 24 / _uranium_g(8.2, 10.5))


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {name: float(getattr(setup, name)) for name in engine.Setup.__dataclass_fields__}


CASES: tuple[Case, ...] = (
    Case(
        key="ten_grams",
        unit="GJ",
        expected=lambda: 35.0,
        measured=lambda: engine.figures(_TEN_GRAMS).heat_gj,
        # The source gives two figures.
        tolerance=0.015,
        sources=(_TOURAN,),
        setting=_setting(_TEN_GRAMS),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 5.0,
        measured=lambda: 100 * engine.figures(_FIVE).split,
        # The source reckons with 193.7 MeV a fission, the page with 202.5: 4.3 % fewer nuclei for the same heat.
        tolerance=0.05,
        sources=(_KAPPA, _FISSION),
        setting=_setting(_FIVE),
    ),
    Case(
        key="atom",
        unit="",
        expected=lambda: 3.24e-11 * 6.022e23 / 393.5e3,
        measured=lambda: engine.figures(engine.Setup()).atom_times,
        # The source's joules are rounded to three figures.
        tolerance=0.002,
        sources=(_FISSION, _CARBON),
        setting=_setting(engine.Setup()),
        derived=True,
    ),
    Case(
        key="plant",
        unit="GJ",
        # The pellet's grams of the 24 tonnes, times 3000 MW for a year.
        expected=lambda: _uranium_g(8.2, 10.5) / 24e6 * 3000 * 365 * 86.4,
        measured=lambda: engine.figures(_YEAR).heat_gj,
        tolerance=1e-9,
        sources=(_PLANT, _DIOXIDE),
        setting=_setting(_YEAR),
        derived=True,
    ),
    Case(
        key="household",
        unit="",
        # 13 500 kWh of heat, of which a gram gives 24·45.
        expected=lambda: 3 * 4500 / (24 * 45 * _uranium_g(8.2, 10.5)),
        measured=lambda: engine.figures(engine.Setup()).household_pellets or 0.0,
        tolerance=1e-9,
        sources=(_HOUSEHOLD, _PLANT, _DIOXIDE),
        setting=_setting(engine.Setup()),
        derived=True,
    ),
    Case(
        key="one_tonne",
        unit="kg",
        expected=lambda: 1000.0,
        measured=lambda: engine.figures(_TONNE).coal_kg,
        tolerance=1e-9,
        sources=(_TCE, _DIOXIDE),
        setting=_setting(_TONNE),
        derived=True,
    ),
)
