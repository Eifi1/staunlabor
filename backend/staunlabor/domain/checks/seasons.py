"""Why winter is cold, checked: the noon sun at 50° on the shortest day,
against German Wikipedia's "Sonnenstand" (16.56°); Winterthur's shortest day
of 2026, against the U.S. Naval Observatory's sunrise and sunset; the daily
light at the top of the air in Winterthur that day, against Wikipedia's
"Solar irradiance" by its own definition, the day's mean, summed hour by hour;
the polar night at 69° north, against Wikipedia's "Polar night" (1 December
to 10 January); the light at the aphelion against at the perihelion, against
Wikipedia's "Apsis" (93.55 %); and how much longer the northern summer half
of the year is, against Wikipedia's "Season" (7.56 days).

The task's references were written from memory and held: Wikipedia's
"Season", "Position of the Sun", "Sunrise equation" and "Solar irradiance";
"Insolation" redirects to "Solar irradiance", "Perihelion and aphelion" to
"Apsis", whose 93.55 % and 0.9833/1.01664 au this page takes. Winterthur's
sunrise and sunset are the U.S. Naval Observatory's (its API, 2026), the
noon heights German Wikipedia's "Sonnenstand".

There is no time loop: the page draws the browser port (``simulate/seasons.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, :func:`year_figures` and :func:`calendar`, the
numbers the page shows. The expected values are the sources' numbers or their
formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import seasons as engine

_URL_SUN = "https://en.wikipedia.org/wiki/Position_of_the_Sun"
_URL_IRR = "https://en.wikipedia.org/wiki/Solar_irradiance"

_NOON_DE = Source(
    cite="Wikipedia (de), “Sonnenstand”, §Saisonaler Sonnenstand",
    url="https://de.wikipedia.org/wiki/Sonnenstand",
    quote="Seine Mittags-Höhe bei zum Beispiel ±50° geografischer Breite beträgt zur Sommersonnenwende 63,44° und zur "
    "Wintersonnenwende 16,56°. Rechnung: Winkel zwischen Pol und Zenit des Standorts (90° minus geogr. Breite) ± "
    "Schiefe der Ekliptik; im Beispiel etwa im Jahr 2000: 90° – 50° ± 23,44° gleich 63,44° und 16,56°.",
)
_TILT = Source(
    cite="Wikipedia, “Position of the Sun”, §Declination of the Sun as seen from Earth",
    url=_URL_SUN,
    quote="Its declination reaches a maximum equal to the angle of Earth's axial tilt (23.44° or 23°26')",
)
_USNO = Source(
    cite="U.S. Naval Observatory, Astronomical Applications, “Sun and Moon rise/set/transit data”, Winterthur "
    "(47.4989° N, 8.7286° E), 21 December 2026, UT+1 (API answer)",
    url="https://aa.usno.navy.mil/api/rstt/oneday?date=2026-12-21&coords=47.4989,8.7286&tz=1",
    quote='"sundata": [{"phen": "Begin Civil Twilight", "time": "07:34"}, {"phen": "Rise", "time": "08:10"}, '
    '{"phen": "Upper Transit", "time": "12:23"}, {"phen": "Set", "time": "16:36"}, '
    '{"phen": "End Civil Twilight", "time": "17:12"}]',
)
_RISE = Source(
    cite="Wikipedia, “Sunrise equation”, §Generalized equation",
    url="https://en.wikipedia.org/wiki/Sunrise_equation",
    quote="The times of the rising and the setting of the upper solar limb as given in astronomical almanacs correct "
    "for this by using the more general equation: cos H0 = (sin h0 − sin φ sin δ)/(cos φ cos δ) where h0 is the "
    "geometric altitude angle of the center of the Sun at the time of rising or setting, which is approximately "
    "−0.833° or −50.0 arcminutes",
)
_WINTERTHUR = Source(
    cite="Wikipedia, “Winterthur”, infobox",
    url="https://en.wikipedia.org/wiki/Winterthur",
    quote="coordinates = {{coord|47|29|56|N|8|43|43|E|display=inline,title}}",
)
_MEAN = Source(
    cite="Wikipedia, “Solar irradiance”, §Distribution based on latitude",
    url=_URL_IRR,
    quote="The solar flux density (insolation) onto a plane tangent to the sphere of the Earth, but above the bulk of "
    "the atmosphere (elevation 100 km or greater) is: Q = S_o (R_o²/R_E²) cos(Θ) for cos(Θ) > 0, 0 for cos(Θ) ≤ 0. "
    "The average of Q over a day is the average of Q over one rotation, or the hour angle progressing from h = π to "
    "h = −π",
)
_ZENITH = Source(
    cite="Wikipedia, “Solar irradiance”, §Distribution based on latitude",
    url=_URL_IRR,
    quote="cos(Θ) = sin(φ) sin(δ) + cos(φ) cos(δ) cos(h)",
)
_ALMANAC = Source(
    cite="Wikipedia, “Position of the Sun”, §Ecliptic coordinates (after the Astronomical Almanac)",
    url=_URL_SUN,
    quote="n = JD − 2451545.0 … L = 280.460° + 0.9856474° n … g = 357.528° + 0.9856003° n … λ = L + 1.915° sin g "
    "+ 0.020° sin 2g … R = 1.00014 − 0.01671 cos g − 0.00014 cos 2g … δ = arcsin(sin ε sin λ)",
)
_SOLAR = Source(
    cite="Wikipedia, “Solar constant”",
    url="https://en.wikipedia.org/wiki/Solar_constant",
    quote="the IAU 2015 Resolution B3 prescribes usage of nominal values of several solar and planetary quantities, "
    "including the value of the nominal total solar irradiance, which it defines as exactly 1361 W⋅m−2.",
)
_POLAR = Source(
    cite="Wikipedia, “Polar night”, §Dates with no daylight",
    url="https://en.wikipedia.org/wiki/Polar_night",
    quote="69° North: about December 1 to January 10 (notable locations: Inari, Murmansk, Norilsk, Severomorsk, "
    "Sisimiut, Tromsø, Utsjoki)",
)
_APSIS = Source(
    cite="Wikipedia, “Apsis”, §Earth perihelion and aphelion",
    url="https://en.wikipedia.org/wiki/Apsis",
    quote="Because of the increased distance at aphelion, only 93.55% of the radiation from the Sun falls on a given "
    "area of Earth's surface as does at perihelion, but this does not account for the seasons, which result instead "
    "from the tilt of Earth's axis of 23.4° away from perpendicular to the plane of Earth's orbit.",
)
_APSIS_AU = Source(
    cite="Wikipedia, “Apsis”, §Earth perihelion and aphelion",
    url="https://en.wikipedia.org/wiki/Apsis",
    quote="At perihelion, the Earth's center is about 0.9833 AU … from the Sun's center. … The aphelion distance "
    "between the Earth's and Sun's centers is currently about 1.01664 AU.",
)
_SEASON = Source(
    cite="Wikipedia, “Season”, §Astronomical",
    url="https://en.wikipedia.org/wiki/Season",
    quote="From the March equinox it currently takes 92.75 days until the June solstice, then 93.65 days until the "
    "September equinox, 89.85 days until the December solstice and finally 88.99 days until the March equinox. Thus "
    "the time from the March equinox to the September equinox is 7.56 days longer than from the September equinox "
    "to the March equinox.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_WINTERTHUR_DEG = 47 + 29 / 60 + 56 / 3600
_TILT_DEG = 23.44
#: 21 December 2026 and 21 June 2026, days of the year; 5 July, the aphelion's.
_DEC_21 = 355.0
_JUN_21 = 172.0
_JUL_5 = 186.0
#: USNO's sunrise and sunset on 21 December 2026 in Winterthur, minutes after midnight.
_RISE_MIN = 8 * 60 + 10
_SET_MIN = 16 * 60 + 36


def _sun_by_hand(day: float) -> tuple[float, float]:
    """The almanac's declination (at the earth's 23.44°) and distance on
    ``day`` of 2026 at 12:00 UT: 2026 January 1 12:00 UT is Julian date
    2461042.0, so ``n = 9497 + day − 1``."""
    n = 2461042.0 - 2451545.0 + day - 1
    big_l = 280.460 + 0.9856474 * n
    g = math.radians((357.528 + 0.9856003 * n) % 360)
    lam = math.radians(big_l + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g))
    r = 1.00014 - 0.01671 * math.cos(g) - 0.00014 * math.cos(2 * g)
    return math.asin(math.sin(math.radians(_TILT_DEG)) * math.sin(lam)), r


def _day_mean_w_m2(latitude_deg: float, day: float) -> float:
    """The source's definition, ``Q̄ = (1/2π)·∫ Q dh`` over the hour angle,
    summed in 200,000 slices of the day, ``Q = S·(1/R)²·cos Θ`` where the sun
    is up."""
    dec, r = _sun_by_hand(day)
    phi = math.radians(latitude_deg)
    slices = 200_000
    width = 2 * math.pi / slices
    total = 0.0
    for k in range(slices):
        h = -math.pi + (k + 0.5) * width
        cos_theta = math.sin(phi) * math.sin(dec) + math.cos(phi) * math.cos(dec) * math.cos(h)
        total += 1361.0 / r**2 * max(0.0, cos_theta) * width
    return total / (2 * math.pi)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: Winterthur on 21 December with the
    earth's tilt, and what the case changes."""
    out: dict[str, float | str] = {"latitude_deg": _WINTERTHUR_DEG, "day": _DEC_21, "tilt_deg": _TILT_DEG}
    out.update(values)
    return out


def _aphelion_share() -> float:
    """The page's light at the aphelion against at the perihelion, %: its two
    distances where the calendar puts them."""
    year = engine.calendar()
    near = engine.sun(engine.n_of(year.perihelion)).distance_au
    far = engine.sun(engine.n_of(year.aphelion)).distance_au
    return 100 * engine.light_share(far) / engine.light_share(near)


def _half_years_d() -> float:
    year = engine.calendar()
    return year.summer_half_d - year.winter_half_d


CASES: tuple[Case, ...] = (
    Case(
        key="noon_fifty",
        unit="°",
        # 90° − 50° − 23.44° = 16.56°; the engine's δ at 12:00 UT is 0.0005° short of the tilt.
        expected=lambda: 90 - 50 - _TILT_DEG,
        measured=lambda: engine.figures(engine.Place(latitude_deg=50.0, day=_DEC_21)).noon_altitude_deg,
        # The solstice falls at 20:50 UT, the page's day at 12:00: 0.0005° of 16.56°.
        tolerance=1e-4,
        sources=(_NOON_DE, _TILT),
        setting=_setting(latitude_deg=50.0),
    ),
    Case(
        key="shortest_day",
        unit="min",
        # 08:10 to 16:36: 506 minutes, 8 h 26 min.
        expected=lambda: float(_SET_MIN - _RISE_MIN),
        measured=lambda: 60 * engine.figures(engine.Place(day=_DEC_21)).day_h,
        # USNO gives each time to the minute: a minute of 506.
        tolerance=2e-3,
        sources=(_USNO, _RISE, _WINTERTHUR),
        setting=_setting(),
    ),
    Case(
        key="day_mean",
        unit="W/m²",
        # Summed over the day in 200,000 slices: 102.94 W/m², 2.47 kWh a square metre.
        expected=lambda: _day_mean_w_m2(_WINTERTHUR_DEG, _DEC_21),
        measured=lambda: engine.figures(engine.Place(day=_DEC_21)).insolation_w_m2,
        # A sum of slices against the closed form: the kink at sunrise costs far less than this.
        tolerance=1e-6,
        sources=(_MEAN, _ZENITH, _ALMANAC, _SOLAR),
        setting=_setting(),
    ),
    Case(
        key="polar_night",
        unit="d",
        # 1 to 31 December and 1 to 10 January: 41 days of the year without the sun.
        expected=lambda: 31.0 + 10.0,
        measured=lambda: float(engine.year_figures(69.0, _TILT_DEG).polar_nights),
        # "About": a day either way.
        tolerance=1 / 41,
        sources=(_POLAR, _RISE),
        setting=_setting(latitude_deg=69.0),
    ),
    Case(
        key="aphelion",
        unit="%",
        # Wikipedia's 93.55 %, (0.9833/1.01664)²; the almanac's (0.98329/1.01671)² is 93.53 %.
        expected=lambda: 93.55,
        measured=_aphelion_share,
        # Wikipedia's aphelion is 0.00007 au nearer than the almanac's: 0.014 % of the light, and its rounding.
        tolerance=5e-4,
        sources=(_APSIS, _APSIS_AU, _ALMANAC),
        setting=_setting(day=_JUL_5),
    ),
    Case(
        key="half_years",
        unit="d",
        # 186.40 days from March to September, 178.84 back: 7.56 days.
        expected=lambda: 7.56,
        measured=_half_years_d,
        # The source's two decimals: half a hundredth of a day.
        tolerance=1e-3,
        sources=(_SEASON, _ALMANAC),
        setting=_setting(day=_JUN_21),
    ),
)
