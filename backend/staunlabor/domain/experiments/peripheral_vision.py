"""How far beside the point one looks at a letter can still be read (the page ``fovea``).

The eyes rest on one point of a page. Straight ahead a letter of 5 arc minutes can be read
(20/20; Wikipedia, "Visual acuity"); each degree further to the side it has to be some 2.5 arc
minutes higher (Anstis 1974, two observers, 4° to 30°). Together

    ``S(E) = S₀·(1 + E/E₂)``, ``S₀ = 5′``, ``E₂ = 2°``,

the acuity falling as ``E₂/(E₂ + E)`` (Wikipedia, "Peripheral vision": half at 2°, a third at 4°).
Letters standing close together stop one another sooner: by Bouma's rule of thumb the free space
between them has to be about half the angle to the gaze ("crowding", Strasburger, Rentschler &
Jüttner 2011, eq. 19). A page of equal letters is judged letter by letter by the one limit or by
both; a page whose letters grow outward keeps every letter the same number of times above its
threshold while the eyes rest on the middle.

**What it leaves out.** Anstis's own line, ``0.046·E − 0.031``°, has no foveal value and lies under
this one near the gaze (0.20° for 0.29° at 5°); the page draws both. Past 30° the thresholds rise
faster, so nothing is said there (:data:`LINEAR_DEG`). The field is taken as round, though it reaches further
to the sides than up and down; each letter is as high for the eye as one straight ahead, 12 % too
much 28° out; a letter counts as wide as high; the crowding factor, 0.5, is a median
of values from 0.1 to 2.7. The threshold is a hard edge here and a gradual one in people.
Contrast, light, motion, colour and the blind spot are left out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The letter read straight ahead at 20/20, arc minutes, and the angle at which it has to be twice as high, °.
FOVEA_ARCMIN = 5.0
E2_DEG = 2.0
#: Bouma's rule: the free space needed between letters, as a share of the angle to the gaze.
BOUMA = 0.5
#: Anstis's regression line, °: slope and intercept, and how far out it is straight.
ANSTIS = (0.046, -0.031)
LINEAR_DEG = 30.0
#: The thumb's width at arm's length, °, taken here as the spot one sees sharply (O'Shea 1991).
THUMB_DEG = 2.0
#: Yu et al. 2026, Table 1, level with the gaze (0° and 180° have the same medians): angle to the gaze, °,
#: and the median acuity of 35 adults, logMAR, for an E with neighbours. The worst of their eight
#: directions, one of the two vertical ones, has 1.0 at 10°.
MEASURED = ((2.5, 0.4), (5.0, 0.5), (7.5, 0.7), (10.0, 0.8), (12.5, 1.0), (15.0, 1.1))
#: What the page draws beside its own line, angle and arc minutes: the two ends of Anstis's line from 4° on, and
#: the measured medians as a letter's height, five times the gap of ``10^logMAR`` arc minutes.
ANSTIS_LINE = tuple((angle, 60 * (ANSTIS[0] * angle + ANSTIS[1])) for angle in (4.0, LINEAR_DEG))
MEASURED_ARCMIN = tuple((angle, FOVEA_ARCMIN * 10**log_mar) for angle, log_mar in MEASURED)
#: The page, half its width and half its height, mm, and the bare edge round its letters.
HALF_PAGE_MM = (100.0, 70.0)
EDGE_MM = 5.0
#: The growing page's rings round its middle, mm, eight letters each, and the outermost two at the sides.
RINGS_MM = (8.0, 13.0, 21.0, 34.0, 55.0)
SIDES_MM = 88.0
AROUND = 8
#: What the page and the limit can be, and the bounds of the rest.
PAGES = ("even", "grown")
LIMITS = ("size", "both")
DISTANCES_CM = (35.0, 100.0)
LETTERS_MM = (1.0, 10.0)
SPACINGS_MM = (12.0, 40.0)
TIMES = (1.2, 2.5)
GAZE_MM = (60.0, 40.0)


@dataclass(frozen=True)
class Setup:
    """The page's letters and the eyes before it."""

    #: Equal letters in rows, or letters that grow away from the middle.
    page: str = "even"
    #: Only the letters' size counts, or their neighbours too (on the equal page).
    limit: str = "size"
    distance_cm: float = 40.0
    #: The equal page: a letter's height and the way from letter to letter, mm.
    letter_mm: float = 3.0
    spacing_mm: float = 20.0
    #: The growing page: how many times its threshold each letter is high.
    times: float = 2.0
    #: Where the eyes rest, mm from the middle, rightward and downward.
    gaze_x_mm: float = 0.0
    gaze_y_mm: float = 0.0

    def __post_init__(self) -> None:
        if self.page not in PAGES:
            raise ValueError("the page's letters are even or grown")
        if self.limit not in LIMITS:
            raise ValueError("the limit is the size or both")
        if not DISTANCES_CM[0] <= self.distance_cm <= DISTANCES_CM[1]:
            raise ValueError("the eyes are 35 to 100 cm away")
        if not LETTERS_MM[0] <= self.letter_mm <= LETTERS_MM[1]:
            raise ValueError("a letter is 1 to 10 mm high")
        if not SPACINGS_MM[0] <= self.spacing_mm <= SPACINGS_MM[1]:
            raise ValueError("the letters stand 12 to 40 mm apart")
        if not TIMES[0] <= self.times <= TIMES[1]:
            raise ValueError("a grown letter is 1.2 to 2.5 times its threshold")
        if not (abs(self.gaze_x_mm) <= GAZE_MM[0] and abs(self.gaze_y_mm) <= GAZE_MM[1]):
            raise ValueError("the eyes rest within 60 mm across and 40 mm up or down")


def threshold_arcmin(angle_deg: float) -> float:
    """The lowest letter that can be read ``angle_deg`` from the gaze: ``S₀·(1 + E/E₂)``, arc minutes."""
    return FOVEA_ARCMIN * (1 + angle_deg / E2_DEG)


def acuity(angle_deg: float) -> float:
    """The acuity as a share of the one straight ahead: ``E₂/(E₂ + E)``."""
    return E2_DEG / (E2_DEG + angle_deg)


def angle_deg(size_mm: float, distance_cm: float) -> float:
    """The angle of ``size_mm`` straight before the eyes: ``arctan(s/d)``, °."""
    return math.degrees(math.atan(size_mm / (10 * distance_cm)))


def on_page_mm(angle: float, distance_cm: float) -> float:
    """The way on the page that is ``angle`` degrees wide for the eyes, mm."""
    return 10 * distance_cm * math.tan(math.radians(angle))


def size_limit_deg(letter_arcmin: float) -> float | None:
    """How far from the gaze a letter of that height can be read: ``E₂·(h/S₀ − 1)``, at most to where
    the line is known to be straight, °; ``None`` for one too small even straight ahead."""
    if letter_arcmin < FOVEA_ARCMIN:
        return None
    return min(LINEAR_DEG, E2_DEG * (letter_arcmin / FOVEA_ARCMIN - 1))


def crowd_limit_deg(gap_deg: float) -> float:
    """How far from the gaze letters with that much free space between them can be told apart, °."""
    return gap_deg / BOUMA


@dataclass(frozen=True)
class Letter:
    x_mm: float
    y_mm: float
    height_mm: float


def letters(s: Setup) -> list[Letter]:
    """The page's letters: rows and columns out from the middle, or rings of growing ones."""
    if s.page == "even":
        across = math.floor((HALF_PAGE_MM[0] - EDGE_MM) / s.spacing_mm)
        down = math.floor((HALF_PAGE_MM[1] - EDGE_MM) / s.spacing_mm)
        return [
            Letter(i * s.spacing_mm, j * s.spacing_mm, s.letter_mm)
            for j in range(-down, down + 1)
            for i in range(-across, across + 1)
        ]
    places = [
        (r * math.cos(2 * math.pi * k / AROUND), r * math.sin(2 * math.pi * k / AROUND))
        for r in RINGS_MM
        for k in range(AROUND)
    ]
    places += [(-SIDES_MM, 0.0), (SIDES_MM, 0.0)]
    return [
        Letter(
            x, y, on_page_mm(s.times * threshold_arcmin(angle_deg(math.hypot(x, y), s.distance_cm)) / 60, s.distance_cm)
        )
        for x, y in places
    ]


def judged(s: Setup) -> list[str]:
    """Each letter in :func:`letters`'s order: "read", "small" (too small so far out) or "crowded"
    (large enough, its neighbours too near)."""
    crowd = _crowd_deg(s)
    out = []
    for letter in letters(s):
        angle = angle_deg(math.hypot(letter.x_mm - s.gaze_x_mm, letter.y_mm - s.gaze_y_mm), s.distance_cm)
        size = size_limit_deg(60 * angle_deg(letter.height_mm, s.distance_cm))
        if size is None or angle > size:
            out.append("small")
        elif crowd is not None and angle > crowd:
            out.append("crowded")
        else:
            out.append("read")
    return out


def _crowd_deg(s: Setup) -> float | None:
    if s.page != "even" or s.limit != "both":
        return None
    return crowd_limit_deg(angle_deg(s.spacing_mm - s.letter_mm, s.distance_cm))


@dataclass(frozen=True)
class Figures:
    #: An equal letter's height for the eyes, arc minutes.
    letter_arcmin: float
    #: How far from the gaze it is high enough, ° and mm on the page; ``None`` if nowhere.
    size_deg: float | None
    size_mm: float | None
    #: How far from the gaze its neighbours leave it be; ``None`` where they are not counted.
    crowd_deg: float | None
    crowd_mm: float | None
    #: How many letters can be read with the eyes at rest, of how many.
    read: int
    total: int
    #: The thumb's two degrees on the page, across, mm, and that spot's share of the page, %.
    thumb_mm: float
    thumb_percent: float


def figures(s: Setup) -> Figures:
    height = 60 * angle_deg(s.letter_mm, s.distance_cm)
    size = size_limit_deg(height)
    crowd = _crowd_deg(s)
    verdicts = judged(s)
    thumb = 2 * on_page_mm(THUMB_DEG / 2, s.distance_cm)
    return Figures(
        letter_arcmin=height,
        size_deg=size,
        size_mm=None if size is None else on_page_mm(size, s.distance_cm),
        crowd_deg=crowd,
        crowd_mm=None if crowd is None else on_page_mm(crowd, s.distance_cm),
        read=verdicts.count("read"),
        total=len(verdicts),
        thumb_mm=thumb,
        thumb_percent=100 * math.pi * (thumb / 2) ** 2 / (4 * HALF_PAGE_MM[0] * HALF_PAGE_MM[1]),
    )
