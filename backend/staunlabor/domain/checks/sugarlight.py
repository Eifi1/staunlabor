"""The tube of sugar water, checked: the turn of the sugar makers' normal solution in green
and in red, against the scale that is fixed by it; the bright stripes in blue laser light,
against what a published experiment measured along such a tube; grape sugar in green, which
the page takes from yellow by cane sugar's law; cane sugar split into its two halves, against
the analysts' formula; and a mixture with mirror molecules, against the definition of the
excess.

The task's references were written from memory. The Bureau of Standards' Circular C440 (1942)
came down damaged and was not read; its forerunner, Circular 44 (1918), was, and the two of its
formulas used here were read off the printed page, not the machine's reading of it.

The page draws the browser port (``simulate/sugarlight.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, never the engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import optical_rotation as engine

_OIML_URL = "https://www.oiml.org/en/files/pdf_r/r014-e95.pdf"
_OIML = Source(
    cite="OIML R 14, “Polarimetric saccharimeters graduated in accordance with the ICUMSA International Sugar "
    "Scale” (1995), annex A.2",
    url=_OIML_URL,
    quote="The 100 °Z point of the International Sugar Scale is fixed by the optical rotation α undergone by the "
    "polarized light of the green line of the mercury isotope 198 (λ = 546.2271 nm in vacuum), when passing through a "
    "200.000 mm length of sucrose solution in pure water, kept at a temperature of 20.00 °C, and containing 26.0160 g "
    "of pure sucrose weighed in vacuum per 100.000 cm³ of solution (normal sugar solution). … α = (40.777 ± 0.001) °",
)
_OIML_RED = Source(
    cite="OIML R 14, “Polarimetric saccharimeters graduated in accordance with the ICUMSA International Sugar "
    "Scale” (1995), annex A.5",
    url=_OIML_URL,
    quote="For the red light of the He-Ne laser with λvacuum = 632.9914 nm, the 100 °Z point from A.2 and A.3 results "
    "in a rotation value of: α = (29.751 ± 0.001) °",
)
_NIST = Source(
    cite="National Institute of Standards and Technology, Certificate of Analysis, SRM 17f, “Sucrose Optical "
    "Rotation” (2013), table 2c",
    url="https://tsapps.nist.gov/srmext/certificates/archives/17f.pdf",
    quote="Reference Value for the Specific Rotation [α] of SRM 17f at 589.4400 nm … 66.517 ± 0.134",
)
_ZARE_URL = "https://web.stanford.edu/group/Zarelab/publinks/zarepub614.pdf"
_ZARE = Source(
    cite="S. M. Mahurin, R. N. Compton, R. N. Zare, “Demonstration of Optical Rotatory Dispersion of Sucrose”, Journal "
    "of Chemical Education 76, 1234–1236 (1999)",
    url=_ZARE_URL,
    quote="The distance between consecutive extrema, L, corresponds to a polarization rotation of π. The specific "
    "rotation is then equal to π/Lc, or 180°/Lc. … the values of the rotation and dispersion constants were found to be "
    "A = 2.17 ± 0.02 × 10⁷ deg nm² dm⁻¹ g⁻¹ mL and λ0 = 131 ± 10 nm. These values are in agreement with the values of "
    "A = 2.1648 × 10⁷ deg nm² dm⁻¹ g⁻¹ mL and 146 nm (17).",
)
_CIRCULAR_URL = "https://nvlpubs.nist.gov/nistpubs/Legacy/circ/nbscircular44e2.pdf"
_GRAPE = Source(
    cite="Bureau of Standards, Circular No. 44, “Polarimetry” (2nd edition, 1918), pp. 171–172, formula 66",
    url=_CIRCULAR_URL,
    quote="The specific rotation of dextrose solutions varies with the concentration according to the formula "
    "[α] 5461 Å, 20° = 62.032 + 0.04257c, where c is grams of anhydrous dextrose weighed in vacuo and contained in "
    "100 cc of solution",
)
_CLERGET = Source(
    cite="Bureau of Standards, Circular No. 44, “Polarimetry” (2nd edition, 1918), p. 61, formula 18",
    url=_CIRCULAR_URL,
    quote="S = 100 (P − I) / (142.66 − T/2) … S = per cent of sucrose. P = direct reading. I = invert reading. "
    "T = temperature at which readings are made.",
)
_ROTATIONS = Source(
    cite="English Wikipedia, “Specific rotation”, table “Examples”",
    url="https://en.wikipedia.org/wiki/Specific_rotation",
    quote="D-Fructose −92 … D-Glucose +52.7",
)
_EXCESS = Source(
    cite="English Wikipedia, “Enantiomeric excess”",
    url="https://en.wikipedia.org/wiki/Enantiomeric_excess",
    quote="A sample with 70% of one enantiomer and 30% of the other has an ee of 40% (70% − 30%). … Ideally, the "
    "contribution of each component of the mixture to the total optical rotation is directly proportional to its mole "
    "fraction, and as a result the numerical value of the optical purity is identical to the enantiomeric excess.",
)

#: The normal solution: 26.016 g in 100 ml, a tube of 200 mm.
_NORMAL_G = 26.016
#: Mahurin, Compton and Zare: 0.81 g/ml, their argon laser's 456.9 nm, their fit's two numbers.
_LAB_G, _LAB_NM, _LAB_A, _LAB_NM0 = 81.0, 456.9, 2.17e7, 131.0
#: A mole of cane sugar and, with the water that splits it, of the two halves, g.
_CANE_MOLE, _SPLIT_MOLE = 342.30, 360.32


def _tube(sugar: str, g: float, cm: float, light: str, mirror: float = 0.0) -> engine.Tube:
    return engine.Tube(sugar=sugar, g_per_100ml=g, cm=cm, light=light, mirror_percent=mirror)


def _setting(sugar: str, g: float, cm: float, light: str, mirror: float = 0.0) -> dict[str, float | str]:
    return {"sugar": sugar, "g_per_100ml": g, "cm": cm, "light": light, "mirror_percent": mirror}


def _turn(sugar: str, g: float, cm: float, light: str, mirror: float = 0.0) -> float:
    return engine.figures(_tube(sugar, g, cm, light, mirror)).red_deg


def _stripes() -> float:
    found = engine.figures(_tube("cane", _LAB_G, 100.0, "blue")).blue_stripe_cm
    assert found is not None
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="green",
        unit="°",
        expected=lambda: 40.777,
        measured=lambda: _turn("cane", _NORMAL_G, 20.0, "green"),
        tolerance=0.002,
        sources=(_OIML, _NIST),
        setting=_setting("cane", _NORMAL_G, 20.0, "green"),
    ),
    Case(
        key="red",
        unit="°",
        expected=lambda: 29.751,
        measured=lambda: _turn("cane", _NORMAL_G, 20.0, "red"),
        tolerance=0.002,
        sources=(_OIML_RED, _NIST),
        setting=_setting("cane", _NORMAL_G, 20.0, "red"),
    ),
    Case(
        key="stripes",
        unit="cm",
        # 180°/([α]·c), with [α] from the experiment's own fit; decimetres into centimetres.
        expected=lambda: 10 * 180 / (_LAB_A / (_LAB_NM**2 - _LAB_NM0**2) * _LAB_G / 100),
        measured=_stripes,
        # Their fit's own numbers are good to 1 and 8 %.
        tolerance=0.03,
        sources=(_ZARE,),
        setting=_setting("cane", _LAB_G, 100.0, "blue"),
    ),
    Case(
        key="grape",
        unit="°",
        expected=lambda: (62.032 + 0.04257 * 10) * 2 * 0.1,
        measured=lambda: _turn("grape", 10.0, 20.0, "green"),
        tolerance=0.01,
        sources=(_GRAPE, _ROTATIONS),
        setting=_setting("grape", 10.0, 20.0, "green"),
    ),
    Case(
        key="split",
        unit="%",
        # The reading of split cane sugar that read 100 before, at 20 °C.
        expected=lambda: 100 - (142.66 - 20 / 2),
        measured=lambda: (
            100 * _turn("invert", 26 * _SPLIT_MOLE / _CANE_MOLE, 20.0, "yellow") / _turn("cane", 26.0, 20.0, "yellow")
        ),
        # The analysts' reading is with acid in it; the page's sugars are taken in water.
        tolerance=0.06,
        sources=(_CLERGET, _ROTATIONS),
        setting=_setting("invert", 27.37, 20.0, "yellow"),
    ),
    Case(
        key="mixed",
        unit="%",
        expected=lambda: 70.0 - 30.0,
        measured=lambda: 100 * _turn("grape", 40.0, 50.0, "yellow", 30.0) / _turn("grape", 40.0, 50.0, "yellow"),
        tolerance=0.001,
        sources=(_EXCESS,),
        setting=_setting("grape", 40.0, 50.0, "yellow", 30.0),
    ),
)
