"""Glasses that darken by themselves (the page ``photochrom``): ultraviolet light opens the dye's molecules, warmth closes them again.

**The two rates** (:func:`figures`). A dye molecule in the lens is closed and clear, or open and coloured. Ultraviolet light opens
the closed ones, in proportion to how much of it falls; warmth closes the open ones, a first-order reaction, at a rate that grows
with the temperature after Arrhenius. Where as many open as close, the lens stops changing; the way there is an exponential, so
there is no time loop.

**The numbers.** B.-Y. Moon, S.-Y. Kim and D.-S. Yu (*PLoS ONE* 15, e0234066, 2020) measured twelve plastic lenses from Korean
shops: the colour faded by half in 56 s on average at 21 °C and in 301 s at 6 °C (their ``t2``). A. Kumar and others (US patent
application 2004/0191520, table 7) put eleven commercial plastic lenses under simulated sunlight, 6.7 W/m² of UV-A, until they no
longer changed: their optical density rose by 0.94 on average at 10 °C and by 0.34 at 35 °C. The first pair gives the closing
rate at every temperature; with it the second gives the opening rate and how dark the lens would be if every molecule were
open. The average lens of two different collections, then, not a lens one can buy.

**What it leaves out**: that a lens takes up less ultraviolet the more of its dye is open, and that its front takes most of it; that
the light opens the dye a little slower or faster with the temperature; dyes of two kinds in one lens, whose colour changes as it
fades; slow open forms that linger for hours; the ageing of the dye; the visible violet that some newer lenses also use; how long a
lens takes to take on the air's temperature. The fading was measured at 6 and 21 °C only,
the darkness at 10 and 35 °C only: everywhere else, the darkness at 6 and the closing rate at 35 °C among it, the formulas are
carried on. The test sun is weaker than a summer noon (50,000 lux against about 100,000), and a stronger one darkens more. The older
photochromic glass with silver halides works by another reaction.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

KELVIN = 273.15
#: The time in which the colour fades by half, s, at two temperatures, °C: the mean of twelve lenses (Moon, Kim and Yu 2020, table 4).
WARM_C = 21.0
HALF_WARM_S = 56.0
COLD_C = 6.0
HALF_COLD_S = 301.0
#: The optical density gained in simulated sunlight at two temperatures, °C: the mean of eleven lenses (US 2004/0191520, table 7).
SUN_COOL_C = 10.0
DENSITY_COOL = 10.29 / 11
SUN_HOT_C = 35.0
DENSITY_HOT = 3.75 / 11
#: The share of the light a clear lens lets through: the same lenses' transmittance times ten to the density gained, the mean of 22.
CLEAR = 0.88
#: ``E_a/R`` of the closing, K: the two half-lives' ratio over the difference of the inverse temperatures.
WARMTH_K = math.log(HALF_COLD_S / HALF_WARM_S) / (1 / (COLD_C + KELVIN) - 1 / (WARM_C + KELVIN))
#: What the page compares: a quarter of the ultraviolet.
LESS_UV = 0.25
#: What the engine takes: the lens's temperature, °C; the ultraviolet as a share of the simulated sun's; the time, s.
TEMPERATURE_C = (-20.0, 50.0)
UV = (0.0, 1.0)
SECONDS = (0.0, 86_400.0)


def _closing(temperature_c: float) -> float:
    """The share of the open molecules that closes in a second."""
    kelvin = temperature_c + KELVIN
    return math.log(2) / HALF_WARM_S * math.exp(WARMTH_K * (1 / (WARM_C + KELVIN) - 1 / kelvin))


def _opening() -> float:
    """The share of the closed molecules the whole simulated sun opens in a second: where the densities at 10 and 35 °C have
    their measured ratio, ``D₃₅/D₁₀ = (k + c₁₀)/(k + c₃₅)``."""
    ratio = DENSITY_HOT / DENSITY_COOL
    return (ratio * _closing(SUN_HOT_C) - _closing(SUN_COOL_C)) / (1 - ratio)


#: The share of the closed molecules the simulated sun opens in a second.
OPENING_PER_S = _opening()
#: The density the lens would gain with every molecule open.
DENSITY_ALL = DENSITY_COOL * (1 + _closing(SUN_COOL_C) / OPENING_PER_S)


@dataclass(frozen=True)
class Lens:
    """The lens: its temperature, °C; the ultraviolet on it, as a share of the simulated sun's; how long that has lasted, s;
    and the share of its molecules that was open when it began."""

    temperature_c: float = 21.0
    uv: float = 1.0
    seconds: float = 0.0
    start: float = 0.0

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("temperature_c", TEMPERATURE_C),
            ("uv", UV),
            ("seconds", SECONDS),
            ("start", (0.0, 1.0)),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class PhotochromFigures:
    """What the page shows: the share of open molecules now and at the balance; the share of the light let through, now and
    then; how many of all molecules open and close in a second, as shares; the time to nine tenths of the way, s; the time in
    which the colour fades by half without ultraviolet, s; and the temperature, °C, at which a quarter of the ultraviolet
    makes the lens as dark."""

    open_now: float
    open_end: float
    light_now: float
    light_end: float
    opening: float
    closing: float
    most_of_the_way_s: float
    half_life_s: float
    quarter_c: float


def _light(open_share: float) -> float:
    return CLEAR * 10 ** (-DENSITY_ALL * open_share)


def figures(lens: Lens) -> PhotochromFigures:
    """The lens at its moment, in closed form."""
    opens = OPENING_PER_S * lens.uv
    closes = _closing(lens.temperature_c)
    end = opens / (opens + closes)
    now = end + (lens.start - end) * math.exp(-(opens + closes) * lens.seconds)
    kelvin = lens.temperature_c + KELVIN
    return PhotochromFigures(
        open_now=now,
        open_end=end,
        light_now=_light(now),
        light_end=_light(end),
        opening=opens * (1 - now),
        closing=closes * now,
        most_of_the_way_s=math.log(10) / (opens + closes),
        half_life_s=math.log(2) / closes,
        quarter_c=1 / (1 / kelvin - math.log(LESS_UV) / WARMTH_K) - KELVIN,
    )
