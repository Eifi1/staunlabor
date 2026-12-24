"""The stars that are too fast: the rotation curve of the galaxy NGC 3198, what its stars and gas can hold on
their paths, and the halo of dark matter that would hold the rest.

The page (``darkmatter``) shows the galaxy from above. Gas and stars go round at measured speeds; beside them run
the speeds a model allows. The reader makes the stars heavier, adds a halo nobody sees, or changes the law of
gravity, and compares with the measurement.

**The measurement** (:data:`RINGS`). 43 distances from the galaxy's centre with the speed measured there, its
random error, and the speeds the gas alone and the disc of stars alone would hold: the rows of NGC 3198 in the table
"Mass Models" of SPARC (F. Lelli, S. S. McGaugh, J. M. Schombert, "SPARC: Mass Models for 175 Disk Galaxies with
Spitzer Photometry and Accurate Rotation Curves", AJ 152, 157, 2016; astroweb.cwru.edu/SPARC). The disc's speeds
are given for one solar mass per solar luminosity at 3.6 µm; the galaxy has no bulge in the table. The gas counts
its helium. The table's gas speed is negative where the gas farther out pulls more strongly than that inside.

**What is seen** (:func:`seen_squared`): ``V_bar² = |V_gas|·V_gas + Υ·|V_disk|·V_disk`` (the paper's equation 2),
``Υ`` the stars' mass per light. The paper takes 0.5 and says that the scale is uncertain by a factor of about 3.

**The weight** (:func:`mass_gsun`): ``M = v²·r/G``, the mass that holds a circular path if it lies in a ball round
the centre. For the halo, a ball, that is exact; for a flat disc it is a comparison.

**The halo** (:func:`halo_km_s`): the pseudo-isothermal one, ``ρ = ρ₀/(1 + (r/r_c)²)``, whose mass is
``4π·ρ₀·r_c³·(x − arctan x)`` with ``x = r/r_c`` (P. Li et al., ApJS 247, 31, 2020, equations 2 and 3), so
``V² = V∞²·(1 − arctan(x)/x)`` with ``V∞² = 4πG·ρ₀·r_c²``. :func:`fit` finds the halo that misses least, on the
sliders' steps.

**Another law** (:func:`law_km_s`): no halo, but ``g = g_bar/(1 − e^(−√(g_bar/g†)))`` with ``g† = 1.20·10⁻¹⁰ m/s²``
(S. S. McGaugh, F. Lelli, J. M. Schombert, PRL 117, 201101, 2016, equation 4), a relation found in 153 galaxies of
SPARC. Read here as if it were gravity's law, as modified Newtonian
dynamics does; the paper itself gives it as a description of the data.

**What it leaves out.** The errors of the distance (13.8 ± 1.4 Mpc) and of the tilt (73° ± 3°), which move all rings
together; that gas also moves up, down and outwards; the spiral arms and the bar; other shapes of halo, of which
several fit about as well. What the dark matter is, nobody knows.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Mode = Literal["seen", "halo", "law"]
MODES: tuple[Mode, ...] = ("seen", "halo", "law")

#: Distance from the centre, kpc; measured speed and its random error; the gas's and the disc's own speed, km/s.
RINGS: tuple[tuple[float, float, float, float, float], ...] = (
    (0.32, 24.4, 35.9, 0.0, 63.28),
    (0.64, 43.3, 16.3, 0.0, 73.66),
    (0.96, 45.5, 16.1, 0.0, 78.98),
    (1.28, 58.5, 15.4, 0.35, 82.7),
    (1.61, 68.8, 7.61, 0.15, 84.22),
    (1.93, 76.9, 10.3, -0.05, 83.17),
    (2.24, 82.0, 8.09, -0.47, 87.04),
    (2.57, 86.9, 7.6, -0.95, 88.91),
    (2.89, 97.6, 3.03, -1.43, 88.98),
    (3.21, 100.0, 5.31, -1.14, 93.81),
    (3.54, 107.0, 7.51, -0.39, 101.22),
    (3.85, 113.0, 7.32, 0.36, 108.53),
    (4.17, 117.0, 5.21, 1.52, 115.51),
    (4.5, 119.0, 5.67, 3.07, 120.51),
    (4.82, 127.0, 5.39, 4.63, 125.42),
    (5.15, 132.0, 4.34, 6.02, 129.4),
    (5.46, 134.0, 2.36, 7.16, 133.15),
    (5.78, 137.0, 0.89, 8.31, 136.45),
    (6.1, 140.0, 2.84, 9.46, 139.41),
    (6.43, 142.0, 0.88, 10.61, 141.85),
    (6.74, 144.0, 1.23, 11.77, 142.32),
    (7.06, 146.0, 1.57, 12.87, 140.94),
    (8.04, 147.0, 3.0, 16.39, 135.68),
    (9.04, 148.0, 3.0, 20.03, 130.79),
    (10.04, 152.0, 2.0, 23.68, 128.1),
    (11.04, 155.0, 2.0, 27.08, 126.67),
    (12.05, 156.0, 2.0, 30.11, 124.98),
    (14.05, 157.0, 2.0, 34.48, 118.12),
    (16.07, 153.0, 2.0, 36.43, 108.22),
    (18.13, 153.0, 2.0, 37.76, 101.1),
    (20.05, 154.0, 2.0, 39.83, 96.4),
    (22.12, 153.0, 2.0, 40.92, 91.56),
    (24.03, 150.0, 2.0, 41.77, 87.03),
    (26.1, 149.0, 2.0, 43.71, 82.67),
    (28.16, 148.0, 2.0, 45.41, 79.06),
    (30.08, 146.0, 2.0, 45.29, 76.07),
    (32.14, 147.0, 2.0, 44.56, 73.27),
    (34.06, 148.0, 2.0, 44.81, 70.91),
    (36.12, 148.0, 2.0, 45.9, 68.62),
    (38.19, 149.0, 2.0, 46.75, 66.59),
    (40.1, 150.0, 2.0, 47.48, 64.84),
    (42.17, 150.0, 3.0, 48.93, 63.1),
    (44.08, 149.0, 3.0, 47.84, 61.63),
)

#: The constant of gravitation, kpc·(km/s)² per solar mass, and a kiloparsec, km.
G = 4.3009172706e-6
KPC_KM = 3.0856775814913673e16
#: A million years, s.
MYR_S = 3.15576e13
#: The scale of the other law, m/s².
LAW_M_S2 = 1.20e-10
#: The galaxy's light at 3.6 µm and its hydrogen, thousands of millions of suns; what helium adds.
LIGHT_GSUN = 38.279
HYDROGEN_GSUN = 10.869
HELIUM = 1.33
#: The disc of stars: over this distance it grows e times dimmer, kpc (SPARC's table of galaxies); the drawing's glow.
DISC_KPC = 3.14

#: The sliders' ends: mass per light, the halo's speed far out, km/s, and its core, kpc.
STARS = (0.1, 6.0)
HALO_KM_S = (0.0, 200.0)
CORE_KPC = (0.5, 20.0)


@dataclass(frozen=True)
class Model:
    mode: Mode = "seen"
    #: Υ: the stars' mass per light, suns per sun at 3.6 µm.
    stars: float = 0.5
    #: V∞: the speed the halo alone would hold far out.
    halo_km_s: float = 100.0
    #: r_c: the core, where the halo is half as dense as in the middle; deep inside it is about evenly dense.
    core_kpc: float = 10.0
    #: Which ring is weighed, 1 the innermost.
    ring: int = 43

    def __post_init__(self) -> None:
        if self.mode not in MODES:
            raise ValueError("the model is what is seen, a halo or another law")
        if not STARS[0] <= self.stars <= STARS[1]:
            raise ValueError("the stars weigh 0.1 to 6 suns per sun's light")
        if not HALO_KM_S[0] <= self.halo_km_s <= HALO_KM_S[1]:
            raise ValueError("the halo holds 0 to 200 km/s")
        if not CORE_KPC[0] <= self.core_kpc <= CORE_KPC[1]:
            raise ValueError("the halo's core is 0.5 to 20 kpc")
        if isinstance(self.ring, bool) or not isinstance(self.ring, int) or not 1 <= self.ring <= len(RINGS):
            raise ValueError("a ring is one of the 43 measured")


def seen_squared(ring: int, stars: float) -> float:
    """``V_bar²`` at ring ``ring``: what stars and gas hold, (km/s)²."""
    _, _, _, gas, disc = RINGS[ring - 1]
    return abs(gas) * gas + stars * abs(disc) * disc


def halo_km_s(r_kpc: float, far_km_s: float, core_kpc: float) -> float:
    """What the halo alone holds at ``r_kpc``."""
    x = r_kpc / core_kpc
    return far_km_s * math.sqrt(1 - math.atan(x) / x)


def law_km_s(r_kpc: float, seen_km_s: float) -> float:
    """The speed under the other law where stars and gas alone would hold ``seen_km_s``."""
    r_m = r_kpc * KPC_KM * 1000
    pull = (seen_km_s * 1000) ** 2 / r_m
    return math.sqrt(pull / (1 - math.exp(-math.sqrt(pull / LAW_M_S2))) * r_m) / 1000


def mass_gsun(r_kpc: float, km_s: float) -> float:
    """``M = v²·r/G``: the mass inside ``r_kpc`` that holds ``km_s``, thousands of millions of suns."""
    return km_s * km_s * r_kpc / G / 1e9


def turns(r_kpc: float, km_s: float, myr: float) -> float:
    """How many laps ``km_s`` makes at ``r_kpc`` in ``myr`` millions of years."""
    return km_s * myr * MYR_S / (2 * math.pi * r_kpc * KPC_KM)


def seen_gsun(stars: float) -> float:
    """All the galaxy's stars and gas, thousands of millions of suns."""
    return stars * LIGHT_GSUN + HELIUM * HYDROGEN_GSUN


def stars_needed(ring: int) -> float:
    """The mass per light at which stars and gas alone would hold ring ``ring``."""
    _, measured, _, _, disc = RINGS[ring - 1]
    return (measured * measured - seen_squared(ring, 0.0)) / (disc * disc)


def curve(m: Model) -> list[float]:
    """The model's speed at every ring, km/s."""
    speeds = []
    for k, (r, *_) in enumerate(RINGS, start=1):
        seen = seen_squared(k, m.stars)
        if m.mode == "halo":
            seen += halo_km_s(r, m.halo_km_s, m.core_kpc) ** 2
        speed = math.sqrt(seen)
        speeds.append(law_km_s(r, speed) if m.mode == "law" else speed)
    return speeds


def miss(m: Model) -> float:
    """How far the model lies off on average, in error bars: ``√(mean of ((v − V)/σ)²)``."""
    total = 0.0
    for (_, measured, error, _, _), v in zip(RINGS, curve(m), strict=True):
        total += ((v - measured) / error) ** 2
    return math.sqrt(total / len(RINGS))


def _best(stars: float, speeds: list[int], cores: list[int]) -> tuple[int, int]:
    """The best of ``speeds`` (km/s) and ``cores`` (tenths of a kpc), the first where two are level."""
    found, least = (speeds[0], cores[0]), math.inf
    for core in cores:
        for speed in speeds:
            off = miss(Model("halo", stars, float(speed), core / 10))
            if off < least:
                found, least = (speed, core), off
    return found


def fit(stars: float) -> tuple[float, float]:
    """The halo that misses least with stars of ``stars``: its speed far out, on whole km/s, and its core, on
    tenths of a kpc. First on a coarse net, then on every step round its best place."""
    low, high = int(CORE_KPC[0] * 10), int(CORE_KPC[1] * 10)
    speed, core = _best(stars, list(range(0, 201, 10)), list(range(low, high + 1, 10)))
    for reach, step in ((10, 2), (4, 1)):
        speeds = [v for v in range(speed - reach, speed + reach + 1, step) if 0 <= v <= 200]
        cores = [c for c in range(core - reach, core + reach + 1, step) if low <= c <= high]
        speed, core = _best(stars, speeds, cores)
    return float(speed), core / 10


@dataclass(frozen=True)
class RingFigures:
    r_kpc: float
    #: Measured, with its random error.
    measured_km_s: float
    error_km_s: float
    #: What stars and gas alone hold, and what the model holds.
    seen_km_s: float
    model_km_s: float
    #: How many times the pull of stars and gas it takes.
    pull: float
    #: The mass inside the ring by the measured speed; all stars and gas; the halo's inside the ring, thousands of
    #: millions of suns.
    mass_gsun: float
    seen_gsun: float
    halo_gsun: float
    #: How far off all 43 rings are on average, in error bars.
    miss: float
    #: One lap at the measured speed, millions of years.
    lap_myr: float


def figures(m: Model) -> RingFigures:
    """The page's numbers."""
    r, measured, error, _, _ = RINGS[m.ring - 1]
    seen = seen_squared(m.ring, m.stars)
    halo = halo_km_s(r, m.halo_km_s, m.core_kpc) if m.mode == "halo" else 0.0
    return RingFigures(
        r_kpc=r,
        measured_km_s=measured,
        error_km_s=error,
        seen_km_s=math.sqrt(seen),
        model_km_s=curve(m)[m.ring - 1],
        pull=measured * measured / seen,
        mass_gsun=mass_gsun(r, measured),
        seen_gsun=seen_gsun(m.stars),
        halo_gsun=mass_gsun(r, halo),
        miss=miss(m),
        lap_myr=1 / turns(r, measured, 1.0),
    )
