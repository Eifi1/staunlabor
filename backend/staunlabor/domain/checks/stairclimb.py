"""Stairs on chocolate, checked: the food for a staircase of 27 m and the rate of a climb on a moving staircase, both against what others
measured; the work up the Eiffel Tower, the chocolate for it and the power of a run in eight minutes, derived.

Read on 2026-12-26: the abstract of Teh and Aziz (2002), not the paper; Halsey, Watkins and Duggan (2012) whole, from whose table 2 the
climbers' mean mass, their pace and Bassett's figures are taken; Euronews on the race of 2019; Wikipedia on work, muscles, the metabolic
equivalent and chocolate. The two measured cases are held as widely as the measurements ask, not to rounding.

The expected values are the sources' numbers worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stair_climb as engine

_TEH = Source(
    cite="K. C. Teh, A. R. Aziz, “Heart rate, oxygen uptake, and energy cost of ascending and descending the stairs”, Med. Sci. Sports "
    "Exerc. 34, 695 (2002), abstract",
    url="https://doi.org/10.1097/00005768-200204000-00021",
    quote="subjects ascended (N = 103) and descended (N = 49) 11 stories of 180 steps, each step of 15 cm in height, for a total vertical "
    "displacement of 27.0 m. […] The estimated gross energy expended during ascending and descending were 19.7 and 9.0 kcal",
)
_HALSEY = (
    "L. G. Halsey, D. A. R. Watkins, B. M. Duggan, “The Energy Expenditure of Stair Climbing One Step and Two Steps at a Time”, PLoS ONE 7, "
    "e51213 (2012), table 2"
)
_HALSEY_URL = "https://doi.org/10.1371/journal.pone.0051213"
_TEH_ROW = Source(
    cite=f"{_HALSEY}: participants, pattern, steps a minute/duration in s, step in m, mean mass in kg, method, kcal a minute",
    url=_HALSEY_URL,
    quote="Teh and Aziz (2002) | 103 | Single | 95/116 | 0.15 | 61 | Public stairway (Single ascent of 27 m) | 10.2",
)
_BASSETT_ROW = Source(
    cite=f"{_HALSEY}: participants, pattern, steps a minute, step in m, mean mass in kg, method, kcal a minute",
    url=_HALSEY_URL,
    quote="Bassett et al. (1997) | 18 | Single | 70 | 0.20 | 67 | Motorised escalator | 10.1",
)
_WORK = Source(
    cite="Wikipedia, “Work (physics)”, §Work by gravity",
    url="https://en.wikipedia.org/wiki/Work_(physics)",
    quote="Notice that the work done by gravity depends only on the vertical movement of the object.",
)
_RACE = Source(
    cite="Euronews, “Runner scales Eiffel Tower's 1,665 steps in under eight minutes”, 14 March 2019",
    url="https://www.euronews.com/2019/03/14/runner-scales-eiffel-tower-s-1-665-steps-in-under-eight-minutes",
    quote="all try to scale the 276-metre structure's stairs as fast as possible. […] The five-time winner climbed the 1,665 stairs in "
    "under 8 minutes.",
)
_MUSCLE = Source(
    cite="Wikipedia, “Human power”",
    url="https://en.wikipedia.org/wiki/Human_power",
    quote="The efficiency can be as high as 56% in the first 30 seconds, then gradually declines to an average of 25% over many minutes.",
)
_REST = Source(
    cite="Wikipedia, “Metabolic equivalent of task”",
    url="https://en.wikipedia.org/wiki/Metabolic_equivalent_of_task",
    quote="One MET is defined as 1 kcal/kg/hour and is roughly equivalent to the energy cost of sitting quietly.",
)
_CHOCOLATE = Source(
    cite="Wikipedia, “Chocolate”, the nutrition table of 100 g of milk chocolate",
    url="https://en.wikipedia.org/wiki/Chocolate",
    quote="kJ = 2240 … protein = 7.6 g … fat = 29.7",
)

#: Written out again: standard gravity, m/s², the kilocalorie, J, and the tower's height, m, with the page's person, kg.
_GRAVITY, _KCAL_J, _TOWER_M, _PERSON = 9.80665, 4184.0, 276.0, 70.0


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "goal": setup.goal,
        "person_kg": setup.person_kg,
        "pace_min": setup.pace_min,
        "step_cm": setup.step_cm,
        "efficiency": setup.efficiency,
    }


def _hand_grams() -> float:
    """The muscles' four parts of the work and an hour's kilocalorie a kilogram, over 22.4 kJ a gram."""
    seconds = _TOWER_M / 0.166  # A step a second.
    return (4 * _PERSON * _GRAVITY * _TOWER_M + _PERSON * _KCAL_J * seconds / 3600) / 22_400


_PAGE = engine.Setup()
_STAIRWELL = engine.Setup(goal="stairwell", person_kg=61.0, pace_min=95.0, step_cm=15.0)
_MOVING = engine.Setup(person_kg=67.0, pace_min=70.0, step_cm=20.0)
_RUN = engine.Setup(pace_min=208.0)


CASES: tuple[Case, ...] = (
    Case(
        key="stairwell",
        unit="kcal",
        expected=lambda: 19.7,
        measured=lambda: engine.figures(_STAIRWELL).food_kcal,
        # The model gives 17.4: a mean over 103 people, whose mass stands in another paper's table.
        tolerance=0.15,
        sources=(_TEH, _TEH_ROW),
        setting=_setting(_STAIRWELL),
    ),
    Case(
        key="moving",
        unit="W",
        expected=lambda: 10.1 * _KCAL_J / 60,
        measured=lambda: engine.figures(_MOVING).food_w,
        # Eighteen people's mean; the seven studies of the table that give a step's height scatter far more.
        tolerance=0.05,
        sources=(_BASSETT_ROW,),
        setting=_setting(_MOVING),
    ),
    Case(
        key="work",
        unit="kJ",
        expected=lambda: _PERSON * _GRAVITY * _TOWER_M / 1000,
        measured=lambda: engine.figures(_PAGE).work_kj,
        tolerance=1e-6,
        sources=(_WORK, _RACE),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="chocolate",
        unit="g",
        expected=_hand_grams,
        measured=lambda: engine.figures(_PAGE).chocolate_g,
        tolerance=1e-6,
        sources=(_MUSCLE, _REST, _CHOCOLATE),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="run",
        unit="W",
        expected=lambda: _PERSON * _GRAVITY * _TOWER_M / (8 * 60),
        measured=lambda: engine.figures(_RUN).work_w,
        # 208 steps of 16.6 cm a minute bring the tower in 7 min 59.6 s.
        tolerance=0.001,
        sources=(_RACE,),
        setting=_setting(_RUN),
        derived=True,
    ),
)
