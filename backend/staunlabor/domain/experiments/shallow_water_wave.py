"""The wave nobody notices at sea (the page ``tsunami``): one tsunami wave from the
deep ocean up a rising sea floor to the coast, where it is slower, shorter and higher.

**The speed** (:func:`speed`). "Tsunami speed can be computed by taking the square
root of the product of the acceleration of gravity … and water depth" (NOAA,
JetStream, "Tsunami Propagation"): ``c = √(g·h)``. It holds where the wave is long;
any wave on water obeys ``ω² = g·k·tanh(k·h)`` (:func:`wavenumber`; Wikipedia,
"Dispersion (water waves)"), and "in shallow water, for wavelengths larger than
twenty times the water depth", that is the same.

**The crossing** (:func:`crossing`). The linearized shallow water equations over a
floor of changing depth, "η_t + (h(x)u)_x = 0, u_t + gη_x = 0" (J. George, D. I.
Ketcheson, R. J. LeVeque, "Shoaling on Steep Continental Slopes", 2019, eq. 1.1).
The floor is level at sea, rises over ``rise_km`` and is level again before the
coast; on the rise the wave's speed falls evenly with the distance, so the floor
climbs steeply first and flattens towards the land. That shape is this page's own.

**Two answers with one edge each.** Where the rise is long against the wave its
height follows Green's law, ``(h₁/h₂)^¼`` (:func:`green`); at an edge it is
``2√h₁/(√h₁ + √h₂)`` (:func:`edge`), less, since a part runs back out to sea
(ibid., eqs. 1.5 and 1.6). The run finds everything between the two by itself.

**The grid.** Its cells are as wide as the wave gets in one time step, so near the
coast they are narrow and at sea wide. On a level floor the leapfrog steps are then
exact, without any numerical spreading; derived, and held to both laws by the tests.
The wave comes in at the left, one period of a sine, crest or trough first; both
ends let waves out.

**The sea wave beside it** (:func:`shoaling`). A wave of the wind, 8 s from crest to
crest, keeps its energy's flow ``c_g·H²`` as well, but in deep water its speed does
not hang on the depth. It feels the floor from some 50 m on, half its length, gets a
little lower first and rises only just before the beach.

**What it leaves out.** The wave must stay low against the depth: ``SMALL``, a tenth
of it, is this page's own line, and :func:`least_depth` says where it is crossed.
Beyond it the crest overtakes the trough, the wave turns into a bore and runs up the
land, which is not in this model; nor is the coast's own reflection, a bay's shape,
the spreading over the round earth, friction, or the earthquake itself. A real
tsunami is a train of waves, and the first need not be the highest.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Gravity, m/s².
G = 9.81
EARTH_KM = 6371.0
#: The level sea on the left, with the ship halfway, and the level strip before the coast, km.
OCEAN_KM = 400.0
SHIP_KM = 200.0
STRIP_KM = 30.0
#: Time steps to one period of the wave.
STEPS = 60
#: Up to this share of the depth the crest counts as low.
SMALL = 0.1
#: The wave of the wind beside it: seconds from crest to crest.
WIND_S = 8.0
#: The epicentre of 22 May 1960 and Hilo: latitude and longitude, degrees.
VALDIVIA = (-38.24, -73.05)
HILO = (19 + 42 / 60 + 20 / 3600, -(155 + 5 / 60 + 9 / 3600))

LEAST_SEA_M = 1000.0
MOST_SEA_M = 8000.0
LEAST_COAST_M = 5.0
MOST_COAST_M = 1000.0
MOST_RISE_KM = 600.0
LEAST_HEIGHT_M = 0.01
MOST_HEIGHT_M = 5.0
LEAST_PERIOD_MIN = 5.0
MOST_PERIOD_MIN = 60.0


@dataclass(frozen=True)
class Tsunami:
    """One wave and the sea floor it runs over."""

    #: h₁: the depth of the open sea, m.
    sea_m: float = 4000.0
    #: h₂: the depth off the coast, m.
    coast_m: float = 20.0
    #: Over how many km the floor rises from the one to the other; 0 is an edge.
    rise_km: float = 200.0
    #: a: the crest above the still water, out at sea, m.
    height_m: float = 0.5
    #: T: from crest to crest, minutes.
    period_min: float = 20.0
    #: Whether the trough comes first.
    trough_first: bool = False

    def __post_init__(self) -> None:
        if not (math.isfinite(self.sea_m) and LEAST_SEA_M <= self.sea_m <= MOST_SEA_M):
            raise ValueError(f"the open sea is {LEAST_SEA_M:g} to {MOST_SEA_M:g} m deep")
        if not (math.isfinite(self.coast_m) and LEAST_COAST_M <= self.coast_m <= MOST_COAST_M):
            raise ValueError(f"the water off the coast is {LEAST_COAST_M:g} to {MOST_COAST_M:g} m deep")
        if not (math.isfinite(self.rise_km) and 0 <= self.rise_km <= MOST_RISE_KM):
            raise ValueError(f"the floor rises over naught to {MOST_RISE_KM:g} km")
        if not (math.isfinite(self.height_m) and LEAST_HEIGHT_M <= self.height_m <= MOST_HEIGHT_M):
            raise ValueError(f"the crest is {LEAST_HEIGHT_M:g} to {MOST_HEIGHT_M:g} m high at sea")
        if not (math.isfinite(self.period_min) and LEAST_PERIOD_MIN <= self.period_min <= MOST_PERIOD_MIN):
            raise ValueError(f"a period is {LEAST_PERIOD_MIN:g} to {MOST_PERIOD_MIN:g} minutes")


def speed(depth_m: float) -> float:
    """``c = √(g·h)``, m/s."""
    if not (math.isfinite(depth_m) and depth_m > 0):
        raise ValueError("a depth is above naught")
    return math.sqrt(G * depth_m)


def wavenumber(period_s: float, depth_m: float) -> float:
    """``k`` of ``ω² = g·k·tanh(k·h)``, 1/m, by Newton's steps from the long wave's
    or the deep sea's, whichever is larger."""
    if not (math.isfinite(period_s) and period_s > 0):
        raise ValueError("a period is above naught")
    omega = 2 * math.pi / period_s
    k = max(omega / speed(depth_m), omega * omega / G)
    for _ in range(50):
        th = math.tanh(k * depth_m)
        step = (G * k * th - omega * omega) / (G * th + G * k * depth_m * (1 - th * th))
        k -= step
        if abs(step) <= 1e-14 * k:
            break
    return k


def energy_speed(period_s: float, depth_m: float) -> float:
    """``c_g = dω/dk``: how fast a wave's energy moves, m/s."""
    k = wavenumber(period_s, depth_m)
    kh = k * depth_m
    # 2kh/sinh 2kh, written so that a deep sea's does not overflow.
    share = 4 * kh * math.exp(-2 * kh) / (1 - math.exp(-4 * kh))
    return math.pi / period_s / k * (1 + share)


def shoaling(period_s: float, from_m: float, to_m: float) -> float:
    """How many times higher a wave is over ``to_m`` than over ``from_m``, its
    energy's flow ``c_g·H²`` unchanged, whatever its length."""
    return math.sqrt(energy_speed(period_s, from_m) / energy_speed(period_s, to_m))


def green(sea_m: float, coast_m: float) -> float:
    """Green's law: ``(h₁/h₂)^¼``, the same for a long wave on a gentle rise."""
    return math.sqrt(speed(sea_m) / speed(coast_m))


def edge(sea_m: float, coast_m: float) -> float:
    """At an edge in the floor: ``2√h₁/(√h₁ + √h₂)``."""
    out, near = speed(sea_m), speed(coast_m)
    return 2 * out / (out + near)


def least_depth(sea_m: float, height_m: float) -> float:
    """Down to which depth Green's wave stays below ``SMALL`` of it, m:
    ``h = (a·h₁^¼/SMALL)^(4/5)``."""
    return (height_m * sea_m**0.25 / SMALL) ** 0.8


def distance_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    """The shortest way over the globe between two places, km."""
    (lat1, lon1), (lat2, lon2) = ((math.radians(p[0]), math.radians(p[1])) for p in (a, b))
    half = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * EARTH_KM * math.asin(math.sqrt(half))


def hours(way_km: float, depth_m: float) -> float:
    """How long a tsunami takes for a way over a sea of one depth, hours."""
    return way_km * 1000 / speed(depth_m) / 3600


def _rise_s(t: Tsunami) -> float:
    """How long the wave takes over the rise: ``L·ln(c₁/c₂)/(c₁ − c₂)``, s."""
    out, near = speed(t.sea_m), speed(t.coast_m)
    return 1000 * t.rise_km * (math.log(out / near) / (out - near) if out != near else 1 / out)


def total_s(t: Tsunami) -> float:
    """From the left edge to the coast, s."""
    return 1000 * OCEAN_KM / speed(t.sea_m) + _rise_s(t) + 1000 * STRIP_KM / speed(t.coast_m)


def place(t: Tsunami, tau: float) -> tuple[float, float]:
    """Where the wave is ``tau`` seconds after the left edge, km, and its speed there, m/s."""
    out, near = speed(t.sea_m), speed(t.coast_m)
    after = tau - 1000 * OCEAN_KM / out
    if after <= 0:
        return tau * out / 1000, out
    rise = _rise_s(t)
    if after < rise:
        falls = (out - near) / (1000 * t.rise_km)
        here = out * math.exp(-falls * after)
        gone = (out - here) / falls / 1000 if falls else out * after / 1000
        return OCEAN_KM + gone, here
    return OCEAN_KM + t.rise_km + (after - rise) * near / 1000, near


def depth_at(t: Tsunami, x_km: float) -> float:
    """The still water's depth ``x_km`` from the left edge, m."""
    out, near = speed(t.sea_m), speed(t.coast_m)
    if x_km <= OCEAN_KM:
        return t.sea_m
    if x_km >= OCEAN_KM + t.rise_km:
        return t.coast_m
    here = out + (near - out) * (x_km - OCEAN_KM) / t.rise_km
    return here * here / G


def incoming(t: Tsunami, seconds: float) -> float:
    """The wave as it comes in at the left edge: one period of a sine, m."""
    share = seconds / (60 * t.period_min)
    if not 0 < share < 1:
        return 0.0
    return (-1 if t.trough_first else 1) * t.height_m * math.sin(2 * math.pi * share)


@dataclass(frozen=True)
class Crossing:
    """The whole run: the cells' places and the water's level at every step."""

    #: Seconds from one step to the next.
    step_s: float
    #: The cells' places, km.
    x_km: tuple[float, ...]
    #: The water above its still level, m: one row a step.
    levels: tuple[tuple[float, ...], ...]
    #: Which cell the ship is in, and the last one at sea before the rise.
    ship: int
    brink: int


def crossing(t: Tsunami) -> Crossing:
    """The wave let run from the left edge until it has passed the coast.

    In the travel time ``τ`` with ``dx = c·dτ`` the two equations read ``η_t =
    −q_τ/c`` and ``q_t = −c·η_τ`` for the flow ``q = h·u``. Levels stand in the
    cells, flows between them, half a step apart; one step is one cell. A cell's
    ``c`` is the mean of its two sides', which keeps the steps stable there.
    """
    dt = 60 * t.period_min / STEPS
    cells = math.ceil(total_s(t) / dt)
    places = [place(t, i * dt) for i in range(cells + 1)]
    sides = [place(t, (i + 0.5) * dt)[1] for i in range(cells)]
    inside = [2 / (sides[i - 1] + sides[i]) for i in range(1, cells)]
    level = [0.0] * (cells + 1)
    flow = [0.0] * cells
    rows = [tuple(level)]
    for n in range(1, cells + STEPS + 1):
        # What leaves at the two ends stood one cell further in a step before.
        back = level[1] - incoming(t, (n - 2) * dt)
        last = level[cells - 1]
        for i in range(cells):
            flow[i] -= sides[i] * (level[i + 1] - level[i])
        for i in range(1, cells):
            level[i] -= inside[i - 1] * (flow[i] - flow[i - 1])
        level[0] = incoming(t, n * dt) + back
        level[cells] = last
        rows.append(tuple(level))
    out = speed(t.sea_m)
    return Crossing(
        step_s=dt,
        x_km=tuple(x for x, _ in places),
        levels=tuple(rows),
        ship=round(1000 * SHIP_KM / out / dt),
        brink=math.floor(1000 * OCEAN_KM / out / dt),
    )


@dataclass(frozen=True)
class TsunamiFigures:
    #: The speed at sea and off the coast, m/s.
    sea_speed: float
    coast_speed: float
    #: The speed at sea by the formula for any wave, m/s.
    full_speed: float
    #: From crest to crest at sea and off the coast, km.
    sea_length_km: float
    coast_length_km: float
    #: The crest and the trough off the coast, as the run has them, m.
    crest_m: float
    trough_m: float
    #: The crest by Green's law and at an edge, m.
    green_m: float
    edge_m: float
    #: The highest level running back out to sea, m.
    back_m: float
    #: How fast the wave lifts a ship at most, m/s.
    lift: float
    #: How fast the water itself flows under the crest at sea and off the coast, m/s.
    sea_current: float
    coast_current: float
    #: The crest off the coast as a share of the depth.
    share: float
    #: Down to which depth Green's wave stays low, m.
    least_depth_m: float
    #: How much water the crest brings over a metre of the coast's line, m³.
    water_m3: float
    #: The crest at the ship and off the coast, minutes after the start.
    ship_min: float
    coast_min: float
    #: From the earthquake of 1960 to Hilo over a sea as deep as this one, hours.
    hilo_h: float


def figures(t: Tsunami, run: Crossing) -> TsunamiFigures:
    """The page's numbers for one wave and its run."""
    out, near = speed(t.sea_m), speed(t.coast_m)
    period = 60 * t.period_min
    coast = [row[-1] for row in run.levels]
    ship = [row[run.ship] for row in run.levels]
    crest = max(coast)
    # In the level sea what came in is known, so what is over runs back.
    back = max(row[run.brink] - incoming(t, (n - run.brink) * run.step_s) for n, row in enumerate(run.levels))
    return TsunamiFigures(
        sea_speed=out,
        coast_speed=near,
        full_speed=2 * math.pi / period / wavenumber(period, t.sea_m),
        sea_length_km=out * period / 1000,
        coast_length_km=near * period / 1000,
        crest_m=crest,
        trough_m=min(coast),
        green_m=t.height_m * green(t.sea_m, t.coast_m),
        edge_m=t.height_m * edge(t.sea_m, t.coast_m),
        back_m=max(0.0, back),
        lift=2 * math.pi * t.height_m / period,
        sea_current=t.height_m * G / out,
        coast_current=crest * G / near,
        share=crest / t.coast_m,
        least_depth_m=least_depth(t.sea_m, t.height_m),
        water_m3=near * run.step_s * sum(level for level in coast if level > 0),
        ship_min=ship.index(max(ship)) * run.step_s / 60,
        coast_min=coast.index(crest) * run.step_s / 60,
        hilo_h=hours(distance_km(VALDIVIA, HILO), t.sea_m),
    )
