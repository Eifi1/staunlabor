"""How fast rain falls (the page ``raindrop``): a drop of water let go from rest
in still air, its weight against the air's drag, which grows as it speeds up
until the two are equal; from there on it falls no faster, however high it
came from.

**The model** is J. H. van Boxel's ("Numerical model for the fall speed of
raindrops in a rainfall simulator", Workshop on wind and water erosion, Ghent
1997, pp. 77–85), its equations (1) to (6). The weight is ``g·ρw·π·d³/6``. The
drag starts from Stokes's ``3π·d·µ·V``, exact for a small ball in slow, smooth
flow, and carries two factors (:func:`stirring`, :func:`flattening`):

* ``C_t = 1 + 0.16·Re^(2/3)``, ``Re = ρa·V·d/µ``: the air behind a larger or
  faster drop no longer closes smoothly;
* ``C_d = 1 + a·(We + b)^c − a·b^c``, ``We = ρa·V²·d/σ``, ``a = 0.013``,
  ``b = 2.28``, ``c = 2.12``: the oncoming air presses a large drop flat, and it
  stands more broadly in the way. He fitted the three numbers to the speeds
  R. Gunn and G. D. Kinzer measured in 1949, so above a millimetre or so the
  agreement with them is a fit, not a prediction. They make up for ``C_t`` as well, which is too small for a
  large ball: without ``C_d`` a 5 mm drop would reach 56 km/h, a rigid ball about 42, so the model without its
  second factor is not a drop kept round.

``d`` is the diameter of a ball of the same water. His ``µ`` and ``σ`` are
taken; he does not state ``ρa``, here the 1.2041 kg/m³ of dry air at 20 °C and
101.325 kPa (Wikipedia, "Density of air"), nor ``g`` and ``ρw``, 9.81 m/s² and
1000 kg/m³.

**The fall** (:func:`fall`): ``dV/dt = g − (drag)/(mass)``, ``dz/dt = V`` from
rest by classical Runge–Kutta in steps of a fiftieth of ``τ = V_end/g``, twenty
``τ`` long; by then the drop falls at its end speed to better than one part in
a hundred million, and the rest of the way is a straight line. **The end speed**
(:func:`end_ms`) comes on its own from halving, between naught and Stokes's
speed, which the real one never passes.

**The shape** (:func:`axis_ratio`) at the end speed: a spheroid, as high to as
broad as A. E. Green's balance of surface tension and pressure gives (1975, in
K. Loftus and R. D. Wordsworth, "The Physics of Falling Raindrops in Diverse
Planetary Atmospheres", 2021, eq. (2)). It is only drawn: the drag above
brings its own flattening.

**Left out**: wind and updraughts; the thinner air aloft (the air is the
ground's all the way); evaporation, collisions and breaking up on the way; the
wobbling of large drops; the air's lift on the drop, an eight-hundredth of its
weight; a real large drop's flat underside (the spheroid is alike above and
below).
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import dataclass

G = 9.81
WATER_KG_M3 = 1000.0
AIR_KG_M3 = 1.2041
AIR_PA_S = 18e-6
SURFACE_N_M = 0.073
#: Van Boxel's (2) and (3).
STIR = 0.16
FLAT_A = 0.013
FLAT_B = 2.28
FLAT_C = 2.12
#: What the page can ask: a cloud's fine droplet to where drops tend to break up, a table's edge to a high cloud.
LEAST_M = 1e-5
MOST_M = 6e-3
LOWEST_M = 0.5
HIGHEST_M = 5000.0
#: A cloud droplet, 10 µm in radius (geo.libretexts.org, "Cloud Droplets").
CLOUD_DROPLET_M = 2e-5
#: "Near its end speed": van Boxel's 95 %.
NEARLY = 0.95
STEPS_PER_TAU = 50
TAUS = 20
#: Gunn and Kinzer's 1949 measurements, diameter in mm and speed in cm/s, as A. N. Dingle's report
#: (University of Michigan, COO-1407-38, 1970) prints them in its tables 7a and 7b.
MEASURED: tuple[tuple[float, float], ...] = (
    (0.1, 27.0),
    (0.2, 72.0),
    (0.3, 117.0),
    (0.4, 162.0),
    (0.5, 206.0),
    (0.6, 247.0),
    (0.7, 287.0),
    (0.8, 327.0),
    (0.9, 367.0),
    (1.0, 403.0),
    (1.2, 464.0),
    (1.4, 517.0),
    (1.6, 565.0),
    (1.8, 609.0),
    (2.0, 649.0),
    (2.2, 690.0),
    (2.4, 727.0),
    (2.6, 757.0),
    (2.8, 782.0),
    (3.0, 806.0),
    (3.2, 826.0),
    (3.4, 844.0),
    (3.6, 860.0),
    (3.8, 872.0),
    (4.0, 883.0),
    (4.2, 892.0),
    (4.4, 898.0),
    (4.6, 903.0),
    (4.8, 907.0),
    (5.0, 909.0),
    (5.2, 912.0),
    (5.4, 914.0),
    (5.6, 916.0),
    (5.8, 917.0),
)


@dataclass(frozen=True)
class Drop:
    """What the visitor sets: how big the drop is, as a ball of the same water,
    and how high above the ground it is let go."""

    diameter_m: float = 0.002
    height_m: float = 2000.0

    def __post_init__(self) -> None:
        _drop_ok(self.diameter_m)
        if not (math.isfinite(self.height_m) and LOWEST_M <= self.height_m <= HIGHEST_M):
            raise ValueError(f"the drop falls {LOWEST_M:g} to {HIGHEST_M:g} m")


@dataclass(frozen=True)
class Fall:
    """A drop's way from rest: its speed and the depth fallen every ``step_s``,
    and the speed it falls on with after the last of them."""

    step_s: float
    end_ms: float
    speeds: tuple[float, ...]
    depths: tuple[float, ...]


@dataclass(frozen=True)
class RaindropFigures:
    """What the page shows: the speed at the ground, the end speed and how soon
    it is nearly reached; the same fall without air; the shape at the end speed;
    the drop's mass and how many cloud droplets it is made of."""

    ground_ms: float
    end_ms: float
    fall_s: float
    nearly_m: float
    nearly_s: float
    bare_ms: float
    bare_s: float
    axis_ratio: float
    mass_kg: float
    droplets: float


def _drop_ok(d: float) -> None:
    if not (math.isfinite(d) and LEAST_M <= d <= MOST_M):
        raise ValueError(f"a drop is {LEAST_M * 1000:g} to {MOST_M * 1000:g} mm across")


def reynolds(d: float, v: float) -> float:
    return AIR_KG_M3 * v * d / AIR_PA_S


def weber(d: float, v: float) -> float:
    return AIR_KG_M3 * v * v * d / SURFACE_N_M


def stirring(re: float) -> float:
    """Van Boxel's (2): how many times Stokes's drag the unsmooth flow makes it."""
    return 1 + STIR * re ** (2 / 3)


def flattening(we: float) -> float:
    """Van Boxel's (3): how many times more again for a drop pressed flat."""
    return 1 + FLAT_A * (we + FLAT_B) ** FLAT_C - FLAT_A * FLAT_B**FLAT_C


def braking(d: float, v: float, flat: bool = True) -> float:
    """The drag on a drop, m/s² of its own mass; without ``flat`` the model lacks its second factor."""
    shape = flattening(weber(d, v)) if flat else 1.0
    return 18 * AIR_PA_S * v * stirring(reynolds(d, v)) * shape / (WATER_KG_M3 * d * d)


def stokes_ms(d: float) -> float:
    """Van Boxel's (1), the end speed in slow, smooth flow alone."""
    return WATER_KG_M3 * G * d * d / (18 * AIR_PA_S)


def end_ms(d: float, flat: bool = True) -> float:
    """The speed at which the drag is the weight, by a hundred halvings; the
    drag is never less than Stokes's, so the speed never more than his."""
    _drop_ok(d)
    low, high = 0.0, stokes_ms(d)
    for _ in range(100):
        middle = (low + high) / 2
        if braking(d, middle, flat) < G:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def fall(d: float) -> Fall:
    """The drop let go from rest, :data:`TAUS` times ``τ = V_end/g`` long."""
    end = end_ms(d)
    h = end / G / STEPS_PER_TAU
    v = z = 0.0
    speeds, depths = [v], [z]
    for _ in range(STEPS_PER_TAU * TAUS):
        a = G - braking(d, v)
        b = G - braking(d, v + h / 2 * a)
        c = G - braking(d, v + h / 2 * b)
        e = G - braking(d, v + h * c)
        z += h * v + h * h / 6 * (a + b + c)
        v += h / 6 * (a + 2 * b + 2 * c + e)
        speeds.append(v)
        depths.append(z)
    return Fall(step_s=h, end_ms=end, speeds=tuple(speeds), depths=tuple(depths))


def state_at(way: Fall, t: float) -> tuple[float, float]:
    """The speed and the depth fallen ``t`` seconds after the start, straight
    between two steps and at the end speed after the last."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the clock starts at naught")
    last = len(way.speeds) - 1
    at = t / way.step_s
    if at >= last:
        return way.end_ms, way.depths[last] + way.end_ms * (t - last * way.step_s)
    i = math.floor(at)
    f = at - i
    v = way.speeds[i] + f * (way.speeds[i + 1] - way.speeds[i])
    return v, way.depths[i] + f * (way.depths[i + 1] - way.depths[i])


def time_to(way: Fall, depth: float) -> float:
    """When the drop has fallen ``depth`` metres."""
    if not (math.isfinite(depth) and depth >= 0):
        raise ValueError("a drop falls down, not up")
    last = len(way.depths) - 1
    if depth >= way.depths[last]:
        return last * way.step_s + (depth - way.depths[last]) / way.end_ms
    i = bisect_right(way.depths, depth) - 1
    return (i + (depth - way.depths[i]) / (way.depths[i + 1] - way.depths[i])) * way.step_s


def nearly(way: Fall) -> tuple[float, float]:
    """After how many seconds and metres the drop falls at 95 % of its end speed."""
    wanted = NEARLY * way.end_ms
    i = bisect_right(way.speeds, wanted) - 1
    t = (i + (wanted - way.speeds[i]) / (way.speeds[i + 1] - way.speeds[i])) * way.step_s
    return t, state_at(way, t)[1]


def bare_ms(depth: float) -> float:
    """The speed after ``depth`` metres without any air, ``√(2gh)``."""
    return math.sqrt(2 * G * depth)


def bare_s(depth: float) -> float:
    return math.sqrt(2 * depth / G)


def axis_ratio(d: float) -> float:
    """How high to how broad the drop is at its end speed: Green's radius as a
    function of the ratio, turned round by a hundred halvings."""
    _drop_ok(d)
    length = math.sqrt(SURFACE_N_M / (G * (WATER_KG_M3 - AIR_KG_M3)))
    low, high = 0.1, 1.0
    for _ in range(100):
        x = (low + high) / 2
        # The bracket is naught for a ball; a rounding error may put it a hair under.
        under = max(0.0, x**-2 - 2 * x ** (-1 / 3) + 1)
        if length * x ** (-1 / 6) * math.sqrt(under) > d / 2:
            low = x
        else:
            high = x
    return (low + high) / 2


def mass_kg(d: float) -> float:
    return WATER_KG_M3 * math.pi * d**3 / 6


def droplets(d: float) -> float:
    """How many cloud droplets of 20 µm hold as much water."""
    return (d / CLOUD_DROPLET_M) ** 3


def figures(drop: Drop) -> RaindropFigures:
    d, h = drop.diameter_m, drop.height_m
    way = fall(d)
    lands_s = time_to(way, h)
    ground = state_at(way, lands_s)[0]
    soon_s, soon_m = nearly(way)
    return RaindropFigures(
        ground_ms=ground,
        end_ms=way.end_ms,
        fall_s=lands_s,
        nearly_m=soon_m,
        nearly_s=soon_s,
        bare_ms=bare_ms(h),
        bare_s=bare_s(h),
        axis_ratio=axis_ratio(d),
        mass_kg=mass_kg(d),
        droplets=droplets(d),
    )
