"""The gears that know eclipses (the page ``antikythera``): bronze wheels whose numbers of teeth hold the Moon's months.

The Antikythera Mechanism, found in a Roman wreck in 1901 and built, by its lettering, between 150 and 100 BC, is modelled
as Freeth and colleagues reconstructed its trains (*Nature* 444, 587-591, 2006, Fig. 5): one turn of the large wheel is a
year, and every pointer is that turn times a product of ratios of teeth.

**The Moon's rounds** (:data:`MOON_TRAIN`). In 19 years there are 235 months from new moon to new moon and 235 + 19 = 254
rounds past the stars (their Box 1). 254 is 2 · 127, so one wheel has 127 teeth: 64/38 · 48/24 · 127/32 = 254/19. The page
lets the reader give that wheel a tooth more or less. The Moon's phase is the difference of the two pointers.

**The uneven Moon** (:func:`wobble_deg`). Two wheels of 50 teeth lie face to face on axles 1.1 mm apart; a pin on one, 9.6 mm
from its axle, slides in a slot of the other. The plane triangle of the two axles and the pin gives how far the second
runs ahead: ``atan2(ρ·sin θ, 1 − ρ·cos θ)`` with ``ρ = d/r``. Both sit on a wheel of 223 teeth that turns as the Moon's orbit does,
0.11258 times a year (:data:`APOGEE_TRAIN`; Freeth, *Scientific American*, December 2009), so the wobble's period is the
month from perigee to perigee. Beside it the first three terms of the Moon's equation of the centre (Wikipedia, "Lunar
theory", :func:`moon_wobble_deg`).

**The eclipses** (:func:`glyphs`). The lower back dial counts 223 months, a Saros, in four turns (:data:`SAROS_TRAIN`). Which of its
months carry a sign is Freeth's "Eclipse Year Model" (*PLoS ONE* 9(7), e103275, 2014): a month has 38 units, an eclipse year 446;
full moon stands at unit 17 of a month, new moon at 36, the nodes at 66 and 289; a sign stands where the full moon is
within 20 units of a node, or the new moon within 20 north of it or 7 south. That gives his 38 lunar and 28 solar predictions in 51 months.

**The drift** (:func:`figures`). 19 tropical years of 365.2422 days are 0.087 days shorter than 235 months of 29.530588861 (Wikipedia,
"Metonic cycle" and "Lunar month"): the machine's month is a little short and its Moon runs ahead, a day in 219 years.

**What it leaves out.** The slow change of month and year. The Moon's other inequalities, the evection of up to 1.3° above
all, and the Sun's own uneven pace. The teeth: triangular and cut by hand, they jerk and have play; Freeth and Jones (2012) hold that
such errors would have cancelled out many of the finer motions. The planets, whose wheels are lost. Sun, Moon and perigee
start together, at a new moon in the first month of a Saros: the page's choice, no date. The dial's months began with the first crescent.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Pairs of meshing wheels, (driver's teeth, driven's teeth), after Freeth and colleagues' Fig. 5. The Moon's train without
#: its last pair, whose driver, 127 teeth, the reader sets.
MOON_TRAIN = ((64, 38), (48, 24))
LAST_WHEEL = 32
#: The wheel of 223 teeth under the pin and slot, a turn as the Moon's perigee goes round.
APOGEE_TRAIN = ((64, 38), (53, 96), (27, 223))
#: From that wheel on to the pointer of the Saros dial.
SAROS_TRAIN = ((188, 53), (30, 54))
#: The pin's distance from its own wheel's axle, mm.
PIN_MM = 9.6

#: The tropical year and the month from new moon to new moon, days.
YEAR_D = 365.2422
SYNODIC_D = 29.530588861
#: The equation of the centre, arc seconds, for once, twice and three times the angle from the perigee.
CENTRE_ARCSEC = (22639.0, 769.0, 36.0)

SAROS_MONTHS = 223
SAROS_TURNS = 4
#: Freeth's units: in a month, in an eclipse year; full and new moon in a month; the descending and the ascending node.
MONTH_UNITS = 38
ECLIPSE_YEAR_UNITS = 446
FULL_AT = 17
NEW_AT = 36
NODES = (66, 289)
#: How near its node a moon must stand, in units; south of it a new moon's shadow misses the north.
NEAR = 20
NEAR_SOUTH = 7
#: A month begins this share of a month early, so that rounding does not show the end of the one before.
EARLY = 1e-6


@dataclass(frozen=True)
class Setup:
    #: How far the machine has been cranked: whole years, and days of the year that runs.
    years: int = 0
    day: float = 10.0
    #: The teeth of the last driver in the Moon's train, 127 in the original.
    teeth: int = 127
    #: The distance of the two axles under the pin and slot, mm.
    offset_mm: float = 1.1


@dataclass(frozen=True)
class Glyph:
    #: The month of the Saros, from 1.
    month: int
    lunar: bool
    solar: bool


@dataclass(frozen=True)
class MoonFigures:
    #: The Moon pointer's rounds and the perigee's, a year.
    turns: float
    apogee_turns: float
    #: The machine's months, days: past the stars, from perigee to perigee, from new moon to new moon.
    sidereal_d: float
    anomalistic_d: float
    synodic_d: float
    #: Since the start: the Moon's rounds on average, the new moons, the turns of the Saros pointer.
    rounds: float
    months: float
    saros_turns: float
    #: The month under the Saros pointer, 1 to 223, and how many Saros are over.
    saros_month: int
    saros_over: int
    #: The two pointers, degrees from the start; how far the Moon stands from the Sun, 0 to 360.
    sun_deg: float
    moon_deg: float
    phase_deg: float
    #: The share of the Moon's disc that is lit.
    lit: float
    #: The angle from the perigee, how far the slot now carries the Moon ahead, and the most it ever does.
    anomaly_deg: float
    wobble_deg: float
    most_deg: float
    #: How far the real Moon is ahead of its mean pace at the same angle from the perigee.
    sky_deg: float
    #: How far the machine's Moon is ahead of the mean real one, degrees and days.
    drift_deg: float
    drift_d: float
    #: After how many years it is off by a day.
    day_off_y: float


def _check(setup: Setup) -> None:
    if isinstance(setup.years, bool) or not isinstance(setup.years, int) or not 0 <= setup.years <= 500:
        raise ValueError("the machine is cranked on by 0 to 500 whole years")
    if not (math.isfinite(setup.day) and 0 <= setup.day <= 366):
        raise ValueError("a year has 0 to 366 days")
    if isinstance(setup.teeth, bool) or not isinstance(setup.teeth, int) or not 120 <= setup.teeth <= 134:
        raise ValueError("the wheel has 120 to 134 whole teeth")
    if not (math.isfinite(setup.offset_mm) and 0 <= setup.offset_mm <= 2):
        raise ValueError("the axles lie 0 to 2 mm apart")


def _ratio(train: tuple[tuple[int, int], ...]) -> float:
    out = 1.0
    for driver, driven in train:
        out *= driver / driven
    return out


def wobble_deg(anomaly_deg: float, offset_mm: float) -> float:
    """How far the slotted wheel is ahead of the pin's, ``anomaly_deg`` after the pin passed nearest its axle."""
    rho = offset_mm / PIN_MM
    angle = math.radians(anomaly_deg)
    return math.degrees(math.atan2(rho * math.sin(angle), 1 - rho * math.cos(angle)))


def moon_wobble_deg(anomaly_deg: float) -> float:
    """The real Moon's equation of the centre, its first three terms."""
    angle = math.radians(anomaly_deg)
    return sum(term * math.sin((k + 1) * angle) for k, term in enumerate(CENTRE_ARCSEC)) / 3600


def _from_node(unit: int) -> tuple[int, bool]:
    """How many units a moon stands from the nearer node, and whether north of it: before the descending one, after the other."""
    half = ECLIPSE_YEAR_UNITS // 2
    away = [(unit - node + half) % ECLIPSE_YEAR_UNITS - half for node in NODES]
    if abs(away[0]) <= abs(away[1]):
        return abs(away[0]), away[0] <= 0
    return abs(away[1]), away[1] >= 0


def glyphs() -> list[Glyph]:
    """The months of the Saros dial that carry a sign, by Freeth's Eclipse Year Model."""
    out = []
    lunar_before = False
    for month in range(1, SAROS_MONTHS + 1):
        start = MONTH_UNITS * (month - 1)
        full, _ = _from_node((start + FULL_AT) % ECLIPSE_YEAR_UNITS)
        new, north = _from_node((start + NEW_AT) % ECLIPSE_YEAR_UNITS)
        # Two full moons running near one node: only the first is signed.
        lunar = full <= NEAR and not lunar_before
        solar = new <= (NEAR if north else NEAR_SOUTH)
        lunar_before = lunar
        if lunar or solar:
            out.append(Glyph(month, lunar, solar))
    return out


def figures(setup: Setup) -> MoonFigures:
    """Every number the page shows for the machine cranked to ``setup``."""
    _check(setup)
    t = setup.years + setup.day / YEAR_D
    turns = _ratio(MOON_TRAIN) * setup.teeth / LAST_WHEEL
    apogee = _ratio(APOGEE_TRAIN)
    saros = apogee * _ratio(SAROS_TRAIN) * t
    dial = saros / SAROS_TURNS * SAROS_MONTHS + EARLY
    anomaly = 360 * (((turns - apogee) * t) % 1)
    ahead = wobble_deg(anomaly, setup.offset_mm)
    moon = (360 * ((turns * t) % 1) + ahead) % 360
    sun = 360 * (t % 1)
    phase = (moon - sun) % 360
    a_year = (turns - 1) - YEAR_D / SYNODIC_D
    return MoonFigures(
        turns=turns,
        apogee_turns=apogee,
        sidereal_d=YEAR_D / turns,
        anomalistic_d=YEAR_D / (turns - apogee),
        synodic_d=YEAR_D / (turns - 1),
        rounds=turns * t,
        months=(turns - 1) * t,
        saros_turns=saros,
        saros_month=int(dial % SAROS_MONTHS) + 1,
        saros_over=int(dial // SAROS_MONTHS),
        sun_deg=sun,
        moon_deg=moon,
        phase_deg=phase,
        lit=(1 - math.cos(math.radians(phase))) / 2,
        anomaly_deg=anomaly,
        wobble_deg=ahead,
        most_deg=math.degrees(math.asin(setup.offset_mm / PIN_MM)),
        sky_deg=moon_wobble_deg(anomaly),
        drift_deg=360 * a_year * t,
        drift_d=a_year * t * SYNODIC_D,
        day_off_y=1 / abs(a_year * SYNODIC_D),
    )
