"""The track bends (the page ``curvedtrack``): one charged particle in a chamber between a magnet's poles, and what its track gives away.

The chamber is the size of Anderson's of 1932, 17 cm by 17 cm, a plate of lead across its middle, the field into the picture
(C. D. Anderson, Nobel lecture 1936). A particle comes straight at the plate's middle, from below or from above.

**The bend.** ``p = q·B·r``, in the units used here ``p = 299.79·B·r`` MeV/c, tesla and metres (Particle Data Group 2024, eq. 35.59,
which rounds to 0.3 GeV/c). A plus bends to its own left, a minus to its own right; which side that is in the picture depends on
where it comes from. So a plus from below and a minus from above leave the same track.

**The plate.** An electron or a positron loses ``dE/dx = −(E + E_c)/X₀``: what it radiates goes with its energy, the rest is one critical
energy a radiation length (Rossi's definition, PDG §34.4.4). Integrated: ``E = (E₀ + E_c)·e^(−x/X₀) − E_c``. Muons and protons lose by
the Bethe equation (PDG eq. 34.5) without its density term, stepped with the midpoint rule, 2 % of the energy at most a step. Below the
speed at which ``2·m_e·c²·β² = e·I`` the equation fails; its value there is kept, which meets NIST's ranges of protons in air to 7 %.

**The gas** is taken as air at one atmosphere and 20 °C, by the same equation; electrons lose air's minimum, 2.2 keV a centimetre.
The droplets a centimetre go as ``1/β²``, the Bethe equation's leading factor.

**Left out.** Chance: a single electron may lose far more or less in lead than this mean, and Anderson's had 23 MeV left, not 16. The
mean itself is an approximation: by NIST's ESTAR table for electrons about 19 MeV are left behind 6 mm. The scattering that kinks a track at the plate and in the gas, the bend inside the plate, nuclear collisions, decays, annihilation, a flight that
leaves the picture's plane, the logarithm in the droplets' number, and what a drop needs to grow.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: ``c`` in the units of the bend: MeV/c for a tesla and a metre.
BEND = 299.792458
#: Rest energies, MeV (CODATA 2022).
MASS_MEV = {"electron": 0.51099895069, "muon": 105.6583755, "proton": 938.27208943}
#: The Bethe equation's ``K``, MeV cm²/mol (PDG table 34.1).
BETHE_K = 0.307075
#: Z/A, the mean excitation energy in MeV and the density in g/cm³ (PDG, atomic and nuclear properties).
MEDIA = {"air": (0.49919, 85.7e-6, 1.205e-3), "lead": (82 / 207.2, 823e-6, 11.35)}
#: What a fast electron loses in air, MeV/cm.
AIR_LEAST = 2.187e-3
#: Lead's radiation length, cm, and its critical energy for a minus and for a plus, MeV.
RADIATION_CM = 0.5612
CRITICAL_MEV = {-1: 7.43, 1: 7.16}

#: The chamber's half width, cm.
HALF_CM = 8.5
#: The sliders' ends.
MOMENTUM = (35.0, 500.0)
FIELD_T = (0.3, 2.4)
PLATE_MM = (0.0, 20.0)
#: From this ratio of the bends on, the page says that one sees it (chosen).
SEEN = 1.1

#: Below this energy a particle has stopped, MeV.
AT_REST = 1e-3
#: The largest share of its energy a particle loses in a step.
STEP_SHARE = 0.02
#: The drawing's steps, cm, and as a share of the radius.
STEP_CM = 0.1
STEP_TURN = 0.05
#: Points closer to the last one kept than this, cm, are not drawn.
APART_CM = 0.05


@dataclass(frozen=True)
class Setup:
    """The particle, its charge, where it comes from, its momentum at the plate in MeV/c, the field, and the plate, 0 for none."""

    particle: str = "electron"
    charge: int = 1
    from_below: bool = True
    momentum_mev: float = 63.0
    field_t: float = 1.5
    plate_mm: float = 6.0

    def __post_init__(self) -> None:
        if self.particle not in MASS_MEV:
            raise ValueError("the particle is an electron, a muon or a proton")
        if self.charge not in (-1, 1):
            raise ValueError("the charge is plus or minus one")
        if not MOMENTUM[0] <= self.momentum_mev <= MOMENTUM[1]:
            raise ValueError("the momentum is 35 to 500 MeV/c")
        if not FIELD_T[0] <= self.field_t <= FIELD_T[1]:
            raise ValueError("the field is 0.3 to 2.4 T")
        if not PLATE_MM[0] <= self.plate_mm <= PLATE_MM[1]:
            raise ValueError("the plate is 0 to 20 mm thick")


@dataclass(frozen=True)
class State:
    """A particle at one place: momentum, kinetic energy, the bend's radius, its share of light's speed, its droplets a centimetre
    as a multiple of a particle's at light's speed."""

    momentum_mev: float
    kinetic_mev: float
    radius_cm: float
    beta: float
    drops: float


@dataclass(frozen=True)
class CurvedtrackFigures:
    #: Which side of the picture the track bends to, −1 left, 1 right.
    side: int
    before: State
    #: ``None`` if the plate stops it.
    after: State | None
    lost_mev: float
    #: What the track tells: "twin", "barely", "reads", "slows" or "stopped".
    verdict: str
    #: How far a proton on the bend behind the plate (before it, if nothing comes out) gets in the gas, cm.
    proton_range_cm: float
    #: The track before and behind the plate, in the order it is flown: x, y in cm and the droplets.
    before_cm: list[list[float]]
    after_cm: list[list[float]]
    #: Where the track ends: "wall", "plate" or "gas".
    end: str


def kinetic(mass: float, momentum: float) -> float:
    """``T = p²/(E + m)``, without the small difference of two large numbers."""
    return momentum**2 / (math.hypot(momentum, mass) + mass)


def momentum_of(mass: float, energy: float) -> float:
    """``p`` for a kinetic energy."""
    return math.sqrt(energy * (energy + 2 * mass))


def state(mass: float, momentum: float, field_t: float) -> State:
    """Everything the momentum gives away once the mass is known."""
    beta = momentum / math.hypot(momentum, mass)
    return State(
        momentum_mev=momentum,
        kinetic_mev=kinetic(mass, momentum),
        radius_cm=100 * momentum / (BEND * field_t),
        beta=beta,
        drops=1 / beta**2,
    )


def bethe(mass: float, energy: float, medium: str) -> float:
    """What a heavy particle of unit charge loses, MeV/cm."""
    share, excitation, density = MEDIA[medium]
    light = MASS_MEV["electron"]
    gamma = 1 + energy / mass
    beta2 = max(1 - 1 / gamma**2, math.e * excitation / (2 * light))
    gamma = 1 / math.sqrt(1 - beta2)
    twice = 2 * light * beta2 * gamma**2
    most = twice / (1 + 2 * gamma * light / mass + (light / mass) ** 2)
    return density * BETHE_K * share / beta2 * (math.log(twice * most / excitation**2) / 2 - beta2)


def loss_in_gas(particle: str) -> Callable[[float], float]:
    """What the particle loses in the gas at an energy, MeV/cm."""
    if particle == "electron":
        return lambda _energy: AIR_LEAST
    mass = MASS_MEV[particle]
    return lambda energy: bethe(mass, energy, "air")


def slowed(mass: float, energy: float, medium: str, length_cm: float) -> tuple[float, float]:
    """A heavy particle's energy after ``length_cm`` of the medium, 0 if it stops, and how far it got."""
    gone = 0.0
    while energy > AT_REST and gone < length_cm:
        step = min(length_cm - gone, STEP_SHARE * energy / bethe(mass, energy, medium))
        middle = energy - bethe(mass, energy, medium) * step / 2
        energy -= bethe(mass, middle, medium) * step
        gone += step
    return (energy if energy > AT_REST else 0.0), gone


def through_plate(s: Setup) -> float:
    """The kinetic energy behind the plate, 0 if the plate stops the particle."""
    mass = MASS_MEV[s.particle]
    energy = kinetic(mass, s.momentum_mev)
    if s.plate_mm == 0:
        return energy
    if s.particle != "electron":
        return slowed(mass, energy, "lead", s.plate_mm / 10)[0]
    critical = CRITICAL_MEV[s.charge]
    left = (energy + mass + critical) * math.exp(-s.plate_mm / 10 / RADIATION_CM) - critical - mass
    return left if left > AT_REST else 0.0


def trace(s: Setup, energy: float, onward: bool) -> tuple[list[list[float]], str, float]:
    """The track from the plate's middle onward, or back to where it came from: its points, its end and the energy there.

    Worked out as if the particle flew upwards and bent to the right, then turned as it really flies.
    """
    mass = MASS_MEV[s.particle]
    loss = loss_in_gas(s.particle)
    way = 1 if onward else -1
    face = s.plate_mm / 20
    x, y, angle, since = 0.0, face, 0.0, 0.0
    points = [[x, y, state(mass, momentum_of(mass, energy), s.field_t).drops]]
    end = "gas"
    while energy > AT_REST:
        radius = state(mass, momentum_of(mass, energy), s.field_t).radius_cm
        step = min(STEP_CM, STEP_TURN * radius, STEP_SHARE * energy / loss(energy))
        middle = energy - way * loss(energy) * step / 2
        turn = step / state(mass, momentum_of(mass, middle), s.field_t).radius_cm
        to_x = x + step * math.sin(angle + turn / 2)
        to_y = y + step * math.cos(angle + turn / 2)
        # The first of the chamber's walls and the plate's face that the step crosses cuts it there.
        cuts = [(1.0, "")]
        if to_x > HALF_CM:
            cuts.append(((HALF_CM - x) / (to_x - x), "wall"))
        if to_y > HALF_CM:
            cuts.append(((HALF_CM - y) / (to_y - y), "wall"))
        if to_y < face:
            cuts.append(((y - face) / (y - to_y), "plate"))
        share, met = min(cuts)
        x, y, angle = x + share * (to_x - x), y + share * (to_y - y), angle + turn
        energy = max(0.0, energy - way * loss(middle) * step * share)
        since += step * share
        if met or energy <= AT_REST or since >= APART_CM:
            points.append([x, y, state(mass, momentum_of(mass, max(energy, AT_REST)), s.field_t).drops])
            since = 0.0
        if met:
            end = met
            break
    up = way if s.from_below else -way
    side = side_of(s)
    return [[side * px, up * py, drops] for px, py, drops in points], end, energy


def side_of(s: Setup) -> int:
    """Where the track bends to in the picture: ``q·v × B`` with the field into the picture."""
    return -s.charge if s.from_below else s.charge


def verdict_of(s: Setup, before: State, after: State | None, first: float, last: float) -> str:
    """What the track tells of the way it was flown: ``first`` and ``last`` are the momenta at its two ends."""
    if after is None:
        return "stopped"
    if before.momentum_mev >= SEEN * after.momentum_mev:
        return "reads"
    if first >= SEEN * last:
        return "slows"
    return "barely" if s.plate_mm > 0 else "twin"


def figures(s: Setup) -> CurvedtrackFigures:
    """Everything the page shows of one particle."""
    mass = MASS_MEV[s.particle]
    before = state(mass, s.momentum_mev, s.field_t)
    left = through_plate(s)
    after = state(mass, momentum_of(mass, left), s.field_t) if left > 0 else None
    back, _, first = trace(s, before.kinetic_mev, False)
    on, end, last = trace(s, left, True) if after else ([], "plate", 0.0)
    proton = MASS_MEV["proton"]
    alike = kinetic(proton, (after or before).momentum_mev)
    return CurvedtrackFigures(
        side=side_of(s),
        before=before,
        after=after,
        lost_mev=before.kinetic_mev - left,
        verdict=verdict_of(s, before, after, momentum_of(mass, first), momentum_of(mass, last)),
        proton_range_cm=slowed(proton, alike, "air", math.inf)[1],
        before_cm=back[::-1],
        after_cm=on,
        end=end,
    )
