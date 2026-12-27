"""The electric guitar's pickup: a magnet in a coil under a steel string, and what of the string it hears (the page
``guitarpickup``).

**How it hears.** The pickup's magnet magnetises the piece of string above it; as that piece moves, the magnetic flux
through the coil changes, and by Faraday's law the change is the voltage (Horton and Moore, *Am. J. Phys.* 77, 144,
2009). Two things follow. A string that is not magnetised gives nothing: nylon is silent here. And the voltage goes with
how **fast** the string moves above the pickup, not with how far. The signal is therefore given as a speed, metres a
second: how many volts a pickup makes of it (its turns, its magnet, its height) is not in the model.

**The string** is the ideal one of the ``pluck`` page: pulled aside by ``h`` at ``p`` from the bridge and let go from
rest. ``y = ½·[Y(x − vt) + Y(x + vt)]``, ``Y`` the triangle continued oddly past the ends with period ``2L``, so the
speed is ``½·v·[Y′(x + vt) − Y′(x − vt)]``. Its ``n``-th partial moves with ``2πn·f₁·aₙ``,
``aₙ = 2h/(n²π²·β(1 − β))·sin(nπβ)``, ``β = p/L`` (Russell, "The Plucked Fixed-Fixed String").

**The place** (:func:`response`). A pickup ``x`` from the bridge hears of a tone ``f`` the share
``|sin(π·x·f/(L₀·f₀))|`` (Tillman, "Response Effects of Guitar Pickup Position and Width", 2000), ``L₀`` and ``f₀`` the
open string's length and tone. Nothing is heard of ``f = f₀·L₀/x`` and its multiples: the tone the string would give
pressed down right above the pickup. A fret moves the partials, not this tone. Hearing evenly along ``w`` multiplies by
``sin(u)/u``, ``u = π·w·f/(2·L₀·f₀)`` (Tillman); :func:`_string_part` takes that mean along the string exactly.

**The hum.** A changing field from outside, the mains', gives the same voltage in every coil: here as much as a string
moving at ``hum_m_s`` would give (root mean square), at 50 Hz, an **assumed** size. Two coils alike add string and hum. With one of them
wound the other way *and* its magnet turned round, the string's part keeps its sign and the hum's changes (Wikipedia,
"Humbucker"; Seth Lover's patent US 2,896,491): the string doubles, the hum goes. The coils stand 18 mm apart (patent US
9,842,580 on common humbuckers), so high partials do not quite double: both together hear ``cos(π·d·f/(2·L₀·f₀))``.

**The page's guitar** has Tillman's figures: 25.5 inches from nut to bridge, the pickup by the neck at a quarter of it (he
moved its measured place by 0.125 inch to make it exact), the one in the middle 3.875 inches and the one by the bridge 1.625
inches from the bridge (an average, as it stands slanted), each hearing an inch. The string is the
low E, 82.4 Hz. Where and how high it is plucked, 10 cm and 2 mm, is assumed.

**What it leaves out.** The curve of the magnet's field: Horton and Moore found that a string swinging as a pure sine
gives a voltage that is not one, and that swinging sideways gives little. The coil's own resonance, the cable, the
amplifier and the speaker; the ring-down (the sound on the page assumes one); the string's stiffness; the body, which
gives back a little of the swing. A real humbucker's coils are never quite alike nor the field from outside the same in
both, so some hum stays.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: 25.5 inches from nut to bridge.
SCALE_M = 0.6477
#: The low E: 29 semitones under the A of 440 Hz.
OPEN_HZ = 440 * 2 ** (-29 / 12)
#: How far the string is pulled aside, assumed.
HEIGHT_M = 0.002
#: Between the two coils' middles.
SPACING_M = 0.018
#: The mains'.
HUM_HZ = 50.0
#: The partials the page draws.
PARTIALS = 12
#: At how many moments of a swing the signal is taken for its mean.
LOOKS = 480

#: Each coil's magnet and winding, +1 or −1 each.
COILS: dict[str, tuple[tuple[int, int], ...]] = {
    "one": ((1, 1),),
    "alike": ((1, 1), (1, 1)),
    "turned": ((1, 1), (-1, -1)),
}
MATERIALS = ("steel", "nylon")


@dataclass(frozen=True)
class Setup:
    #: x: the pickup's middle, from the bridge.
    pickup_m: float = 0.161925
    #: p: where the string is plucked, from the bridge.
    pluck_m: float = 0.1
    fret: int = 0
    material: str = "steel"
    coils: str = "one"
    #: w: the length of string one coil hears; naught is a point.
    width_m: float = 0.0254
    #: The hum in one coil, as the speed of a string that would give as much, root mean square.
    hum_m_s: float = 0.2

    def __post_init__(self) -> None:
        if not 0.03 <= self.pickup_m <= 0.17:
            raise ValueError("the pickup sits 3 to 17 cm from the bridge")
        if not 0.04 <= self.pluck_m <= 0.2:
            raise ValueError("the string is plucked 4 to 20 cm from the bridge")
        if self.fret not in range(13):
            raise ValueError("the string is open or pressed down at one of the frets 1 to 12")
        if self.material not in MATERIALS:
            raise ValueError(f"the string is of {' or '.join(MATERIALS)}")
        if self.coils not in COILS:
            raise ValueError(f"the coils are one of {', '.join(COILS)}")
        if not 0 <= self.width_m <= 0.04:
            raise ValueError("a coil hears naught to 4 cm of the string")
        if not 0 <= self.hum_m_s <= 0.5:
            raise ValueError("the hum is as strong as a string at naught to 0.5 m/s")


def _length_m(s: Setup) -> float:
    """L: each fret leaves ``2^(−1/12)`` of the length."""
    return SCALE_M * 2 ** (-s.fret / 12)


def _tone_hz(s: Setup) -> float:
    return OPEN_HZ * 2 ** (s.fret / 12)


def _places(s: Setup) -> tuple[float, ...]:
    """The coils' middles, from the bridge."""
    if s.coils == "one":
        return (s.pickup_m,)
    return (s.pickup_m - SPACING_M / 2, s.pickup_m + SPACING_M / 2)


def _string_signs(s: Setup) -> tuple[int, ...]:
    """What each coil does to the string's part: magnet times winding, naught where nothing is magnetised."""
    if s.material == "nylon":
        return tuple(0 for _ in COILS[s.coils])
    return tuple(magnet * winding for magnet, winding in COILS[s.coils])


def response(s: Setup, hz: float) -> float:
    """The share a coil hears, on the mean, of a tone's swing: 1 for a point under the swing's widest place."""
    k = math.pi * hz / (SCALE_M * OPEN_HZ)
    u = k * s.width_m / 2
    wide = 1.0 if u == 0 else math.sin(u) / u
    places = _places(s)
    return abs(sum(math.sin(k * x) for x in places) / len(places) * wide)


def _triangle(u: float, beta: float) -> float:
    """``Y/h``: the plucked string ``u`` lengths from the bridge, continued oddly past both ends."""
    w = u % 2.0
    side = 1.0 if w <= 1 else -1.0
    w = w if w <= 1 else 2 - w
    return side * (w / beta if w <= beta else (1 - w) / (1 - beta))


def _slope(u: float, beta: float) -> float:
    """``Y′/h`` a length: the triangle's two slopes, the same on both sides of an end."""
    w = u % 2.0
    w = w if w <= 1 else 2 - w
    return 1 / beta if w < beta else -1 / (1 - beta)


def _string_part(s: Setup, cycles: float) -> float:
    """The string's part of the signal ``cycles`` swings after it was let go: the speed above each coil, the mean along
    what it hears, the coils added up."""
    length = _length_m(s)
    beta, wide = s.pluck_m / length, s.width_m / length
    ran = 2 * (cycles % 1.0)
    total = 0.0
    for sign, place in zip(_string_signs(s), _places(s), strict=True):
        x = place / length
        if wide == 0:
            lift = _slope(x + ran, beta) - _slope(x - ran, beta)
        else:
            a, b = x - wide / 2, x + wide / 2
            up = _triangle(b + ran, beta) - _triangle(a + ran, beta)
            lift = (up - _triangle(b - ran, beta) + _triangle(a - ran, beta)) / wide
        total += sign * lift
    # ½·v·h/L with v = 2·L·f₁.
    return total * _tone_hz(s) * HEIGHT_M


def _hum_m_s(s: Setup) -> float:
    """The coils' hum added up, each with its winding's sign, root mean square."""
    return s.hum_m_s * abs(sum(winding for _, winding in COILS[s.coils]))


def signal_m_s(s: Setup, time_s: float) -> float:
    """What the coils give ``time_s`` after the string was let go: string and hum."""
    hum = math.sqrt(2) * _hum_m_s(s) * math.sin(2 * math.pi * HUM_HZ * time_s)
    return _string_part(s, time_s * _tone_hz(s)) + hum


@dataclass(frozen=True)
class GuitarpickupFigures:
    tone_hz: float
    #: The lowest tone nothing is heard of.
    silent_hz: float
    #: Each partial's greatest speed where it swings widest, times the number of coils.
    swings_m_s: tuple[float, ...]
    #: And what of it is in the signal.
    levels_m_s: tuple[float, ...]
    #: The string's part of the signal and the hum's, root mean square.
    string_m_s: float
    hum_m_s: float


def figures(s: Setup) -> GuitarpickupFigures:
    f1, beta = _tone_hz(s), s.pluck_m / _length_m(s)
    count = len(COILS[s.coils])
    swings, levels = [], []
    for n in range(1, PARTIALS + 1):
        a = 2 * HEIGHT_M / (n * n * math.pi**2 * beta * (1 - beta)) * math.sin(n * math.pi * beta)
        swings.append(count * 2 * math.pi * n * f1 * abs(a))
        levels.append(0.0 if s.material == "nylon" else swings[-1] * response(s, n * f1))
    return GuitarpickupFigures(
        tone_hz=f1,
        silent_hz=OPEN_HZ * SCALE_M / s.pickup_m,
        swings_m_s=tuple(swings),
        levels_m_s=tuple(levels),
        string_m_s=math.sqrt(sum(_string_part(s, (i + 0.5) / LOOKS) ** 2 for i in range(LOOKS)) / LOOKS),
        hum_m_s=_hum_m_s(s),
    )
