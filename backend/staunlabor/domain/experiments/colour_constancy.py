"""The dress of two colours (the page ``thedress``): one light on the screen, read under one lamp or another.

**What is modelled.** What reaches the eye from a thing is the lamp's light times what the thing gives back. Whoever sees
only the product must guess the lamp to know the thing. In February 2015 a photograph of a dress split those who saw it:
white and gold to some, blue and black to others. Lafer-Sousa, Hermann and Conway (*Curr. Biol.* 25, R545, 2015) and
others after them explain it by the lamp each one takes for granted: "cool" (sky, shade) or "warm" (a bulb).

**The pixels** (:data:`PIXELS`) are the photograph's, as Rabin, Houser, Talbert and Patel (*PLoS ONE* 11, e0161090, 2016,
table 1) measured them in the middle of the dress: the colour's place in the CIE's chart, ``x`` and ``y``, and the light in
cd/m². Over the whole dress the paper has 51 to 20 for the blue parts and 25 to 8 for the black ones, less than its own
31.48 in the middle; the page says so. They never change on the page. The screen's white is taken as 100 cd/m² here; that number is chosen, not measured.

**The lamp** is a glowing body (Planck) of ``kelvin``, its light on the dress ``level`` times the screen's white.

**Dividing** is von Kries' rule: ``X, Y, Z`` become the answers of the eye's three kinds of cones (the
Hunt-Pointer-Estevez matrix), each is divided by the answer to the lamp's light, and what is left is the share the cloth
gives back. Shown is the cloth with these shares in white daylight (D65) as bright as the screen's white. No cloth gives
back more than falls on it, so a lamp for which a share came out above 1 cannot have been the lamp (:class:`Figures`,
``least_level``); cones stand here for the wavelengths, so that bound is a rough one.

**The names** (:func:`name_of`) are read off CIELAB by thresholds chosen for this page: they are words, not a measurement.

**Left out**: how the brain gets at its lamp, and why it differs from one person to the next; the rest of the photograph, the
dress's folds, and its brighter and darker parts; and that people divide only in part. The rule says what follows from a
lamp, not which lamp anyone assumes. A plain coloured surround did not settle what people saw (Lafer-Sousa and Conway,
*J. Vis.* 17(12):25, 2017), so the drawing's lamp need not work on the visitor either.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import lamp as glowing
from staunlabor.domain.experiments.colour import tristimulus

Triple = tuple[float, float, float]

#: The two parts of the dress as measured on a screen: ``x``, ``y`` and cd/m².
PIXELS: dict[str, Triple] = {"cloth": (0.27, 0.28, 50.85), "lace": (0.40, 0.42, 31.48)}
#: What the page takes for the screen's white, cd/m².
SCREEN_WHITE = 100.0
#: White daylight's place in the chart (D65).
WHITE_XY = (0.3127, 0.3290)
#: From ``X, Y, Z`` to the answers of the L, M and S cones (Hunt-Pointer-Estevez, normalised to D65).
TO_CONES: tuple[Triple, ...] = ((0.4002, 0.7076, -0.0808), (-0.2263, 1.1653, 0.0457), (0.0, 0.0, 0.9182))
#: The page's lamps: how hot, K, and how bright, in screen whites.
KELVIN = (2800.0, 20000.0)
LEVEL = (0.5, 5.0)
#: The names' thresholds: below this chroma a colour has none; from these lightnesses it is white, or black at most;
#: a yellowish one is gold from this lightness, brown below; green between these hues, degrees.
PLAIN = 15.0
WHITE_FROM = 80.0
BLACK_TO = 45.0
GOLD_FROM = 70.0
GREEN = (110.0, 200.0)
#: Steps of the search for the lamp most like a pixel, each keeping two thirds.
THIRDS = 60


@dataclass(frozen=True)
class Lamp:
    """The lamp assumed: its temperature, K, and its light on the dress in screen whites. The start is near white light."""

    kelvin: float = 6500.0
    level: float = 1.0

    def __post_init__(self) -> None:
        # Written so that not-a-number is refused too.
        if not KELVIN[0] <= self.kelvin <= KELVIN[1]:
            raise ValueError(f"kelvin must be {KELVIN[0]:g} to {KELVIN[1]:g}")
        if not LEVEL[0] <= self.level <= LEVEL[1]:
            raise ValueError(f"level must be {LEVEL[0]:g} to {LEVEL[1]:g}")


@dataclass(frozen=True)
class Part:
    """One part of the dress as it would look in white daylight, were the lamp the one assumed."""

    xyz: Triple
    #: CIELAB: lightness, 100 the screen's white, and the two colour axes.
    lightness: float
    a: float
    b: float
    #: How colourful, the distance from grey.
    chroma: float
    name: str


@dataclass(frozen=True)
class Figures:
    #: The lamp's light, ``Y`` 1 the screen's white, and its place in the chart.
    lamp_xyz: Triple
    lamp_xy: tuple[float, float]
    cloth: Part
    lace: Part
    #: How bright a lamp of this temperature must at least be for no share to pass 1, in screen whites.
    least_level: float
    possible: bool


def pixel_xyz(part: str) -> Triple:
    """The light of a part's pixels as ``X, Y, Z``, ``Y`` 1 the screen's white."""
    x, y, light = PIXELS[part]
    return _xyz(x, y, light / SCREEN_WHITE)


def _xyz(x: float, y: float, bright: float) -> Triple:
    return x / y * bright, bright, (1 - x - y) / y * bright


def _lamp_xyz(kelvin: float, level: float) -> Triple:
    x, y, z = tristimulus(glowing(kelvin))
    return level * x / y, level, level * z / y


def _xy(xyz: Sequence[float]) -> tuple[float, float]:
    total = sum(xyz)
    return xyz[0] / total, xyz[1] / total


def _cones(xyz: Sequence[float]) -> Triple:
    first, second, third = (sum(m * v for m, v in zip(row, xyz, strict=True)) for row in TO_CONES)
    return first, second, third


def _from_cones(answers: Sequence[float]) -> Triple:
    """``_cones`` the other way round; the S cone's row has ``Z`` alone, so the other two are solved for ``X`` and ``Y``."""
    (lx, ly, lz), (mx, my, mz), (_, _, sz) = TO_CONES
    z = answers[2] / sz
    first, second = answers[0] - lz * z, answers[1] - mz * z
    det = lx * my - ly * mx
    return (first * my - ly * second) / det, (lx * second - first * mx) / det, z


def _curve(t: float) -> float:
    """CIELAB's cube root, straight near naught."""
    return t ** (1 / 3) if t > 216 / 24389 else (24389 / 27 * t + 16) / 116


def name_of(lightness: float, a: float, b: float) -> str:
    """A word for a colour: white, grey, black; blue, green, gold or brown."""
    if math.hypot(a, b) < PLAIN:
        if lightness >= WHITE_FROM:
            return "white"
        return "black" if lightness <= BLACK_TO else "grey"
    hue = math.degrees(math.atan2(b, a)) % 360
    if hue < GREEN[0]:
        return "gold" if lightness >= GOLD_FROM else "brown"
    return "green" if hue < GREEN[1] else "blue"


def _part(shares: Sequence[float]) -> Part:
    """What gives back these shares of what each kind of cone gets, seen in white daylight."""
    white = _xyz(*WHITE_XY, 1.0)
    x, y, z = _from_cones([share * w for share, w in zip(shares, _cones(white), strict=True)])
    fx, fy, fz = _curve(x / white[0]), _curve(y), _curve(z / white[2])
    lightness, a, b = 116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)
    return Part((x, y, z), lightness, a, b, math.hypot(a, b), name_of(lightness, a, b))


def like_kelvin(part: str) -> float:
    """How hot the glowing body is whose light looks most like a part's pixels: the nearest on the lamps' curve in the CIE's
    chart of 1960, as "correlated colour temperature" is defined."""

    def place(xyz: Sequence[float]) -> tuple[float, float]:
        below = xyz[0] + 15 * xyz[1] + 3 * xyz[2]
        return 4 * xyz[0] / below, 6 * xyz[1] / below

    here = place(pixel_xyz(part))
    low, high = (math.log(k) for k in KELVIN)
    for _ in range(THIRDS):
        left, right = low + (high - low) / 3, high - (high - low) / 3
        near, far = (math.dist(here, place(_lamp_xyz(math.exp(k), 1.0))) for k in (left, right))
        if near < far:
            high = right
        else:
            low = left
    return math.exp((low + high) / 2)


def figures(lamp: Lamp) -> Figures:
    """The dress under the lamp assumed: the pixels' light divided by the lamp's, cone by cone."""
    light = _lamp_xyz(lamp.kelvin, lamp.level)
    given = _cones(light)
    cloth, lace = (
        [pixel / got for pixel, got in zip(_cones(pixel_xyz(part)), given, strict=True)] for part in ("cloth", "lace")
    )
    most = max(*cloth, *lace)
    return Figures(
        lamp_xyz=light,
        lamp_xy=_xy(light),
        cloth=_part(cloth),
        lace=_part(lace),
        least_level=most * lamp.level,
        possible=most <= 1,
    )
