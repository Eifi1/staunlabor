"""Why a cloud becomes a disc, checked: Jupiter's share of the solar system's spin and the sun's, against the table of
Shirley (2023); Mercury's tilt to the common plane, against Wikipedia's 6.34°; how high half of a round cloud stands over
its plane, and how much spin a cloud has that goes round 80 to 20, both by hand from the way it is made (derived); and two
clumps that meet and stick (derived).

That bumping clumps end as a disc has no published figure for this page's cloud: Brahic's clouds of 100 clumps started much
flatter, tilted by 0.5 rad at most. His sentences are held in the unit test, not here. Souami and Souchay (2012) on the
common plane stand behind a page that refused us and were not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import star_birth_disc as engine

_SHIRLEY = "https://arxiv.org/abs/2309.13076"
_CITE_SHIRLEY = "J. H. Shirley, “Orbit-Spin Coupling, the Solar Dynamo, and the Planetary Theory of Sunspots” (2023), arXiv:2309.13076"
_TABLE = Source(
    cite=_CITE_SHIRLEY + ", Table 1",
    url=_SHIRLEY,
    quote="Solar System Total 3.15 x 10⁴³ kg m² s⁻¹ 100 … Orbit of Jupiter 1.90 x 10⁴³ kg m² s⁻¹ 60.3 … Rotation of the "
    "Sun 1.92 x 10⁴¹ kg m² s⁻¹ 0.61",
)
_IORIO = Source(
    cite="L. Iorio, “Constraining the angular momentum of the Sun with planetary orbital motions and general relativity”, "
    "Solar Physics 281 (2012) 815, abstract",
    url="https://arxiv.org/abs/1112.4168",
    quote="yields S⊙ = 1.92 × 10⁴¹ kg m² s⁻¹ for the angular momentum of the Sun",
)
_ELEMENTS = Source(
    cite="JPL, “Approximate Positions of the Planets”, Table 1",
    url="https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    quote="Keplerian elements and their rates, with respect to the mean ecliptic and equinox of J2000, valid for the "
    "time-interval 1800 AD - 2050 AD. … Mercury 0.38709927 0.20563593 7.00497902 … Jupiter 5.20288700 0.04838624 "
    "1.30439695",
)
_PLANE = Source(
    cite="Wikipedia, “Invariable plane”, and its table of inclinations",
    url="https://en.wikipedia.org/wiki/Invariable_plane",
    quote="the plane passing through its barycenter (center of mass) perpendicular to its angular momentum vector. … "
    "Inclination to … Invariable plane … Mercury … 6.34°",
)
_BRAHIC = Source(
    cite="A. Brahic, “Numerical study of a gravitating system of colliding particles; formation and dynamics of discs”, "
    "IAU Symposium 69 (1975) 287–295, p. 288",
    url="https://doi.org/10.1017/S0074180900015618",
    quote="Attraction between particles has been neglected; and so particles orbits are keplerian around a central mass "
    "point. … In a collision, the grazing component of velocity is conserved and the perpendicular component is "
    "multiplied by a coefficient k which lies between 0 and — 1; — 1 corresponding to the elastic case.",
)
_SPIN = Source(
    cite="Wikipedia, “Angular momentum”",
    url="https://en.wikipedia.org/wiki/Angular_momentum",
    quote="Angular momentum is an extensive quantity; that is, the total angular momentum of any composite system is the "
    "sum of the angular momenta of its constituent parts.",
)
_CAP = Source(
    cite="Wikipedia, “Spherical cap”",
    url="https://en.wikipedia.org/wiki/Spherical_cap",
    quote="The formula for the area is therefore … 2πrh",
)
_STICK = Source(
    cite="Wikipedia, “Inelastic collision”",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="In a perfectly inelastic collision, i.e., a zero coefficient of restitution, the colliding particles stick "
    "together.",
)

#: The page's cloud, written out again: 80 of 100 one way, between half the radius and the whole.
_ONE_WAY = 0.8
_INNER = 0.5


def _cloud() -> engine.State:
    return engine.cloud(engine.Setup())


def _mean_spin() -> float:
    """``(2p − 1) · ⟨√r⟩ · ⟨|cos i|⟩``: the root of the distance averaged over the shell, and a half for tilts of every
    kind alike."""
    root = ((1 - _INNER**3.5) / 3.5) / ((1 - _INNER**3) / 3)
    return (2 * _ONE_WAY - 1) * root / 2


def _spin_after_a_round() -> float:
    """Every clump's spin after a round, the swallowed and the flung out counted too, on average."""
    state = engine.later(_cloud(), 0.0, engine.STEPS_A_ROUND)
    circling = sum(x * v - y * u for x, y, _, u, v, _ in state.clumps)
    return (circling + state.swallowed_spin + state.flung_spin) / engine.CLUMPS


def _start_angle() -> float:
    found = engine.figures(engine.Setup(), _cloud()).angle_deg
    if found is None:
        raise ValueError("a cloud starts with clumps")
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="jupiter",
        unit="%",
        expected=lambda: 60.3,
        measured=lambda: 100 * engine.solar().spins["jupiter"],
        # 61.1: the table's total is 1 % larger than the sum of the eight orbits and the sun here.
        tolerance=0.02,
        sources=(_TABLE, _ELEMENTS),
        setting={},
    ),
    Case(
        key="sun",
        unit="%",
        expected=lambda: 0.61,
        measured=lambda: 100 * engine.solar().sun_spin,
        # Two printed digits.
        tolerance=0.01,
        sources=(_TABLE, _IORIO),
        setting={},
    ),
    Case(
        key="mercury",
        unit="°",
        expected=lambda: 6.34,
        measured=lambda: engine.solar().tilts["mercury"],
        # Three printed digits, the orbits of 2009 against those of 2000.
        tolerance=0.002,
        sources=(_PLANE, _ELEMENTS),
        setting={},
    ),
    Case(
        key="round",
        unit="°",
        # Half of a sphere's surface lies within 30° of its equator: sin 30° = 1/2.
        expected=lambda: math.degrees(math.asin(0.5)),
        measured=_start_angle,
        # 800 clumps by chance: the middle one of them lies 1.2° off as a rule.
        tolerance=0.1,
        sources=(_CAP,),
        derived=True,
        setting={"share_pct": 80, "bounce": 0.0, "seed": 1, "steps": 0},
    ),
    Case(
        key="spin",
        unit="",
        expected=_mean_spin,
        measured=_spin_after_a_round,
        # 200 distances and tilts by chance: 4 % off as a rule.
        tolerance=0.1,
        sources=(_BRAHIC, _SPIN),
        derived=True,
        setting={"share_pct": 80, "bounce": 0.0, "seed": 1, "steps": 600},
    ),
    Case(
        key="meeting",
        unit="",
        # r' = v'²·r² with v' = v·cos 45°: half the size.
        expected=lambda: (math.sqrt(2) / 2) ** 2,
        measured=lambda: engine.meeting(45.0).size,
        tolerance=1e-12,
        sources=(_STICK, _SPIN),
        derived=True,
        setting={},
    ),
)
