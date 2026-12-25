"""Mercury's orbit turns, checked: Venus's and Jupiter's shares against G. M. Clemence's of 1947, all planets together and
Einstein's share against the table in Wikipedia's "Tests of general relativity", the whole sum against the total
evaluated from the ranging to the MESSENGER probe, which contains the same shares and so is no independent test, and Einstein's share of one lap against the orbit's equation stepped round once (derived).

Park and others' paper of 2017 was read in its abstract only, which has the total; its shares stand here as Wikipedia has them.
Clemence's own paper was not open: his shares are quoted from Berche and Medina's table.

There is no time loop: the page draws the browser port (``simulate/perihelion.ts``), held to this engine by ``simulate/cases``.
The expected values are the sources' own, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mercury_perihelion as engine

_BERCHE = "https://arxiv.org/abs/2402.04643"
_BERCHE_CITE = "B. Berche, E. Medina, “The advance of Mercury’s perihelion”, arXiv:2402.04643"

_SHARES = Source(
    cite=f"{_BERCHE_CITE}, Table 2 (from G. M. Clemence, Reviews of Modern Physics 19, 361, 1947)",
    url=_BERCHE,
    quote="Venus 277.856 ± 0.68 … Earth 90.038 ± 0.08 … Mars 2.536 ± 0.00 … Jupiter 153.584 ± 0.00 … Saturn 7.302 ± 0.01 … "
    "Uranus 0.141 ± 0.00 … Neptune 0.042 ± 0.00 … general precession of the equinoxes 5025.645 ± 0.50",
)
_ORBITS = Source(
    cite="E. M. Standish, JPL, “Approximate Positions of the Planets”, Table 1",
    url="https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    quote="Mercury 0.38709927 0.20563593 7.00497902 252.25032350 77.45779628 48.33076593 … Venus 0.72333566 0.00677672 "
    "3.39467605 181.97909950 131.60246718 76.67984255",
)
_TABLE = Source(
    cite="Wikipedia, “Tests of general relativity”, §Perihelion precession of Mercury (after Park et al. 2017)",
    url="https://en.wikipedia.org/wiki/Tests_of_general_relativity",
    quote="Amount (arcsec/Julian century) … 532.3035 gravitational tugs of other solar bodies … 0.0286 oblateness of the Sun "
    "(quadrupole moment) … 42.9799 gravitoelectric effects (Schwarzschild-like), a general relativity effect",
)
_OBSERVED = Source(
    cite="Wikipedia, “Tests of general relativity”, §Perihelion precession of Mercury",
    url="https://en.wikipedia.org/wiki/Tests_of_general_relativity",
    quote="The total observed precession of Mercury is (574.10 ± 0.65)″ per century relative to the inertial ICRF.",
)
_HISTORY = Source(
    cite="Wikipedia, “Tests of general relativity”, §Perihelion precession of Mercury",
    url="https://en.wikipedia.org/wiki/Tests_of_general_relativity",
    quote="This anomalous rate of precession of the perihelion of Mercury's orbit was first recognized in 1859 as a problem in "
    "celestial mechanics, by Urbain Le Verrier. … the actual rate of the precession disagreed from that predicted from "
    "Newton's theory by 38″ (arcseconds) per tropical century (later re-estimated at 43″ by Simon Newcomb in 1882).",
)
_VULCAN = Source(
    cite="Wikipedia, “Vulcan (hypothetical planet)”",
    url="https://en.wikipedia.org/wiki/Vulcan_(hypothetical_planet)",
    quote="Based on Lescarbault's “transit”, Le Verrier computed Vulcan's orbit: it supposedly revolved about the Sun in a "
    "nearly circular orbit at a distance of 21 million kilometres … Astronomers continued searching for Vulcan during total "
    "solar eclipses in 1883, 1887, 1889, 1900, 1901, 1905, and 1908. … Einstein's theory of relativity … proved in 1915 that "
    "there was no need for Le Verrier's hypothetical planet.",
)
_ADVANCE = Source(
    cite=f"{_BERCHE_CITE}, eq. (52)",
    url=_BERCHE,
    quote="It follows an advance of the perihelion … ∆φ0 = … = 6πGM⊙ / a(1 − e²)c²",
)
_MEASURED = Source(
    cite="R. S. Park et al., “Precession of Mercury’s Perihelion from Ranging to the MESSENGER Spacecraft”, The Astronomical "
    "Journal 153, 121 (2017), abstract",
    url="https://doi.org/10.3847/1538-3881/aa5be2",
    quote="We also estimate the total precession rate of Mercury’s perihelion as 575.3100 ± 0.0015″/century and provide "
    "estimated contributions and uncertainties due to various perturbing effects.",
)
_EQUATION = Source(
    cite=f"{_BERCHE_CITE}, eq. (43)",
    url=_BERCHE,
    quote="We next take another derivative w.r.t. φ to get the relativistic equation of motion … d²u/dφ² + u = GM⊙m²/|σ|² + "
    "(3GM⊙/c²) u². (43)",
)

_VENUS = engine.Causes(jupiter=False, earth=False, others=False)
_JUPITER = engine.Causes(venus=False, earth=False, others=False)
_EINSTEIN = engine.Causes(venus=False, jupiter=False, earth=False, others=False, einstein=True)
_ALL = engine.Causes(einstein=True)


def _setting(causes: engine.Causes) -> dict[str, float | str]:
    return {
        "venus": int(causes.venus),
        "jupiter": int(causes.jupiter),
        "earth": int(causes.earth),
        "others": int(causes.others),
        "vulcan": causes.vulcan,
        "einstein": int(causes.einstein),
    }


def _stepped_lap() -> float:
    """The orbit's equation with ``U = p·u``, ``U″ = 1 + ε·U² − U``, ``ε = 3·GM/(c²·p)``, stepped by Runge and Kutta's rule
    from the nearest point once round; from ``U′`` there follows how much farther the next nearest point lies, arcseconds."""
    gm, light, e = 1.3271244004127942e20, 299_792_458.0, 0.20563593
    p = 0.38709927 * 149_597_870_700.0 * (1 - e * e)
    epsilon, steps = 3 * gm / (light * light * p), 8000
    h, u, v = math.tau / steps, 1 + e, 0.0

    def bend(x: float) -> float:
        return 1 + epsilon * x * x - x

    for _ in range(steps):
        k1, l1 = v, bend(u)
        k2, l2 = v + h / 2 * l1, bend(u + h / 2 * k1)
        k3, l3 = v + h / 2 * l2, bend(u + h / 2 * k2)
        k4, l4 = v + h * l3, bend(u + h * k3)
        u += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        v += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
    return -v / bend(u) * 180 * 3600 / math.pi


CASES: tuple[Case, ...] = (
    Case(
        key="venus",
        unit="″",
        expected=lambda: 277.856,
        measured=lambda: engine.figures(_VENUS).total,
        # The source's own ± 0.68.
        tolerance=0.68 / 277.856,
        sources=(_SHARES, _ORBITS),
        setting=_setting(_VENUS),
    ),
    Case(
        key="jupiter",
        unit="″",
        expected=lambda: 153.584,
        measured=lambda: engine.figures(_JUPITER).total,
        # The page's orbits stay as they were in 2000; the planets' pull on one another is left out.
        tolerance=0.005,
        sources=(_SHARES, _ORBITS),
        setting=_setting(_JUPITER),
    ),
    Case(
        key="planets",
        unit="″",
        expected=lambda: 532.3035,
        measured=lambda: engine.figures(engine.Causes()).total,
        # As before.
        tolerance=0.0005,
        sources=(_TABLE, _ORBITS),
        setting=_setting(engine.Causes()),
    ),
    Case(
        key="einstein",
        unit="″",
        expected=lambda: 42.9799,
        measured=lambda: engine.figures(_EINSTEIN).total,
        # The page is 0.0006 arcseconds above it: the orbit is taken as JPL rounds it.
        tolerance=5e-5,
        sources=(_TABLE, _ADVANCE, _HISTORY),
        setting=_setting(_EINSTEIN),
    ),
    Case(
        key="total",
        unit="″",
        expected=lambda: 575.31,
        measured=lambda: engine.figures(_ALL).total,
        # The planets' tolerance again; the sun's flattening, 0.03, is left out.
        tolerance=0.0005,
        sources=(_MEASURED, _OBSERVED, _VULCAN),
        setting=_setting(_ALL),
    ),
    Case(
        key="lap",
        unit="″",
        expected=_stepped_lap,
        measured=lambda: engine.figures(_EINSTEIN).lap_arcsec,
        # The formula is the first order: the next is a ten-millionth of it.
        tolerance=1e-6,
        sources=(_EQUATION,),
        derived=True,
        setting=_setting(_EINSTEIN),
    ),
)
