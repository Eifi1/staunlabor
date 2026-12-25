"""What others do not see (the page ``colourblind``): a plate of dots whose number only one kind of the eye's cones can
tell from the ground; an eye without that kind sees dots and no number.

**The eye** (:data:`TO_CONES`). Three sums over a screen's red, green and blue light give the answers of the L, M and S
cones: the matrix of F. Viénot, H. Brettel and J. D. Mollon, "Digital Video Colourmaps for Checking the Legibility of
Displays by Dichromats", Color Research and Application 24 (1999) 243, made from Smith and Pokorny's sensitivities for a
screen of standard primaries. White is 65.5, 34.5 and 1.7 there.

**The plate** (:func:`plate`, :func:`paint`). Dots of four sizes at random places (Mulberry32) in a round field; a dot whose
centre lies on the digit's strokes belongs to the number, so the dots' places alone do not trace its edge. Both kinds
of dots have one brownish colour but for a single cone's answer, which is ``contrast`` higher in the number than in the
ground: half of it added, half taken away. In colour space the two lie on a line parallel to that cone's axis, a
confusion line. Every dot is then made brighter or darker by its own factor, up to ``spread``: L and M cones make up
the brightness, so without that the number could be read from light and dark. The spread hides this only partly: even
at its greatest a dot of the number is more often than not the brighter one.

**An eye without L or without M cones** (:func:`seen`). The paper's rule: the missing answer is replaced by the one that
puts the colour on the plane through black, white and the screen's blue, the two other answers stay. What comes out has
as much red as green: yellows, greys and blues. Which colour stands for a line is no colorimetry; it rests on reports of
the few people who had one such eye and one with all three kinds. The paper gives no rule for an eye without S cones.

**How many** (:func:`figures`). The genes of the L and M pigments lie on the X chromosome. A man has one, so of men the
share ``p + q`` is affected, ``p`` with a fault of the L and ``q`` of the M kind. A woman has two and is affected only if
both carry the same kind, ``p² + q²``; one of each, ``2pq``, sees with all three kinds (D. M. Tait and J. Carroll, Clin.
Exp. Optom. 92 (2009) 356). The start's shares are J. Birch's (J. Opt. Soc. Am. A 29 (2012) 313), as Wikipedia lists them.

**What it leaves out.** The commoner, milder kind, where no cone is missing but one kind is shifted towards the other:
counted in the shares, not in the picture. The screen's own errors, people's differing lenses and pigments, the rods, how
strong a difference must be to be noticed, and colours changing side by side. Parents are taken to meet at random. It is
no test of anybody's eyes.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise
from typing import Literal

from staunlabor.domain.experiments.stroop_effect import draw

Triple = tuple[float, float, float]

#: From the screen's red, green and blue light, each 0 to 1, to the L, M and S cones' answers, and back (the paper's
#: matrices 4 and 6).
TO_CONES: tuple[Triple, ...] = (
    (17.8824, 43.5161, 4.11935),
    (3.45565, 27.1554, 3.86714),
    (0.0299566, 0.184309, 1.46709),
)
TO_LIGHT: tuple[Triple, ...] = (
    (0.080944, -0.130504, 0.116721),
    (-0.0102485, 0.0540194, -0.113615),
    (-0.000365294, -0.00412163, 0.693513),
)
#: What stands for the missing answer: so much of the other of L and M, so much of S (the paper's equations 5).
STANDS_FOR: dict[str, tuple[float, float]] = {"no_l": (2.02344, -2.52581), "no_m": (0.494207, 1.24827)}
#: The light is first drawn together by this factor and lifted by this much, so that no colour leaves the screen's range
#: (the paper's equations 2).
DRAWN_IN: dict[str, tuple[float, float]] = {"no_l": (0.992052, 0.003974), "no_m": (0.957237, 0.0213814)}
#: The screen's light grows as this power of the number a computer stores (the paper's step 1).
GAMMA = 2.2

#: Which cone each eye lacks: 0 is L, 1 is M, 2 is S.
LACKS: dict[str, int | None] = {"all": None, "no_l": 0, "no_m": 1}
CONES: tuple[str, ...] = ("L", "M", "S")
#: The dots' colour between number and ground, as light: a brown.
BASE: Triple = (0.40, 0.34, 0.18)
#: The greatest difference between number and ground the page sets, as a share of the cone's answer to that brown.
MOST: dict[str, float] = {"L": 0.2, "M": 0.2, "S": 1.0}
#: The greatest spread of the dots' brightness.
MOST_SPREAD = 0.3

#: The digits' strokes in a field of radius 1, y downwards, and half a stroke's width.
_SIX = (
    *((0.26, -0.54), (0.0, -0.48), (-0.22, -0.24), (-0.34, 0.1), (-0.3, 0.36), (-0.12, 0.54)),
    *((0.12, 0.54), (0.3, 0.38), (0.32, 0.16), (0.16, -0.02), (-0.1, -0.02), (-0.32, 0.14)),
)
_FIVE = (
    *((0.3, -0.56), (-0.26, -0.56), (-0.3, -0.08), (-0.04, -0.16), (0.2, -0.1)),
    *((0.34, 0.1), (0.34, 0.3), (0.18, 0.5), (-0.06, 0.56), (-0.34, 0.46)),
)
_THREE = (
    *((-0.32, -0.44), (-0.1, -0.56), (0.14, -0.54), (0.3, -0.38), (0.28, -0.18), (0.1, -0.03), (-0.08, -0.03)),
    *((0.1, -0.03), (0.32, 0.14), (0.34, 0.34), (0.18, 0.52), (-0.08, 0.56), (-0.34, 0.44)),
)
_TWO = (
    *((-0.32, -0.3), (-0.2, -0.5), (0.0, -0.56), (0.2, -0.5)),
    *((0.32, -0.32), (0.28, -0.1), (-0.34, 0.56), (0.36, 0.56)),
)
STROKES: dict[int, tuple[tuple[float, float], ...]] = {
    2: _TWO,
    3: _THREE,
    4: ((0.42, 0.24), (-0.44, 0.24), (0.18, -0.6), (0.18, 0.6)),
    5: _FIVE,
    6: _SIX,
    7: ((-0.34, -0.56), (0.34, -0.56), (-0.08, 0.56)),
    9: tuple((-x, -y) for x, y in _SIX),
}
HALF_STROKE = 0.13
#: The dots' radii, the largest first, and how many places are tried for each; the least gap between two dots.
SIZES: tuple[tuple[float, int], ...] = ((0.056, 400), (0.044, 1200), (0.034, 2500), (0.025, 4500))
GAP = 0.006
#: The largest seed Mulberry32 takes.
MOST_SEED = 2**32 - 1

#: Of men of European descent, the share with each kind (Birch's figures as Wikipedia lists them): without L cones,
#: with shifted L cones, without M cones, with shifted M cones.
KINDS: tuple[float, float, float, float] = (0.010, 0.012, 0.011, 0.046)
#: The greatest share of X chromosomes the page's sliders set for either kind.
MOST_SHARE = 0.15


@dataclass(frozen=True)
class Setup:
    #: The eye that looks, and the cone that tells the number from the ground.
    eye: Literal["all", "no_l", "no_m"] = "all"
    cone: Literal["L", "M", "S"] = "L"
    #: The difference as a share of the greatest the page sets for that cone; the dots' spread of brightness.
    strength: float = 1.0
    spread: float = 0.15
    #: Which plate: the number and the dots' places.
    seed: int = 6
    #: Of the X chromosomes, the share with a fault of the L and of the M kind.
    l_share: float = KINDS[0] + KINDS[1]
    m_share: float = round(KINDS[2] + KINDS[3], 3)

    def __post_init__(self) -> None:
        if self.eye not in LACKS:
            raise ValueError("no such eye")
        if self.cone not in CONES:
            raise ValueError("no such cone")
        if not 0 <= self.strength <= 1:
            raise ValueError("the difference is 0 to 1 of the greatest")
        if not 0 <= self.spread <= MOST_SPREAD:
            raise ValueError(f"the brightness spreads by 0 to {MOST_SPREAD:g}")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("a seed is a whole number from 0 to 2³² − 1")
        if not all(0 <= share <= MOST_SHARE for share in (self.l_share, self.m_share)):
            raise ValueError(f"a kind's share is 0 to {MOST_SHARE:g}")


@dataclass(frozen=True)
class Dot:
    x: float
    y: float
    r: float
    #: Whether it belongs to the number, and its place in the spread of brightness, −1 to 1.
    number: bool
    light: float


def _times(matrix: Sequence[Triple], v: Sequence[float]) -> Triple:
    a, b, c = (row[0] * v[0] + row[1] * v[1] + row[2] * v[2] for row in matrix)
    return a, b, c


def _on_stroke(digit: int, x: float, y: float) -> bool:
    """Whether a point is within half a stroke of the digit's line."""
    points = STROKES[digit]
    for (ax, ay), (bx, by) in pairwise(points):
        dx, dy = bx - ax, by - ay
        along = min(1.0, max(0.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        ex, ey = x - ax - along * dx, y - ay - along * dy
        if ex * ex + ey * ey <= HALF_STROKE * HALF_STROKE:
            return True
    return False


@lru_cache(maxsize=16)
def plate(seed: int) -> tuple[int, tuple[Dot, ...]]:
    """The plate's number and its dots: the large ones first, each at the first tried place where it touches none."""
    digits = tuple(STROKES)
    digit = digits[int(draw(seed, 0) * len(digits))]
    dots: list[Dot] = []
    index = 1
    for r, tries in SIZES:
        for _ in range(tries):
            x, y, light = 2 * draw(seed, index) - 1, 2 * draw(seed, index + 1) - 1, 2 * draw(seed, index + 2) - 1
            index += 3
            if x * x + y * y > (1 - r) * (1 - r):
                continue
            if any((x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) < (r + d.r + GAP) * (r + d.r + GAP) for d in dots):
                continue
            dots.append(Dot(x, y, r, _on_stroke(digit, x, y), light))
    return digit, tuple(dots)


def moved(cone: str, share: float) -> Triple:
    """The page's brown with one cone's answer changed by ``share`` of itself: a step along that cone's confusion line."""
    k = CONES.index(cone)
    by = share * _times(TO_CONES, BASE)[k]
    red, green, blue = (BASE[row] + by * TO_LIGHT[row][k] for row in range(3))
    return red, green, blue


def seen(light: Triple, eye: str) -> Triple:
    """What the screen is to show for ``light``, each channel 0 to 1 as a computer stores it: as it is for an eye with all
    three kinds, for one without L or M cones the colour that stands for all it takes for the same."""
    if eye != "all":
        factor, lift = DRAWN_IN[eye]
        answers = list(_times(TO_CONES, [factor * channel + lift for channel in light]))
        lost = 0 if eye == "no_l" else 1
        other, short = STANDS_FOR[eye]
        answers[lost] = other * answers[1 - lost] + short * answers[2]
        light = _times(TO_LIGHT, answers)
    red, green, blue = (min(1.0, max(0.0, channel)) ** (1 / GAMMA) for channel in light)
    return red, green, blue


def paint(setup: Setup, number: bool, light: float) -> Triple:
    """The stored colour of a dot of the number or the ground, ``light`` its place in the spread, as ``setup.eye`` sees it."""
    half = setup.strength * MOST[setup.cone] / 2
    colour = moved(setup.cone, half if number else -half)
    factor = 1 + setup.spread * light
    return seen((factor * colour[0], factor * colour[1], factor * colour[2]), setup.eye)


@dataclass(frozen=True)
class ColourblindFigures:
    #: The number on the plate and how many dots it has, and all.
    digit: int
    number_dots: int
    dots: int
    #: The L, M and S cones' answers to number and ground, white 100 each, and how far apart they are, a share of the brown's.
    number: Triple
    ground: Triple
    apart: Triple
    #: The stored colours of number and ground in the middle of the spread, as this eye sees them.
    number_ink: Triple
    ground_ink: Triple
    #: Whether the eye has the one cone that tells them apart, and there is anything to tell.
    told: bool
    #: How much brighter the number's colour is than the ground's, a share of the brown's brightness (L and M together).
    brighter: float
    #: The shares of men and of women who are affected; of women who carry one fault, two of any kind, one of each.
    men: float
    women: float
    carriers: float
    both: float
    crossed: float


def figures(setup: Setup) -> ColourblindFigures:
    """The page's numbers for ``setup``."""
    digit, dots = plate(setup.seed)
    half = setup.strength * MOST[setup.cone] / 2
    white, brown = _times(TO_CONES, (1.0, 1.0, 1.0)), _times(TO_CONES, BASE)
    number, ground = (_times(TO_CONES, moved(setup.cone, part)) for part in (half, -half))
    k = CONES.index(setup.cone)
    apart = [0.0, 0.0, 0.0]
    apart[k] = setup.strength * MOST[setup.cone]
    p, q = setup.l_share, setup.m_share
    return ColourblindFigures(
        digit=digit,
        number_dots=sum(dot.number for dot in dots),
        dots=len(dots),
        number=(100 * number[0] / white[0], 100 * number[1] / white[1], 100 * number[2] / white[2]),
        ground=(100 * ground[0] / white[0], 100 * ground[1] / white[1], 100 * ground[2] / white[2]),
        apart=(apart[0], apart[1], apart[2]),
        number_ink=paint(setup, True, 0.0),
        ground_ink=paint(setup, False, 0.0),
        told=setup.strength > 0 and LACKS[setup.eye] != k,
        brighter=(apart[0] * brown[0] + apart[1] * brown[1]) / (brown[0] + brown[1]),
        men=p + q,
        women=p * p + q * q,
        carriers=2 * (p + q) * (1 - p - q),
        both=(p + q) * (p + q),
        crossed=2 * p * q,
    )
