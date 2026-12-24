"""The same grey twice, checked: a grey's lightness against sRGB's curve and CIE's
formula worked by hand; the page's start against the 0.64 Munsell units Gilchrist
(1988) measured, to which its surround's weight was set; the filter on two grounds
with a surround of half a patch width, against the rule of 68 and 95 per cent
(derived); the same in stripes, where it points the other way than people see
(derived; that a difference of Gaussians does so is Yu, Yamauchi and Choe's
finding); and a surround as heavy as the centre, for which only the difference to
the ground is left (derived).

The task's list named Wikipedia's articles alone. "White's illusion" there explains
its numbers on a figure the text does not describe, so the direction is taken from
two papers. The expected values are worked from the
sources' figures, never from the engine's error function.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import simultaneous_contrast as engine

_SRGB = Source(
    cite="Wikipedia, “sRGB”, §Transfer function (“gamma”)",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="R = { R′/12.92, R′ ≤ 0.04045; ((R′ + 0.055)/1.055)^2.4, R′ > 0.04045 … These floating-point values are "
    "derived from the file data; for a typical 8-bit-per-channel image the bytes are divided by 255.0.",
)
_CIE = Source(
    cite="Wikipedia, “Lightness”, §1976",
    url="https://en.wikipedia.org/wiki/Lightness",
    quote="CIELAB uses the following formula: L⋆ = 116(Y/Yn)^(1/3) − 16. … An approximately 18% grey card, having an "
    "exact reflectance of (33/58)^3, has a lightness value of 50. It is called “mid grey” because its lightness is "
    "midway between black and white.",
)
_MUNSELL = Source(
    cite="Wikipedia, “Lightness”, §1958",
    url="https://en.wikipedia.org/wiki/Lightness",
    quote="Glasser et al. define the lightness as ten times the Munsell value (so that the lightness ranges from 0 to "
    "100)",
)
_GILCHRIST = Source(
    cite="A. L. Gilchrist, “Lightness contrast and failures of constancy: A common explanation”, Perception & "
    "Psychophysics 43 (1988) 415, Experiment 2, Results",
    url="https://doi.org/10.3758/BF03207877",
    quote="The obtained contrast effects (difference between means for target squares were .64, .92, 0, .95, and .50 "
    "Munsell units for Displays A through E, respectively.",
)
_RULE = Source(
    cite="Wikipedia, “68–95–99.7 rule”",
    url="https://en.wikipedia.org/wiki/68%E2%80%9395%E2%80%9399.7_rule",
    quote="approximately 68%, 95%, and 99.7% of the values lie within one, two, and three standard deviations of the "
    "mean, respectively. … Pr(μ − 1σ ≤ X ≤ μ + 1σ) ≈ 68.27% … Pr(μ − 2σ ≤ X ≤ μ + 2σ) ≈ 95.45% … "
    "Pr(μ − 3σ ≤ X ≤ μ + 3σ) ≈ 99.73%",
)
_DOG = Source(
    cite="Wikipedia, “Difference of Gaussians”",
    url="https://en.wikipedia.org/wiki/Difference_of_Gaussians",
    quote="the DoG as the difference of two Multivariate normal distribution has always a total null sum and "
    "convolving it with a uniform signal generates no response. … In its operation, the difference of Gaussians "
    "algorithm is believed to mimic how neural processing in the retina of the eye extracts details from images "
    "destined for transmission to the brain.",
)
_YU = Source(
    cite="Y. Yu, T. Yamauchi & Y. Choe, “Explaining Low-Level Brightness-Contrast Illusions Using Disinhibition”, "
    "BioADIT 2004, section 1",
    url="https://people.engr.tamu.edu/choe/choe/ftp/publications/yu.bioadit04.pdf",
    quote="the output using conventional DOG filters gives an opposite result: The left gray patch on the black strip "
    "has a lower output value than the one on the white strip. On the contrary, we perceive that the left gray patch "
    "on the black strip as brighter than the one on the right.",
)
_ROSS = Source(
    cite="W. D. Ross & L. Pessoa, “Lightness from contrast: A selective integration model”, Perception & "
    "Psychophysics 62 (2000) 1160, caption of Figure 1",
    url="https://doi.org/10.3758/BF03212120",
    quote="White's illusion. The patches are colored the same gray level. The patches within the black stripes "
    "typically appear lighter than the patches within the white stripes.",
)

#: The rule's figures: within one, two and three spreads of the middle.
_ONE, _TWO, _THREE = 0.6827, 0.9545, 0.9973
_WEIGHT = 0.092


def _lightness(level: int) -> float:
    """The sources' two formulas, for a grey well above their straight parts."""
    return 116 * ((level / 255 + 0.055) / 1.055) ** (2.4 / 3) - 16


#: The light ground's lightness less the dark one's: 95.5 − 15.2.
_CONTRAST = _lightness(242) - _lightness(38)


def _on_grounds() -> float:
    part = _ONE * _ONE
    return _WEIGHT * (1 - part) * _CONTRAST / (1 - _WEIGHT * part)


def _in_stripes() -> float:
    # A stripe reaches one spread either way, the patch two up and down; the next stripes of the
    # patch's own colour begin at three.
    part, own = _ONE * _TWO, _ONE + (1 - _THREE)
    return _WEIGHT * (2 * own - 1 - part) * _CONTRAST / (1 - _WEIGHT * part)


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "scene": "grounds",
        "dark": 38.0,
        "light": 242.0,
        "left": 128.0,
        "right": 128.0,
        "weight": _WEIGHT,
        "spread": 1.0,
        "height": 2.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="middle",
        unit="",
        # (33/58)³ is a lightness of 50; the nearest grey is 119: ((119/255 + 0.055)/1.055)^2.4 = 0.1845, 50.03.
        expected=lambda: 116 * (33 / 58) - 16,
        measured=lambda: engine.figures(engine.Scene(left=119, right=119)).left,
        # Greys are whole numbers, 0.4 apart in lightness: half a step is 0.4 %.
        tolerance=4e-3,
        sources=(_CIE, _SRGB),
        setting=_setting(left=119.0, right=119.0),
    ),
    Case(
        key="gilchrist",
        unit="",
        # 0.64 Munsell units, ten steps of lightness each.
        expected=lambda: 0.64 * 10,
        measured=lambda: engine.figures(engine.Scene()).shift,
        # The weight is set to it with three decimals: half of the last one is 0.5 %.
        tolerance=5e-3,
        sources=(_GILCHRIST, _MUNSELL),
        setting=_setting(),
    ),
    Case(
        key="grounds",
        unit="",
        # P = 0.6827² = 0.466: 0.092 · 0.534 · 80.33/(1 − 0.092 · 0.466) = 4.12.
        expected=_on_grounds,
        measured=lambda: engine.figures(engine.Scene(spread=0.5)).shift,
        # The rule's four digits.
        tolerance=2e-4,
        sources=(_RULE, _DOG),
        derived=True,
        setting=_setting(spread=0.5),
    ),
    Case(
        key="stripes",
        unit="",
        # P = 0.6827 · 0.9545 = 0.6516, A = 0.6827 + 0.0027 = 0.6854: k = 0.3708 − 0.6516 = −0.2808, D = −2.21.
        expected=_in_stripes,
        measured=lambda: engine.figures(engine.Scene(scene="stripes", spread=0.5)).shift,
        # The rule's four digits, in a difference of two of them.
        tolerance=1e-3,
        sources=(_RULE, _YU, _ROSS),
        derived=True,
        setting=_setting(scene="stripes", spread=0.5),
    ),
    Case(
        key="whole",
        unit="",
        # Heavy as the centre: the grounds' difference itself, L*(150) − L*(110) = 62.0 − 46.5.
        expected=lambda: _lightness(150) - _lightness(110),
        measured=lambda: engine.figures(engine.Scene(dark=110, light=150, weight=1.0)).shift,
        # w = 1 cancels the patch's share: rounding only.
        tolerance=1e-9,
        sources=(_DOG, _CIE, _SRGB),
        derived=True,
        setting=_setting(dark=110.0, light=150.0, weight=1.0),
    ),
)
