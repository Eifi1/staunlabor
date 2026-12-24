"""Two points, one touch (the page ``twopoint``): how far apart two blunt points must
stand on the skin before they are felt as two, at eleven places of the body.

**What was measured** (:data:`PLACES`, ``measured_mm``). F. Mancini and others
(*Annals of Neurology* 75, 2014, 917–924, open access) touched sixteen healthy adults,
23 years old on average, with one or two thin filaments and narrowed the gap until two
were just still told from one three times running. The paper gives the means as bars
(Figure 2, upper panel, "Touch") and no table: they were measured off the figure's
pixels, 46 to the centimetre, and are kept to half a millimetre. The standard errors
drawn are 1 mm and less on the hand and some 2 to 3 mm on the arm and leg.

**The nerve fibres** (``spacing_mm``). Fine detail is carried by the slowly adapting
fibres of type I, each of which reports from a small spot of skin. How far apart those
spots lie on average, one over the root of their density, is G. Corniani and
H. P. Saal's estimate (*Journal of Neurophysiology* 124, 2020, 1229–1240, open access,
Figure 2B, read off its pixels to a twentieth of a millimetre). They give one value for the
whole arm, one for the leg: the back of the hand takes the arm's and the back of the
foot the leg's, which is this page's assumption. J. Tong, O. Mao and D. Goldreich
(*Frontiers in Human Neuroscience* 7, 2013, 579) have 1.20 mm at the fingertip and
3.53 mm in the palm.

**The rule** (:func:`chance`, :func:`landed`). The textbooks' account, as Tong and others
report it: two points are two only when they stir two spots with calm between them. Here
the fibres stand in a square grid, the points come down on one of its rows, each stirs the
nearest fibre, and they count as two when at least one unstirred fibre lies between.
With a gap ``d``, a spacing ``s`` and the grid lying anywhere, that happens with the
chance ``d/s − 1``, held between naught and one: never up to one spacing, always from
two on (:func:`figures`' ``sure_mm``). Derived here; it holds no fitted number.

**What comes out.** The rule asks for 2.4 mm at the fingertip and 7.1 mm in the palm,
where 2.5 and 7.5 were measured. Everywhere else people need more than it says, up to
2.6 times on the calf. That holds for two points touching at once, as the rule does: in the
same paper's second experiment (ten adults, Figure 2, lower panel) the points touched one
after the other, and some 4.5 mm were enough in the palm. The palm's spacing, 3.55 mm, makes
7.9 fibres on a square centimetre; Corniani and Saal's text has 10, which would ask for 6.3 mm.

**The body by its fibres** (:data:`PARTS`, :func:`body`). Corniani and Saal's Table 1:
the skin and the touch fibres (all four kinds) of seven parts, hands and soles counted
twice. The palms are 2.5 % of the skin and hold 14 % of the fibres.

**What it leaves out.** Fibres that overlap, branch and stand irregularly; how hard one
presses; age and practice; the other three kinds of touch fibre; the brain, which gives
hands and face more room than their fibres alone explain. And that the test itself is
disputed: Tong's subjects told two points from one better than by chance even with the
points touching, by the weaker or stronger impression and not by the place. A single
measurement, successive touches and other studies differ: S. Weinstein's
of 1968 has some 43 mm on the back, as Corniani and Saal plot it, where Mancini has 24.5.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw


@dataclass(frozen=True)
class Place:
    #: The gap at which the sixteen, on average, just told two points from one, mm.
    measured_mm: float
    #: How far apart the fibres for fine detail end, mm.
    spacing_mm: float


#: The eleven places, from the finest to the coarsest.
PLACES: dict[str, Place] = {
    "fingertip": Place(2.5, 1.2),
    "palm": Place(7.5, 3.55),
    "forehead": Place(11.5, 2.35),
    "sole": Place(14.0, 3.7),
    "hand_back": Place(15.5, 6.35),
    "foot_back": Place(22.0, 7.25),
    "forearm": Place(23.5, 6.35),
    "lower_back": Place(24.5, 7.5),
    "thigh": Place(27.0, 7.25),
    "shoulder": Place(31.0, 6.35),
    "calf": Place(37.5, 7.25),
}

#: The skin (cm²) and the touch fibres of the body's parts, both sides together.
PARTS: dict[str, tuple[float, float]] = {
    "hands": (368.0, 33_000.0),
    "face": (675.0, 46_000.0),
    "head": (516.0, 8_625.0),
    "trunk": (4_544.0, 41_661.0),
    "arms": (2_769.0, 35_335.0),
    "legs": (5_722.0, 56_186.0),
    "soles": (400.0, 7_916.0),
}

#: The gap's bounds, mm.
GAP_MM = (1.0, 50.0)
#: The seed of the touches that land elsewhere: the year of Weber's *De Tactu*.
SEED = 1834


@dataclass(frozen=True)
class Touch:
    """Two points on the skin: the place, the gap between them, and how the grid of
    fibres lies under them, in spacings."""

    place: str = "fingertip"
    gap_mm: float = 3.0
    shift: float = 0.25

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError(f"the place is one of {', '.join(PLACES)}")
        if not (math.isfinite(self.gap_mm) and GAP_MM[0] <= self.gap_mm <= GAP_MM[1]):
            raise ValueError("the points stand 1 to 50 mm apart")
        if not (math.isfinite(self.shift) and 0 <= self.shift < 1):
            raise ValueError("the grid is shifted by naught to under one spacing")


@dataclass(frozen=True)
class TouchFigures:
    #: How far apart the fibres end, mm, and how many that makes on a square centimetre.
    spacing_mm: float
    per_cm2: float
    #: The gap from which the rule says two wherever the points land: two spacings, mm.
    sure_mm: float
    #: The share of touches the rule calls two, 0 to 1.
    chance: float
    #: The gap people needed, mm, and how many spacings that is.
    measured_mm: float
    needed: float
    #: Whether the gap is as wide as people needed, and at how many of the places it is.
    felt: bool
    places: int
    #: The fibres stirred, counted along the row from the one at the grid's shift, and how many between stay calm.
    first: int
    second: int
    calm: int


@dataclass(frozen=True)
class PartFigures:
    #: The part's share of the body's skin and of its touch fibres, 0 to 1.
    skin: float
    fibres: float
    #: How many times as many fibres as its skin alone would have.
    times: float


def landed(touch: Touch) -> tuple[int, int]:
    """The two fibres stirred: the nearest to either point, the points half the gap to
    the left and right of the middle, fibre ``k`` at ``(k + shift)`` spacings."""
    half = touch.gap_mm / 2 / PLACES[touch.place].spacing_mm
    return math.floor(-half - touch.shift + 0.5), math.floor(half - touch.shift + 0.5)


def chance(place: str, gap_mm: float) -> float:
    """``d/s − 1`` between naught and one: the share of all shifts with a calm fibre between."""
    return min(1.0, max(0.0, gap_mm / PLACES[place].spacing_mm - 1))


def landing(count: int) -> float:
    """The grid's shift at the ``count``-th touch elsewhere, drawn evenly."""
    return draw(SEED, count)


def figures(touch: Touch) -> TouchFigures:
    place = PLACES[touch.place]
    first, second = landed(touch)
    return TouchFigures(
        spacing_mm=place.spacing_mm,
        per_cm2=(10 / place.spacing_mm) ** 2,
        sure_mm=2 * place.spacing_mm,
        chance=chance(touch.place, touch.gap_mm),
        measured_mm=place.measured_mm,
        needed=place.measured_mm / place.spacing_mm,
        felt=touch.gap_mm >= place.measured_mm,
        places=sum(touch.gap_mm >= other.measured_mm for other in PLACES.values()),
        first=first,
        second=second,
        calm=max(0, second - first - 1),
    )


def body() -> dict[str, PartFigures]:
    """Every part's share of the skin and of the touch fibres."""
    skin = sum(area for area, _ in PARTS.values())
    fibres = sum(count for _, count in PARTS.values())
    return {
        key: PartFigures(skin=area / skin, fibres=count / fibres, times=(count / fibres) / (area / skin))
        for key, (area, count) in PARTS.items()
    }
