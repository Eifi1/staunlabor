"""Three moons in step, checked: Io's and Europa's laps against NASA's, how fast the meeting place of Europa and Ganymede wanders
and how long one swing lasts against what the literature has, Ganymede's place while Io and Europa meet and Io's lap without the
other moons against the hand (derived).

The start was searched so that the laps come out as measured (``laplace_resonance.py``); the first three cases hold that search to
its sources. The swing and Ganymede's place were not aimed at.

There is no time loop to replay: the page draws the browser port (``simulate/moonresonance.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' own, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import laplace_resonance as engine

_RESONANCE = "https://en.wikipedia.org/wiki/Orbital_resonance"
_PAITA = "https://arxiv.org/abs/1807.02516"
_PAITA_CITE = (
    "F. Paita, A. Celletti, G. Pucacco, “Element history of the Laplace resonance: a dynamical approach”, Astronomy & "
    "Astrophysics 617, A35 (2018), arXiv:1807.02516"
)

_NASA = Source(
    cite="NASA, Jovian Satellite Fact Sheet, “Orbital parameters”",
    url="https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html",
    quote="Semi-major axis (10³ km) … Orbital Period* (days) … Io (I) 421.8 … 1.769138 … Europa (II) 671.1 … 3.551181 … "
    "Ganymede (III) 1070.4 … 7.154553",
)
_PULLS = Source(
    cite="JPL Solar System Dynamics, “Planetary Satellite Physical Parameters”, GM in km³/s² (JUP365)",
    url="https://ssd.jpl.nasa.gov/sats/phys_par/",
    quote="Io 501 5959.91547 ± 0.00135 … Europa 502 3202.71210 ± 0.00181 … Ganymede 503 9887.83275 ± 0.00247",
)
_MOTIONS = Source(
    cite=f"{_PAITA_CITE}, eq. (1), after Brown 1977",
    url=_PAITA,
    quote="n1 − 2n2 = 0.7395507361 °/day, n2 − 2n3 = 0.7395507301 °/day.",
)
_MODEL = Source(
    cite=f"{_PAITA_CITE}, §2.6",
    url=_PAITA,
    quote="The top panel of Figure 5 shows that the libration of the Laplace angle, complete with the desired period, appears "
    "already when we restrict our Cartesian model to only purely gravitational terms. The amplitude is extremely large, "
    "however: about 70°. … it is sufficient to plug in the model Jupiter's oblateness potential truncated at the zonal "
    "harmonic J2.",
)
_SWING = Source(
    cite="Wikipedia, “Orbital resonance”, §Laplace resonance (after Sinclair 1975)",
    url=_RESONANCE,
    quote="Φ_L = λ_Io − 3·λ_Eu + 2·λ_Ga ≈ 180° where the λ are mean longitudes of the moons. The actual value librates about "
    "180° with an amplitude of 0.03° and a period of about 2000 days.",
)
_TRIPLE = Source(
    cite="Wikipedia, “Orbital resonance”, §Laplace resonance",
    url=_RESONANCE,
    quote="This relation makes a triple conjunction impossible.",
)
_KEPLER = Source(
    cite="Wikipedia, “Kepler's laws of planetary motion”, §Third law",
    url="https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion",
    quote="The square of a planet's orbital period is proportional to the cube of the length of the semi-major axis of its orbit.",
)

_PAGE = engine.Setup()
_AHEAD = engine.Setup(ahead_deg=20.0)
_ALONE = engine.Setup(longer_percent=0.1, pull=False)


def _setting(setup: engine.Setup, day: int = 0) -> dict[str, float | str]:
    return {
        "ahead_deg": setup.ahead_deg,
        "longer_percent": setup.longer_percent,
        "pull": int(setup.pull),
        "day": day,
    }


def _figures(setup: engine.Setup) -> engine.MoonFigures:
    return engine.figures(engine.run(setup))


def _onlooker() -> float:
    """How far round from Io and Europa Ganymede stands as they meet, 500 days into the run, degrees."""
    now = engine.sky(engine.run(_PAGE), 500)
    return now.onlooker - now.inner


CASES: tuple[Case, ...] = (
    Case(
        key="io",
        unit="d",
        expected=lambda: 1.769138,
        measured=lambda: _figures(_PAGE).io_days,
        # The run ends in the middle of the small wobble that every meeting brings.
        tolerance=1e-6,
        sources=(_NASA, _PULLS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="europa",
        unit="d",
        expected=lambda: 3.551181,
        measured=lambda: _figures(_PAGE).europa_days,
        # As before.
        tolerance=1e-6,
        sources=(_NASA, _PULLS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="places",
        unit="°/d",
        expected=lambda: 0.73955,
        measured=lambda: -_figures(_PAGE).outer_rate,
        # A small difference of two large paces: a second more in Europa's lap would shift it by this much.
        tolerance=5e-4,
        sources=(_MOTIONS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="swing",
        unit="d",
        expected=lambda: 2000.0,
        measured=lambda: _figures(_AHEAD).swing_days or 0.0,
        # "About 2000 days"; Paita and others read "slightly later than 2000 days" off the ephemerides.
        tolerance=0.05,
        sources=(_SWING, _MODEL),
        setting=_setting(_AHEAD),
    ),
    Case(
        key="quarter",
        unit="°",
        expected=lambda: 90.0,
        measured=_onlooker,
        # The angle is 180° but for the small wobble, at most 0.3° of it.
        tolerance=0.002,
        sources=(_SWING, _TRIPLE),
        derived=True,
        setting=_setting(_PAGE, 500),
    ),
    Case(
        key="alone",
        unit="d",
        expected=lambda: math.tau * math.sqrt(422_053.5**3 * 1.001**2 / (126_686_534.4 + 5959.91547)) / 86_400,
        measured=lambda: _figures(_ALONE).io_days,
        # Kepler's law is for a round Jupiter: its flattening makes the lap 0.13 % shorter.
        tolerance=0.002,
        sources=(_KEPLER, _NASA),
        derived=True,
        setting=_setting(_ALONE),
    ),
)
