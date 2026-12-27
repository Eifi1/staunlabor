"""The pole goes for a walk (the page ``chandler``): the axis the Earth turns about wanders through the Earth, once round in some
fourteen months, and what that says about how far the Earth yields.

**What is meant.** The pole here is the point where the axis of rotation comes out of the ground. It moves over the ground (polar
motion); the axis in space all but keeps its direction meanwhile. The Earth's slow turning of the axis among the stars is another
matter (the page ``precession``).

**The free wobble** (:func:`figures`). A body that is thicker across than along and turns about an axis a little beside its shortest
one keeps its spin while the axis goes round inside it. For a rigid Earth once in ``A/(C - A)`` sidereal days (Wikipedia, "Polar
motion", equation 1), with ``(C - A)/C`` from the precession (``axial_precession.ELLIPTICITY``) in 303.6 days; Euler had 305. The real Earth yields:
part of its bulge follows the axis, and only the rest pulls. That lengthens the round by ``1/(1 - k/k_f)`` (P.-L. Phan and N. Rambaux,
"Polar motion of Venus", arXiv:2505.08780, section 4.3). The page's ``yielding_pct`` is ``k/k_f``: how much of a liquid Earth's
yielding the Earth manages. **It is worked back from the measured period**, not from the rock: 30 % gives 433.8 days. It stands for rock, sea and
liquid core together; the core by itself would shorten the round, the sea lengthens it.

**The yearly swing.** Air and water shift with the seasons and swing the pole once a year. Added to the free wobble, both circles in the
same sense, anticlockwise seen from above the North Pole, they beat: wide where the two agree, narrow where they oppose each other.

**The measured path** (:func:`measured`). The pole every tenth of a year from 1985.0 to 2005.0 out of the series EOP C01 of the
International Earth Rotation and Reference Systems Service, rounded to a thousandth of an arcsecond, 3 cm. Its middle and
its steady drift are taken off. Middle, drift, the two sizes and the two starting directions are a least-squares fit to
these 201 places at 30 % (the test does it again); the fit's best period lies within half a day of that. So the page's agreement in size
is no proof, the period is: fitted anew at 29 or 31 %, the model misses the path about twice as far.

**What it leaves out.** What keeps the wobble going and lets it fade: left alone it would die away with a time constant of some 68
years, and in fact its size changes from decade to decade; after 2015 it was almost absent for some years. The yearly swing is driven, so on
another Earth its size would be another; here it stays as set. It is very slightly an ellipse. Closed forms, no time loop.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.axial_precession import ELLIPTICITY

#: The Earth's turn against the stars, in days; the Julian year, days; months in it.
SIDEREAL_D = 86_164.0905 / 86_400
YEAR_D = 365.25
MONTHS = 12
#: The Earth's polar radius, m, and what a thousandth of an arcsecond is on the ground there, m.
POLAR_RADIUS_M = 6_356_752.3
MAS_M = POLAR_RADIUS_M * math.pi / 648_000_000
#: The years the measured path covers, and the time between two of its places.
FIRST_YEAR = 1985
LAST_YEAR = 2005
STEP_Y = 0.1
#: The sliders' upper ends: the yielding, %, and the two swings' radii, m.
MOST_YIELDING_PCT = 50
MOST_CHANDLER_M = 8
MOST_YEARLY_M = 4
#: The directions of the two swings at the start of 1985, degrees of eastern longitude.
CHANDLER_DEG = 69.9
YEARLY_DEG = 118.8
#: The path's middle in 1995 and its drift a year, both towards Greenwich and towards 90 degrees east, in mas.
MIDDLE_MAS = (41.8, -322.8)
DRIFT_MAS = (0.44, -2.96)
#: A swelling slower than this, in years, is told as none.
LONGEST_BEAT_Y = 100
#: The pole every tenth of a year from 1985.0, IERS EOP C01: x (towards Greenwich) and y (towards 90 degrees west) in turn, mas.
_PATH = (
    "44 23 -78 65 -184 158 -198 298 -140 419 -45 482 76 493 182 445 228 348 227 252 187 170 99 120 -5 121 -76 174 -104 248 "
    "-72 326 -16 377 40 398 85 390 123 359 146 313 130 266 110 224 73 205 30 198 -7 207 -31 236 -43 273 -63 319 -57 371 -25 "
    "412 44 433 105 428 149 378 174 322 168 252 140 181 66 137 -49 140 -138 209 -161 315 -118 399 -28 467 84 482 170 445 "
    "238 365 259 255 218 147 98 83 -39 87 -132 163 -203 276 -186 412 -103 524 25 574 166 542 276 440 312 310 259 180 157 96 "
    "25 71 -103 110 -194 215 -214 359 -149 487 -28 563 119 561 217 487 261 373 247 263 182 168 82 120 -36 127 -115 203 -157 "
    "291 -141 383 -78 460 14 506 102 494 170 444 206 361 205 266 157 194 63 164 -5 177 -64 211 -91 267 -99 338 -82 404 -41 "
    "448 11 477 99 467 157 422 184 357 181 281 135 211 68 172 -17 179 -108 232 -152 321 -153 417 -109 495 -22 547 93 555 "
    "210 497 282 379 273 238 191 135 67 86 -68 101 -175 192 -223 312 -196 449 -102 552 40 597 182 546 269 438 290 296 227 "
    "171 109 97 -20 95 -123 157 -187 264 -175 397 -98 498 23 536 141 504 216 430 226 330 190 236 104 175 -4 173 -81 219 "
    "-114 302 -108 383 -65 441 18 478 98 466 149 418 156 351 140 296 100 253 55 241 1 248 -23 282 -31 312 -16 345 2 371 16 "
    "383 33 378 42 378 61 373 73 357 83 343 98 322 109 280 82 249 26 241 -36 263 -78 325 -74 397 -33 452 44 487 138 478 216 "
    "409 253 305 221 200 125 133 1 121 -102 181 -178 291 -163 407 -88 513 29 554 143 534 229 458 257 349 236 243 152 165 23 "
    "142 -89 187 -148 278 -156 384 -94 487 2 543 135 537 232 465 265 357 227 251 147 174 32 154 -57 193 -127 269 -135 375 "
    "-91 459 -6 511 90 515 177 471 205 389 203 307 152 239 "
)
PATH_MAS = tuple(int(n) for n in _PATH.split())


@dataclass(frozen=True)
class Setup:
    """How far the Earth yields, in per cent of a liquid one, and the radii of the free and of the yearly swing, m."""

    yielding_pct: float = 30.0
    chandler_m: float = 5.2
    yearly_m: float = 2.3

    def __post_init__(self) -> None:
        if not 0 <= self.yielding_pct <= MOST_YIELDING_PCT:
            raise ValueError("the Earth yields by 0 to 50 per cent")
        if not 0 <= self.chandler_m <= MOST_CHANDLER_M:
            raise ValueError("the free wobble is 0 to 8 m wide")
        if not 0 <= self.yearly_m <= MOST_YEARLY_M:
            raise ValueError("the yearly swing is 0 to 4 m wide")


@dataclass(frozen=True)
class Place:
    """Where the pole is, from the middle of its path, m: towards Greenwich, towards 90 degrees east, and how far."""

    greenwich_m: float
    east_m: float
    distance_m: float


@dataclass(frozen=True)
class ChandlerFigures:
    """What follows from the setup, for every year alike."""

    #: One round of a rigid Earth, and of this one, days; this one's in months.
    rigid_d: float
    period_d: float
    period_months: float
    #: From one widest circle to the next, years; None beyond :data:`LONGEST_BEAT_Y`.
    beat_y: float | None
    widest_m: float
    narrowest_m: float
    #: The widest circle's radius as an angle at the Earth's middle, arcseconds: by so much a latitude can be off its mean.
    widest_arcsec: float
    #: The root mean square distance between the setup's pole and the measured one, 1985 to 2005, m.
    miss_m: float


def _place(greenwich_m: float, east_m: float) -> Place:
    return Place(greenwich_m, east_m, math.hypot(greenwich_m, east_m))


def _period_d(yielding_pct: float) -> float:
    return (1 / ELLIPTICITY - 1) * SIDEREAL_D / (1 - yielding_pct / 100)


def pole(setup: Setup, year: float) -> Place:
    """The setup's pole at a moment of the path's years: two circles added."""
    if not FIRST_YEAR <= year <= LAST_YEAR:
        raise ValueError("the path runs from 1985 to 2005")
    since = year - FIRST_YEAR
    free = math.radians(CHANDLER_DEG) + 2 * math.pi * since * YEAR_D / _period_d(setup.yielding_pct)
    yearly = math.radians(YEARLY_DEG) + 2 * math.pi * since
    return _place(
        setup.chandler_m * math.cos(free) + setup.yearly_m * math.cos(yearly),
        setup.chandler_m * math.sin(free) + setup.yearly_m * math.sin(yearly),
    )


def measured() -> tuple[Place, ...]:
    """The measured pole every tenth of a year, its middle and its drift taken off."""
    half = (LAST_YEAR - FIRST_YEAR) / 2
    return tuple(
        _place(
            (x - MIDDLE_MAS[0] - DRIFT_MAS[0] * (k * STEP_Y - half)) * MAS_M,
            (-y - MIDDLE_MAS[1] - DRIFT_MAS[1] * (k * STEP_Y - half)) * MAS_M,
        )
        for k, (x, y) in enumerate(zip(PATH_MAS[::2], PATH_MAS[1::2], strict=True))
    )


def _miss_m(setup: Setup) -> float:
    places = measured()
    total = 0.0
    for k, seen in enumerate(places):
        here = pole(setup, FIRST_YEAR + k / 10)
        total += (here.greenwich_m - seen.greenwich_m) ** 2 + (here.east_m - seen.east_m) ** 2
    return math.sqrt(total / len(places))


def figures(setup: Setup) -> ChandlerFigures:
    """The periods, the beat and the circle's widest and narrowest, and how far the setup misses the measured path."""
    period = _period_d(setup.yielding_pct)
    apart = abs(1 / period - 1 / YEAR_D) * YEAR_D
    widest = setup.chandler_m + setup.yearly_m
    return ChandlerFigures(
        rigid_d=_period_d(0),
        period_d=period,
        period_months=period / YEAR_D * MONTHS,
        beat_y=1 / apart if apart * LONGEST_BEAT_Y > 1 else None,
        widest_m=widest,
        narrowest_m=abs(setup.chandler_m - setup.yearly_m),
        widest_arcsec=widest / MAS_M / 1000,
        miss_m=_miss_m(setup),
    )
