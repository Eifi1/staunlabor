"""Gaps that Jupiter sweeps, checked: Jupiter's year and the places of the 3:1 and the 2:1 gap against
Wikipedia's figures; how far Jupiter goes on between two meetings at 3:1, against the synodic period
(derived); a path without Jupiter, which has to stay as it is (derived); and the eccentricity at which the
followed body is taken out, against an ellipse that just touches Mars's farthest point (derived).

The run itself has no published figure to be held to: Wisdom (1982) and the review by Lecar and others
(2001) start their bodies otherwise. The review's words are quoted for what the page says of the real gap.
The expected values are worked by hand from the sources, never from the engine's own functions.
"""

from __future__ import annotations

from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kirkwood_gaps as engine

_KEPLER = Source(
    cite="Wikipedia, “Kepler's laws of planetary motion”",
    url="https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion",
    quote="The square of a planet's orbital period is proportional to the cube of the length of the semi-major axis "
    "of its orbit.",
)
_JUPITER = Source(
    cite="Wikipedia, “Jupiter”, infobox (period, after NASA's fact sheet)",
    url="https://en.wikipedia.org/wiki/Jupiter",
    quote="11.862 yr",
)
_ELEMENTS = Source(
    cite="JPL Solar System Dynamics, “Approximate Positions of the Planets”, table 1 (a in au, e)",
    url="https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    quote="Mars 1.52371034 0.09339410 … Jupiter 5.20288700 0.04838624",
)
_GAPS = Source(
    cite="Wikipedia, “Kirkwood gap”, §Main gaps (after Minton and Malhotra, Nature 457, 1109, 2009)",
    url="https://en.wikipedia.org/wiki/Kirkwood_gap",
    quote="2.502 AU (3:1 resonance), home to the Alinda group of asteroids; 2.825 AU (5:2 resonance); 2.958 AU (7:3 "
    "resonance); 3.279 AU (2:1 resonance), Hecuba gap, home to the Griqua group of asteroids.",
)
_SYNODIC = Source(
    cite="Wikipedia, “Orbital period”, §Synodic period",
    url="https://en.wikipedia.org/wiki/Orbital_period",
    quote="If the orbital periods of the two bodies around the third are called T1 and T2, so that T1 < T2, their "
    "synodic period is given by: 1/T_syn = 1/T1 − 1/T2",
)
_REVIEW_CITE = "M. Lecar, F. Franklin, M. Holman, N. Murray, Annu. Rev. Astron. Astrophys. 39, 581 (2001), §3"
_REVIEW_URL = "https://arxiv.org/abs/astro-ph/0111600"
_WISDOM = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW_URL,
    quote="His startling results showed that an orbit at this resonance could remain quiescent, with a low "
    "eccentricity, e < 0.1, for more than 100,000 years but also show occasional surges lasting about 10,000 years "
    "that would lift e to a maximum value of about 0.35. Such a value is just sufficient to allow a crossing of "
    "Mars’ orbit, resulting in an eventual collision or a close encounter.",
)
_CLEARING = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW_URL,
    quote="First, for bodies once in 3:1 with e < 0.25, the effect of imbedded secular resonances, principally ν6, "
    "will drive e’s of any and all bodies toward unity, leading most likely to solar impacts in times of a few "
    "million years.",
)

#: The body at 2.50 au among the page's bodies.
_AT = engine.body_of(2.5)


def _alone(setup: engine.Setup, years: int) -> engine.Body:
    """The body at 2.50 au carried on by itself, for ``years`` or until it is out."""
    swarm = engine.begin(setup)
    swarm = replace(swarm, bodies=(swarm.bodies[_AT],))
    while swarm.years < years and swarm.bodies[0].lost is None:
        swarm = engine.leap(swarm, setup.mass)
    return swarm.bodies[0]


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    return {"start_e": 0.15, "side": "across", "mass": 1.0, "follow_au": 2.5, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="year",
        unit="a",
        # √(5.202887³/1.000955) = 11.862.
        expected=lambda: 11.862,
        measured=lambda: engine.jupiter_year(),
        # Half a unit of the source's last digit.
        tolerance=5e-5,
        sources=(_JUPITER, _KEPLER, _ELEMENTS),
        setting=_setting(),
    ),
    Case(
        key="three_one",
        unit="au",
        # 5.2029 · (1/3)^(2/3) = 2.501 without Jupiter's mass, 2.500 with it; the source has 2.502.
        expected=lambda: 2.502,
        measured=lambda: engine.resonance_au(3, 1),
        # The source's list takes a slightly wider orbit for Jupiter: 0.06 % apart.
        tolerance=1e-3,
        sources=(_GAPS, _KEPLER),
        setting=_setting(),
    ),
    Case(
        key="two_one",
        unit="au",
        expected=lambda: 3.279,
        measured=lambda: engine.resonance_au(2, 1),
        # As at 3:1: 0.07 % apart.
        tolerance=1e-3,
        sources=(_GAPS, _KEPLER),
        setting=_setting(follow_au=3.28),
    ),
    Case(
        key="meetings",
        unit="°",
        # T_syn = T_J/(3 − 1), and in that time Jupiter goes 360°/2 on.
        expected=lambda: 360 / (3 - 1),
        measured=lambda: engine.figures(engine.Setup(), engine.begin(engine.Setup())).meeting_deg,
        # The body stands at 2.50 au, 0.0005 au inside the exact place: 179.92°.
        tolerance=1e-3,
        sources=(_SYNODIC,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="alone",
        unit="",
        # Two bodies alone: the ellipse stays, 0.15 for good.
        expected=lambda: 0.15,
        measured=lambda: _alone(engine.Setup(mass=0.0), 1000).e,
        # A thousand years of steps leave rounding only.
        tolerance=1e-9,
        sources=(_KEPLER,),
        derived=True,
        setting=_setting(mass=0.0),
    ),
    Case(
        key="mars",
        unit="",
        # a·(1 − e) = 1.52371·1.093394 = 1.6660 au at a = 2.5 au: e = 0.3336.
        expected=lambda: 1 - 1.52371034 * (1 + 0.0933941) / 2.5,
        measured=lambda: _alone(engine.Setup(), engine.RUN_YEARS).e,
        # Read every fifty years, so a little past it, and the long axis has moved by 0.0015 au: 0.33 % over.
        tolerance=0.01,
        sources=(_ELEMENTS, _WISDOM, _CLEARING),
        derived=True,
        setting=_setting(),
    ),
)
