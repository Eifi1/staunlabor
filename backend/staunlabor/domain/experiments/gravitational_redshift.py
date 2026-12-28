"""Light that falls down a tower (the page ``fallinglight``): gamma rays from iron-57 nuclei at the top meet the same nuclei at the foot
a few parts in 10¹⁵ too blue, and an absorber that moves away at some 0.7 µm/s undoes it.

**The shift** (:func:`figures`). ``z = g·h/c²`` (Wikipedia, "Pound–Rebka experiment" and "Gravitational redshift"), blue for light that
falls, red for light that climbs. The same number says how much faster the upper of two equal clocks runs, and that is how the page tells
it: Okun, Selivanov and Telegdi (arXiv:physics/9907017) show that the light's own beat does not change on its way through a static field;
the nuclei's does with height. Uniform gravity: over the 500 m the page allows, the pull changes by less than a five-thousandth.

**The undoing.** An absorber that moves away from the source at ``v`` meets the light redder by ``v/c`` (the Doppler effect to first
order, all that counts here): ``v = g·h/c`` undoes the shift of falling light. In the experiment it was the source that moved.

**The two counters.** The absorber takes most of what fits it, a Lorentzian line of depth 0.3 and fractional width 1.13·10⁻¹² (Wikipedia,
from Pound and Rebka). Wikipedia calls that a "half-width"; the speed it gives for the steepest place, 0.10 mm/s, fits only if it is the
full width at half height (``W·c/(2√3)`` = 0.098 mm/s), so it is taken so. The source is shaken by ±0.1 mm/s, onto the line's two flanks, and the
rays that get through are counted apart, those sent while it approaches and those sent while it recedes. A shift ``δ`` makes the two
counts differ by :func:`imbalance`. Counting ``N`` rays leaves chance ``1/√N`` of that share; the page calls a difference seen from twice
that on.

**What it leaves out.** The background, the rays that nuclei sent with a recoil, the temperature (1 °C shifts the line by about as much as
the tower), the difference between source and absorber that has nothing to do with height, and the smooth swing of the shaking. So in this
model 10¹⁰ rays would do for one part in a hundred; the real experiment, with about as many, came to one in ten.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s², and the speed of light, m/s.
G0 = 9.80665
C = 299_792_458.0
#: The gamma ray of iron-57, eV.
RAY_EV = 14_412.497
#: The line: its full width at half height as a share of the ray's frequency, and the share it takes at its middle.
WIDTH = 1.13e-12
DEPTH = 0.3
#: How fast the source is shaken, m/s.
SHAKE_M_S = 1e-4
YEAR_S = 365.25 * 86400
#: Within this share of the speed that undoes the shift, the page calls it undone.
CLOSE = 0.02
#: The sliders' ends: the height, m, the absorber's speed, µm/s, and the rays counted, millions.
HEIGHT_M = (0.3, 500.0)
SPEED_UM_S = (-25.0, 25.0)
RAYS_M = (1.0, 100_000.0)
WAYS = ("falls", "climbs")


@dataclass(frozen=True)
class Setup:
    """Which way the light goes, the height between the nuclei, the absorber's speed away from the source and the rays counted, millions."""

    light: str = "falls"
    height_m: float = 22.5
    speed_um_s: float = 0.0
    rays_m: float = 100.0

    def __post_init__(self) -> None:
        if self.light not in WAYS:
            raise ValueError(f"the light falls or climbs, not {self.light}")
        if not HEIGHT_M[0] <= self.height_m <= HEIGHT_M[1]:
            raise ValueError("the height is 0.3 to 500 m")
        if not SPEED_UM_S[0] <= self.speed_um_s <= SPEED_UM_S[1]:
            raise ValueError("the absorber moves at 25 µm/s at most")
        if not RAYS_M[0] <= self.rays_m <= RAYS_M[1]:
            raise ValueError("1 million to 100 billion rays are counted")


@dataclass(frozen=True)
class Figures:
    """The page's numbers: blue and more is positive, red and less negative."""

    state: str
    shift: float
    undo_um_s: float
    net: float
    gain_ev: float
    ahead_ns_a: float
    more_ppm: float
    chance_ppm: float


def taken(offset: float) -> float:
    """The share of the rays the absorber takes, ``offset`` (a share of their frequency) beside its line: ``D/(1 + (2δ/W)²)``."""
    return DEPTH / (1 + (2 * offset / WIDTH) ** 2)


def imbalance(offset: float) -> float:
    """``(N₊ − N₋)/(N₊ + N₋)``: how many more rays get through while the source approaches than while it recedes. The difference of the
    two flanks is written out, so that the smallest shift loses no digits."""
    shake = SHAKE_M_S / C
    near, far = taken(shake - offset), taken(shake + offset)
    difference = near * far / DEPTH * (2 / WIDTH) ** 2 * 4 * shake * offset
    return difference / (2 - near - far)


def _state(s: Setup, undo: float, more: float, chance: float) -> str:
    if abs(undo - s.speed_um_s) <= CLOSE * abs(undo):
        return "matched"
    if abs(more) < chance:
        return "hidden"
    return "bluer" if more > 0 else "redder"


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    rate = G0 * s.height_m / C**2
    shift = rate if s.light == "falls" else -rate
    undo = shift * C * 1e6
    net = (undo - s.speed_um_s) / 1e6 / C
    more = 1e6 * imbalance(net)
    chance = 2e6 / math.sqrt(s.rays_m * 1e6)
    return Figures(
        state=_state(s, undo, more, chance),
        shift=shift,
        undo_um_s=undo,
        net=net,
        gain_ev=RAY_EV * shift,
        ahead_ns_a=rate * YEAR_S * 1e9,
        more_ppm=more,
        chance_ppm=chance,
    )
