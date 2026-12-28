"""Hot water in a cold glass: how the heat walks through the wall, how hard the warm inside pulls the cold outside, and whether that is more
than the glass bears (the page ``crackedglass``).

**The wall** is a flat piece of the glass's side, ``H`` thick. At the first moment water of one temperature stands against its inner face and
gives heat in proportion to the difference (``h``, the heat transfer coefficient); the outer face, in air, is taken to lose none. That is one
half of the plate, ``2H`` thick and shocked from both sides, of T. J. Lu and N. A. Fleck, "The Thermal Shock Resistance of Solids" (*Acta
Materialia* 46, 4755, 1998): their middle is the outside here. The temperature is their Eq. (4), a series over the roots of
``β·tan β = Bi`` (their Eq. (6)), ``Bi = h·H/k`` the Biot number (:func:`roots`, :func:`moment`).

**The stress** (:func:`tension_mpa`). The round wall is closed on itself, so it can grow as a whole but not bend: each layer is held to the
wall's mean temperature, ``σ = E·α/(1 − ν)·(T_mean − T)`` along the surface in both directions, pull positive. Hot water squeezes the inside
and pulls the outside; cold water in a hot glass does the reverse, harder and earlier. The pull is always greatest at one of the two faces,
since the temperature rises or falls all the way through. It breaks where the pull reaches the glass's strength (:func:`crack_s`).

**The series** is cut after :data:`TERMS` roots; what is missing of it at the start is carried by the next root (:func:`_modes`), so it is
exact at the start and, but for the first tenth of a second of a cold shock, to many digits after it.

**The spoon** (:func:`water_met_c`) is a lump of steel at room temperature that has come to one temperature with the water before the wall
feels it: the most its bare heat capacity can do. That it breaks up the stream, and so changes ``h``, is not in it.

**Assumed, and said so on the page:** ``h`` = 1000 W/(m²·K) (water: 500 to 10 000 by Wikipedia's "Heat transfer coefficient"), the
strength of 13 MPa, the water's and the spoon's mass. Glass has no strength of its own: it goes by its deepest scratch.

**What it leaves out:** the base and the rim, where the wall is thicker, bent or cut and where many glasses really break; that the glass cools
the water beside it; scratches that grow under a lasting pull; how far a crack runs once it has started; stresses left from the making.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Kind:
    """A glass: α (1/K), E (MPa), ν, ρ (kg/m³), c (J/(kg·K)), k (W/(m·K))."""

    expansion: float
    young_mpa: float
    poisson: float
    density: float
    heat_capacity: float
    conductivity: float


#: Soda-lime glass by EN 572-1 (as in ``prince_rupert``); borosilicate glass 3.3 by Schott's sheets for Duran and Borofloat 33 (its c).
KINDS = {
    "soda": Kind(9e-6, 70_000.0, 0.2, 2500.0, 720.0, 1.0),
    "boro": Kind(3.3e-6, 63_000.0, 0.2, 2230.0, 830.0, 1.2),
}

#: The spoon: its mass (kg), steel's specific heat, J/(kg·K), and the room it lay in, °C; the water's specific heat; and a glassful, kg.
SPOON_KG = 0.03
STEEL_C = 466.0
ROOM_C = 20.0
WATER_C = 4181.0
GLASSFUL_KG = 0.2

#: How many roots the series keeps, and how many times as long as to its greatest pull the page follows the wall.
TERMS = 120
FOLLOWED = 3.0
#: At how many places across the wall, both faces among them, the page draws it.
PLACES = 41

#: The page's ends: the wall, mm; the glass's and the water's temperature, °C; h, W/(m²·K); the strength, MPa.
WALL = (1.0, 12.0)
DEGREES = (0.0, 100.0)
TRANSFER = (300.0, 3000.0)
STRENGTH = (5.0, 50.0)


@dataclass(frozen=True)
class Setup:
    wall_mm: float = 8.0
    glass_c: float = 20.0
    water_c: float = 100.0
    transfer: float = 1000.0
    strength_mpa: float = 13.0
    kind: str = "soda"
    spoon: bool = False

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the wall, mm,", self.wall_mm, WALL),
            ("the glass, °C,", self.glass_c, DEGREES),
            ("the water, °C,", self.water_c, DEGREES),
            ("the heat transfer, W/(m²·K),", self.transfer, TRANSFER),
            ("the strength, MPa,", self.strength_mpa, STRENGTH),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is from {least:g} to {most:g}")
        if self.kind not in KINDS:
            raise ValueError("the glass is soda or boro")


@dataclass(frozen=True)
class Shock:
    """What the reckoning of one wall keeps: the roots, each root's share of the pull at the face that is pulled, H²/κ in seconds, the pull
    in MPa if one face changed all the way and the rest not at all, and the water's temperature at the wall."""

    roots: tuple[float, ...]
    shares: tuple[float, ...]
    unit_s: float
    full_mpa: float
    water_c: float
    peak_s: float


def biot(s: Setup) -> float:
    """``Bi = h·H/k``: how much harder the heat gets through the wall than into it."""
    return s.transfer * s.wall_mm / 1000 / KINDS[s.kind].conductivity


def roots(bi: float) -> tuple[float, ...]:
    """The first ``TERMS + 1`` roots of ``β·tan β = Bi``, one in each ``(nπ, nπ + π/2)``, by halving."""
    found = []
    for n in range(TERMS + 1):
        low, high = n * math.pi, (n + 0.5) * math.pi
        for _ in range(60):
            middle = (low + high) / 2
            if middle * math.sin(middle - n * math.pi) < bi * math.cos(middle - n * math.pi):
                low = middle
            else:
                high = middle
        found.append((low + high) / 2)
    return tuple(found)


def _modes(betas: tuple[float, ...], place: float, less_mean: bool) -> tuple[float, ...]:
    """Each root's share of what is left of the first difference at ``place`` (0 the outside, 1 the inside), of it less the wall's mean if
    asked. The last root carries what the cut series lacks: at the start the difference is whole everywhere."""
    shares = []
    for beta in betas[:-1]:
        weight = 2 * math.sin(beta) / (beta + math.sin(beta) * math.cos(beta))
        mean = math.sin(beta) / beta if less_mean else 0.0
        shares.append(weight * (math.cos(beta * place) - mean))
    whole = 0.0 if less_mean else 1.0
    return (*shares, whole - sum(shares))


def _left(betas: tuple[float, ...], shares: tuple[float, ...], fourier: float) -> float:
    """The series at the Fourier number ``κt/H²``."""
    return sum(share * math.exp(-beta * beta * fourier) for beta, share in zip(betas, shares, strict=True))


def _peak(betas: tuple[float, ...], shares: tuple[float, ...]) -> float:
    """The Fourier number of the greatest pull, by halving in its logarithm: the pull rises up to it and falls after it."""
    slopes = tuple(-beta * beta * share for beta, share in zip(betas, shares, strict=True))
    low, high = math.log(1e-4), math.log(10.0)
    for _ in range(60):
        middle = (low + high) / 2
        if _left(betas, slopes, math.exp(middle)) > 0:
            low = middle
        else:
            high = middle
    return math.exp((low + high) / 2)


def mixed_c(water_c: float, water_kg: float) -> float:
    """The water and the cold spoon once they have come to one temperature."""
    spoon, water = SPOON_KG * STEEL_C, water_kg * WATER_C
    return (water * water_c + spoon * ROOM_C) / (water + spoon)


def shock(s: Setup) -> Shock:
    """The wall ``s`` from the moment the water meets it."""
    kind = KINDS[s.kind]
    betas = roots(biot(s))
    water = mixed_c(s.water_c, GLASSFUL_KG) if s.spoon else s.water_c
    # Hot water pulls the outside, whose difference to the water lags behind the mean's; cold water the inside, whose runs ahead of it.
    hot = water >= s.glass_c
    shares = _modes(betas, 0.0 if hot else 1.0, less_mean=True)
    if not hot:
        shares = tuple(-share for share in shares)
    unit = (s.wall_mm / 1000) ** 2 * kind.density * kind.heat_capacity / kind.conductivity
    return Shock(
        roots=betas,
        shares=shares,
        unit_s=unit,
        full_mpa=kind.young_mpa * kind.expansion / (1 - kind.poisson) * abs(water - s.glass_c),
        water_c=water,
        peak_s=unit * _peak(betas, shares),
    )


def tension_mpa(k: Shock, seconds: float) -> float:
    """The greatest pull in the wall after so many seconds: at its outside under hot water, at its inside under cold."""
    return k.full_mpa * max(0.0, _left(k.roots, k.shares, seconds / k.unit_s))


def crack_s(s: Setup, k: Shock) -> float | None:
    """When the pull reaches the strength, by halving on its way up; ``None`` where it never does."""
    if tension_mpa(k, k.peak_s) < s.strength_mpa:
        return None
    low, high = 0.0, k.peak_s
    for _ in range(50):
        middle = (low + high) / 2
        if tension_mpa(k, middle) < s.strength_mpa:
            low = middle
        else:
            high = middle
    return high


@dataclass(frozen=True)
class Moment:
    #: Across the wall from the water to the air: the temperatures, °C, and the stresses along the wall, MPa, pull positive.
    temps_c: tuple[float, ...]
    stress_mpa: tuple[float, ...]


def moment(s: Setup, k: Shock, seconds: float) -> Moment:
    """The wall after so many seconds, at :data:`PLACES` evenly spaced places."""
    temps, stress = [], []
    fourier = seconds / k.unit_s
    # What is cooler than the wall's mean is pulled: under hot water what lacks the most of the water's heat, under cold what lacks the least.
    sign = 1 if k.water_c >= s.glass_c else -1
    for i in range(PLACES):
        place = 1 - i / (PLACES - 1)
        temps.append(
            k.water_c + (s.glass_c - k.water_c) * _left(k.roots, _modes(k.roots, place, less_mean=False), fourier)
        )
        stress.append(sign * k.full_mpa * _left(k.roots, _modes(k.roots, place, less_mean=True), fourier))
    return Moment(tuple(temps), tuple(stress))


@dataclass(frozen=True)
class GlassFigures:
    biot: float
    #: The greatest pull, when it comes, and how long the page follows the wall.
    peak_mpa: float
    peak_s: float
    end_s: float
    #: When it cracks; ``None`` where it holds.
    crack_s: float | None
    #: The difference between water and glass this wall just bears.
    bears_k: float
    #: By how much the spoon would change a glassful's temperature: colder positive.
    spoon_k: float


def figures(s: Setup, k: Shock) -> GlassFigures:
    """The page's numbers for the wall ``s``."""
    kind = KINDS[s.kind]
    peak = tension_mpa(k, k.peak_s)
    per_degree = kind.young_mpa * kind.expansion / (1 - kind.poisson) * _left(k.roots, k.shares, k.peak_s / k.unit_s)
    return GlassFigures(
        biot=biot(s),
        peak_mpa=peak,
        peak_s=k.peak_s,
        end_s=FOLLOWED * k.peak_s,
        crack_s=crack_s(s, k),
        bears_k=s.strength_mpa / per_degree,
        spoon_k=s.water_c - mixed_c(s.water_c, GLASSFUL_KG),
    )


def by_thickness(s: Setup, walls: tuple[float, ...]) -> tuple[float, ...]:
    """The greatest pull in walls of these thicknesses, mm, everything else as in ``s``."""
    pulls = []
    for wall in walls:
        k = shock(replace(s, wall_mm=wall))
        pulls.append(tension_mpa(k, k.peak_s))
    return tuple(pulls)
