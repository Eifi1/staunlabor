"""Sugar after a meal (the page ``sugarcurve``): glucose comes from the gut into the blood, insulin answers, and the blood finds back to
its fasting value; with the answer held back it does not for hours.

**The model** is the Eindhoven Diabetes Education Simulator, E-DES, as B. Erdős and others wrote it down for one person's drink of 75 g of
glucose (*Personalized computational model quantifies heterogeneity in postprandial responses to oral glucose challenge*, PLoS
Computational Biology 17, 2021, e1008852, S1 Appendix and the authors' MATLAB files; CC BY). Three amounts change:

* the glucose in the gut: ``M′ = m(t) − k₂·M``; the stomach lets go ``m(t) = σ·k₁^σ·t^(σ−1)·e^(−(k₁t)^σ)·D``, of the dose ``D``
  ``e^(−(k₁t)^σ)`` is left in it;
* the glucose in the blood: ``G′ = liver + gut − tissues − kidneys``, with the liver's ``g_b − k₃(G − G_b) − k₄(I − I_b)``, the tissues'
  ``(c₂ + k₅·I)·G/(K_M + G)`` and, above 9 mmol/L, the kidneys' ``c₁(G − 9)/V``;
* the insulin in the blood: ``I′ = k₆(G − G_b) + (k₇/τᵢ)·∫(G − G_b) + k₈·τ_d·G′ − (c₃ + k₉)(I − I_b)``, the integral over the last 30
  minutes, as the authors' program has it. Basal secretion and basal clearance cancel and are left out of the line.

``c₂`` and ``c₃`` follow from the demand that the fasting body stands still. The answer (:class:`Setup`) multiplies the three terms with
which the pancreas answers: 1 is the published body, 0 holds insulin at its fasting value. That knob is this page's own.

**The numbers** are the paper's averages for healthy people (its table C, fitted by Maas and others to oral glucose tolerance tests);
70 kg as there. The fasting insulin, 10 mU/L, is this page's choice.

**Stepped** by classical Runge and Kutta, a minute at a time over six hours; the value 30 minutes back is read from the course itself,
between two minutes by Hermite's cubic.

**What it leaves out.** Fructose, about half of the sugar in a bought sweet drink, glucagon as a quantity of its own, the gut's hormones, which raise the answer before the sugar has, fat, fibre and
protein, exercise, the time of day, the share the liver keeps on the sugar's first pass, and the differences between people. It says
nothing about the reader's own blood.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The paper's table C: k₂, k₃ and k₉, 1/min; k₄ and k₅, mmol/(mU·min); k₆ to k₈, mU/(mmol·min), as the equations ask for (their terms
#: are mU/L a minute); the shape of the emptying, and K_M, mmol/L.
K2 = 0.633
K3 = 5.0e-5
K4 = 1.0e-3
K5 = 3.8e-3
K6 = 0.582
K7 = 2.2e-2
K8 = 4.71
K9 = 1.08e-2
SHAPE = 1.35
KM_MMOL_L = 0.63
#: Its table D: the liver's fasting output, mmol/L a minute, the kidneys' threshold, mmol/L, and rate, L a minute, the glucose's room,
#: L/kg, the times of the integral and of the slope, min, and mmol a milligram of glucose.
LIVER_MMOL_L_MIN = 0.043
KIDNEY_MMOL_L = 9.0
KIDNEY_RATE = 0.1
ROOM_L_KG = 17 / 70
TAU_I_MIN = 31.0
TAU_D_MIN = 3.0
MMOL_PER_MG = 0.005551
BODY_KG = 70.0
#: How far back the pancreas adds up, min (the authors' program).
WINDOW_MIN = 30
#: The page's own: the fasting insulin, mU/L, and an adult's blood, L (Wikipedia, "Blood sugar level").
FASTING_MU_L = 10.0
BLOOD_L = 5.0

#: The run, min, and within how much of the fasting value the page calls the blood back, mmol/L.
END_MIN = 360
BACK_MMOL_L = 0.5
#: "Two hours after".
LATER_MIN = 120

#: The sliders' ends.
SUGAR_G = (10.0, 100.0)
HALF_MIN = (40.0, 180.0)
FASTING_MMOL_L = (4.0, 5.5)
ANSWER = (0.0, 2.0)


@dataclass(frozen=True)
class Setup:
    #: The glucose eaten, g.
    sugar_g: float = 75.0
    #: After how long half of it has left the stomach, min; the paper's k₁ gives 56.5.
    half_min: float = 56.0
    #: The fasting glucose, mmol/L.
    fasting_mmol_l: float = 5.0
    #: How strongly the pancreas answers, 1 as published.
    answer: float = 1.0

    def __post_init__(self) -> None:
        for name, (low, high) in (
            ("sugar_g", SUGAR_G),
            ("half_min", HALF_MIN),
            ("fasting_mmol_l", FASTING_MMOL_L),
            ("answer", ANSWER),
        ):
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Minute:
    """The body at one full minute."""

    #: The glucose still in the stomach, g.
    stomach_g: float
    #: Glucose, mmol/L, and insulin, mU/L, in the blood.
    glucose_mmol_l: float
    insulin_mu_l: float
    #: What flows, g a minute: out of the gut, out of the liver, into the tissues, into the urine.
    gut_g_min: float
    liver_g_min: float
    tissue_g_min: float
    kidney_g_min: float
    #: All that went into the urine so far, g.
    urine_g: float


@dataclass(frozen=True)
class Figures:
    peak_mmol_l: float
    peak_min: int
    insulin_mu_l: float
    insulin_min: int
    #: Two hours after the meal.
    later_mmol_l: float
    #: From when on the glucose stays within half a mmol/L of its fasting value; None if not within the six hours.
    back_min: int | None
    #: The lowest value after the peak.
    low_mmol_l: float
    low_min: int
    #: In the urine after six hours.
    urine_g: float
    #: The glucose in all the blood of a fasting adult, g, and where the glucose would stand had all of the meal stayed.
    blood_g: float
    all_mmol_l: float


#: Gut, mg; glucose, mmol/L; insulin, mU/L; the integral, mmol·min/L; urine, mmol/L of the glucose's room.
State = tuple[float, float, float, float, float]


def _room_l() -> float:
    return ROOM_L_KG * BODY_KG


def _grams(mmol_l: float) -> float:
    """What a concentration in the glucose's room weighs, g."""
    return mmol_l * _room_l() / (MMOL_PER_MG * 1000)


def _rate(setup: Setup) -> float:
    """``k₁ = (ln 2)^(1/σ)/t½``, 1/min."""
    return math.log(2) ** (1 / SHAPE) / setup.half_min


def _left(setup: Setup, t: float) -> float:
    """The share of the meal still in the stomach."""
    return math.exp(-((_rate(setup) * t) ** SHAPE))


def _flows(setup: Setup, state: State) -> tuple[float, float, float, float]:
    """Out of the gut, out of the liver, into the tissues, into the urine, mmol/L a minute."""
    gut, glucose, insulin, _, _ = state
    fasting = setup.fasting_mmol_l
    resting = LIVER_MMOL_L_MIN * (KM_MMOL_L + fasting) / fasting - K5 * FASTING_MU_L
    return (
        K2 * gut * MMOL_PER_MG / _room_l(),
        LIVER_MMOL_L_MIN - K3 * (glucose - fasting) - K4 * (insulin - FASTING_MU_L),
        (resting + K5 * insulin) * glucose / (KM_MMOL_L + glucose),
        KIDNEY_RATE / _room_l() * max(0.0, glucose - KIDNEY_MMOL_L),
    )


def _slopes(setup: Setup, t: float, state: State, before: float) -> State:
    """The five rates of change ``t`` minutes after the meal; ``before`` is the glucose 30 minutes earlier."""
    gut, glucose, insulin, recent, _ = state
    rate = _rate(setup)
    meal = SHAPE * rate**SHAPE * t ** (SHAPE - 1) * _left(setup, t) * setup.sugar_g * 1000
    into, liver, tissue, kidney = _flows(setup, state)
    rise = into + liver - tissue - kidney
    clearing = K7 * setup.fasting_mmol_l * WINDOW_MIN / (TAU_I_MIN * FASTING_MU_L) + K9
    secreted = K6 * (glucose - setup.fasting_mmol_l) + K7 / TAU_I_MIN * recent + K8 * TAU_D_MIN * rise
    return (
        meal - K2 * gut,
        rise,
        setup.answer * secreted - clearing * (insulin - FASTING_MU_L),
        glucose - before,
        kidney,
    )


def _along(state: State, slope: State, dt: float) -> State:
    a, b, c, d, e = (s + dt * v for s, v in zip(state, slope, strict=True))
    return (a, b, c, d, e)


def _minute(setup: Setup, t: int, state: State) -> Minute:
    into, liver, tissue, kidney = _flows(setup, state)
    return Minute(
        stomach_g=setup.sugar_g * _left(setup, t),
        glucose_mmol_l=state[1],
        insulin_mu_l=state[2],
        gut_g_min=_grams(into),
        liver_g_min=_grams(liver),
        tissue_g_min=_grams(tissue),
        kidney_g_min=_grams(kidney),
        urine_g=_grams(state[4]),
    )


def course(setup: Setup) -> list[Minute]:
    """The body at every full minute from the meal to six hours after it."""
    fasting = setup.fasting_mmol_l
    state: State = (0.0, fasting, FASTING_MU_L, 0.0, 0.0)
    minutes: list[Minute] = []
    values: list[float] = []
    rises: list[float] = []

    def earlier(k: int) -> float:
        return fasting if k <= 0 else values[k]

    def between(k: int) -> float:
        """Half a minute after minute ``k``, by Hermite's cubic."""
        if k < 0:
            return fasting
        return (values[k] + values[k + 1]) / 2 + (rises[k] - rises[k + 1]) / 8

    for t in range(END_MIN + 1):
        back = t - WINDOW_MIN
        minutes.append(_minute(setup, t, state))
        values.append(state[1])
        one = _slopes(setup, t, state, earlier(back))
        rises.append(one[1])
        two = _slopes(setup, t + 0.5, _along(state, one, 0.5), between(back))
        three = _slopes(setup, t + 0.5, _along(state, two, 0.5), between(back))
        four = _slopes(setup, t + 1, _along(state, three, 1.0), earlier(back + 1))
        mean: State = _along(_along(_along(one, two, 2.0), three, 2.0), four, 1.0)
        state = _along(state, mean, 1 / 6)
    return minutes


def _highest(values: list[float]) -> int:
    return max(range(len(values)), key=lambda k: values[k])


def figures(setup: Setup, minutes: list[Minute]) -> Figures:
    """The page's numbers, read from the ``minutes`` of :func:`course`."""
    fasting = setup.fasting_mmol_l
    glucose = [m.glucose_mmol_l for m in minutes]
    insulin = [m.insulin_mu_l for m in minutes]
    peak, most = _highest(glucose), _highest(insulin)
    low = min(range(peak, len(glucose)), key=lambda k: glucose[k])
    outside = [k for k, g in enumerate(glucose) if abs(g - fasting) > BACK_MMOL_L]
    back = outside[-1] + 1 if outside else 0
    return Figures(
        peak_mmol_l=glucose[peak],
        peak_min=peak,
        insulin_mu_l=insulin[most],
        insulin_min=most,
        later_mmol_l=glucose[LATER_MIN],
        back_min=back if back <= END_MIN else None,
        low_mmol_l=glucose[low],
        low_min=low,
        urine_g=minutes[-1].urine_g,
        blood_g=fasting * BLOOD_L / (MMOL_PER_MG * 1000),
        all_mmol_l=fasting + setup.sugar_g * 1000 * MMOL_PER_MG / _room_l(),
    )
