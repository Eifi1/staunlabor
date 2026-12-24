"""Why stars twinkle and planets do not (the page ``twinkle``): one restless layer
of air, high up, throws a pattern of light and dark onto the ground; a planet's
disc throws one for each of its points, all shifted, and they wash out.

**The patches** (:func:`figures`). Behind a layer at the distance ``z`` the light
of a point gathers into patches about the Fresnel radius ``√(λz)`` in size, 7 cm
for 10 km and 500 nm, however strong the layer is (Osborn et al. 2015, §2). A
star ``γ`` from the zenith is seen through ``z = h/cos γ``.

**How strongly the light fluctuates** (:func:`index`). For weak perturbations the
scintillation index, the variance of the light over its mean squared, is for a
thin layer of the strength ``J = ∫C_n² dh`` (Kornilov 2012, eqs. 2 and 3)

    ``s² = J·sec γ·9.61·∫ f^(−8/3)·sin²(πλz·f²)/λ²·A(f) df``,

``A(f) = [2J₁(πDf)/(πDf)]²`` for an opening ``D``. A disc of the angle ``θ``
"projects to a circle of diameter θz" (Tokovinin et al. 2010) and averages by the
same function, with ``θz`` for ``D``. In ``u = √(λz)·f`` the integral is taken by
the midpoint rule on a logarithmic grid (:func:`_grid`); above ``u² = 10`` the
rapid ``sin²`` counts as its mean, one half.

**The layer's strength** is given by its own Fried parameter for the zenith,
``r₀ = [0.423·k²·J]^(−3/5)``. It is the page's choice, not a measurement.

**The pattern drawn** (:func:`waves`, :func:`ground`, :func:`seen`): a sum of
waves, each with its share of that integral for its amplitude, a direction and a
phase drawn from a seed; the wind carries it past unchanged (Taylor's frozen
turbulence). The brightness is the exponential of the sum, so never negative.

**What it leaves out.** The formula holds for weak twinkling, up to ``s²`` of
about 0.1 (Kornilov 2021); beyond, the twinkling saturates and the index here is
too high (``weak`` says so). One layer instead of many: high up it favours the
planet, whose disc is narrow in lower layers and calms them less. One colour, an even disc,
a flat Earth, no limit to the turbulence's largest whirls, and an eye without
its own slowness: the index is that of an instant.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

LAMBDA_M = 500e-9
#: The layer's height over the observer, and the wind in it: the page's choice.
LAYER_M = 10_000.0
WIND_M_S = 20.0
ARCSEC = math.pi / 648_000
#: Sirius' angular diameter, 5.936 mas: the star the page compares with.
STAR_ARCSEC = 0.005936
#: Kornilov 2012, eq. 3; and what a point through a tiny opening gives, eq. 10 of Kornilov 2021.
SPECTRUM = 9.61
POINT = 19.21
FRIED = 0.423
#: Up to this index of a point the twinkling counts as weak (Kornilov 2021).
WEAK = 0.1
#: What the page offers.
SIZES_ARCSEC = (0.005, 66.0)
ALTITUDES_DEG = (20.0, 90.0)
APERTURES_M = (0.002, 2.0)
FRIEDS_M = (0.25, 1.5)
#: The grid in ``u``: from where to where, in how many steps; from ``EVEN_U`` on ``sin²`` is one half.
U_RANGE = (1e-3, 100.0)
STEPS = 800
EVEN_U = math.sqrt(10)
#: The waves drawn: how many, and over which ``u``.
WAVES = 96
WAVE_RANGE = (3e-3, EVEN_U)
#: From here on Bessel's function by its asymptotic series.
FAR_X = 12.0
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: The disc's angular diameter (″).
    size_arcsec: float = 40.0
    #: How high over the horizon it and the star stand (°).
    altitude_deg: float = 60.0
    #: The opening the light falls through (m): a dark-adapted eye, or a telescope.
    aperture_m: float = 0.006
    #: The layer's own Fried parameter for the zenith (m): the smaller, the stronger.
    fried_m: float = 0.4

    def __post_init__(self) -> None:
        for value, (least, most), what in (
            (self.size_arcsec, SIZES_ARCSEC, "a disc is 0.005 to 66 arcseconds wide"),
            (self.altitude_deg, ALTITUDES_DEG, "a star stands 20 to 90 degrees high"),
            (self.aperture_m, APERTURES_M, "an opening is 2 mm to 2 m wide"),
            (self.fried_m, FRIEDS_M, "the layer's Fried parameter is 0.25 to 1.5 m"),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(what)


@dataclass(frozen=True)
class TwinkleFigures:
    #: How far away the layer is along the line of sight (m).
    distance_m: float
    #: The patches' size on the ground and the disc's width in the layer (m).
    patch_m: float
    width_m: float
    #: The typical fluctuation of the star's light and of the disc's, over the mean.
    star: float
    disc: float
    #: Whether a point's twinkling is weak enough for the formula.
    weak: bool


@dataclass(frozen=True)
class Wave:
    #: Cycles a metre along the wind and across it, and the phase.
    fx: float
    fy: float
    phase: float
    #: The amplitude on the ground, for the star and for the disc.
    star: float
    disc: float
    #: What the opening leaves of it.
    opening: float


def airy(x: float) -> float:
    """``2J₁(x)/x``: what a round opening leaves of a wave."""
    if abs(x) < FAR_X:
        total = term = 1.0
        m = 1
        while abs(term) > 1e-12 or m < abs(x):
            term *= -x * x / (4 * m * (m + 1))
            total += term
            m += 1
        return total
    chi = abs(x) - 0.75 * math.pi
    p = 1 + 15 / (128 * x * x)
    q = 3 / (8 * abs(x)) - 105 / (1024 * abs(x) ** 3)
    return 2 * math.sqrt(2 / (math.pi * abs(x))) * (p * math.cos(chi) - q * math.sin(chi)) / abs(x)


def _grid(u: float) -> float:
    """The spectrum of a point's pattern per step of ``ln u``."""
    fresnel = math.sin(math.pi * u * u) ** 2 if u < EVEN_U else 0.5
    return u ** (-5 / 3) * fresnel


def _distance(setup: Setup) -> float:
    return LAYER_M / math.sin(math.radians(setup.altitude_deg))


def _strength(setup: Setup) -> float:
    """What multiplies the integral over ``u``: ``J·sec γ·9.61·λ^(−7/6)·z^(5/6)``."""
    z = _distance(setup)
    k = 2 * math.pi / LAMBDA_M
    layer = setup.fried_m ** (-5 / 3) / (FRIED * k * k)
    return layer * (z / LAYER_M) * SPECTRUM * LAMBDA_M ** (-7 / 6) * z ** (5 / 6)


def index(setup: Setup, size_arcsec: float) -> float:
    """The scintillation index of a disc ``size_arcsec`` wide through the setup's air and opening."""
    z = _distance(setup)
    patch = math.sqrt(LAMBDA_M * z)
    opening = math.pi * setup.aperture_m / patch
    disc = math.pi * size_arcsec * ARCSEC * z / patch
    step = math.log(U_RANGE[1] / U_RANGE[0]) / STEPS
    total = 0.0
    for i in range(STEPS):
        u = U_RANGE[0] * math.exp((i + 0.5) * step)
        total += _grid(u) * (airy(opening * u) * airy(disc * u)) ** 2
    return _strength(setup) * total * step


def figures(setup: Setup) -> TwinkleFigures:
    z = _distance(setup)
    return TwinkleFigures(
        distance_m=z,
        patch_m=math.sqrt(LAMBDA_M * z),
        width_m=setup.size_arcsec * ARCSEC * z,
        star=math.sqrt(index(setup, STAR_ARCSEC)),
        disc=math.sqrt(index(setup, setup.size_arcsec)),
        weak=_strength(setup) * POINT / SPECTRUM <= WEAK,
    )


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def waves(setup: Setup, seed: int) -> list[Wave]:
    """The pattern's waves, evenly over ``ln u``, each with the variance of its step."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    z = _distance(setup)
    patch = math.sqrt(LAMBDA_M * z)
    step = math.log(WAVE_RANGE[1] / WAVE_RANGE[0]) / WAVES
    strength = _strength(setup)
    out = []
    for i in range(WAVES):
        u = WAVE_RANGE[0] * math.exp((i + 0.5) * step)
        f = u / patch
        turn = 2 * math.pi * draw()
        amplitude = math.sqrt(2 * strength * _grid(u) * step)
        out.append(
            Wave(
                fx=f * math.cos(turn),
                fy=f * math.sin(turn),
                phase=2 * math.pi * draw(),
                star=amplitude * airy(math.pi * STAR_ARCSEC * ARCSEC * z * f),
                disc=amplitude * airy(math.pi * setup.size_arcsec * ARCSEC * z * f),
                opening=airy(math.pi * setup.aperture_m * f),
            )
        )
    return out


def seen(pattern: list[Wave], time_s: float, disc: bool) -> float:
    """The light through the opening at ``time_s`` over its mean, of the disc or of the star."""
    total = variance = 0.0
    for w in pattern:
        a = (w.disc if disc else w.star) * w.opening
        total += a * math.cos(w.phase - 2 * math.pi * w.fx * WIND_M_S * time_s)
        variance += a * a / 2
    return math.exp(total - variance / 2)


def ground(pattern: list[Wave], time_s: float, disc: bool, columns: int, rows: int, cell_m: float) -> list[float]:
    """The light on the ground round the opening, row by row, over its mean. Waves finer
    than two cells are left out: the grid cannot show them."""
    if not (columns > 0 and rows > 0 and cell_m > 0):
        raise ValueError("the ground needs cells")
    out = [0.0] * (columns * rows)
    variance = 0.0
    for w in pattern:
        a = w.disc if disc else w.star
        if math.hypot(w.fx, w.fy) * cell_m > 0.5:
            continue
        variance += a * a / 2
        kx, ky = 2 * math.pi * w.fx, 2 * math.pi * w.fy
        start = w.phase - kx * WIND_M_S * time_s
        across = [start + kx * cell_m * (c + 0.5 - columns / 2) for c in range(columns)]
        cosines, sines = [a * math.cos(p) for p in across], [a * math.sin(p) for p in across]
        for r in range(rows):
            down = ky * cell_m * (r + 0.5 - rows / 2)
            c_down, s_down = math.cos(down), math.sin(down)
            for c in range(columns):
                out[r * columns + c] += cosines[c] * c_down - sines[c] * s_down
    return [math.exp(g - variance / 2) for g in out]
