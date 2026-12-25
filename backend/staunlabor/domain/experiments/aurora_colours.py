"""Green below, red above (the page ``aurora``): why the same oxygen atom glows green low down and red high up.

An atom of oxygen that was given energy waits before it shines: three quarters of a second for the green light, more than two
minutes for the red. If a hit takes the energy first, it stays dark; most hits do the green state no harm. The model has four parts, each from a source:

* **the air** from 86 to 400 km: the numbers of N₂, O and O₂ of the *U.S. Standard Atmosphere, 1976* (its Table VIII; between
  the rows a straight line in the logarithm) and its temperature (its equations 27, 29 and 31);
* **the electrons** that come from above lose their energy by height as X. Fang et al. (2010) fitted it for electrons of one
  energy, with an ion pair for each 35 eV; the coefficients are those the package ``eppaurora`` (S. Bender) lists. The paper
  itself stands behind a challenge and was not read;
* **the waiting**: the rates of the lines from NIST's *Atomic Spectra Database*; what takes the energy from the red state from
  Table 1 of C.-Y. Chiang et al. (*Annales Geophysicae* 36, 2018), from the green one from S. Solomon's GLOW model (``gchem.f90``);
* **the green state's own source**: nitrogen, struck by an electron, hands its energy to an oxygen atom (D. K. Whiter et al.,
  preprint for *Annales Geophysicae*, 2022, who find it the greatest source up high).

**Assumed here**, for want of a source: nitrogen and oxygen take energy by their share of the air's mass, and each ion pair
comes with one excited molecule or atom. So the two colours' heights are the model's, their brightness against each other is not
to be trusted. **Left out**: nitrogen's own blue and red light; other sources of the green state (electrons on oxygen itself,
O₂⁺ taking an electron back, which counts low down); those of the red one (O₂⁺ again, as in GLOW and in Llewellyn et al.; the
state that every green flash leaves behind); the wind; the time the
light needs to build up. Pure functions, the standard library only.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

__all__ = [
    "Air",
    "AuroraFigures",
    "Sky",
    "Wait",
    "air",
    "figures",
    "ion_pairs",
    "landmarks_km",
    "left",
    "light",
    "profile",
    "waiting",
]

#: Height, km, and the numbers of N₂, O and O₂ in a cubic metre (U.S. Standard Atmosphere, 1976, Table VIII).
AIR_TABLE = (
    (86.0, 1.130e20, 8.600e16, 3.031e19),
    (88.0, 7.915e19, 1.513e17, 2.120e19),
    (90.0, 5.547e19, 2.443e17, 1.479e19),
    (92.0, 3.886e19, 3.434e17, 1.027e19),
    (94.0, 2.715e19, 4.159e17, 7.060e18),
    (96.0, 1.894e19, 4.471e17, 4.801e18),
    (98.0, 1.320e19, 4.476e17, 3.230e18),
    (100.0, 9.210e18, 4.298e17, 2.151e18),
    (105.0, 3.883e18, 3.406e17, 7.645e17),
    (110.0, 1.641e18, 2.303e17, 2.621e17),
    (115.0, 7.254e17, 1.428e17, 9.646e16),
    (120.0, 3.726e17, 9.275e16, 4.395e16),
    (130.0, 1.326e17, 4.625e16, 1.375e16),
    (140.0, 6.009e16, 2.729e16, 5.702e15),
    (150.0, 3.124e16, 1.780e16, 2.750e15),
    (175.0, 8.452e15, 7.765e15, 6.350e14),
    (200.0, 2.925e15, 4.050e15, 1.918e14),
    (250.0, 4.826e14, 1.388e15, 2.482e13),
    (300.0, 9.593e13, 5.433e14, 3.942e12),
    (350.0, 2.069e13, 2.249e14, 6.850e11),
    (400.0, 4.669e12, 9.584e13, 1.252e11),
)
#: The Standard's Earth radius, km, its gravity, m/s²; the atomic mass unit, kg, and Boltzmann's constant, J/K (SI, CODATA).
EARTH_KM = 6356.766
G0 = 9.80665
UNIT_KG = 1.66053907e-27
BOLTZMANN = 1.380649e-23
#: Masses of N₂, O and O₂ in atomic units, rounded.
N2_U, O_U, O2_U = 28.0, 16.0, 32.0

#: Fang et al. (2010): ``C_i = exp(Σ P_ij·(ln E)^j)``, E in keV; and the energy an ion pair takes, keV.
FANG = (
    (1.24616, 1.45903, -2.42269e-1, 5.95459e-2),
    (2.23976, -4.22918e-7, 1.36458e-2, 2.53332e-3),
    (1.41754, 1.44597e-1, 1.70433e-2, 6.39717e-4),
    (2.48775e-1, -1.50890e-1, 6.30894e-9, 1.23707e-3),
    (-4.65119e-1, -1.05081e-1, -8.95701e-2, 1.22450e-2),
    (3.86019e-1, 1.75430e-3, -7.42960e-4, 4.60881e-4),
    (-6.45454e-1, 8.49555e-4, -4.28581e-2, -2.99302e-3),
    (9.48930e-1, 1.97385e-1, -2.50660e-3, -2.06938e-3),
)
PAIR_KEV = 0.035

#: What the green state O(¹S) gives off a second at 557.7, 297.2 and 295.8 nm, and the red one O(¹D) at 630.0, 636.4 and
#: 639.2 nm, both kinds of transition added (NIST, Atomic Spectra Database).
GREEN_LINE = 1.26
GREEN_RATE = 1.26 + 7.54e-2 + 2.42e-4
RED_RATE = 5.63e-3 + 2.11e-5 + 1.82e-3 + 3.39e-6 + 8.60e-7
#: Nitrogen's state N₂(A): its own light, 1/s; what O and O₂ take from it, cm³/s; how often O then holds the green state
#: (Whiter et al., 2022; for O₂ E. J. Llewellyn et al., Annales Geophysicae 17, 913 (1999), Table 1).
STORE_RATE = 0.38
STORE_BY_O = 2.8e-11
STORE_BY_O2 = 4.2e-12
GREEN_YIELD = 0.75

#: The slow electrons, keV; the bounds of the fast ones, of the height looked at, km, and of the time since the end, s.
SLOW_KEV = 0.2
FAST_KEV = (1.0, 20.0)
HEIGHT_KM = (90.0, 400.0)
OFF_S = (0.0, 120.0)
BEAMS = ("slow", "both", "fast")
#: The heights the light is worked out at stand so far apart, km.
STEP_KM = 1.0


@dataclass(frozen=True)
class Sky:
    """Which electrons come (``both``: half the energy each), how fast the fast ones are, the height looked at, and how long
    ago the electrons stopped."""

    beam: str = "both"
    fast_kev: float = 5.0
    height_km: float = 110.0
    off_s: float = 0.0

    def __post_init__(self) -> None:
        if self.beam not in BEAMS:
            raise ValueError("the electrons are slow, fast or both")
        if not FAST_KEV[0] <= self.fast_kev <= FAST_KEV[1]:
            raise ValueError("fast electrons have 1 to 20 keV")
        _height(self.height_km)
        if not OFF_S[0] <= self.off_s <= OFF_S[1]:
            raise ValueError("the electrons stopped 0 to 120 seconds ago")


@dataclass(frozen=True)
class Air:
    """The air at a height: the numbers in a cubic centimetre, K, g/cm³, and the scale height, km."""

    n2: float
    o: float
    o2: float
    temp_k: float
    density: float
    scale_km: float


@dataclass(frozen=True)
class Wait:
    """An excited oxygen atom at a height: after what time a hit takes its energy on average, the share that shines before,
    and how long the state lasts under both; and how long nitrogen keeps what it hands to the green state."""

    green_hit_s: float
    red_hit_s: float
    green_share: float
    red_share: float
    green_lasts_s: float
    red_lasts_s: float
    store_lasts_s: float


@dataclass(frozen=True)
class AuroraFigures:
    wait: Wait
    #: The air's temperature at the height looked at.
    temp_k: float
    green_peak_km: float
    red_peak_km: float
    #: Photons for each keV that comes in, from 90 to 400 km, while the electrons come.
    green_photons: float
    red_photons: float
    #: Ion pairs for each keV that comes in, from 90 to 400 km.
    pairs: float
    #: What is left of each light at the height looked at.
    green_left: float
    red_left: float


def _height(z: float) -> None:
    if not HEIGHT_KM[0] <= z <= HEIGHT_KM[1]:
        raise ValueError("the height is 90 to 400 km")


def _temperature(z: float) -> float:
    if z <= 91:
        return 186.8673
    if z <= 110:
        return 263.1905 - 76.3232 * math.sqrt(1 - ((z - 91) / 19.9429) ** 2)
    if z <= 120:
        return 240 + 12 * (z - 110)
    return 1000 - 640 * math.exp(-0.01875 * (z - 120) * (EARTH_KM + 120) / (EARTH_KM + z))


def air(z: float) -> Air:
    """The Standard Atmosphere at ``z`` km."""
    _height(z)
    k = next(i for i in range(1, len(AIR_TABLE)) if z <= AIR_TABLE[i][0])
    low, high = AIR_TABLE[k - 1], AIR_TABLE[k]
    f = (z - low[0]) / (high[0] - low[0])
    n2, o, o2 = (low[i] * (high[i] / low[i]) ** f for i in (1, 2, 3))
    temp = _temperature(z)
    mass = UNIT_KG * (N2_U * n2 + O_U * o + O2_U * o2)
    gravity = G0 * (EARTH_KM / (EARTH_KM + z)) ** 2
    scale_m = BOLTZMANN * temp * (n2 + o + o2) / (mass * gravity)
    return Air(n2 / 1e6, o / 1e6, o2 / 1e6, temp, mass / 1000, scale_m / 1000)


def ion_pairs(z: float, kev: float) -> float:
    """Ion pairs in a kilometre of height for each keV that comes in with electrons of ``kev``."""
    here = air(z)
    log = math.log(kev)
    c = [math.exp(p[0] + log * (p[1] + log * (p[2] + log * p[3]))) for p in FANG]
    y = 2 / kev * (here.density * here.scale_km * 1e5 / 6e-6) ** 0.7
    part = c[0] * y ** c[1] * math.exp(-c[2] * y ** c[3]) + c[4] * y ** c[5] * math.exp(-c[6] * y ** c[7])
    return part / here.scale_km / PAIR_KEV


def _green_loss(a: Air) -> float:
    return 2.0e-14 * a.o + 4.0e-12 * math.exp(-865 / a.temp_k) * a.o2


def _red_loss(a: Air) -> float:
    by_o = (3.73 + 0.11965 * math.sqrt(a.temp_k) - 6.5898e-4 * a.temp_k) * 1e-12
    return 2e-11 * math.exp(107.8 / a.temp_k) * a.n2 + 2.9e-11 * math.exp(67.5 / a.temp_k) * a.o2 + by_o * a.o


def _store_loss(a: Air) -> float:
    return STORE_RATE + STORE_BY_O * a.o + STORE_BY_O2 * (a.temp_k / 300) ** 0.55 * a.o2


def waiting(z: float) -> Wait:
    """An excited oxygen atom at ``z`` km: shine or be struck, whichever comes first."""
    here = air(z)
    green, red = _green_loss(here), _red_loss(here)
    return Wait(
        green_hit_s=1 / green,
        red_hit_s=1 / red,
        green_share=GREEN_RATE / (GREEN_RATE + green),
        red_share=RED_RATE / (RED_RATE + red),
        green_lasts_s=1 / (GREEN_RATE + green),
        red_lasts_s=1 / (RED_RATE + red),
        store_lasts_s=1 / _store_loss(here),
    )


def _beams(sky: Sky) -> tuple[tuple[float, float], ...]:
    """Each kind of electrons, keV, with its share of the energy."""
    if sky.beam == "both":
        return ((SLOW_KEV, 0.5), (sky.fast_kev, 0.5))
    return ((SLOW_KEV if sky.beam == "slow" else sky.fast_kev, 1.0),)


def _pairs(sky: Sky, z: float) -> float:
    return sum(share * ion_pairs(z, kev) for kev, share in _beams(sky))


def light(sky: Sky, z: float) -> tuple[float, float]:
    """Green and red photons in a kilometre at ``z`` for each keV, while the electrons come."""
    here, wait = air(z), waiting(z)
    pairs = _pairs(sky, z)
    total = N2_U * here.n2 + O_U * here.o + O2_U * here.o2
    handed = GREEN_YIELD * STORE_BY_O * here.o * wait.store_lasts_s
    green = pairs * N2_U * here.n2 / total * handed * wait.green_share * GREEN_LINE / GREEN_RATE
    return green, pairs * O_U * here.o / total * wait.red_share


def left(z: float, off_s: float) -> tuple[float, float]:
    """What is left of the green and the red light at ``z``, ``off_s`` seconds after the electrons stopped."""
    wait = waiting(z)
    a, g = 1 / wait.store_lasts_s, 1 / wait.green_lasts_s
    if abs(a - g) < 1e-9:
        green = (1 + g * off_s) * math.exp(-g * off_s)
    else:
        green = (a * math.exp(-g * off_s) - g * math.exp(-a * off_s)) / (a - g)
    return green, math.exp(-off_s / wait.red_lasts_s)


def profile(sky: Sky) -> list[tuple[float, float, float]]:
    """The height, the green and the red light, kilometre by kilometre, while the electrons come."""
    steps = round((HEIGHT_KM[1] - HEIGHT_KM[0]) / STEP_KM)
    heights = [HEIGHT_KM[0] + i * STEP_KM for i in range(steps + 1)]
    return [(z, *light(sky, z)) for z in heights]


def _first_km(holds: Callable[[float], bool]) -> float:
    """The lowest height from which ``holds`` holds on up, by halving."""
    low, high = HEIGHT_KM
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (low, middle) if holds(middle) else (middle, high)
    return high


def landmarks_km() -> tuple[float, float]:
    """Where half the red atoms shine before they are struck, and from where on more red light comes than green. The second
    is the same for all electrons: they only decide at which height how much of both is made."""
    page = Sky()

    def redder(z: float) -> bool:
        green, red = light(page, z)
        return red > green

    return _first_km(lambda z: waiting(z).red_share > 0.5), _first_km(redder)


def figures(sky: Sky) -> AuroraFigures:
    """What the page says of a sky."""
    rows = profile(sky)
    green_left, red_left = left(sky.height_km, sky.off_s)
    return AuroraFigures(
        wait=waiting(sky.height_km),
        temp_k=air(sky.height_km).temp_k,
        green_peak_km=max(rows, key=lambda row: row[1])[0],
        red_peak_km=max(rows, key=lambda row: row[2])[0],
        green_photons=STEP_KM * sum(row[1] for row in rows),
        red_photons=STEP_KM * sum(row[2] for row in rows),
        pairs=STEP_KM * sum(_pairs(sky, row[0]) for row in rows),
        green_left=green_left,
        red_left=red_left,
    )
