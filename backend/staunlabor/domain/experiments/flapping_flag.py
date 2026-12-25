"""Why the flag flaps: a sheet held at one edge lies flat in a light wind, and from a certain wind on every small bulge grows.

**The model** is Shelley, Vandenberghe and Zhang's (*Heavy Flags Undergo Spontaneous Oscillations in Flowing Water*, Phys. Rev.
Lett. 94, 094302 (2005)), after Rayleigh (1879): an endless sheet of mass ``m`` and bending stiffness ``B`` per area and width,
the same wind ``U`` along both its faces, the air without friction, and on the sheet a small wave ``η ~ e^{i(kx − ωt)}``. Newton
for a strip of it::

    m·ω² − B·k⁴ + (2ρ/k)·(ω − U·k)² = 0

The first term is the sheet's own inertia, the last the air's pressure: low over a bulge, high in a hollow, so both push the bulge
further out while the stiffness pulls it back. A wave that runs with the wind feels less of the air's push but more of its own
inertia. When even the best speed leaves a push larger than the stiffness, no wave can run unchanged any more: the frequencies
become complex, and the bulge grows. That happens above ::

    U_c² = B·k²·(1/m + k/(2ρ))

The flag's length ``L`` comes in as the paper lets it in: the longest wave it takes is one whole wave, ``k = 2π/L``.

**The bulge** (:func:`bulge`) starts at rest in a frame that runs with the mean of the two waves' speeds. Below ``U_c`` it swells and
shrinks as a cosine, above it grows as a hyperbolic cosine: both are exact solutions of the equation above.

**The sheets** (:data:`SHEETS`): A4 paper as Raynaud and Mulleners measured it (arXiv 2602.06237), two plastic films of Eloy and others
(J. Fluid Mech. 611, 97 (2008); arXiv 1109.4196), a cotton of Naujokaitytė and others (Fibres & Textiles in Eastern Europe 16(5), 59
(2008)), measured on the bias.

**Left out**: the flag's two ends and its height, the vortices behind it, the friction that pulls it straight, its weight, which lets
a cloth hang in a light wind, what stops the growth, and the flapping that goes on when the wind drops a little below the threshold.
Real sheets start at up to about twice the model's wind or at half of it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The air's density, kg/m³, as in Eloy and others' table 1.
AIR = 1.2
#: Bending stiffness, N·m, and mass, g/m².
SHEETS: dict[str, tuple[float, float]] = {
    "paper": (3.4e-4, 80.0),
    "film": (0.48e-3, 140.0),
    "thick": (3.0e-3, 250.0),
    "cotton": (9.77e-6, 138.0),
}
#: The sliders' ends: the wind, m/s, the flag's length, cm, and its mass, g/m².
WIND_MS = (0.0, 20.0)
LENGTH_CM = (10.0, 40.0)
MASS_G = (40.0, 400.0)
#: The bulge's first height and the height at which the drawing stops it, in flag lengths: chosen.
START = 0.01
TOP = 0.12


@dataclass(frozen=True)
class Flag:
    """A sheet held at one edge in the wind: the wind, m/s, its length along the wind, cm, its mass, g/m², and what it is."""

    wind_ms: float = 5.0
    length_cm: float = 16.0
    mass_g: float = 80.0
    sheet: str = "paper"


@dataclass(frozen=True)
class FlagFigures:
    #: The wind from which on a bulge grows, m/s.
    threshold_ms: float
    #: The least the air and the sheet's inertia together push a bulge out, for 1 of the stiffness's pull: above 1 it grows.
    least: float
    #: How fast the bulges run along the flag, m/s, and how many pass a place in a second.
    wave_ms: float
    beat_hz: float
    #: 1/s: how fast a bulge grows, and how fast it swells and shrinks where it does not. One of them is naught.
    grow: float
    sway: float


def _check(flag: Flag) -> None:
    for value, (low, high), says in (
        (flag.wind_ms, WIND_MS, "the wind blows at 0 to 20 m/s"),
        (flag.length_cm, LENGTH_CM, "the flag is 10 to 40 cm long"),
        (flag.mass_g, MASS_G, "the sheet weighs 40 to 400 g per square metre"),
    ):
        if not low <= value <= high:
            raise ValueError(says)
    if flag.sheet not in SHEETS:
        raise ValueError("the flag is of paper, film, thick or cotton")


def figures(flag: Flag) -> FlagFigures:
    """The page's numbers for this flag in this wind."""
    _check(flag)
    stiff, _ = SHEETS[flag.sheet]
    mass, wind = flag.mass_g / 1000, flag.wind_ms
    k = 2 * math.pi / (flag.length_cm / 100)
    threshold = k * math.sqrt(stiff * (1 / mass + k / (2 * AIR)))
    # The air that swings with the sheet, and its share of all that swings.
    air = 2 * AIR / k
    wave = wind * air / (mass + air)
    under_root = (stiff * k**4 - mass * air / (mass + air) * (wind * k) ** 2) / (mass + air)
    return FlagFigures(
        threshold_ms=threshold,
        least=(wind / threshold) ** 2,
        wave_ms=wave,
        beat_hz=wave * k / (2 * math.pi),
        grow=math.sqrt(max(0.0, -under_root)),
        sway=math.sqrt(max(0.0, under_root)),
    )


def push(flag: Flag, share: float) -> tuple[float, float]:
    """What pushes a bulge out that runs at ``share`` of the wind's speed, for 1 of the stiffness's pull: the air, the inertia."""
    _check(flag)
    if not 0 <= share <= 1:
        raise ValueError("the bulge runs at naught to the wind's own speed")
    stiff, _ = SHEETS[flag.sheet]
    k = 2 * math.pi / (flag.length_cm / 100)
    pull = stiff * k**4
    air = 2 * AIR * k * (flag.wind_ms * (1 - share)) ** 2 / pull
    return air, flag.mass_g / 1000 * (k * flag.wind_ms * share) ** 2 / pull


def bulge(shown: FlagFigures, t_s: float) -> float:
    """The bulge's height ``t_s`` after the start, in flag lengths: it swells and shrinks, or grows until the drawing stops it."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("time is counted from the first bulge")
    if shown.grow == 0:
        return START * math.cos(shown.sway * t_s)
    # Beyond this exponent the height is far over the top, and cosh would overflow.
    return min(TOP, START * math.cosh(min(shown.grow * t_s, 20.0)))
