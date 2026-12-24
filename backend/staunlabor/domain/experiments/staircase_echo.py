"""The echo that chirps: a clap in front of a long stone staircase comes back
as a falling tone, like a bird's call, because every step sends the clap back
a little later than the one below it.

**The steps as a sequence of reflections** (Bilsen, "Repetition Pitch glide
from the step pyramid at Chichen Itza", *J. Acoust. Soc. Am.* 120, 594, 2006,
read in full from the author's own copy). The clap is a short click, and each
step returns it as one point, as Bilsen takes it, ``k·T`` back and ``k·H`` up
from the foot for the step ``k`` (tread ``T``, riser ``H``; step 0 the foot):
where on its step it scatters from, Bilsen does not say, and seen from below
the back of a tread above the ear is hidden, so the page does not say either.
The clapper's ear hears the clap, then one echo after another. From an ear ``y`` above the ground and ``x`` in front of the foot the sound
goes ``r_k = √((x + k·T)² + (k·H − y)²)`` there and as far back
(:func:`path_m`, Bilsen's eq. 1 with his step 0 at the ear's height), and the
echo returns after ``t_k = 2·r_k/c`` (eq. 2, :func:`arrival_s`) with ``c =
343 m/s``, his "sound velocity at the site". Two echoes ``τ_k = t_{k+1} − t_k``
apart sound like a tone of ``f_k = 1/τ_k``, its harmonics ``m/τ_k`` (eqs. 3 and
4, :func:`pitch_hz`, :func:`glide`): the repetition pitch (Bilsen 1966; English Wikipedia,
"Repetition pitch": "RP = 1/T"), what Lubman (*J. Acoust. Soc. Am.* 104, 1763,
1998, the abstract) calls the "picket fence effect".

**Why it falls.** Seen low, a step's point is a tread further than the one
below it; seen high up the stairs, its riser lies along the line of sight too.
Far from the steps the difference is the step projected on the line of sight,
``T·cos θ + H·sin θ`` at an elevation ``θ`` (:func:`far_pitch_hz`; derived, the
two points seen in one direction), which grows from ``T`` for a step at the
ear's height to the step's slope ``√(T² + H²)`` for a step seen along the
stairs: the tone falls from ``c/(2T)`` towards ``c/(2·√(T² + H²))``
(:func:`level_hz`, :func:`slope_hz`). Huygens heard the first at Chantilly in
1693, "aller et venir autant qu'estoit la largeur d'une marche", with treads of
17 inches; Bilsen's recording there (NAG-Journaal 178, 2006, from the author's
copy) gives 2.704 ms between echoes, 370 Hz-equivalent. Lubman's lay paper
(ASA, 1998) reckons the pyramid's 26.2 cm treads and 26.4 cm risers as ``c/T``
and ``c/√(T² + H²)``, 1310 and 922 Hz: once the path, not there and back, so
twice the repetition pitch, its second harmonic, which a train of echoes carries
as well (Bilsen: "the second, third, and fourth harmonic of a gliding (absent)
fundamental").

**The exhibit's stairs** (:class:`Stairs`): the pyramid's at Chichén Itzá with
Lubman's measured steps, 26.2 cm deep and 26.4 cm high, 92 of them, and Bilsen's
clapper 10 m in front at 1.8 m. Its chirp falls from 795 to 471 Hz in 176.8 ms,
as Bilsen's from 796 to 471 Hz in 177 ms.

The foot must be the nearest step, ``x·T ≥ y·H``: an ear so close and high that
a step above the foot is nearer would hear the lowest echoes in the reverse
order, two trains at once, which this model does not draw.

**What it leaves out.** How loud each echo is: each step scatters more or less
with the frequency and the angle, which Declercq, Degrieck, Briers and Leroy
(*J. Acoust. Soc. Am.* 116, 3328, 2004; read as the abstract) simulate as
diffraction, with its bands; the page gives every echo the same strength, as
Bilsen idealises the clap as a click. The clap's own sound and length. The
ground's echo in front of the stairs. The air's temperature and wind (the speed
of sound is 343 m/s, the air at 20 °C). The clap and the ear as one point. The
steps' wear, their width and the balustrades.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: c: the speed of sound, m/s; Bilsen's at the site, English Wikipedia's at 20 °C.
SOUND_M_S = 343.0
#: The most steps the engine counts.
MOST_STEPS = 200


@dataclass(frozen=True)
class Stairs:
    #: T: how deep a step is, its tread, m.
    tread_m: float = 0.262
    #: H: how high a step is, its riser, m.
    riser_m: float = 0.264
    #: N: how many steps.
    steps: int = 92
    #: x: from the clapper to the foot of the stairs, m.
    distance_m: float = 10.0
    #: y: the clap's and the ear's height above the ground at the foot, m.
    ear_m: float = 1.8

    def __post_init__(self) -> None:
        if not (math.isfinite(self.tread_m) and 0.1 <= self.tread_m <= 1):
            raise ValueError("a step is 10 cm to 1 m deep")
        if not (math.isfinite(self.riser_m) and 0.05 <= self.riser_m <= 0.5):
            raise ValueError("a step is 5 to 50 cm high")
        n = self.steps
        if isinstance(n, bool) or not isinstance(n, int) or not 2 <= n <= MOST_STEPS:
            raise ValueError(f"the stairs have 2 to {MOST_STEPS} whole steps")
        if not (math.isfinite(self.distance_m) and 0.5 <= self.distance_m <= 100):
            raise ValueError("the clapper stands 0.5 to 100 m in front of the stairs")
        if not (math.isfinite(self.ear_m) and 0 <= self.ear_m <= 3):
            raise ValueError("the ear is naught to 3 m above the ground")
        # a·s ≥ 0, the ear's offset to the foot against a step: every step's point
        # further than the one below it, so the echoes come back in order.
        if self.distance_m * self.tread_m < self.ear_m * self.riser_m:
            raise ValueError("the clapper stands so close that a step above the foot is nearer than the foot")


def _step(s: Stairs, k: int) -> None:
    if isinstance(k, bool) or not isinstance(k, int) or not 0 <= k < s.steps:
        raise ValueError(f"a step is one of 0 to {s.steps - 1}")


def _pair(s: Stairs, k: int) -> None:
    if isinstance(k, bool) or not isinstance(k, int) or not 0 <= k < s.steps - 1:
        raise ValueError(f"a pair of echoes is one of 0 to {s.steps - 2}")


def path_m(s: Stairs, k: int) -> float:
    """``r_k = √((x + k·T)² + (k·H − y)²)``: from the ear to step ``k``'s
    point, the foot's being step 0."""
    _step(s, k)
    return math.hypot(s.distance_m + k * s.tread_m, k * s.riser_m - s.ear_m)


def arrival_s(s: Stairs, k: int) -> float:
    """``t_k = 2·r_k/c``: when step ``k``'s echo is back at the ear, after the clap."""
    return 2 * path_m(s, k) / SOUND_M_S


def arrivals_s(s: Stairs) -> tuple[float, ...]:
    """Every step's echo, from the foot up: later and later."""
    return tuple(arrival_s(s, k) for k in range(s.steps))


def pitch_hz(s: Stairs, k: int, harmonic: int = 1) -> float:
    """``f_m = m/τ_k``, ``τ_k = t_{k+1} − t_k``: the tone two neighbouring echoes
    make, the ``harmonic``-th of it; heard between steps ``k`` and ``k + 1``."""
    _pair(s, k)
    if isinstance(harmonic, bool) or not isinstance(harmonic, int) or not 1 <= harmonic <= 8:
        raise ValueError("a harmonic is one of 1 to 8")
    return harmonic / (arrival_s(s, k + 1) - arrival_s(s, k))


def glide(s: Stairs) -> tuple[tuple[float, float], ...]:
    """The chirp: for every two neighbouring echoes, from the foot up, the moment
    its tone is heard, halfway between them, s, and the tone, Hz; falling."""
    return tuple(((arrival_s(s, k) + arrival_s(s, k + 1)) / 2, pitch_hz(s, k)) for k in range(s.steps - 1))


def elevation_deg(s: Stairs, k: float) -> float:
    """How far above the ear's level a point ``k`` steps up is seen, in degrees;
    below it, less than naught. ``k`` may lie between two steps' points."""
    if not (math.isfinite(k) and 0 <= k <= s.steps - 1):
        raise ValueError(f"a point on the stairs is 0 to {s.steps - 1} steps up")
    return math.degrees(math.atan2(k * s.riser_m - s.ear_m, s.distance_m + k * s.tread_m))


def slope_deg(s: Stairs) -> float:
    """``φ = atan(H/T)``: how steep the stairs rise."""
    return math.degrees(math.atan2(s.riser_m, s.tread_m))


def far_pitch_hz(s: Stairs, elevation: float, harmonic: int = 1) -> float:
    """``f = m·c/(2·(T·cos θ + H·sin θ))``: the tone of two steps seen far off at
    ``elevation`` degrees, the step projected on the line of sight (derived)."""
    # At a right angle below the slope the line of sight runs across the steps' faces.
    if not (math.isfinite(elevation) and slope_deg(s) - 90 < elevation <= slope_deg(s)):
        raise ValueError("the stairs are seen from less than a right angle below their slope up to it")
    if isinstance(harmonic, bool) or not isinstance(harmonic, int) or not 1 <= harmonic <= 8:
        raise ValueError("a harmonic is one of 1 to 8")
    a = math.radians(elevation)
    return harmonic * SOUND_M_S / (2 * (s.tread_m * math.cos(a) + s.riser_m * math.sin(a)))


def level_hz(s: Stairs, harmonic: int = 1) -> float:
    """``c/(2T)``: steps seen at the ear's height, a tread there and back."""
    return far_pitch_hz(s, 0.0, harmonic)


def slope_hz(s: Stairs, harmonic: int = 1) -> float:
    """``c/(2·√(T² + H²))``: steps seen along the stairs, the slope there and back."""
    return harmonic * SOUND_M_S / (2 * math.hypot(s.tread_m, s.riser_m))


@dataclass(frozen=True)
class StairsFigures:
    #: The foot's echo and the top step's, after the clap, s.
    first_s: float
    last_s: float
    #: How long the chirp lasts: the sum of all the gaps, s.
    span_s: float
    #: The mean gap between two echoes, s.
    mean_gap_s: float
    #: The tone at the chirp's start and at its end, Hz.
    first_hz: float
    last_hz: float
    #: The tone of steps seen at the ear's height and along the stairs, Hz.
    level_hz: float
    slope_hz: float
    #: φ: how steep the stairs rise, degrees.
    slope_deg: float
    #: The stairs' height and depth, m.
    height_m: float
    depth_m: float


def figures(s: Stairs) -> StairsFigures:
    """The page's numbers for ``s``."""
    times, tones = arrivals_s(s), glide(s)
    first, last = times[0], times[-1]
    return StairsFigures(
        first_s=first,
        last_s=last,
        span_s=last - first,
        mean_gap_s=(last - first) / (s.steps - 1),
        first_hz=tones[0][1],
        last_hz=tones[-1][1],
        level_hz=level_hz(s),
        slope_hz=slope_hz(s),
        slope_deg=slope_deg(s),
        height_m=s.steps * s.riser_m,
        depth_m=s.steps * s.tread_m,
    )
