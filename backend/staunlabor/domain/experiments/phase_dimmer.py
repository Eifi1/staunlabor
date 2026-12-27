"""Light in slices: what a dimmer lets through of the mains, and what the lamp makes of it (the page ``dimmer``).

A dimmer in the wall does not hold the voltage down. It is a switch that opens and closes with the mains: in every half
of the wave, a hundred times a second at 50 Hz, it blocks for a while and then lets the rest through as it is ("leading
edge"), or the other way round ("trailing edge").

**What gets through** (:func:`figures`). The power in a resistance goes with the square of the voltage, so what is left
of it with ``α`` blocked is ``s = 1 − α/π + sin 2α/(2π)``: the integral of ``sin²`` over the part let through, as the
effective value is defined ("E26 Effektivwerte, Thyristor und Triac", laboratory notes of the BTU Cottbus-Senftenberg).
Blocked at the end instead of the beginning it is the same.

**The light.** For a filament lamp the rule of thumb of Wikipedia's "Lamp rerating": light as the voltage to the power
3.4. **The ripple** (:func:`light_at`): the light follows the heat put in with a lag, ``τ·L′ = p − L``, solved in closed
form for the state that repeats every half wave. ``τ`` = 10.5 ms is chosen so that the uncut wave gives the 15 % by
which a filament lamp's light swings at 50 Hz (Miller and others, Lighting Research & Technology 2022).

**The resistor of old**: a resistance in series that brings the lamp to the same power, and what it burns itself.

Left out: that a filament's resistance falls as it cools, so that a dimmed lamp draws more than here; that its lag
changes with its temperature and its light grows faster than its heat; the dimmer's own small losses and its choke; the
electronics in lamps with light-emitting diodes. The jump of the voltage is the ideal switch's, instantaneous.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The mains of Europe, effective value and frequency, and the lamp's power without the dimmer.
MAINS_V = 230.0
MAINS_HZ = 50.0
LAMP_W = 60.0
#: A filament's lag, fitted to the ripple of its light; the power of the voltage its light goes with.
FILAMENT_MS = 10.5
LIGHT_POWER = 3.4

EDGES = ("leading", "trailing")
#: What the page's sliders span.
ANGLES_DEG = (0.0, 180.0)
LAGS_MS = (0.0, 50.0)

#: How finely the half wave is searched for the light's highest and lowest moment, and how often a find is narrowed.
SEARCH = 180
NARROW = 60


@dataclass(frozen=True)
class Dimmer:
    #: How much of each half wave is blocked, 180° being all of it.
    blocked_deg: float = 90.0
    #: ``leading``: the beginning is blocked; ``trailing``: the end.
    edge: str = "leading"
    #: How slowly the light follows the power.
    lag_ms: float = FILAMENT_MS

    def __post_init__(self) -> None:
        if self.edge not in EDGES:
            raise ValueError(f"the edge is one of {', '.join(EDGES)}")
        for name, value, (low, high) in (
            ("the blocked part, degrees,", self.blocked_deg, ANGLES_DEG),
            ("the light's lag, ms,", self.lag_ms, LAGS_MS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class DimmerFigures:
    #: Where in the half wave the switch closes and opens again.
    on_deg: float
    off_deg: float
    #: How long it blocks in each half wave.
    dark_ms: float
    #: The part of the full power that gets through, and that power.
    share: float
    lamp_w: float
    #: The effective voltage at the lamp; the voltage switched on or off at one blow.
    rms_v: float
    jump_v: float
    #: A filament's light as a part of its full light.
    light: float
    #: What a resistor in series would burn to dim the lamp as far.
    resistor_w: float
    #: By how much the light swings about its middle, (max − min)/(max + min); none without light.
    ripple: float | None


def _window(dimmer: Dimmer) -> tuple[float, float]:
    """Where the switch closes and opens, radians of the half wave."""
    blocked = math.radians(dimmer.blocked_deg)
    return (blocked, math.pi) if dimmer.edge == "leading" else (0.0, math.pi - blocked)


def light_at(dimmer: Dimmer, phase_deg: float) -> float:
    """The light at a phase of the wave, the mean of the uncut wave being 1, once the lamp has warmed up."""
    on, off = _window(dimmer)
    phase = math.radians(phase_deg % 180.0)
    if off <= on:
        return 0.0
    # How far the lag stretches over the wave: tau in radians.
    lag = 2 * math.pi * MAINS_HZ * dimmer.lag_ms / 1000
    if lag == 0:
        return 1 - math.cos(2 * phase) if on <= phase <= off else 0.0

    def driven(x: float) -> float:
        """The light that would follow the power for good, were the switch never opened."""
        return 1 - (math.cos(2 * x) + 2 * lag * math.sin(2 * x)) / (1 + 4 * lag * lag)

    def fades(x: float) -> float:
        return math.exp(-x / lag)

    # The light at the moment the switch closes, which must come back half a wave later.
    start = fades(math.pi - off + on) * (driven(off) - driven(on) * fades(off - on)) / (1 - fades(math.pi))
    # Counted from that moment on.
    since = (phase - on) % math.pi
    if since <= off - on:
        return driven(on + since) + (start - driven(on)) * fades(since)
    at_opening = driven(off) + (start - driven(on)) * fades(off - on)
    return at_opening * fades(since - (off - on))


def _highest(f: Callable[[float], float]) -> float:
    """The highest value of a function that repeats every 180°: the best of a grid, narrowed between its neighbours."""
    step = 180.0 / SEARCH
    best = max(range(SEARCH), key=lambda i: f(i * step)) * step
    low, high = best - step, best + step
    for _ in range(NARROW):
        third = (high - low) / 3
        if f(low + third) < f(high - third):
            low += third
        else:
            high -= third
    return f((low + high) / 2)


def _ripple(dimmer: Dimmer) -> float | None:
    if dimmer.blocked_deg == ANGLES_DEG[1]:
        return None
    if dimmer.lag_ms == 0:
        # It goes out at every zero of the voltage.
        return 1.0
    top = _highest(lambda x: light_at(dimmer, x))
    bottom = -_highest(lambda x: -light_at(dimmer, x))
    return (top - bottom) / (top + bottom)


def figures(dimmer: Dimmer) -> DimmerFigures:
    """Everything the page shows of one setting."""
    blocked = math.radians(dimmer.blocked_deg)
    on, off = _window(dimmer)
    # Rounding may leave a hair below naught where all is blocked.
    share = max(0.0, 1 - blocked / math.pi + math.sin(2 * blocked) / (2 * math.pi))
    volts = math.sqrt(share)
    return DimmerFigures(
        on_deg=math.degrees(on),
        off_deg=math.degrees(off),
        dark_ms=1000 / (2 * MAINS_HZ) * dimmer.blocked_deg / 180,
        share=share,
        lamp_w=LAMP_W * share,
        rms_v=MAINS_V * volts,
        jump_v=MAINS_V * math.sqrt(2) * math.sin(blocked),
        light=volts**LIGHT_POWER,
        resistor_w=LAMP_W * volts * (1 - volts),
        ripple=_ripple(dimmer),
    )
