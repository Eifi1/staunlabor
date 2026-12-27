"""The elephants' bass (the page ``elephantcall``): how far a rumble of 15 Hz is heard over a savanna, by day and by night.

By day the ground is warm and the air above it cooler: sound bends upwards and leaves the ground in shadow. In a clear night the
ground cools the lowest air, a warmer lid lies on it, and sound that sets out flat is bent back down again and again. The page
``nightsound`` has the bending over a lake and ten metres of air; here it is a hundred metres, kilometres, a tone so deep that it
creeps into the shadow, and the distance at which it sinks to a given level.

**The call.** 117 dB a metre from the mouth, the loudest measured (Poole and others, as Kelley and Garstang quote them, Animals
3, 349, 2013), at 14 to 35 Hz. **The air** is 15 °C at the ground and changes evenly up to ``LAYER_M`` = 100 m, the depth of the
nocturnal duct in the same paper; above it the speed of sound stays. ``c = 331.3·√(T/273.15)``.

**Even air** (:func:`level_db`). Over a half sphere the level falls by ``20·log D``, and the air takes a little more, by ISO 9613-1
(``bat_echolocation.air_db_per_m``, 15 °C and 80 % of humidity).

**Noon.** With cooler air above, no ray comes along the ground; what does is a wave that creeps along it. For a caller and a
listener at the ground, the ground hard, it is a sum over the roots ``z`` of the Airy function's derivative,
``W = √(πx)·|Σ e^(i·x·z·e^(iπ/3))/z|`` with ``x = (kR/2)^(1/3)·D/R`` and ``R = c₀/|g|`` (van der Pol and Bremmer's series, which
Pridmore-Brown and Ingard, NACA TN 3494, 1955, derive for this air; the form with the hard ground's roots is standard, the
report has only its first term's decay). Far out the first root alone is left: a steady loss a kilometre that grows with the
pitch's third root (:func:`fade_db_per_km`). Below ``x = 0.2`` the series is slow, and its beginning ``1 − √(2π)/8·x^1.5`` stands in.

**Night** (derived, as ``nightsound``'s). Rays flatter than ``cos θm = c₀/c(top)`` never leave the layer. Their share ``sin θm``
of the sound goes out over a cylinder ``2πDH`` and not over the half sphere ``2πD²``: ``D·sin θm/H`` times stronger, once that is
more than one. Kelley and Garstang let all the sound stay (a square of the pressure over ``2πrh``).

**What it leaves out.** The lid as a wave would see it: at 15 Hz a hundred metres are four and a half wavelengths, and only one
pattern of waves fits (reckoned so in the test, 3 dB more at the ground than here). Soft ground, trees, hills, wind, which carries
sound one way and not the other, eddies, the night's growing and fading lid, and the call's overtones. **Assumed**: the kelvins
over the hundred metres, and the 47 dB the listener needs, chosen so that noon comes to the 2.5 km over which elephants have been
seen to answer. No route: the page asks the port (``simulate/elephantcall.ts``).
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass, replace

from staunlabor.domain.experiments.bat_echolocation import air_db_per_m

#: Dry air at 0 °C, m/s; the ground's air, K; the layer's height, m; the call a metre from the mouth, dB.
SOUND_0C_M_S = 331.3
GROUND_K = 288.15
LAYER_M = 100.0
CALL_DB = 117.0
#: The layer's top against the ground at noon, K: air that is well stirred cools by 9.8 K a kilometre.
NOON_K = -1.0
#: What the reader sets: the top against the ground, K; the level the listener needs, dB; the pitch, Hz.
WARMER_K = (-3.0, 5.0)
NEEDS_DB = (45.0, 65.0)
PITCH_HZ = (10.0, 500.0)
#: The first root of the Airy function's derivative, without its sign, how many are summed, and where the series begins.
FIRST_ROOT = 1.0187929716
ROOTS = 80
SERIES_FROM = 0.2
#: How far a call is followed, m, and the halvings to where it sinks to the level.
FARTHEST_M = 100_000.0
HALVINGS = 60


@dataclass(frozen=True)
class Call:
    """The air over the savanna, the listener and the call; the page starts at noon."""

    warmer_k: float = NOON_K
    needs_db: float = 47.0
    pitch_hz: float = 15.0

    def __post_init__(self) -> None:
        bounds = (
            ("the layer's top is", self.warmer_k, WARMER_K, "K warmer than the ground"),
            ("the listener needs", self.needs_db, NEEDS_DB, "dB"),
            ("the call has", self.pitch_hz, PITCH_HZ, "Hz"),
        )
        for name, value, (low, high), unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} {unit}")


@dataclass(frozen=True)
class ElephantcallFigures:
    #: How far the call is heard, m, over how large an area, km², and how many times as far as at noon.
    range_m: float
    area_km2: float
    times_noon: float
    #: How long it is under way to there, s.
    travel_s: float
    wave_m: float
    #: The steepest ray the layer keeps, degrees; ``None`` where it keeps none.
    limit_deg: float | None
    #: How many times stronger it arrives there than through even air, by the lid; one without its help.
    held: float
    #: What the shadow takes a kilometre, far out, dB; ``None`` where there is none.
    fade_db_km: float | None


def speed(kelvin: float) -> float:
    """How fast sound runs in still, dry air, m/s."""
    return SOUND_0C_M_S * math.sqrt(kelvin / 273.15)


def radius_m(warmer_k: float) -> float | None:
    """The radius a flat ray bends with, m, negative where it bends upwards; ``None`` in even air."""
    c0 = speed(GROUND_K)
    grown = speed(GROUND_K + warmer_k) - c0
    return c0 * LAYER_M / grown if grown != 0 else None


def _root(n: int) -> float:
    """The ``n``-th root of the Airy function's derivative, without its sign: the first as tabled, the others by their series."""
    if n == 1:
        return FIRST_ROOT
    t = 3 * math.pi * (4 * n - 3) / 8
    return t ** (2 / 3) * (1 - 7 / 48 / t**2 + 35 / 288 / t**4)


def shadow_share(x: float) -> float:
    """What is left of the pressure of even air, ``x`` into the shadow along the ground."""
    if x < SERIES_FROM:
        return 1 - math.sqrt(2 * math.pi) / 8 * x**1.5
    turn = cmath.exp(1j * math.pi / 3)
    roots = (_root(n) for n in range(1, ROOTS + 1))
    return math.sqrt(math.pi * x) * abs(sum(cmath.exp(1j * x * z * turn) / z for z in roots))


def _into_shadow(pitch_hz: float, radius: float) -> float:
    """The shadow's own measure ``x`` for every metre along the ground."""
    k = 2 * math.pi * pitch_hz / speed(GROUND_K)
    return (k * radius / 2) ** (1 / 3) / radius


def limit_deg(warmer_k: float) -> float | None:
    """The steepest ray from the ground that stays in the layer, degrees."""
    if warmer_k <= 0:
        return None
    return math.degrees(math.acos(speed(GROUND_K) / speed(GROUND_K + warmer_k)))


def fade_db_per_km(call: Call) -> float | None:
    """What the shadow takes a kilometre, far out, beyond the spreading along the ground, dB."""
    radius = radius_m(call.warmer_k)
    if radius is None or radius > 0:
        return None
    return 1000 * 20 / math.log(10) * math.sqrt(3) / 2 * FIRST_ROOT * _into_shadow(call.pitch_hz, -radius)


def held_times(warmer_k: float, metres: float) -> float:
    """How many times stronger the call is so far along the ground than in even air, by what the lid holds down; one where it holds
    nothing or not yet enough."""
    return max(1.0, metres * math.sin(math.radians(limit_deg(warmer_k) or 0.0)) / LAYER_M)


def level_db(call: Call, metres: float) -> float:
    """How loud the call is at the ground so far from the mouth, dB."""
    even = CALL_DB - 20 * math.log10(metres) - air_db_per_m(call.pitch_hz / 1000) * metres
    radius = radius_m(call.warmer_k)
    if radius is None:
        return even
    if radius < 0:
        return even + 20 * math.log10(shadow_share(_into_shadow(call.pitch_hz, -radius) * metres))
    return even + 10 * math.log10(held_times(call.warmer_k, metres))


def range_m(call: Call) -> float:
    """How far from the mouth the call has sunk to the level the listener needs, m."""
    near, far = 1.0, FARTHEST_M
    for _ in range(HALVINGS):
        middle = (near + far) / 2
        if level_db(call, middle) >= call.needs_db:
            near = middle
        else:
            far = middle
    return near


def ray_height_m(warmer_k: float, angle_deg: float, metres: float) -> float:
    """How high the ray is that left the ground at this angle, so far along: an arc of a circle in the layer, thrown back by the
    ground, and straight on above the layer."""
    angle = math.radians(angle_deg)
    slope = math.tan(angle)
    radius = radius_m(warmer_k)
    if radius is None:
        return metres * slope
    if radius > 0 and angle_deg <= (limit_deg(warmer_k) or 0.0):
        metres = metres % (2 * radius * slope) if slope > 0 else 0.0
        return _on_arc(radius, angle, metres)
    # It leaves: how far along it is at the layer's top, and how steep there.
    middle = radius * slope
    top = math.sqrt((radius / math.cos(angle)) ** 2 - (radius + LAYER_M) ** 2)
    out = middle - top if radius > 0 else middle + top
    if metres <= out:
        return _on_arc(radius, angle, metres)
    return LAYER_M + (metres - out) * top / abs(radius + LAYER_M)


def _on_arc(radius: float, angle: float, metres: float) -> float:
    """The circle's height over the ground, its middle ``radius`` below it, or above where that is negative."""
    half = math.sqrt((radius / math.cos(angle)) ** 2 - (metres - radius * math.tan(angle)) ** 2)
    # At the ground itself rounding may leave a little less than naught.
    return max(0.0, half - radius if radius > 0 else -radius - half)


def figures(call: Call) -> ElephantcallFigures:
    """The page's numbers."""
    heard = range_m(call)
    return ElephantcallFigures(
        range_m=heard,
        area_km2=math.pi * (heard / 1000) ** 2,
        times_noon=heard / range_m(replace(call, warmer_k=NOON_K)),
        travel_s=heard / speed(GROUND_K),
        wave_m=speed(GROUND_K) / call.pitch_hz,
        limit_deg=limit_deg(call.warmer_k),
        held=held_times(call.warmer_k, heard),
        fade_db_km=fade_db_per_km(call),
    )
