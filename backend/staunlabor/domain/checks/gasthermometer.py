"""The gas thermometer, checked against what was measured with one: Regnault's nitrogen, Amontons' own two readings worked back
to −240 °C, Chappuis' nitrogen thinned out to nothing and his carbon dioxide's miss as Callendar gives it (derived); the
molecules' speed by way of the speed of sound (Wikipedia); and how far a home measurement's zero is off (derived).

The page's own coefficients are Chappuis' at 1000 mm of mercury, so ``dioxide`` checks how the page works with them, not the
measurement itself. ``limit`` holds the limit the page's rule puts in for every gas, −273.15 °C, against the one measured on
nitrogen. The page draws the browser port (``simulate/gasthermometer.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' own or worked by hand from them, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gas_thermometer as engine

_BOOK = "G. K. Burgess and H. Le Chatelier, “The Measurement of High Temperatures”, 3rd ed., Wiley, New York, 1912"

_REGNAULT = Source(
    cite=_BOOK
    + ", p. 18, table “Mean coefficient between 0° and 100°”, volume constant: Nitrogen, 760 mm, 0.003668, 272.6",
    url="https://cdigital.cabu.uanl.mx/fg/11/1020056161/1020056161_004.pdf",
    quote="These coefficients vary also from one gas to another, as is shown by the following table, taken also from "
    "Regnault's experiments",
)
_LIMIT = Source(
    cite=_BOOK + ", p. 24 (the limit is 0.0036617)",
    url="https://cdigital.cabu.uanl.mx/fg/11/1020056161/1020056161_005.pdf",
    quote="This follows from the divergence that Chappuis and Harker found for the constant-volume nitrogen-thermometer from "
    "the normal scale of temperatures, in terms of the initial pressure",
)
_BRITANNICA = "https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Thermometry"
_CARBONIC = Source(
    cite="H. L. Callendar, “Thermometry”, Encyclopædia Britannica, 11th ed., vol. 26, 1911",
    url=_BRITANNICA,
    quote="Chappuis’s values of the pressure and expansion coefficients agree in giving 273·05° for the absolute zero, the "
    "values of the corrections θ0–T0 being 4·6° and 5·8° respectively.",
)
_AMONTONS = Source(
    cite="Wikipedia, “Absolute zero”, §Limit to the “degree of cold” (after H. L. Callendar, 1911)",
    url="https://en.wikipedia.org/wiki/Absolute_zero",
    quote="He used a scale that marked the boiling point of water at +73 and the melting point of ice at +51+1⁄2, so that the "
    "zero was equivalent to about −240 on the Celsius scale.",
)
_SOUND = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, §Typical speeds (the formula written out)",
    url="https://en.wikipedia.org/wiki/Maxwell%E2%80%93Boltzmann_distribution",
    quote="For the example above, diatomic nitrogen (approximating air) at 300 K, f = 5 and c = √(7/15) v_rms ≈ 68% v_rms ≈ "
    "84% v_p ≈ 353 m/s",
)
_RESPONSE = Source(
    cite="Wikipedia, “Simple linear regression”, §Variance of the mean response (σ²·(1/m + (x_d − x̄)²/Σ(x_i − x̄)²))",
    url="https://en.wikipedia.org/wiki/Simple_linear_regression",
    quote="the mean response at a given value of x, say x_d, is an estimate of the mean of the y values in the population at "
    "the x value of x_d",
)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's flasks, read without error, and what the case changes."""
    start: dict[str, float | str] = {"gas": "nitrogen", "hydrogen_bar": 1.5, "nitrogen_bar": 1.0, "dioxide_bar": 0.6}
    return {**start, "hot_c": 100.0, "error_mbar": 0.0, "look_c": 0.0, **values}


def _nitrogen_spread() -> float:
    return engine.flasks(engine.Setup())[1].spread_c


CASES: tuple[Case, ...] = (
    Case(
        key="regnault",
        unit="°C",
        expected=lambda: -272.6,
        measured=lambda: -1 / engine.coefficient("nitrogen", 760 * engine.MMHG_BAR),
        # Regnault's four digits: 0.003668 ± 0.0000005 is ± 0.04 °C; the rest of the 0.22 °C is between him and Chappuis.
        tolerance=1e-3,
        sources=(_REGNAULT,),
        setting=_setting(nitrogen_bar=1.01325),
    ),
    Case(
        key="limit",
        unit="°C",
        # −1/0.0036617: −273.10.
        expected=lambda: -1 / 0.0036617,
        measured=lambda: -1 / engine.coefficient("nitrogen", 0.0),
        tolerance=2e-4,
        sources=(_LIMIT,),
        derived=True,
        setting=_setting(nitrogen_bar=0.5),
    ),
    Case(
        key="dioxide",
        unit="°C",
        # The zero he finds less his correction: 273.05 − 4.6 = 268.45.
        expected=lambda: -(273.05 - 4.6),
        measured=lambda: -1 / engine.coefficient("dioxide", 1000 * engine.MMHG_BAR),
        # The correction is given to a tenth of a degree.
        tolerance=5e-4,
        sources=(_CARBONIC,),
        derived=True,
        setting=_setting(gas="dioxide", dioxide_bar=1.33322),
    ),
    Case(
        key="amontons",
        unit="°C",
        expected=lambda: -240.0,
        measured=lambda: engine.fitted(((0.0, 51.5), (100.0, 73.0)))[1],
        # The source says "about"; the two readings give −239.53.
        tolerance=2e-3,
        sources=(_AMONTONS,),
        setting=_setting(),
    ),
    Case(
        key="sound",
        unit="m/s",
        expected=lambda: 353.0,
        measured=lambda: math.sqrt(7 / 15) * engine.speed_m_s("nitrogen", 300.0),
        # The source rounds to a metre a second.
        tolerance=5e-4,
        sources=(_SOUND,),
        setting=_setting(look_c=26.85),
    ),
    Case(
        key="spread",
        unit="°C",
        # Nitrogen at 1 bar: its line's zero from Chappuis' coefficient, the six baths 0, 20 … 100 with Σ(t − 50)² = 7000.
        expected=lambda: 0.005 * _zero_n2() * math.sqrt(1 / 6 + (_zero_n2() + 50) ** 2 / 7000),
        measured=_nitrogen_spread,
        tolerance=1e-9,
        sources=(_RESPONSE,),
        derived=True,
        setting=_setting(error_mbar=5.0),
    ),
)


def _zero_n2() -> float:
    """How far below 0 °C nitrogen's line at 1 bar ends, by hand: 1/β, with β between 1/273.15 and 0.0036746."""
    return 1 / (1 / 273.15 + (0.0036746 - 1 / 273.15) / 1.33322387415)
