"""The winter on a low flame, checked: how warm a marmot stays in torpor, what its wakings take of the winter's energy and what the
torpor saves, against measurements; a burrow at the freezing point, the first day's cooling and the winter awake (derived).

Read on 2026-12-26: Armitage, Blumstein and Woods 2003 whole (the PDF at the authors' laboratory), Arnold and others 2011 in its
results and methods; Ortmann and Heldmaier 2000 only as its abstract; Wikipedia's articles as quoted. The two shares are the yellow-bellied marmot's, the
page's animal is the alpine marmot: hence their wide tolerances.

The expected values are the sources' figures or worked by hand, never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hibernation as engine

_ORTMANN = (
    "S. Ortmann, G. Heldmaier, “Regulation of body temperature and energy requirements of hibernating alpine marmots (Marmota "
    "marmota)”, Am. J. Physiol. 278, R698 (2000), abstract"
)
_ORTMANN_URL = "https://doi.org/10.1152/ajpregu.2000.278.3.R698"
_LEAST = Source(
    cite=_ORTMANN,
    url=_ORTMANN_URL,
    quote="During midwinter, we observed a constant minimal metabolic rate of 13.6 ml O(2) x kg(-1) x h(-1) between 5 and 15 degrees C "
    "ambient temperature, although body temperature increased from 7.8 to 17.6 degrees C, and a proportional increase of metabolic "
    "rate below 5 degrees C ambient temperature.",
)
_CONDUCTANCE = Source(
    cite=_ORTMANN,
    url=_ORTMANN_URL,
    quote="However, thermal conductance stayed minimal (7.65 +/- 1.95 ml O(2) x kg(-1) x h(-1) x degrees C(-1)) at all temperatures, "
    "thus slowing down cooling velocity when entering hibernation.",
)
_ARMITAGE = (
    "K. B. Armitage, D. T. Blumstein, B. C. Woods, “Energetics of hibernating yellow-bellied marmots (Marmota flaviventris)”, "
    "Comp. Biochem. Physiol. A 134, 101 (2003), "
)
_ARMITAGE_URL = "https://blumsteinlab.eeb.ucla.edu/wp-content/uploads/sites/104/2017/05/Armitage_etal_2003.pdf"
_ACTIVITY = Source(
    cite=_ARMITAGE + "§ 3.7",
    url=_ARMITAGE_URL,
    quote="Activity (euthermy plus arousal) required 69.4% of the energy expenditure during hibernation.",
)
_SAVED = Source(
    cite=_ARMITAGE + "§ 4.5, on hibernation at 6 °C",
    url=_ARMITAGE_URL,
    quote="For the entire hibernation period, the winter energy savings averaged 83.3% for the yellow-bellied marmot",
)
_OXYGEN = Source(
    cite=_ARMITAGE + "§ 3.7",
    url=_ARMITAGE_URL,
    quote="oxidation of 1 g of fat requires 2 l O2",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="the rate of heat loss of a body is proportional to the difference in temperatures between the body and its surroundings",
)
_FAT = Source(
    cite="Wikipedia, “Food energy”: 37 kJ/g for fats",
    url="https://en.wikipedia.org/wiki/Food_energy",
    quote="fats and ethanol have the greatest amount of food energy per unit mass",
)
_TISSUE = Source(
    cite="Wikipedia, “Table of specific heat capacities”: animal tissue, 3.500 J/(g·K)",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Animal tissue (incl. human)",
)
_WEIGHTS = Source(
    cite="W. Arnold, T. Ruf, F. Frey-Roos, U. Bruns, “Diet-independent remodeling of cellular membranes precedes seasonally changing "
    "body temperature in a hibernator”, PLoS ONE 6, e18641 (2011)",
    url="https://doi.org/10.1371/journal.pone.0018641",
    quote="estimated body mass of adult marmots at emergence from hibernation 2915±87 g, n = 172, at immergence 4466±219 g, n = 29",
)

_FROST = engine.WINTERS["cold"]
_AWAKE = engine.WINTERS["awake"]
_MILD = engine.Den(burrow_c=15.0)
_SIX = engine.Den(burrow_c=6.0)


def _setting(den: engine.Den, day: float) -> dict[str, float]:
    """What the page's "Set it up" sets, and the day of the winter it stops at."""
    return {
        "burrow_c": den.burrow_c,
        "torpor_d": den.torpor_d,
        "awake_h": den.awake_h,
        "fat_g": den.fat_g,
        "hibernates": float(den.hibernates),
        "day": day,
    }


def _day_one_c() -> float:
    """From 34 °C towards 5 °C and what 13.6 ml keep above it, for 24 of the time constant's hours."""
    rest = 5 + 13.6 / 7.65
    return rest + (34 - rest) * math.exp(-24 * 7.65 * 37 / (3.5 * 2000))


def _days_awake() -> float:
    """4466 g down to 2915 g at 7.65 ml for each of 29 degrees, kilogram and hour, two litres to the gram."""
    return math.log(4466 / 2915) * 1000 / (24 * 7.65 * 29 / 2000)


CASES: tuple[Case, ...] = (
    Case(
        key="body",
        unit="°C",
        expected=lambda: 17.6,
        measured=lambda: engine.figures(_MILD).coldest_c,
        # The least metabolism over the mean conductance, which its author gives to a quarter.
        tolerance=0.05,
        sources=(_LEAST, _CONDUCTANCE),
        setting=_setting(_MILD, 11.0),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 69.4,
        measured=lambda: 100 * engine.figures(_SIX).waking_share,
        # Another marmot, the mean of young and grown ones at 6 and 10 °C.
        tolerance=0.12,
        sources=(_ACTIVITY,),
        setting=_setting(_SIX, 200.0),
    ),
    Case(
        key="saving",
        unit="%",
        expected=lambda: 83.3,
        measured=lambda: 100 * engine.figures(_SIX).saving,
        # Another marmot, and grown ones only.
        tolerance=0.1,
        sources=(_SAVED,),
        setting=_setting(_SIX, 200.0),
    ),
    Case(
        key="cold",
        unit="g",
        expected=lambda: (13.6 + 5 * 7.65) * 24 * 4.466 / 2000,
        measured=lambda: engine.figures(_FROST).torpid_g_d,
        tolerance=1e-9,
        sources=(_LEAST, _CONDUCTANCE, _OXYGEN),
        derived=True,
        setting=_setting(_FROST, 8.0),
    ),
    Case(
        key="cooling",
        unit="°C",
        expected=_day_one_c,
        measured=lambda: engine.moment(engine.Den(), 1.0).body_c,
        tolerance=1e-9,
        sources=(_NEWTON, _CONDUCTANCE, _OXYGEN, _FAT, _TISSUE),
        derived=True,
        setting=_setting(engine.Den(), 1.0),
    ),
    Case(
        key="awake",
        unit="d",
        expected=_days_awake,
        measured=lambda: engine.figures(_AWAKE).lasts_d,
        tolerance=1e-9,
        sources=(_WEIGHTS, _CONDUCTANCE, _OXYGEN),
        derived=True,
        setting=_setting(_AWAKE, 200.0),
    ),
)
