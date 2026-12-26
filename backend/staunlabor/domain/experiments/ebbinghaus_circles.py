"""Among giants (the page ``ebbinghaus``): a disc with circles round it is matched by a bare one, and what the match comes to hangs on
how large the circles are and on how far they stand.

**The model** (:func:`figures`) is a fit to a measurement, no account of the eye. P. W. B. Urale and D. S. Schwarzkopf (Perception 52
(2023) 459, open access; data and supplement at osf.io/guhsf) showed twelve people a disc 0.56 degrees wide with eight circles round it,
0.2 or 0.84 degrees wide, and a bare disc, one after the other near the point they looked at, each for a tenth of a second. The bare disc
was changed until both looked equal, at seven distances from the disc's edge to the circles' (:data:`GAPS_DEG`). For each size of circle
they fitted the group's mean by ``g = a·x^b + c``, ``x`` the distance in degrees and ``g`` the logarithm to the base 2 of the
matched disc over the true one (:data:`FITS`, their Supplementary Table 1). The match is ``D·2^g``.

**The people** (:data:`MEASURED`): from the authors' own table of every person's matches (``rstruct.mat`` there), the mean, the lowest and the
highest at each distance and how many saw the disc larger; the unit test holds the whole table and works them out.

**Distances in widths of the disc** (:data:`GAP_WIDTHS`). The page draws a disc on a screen it does not know, so it counts distances in
widths of the disc and assumes that only these count. Knol and others (Frontiers in Psychology 6 (2015) 1679) found that the disc's own size
matters too, which this leaves out.

**The visitor's own settings** are averaged by :func:`staunlabor.domain.experiments.size_illusions.summary`, as on ``misjudge``.

**What it leaves out**, and the page says: any size of circle between the two and beyond, other numbers of circles (with eight, the
gaps between them grow with the distance), the disc's size, why the eye does it, and what the hand does, on which the studies
disagree (:data:`HAND_PEOPLE`).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

Ring = Literal["small", "large"]

#: The disc and the two sizes of circle, degrees across, and how many circles stand round it.
DISC_DEG = 0.56
RING_DEG: dict[str, float] = {"small": 0.2, "large": 0.84}
CIRCLES = 8
#: a, b, c of ``g = a·x^b + c``: Supplementary Table 1, "observed".
FITS: dict[str, tuple[float, float, float]] = {"small": (-2.22, 0.03168, 2.227), "large": (0.06759, -0.3819, -0.3056)}
#: The seven distances measured, from edge to edge, degrees.
GAPS_DEG = (0.14, 0.42, 0.7, 1.13, 1.55, 2.25, 4.5)
#: At each of them: how many people, how many of them saw the disc larger, the mean, the lowest and the highest ``g``.
MEASURED: dict[str, tuple[tuple[int, int, float, float, float], ...]] = {
    "small": (
        (12, 11, 0.1374, -0.1954, 0.3877),
        (12, 7, 0.0769, -0.1137, 0.4138),
        (12, 8, 0.0404, -0.1386, 0.3156),
        (12, 6, -0.0195, -0.1487, 0.1379),
        (12, 5, -0.0229, -0.1627, 0.1369),
        (12, 3, -0.0486, -0.1723, 0.0679),
        (12, 2, -0.0987, -0.2966, 0.0213),
    ),
    "large": (
        (12, 1, -0.1732, -0.377, 0.0021),
        (10, 0, -0.1774, -0.3225, -0.0691),
        (12, 1, -0.2173, -0.4347, 0.0059),
        (12, 0, -0.2552, -0.4989, -0.0937),
        (12, 0, -0.2768, -0.4574, -0.0831),
        (12, 0, -0.28, -0.49, -0.069),
        (12, 0, -0.235, -0.3912, -0.045),
    ),
}
#: The distances the page shows, in widths of the disc; the measurement went on to 8.
GAP_WIDTHS = (0.25, 4.0)
#: Knol and others 2015: how many figures, in how many the disc looked larger, in how many no effect was found, and the
#: largest effect, per cent of the disc.
KNOL_FIGURES = (27, 2, 9)
KNOL_MOST_PCT = 10
#: Does the hand fall for it? People in Aglioti and others 1995 (hardly) and in Kopiske and others 2016 (yes; four laboratories).
HAND_PEOPLE = (14, 144)
#: The visitor's settings: the given disc and where the other one starts, in the drawing's units, too large and too small in turn.
ROUNDS = (
    (100, 132),
    (92, 68),
    (108, 141),
    (96, 72),
    (104, 128),
    (90, 66),
    (106, 137),
    (94, 71),
    (110, 144),
    (98, 74),
)
#: The chart's points along the distance.
CHART_STEPS = 75


@dataclass(frozen=True)
class Setup:
    #: Which circles stand round the disc.
    ring: Ring = "small"
    #: From the disc's edge to the circles', in widths of the disc.
    gap: float = 0.25

    def __post_init__(self) -> None:
        if self.ring not in FITS:
            raise ValueError("the circles are small or large")
        if not GAP_WIDTHS[0] <= self.gap <= GAP_WIDTHS[1]:
            raise ValueError("the circles stand 0.25 to 4 widths of the disc away")


def exponent(ring: str, gap: float) -> float:
    """``g``: the logarithm to the base 2 of the matched disc over the true one."""
    a, b, c = FITS[ring]
    return a * (gap * DISC_DEG) ** b + c


def error(ring: str, gap: float) -> float:
    """``2^g − 1``: by how much the disc looks larger than it is, a share of it."""
    return 2 ** exponent(ring, gap) - 1


def turning_gap() -> float:
    """``(−c/a)^(1/b)``: how far small circles stand when the disc looks as large as it is, in widths of the disc."""
    a, b, c = FITS["small"]
    return (-c / a) ** (1 / b) / DISC_DEG


@dataclass(frozen=True)
class EbbinghausFigures:
    #: The distance in degrees, for a disc of 0.56 degrees.
    gap_deg: float
    #: By which share of itself the disc looks larger; below naught smaller.
    error: float
    #: How much larger the same disc looks among small circles than among large ones, both this far away.
    between: float


def figures(s: Setup) -> EbbinghausFigures:
    return EbbinghausFigures(
        gap_deg=s.gap * DISC_DEG,
        error=error(s.ring, s.gap),
        between=2 ** (exponent("small", s.gap) - exponent("large", s.gap)) - 1,
    )


def by_gap(ring: str) -> list[tuple[float, float]]:
    """The fitted curve over the distances shown."""
    low, high = GAP_WIDTHS
    gaps = [low + (high - low) * k / CHART_STEPS for k in range(CHART_STEPS + 1)]
    return [(gap, error(ring, gap)) for gap in gaps]


@dataclass(frozen=True)
class Measured:
    #: The distance in widths of the disc, how many people, and how many of them saw the disc larger.
    gap: float
    people: int
    larger: int
    #: The mean, the lowest and the highest, as shares of the disc.
    mean: float
    lowest: float
    highest: float


def measured(ring: str) -> list[Measured]:
    """What the twelve people saw, at every distance measured."""
    return [
        Measured(gap / DISC_DEG, people, larger, 2**mean - 1, 2**low - 1, 2**high - 1)
        for gap, (people, larger, mean, low, high) in zip(GAPS_DEG, MEASURED[ring], strict=True)
    ]
