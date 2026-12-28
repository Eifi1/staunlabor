"""How often a body from space strikes, checked: the yearly flash, a Tunguska, a kilometre and five kilometres against the waits others give,
and the chance in 80 years and the wait of one given place worked by hand (derived).

What is measured is the engine's :mod:`impact_rate`, which the browser port (``simulate/impactodds.ts``) is held to. The first four compare
estimates with estimates, and their tolerances are the difference: 16, 34, 4 and 4 %. The last two of them are no independent proof: Wikipedia
takes its waits from the web page of the program whose law we use. How far the law may be off shows in the page's chart: around 200 m the
table of Wikipedia has waits three times as long.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import impact_rate as engine

_FLASHES = Source(
    cite="J. Borovička, P. Spurný and P. Brown, “Small Near-Earth Asteroids as a Source of Meteorites”, in Asteroids IV, 2015, on the flashes "
    "satellites saw (Brown and others 2002)",
    url="https://arxiv.org/abs/1502.03307",
    quote="The resulting cumulative number of impacts per year (N) as a function of energy (E) – in units of kilotons of TNT = 4.185 × 1012 J – "
    "was found to follow a power law of the form N = 3.7 E–0.9.",
)
_COUNTS = Source(
    cite="G. S. Collins, H. J. Melosh and R. A. Marcus, “Earth Impact Effects Program”, Meteoritics & Planetary Science 40, 2005, p. 819, eq. 3",
    url="https://impact.ese.ic.ac.uk/static/effects.pdf",
    quote="We found that a simple power-law relationship adequately represents these data: T_RE ≈ 109E_Mt^0.78",
)
_TUNGUSKA_URL = "https://en.wikipedia.org/wiki/Tunguska_event"
_RECENT = Source(
    cite="Wikipedia, “Tunguska event”",
    url=_TUNGUSKA_URL,
    quote="More recent estimates place Tunguska-sized events at about once every thousand years, with five-kiloton air bursts averaging about "
    "once per year.",
)
_FELLED = Source(
    cite="Wikipedia, “Tunguska event”, introduction (convert template written out)",
    url=_TUNGUSKA_URL,
    quote="the explosion devastated nearly 2,150 km2 of forest in a radial pattern which implied an aerial origin.",
)
_IMPACT_URL = "https://en.wikipedia.org/wiki/Impact_event"
_KILOMETRE = Source(
    cite="Wikipedia, “Impact event”, §Frequency and risk (convert template written out)",
    url=_IMPACT_URL,
    quote="Asteroids with a 1 km diameter strike Earth every 500,000 years on average.",
)
_FIVE = Source(
    cite="Wikipedia, “Impact event”, §Frequency and risk (convert template written out)",
    url=_IMPACT_URL,
    quote="Large collisions – with 5 km objects – happen approximately once every twenty million years.",
)
_BODY = Source(
    cite="Wikipedia, “Impact event”, under the table of airbursts",
    url=_IMPACT_URL,
    quote="Based on density of 2600 kg/m3, speed of 17 km/s, and an impact angle of 45°",
)

_FLASH = engine.Watch(size_m=4.74, years=1.0)
_PAGE = engine.Watch()
_KM = engine.Watch(size_m=1000.0, years=500_000.0)
_FIVE_KM = engine.Watch(size_m=5000.0, years=20_000_000.0)


def _by_hand_years() -> float:
    """109·E^0.78 for a ball of 60 m: E in megatons of 4.18·10¹⁵ J."""
    return 109 * (math.pi * 2600 * 60**3 * 17000**2 / 12 / 4.18e15) ** 0.78


CASES: tuple[Case, ...] = (
    Case(
        key="flash",
        unit="a",
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_FLASH).mean_years,
        # "About once per year": the law has 1.15 years.
        tolerance=0.16,
        sources=(_RECENT, _FLASHES),
        setting=asdict(_FLASH),
    ),
    Case(
        key="tunguska",
        unit="a",
        expected=lambda: 1000.0,
        measured=lambda: engine.figures(_PAGE).mean_years,
        # Estimates reach from 300 to over 1000 years: the law has 665.
        tolerance=0.34,
        sources=(_RECENT, _COUNTS),
        setting=asdict(_PAGE),
    ),
    Case(
        key="kilometre",
        unit="a",
        expected=lambda: 500_000.0,
        measured=lambda: engine.figures(_KM).mean_years,
        # A round figure: the law has 481 000.
        tolerance=0.04,
        sources=(_KILOMETRE, _COUNTS),
        setting=asdict(_KM),
    ),
    Case(
        key="five",
        unit="a",
        expected=lambda: 20_000_000.0,
        measured=lambda: engine.figures(_FIVE_KM).mean_years,
        # A round figure: the law has 20.8 million.
        tolerance=0.04,
        sources=(_FIVE, _COUNTS),
        setting=asdict(_FIVE_KM),
    ),
    Case(
        key="lifetime",
        unit="%",
        expected=lambda: 100 * (1 - math.exp(-80 / _by_hand_years())),
        measured=lambda: 100 * engine.figures(_PAGE).chance,
        tolerance=1e-6,
        sources=(_COUNTS, _BODY),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="place",
        unit="a",
        expected=lambda: _by_hand_years() * 4 * math.pi * 6371**2 / 2150,
        measured=lambda: engine.one_place_years(60.0),
        tolerance=1e-6,
        sources=(_FELLED, _COUNTS),
        derived=True,
        setting=asdict(_PAGE),
    ),
)
