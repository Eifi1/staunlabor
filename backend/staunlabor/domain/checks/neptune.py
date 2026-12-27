"""The reckoned planet's checks: Le Verrier's planet's time round the Sun, Neptune's place and mass found from Uranus's errors
alone, the swing of Uranus as Lai, Lam and Young have it, and two worked out here: how often Uranus overtakes, and the pull.

The expected values are the sources' own or worked out here from their formulas, not by the engine's functions."""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import neptune_discovery as engine

_LASKAR = "J. Laskar, “Des premiers travaux de Le Verrier à la découverte de Neptune” (2017)"
_LASKAR_URL = "https://arxiv.org/abs/1710.03688"

_ELEMENTS = Source(
    cite=f"{_LASKAR}, Le Verrier's elements of 31 August 1846",
    url=_LASKAR_URL,
    quote="Demi-grand axe 36.154 UA; Période sidérale 217.387 an",
)
_PLACE = Source(
    cite=f"{_LASKAR}, on Le Verrier's note of 5 October 1846",
    url=_LASKAR_URL,
    quote="La longitude héliocentrique observée est de 327° 24′, celle prédite par Le Verrier, et donnée dans les CR du 31 "
    "août 1846 vaut 326° 32′",
)
_ERRORS = Source(
    cite="J. C. Adams, “An Explanation of the Observed Irregularities in the Motion of Uranus” (1846), §6 and §9",
    url="https://archive.org/details/explanationobse00Adam",
    quote="Thus were formed 21 normal errors of the Tables, corresponding to as many equidistant periods between 1780 and "
    "1840.",
)
_MASS = Source(
    cite="Wikipedia, “Neptune”, §Physical characteristics",
    url="https://en.wikipedia.org/wiki/Neptune",
    quote="it is 17.15 times that of Earth but just 1/19th that of Jupiter",
)
_SWING = Source(
    cite="D. Krajnović, “The contrivance of Neptune”, Astronomy & Geophysics 57 (2016), box 6 and table 3 (γ after Lai, Lam "
    "and Young, Am. J. Phys. 58 (1990) 946)",
    url="https://arxiv.org/abs/1610.06424",
    quote="The first term describes the perturbation on Uranus due to Neptune's mass and radius … Lai et al. 890\" … "
    'This work 550.36"',
)
_SYNODIC = Source(
    cite="Wikipedia, “Orbital period”, §Synodic period",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="1/T_syn = 1/T₁ − 1/T₂",
)
_JPL = Source(
    cite="NASA/JPL, “Approximate Positions of the Planets”, table 1 (Uranus: semi-major axis, au, and mean longitude, "
    "degrees a century)",
    url="https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    quote="Uranus 19.18916464 … 428.48202785",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of universal gravitation”",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_universal_gravitation",
    quote="any particle attracts any other particle with a force that is proportional to the product of their masses and "
    "inversely proportional to the square of the distance between their centers of mass",
)

_NEPTUNE = engine.Planet(**engine.NEPTUNE)
_FOUND: dict[str, float | str] = {"direction_deg": 326.5, "distance_au": 30.07, "mass_earths": 18.2}


def _meets() -> float:
    """Kepler's third law gives Neptune's time out of Uranus's, and the two times the time between two overtakings."""
    uranus = 360 / 4.28482
    neptune = uranus * (30.07 / 19.189) ** 1.5
    return 1 / (1 / uranus - 1 / neptune)


CASES: tuple[Case, ...] = (
    Case(
        key="period",
        unit="a",
        expected=lambda: 217.387,
        # The page 217.28.
        measured=lambda: engine.figures(engine.Planet(326.5, 36.154, 35.8)).lap_years,
        # Kepler's law counted from Uranus, whose own time round the page takes as measured.
        tolerance=0.001,
        sources=(_ELEMENTS,),
        setting={"direction_deg": 326.5, "distance_au": 36.154, "mass_earths": 35.8},
    ),
    Case(
        key="direction",
        unit="°",
        expected=lambda: 327.4,
        # The page 326.55.
        measured=lambda: engine.search(30.07).direction_deg,
        # Five degrees: Uranus's ellipse, left out of the pull, alone shifts the direction by some four.
        tolerance=0.015,
        sources=(_PLACE, _ERRORS),
        setting=_FOUND,
    ),
    Case(
        key="mass",
        unit="M⊕",
        expected=lambda: 17.15,
        # The page 18.16.
        measured=lambda: engine.search(30.07).mass_earths,
        # The ellipse again, and errors of the observations of about a second of arc.
        tolerance=0.1,
        sources=(_MASS, _ERRORS),
        setting=_FOUND,
    ),
    Case(
        key="swing",
        unit="″",
        expected=lambda: 890.0,
        # The page 887.
        measured=lambda: engine.figures(_NEPTUNE).swing_arcsec,
        # The source's two digits. Krajnović's own fit has 550″: the case holds the page to Lai and others' solution alone.
        tolerance=0.006,
        sources=(_SWING,),
        setting=engine.NEPTUNE,
    ),
    Case(
        key="meets",
        unit="a",
        expected=_meets,
        measured=lambda: engine.figures(_NEPTUNE).meets_years,
        # The same sum by another way.
        tolerance=1e-9,
        sources=(_SYNODIC, _JPL),
        derived=True,
        setting=engine.NEPTUNE,
    ),
    Case(
        key="pull",
        unit="ppm",
        # (17.15/332 946)·(19.189/10.881)² = 160.2 millionths.
        expected=lambda: 1e6 * 17.15 / 332_946 * (19.189 / (30.07 - 19.189)) ** 2,
        measured=lambda: engine.figures(_NEPTUNE).pull_ppm,
        # The same quotient.
        tolerance=1e-9,
        sources=(_NEWTON, _MASS),
        derived=True,
        setting=engine.NEPTUNE,
    ),
)
