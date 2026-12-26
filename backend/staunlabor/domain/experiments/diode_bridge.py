"""From to-and-fro to forwards (the page ``rectifier``): diodes that let a current pass one way only, and the capacitor behind them.

**The valves.** A transformer gives 12 V alternating, 17 V at the crest. A diode lets the current through one way and keeps about
0.7 V for itself (Wikipedia, "Rectifier"). One diode passes every other half wave; four of them in a bridge turn the other half
wave round as well, at the price of two diodes' voltage, for two always stand in the current's way.

**The store.** A capacitor behind the bridge is filled near each crest and feeds the load until the next one is higher than what is
left: the voltage follows the source while the diodes conduct, then falls exponentially with the time constant ``R·C``. The moment
the source lets go has a closed form; the moment it takes over again is halved in on. The usual rule for the ripple, ``I/(2fC)``
(Wikipedia, "Ripple (electrical)"), is that fall taken as straight and all the way from crest to crest.

**The switching supply's trick.** Only the product of frequency, resistance and capacitance counts: two thousand times the
frequency needs a two-thousandth of the capacitor. A charger of today rectifies the mains first, chops it tens to hundreds of
thousand times a second, sends it through a small transformer and rectifies it once more.

**What it leaves out.** The source and the wires have no resistance here: a real transformer's flattens the crests and widens the
short pulses in which the capacitor is filled. A diode's voltage is taken as fixed, though it grows a little with the current; its
switching over takes no time. Transformer, chopper and regulator are told, not reckoned.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The source's voltage as a meter shows it (rms) and at its crest, V.
SOURCE_V = 12.0
CREST_V = SOURCE_V * math.sqrt(2)
#: Below this ripple, V, the page calls the voltage steady.
STEADY_V = 0.1
#: How many diodes stand one after the other in the current's way, by how many there are.
IN_THE_WAY = {0: 0, 1: 1, 4: 2}

#: The sliders' ends.
CAPACITOR_UF = (0.1, 10_000.0)
LOAD_OHM = (5.0, 500.0)
HERTZ = (50.0, 100_000.0)
DROP_V = (0.0, 1.0)


@dataclass(frozen=True)
class Supply:
    """How many diodes (0, 1 or 4), whether the capacitor is in, its capacitance, µF, the load, ohm, the source's frequency, Hz, and
    the voltage one diode keeps, V."""

    diodes: int = 4
    smoothed: bool = True
    capacitor_uf: float = 2200.0
    load_ohm: float = 20.0
    hertz: float = 50.0
    drop_v: float = 0.7

    def __post_init__(self) -> None:
        if self.diodes not in IN_THE_WAY:
            raise ValueError("there are no, one or four diodes")
        for value, (low, high), message in (
            (self.capacitor_uf, CAPACITOR_UF, "the capacitor has 0.1 to 10000 µF"),
            (self.load_ohm, LOAD_OHM, "the load has 5 to 500 ohm"),
            (self.hertz, HERTZ, "the frequency is 50 to 100000 Hz"),
            (self.drop_v, DROP_V, "a diode keeps 0 to 1 V"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


#: The page's two circuits: at the mains' pace, as adapters used to be, and two thousand times as fast, as today's are.
CIRCUITS: dict[str, Supply] = {
    "old": Supply(),
    "new": Supply(capacitor_uf=1.1, hertz=100_000.0),
}


@dataclass(frozen=True)
class _Cycle:
    """One charging after the other, in the source's phase, radians: how far apart they are, from when to when the diodes conduct;
    the diodes' share of the crest, and the fall per radian after it (0 without a capacitor)."""

    period: float
    on: float
    off: float
    lost: float
    decay: float


def _cycle(supply: Supply) -> _Cycle:
    period = math.pi if supply.diodes == 4 else 2 * math.pi
    lost = IN_THE_WAY[supply.diodes] * supply.drop_v / CREST_V
    opens = math.asin(lost)
    if not supply.smoothed:
        return _Cycle(period, opens, math.pi - opens, lost, 0.0)
    decay = 1e6 / (2 * math.pi * supply.hertz * supply.load_ohm * supply.capacitor_uf)
    # The source lets go when the capacitor alone gives the load its current: cos(x) + decay·(sin(x) - lost) = 0.
    off = math.atan(decay) + math.acos(decay * lost / math.hypot(1.0, decay))
    left = math.sin(off) - lost
    low, high = opens, math.pi / 2
    for _ in range(60):
        middle = (low + high) / 2
        if left * math.exp(-decay * (period + middle - off)) > math.sin(middle) - lost:
            low = middle
        else:
            high = middle
    return _Cycle(period, high, off, lost, decay)


@dataclass(frozen=True)
class Moment:
    #: The source's and the load's voltage, V; the way the current takes from the source: 1, -1 or, with the valves shut, 0.
    source_v: float
    load_v: float
    way: int


def moment(supply: Supply, cycles: float) -> Moment:
    """The circuit so many of the source's swings after it rose through naught, long after it was switched on."""
    if not (math.isfinite(cycles) and cycles >= 0):
        raise ValueError("the time is naught or more")
    angle = 2 * math.pi * (cycles - math.floor(cycles))
    source = CREST_V * math.sin(angle)
    forth = 1 if angle < math.pi else -1
    if supply.diodes == 0:
        return Moment(source, source, forth)
    c = _cycle(supply)
    since = angle - c.period if angle >= c.period else angle
    if c.on <= since <= c.off:
        return Moment(source, CREST_V * (math.sin(since) - c.lost), forth)
    if not supply.smoothed:
        return Moment(source, 0.0, 0)
    waited = since - c.off if since > c.off else since + c.period - c.off
    return Moment(source, CREST_V * (math.sin(c.off) - c.lost) * math.exp(-c.decay * waited), 0)


@dataclass(frozen=True)
class SupplyFigures:
    #: The load's voltage at its highest and lowest, the difference, and its mean, V; the mean current, A.
    highest_v: float
    lowest_v: float
    ripple_v: float
    mean_v: float
    mean_a: float
    #: The rule's ripple, V, where there is a capacitor behind diodes and the rule gives less than the whole voltage.
    rule_v: float | None
    #: The share of the time in which the source feeds, and how often a second.
    feeding: float
    pulses_hz: float
    #: ``alternating``, ``pulsing``, ``rippled`` or ``steady``.
    verdict: str


def figures(supply: Supply) -> SupplyFigures:
    """The page's numbers for one circuit."""
    if supply.diodes == 0:
        return SupplyFigures(CREST_V, -CREST_V, 2 * CREST_V, 0.0, 0.0, None, 1.0, supply.hertz, "alternating")
    c = _cycle(supply)
    highest = CREST_V * (1 - c.lost)
    pulses = supply.hertz * (2 if supply.diodes == 4 else 1)
    if not supply.smoothed:
        area = 2 * math.cos(c.on) - c.lost * (c.off - c.on)
        mean = CREST_V * area / c.period
        share = (c.off - c.on) / c.period
        return SupplyFigures(highest, 0.0, highest, mean, mean / supply.load_ohm, None, share, pulses, "pulsing")
    fed = math.cos(c.on) - math.cos(c.off) - c.lost * (c.off - c.on)
    waiting = c.period + c.on - c.off
    stored = (math.sin(c.off) - c.lost) * -math.expm1(-c.decay * waiting) / c.decay
    mean = CREST_V * (fed + stored) / c.period
    # From the crest down to where the source takes over again: 1 - sin, without the loss of digits.
    ripple = CREST_V * 2 * math.sin((math.pi / 2 - c.on) / 2) ** 2
    rule = 1e6 * mean / (supply.load_ohm * pulses * supply.capacitor_uf)
    return SupplyFigures(
        highest_v=highest,
        lowest_v=highest - ripple,
        ripple_v=ripple,
        mean_v=mean,
        mean_a=mean / supply.load_ohm,
        rule_v=rule if rule < highest else None,
        feeding=(c.off - c.on) / c.period,
        pulses_hz=pulses,
        verdict="steady" if ripple < STEADY_V else "rippled",
    )
