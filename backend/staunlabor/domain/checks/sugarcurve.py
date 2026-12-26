"""Sugar after a meal, checked: the blood of 75 healthy people half an hour and two hours after 75 g of glucose, against the table of R.
Ouyang and others (2025); the few grams of sugar in all the blood, against Wikipedia's "Blood sugar level"; where the glucose would stand
if nothing left the blood, reckoned from the paper's own volume (derived); and the two peaks, with the pancreas answering and held back,
against the same equations stepped two hundred times as finely by the plainest rule there is (derived).

The first two are the only ones that ask nature, and their tolerance is the spread the source gives from one person to the next. The model
was fitted by its authors to other people's tests, so the agreement was not made here. The mean of the same 75 people falls below its
start after three hours (4.33 against 4.89 mmol/L); the model does not, and the page says so.

The task's references: Wikipedia's "Minimal model (glucose)" does not exist (404 on 2026-12-26). Bergman's history of the minimal model was
read as its abstract only.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import insulin_loop as engine

_ERDOS_CITE = (
    "B. Erdős and others, 'Personalized computational model quantifies heterogeneity in postprandial responses to oral glucose "
    "challenge', PLoS Computational Biology 17 (2021) e1008852"
)
_ERDOS_URL = "https://doi.org/10.1371/journal.pcbi.1008852"

_PEOPLE = Source(
    cite="R. Ouyang and others, 'Relationship between glucose response curve shape during the oral glucose tolerance test and "
    "macrovascular complications in type 2 diabetes mellitus', Diabetology & Metabolic Syndrome 17 (2025), Table 3, column NGT (n = 75)",
    url="https://doi.org/10.1186/s13098-025-01867-6",
    quote="fasting Glucose, mmol/L 4.89 ± 0.49; 30 min Glucose, mmol/L 7.81 ± 1.37; 60 min Glucose, mmol/L 7.64 ± 1.59; 120 min "
    "Glucose, mmol/L 5.81 ± 0.96",
)
_DOSE = Source(
    cite="The same paper, Methods",
    url="https://doi.org/10.1186/s13098-025-01867-6",
    quote="Following a 10–12 h fast, a 75 g OGTT was performed in the morning of the test day.",
)
_BLOOD = Source(
    cite="Wikipedia, 'Blood sugar level'",
    url="https://en.wikipedia.org/wiki/Blood_sugar_level",
    quote="In a healthy adult male of 75 kg (165 lb) with a blood volume of 5 L, a blood glucose level of 5.5 mmol/L (100 mg/dL) amounts "
    "to 5 g, equivalent to about a teaspoonful of sugar.",
)
_ROOM = Source(
    cite=f"{_ERDOS_CITE}, S1 Appendix, Table D",
    url=_ERDOS_URL,
    quote="VG Glucose distribution volume in plasma L/kg 17/70 … f Unit conversion factor from mmol to mg glucose mmol/mg 0.005551",
)
_MASS = Source(
    cite=f"{_ERDOS_CITE}, S1 Appendix, Table A",
    url=_ERDOS_URL,
    quote="Glucose intake was set to 75g and body mass was set to 70kg.",
)
_MODEL = Source(
    cite=f"{_ERDOS_CITE}, Methods, 'Adapted E-DES model'",
    url=_ERDOS_URL,
    quote="Glucose mass is emptied into the gut according to an exponential decay function, followed by uptake into the plasma "
    "proportionally to the amount of glucose present in the gut. … Insulin secretion from the pancreas is modelled through a "
    "proportional-integral-derivative (PID) controller, responding to elevated plasma glucose levels.",
)

#: The highest glucose with the pancreas answering and with insulin held, mmol/L: Euler's rule, 200 steps a minute.
PEAK = 7.725280
HELD = 20.806400


def _setting(fasting: float, answer: float, clock: float) -> dict[str, float | str]:
    return {"sugar_g": 75.0, "half_min": 56.0, "fasting_mmol_l": fasting, "answer": answer, "clock_min": clock}


def _at(minute: int) -> float:
    """The page's glucose ``minute`` minutes after 75 g, from the people's own fasting value."""
    return engine.course(engine.Setup(fasting_mmol_l=4.9))[minute].glucose_mmol_l


def _figures(fasting: float = 5.0, answer: float = 1.0) -> engine.Figures:
    setup = engine.Setup(fasting_mmol_l=fasting, answer=answer)
    return engine.figures(setup, engine.course(setup))


CASES: tuple[Case, ...] = (
    Case(
        key="half_hour",
        unit="mmol/L",
        expected=lambda: 7.81,
        measured=lambda: _at(30),
        # One standard deviation of the 75 people, 1.37 of 7.81.
        tolerance=0.175,
        sources=(_PEOPLE, _DOSE),
        setting=_setting(4.9, 1.0, 30),
    ),
    Case(
        key="two_hours",
        unit="mmol/L",
        expected=lambda: 5.81,
        measured=lambda: _at(120),
        # One standard deviation again, 0.96 of 5.81.
        tolerance=0.165,
        sources=(_PEOPLE, _DOSE),
        setting=_setting(4.9, 1.0, 120),
    ),
    Case(
        key="blood",
        unit="g",
        expected=lambda: 5.0,
        measured=lambda: _figures(fasting=5.5).blood_g,
        # The source rounds to whole grams; 5.5 mmol/L in 5 L are 4.95 g.
        tolerance=0.01,
        sources=(_BLOOD,),
        setting=_setting(5.5, 1.0, 0),
    ),
    Case(
        key="all",
        unit="mmol/L",
        # 5 + 75000·0.005551/17 = 29.49.
        expected=lambda: 5 + 75_000 * 0.005551 / 17,
        measured=lambda: _figures().all_mmol_l,
        tolerance=1e-9,
        sources=(_ROOM, _MASS),
        derived=True,
        setting=_setting(5.0, 1.0, 0),
    ),
    Case(
        key="peak",
        unit="mmol/L",
        # Euler's rule with 200 steps a minute (the unit test does it again): the highest value at a full minute.
        expected=lambda: PEAK,
        measured=lambda: _figures().peak_mmol_l,
        # The page's steps of a minute against Euler's of a two-hundredth: neither is exact to more.
        tolerance=2e-4,
        sources=(_MODEL,),
        derived=True,
        setting=_setting(5.0, 1.0, 37),
    ),
    Case(
        key="held",
        unit="mmol/L",
        expected=lambda: HELD,
        measured=lambda: _figures(answer=0.0).peak_mmol_l,
        tolerance=2e-4,
        sources=(_MODEL,),
        derived=True,
        setting=_setting(5.0, 0.0, 123),
    ),
)
