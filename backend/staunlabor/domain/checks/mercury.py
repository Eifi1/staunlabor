"""The day longer than the year, checked: Mercury's and Venus's days from noon to noon, against
NASA's fact sheets; how long before the nearest point the sun stands still in Mercury's sky, and how
wide it looks there, against Wikipedia; how far it would swing if Mercury kept one side to the sun,
against a figure of 1896; and how far it goes back, against the difference of the two speeds summed
up step by step.

The task named Wikipedia's articles and the fact sheet, and they hold but for two figures.
**Wikipedia's 1.23° of going back** does not follow from the orbit and the turn it states: they give
1.11°, by the engine's closed form and by the sum here alike. Its "about 16 Earth-days" for the sun's
three passages come out as 14.3. Neither is a case, and the page uses the engine's own.
Of Colombo's note (Nature 208, 575, 1965) and Pettengill and Dyce's nothing was read but what
Margot and others (arXiv:1806.02024) say of them.

There is no route: what is measured is the engine's :func:`figures`, which the browser port
(``simulate/mercury.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spin_orbit as engine

_MERCURY = "https://en.wikipedia.org/wiki/Mercury_(planet)"
_SHEET = "https://nssdc.gsfc.nasa.gov/planetary/factsheet"

_SHEET_MERCURY = Source(
    cite="NASA, NSSDCA, “Mercury Fact Sheet”, orbital parameters",
    url=f"{_SHEET}/mercuryfact.html",
    quote="Sidereal orbit period (days) 87.969 … Orbit eccentricity 0.2056 … Sidereal rotation period (hrs) 1407.6 … "
    "Length of day (hrs) 4222.6",
)
_SHEET_VENUS = Source(
    cite="NASA, NSSDCA, “Venus Fact Sheet”, orbital parameters",
    url=f"{_SHEET}/venusfact.html",
    quote="Sidereal orbit period (days) 224.701 … Orbit eccentricity 0.0068 … Sidereal rotation period (hrs) -5832.6 "
    "… Length of day (hrs) 2802.0",
)
_RESONANCE = Source(
    cite="Wikipedia, “Mercury (planet)”, §Orbit, rotation, and longitude",
    url=_MERCURY,
    quote="The resonance makes a single solar day (the length between two meridian transits of the Sun) on Mercury "
    "last exactly two Mercury years, or about 176 Earth days.",
)
_STILL = Source(
    cite="Wikipedia, “Mercury (planet)”, §Orbit, rotation, and longitude",
    url=_MERCURY,
    quote="approximately four Earth days before perihelion, Mercury's angular orbital velocity equals its angular "
    "rotational velocity so that the Sun's apparent motion ceases; closer to perihelion, Mercury's angular orbital "
    "velocity then exceeds the angular rotational velocity. … Four Earth days after perihelion, the Sun's normal "
    "apparent motion resumes.",
)
_WIDTH = Source(
    cite="Wikipedia, “Astronomy on Mercury”, §Sun",
    url="https://en.wikipedia.org/wiki/Astronomy_on_Mercury",
    quote="The Sun will have an angular diameter of 1.733 to 1.142°.",
)
_LIBRATION = Source(
    cite="Popular Astronomy (1896), quoted by Wikipedia, “Mercury (planet)”, §Orbit, rotation, and longitude",
    url=_MERCURY,
    quote="although in the case of Venus the libration in longitude due to the eccentricity of the orbit amounts to "
    "only 47' on either side of the mean position, in the case of Mercury it amounts to 23° 39'",
)

#: The sources' numbers, written out again, not taken from the engine.
_E = 0.2056
_TURNS = 1.5
_VENUS_TURNS = -224.701 * 24 / 5832.6


def _setting(
    turns: float, e: float = _E, body: str = "mercury", place: str = "noon", laps: float = 0.5
) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {"body": body, "turns": turns, "e": e, "place": place, "laps": laps}


def _shown(
    turns: float, e: float = _E, body: str = "mercury", place: str = "noon", laps: float = 0.5
) -> engine.MercuryFigures:
    return engine.figures(engine.Setup(body, turns, e, place, laps))


def _of(value: float | None) -> float:
    if value is None:
        raise ValueError("the case's figure is missing")
    return value


def _back_deg() -> float:
    """How far the sun goes back, summed: the way round the sun by its own speed, ``dν/dM = (1 + e·cos ν)²/(1 − e²)^1.5``,
    less the turn, from the nearest point until the two are equally fast; twice that."""

    def excess(nu: float) -> float:
        return (1 + _E * math.cos(nu)) ** 2 / (1 - _E * _E) ** 1.5 - _TURNS

    step = 1e-5
    nu = back = 0.0
    while True:
        # Runge and Kutta's midpoint rule: dν/dM is the excess and the turn together.
        half = nu + step / 2 * (excess(nu) + _TURNS)
        if excess(half) <= 0:
            return math.degrees(2 * back)
        back += step * excess(half)
        nu += step * (excess(half) + _TURNS)


CASES: tuple[Case, ...] = (
    Case(
        key="day",
        unit="d",
        expected=lambda: 4222.6 / 24,
        measured=lambda: _of(_shown(_TURNS).day_d),
        # The sheet's turn and year are rounded in the fifth figure.
        tolerance=1e-4,
        sources=(_SHEET_MERCURY, _RESONANCE),
        setting=_setting(_TURNS),
    ),
    Case(
        key="venus",
        unit="d",
        expected=lambda: 2802.0 / 24,
        measured=lambda: _of(_shown(_VENUS_TURNS, 0.0068, "venus").day_d),
        tolerance=1e-4,
        sources=(_SHEET_VENUS,),
        setting=_setting(_VENUS_TURNS, 0.0068, "venus"),
    ),
    Case(
        key="still",
        unit="d",
        expected=lambda: 4.0,
        measured=lambda: _of(_shown(_TURNS).still_d),
        # "Approximately four": a figure of one digit.
        tolerance=0.05,
        sources=(_STILL, _SHEET_MERCURY),
        setting=_setting(_TURNS, place="east"),
    ),
    Case(
        key="width",
        unit="°",
        expected=lambda: 1.733,
        measured=lambda: _shown(_TURNS).near_deg,
        # The source's last digit.
        tolerance=5e-4,
        sources=(_WIDTH, _SHEET_MERCURY),
        setting=_setting(_TURNS),
    ),
    Case(
        key="swing",
        unit="°",
        expected=lambda: 23 + 39 / 60,
        measured=lambda: _of(_shown(1.0).loop_deg) / 2,
        # The source's figure is of 1896; the page's 23.68° is by today's eccentricity.
        tolerance=2e-3,
        sources=(_LIBRATION, _SHEET_MERCURY),
        setting=_setting(1.0, laps=0.0),
    ),
    Case(
        key="back",
        unit="°",
        expected=_back_deg,
        measured=lambda: _of(_shown(_TURNS).loop_deg),
        tolerance=1e-6,
        sources=(_STILL, _SHEET_MERCURY),
        setting=_setting(_TURNS, place="west"),
        derived=True,
    ),
)
