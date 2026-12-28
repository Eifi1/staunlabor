"""What slows a fast neutron (the page ``neutronbrake``): bounce after bounce off nuclei at rest, until it is as slow as the
warmth around it. Off a nucleus of its own mass it can lose everything at once, off a lead nucleus hardly anything.

**One hit** is the elastic collision of two smooth balls, the nucleus ``A`` times as heavy as the neutron and at rest. How far off
the middle the neutron comes, ``b`` (0 the middle, 1 a graze), decides what it keeps: ``E'/E = 1 − (1 − α)(1 − b²)`` with
``α = ((A − 1)/(A + 1))²`` (:func:`kept`, :func:`bounce`). A neutron that knows nothing of the nucleus hits every part of its disc
alike, so ``b²`` is spread evenly from 0 to 1, and with it ``E'`` from ``αE`` to ``E``. That is the distribution lecture
18 of MIT's 22.101 (2006) derives for real nuclei from three assumptions: elastic, the nucleus at rest, scattered alike in all
directions as seen from the common centre of mass. The balls are the picture, the distribution is the lecture's.

**The way down**, from 2 MeV to 0.025 eV. The mean of ``ln(E/E')`` over a hit is ``ξ`` (Wikipedia, "Neutron moderator"), and the
usual number of hits is ``ln(E₀/E₁)/ξ``. It is a little too small: the last hit mostly overshoots the mark. The mean number of hits
is, once many are needed, larger by ``⟨ln²(E/E')⟩/(2ξ²)``, between 2/3 and 1 (the renewal theorem; W. C. DeMarcus, *Nucl. Sci.
Eng.* 5, 336 (1959) has a correction of that size, only its abstract read). For hydrogen it is exactly 1.

**What it leaves out.** Inelastic hits: a fast neutron can excite a heavy nucleus and lose far more energy so than it does here,
from some 0.05 to 0.1 MeV on (the lecture). The nuclei's own warm motion, which counts below some 0.1 eV, and what binds a
hydrogen nucleus in its molecule. How far the neutron flies between two hits, and that it can be caught. Masses are mass numbers.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The nuclei offered, by how many times a neutron's mass they have: their mass numbers, lead's its mean atomic mass rounded.
NUCLEI: dict[str, int] = {"hydrogen": 1, "deuterium": 2, "carbon": 12, "oxygen": 16, "lead": 207}
#: By chance, or every hit equally far off the middle.
WAYS = ("chance", "aimed")
#: A neutron from fission, and one as warm as a room, eV.
START_EV = 2e6
THERMAL_EV = 0.025
#: A neutron's rest energy, eV (CODATA), and light's speed, km/s.
REST_EV = 939.56542052e6
LIGHT_KM_S = 299_792.458
#: How far off the middle an aimed hit may be; a graze at 1 would never slow it.
OFFSET = (0.0, 0.9)
MOST_SEED = 0xFFFFFFFF
#: More than any way down takes: lead at 0.9 off the middle needs 4996.
MOST_HITS = 6000

#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The nuclei, how they are hit (``WAYS``), the aim where it is one, the draw, and how many hits are done."""

    nucleus: str = "hydrogen"
    way: str = "chance"
    offset: float = 0.0
    seed: int = 1942
    hits: int = 0

    def __post_init__(self) -> None:
        if self.nucleus not in NUCLEI:
            raise ValueError(f"no such nucleus: {self.nucleus}")
        if self.way not in WAYS:
            raise ValueError("the hits come by chance or aimed")
        if not OFFSET[0] <= self.offset <= OFFSET[1]:
            raise ValueError("an aimed hit is 0 to 0.9 off the middle")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")
        if not isinstance(self.hits, int) or not 0 <= self.hits <= MOST_HITS:
            raise ValueError("the hits are a whole number from 0 to 6000")


@dataclass(frozen=True)
class Bounce:
    """After one hit, the neutron having come with speed 1 along x: both velocities (y towards the nucleus's side of the
    path), and the share of its energy the neutron keeps."""

    neutron: tuple[float, float]
    nucleus: tuple[float, float]
    kept: float


@dataclass(frozen=True)
class NeutronFigures:
    """The page's numbers after ``hits`` hits."""

    hits: int
    #: The hits this neutron needs in all.
    total: int
    state: str
    energy_ev: float
    speed_km_s: float
    #: What a hit takes of the energy: in the middle, and on average by chance.
    most_loss: float
    mean_loss: float
    #: ``ξ``, the usual number of hits, and the mean one.
    decrement: float
    usual_hits: float
    mean_hits: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _alpha(mass: float) -> float:
    """The least share of its energy a neutron keeps: hit in the middle."""
    return ((mass - 1) / (mass + 1)) ** 2


def most_loss(mass: float) -> float:
    """What a hit in the middle takes, ``4A/(A + 1)²``: everything at equal masses, as much at ``1/A`` as at ``A``."""
    if not (math.isfinite(mass) and mass > 0):
        raise ValueError("a mass is above naught")
    return 4 * mass / (mass + 1) ** 2


def bounce(mass: float, offset: float) -> Bounce:
    """One hit, ``offset`` off the middle: the push goes along the line between the two centres."""
    if not 0 <= offset <= 1:
        raise ValueError("a hit is 0 to 1 off the middle")
    along = math.sqrt(1 - offset * offset)
    push = 2 * along / (mass + 1)
    return Bounce(
        neutron=(1 - mass * push * along, 0.0 - mass * push * offset),
        nucleus=(push * along, push * offset),
        kept=1 - most_loss(mass) * (1 - offset * offset),
    )


def offset_of(setup: Setup, index: int) -> float:
    """How far off the middle hit ``index`` (from 0) is: aimed, or anywhere on the nucleus's disc alike."""
    return setup.offset if setup.way == "aimed" else math.sqrt(_draw(setup.seed, index))


def journey(setup: Setup) -> tuple[float, ...]:
    """The neutron's energy, eV, at the start and after every hit, down to the first at 0.025 eV or below."""
    loss = most_loss(NUCLEI[setup.nucleus])
    energies = [START_EV]
    while energies[-1] > THERMAL_EV and len(energies) <= MOST_HITS:
        energies.append(energies[-1] * (1 - loss * (1 - offset_of(setup, len(energies) - 1) ** 2)))
    return tuple(energies)


def speed_km_s(energy_ev: float) -> float:
    """How fast a neutron of this energy is; at most a fifteenth of light's, so without relativity."""
    return LIGHT_KM_S * math.sqrt(2 * energy_ev / REST_EV)


def _moments(mass: float) -> tuple[float, float]:
    """The means of ``ln(E/E')`` and of its square over a hit, ``E'/E`` spread evenly from ``α`` to 1."""
    alpha = _alpha(mass)
    if alpha == 0:
        return 1.0, 2.0
    log = math.log(alpha)
    # Written over 1 − α, exact as it is, or for lead the difference of near-equal numbers.
    share = alpha / most_loss(mass)
    return 1 + share * log, 2 + share * (2 * log - log * log)


def figures(setup: Setup, energies: tuple[float, ...]) -> NeutronFigures:
    """The page's numbers for ``setup`` on its :func:`journey`; more hits than it has count as all of them."""
    mass = NUCLEI[setup.nucleus]
    total = len(energies) - 1
    hits = min(setup.hits, total)
    energy = energies[hits]
    if hits == 0:
        state = "start"
    elif hits < total:
        state = "flying"
    else:
        state = "thermal" if energy > 0 else "stopped"
    decrement, square = _moments(mass)
    usual = math.log(START_EV / THERMAL_EV) / decrement
    return NeutronFigures(
        hits=hits,
        total=total,
        state=state,
        energy_ev=energy,
        speed_km_s=speed_km_s(energy),
        most_loss=most_loss(mass),
        mean_loss=most_loss(mass) / 2,
        decrement=decrement,
        usual_hits=usual,
        mean_hits=usual + square / (2 * decrement * decrement),
    )
