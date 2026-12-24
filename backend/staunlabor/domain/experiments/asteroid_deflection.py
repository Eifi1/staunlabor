"""A nudge, years ahead: how a probe that hits an asteroid keeps it off the earth.

The page is ``asteroid``. An asteroid is on its way to the earth's middle; whole years before, a
probe flies into it. The nudge is a few millimetres a second, and the years make a miss of it.

**The nudge** (:func:`push_m_s`). Momentum, ``M·Δv = β·m·U``: what the thrown-out rock carries off
backwards comes on top of the probe's own, and ``β`` says how many times its own the push is
(A. F. Cheng and others, *Nature* 616 (2023) 457, arXiv:2303.03464, their eq. 1, here for a hit
straight along the way). DART's mass and speed are theirs. **The β is not 3.6**: that held for
an assumed density of 2400 kg/m³. R. Makadia and others (*Science Advances* 12 (2026)
eaea4259) measured how the pair's way round the sun changed and got 1540 ± 220 kg/m³ and 2.1 ± 0.3,
and these the page takes, for asteroids of every size.

**The years** (:func:`figures`). On a circular orbit a push ``Δv`` along the way makes a lap longer by
the share ``3Δv/v``, so the asteroid falls behind by ``3·Δv·t``: the only term of A. Rathke's and
D. Izzo's solution (IAU Symposium 236 (2006), eq. 2.11) that grows with the time. The full way there
(:func:`ahead_km`, the Clohessy-Wiltshire solution) swings about it and, after whole laps, meets
it exactly, which is why the page takes whole years. The same share says how much shorter the way round
Didymos became (:func:`shorter_min`).

**The meeting.** The made-up asteroid runs as fast as the earth, on a way that crosses the earth's at
:data:`CROSSING_DEG`; that is chosen. Seen from the earth it then comes in at 15.4 km/s, and being late by
``Δs`` puts it ``Δs·cos(φ/2)`` to the side (derived). The earth's pull bends its way inwards, so to miss the
ground it has to aim past by more than the earth's radius (:func:`aim_km`, S.-Y. Park and D. D. Mazanek, NASA, eq. 10);
:func:`flyby` gives the bent way itself, a hyperbola.

**What it leaves out.** Oblong orbits, on which the same nudge does more or as much according to where it is
given if the asteroid is met at its nearest point to the sun, and less if hit and meeting are both far out; the other bodies' pull; the asteroid's own size and the air; a probe that hits off the middle, or
across the way; that ``β`` depends on the rock, the speed and the size. And whether the asteroid holds: from about
:data:`SHATTERS_J_KG` on it would most likely break (S. Hernandez and B. W. Barbee, AAS 12-129), and the
page says so but goes on reckoning as if it did not.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: DART's speed against Dimorphos, km/s: the length of Cheng's vector; and its mass as it struck, kg.
PROBE_KM_S = 6.1448
DART_KG = 579.4
#: How many times the probe's own momentum the push was, and Dimorphos' density, kg/m³ (Makadia).
BETA = 2.1
DENSITY = 1540.0
#: Dimorphos' nudge as measured, mm/s, and its way round Didymos before: half its width, km, and a lap, h (Cheng).
MEASURED_MM_S = 2.70
PAIR_KM = 1.206
PAIR_HOURS = 11.92148
#: The earth: radius, km, speed round the sun and escape velocity, km/s; a year, s.
EARTH_KM = 6371.0
EARTH_KM_S = 29.7827
ESCAPE_KM_S = 11.186
YEAR_S = 31_557_600.0
#: The angle at which the asteroid's way crosses the earth's; chosen.
CROSSING_DEG = 30.0
#: The energy for each kilogram of asteroid at which it would most likely shatter, J/kg: an order of magnitude.
SHATTERS_J_KG = 100.0
#: Points on a drawn way past the earth, on each side of its nearest one.
STEPS = 60


@dataclass(frozen=True)
class Nudge:
    #: How many years before the meeting the probe hits: whole ones, after which the asteroid is where it was hit.
    years: float = 10.0
    #: The probe's mass, kg.
    probe_kg: float = DART_KG
    #: The asteroid's diameter, m, taken as a ball.
    size_m: float = 150.0
    #: β: the push over the probe's own momentum. 1 is a probe that sticks and throws nothing out.
    beta: float = BETA

    def __post_init__(self) -> None:
        if not (math.isfinite(self.years) and 1 <= self.years <= 50 and self.years == int(self.years)):
            raise ValueError("the probe hits 1 to 50 whole years before")
        if not (math.isfinite(self.probe_kg) and 100 <= self.probe_kg <= 10_000):
            raise ValueError("the probe has 100 to 10000 kg")
        if not (math.isfinite(self.size_m) and 50 <= self.size_m <= 1000):
            raise ValueError("the asteroid is 50 to 1000 m across")
        if not (math.isfinite(self.beta) and 1 <= self.beta <= 6):
            raise ValueError("the push is 1 to 6 times the probe's momentum")


def asteroid_kg(size_m: float) -> float:
    """The mass of a ball this wide."""
    return DENSITY * math.pi * size_m**3 / 6


def push_m_s(n: Nudge) -> float:
    """``Δv = β·m·U/M``."""
    return n.beta * n.probe_kg * PROBE_KM_S * 1000 / asteroid_kg(n.size_m)


def shorter_min(push_mm_s: float) -> float:
    """By how many minutes a lap round Didymos gets shorter if Dimorphos is braked by this: ``3Δv/v`` of a lap."""
    pair_m_s = 2 * math.pi * PAIR_KM * 1000 / (PAIR_HOURS * 3600)
    return 3 * push_mm_s / 1000 / pair_m_s * PAIR_HOURS * 60


def ahead_km(push_mm_s: float, years: float) -> float:
    """How far a body pushed forwards is ahead of where it would be, ``Δv·(4·sin(nt)/n − 3t)``; negative is behind."""
    n = 2 * math.pi / YEAR_S
    t = years * YEAR_S
    return push_mm_s / 1e6 * (4 * math.sin(n * t) / n - 3 * t)


def approach_km_s() -> float:
    """The asteroid's speed seen from the earth, before the earth's pull tells: ``2v·sin(φ/2)``."""
    return 2 * EARTH_KM_S * math.sin(math.radians(CROSSING_DEG) / 2)


def aim_km(speed_km_s: float) -> float:
    """How far past the earth's middle a body has to aim so as just to graze it: ``R·√(1 + (v_esc/v)²)``."""
    return EARTH_KM * math.sqrt(1 + (ESCAPE_KM_S / speed_km_s) ** 2)


def _bend_km() -> float:
    """``GM/v²`` of the earth and the approach: the length that says how strongly the way bends."""
    return EARTH_KM * (ESCAPE_KM_S / approach_km_s()) ** 2 / 2


def nearest_km(aside_km: float) -> float:
    """The least distance from the earth's middle on the bent way; under its radius means a hit."""
    k = _bend_km()
    # √(k² + b²) − k, written so that a small b does not drown in the difference.
    return aside_km**2 / (math.hypot(k, aside_km) + k)


def flyby(aside_km: float, far_km: float) -> list[tuple[float, float]]:
    """The way past the earth, seen from it, km: from the left at ``aside_km`` over its middle, bent by its
    pull, as far as ``far_km`` out again or down to the ground."""
    k, nearest = _bend_km(), nearest_km(aside_km)
    e = 1 + nearest / k
    lowest = max(EARTH_KM, nearest)
    far = max(far_km, 2 * lowest)
    leaves = nearest > EARTH_KM
    # The angle at the earth's middle from the nearest point, by the tangent of its half: an arc cosine
    # would lose half the digits just where the way is nearest.
    opened = 2 * math.atan(math.sqrt((e + 1) * k / nearest))
    way: list[tuple[float, float]] = []
    for step in range(STEPS * (2 if leaves else 1) + 1):
        # Closer together where the way bends most.
        r = lowest + (far - lowest) * (1 - step / STEPS) ** 2
        turned = 2 * math.atan(math.sqrt((e + 1) * k * (r - nearest) / (nearest * (r + k * (e + 1)))))
        angle = math.pi - opened + (turned if step <= STEPS else -turned)
        way.append((r * math.cos(angle), r * math.sin(angle)))
    return way


@dataclass(frozen=True)
class AsteroidFigures:
    #: The asteroid's mass.
    mass_kg: float
    #: The nudge.
    push_mm_s: float
    #: How far it falls behind in a year, and until the meeting; and how late that makes it.
    yearly_km: float
    behind_km: float
    late_s: float
    #: How far past the earth's middle it aims, how far it has to, and how near it then comes.
    aside_km: float
    needed_km: float
    nearest_km: float
    #: Whether it misses the earth.
    misses: bool
    #: How many years ahead this nudge has to be given, how strong one has to be with the reader's years, and the
    #: probe that gives it.
    enough_years: float
    enough_mm_s: float
    enough_kg: float
    #: The probe's energy for each kilogram of asteroid, and whether that most likely shatters it.
    energy_j_kg: float
    shatters: bool


def figures(n: Nudge) -> AsteroidFigures:
    """The page's numbers for ``n``."""
    mass = asteroid_kg(n.size_m)
    push = push_m_s(n)
    yearly = -ahead_km(push * 1000, 1)
    behind = yearly * n.years
    aside = behind * math.cos(math.radians(CROSSING_DEG) / 2)
    needed = aim_km(approach_km_s())
    enough_years = n.years * needed / aside
    energy = n.probe_kg * (PROBE_KM_S * 1000) ** 2 / 2 / mass
    return AsteroidFigures(
        mass_kg=mass,
        push_mm_s=push * 1000,
        yearly_km=yearly,
        behind_km=behind,
        late_s=behind / EARTH_KM_S,
        aside_km=aside,
        needed_km=needed,
        nearest_km=nearest_km(aside),
        misses=aside > needed,
        enough_years=enough_years,
        enough_mm_s=push * 1000 * needed / aside,
        enough_kg=n.probe_kg * needed / aside,
        energy_j_kg=energy,
        shatters=energy >= SHATTERS_J_KG,
    )
