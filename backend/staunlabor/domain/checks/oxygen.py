"""How blood loads and unloads oxygen, checked: the curve at the pressure of the
blood that comes back at rest and at that of a working muscle, against
Severinghaus' fit of 1979; what a litre of blood hands over at rest, from the same
fit; the oxygen in the lung on the summit of Everest against the alveolar samples
taken there in 1981; how far acid shifts the curve, against the coefficient other
authors use; and the carrier that would hand over most, against the maximum
worked out by hand.

The task's references were written from memory. Severinghaus' paper itself was
not read (it is behind a paywall): its abstract, open at Europe PMC, prints the
equations. Hill's of 1910 was not read either; Wikipedia gives his equation. The
task's 2.8 mmHg for myoglobin was found in no source read: Schenkman and others
measured 2.39 mmHg, on horses' myoglobin at 37 °C. The foetus's 19 mmHg is
Wikipedia's. Data of cyclists' leg blood exist at Zenodo, which refuses automated
readers; they were left alone.

What is measured is the engine's :func:`~staunlabor.domain.experiments.oxygen_binding.figures`
and :func:`~staunlabor.domain.experiments.oxygen_binding.shifted_p50`, the numbers
the page shows through its port (``simulate/oxygen.ts``, held to the engine by
``engine-cases.json``). The expected values are the sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import oxygen_binding as engine

_URL_SEVERINGHAUS = "https://europepmc.org/article/MED/35496"
_URL_COLLINS = "https://doi.org/10.1183/20734735.001415"
_URL_ALVEOLAR = "https://en.wikipedia.org/wiki/Alveolar_gas_equation"

_STANDARD = Source(
    cite="J. W. Severinghaus, Simple, accurate equations for human blood O2 dissociation computations, "
    "J. Appl. Physiol. 46, 599 (1979), abstract",
    url=_URL_SEVERINGHAUS,
    quote="Hill's equation can be slightly modified to fit the standard human blood O2 dissociation curve to within "
    "plus or minus 0.0055 fractional saturation (S) from O less than S less than 1. … "
    "S = (((Po2(3) + 150 Po2)(-1) x 23,400) + 1)(-1) (1)",
)
_HILL = Source(
    cite="Wikipedia, “Oxygen–hemoglobin dissociation curve”",
    url="https://en.wikipedia.org/wiki/Oxygen%E2%80%93hemoglobin_dissociation_curve",
    quote="The partial pressure of oxygen in the blood at which the hemoglobin is 50% saturated, typically about "
    "26.6 mmHg (3.5 kPa) for a healthy person, is known as the P50.",
)
_VENOUS = Source(
    cite="J.-A. Collins and others, Relating oxygen partial pressure, saturation and content: the "
    "haemoglobin–oxygen dissociation curve, Breathe 11, 194 (2015)",
    url=_URL_COLLINS,
    quote="the average oxygen saturation in the venous blood returning to the right side of the heart (mixed venous "
    "blood) is typically about 75% in healthy individuals at rest, a figure which implies a considerable “reserve” "
    "in the oxygen delivery system.",
)
_MUSCLE = Source(
    cite="Burchert, Stringer, Dash and others, Oxygen dissociation curve inflection point during incremental "
    "exercise: a trigger for the Bohr effect, Pflügers Arch. 477, 1075 (2025), on Stringer and others 1994",
    url="https://doi.org/10.1007/s00424-025-03100-9",
    quote="They observed that oxyhemoglobin (O2Hb) desaturation followed the ODC until the moment GET was reached, "
    "which occurred at a partial pressure of O2 (PO2) of ~ 21 mmHg.",
)
_CAPACITY = Source(
    cite="Wikipedia, “Hemoglobin”",
    url="https://en.wikipedia.org/wiki/Hemoglobin",
    quote="Hemoglobin has an oxygen-binding capacity of 1.34 mL of O2 per gram",
)
_LITRE = Source(
    cite="J.-A. Collins and others, Breathe 11, 194 (2015), Oxygen carriage in the blood, and figure 1",
    url=_URL_COLLINS,
    quote="with a normal haemoglobin concentration, is approximately 20 mL oxygen per 100 mL blood. … a normal blood "
    "haemoglobin (Hb) concentration of 15 g⋅dL−1",
)
_SUMMIT = Source(
    cite="J. B. West and others, Pulmonary gas exchange on the summit of Mount Everest, J. Appl. Physiol. 55, 678 "
    "(1983), abstract",
    url="https://doi.org/10.1152/jappl.1983.55.3.678",
    quote="Alveolar CO2 partial pressure (PCO2) fell approximately linearly with decreasing barometric pressure to a "
    "value of 7.5 Torr on the summit. For a respiratory exchange ratio of 0.85, this gave an alveolar O2 partial "
    "pressure (PO2) of 35 Torr.",
)
_AIR = Source(
    cite="J. B. West, Prediction of barometric pressures at high altitude with the use of model atmospheres, "
    "J. Appl. Physiol. 81, 1850 (1996), abstract",
    url="https://doi.org/10.1152/jappl.1996.81.4.1850",
    quote="The equation is PB (Torr) = exp (6.63268 - 0.1112 h - 0.00149 h2), were h is the altitude in kilometers.",
)
_ALVEOLAR = Source(
    cite="Wikipedia, “Alveolar gas equation”",
    url=_URL_ALVEOLAR,
    quote="p_A O2 = F_I O2 (PB − p H2O) − p_A CO2 (F_I O2 + (1 − F_I O2)/R)",
)
_ACID = Source(
    cite="Böning and others, The oxygen dissociation curve of blood in COVID-19 — An update, Front. Med. 10, "
    "1098547 (2023), eq. (1), after Severinghaus",
    url="https://doi.org/10.3389/fmed.2023.1098547",
    quote="ΔlogPO2 = −0.48 ΔpH + 0.0013 Δbase excess",
)
_SLOPE = Source(
    cite="J. W. Severinghaus, J. Appl. Physiol. 46, 599 (1979), abstract, eq. (4)",
    url=_URL_SEVERINGHAUS,
    quote="delta In Po2/delta pH = (Po2/26.6)(0.184) - 2.2 (4)",
)
_EQUATION = Source(
    cite="Wikipedia, “Hill equation (biochemistry)”",
    url="https://en.wikipedia.org/wiki/Hill_equation_(biochemistry)",
    quote="The Hill equation was originally formulated by Archibald Hill in 1910 to describe the sigmoidal O2 binding "
    "curve of hemoglobin. … the Hill coefficient of oxygen binding to haemoglobin (an example of positive "
    "cooperativity) falls within the range of 1.7–3.2.",
)

#: The pressures of the cases, mmHg, and the two pH.
_REST = 40.0
_WORK = 20.0
_ACID_PH = 7.2
#: The oxygen in the lung at sea level, by hand: 0.21·(759.5 − 47) − 40·(0.21 + 0.79/0.85).
_LUNG = 0.21 * (math.exp(6.63268) - 47.0) - 40.0 * (0.21 + 0.79 / 0.85)
_FULL = 1.34 * 150.0
#: What the climbers breathed on the summit, their 7.5 mmHg of carbon dioxide for 40.
_SUMMIT_BREATHING = 40.0 / 7.5


def _standard(p: float) -> float:
    """Severinghaus' equation, written out again."""
    return 1 / (23_400 / (p**3 + 150 * p) + 1)


def _setting(**changed: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: blood at sea level at rest, but for ``changed``."""
    return {
        "height_m": 0.0,
        "breathing": 1.0,
        "tissue_mmhg": _REST,
        "tissue_ph": 7.4,
        "p50_mmhg": 26.6,
        "hill": 2.7,
        "bohr": 1.2,
        **changed,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="venous",
        unit="%",
        # 70 000/(70 000 + 23 400) = 74.95 %.
        expected=lambda: 100 * _standard(_REST),
        measured=lambda: 100 * engine.figures(engine.Blood()).left,
        # Severinghaus' own ±0.0055 against the measured curve: 0.73 % of 0.7495.
        tolerance=0.0073,
        sources=(_STANDARD, _VENOUS, _HILL),
        setting=_setting(),
    ),
    Case(
        key="muscle",
        unit="%",
        # 11 000/(11 000 + 23 400) = 31.98 %.
        expected=lambda: 100 * _standard(_WORK),
        measured=lambda: 100 * engine.figures(engine.Blood(tissue_mmhg=_WORK)).left,
        # ±0.0055 again: 1.7 % of 0.3198.
        tolerance=0.017,
        sources=(_STANDARD, _MUSCLE, _HILL),
        setting=_setting(tissue_mmhg=_WORK),
    ),
    Case(
        key="given",
        unit="ml",
        # 201·(0.9799 − 0.7495) = 46.3 ml a litre.
        expected=lambda: _FULL * (_standard(_LUNG) - _standard(_REST)),
        measured=lambda: engine.figures(engine.Blood()).given_ml,
        # ±0.0055 at both ends, 0.011 of the 0.2303 handed over: 4.8 %.
        tolerance=0.048,
        sources=(_STANDARD, _CAPACITY, _LITRE),
        setting=_setting(),
        derived=True,
    ),
    Case(
        key="summit",
        unit="mmHg",
        # As printed; the model's 34.6 rounds to it.
        expected=lambda: 35.0,
        measured=lambda: engine.figures(engine.Blood(height_m=8848.0, breathing=_SUMMIT_BREATHING)).lung_mmhg,
        # Printed to one mmHg: half of it is 1.4 % of 35.
        tolerance=0.0143,
        sources=(_SUMMIT, _AIR, _ALVEOLAR),
        setting=_setting(height_m=8848.0, breathing=_SUMMIT_BREATHING, tissue_mmhg=_WORK),
    ),
    Case(
        key="acid",
        unit="mmHg",
        # 26.6·10^(0.48·0.2) = 33.2; Severinghaus' slope of 1979 gives 33.8.
        expected=lambda: 26.6 * 10 ** (0.48 * (7.4 - _ACID_PH)),
        measured=lambda: engine.shifted_p50(engine.Blood(tissue_ph=_ACID_PH)),
        # The two published slopes, 0.48 and 1.2/ln 10 = 0.521, differ by 0.041 a unit:
        # over 0.2 of pH 1.9 % of the pressure.
        tolerance=0.02,
        sources=(_ACID, _SLOPE),
        setting=_setting(tissue_mmhg=_WORK, tissue_ph=_ACID_PH),
    ),
    Case(
        key="best",
        unit="ml",
        # 201·tanh(2.7/4·ln(104.05/40)) = 114.3 ml, two and a half times what blood gives.
        expected=lambda: _FULL * math.tanh(2.7 / 4 * math.log(_LUNG / _REST)),
        measured=lambda: engine.figures(engine.Blood(p50_mmhg=math.sqrt(_LUNG * _REST))).given_ml,
        tolerance=1e-9,
        sources=(_EQUATION, _CAPACITY),
        setting=_setting(p50_mmhg=math.sqrt(_LUNG * _REST)),
        derived=True,
    ),
)
