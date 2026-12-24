"""The pulse in the artery, checked: the mean pressure against Klabunde's
``MAP ≈ CO × SVR``; the fall after a skipped beat against English Wikipedia's
diastolic decay ``P(t_d)·e^{−(t − t_d)/(RC)}``; the decay time against Bikia et
al.'s estimate from the pulse, fitted to the Asklepios cohort; the blood the
aorta holds against German Wikipedia's "etwa 35 ml"; and the stroke volume
over the pulse pressure against Westerhof et al.'s "overestimates
compliance", "as large as 60%".

The task's references were written from memory. Westerhof, Lankhaar and
Westerhof (2009) were read at the publisher (open access); its PDF and the two
Amsterdam repositories ask for a browser check. Frank's paper of 1899 and its
translation of 1990 were not read (the journal's volume 37 is not among the
Internet Archive's scans, the translation is behind a paywall): the page
credits him through Wikipedia and Westerhof et al. Liu et al. (1986) and
Westerhof et al.'s artificial arterial system (1971) were not read either (the
American Physiological Society's journals ask for a browser check): their
values come through Shi, Lawford and Hose's review (BioMed. Eng. OnLine 10
(2011) 33, Table 5), and the page uses them only as a range.

What is measured is the engine's :func:`~staunlabor.domain.experiments.windkessel.figures`
and its beat, the numbers the page shows through its port
(``simulate/heart.ts``, held to the engine by ``engine-cases.json``). The
expected values are the sources' formulas worked by hand, the page's heart
written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import windkessel as engine

_URL_WK = "https://en.wikipedia.org/wiki/Windkessel_effect"
_WESTERHOF = (
    "N. Westerhof, J.-W. Lankhaar, B. E. Westerhof, “The arterial Windkessel”, Med. Biol. Eng. Comput. 47 (2009) "
    "131–141"
)
_URL_WESTERHOF = "https://doi.org/10.1007/s11517-008-0359-2"
_BIKIA = (
    "V. Bikia, P. Segers, G. Rovas, S. Anagnostopoulos, N. Stergiopulos, “Novel theory and potential applications "
    "of central diastolic pressure decay time constant”, Sci. Rep. 14 (2024) 5913"
)
_URL_BIKIA = "https://doi.org/10.1038/s41598-024-56137-8"

_MAP = Source(
    cite="R. E. Klabunde, Cardiovascular Physiology Concepts, “Mean Arterial Pressure” (revised 11/03/2023)",
    url="https://cvphysiology.com/blood-pressure/bp006",
    quote="The mean arterial pressure (MAP) is determined by the cardiac output (CO), systemic vascular resistance "
    "(SVR), and central venous pressure (CVP) according to the following relationship … Eq. 1: MAP = (CO × SVR) + "
    "CVP Because CVP is usually at or near 0 mmHg, this relationship is often simplified to: Eq. 2: MAP ≈ CO × SVR",
)
_PULSE = Source(
    cite="R. E. Klabunde, Cardiovascular Physiology Concepts, “Aortic and Arterial Pulse Pressure” "
    "(revised 11/03/2023)",
    url="https://cvphysiology.com/blood-pressure/bp003",
    quote="At a given stroke volume, compliance determines pulse pressure, but not mean aortic pressure, which is "
    "determined by cardiac output and systemic vascular resistance.",
)
_SVR = Source(
    cite="Wikipedia, “Vascular resistance”, §Systemic",
    url="https://en.wikipedia.org/wiki/Vascular_resistance",
    quote="As an example: if systolic blood pressure = 120 mmHg, diastolic blood pressure = 80 mmHg, right atrial "
    "mean pressure = 3 mmHg and cardiac output = 5 L/min, Then mean arterial pressure = 2 x diastolic pressure + "
    "systolic pressure/3 = 93.3 mmHg, and SVR = (93 - 3) / 5 = 18 Wood units, or equivalently 1440 dyn·s/cm⁵.",
)
_DIASTOLE = Source(
    cite="Wikipedia, “Windkessel effect”, §Two-element",
    url=_URL_WK,
    quote="During diastole there is no blood inflow since the aortic (or pulmonary valve) is closed, so the "
    "Windkessel can be solved for P(t) since I(t) = 0: P(t) = P(t_d) e^{−(t−t_d)/(RC)} where t_d is the time of "
    "the start of diastole and P(t_d) is the blood pressure at the start of diastole.",
)
_DECAY = Source(
    cite=_WESTERHOF + ", §1 Introduction",
    url=_URL_WESTERHOF,
    quote="pressure will decay exponentially with a characteristic decay time RC",
)
_TAU = Source(
    cite=_BIKIA + ", abstract",
    url=_URL_BIKIA,
    quote="Central aortic diastolic pressure decay time constant (τ) is according to the two-element Windkessel model "
    "equal to the product of total peripheral resistance (R) times total arterial compliance (C). … The resulted "
    "expression was found to be τ = k′ T MBP/cPP, with k′ = 0.7 (R² = 0.9).",
)
_TAU_FIT = Source(
    cite=_BIKIA + ", Table 3 and Table 6",
    url=_URL_BIKIA,
    quote="Linear fitting (in vivo data—all ages) | n = 2263 … 0.64 (R² = 0.88) … Group | r/ICC | Slope | Intercept "
    "(s) | nRMSE (%) | … All ages (n = 2263) | 0.94/0.82 | 0.9 (p < 0.0001) | 0.25 | 5.5",
)
_STORED = Source(
    cite="Wikipedia (de), “Windkesseleffekt”",
    url="https://de.wikipedia.org/wiki/Windkesseleffekt",
    quote="Bei einem jungen Erwachsenen werden etwa 35 ml, rund die Hälfte des normalen Schlagvolumens, "
    "zwischengespeichert.",
)
_SV_PP = Source(
    cite=_WESTERHOF + ", §5 Estimation of total arterial compliance, “The Stroke volume over pulse pressure method”",
    url=_URL_WESTERHOF,
    quote="Since part of the Stroke volume leaves the arterial system through the periphery, this ratio "
    "overestimates compliance. … The overestimation may be as large as 60%",
)

#: The page's heart, written out again: 75 beats a minute, 70 mL a stroke,
#: R 1.08 mmHg·s/mL, C 1.1 mL/mmHg; the ejection 0.3 s.
_RATE = 75.0
_STROKE = 70.0
_R = 1.08
_C = 1.1
_EJECTION = 0.3
#: Bikia et al.'s k′ for the cohort's 2263, all ages; German Wikipedia's 35 mL;
#: Westerhof et al.'s 60 %.
_K = 0.64
_STORED_ML = 35.0
_OVER = 0.6

_PAGE = engine.Heart()


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's heart, two elements; and
    what the case changes."""
    out: dict[str, float | str] = {
        "rate": _RATE,
        "stroke": _STROKE,
        "compliance": _C,
        "resistance": _R,
        "three": "off",
    }
    out.update(values)
    return out


def _skipped_share() -> float:
    """The page's pressure where the beat after a skipped one begins, over its
    pressure at the valve's closing: ``T − T_s`` and a whole beat ``T`` later."""
    start = engine.steady_start(_PAGE)
    return engine.end_of_beat(_PAGE, start, skipped=True) / engine.windkessel(_PAGE, start, engine.EJECTION_S)


def _tau_by_hand() -> float:
    """``τ ≈ k′·T·MBP/cPP`` from the page's mean and pulse pressure, ``T = 60/75`` s."""
    shown = engine.figures(_PAGE)
    return _K * (60 / _RATE) * shown.mean / shown.pulse


CASES: tuple[Case, ...] = (
    Case(
        key="mean",
        unit="mmHg",
        # 75/60 beats a second · 70 mL = 87.5 mL/s; · 1.08 mmHg·s/mL = 94.5 mmHg.
        expected=lambda: _RATE / 60 * _STROKE * _R,
        measured=lambda: engine.figures(_PAGE).mean,
        # Simpson's rule over 2000 slices of a smooth curve: some 10⁻¹³.
        tolerance=1e-9,
        sources=(_MAP, _PULSE, _SVR),
        setting=_setting(),
    ),
    Case(
        key="decay",
        unit="",
        # From the valve's closing 0.5 s to the next beat, skipped, and 0.8 s more:
        # e^{−1.3/(1.08·1.1)} = 0.3348 of the pressure is left.
        expected=lambda: math.exp(-(2 * 60 / _RATE - _EJECTION) / (_R * _C)),
        measured=_skipped_share,
        # The same exponential in closed form: some 10⁻¹⁶.
        tolerance=1e-10,
        sources=(_DIASTOLE, _DECAY),
        setting=_setting(),
    ),
    Case(
        key="tau",
        unit="s",
        # 0.64 · 0.8 s · 94.5/41.31 = 1.171 s against R·C = 1.188 s.
        expected=_tau_by_hand,
        measured=lambda: engine.figures(_PAGE).tau_s,
        # A fit to measured people, off by 5.5 % on average there (their nRMSE):
        # the page is 1.4 % off, allowed 5.5 %.
        tolerance=0.055,
        sources=(_TAU, _TAU_FIT),
        setting=_setting(),
    ),
    Case(
        key="stored",
        unit="mL",
        # The aorta holds 43.3 mL more at the valve's closing than at the
        # beat's start: "etwa 35 ml".
        expected=lambda: _STORED_ML,
        measured=lambda: engine.figures(_PAGE).stored_ml,
        # "Etwa" and "rund" are no figures to a digit, and the model's ejection
        # is the even half sine, which lets a third of the stroke run off
        # before the valve closes: 24 % off, allowed 30 %.
        tolerance=0.3,
        sources=(_STORED,),
        setting=_setting(),
    ),
    Case(
        key="sv_pp",
        unit="",
        # SV/PP = 70/41.31 = 1.694 mL/mmHg against C = 1.1: 1.54 times; the
        # source's most, 1.6.
        expected=lambda: 1 + _OVER,
        measured=lambda: engine.figures(_PAGE).sv_over_pp / _C,
        # "As large as 60 %" is the most the source has seen; at rest the
        # page's is 54 %, 3.7 % under 1.6, allowed 10 %.
        tolerance=0.1,
        sources=(_SV_PP,),
        setting=_setting(),
    ),
)
