"""The satellite that lay down, checked: the tumble's period of 7 seconds in James Van Allen's laboratory journal
against the reported spin over the reported ratio of the moments; Explorer III's cone, twice as wide after about a
day; the moments of a cylinder as high as wide (English Wikipedia); and, derived, the energy left when Explorer I
lies, the energy at half way from Likins' equation (8), and the drift against the equation of Bloch, Krishnaprasad,
Marsden and Ratiu stepped here with its spinning and precession left in.

Peter Likins' report of 1966 (JPL TR 32-860) was read in NASA's scan, Van Allen's journal in the Internet Archive's
copy of the University of Iowa's transcription, whose own server did not answer on 2026-12-24. Bracewell and
Garriott's paper in *Nature* (182, 760, 1958) was not read. That Explorer I was at 60° within about 90 minutes is no
check: the page's leak is chosen for it. Explorer III's day is half a check: its leak comes from the same sentence, so
only the shape of the growth is tried; its full week to 60° the model misses (3.3 days).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import major_axis as engine

_URL_LIKINS = "https://ntrs.nasa.gov/api/citations/19660020833/downloads/19660020833.pdf"
_CITE_LIKINS = (
    "P. W. Likins, “Effects of Energy Dissipation on the Free Body Motions of Spacecraft”, JPL Technical Report "
    "32-860 (1966)"
)
_URL_BKMR = "https://robotics.umd.edu/~krishna/images/bkmr_2.pdf"

_JOURNAL = Source(
    cite="J. A. Van Allen, laboratory journal, 6 March 1958, p. 1, a call from W. H. Pickering (University of Iowa, "
    "DIY History; the Internet Archive's copy)",
    url="https://web.archive.org/web/2023/https://diyhistory.lib.uiowa.edu/transcribe/4352/127581",
    quote="Explorer I now fairly well established to be tumbling with a 7 second period. Started off with pure axial "
    "spin, “very soon” went into flat spin or tumble and has continued on with very constant rate.",
)
_INJECTED = Source(
    cite=f"{_CITE_LIKINS}, Appendix A, p. 47",
    url=_URL_LIKINS,
    quote="Explorer I was injected into orbit with a nominal motion of simple rotation (at about eleven rev/sec) about "
    "an inertially fixed axis of body symmetry, and within the period of an orbit (about 90 min) this axis was "
    "observed to be precessing on a cone with half-angle of approximately 60 deg.",
)
_RATIO = Source(
    cite=f"{_CITE_LIKINS}, Appendix A, p. 47",
    url=_URL_LIKINS,
    quote="The “terminal” motion of Explorer I was thus rotation about the axis of maximum moment of inertia. (The "
    "ratio of moments of inertia, transverse to axial, was about 75 for the early Explorers.)",
)
_THIRD = Source(
    cite=f"{_CITE_LIKINS}, Appendix A, p. 47",
    url=_URL_LIKINS,
    quote="upon injection into orbit the spin axis of Explorer III was precessing on a cone of half-angle less than "
    "10 deg, and this figure doubled in about a day's time. It was a full week before this angle reached the 60-deg "
    "magnitude attained by Explorer I in one orbit.",
)
_EIGHT = Source(
    cite=f"{_CITE_LIKINS}, §IV.A, eq. (8)",
    url=_URL_LIKINS,
    quote="For the symmetric case, with I₁ = I₂ … the result is sin²θ = I₁(2I₃T − H²)/(H²(I₃ − I₁)) for all points on "
    "a polhode, and θ is always the angle between the axis of symmetry and the angular momentum line.",
)
_ENDS = Source(
    cite="Wikipedia, “Tennis racket theorem”, §Geometric analysis",
    url="https://en.wikipedia.org/wiki/Tennis_racket_theorem",
    quote="The energy ellipsoid first intersects the momentum ellipsoid when 2E=L²/I₃, at the points (0,0,±L/I₃). This "
    "is when the body rotates around its axis with the largest moment of inertia. … The energy ellipsoid last "
    "intersects the momentum ellipsoid when 2E=L²/I₁, at the points (±L/I₁,0,0). This is when the body rotates around "
    "its axis with the smallest moment of inertia.",
)
_CYLINDER = Source(
    cite="Wikipedia, “List of moments of inertia”, §Moments of inertia",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid cylinder of radius r, height h and mass m. I_z = ½mr², I_x = I_y = (1/12)m(3r² + h²)",
)
_BRACKET = Source(
    cite="A. Bloch, P. S. Krishnaprasad, J. E. Marsden, T. S. Ratiu, “The Euler-Poincaré equations and double bracket "
    "dissipation”, Commun. Math. Phys. 175, 1 (1996), §2, eq. (2.2)",
    url=_URL_BKMR,
    quote="Now we modify the equations by adding a term cubic in the angular velocity: Ṁ = M × Ω + αM × (M × Ω), "
    "(2.2) where α is a positive constant.",
)

#: The cylinder with the reported ratio 75: ½ + ⅔·(h/d)² = 75.
_SLENDER_75 = math.sqrt(1.5 * 74.5)
#: The derived drift's body, twice as long as wide, and its run: an hour, a tilt that doubles in ln 2/0.05 minutes.
_ALPHA, _RUN_MIN = 0.05, 60.0


def _figures(**setting: float) -> engine.ExplorerFigures:
    return engine.figures(engine.Setup(**setting))


def _lying() -> float:
    """``(L²/2I_t)/E₀`` with 75 for the ratio, the start 0.1° off: in per cent."""
    first = math.radians(0.1)
    return 100 / 75 / (math.cos(first) ** 2 + math.sin(first) ** 2 / 75)


def _halfway() -> float:
    """Likins' (8) at ``θ = 45°``, solved for ``2·I₃·T/H²``: the energy over the one of spinning upright, and that
    over the start's at 0.1°, in per cent."""

    def over_upright(sin_squared: float) -> float:
        return 1 + sin_squared * (1 - 75) / 75

    return 100 * over_upright(0.5) / over_upright(math.sin(math.radians(0.1)) ** 2)


def _halfway_min() -> float:
    """When ``tan θ`` has grown from ``tan 0.1°`` to 1."""
    return -math.log(math.tan(math.radians(0.1))) / (math.log(2) / 13.4 * (1 - 1 / 75))


def _stepped_deg() -> float:
    """Eq. (2.2) for the body twice as long as wide, ``I_a = 1``, ``|M| = 1``, stepped by Runge and Kutta with a
    minute for the unit of time: the tilt of its length from ``M`` after an hour, from 1°."""
    across = 0.5 + 2 * 2.0**2 / 3

    def cross(a: tuple[float, ...], b: tuple[float, ...]) -> tuple[float, ...]:
        return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

    def rate(m: tuple[float, ...]) -> tuple[float, ...]:
        turn = cross(m, (m[0] / across, m[1] / across, m[2]))
        lost = cross(m, turn)
        return tuple(turn[i] + _ALPHA * lost[i] for i in range(3))

    def ahead(m: tuple[float, ...], k: tuple[float, ...], h: float) -> tuple[float, ...]:
        return tuple(m[i] + h * k[i] for i in range(3))

    steps = 6000
    h = _RUN_MIN / steps
    m: tuple[float, ...] = (math.sin(math.radians(1.0)), 0.0, math.cos(math.radians(1.0)))
    for _ in range(steps):
        a = rate(m)
        b = rate(ahead(m, a, h / 2))
        c = rate(ahead(m, b, h / 2))
        d = rate(ahead(m, c, h))
        m = tuple(m[i] + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) for i in range(3))
    return math.degrees(math.atan2(math.hypot(m[0], m[1]), m[2]))


_PAGE = {"slender": 10.57, "spin_hz": 11.0, "tilt_deg": 1.0, "doubles_min": 13.4, "minutes": 150.0}
_THIRD_SET = {"slender": 10.57, "spin_hz": 11.0, "tilt_deg": 10.0, "doubles_min": 1440.0, "minutes": 1440.0}
_SQUARE = {"slender": 1.0, "spin_hz": 11.0, "tilt_deg": 1.0, "doubles_min": 13.4, "minutes": 0.0}
_LYING = {"slender": _SLENDER_75, "spin_hz": 11.0, "tilt_deg": 0.1, "doubles_min": 13.4, "minutes": 1000.0}
_HALF = {**_LYING, "minutes": _halfway_min()}
_DRIFT = {"slender": 2.0, "spin_hz": 11.0, "tilt_deg": 1.0, "doubles_min": math.log(2) / _ALPHA, "minutes": _RUN_MIN}

CASES: tuple[Case, ...] = (
    Case(
        key="tumble",
        unit="s",
        expected=lambda: 7.0,
        measured=lambda: _figures(**_PAGE).round_s,
        # 6.8 s: the journal has one figure, the report "about eleven" turns and "about 75".
        tolerance=0.05,
        sources=(_JOURNAL, _INJECTED, _RATIO),
        setting=_PAGE,
    ),
    Case(
        key="day",
        unit="°",
        expected=lambda: 20.0,
        measured=lambda: _figures(**_THIRD_SET).tilt_deg,
        # 19.3°: the leak, from the same sentence, is a small tilt's doubling in a day, and 10° is no longer quite small.
        tolerance=0.05,
        sources=(_THIRD,),
        setting=_THIRD_SET,
    ),
    Case(
        key="square",
        unit="",
        expected=lambda: (3 + 4) / 12 / 0.5,
        measured=lambda: _figures(**_SQUARE).ratio,
        tolerance=1e-12,
        sources=(_CYLINDER,),
        setting=_SQUARE,
    ),
    Case(
        key="lying",
        unit="%",
        expected=_lying,
        measured=lambda: 100 * _figures(**_LYING).energy_left,
        tolerance=1e-9,
        sources=(_ENDS, _RATIO),
        derived=True,
        setting=_LYING,
    ),
    Case(
        key="halfway",
        unit="%",
        expected=_halfway,
        measured=lambda: 100 * _figures(**_HALF).energy_left,
        tolerance=1e-9,
        sources=(_EIGHT, _RATIO),
        derived=True,
        setting=_HALF,
    ),
    Case(
        key="drift",
        unit="°",
        expected=_stepped_deg,
        measured=lambda: _figures(**_DRIFT).tilt_deg,
        tolerance=1e-6,
        sources=(_BRACKET,),
        derived=True,
        setting=_DRIFT,
    ),
)
