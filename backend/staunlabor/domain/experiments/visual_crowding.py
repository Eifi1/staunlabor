"""Why a letter beside the gaze is lost among its neighbours (the page ``crowding``).

The eyes rest on a cross. A letter ``E`` degrees beside it can be read alone if it is large enough
(:func:`peripheral_vision.threshold_arcmin`, the page ``fovea``). With a neighbour on either side it
can be read only if they stand far enough off, middle to middle:

    ``s_c = b·E`` for neighbours in line with the cross, ``0.55·b·E`` for neighbours above and below.

That is Bouma's rule: ``b`` is "roughly half" (Bouma 1970, after Pelli & Tillman 2008), the letters'
size does not come in. Bouma meant the free space between the letters; the half is taken here as it is mostly read today,
middle to middle, or a letter's width would be added. The 0.55 is the mean ratio of 50 people (Kurzawski et al. 2023), whose
own ``b`` was 0.24 to the right of the gaze, corrected to Bouma's 25 letters to choose from, his 75 % criterion and his
placing of the neighbours; corrected so, Bouma's own is 0.35, the mean of five modern studies, theirs included, 0.30. In an endless row the letter ``k`` places from the gaze
stands ``k·s`` away, so it is free while ``k·b ≤ 1``: ``1 + 2⌊1/b⌋`` letters, however large.

**What it leaves out.** The small constant that keeps the rule from naught at the gaze itself: neglected, it
costs up to 12 % at 2° (Kurzawski et al.), so nothing is said nearer in. Past 10° the need for space grows faster
than the rule. People differ about twofold; left and right, up and down differ too; the outer neighbour disturbs
more than the inner; unlike neighbours disturb less, and grouping can undo it all (Strasburger 2020). The end of a word is
freer than its middle. The limit is a hard edge here and a gradual one in people. Between the two directions the
page draws an ellipse, which is the shape Toet & Levi (1992) report, "about 2-3 times" longer than wide.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.peripheral_vision import size_limit_deg, threshold_arcmin

#: Bouma's factor, and the need for space across the line to the gaze as a share of the need along it.
BOUMA = 0.5
ACROSS = 0.55
#: The factor of 50 people to the right of the gaze, corrected to Bouma's experiment (Kurzawski et al. 2023).
SURVEY = 0.24
#: Where the neighbours stand: in line with the cross, or above and below the letter.
NEIGHBOURS = ("line", "across")
#: The bounds: the letter's angle to the gaze, the spacing, the letters' height, °, and the factor.
ANGLES_DEG = (2.0, 10.0)
SPACINGS_DEG = (0.7, 6.0)
LETTERS_DEG = (0.5, 1.5)
FACTORS = (0.2, 0.7)
#: The factors a row of letters is counted for: the visitor's own may lie outside the slider's.
SPAN_FACTORS = (0.1, 1.0)
#: The least the spacing exceeds the letters' height, °, and the most it is of the angle to the gaze: the
#: letters do not touch, and the inner neighbour does not reach the cross.
ROOM_DEG = 0.2
INWARD = 0.8
#: The visitor's own test: a letter's height over its distance from the cross, and the spacing's steps in tenths of a
#: power of ten over Bouma's half: narrowest, widest.
TEST_LETTER = 0.14
TEST_STEPS = (-5, 2)
#: What rounding may cost where two lengths of a tenth of a degree are compared.
_SLACK = 1e-9


@dataclass(frozen=True)
class Setup:
    """A letter beside the gaze and its two neighbours."""

    #: The letter's middle to the cross, °.
    angle_deg: float = 8.0
    #: The letter's middle to a neighbour's, °.
    spacing_deg: float = 2.5
    #: The letters' height, °.
    letter_deg: float = 1.0
    neighbours: str = "line"
    #: Bouma's factor: the space needed over the angle to the gaze.
    factor: float = BOUMA

    def __post_init__(self) -> None:
        if self.neighbours not in NEIGHBOURS:
            raise ValueError("the neighbours stand in line or across")
        if not ANGLES_DEG[0] <= self.angle_deg <= ANGLES_DEG[1]:
            raise ValueError("the letter stands 2 to 10 degrees from the gaze")
        if not SPACINGS_DEG[0] <= self.spacing_deg <= SPACINGS_DEG[1]:
            raise ValueError("the neighbours stand 0.7 to 6 degrees off")
        if not LETTERS_DEG[0] <= self.letter_deg <= LETTERS_DEG[1]:
            raise ValueError("the letters are 0.5 to 1.5 degrees high")
        if not FACTORS[0] <= self.factor <= FACTORS[1]:
            raise ValueError("the factor is 0.2 to 0.7")
        if self.spacing_deg < self.letter_deg + ROOM_DEG - _SLACK:
            raise ValueError("the letters would touch")
        if self.spacing_deg > INWARD * self.angle_deg + _SLACK:
            raise ValueError("the inner neighbour would reach the cross")


def share(neighbours: str) -> float:
    """The need for space in that direction as a share of the need in line with the gaze."""
    return ACROSS if neighbours == "across" else 1.0


def span(factor: float) -> int:
    """How many letters of an endless, evenly spaced row are free with the eyes on one of them: ``1 + 2⌊1/b⌋``."""
    if not SPAN_FACTORS[0] <= factor <= SPAN_FACTORS[1]:
        raise ValueError("a row is counted for a factor of 0.1 to 1")
    return 1 + 2 * math.floor(1 / factor + _SLACK)


@dataclass(frozen=True)
class Figures:
    #: The least height that can be read there alone, °: at most 0.5°, at 10°, so every letter of the page has it.
    least_deg: float
    #: The space needed in line with the cross and across, °, and the one that counts here.
    line_deg: float
    across_deg: float
    needed_deg: float
    #: The spacing over the angle to the gaze, and whether it is enough.
    ratio: float
    free: bool
    #: The angle to the gaze up to which these neighbours leave the letter free, at most the 10° to which the
    #: rule is followed here, and up to which its size will do,
    #: at most the 30° to which the line of the least height is known to be straight, °.
    free_to_deg: float
    size_to_deg: float
    #: How many letters of an endless row are free.
    span: int


def figures(s: Setup) -> Figures:
    along = s.factor * s.angle_deg
    needed = share(s.neighbours) * along
    return Figures(
        least_deg=threshold_arcmin(s.angle_deg) / 60,
        line_deg=along,
        across_deg=ACROSS * along,
        needed_deg=needed,
        ratio=s.spacing_deg / s.angle_deg,
        free=s.spacing_deg >= needed - _SLACK,
        free_to_deg=min(ANGLES_DEG[1], s.spacing_deg / (share(s.neighbours) * s.factor)),
        size_to_deg=size_limit_deg(60 * s.letter_deg) or 0.0,
        span=span(s.factor),
    )


def trial_ratio(step: float) -> float:
    """The visitor's test: the spacing over the distance from the cross at ``step``, ``0.5·10^(k/10)``. A mean of steps
    is a step too, and gives the visitor's own factor."""
    if not TEST_STEPS[0] <= step <= TEST_STEPS[1]:
        raise ValueError("the test's steps go from -5 to 2")
    return BOUMA * 10 ** (step / 10)
