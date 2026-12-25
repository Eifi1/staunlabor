"""The rope into space (the page ``spaceelevator``): a rope from the equator past the geostationary orbit, held up by its
own turning with the Earth, and how much thicker it has to be in the middle than at its foot to carry itself.

**The source** is P. K. Aravind, "The physics of the space elevator", *American Journal of Physics* 75(2), 2007, 125-130
(https://doi.org/10.1119/1.2404957), beside J. Pearson, "The orbital tower", *Acta Astronautica* 2, 1975, 785-799. On a
rope that turns with the Earth every kilogram is pulled down by ``GM/r**2`` and flung out by ``omega**2 * r``
(:func:`pull_m_s2`); the two are equal at ``r_g = (GM/omega**2)**(1/3)``. From the foot up to ``r_g`` the rope hangs, above
it the rope is flung outwards, so the tension is greatest there (their eqs. 1-3).

**An evenly thick rope** with a loose foot has the stress ``rho * W(r)`` at ``r``, ``W`` being the work to lift a kilogram
there against that pull (:func:`work_j_kg`). It hangs from as high as that stays under what the material may bear.

**A tapered rope** has the same stress ``T`` everywhere: ``A(r) = A_s * exp(rho * W(r)/T)`` (their eq. 7). ``T`` is the
strength over the safety factor. The foot is as thick as the weight of a load at the ground asks for, ``A_s*T = m*(g -
omega**2*R)``. The rope's mass is ``rho * A`` summed over its length (Simpson; their eq. 11), and the counterweight at the
upper end is the mass whose surplus of flinging over gravity is ``A*T`` there (their eq. 9).

**The page's rope** takes 43 GPa from the strongest nanotube bundles measured, centimetres long (Y. Bai et al., "Carbon
nanotube bundles with tensile strength over 80 GPa", *Nature Nanotechnology* 13, 2018, 589-595): their "engineering" value,
which counts the tubes' hollows as cross-section, as a density of 1300 kg/m³ (Aravind's) does. Half of it is used.

**Constants**: ``GM`` and the equatorial radius of WGS 84, the Earth's turn in a sidereal day. Aravind's own are rounded
(6370 km, 42 300 km), which is why his figures differ a little from these.

**Left out**: that the rope stretches, wind, lightning, space debris, atomic oxygen, the Moon's pull, swinging, the push
sideways on a climbing cabin (Coriolis), several cabins at once, how the rope would be made and hung. The strengths are
those of short samples; that a rope of a hundred thousand kilometres has them is assumed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The Earth's ``GM``, m³/s², and equatorial radius, m (WGS 84), and its turn, rad/s, in a sidereal day of 86 164.0905 s.
GM = 3.986004418e14
RADIUS_M = 6_378_137.0
OMEGA = 2 * math.pi / 86_164.0905
#: Standard gravity, m/s², for the breaking length.
G0 = 9.80665
#: The Earth's mass, kg, to compare a rope with.
EARTH_KG = 5.97e24
#: The geostationary orbit's distance from the Earth's middle, m, and its height above the equator, km.
GEO_M = (GM / OMEGA**2) ** (1 / 3)
GEO_KM = (GEO_M - RADIUS_M) / 1000
#: The height, km, up to which an evenly thick rope holds itself up with no counterweight (Aravind's eq. 5).
BALANCE_KM = (RADIUS_M / 2 * (math.sqrt(1 + 8 * (GEO_M / RADIUS_M) ** 3) - 1) - RADIUS_M) / 1000
#: The bounds of :class:`Rope`.
STRENGTH_GPA = (2.0, 150.0)
DENSITY = (900.0, 8000.0)
MARGIN = (1.0, 3.0)
LOAD_T = (0.1, 20.0)
TOP_KM = (40_000.0, 143_000.0)
#: Simpson's panels over the rope, and how often the height an even rope hangs from is halved out.
PANELS = 2000
HALVINGS = 60


@dataclass(frozen=True)
class Rope:
    """The material's strength, GPa, and density, kg/m³; how many times stronger it is than it is loaded; the load at the
    foot, t; the height of the upper end, km; and that of the cabin on it, km."""

    strength_gpa: float = 43.0
    density: float = 1300.0
    margin: float = 2.0
    load_t: float = 1.0
    top_km: float = 100_000.0
    place_km: float = 400.0

    def __post_init__(self) -> None:
        bounds = (
            (self.strength_gpa, STRENGTH_GPA, "the strength is 2 to 150 GPa"),
            (self.density, DENSITY, "the density is 900 to 8000 kg/m³"),
            (self.margin, MARGIN, "the safety factor is 1 to 3"),
            (self.load_t, LOAD_T, "the load is 0.1 to 20 t"),
            (self.top_km, TOP_KM, "the rope ends 40 000 to 143 000 km up"),
        )
        for value, (low, high), words in bounds:
            if not low <= value <= high:
                raise ValueError(words)
        if not 0 <= self.place_km <= self.top_km:
            raise ValueError("the cabin is between the ground and the rope's upper end")


@dataclass(frozen=True)
class Figures:
    """The stress the rope may bear, GPa, and the length of itself it could carry in the gravity at the ground, km; for an
    evenly thick rope the greatest stress, GPa, and the height from which it can hang down to the ground, km (None: from
    the geostationary orbit); for the tapered rope its cross-section in the middle over that at the foot, the diameters
    there if it is round, m, its mass, kg, the same in Earths, and the counterweight's, kg; and what the cabin weighs where it
    is over its weight on the ground (below naught: it is flung outwards)."""

    work_gpa: float
    breaking_km: float
    even_gpa: float
    even_km: float | None
    taper: float
    foot_m: float
    middle_m: float
    rope_kg: float
    earths: float
    counter_kg: float
    felt: float


def _height(height_km: float) -> float:
    """The distance from the Earth's middle, m."""
    if not 0 <= height_km <= BALANCE_KM:
        raise ValueError("the height is 0 to 143 780 km")
    return RADIUS_M + 1000 * height_km


def pull_m_s2(height_km: float) -> float:
    """What pulls at a kilogram that turns with the Earth, m/s²: down is positive, naught in the geostationary orbit."""
    r = _height(height_km)
    return GM / r**2 - OMEGA**2 * r


def work_j_kg(height_km: float) -> float:
    """The work to lift a kilogram along the rope from the ground, J/kg: greatest in the geostationary orbit."""
    r = _height(height_km)
    return GM * (1 / RADIUS_M - 1 / r) - OMEGA**2 * (r**2 - RADIUS_M**2) / 2


def area_ratio(rope: Rope, height_km: float) -> float:
    """The tapered rope's cross-section at a height over that at its foot."""
    return math.exp(rope.density * work_j_kg(height_km) * rope.margin / (rope.strength_gpa * 1e9))


def _even_km(rope: Rope, work_pa: float) -> float | None:
    """The height from which an evenly thick rope hangs down to the ground without tearing at its top."""
    if rope.density * work_j_kg(GEO_KM) <= work_pa:
        return None
    low, high = 0.0, GEO_KM
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rope.density * work_j_kg(middle) > work_pa:
            high = middle
        else:
            low = middle
    return low


def figures(rope: Rope) -> Figures:
    """What the page's readouts say of the rope."""
    work_pa = rope.strength_gpa * 1e9 / rope.margin
    foot = 1000 * rope.load_t * pull_m_s2(0) / work_pa
    taper = area_ratio(rope, GEO_KM)
    step = rope.top_km / PANELS
    total = 0.0
    for k in range(PANELS + 1):
        share = 1 if k in (0, PANELS) else 4 if k % 2 else 2
        total += share * area_ratio(rope, rope.top_km * k / PANELS)
    mass = rope.density * foot * total * step * 1000 / 3
    return Figures(
        work_gpa=work_pa / 1e9,
        breaking_km=work_pa / (rope.density * G0) / 1000,
        even_gpa=rope.density * work_j_kg(GEO_KM) / 1e9,
        even_km=_even_km(rope, work_pa),
        taper=taper,
        foot_m=math.sqrt(4 * foot / math.pi),
        middle_m=math.sqrt(4 * foot * taper / math.pi),
        rope_kg=mass,
        earths=mass / EARTH_KG,
        counter_kg=work_pa * foot * area_ratio(rope, rope.top_km) / -pull_m_s2(rope.top_km),
        felt=pull_m_s2(rope.place_km) / pull_m_s2(0),
    )
