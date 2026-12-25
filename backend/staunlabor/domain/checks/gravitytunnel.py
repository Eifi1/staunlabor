"""Falling through the Earth, checked: the fall through an evenly dense Earth, against Wikipedia's 2530.30 seconds; the
fall along the diameter of the reference model's Earth, against A. R. Klotz's 38 minutes and 11 seconds; how deep the
straight tunnel from London to Paris goes, against Wikipedia's 2.4 km; the pull at the core's edge, against Klotz's
1.09 g; the speed in the middle, against that of a satellite skimming the ground (derived); and where the capsule is
after a quarter of an hour in the layered Earth, against its equation of motion stepped by Runge and Kutta (derived).

Klotz's equation (9), which writes the potential inside the Earth as ``G·M(r)/r``, is not used: it holds only outside a
ball. His fall times were stepped from his equations (1) and (6), which are sound.

The page has no time loop: the port (``simulate/gravitytunnel.ts``) is held to this engine by ``simulate/cases``; what
is measured here is the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gravity_tunnel as engine

_URL_TRAIN = "https://en.wikipedia.org/wiki/Gravity_train"
_URL_KLOTZ = "https://arxiv.org/abs/1308.1342"
_CITE_KLOTZ = (
    "A. R. Klotz, “The gravity tunnel in a non-uniform Earth”, Am. J. Phys. 83, 231 (2015), "
    "doi 10.1119/1.4898780, arXiv 1308.1342"
)

_EVEN = Source(
    cite="Wikipedia, “Gravity train”, §Mathematical considerations",
    url=_URL_TRAIN,
    quote="The travel time equals 2530.30 seconds (nearly 42.2 minutes, half the period of a low Earth orbit "
    "satellite), assuming Earth were a perfect sphere of uniform density.",
)
_PARIS = Source(
    cite="Wikipedia, “Gravity train”, §Mathematical considerations",
    url=_URL_TRAIN,
    quote="The straight line path between London and Paris would only require a maximum depth of 2.4 kilometres - well "
    "within the depths reached by deep mines. Such a tunnel would have an initial declination of 1.57 degrees.",
)
_DISTANCE = Source(
    cite="Wikipedia, “Gravity train”, §Mathematical considerations",
    url=_URL_TRAIN,
    quote="covering the distance between London and Paris (350 km) via a hypocycloidical path would require the "
    "creation of a hole 111,408 metres deep",
)
_LAYERED = Source(
    cite=f"{_CITE_KLOTZ}, §A",
    url=_URL_KLOTZ,
    quote="To the nearest second, the fall times are: PREM: 38 minutes 11 seconds; constant gravity: 38 minutes 0 "
    "seconds; uniform density: 42 minutes 12 seconds.",
)
_STRONGEST = Source(
    cite=f"{_CITE_KLOTZ}, introduction",
    url=_URL_KLOTZ,
    quote="Because of this sharp discontinuity in the density, the gravitational field strength actually increases "
    "below the surface, reaching a maximum of about 1.09 g, before decreasing in a roughly linear matter through the "
    "core to the center.",
)
_ORBIT = Source(
    cite=f"{_CITE_KLOTZ}, §A",
    url=_URL_KLOTZ,
    quote="The peak velocity at the center of the Earth is near 8 km/s, over thirty times the speed of a typical "
    "transatlantic aircraft. The period of oscillation and the peak velocity are the same for a circular orbit at "
    "Earth’s surface.",
)
_PREM = Source(
    cite="A. M. Dziewonski, D. L. Anderson, “Preliminary reference Earth model”, Phys. Earth Planet. Inter. 25, 297 "
    "(1981), doi 10.1016/0031-9201(81)90046-7, table I",
    url="https://doi.org/10.1016/0031-9201(81)90046-7",
    quote="Coefficients of the polynomials describing the Preliminary Reference Earth Model (PREM). The variable x is "
    "the normalized radius: x = r/a where a = 6371 km.",
)
_SHELLS = Source(
    cite="Wikipedia, “Gravity train”, §Mathematical derivation",
    url=_URL_TRAIN,
    quote="This is because underground at distance r from the center is like being on the surface of a planet of radius "
    "r, within a hollow sphere which contributes nothing.",
)

_OTHER_SIDE = engine.DISTANCE_KM[1]
_LONG = engine.Setup(9000.0, "layered")
_WATCHED_S = 900.0


def _stepped_km(setup: engine.Setup, seconds: float) -> float:
    """How far from the tunnel's middle the capsule is, stepped straight from ``s″ = −g(r)·s/r``, a second at a time; km,
    negative before the middle."""
    angle = setup.distance_km / engine.RADIUS_KM / 2
    nearest = engine.RADIUS_KM * math.cos(angle)

    def pull(s: float) -> float:
        r = math.hypot(nearest, s)
        return -engine.GROUND_MS2 / 1000 * engine.pull_g(min(r, engine.RADIUS_KM), setup.earth) * s / r

    s, v, dt = -engine.RADIUS_KM * math.sin(angle), 0.0, 1.0
    for _ in range(round(seconds / dt)):
        a1 = pull(s)
        a2 = pull(s + dt / 2 * v)
        a3 = pull(s + dt / 2 * v + dt * dt / 4 * a1)
        a4 = pull(s + dt * v + dt * dt / 2 * a2)
        s, v = s + dt * v + dt * dt / 6 * (a1 + a2 + a3), v + dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
    return s


def _setting(distance_km: float, earth: str) -> dict[str, float | str]:
    return {"distance_km": distance_km, "earth": earth}


CASES: tuple[Case, ...] = (
    Case(
        key="even",
        unit="s",
        # π·√(R/g) with G·M = 3.986004·10¹⁴ m³/s² and 6371 km: 2530.42 s.
        expected=lambda: 2530.30,
        measured=lambda: engine.figures(engine.Setup()).time_s,
        # A quarter of a second: the source does not say which g and R it took.
        tolerance=1e-4,
        sources=(_EVEN,),
        setting=_setting(9000.0, "uniform"),
    ),
    Case(
        key="layered",
        unit="s",
        # 2290.84 s.
        expected=lambda: 38 * 60 + 11.0,
        measured=lambda: engine.figures(engine.Setup(_OTHER_SIDE, "layered")).time_s,
        # The source rounds to a second and has the reference model's own g, half a thousandth smaller.
        tolerance=5e-4,
        sources=(_LAYERED, _PREM),
        setting=_setting(_OTHER_SIDE, "layered"),
    ),
    Case(
        key="paris",
        unit="km",
        # 6371·(1 − cos 1.574°) = 2.403 km.
        expected=lambda: 2.4,
        measured=lambda: engine.figures(engine.Setup(350.0)).deepest_km,
        # The source gives two digits.
        tolerance=5e-3,
        sources=(_PARIS, _DISTANCE),
        setting=_setting(350.0, "uniform"),
    ),
    Case(
        key="pull",
        unit="g",
        # 1.0883 at 3480 km from the middle.
        expected=lambda: 1.09,
        measured=lambda: engine.pull_g(3480.0, "layered"),
        # "about 1.09": rounded to a hundredth.
        tolerance=5e-3,
        sources=(_STRONGEST, _PREM),
        setting=_setting(_OTHER_SIDE, "layered"),
    ),
    Case(
        key="orbit",
        unit="km/s",
        # √(G·M/R) = 7.910 km/s.
        expected=lambda: math.sqrt(engine.GM / (1000 * engine.RADIUS_KM)) / 1000,
        measured=lambda: engine.figures(engine.Setup(_OTHER_SIDE)).top_speed_m_s / 1000,
        # The slider's end misses the middle by some 40 m.
        tolerance=1e-9,
        sources=(_ORBIT,),
        derived=True,
        setting=_setting(_OTHER_SIDE, "uniform"),
    ),
    Case(
        key="stepped",
        unit="km",
        # Runge and Kutta, a second a step, for a quarter of an hour.
        expected=lambda: _stepped_km(_LONG, _WATCHED_S),
        measured=lambda: engine.place(engine.trip(_LONG), _WATCHED_S) * engine.figures(_LONG).length_km / 2,
        # The page's table is read off straight between two steps of the phase.
        tolerance=1e-6,
        sources=(_SHELLS, _PREM),
        derived=True,
        setting=_setting(9000.0, "layered"),
    ),
)
