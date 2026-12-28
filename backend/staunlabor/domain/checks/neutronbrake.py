"""The neutron's brake, checked: what is left of the speed off a lead nucleus hit in the middle, by the formula for two balls;
hydrogen's half, by MIT's lecture; the usual numbers of hits for hydrogen and carbon, by Wikipedia's table; a thermal
neutron's speed; and derived: the mean number of hits in hydrogen, one more than the usual formula has.

The random draws are held to nothing outside: the unit test compares them with the means. The page draws the browser port
(``simulate/neutronbrake.ts``), held to this engine by ``simulate/cases``. The expected values are worked from the sources'
numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import neutron_moderation as engine

_BALLS = Source(
    cite='Wikipedia, "Elastic collision", One-dimensional Newtonian',
    url="https://en.wikipedia.org/wiki/Elastic_collision",
    quote="v_A2 = (m_A − m_B)/(m_A + m_B) v_A1 + 2m_B/(m_A + m_B) v_B1",
)
_MIT = "22.101 Applied Nuclear Physics (Fall 2006), lecture 18, MIT OpenCourseWare"
_MIT_URL = "https://ocw.mit.edu/courses/22-101-applied-nuclear-physics-fall-2006/resources/lec18/"
_HALF = Source(
    cite=_MIT,
    url=_MIT_URL,
    quote="For hydrogen the energy loss in a collision is one-half its energy before the collision, whereas for a heavy "
    "nucleus it is ~ 2E/A.",
)
_EVEN = Source(
    cite=_MIT,
    url=_MIT_URL,
    quote="The distribution is uniform in the interval (αE, E) because the scattering is spherically symmetric",
)
_WIKI = "https://en.wikipedia.org/wiki/Neutron_moderator"
_COUNT = Source(
    cite='Wikipedia, "Neutron moderator", Moderation (after Dobrzynski and Blinowski 1994)',
    url=_WIKI,
    quote="From this one can deduce n, the expected number of collisions of the neutron with nuclei of a given type that is "
    "required to reduce the kinetic energy of a neutron from E_0 to E_1: n = (1/ξ)(ln E_0 − ln E_1).",
)
_TABLE = Source(
    cite='Wikipedia, "Neutron moderator", Materials',
    url=_WIKI,
    quote="Hydrogen Deuterium Beryllium Carbon Oxygen Uranium … Number of Collisions 18 25 86 114 150 2172",
)
_THERMAL = Source(
    cite='Wikipedia, "Neutron temperature", Thermal',
    url="https://en.wikipedia.org/wiki/Neutron_temperature",
    quote="A thermal neutron is a free neutron with a kinetic energy of about 0.025 eV (about 4.0×10⁻²¹ J or 2.4 MJ/kg, hence "
    "a speed of ≈2.19 km/s)",
)
_DEMARCUS = Source(
    cite='W. C. DeMarcus, "The Number of Elastic Collisions in a Finite Lethargy Interval", Nucl. Sci. Eng. 5, 336 (1959), '
    "abstract",
    url="https://www.ans.org/pubs/journals/nse/article-25606/",
    quote="An asymptotic solution is obtained which corrects the customary result by between … and 1 collision (depending on M).",
)


def _setup(nucleus: str, way: str = "chance", hits: int = 0) -> engine.Setup:
    return engine.Setup(nucleus=nucleus, way=way, hits=hits)


def _figures(setup: engine.Setup) -> engine.NeutronFigures:
    return engine.figures(setup, engine.journey(setup))


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "nucleus": setup.nucleus,
        "way": setup.way,
        "offset": setup.offset,
        "seed": setup.seed,
        "hits": setup.hits,
    }


def _kick() -> float:
    """The speed after the first hit over the speed before."""
    after = _figures(_setup("lead", "aimed", 1))
    return after.speed_km_s / _figures(_setup("lead", "aimed")).speed_km_s


CASES: tuple[Case, ...] = (
    Case(
        key="kick",
        unit="",
        expected=lambda: 206 / 208,
        measured=_kick,
        tolerance=1e-9,
        sources=(_BALLS,),
        setting=_setting(_setup("lead", "aimed", 1)),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: _figures(_setup("hydrogen")).mean_loss,
        tolerance=1e-9,
        sources=(_HALF, _EVEN),
        setting=_setting(_setup("hydrogen")),
    ),
    Case(
        key="hydrogen",
        unit="",
        expected=lambda: 18,
        measured=lambda: _figures(_setup("hydrogen")).usual_hits,
        # The table gives whole hits: 18.2.
        tolerance=0.012,
        sources=(_COUNT, _TABLE),
        setting=_setting(_setup("hydrogen")),
    ),
    Case(
        key="carbon",
        unit="",
        expected=lambda: 114,
        measured=lambda: _figures(_setup("carbon")).usual_hits,
        # The table's ξ is 0.1589, the exact formula's 0.1578 with a mass of 12.
        tolerance=0.013,
        sources=(_COUNT, _TABLE),
        setting=_setting(_setup("carbon")),
    ),
    Case(
        key="slow",
        unit="km/s",
        expected=lambda: 2.19,
        measured=lambda: engine.speed_km_s(engine.THERMAL_EV),
        # The article gives three digits.
        tolerance=2.5e-3,
        sources=(_THERMAL,),
        # Nothing to set: a neutron ends somewhere below the mark, not on it.
        setting={},
    ),
    Case(
        key="mean",
        unit="",
        expected=lambda: 1 + math.log(2e6 / 0.025),
        measured=lambda: _figures(_setup("hydrogen")).mean_hits,
        tolerance=1e-9,
        sources=(_EVEN, _DEMARCUS),
        derived=True,
        setting=_setting(_setup("hydrogen")),
    ),
)
