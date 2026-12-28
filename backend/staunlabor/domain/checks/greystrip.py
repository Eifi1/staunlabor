"""One colour, two colours, checked: the page's grey from CIELAB and sRGB by hand; the two mean saturations Grasso et al. (2025)
measured, for plain squares and for drawn cars, to which the page's two shares were set; the hue a grey takes on over red, the
one opposite; the tint asked for on the right (derived); and the tint over a ground half as strong, its fullest red worked out
from the matrix's first row (derived).

The expected values are the sources' numbers or their formulas worked by hand, never the engine's functions. Grasso et al. do not
give their grounds' colours, so the two saturations say that the shares are set right, not that the model is.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import simultaneous_colour as engine

_LAB = Source(
    cite="Wikipedia, “CIELAB color space”, §From CIE XYZ to CIELAB",
    url="https://en.wikipedia.org/wiki/CIELAB_color_space",
    quote="L⋆ = 116 f(Y/Yn) − 16, a⋆ = 500 (f(X/Xn) − f(Y/Yn)), b⋆ = 200 (f(Y/Yn) − f(Z/Zn)) … f(t) = ∛t if t > δ³",
)
_LCH = Source(
    cite="Wikipedia, “CIELAB color space”, §Cylindrical model",
    url="https://en.wikipedia.org/wiki/CIELAB_color_space",
    quote="uses the polar coordinates C* (chroma, colorfulness of the color) and h° (hue angle, angle of the hue in the CIELAB "
    "color wheel) instead of the Cartesian coordinates a* and b*.",
)
_SRGB = Source(
    cite="Wikipedia, “sRGB”, §Transfer function and §Primaries",
    url="https://en.wikipedia.org/wiki/SRGB",
    quote="(1.055)R^(1/2.4) − 0.055, R > 0.0031308 … the X, Y, and Z values must be scaled so that the Y of D65 (“white”) is "
    "1.0 (X = 0.9505, Y = 1.0000, Z = 1.0890).",
)
_GRASSO = "P. A. Grasso et al., “Simultaneous Color Contrast Increments with Complexity and Identity of the Target Stimulus”, Life 15, 257 (2025)"
_GRASSO_URL = "https://doi.org/10.3390/life15020257"
_MEANS = Source(
    cite=f"{_GRASSO}, section 3.1",
    url=_GRASSO_URL,
    quote="higher saturation responses in the high-complexity condition (mean: 0.14) compared to the low-complexity condition "
    "(mean: 0.03; p < 0.001).",
)
_TOWARD = Source(
    cite=f"{_GRASSO}, section 4",
    url=_GRASSO_URL,
    quote="the target stimulus tends to shift its hue toward the complementary color of the background.",
)
_BLUISH = Source(
    cite="Wikipedia, “Opponent process”",
    url="https://en.wikipedia.org/wiki/Opponent_process",
    quote="the complement of red is not green, as called for by Hering's theory; it is bluish-green.",
)
_BOSTEN = Source(
    cite="J. M. Bosten & J. D. Mollon, “Kirschmann's Fourth Law”, Vision Research 53, 40 (2012), abstract",
    url="https://doi.org/10.1016/j.visres.2011.11.007",
    quote="Results from the asymmetric matching conditions agreed with Kirschmann, whereas results from nulling and from "
    "dichoptic matching showed a more linear increase in simultaneous contrast with the saturation of the inducer.",
)

_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Estimate",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="the standard error of the mean is usually estimated by replacing σ with the sample standard deviation σx instead: "
    "σx̄ ≈ σx/√n.",
)

_SHARE = 0.129
#: The shares three matches might have given.
_MATCHES = (0.03, 0.05, 0.10)


def _fullest_red() -> float:
    """The chroma at hue 30° where the screen's red is at its end: the matrix's first row set to 1, solved by halving."""
    middle = 76 / 116
    low, high = 0.0, 150.0
    for _ in range(60):
        chroma = (low + high) / 2
        a, b = chroma * math.sqrt(3) / 2, chroma / 2
        x, z = 0.9505 * (middle + a / 500) ** 3, 1.089 * (middle - b / 200) ** 3
        if 3.2406 * x - 1.5372 * middle**3 - 0.4986 * z < 1:
            low = chroma
        else:
            high = chroma
    return low


def _seen_mean(share: float) -> float:
    shown = engine.figures(engine.Setup(share=share))
    return (shown.seen_left.saturation + shown.seen_right.saturation) / 2


def _setting(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    return {"hue_left": 30.0, "hue_right": 150.0, "strength": 1.0, "left": 0.0, "right": 0.0, "share": 0.027, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="grey",
        unit="",
        # Y = (76/116)³, and the screen's number 255 · (1.055 · Y^(1/2.4) − 0.055) = 144.6.
        expected=lambda: 255 * (1.055 * (76 / 116) ** (3 / 2.4) - 0.055),
        measured=lambda: float(engine.figures(engine.Setup()).strip_left.rgb[0]),
        # A screen takes whole numbers: half a step is 0.35 %.
        tolerance=3.5e-3,
        sources=(_LAB, _SRGB),
        setting=_setting(),
    ),
    Case(
        key="plain",
        unit="%",
        expected=lambda: 3.0,
        measured=lambda: 100 * _seen_mean(0.027),
        # The share is set to it with a tenth of a per cent: half of that is 2 % of the share.
        tolerance=0.02,
        sources=(_MEANS,),
        setting=_setting(),
    ),
    Case(
        key="car",
        unit="%",
        expected=lambda: 14.0,
        measured=lambda: 100 * _seen_mean(_SHARE),
        # As above, 0.4 % of this share.
        tolerance=5e-3,
        sources=(_MEANS,),
        setting=_setting(share=_SHARE),
    ),
    Case(
        key="opposite",
        unit="°",
        expected=lambda: 30.0 + 180.0,
        measured=lambda: engine.figures(engine.Setup(share=_SHARE)).seen_left.hue,
        tolerance=1e-9,
        sources=(_TOWARD, _LCH, _BLUISH),
        setting=_setting(share=_SHARE),
    ),
    Case(
        key="mean",
        unit="",
        # 3, 5 and 10: the mean 6, the squares 9, 1 and 16; √(26/2) = 3.606, over √3.
        expected=lambda: math.sqrt((9 + 1 + 16) / 2) / math.sqrt(3),
        measured=lambda: 100 * (engine.mean_of(_MATCHES).error or 0),
        tolerance=1e-9,
        sources=(_ERROR,),
        setting=_setting(right=_MATCHES[-1], **{f"match_{k}": share for k, share in enumerate(_MATCHES, 1)}),
    ),
    Case(
        key="pale",
        unit="",
        # The fullest red has the chroma 74.8; half of it, and of that 12.9 %: 4.82.
        expected=lambda: _SHARE * 0.5 * _fullest_red(),
        measured=lambda: engine.figures(engine.Setup(strength=0.5, share=_SHARE)).seen_left.chroma,
        tolerance=1e-6,
        sources=(_LAB, _SRGB, _BOSTEN),
        derived=True,
        setting=_setting(strength=0.5, share=_SHARE),
    ),
)
