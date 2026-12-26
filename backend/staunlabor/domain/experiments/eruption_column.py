"""The column that stays up (the page ``ashcloud``): a volcano throws out ash and steam, four times as heavy as air. The jet sucks in
air and heats it, the mixture becomes lighter than the air beside it and rises to the stratosphere; if the jet is spent before that,
it falls back and runs down the slopes.

**The model** (:func:`climb`). The steady column in no wind, averaged over its width, as A. W. Woods and J. Kienle describe Woods's of
1988 (US Geological Survey Bulletin 2047, 1994, pp. 101-106): it keeps the books of mass, momentum and heat, and draws in air "at a rate
proportional to the vertical velocity of the column", after Morton, Taylor and Turner (1956). Up the height ``z``, with ``Q`` the mass
that passes a height in a second, ``u`` the speed, ``r`` the radius::

    dQ/dz     = 2*pi*r * alpha*sqrt(rho/rho_a) * u * rho_a
    d(Q*u)/dz = (rho_a - rho) * g * pi*r^2
    dE/dz     = dQ/dz * (c_a*T_a + g*z),   E = Q*(c*T + u^2/2 + g*z)

The factor ``sqrt(rho/rho_a)`` on the entrainment and the size of ``alpha`` are those A. Folch, A. Costa and G. Macedonio name as usual
(FPLUME-1.0, Geosci. Model Dev. 9, 431-450, 2016, section 2.2: about 0.07 to 0.1 in the jet, 0.1 to 0.17 above); **the page takes 0.1
throughout**. Theirs are the specific heats too (Table 4) and the density of the mixture (:func:`vent_density`).

**The end** (:func:`climb`). The column stops where its speed is spent. If it was lighter than the air on the way, that is its top; if it
never was, it is a fountain that falls back. Classical Runge and Kutta, a step a quarter of the radius long and at most 50 m; at the top the
steps are halved until they are shorter than half a metre.

**The slowest jet that still rises** (:func:`needed_m_s`), by halving.

**What was measured** (:func:`usual_height_m`): the power law through 130 eruptions of T. J. Aubry and others (Geophys. Res. Lett. 50,
e2022GL102633, 2023, eq. (1)).

**Left out**: wind; moisture, whose condensing gives more heat; ash that falls out on the way; the vent's overpressure; the vent's own
height (it lies at sea level); how a fountain that fell back can rise again as a second cloud.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The standard atmosphere's layers: the foot, m, the pressure, Pa, the temperature, K, and its slope, K/m.
LAYERS: tuple[tuple[float, float, float, float], ...] = (
    (0.0, 101_325.0, 288.15, -0.0065),
    (11_000.0, 22_632.1, 216.65, 0.0),
    (20_000.0, 5474.89, 216.65, 0.001),
    (32_000.0, 868.019, 228.65, 0.0028),
    (47_000.0, 110.906, 270.65, 0.0),
    (51_000.0, 66.9389, 270.65, -0.0028),
)
G_M_S2 = 9.80665
#: The gas constants of dry air and of steam, J/(kg K).
AIR_J_KG_K = 8314.32 / 28.9644
STEAM_J_KG_K = 461.5
#: The specific heats of air, steam and ash, J/(kg K): Folch and others, Table 4.
AIR_HEAT = 1000.0
STEAM_HEAT = 1900.0
ASH_HEAT = 1600.0
#: Volcanic glass, kg/m³. It hardly counts: the steam between the grains takes nearly all the room.
ASH_KG_M3 = 2400.0
ZERO_C_K = 273.15
#: How fast air is drawn in, as a share of the column's own speed.
ENTRAINMENT = 0.1

LONGEST_STEP_M = 50.0
SHORTEST_STEP_M = 0.5
#: So many times the range of the speeds is halved to find the slowest jet that still rises.
HALVINGS = 12

#: Aubry and others, eq. (1): the height in km over the rate in kg/s.
FIT_KM = 0.345
FIT_POWER = 0.226

#: What can be asked: lowest and highest.
RATE_KG_S = (1e4, 1e9)
SPEED_M_S = (50.0, 400.0)
GAS_PCT = (1.0, 6.0)
HEAT_C = (700.0, 1200.0)


@dataclass(frozen=True)
class Vent:
    """What comes out of the volcano."""

    #: Ash and steam in a second.
    rate_kg_s: float = 2e8
    #: How fast it comes out.
    speed_m_s: float = 350.0
    #: How much of its mass is steam.
    gas_pct: float = 4.0
    #: How hot it is.
    heat_c: float = 850.0

    def __post_init__(self) -> None:
        for name, (low, high) in (
            ("rate_kg_s", RATE_KG_S),
            ("speed_m_s", SPEED_M_S),
            ("gas_pct", GAS_PCT),
            ("heat_c", HEAT_C),
        ):
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Moment:
    """The column at one height."""

    height_m: float
    speed_m_s: float
    #: Its density over that of the air beside it.
    ratio: float
    radius_m: float
    #: How long the ash took to get here.
    t_s: float
    #: The air drawn in, in multiples of what came out of the vent.
    air: float


@dataclass(frozen=True)
class Figures:
    #: Whether the column became lighter than air before it was spent.
    rises: bool
    top_m: float
    #: How long the ash takes to the top.
    top_s: float
    #: Where the column becomes lighter than the air, and the air it has drawn in by then; none if it never does.
    lift_m: float | None
    lift_air: float | None
    #: Where it is as heavy as the air again.
    level_m: float | None
    #: The air drawn in up to the top.
    air: float
    #: How high the jet's speed alone would carry a stone in empty space.
    throw_m: float
    #: The slowest jet that still rises, the rest unchanged; none if already the slowest one tried does.
    needed_m_s: float | None
    vent_m: float
    vent_ratio: float
    #: What eruptions of this rate reached on average.
    usual_m: float


#: The mass, the momentum and the energy that pass a height in a second.
_Flow = tuple[float, float, float]


def air(height_m: float) -> tuple[float, float]:
    """The air's pressure, Pa, and temperature, K, so high above the sea, in the standard atmosphere of 1976."""
    foot, p, t, slope = next(layer for layer in reversed(LAYERS) if layer[0] <= max(height_m, 0.0))
    warm = t + slope * (height_m - foot)
    if slope == 0:
        return p * math.exp(-G_M_S2 * (height_m - foot) / (AIR_J_KG_K * t)), warm
    return p * (t / warm) ** (G_M_S2 / (AIR_J_KG_K * slope)), warm


def vent_density(gas_pct: float, heat_c: float) -> float:
    """Ash and steam as they come out, at the air's pressure at sea level, kg/m³."""
    n = gas_pct / 100
    return 1 / (n * STEAM_J_KG_K * (heat_c + ZERO_C_K) / LAYERS[0][1] + (1 - n) / ASH_KG_M3)


def usual_height_m(rate_kg_s: float) -> float:
    """How high eruptions of this rate rose on average, by the power law through 130 of them."""
    return 1000 * FIT_KM * rate_kg_s**FIT_POWER


def _state(vent: Vent, z: float, flow: _Flow) -> tuple[float, float, float, float]:
    """The column's speed, m/s, its density and the air's, kg/m³, and the air's temperature, K."""
    mass, push, energy = flow
    steam = vent.rate_kg_s * vent.gas_pct / 100
    ash = vent.rate_kg_s - steam
    drawn = mass - vent.rate_kg_s
    p, cold = air(z)
    u = push / mass
    heat = drawn * AIR_HEAT + steam * STEAM_HEAT + ash * ASH_HEAT
    warm = (energy - mass * (u * u / 2 + G_M_S2 * z)) / heat
    room = (drawn * AIR_J_KG_K + steam * STEAM_J_KG_K) * warm / p + ash / ASH_KG_M3
    return u, mass / room, p / (AIR_J_KG_K * cold), cold


def _change(vent: Vent, z: float, flow: _Flow) -> _Flow:
    """What a metre of height adds to the mass, the momentum and the energy."""
    u, rho, outside, cold = _state(vent, z, flow)
    area = flow[0] / (rho * u)
    drawn = 2 * math.sqrt(math.pi * area) * ENTRAINMENT * math.sqrt(rho / outside) * u * outside
    return drawn, (outside - rho) * G_M_S2 * area, drawn * (AIR_HEAT * cold + G_M_S2 * z)


def _step(vent: Vent, z: float, flow: _Flow, h: float) -> _Flow | None:
    """The column ``h`` higher; none if its speed is spent on the way."""

    def on(slope: _Flow, by: float) -> _Flow:
        return flow[0] + by * slope[0], flow[1] + by * slope[1], flow[2] + by * slope[2]

    a = _change(vent, z, flow)
    at = on(a, h / 2)
    if at[1] <= 0:
        return None
    b = _change(vent, z + h / 2, at)
    at = on(b, h / 2)
    if at[1] <= 0:
        return None
    c = _change(vent, z + h / 2, at)
    at = on(c, h)
    if at[1] <= 0:
        return None
    d = _change(vent, z + h, at)
    end = on(
        (a[0] + 2 * b[0] + 2 * c[0] + d[0], a[1] + 2 * b[1] + 2 * c[1] + d[1], a[2] + 2 * b[2] + 2 * c[2] + d[2]), h / 6
    )
    return end if end[1] > 0 else None


def climb(vent: Vent) -> tuple[Moment, ...]:
    """The column from the vent to where its speed is spent, a moment a step."""
    n = vent.gas_pct / 100
    u = vent.speed_m_s
    heat = (n * STEAM_HEAT + (1 - n) * ASH_HEAT) * (vent.heat_c + ZERO_C_K)
    flow: _Flow = (vent.rate_kg_s, vent.rate_kg_s * u, vent.rate_kg_s * (heat + u * u / 2))
    z = t = 0.0
    longest = LONGEST_STEP_M
    moments: list[Moment] = []
    while True:
        u, rho, outside, _ = _state(vent, z, flow)
        radius = math.sqrt(flow[0] / (math.pi * rho * u))
        moments.append(Moment(z, u, rho / outside, radius, t, flow[0] / vent.rate_kg_s - 1))
        h = min(longest, radius / 4)
        after = _step(vent, z, flow, h)
        while after is None:
            h /= 2
            if h < SHORTEST_STEP_M:
                return tuple(moments)
            after = _step(vent, z, flow, h)
        longest = min(LONGEST_STEP_M, 2 * h)
        z += h
        t += 2 * h / (u + after[1] / after[0])
        flow = after


def _crossing(before: Moment, after: Moment) -> tuple[float, float]:
    """Where between two moments the column weighs as much as the air, and the air drawn in by then."""
    share = (before.ratio - 1) / (before.ratio - after.ratio)
    return before.height_m + share * (after.height_m - before.height_m), before.air + share * (after.air - before.air)


def needed_m_s(vent: Vent) -> float | None:
    """The slowest jet of this rate, gas and heat that still becomes lighter than air; none if the slowest one tried does."""

    def rises(speed: float) -> bool:
        return any(moment.ratio < 1 for moment in climb(replace(vent, speed_m_s=speed)))

    low, high = SPEED_M_S
    if rises(low):
        return None
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rises(middle):
            high = middle
        else:
            low = middle
    return high


def figures(vent: Vent, moments: tuple[Moment, ...]) -> Figures:
    """What the page says about this column, whose climb is ``moments``."""
    up = next((k for k, moment in enumerate(moments) if moment.ratio < 1), None)
    level = None if up is None else next((k for k in range(up, len(moments)) if moments[k].ratio >= 1), None)
    lift = None if up is None else _crossing(moments[up - 1], moments[up])
    top = moments[-1]
    return Figures(
        rises=up is not None,
        top_m=top.height_m,
        top_s=top.t_s,
        lift_m=lift and lift[0],
        lift_air=lift and lift[1],
        level_m=None if level is None else _crossing(moments[level - 1], moments[level])[0],
        air=top.air,
        throw_m=vent.speed_m_s**2 / (2 * G_M_S2),
        needed_m_s=needed_m_s(vent),
        vent_m=2 * moments[0].radius_m,
        vent_ratio=moments[0].ratio,
        usual_m=usual_height_m(vent.rate_kg_s),
    )
