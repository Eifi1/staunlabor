"""The thrower who leans back, checked: how far a ball let go at 28 m/s and 42° flies, against the table in S. M. Brice's thesis;
the pull on the wire, against the peaks it works out from the ball's tracked path for five men and five women; how long four turns take, against Huang and others'
filmed throws by 26 women; how far the thrower's centre of mass is behind the common axis (derived from the wire's pull being the same at both
ends); and the lean that would hold the pull standing still (derived from the moments about the feet).

The task's references were written from memory. Wikipedia's "Hammer throw" gives the masses, the record and three to five turns, but no
speed and no force; those are from the thesis and two open papers. Dapena's papers of 1984 and 1986, which the thesis stands
on, were not read, nor Isele and Nixdorf's on the 2009 World Championships (no open text found).

The measured cases are loose on purpose: a flat circle of an assumed 1.7 m against averages of real, tilted throws.
There is no time loop: the page draws the browser port (``simulate/hammerthrow.ts``), held to this engine by ``simulate/cases``. The
expected values are worked by hand from the sources, never by the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hammer_throw as engine

_URL_THESIS = "https://researchonline.jcu.edu.au/36292/7/36292-brice-2014-thesis_complete.pdf"
_CITE_THESIS = (
    "S. M. Brice, “Biomechanical analysis of hammer throwing: assessment of speed development”, PhD thesis, "
    "James Cook University (2014)"
)
_CITE_HUANG = (
    "J. Huang, L. A. Peyré-Tartaruga, J. Lin, Y. Shi, W. Li, “Rotation of the hammer and performance in hammer throwing”, "
    "Frontiers in Bioengineering and Biotechnology 12 (2024)"
)
_CITE_REVIEW = "Castaldi and others, “Biomechanics of the Hammer Throw: Narrative Review”, Frontiers in Sports and Active Living 4 (2022)"

_TABLE = Source(
    cite=f"{_CITE_THESIS}, table 2.2 (28.0 m/s, 42.0°: 81.32)",
    url=_URL_THESIS,
    quote="Variation in ranges (in metres) calculated via equation (1.1) using release angles and speeds relevant to the "
    "hammer throw. Release height is set at 1.70 m.",
)
_RANGE = Source(
    cite=f"{_CITE_REVIEW}, on the ballistic aspects (before eq. 1)",
    url="https://doi.org/10.3389/fspor.2022.853536",
    quote="In the absence of air, the hammer follows a parabolic motion after it is released, the length of which depends on "
    "release height, release angle and release velocity",
)
_PEAKS = Source(
    cite=f"{_CITE_THESIS}, table 4.1 (male: 23.7 m/s, 2399 N; female: 24.1 m/s, 1376 N)",
    url=_URL_THESIS,
    quote="Gender averages of distance thrown, distance of best throw produced, release speed, peak cable force and peak force "
    "normalised for hammer weight in this study.",
)
_MASSES = Source(
    cite=f"{_CITE_THESIS}, chapter 4",
    url=_URL_THESIS,
    quote="where m is the mass of the hammer (7.26 kg for males; 4 kg for females)",
)
_CENTRE = Source(
    cite=f"{_CITE_THESIS}, §2.4.2, after Dapena (1986)",
    url=_URL_THESIS,
    quote="This force does not cause the thrower to translate forwards but rather provides a centripetal acceleration that "
    "keeps the thrower rotating in a roughly circular path about the centre of mass of the hammer-thrower system",
)
_FORCES = Source(
    cite=f"{_CITE_THESIS}, §2.4.2",
    url=_URL_THESIS,
    quote="gravity, a reaction force exerted by the ground on the thrower’s feet (ground reaction force) and a reaction force "
    "equal and opposite to the cable force (cable reaction force)",
)
_DURATIONS = Source(
    cite=f"{_CITE_HUANG}, table 2 (long throws, single and double support: 0.306 + 0.339, 0.251 + 0.265, 0.235 + 0.240, "
    "0.231 + 0.255 s)",
    url="https://doi.org/10.3389/fbioe.2024.1449465",
    quote="Duration in the single and double support phases for each rotation",
)

_G = 9.80665
_MEN_KG = 7.26
#: The four turns of the women's longer throws, 62.4 m on average, seconds.
_TURNS_S = (0.306 + 0.339, 0.251 + 0.265, 0.235 + 0.240, 0.231 + 0.255)


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {**asdict(engine.Throw()), **changed}


def _end(**changed: float | str) -> engine.HammerFigures:
    """The page's figures at the moment of letting go."""
    throw = engine.Throw(**changed)  # type: ignore[arg-type]
    return engine.figures(throw, throw.turns)


CASES: tuple[Case, ...] = (
    Case(
        key="flight",
        unit="m",
        expected=lambda: 81.32,
        measured=lambda: _end().range_m,
        # The table does not say which g it takes: 9.81 instead of 9.80665 already makes 3 cm.
        tolerance=1e-3,
        sources=(_TABLE, _RANGE),
        setting=_setting(),
    ),
    Case(
        key="men",
        unit="N",
        expected=lambda: 2399.0,
        measured=lambda: _end(release_ms=23.7, thrower_kg=106.0).pull_n,
        # An average peak of real throws, whose spread is 12 %; the ball's weight, 71 N, is left out.
        tolerance=0.05,
        sources=(_PEAKS, _MASSES),
        setting=_setting(release_ms=23.7, thrower_kg=106.0),
    ),
    Case(
        key="women",
        unit="N",
        expected=lambda: 1376.0,
        measured=lambda: _end(hammer="women", release_ms=24.1, thrower_kg=102.0).pull_n,
        # As the men's; here the spread is 5 %.
        tolerance=0.05,
        sources=(_PEAKS, _MASSES),
        setting=_setting(hammer="women", release_ms=24.1, thrower_kg=102.0),
    ),
    Case(
        key="time",
        unit="s",
        expected=lambda: sum(_TURNS_S),
        measured=lambda: _end(hammer="women", release_ms=24.4, thrower_kg=102.0).total_s,
        # Women's throws; the thrower's mass, which the time does not depend on, is Brice's women's.
        # The speed the turns begin with, and that the force stays the same, are the model's own.
        tolerance=0.1,
        sources=(_DURATIONS,),
        setting=_setting(hammer="women", release_ms=24.4, thrower_kg=102.0),
    ),
    Case(
        key="centre",
        unit="m",
        # The wire's pull at 28 m/s, turned into the circle of a thrower of 110 kg at the same rate of turning.
        expected=lambda: (_MEN_KG * 28.0**2 / 1.7) / (110.0 * (28.0 / 1.7) ** 2),
        measured=lambda: _end().back_m,
        tolerance=1e-9,
        sources=(_CENTRE, _FORCES),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="standing",
        unit="°",
        expected=lambda: math.degrees(math.atan2(_MEN_KG * 28.0**2 / 1.7, 110.0 * _G)),
        measured=lambda: _end().stand_deg,
        tolerance=1e-9,
        sources=(_FORCES, _MASSES),
        derived=True,
        setting=_setting(),
    ),
)
