"""The stone that skips over water, checked: the least speed for a skip against Nagahiro and Hayakawa's own curve and
against the experiment of Clanet, Hersen and Bocquet, both read off the same figure; how long the spin holds the tilt,
against Bocquet's 38 touches; and, derived, the first hop and the speed the first touch costs, against a time loop of
another kind, and the speed at which the wet face just carries the weight.

The experiment's own paper (Nature 427, 29) was not read, only its abstract (Europe PMC); its measured speeds are the
squares in figure 3 of Nagahiro and Hayakawa. That figure stands in version 1 of their preprint; in the PDF arXiv serves
for version 2 the page with the equations is missing, though its source has them.

The page draws the browser port (``simulate/stoneskip.ts``), held to this engine by ``simulate/cases``; what is measured
here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import functools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stone_skipping as engine

_CITE = "S. Nagahiro, Y. Hayakawa, “A theoretical and numerical approach to ‘magic angle’ of stone skipping”, version 1"
_URL = "https://arxiv.org/abs/physics/0411125v1"
_BOCQUET = "L. Bocquet, “The physics of stone skipping”, Am. J. Phys. 71, 150 (2003), preprint"
_URL_BOCQUET = "https://arxiv.org/abs/physics/0210015"

_FIGURE = Source(
    cite=f"{_CITE}, figure 3",
    url=_URL,
    quote="A comparison of the skipping-stone domains obtained from the experiment ([1]), SPH and the ODE model. (i), "
    "The skipping-stone domain in the (v, φ) plane for a fixed θ = 20◦. … The solid lines of skipping domain under the "
    "criterion A in each graph are drawn numerically",
)
_CRITERION = Source(
    cite=f"{_CITE}, p. 2",
    url=_URL,
    quote="A straight forward criterion whether a stone skips or not would be the vertical position after the entry "
    "into water surface; if the stone could recover the position higher than the water level, one could say it skips "
    "( criterion A ).",
)
_FORCE = Source(
    cite=f"{_CITE}, equation 1",
    url=_URL,
    quote="Since the net force f to the stone from water is proportional to the area S of water-stone interface, we "
    "have f = −½ C_D S ρ (v · n)² n",
)
_MAGIC = Source(
    cite="C. Clanet, F. Hersen, L. Bocquet, “Secrets of successful stone-skipping”, Nature 427, 29 (2004), abstract",
    url="https://doi.org/10.1038/427029a",
    quote="By monitoring the collision of a spinning disc with water, we have discovered that an angle of about 20 "
    "degrees between the stone and the water's surface is optimal with respect to the throwing conditions and yields "
    "the maximum possible number of bounces.",
)
_SPIN = Source(
    cite=f"{_BOCQUET}, section VI.B",
    url=_URL_BOCQUET,
    quote="If we use the same numerical values as before, we obtain, for example, Nc ≃ 5 for a initial spin velocity "
    "φ0 = 5 rev/s and Nc = 38 (the world record) for φ0 = 14 rev/s. Note, however, that there is a quite large "
    "uncertainty of the numerical prefactors in the above estimate of Nc, and this estimate is merely qualitative and "
    "should not be taken literally.",
)
_HOP = Source(
    cite=f"{_BOCQUET}, section VI.A",
    url=_URL_BOCQUET,
    quote="The next collision will occur at a distance ∆X = 2Vx|Vz|/g.",
)
_AREA = Source(
    cite=f"{_BOCQUET}, equation 9",
    url=_URL_BOCQUET,
    quote="Sim(s) = R²[arccos(1 − s/R) − (1 − s/R)√(1 − (1 − s/R)²)], with s = |z|/ sin θ (the maximum immersed length) "
    "and R = a/2 as the radius of the stone.",
)
_WEIGHT = Source(
    cite=f"{_BOCQUET}, section IV.A",
    url=_URL_BOCQUET,
    quote="the lift force ½CρwV²a² has to balance the weight of the stone Mg in order for it to bounce.",
)

#: Read off figure 3 (i), from the drawing's own points in the preprint's source: the lowest point of the curve, m/s, at
#: 25.8 degrees of tilt; the experiment's square at 20 degrees.
CURVE_LOWEST_M_S = 3.126
MEASURED_M_S = 2.6
#: Bocquet's count at 14 turns a second, for his stone of 10 cm.
BOCQUET_TOUCHES = 38

#: The sources' numbers written out again: gravity, the pressure's coefficient, the disc's density over water's.
_G, _C, _SIGMA = 9.80665, 1.4, 2.7
_R, _D = 0.025, 0.00275
_PAGE = engine.Throw()


def _throw(throw: engine.Throw) -> engine.StoneskipFigures:
    return engine.figures(throw, engine.follow(throw))


@functools.cache
def _first_touch() -> tuple[float, float, float]:
    """The page's first touch by the midpoint rule in metres forward and up, steps of a microsecond: the speeds forward
    and up as it leaves the water, and how long it took."""
    s, c = math.sin(math.radians(20)), math.cos(math.radians(20))
    vx, vz = 12 * math.cos(math.radians(10)), -12 * math.sin(math.radians(10))
    z, t, dt = 0.0, 0.0, 1e-6

    def pull(z: float, vx: float, vz: float) -> tuple[float, float]:
        wet = min(2.0, max(0.0, -z / s / _R))
        area = _R**2 * (math.acos(1 - wet) - (1 - wet) * math.sqrt(1 - (1 - wet) ** 2))
        into = vz * c - vx * s
        a = _C * 1000 * area * into**2 / 2 / (_SIGMA * 1000 * math.pi * _R**2 * _D)
        return -a * s, a * c - _G

    while True:
        ax, az = pull(z, vx, vz)
        bx, bz = pull(z + vz * dt / 2, vx + ax * dt / 2, vz + az * dt / 2)
        z, vx, vz, t = z + (vz + az * dt / 2) * dt, vx + bx * dt, vz + bz * dt, t + dt
        if z >= 0:
            return vx, vz, t


def _hop() -> float:
    vx, vz, _ = _first_touch()
    return 2 * vx * vz / _G


def _braked() -> float:
    """The force stands at right angles to the face, so it brakes ``tan α`` for every newton it lifts."""
    _, vz, t = _first_touch()
    return math.tan(math.radians(20)) * (vz + 12 * math.sin(math.radians(10)) + _G * t)


def _setting(**changed: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's throw and what the case changes."""
    out: dict[str, float | str] = {
        "speed_m_s": 12.0,
        "down_deg": 10.0,
        "tilt_deg": 20.0,
        "diameter_m": 0.05,
        "thickness_m": 0.00275,
        "spin_hz": 14.0,
    }
    out.update(changed)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="valley",
        unit="m/s",
        expected=lambda: CURVE_LOWEST_M_S,
        measured=lambda: _throw(engine.Throw(3.5, 20.0, 26.0)).least_m_s or math.inf,
        # Two hundredths: a line read off a figure, and the disc's 5 cm are the page's reading of their experiment.
        tolerance=0.02,
        sources=(_FIGURE, _CRITERION, _FORCE),
        setting=_setting(speed_m_s=3.5, down_deg=20.0, tilt_deg=26.0),
    ),
    Case(
        key="magic",
        unit="m/s",
        expected=lambda: MEASURED_M_S,
        measured=lambda: _throw(engine.Throw(3.5, 20.0, 20.0)).least_m_s or math.inf,
        # A quarter: the model against a measurement; it needs 3.2 m/s where the experiment's disc needed 2.6.
        tolerance=0.25,
        sources=(_FIGURE, _MAGIC),
        setting=_setting(speed_m_s=3.5, down_deg=20.0),
    ),
    Case(
        key="spin",
        unit="",
        expected=lambda: BOCQUET_TOUCHES,
        measured=lambda: _throw(engine.Throw(diameter_m=0.1)).held_touches,
        # A twentieth: he rounds; 0.05 m · (2π · 14/s)² over 9.80665 m/s² is 39.5.
        tolerance=0.05,
        sources=(_SPIN,),
        setting=_setting(diameter_m=0.1),
    ),
    Case(
        key="carry",
        unit="m/s",
        # √(2 · 2.7 · 0.00275 m · 9.80665 m/s² / (1.4 · sin²20° · cos 20°)) = 0.973 m/s.
        expected=lambda: math.sqrt(
            2 * _SIGMA * _D * _G / (_C * math.sin(math.radians(20)) ** 2 * math.cos(math.radians(20)))
        ),
        measured=lambda: _throw(_PAGE).carry_m_s,
        tolerance=1e-9,
        sources=(_FORCE, _WEIGHT),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="hop",
        unit="m",
        expected=_hop,
        measured=lambda: _throw(_PAGE).first_hop_m or 0.0,
        # A ten-thousandth: two time loops of another kind, the page's at a tenth of a millisecond a step.
        tolerance=1e-4,
        sources=(_FORCE, _AREA, _HOP),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="brake",
        unit="m/s",
        expected=_braked,
        measured=lambda: _throw(_PAGE).lost_m_s or 0.0,
        # As the hop's.
        tolerance=1e-4,
        sources=(_FORCE,),
        derived=True,
        setting=_setting(),
    ),
)
