"""Blood does not turn sour so easily, checked: the blood's 7.40 out of its bicarbonate and
carbon dioxide, by the equation of Henderson and Hasselbalch; the same buffer after a hundred
drops under a lid and after two hundred with the lung (derived: what the drops do to the two
amounts); the acid a step of pH takes, under the lid by Van Slyke's formula and with the lung
(derived); and a minute's sprint, the acid 13 men had in their blood against the hydrogen ions measured.

The task's references were written from memory. "6.1" and "0.03" hold (Wikipedia; 0.0307 in
the closed formula). OpenStax's *Chemistry 2e* reckons the blood at 7.7 with a pKa of 6.4, on
the page that says it is about 7.4: that pair is not used. The sprint is a measurement of a
body, where haemoglobin helps and not all the lactate's acid need be in the blood: the model
makes a third more hydrogen ions of it than were found, and the case says so. The 74 nmol/L are the paper's own mean of the ions
(it prints "mmol/l" for mol/L); the ions of its mean pH, 7.14, would be 72.

There is no time loop: the page draws the browser port (``simulate/buffer.ts``), held to
this engine by ``engine-cases.json``. The expected values are worked by hand from the
sources' formulas, never by the engine's balance of charges.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import blood_buffer as engine

_URL_BB = "https://en.wikipedia.org/wiki/Bicarbonate_buffer_system"

_HH = Source(
    cite="Wikipedia, “Bicarbonate buffer system”, §Henderson–Hasselbalch equation",
    url=_URL_BB,
    quote="pKa H2CO3 is the negative logarithm (base 10) of the acid dissociation constant of carbonic acid. It is "
    "equal to 6.1. … kH CO2 is a constant including the solubility of carbon dioxide in blood. kH CO2 is "
    "approximately 0.03 (mmol/L)/mmHg",
)
_RATIO = Source(
    cite="Wikipedia, “Bicarbonate buffer system”, §Regulation",
    url=_URL_BB,
    quote="As calculated by the Henderson–Hasselbalch equation, in order to maintain a normal pH of 7.4 in the blood "
    "(whereby the pKa of carbonic acid is 6.1 at physiological temperature), a 20:1 ratio of bicarbonate to carbonic "
    "acid must constantly be maintained",
)
_TAKEN = Source(
    cite="P. Flowers et al., Chemistry 2e (OpenStax 2019), §14.6 Buffers",
    url="https://openstax.org/books/chemistry-2e/pages/14-6-buffers",
    quote="As the lactic acid enters the bloodstream, it is neutralized by the HCO3− ion, producing H2CO3. An enzyme "
    "then accelerates the breakdown of the excess carbonic acid to carbon dioxide and water, which can be eliminated "
    "by breathing.",
)
_RESPIRATION = Source(
    cite="J. G. Betts et al., Anatomy and Physiology 2e (OpenStax 2022), §26.4 Acid-Base Balance",
    url="https://openstax.org/books/anatomy-and-physiology-2e/pages/26-4-acid-base-balance",
    quote="Carbonic acid levels in the blood are controlled by the expiration of CO2 through the lungs.",
)
_VAN_SLYKE = Source(
    cite="Wikipedia, “Buffer solution”, §Buffer capacity and buffer index",
    url="https://en.wikipedia.org/wiki/Buffer_solution",
    quote="The concept of buffer capacity … were introduced by the Dutch-American biochemist Donald Dexter Van Slyke in "
    "1922. … In the central region of the curve …, the second term is dominant, and β ≈ 2.303 T_HA Ka[H+]/(Ka + [H+])². "
    "Buffer capacity rises to a local maximum at pH = pKa.",
)
_IN_VITRO = Source(
    cite="A. Bellelli, Blood buffers: The viewpoint of a biochemist, Physiological Reports 13 (2025) e70333, Table 1",
    url="https://doi.org/10.14814/phy2.70333",
    quote="The CO2/bicarbonate system contributes to a greater extent in vivo than in vitro because of its continuous "
    "production and excretion. … Buffer capacity of CO2/bicarbonate 22 mMol/L 2.5 mEq/L",
)
_SPRINT = Source(
    cite="R. J. Merrells et al., Role of lactic acidosis as a mediator of sprint-mediated nausea, Physiological "
    "Reports 7 (2019) e14283, §3.3",
    url="https://doi.org/10.14814/phy2.14283",
    quote="reaching the lowest levels, 7.14 (0.08) (p < .001), at 10 min of recovery. This corresponded to a "
    "maximum H+ concentration of 7.40 (1.27) × 10−8 mmol/l … blood lactate increased significantly to reach a maximum level of 16.4 (2.2) mmol/L at 5 min of recovery … pCO2 decreased further, "
    "reaching minimum values of 31.4 (3.0) mmHg at 10 min of recovery",
)

#: The sources' numbers, written out again by hand.
_PK, _S = 6.1, 0.03
_C0, _P0 = 24.0, 40.0
_DROP = 0.05


def _figures(drops: int, pco2_mmhg: float = _P0) -> engine.BufferFigures:
    return engine.figures(engine.Drip(drops, pco2_mmhg))


def _setting(drops: int, pco2_mmhg: float = _P0) -> dict[str, float | str]:
    return {"drops": float(drops), "pco2_mmhg": pco2_mmhg}


def _under_the_lid(ph: float) -> float:
    """``2.303·T·K·h/(K + h)²``, mmol/L per step of pH."""
    k, h = 10**-_PK, 10**-ph
    return math.log(10) * (_C0 + _S * _P0) * k * h / (k + h) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="blood",
        unit="",
        # 24/(0.03·40) = 20: 6.1 + 1.3010.
        expected=lambda: _PK + math.log10(20),
        measured=lambda: _figures(0).lungs.ph,
        # Water's own ions, which the formula leaves out.
        tolerance=1e-5,
        sources=(_HH, _RATIO),
        setting=_setting(0),
    ),
    Case(
        key="lid",
        unit="",
        # 5 mmol/L of acid: 19.0 of bicarbonate left, 6.2 of carbon dioxide there.
        expected=lambda: _PK + math.log10((_C0 - 100 * _DROP) / (_S * _P0 + 100 * _DROP)),
        measured=lambda: _figures(100).lid.ph,
        tolerance=1e-5,
        sources=(_HH, _TAKEN),
        derived=True,
        setting=_setting(100),
    ),
    Case(
        key="lungs",
        unit="",
        # 10 mmol/L of acid: 14.0 of bicarbonate left, the carbon dioxide still 1.2.
        expected=lambda: _PK + math.log10((_C0 - 200 * _DROP) / (_S * _P0)),
        measured=lambda: _figures(200).lungs.ph,
        tolerance=1e-5,
        sources=(_HH, _RESPIRATION),
        derived=True,
        setting=_setting(200),
    ),
    Case(
        key="capacity_lid",
        unit="mmol/L",
        # 2.303·25.2·20/21² = 2.63.
        expected=lambda: _under_the_lid(_PK + math.log10(20)),
        measured=lambda: _figures(0).lid.capacity_mmol_l,
        # Water's own ions, a thousandth: they put the lid's glass at 7.4008 and take a little acid themselves.
        tolerance=2e-3,
        sources=(_VAN_SLYKE, _IN_VITRO),
        setting=_setting(0),
    ),
    Case(
        key="capacity_lungs",
        unit="mmol/L",
        # 2.303·24 = 55.3.
        expected=lambda: math.log(10) * _C0,
        measured=lambda: _figures(0).lungs.capacity_mmol_l,
        tolerance=1e-3,
        sources=(_VAN_SLYKE, _RESPIRATION),
        derived=True,
        setting=_setting(0),
    ),
    Case(
        key="sprint",
        unit="nmol/L",
        # 7.40·10⁻⁸ mol/L measured; the model makes 98.5 nmol/L of 16.4 mmol/L of acid.
        expected=lambda: 74.0,
        measured=lambda: 1e6 * _figures(328, 31.4).lungs.hydrogen_mmol_l,
        # The measured ions have 12.7 either way, a sixth; the rest is what the model leaves out.
        tolerance=0.4,
        sources=(_SPRINT,),
        setting=_setting(328, 31.4),
    ),
)
