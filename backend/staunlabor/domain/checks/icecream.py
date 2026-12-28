"""Ice cream, checked: where a mix begins to freeze and how much of its water is ice, a litre's weight, the crystals in a gram and their size after
a second week of warm days, against others' figures; the air in a litre, worked by hand from the sources' numbers.

Read on 2026-12-28: H. D. Goff's hand calculation of the freezing curve and his Ice Cream Technology e-Book, "Overrun calculations" and "Structure
from the Ice crystals" (University of Guelph, open); J. Mo and others 2018 (open, whole); J. Mo and others 2019 (open, whole, without its
supplement).

The growth of the crystals is fitted to the first week of the measurement of 2018; so the case ``weeks`` takes the second week, which the model
has not seen. The expected values are the sources' numbers, never the engine's code.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ice_cream as engine

_CURVE_URL = "https://www.uoguelph.ca/foodscience/sites/default/files/FreezingCurveCalculation.pdf"
_BOOK = "https://books.lib.uoguelph.ca/icecreamtechnologyebook/chapter/"
_START = Source(
    cite="H. D. Goff, “Freezing Point Depression of a Mix”, University of Guelph, example problem",
    url=_CURVE_URL,
    quote="Calculate the initial freezing point of an ice cream mix containing 10% NMS, 2% whey solids, 12% sucrose, 4% 42DE CSS, and 60% water "
    "(40% total solids). … Thus, the initial freezing point temperature for this ice cream mix is –2.74°C.",
)
_CURVE = Source(
    cite="H. D. Goff, “Freezing Point Depression of a Mix”, University of Guelph, table of the freezing curve",
    url=_CURVE_URL,
    quote="% water frozen … W … g sucrose/100g water … FPDSE … FPDSA … FPDT … 60 … 24 … 92.42 … 6.45 … 1.18 … 7.63",
)
_LITRE = Source(
    cite="H. D. Goff, Ice Cream Technology e-Book, “Overrun calculations”",
    url=_BOOK + "overrun-calculations/",
    quote="Density of mix 1100 g/L, @100% Overrun, density of ice cream = 1100 g/L / (100/100 + 1) = 550 g/L",
)
_OVERRUN = Source(
    cite="H. D. Goff, Ice Cream Technology e-Book, “Overrun calculations”",
    url=_BOOK + "overrun-calculations/",
    quote="it is the % increase in volume of ice cream greater than the amount of mix used to produce that ice cream. … The density of mix can be "
    "calculated as follows: 1 / ((% fat/100 x 1.075) + ((% T.S./100 – % Fat/100) x 0.63) + (% Water/100)) = Wt. (kg)/ litre mix",
)
_NUMBER = Source(
    cite="H. D. Goff, Ice Cream Technology e-Book, “Structure from the Ice crystals”",
    url=_BOOK + "structure-from-the-ice-crystals/",
    quote="One gram of ice cream of typical composition contains … 8 x 106 ice crystals of average diameter 50 µm",
)
_WEEKS = Source(
    cite="J. Mo and others, “Time-Resolved Tomographic Quantification of the Microstructural Evolution of Ice Cream”, Materials 11, 2031 (2018), §3.3",
    url="https://doi.org/10.3390/ma11102031",
    quote="After the thermal cycling from 258 to 268 K for 7 days, the size of ice crystals increased from a modal value of 45 µm in the C0 sample to "
    "a modal value of 85 µm in the C7 sample … with the size of ice crystals increasing only by ~10 µm from sample C7 to sample C14.",
)
_RATE = Source(
    cite="J. Mo and others, “Ice Crystal Coarsening in Ice Cream during Cooling: A Comparison of Theory and Experiment”, Crystals 9, 321 (2019), §2.1",
    url="https://doi.org/10.3390/cryst9060321",
    quote="When growth is controlled by diffusion through the matrix, n takes the value 3, … where … is the mean radius at time t = 0, and K is the "
    "coarsening rate constant",
)

#: The freezing point with 60 % of the water frozen, by hand from the source's table: 22.18 g of sugars to 24 g of water, 12 g of milk solids.
_SUGARS = 100 * 22.18 / 24
_SIXTY_C = -(6.23 + (6.50 - 6.23) * (_SUGARS - 90) / 3 + 12 * 2.37 / 24)


def _air_percent() -> float:
    """The air in a litre of twice the mix's volume when 60 of 100 g of its water, 36 g in 100 g of mix, are ice."""
    mix = 0.12 * 1.075 + 0.28 * 0.63 + 0.60
    return 100 * (2 * mix - (mix - 0.36) - 0.36 / 0.917) / (2 * mix)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"sugar": s.sugar, "overrun": s.overrun, "start_um": s.start_um, "warm_c": s.warm_c, "days": s.days}


_FRESH = engine.Setup()
_WARM = engine.Setup(warm_c=-7.63, days=0.7)
_GOFF = engine.Setup(start_um=50.0)
_LAB = engine.Setup(start_um=45.0, days=14.0)
_SIXTY = engine.Setup(warm_c=_SIXTY_C, days=0.7)

CASES: tuple[Case, ...] = (
    Case(
        key="start",
        unit="°C",
        expected=lambda: -2.74,
        measured=lambda: engine.figures(_FRESH).freezing_c,
        # The source cuts its last digit off: 2.745.
        tolerance=0.003,
        sources=(_START,),
        setting=_setting(_FRESH),
    ),
    Case(
        key="curve",
        unit="%",
        expected=lambda: 60.0,
        measured=lambda: 100 * engine.figures(_WARM).frozen,
        tolerance=0.001,
        sources=(_CURVE,),
        setting=_setting(_WARM),
    ),
    Case(
        key="litre",
        unit="g",
        expected=lambda: 550.0,
        measured=lambda: engine.figures(_FRESH).litre_g,
        # The source's mix is a round 1100 g/L, the page's 1104.
        tolerance=0.005,
        sources=(_LITRE,),
        setting=_setting(_FRESH),
    ),
    Case(
        key="number",
        unit="10⁶/g",
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_GOFF).millions,
        # The source gives one digit, for an ice cream of its own.
        tolerance=0.06,
        sources=(_NUMBER,),
        setting=_setting(_GOFF),
    ),
    Case(
        key="weeks",
        unit="µm",
        expected=lambda: 95.0,
        measured=lambda: engine.figures(_LAB).cold_um,
        # The crystals' growth slowed down more than the law of the cube root has it; the source suggests the air bubbles' walls.
        tolerance=0.11,
        sources=(_WEEKS, _RATE),
        setting=_setting(_LAB),
    ),
    Case(
        key="air",
        unit="%",
        expected=_air_percent,
        measured=lambda: 100 * engine.figures(_SIXTY).air,
        tolerance=1e-6,
        sources=(_OVERRUN, _CURVE),
        setting=_setting(_SIXTY),
        derived=True,
    ),
)
