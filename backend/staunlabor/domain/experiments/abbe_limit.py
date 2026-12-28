"""What an ordinary light microscope does not see (the page ``microscopelimit``): two glowing points under a faultless lens, each drawn as a
small disc with rings, and how close they may lie before the two discs are one.

**The lens** (:func:`aperture`, :func:`glass_deg`). What counts is the numerical aperture ``NA = n·sin α``: ``α`` is half
the cone of light the lens takes in, ``n`` the refractive index of what fills the gap before it (air 1, water 1.33,
immersion oil 1.515; Wikipedia, "Numerical aperture" and "Oil immersion"). The points lie under a cover glass, whose index is
taken as the oil's. A flat face changes the angle, not ``n·sin`` of it (Snell), so ``NA/1.515`` is the sine of the steepest ray in
the glass that still gets into the lens. With air before the lens that is never more than 41°, however wide the lens.

**A point's picture** (:func:`spot`). A round opening makes of a point ``(2·J₁(v)/v)²`` with ``v = 2π·NA·r/λ``, the Airy
pattern (Wikipedia, "Airy disk"); ``r`` is measured on the specimen, so the magnification drops out. Its first dark ring lies
at ``0.61·λ/NA``.

**Two points** (:func:`along`, :func:`figures`). They glow independently, so their brightnesses add ("incoherent ... do
not interfere", Molecular Expressions). Three distances mark the way from one spot to two: Sparrow's ``0.47·λ/NA``, from which on
there is a dent in the middle; Abbe's ``λ/(2·NA)``; Rayleigh's ``0.61·λ/NA``, one disc's middle on the other's dark ring, a dent of 26 %.
The page calls the points two from Rayleigh's on, which is a convention.

**Why half a wave** (``waves``). Seen from the left edge of the lens the left point is nearer by ``d·sin α``, from the right
edge farther by as much. From edge to edge the lead changes by ``2·n·d·sin α``, in waves ``2·NA·d/λ``: one wave exactly at
Abbe's distance. Derived; the page says so.

**What it leaves out.** Every fault of a real lens. The formula is for narrow cones; for the widest it is an approximation, as light's
direction of swing then counts. Two points are not a virus: contrast, stray light and the depth of the thing are left out, and so are lit
(not glowing) specimens, whose light can interfere. The eye's unequal sensitivity to colours. The tricks with molecules that glow one
after the other, which get below the limit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.bucket_radio import bessel_j1
from staunlabor.domain.experiments.drum_membrane import bessel_j, bessel_zero

#: The refractive index of what fills the gap before the lens; the cover glass has the oil's.
INDEX: dict[str, float] = {"air": 1.0, "water": 1.33, "oil": 1.515}
GLASS = INDEX["oil"]
#: The settings' ends: the points' distance, nm, half the lens's cone, degrees, the light's wavelength, nm.
BOUNDS: dict[str, tuple[float, float]] = {
    "apart_nm": (50.0, 1200.0),
    "half_angle_deg": (25.0, 72.0),
    "light_nm": (400.0, 700.0),
}
#: Below this ``v`` the pattern is its series' first two terms.
_SMALL = 1e-4
#: The brightest place is sought in so many steps from the middle to a point, some beyond, then narrowed so often.
_STEPS, _BEYOND, _NARROWED = 100, 5, 60

State = Literal["one", "dent", "two"]


@dataclass(frozen=True)
class Setup:
    """Two points this far apart, half the lens's cone, the light, and what fills the gap before the lens."""

    apart_nm: float = 120.0
    half_angle_deg: float = 67.5
    light_nm: float = 550.0
    medium: str = "oil"

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if self.medium not in INDEX:
            raise ValueError(f"before the lens is one of {', '.join(INDEX)}")


@dataclass(frozen=True)
class LimitFigures:
    """What the page shows."""

    aperture: float
    #: The steepest ray in the cover glass that still gets into the lens, degrees from straight up.
    glass_deg: float
    #: The three distances, nm: from the first dent, Abbe's, Rayleigh's.
    sparrow_nm: float
    abbe_nm: float
    rayleigh_nm: float
    #: A point's disc, across its first dark ring, nm.
    disc_nm: float
    #: How much darker the middle is than the brightest place, 0 to 1, and that place's brightness (one point's is 1).
    dent: float
    peak: float
    #: By how many waves one point's lead over the other changes from one edge of the lens to the other.
    waves: float
    state: State


def _airy(v: float) -> float:
    return 1 - v * v / 4 if v < _SMALL else (2 * bessel_j1(v) / v) ** 2


def _first_dent() -> float:
    """``v`` where the pattern's curve changes from bulging to hollow, ``J₀J₂ + J₁² = 5·J₁J₂/v``, by halving: two patterns whose middles
    lie ``2v`` apart have a flat top between them."""
    low, high = 1.0, 2.0
    for _ in range(60):
        v = (low + high) / 2
        j0, j1, j2 = (bessel_j(m, v) for m in range(3))
        low, high = (v, high) if j0 * j2 + j1 * j1 > 5 * j1 * j2 / v else (low, v)
    return low


#: Rayleigh's 0.61 and Sparrow's 0.47, in ``λ/NA``.
RAYLEIGH = bessel_zero(1, 1) / (2 * math.pi)
SPARROW = _first_dent() / math.pi


def aperture(setup: Setup) -> float:
    """``NA = n·sin α``."""
    return INDEX[setup.medium] * math.sin(math.radians(setup.half_angle_deg))


def spot(setup: Setup, r_nm: float) -> float:
    """One point's brightness ``r_nm`` from its middle, measured on the specimen; 1 in the middle."""
    return _airy(2 * math.pi * aperture(setup) * abs(r_nm) / setup.light_nm)


def along(setup: Setup, x_nm: float) -> float:
    """Both points' brightness on the line through them, ``x_nm`` from the middle between them."""
    half = setup.apart_nm / 2
    return spot(setup, x_nm - half) + spot(setup, x_nm + half)


def _peak(setup: Setup) -> float:
    """The brightest place's light: the best of equal steps, then the golden section round it."""
    step = setup.apart_nm / 2 / _STEPS
    values = [along(setup, k * step) for k in range(_STEPS + _BEYOND + 1)]
    best = max(range(len(values)), key=values.__getitem__)
    low, high = max(0, best - 1) * step, (best + 1) * step
    share = (math.sqrt(5) - 1) / 2
    for _ in range(_NARROWED):
        left, right = high - share * (high - low), low + share * (high - low)
        low, high = (low, right) if along(setup, left) > along(setup, right) else (left, high)
    return max(values[best], along(setup, (low + high) / 2))


def figures(setup: Setup) -> LimitFigures:
    na = aperture(setup)
    unit = setup.light_nm / na
    peak = _peak(setup)
    first, two = SPARROW * unit, RAYLEIGH * unit
    return LimitFigures(
        aperture=na,
        glass_deg=math.degrees(math.asin(na / GLASS)),
        sparrow_nm=first,
        abbe_nm=unit / 2,
        rayleigh_nm=two,
        disc_nm=2 * two,
        dent=1 - along(setup, 0) / peak if setup.apart_nm > first else 0.0,
        peak=peak,
        waves=2 * setup.apart_nm / unit,
        state="one" if setup.apart_nm <= first else "dent" if setup.apart_nm < two else "two",
    )
