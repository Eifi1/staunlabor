"""Venus as a crescent, checked: her disc at its largest and at its smallest against NASA's fact sheet; half of her lit when she stands farthest from
the sun; the days from her brightest to her nearest and how much of her is lit then, against two published figures; and the crescent an epicycle
below the sun would show at best place, from the triangle earth, sun and Venus with Ptolemy's own radius (derived).

Checked is what the page shows: the engine's :func:`moment`, :func:`widest_day` and :func:`brightest_day`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import venus_phases as engine

_PHASES = "https://en.wikipedia.org/wiki/Phases_of_Venus"
_NASA = "https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html"

_NEAR = Source(
    cite="NASA, “Venus Fact Sheet”, Venus Observational Parameters",
    url=_NASA,
    quote="Mean values at inferior conjunction with Earth … Apparent diameter (seconds of arc) 60.0",
)
_FAR = Source(
    cite="NASA, “Venus Fact Sheet”, Venus Observational Parameters",
    url=_NASA,
    quote="Apparent diameter from Earth … Minimum (seconds of arc) 9.7",
)
_HALF = Source(
    cite="Wikipedia, “Phases of Venus”, §Observation",
    url=_PHASES,
    quote="It shows a quarter phase when it is at its maximum elongation from the Sun.",
)
_DAYS = Source(
    cite="Astronomy, “When in its orbit does Venus appear brightest?” (March 2014)",
    url="https://www.astronomy.com/science/when-in-its-orbit-does-venus-appear-brightest/",
    quote="These events, known as greatest brilliancy, occur when Venus lies at an elongation of 39°, approximately 36 days before and after "
    "inferior conjunction.",
)
_LIT = Source(
    cite="Wikipedia, “Phases of Venus”, §Observation",
    url=_PHASES,
    quote="the illuminated part of its disk reaches its greatest angular area as seen from the Earth (a combination of its closeness and the "
    "fact that it is 28% illuminated).",
)
_RADIUS = Source(
    cite="D. Duke, “The Ancient Values of the Planetary Parameters of Venus and Mercury” (2002), p. 5",
    url="https://people.sc.fsu.edu/~dduke/inner.pdf",
    quote="which implies an epicycle radius of 43;10, the value Ptolemy uses in the Almagest.",
)
_EPICYCLE = Source(
    cite="Museo Galileo, Florence, “Phases of Venus”",
    url="https://catalogue.museogalileo.it/indepth/PhasesVenus.html",
    quote="In the Ptolemaic system, Venus moved on an epicycle between the Earth and the Sun … near the Sun's maximum elongations it would have "
    "appeared, at best, as a slender illuminated sickle.",
)


def _setting(day: float, world: str = "around") -> dict[str, float | str]:
    return {"day": day, "world": world}


def _old_crescent() -> float:
    """The lit share, %, where the line of sight touches the epicycle: the two sides of the triangle at Venus, and the angle between them."""
    ratio = (43 + 10 / 60) / 60
    to_earth = 0.55 * math.sqrt(1 - ratio**2)
    # At the earth the angle between Venus and the sun has the sine `ratio`.
    to_sun = math.sqrt(1 + to_earth**2 - 2 * to_earth * math.sqrt(1 - ratio**2))
    return 50 * (1 + (to_earth**2 + to_sun**2 - 1) / (2 * to_earth * to_sun))


CASES: tuple[Case, ...] = (
    Case(
        key="near",
        unit="″",
        expected=lambda: 60.0,
        measured=lambda: engine.moment(engine.Setup(0.0)).diameter_as,
        # The page has circles, NASA the mean of the real passages.
        tolerance=0.01,
        sources=(_NEAR,),
        setting=_setting(0),
    ),
    Case(
        key="far",
        unit="″",
        expected=lambda: 9.7,
        measured=lambda: engine.moment(engine.Setup(-292.0)).diameter_as,
        # Two digits in the source.
        tolerance=0.005,
        sources=(_FAR,),
        setting=_setting(-292),
    ),
    Case(
        key="half",
        unit="%",
        expected=lambda: 50.0,
        # The slider stands on the whole day next to it.
        measured=lambda: engine.moment(engine.Setup(-engine.widest_day())).lit_pct,
        tolerance=1e-9,
        sources=(_HALF,),
        setting=_setting(-71),
    ),
    Case(
        key="days",
        unit="d",
        expected=lambda: 36.0,
        measured=engine.brightest_day,
        # "Approximately 36 days".
        tolerance=0.01,
        sources=(_DAYS,),
        setting=_setting(-36),
    ),
    Case(
        key="lit",
        unit="%",
        expected=lambda: 28.0,
        measured=lambda: engine.moment(engine.Setup(-engine.brightest_day())).lit_pct,
        # The source has her at 68 million km then, the page's circles at 64.4; its way of working is not given.
        tolerance=0.06,
        sources=(_LIT,),
        setting=_setting(-36),
    ),
    Case(
        key="old",
        unit="%",
        expected=_old_crescent,
        measured=lambda: engine.moment(engine.Setup(-71.0, "below")).lit_pct,
        # Ptolemy's radius is half a per cent less than the page's.
        tolerance=0.01,
        sources=(_RADIUS, _EPICYCLE),
        derived=True,
        setting=_setting(-71, "below"),
    ),
)
