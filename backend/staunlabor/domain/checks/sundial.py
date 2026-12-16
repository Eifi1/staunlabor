"""The sundial you stand in, checked: the shadow's crossing with the ellipse against
the hour line's angle, the person's place at the June solstice against the
date scale's formula and the Earth's tilt, the declination at the March
equinox, the equation of time in early November and mid-February against
Wikipedia's second-order formula, and the clock's lead in Winterthur.

What is measured is what the page draws through its port
(``simulate/sundial.ts``): :func:`reading`'s crossing, the person's place, the
declination and the equation of time; the true noon of the ``zone`` case is
found here by halving on the Sun's azimuth, never read from
:func:`clock_for_h`. The expected values are the sources' formulas and
numbers, worked by hand.

Fetched on 2026-12-15: Wikipedia's "Analemmatic sundial", "Position of the
Sun", "Equation of time", "Central European Time" and "Winterthur" (wikitext,
quoted as rendered); Budd & Sangwin on plus.maths.org; the U.S. Naval
Observatory's "Computing Approximate Solar Coordinates", "The Equation of
Time" and its seasons for 2026 (its data service's answer).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import analemmatic_sundial as engine

_HOUR_LINE = Source(
    cite="Wikipedia, “Analemmatic sundial”, §Construction",
    url="https://en.wikipedia.org/wiki/Analemmatic_sundial",
    quote="the ratio of the short to long axes equals the sine sin(Φ) of the local geographical latitude, denoted Φ. "
    "All the hour lines converge to a single centre; the angle θ of a given hour line with the noon hour is given by "
    "the formula tan θ = tan(15° × t)/sin ϕ where t is the time (in hours) before or after noon.",
)
_HOUR_POINTS = Source(
    cite="C. J. Budd, C. J. Sangwin, “Analemmatic sundials: How to build one and why they work”, Plus 11 (2000), "
    "§Laying out the hour points, Eqs. 7 and 8",
    url="https://plus.maths.org/content/os/issue11/features/sundials/index",
    quote="Let Θ be the angle of the hour. The distance of the point from O along WE is given by x = M sin(Θ) … "
    "The distance of the point from O along NS is given by y = m cos(Θ) = M sin(ϕ) cos(Θ)",
)
_DATE_SCALE = Source(
    cite="Wikipedia, “Analemmatic sundial”, §Construction",
    url="https://en.wikipedia.org/wiki/Analemmatic_sundial",
    quote="to show the correct time, the gnomon must be moved daily northwards from the centre by the distance "
    "Y = W cos ϕ tan δ where W is half the width of the ellipse and δ is the Sun's declination at that time of year.",
)
_TILT = Source(
    cite="Wikipedia, “Position of the Sun”, §Declination of the Sun as seen from Earth",
    url="https://en.wikipedia.org/wiki/Position_of_the_Sun",
    quote="Its declination reaches a maximum equal to the angle of Earth's axial tilt (23.44° or 23°26') on the June "
    "solstice, then decreases until reaching its minimum (−23.44° or -23°26') on the December solstice",
)
_EQUATOR = Source(
    cite="Wikipedia, “Position of the Sun”, §Calculations",
    url="https://en.wikipedia.org/wiki/Position_of_the_Sun",
    quote="At the moment of each equinox, the center of the Sun appears to pass through the celestial equator, and "
    "δ☉ is 0°.",
)
_SEASONS = Source(
    cite="U.S. Naval Observatory, Astronomical Applications, “Earth's Seasons and Apsides”, 2026, in UT "
    "(the data service's answer)",
    url="https://aa.usno.navy.mil/api/seasons?year=2026",
    quote='"day": 20, "month": 3, "phenom": "Equinox", "time": "14:46", "year": 2026 … '
    '"day": 21, "month": 6, "phenom": "Solstice", "time": "08:24", "year": 2026',
)
_ACCURACY = Source(
    cite="U.S. Naval Observatory, Astronomical Applications, “Computing Approximate Solar Coordinates”",
    url="https://aa.usno.navy.mil/faq/sun_approx",
    quote="Given below is a simple algorithm for computing the Sun's angular coordinates to an accuracy of about 1 "
    "arcminute within two centuries of 2000. … The Equation of Time, EqT, apparent solar time minus mean solar time, "
    "can be computed from EqT = q/15 – RA where Eqt and RA are in hours and q is in degrees.",
)
_EOT_SERIES = Source(
    cite="Wikipedia, “Equation of time”, §Final calculation, Eqs. 1 and 2",
    url="https://en.wikipedia.org/wiki/Equation_of_time",
    quote="1) Δt_ey = −2e sin M + y sin(2M + 2λ_p) = −7.659 sin M + 9.863 sin(2M + 3.5932) minutes … "
    "2) Δt_e²y² = Δt_ey − (5/4)e² sin 2M + 4ey sin M cos(2M + 2λ_p) − (1/2)y² sin(4M + 4λ_p)",
)
_EOT_TERMS = Source(
    cite="Wikipedia, “Equation of time”, §Right ascension calculation and §Final calculation, Eq. 4",
    url="https://en.wikipedia.org/wiki/Equation_of_time",
    quote="where y = tan²(ε/2). … 4) M = 6.240 040 77 + 0.017 201 97D … For the values given here, in radians, M_D "
    "is that measured for the actual Sun at the epoch, 1 January 2000 at 12 noon UT1, and D is the number of days "
    "past that epoch.",
)
_EOT_SECULAR = Source(
    cite="Wikipedia, “Equation of time”, §Secular change",
    url="https://en.wikipedia.org/wiki/Equation_of_time",
    quote="e = 1.6709 × 10⁻² − 4.193 × 10⁻⁵ (D/36 525) − 1.26 × 10⁻⁷ (D/36525)², "
    "ε = 23.4393 − 0.013 (D/36 525) − 2 × 10⁻⁷ (D/36 525)² + 5 × 10⁻⁷ (D/36 525)³ degrees, "
    "λ_p = 282.938 07 + 1.7195 (D/36 525) + 3.025 × 10⁻⁴ (D/36 525)² degrees",
)
_FOUR_MINUTES = Source(
    cite="U.S. Naval Observatory, Astronomical Applications, “The Equation of Time”, §Is Civil Time the Same as "
    "Mean Solar Time?",
    url="https://aa.usno.navy.mil/faq/eqtime",
    quote="For other places in the same time zone, mean solar time is 4 minutes earlier (later) than civil time for "
    "each degree of longitude east (west) of the defining meridian.",
)
_MERIDIAN = Source(
    cite="Wikipedia, “Central European Time”",
    url="https://en.wikipedia.org/wiki/Central_European_Time",
    quote="The 15th meridian east is the central axis per UTC+01:00 in the world system of time zones.",
)
_WINTERTHUR = Source(
    cite="Wikipedia, “Winterthur”, the infobox",
    url="https://en.wikipedia.org/wiki/Winterthur",
    quote="Coordinates: 47°29′56″N 8°43′43″E",
)

_DIAL = engine.Dial()
_YEAR = 2026

#: The hour case: 3 p.m. by the Sun on 1 May, with the Sun 15° north of the
#: equator, so the person stands well off the middle.
_MAY_1 = 121
_THREE_PM_H = 15.0
#: The seasons' instants in 2026, UT hours of the day (the USNO's).
_EQUINOX_DAY, _EQUINOX_UT_H = 79, 14 + 46 / 60
_SOLSTICE_DAY, _SOLSTICE_UT_H = 172, 8 + 24 / 60
_TILT_DEG = 23.44
#: The equation of time's cases: noon by the clock (CET) on 3 November and on
#: 11 February 2026, near its largest each way.
_NOVEMBER_3, _FEBRUARY_11 = 307, 42
#: The zone's case: 1 December 2026, winter time.
_DECEMBER_1 = 335
#: One arcminute of the Sun's place, the USNO's stated accuracy, in degrees and
#: as the equation of time's minutes (four minutes a degree).
_ARCMIN_DEG = 1 / 60
_ARCMIN_MIN = 4 / 60


def _moment(day: int, clock_h: float) -> engine.Moment:
    return engine.Moment(year=_YEAR, day=day, clock_h=clock_h)


def _clock_of_ut(day: int, ut_h: float) -> float:
    """The Swiss clock at the UT hour: CET, in summer time CEST."""
    return ut_h + engine.zone_h(_YEAR, day)


def _setting(day: int, clock_h: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the year, the day and the clock."""
    return {"year": _YEAR, "day": day, "clock_h": clock_h}


# ── the hour line ────────────────────────────────────────────────────────────

_HOUR_CLOCK_H = engine.clock_for_h(_DIAL, _YEAR, _MAY_1, _THREE_PM_H)


def _hour_line_deg() -> float:
    """``θ`` from the source's ``tan θ = tan(15° × t)/sin φ``, ``t`` three hours
    after noon."""
    t = _THREE_PM_H - 12
    return math.degrees(math.atan(math.tan(math.radians(15 * t)) / math.sin(math.radians(_DIAL.latitude_deg))))


def _crossing_deg() -> float:
    """The angle from the noon line, through the east, of where the page's
    shadow line crosses the ellipse."""
    x, y = engine.reading(_DIAL, _moment(_MAY_1, _HOUR_CLOCK_H)).crossing or (math.nan, math.nan)
    return math.degrees(math.atan2(x, y))


# ── the date scale and the declination ───────────────────────────────────────


def _solstice_place_hand() -> float:
    """``Y = W·cos φ·tan δ`` with the Earth's tilt for ``δ``."""
    phi = math.radians(_DIAL.latitude_deg)
    return _DIAL.half_width_m * math.cos(phi) * math.tan(math.radians(_TILT_DEG))


def _solstice_place() -> float:
    return engine.reading(_DIAL, _moment(_SOLSTICE_DAY, _clock_of_ut(_SOLSTICE_DAY, _SOLSTICE_UT_H))).foot_m


def _equinox_declination() -> float:
    return engine.reading(_DIAL, _moment(_EQUINOX_DAY, _clock_of_ut(_EQUINOX_DAY, _EQUINOX_UT_H))).declination_deg


# ── the equation of time ─────────────────────────────────────────────────────


def _second_order_min(d: float) -> float:
    """Wikipedia's ``Δt_e²y²`` with the secular ``e``, ``ε`` and ``λ_p``, in
    minutes: an angle in radians is ``1440/(2π)`` minutes of time."""
    c = d / 36525
    e = 1.6709e-2 - 4.193e-5 * c - 1.26e-7 * c * c
    eps = math.radians(23.4393 - 0.013 * c - 2e-7 * c * c + 5e-7 * c**3)
    lp = math.radians(282.93807 + 1.7195 * c + 3.025e-4 * c * c)
    m = 6.24004077 + 0.01720197 * d
    y = math.tan(eps / 2) ** 2
    first = -2 * e * math.sin(m) + y * math.sin(2 * m + 2 * lp)
    second = (
        first
        - 1.25 * e * e * math.sin(2 * m)
        + 4 * e * y * math.sin(m) * math.cos(2 * m + 2 * lp)
        - 0.5 * y * y * math.sin(4 * m + 4 * lp)
    )
    return second * 1440 / (2 * math.pi)


def _eot_case(day: int) -> tuple[engine.Reading, float]:
    """The page's reading at noon by the clock, and the hand's value at the
    same ``D``."""
    r = engine.reading(_DIAL, _moment(day, 12.0))
    return r, _second_order_min(r.d)


# ── the clock's lead ─────────────────────────────────────────────────────────


def _lead_hand_min() -> float:
    """``(15° − λ)·4 min/°``, Winterthur west of the zone's meridian."""
    return (engine.ZONE_MERIDIAN_DEG - _DIAL.longitude_deg) * 4


def _lead_measured_min() -> float:
    """The clock when the page's Sun stands due south (its azimuth halved to
    180° between 11:00 and 14:00 CET), with the page's equation of time at
    that moment added back, less noon: what is left is the longitude's."""

    def east(clock_h: float) -> bool:
        return engine.reading(_DIAL, _moment(_DECEMBER_1, clock_h)).azimuth_deg < 180

    clock = bisect(east, 11.0, 14.0, 60)
    r = engine.reading(_DIAL, _moment(_DECEMBER_1, clock))
    return (clock + r.equation_of_time_min / 60 - 12) * 60


CASES: tuple[Case, ...] = (
    Case(
        key="hour",
        unit="°",
        expected=_hour_line_deg,
        measured=_crossing_deg,
        # The crossing is a quadratic's root: only rounding between them.
        tolerance=1e-9,
        sources=(_HOUR_LINE, _HOUR_POINTS),
        setting=_setting(_MAY_1, _HOUR_CLOCK_H),
    ),
    Case(
        key="solstice",
        unit="m",
        expected=_solstice_place_hand,
        measured=_solstice_place,
        # 23.44° is the tilt to a hundredth (±0.005°, 2.4 · 10⁻⁴ of tan δ), the
        # USNO's Sun good to 1′ (8.0 · 10⁻⁴): together 1.0 · 10⁻³.
        tolerance=1.0e-3,
        sources=(_DATE_SCALE, _TILT, _SEASONS),
        setting=_setting(_SOLSTICE_DAY, _clock_of_ut(_SOLSTICE_DAY, _SOLSTICE_UT_H)),
    ),
    Case(
        key="equinox",
        unit="°",
        expected=lambda: 0.0,
        measured=_equinox_declination,
        # The USNO's stated accuracy, 1′; the instant to the minute moves the
        # Sun by 0.0001°.
        tolerance=_ARCMIN_DEG,
        sources=(_EQUATOR, _SEASONS, _ACCURACY),
        setting=_setting(_EQUINOX_DAY, _clock_of_ut(_EQUINOX_DAY, _EQUINOX_UT_H)),
    ),
    Case(
        key="fast",
        unit="min",
        expected=lambda: _eot_case(_NOVEMBER_3)[1],
        measured=lambda: _eot_case(_NOVEMBER_3)[0].equation_of_time_min,
        # The USNO's 1′ of right ascension is 4 s of the equation of time.
        tolerance=_ARCMIN_MIN / abs(_eot_case(_NOVEMBER_3)[1]),
        sources=(_EOT_SERIES, _EOT_TERMS, _EOT_SECULAR, _ACCURACY),
        setting=_setting(_NOVEMBER_3, 12.0),
    ),
    Case(
        key="slow",
        unit="min",
        expected=lambda: _eot_case(_FEBRUARY_11)[1],
        measured=lambda: _eot_case(_FEBRUARY_11)[0].equation_of_time_min,
        tolerance=_ARCMIN_MIN / abs(_eot_case(_FEBRUARY_11)[1]),
        sources=(_EOT_SERIES, _EOT_TERMS, _EOT_SECULAR, _ACCURACY),
        setting=_setting(_FEBRUARY_11, 12.0),
    ),
    Case(
        key="zone",
        unit="min",
        expected=_lead_hand_min,
        measured=_lead_measured_min,
        # Sixty halvings of three hours: 3 · 10⁻¹⁸ h; the rest is rounding.
        tolerance=1e-9,
        sources=(_FOUR_MINUTES, _MERIDIAN, _WINTERTHUR),
        derived=True,
        setting=_setting(_DECEMBER_1, engine.clock_for_h(_DIAL, _YEAR, _DECEMBER_1, 12.0)),
    ),
)
