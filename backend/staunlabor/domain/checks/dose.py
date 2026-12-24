"""How long the coffee lasts, checked: the day's highest level against the plasma
levels reported for coffee drinkers; one cup's peak against the 30 to 120 minutes
EFSA's opinion gives for it; the level at that peak against ``(F·D/V)·e^(−ke·t)``
worked by hand; what is left of an afternoon cup at bedtime against the half-life
law; a smoker's bedtime against a non-smoker's, from the two half-lives reported;
and how much a day that repeats adds, against the geometric series.

The task's references were read where they could be: EFSA's opinion on the safety
of caffeine only as the **draft** put out for the public consultation of January
2015 (the final text on the publisher's site answers 403 to an automated reader
and was left alone), and the Institute of Medicine's chapter of 2001 not at all
(the Bookshelf's pages answer with a bot challenge; it is not worked round). Liu
and Xu's review of 2026 is open access and gives the same numbers again.

What is measured is :func:`~staunlabor.domain.experiments.caffeine_kinetics.figures`
and :func:`~staunlabor.domain.experiments.caffeine_kinetics.body_mg`, the numbers
the page shows through its port (``simulate/dose.ts``, held to the engine by
``engine-cases.json``). The expected values are the sources' own numbers and the
half-life law worked by hand, never the engine's closed form.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import caffeine_kinetics as engine

_URL_EFSA = "https://www.efsa.europa.eu/sites/default/files/consultation/150115.pdf"
_URL_LIU = "https://doi.org/10.1186/s41065-026-00648-z"
_CITE_EFSA = (
    "EFSA Panel on Dietetic Products, Nutrition and Allergies, Draft Scientific Opinion on the safety of "
    "caffeine (public consultation, 15 January 2015)"
)
_CITE_LIU = "X. Liu, S. Xu, “Unraveling the complexities of caffeine: metabolism, genetics, evolution, and health”, Hereditas 163 (2026) 36"

_ADME = Source(
    cite=f"{_CITE_EFSA}, §4.1.1 Adults",
    url=_URL_EFSA,
    quote="In humans, caffeine is rapidly (tmax 30-120 min) and completely absorbed after oral intake (Blanchard "
    "and Sawers, 1983). Once absorbed it freely crosses the blood-brain, placental, and blood-testicular barriers "
    "(Weathersbee and Lodge, 1977; Arnaud, 1993). The volume of distribution is 0.671 L/kg bw (Abernethy and Todd, "
    "1985).",
)
_HALF = Source(
    cite=f"{_CITE_EFSA}, §4.1.1 Adults",
    url=_URL_EFSA,
    quote="Caffeine has a plasma half-life of about 4 hours with range of about 2 - 8 hours (Knutti et al., 1981; "
    "Abernethy and Todd, 1985; Abernethy et al., 1985; Balogh et al., 1995). The kinetics of caffeine have been "
    "reported to be linear in the dose range up to 10 mg/kg (Bonati et al., 1982)",
)
_SLEEP = Source(
    cite=f"{_CITE_EFSA}, §4.4.3.1 Sleep, anxiety and behavioural changes, Adults",
    url=_URL_EFSA,
    quote="In adults, single doses of caffeine of about 100 mg (1.5 mg/kg bw per day in a 70 kg adult) have been "
    "shown to increase sleep latency and reduce sleep duration when consumed close to bedtime (Landolt et al., "
    "1995), whereas doses < 100 mg do not appear to have such an effect on sleep (Dorfman and Jarvik, 1970).",
)
_TABLE = Source(
    cite=f"{_CITE_LIU}, Table 1, Key pharmacokinetic parameters of caffeine",
    url=_URL_LIU,
    quote="Absorption Rate (K01) ~ 0.33 min−1 … Volume of Distribution (Vd) 0.5—0.75 L/kg … Time to Peak "
    "Concentration (Tmax) 30—60 min … Half-Life (t1/2) ~ 4 h … The absorption rate constant (K01) is approximately "
    "0.33 per minute, leading to 99% bioavailability within about 45 min, with no significant first-pass effect",
)
_SMOKE = Source(
    cite=f"{_CITE_LIU}, §Modulation of CYP1A2 activity by extrinsic factors",
    url=_URL_LIU,
    quote="the mean body clearance of caffeine was reported to be 2.0 ± 0.8 mL·kg−1·min−1 in smokers versus 1.5 ± "
    "0.7 mL·kg−1·min−1 in non-smokers, while the elimination half-life (t½) decreased from 6.0 h to 3.5 h",
)
_PLASMA = Source(
    cite="Wikipedia, “Caffeine”, §Detection in body fluids",
    url="https://en.wikipedia.org/wiki/Caffeine",
    quote="Plasma caffeine levels are usually in the range of 2–10 mg/L in coffee drinkers, 12–36 mg/L in neonates "
    "receiving treatment for apnea, and 40–400 mg/L in victims of acute overdosage.",
)
_FIRST_ORDER = Source(
    cite="Wikipedia, “Pharmacokinetics”, §Compartmental analysis, One-compartmental model",
    url="https://en.wikipedia.org/wiki/Pharmacokinetics",
    quote="In this one-compartment model, the most common model of elimination is first order kinetics, where the "
    "elimination of the drug is directly proportional to the drug's concentration in the organism … dC/dt = −k_el C. "
    "Assuming a single IV bolus dose resulting in a concentration C_initial at time t=0, the equation can be solved "
    "to give C = C_initial × e^(−k_el × t).",
)
_CHAIN = Source(
    cite="Wikipedia, “Bateman equation”",
    url="https://en.wikipedia.org/wiki/Bateman_equation",
    quote="For example, for the simple case of a chain of three isotopes the corresponding Bateman equation reduces "
    "to A →(λ_A) B →(λ_B) C, N_B = λ_A/(λ_B − λ_A) · N_A0 · (e^(−λ_A t) − e^(−λ_B t))",
)

#: The sources' own numbers, written out again: the window of the peak, the plasma
#: levels of coffee drinkers, the half-lives of a smoker and a non-smoker, and the
#: half-life at the end of a pregnancy, hours.
_PEAK_WINDOW_H = (0.5, 2.0)
_PLASMA_RANGE = (2.0, 10.0)
_SMOKER_H = 3.5
_NON_SMOKER_H = 6.0
_PREGNANT_H = 11.5
#: The afternoon cup of the fourth case: drunk at 16:00, bedtime at 23:00.
_AFTERNOON_H = 16.0
_BED_H = 23.0

_PAGE = engine.Day()
_ONE_CUP = engine.Day(cups=1)
_AFTERNOON = engine.Day(cups=1, first_h=_AFTERNOON_H)
_REPEATED = engine.Day(half_life_h=_PREGNANT_H)


def _middle(span: tuple[float, float]) -> float:
    return (span[0] + span[1]) / 2


def _width(span: tuple[float, float]) -> float:
    """The share of its middle that the span's half-width is: what a case held to
    a reported range allows."""
    return (span[1] - span[0]) / (span[1] + span[0])


def _setting(d: engine.Day, hour: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the drinker, the day's cups and the hour
    the day is shown at."""
    return {
        "mass_kg": d.mass_kg,
        "half_life_h": d.half_life_h,
        "volume_l_per_kg": d.volume_l_per_kg,
        "absorb_per_h": d.absorb_per_h,
        "cups": float(d.cups),
        "first_h": d.first_h,
        "every_h": d.every_h,
        "mg": d.mg,
        "bed_h": d.bed_h,
        "hour": hour,
    }


def _left_by_hand(mg: float, waited: float, half_life_h: float) -> float:
    """``F·D·2^(−t/t½)``: the half-life law alone, as a reader works it out."""
    return engine.REACHES * mg * 2 ** (-waited / half_life_h)


def _peak_level_by_hand() -> float:
    """``(F·D/V)·e^(−ke·t_max)``: at the peak the caffeine flowing in and the
    caffeine broken down are equal, so what is left of the cup is the whole cup
    less what the body has broken down by then."""
    ke = math.log(2) / _ONE_CUP.half_life_h
    ka = _ONE_CUP.absorb_per_h
    top = math.log(ka / ke) / (ka - ke)
    return engine.REACHES * _ONE_CUP.mg / (_ONE_CUP.mass_kg * _ONE_CUP.volume_l_per_kg) * math.exp(-ke * top)


def _bedtimes_by_hand() -> float:
    """What a smoker has left at bedtime over what a non-smoker has: the half-life
    law alone, the cup and the body's water cancelling."""
    waited = _BED_H - _AFTERNOON_H
    return _left_by_hand(1.0, waited, _SMOKER_H) / _left_by_hand(1.0, waited, _NON_SMOKER_H)


def _afternoon_with(half_life_h: float) -> engine.Day:
    """The afternoon cup, drunk by somebody whose caffeine goes at this pace."""
    return engine.Day(cups=1, first_h=_AFTERNOON_H, half_life_h=half_life_h)


def _bedtimes_measured() -> float:
    """The same two drinkers, as the page computes them."""
    smoker = engine.body_mg(_afternoon_with(_SMOKER_H), _BED_H)
    return smoker / engine.body_mg(_afternoon_with(_NON_SMOKER_H), _BED_H)


def _repeated_measured() -> float:
    """How much the same day, drunk over and over, adds to the bedtime level."""
    shown = engine.figures(_REPEATED)
    return shown.settled_bed_mg_per_l / shown.bed_mg_per_l


CASES: tuple[Case, ...] = (
    Case(
        key="plasma",
        unit="mg/L",
        # The middle of the 2 to 10 mg/L reported for coffee drinkers.
        expected=lambda: _middle(_PLASMA_RANGE),
        measured=lambda: engine.figures(_PAGE).peak_mg_per_l,
        # Half the reported range, 4 of its middle 6.
        tolerance=_width(_PLASMA_RANGE),
        sources=(_PLASMA, _ADME),
        setting=_setting(_PAGE, engine.figures(_PAGE).peak_at_h),
    ),
    Case(
        key="peak",
        unit="h",
        # The middle of EFSA's 30 to 120 min.
        expected=lambda: _middle(_PEAK_WINDOW_H),
        measured=lambda: engine.figures(_ONE_CUP).peak_h,
        # Half that window, 45 min of its middle 75.
        tolerance=_width(_PEAK_WINDOW_H),
        sources=(_ADME, _TABLE),
        setting=_setting(_ONE_CUP, _ONE_CUP.first_h + engine.peak_after_cup(_ONE_CUP)),
    ),
    Case(
        key="cmax",
        unit="mg/L",
        expected=_peak_level_by_hand,
        measured=lambda: engine.figures(_ONE_CUP).peak_mg_per_l,
        tolerance=1e-9,
        sources=(_CHAIN, _FIRST_ORDER, _ADME),
        setting=_setting(_ONE_CUP, _ONE_CUP.first_h + engine.peak_after_cup(_ONE_CUP)),
        derived=True,
    ),
    Case(
        key="bedtime",
        unit="mg",
        # 0.99·90 mg, halved every four hours for seven hours: 26.5 mg.
        expected=lambda: _left_by_hand(_AFTERNOON.mg, _BED_H - _AFTERNOON_H, _AFTERNOON.half_life_h),
        measured=lambda: engine.body_mg(_AFTERNOON, _BED_H),
        # The cup is counted from the hour it is drunk, but it only flows in over
        # the hour after: the tail reaches back to ka/(ka − ke) = 1.040 of the dose.
        tolerance=0.045,
        sources=(_HALF, _SLEEP),
        setting=_setting(_AFTERNOON, _BED_H),
    ),
    Case(
        key="smoker",
        unit="",
        expected=_bedtimes_by_hand,
        measured=_bedtimes_measured,
        # The same reaching back, 1.046 against 1.026 for the two half-lives: 1.9 %.
        tolerance=0.022,
        sources=(_SMOKE, _HALF),
        setting=_setting(_afternoon_with(_SMOKER_H), _BED_H),
    ),
    Case(
        key="repeats",
        unit="",
        # 1 + q + q² + … with q = 2^(−24/11.5), what is left of a cup a day later.
        expected=lambda: 1 / (1 - 2 ** (-engine.DAY_H / _PREGNANT_H)),
        measured=_repeated_measured,
        # The caffeine still in the gut at bedtime is summed the same way: 2·10⁻⁹.
        tolerance=1e-7,
        sources=(_HALF, _FIRST_ORDER),
        setting=_setting(_REPEATED, _BED_H),
        derived=True,
    ),
)
