"""Drinking water from the sea (the page ``seawater``): how hard one must push for fresh water, and what a cubic metre costs.

**The push** (:func:`counter_bar`). A membrane lets water through and holds the salt back. Left alone, fresh water moves towards the
salty side; the osmotic pressure is the push that just stops it, by van 't Hoff ``π = i·c·R·T``, the salt counted as table salt
with ``i = 1.9`` (S.-C. Tsai et al., Membranes 12 (2022) 432, eq. 4). Sea water of 35 g/L pushes back with 28 bar (measured: about 27).

**What comes through** (:func:`figures`). The salt stays, so what remains gets saltier and pushes back harder, ``π₀/(1 − Y)`` once
the share ``Y`` is through. A pressure ``P`` is spent when that has risen to ``P``: ``Y = 1 − π₀/P``. The brine's salt is then set
by the pressure alone.

**The price.** The least work, pushing at every moment only as hard as needed, is the area under that curve,
``π₀/Y·ln(1/(1 − Y))`` for each volume of fresh water (derived; it agrees with the thermodynamic minimum of the US Department of
Energy's 2017 bandwidth study). One pressure from first to last costs ``P``. A plant's pumps waste a part, and its brine leaves
under pressure: ``P·(1 − η_x·(1 − Y))/(η_p·Y)`` (the same paper's eq. 5, and eq. 3 without an exchanger, ``η_x = 0``).

**The course** (:func:`stroke`). A litre under a piston: water passes the membrane as fast as the push exceeds the counter-push,
``dY/dt = (P − π₀/(1 − Y))/PACE``; solved in closed form for the time and turned round by halving. **Assumed**: the pace.

**Left out**: the salt that slips through, the salt that crowds at the membrane, friction along it, the extra push a plant gives
so that the water flows quickly, drawing in and cleaning the sea water, building the plant; and that thick brine pushes back
somewhat differently than van 't Hoff's law says. Fresh water flowing back is left out too: there is none at the start.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOL_K = 8.314462618
#: The water's temperature, K: 25 °C, as in the sources.
KELVIN = 298.15
#: Table salt's grams a mole, and into how many particles one of it counts.
SALT_G_MOL = 58.44
PARTICLES = 1.9
#: What the high-pressure pump makes of its power, and what the pressure exchanger hands on from the brine.
PUMP = 0.8
EXCHANGER = 0.95
#: 1 kWh pushes a cubic metre with 36 bar.
BAR_A_KWH = 36.0
#: What the page lets the reader set: the salt, g/L, and the pressure, bar.
SALT_G_L = (5.0, 45.0)
PRESSURE_BAR = (10.0, 80.0)
#: The piston's pace, bar·s: 300 bar for a second would push the whole litre through if nothing pushed back.
PACE_BAR_S = 300.0
#: The course counts as done, and stands at its end, when this part of what can come through has.
DONE = 0.998


@dataclass(frozen=True)
class Push:
    """What the page sets: the water's salt, g/L, the pressure, bar, and whether the brine's pressure is used again."""

    salt_g_l: float = 35.0
    pressure_bar: float = 60.0
    exchanger: bool = True

    def __post_init__(self) -> None:
        if not (math.isfinite(self.salt_g_l) and SALT_G_L[0] <= self.salt_g_l <= SALT_G_L[1]):
            raise ValueError("the water has 5 to 45 grams of salt a litre")
        if not (math.isfinite(self.pressure_bar) and PRESSURE_BAR[0] <= self.pressure_bar <= PRESSURE_BAR[1]):
            raise ValueError("the pressure is 10 to 80 bar")


def counter_bar(salt_g_l: float, won: float) -> float:
    """``π₀/(1 − Y)``, bar: the osmotic pressure of what remains once the share ``won`` of the water is through."""
    first = PARTICLES * salt_g_l / SALT_G_MOL * GAS_J_MOL_K * KELVIN / 100
    return first / (1 - won)


@dataclass(frozen=True)
class PushFigures:
    #: The osmotic pressure of the water as it comes, bar.
    osmotic_bar: float
    #: The share of the water that comes through in the end; naught if the push is too weak.
    won: float
    #: The salt in what remains, g/L.
    brine_g_l: float
    #: The energy for a cubic metre of fresh water, kWh: the least, one pressure throughout, the plant. ``None``: no fresh water.
    least_kwh: float | None
    single_kwh: float | None
    plant_kwh: float | None
    #: When the piston stops, s; naught if nothing comes through.
    done_s: float


def _seconds(push: Push, part: float) -> float:
    """``t = PACE/P·(w + p·ln(Y/(Y − w)))``, ``p = π₀/P``: when ``part`` of what can come through, ``w = part·Y``, has."""
    ratio = counter_bar(push.salt_g_l, 0.0) / push.pressure_bar
    return PACE_BAR_S / push.pressure_bar * (part * (1 - ratio) - ratio * math.log1p(-part))


def figures(push: Push) -> PushFigures:
    """The page's numbers."""
    osmotic = counter_bar(push.salt_g_l, 0.0)
    if push.pressure_bar <= osmotic:
        return PushFigures(osmotic, 0.0, push.salt_g_l, None, None, None, 0.0)
    won = 1 - osmotic / push.pressure_bar
    handed_on = EXCHANGER if push.exchanger else 0.0
    return PushFigures(
        osmotic_bar=osmotic,
        won=won,
        brine_g_l=push.salt_g_l / (1 - won),
        least_kwh=-osmotic * math.log1p(-won) / won / BAR_A_KWH,
        single_kwh=push.pressure_bar / BAR_A_KWH,
        plant_kwh=push.pressure_bar * (1 - handed_on * (1 - won)) / (PUMP * won) / BAR_A_KWH,
        done_s=_seconds(push, DONE),
    )


@dataclass(frozen=True)
class Stroke:
    """The litre under the piston: the share that is through, the salt in the rest, g/L, and how hard it pushes back, bar."""

    won: float
    salt_g_l: float
    counter_bar: float


def stroke(push: Push, seconds: float) -> Stroke:
    """The piston ``seconds`` after it began to push; from ``done_s`` on at its end."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time is naught or more")
    end = figures(push)
    if seconds >= end.done_s:
        return Stroke(end.won, end.brine_g_l, counter_bar(push.salt_g_l, end.won))
    low, high = 0.0, DONE
    # The time grows with the part: halving finds the part to the last digit.
    for _ in range(60):
        middle = (low + high) / 2
        if _seconds(push, middle) < seconds:
            low = middle
        else:
            high = middle
    won = low * end.won
    return Stroke(won, push.salt_g_l / (1 - won), counter_bar(push.salt_g_l, won))
