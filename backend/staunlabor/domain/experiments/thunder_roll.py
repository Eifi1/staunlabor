"""Why thunder rolls (the page ``thunder``): a flash lights its whole channel at
once, but the channel is kilometres long, so the sound of each piece arrives at
its own time; the thunder is the channel read out by its distance.

**The channel** (:func:`strike`) is a jagged line in the upright plane through
the listener: from the ground up to 5 km, and from there, if asked, on through
the cloud, away from the listener or towards and over them. Its pieces climb
250 m each and stray sideways by chance (Mulberry32 from a seed), up to 200 m.
How far they stray is a made choice, for a look and a roll like a flash's, not a
measurement. On the pieces sit "pearls" some ten metres apart, each up to 5 m
off the line: A. A. Few's string of pearls (1969), every pearl its own source.

**The arrival.** Light is taken as instant. Sound goes straight at one speed,
``c = 331.3·√(1 + T/273.15)``, 343.2 m/s at 20 °C, so a pearl ``r`` metres away is
heard after ``r/c``, and the thunder lasts ``(farthest − nearest)/c``.

**Clap and rumble.** Few ("Acoustic Radiations from Lightning", in *The Earth's
Electrical Environment*, 1986, p. 51): an observer within some 30° of the plane
across a stretch of channel hears it as a loud clap, others as a rumble, by three
effects. The third, "simply the bunching in time of the pulses", is the one
computed here (:func:`roll`): in each tenth of a second the energies ``1/r²`` of
the pearls that arrive are added, and the pressure is the root. That the pulses
are beamed and add in step comes on top in nature; the 30° only colour the page.

**The silence** (:func:`lowest_m`). Air cools with height, sound is slower there
and bends up. Few's equation (4.8) for the ray that grazes the ground,
``l² = 4·T₀·h/Γ``: at the distance ``l`` a source below ``h`` is not heard, and one
at 5 km from 24.5 km on, nor any lower one. ``Γ`` is his 9.8 K/km.

**Left out**: that the paths are bent and the air aloft is colder, so that a
sound from 5 km straight up takes some 5 % longer; the air's swallowing of the
high tones; wind, warm air on cold, echoes from the ground and from hills; the
later strokes of a flash, its branches, its turns out of the plane.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Sound in dry air at 0 °C, m/s, and that in kelvin (Wikipedia, "Speed of sound").
SOUND_0 = 331.3
ZERO_K = 273.15
AIR_C = 20.0
#: Few's lapse rate, K/m, the nearly adiabatic air of a thunderstorm.
LAPSE_K_M = 0.0098
#: How high the channel climbs: Glassner's "typical lightning bolt that spans about 5 km".
TOP_M = 5000.0
#: The return stroke climbs at "94,000 km/second" (Vavrek and others, "The Science of Thunder").
STROKE_M_S = 9.4e7
#: Few's band about the plane across a stretch where it is heard as a clap, degrees.
CLAP_DEG = 30.0
#: The channel's make: its pieces' climb, how far they stray, the pearls' spacing and roughness, m.
PIECE_M = 250.0
SWAY_M = 200.0
PEARL_M = 10.0
ROUGH_M = 5.0
#: The time over which pearls count as heard together.
BIN_S = 0.1
#: What the page can ask.
LEAST_M = 200.0
MOST_M = 30_000.0
CLOUD_M = 12_000.0
EXHIBIT_SEED = 1763

_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Flash:
    """What the visitor sets: how far away the flash strikes, how far it runs on
    through the cloud (away from the listener, or towards them if negative), and
    the seed its jags are drawn from."""

    distance_m: float = 3000.0
    cloud_m: float = 0.0
    seed: int = EXHIBIT_SEED

    def __post_init__(self) -> None:
        if not (math.isfinite(self.distance_m) and LEAST_M <= self.distance_m <= MOST_M):
            raise ValueError(f"a flash strikes {LEAST_M:g} to {MOST_M:g} m away")
        if not (math.isfinite(self.cloud_m) and abs(self.cloud_m) <= CLOUD_M):
            raise ValueError(f"a flash runs at most {CLOUD_M:g} m through the cloud")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= _MASK):
            raise ValueError("a seed is a whole number of 32 bits")


@dataclass(frozen=True)
class Piece:
    """One straight piece of the channel, metres from the listener and up; whether
    they are within 30° of the plane across it."""

    x0: float
    z0: float
    x1: float
    z1: float
    across: bool


@dataclass(frozen=True)
class Pearl:
    """One source: how far away it is, whether its sound reaches the listener, and its piece."""

    r_m: float
    heard: bool
    piece: int


@dataclass(frozen=True)
class Channel:
    pieces: tuple[Piece, ...]
    pearls: tuple[Pearl, ...]


@dataclass(frozen=True)
class Roll:
    """The thunder, a tenth of a second at a time from the tenth ``first`` on: the
    pressure against its loudest tenth, and whether most of it comes from pieces across."""

    first: int
    loud: tuple[float, ...]
    clap: tuple[bool, ...]


@dataclass(frozen=True)
class ThunderFigures:
    """What the page shows; the times and distances are naught where nothing is heard."""

    first_s: float
    last_s: float
    lasts_s: float
    nearest_m: float
    farthest_m: float
    length_m: float
    stroke_s: float
    heard: float
    across: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def sound_ms(celsius: float = AIR_C) -> float:
    return SOUND_0 * math.sqrt(1 + celsius / ZERO_K)


def lowest_m(distance: float) -> float:
    """Few's (4.8) for ``h``: the lowest source still heard ``distance`` metres away."""
    return distance * distance * LAPSE_K_M / (4 * (ZERO_K + AIR_C))


def reach_m(height: float) -> float:
    """Few's (4.8) for ``l``: how far off a source at ``height`` can be heard."""
    return math.sqrt(4 * (ZERO_K + AIR_C) * height / LAPSE_K_M)


def _nodes(flash: Flash) -> list[tuple[float, float]]:
    """The channel's corners from the ground up, and on through the cloud."""
    x = flash.distance_m
    nodes = [(x, 0.0)]
    climbs = round(TOP_M / PIECE_M)
    for k in range(climbs):
        x += SWAY_M * (2 * _draw(flash.seed, k) - 1)
        nodes.append((x, (k + 1) * PIECE_M))
    runs = math.ceil(abs(flash.cloud_m) / PIECE_M)
    for k in range(runs):
        x += flash.cloud_m / runs
        nodes.append((x, TOP_M + SWAY_M * (2 * _draw(flash.seed, climbs + k) - 1)))
    return nodes


def _is_across(x0: float, z0: float, x1: float, z1: float) -> bool:
    """Whether the listener is within 30° of the plane across the piece at its middle."""
    dx, dz, mx, mz = x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2
    along = abs(dx * mx + dz * mz) / (math.hypot(dx, dz) * math.hypot(mx, mz))
    return along <= math.sin(math.radians(CLAP_DEG))


def strike(flash: Flash) -> Channel:
    """The flash: its channel's pieces and the pearls on them."""
    nodes = _nodes(flash)
    pieces: list[Piece] = []
    pearls: list[Pearl] = []
    draw = len(nodes)
    for i, ((x0, z0), (x1, z1)) in enumerate(pairwise(nodes)):
        pieces.append(Piece(x0, z0, x1, z1, _is_across(x0, z0, x1, z1)))
        count = math.ceil(math.hypot(x1 - x0, z1 - z0) / PEARL_M)
        for k in range(count):
            share = (k + 0.5) / count
            x = x0 + share * (x1 - x0) + ROUGH_M * (2 * _draw(flash.seed, draw) - 1)
            z = max(0.0, z0 + share * (z1 - z0) + ROUGH_M * (2 * _draw(flash.seed, draw + 1) - 1))
            draw += 2
            pearls.append(Pearl(r_m=math.hypot(x, z), heard=z >= lowest_m(x), piece=i))
    return Channel(pieces=tuple(pieces), pearls=tuple(pearls))


def roll(channel: Channel) -> Roll:
    """The thunder as the listener hears it, tenth of a second by tenth of a second."""
    c = sound_ms()
    heard = [(math.floor(p.r_m / c / BIN_S), p) for p in channel.pearls if p.heard]
    if not heard:
        return Roll(first=0, loud=(), clap=())
    first = min(k for k, _ in heard)
    whole = [0.0] * (max(k for k, _ in heard) - first + 1)
    across = list(whole)
    for k, p in heard:
        energy = (1000 / p.r_m) ** 2
        whole[k - first] += energy
        if channel.pieces[p.piece].across:
            across[k - first] += energy
    most = max(whole)
    return Roll(
        first=first,
        loud=tuple(math.sqrt(e / most) for e in whole),
        clap=tuple(2 * a > e for a, e in zip(across, whole, strict=True)),
    )


def straight_s(distance: float, cloud: float) -> float:
    """How long the thunder of a smooth channel lasts: straight up to the top and
    level through the cloud, as far as it is heard at all."""
    ends: list[float] = []
    low = lowest_m(distance)
    if low <= TOP_M:
        ends += [math.hypot(distance, low), math.hypot(distance, TOP_M)]
    reach = reach_m(TOP_M)
    near, far = min(distance, distance + cloud), max(distance, distance + cloud)
    near, far = max(near, -reach), min(far, reach)
    if near <= far:
        ends += [math.hypot(near, TOP_M), math.hypot(far, TOP_M)]
        if near < 0 < far:
            ends.append(TOP_M)
    return (max(ends) - min(ends)) / sound_ms() if ends else 0.0


def figures(flash: Flash) -> ThunderFigures:
    channel = strike(flash)
    heard = [p for p in channel.pearls if p.heard]
    near = min((p.r_m for p in heard), default=0.0)
    far = max((p.r_m for p in heard), default=0.0)
    length = sum(math.hypot(p.x1 - p.x0, p.z1 - p.z0) for p in channel.pieces)
    c = sound_ms()
    return ThunderFigures(
        first_s=near / c,
        last_s=far / c,
        lasts_s=(far - near) / c,
        nearest_m=near,
        farthest_m=far,
        length_m=length,
        stroke_s=length / STROKE_M_S,
        heard=len(heard) / len(channel.pearls),
        across=sum(channel.pieces[p.piece].across for p in heard) / len(heard) if heard else 0.0,
    )
