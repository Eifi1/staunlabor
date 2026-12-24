"""Yellow without yellow, checked: the red lamp's place in the CIE's chart and the green lamp's share of the white's
brightness against Recommendation ITU-R BT.2020; the lemon's brightness against the colour chart's published value; the
white that all three kinds of cones answer alike; the mixture for pure yellow light and the red that is missing for pure
blue-green light, both reckoned from BT.2020's coordinates and the CIE's table.

The three wavelengths, 630, 532 and 467 nm, are the site's choice; the Recommendation (its PDF was read) gives only
coordinates, and the first two cases say how near the lamps come to them. The matrix for the cones was read in
Wikipedia's "LMS color space", its book sources not.

There is no time loop: the page draws the browser port (``simulate/metamer.ts``), held to this engine by
``engine-cases.json``; what is measured here is this engine.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import colour_metamers as engine

_BT2020 = Source(
    cite="Recommendation ITU-R BT.2020-2 (10/2015), Table 3, System colorimetry",
    url="https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.2020-2-201510-I!!PDF-E.pdf",
    quote="Red primary (R) 0.708 0.292, Green primary (G) 0.170 0.797, Blue primary (B) 0.131 0.046, Reference white "
    "(D65) 0.3127 0.3290",
)
_LUMA = Source(
    cite="Recommendation ITU-R BT.2020-2 (10/2015), Table 4, Signal format",
    url="https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.2020-2-201510-I!!PDF-E.pdf",
    quote="0.2627R + 0.6780G + 0.0593B",
)
_CHART = Source(
    cite="Wikipedia, “ColorChecker”, the table of colours, index 16, xyY",
    url="https://en.wikipedia.org/wiki/ColorChecker",
    quote="16 | Yellow | 5 Y 8/11.1 | 0.448 0.470 59.1 | #e7c71f",
)
_CONES = Source(
    cite="Wikipedia, “LMS color space”, §Hunt, RLAB, the Hunt–Pointer–Estevez matrix normalized to D65",
    url="https://en.wikipedia.org/wiki/LMS_color_space",
    quote="Normalized to D65: 0.4002 0.7076 −0.0808, −0.2263 1.1653 0.0457, 0 0 0.9182",
)
_OBSERVER = Source(
    cite="CIE 018:2019, the dataset CIE_xyz_1931_2deg",
    url="https://files.cie.co.at/Publications-datasets/CIE_xyz_1931_2deg.csv",
    quote="500,0.004900000000,0.3230000000000,0.272000000000 … 580,0.916300000000,0.8700000000000,0.001650001000",
)
_NEGATIVE = Source(
    cite="Wikipedia, “CIE 1931 color space”, §Color matching",
    url="https://en.wikipedia.org/wiki/CIE_1931_color_space",
    quote="Matching a monochromatic target would require one of the primaries to have a negative brightness. … For "
    "wavelengths between the blue and green primaries, some red primary must be added to the target",
)

#: BT.2020's red, green, blue and white, x and y.
_PRIMARIES = ((0.708, 0.292), (0.170, 0.797), (0.131, 0.046))
_WHITE = (0.3127, 0.3290)
_AT_500, _AT_580 = (0.0049, 0.323, 0.272), (0.9163, 0.87, 0.001650001)

_Row = tuple[float, float, float]


def _cross(a: _Row, b: _Row) -> _Row:
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


def _dot(a: _Row, b: _Row) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _levels(xyz: _Row) -> _Row:
    """BT.2020's red, green and blue for ``xyz``: each row of the inverse is the cross product of the two other
    primaries, scaled so that the white gives 1."""
    red, green, blue = ((x, y, 1 - x - y) for x, y in _PRIMARIES)
    white = (_WHITE[0] / _WHITE[1], 1.0, (1 - sum(_WHITE)) / _WHITE[1])
    r, g, b = (
        _dot(row, xyz) / _dot(row, white) for row in (_cross(green, blue), _cross(blue, red), _cross(red, green))
    )
    return r, g, b


def _setting(target: str, nm: float, *levels: float) -> dict[str, float | str]:
    return {"target": target, "nm": nm, "eye": "all", **dict(zip(("red", "green", "blue"), levels, strict=True))}


def _white_answer() -> float:
    """The S cones' answer to the three lamps at full strength."""
    return engine.figures(engine.Setup("white", red=1.0, green=1.0, blue=1.0)).mixed[2]


def _needed(nm: float) -> _Row:
    return engine.figures(engine.Setup("pure", nm)).needed


CASES: tuple[Case, ...] = (
    Case(
        key="red_lamp",
        unit="",
        expected=lambda: 0.708,
        measured=lambda: engine.chromaticity(colour.matching(engine.LAMPS_NM[0]))[0],
        # Three digits in the source.
        tolerance=1e-3,
        sources=(_BT2020,),
        setting=_setting("pure", 630.0, 0.8, 0.0, 0.0),
    ),
    Case(
        key="green_share",
        unit="",
        expected=lambda: 0.6780,
        measured=lambda: engine.lamps()[1][1],
        # Lamps of 532 nm and the like for coordinates of three digits.
        tolerance=2e-3,
        sources=(_LUMA,),
        setting=_setting("white", 580.0, 1.0, 1.0, 1.0),
    ),
    Case(
        key="lemon",
        unit="",
        expected=lambda: 0.591,
        measured=lambda: engine.figures(engine.Setup()).wanted_xyz[1] / engine.LIT,
        # Another copy of the chart, measured by others.
        tolerance=0.02,
        sources=(_CHART,),
        setting=_setting("yellow", 580.0, 0.58, 0.475, 0.06),
    ),
    Case(
        key="white",
        unit="",
        # 100 · 0.9182 · 0.3583/0.3290 = 100.0.
        expected=lambda: 100 * 0.9182 * (1 - sum(_WHITE)) / _WHITE[1],
        measured=_white_answer,
        # Four digits of the white and of the matrix.
        tolerance=1e-3,
        sources=(_CONES, _BT2020),
        derived=True,
        setting=_setting("white", 580.0, 1.0, 1.0, 1.0),
    ),
    Case(
        key="pure_yellow",
        unit="",
        # 0.6298 parts of the green lamp to one of the red.
        expected=lambda: _levels(_AT_580)[1] / _levels(_AT_580)[0],
        measured=lambda: _needed(580.0)[1] / _needed(580.0)[0],
        # BT.2020's three digits against lamps of whole nanometres.
        tolerance=5e-3,
        sources=(_BT2020, _OBSERVER),
        derived=True,
        setting=_setting("pure", 580.0, 0.8, 0.505, 0.0),
    ),
    Case(
        key="missing_red",
        unit="",
        # −0.335 of the red lamp to one of the green.
        expected=lambda: _levels(_AT_500)[0] / _levels(_AT_500)[1],
        measured=lambda: _needed(500.0)[0] / _needed(500.0)[1],
        # The same, and here the green lamp's place, 0.0016 off, weighs more.
        tolerance=0.02,
        sources=(_NEGATIVE, _BT2020, _OBSERVER),
        derived=True,
        setting=_setting("pure", 500.0, 0.0, 0.8, 0.37),
    ),
)
