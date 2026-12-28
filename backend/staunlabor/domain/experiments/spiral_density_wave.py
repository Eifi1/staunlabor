"""The arm that stays while its stars go (the page ``galaxyspiral``): a disc of stars with two spiral arms, and what becomes of the arms
when they are made of always the same stars, when they are the crowding of ovals left to themselves, and when a wave holds the ovals.

**The disc.** Every star goes round at the same speed ``v``, whatever its distance ``R`` (a flat rotation curve), so its angular speed
``Ω = v/R`` falls outwards. The lecture notes to Caltech's Ay 124 (2009, class 10, after Binney & Tremaine) reckon with the same.

**The arms.** Every star has a ring of its own, ``G`` from the middle, and stands off it by a small share ``e``:
``R = G·(1 − e·cos θ)``, ``θ = 2(φ − ψ)``. All stars of one ring stand on an oval round the middle whose long and short axes ``ψ`` sets. Is
each oval turned a little against the next, ``ψ = −cot α·ln G``, they crowd along two spirals of the pitch angle ``α``: the picture in
English Wikipedia's "Spiral galaxy" ("the elliptical orbits come close together in certain areas to give the effect of arms").

**What turns the ovals** (:func:`turning`) is the only difference between the three:

* ``material``: they turn as fast as their stars, ``Ω``. The arm is then always the same stars, on circles.
* ``ovals``: a star left to itself swings in and out at the epicyclic frequency ``κ``, here ``√2·Ω``; its oval turns at ``Ω − κ/2``
  (class 10, equation 6; the University of Maryland's ASTRO 421, equation 15.7).
* ``wave``: all turn at one speed ``Ω_p``, the hypothesis of C. C. Lin and F. Shu (1964).

Where the turning falls outwards the arm winds up: ``cot α = cot α₀ + R·|dW/dR|·t`` (class 10, equations 5 and 8), and since every ``W``
here goes as ``1/R``, ``R·|dW/dR| = W``.

**Which stars are "in the arm"**: the third of every oval round the place where the ovals crowd most at the start. Chosen; a real arm has
no edge.

**The start**: 240 km/s, a pattern speed of 28.2 km/s per kiloparsec (W. S. Dias and others 2019, for the Milky Way, ± 2.1); a pitch angle
of 15°, the upper end of the notes' "typical" 10° to 15°; the ovals' 7 % and the stars' scatter are chosen.

**Left out:** gravity between the stars, and so what holds the wave together: the third case supposes it. A star's speeding up and slowing
down along its oval, the bar, gas, new stars, the disc's thickness, and arms that come and go, which newer work finds likelier
for many galaxies (K. L. Masters and others 2019; J. E. Pringle and C. L. Dobbs 2019).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import NamedTuple

#: One km/s per kiloparsec as an angle in a million years: a kiloparsec in km, a Julian year in seconds.
RAD_PER_MYR = 1e6 * 365.25 * 86400 / 3.0856775814913673e16
#: The arms: two, as in most galaxies of the kind (class 10).
ARMS = 2
MODES = ("material", "ovals", "wave")
#: The drawn stars, and the rings they stand on, kpc from the middle.
STARS = 1400
INNER_KPC, OUTER_KPC = 2.0, 15.5
#: The draw that scatters them, always the same, and Mulberry32's step.
SEED = 1964
STEP, WORD = 0x6D2B79F5, 0xFFFFFFFF

#: What the sliders allow.
RANGES: dict[str, tuple[float, float]] = {
    "speed_km_s": (150, 300),
    "pitch_deg": (10, 40),
    "oval_percent": (2, 8),
    "pattern_km_s_kpc": (15, 45),
    "radius_kpc": (3, 15),
    "myr": (0, 10000),
}


@dataclass(frozen=True)
class Disc:
    """Stars at ``speed_km_s``, arms that begin with ``pitch_deg``, ovals ``oval_percent`` out of round, the wave's ``pattern_km_s_kpc``; the
    reader's star on the ring ``radius_kpc``; ``myr`` million years after the start."""

    mode: str = "material"
    speed_km_s: float = 240.0
    pitch_deg: float = 15.0
    oval_percent: float = 7.0
    pattern_km_s_kpc: float = 28.2
    radius_kpc: float = 5.0
    myr: float = 0.0


class Star(NamedTuple):
    """A star's distance from the middle, kpc, its angle, rad, whether it stood in an arm at the start and whether it does now."""

    r_kpc: float
    angle: float
    first: bool
    now: bool


@dataclass(frozen=True)
class Figures:
    """What the page reads, at the reader's ring where it depends on one."""

    pitch_deg: float
    gap_kpc: float
    lap_myr: float
    corotation_kpc: float
    #: From one arm to the next; None: more than the 10 000 million years the page has.
    passing_myr: float | None
    passed: int
    still_percent: float
    closest_percent: float


def _check(disc: Disc) -> None:
    if disc.mode not in MODES:
        raise ValueError(f"mode must be one of {', '.join(MODES)}")
    for key, (low, high) in RANGES.items():
        if not low <= getattr(disc, key) <= high:
            raise ValueError(f"{key} must be {low:g} to {high:g}")


def _draw(index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from :data:`SEED`, in [0, 1)."""
    state = (SEED + (index + 1) * STEP) & WORD
    t = ((state ^ (state >> 15)) * (state | 1)) & WORD
    t ^= (t + ((t ^ (t >> 7)) * (t | 61) & WORD)) & WORD
    return (t ^ (t >> 14)) / (WORD + 1)


#: Every drawn star's ring, kpc, and its angle at the start, rad.
_PLACES = [(INNER_KPC + (OUTER_KPC - INNER_KPC) * _draw(2 * k), math.tau * _draw(2 * k + 1)) for k in range(STARS)]


def turning(disc: Disc, guide_kpc: float) -> float:
    """How fast the oval of the ring ``guide_kpc`` turns, km/s per kpc."""
    around = disc.speed_km_s / guide_kpc
    if disc.mode == "material":
        return around
    if disc.mode == "ovals":
        return around - math.sqrt(2) * around / 2
    return disc.pattern_km_s_kpc


def _cot_pitch(disc: Disc, guide_kpc: float) -> float:
    """The arm's winding on the ring: the cotangent of its pitch angle now."""
    wound = 0.0 if disc.mode == "wave" else turning(disc, guide_kpc) * RAD_PER_MYR * disc.myr
    return 1 / math.tan(math.radians(disc.pitch_deg)) + wound


def axis(disc: Disc, guide_kpc: float) -> float:
    """Where the oval of the ring ``guide_kpc`` is narrowest now, rad anticlockwise."""
    start = -math.log(guide_kpc) / math.tan(math.radians(disc.pitch_deg))
    return start + turning(disc, guide_kpc) * RAD_PER_MYR * disc.myr


def crowded(disc: Disc) -> float:
    """The place on an oval, as ``θ``, where the ovals crowd most at the start."""
    return -math.atan(2 / math.tan(math.radians(disc.pitch_deg)))


def star(disc: Disc, guide_kpc: float, start_angle: float) -> Star:
    """The star that stood at ``start_angle`` on the ring's oval at the start."""
    angle = start_angle + disc.speed_km_s / guide_kpc * RAD_PER_MYR * disc.myr
    before = ARMS * (start_angle + math.log(guide_kpc) / math.tan(math.radians(disc.pitch_deg)))
    theta = before if disc.mode == "material" else ARMS * (angle - axis(disc, guide_kpc))
    middle = crowded(disc)
    # A third of the oval: within 60° of θ either way.
    first, now = (math.cos(place - middle) >= 0.5 for place in (before, theta))
    return Star(guide_kpc * (1 - disc.oval_percent / 100 * math.cos(theta)), angle, first, now)


def stars(disc: Disc) -> list[Star]:
    """The drawn stars, scattered at random over rings and angles."""
    _check(disc)
    return [star(disc, ring, angle) for ring, angle in _PLACES]


def figures(disc: Disc) -> Figures:
    """The arms and the reader's star at the disc's moment."""
    began = [one for one in stars(disc) if one.first]
    radius, around = disc.radius_kpc, disc.speed_km_s / disc.radius_kpc
    cot = _cot_pitch(disc, radius)
    # How fast the star runs through the pattern, rad per million years.
    ahead = abs(around - turning(disc, radius)) * RAD_PER_MYR
    far = ahead * RANGES["myr"][1] < math.tau / ARMS
    squeezed = disc.oval_percent / 100 * math.hypot(1, 2 * cot)
    return Figures(
        pitch_deg=math.degrees(math.atan(1 / cot)),
        gap_kpc=math.tau * radius / ARMS / cot,
        lap_myr=math.tau / (around * RAD_PER_MYR),
        corotation_kpc=disc.speed_km_s / disc.pattern_km_s_kpc,
        passing_myr=None if far else math.tau / ARMS / ahead,
        passed=math.floor(ahead * disc.myr * ARMS / math.tau),
        still_percent=100 * sum(one.now for one in began) / len(began),
        closest_percent=100 * max(0.0, 1 - squeezed),
    )
