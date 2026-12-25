"""Falling through the Earth (the page ``gravitytunnel``): a straight tunnel between two places on the ground, the air
taken out, and a capsule let go in it.

**The pull inside** (:func:`pull_g`). A hollow ball of even walls does not pull what is inside it, so at a distance ``r``
from the middle only the mass further in counts: ``g(r) = G·m(r)/r²`` (Wikipedia, "Gravity train", "Shell theorem"). Two
Earths of the same radius and the same mass:

* ``uniform``: the same density everywhere. Then ``g(r) = g·r/R``, and every straight tunnel is a swing of the same
  length, half of it ``π·√(R/g)``: 42.2 minutes, whether it leads to the next town or to the other side.
* ``layered``: the density of the Preliminary Reference Earth Model (A. M. Dziewonski, D. L. Anderson, "Preliminary
  reference Earth model", Phys. Earth Planet. Inter. 25, 297, 1981, table I), as polynomials of ``r/R`` in ten
  shells, the outermost of them an ocean of 3 km. The pull does not fade on the way to the core, it grows to 1.09 of
  what it is on the ground. A. R. Klotz ("The gravity tunnel in a non-uniform Earth", Am. J. Phys. 83, 231, 2015,
  arXiv 1308.1342) stepped the fall through it: 38 minutes along the diameter, near 42 for a short tunnel.

**The fall** (:func:`trip`). The speed at a place follows from the height lost: ``v² = 2·∫ g dr`` from there up to the
ground, a sum of powers in each shell. The place in the tunnel is written ``s = −H·cos φ`` with half the tunnel's length
``H``: in the uniform Earth the phase ``φ`` runs evenly, as a satellite round the Earth does whose shadow on the tunnel the
capsule is. ``dt/dφ = H·sin φ/v`` stays finite at both ends, and :data:`STEPS` midpoints to the tunnel's middle give the time.

Both Earths take their mass from the measured ``G·M`` rather than from the table's densities (which give 5.974·10²⁴ kg
with the constant of gravitation of their day); only the table's shape is used.

Left out: the Earth's turning, which would press the capsule against the wall in every tunnel but the one from pole to
pole; its flattening; rubbing and air; the heat and the pressure, in which no tunnel would stay open.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

#: The mean radius, km (the reference model's "6371 km"), and the Earth's G·M, m³/s².
RADIUS_KM = 6371.0
GM = 3.986004418e14
#: The pull on the ground of both Earths, m/s².
GROUND_MS2 = GM / (1000 * RADIUS_KM) ** 2

EARTHS = ("uniform", "layered")
#: How far apart the tunnel's ends may be, km along the ground: the other side is half the way round, 20,015 km.
DISTANCE_KM = (100.0, 20015.0)

#: The reference model's shells: the outer radius, km, and the density, g/cm³, by powers of r/R.
SHELLS: tuple[tuple[float, tuple[float, float, float, float]], ...] = (
    (1221.5, (13.0885, 0.0, -8.8381, 0.0)),
    (3480.0, (12.5815, -1.2638, -3.6426, -5.5281)),
    (5701.0, (7.9565, -6.4761, 5.5283, -3.0807)),
    (5771.0, (5.3197, -1.4836, 0.0, 0.0)),
    (5971.0, (11.2494, -8.0298, 0.0, 0.0)),
    (6151.0, (7.1089, -3.8045, 0.0, 0.0)),
    (6346.6, (2.6910, 0.6924, 0.0, 0.0)),
    (6356.0, (2.900, 0.0, 0.0, 0.0)),
    (6368.0, (2.600, 0.0, 0.0, 0.0)),
    (6371.0, (1.020, 0.0, 0.0, 0.0)),
)
#: Steps of the phase from the tunnel's mouth to its middle.
STEPS = 720


@dataclass(frozen=True)
class Setup:
    """What the page sets: how far apart the tunnel's ends are along the ground, km, and which Earth it is dug in."""

    distance_km: float = 9000.0
    earth: str = "uniform"

    def __post_init__(self) -> None:
        low, high = DISTANCE_KM
        if not low <= self.distance_km <= high:
            raise ValueError(f"the distance, km, must be {low:g} to {high:g}")
        if self.earth not in EARTHS:
            raise ValueError("the Earth is uniform or layered")


@dataclass(frozen=True)
class Trip:
    """One fall from mouth to mouth: the seconds at which each step of the phase is reached, up to the middle; the second
    half is the first one backwards."""

    half_s: tuple[float, ...]
    time_s: float


@dataclass(frozen=True)
class TunnelFigures:
    """The page's numbers for one tunnel, and for the one through the middle of the same Earth."""

    angle_deg: float
    length_km: float
    deepest_km: float
    dip_deg: float
    time_s: float
    top_speed_m_s: float
    centre_time_s: float
    satellite_s: float


def _powers(c: tuple[float, float, float, float], x: float) -> tuple[float, float]:
    """A shell's polynomial, once summed to a mass and once more to the height lost, without the shell's constant."""
    mass = x * x * x * (c[0] / 3 + x * (c[1] / 4 + x * (c[2] / 5 + x * c[3] / 6)))
    height = x * x * (c[0] / 6 + x * (c[1] / 12 + x * (c[2] / 20 + x * c[3] / 30)))
    return mass, height


def _constants() -> tuple[tuple[float, tuple[float, float, float, float], float, float], ...]:
    """Each shell with its outer edge as a share of the radius, and what joins it to the shells further in: the mass and the
    height lost are the same on both sides of an edge."""
    out = []
    inner, mass, height = 0.0, 0.0, 0.0
    for outer_km, c in SHELLS:
        outer = outer_km / RADIUS_KM
        below, lost = _powers(c, inner)
        a = mass - below
        b = height - lost + (a / inner if inner > 0 else 0.0)
        out.append((outer, c, a, b))
        top, gone = _powers(c, outer)
        mass, height = a + top, b + gone - a / outer
        inner = outer
    return tuple(out)


_JOINED = _constants()


def _inside(x: float) -> tuple[float, float]:
    """The layered Earth at the share ``x`` of its radius, in the table's units: the mass further in, and the height lost
    from there down to the middle."""
    _, c, a, b = next((shell for shell in _JOINED if x <= shell[0]), _JOINED[-1])
    mass, height = _powers(c, x)
    return a + mass, b + height - (a / x if a != 0 else 0.0)


_WHOLE_MASS, _WHOLE_HEIGHT = _inside(1.0)


def pull_g(radius_km: float, earth: str) -> float:
    """The pull at a distance from the middle, as a share of the pull on the ground."""
    x = radius_km / RADIUS_KM
    if earth == "uniform" or x == 0:
        return x
    return _inside(x)[0] / _WHOLE_MASS / (x * x)


def _height_lost(x: float, earth: str) -> float:
    """``∫ g dr`` from the share ``x`` of the radius up to the ground, in units of ``g·R``."""
    if earth == "uniform":
        return (1 - x * x) / 2
    return (_WHOLE_HEIGHT - _inside(x)[1]) / _WHOLE_MASS


def trip(setup: Setup) -> Trip:
    """The fall through the tunnel, stepped evenly in the phase."""
    half = math.sin(setup.distance_km / RADIUS_KM / 2)
    unit = math.sqrt(1000 * RADIUS_KM / GROUND_MS2)
    step = math.pi / 2 / STEPS
    seconds = [0.0]
    for i in range(STEPS):
        across = half * math.sin((i + 0.5) * step)
        lost = _height_lost(math.sqrt(1 - across * across), setup.earth)
        seconds.append(seconds[-1] + step * unit * across / math.sqrt(2 * lost))
    return Trip(tuple(seconds), 2 * seconds[-1])


def place(fall: Trip, t: float) -> float:
    """Where the capsule is after ``t`` seconds: −1 at the mouth it was let go in, 0 in the middle, 1 at the other mouth."""
    now = min(max(t, 0.0), fall.time_s)
    back = now > fall.time_s / 2
    left = fall.time_s - now if back else now
    i = min(bisect_right(fall.half_s, left) - 1, STEPS - 1)
    share = (left - fall.half_s[i]) / (fall.half_s[i + 1] - fall.half_s[i])
    along = -math.cos((i + share) * math.pi / 2 / STEPS)
    return -along if back else along


def figures(setup: Setup) -> TunnelFigures:
    """The page's numbers."""
    angle = setup.distance_km / RADIUS_KM
    nearest = math.cos(angle / 2)
    return TunnelFigures(
        angle_deg=math.degrees(angle),
        length_km=2 * RADIUS_KM * math.sin(angle / 2),
        deepest_km=RADIUS_KM * (1 - nearest),
        dip_deg=math.degrees(angle / 2),
        time_s=trip(setup).time_s,
        top_speed_m_s=math.sqrt(2 * _height_lost(nearest, setup.earth) * GM / (1000 * RADIUS_KM)),
        centre_time_s=trip(Setup(DISTANCE_KM[1], setup.earth)).time_s,
        satellite_s=math.pi * math.sqrt(1000 * RADIUS_KM / GROUND_MS2),
    )
