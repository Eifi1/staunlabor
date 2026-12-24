"""A lake for a battery: a town's day of electricity, pumped up a mountain and let down again.

The exhibit (the page ``reservoir``) is a pumped-storage plant between two lakes: one pipe,
one machine that pumps or turbines, and a town whose use of electricity never matches what
is generated just then. Too much, and water goes up; too little, and it comes down again.

**What a lake holds** (:func:`kwh_per_m3`, :func:`lake_gwh`). Water falling through a head
``H`` gives ``P = η·ρ·g·Q·H`` (English Wikipedia, "Hydropower"), so a volume ``V`` gives
``E = η·ρ·g·V·H``. Nant de Drance in the Valais, 25 million m³ (the operator) at a mean
gross head of 323 m (the Swiss Federal Office of Energy's list of plants), comes to 19.8 GWh
with ``η`` = 0.9; the operator says 20 million kWh.

**The machine** loses a tenth each way (:data:`MACHINE`): chosen so that the cycle gives
back 0.9² = 81 %, near what Nant de Drance reports for 2024, 81.6 %.

**The pipe** (:func:`pipe_k`). Darcy–Weisbach: ``h = f·L/D·v²/2g = k·Q²``, with the friction
factor of a rough wall, the Colebrook–White equation at a Reynolds number without bound,
``1/√f = −2·log₁₀(ε/3.7D)``. Pumping, the machine has to lift through ``H + h``; turbining,
only ``H − h`` is left. So ``P(Q) = η·ρ·g·Q·(H − k·Q²)`` has a peak, where a third of the head
is lost: no machine gets more out of a pipe (:func:`most_flow`; derived).

**The day** (:func:`day`) is an account in steps of five minutes. The town's use is an
assumed curve, two cosines, least at night and most in the evening, its size the
households' (4500 kWh a year, the ElCom's typical household H4). What is generated is
either steady, a plant that runs round the clock, or the sun: flat panels on the day of the
equinox without air or clouds, a sine from six to eighteen o'clock. The lake takes the
difference as long as there is room, water and pipe.

**What it leaves out.** Rain, rivers and evaporation; the head's change as the lakes fill
and empty; machines smaller than the town asks for, their part-load and changeover;
bends, valves and the pressure surges; the transformer and the lines; trade with
others, which is what a real plant lives on. The pipe is assumed three times as long as the
head, its wall rough by half a millimetre, and the pumps push no more through it than
the turbine can use at best.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Standard gravity, m/s², and the density of water, kg/m³.
G0 = 9.80665
RHO = 1000.0
#: What the machine passes on, pumping and turbining each (assumed: 0.9² = 0.81).
MACHINE = 0.9
#: The wall's roughness, m, and the pipe's length in heads (both assumed).
ROUGH_M = 0.0005
LENGTHS = 3.0
#: A typical Swiss household's electricity a year, kWh (ElCom, H4).
HOUSEHOLD_KWH = 4500.0
#: An electric car's battery, kWh, as Nant de Drance's operator counts it: 20 million kWh in 400 000 of them.
CAR_KWH = 50.0
#: The day's steps, five minutes each.
STEPS = 288
#: The town's use over the day (assumed): two cosines about the mean, their share and the hour they peak.
SLOW, SLOW_H = 0.25, 16.0
FAST, FAST_H = 0.15, 7.5
#: The sun's hours on the day of the equinox.
RISE_H, SET_H = 6.0, 18.0
SOURCES = ("sun", "steady")
#: How often an interval is halved.
HALVINGS = 60


def _within(x: float, least: float, most: float) -> bool:
    return math.isfinite(x) and least <= x <= most


@dataclass(frozen=True)
class Works:
    #: The town.
    homes: float = 100_000.0
    #: What is generated in a day over what the town uses, and by what.
    supply: float = 1.15
    source: str = "sun"
    #: The upper lake, millions of m³, the head and the pipe's width, m.
    volume_mm3: float = 1.0
    head_m: float = 400.0
    pipe_m: float = 3.0
    #: How full the lake is at midnight.
    fill: float = 0.5

    def __post_init__(self) -> None:
        if not _within(self.homes, 1_000, 10_000_000):
            raise ValueError("a town has a thousand to ten million households")
        if not _within(self.supply, 0, 3):
            raise ValueError("naught to three times the use is generated")
        if self.source not in SOURCES:
            raise ValueError(f"the source is one of {', '.join(SOURCES)}")
        if not _within(self.volume_mm3, 0.01, 1000):
            raise ValueError("the lake holds 0.01 to 1000 million cubic metres")
        if not _within(self.head_m, 10, 2000):
            raise ValueError("the head is 10 to 2000 m")
        if not _within(self.pipe_m, 0.5, 20):
            raise ValueError("the pipe is 0.5 to 20 m wide")
        if not _within(self.fill, 0, 1):
            raise ValueError("the lake is empty to full")


# ── the lake and the pipe ────────────────────────────────────────────────────


def kwh_per_m3(head_m: float) -> float:
    """What a cubic metre gives back from ``head_m`` up, the pipe's friction aside."""
    return MACHINE * RHO * G0 * head_m / 3.6e6


def lake_gwh(volume_mm3: float, head_m: float) -> float:
    """What a full lake gives back, the pipe's friction aside."""
    return volume_mm3 * kwh_per_m3(head_m)


def friction_factor(pipe_m: float) -> float:
    """Darcy's ``f`` for a rough wall at a Reynolds number without bound (Colebrook–White)."""
    return (-2 * math.log10(ROUGH_M / (3.7 * pipe_m))) ** -2


def pipe_k(pipe_m: float, length_m: float) -> float:
    """``k`` in ``h = k·Q²``, s²/m⁵: Darcy–Weisbach with ``v = Q/(π·D²/4)``."""
    area = math.pi * pipe_m**2 / 4
    return friction_factor(pipe_m) * length_m / pipe_m / (2 * G0 * area**2)


def _k(w: Works) -> float:
    return pipe_k(w.pipe_m, LENGTHS * w.head_m)


def turbine_mw(head_m: float, k: float, flow: float, machine: float = MACHINE) -> float:
    """What ``flow`` m³/s give on their way down."""
    return machine * RHO * G0 * flow * (head_m - k * flow * flow) / 1e6


def pump_mw(head_m: float, k: float, flow: float) -> float:
    """What ``flow`` m³/s take on their way up."""
    return RHO * G0 * flow * (head_m + k * flow * flow) / MACHINE / 1e6


def most_flow(head_m: float, k: float) -> float:
    """The flow that gives the most: ``k·Q² = H/3``. More flow loses more head than it brings."""
    return math.sqrt(head_m / (3 * k))


def _flow(head_m: float, k: float, mw: float, up: bool) -> float:
    """The flow that takes (``up``) or gives ``mw``, at most :func:`most_flow`: halving the interval."""
    low, high = 0.0, most_flow(head_m, k)
    power = pump_mw if up else turbine_mw
    if power(head_m, k, high) <= mw:
        return high
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if power(head_m, k, mid) < mw:
            low = mid
        else:
            high = mid
    return high


# ── the day ──────────────────────────────────────────────────────────────────


def mean_mw(homes: float) -> float:
    """The town's use, averaged over the year."""
    return homes * HOUSEHOLD_KWH / 8760 / 1000


def use_share(hour: float) -> float:
    """The town's use at ``hour`` over its mean (assumed); it averages one over the day."""
    slow = SLOW * math.cos(2 * math.pi * (hour - SLOW_H) / 24)
    return 1 + slow + FAST * math.cos(2 * math.pi * (hour - FAST_H) / 12)


def supply_share(source: str, hour: float) -> float:
    """What is generated at ``hour`` over its mean of the day."""
    if source == "steady":
        return 1.0
    if not RISE_H < hour < SET_H:
        return 0.0
    # The half sine's mean over 24 hours is 1/π.
    return math.pi * math.sin(math.pi * (hour - RISE_H) / (SET_H - RISE_H))


@dataclass(frozen=True)
class Day:
    #: The lake's water, millions of m³, at the start of every step and at midnight.
    water: list[float]
    #: The pipe's flow in every step, m³/s: up positive, down negative.
    flow: list[float]
    #: In every step, MW: used by the town, generated, not covered, left over.
    used: list[float]
    made: list[float]
    missing: list[float]
    spilled: list[float]


def day(w: Works, endless: bool = False) -> Day:
    """The town's day from midnight, the lake :attr:`Works.fill` full. ``endless``: a lake that
    neither runs dry nor over (its water may count below naught), to see how much one needs."""
    mean, k, head = mean_mw(w.homes), _k(w), w.head_m
    seconds = 86_400 / STEPS
    volume = w.volume_mm3 * 1e6
    water = w.fill * volume
    out = Day([water / 1e6], [], [], [], [], [])
    for i in range(STEPS):
        hour = (i + 0.5) * 24 / STEPS
        used, made = mean * use_share(hour), w.supply * mean * supply_share(w.source, hour)
        over = made - used
        if over >= 0:
            room = math.inf if endless else max(0.0, volume - water) / seconds
            flow = min(room, _flow(head, k, over, True))
            missing, spilled = 0.0, max(0.0, over - pump_mw(head, k, flow))
        else:
            left = math.inf if endless else max(0.0, water) / seconds
            flow = -min(left, _flow(head, k, -over, False))
            missing, spilled = max(0.0, -over - turbine_mw(head, k, -flow)), 0.0
        water += flow * seconds
        if not endless:
            water = min(volume, max(0.0, water))
        for values, value in zip(
            (out.water, out.flow, out.used, out.made, out.missing, out.spilled),
            (water / 1e6, flow, used, made, missing, spilled),
            strict=True,
        ):
            values.append(value)
    return out


def swing(w: Works) -> tuple[float, float]:
    """How far an endless lake falls below its level at midnight and how far it rises above it in
    the day, millions of m³; the two together are the lake that neither runs dry nor over on that day.
    Where more is generated than the town needs, that is more than keeps its windows lit: it takes in
    the surplus as well."""
    d = day(w, endless=True)
    return d.water[0] - min(d.water), max(d.water) - d.water[0]


def enough_supply(w: Works) -> float | None:
    """The least that must be generated, over the use, for an endless lake to serve the whole day and
    end it no lower than it began. ``None`` where the pipe is too narrow for that."""

    def closes(supply: float) -> bool:
        d = day(replace(w, supply=supply), endless=True)
        return d.water[-1] >= d.water[0] and max(d.missing) == 0

    low, high = 0.0, 3.0
    if not closes(high):
        return None
    for _ in range(20):
        mid = (low + high) / 2
        low, high = (low, mid) if closes(mid) else (mid, high)
    return high


def fitted(w: Works) -> Works | None:
    """The same town and pipe with just enough generated and a lake just large enough, both rounded up
    to hundredths (the lake with a fiftieth to spare); ``None`` where the pipe is too narrow."""
    supply = enough_supply(w)
    if supply is None:
        return None
    enough = replace(w, supply=math.ceil(100 * supply) / 100)
    below, above = swing(enough)
    volume = math.ceil(102 * (below + above)) / 100
    return replace(enough, volume_mm3=volume, fill=math.ceil(100 * below / volume) / 100)


@dataclass(frozen=True)
class ReservoirFigures:
    #: A cubic metre, a full lake, and the households a full lake serves for a day.
    m3_kwh: float
    lake_gwh: float
    lake_homes: float
    #: The day: used by the town, pumped with, given back, not covered, left over; GWh.
    used_gwh: float
    pumped_gwh: float
    given_gwh: float
    missing_gwh: float
    spilled_gwh: float
    #: How full the lake is at the next midnight.
    end_fill: float
    #: Given back over pumped with, for the same water; ``None`` where the water goes one way only.
    cycle: float | None
    #: The lake that neither runs dry nor over on this day (:func:`swing`), millions of m³.
    needed_mm3: float
    #: What must be generated over the use for that; ``None`` where the pipe is too narrow.
    enough: float | None
    #: The most the pipe gives, MW, and the flow for it, m³/s.
    most_mw: float
    most_flow: float


def figures(w: Works) -> ReservoirFigures:
    """The page's numbers for ``w``."""
    d, k = day(w), _k(w)
    hours = 24 / STEPS
    up = [q for q in d.flow if q > 0]
    down = [-q for q in d.flow if q < 0]
    pumped = sum(pump_mw(w.head_m, k, q) for q in up) * hours / 1000
    given = sum(turbine_mw(w.head_m, k, q) for q in down) * hours / 1000
    full = lake_gwh(w.volume_mm3, w.head_m)
    flow = most_flow(w.head_m, k)
    return ReservoirFigures(
        m3_kwh=kwh_per_m3(w.head_m),
        lake_gwh=full,
        lake_homes=full * 1e6 / (HOUSEHOLD_KWH / 365),
        used_gwh=sum(d.used) * hours / 1000,
        pumped_gwh=pumped,
        given_gwh=given,
        missing_gwh=sum(d.missing) * hours / 1000,
        spilled_gwh=sum(d.spilled) * hours / 1000,
        end_fill=d.water[-1] / w.volume_mm3,
        cycle=(given / sum(down)) / (pumped / sum(up)) if up and down else None,
        needed_mm3=sum(swing(w)),
        enough=enough_supply(w),
        most_mw=turbine_mw(w.head_m, k, flow),
        most_flow=flow,
    )
