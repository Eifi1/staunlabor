"""Why the bottle fizzes (the page ``soda``): the carbon dioxide dissolved in a drink,
what holds it there, and what it needs to get out.

**The balance** (:func:`henry`, :func:`sealed_bar`). Henry's law: water holds ``c = M·k·p``
grams in a litre under the pressure ``p`` of carbon dioxide. ``k`` falls with the
temperature as Kuntzleman and Kuntzleman write it (Molecules 26, 2021, 1691, equation 3):
0.0336 mol/(kg·bar) at 25 °C, twice that at 0 °C; a litre of drink is taken for a kilogram.
Shut, the gas of the bottle spreads over the drink and the neck until ``p`` and ``c``
belong together; the new bottle's neck holds only carbon dioxide, that of a bottle shut
again an atmosphere of air as well.

**The germ** (:func:`critical_um`, :func:`stops_g_l`). A bubble of the radius ``r`` is
pressed by its own skin with ``2γ/r`` on top of the air: it grows only where the drink
would need more pressure than that, ``c/(M·k) > p₀ + 2γ/r`` (the same paper's equations 5
to 7; Liger-Belair and Cilindre, ACS Omega 6, 2021, 9672). So bubbles come out of gas
already caught in scratches, fibres or a candy's pits of some micrometres, and stop while
the drink still holds ``c*`` grams.

**The way out** (:func:`dissolved_g_l`): ``dc/dt = −k_b·(c − c*) − k_s·(c − c_a)``, the
first term only above ``c*``, ``c_a`` in balance with the air's 0.0004 bar; solved in
closed form, in two pieces. Three bottles (:data:`GERMS`):

* ``scratch``: germs of 5 µm (assumed; the papers give 1 to 10), the pace fitted to one
  measurement, champagne in a flute, "from 7.4 g L⁻¹ after pouring to about 3 g L⁻¹ 15
  minutes later" (Liger-Belair et al., PLoS ONE 7, 2012, e30628). So that checks nothing.
* ``mint``: 1.8 µm and the pace ``k_cat·K`` = 0.087·0.32 a second, both measured for one
  candy in half a litre (Kuntzleman and Kuntzleman). It is their rate close to ``c*``;
  a strong drink goes faster.
* ``still``: no germ at all; only the surface lets gas out, half of it in four hours. That
  is assumed: no measurement of a quiet bottle was found.

**What it leaves out.** Sugar, acid and alcohol, which all shift ``k``; that the balance of
a shut bottle takes its time unless one shakes it; the foam, the bubbles' growth on their
way up and their number; how temperature changes the pace; the plastic, which lets gas
through in months; the carbonic acid a little of the gas becomes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The gas constant, L·bar/(mol·K), 0 °C, the atmosphere, bar, and the air's carbon dioxide, bar.
R_BAR = 0.0831446261815324
ZERO_C = 273.15
AIR_BAR = 1.01325
AIR_CO2_BAR = 0.0004
#: Grams a mole of carbon dioxide.
MOLAR_G = 44.01
#: Kuntzleman and Kuntzleman 2021, equation 3: ``1/k = exp(a₁ + a₂·T + a₃/T + a₄/T²)``.
HENRY = (14.0, -0.013341, -558.98, -422577.0)
#: Water's surface tension, N/m, as they take it.
SKIN_N_M = 0.072
#: Below so many grams in a litre no prickle is tasted: 1.2 in wine (ACS Omega 2021).
TASTE_G_L = 1.2

#: The bottle: a litre of drink when new, and all it holds.
FULL_L = 1.0
BOTTLE_L = 1.04

#: The flute: grams in a litre at the start and after so many seconds, at 20 °C.
FLUTE_G_L = (7.4, 3.0)
FLUTE_S = 900.0
FLUTE_C = 20.0
#: The candy: the most it gives, g/(L·s), and how readily gas goes to it, L/g.
MINT_MOST = 0.087
MINT_READY = 0.32
#: The quiet surface: half the gas in so many seconds (assumed).
SURFACE_HALF_S = 14400.0
SURFACE_PACE = math.log(2) / SURFACE_HALF_S

#: The bounds: °C, grams in a litre, litres, seconds.
CELSIUS = (0.0, 45.0)
GRAMS_L = (0.0, 9.0)
LITRES = (0.1, FULL_L)
TIME_S = (0.0, 43200.0)
CAPS = ("new", "open", "again")


def _kelvin(celsius: float) -> float:
    return ZERO_C + celsius


def henry(celsius: float) -> float:
    """Moles of carbon dioxide a litre of water holds under one bar of it."""
    a1, a2, a3, a4 = HENRY
    t = _kelvin(celsius)
    return math.exp(-(a1 + a2 * t + a3 / t + a4 / (t * t)))


def holds_g_l(celsius: float, bar: float) -> float:
    """Henry's law in grams: ``c = M·k·p``."""
    return MOLAR_G * henry(celsius) * bar


def stops_g_l(celsius: float, germ_um: float) -> float:
    """The grams in a litre at which germs of this size give no more bubbles."""
    return holds_g_l(celsius, AIR_BAR + 2 * SKIN_N_M / (germ_um * 1e-6) / 1e5)


def critical_um(celsius: float, grams_l: float) -> float | None:
    """The radius above which a bubble grows in an open drink; ``None``: none does."""
    push = grams_l / holds_g_l(celsius, 1.0) - AIR_BAR
    return 2 * SKIN_N_M / (push * 1e5) * 1e6 if push > 0 else None


@dataclass(frozen=True)
class Germ:
    """What bubbles grow from: the size of its hollows, µm (none: there are none), how fast
    they empty the drink, 1/s, and how long a run of it lasts, s."""

    size_um: float | None
    pace: float
    span_s: float


def _flute_pace() -> float:
    start, end = FLUTE_G_L
    stop = stops_g_l(FLUTE_C, 5.0)
    return math.log((start - stop) / (end - stop)) / FLUTE_S - SURFACE_PACE


GERMS: dict[str, Germ] = {
    "scratch": Germ(5.0, _flute_pace(), 3600.0),
    "mint": Germ(1.8, MINT_MOST * MINT_READY, 300.0),
    "still": Germ(None, 0.0, 43200.0),
}


@dataclass(frozen=True)
class Bottle:
    """A bottle: how warm, the carbon dioxide for each litre of drink at the last turn of
    the cap, the drink in it, what bubbles can grow from, the cap (new, open, or shut
    again), and the seconds since."""

    celsius: float = 20.0
    grams_l: float = 7.0
    litres: float = FULL_L
    germs: str = "scratch"
    cap: str = "new"
    time_s: float = 0.0

    def __post_init__(self) -> None:
        if self.germs not in GERMS:
            raise ValueError(f"the germs are one of {', '.join(GERMS)}")
        if self.cap not in CAPS:
            raise ValueError(f"the cap is one of {', '.join(CAPS)}")
        for value, (low, high), what in (
            (self.celsius, CELSIUS, "°C"),
            (self.grams_l, GRAMS_L, "grams in a litre"),
            (self.litres, LITRES, "litres"),
            (self.time_s, TIME_S, "seconds"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the bottle takes {low:g} to {high:g} {what}")
        if self.cap == "new" and self.litres != FULL_L:
            raise ValueError("a new bottle is full")


@dataclass(frozen=True)
class SodaFigures:
    """What the page shows: the pressure on the gauge, bar; the grams in a litre dissolved
    now, those water holds under an atmosphere of carbon dioxide and those at which the
    bubbles stop (none: no germs); the pressure that would hold what is dissolved; the
    share of the gas that sits in a shut bottle's neck; the smallest hollow a bubble grows
    from now, µm (none: none does); the gas of the bottle, litres at an atmosphere; when
    the bubbles stop, s; and what goes on."""

    gauge_bar: float
    dissolved_g_l: float
    holds_g_l: float
    stops_g_l: float | None
    needs_bar: float
    neck_share: float
    critical_um: float | None
    gas_l: float
    stops_s: float | None
    outcome: str


def sealed_bar(bottle: Bottle) -> float:
    """The carbon dioxide's pressure in the shut bottle: its gas spread over drink and neck."""
    neck = (BOTTLE_L - bottle.litres) / (bottle.litres * R_BAR * _kelvin(bottle.celsius))
    return bottle.grams_l / MOLAR_G / (henry(bottle.celsius) + neck)


def stops_after_s(bottle: Bottle) -> float | None:
    """How long an opened bottle bubbles: from the opening until ``c*``; ``None``: not at all."""
    germ = GERMS[bottle.germs]
    if germ.size_um is None:
        return None
    stop = stops_g_l(bottle.celsius, germ.size_um)
    if bottle.grams_l <= stop:
        return None
    pace = germ.pace + SURFACE_PACE
    rest = (germ.pace * stop + SURFACE_PACE * holds_g_l(bottle.celsius, AIR_CO2_BAR)) / pace
    return math.log((bottle.grams_l - rest) / (stop - rest)) / pace


def dissolved_g_l(bottle: Bottle) -> float:
    """Grams in a litre of drink now: in balance under the cap, on their way out without it."""
    if bottle.cap != "open":
        return holds_g_l(bottle.celsius, sealed_bar(bottle))
    air = holds_g_l(bottle.celsius, AIR_CO2_BAR)
    end = stops_after_s(bottle)
    start, since = bottle.grams_l, bottle.time_s
    if end is not None:
        germ = GERMS[bottle.germs]
        stop = stops_g_l(bottle.celsius, germ.size_um or 1.0)
        pace = germ.pace + SURFACE_PACE
        rest = (germ.pace * stop + SURFACE_PACE * air) / pace
        if bottle.time_s < end:
            return rest + (start - rest) * math.exp(-pace * bottle.time_s)
        start, since = stop, bottle.time_s - end
    return air + (start - air) * math.exp(-SURFACE_PACE * since)


def turned(bottle: Bottle) -> Bottle:
    """One turn of the cap: open if it was shut, shut again if it was open, from what the
    drink holds now."""
    cap = "again" if bottle.cap == "open" else "open"
    return replace(bottle, cap=cap, grams_l=dissolved_g_l(bottle), time_s=0.0)


def _outcome(bottle: Bottle, dissolved: float, stop: float | None) -> str:
    if bottle.cap != "open":
        return "shut" if bottle.cap == "new" else "again"
    if dissolved < TASTE_G_L:
        return "flat"
    if stop is None:
        return "still"
    return "bubbles" if dissolved > stop else "silent"


def figures(bottle: Bottle) -> SodaFigures:
    """The page's figures for a bottle and a moment."""
    size = GERMS[bottle.germs].size_um
    stop = None if size is None else stops_g_l(bottle.celsius, size)
    now = dissolved_g_l(bottle)
    shut = bottle.cap != "open"
    inside = sealed_bar(bottle) if shut else 0.0
    grams = bottle.litres * (bottle.grams_l if shut else now)
    return SodaFigures(
        gauge_bar=inside if bottle.cap == "new" else inside + AIR_BAR,
        dissolved_g_l=now,
        holds_g_l=holds_g_l(bottle.celsius, AIR_BAR),
        stops_g_l=stop,
        needs_bar=now / holds_g_l(bottle.celsius, 1.0),
        neck_share=1 - now / bottle.grams_l if shut and bottle.grams_l > 0 else 0.0,
        critical_um=None if shut else critical_um(bottle.celsius, now),
        gas_l=grams / MOLAR_G * R_BAR * _kelvin(bottle.celsius) / AIR_BAR,
        stops_s=None if shut else stops_after_s(bottle),
        outcome=_outcome(bottle, now, stop),
    )
