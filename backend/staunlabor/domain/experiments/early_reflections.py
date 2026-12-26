"""The hall that wraps you in: a clap on the stage of a box of a hall, which walls send it back within 80 ms, and how much
of all the sound at a seat is early and how much late (the page ``concerthall``).

**The five reflections** (:func:`figures`). A flat wall throws sound back as if it came from the source's mirror image behind
it, so a reflection's way is the straight line from that image to the seat, and it comes ``(rᵢ − r)/c`` after the direct
sound. Drawn are the first ones of the front wall, both side walls, the back wall and the ceiling. All throws within 80 ms
lie inside an ellipse with the source and the seat as its foci: the ways by its edge are ``c·80 ms`` = 27.4 m longer than the
straight one.

**Early and late** (:func:`energies`). M. Barron's revised theory (Barron and Lee, *JASA* 84, 618, 1988, as given in the
appendix of Barron, *Applied Acoustics* 74, 936, 2013, read in full at akutek.info): the direct sound ``100/r²``, the
reflections up to 80 ms and those after it from the hall's volume, its reverberation time and the distance alone. Against 212
measurements in 19 halls the clarity ``C₈₀`` made of them is off by 1.4 dB (rms; Barron, *JASA* 137, 2015).

**Echo.** English Wikipedia ("Precedence effect") has a late sound heard as an echo after "some 100 ms (for music)". That it
must also stand out is this page's own rule, said there: louder than all the reverberation still to come after it. A flat
back wall does not manage that in a lively hall; one that gathers sound (``focus_db``) or a hall that hardly rings does.

Left out: the floor and its seats, balconies, the reflections that meet more than one wall (they are in the
reverberation), what a wall swallows of the five, the air, pitch, the musicians' directions, and the energy a gathering
back wall adds to the late sound.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound at 20 °C, m/s.
SOUND_M_S = 343.0
#: Up to here a sound is early, after the direct one, ms; and from here on one that stands out is an echo, for music.
EARLY_MS = 80.0
ECHO_MS = 100.0
#: The players stand this far from the front wall, m; they and the ears are this far above the floor.
STAGE_M = 6.0
EAR_M = 1.2
#: The seat is this share of the width off the hall's middle line, and at least this far from the back wall, m.
ASIDE = 1 / 6
BEHIND_M = 2.0
#: Barron's constants: the reflected energy, against the direct sound 10 m away; its fall with the distance; that in 80 ms.
REFLECTED = 31_200.0
FALL_M = 0.04
FALL_EARLY = 1.11
#: The range recommended for a concert hall's C80, dB either way.
CLEAR_DB = 2.0

LENGTH_M = (15.0, 70.0)
WIDTH_M = (10.0, 60.0)
HEIGHT_M = (8.0, 45.0)
REVERB_S = (0.5, 4.0)
SEAT_M = (5.0, 62.0)
FOCUS_DB = (0.0, 20.0)


@dataclass(frozen=True)
class Hall:
    """The page's hall: as it starts, as large as the great hall of Vienna's Musikverein."""

    length_m: float = 48.8
    width_m: float = 19.1
    height_m: float = 17.75
    #: How long it takes a sound to fall by 60 dB.
    reverb_s: float = 2.0
    #: How far the seat is from the players, along the hall.
    seat_m: float = 20.0
    #: By how much a curved back wall's reflection is louder than a flat one's.
    focus_db: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("length_m", self.length_m, LENGTH_M),
            ("width_m", self.width_m, WIDTH_M),
            ("height_m", self.height_m, HEIGHT_M),
            ("reverb_s", self.reverb_s, REVERB_S),
            ("seat_m", self.seat_m, SEAT_M),
            ("focus_db", self.focus_db, FOCUS_DB),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.seat_m > last_seat_m(self.length_m):
            raise ValueError("the seat must be within the hall")


def last_seat_m(length_m: float) -> float:
    """How far from the players the last seat is."""
    return length_m - STAGE_M - BEHIND_M


def distance_m(h: Hall) -> float:
    """``r``: the direct sound's way."""
    return math.hypot(h.seat_m, ASIDE * h.width_m)


def energies(h: Hall) -> tuple[float, float, float]:
    """``d``, ``eᵣ`` and ``l``: the direct sound, the reflections up to 80 ms and all later ones, against the direct sound 10 m
    away."""
    r = distance_m(h)
    reflected = REFLECTED * h.reverb_s / (h.length_m * h.width_m * h.height_m) * math.exp(-FALL_M * r / h.reverb_s)
    late = reflected * math.exp(-FALL_EARLY / h.reverb_s)
    return 100 / r**2, reflected - late, late


def rest_db(h: Hall, ms: float) -> float:
    """All the reverberation still to come ``ms`` after the direct sound, against the direct sound, dB."""
    if not (math.isfinite(ms) and ms >= 0):
        raise ValueError("the time must be naught or more")
    direct, early, late = energies(h)
    fall = FALL_EARLY * ms / (EARLY_MS * h.reverb_s)
    return 10 * math.log10((early + late) / direct) - 10 * fall / math.log(10)


@dataclass(frozen=True)
class Reflection:
    wall: str
    #: rᵢ: its way; how long after the direct sound it comes; how loud it is against the direct sound; the
    #: reverberation still to come after it, against the direct sound too.
    path_m: float
    delay_ms: float
    level_db: float
    rest_db: float
    #: ``early``, ``late`` or ``echo``.
    kind: str


def _reflections(h: Hall) -> tuple[Reflection, ...]:
    r = distance_m(h)
    aside = ASIDE * h.width_m
    ways = (
        ("front", math.hypot(h.seat_m + 2 * STAGE_M, aside), 0.0),
        ("near", math.hypot(h.seat_m, h.width_m - aside), 0.0),
        ("far", math.hypot(h.seat_m, h.width_m + aside), 0.0),
        ("back", math.hypot(2 * (h.length_m - STAGE_M) - h.seat_m, aside), h.focus_db),
        ("ceiling", math.hypot(r, 2 * (h.height_m - EAR_M)), 0.0),
    )
    found = []
    for wall, path, gain in ways:
        delay = 1000 * (path - r) / SOUND_M_S
        level = 20 * math.log10(r / path) + gain
        rest = rest_db(h, delay)
        kind = "early" if delay <= EARLY_MS else "echo" if delay >= ECHO_MS and level > rest else "late"
        found.append(Reflection(wall, path, delay, level, rest, kind))
    return tuple(found)


@dataclass(frozen=True)
class HallFigures:
    #: r and V.
    distance_m: float
    volume_m3: float
    #: The five reflections, in the page's order.
    reflections: tuple[Reflection, ...]
    #: C80; G, the loudness against the direct sound 10 m away; the early part of all the sound.
    clarity_db: float
    strength_db: float
    early_share: float
    #: The ellipse of the 80 ms: half its length and half its width.
    half_long_m: float
    half_wide_m: float
    #: The reflection after 100 ms that stands out most: its place among the five, and how far it is above the
    #: reverberation still to come, dB; None where none comes that late.
    loner: int | None
    loner_db: float | None
    #: ``echo``, ``blurred``, ``balanced`` or ``clear``.
    kind: str


def figures(h: Hall) -> HallFigures:
    r = distance_m(h)
    direct, early, late = energies(h)
    clarity = 10 * math.log10((direct + early) / late)
    reflections = _reflections(h)
    after = [(one.level_db - one.rest_db, i) for i, one in enumerate(reflections) if one.delay_ms >= ECHO_MS]
    above, loner = max(after) if after else (None, None)
    if any(one.kind == "echo" for one in reflections):
        kind = "echo"
    else:
        kind = "blurred" if clarity < -CLEAR_DB else "clear" if clarity > CLEAR_DB else "balanced"
    half = (r + SOUND_M_S * EARLY_MS / 1000) / 2
    return HallFigures(
        distance_m=r,
        volume_m3=h.length_m * h.width_m * h.height_m,
        reflections=reflections,
        clarity_db=clarity,
        strength_db=10 * math.log10(direct + early + late),
        early_share=(direct + early) / (direct + early + late),
        half_long_m=half,
        half_wide_m=math.sqrt(half**2 - (r / 2) ** 2),
        loner=loner,
        loner_db=above,
        kind=kind,
    )
