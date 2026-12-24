"""The wind that goes round (the page ``lows``): parcels of air let go from rest
round a low, the pressure pushing them in, the turning earth aside, and the
ground holding them back.

**The model** is the balance of forces of R. Stull's *Practical Meteorology*
(University of British Columbia, version 1.02b, 2017), chapter 10, equations
(10.23) and (10.42), kept as the equation of motion of one parcel instead of a
balance: per kilogram of air

* the pressure pushes with ``(1/ρ)·∂p/∂r`` towards the middle of the low;
* the Coriolis force pushes with ``f·v`` at right angles to the motion, to the
  right in the northern half of the earth, ``f = 2Ω·sin φ``;
* the ground drags with ``K·v`` against it. The drag is proportional to the
  speed, as Stull has it for a day of thermals (his ``b_D·w_B/z_i`` is ``K``) and
  Wikipedia's "Balanced flow" for all.

**The low** has round isobars, ``p(r) = p₀ − Δp·exp(−r²/2a²)`` with ``a`` =
500 km: flat in the middle, steepest at ``a``, flat far out. The shape is the
page's own. Stull draws the middle of a real low as smooth as well.

**The way** (:func:`path`): the four equations for place and speed from rest by
classical Runge–Kutta, 300 s a step, three days long. A parcel nearer than
50 km to the middle has arrived; there the page takes it out, as real air has to
rise there. As the low is round, one parcel at each distance is enough: the page
turns its way for the others.

**The balances** the parcel swings about: :func:`geostrophic_ms`, pressure
against Coriolis along straight isobars, and :func:`gradient_ms`, the same round
the low, where a part of the pressure bends the way and the wind is slower;
:func:`crossing_deg`, how far the drag turns the wind across straight isobars;
:func:`swing_h`, the ``2π/f`` in which a wind out of balance swings once round
it; and :func:`nearest_km`, how near the middle a parcel comes without drag: its
turning about the middle, the earth's included, stays what it was, and the
pressure can only give it so much speed.

**Left out**: the pressure is given and stays, though air flowing in would fill
the low and only what flows out above keeps it; up and down; the change of
``f`` with latitude across the low; the wind's own push on its neighbours; that a
real drag grows faster than the speed and with the height changes; fronts, and
that lows wander.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Wikipedia, "Coriolis force": ω = 0.00007292 rad/s, on the sidereal day; Stull's 2Ω is 1.4584·10⁻⁴.
EARTH_RAD_S = 7.292e-5
#: Stull's density in his worked wind, chapter 10.
AIR_KG_M3 = 1.2
#: How wide the low is: where it is steepest, m.
WIDTH_M = 500_000.0
#: So near the middle a parcel has arrived, m.
ARRIVED_M = 50_000.0
#: What the page can ask.
LEAST_HPA = 5.0
MOST_HPA = 40.0
MOST_DRAG_H = 0.5
NEAREST_START_KM = 100.0
FARTHEST_START_KM = 1200.0
#: Nearer the equator the page gives no wind for straight isobars: the balance is not used in the tropics.
BALANCE_FROM_DEG = 10.0
STEP_S = 300.0
SPAN_S = 72 * 3600.0

#: East and north of the middle, m, and the speeds that way, m/s.
type State = tuple[float, float, float, float]


@dataclass(frozen=True)
class Weather:
    """What the visitor sets: how much lower the pressure is in the middle, where
    on the earth, how strongly the ground drags (a share of the speed an hour),
    and how far out the reader's parcel starts."""

    low_hpa: float = 20.0
    latitude_deg: float = 47.5
    drag_per_h: float = 0.1
    start_km: float = 600.0

    def __post_init__(self) -> None:
        _between(self.low_hpa, LEAST_HPA, MOST_HPA, "the low is {:g} to {:g} hPa deep")
        _between(self.latitude_deg, -90.0, 90.0, "the latitude is {:g} to {:g} degrees")
        _between(self.drag_per_h, 0.0, MOST_DRAG_H, "the ground takes {:g} to {:g} of the speed an hour")
        _between(self.start_km, NEAREST_START_KM, FARTHEST_START_KM, "a parcel starts {:g} to {:g} km out")


@dataclass(frozen=True)
class Path:
    """A parcel's way from rest east of the middle: east and north, m, and the
    speeds, m/s, every :data:`STEP_S`; and when it arrived, if it did."""

    xs: tuple[float, ...]
    ys: tuple[float, ...]
    us: tuple[float, ...]
    vs: tuple[float, ...]
    arrived_s: float | None


@dataclass(frozen=True)
class LowsFigures:
    """What the page shows of the reader's parcel: the slope of the pressure where
    it starts, the two balanced winds there, the angle across straight isobars,
    the time of one swing, when it arrives or how near it comes, its top speed."""

    slope_hpa_100km: float
    geostrophic_ms: float | None
    gradient_ms: float | None
    crossing_deg: float
    swing_h: float | None
    arrived_h: float | None
    nearest_km: float
    fastest_ms: float


def _between(value: float, low: float, high: float, words: str) -> None:
    if not (math.isfinite(value) and low <= value <= high):
        raise ValueError(words.format(low, high))


def coriolis(latitude_deg: float) -> float:
    """``f = 2Ω·sin φ``, 1/s: naught at the equator, negative south of it."""
    return 2 * EARTH_RAD_S * math.sin(math.radians(latitude_deg))


def pull(low_hpa: float, r: float) -> float:
    """The pressure's push per kilogram towards the middle, m/s², ``r`` metres from it."""
    return low_hpa * 100 / (AIR_KG_M3 * WIDTH_M**2) * r * math.exp(-r * r / (2 * WIDTH_M**2))


def geostrophic_ms(weather: Weather) -> float | None:
    """The wind along straight isobars as close as those where the parcel starts."""
    if abs(weather.latitude_deg) < BALANCE_FROM_DEG:
        return None
    return pull(weather.low_hpa, weather.start_km * 1000) / abs(coriolis(weather.latitude_deg))


def gradient_ms(weather: Weather) -> float | None:
    """The wind that keeps circling where the parcel starts: ``v²/r + f·v`` is the
    pressure's push. At the equator nothing sets the air going round."""
    f = abs(coriolis(weather.latitude_deg))
    if f == 0:
        return None
    r = weather.start_km * 1000
    return -f * r / 2 + math.sqrt((f * r / 2) ** 2 + r * pull(weather.low_hpa, r))


def crossing_deg(weather: Weather) -> float:
    """How far the drag turns the wind from straight isobars towards the low,
    ``tan α = K/f``; at the equator all the way."""
    f = abs(coriolis(weather.latitude_deg))
    return 90.0 if f == 0 else math.degrees(math.atan(weather.drag_per_h / 3600 / f))


def swing_h(latitude_deg: float) -> float | None:
    f = abs(coriolis(latitude_deg))
    return None if f == 0 else 2 * math.pi / f / 3600


def path(weather: Weather) -> Path:
    """The parcel let go from rest, three days long or until it arrives."""
    f, k = coriolis(weather.latitude_deg), weather.drag_per_h / 3600
    push = weather.low_hpa * 100 / (AIR_KG_M3 * WIDTH_M**2)
    around = 2 * WIDTH_M**2

    def change(s: State) -> State:
        x, y, u, v = s
        p = push * math.exp(-(x * x + y * y) / around)
        return u, v, -p * x + f * v - k * u, -p * y - f * u - k * v

    def ahead(s: State, d: State, h: float) -> State:
        return s[0] + h * d[0], s[1] + h * d[1], s[2] + h * d[2], s[3] + h * d[3]

    state: State = (weather.start_km * 1000, 0.0, 0.0, 0.0)
    states = [state]
    arrived = None
    for n in range(round(SPAN_S / STEP_S)):
        a = change(state)
        b = change(ahead(state, a, STEP_S / 2))
        c = change(ahead(state, b, STEP_S / 2))
        d = change(ahead(state, c, STEP_S))
        before = math.hypot(state[0], state[1])
        state = ahead(ahead(ahead(ahead(state, a, STEP_S / 6), b, STEP_S / 3), c, STEP_S / 3), d, STEP_S / 6)
        states.append(state)
        now = math.hypot(state[0], state[1])
        if now <= ARRIVED_M:
            arrived = (n + (before - ARRIVED_M) / (before - now)) * STEP_S
            break
    xs, ys, us, vs = zip(*states, strict=True)
    return Path(xs=xs, ys=ys, us=us, vs=vs, arrived_s=arrived)


def state_at(way: Path, seconds: float) -> State:
    """East, north and the two speeds ``seconds`` after the start, straight between
    two steps; held where it arrived, and at the end of the three days."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the clock starts at naught")
    last = len(way.xs) - 1
    end = way.arrived_s if way.arrived_s is not None else last * STEP_S
    at = min(seconds, end) / STEP_S
    i = min(math.floor(at), last - 1)
    g = at - i

    def between(values: tuple[float, ...]) -> float:
        return values[i] + g * (values[i + 1] - values[i])

    return between(way.xs), between(way.ys), between(way.us), between(way.vs)


def nearest_km(way: Path) -> float:
    """How near the middle the parcel comes in the three days."""
    if way.arrived_s is not None:
        return ARRIVED_M / 1000
    return min(math.hypot(x, y) for x, y in zip(way.xs, way.ys, strict=True)) / 1000


def figures(weather: Weather) -> LowsFigures:
    way = path(weather)
    return LowsFigures(
        slope_hpa_100km=pull(weather.low_hpa, weather.start_km * 1000) * AIR_KG_M3 * 1000,
        geostrophic_ms=geostrophic_ms(weather),
        gradient_ms=gradient_ms(weather),
        crossing_deg=crossing_deg(weather),
        swing_h=swing_h(weather.latitude_deg),
        arrived_h=None if way.arrived_s is None else way.arrived_s / 3600,
        nearest_km=nearest_km(way),
        fastest_ms=max(math.hypot(u, v) for u, v in zip(way.us, way.vs, strict=True)),
    )
