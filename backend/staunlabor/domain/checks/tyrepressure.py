"""A car on four postcards, checked: Zinn's square inch, Dressel's light bicycle and one of his ink prints, three car tyres of
Road & Track with their measured patches, and the postcard itself (derived from the sheet's size).

What is measured is the engine's :func:`tyre_footprint.figures`, which the browser port (``simulate/tyrepressure.ts``) is held to.
Two cases compare the rule with a real tyre, and their tolerances are the difference: 5 % for the bicycle's print, 12 % for the
cars'. They show how good the rule is and are not to be tightened. The bicycle's print is one alone: over all his tyres its author
found the opposite, "Contact patch area tends to be less than the value of vertical load divided by inflation pressure" (Dressel's
conclusion 8).
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tyre_footprint as engine

_POUND_KG = 0.45359237
_INCH_CM = 2.54
#: One pound-force on a square inch, bar.
_PSI_BAR = _POUND_KG * 9.80665 / (_INCH_CM * _INCH_CM) / 10

_ZINN = Source(
    cite="L. Zinn, “Tech FAQ: More on fast-rolling tires”, VeloNews, 27 March 2012, as quoted in Wikipedia, “Bicycle tire”",
    url="https://en.wikipedia.org/wiki/Bicycle_tire",
    quote="since there is a pressure of 100 pounds per square inch in your tire, then the area of contact is one square inch.",
)
_THESIS = (
    "A. E. Dressel, “Measuring and Modeling the Mechanical Properties of Bicycle Tires” (dissertation, University of "
)
_THESIS += "Wisconsin-Milwaukee, 2013)"
_THESIS_URL = "https://minds.wisconsin.edu/handle/1793/93743"
_LIGHT = Source(
    cite=f"{_THESIS}, §1.2.1",
    url=_THESIS_URL,
    quote="At 19.2 kg on tires inflated to 3.5 bar, and assuming an even weight distribution, the test bicycle would have a "
    "contact patch area under each tire of about 270 mm².",
)
_PRINT = Source(
    cite=f"{_THESIS}, figures 3-2 and 4-1 (one tyre under 31 kg at 100 psi)",
    url=_THESIS_URL,
    quote="Contact patch on the plate image area = 15479 square pixels (461.7 mm²), which, when assuming a uniform pressure, "
    "yields a pressure of 0.6587 N/mm² (95.5% of inflation pressure).",
)
_ROAD_TRACK = Source(
    cite="“New Summer Rubber”, Road & Track, July 2011, scanned on Barry’s Tire Tech; rubber and grooves of the three patches: "
    "23.0 + 11.5, 23.9 + 9.2 and 23.7 + 12.3 square inches",
    url="https://barrystiretech.com/road-and-track-july-2011-new-summer-rubber/",
    quote="Measurements were taken under a load of 970 lb. on a suspension with 2 degrees of static negative camber. Tires "
    "were mounted on 17 x 8 wheels, and inflated to 32 psi.",
)
_SHEET = Source(
    cite="Wikipedia, “Paper size”, table of the A series (ISO 216), A6 in millimetres",
    url="https://en.wikipedia.org/wiki/Paper_size",
    quote="105 × 148",
)

_INCH = engine.Rig("bike", 200 * _POUND_KG, 100 * _PSI_BAR)
_KOOIJMAN = engine.Rig("bike", 19.2, 3.5)
_MAXXIS = engine.Rig("bike", 62.0, 100 * _PSI_BAR)
_SUMMER = engine.Rig("car", 4 * 970 * _POUND_KG, 32 * _PSI_BAR)
#: The car whose four tyres stand on a postcard each at 2.3 bar: 23 N on every square centimetre of 10.5 cm by 14.8 cm.
_FOUR_CARDS = engine.Rig("car", 4 * 23 * 10.5 * 14.8 / 9.80665, 2.3)

CASES: tuple[Case, ...] = (
    Case(
        key="inch",
        unit="cm²",
        expected=lambda: _INCH_CM * _INCH_CM,
        measured=lambda: engine.figures(_INCH).patch_cm2,
        tolerance=1e-6,
        sources=(_ZINN,),
        setting=asdict(_INCH),
    ),
    Case(
        key="light",
        unit="cm²",
        expected=lambda: 2.7,
        measured=lambda: engine.figures(_KOOIJMAN).patch_cm2,
        # The source says "about": 269 mm² unrounded.
        tolerance=0.005,
        sources=(_LIGHT,),
        setting=asdict(_KOOIJMAN),
    ),
    Case(
        key="print",
        unit="cm²",
        expected=lambda: 4.617,
        measured=lambda: engine.figures(_MAXXIS).patch_cm2,
        # A real tyre: its print is 4.7 % larger than the rule's patch; most of the thesis's were smaller than it.
        tolerance=0.05,
        sources=(_PRINT,),
        setting=asdict(_MAXXIS),
    ),
    Case(
        key="summer",
        unit="cm²",
        expected=lambda: (23.0 + 11.5 + 23.9 + 9.2 + 23.7 + 12.3) / 3 * _INCH_CM * _INCH_CM,
        measured=lambda: engine.figures(_SUMMER).patch_cm2,
        # Three real tyres: the rule's patch is 12 % smaller than their mean.
        tolerance=0.125,
        sources=(_ROAD_TRACK,),
        setting=asdict(_SUMMER),
    ),
    Case(
        key="postcard",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_FOUR_CARDS).postcards,
        tolerance=1e-6,
        sources=(_ZINN, _SHEET),
        derived=True,
        setting=asdict(_FOUR_CARDS),
    ),
)
