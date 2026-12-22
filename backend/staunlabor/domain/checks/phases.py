"""The phases of the moon, checked: the synodic month from the sidereal month
and year, against English Wikipedia's table of the lunar months; the lit share
of a crescent three days old, against "Lunar phase"'s ``(1 − cos θ)/2``; how much
later the moon rises each day, against "Moonrise and moonset"'s 50 minutes; the
time from one eclipse season to the next, half the eclipse year, against
Meeus's months through "Eclipse cycle"; how far from a node new moon may fall
for an eclipse of the sun, against German Wikipedia's 16.6°; and the most
eclipses in a year, against "Lunar phase"'s seven.

The task's references were written from memory. "Lunar phase", "Lunar month",
"Eclipse season" and "Orbit of the Moon" (5.145°) hold; "Lunar phase"'s formula
stands in a section marked unreferenced, so the crescent's words name it as
the source does and add the table's lit shares. The daily delay of moonrise is
"Moonrise and moonset"'s, whose reason ("the Moon moves 13 degrees every day")
is the moon's step against the stars; against the sun it is 12.19°, and that
gives the page's 50.5 minutes. The eclipse limits are German Wikipedia's
("Finsternis-Limit", "Mondfinsternis"); NASA's eclipse pages (Espenak) give
"about 17°" and the 173.3 days.

There is no time loop: the page draws the browser port
(``simulate/phases.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`, the numbers the page shows. The
expected values are the sources' figures, or their formulas worked by hand with
their own numbers, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import moon_phases as engine

_URL_PHASE = "https://en.wikipedia.org/wiki/Lunar_phase"
_URL_MONTH = "https://en.wikipedia.org/wiki/Lunar_month"
_URL_NASA_ORBIT = "https://eclipse.gsfc.nasa.gov/SEhelp/moonorbit.html"
_URL_NASA_SOLAR = "https://eclipse.gsfc.nasa.gov/SEsaros/SEperiodicity.html"

_PHASE = Source(
    cite="Wikipedia, “Lunar phase”, §Calculating phase size",
    url=_URL_PHASE,
    quote="The phase is equal to the area of the visible lunar sphere that is illuminated by the Sun. This area or "
    "degree of illumination is given by (1−cos θ)/2 = sin²(θ/2), where θ is the elongation (i.e., the angle "
    "between Moon, the observer on Earth, and the Sun).",
)
_PHASE_TABLE = Source(
    cite="Wikipedia, “Lunar phase”, §Principal and intermediate phases of the Moon, the table",
    url=_URL_PHASE,
    quote="Waxing crescent | Right side: (1%–49%) lit disc … First quarter | Right side: 50% lit disc",
)
_MONTH_TABLE = Source(
    cite="Wikipedia, “Lunar month”, §Cycle lengths, the table (J2000.0, after Chapront, Chapront-Touzé & Francou 2002)",
    url=_URL_MONTH,
    quote="draconitic | 27.212220815 + 4.14×10⁻⁷ × T … sidereal | 27.321661554 + 2.17×10⁻⁷ × T … synodic | "
    "29.530588861 + 2.52×10⁻⁷ × T",
)
_SYNODIC = Source(
    cite="Wikipedia, “Orbital period”, §Synodic period (after Karttunen et al., Fundamental Astronomy, p. 145)",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="If the orbital periods of the two bodies around the third are called T₁ and T₂, so that T₁ < T₂, their "
    "synodic period is given by: 1/T_syn = 1/T₁ − 1/T₂",
)
_YEAR = Source(
    cite="Wikipedia, “Year”, §Sidereal year",
    url="https://en.wikipedia.org/wiki/Year",
    quote="The sidereal year is the time taken for the Earth to complete one revolution of its orbit, as measured "
    "against a fixed frame of reference (such as the fixed stars, …). Its average duration is 365.256363004 days "
    "(365 d 6 h 9 min 9.76 s)",
)
_NASA_SYNODIC = Source(
    cite="F. Espenak, “Eclipses and the Moon's Orbit”, NASA GSFC, §4.2 Synodic Month",
    url=_URL_NASA_ORBIT,
    quote="The mean length of the synodic month is 29.53059 days (29d 12h 44m 03s). This is nearly 2.21 days longer "
    "than the sidereal month.",
)
_MOONRISE = Source(
    cite="Wikipedia, “Moonrise and moonset”, §Time",
    url="https://en.wikipedia.org/wiki/Moonrise_and_moonset",
    quote="On average, the Moon rises 50 minutes later each day/night than the day/night before, due to the fact "
    "that the Moon moves 13 degrees every day.",
)
_ECLIPSE_CYCLE = Source(
    cite="Wikipedia, “Eclipse cycle”, §Numerical values (after Meeus 1991)",
    url="https://en.wikipedia.org/wiki/Eclipse_cycle",
    quote="SM = 29.530588853 days (Synodic month) DM = 27.212220817 days (Draconic month) … EY = 346.620076 days "
    "(Eclipse year) … the eclipse year can be described as the beat period of the synodic and draconic months … "
    "EY = SM × DM / (SM − DM)",
)
_NASA_SOLAR = Source(
    cite="F. Espenak, “Periodicity of Solar Eclipses”, NASA GSFC, §1.1 Eclipse Seasons",
    url=_URL_NASA_SOLAR,
    quote="If New Moon takes place within about 17° of a node[1], then a solar eclipse will be visible from some "
    "location on Earth. … The mid-point of each eclipse season is separated by 173.3 days which is the mean time for "
    "the Sun to travel from one node to the next. … [1] The actual value ranges from 15.39° to 18.59° because of the "
    "eccentricity of the Moon's (and Earth's) orbit.",
)
_LIMIT_DE = Source(
    cite="Wikipedia (de), “Finsternis-Limit”, §Finsternis-Limits bei Sonnenfinsternissen",
    url="https://de.wikipedia.org/wiki/Finsternis-Limit",
    quote="Die angegebenen Werte Δλ = ±10,6° beziehungsweise Δλ = ±16,6° sind mit den mittleren Werten der Distanzen "
    "Erde-Sonne bzw. Erde-Mond und für den mittleren Winkel zwischen Ekliptik und Mondbahn ermittelt worden.",
)
_TILT = Source(
    cite="F. Espenak, “Eclipses and the Moon's Orbit”, NASA GSFC, §4.4 Draconic Month",
    url=_URL_NASA_ORBIT,
    quote="The plane of the Moon's orbit is inclined at a mean angle of 5.145° to the plane of Earth's orbit around "
    "the Sun. The intersection of these planes defines two points or nodes on the celestial sphere.",
)
_SEVEN = Source(
    cite="Wikipedia, “Lunar phase”, §Misconceptions, Eclipses",
    url=_URL_PHASE,
    quote="Although an eclipse can only occur when the Moon is either new (solar) or full (lunar), it must also be "
    "positioned very near the intersection of Earth's orbital plane about the Sun and the Moon's orbital plane about "
    "the Earth (that is, at one of its nodes). This happens about twice per year, and so there are between four and "
    "seven eclipses in a calendar year.",
)
_SEASON = Source(
    cite="Wikipedia, “Eclipse season”, §Details",
    url="https://en.wikipedia.org/wiki/Eclipse_season",
    quote="Each season lasts from 31 to 37 days, and seasons recur about every 6 months (173 days). At least two (one "
    "solar and one lunar, in any order), and at most three eclipses (solar, lunar, then solar again, or vice versa), "
    "will occur during every eclipse season.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
#: "Lunar month"'s synodic month; Meeus's synodic and draconic months ("Eclipse cycle").
_TABLE_SYNODIC_D = 29.530588861
_MEEUS_SYNODIC_D = 29.530588853
_MEEUS_DRACONIC_D = 27.212220817
#: The crescent's age, days; the setting of seven eclipses: a full moon, its age and the sun past the node.
_CRESCENT_D = 3.0
_SEVEN_AGE_D = 14.0
_SEVEN_NODE_DEG = 175.0


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's orbit (tilted 5.145°, three
    days after new moon, the sun 140° past the ascending node) at the clock's
    start, and what the case changes."""
    out: dict[str, float | str] = {"tilt_deg": 5.145, "age_d": 3.0, "node_deg": 140.0, "t_d": 0.0}
    out.update(values)
    return out


def _page(**values: float) -> engine.PhasesFigures:
    return engine.figures(engine.Orbit(**values), 0.0)


def _crescent_by_hand() -> float:
    """``(1 − cos θ)/2`` with θ the moon's three days of the table's synodic month."""
    theta = 2 * math.pi * _CRESCENT_D / _TABLE_SYNODIC_D
    return (1 - math.cos(theta)) / 2


def _seven() -> float:
    f = _page(age_d=_SEVEN_AGE_D, node_deg=_SEVEN_NODE_DEG)
    return float(f.solar_count + f.lunar_count + f.penumbral_count)


CASES: tuple[Case, ...] = (
    Case(
        key="synodic",
        unit="d",
        # The table's synodic month, 29.530588861 days: the page's 1/(1/27.321661554 − 1/365.256363004).
        expected=lambda: _TABLE_SYNODIC_D,
        measured=lambda: _page().synodic_d,
        # The table's eleven digits.
        tolerance=1e-9,
        sources=(_MONTH_TABLE, _SYNODIC, _YEAR, _NASA_SYNODIC),
        setting=_setting(),
    ),
    Case(
        key="crescent",
        unit="",
        # (1 − cos(360° · 3/29.530588861))/2 = 0.09845: a crescent a tenth lit.
        expected=_crescent_by_hand,
        measured=lambda: _page(tilt_deg=0.0, age_d=_CRESCENT_D).lit,
        # The same formula with the table's month: only the last bits may differ.
        tolerance=1e-9,
        sources=(_PHASE, _PHASE_TABLE, _MONTH_TABLE),
        setting=_setting(tilt_deg=0.0),
    ),
    Case(
        key="moonrise",
        unit="min",
        # The source's 50 minutes; the page's 24 h/(S − 1) is 50.47.
        expected=lambda: 50.0,
        measured=lambda: _page().later_min,
        # Whole minutes: half a minute is 1 % of 50.
        tolerance=0.01,
        sources=(_MOONRISE, _MONTH_TABLE),
        setting=_setting(),
    ),
    Case(
        key="seasons",
        unit="d",
        # Half of SM·DM/(SM − DM) with Meeus's months: 173.310038 days.
        expected=lambda: _MEEUS_SYNODIC_D * _MEEUS_DRACONIC_D / (_MEEUS_SYNODIC_D - _MEEUS_DRACONIC_D) / 2,
        measured=lambda: _page().season_d,
        # Meeus's months and the table's differ from the ninth digit on (8·10⁻⁹ days), 4·10⁻⁹ of the half year.
        tolerance=1e-8,
        sources=(_ECLIPSE_CYCLE, _NASA_SOLAR, _MONTH_TABLE),
        setting=_setting(),
    ),
    Case(
        key="solar_limit",
        unit="°",
        # German Wikipedia's 16.6° for a partial eclipse of the sun, the mean distances and tilt.
        expected=lambda: 16.6,
        measured=lambda: _page().solar_limit_deg,
        # One decimal: 0.05° is 0.3 % of 16.6°.
        tolerance=0.003,
        sources=(_LIMIT_DE, _NASA_SOLAR, _TILT),
        setting=_setting(),
    ),
    Case(
        key="seven",
        unit="",
        # The source's most eclipses in a year, seven: a total eclipse of the moon at the start.
        expected=lambda: 7.0,
        measured=_seven,
        # A count.
        tolerance=0.0,
        sources=(_SEVEN, _SEASON),
        setting=_setting(age_d=_SEVEN_AGE_D, node_deg=_SEVEN_NODE_DEG),
    ),
)
