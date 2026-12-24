"""How long a hall rings on (the page ``reverb``): a clap in a box of a room, walls,
ceiling and floor each of one material, people on the floor and cushions brought in.

**The one idea.** Sound dies by hitting things. How often it hits is the room's size;
how much each hit takes is what the room is made of. A church is large and hard on both
counts.

**Sabine's formula** (:func:`figures`). A square metre of material swallows the share
``α`` of the sound that falls on it, as much as ``α`` square metres of open window would;
all of a room together make ``A`` square metres of open window. Sound in a room flies
``ℓ = 4V/S`` between two hits on average (:func:`path_m`; for a box this follows from the
three pairs of walls, each hit ``c·|cos|/L`` times a second, averaged over all
directions), so a second takes ``c·A/(4V)`` of what is left, and a millionth (60 dB) is
reached after ``T = 24·ln 10/c · V/A = 0.161 s/m · V/A``. Wallace Clement Sabine found
``V/A`` by ear, organ pipe and seat cushions in the 1890s (*Collected Papers on
Acoustics*, 1922), with 0.171 at first and 0.164 at the end for the factor.

**Eyring's formula.** Sound that comes in hits, not in a stream, keeps ``1 − ᾱ`` a hit:
``T = 24·ln 10/c · V/(−S·ln(1 − ᾱ))``, ``ᾱ = A/S``. For hard rooms the two agree; where
all is swallowed (``ᾱ → 1``) Eyring's time goes to naught and Sabine's does not. Where
the people and cushions add up to more than the room's surface it says nothing.

**The materials** (:data:`MATERIALS`) are Sabine's own measurements for his organ pipe an
octave over middle C (512 Hz), in square metres of open window a square metre; a person
in an audience 0.44, sitting on 0.46 m² of floor; a square metre of the cushions of
Sanders Theatre 0.80. Later tables give some of them otherwise: HyperPhysics (after Hall)
has 0.10 for ordinary plaster on lath at 500 Hz where Sabine has 0.034, so an empty room
rings longer here than it might.

**The dots** (:func:`flights`). Bits of sound start from the clap evenly in
all directions and fly straight at 343 m/s; at each face they lose that face's share and
leave in a random direction, as from a rough wall (Lambert's cosine law, Mulberry32's
draws). No formula for the time goes in. They fly ``4V/S`` between hits, and in a hard room
their energy together falls as Sabine and Eyring say. In a full concert hall, where one face
swallows nearly everything, they are gone sooner (1.7 s against 2.3 and 2.0): both formulas
take the sound as evenly mixed. There are 240 of them in a hard room and up to ten
times as many where each hits little (:func:`crowd`), else their count would scatter; the
page draws 240.

**What it leaves out.** Every pitch but one: low notes ring longer or shorter than high
ones. The air's own swallowing, small at this pitch, not at high ones or in very large
halls. The waves: a small room's own tones. Echoes, the direct sound and how loud it is.
Pillars, side aisles, windows, open doors, furniture. Smooth walls: in a bare box of
mirrors the sound that runs along the length hits rarely and stays far longer (the test
counts 25 s in the page's church against 12).
"""

from __future__ import annotations

import math
from bisect import bisect_right
from collections.abc import Iterator
from dataclasses import dataclass

#: The speed of sound at 20 °C, m/s.
C_MS = 343.0
#: 60 dB: a millionth of the energy.
FALL_DB = 60.0
#: ``24·ln 10/c``: Sabine's constant, s/m, 0.1611.
SABINE = 24 * math.log(10) / C_MS

#: Square metres of open window a square metre of each is worth (Sabine, "Absorbing power of
#: wall-surfaces" and "Miscellaneous", 512 Hz): brick set in Portland cement, plaster on wood
#: lath, hard pine sheathing, carpet rugs, shelia (chenille) curtains, hairfelt 2.5 cm thick
#: 8 cm from the wall.
MATERIALS = {"brick": 0.025, "plaster": 0.034, "wood": 0.061, "carpet": 0.20, "curtain": 0.23, "felt": 0.78}
#: One of an audience (Sabine): its open window, and the floor it sits on, m².
PERSON_M2 = 0.44
SEAT_M2 = 0.46
#: A square metre of Sanders Theatre's cushions (Sabine).
CUSHION = 0.80
#: Galleries hold as many again as the floor.
STOREYS = 2
#: The most a face takes of a dot that hits it.
FACE_MOST = 0.999

#: The bits of sound drawn; the most times as many that are counted, and the hits those 240 take
#: in the hard rooms, which is the work each count may be; the draws' seed; how long they are
#: followed, in Sabine's times.
DOTS = 240
CROWD = 10
HITS = 400
SEED = 1895
FOLLOWED = 1.25
#: Every hit is set back to a grid of about a millimetre: a rounding error grows from wall to wall, and
#: after some hundred hits the browser's dots would fly elsewhere than these.
GRID = 1024

#: Sabine's lecture-room in the Fogg Art Museum: its volume, its own open window in m² and in
#: running metres of cushion, and his table: metres of cushion brought in, seconds of audible sound.
FOGG_M3 = 2740.0
FOGG_OPEN_M2 = 75.5
FOGG_BARE_M = 146.0
FOGG = (
    (0.0, 5.61),
    (8.0, 5.33),
    (17.0, 4.94),
    (28.0, 4.56),
    (44.0, 4.21),
    (63.0, 3.94),
    (83.0, 3.49),
    (104.0, 3.33),
    (128.0, 3.00),
    (145.0, 2.85),
    (162.0, 2.64),
    (189.0, 2.36),
    (213.0, 2.33),
    (242.0, 2.22),
)


@dataclass(frozen=True)
class Room:
    """The page's room; as it starts, a small church, empty."""

    length_m: float = 30.0
    width_m: float = 14.0
    height_m: float = 12.0
    walls: str = "brick"
    ceiling: str = "plaster"
    floor: str = "wood"
    people: int = 0
    cushions_m2: float = 0.0

    def __post_init__(self) -> None:
        for name, value, most in (
            ("length", self.length_m, 60),
            ("width", self.width_m, 40),
            ("height", self.height_m, 30),
        ):
            if not (math.isfinite(value) and 2 <= value <= most):
                raise ValueError(f"the {name} is 2 to {most} m")
        if not all(m in MATERIALS for m in (self.walls, self.ceiling, self.floor)):
            raise ValueError(f"the materials are {', '.join(MATERIALS)}")
        if isinstance(self.people, bool) or not isinstance(self.people, int) or not 0 <= self.people <= seats(self):
            raise ValueError("the people are a whole number, as many as floor and galleries hold")
        if not (math.isfinite(self.cushions_m2) and 0 <= self.cushions_m2 <= 500):
            raise ValueError("the cushions are naught to 500 m²")


def seats(r: Room) -> int:
    """How many people floor and galleries hold, 0.46 m² each."""
    return math.floor(STOREYS * r.length_m * r.width_m / SEAT_M2)


def volume_m3(r: Room) -> float:
    return r.length_m * r.width_m * r.height_m


def surface_m2(r: Room) -> float:
    return 2 * (r.length_m * r.width_m + r.length_m * r.height_m + r.width_m * r.height_m)


def path_m(r: Room) -> float:
    """``ℓ = 4V/S``: how far sound flies between two hits, on average."""
    return 4 * volume_m3(r) / surface_m2(r)


def _on_floor(r: Room) -> float:
    """How many of the people sit on the floor; the others sit on galleries along the walls."""
    return min(r.people, r.length_m * r.width_m / SEAT_M2)


def absorption_m2(r: Room) -> float:
    """``A = Σ α·S``: the square metres of open window the room is worth; people hide the floor they sit on."""
    floor = r.length_m * r.width_m
    walls = 2 * (r.length_m + r.width_m) * r.height_m
    bare = floor - _on_floor(r) * SEAT_M2
    return (
        MATERIALS[r.walls] * walls
        + MATERIALS[r.ceiling] * floor
        + MATERIALS[r.floor] * bare
        + PERSON_M2 * r.people
        + CUSHION * r.cushions_m2
    )


def faces(r: Room) -> tuple[float, float, float]:
    """What walls, ceiling and floor each take of a dot that hits them: the galleries' people spread
    over the walls, the others and the cushions over the floor."""
    floor = r.length_m * r.width_m
    walls = 2 * (r.length_m + r.width_m) * r.height_m
    on = _on_floor(r)
    of_floor = MATERIALS[r.floor] * (floor - on * SEAT_M2) + PERSON_M2 * on + CUSHION * r.cushions_m2
    return (
        min(FACE_MOST, MATERIALS[r.walls] + PERSON_M2 * (r.people - on) / walls),
        MATERIALS[r.ceiling],
        min(FACE_MOST, of_floor / floor),
    )


def fogg_s(cushions_m: float) -> float:
    """``T = 0.161·V/(A₀·(1 + x/146 m))``: the formula's time for Sabine's lecture-room with ``x`` metres of cushion."""
    if not (math.isfinite(cushions_m) and cushions_m >= 0):
        raise ValueError("the cushions are naught or more")
    return SABINE * FOGG_M3 / (FOGG_OPEN_M2 * (1 + cushions_m / FOGG_BARE_M))


@dataclass(frozen=True)
class ReverbFigures:
    #: V, S and the seats of floor and galleries.
    volume_m3: float
    surface_m2: float
    seats: int
    #: A: the open window the room is worth, and its share ᾱ of all the surface.
    open_m2: float
    share: float
    #: T after Sabine; after Eyring, None where ᾱ is 1 or more.
    sabine_s: float
    eyring_s: float | None
    #: T after Sabine of the same room without its people.
    empty_s: float
    #: ℓ, the hits a second, and the hits until 60 dB are gone.
    path_m: float
    hits_s: float
    hits: float


def figures(r: Room) -> ReverbFigures:
    v, s, a = volume_m3(r), surface_m2(r), absorption_m2(r)
    share = a / s
    time = SABINE * v / a
    rate = C_MS / path_m(r)
    alone = Room(r.length_m, r.width_m, r.height_m, r.walls, r.ceiling, r.floor, 0, r.cushions_m2)
    return ReverbFigures(
        volume_m3=v,
        surface_m2=s,
        seats=seats(r),
        open_m2=a,
        share=share,
        sabine_s=time,
        eyring_s=SABINE * v / (-s * math.log(1 - share)) if share < 1 else None,
        empty_s=SABINE * v / absorption_m2(alone),
        path_m=path_m(r),
        hits_s=rate,
        hits=time * rate,
    )


_MASK = 0xFFFFFFFF


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


@dataclass(frozen=True)
class Hit:
    """Where a dot is at the start (``t = 0``) or as it leaves a face: the time, s, the place, m, along
    length, width and height, and the energy left to it, as a natural logarithm."""

    t: float
    x: float
    y: float
    z: float
    ln: float


def clap_at(r: Room) -> tuple[float, float, float]:
    """The clap: a quarter down the room, a little off its middle, at 1.5 m (or half the height)."""
    return 0.25 * r.length_m, 0.4 * r.width_m, min(1.5, r.height_m / 2)


def crowd(r: Room) -> int:
    """How many dots are counted: 240, and as many times that as the hits stay as many as in a hard room."""
    return DOTS * max(1, min(CROWD, math.floor(HITS / figures(r).hits)))


def flights(r: Room) -> tuple[tuple[Hit, ...], ...]:
    """Every dot's hits, from the clap to the first one after :data:`FOLLOWED` of Sabine's times."""
    dots = crowd(r)
    end = FOLLOWED * figures(r).sabine_s
    size = (r.length_m, r.width_m, r.height_m)
    of_walls, of_ceiling, of_floor = (math.log(1 - a) for a in faces(r))
    #: By face: the walls at 0 and L, at 0 and W, then the floor and the ceiling.
    keeps = (of_walls, of_walls, of_walls, of_walls, of_floor, of_ceiling)
    out = []
    for k in range(dots):
        draw = _draws(SEED + k)
        up = 1 - (2 * k + 1) / dots
        level, turn = math.sqrt(1 - up * up), k * math.pi * (3 - math.sqrt(5))
        u = [level * math.cos(turn), level * math.sin(turn), up]
        p = list(clap_at(r))
        t = ln = 0.0
        way = [Hit(t, p[0], p[1], p[2], ln)]
        while t <= end:
            far, face = math.inf, 0
            for i in range(3):
                if u[i] == 0:
                    continue
                d = ((size[i] if u[i] > 0 else 0) - p[i]) / u[i]
                if d < far:
                    far, face = d, 2 * i + (u[i] > 0)
            axis = face // 2
            p = [max(0.0, math.floor((p[i] + far * u[i]) * GRID) / GRID) for i in range(3)]
            p[axis] = size[axis] if face % 2 else 0.0
            t += far / C_MS
            ln += keeps[face]
            way.append(Hit(t, p[0], p[1], p[2], ln))
            # Lambert's law: the cosine off the wall is the root of an even draw.
            square, angle = next(draw), 2 * math.pi * next(draw)
            off, along = math.sqrt(square), math.sqrt(1 - square)
            u[axis] = -off if face % 2 else off
            u[(axis + 1) % 3] = along * math.cos(angle)
            u[(axis + 2) % 3] = along * math.sin(angle)
        out.append(tuple(way))
    return tuple(out)


def level_db(ways: tuple[tuple[Hit, ...], ...], t: float) -> float:
    """How far the dots' energy together has fallen ``t`` seconds after the clap, dB, naught or less."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time is naught or more")
    left = sum(math.exp(way[bisect_right(way, t, key=lambda h: h.t) - 1].ln) for way in ways)
    return 10 * math.log10(left / len(ways))


def dots_s(ways: tuple[tuple[Hit, ...], ...]) -> float | None:
    """When the dots have fallen by 60 dB together; None if they have not as long as they are followed."""
    end = min(way[-1].t for way in ways)
    if level_db(ways, end) > -FALL_DB:
        return None
    low, high = 0.0, end
    for _ in range(40):
        middle = (low + high) / 2
        if level_db(ways, middle) <= -FALL_DB:
            high = middle
        else:
            low = middle
    return high
