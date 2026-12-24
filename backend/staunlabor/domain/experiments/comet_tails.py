"""Two tails, both away from the sun (the page ``comet``): a comet swings round
the sun, the light pushes its dust, the solar wind carries off its gas, and on
the way out the tails fly ahead of it.

**The comet** (:func:`comet_at`). Only the sun pulls. From the nearest point,
``q`` away and crosswise at ``√(GM·(1+e)/q)``, the path is Kepler's, and
:func:`fly` finds the place at any moment before or after.

**The dust** (:func:`grain_at`). Light thins out with the square of the distance,
as gravity does, so of the sun's pull on a grain the light takes away the same share
``β`` everywhere (Wikipedia, "Comet tail", §Dust tail structure). For a black ball
that throws nothing back, ``β = 3L/(16π·GM·c·ρ·s)`` (Krivov, arXiv:1003.5229, eq. 3, after Burns et al.
1979): 0.574 for a grain of radius 1 µm and density 1 g/cm³. The grain leaves the
comet at the comet's own velocity and from then on flies its own Kepler path
round a sun that pulls ``1 − β`` as hard. Many grains of one size that left one after
the other stand on a curve, the syndyne; it begins straight away from the sun
and hangs back along the path further out.

**The gas** (:func:`ion_way`). The solar wind blows straight out from the sun at
``w`` and carries the charged gas off. Seen from the comet, which flies at ``V``, it comes
from a little ahead: the tail lies along ``w − V`` (Brandt and Rothe, "The wind-sock
theory of comet tails", eq. 1, after Biermann 1951), at an angle ``ε`` behind the
line from the sun, ``tan ε = V_t/(w − V_r)`` (Li, Kim and Jewitt, AJ 166, 270, eq. 1).

**The flight in closed form** (:func:`fly`). One equation holds for ellipse, parabola and
hyperbola alike, which the grains need: they leave an ellipse for a hyperbola as soon
as the light is strong enough. It is Kepler's equation in the universal variable, with the
Stumpff functions; it rises all the way (its slope is the distance from the sun), so Newton's
steps, kept between two bounds, always find the one root.

**Chosen, not sourced**: the grains' density, 1000 kg/m³ as water's; that the tail
shown is the dust of the last 60 days, as much on every one of them; the ion tail's
drawn length.

**Left out**: how fast the gas throws the grains out, which makes the real tail broad;
how the comet's activity rises near the sun; that grains smaller than light's wavelength
feel less of it than ``β`` says; the wind's gusts, its turn with the sun and
the magnetic field that holds the ion tail together; the planets; the third dimension,
and with it how the tails look from the earth.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The sun's pull, au³/d² and m³/s²; its light, W (the IAU's nominal value); light's speed.
GM_AU3_D2 = 2.9591220828411951e-04
GM_M3_S2 = 1.32712440018e20
SUN_W = 3.828e26
LIGHT_M_S = 299_792_458.0
AU_KM = 149_597_870.7
DAY_S = 86_400.0

#: The nearest distance to the sun, au, and the eccentricity. Halley: JPL Horizons, the return of
#: 1986; Erasmus, C/2020 S3: Li, Kim and Jewitt (2023).
COMETS: dict[str, tuple[float, float]] = {"halley": (0.5871, 0.9673), "erasmus": (0.398, 0.998)}

#: The grains' density, kg/m³ (chosen).
GRAIN_KG_M3 = 1000.0
#: The dust shown left the comet within so many days (chosen).
DUST_D = 60.0

#: The bounds: days from the nearest point; a grain's radius, µm; the solar wind, km/s.
DAYS = (-80.0, 80.0)
GRAIN_UM = (1.0, 100.0)
WIND_KM_S = (80.0, 800.0)

#: Newton's steps at the most, and where they have settled.
STEPS = 200
SETTLED = 1e-13

Vector = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the comet, the day counted from its nearest point, the radius of the
    dust grains, µm, and the speed of the solar wind, km/s."""

    comet: str = "halley"
    day: float = 30.0
    grain_um: float = 2.0
    wind_km_s: float = 400.0

    def __post_init__(self) -> None:
        if self.comet not in COMETS:
            raise ValueError(f"the comet is one of {', '.join(COMETS)}")
        if not (math.isfinite(self.day) and DAYS[0] <= self.day <= DAYS[1]):
            raise ValueError("the day is at most 80 before or after the nearest point")
        if not (math.isfinite(self.grain_um) and GRAIN_UM[0] <= self.grain_um <= GRAIN_UM[1]):
            raise ValueError("a grain's radius is 1 to 100 µm")
        if not (math.isfinite(self.wind_km_s) and WIND_KM_S[0] <= self.wind_km_s <= WIND_KM_S[1]):
            raise ValueError("the solar wind blows at 80 to 800 km/s")


@dataclass(frozen=True)
class State:
    """A place from the sun, au, the comet's nearest point at ``(q, 0)``, and a velocity, au/d."""

    place: Vector
    velocity: Vector


@dataclass(frozen=True)
class CometFigures:
    """The comet's distance, au, and speed, km/s; the share of the sun's pull the light takes off the
    grain; how far each tail points behind the line from the sun, and its angle to the way the comet
    flies (0 straight ahead, 180 straight behind); how far off the oldest grain shown is, au."""

    r_au: float
    speed_km_s: float
    beta: float
    ion_lag_deg: float
    ion_flight_deg: float
    dust_lag_deg: float
    dust_flight_deg: float
    dust_au: float


def _stumpff(z: float) -> tuple[float, float]:
    """``(1 − cos √z)/z`` and ``(√z − sin √z)/√z³``, for ``z`` below naught with cosh and sinh;
    near naught by their series, where the closed forms lose their digits."""
    if abs(z) < 1e-2:
        return (
            1 / 2 - z / 24 + z**2 / 720 - z**3 / 40_320 + z**4 / 3_628_800,
            1 / 6 - z / 120 + z**2 / 5_040 - z**3 / 362_880 + z**4 / 39_916_800,
        )
    root = math.sqrt(abs(z))
    if z > 0:
        return (1 - math.cos(root)) / z, (root - math.sin(root)) / root**3
    return (math.cosh(root) - 1) / -z, (math.sinh(root) - root) / root**3


def fly(start: State, pull: float, days: float) -> State:
    """The state after ``days``, or before if negative, round a sun of ``pull`` au³/d²."""
    (x, y), (vx, vy) = start.place, start.velocity
    r0, root = math.hypot(x, y), math.sqrt(pull)
    outward = (x * vx + y * vy) / root
    # Two over the long axis: above naught an ellipse, below it a hyperbola.
    alpha = 2 / r0 - (vx**2 + vy**2) / pull
    s = root * days / r0
    low, high = (0.0, math.inf) if days >= 0 else (-math.inf, 0.0)
    for _ in range(STEPS):
        c2, c3 = _stumpff(alpha * s * s)
        off = r0 * s + outward * s * s * c2 + (1 - alpha * r0) * s**3 * c3 - root * days
        r = r0 + outward * s * (1 - alpha * s * s * c3) + (1 - alpha * r0) * s * s * c2
        low, high = (low, s) if off > 0 else (s, high)
        after = s - off / r
        if not low <= after <= high:
            after = (low + high) / 2 if math.isfinite(low + high) else 2 * s
        done = abs(after - s) <= SETTLED * max(1.0, abs(after))
        s = after
        if done:
            break
    c2, c3 = _stumpff(alpha * s * s)
    f, g = 1 - s * s * c2 / r0, days - s**3 * c3 / root
    px, py = f * x + g * vx, f * y + g * vy
    r = math.hypot(px, py)
    df, dg = root / (r * r0) * s * (alpha * s * s * c3 - 1), 1 - s * s * c2 / r
    return State((px, py), (df * x + dg * vx, df * y + dg * vy))


def comet_at(comet: str, day: float) -> State:
    """The comet ``day`` days after its nearest point."""
    q, e = COMETS[comet]
    return fly(State((q, 0.0), (0.0, math.sqrt(GM_AU3_D2 * (1 + e) / q))), GM_AU3_D2, day)


def light_share(grain_um: float) -> float:
    """``β``: the light's push on a black ball over the sun's pull on it, the same at every distance."""
    return 3 * SUN_W / (16 * math.pi * GM_M3_S2 * LIGHT_M_S * GRAIN_KG_M3 * grain_um * 1e-6)


def grain_at(comet: str, grain_um: float, left: float, day: float) -> Vector:
    """Where a grain is on ``day`` that left the comet on the day ``left``, at the comet's own velocity."""
    return fly(comet_at(comet, left), GM_AU3_D2 * (1 - light_share(grain_um)), day - left).place


def ion_way(state: State, wind_km_s: float) -> Vector:
    """``w − V``: the wind as it blows past the comet, km/s, and so the way of the ion tail."""
    (x, y), (vx, vy) = state.place, state.velocity
    r, unit = math.hypot(x, y), AU_KM / DAY_S
    return wind_km_s * x / r - vx * unit, wind_km_s * y / r - vy * unit


def _angle_deg(a: Vector, b: Vector) -> float:
    """From ``a`` round to ``b``, against the comet's sense of going round: behind is above naught."""
    return math.degrees(math.atan2(b[0] * a[1] - b[1] * a[0], a[0] * b[0] + a[1] * b[1]))


def figures(setup: Setup) -> CometFigures:
    now = comet_at(setup.comet, setup.day)
    oldest = grain_at(setup.comet, setup.grain_um, setup.day - DUST_D, setup.day)
    dust = (oldest[0] - now.place[0], oldest[1] - now.place[1])
    ion = ion_way(now, setup.wind_km_s)
    return CometFigures(
        r_au=math.hypot(*now.place),
        speed_km_s=math.hypot(*now.velocity) * AU_KM / DAY_S,
        beta=light_share(setup.grain_um),
        ion_lag_deg=_angle_deg(now.place, ion),
        ion_flight_deg=abs(_angle_deg(now.velocity, ion)),
        dust_lag_deg=_angle_deg(now.place, dust),
        dust_flight_deg=abs(_angle_deg(now.velocity, dust)),
        dust_au=math.hypot(*dust),
    )
