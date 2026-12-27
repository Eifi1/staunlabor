"""The magnet on the sun (the page ``zeeman``): a dark line of iron over a sunspot, split by the spot's field, blurred by the
unrest of the gas, and the field read back from the distance of the parts, as George Ellery Hale did in 1908.

A slit lies across a sunspot, a spectrograph spreads the light behind every point of it into its colours. One narrow piece of
that spectrum is kept, with one dark line of iron in it.

**The splitting** (:func:`shift_pm`). In a field ``B`` the line falls into three parts: one stays (π), two move by
``Δλ = e/(4π·m_e·c)·g·λ²·B`` to either side (σ). (S. A. Murray, arXiv:1301.5601, equation 3.6; Wikipedia, "Zeeman effect"; with
Å and gauss the constant is 4.67·10⁻¹³, Komori et al., arXiv:2508.09030, equation 1.) ``g`` says how strongly the line answers. All the lines
here have one level of three states and one that does not split, or two with the same ``g``: they fall into exactly three
parts. Their wavelengths, ``g`` and depths are Quintero Noda et al.'s (arXiv:2106.05084, table 1); that of the line with
``g = 0`` is Löhner-Böttcher et al.'s (arXiv:1901.07606, table 1, its lowest light 0.14).

**What of it one sees** (in :func:`light`) hangs on the angle ``γ`` between the field and the line of sight: the middle part
takes ``½·sin²γ`` of the line's depth, each outer one ``¼·(1 + cos²γ)`` (Murray, equation 3.16). Along the field the middle one
is gone, Hale's pairs. The outer two are circularly polarised in opposite senses; a filter that passes one sense adds or takes
off ``½·cos γ`` (equation 3.19).

**The blur** (:func:`width_pm`): every part is a Gaussian as wide as the motion of the atoms makes it, ``(λ/c)·√(2kT/m + ξ²)``
to 1/e of its depth, ``ξ`` for every other unrest and the instrument (Wikipedia, "Doppler broadening").

**The spot** (:func:`field_here`): ``B(ρ) = B₀/(1 + ρ²)`` at the distance ``ρ`` from the middle in units of its radius, after
Beckers and Schröter 1969 (as Neukirch and Martens give it, astro-ph/9711351, equation 36), and no field outside. At the edge half the
field of the middle is left.

**Reading back** (:func:`ruler_t`): ``B = D/(2·e/(4π·m_e·c)·g·λ²)`` for two outer parts ``D`` apart. With the filter turned
from one sense to the other the line's centre of gravity jumps by ``2·Δλ·cos γ``: only the field's part along the line of sight
(del Toro Iniesta and Ruiz Cobo, arXiv:1610.10039, equation 58).

**Hale's numbers** (Astrophysical Journal 28, 315, 1908, table I). His pair at 6302.71 Å stood 0.252 Å apart in the spot, and
1.230 Å in his laboratory at "about 15,000 gausses", perhaps 1000 off. The ratio over four iron lines, 5.1, gave him 2900
gauss. Today's formula makes 2720 of the 0.252 Å. (On his wavelength scale the line of today's 6302.49 Å stands 0.22 Å higher,
as its neighbour 6301.50 does.)

**What it leaves out.** The line's depth adds up as in thin gas; in the real, thick gas a deep line saturates and the parts'
shares shift. The depths are those of the quiet sun, not of a spot. One angle for the whole spot, though its field stands
upright in the middle and nearly lies down at the edge; no motion of the gas as a whole, no scattered light, no second
magnetic patch in the same picture.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Line = Literal["fe6302", "fe5250", "fe15648", "fe5434"]
Filter = Literal["none", "one", "other"]

#: CODATA 2022 (NIST): the electron's mass, kg, the atomic mass unit, kg; the charge, C, light, m/s, and k, J/K, are exact.
ELECTRON_KG = 9.1093837139e-31
UNIT_KG = 1.66053906892e-27
CHARGE_C = 1.602176634e-19
LIGHT_M_S = 299_792_458.0
BOLTZMANN_J_K = 1.380649e-23
#: An iron atom, in atomic mass units.
IRON_U = 55.845

#: The lines of iron: the wavelength in nm, how strongly it answers to a field (g), its depth in the quiet sun as a share of
#: the light beside it, and how far to either side the page draws, pm.
LINE_NM: dict[str, float] = {"fe6302": 630.24932, "fe5250": 525.02086, "fe15648": 1564.8514, "fe5434": 543.45232}
LINE_G: dict[str, float] = {"fe6302": 2.5, "fe5250": 3.0, "fe15648": 3.0, "fe5434": 0.0}
LINE_DEPTH: dict[str, float] = {"fe6302": 0.656, "fe5250": 0.715, "fe15648": 0.300, "fe5434": 0.86}
WINDOW_PM: dict[str, float] = {"fe6302": 45.0, "fe5250": 45.0, "fe15648": 250.0, "fe5434": 45.0}
#: What each filter adds of the circular part.
FILTER: dict[str, float] = {"none": 0.0, "one": 1.0, "other": -1.0}

#: What the page's sliders reach: the field in the spot's middle, T, its angle to the line of sight, degrees, the gas's
#: temperature, K, the other unrest, km/s, and the place on the slit in radii of the spot.
FIELD_T = (0.0, 0.65)
ANGLE_DEG = (0.0, 180.0)
KELVIN = (3000.0, 6000.0)
MOTION_KM_S = (0.0, 5.0)
ACROSS = (-1.5, 1.5)

#: A dark line counts as seen if it stands out from the light beside it by this share. A choice.
STANDS_OUT = 0.02
#: The points a profile is searched at.
POINTS = 601


@dataclass(frozen=True)
class Spot:
    line: Line = "fe6302"
    #: B₀: in the middle of the spot. Hale's 2900 gauss.
    field_t: float = 0.29
    #: γ: 0 with the field towards us, 90 across the line of sight, 180 away from us.
    angle_deg: float = 60.0
    kelvin: float = 4000.0
    #: ξ: every other unrest, and the instrument. Assumed.
    motion_km_s: float = 2.0
    #: ρ: where on the slit one looks, 0 the middle, 1 the edge.
    across: float = 0.0
    filter: Filter = "none"

    def __post_init__(self) -> None:
        if self.line not in LINE_NM:
            raise ValueError("the line is one of the four of iron")
        if self.filter not in FILTER:
            raise ValueError("the filter is none, one or other")
        for value, (low, high), says in (
            (self.field_t, FIELD_T, "the field is 0 to 0.65 T"),
            (self.angle_deg, ANGLE_DEG, "the angle is 0 to 180 degrees"),
            (self.kelvin, KELVIN, "the gas is 3000 to 6000 K hot"),
            (self.motion_km_s, MOTION_KM_S, "the other unrest is 0 to 5 km/s"),
            (self.across, ACROSS, "the slit reaches 1.5 radii to either side"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


def _per_tesla_pm(line: str) -> float:
    """``e/(4π·m_e·c)·g·λ²``: how far one tesla moves the line's outer parts, pm."""
    per_metre = CHARGE_C / (4 * math.pi * ELECTRON_KG * LIGHT_M_S)
    return per_metre * LINE_G[line] * (LINE_NM[line] * 1e-9) ** 2 * 1e12


def field_here(spot: Spot) -> float:
    """``B₀/(1 + ρ²)`` inside the spot, naught outside, T."""
    return spot.field_t / (1 + spot.across**2) if abs(spot.across) <= 1 else 0.0


def shift_pm(spot: Spot) -> float:
    """How far the outer parts stand from the middle at this place, pm."""
    return _per_tesla_pm(spot.line) * field_here(spot)


def width_pm(spot: Spot) -> float:
    """``(λ/c)·√(2kT/m + ξ²)``: from the middle of one part to where 1/e of its depth is left, pm."""
    heat = 2 * BOLTZMANN_J_K * spot.kelvin / (IRON_U * UNIT_KG)
    return LINE_NM[spot.line] * 1000 * math.sqrt(heat + (spot.motion_km_s * 1000) ** 2) / LIGHT_M_S


def light(spot: Spot, offset_pm: float) -> float:
    """The light ``offset_pm`` beside the line's own place, as a share of the light where no line is."""
    cos = math.cos(math.radians(spot.angle_deg))
    shift, width, sense = shift_pm(spot), width_pm(spot), FILTER[spot.filter]

    def part(centre: float) -> float:
        return math.exp(-(((offset_pm - centre) / width) ** 2))

    middle = (1 - cos**2) / 2 * part(0.0)
    red = ((1 + cos**2) / 4 + sense * cos / 2) * part(shift)
    blue = ((1 + cos**2) / 4 - sense * cos / 2) * part(-shift)
    return 1 - LINE_DEPTH[spot.line] * (middle + red + blue)


def lines_seen(spot: Spot) -> int:
    """How many dark lines stand side by side, each :data:`STANDS_OUT` darker than the light on both its sides."""
    window = WINDOW_PM[spot.line]
    seen, falling, turn = 0, False, 1.0
    for k in range(POINTS):
        now = light(spot, -window + 2 * window * k / (POINTS - 1))
        if falling:
            turn = min(turn, now)
            if now >= turn + STANDS_OUT:
                seen, falling, turn = seen + 1, False, now
        else:
            turn = max(turn, now)
            if now <= turn - STANDS_OUT:
                falling, turn = True, now
    return seen


def ruler_t(line: Line, apart_pm: float) -> float | None:
    """The field that puts the outer parts ``apart_pm`` apart, T; ``None`` for a line that does not answer."""
    if line not in LINE_NM:
        raise ValueError("the line is one of the four of iron")
    if not (math.isfinite(apart_pm) and apart_pm >= 0):
        raise ValueError("the distance is a number from naught")
    per_tesla = _per_tesla_pm(line)
    return apart_pm / (2 * per_tesla) if per_tesla else None


@dataclass(frozen=True)
class ZeemanFigures:
    #: The field at the place on the slit, T, and how far apart it puts the outer parts, pm.
    here_t: float
    apart_pm: float
    #: One part from half its depth to half its depth, pm.
    wide_pm: float
    seen: int
    #: How far the line's centre of gravity jumps when the filter is turned from the other sense to the one, pm.
    jump_pm: float
    #: The field from which two lines begin to part, seen along the field, T; None for a line that does not answer.
    parts_from_t: float | None


def figures(spot: Spot) -> ZeemanFigures:
    """The page's numbers for ``spot``."""
    shift, width = shift_pm(spot), width_pm(spot)
    return ZeemanFigures(
        here_t=field_here(spot),
        apart_pm=2 * shift,
        wide_pm=2 * math.sqrt(math.log(2)) * width,
        seen=lines_seen(spot),
        jump_pm=2 * shift * math.cos(math.radians(spot.angle_deg)),
        # Two equal Gaussians have one lowest point until their centres are √2 widths apart.
        parts_from_t=ruler_t(spot.line, math.sqrt(2) * width),
    )
