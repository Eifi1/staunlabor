"""A person on a light bulb's power, checked: the resting rate of two groups the FAO works out itself, the eighty watts everyone quotes, a
person seated in a cinema as heating engineers count him, and two sums by hand, the mean of a day and a hall of two hundred.

Read on 2026-12-28: FAO, WHO and UNU, "Human energy requirements" (2004), chapter 5 and annex 5; Wikipedia, "Human power" and "Fan heater";
The Engineering ToolBox, "Metabolic Heat Gain from Persons". The eighty and the hundred watts are round numbers that do not say whose body
they are for; they are compared with the page's man of 70 kg, and the tolerances (2 and 3 %) are the difference, not to be tightened.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import human_power as engine

_REPORT = "FAO, WHO and UNU, “Human energy requirements” (2004), "
_CHAPTER = "https://www.fao.org/4/y5686e/y5686e07.htm"
_WOMEN = Source(
    cite=_REPORT + "table 5.1, examples",
    url=_CHAPTER,
    quote="If this PAL was from a female population, 30 to 50 years old, with mean weight of 55 kg and mean BMR of 5.40 MJ/day",
)
_MEN = Source(
    cite=_REPORT + "table 5.1, examples",
    url=_CHAPTER,
    quote="If this PAL was from a male population, 20 to 25 years old, with mean weight of 70 kg and mean BMR of 7.30 MJ/day",
)
_EIGHTY = Source(
    cite="Wikipedia, “Human power”",
    url="https://en.wikipedia.org/wiki/Human_power",
    quote="Normal human metabolism produces heat at a basal metabolic rate of around 80 watts (0.1 Hp).",
)
_SEATED = Source(
    cite="The Engineering ToolBox, “Metabolic Heat Gain from Persons”: the table's first row, average metabolic rate of a male adult, W; "
    "after older ISO and ASHRAE standards",
    url="https://www.engineeringtoolbox.com/metabolic-heat-persons-d_706.html",
    quote="Seated at rest Cinema, theater, school 100",
)
_FACTORS = Source(
    cite=_REPORT + "section 5.1",
    url=_CHAPTER,
    quote="the energy cost of activities was calculated as a multiple of BMR per minute, also referred to as the physical activity ratio (PAR)",
)
_EQUATION = Source(
    cite=_REPORT + "table 5.2: BMR in MJ/day, males from 30 to 60 years",
    url=_CHAPTER,
    quote="30-60 646 0.048kg + 3.653",
)

_PAGE = engine.Setup()
_WOMAN = engine.Setup(sex="female", mass_kg=55.0)
_YOUNG = engine.Setup(age_from=18)

CASES: tuple[Case, ...] = (
    Case(
        key="women",
        unit="MJ",
        expected=lambda: 5.40,
        measured=lambda: engine.figures(_WOMAN).basal_mj,
        # The source rounds: 5.408.
        tolerance=0.002,
        sources=(_WOMEN,),
        setting=asdict(_WOMAN),
    ),
    Case(
        key="men",
        unit="MJ",
        expected=lambda: 7.30,
        measured=lambda: engine.figures(_YOUNG).basal_mj,
        # The source rounds: 7.306.
        tolerance=0.001,
        sources=(_MEN,),
        setting=asdict(_YOUNG),
    ),
    Case(
        key="eighty",
        unit="W",
        expected=lambda: 80.0,
        measured=lambda: engine.figures(_PAGE).rest_w,
        # "Around": 81.2 for the page's man.
        tolerance=0.02,
        sources=(_EIGHTY,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="seated",
        unit="W",
        expected=lambda: 100.0,
        measured=lambda: engine.figures(_PAGE).now_w,
        # A round number for a man whose mass is not given: 97.4.
        tolerance=0.03,
        sources=(_SEATED,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="day",
        unit="W",
        # Asleep 8 h, quiet 2, at work 9.5, in the house 3, walking 1, running half an hour.
        expected=lambda: 7.013e6 / 86_400 * (8 + 2 * 1.2 + 9.5 * 1.5 + 3 * 2.8 + 3.2 + 0.5 * 6.34) / 24,
        measured=lambda: engine.figures(_PAGE).mean_w,
        tolerance=1e-6,
        sources=(_FACTORS, _EQUATION),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="hall",
        unit="kW",
        expected=lambda: 200 * 1.2 * 7.013e3 / 86_400,
        measured=lambda: engine.figures(_PAGE).hall_kw,
        tolerance=1e-6,
        sources=(_EQUATION,),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
