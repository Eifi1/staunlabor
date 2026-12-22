"""The glass that vanishes in oil: glass rods dipped in a liquid of their own
refractive index, gone as if they were never there.

A transparent thing is seen by what it does to the light at its surface: it
throws some of it back, and it bends the rest, so the background seen through
it is shifted. Both need a step in the refractive index. "When two substances
with the same index are in contact, light passes from one to the other with
neither reflection nor refraction" (English Wikipedia, "Index-matching
material"), and the rod is gone.

**What a face throws back** (:func:`normal_reflectance`, :func:`reflectance`).
Fresnel's equations for light falling from a medium of index ``n₁`` on one of
``n₂`` at the angle ``θ_i``: ``R_s = |(n₁ cos θ_i − n₂ cos θ_t)/(n₁ cos θ_i +
n₂ cos θ_t)|²``, ``R_p = |(n₁ cos θ_t − n₂ cos θ_i)/(n₁ cos θ_t + n₂ cos
θ_i)|²``, ``n₁ sin θ_i = n₂ sin θ_t`` (Snell); unpolarised light the mean of
the two; head on ``R₀ = ((n₁ − n₂)/(n₁ + n₂))²``, "about 4%" for glass in air
(English Wikipedia, "Fresnel equations"). Past the critical angle everything
is thrown back.

**What a rod does to the background** (:func:`trace`). A rod standing
upright is a circle in the plane the eye looks across: a ray from a far eye
passing the axis at the height ``b`` meets the surface at ``sin θ_i = b/R``,
is bent to ``θ_t`` by Snell's law with the ratio ``m = n_glass/n_liquid``, and
leaves on the far side by the same angles, turned by ``D = 2(θ_i − θ_t)``, as
a rainbow's ray that is reflected naught times. It meets the back wall ``d``
behind the axis away from where it would have without the rod: the stripes on
the wall are seen shifted there. Near the axis the rod is a lens, the ball
lens's ``f = mD/(4(m − 1))`` from its centre (English Wikipedia, "Ball lens",
for the circle of a rod as for a ball's, with the index ratio for a lens in a
liquid: derived), the wall seen ``f/(f − d)`` times as wide
(:func:`magnification`, derived). A liquid of higher index turns the lens
round (English Wikipedia, "Lens"), and rays beyond ``b = mR`` are thrown back
whole.

**What an eye sees** (:func:`visible_share`). A shift on the wall is seen
where it makes the angle an eye resolves at the distance it looks from: one
minute of arc for 6/6 vision, about 0.13 minutes when lining up two lines
(English Wikipedia, "Visual acuity"). The rod shows over the part of its width
where the stripes are shifted by more than that; ``|shift|`` grows from the
axis to the edge, so the part is found by bisection.

**The colours** (:func:`index_at`, :func:`crossing_nm`). Each material's
index follows Cauchy's two terms, ``n = A + B/λ²`` (English Wikipedia,
"Cauchy's equation"), put through its index at one line and its spread
``n_F − n_C`` (the Abbe number ``V = (n_d − 1)/(n_F − n_C)``, English
Wikipedia, "Abbe number"). The glass: Schott's BOROFLOAT 33, a borosilicate
glass as Pyrex is, ``n_d`` = 1.47140 and ``n_F − n_C`` = 0.00714 (Schott's
technical details, "reference values"); window glass, soda–lime flat glass,
``n_D`` = 1.520 and 0.00877 (English Wikipedia, "Soda–lime glass", the spread
interpolated there). The liquid: its index at sodium's D line, as a
refractometer gives it, and an Abbe number of 56 (assumed: water's is 55.8
from Daimon and Masumura's 2007 formula, Cargille's matching liquids for
fused silica and acrylic 56.3 to 57.1 from their datasheets' coefficients). A
liquid matched to the glass in yellow differs from it in blue and red: the
two curves cross at one wavelength only, as in Christiansen's filter (English
Wikipedia, "Christiansen effect"), and a faint coloured edge is left.

**The page's tank** (:class:`Tank`). Rods 10 mm thick, stripes on the back
wall 50 mm behind them, an eye half a metre away resolving a minute of arc
(all assumed; the museum's sizes are not published). The liquids: air
1.000293, water 1.333, vegetable oil 1.47, glycerol 1.4729 (English Wikipedia,
"List of refractive indices"); vegetable oils run from 1.4665 to 1.4740 (The
Physics Factbook, "Index of Refraction of Vegetable Oil", 2006).

**What it leaves out.** The rod's ends and the light along it (the rod is a
circle in one plane); light reflected inside the rod and leaving after it;
the tank's flat walls, which shift a parallel bundle without turning it; the
eye's distance as a perspective (the rays are taken parallel); the stripes'
own blur and contrast; dirt, scratches and bubbles on the glass, and a liquid
whose index changes with the temperature, which a real match needs to a few
ten-thousandths.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Fraunhofer's lines, nm (English Wikipedia, "Abbe number"): F blue, helium's d
#: and sodium's D yellow, C red.
F_NM = 486.13
HELIUM_D_NM = 587.56
SODIUM_D_NM = 589.30
C_NM = 656.27


@dataclass(frozen=True)
class Medium:
    #: n: the index at ``line_nm``.
    index: float
    #: The line it is given at, nm.
    line_nm: float
    #: n_F − n_C: how much more it bends blue than red.
    spread: float


#: The rods' glasses: borosilicate glass (Schott's BOROFLOAT 33), and window glass
#: (soda–lime flat glass).
GLASSES: dict[str, Medium] = {
    "boro": Medium(index=1.47140, line_nm=HELIUM_D_NM, spread=71.4e-4),
    "soda": Medium(index=1.520, line_nm=SODIUM_D_NM, spread=87.7e-4),
}

#: The liquids the page offers, each by its index at sodium's D line.
LIQUIDS: dict[str, float] = {"air": 1.000293, "water": 1.333, "oil": 1.47, "glycerol": 1.4729}

#: Every liquid's Abbe number (assumed: water 55.8, Cargille's liquids 56.3 to 57.1).
LIQUID_ABBE = 56.0

#: The page's light at first: white, drawn in three colours, its figures at the D line.
START_LIGHT = "white"
LIGHTS = ("white", "one")

#: The bounds the engine accepts.
LEAST_INDEX = 1.0
MOST_INDEX = 1.8
SHORTEST_NM = 380.0
LONGEST_NM = 780.0
THINNEST_MM = 0.5
THICKEST_MM = 50.0
FARTHEST_WALL_MM = 1000.0
NEAREST_EYE_M = 0.1
FARTHEST_EYE_M = 10.0
SHARPEST_ARCMIN = 0.05
DULLEST_ARCMIN = 10.0

#: Bisection steps for the edge of the part of a rod that is seen: 2⁻⁶⁰ of its radius.
BISECTIONS = 60


def _per_um2(nm: float) -> float:
    """``1/λ²`` with ``λ`` in micrometres, as Cauchy's coefficients are quoted."""
    return 1e6 / (nm * nm)


#: 1/λ_F² − 1/λ_C², µm⁻².
_FC = _per_um2(F_NM) - _per_um2(C_NM)


def cauchy(medium: Medium) -> tuple[float, float]:
    """Cauchy's two terms ``(A, B)``, ``B`` in µm², put through the medium's
    index at its line and its spread: ``B = (n_F − n_C)/(λ_F⁻² − λ_C⁻²)``."""
    b = medium.spread / _FC
    return medium.index - b * _per_um2(medium.line_nm), b


def index_at(medium: Medium, nm: float) -> float:
    """``n(λ) = A + B/λ²``."""
    if not (math.isfinite(nm) and SHORTEST_NM <= nm <= LONGEST_NM):
        raise ValueError(f"the light is {SHORTEST_NM:g} to {LONGEST_NM:g} nm")
    a, b = cauchy(medium)
    return a + b * _per_um2(nm)


def liquid(index_d: float) -> Medium:
    """A liquid of index ``index_d`` at the D line and the liquids' Abbe number."""
    if not (math.isfinite(index_d) and LEAST_INDEX <= index_d <= MOST_INDEX):
        raise ValueError(f"a liquid's index is {LEAST_INDEX:g} to {MOST_INDEX:g}")
    return Medium(index=index_d, line_nm=SODIUM_D_NM, spread=(index_d - 1) / LIQUID_ABBE)


def matched_index(glass: Medium, nm: float) -> float:
    """The liquid's index at the D line that equals ``glass`` at ``nm``: the
    liquid's ``n(λ) = n_D + (n_D − 1)·g`` with ``g = (λ⁻² − λ_D⁻²)/(V·(λ_F⁻² −
    λ_C⁻²))``, set to the glass's and solved, ``n_D = (n_glass + g)/(1 + g)``."""
    g = (_per_um2(nm) - _per_um2(SODIUM_D_NM)) / (LIQUID_ABBE * _FC)
    return (index_at(glass, nm) + g) / (1 + g)


def crossing_nm(glass: Medium, fluid: Medium) -> float | None:
    """The wavelength at which the two indices agree, ``λ⁻² = (A_l − A_g)/(B_g −
    B_l)``; ``None`` where the curves never cross at a real wavelength."""
    ag, bg = cauchy(glass)
    al, bl = cauchy(fluid)
    if bg == bl:
        return None
    x = (al - ag) / (bg - bl)
    return 1000 / math.sqrt(x) if x > 0 else None


def normal_reflectance(n1: float, n2: float) -> float:
    """``R₀ = ((n₁ − n₂)/(n₁ + n₂))²``: the share a face throws back head on."""
    if not (math.isfinite(n1) and math.isfinite(n2) and n1 > 0 and n2 > 0):
        raise ValueError("an index is more than naught")
    return ((n1 - n2) / (n1 + n2)) ** 2


def reflectance(n1: float, n2: float, angle_rad: float) -> tuple[float, float]:
    """Fresnel's ``(R_s, R_p)`` for light from ``n₁`` falling on ``n₂`` at
    ``angle_rad`` from the normal; ``(1, 1)`` past the critical angle."""
    if not (math.isfinite(angle_rad) and 0 <= angle_rad <= math.pi / 2):
        raise ValueError("the light falls at naught to 90° from the normal")
    normal_reflectance(n1, n2)
    sin_t = n1 * math.sin(angle_rad) / n2
    if sin_t >= 1:
        return 1.0, 1.0
    ci, ct = math.cos(angle_rad), math.sqrt(1 - sin_t * sin_t)
    rs = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2
    rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2
    return rs, rp


@dataclass(frozen=True)
class Ray:
    #: Where it meets the rod's circle, mm: x along the line of sight towards the wall, y across.
    entry_x: float
    entry_y: float
    #: Where it leaves it (None: thrown back whole where it met it).
    exit_x: float | None
    exit_y: float | None
    #: Its way on, rad from the line of sight, y-wards positive: −D through the rod, π − 2θ_i thrown back.
    heading: float
    #: Where it meets the wall, less where it would without the rod, mm (None: it never gets there).
    shift: float | None


def trace(ratio: float, b_mm: float, radius_mm: float, wall_mm: float) -> Ray:
    """The ray from a far eye passing the axis at the height ``b_mm``, to the
    back wall ``wall_mm`` behind the axis: in at ``sin θ_i = b/R``, bent to
    ``sin θ_t = sin θ_i/m``, out at the circle's point ``2θ_t − θ_i`` round from
    the line of sight, turned by ``D = 2(θ_i − θ_t)``. It never gets to the wall
    where it is thrown back whole on the way in, or turned by a right angle or
    more."""
    s = b_mm / radius_mm
    if not (math.isfinite(s) and abs(s) < 1):
        raise ValueError("a ray passes the axis within the rod's radius")
    theta_i = math.asin(s)
    entry_x, entry_y = -radius_mm * math.cos(theta_i), b_mm
    if ratio == 1:
        # No step, no bend: straight through, the shift naught exactly, not the trigonometry's last bits.
        return Ray(entry_x, entry_y, -entry_x, entry_y, 0.0, 0.0)
    t = s / ratio
    if abs(t) >= 1:
        return Ray(entry_x, entry_y, None, None, math.copysign(math.pi, s) - 2 * theta_i, None)
    theta_t = math.asin(t)
    heading = 2 * (theta_t - theta_i)
    out = 2 * theta_t - theta_i
    exit_x, exit_y = radius_mm * math.cos(out), radius_mm * math.sin(out)
    if abs(heading) >= math.pi / 2:
        return Ray(entry_x, entry_y, exit_x, exit_y, heading, None)
    return Ray(entry_x, entry_y, exit_x, exit_y, heading, exit_y + (wall_mm - exit_x) * math.tan(heading) - b_mm)


def visible_share(ratio: float, radius_mm: float, wall_mm: float, least_mm: float) -> float:
    """The share of the rod's width over which the wall's stripes are shifted
    by ``least_mm`` or more, or not seen at all: from the edge in to where
    ``|shift|`` falls under it, found by bisection; naught for no step."""
    if not (math.isfinite(least_mm) and least_mm > 0):
        raise ValueError("the least shift an eye sees is more than naught")
    if ratio == 1:
        return 0.0

    def seen(b: float) -> bool:
        s = trace(ratio, b, radius_mm, wall_mm).shift
        return s is None or abs(s) >= least_mm

    hi = radius_mm * (1 - 1e-12)
    if not seen(hi):
        return 0.0
    lo = 0.0
    for _ in range(BISECTIONS):
        mid = (lo + hi) / 2
        if seen(mid):
            hi = mid
        else:
            lo = mid
    return 1 - hi / radius_mm


def focal_mm(ratio: float, radius_mm: float) -> float | None:
    """The ball lens's ``f = m·D/(4(m − 1))`` from its centre, ``D`` = 2R; ``None``
    for no step; less than naught (a diverging lens) for ``m < 1``."""
    return None if ratio == 1 else ratio * radius_mm / (2 * (ratio - 1))


def magnification(ratio: float, radius_mm: float, wall_mm: float) -> float | None:
    """``M = f/(f − d)``, written ``1/(1 − d/f)``: how many times as wide the
    stripes look through the rod's middle, less than naught turned round;
    ``None`` with the wall at the focus."""
    power = 2 * (ratio - 1) / (ratio * radius_mm)
    under = 1 - wall_mm * power
    return None if under == 0 else 1 / under


@dataclass(frozen=True)
class Tank:
    #: n_D: the liquid's index at sodium's D line.
    liquid_n: float = LIQUIDS["water"]
    #: λ: the light's wavelength, nm (white light: its figures at the D line).
    wavelength_nm: float = SODIUM_D_NM
    #: R: the rods' radius, mm.
    radius_mm: float = 5.0
    #: d: from the rods' axis to the striped back wall, mm.
    wall_mm: float = 50.0
    #: The eye's distance from the rods, m.
    eye_m: float = 0.5
    #: The smallest angle the eye resolves, minutes of arc.
    acuity_arcmin: float = 1.0

    def __post_init__(self) -> None:
        liquid(self.liquid_n)
        if not (math.isfinite(self.wavelength_nm) and SHORTEST_NM <= self.wavelength_nm <= LONGEST_NM):
            raise ValueError(f"the light is {SHORTEST_NM:g} to {LONGEST_NM:g} nm")
        if not (math.isfinite(self.radius_mm) and THINNEST_MM <= self.radius_mm <= THICKEST_MM):
            raise ValueError(f"a rod's radius is {THINNEST_MM:g} to {THICKEST_MM:g} mm")
        if not (math.isfinite(self.wall_mm) and 2 * self.radius_mm <= self.wall_mm <= FARTHEST_WALL_MM):
            raise ValueError(f"the wall is two radii to {FARTHEST_WALL_MM:g} mm behind the rods")
        if not (math.isfinite(self.eye_m) and NEAREST_EYE_M <= self.eye_m <= FARTHEST_EYE_M):
            raise ValueError(f"the eye is {NEAREST_EYE_M:g} to {FARTHEST_EYE_M:g} m away")
        if not (math.isfinite(self.acuity_arcmin) and SHARPEST_ARCMIN <= self.acuity_arcmin <= DULLEST_ARCMIN):
            raise ValueError(f"the eye resolves {SHARPEST_ARCMIN:g} to {DULLEST_ARCMIN:g} minutes of arc")


def least_shift_mm(tank: Tank) -> float:
    """The smallest shift on the wall the eye sees: its angle at the wall's distance."""
    return (1000 * tank.eye_m + tank.wall_mm) * math.tan(math.radians(tank.acuity_arcmin / 60))


@dataclass(frozen=True)
class RodFigures:
    #: The glass's index at the tank's light, and m = n_glass/n_liquid.
    index: float
    ratio: float
    #: R₀: what a face throws back head on.
    reflectance: float
    #: The rod as a lens: f from the axis, mm (None: no step); the stripes' width through its middle.
    focal_mm: float | None
    magnification: float | None
    #: The share of its width where the eye sees the stripes shifted.
    share: float
    #: Where glass and liquid agree, nm (None: nowhere), and the liquid that matches it at the tank's light.
    crossing_nm: float | None
    matched_n: float


@dataclass(frozen=True)
class CloakFigures:
    #: The liquid's index at the tank's light; the least shift the eye sees, mm.
    liquid_index: float
    least_mm: float
    boro: RodFigures
    soda: RodFigures


def _rod(glass: Medium, tank: Tank, fluid: Medium, least: float) -> RodFigures:
    n_glass = index_at(glass, tank.wavelength_nm)
    n_liquid = index_at(fluid, tank.wavelength_nm)
    ratio = n_glass / n_liquid
    matched_n = matched_index(glass, tank.wavelength_nm)
    return RodFigures(
        index=n_glass,
        ratio=ratio,
        reflectance=normal_reflectance(n_glass, n_liquid),
        focal_mm=focal_mm(ratio, tank.radius_mm),
        magnification=magnification(ratio, tank.radius_mm, tank.wall_mm),
        share=visible_share(ratio, tank.radius_mm, tank.wall_mm, least),
        crossing_nm=crossing_nm(glass, fluid),
        matched_n=matched_n,
    )


def figures(tank: Tank) -> CloakFigures:
    """The page's numbers for ``tank``."""
    fluid = liquid(tank.liquid_n)
    least = least_shift_mm(tank)
    liquid_index = index_at(fluid, tank.wavelength_nm)
    boro, soda = _rod(GLASSES["boro"], tank, fluid, least), _rod(GLASSES["soda"], tank, fluid, least)
    return CloakFigures(liquid_index=liquid_index, least_mm=least, boro=boro, soda=soda)
