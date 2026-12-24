"""The energy in food, checked: 100 g of milk chocolate by the FAO's factors against the energy the United States' table
gives; the height a tonne reaches on it, worked by hand (derived); the heat muscles make for each part of work, as
Wikipedia's "Human power" has it; the warming of two litres of water by a dried gram burnt (derived); the hours a
resting body lives on the bar (derived); and the degrees it warms a bath by (derived).

The Department of Agriculture's own entry was not read (its page needs scripts); its numbers stand in Wikipedia's
"Chocolate". The same encyclopaedia's "Milk chocolate" prints 2364 kJ and more fat beside a link to the same entry;
those numbers are not used. The bath's 150 litres are the page's own.

There is no time loop: the page draws the browser port (``simulate/foodenergy.ts``), held to this engine by
``engine-cases.json``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import food_energy as engine

_FACTORS = Source(
    cite="FAO, “Food energy – methods of analysis and conversion factors”, FAO Food and Nutrition Paper 77 (2003), "
    "§3.5.1 The Atwater general factor system",
    url="https://www.fao.org/4/y5022e/y5022e04.htm",
    quote="It uses a single factor for each of the energy-yielding substrates (protein, fat, carbohydrate), regardless "
    "of the food in which it is found. The energy values are 17 kJ/g (4.0 kcal/g) for protein, 37 kJ/g (9.0 kcal/g) "
    "for fat and 17 kJ/g (4.0 kcal/g) for carbohydrates.",
)
_CHOCOLATE = Source(
    cite="Wikipedia, “Chocolate”, §Health effects, table “Candies, milk chocolate” (100 g, after the USDA’s database)",
    url="https://en.wikipedia.org/wiki/Chocolate",
    quote="water = 1.5 g … kJ = 2240 … protein = 7.6 g … fat = 29.7 … carbs = 59.4 … sugars = 51.5 g",
)
_HEIGHT = Source(
    cite="Wikipedia, “Potential energy”, §Potential energy for near-Earth gravity",
    url="https://en.wikipedia.org/wiki/Potential_energy",
    quote="U_g = mgh, where m is the mass in kilograms, g is the local gravitational field (9.8 metres per second "
    "squared on Earth), h is the height above a reference level in metres, and U is the energy in joules.",
)
_MUSCLE = Source(
    cite="Wikipedia, “Human power”, §Available power",
    url="https://en.wikipedia.org/wiki/Human_power",
    quote="The efficiency can be as high as 56% in the first 30 seconds, then gradually declines to an average of 25% "
    "over many minutes. That means the human body generates 3 watts of waste heat for every watt of mechanical output "
    "power when that output is sustained for more than a few minutes.",
)
_REST = Source(
    cite="Wikipedia, “Human power”, §Available power",
    url="https://en.wikipedia.org/wiki/Human_power",
    quote="Normal human metabolism produces heat at a basal metabolic rate of around 80 watts (0.1 Hp).",
)
_BURNT = Source(
    cite="Wikipedia, “Atwater system”, §Assumptions … and §Variations in heats of combustion of food constituents",
    url="https://en.wikipedia.org/wiki/Atwater_system",
    quote="sucrose has a heat of combustion of 3.95 kcal/g (16.53 kJ/g) and starch 4.15 kcal/g (17.36 kJ/g). … "
    "Preliminary calculations on cow's milk suggest a value of around 5.5 kcal/g (23.0 kJ/g). … cow milk fat of 9.19 "
    "kcal/g (38.5 kJ/g).",
)
_BOMB = Source(
    cite="Wikipedia, “Calorimeter”, §Bomb calorimeters",
    url="https://en.wikipedia.org/wiki/Calorimeter",
    quote="the whole bomb, pressurized with excess pure oxygen (typically at 30 atm) and containing a weighed mass of "
    "a sample (typically 1–1.5 g) and a small fixed amount of water …, is submerged under a known volume of water "
    "(c. 2000 ml) before the charge is electrically ignited.",
)
_CALORIE = Source(
    cite="Wikipedia, “Calorie”, lead",
    url="https://en.wikipedia.org/wiki/Calorie",
    quote="in thermochemistry and nutrition it is now generally assumed that one (small) calorie (thermochemical "
    "calorie) is equal to exactly 4.184 J, and therefore one kilocalorie (one large calorie) is 4184 J or 4.184 kJ.",
)

#: 100 g of milk chocolate by hand, kJ: 7.6 g of protein, 29.7 g of fat, 59.4 g of carbohydrate.
_BAR_KJ = 17 * 7.6 + 37 * 29.7 + 17 * 59.4
#: Standard gravity, m/s².
_G = 9.80665
#: The same arithmetic by another hand: rounding only.
_EXACT = 1e-9

_PAGE = engine.Setup()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start and what the case changes."""
    out: dict[str, float | str] = {
        "food": "chocolate",
        "grams": 100.0,
        "way": "lift",
        "car_kg": 1000.0,
        "person_kg": 70.0,
        "efficiency": 0.25,
    }
    out.update(values)
    return out


def _heat_per_work() -> float:
    shown = engine.figures(engine.Setup(way="climb"))
    return shown.heat_kj / shown.lifted_kj


CASES: tuple[Case, ...] = (
    Case(
        key="label",
        unit="kJ",
        expected=lambda: 2240.0,
        measured=lambda: engine.figures(_PAGE).energy_kj,
        # The table rounds to its last figure, 10 kJ.
        tolerance=0.005,
        sources=(_CHOCOLATE, _FACTORS),
        setting=_setting(),
    ),
    Case(
        key="car",
        unit="m",
        expected=lambda: _BAR_KJ * 1000 / (1000 * _G),
        measured=lambda: engine.figures(_PAGE).height_m,
        tolerance=_EXACT,
        sources=(_HEIGHT, _FACTORS, _CHOCOLATE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="muscle",
        unit="",
        expected=lambda: 3.0,
        measured=_heat_per_work,
        tolerance=_EXACT,
        sources=(_MUSCLE,),
        setting=_setting(way="climb"),
    ),
    Case(
        key="bomb",
        unit="K",
        # 51.5 g of sugars, 7.9 g of other carbohydrate, in 98.5 g without water; 2 kg of water.
        expected=lambda: (23.0 * 7.6 + 38.5 * 29.7 + 16.53 * 51.5 + 17.36 * 7.9) / 98.5 / (2 * 4.184),
        measured=lambda: engine.figures(_PAGE).rise_k,
        tolerance=_EXACT,
        sources=(_BURNT, _BOMB, _CALORIE, _CHOCOLATE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="rest",
        unit="h",
        expected=lambda: _BAR_KJ * 1000 / 80 / 3600,
        measured=lambda: engine.figures(_PAGE).rest_h,
        tolerance=_EXACT,
        sources=(_REST, _FACTORS, _CHOCOLATE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="bath",
        unit="K",
        expected=lambda: _BAR_KJ / 4.184 / 150,
        measured=lambda: engine.figures(_PAGE).bath_k,
        tolerance=_EXACT,
        sources=(_CALORIE, _FACTORS, _CHOCOLATE),
        derived=True,
        setting=_setting(),
    ),
)
