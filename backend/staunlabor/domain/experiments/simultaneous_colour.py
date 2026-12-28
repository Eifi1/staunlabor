"""One colour, two colours (the page ``greystrip``): two strips of one grey, one on a red ground and one on a green one, and
they do not look alike.

The visitor tints the right strip until both look the same, and then sees how different the two are on the screen.

**The colours.** Everything has the same lightness, CIELAB's ``L* = 60`` (:data:`LIGHTNESS`), so that only the colour differs:
a colour is then a point ``(a*, b*)``, grey at naught, the hue its direction and the chroma its distance (:class:`Colour`).
A ground of a hue is the most colourful the screen can show there (:func:`fullest`), times ``strength``.

**The surround** is one sentence: from what a strip is, the eye takes away the share ``k`` of its ground, ``s = c − k·G``.
A grey strip so takes on a little of the colour opposite its ground's. Müller described it in 1838: grey is slightly reddish
on green and greenish on red; Chevreul spoke of a shift towards the complement.

**The strips** are tinted along the line between the two grounds, ``c = t·(G_R − G_L)``. Put into the sentence above, both
look alike when ``t_R − t_L = k``, whatever the grounds: a match by eye measures the share. Several give a mean and its
standard error (:func:`mean_of`).

**The numbers.** Grasso et al. (*Life* 15, 257, 2025) had thirty people match a grey on eight coloured grounds. The matches'
mean saturation (:func:`saturation`, the S of HSV) was 0.03 for plain squares and 0.14 for the same grey as the body of a
drawn car. :data:`PLAIN_SHARE` and :data:`CAR_SHARE` are set so that the page's two strips come to these two means. The
grounds' exact colours are not in the paper, and its raw data were not to be had, so the shares hold for the page's grounds.

**Left out**, and said: whether the share is the same for every hue (Klauke and Wachtler found it is not) and for strong and
pale grounds (that depends on how one measures, Bosten and Mollon); how the lightness, the size and a gap between strip and
ground change it, and a brief flash, which makes it far stronger (Kaneko and Murakami); where in eye and brain it arises; and
every screen's deviation from sRGB. The names of the hues (:func:`name_of`) are words chosen for this page.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.colour import linear_rgb, on_screen

Triple = tuple[float, float, float]
Pair = tuple[float, float]

#: The lightness of everything on the page, CIELAB's L*.
LIGHTNESS = 60.0
#: White daylight's X, Y, Z (D65), Y as 1.
WHITE: Triple = (0.9505, 1.0, 1.089)
#: Where CIELAB's cube root becomes a straight line.
DELTA = 6 / 29
#: No colour of a screen is this far from grey.
CHROMA_BEYOND = 150.0
HALVINGS = 50
#: The shares set to the measured mean saturations, below, with the page's start.
PLAIN_SHARE = 0.027
CAR_SHARE = 0.129
#: Grasso et al. 2025, experiment 1: the matches' mean saturation, and how many people matched.
PLAIN_SATURATION = 0.03
CAR_SATURATION = 0.14
PEOPLE = 30
#: The bounds: hues in degrees, the grounds' strength, the strips' tints and the share. No strip leaves the screen's colours.
HUE = (0.0, 359.0)
STRENGTH = (0.2, 1.0)
LEFT = (-0.05, 0.05)
RIGHT = (-0.1, 0.25)
SHARE = (0.0, 0.2)
#: Grounds nearer to each other than this leave too little way between them for a match.
LEAST_APART = 20.0
#: The rounds: the left strip's tint, which is kept back, and where the right one starts.
ROUNDS: tuple[Pair, ...] = ((0.02, 0.18), (-0.03, -0.09), (0.04, 0.24), (-0.01, 0.15), (0.03, -0.06), (0.0, 0.2))
#: Up to which hue, in degrees, a name reaches; from the last one on it is pink again.
NAMES = ((15.0, "pink"), (45.0, "red"), (85.0, "orange"), (110.0, "yellow"), (165.0, "green"), (235.0, "turquoise"))
NAMES_AFTER = ((290.0, "blue"), (325.0, "violet"), (360.0, "pink"))


@dataclass(frozen=True)
class Setup:
    #: The two grounds' hues, degrees round CIELAB's circle, and how much of the fullest colour they have.
    hue_left: float = 30.0
    hue_right: float = 150.0
    strength: float = 1.0
    #: The strips' tints, as shares of the way from the left ground's colour to the right one's.
    left: float = 0.0
    right: float = 0.0
    #: k: the share of its ground that the eye takes away from a strip.
    share: float = PLAIN_SHARE

    def __post_init__(self) -> None:
        bounds = {"hue_left": HUE, "hue_right": HUE, "strength": STRENGTH, "left": LEFT, "right": RIGHT, "share": SHARE}
        for name, (low, high) in bounds.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Colour:
    #: CIELAB's two colour axes.
    a: float
    b: float
    #: The distance from grey, and the direction in degrees (0 for grey).
    chroma: float
    hue: float
    #: The screen's red, green and blue as a page writes them, 0 to 255, and their saturation before they are rounded.
    rgb: tuple[int, int, int]
    saturation: float


@dataclass(frozen=True)
class Figures:
    ground_left: Colour
    ground_right: Colour
    strip_left: Colour
    strip_right: Colour
    #: What the model says the strips look like.
    seen_left: Colour
    seen_right: Colour
    #: How far apart the two grounds are, and the two strips as seen.
    apart: float
    seen_apart: float
    #: What a grey strip would look like on each ground with the share the drawn cars gave.
    car_left: Colour
    car_right: Colour
    #: The tint on the right with which both would look alike.
    asked: float


@dataclass(frozen=True)
class Mean:
    share: float
    #: The mean's standard error; None for a single match.
    error: float | None


def _linear(a: float, b: float) -> Triple:
    """The screen's linear light for a colour of the page's lightness: CIELAB the other way round, then sRGB's matrix."""
    middle = (LIGHTNESS + 16) / 116
    x, y, z = (
        w * (f**3 if f > DELTA else 3 * DELTA**2 * (f - 4 / 29))
        for w, f in zip(WHITE, (middle + a / 500, middle, middle - b / 200), strict=True)
    )
    return linear_rgb((x, y, z))


def fullest(hue: float) -> float:
    """The largest chroma of a hue that the screen can show at the page's lightness, found by halving."""
    a, b = math.cos(math.radians(hue)), math.sin(math.radians(hue))
    low, high = 0.0, CHROMA_BEYOND
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if all(0 <= light <= 1 for light in _linear(middle * a, middle * b)):
            low = middle
        else:
            high = middle
    return low


def saturation(rgb: Sequence[float]) -> float:
    """``S = 1 − min/max`` of the screen's three numbers: 0 for a grey, 1 for a colour without one of the three."""
    return 1 - min(rgb) / max(rgb)


def _byte(part: float) -> int:
    """0 to 1 as one of the screen's 256 steps."""
    return math.floor(255 * part + 0.5)


def colour(a: float, b: float) -> Colour:
    chroma = math.hypot(a, b)
    red, green, blue = on_screen(_linear(a, b))
    hue = math.degrees(math.atan2(b, a)) % 360 if chroma > 1e-9 else 0.0
    return Colour(a, b, chroma, hue, (_byte(red), _byte(green), _byte(blue)), saturation((red, green, blue)))


def name_of(hue: float) -> str:
    """A word for a hue."""
    return next(name for end, name in (*NAMES, *NAMES_AFTER) if hue % 360 < end)


def _ground(hue: float, strength: float) -> Pair:
    chroma = strength * fullest(hue)
    return chroma * math.cos(math.radians(hue)), chroma * math.sin(math.radians(hue))


def figures(s: Setup) -> Figures:
    left, right = _ground(s.hue_left, s.strength), _ground(s.hue_right, s.strength)
    way = (right[0] - left[0], right[1] - left[1])

    def strip(tint: float, ground: Pair, share: float) -> Colour:
        """``t·(G_R − G_L) − k·G``: with no share the strip itself."""
        return colour(tint * way[0] - share * ground[0], tint * way[1] - share * ground[1])

    apart = math.hypot(*way)
    return Figures(
        ground_left=colour(*left),
        ground_right=colour(*right),
        strip_left=strip(s.left, left, 0.0),
        strip_right=strip(s.right, right, 0.0),
        seen_left=strip(s.left, left, s.share),
        seen_right=strip(s.right, right, s.share),
        car_left=strip(0.0, left, CAR_SHARE),
        car_right=strip(0.0, right, CAR_SHARE),
        apart=apart,
        seen_apart=abs(s.right - s.left - s.share) * apart,
        asked=s.left + s.share,
    )


def mean_of(shares: Sequence[float]) -> Mean:
    """The mean of the shares several matches gave, and its standard error ``s/√n``."""
    n = len(shares)
    if n == 0:
        raise ValueError("a mean needs at least one match")
    mean = sum(shares) / n
    if n == 1:
        return Mean(mean, None)
    spread = math.sqrt(sum((share - mean) ** 2 for share in shares) / (n - 1))
    return Mean(mean, spread / math.sqrt(n))
