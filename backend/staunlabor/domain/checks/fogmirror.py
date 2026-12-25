"""When the mirror fogs, checked: the dew point of two rooms against the numbers German Wikipedia's "Taupunkt" gives; and by
hand from the sources' numbers (derived) winter air warmed to the room's temperature, a dry pane's warming, the most
water on the spectacles and the moment they are clear again.

All sources were read on 2026-12-25; of Margrain and Owen's paper on real spectacles only the abstract, which gives no
times. The winter air is worked from the humidity table of the German insurers' transport information service, as English
Wikipedia prints it, which knows nothing of the Magnus formula.

There is no fine time loop on the page to hold: it draws the browser port (``simulate/fogmirror.ts``), held to this engine
by ``simulate/cases``. The two times of the fog are stepped here once more, by another method and with the sources' numbers.
"""

from __future__ import annotations

import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dew_point as engine

_TAUPUNKT = Source(
    cite="Wikipedia (de), “Taupunkt”, §Bauphysik",
    url="https://de.wikipedia.org/wiki/Taupunkt",
    quote="Bei einer Innenraumtemperatur von 18 °C und einer relativen Luftfeuchtigkeit von 40 % liegt der Taupunkt bei "
    "rund 4 °C. Liegt die Innentemperatur bei 22 °C und die Luftfeuchtigkeit bei 70 %, ergibt sich ein Taupunkt von ca. "
    "16 °C.",
)
_TABLE = Source(
    cite="Wikipedia, “Humidity”, table “Absolute humidity of Earth's atmosphere at sea level in g/m³”, after the German "
    "Insurance Association's Transport Information Service",
    url="https://en.wikipedia.org/wiki/Humidity",
    quote="20 °C: 0, 1.7, 3.5, 5.2, 6.9, 8.7, 10.4, 12.1, 13.8, 15.6, 17.3 … 0 °C: 0, 0.5, 1.0, 1.5, 1.9, 2.4, 2.9, 3.4, "
    "3.9, 4.4, 4.8 (0 % to 100 % relative humidity)",
)
_MAGNUS = Source(
    cite="Wikipedia, “Dew point”, §Calculating the dew point",
    url="https://en.wikipedia.org/wiki/Dew_point",
    quote="γ(T, RH) = ln(RH/100) + bT/(c + T); T_d = cγ(T, RH)/(b − γ(T, RH)); where b = 17.625 and c = 243.04 °C.",
)
_PLATE = Source(
    cite="Wikipedia, “Heat transfer coefficient”, §External flow, vertical plane",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="For laminar flows, the following correlation is slightly more accurate. … h = (k/L)·(0.68 + 0.67·Ra_L^(1/4)/"
    "(1 + (0.492/Pr)^(9/16))^(4/9)), 10⁻¹ < Ra_L < 10⁹",
)
_RATIO = Source(
    cite="Wikipedia, “Psychrometrics”, §Psychrometric ratio",
    url="https://en.wikipedia.org/wiki/Psychrometrics",
    quote="The psychrometric ratio of air-water vapor mixtures is approximately unity",
)
_GLASS = Source(
    cite="Wikipedia, “Table of specific heat capacities”",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Glass, solid: 0.840 J⋅g⁻¹⋅K⁻¹ … 2.100 J⋅cm⁻³⋅K⁻¹",
)
_AIR = Source(
    cite="Table A–9, “Properties of air at 1 atm pressure”, J. M. Cimbala's course pages, Penn State University",
    url="https://www.me.psu.edu/cimbala/me420/Links/Table_A_9_CC_Properties_of_Air.pdf",
    quote="20 °C: Thermal Conductivity k, W/m·K 0.02514 … Kinematic Viscosity ν, m²/s 1.516 × 10⁻⁵, Prandtl Number Pr 0.7309",
)
_EMITS = Source(
    cite="Wikipedia, “Emissivity”, §Emissivities of common surfaces",
    url="https://en.wikipedia.org/wiki/Emissivity",
    quote="Glass, smooth uncoated: 0.95",
)


def _conductances() -> tuple[float, float]:
    """The lens 5 cm high: by the air and by radiation, W/(m²·K), from the sources' numbers."""
    rayleigh = 9.80665 / 293.15 * 10 * 0.05**3 / 1.516e-5**2 * 0.7309
    by_air = 0.02514 / 0.05 * (0.68 + 0.67 * rayleigh**0.25 / (1 + (0.492 / 0.7309) ** (9 / 16)) ** (4 / 9))
    return by_air, 4 * 0.95 * 5.670374e-8 * 293.15**3


def _holds(t_c: float) -> float:
    """What saturated air at sea level holds, kg/kg."""
    e = 610.94 * math.exp(17.625 * t_c / (t_c + 243.04))
    return 0.622 * e / (101_325 - e)


@lru_cache(maxsize=1)
def _spectacles() -> tuple[float, float]:
    """A lens at 0 °C in air of 21 °C and 50 %: the most water, g/m², and when it is gone, s, by midpoint steps of 0.05 s."""
    by_air, by_radiation = _conductances()
    vapour = 0.5 * 610.94 * math.exp(17.625 * 21 / (21 + 243.04))
    air = 0.622 * vapour / (101_325 - vapour)
    h, t, film, most, steps, settled = 0.05, 0.0, 0.0, 0.0, 0, 0.0

    def warming(at: float) -> float:
        return ((by_air + by_radiation) * (21 - at) + 2.501e6 * by_air / 1003.5 * (air - _holds(at))) / 2100

    while film >= 0:
        middle = t + h / 2 * warming(t)
        settled = h * 1000 * by_air / 1003.5 * (air - _holds(middle))
        film += settled
        t += h * warming(middle)
        most = max(most, film)
        steps += 1
    # The last step went past naught: back by the share of it that dried nothing.
    return most, (steps - film / settled) * h


def _setting(**given: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the glass, the room, the air outside and the moment."""
    start: dict[str, float | str] = {
        "thing": "glasses",
        "room_c": 21.0,
        "humidity_pct": 50.0,
        "surface_c": 0.0,
        "outside_c": 0.0,
        "outside_pct": 80.0,
        "seconds": 0.0,
    }
    return start | given


CASES: tuple[Case, ...] = (
    Case(
        key="warm",
        unit="°C",
        expected=lambda: 16.0,
        measured=lambda: engine.figures(engine.Setup(room_c=22.0, humidity_pct=70.0)).dew_c,
        # A whole number in the source: half a degree is 3 %.
        tolerance=0.031,
        sources=(_TAUPUNKT,),
        setting=_setting(room_c=22.0, humidity_pct=70.0),
    ),
    Case(
        key="cool",
        unit="°C",
        expected=lambda: 4.0,
        measured=lambda: engine.figures(engine.Setup(room_c=18.0, humidity_pct=40.0)).dew_c,
        # A whole number in the source: half a degree is 12.5 %.
        tolerance=0.125,
        sources=(_TAUPUNKT,),
        setting=_setting(room_c=18.0, humidity_pct=40.0),
    ),
    Case(
        key="aired",
        unit="%",
        # 3.9 g/m³ at 0 °C and 80 % spread by the warming to 273.15/293.15 of it, over the 17.3 g/m³ of 20 °C.
        expected=lambda: 100 * 3.9 * 273.15 / 293.15 / 17.3,
        measured=lambda: engine.figures(engine.Setup(room_c=20.0)).aired_pct,
        # The table's 3.9 is rounded to 0.1: half a unit is 1.3 %.
        tolerance=0.015,
        sources=(_TABLE,),
        derived=True,
        setting=_setting(room_c=20.0),
    ),
    Case(
        key="warming",
        unit="°C",
        # Dry, the lens nears the room by an exponential: C over both conductances is its time.
        expected=lambda: 21 * (1 - math.exp(-100 * sum(_conductances()) / 2100)),
        measured=lambda: engine.figures(engine.Setup(humidity_pct=19.0, seconds=100.0)).glass_c,
        tolerance=1e-6,
        sources=(_PLATE, _AIR, _EMITS, _GLASS),
        derived=True,
        setting=_setting(humidity_pct=19.0, seconds=100.0),
    ),
    Case(
        key="film",
        unit="g/m²",
        expected=lambda: _spectacles()[0],
        measured=lambda: engine.figures(engine.Setup()).peak_g_m2,
        # Both sides step through time, by different methods and steps.
        tolerance=1e-6,
        sources=(_MAGNUS, _RATIO, _PLATE, _AIR, _EMITS, _GLASS),
        derived=True,
        setting=_setting(seconds=113.0),
    ),
    Case(
        key="gone",
        unit="s",
        expected=lambda: _spectacles()[1],
        measured=lambda: engine.figures(engine.Setup()).clear_s or 0.0,
        # As above; the end lies on a straight line between two steps on both sides.
        tolerance=1e-5,
        sources=(_MAGNUS, _RATIO, _PLATE, _AIR, _EMITS, _GLASS),
        derived=True,
        setting=_setting(seconds=250.0),
    ),
)
