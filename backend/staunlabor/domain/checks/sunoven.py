"""Cooking with sunlight, checked: a measured pot that cools in the shade (its loss was fitted to the same table), a litre on the
same make of dish in another country, the test standard's straight line, the heat in a litre; and derived, where a small dish's
pot comes to rest and how long the page's litre takes, summed second by second.

What is measured is the engine's :func:`solar_cooker.figures` and :func:`solar_cooker.after`, which the browser port
(``simulate/sunoven.ts``) is held to. A setting's ``start_c`` is the water at the start, ``minutes`` how long ago that was.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import solar_cooker as engine

_THESIS = (
    "S. S. Gawande, “Development and Evaluation of Concentrating Folding Dish Type Solar Cooker” (M.Tech. thesis, "
    "DBSKKV Dapoli, 2019)"
)
_THESIS_URL = "https://krishikosh.egranth.ac.in/server/api/core/bitstreams/00db28f8-e3ce-4cee-b13f-3de30f70e1d9/content"
_COOLING = Source(
    cite=f"{_THESIS}, appendix IV, the row “12:00, 100 min, 55.4 °C, 24.6 °C” of the water cooling test, which begins at 96.3 °C",
    url=_THESIS_URL,
    quote="Average ambient temperature (Ta) for the entire test of water heating and water cooling test was 30.8°C.",
)
_MULLICK = Source(
    cite=f"{_THESIS}, review of literature, on Mullick and others (1991)",
    url=_THESIS_URL,
    quote="From these two tests, analysis was made and found out as overall heat loss factor (F’UL), 17.2 W/m2 K from sensible "
    "water cooling curve and optical efficiency factor (F’ηo), 0.42, from sensible water heating curve.",
)
_LUBUMBASHI = (
    "S. Balume Baderha and others, “Sustainable cooking solutions in Sub-Saharan Africa: Experimental assessment of locally "
    "manufactured solar cookers in Lubumbashi” (preprint, Research Square, 2026)"
)
_LUBUMBASHI_URL = "https://www.researchsquare.com/article/rs-9358420/v1"
_NINETY = Source(
    cite=f"{_LUBUMBASHI}, results, figure 5a; appendix A gives 1 L and 780 to 920 W/m²",
    url=_LUBUMBASHI_URL,
    quote="The commercial parabolic cooker (SK14) exhibited the fastest heating, reaching 90 °C within 10-15 min",
)
_DISH = Source(
    cite=f"{_LUBUMBASHI}, materials",
    url=_LUBUMBASHI_URL,
    quote="The SK14 parabolic solar cooker (E.G. Solar, Germany) consists of a rigid parabolic reflector with a diameter of "
    "approximately 1.4 m made of aluminium panels.",
)
_KILOJOULES = Source(
    cite=f"{_LUBUMBASHI}, note to table 2",
    url=_LUBUMBASHI_URL,
    quote="we calculated the power required to heat 1 litre of water from 25°C to 90°C using an electric kettle (90-95% "
    "efficiency). The useful thermal energy required is 272 kJ",
)
_BIGELOW = (
    "A. W. Bigelow, J. Tabatchnick, C. Hughes, “Development and Implementation of a Performance Evaluation Process (PEP) for "
    "Solar Thermal Cooking Devices”, ISES Solar World Congress 2021"
)
_BIGELOW_URL = "https://proceedings.ises.org/conference/swc2021/papers/swc2021-0078-Bigelow.pdf"
_LINE = Source(
    cite=f"{_BIGELOW}, findings, figure 6",
    url=_BIGELOW_URL,
    quote="the regression line equation y = -0.5653x + 86.221. When the regression line for this example is evaluated for x at a "
    "temperature difference of 50 degrees C, the resulting standardized cooking power is 58 W",
)
_NEWTON = Source(
    cite=f"{_BIGELOW}, findings",
    url=_BIGELOW_URL,
    quote="the regression line also provides two additional aspects of the solar cooker: 1) the heat loss coefficient (the slope), "
    "and the initial cooking power (the y-intercept).",
)

_PAGE = engine.Cooker()
#: The thesis's dish and air; the share plays no part in the shade.
_SK14 = engine.Cooker(dish_m=1.4, sun_w_m2=420.0, share=0.23, air_c=30.8)
#: The other study's, a dish of the same make as the thesis's: the middle of its sun. The 25 °C and the share of 0.42 are ours, not the
#: trial's; with the thesis's 0.23 the model is at 63 °C after 12.5 min, so the case shows only that some 0.42 can be reached.
_BELGIUM = engine.Cooker(dish_m=1.4, sun_w_m2=850.0, air_c=25.0)
#: A dish that gives the source's 86.221 W at 700 W/m², and the source's loss.
_COOKIT = engine.Cooker(
    dish_m=math.sqrt(4 * 86.221 / (math.pi * 0.42 * 700.0)), sun_w_m2=700.0, share=0.42, loss_w_k=0.5653, air_c=20.0
)
_SMALL = engine.Cooker(dish_m=0.4)
#: How long the Belgian litre takes to 90 °C in the model, min: the energy case stands at that moment.
_TO_NINETY_MIN = (4186 + 1.56 * 920) / 0.92 / 60 * -math.log(1 - 65 * 0.92 / (0.42 * 850 * math.pi * 0.7 * 0.7))


def _setting(cooker: engine.Cooker, start_c: float, minutes: float, shaded: bool = False) -> dict[str, float | str]:
    sky = "shade" if shaded else "sun"
    return {**asdict(cooker), "start_c": start_c, "minutes": minutes, "sky": sky}


def _boil_by_steps() -> float:
    """The page's litre from 20 to 100 °C, second by second by the midpoint rule, min."""
    water, seconds, power = 20.0, 0, 0.42 * 850 * math.pi / 4
    heat = 4186 + 1.56 * 920
    while True:
        middle = water + (power - 0.92 * (water - 20)) / heat / 2
        step = (power - 0.92 * (middle - 20)) / heat
        if water + step >= 100:
            return (seconds + (100 - water) / step) / 60
        water, seconds = water + step, seconds + 1


CASES: tuple[Case, ...] = (
    Case(
        key="cooling",
        unit="°C",
        expected=lambda: 55.4,
        measured=lambda: engine.after(_SK14, 96.3, 6000, True),
        # A thermometer's row; the loss was fitted to the whole table.
        tolerance=0.01,
        sources=(_COOLING,),
        setting=_setting(_SK14, 96.3, 100.0, True),
    ),
    Case(
        key="ninety",
        unit="°C",
        expected=lambda: 90.0,
        measured=lambda: engine.after(_BELGIUM, 25.0, 750, False),
        # The source says 10 to 15 min: the model is at 81 °C after 10 min and at 100 °C before 15.
        tolerance=0.1,
        sources=(_NINETY, _DISH, _MULLICK),
        setting=_setting(_BELGIUM, 25.0, 12.5),
    ),
    Case(
        key="line",
        unit="W",
        expected=lambda: 58.0,
        measured=lambda: engine.figures(_COOKIT, 70.0, False).net_w,
        # The source rounds 57.956 W.
        tolerance=0.001,
        sources=(_LINE,),
        setting=_setting(_COOKIT, 70.0, 0.0),
    ),
    Case(
        key="energy",
        unit="kJ",
        expected=lambda: 272.0,
        measured=lambda: (
            engine.figures(_BELGIUM, engine.after(_BELGIUM, 25.0, 60 * _TO_NINETY_MIN, False), False).water_kj
        ),
        # The source rounds 272.09 kJ.
        tolerance=0.001,
        sources=(_KILOJOULES,),
        setting=_setting(_BELGIUM, 25.0, _TO_NINETY_MIN),
    ),
    Case(
        key="rest",
        unit="°C",
        # 44.86 W against 0.92 W a degree: 48.76 degrees above the air.
        expected=lambda: 20 + 0.42 * 850 * math.pi * 0.2 * 0.2 / 0.92,
        measured=lambda: engine.after(_SMALL, 20.0, 60 * 3000, False),
        # After 50 hours nothing is missing any more.
        tolerance=1e-6,
        sources=(_NEWTON,),
        derived=True,
        setting=_setting(_SMALL, 20.0, 3000.0),
    ),
    Case(
        key="boil",
        unit="min",
        expected=_boil_by_steps,
        measured=lambda: engine.figures(_PAGE, 20.0, False).boil_min or 0.0,
        # The last second is cut in a straight line.
        tolerance=1e-6,
        sources=(_NEWTON, _MULLICK),
        derived=True,
        setting=_setting(_PAGE, 20.0, 0.0),
    ),
)
