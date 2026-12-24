"""The clip on the finger, checked: how far a beat dims the red light, from Prahl's own recipe; the
ratio at full blood and the saturation at R = 1, against Blaney, Sassaroli and Fantini 2024; the
calibrated reading behind a red light a two-hundredth as strong; the bare law's reading and the
veins that beat along (both derived).

The page asks the browser port (``simulate/oximeter.ts``), held to this engine by
``engine-cases.json``. The low end is no case: the paper gives a ratio of about 1.4 at 70 %, the
model says 1.73. It keeps the infrared light's detour at 0.65, where the paper finds about 0.70 for
blood that empty, which accounts for a part of the difference (R = 1.61).
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pulse_oximetry as engine

_PRAHL = Source(
    cite="S. Prahl, “Tabulated Molar Extinction Coefficient for Hemoglobin in Water”, Oregon Medical Laser Center, 1998",
    url="https://omlc.org/spectra/hemoglobin/summary.html",
    quote="µa = (2.303) e (x g/liter)/(64,500 g Hb/mole) where x is the number of grams per liter. A typical value of x "
    "for whole blood is x=150 g Hb/liter. … 660 319.6 3226.56 … 940 1214 693.44",
)
_BLANEY = "https://doi.org/10.1117/1.JBO.29.S3.S33313"
_RANGE = Source(
    cite="G. Blaney, A. Sassaroli, S. Fantini, “Critical analysis of the relationship between arterial saturation and "
    "the ratio-of-ratios used in pulse oximetry”, J. Biomed. Opt. 29, S33313 (2024)",
    url=_BLANEY,
    quote="However, to give an example range of values, R may vary between ∼0.4 and 1.4 when we focus on the range of 1.0 "
    "to 0.7 for SaO2 using 660 and 940 nm.",
)
_LINEAR = Source(
    cite="G. Blaney, A. Sassaroli, S. Fantini, J. Biomed. Opt. 29, S33313 (2024), eq. 25",
    url=_BLANEY,
    quote="If we assume ⟨ℓΔV(a)⟩IR/⟨ℓΔV(a)⟩Red = 0.65, then α = 1.08 and β = −0.23, so that Eq. (22) becomes "
    "SaO2 ≈ 1.08 − 0.23 R",
)
_CALIBRATION = Source(
    cite="G. Blaney, A. Sassaroli, S. Fantini, J. Biomed. Opt. 29, S33313 (2024), eq. 26",
    url=_BLANEY,
    quote="SaO2 ≈ 1.10 − 0.25 R. Aside from the TIDA-00301 reference design, this equation is also widely used in the pulse "
    "oximetry literature",
)
_LAW = Source(
    cite="O. Yossef Hay and others, “Pulse Oximetry with Two Infrared Wavelengths without Calibration in Extracted "
    "Arterial Blood”, Sensors 18, 3457 (2018), eq. 2",
    url="https://doi.org/10.3390/s18103457",
    quote="Utilizing the Beer–Lambert equation, the measured parameter R and the physiological parameter SaO2 are related "
    "through Equation (2): SaO2 = (εD1 − R εD2) / (R (εO2 − εD2) + (εD1 − εO1))",
)
_VEINS = Source(
    cite="V. Quaresima, M. Ferrari, F. Scholkmann, “Ninety years of pulse oximetry”, J. Biomed. Opt. 29, S33307 (2024)",
    url="https://doi.org/10.1117/1.JBO.29.S3.S33307",
    quote="The method does not rely on the assumption made by conventional PO that arterial blood is the sole pulsatile "
    "component that absorbs light in the tissue under investigation.",
)

_START = engine.Finger()
_FULL = engine.Finger(saturation=1.0)
_EVEN = engine.Finger(saturation=0.855)
_DARK = engine.Finger(red_through=0.0001)
_MOVED = engine.Finger(veins=0.4)


def _setting(f: engine.Finger, reads: str = "calibration") -> dict[str, float | str]:
    return {
        "saturation": f.saturation,
        "layer_mm": f.layer_mm,
        "red_through": f.red_through,
        "veins": f.veins,
        "reads": reads,
    }


def _hand_ratio(s: float) -> float:
    """``R`` by hand from Prahl's four numbers and the detour of 0.65."""
    red = s * 319.6 + (1 - s) * 3226.56
    infrared = s * 1214 + (1 - s) * 693.44
    return red / (0.65 * infrared)


def _hand_law() -> float:
    r = _hand_ratio(0.98)
    return 100 * (3226.56 - r * 693.44) / (r * (1214 - 693.44) + (3226.56 - 319.6))


CASES: tuple[Case, ...] = (
    Case(
        key="swing",
        unit="%",
        # Whole blood loaded to the full, a hundredth of a centimetre of it.
        expected=lambda: 100 * 2.303 * 319.6 * 150 / 64_500 * 0.01,
        measured=lambda: 100 * engine.figures(_FULL).red_swing,
        tolerance=1e-3,
        sources=(_PRAHL,),
        setting=_setting(_FULL),
    ),
    Case(
        key="full",
        unit="",
        expected=lambda: 0.4,
        measured=lambda: engine.figures(_FULL).ratio,
        # The source gives one digit.
        tolerance=0.02,
        sources=(_RANGE, _PRAHL),
        setting=_setting(_FULL),
    ),
    Case(
        key="even",
        unit="%",
        expected=lambda: 100 * (1.08 - 0.23),
        # The blood of which the law, detour and all, says R = 1.
        measured=lambda: 100 * engine.by_law(1.0, engine.PATHS),
        # The source's 1.08 and 0.23 are rounded to two digits.
        tolerance=0.01,
        sources=(_LINEAR,),
        setting=_setting(_EVEN),
    ),
    Case(
        key="dark",
        unit="%",
        expected=lambda: 110 - 25 * _hand_ratio(0.98),
        measured=lambda: 100 * engine.figures(_DARK).calibrated,
        tolerance=1e-6,
        sources=(_CALIBRATION, _PRAHL),
        setting=_setting(_DARK),
    ),
    Case(
        key="law",
        unit="%",
        expected=_hand_law,
        measured=lambda: 100 * engine.figures(_START).law,
        tolerance=1e-6,
        sources=(_LAW, _LINEAR),
        derived=True,
        setting=_setting(_START, "law"),
    ),
    Case(
        key="veins",
        unit="%",
        # Six tenths of the beat at 98 %, four tenths at 73 %: blood of 88 %.
        expected=lambda: 110 - 25 * _hand_ratio(0.6 * 0.98 + 0.4 * 0.73),
        measured=lambda: 100 * engine.figures(_MOVED).calibrated,
        tolerance=1e-6,
        sources=(_VEINS, _CALIBRATION),
        derived=True,
        setting=_setting(_MOVED),
    ),
)
