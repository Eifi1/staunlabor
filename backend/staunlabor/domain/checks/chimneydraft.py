"""A chimney's draught, checked: the pull of a hundred-foot stack against the 0.67 inches of water a boiler maker's book
works out; the speed in the page's chimney against Péclet's formula as Rankine prints it; the speed in the solar tower of
Manzanares against the 12 and the 15 m/s its engineers report; the pull that turns round in summer against Wikipedia's formula; and, derived,
the best temperature for air from Rankine's half density, and the speed in a sheet-metal duct from the Engineering
ToolBox's formula.

The row named Wikipedia's "Stack effect", "Chimney" and "Solar updraft tower". They give the pull and an estimate of the
flow through one opening, the tower's size but neither its warming nor its wind, and no best temperature; "Chimney" even
divides by the outside temperature where "Stack effect" and "Flue-gas stack" divide by the inside one. The friction and
the best temperature are Rankine's, read from the scan's pages 287 to 289; the tower's numbers its engineers'.
The row's "300 degrees" holds for his example, 50 °F outside and 604 °F inside; for plain air the page has 293 °C there.

The expected values are the sources' own, or worked out here from them by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chimney_draught as engine

_CITE_RANKINE = (
    "W. J. M. Rankine, A Manual of the Steam Engine and Other Prime Movers (3rd ed., London: Griffin, 1866), Art. 233"
)
_SCAN = "https://archive.org/details/amanualsteameng01rankgoog/page"
_URL_TOOLBOX = "https://www.engineeringtoolbox.com/natural-draught-ventilation-d_122.html"
_CITE_TOOLBOX = "The Engineering ToolBox, “Natural Draft – Air Flow Volume and Velocity”"

_BABCOCK = Source(
    cite="Babcock & Wilcox Co., Steam, its Generation and Use (35th ed., 1919), “Chimneys and Draft”, Project Gutenberg",
    url="https://www.gutenberg.org/ebooks/22657",
    quote="The force of draft at sea level (which corresponds to an atmospheric pressure of 14.7 pounds per square inch) "
    "produced by a chimney 100 feet high with the temperature of the air at 60 degrees Fahrenheit and that of the flue "
    "gases at 500 degrees Fahrenheit is, D = 0.52 × 100 × 14.7 | 1/521 − 1/961 | = 0.67",
)
_PECLET = Source(
    cite=f"{_CITE_RANKINE}, p. 287",
    url=f"{_SCAN}/n316/mode/1up",
    quote="f, a co-efficient of friction, whose value for currents of gas moving over sooty surfaces is estimated by "
    "Peclet at 0·012; G, a factor of resistance for the passage of the air through the grate and the layer of fuel above "
    "it, whose value, according to the experiments of Peclet on furnaces burning from 20 to 24 lbs. of coal per square "
    "foot of grate, is 12. Then, according to a formula of Peclet, confirmed by practical experience, the “head” required "
    "to produce the draught in question is given by the equation h = u²/2g (1 + G + f l/m)",
)
_DEPTH = Source(
    cite=f"{_CITE_RANKINE}, p. 287",
    url=f"{_SCAN}/n316/mode/1up",
    quote="m, its “hydraulic mean depth,” that is, its area divided by its perimeter (see Article 99); which, for a "
    "square or round flue and chimney, is one quarter of the diameter; … The head h is expressed in feet in height of a "
    "column of the hot gas in the chimney.",
)
_COLUMNS = Source(
    cite=f"{_CITE_RANKINE}, p. 288",
    url=f"{_SCAN}/n317/mode/1up",
    quote="The head produced by the draught of a chimney is equivalent to the excess of the weight of a vertical column "
    "of cool air outside the chimney, and of the same height, above that of a vertical column of equal base, of the hot "
    "gas within the chimney",
)
_BEST = Source(
    cite=f"{_CITE_RANKINE}, p. 289",
    url=f"{_SCAN}/n318/mode/1up",
    quote="therefore, the best chimney-draught takes place when the absolute temperature of the gas in the chimney is to "
    "that of the external air as 25 to 12. … that the density of the hot gas is one-half of that of the external air. "
    "Suppose, for example, that the temperature of the external air on the ordinary scale is 50° Fahr.",
)
_DUCT = Source(
    cite=f"{_CITE_TOOLBOX}, equation (4)",
    url=_URL_TOOLBOX,
    quote="Equation (1) and (3) can be combined to express the air velocity through the duct v = ((2 g ( ρo - ρr ) h) / "
    "( λ l ρr / dh + Σ ξ ρr ))1/2 (4) … The friction coefficient used is 0.019 which is appropriate for normal galvanized "
    "steel ducts.",
)
_HOUSE = Source(
    cite=f"{_CITE_TOOLBOX}, Example",
    url=_URL_TOOLBOX,
    quote="The height of the hot air column from ground floor to outlet air duct above roof is approximately 8 m. The "
    "outside temperature is -10 oC and the inside temperature is 20 oC . A duct of diameter 0.2 m goes from 1. floor to "
    "the outlet above the roof. The length of the duct is 3.5 m. Air leakages through the building are neglected. The "
    "minor coefficients are summarized to 1.",
)
_CITE_SCHLAICH = (
    "J. Schlaich, W. Schiel, “Solar Chimneys”, Encyclopedia of Physical Science and Technology (3rd ed., 2000)"
)
_URL_SCHLAICH = "https://web.archive.org/web/20070615183950/http://www.solarmillennium.de/pdf/SolarCh.pdf"
_TOWER = Source(
    cite=f"{_CITE_SCHLAICH}, §IV",
    url=_URL_SCHLAICH,
    quote="The principle dimensions and technical data for the facility are: Chimney height: HT = 194.6 m Chimney "
    "radius: RT = 5.08 m",
)
_MEASURED = Source(
    cite=f"{_CITE_SCHLAICH}, §V",
    url=_URL_SCHLAICH,
    quote="the measured temperature rise at Manzanares was up to 17°K and the wind speed up to 12 meters per second",
)
_ATTAINED = Source(
    cite=f"{_CITE_SCHLAICH}, §IV",
    url=_URL_SCHLAICH,
    quote="Vertical wind velocity is 2.5 m/sec on start-up and can attain a maximum of 15 m/sec",
)
_STACK = Source(
    cite="Wikipedia, “Stack effect”, §Cause",
    url="https://en.wikipedia.org/wiki/Stack_effect",
    quote="ΔP = C a h (1/To − 1/Ti) … ΔP = available pressure difference, in Pa; C = 0.0342, in K/m; a = atmospheric "
    "pressure, in Pa; h = height or distance, in m; To = absolute outside temperature, in K; Ti = absolute inside "
    "temperature, in K",
)
_DOWN = Source(
    cite=_CITE_TOOLBOX,
    url=_URL_TOOLBOX,
    quote="If the outside air temperature is higher than the inside air temperature - the inside air is more dense than "
    "the outside air - and the air flows down inside in the building. Warmer outside air flows in to the upper parts of "
    "the building.",
)

#: An inch of water, pascals; a foot, metres.
_INCH_PA = 249.089
_FOOT_M = 0.3048


def _celsius(fahrenheit: float) -> float:
    return (fahrenheit - 32) / 1.8


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's chimney, and what the case changes."""
    out: dict[str, float | str] = {
        "height_m": 8.0,
        "diameter_m": 0.2,
        "inside_c": 150.0,
        "outside_c": 5.0,
        "losses": 13.0,
        "wall": "soot",
    }
    out.update(values)
    return out


_STACK_100 = engine.Chimney(height_m=100 * _FOOT_M, diameter_m=1.5, inside_c=_celsius(500.0), outside_c=_celsius(60.0))
_MANZANARES = engine.Chimney(194.6, 10.16, 37.0, 20.0, 1.0, "sheet")

CASES: tuple[Case, ...] = (
    Case(
        key="inches",
        unit="Pa",
        # 0.67 inches of water, 166.9 Pa.
        expected=lambda: 0.67 * _INCH_PA,
        measured=lambda: engine.figures(_STACK_100).pull_pa,
        # 167.6 Pa: the source rounds its answer to two digits.
        tolerance=0.01,
        sources=(_BABCOCK,),
        setting=_setting(height_m=100 * _FOOT_M, diameter_m=1.5, inside_c=_celsius(500.0), outside_c=_celsius(60.0)),
    ),
    Case(
        key="peclet",
        unit="m/s",
        # h = 8 m · (423.15/278.15 − 1) = 4.17 m of hot gas; u = √(2g·h/(13 + 0.012 · 8/0.05)).
        expected=lambda: math.sqrt(2 * 9.80665 * 8.0 * (423.15 / 278.15 - 1) / (1 + 12 + 0.012 * 8.0 / (0.2 / 4))),
        measured=lambda: engine.figures(engine.Chimney()).speed_m_s,
        # Rankine's gas is four hundredths heavier than air, the page's is air: left out on both sides.
        tolerance=1e-9,
        sources=(_PECLET, _DEPTH, _COLUMNS),
        setting=_setting(),
    ),
    Case(
        key="tower",
        unit="m/s",
        # The middle of the source's two maxima, 12 and 15 m/s.
        expected=lambda: (12.0 + 15.0) / 2,
        measured=lambda: engine.figures(_MANZANARES).speed_m_s,
        # Reaches to both maxima, 1.5 of 13.5; the collector's and the turbine's resistance are not known to the model.
        tolerance=0.112,
        sources=(_TOWER, _MEASURED, _ATTAINED),
        setting=_setting(height_m=194.6, diameter_m=10.16, inside_c=37.0, outside_c=20.0, losses=1.0, wall="sheet"),
    ),
    Case(
        key="summer",
        unit="Pa",
        # 0.0342 · 101 325 · 8 · (1/303.15 − 1/293.15) = −3.12 Pa.
        expected=lambda: 0.0342 * 101_325 * 8.0 * (1 / 303.15 - 1 / 293.15),
        measured=lambda: engine.figures(engine.Chimney(inside_c=20.0, outside_c=30.0)).pull_pa,
        # The source's 0.0342 is rounded from 0.034163.
        tolerance=0.002,
        sources=(_STACK, _DOWN),
        setting=_setting(inside_c=20.0, outside_c=30.0),
    ),
    Case(
        key="best",
        unit="°C",
        # Half as dense is, for air, twice as warm in kelvin: 2 · 283.15 K, at Rankine's 50 °F outside.
        expected=lambda: 2 * (10.0 + 273.15) - 273.15,
        measured=lambda: engine.figures(engine.Chimney(outside_c=10.0, inside_c=293.15)).best_c,
        tolerance=1e-9,
        sources=(_BEST,),
        setting=_setting(outside_c=10.0, inside_c=293.15),
        derived=True,
    ),
    Case(
        key="duct",
        unit="m/s",
        # ρo/ρr = 293.15/263.15; the source's example with a duct as long as the column is high, 8 m, not 3.5 m.
        expected=lambda: math.sqrt(2 * 9.80665 * (293.15 / 263.15 - 1) * 8.0 / (0.019 * 8.0 / 0.2 + 1)),
        measured=lambda: engine.figures(engine.Chimney(8.0, 0.2, 20.0, -10.0, 1.0, "sheet")).speed_m_s,
        tolerance=1e-9,
        sources=(_DUCT, _HOUSE),
        setting=_setting(inside_c=20.0, outside_c=-10.0, losses=1.0, wall="sheet"),
        derived=True,
    ),
)
