"""The dune that walks, checked: two measured speeds and the slip face (sourced); the time a big dune takes to go its own
length, the chase of the start and the two dunes' volumes (derived).

There is no route: the page draws the browser port (``simulate/dunes.ts``), held to this engine by ``simulate/cases``; what
is measured here is the engine's own figure.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sand_dunes as engine

_CITE = "B. Andreotti, P. Claudin and S. Douady, “Selection of dune shapes and velocities. Part 1: Dynamics of sand, wind and "
_CITE += "barchans”, arXiv:cond-mat/0201103 (2002; European Physical Journal B 28, 321)"
_URL = "https://arxiv.org/abs/cond-mat/0201103"
_CITE_KOK = "J. F. Kok, E. J. R. Parteli, T. I. Michaels and D. Bou Karam, “The physics of wind-blown sand and dust”, "
_CITE_KOK += "arXiv:1201.4353 (2012; Reports on Progress in Physics 75, 106901)"
_URL_KOK = "https://arxiv.org/abs/1201.4353"

_POINTS = Source(
    cite=f"{_CITE}, figure 8 (the points read off the drawing)",
    url=_URL,
    quote="Solid lines correspond to the best fit of the data by a velocity of the form c = Q/(H0 + H). The fit is shown for "
    "the measurements in the Arequipa region (Finkel [3] and Hastenrath [6, 9])",
)
_FIT = Source(
    cite=f"{_CITE}, section 2.3",
    url=_URL,
    quote="Q, which is homogeneous to a volumic sand flux, is found to be approximately equal to 85 m2/year between 1955 and "
    "1958 and to 425 m2/year between 1958 and 1964, in southern Peru (figure 9). H0 is a cut-off height ranging from 1.8 m "
    "(Finkel 1955-58) to 10.9 m (Hastenrath 1958-64).",
)
_TURNOVER = Source(
    cite=f"{_CITE}, section 2.3",
    url=_URL,
    quote="we can construct the dune turnover time Tturnover as the time taken by the dune to travel over its own length",
)
_RANGE = Source(
    cite=f"{_CITE}, section 2.3",
    url=_URL,
    quote="Typically, a small dune, 3 m high, has a turnover time between 5 months and 2 years while it ranges from 6 years to "
    "25 years for a large dune, 15 m high.",
)
_LENGTHS = Source(
    cite=f"{_CITE}, section 2.1 (ρ for each metre of height)",
    url=_URL,
    quote="The best linear fits give ρW = 8.6 and ρL = 5.5 corresponding to the mean proportions of barchans near La Joya. "
    "[…] the coefficients L0 = 10.8 m and W0 = 8.8 m are comparable to the size of the smallest dunes.",
)
_SLIP = Source(
    cite=f"{_CITE_KOK}, section 3.1",
    url=_URL_KOK,
    quote="when the slope at the lee exceeds the angle of repose of the sand (~ 34°) the surface relaxes through avalanches "
    "and a slip face forms.",
)
_VOLUME = Source(
    cite=f"{_CITE_KOK}, section 3.1.6.1",
    url=_URL_KOK,
    quote="the barchan’s volume V scales with W3 with a constant of proportionality of about 0.017 (Durán et al. 2010)",
)
_MERGE = Source(
    cite=f"{_CITE_KOK}, section 3.2.1 (r: the small dune’s volume over the big one’s)",
    url=_URL_KOK,
    quote="The dunes merge if r < 7%.",
)
_COLLISION = Source(
    cite=f"{_CITE_KOK}, section 3.1.6.3",
    url=_URL_KOK,
    quote="Due to the scaling of dune velocity with the inverse of dune width, if a small barchan is migrating behind a larger "
    "one, a collision will occur.",
)


def _figures(**change: float | str) -> engine.ChaseFigures:
    return engine.figures(engine.Chase(**change))  # type: ignore[arg-type]


def _setting(**change: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the chase of the start and what the case changes."""
    start: dict[str, float | str] = {"wind": "finkel", "rear_m": 3.0, "front_m": 15.0}
    return {**start, **change}


def _face() -> float:
    """The slip face's angle, from the dune's height and how far the face reaches along the ground, degrees."""
    return math.degrees(math.atan2(3.0, engine.slip(3.0)))


CASES: tuple[Case, ...] = (
    Case(
        key="finkel",
        unit="m/a",
        expected=lambda: 18.1,
        measured=lambda: _figures().rear_speed,
        # A mean of many dunes read off a drawing against the line drawn through all of them.
        tolerance=0.05,
        sources=(_POINTS, _FIT),
        setting=_setting(),
    ),
    Case(
        key="hastenrath",
        unit="m/a",
        expected=lambda: 25.9,
        measured=lambda: _figures(wind="hastenrath", rear_m=5.0).rear_speed,
        # As above; these points scatter more, the furthest lies 19 % off the line.
        tolerance=0.05,
        sources=(_POINTS, _FIT),
        setting=_setting(wind="hastenrath", rear_m=5.0),
    ),
    Case(
        key="face",
        unit="°",
        expected=lambda: 34.0,
        measured=_face,
        # The angle itself is put in; its geometry comes out.
        tolerance=1e-9,
        sources=(_SLIP,),
        setting=_setting(),
    ),
    Case(
        key="turnover",
        unit="a",
        # (10.8 + 5.5·15) m over 85/(1.8 + 15) m a year: 18.44 years, inside the paper's 6 to 25.
        expected=lambda: 93.3 * 16.8 / 85,
        measured=lambda: _figures().front_turnover,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_TURNOVER, _LENGTHS, _FIT, _RANGE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="catch",
        unit="a",
        # 60 m at 85/4.8 − 85/16.8 = 12.65 m a year.
        expected=lambda: 60 / (85 / 4.8 - 85 / 16.8),
        measured=lambda: _figures().meets or math.nan,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_FIT, _COLLISION),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="volumes",
        unit="%",
        # Widths of 34.6 and 137.8 m, their ratio cubed.
        expected=lambda: 100 * (34.6 / 137.8) ** 3,
        measured=lambda: 100 * _figures().volumes,
        # The same cube by another hand.
        tolerance=1e-9,
        sources=(_VOLUME, _LENGTHS, _MERGE),
        derived=True,
        setting=_setting(),
    ),
)
