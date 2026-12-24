"""Why a bulb so often dies as it is switched on (the page ``inrush``): a tungsten
filament, cold at first, that takes many times its current, and a place on it that
has grown a little thinner.

**The lamps** (:data:`LAMPS`). Four standard lamps for 120 V: the wire's length and
thickness, the temperature it burns at, the share of its surface that still shines
outwards once the wire is coiled (Leff's shadow factor) and the measured time to
90 % of its light, all from D. C. Agrawal, "Heating-times of tungsten filament
incandescent lamps", World News of Natural Sciences 15 (2017) 86-97, who has them
from a General Electric pamphlet and fitted temperature and shadow to the measured
light. His table heads the thickness "metres"; the numbers are centimetres (his
own temperatures follow only so), and are read as such here.

**The wire.** Its resistance grows as ``R = R₀·(T/T₀)^1.214``, so that at 2814 K it is
15.6 times the cold one; its heat capacity and the emissivity ``ε = 6.89e-5·T^1.0748``
are Agrawal's fits. ``R₀`` is set so that the lamp takes its rated power at its
temperature. The wire is heated by ``V²/R`` and cooled by its glow,
``σ·ε·δ·A·T⁴`` (:func:`switch_on`).

**The thin place.** The same current runs through it, but its cross-section is
``d²`` of the wire's, its surface ``d``: it is heated ``1/d²`` times as hard, has
``d²`` of the matter to warm and only ``d`` of the surface to shine from. In steady
light it is ``d^(−3/3.86)`` times as hot (:func:`steady_spot_k`). At switching on the
wire is still cold and lets a large current through while the thin place, warming
``1/d⁴`` times as fast, is hot already: it shoots over its later temperature, and
beyond some thinness past 3695 K, where tungsten melts. The German Wikipedia
("Glühlampe") tells it so in words; the numbers are this model's.

**The wear** (:func:`wear`). Tungsten leaves the wire as vapour, at a rate that goes
as ``exp(−H/(R·T))`` with the heat of vaporization, 774 kJ/mol. The life is reckoned as
though the place stayed as hot as it is now; in truth it grows hotter as it thins.

**What it leaves out.** Heat creeping along the wire: a place shorter than some
millimetres is cooled by its neighbours and bears more than this one. The gas in
the bulb, the leads, the turns shining on each other unevenly. The mains' swing:
the voltage is the steady one of the same power, though at an alternating voltage's
crest the first current is √2 times larger. The heat of melting, the arc that may
follow, the brittle wire's jerk. The thin place's own small resistance.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise

from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments.numerics import rk4
from staunlabor.domain.experiments.thermal_image import spectral_radiance

VOLTS = 120.0
#: Room temperature, at which the cold resistance holds, K.
ROOM_K = 293.0
#: Tungsten's melting point, K.
MELTS_K = 3695.0
#: ``R ∝ T^1.214`` and ``ε = 6.89e-5·T^1.0748`` (Agrawal's fits to Jones and Langmuir, 293 to 3000 K).
RESISTANCE_POWER = 1.214
EMISSIVITY = 6.89e-5
EMISSIVITY_POWER = 1.0748
#: The Stefan-Boltzmann constant, W/(m²·K⁴), and tungsten's density, kg/m³.
STEFAN = 5.670374419e-8
DENSITY = 1.93e4
#: The heat capacity's four numbers (Agrawal's eq. 15): J/(kg·K), K, J/(kg·K²), J/(kg·K⁴).
CAPACITY = (45.2268, 310.0, 4.5549e-3, 5.77874e-10)
#: Tungsten's heat of vaporization over the gas constant, K.
VAPOUR_K = 774_000 / 8.31446261815324
#: The part of the full light at which a lamp counts as lit.
LIT = 0.9
#: The thinnest place: this share of the diameter gone.
MOST_THINNER = 0.5
#: No step longer than this part of the time shown, none that warms anything by more than this, K.
STEPS = 1000
STEP_K = 8.0
#: Halvings for the thinnest place that survives, and for the temperature at 90 % of the light.
HALVINGS = 16
#: The trick's drawing: how thin, in steps of the diameter.
CHART_STEP, CHART_POINTS = 0.02, 21


@dataclass(frozen=True)
class Lamp:
    length_m: float
    diameter_m: float
    #: The temperature at which the light and the power come out as measured, K.
    hot_k: float
    #: The share of the wire's surface that shines outwards.
    shadow: float
    #: How long the page watches it, s.
    span_s: float


#: The lamps by their rated power, W.
LAMPS: dict[int, Lamp] = {
    10: Lamp(0.43180, 16.26e-6, 2338.0, 0.93, 0.15),
    100: Lamp(0.47498, 60.96e-6, 2814.0, 0.88, 0.3),
    500: Lamp(0.87376, 180.34e-6, 2903.0, 0.68, 1.0),
    1000: Lamp(1.016, 279.4e-6, 2990.0, 0.66, 1.5),
}


@dataclass(frozen=True)
class Setup:
    #: The lamp's rated power, W.
    power_w: int = 100
    #: The share of the diameter the thin place has lost.
    thinner: float = 0.1
    #: How long the voltage takes to rise to its full value, s.
    ramp_s: float = 0.0
    #: How hot the filament is before, K.
    start_k: float = ROOM_K

    def __post_init__(self) -> None:
        if self.power_w not in LAMPS:
            raise ValueError("the lamp has 10, 100, 500 or 1000 watts")
        if not 0 <= self.thinner <= MOST_THINNER:
            raise ValueError("the thin place has lost naught to half of its diameter")
        if not 0 <= self.ramp_s <= 2:
            raise ValueError("the voltage rises within naught to 2 s")
        if not ROOM_K <= self.start_k <= 2000:
            raise ValueError("the filament is 293 to 2000 K hot before")


@dataclass(frozen=True)
class Run:
    #: Time, s; the wire's temperature and the thin place's, K.
    points: tuple[tuple[float, float, float], ...]
    #: When the thin place melts, s; none if it holds.
    melts_s: float | None


def _surface_m2(lamp: Lamp) -> float:
    return math.pi * lamp.diameter_m * lamp.length_m


def _mass_kg(lamp: Lamp) -> float:
    return math.pi * lamp.diameter_m**2 / 4 * lamp.length_m * DENSITY


def _warmth(t_k: float) -> float:
    """``(T/T₀)^1.214``: the resistance, the cold one taken as 1."""
    return (t_k / ROOM_K) ** RESISTANCE_POWER


def cold_ohm(power_w: int) -> float:
    """``R₀``: the rated lamp's ``V²/P``, less what the heat has made of it."""
    return VOLTS**2 / power_w / _warmth(LAMPS[power_w].hot_k)


def capacity(t_k: float) -> float:
    """Tungsten's heat capacity, J/(kg·K)."""
    gas, debye, a, b = CAPACITY
    return 3 * gas * (1 - debye**2 / (20 * t_k**2)) + 2 * a * t_k + 4 * b * t_k**3


def shone_w(lamp: Lamp, t_k: float) -> float:
    """``σ·ε(T)·δ·A·T⁴``: what the whole wire sends out, W."""
    return STEFAN * EMISSIVITY * t_k ** (4 + EMISSIVITY_POWER) * lamp.shadow * _surface_m2(lamp)


def steady_k(power_w: int) -> float:
    """Where ``V²/R`` and the glow are equal, K."""
    lamp = LAMPS[power_w]
    heat = VOLTS**2 / cold_ohm(power_w) * ROOM_K**RESISTANCE_POWER
    return float((heat / shone_w(lamp, 1.0)) ** (1 / (4 + EMISSIVITY_POWER + RESISTANCE_POWER)))


def steady_spot_k(setup: Setup) -> float:
    """``T·d^(−3/(4 + 1.0748 − 1.214))``: the thin place in steady light, K."""
    power = 4 + EMISSIVITY_POWER - RESISTANCE_POWER
    return float(steady_k(setup.power_w) * (1 - setup.thinner) ** (-3 / power))


def steady_limit(power_w: int) -> float:
    """The share of the diameter gone at which the thin place melts even in steady light."""
    power = 4 + EMISSIVITY_POWER - RESISTANCE_POWER
    return float(1 - (steady_k(power_w) / MELTS_K) ** (power / 3))


def current_a(setup: Setup, t_s: float, t_k: float) -> float:
    """The current at the time ``t_s`` with the wire at ``t_k``, A."""
    volts = VOLTS * min(1.0, t_s / setup.ramp_s) if setup.ramp_s > 0 else VOLTS
    return volts / (cold_ohm(setup.power_w) * _warmth(t_k))


def switch_on(setup: Setup) -> Run:
    """Wire and thin place, step by step (Runge-Kutta), until the time shown is over.
    Once the thin place has melted the circuit is open and the wire only cools."""
    lamp = LAMPS[setup.power_w]
    r0, mass, d = cold_ohm(setup.power_w), _mass_kg(lamp), 1 - setup.thinner
    whole = False

    def rates(t: float, y: tuple[float, ...]) -> tuple[float, ...]:
        wire, spot = y
        amps = 0.0 if whole else current_a(setup, t, wire)
        warm = (amps**2 * r0 * _warmth(wire) - shone_w(lamp, wire)) / (mass * capacity(wire))
        heat = amps**2 * r0 * _warmth(spot) / d**2 - d * shone_w(lamp, spot)
        return warm, heat / (mass * d**2 * capacity(spot))

    span = lamp.span_s + setup.ramp_s
    t, y = 0.0, (setup.start_k, setup.start_k)
    points = [(t, *y)]
    melts: float | None = None
    while t < span:
        fastest = max(abs(rate) for rate in (rates(t, y)[:1] if whole else rates(t, y)))
        h = min(span / STEPS, STEP_K / fastest if fastest > 0 else span, span - t)
        after = rk4(rates, t, y, h)
        if whole:
            after = (after[0], MELTS_K)
        elif after[1] >= MELTS_K:
            # The moment between the two steps, on a straight line.
            part = (MELTS_K - y[1]) / (after[1] - y[1])
            h, after = part * h, (y[0] + part * (after[0] - y[0]), MELTS_K)
            whole, melts = True, t + h
        # The last step lands on the end, whatever the sum's last bits are.
        t = span if h == span - t else t + h
        y = after
        points.append((t, y[0], y[1]))
    return Run(tuple(points), melts)


@lru_cache(maxsize=512)
def luminance(t_k: float) -> float:
    """How bright a body at ``t_k`` looks (the CIE's ``Y`` of Planck's light), W/(m²·sr)."""
    return colour.tristimulus([spectral_radiance(nm * 1e-9, t_k) * 1e-9 for nm in colour.WAVELENGTHS_NM])[1]


def light_share(power_w: int, t_k: float) -> float:
    """The light at ``t_k``, the lamp's full light taken as 1."""
    return luminance(t_k) / luminance(steady_k(power_w))


def lit_s(setup: Setup, run: Run) -> float | None:
    """When the wire has 90 % of its light, s; none if it burns through first."""
    low, high = ROOM_K, steady_k(setup.power_w)
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        low, high = (mid, high) if light_share(setup.power_w, mid) < LIT else (low, mid)
    for (t0, k0, _), (t1, k1, _) in pairwise(run.points):
        if k0 < high <= k1:
            return t0 + (high - k0) / (k1 - k0) * (t1 - t0)
    return None


def wear(t_k: float, than_k: float) -> float:
    """How many times as fast tungsten evaporates at ``t_k`` as at ``than_k``."""
    return math.exp(VAPOUR_K * (1 / than_k - 1 / t_k))


def limit(setup: Setup) -> float:
    """The share of the diameter gone from which the thin place melts at this start."""
    low, high = 0.0, MOST_THINNER
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        there = Setup(setup.power_w, mid, setup.ramp_s, setup.start_k)
        low, high = (mid, high) if switch_on(there).melts_s is None else (low, mid)
    return low


def chart(setup: Setup) -> list[tuple[float, float, float]]:
    """For places ever thinner: the hottest at this start, never over the melting point,
    and in steady light, K."""
    out = []
    for k in range(CHART_POINTS):
        there = Setup(setup.power_w, k * CHART_STEP, setup.ramp_s, setup.start_k)
        out.append((there.thinner, max(spot for _, _, spot in switch_on(there).points), steady_spot_k(there)))
    return out


@dataclass(frozen=True)
class InrushFigures:
    cold_ohm: float
    hot_ohm: float
    #: The largest current on the way, and the one in steady light, A.
    peak_a: float
    steady_a: float
    steady_k: float
    spot_steady_k: float
    #: The thin place at its hottest, when, and the wire then.
    spot_peak_k: float
    spot_peak_s: float
    wire_then_k: float
    melts_s: float | None
    lit_s: float | None
    #: The part of the diameter that may be gone: at this start, and in steady light.
    limit: float
    steady_limit: float
    #: How many times as fast as the wire in steady light the thin place evaporates, at its hottest and in steady light.
    peak_wear: float
    steady_wear: float
    #: How long the thin place lasts in steady light, the wire's life taken as 1.
    life: float


def figures(setup: Setup) -> InrushFigures:
    """The page's numbers for ``setup``."""
    run = switch_on(setup)
    hot, spot = steady_k(setup.power_w), steady_spot_k(setup)
    peak = max(run.points, key=lambda point: point[2])
    closed = [p for p in run.points if run.melts_s is None or p[0] <= run.melts_s]
    steady_wear = wear(spot, hot)
    return InrushFigures(
        cold_ohm=cold_ohm(setup.power_w),
        hot_ohm=cold_ohm(setup.power_w) * _warmth(hot),
        peak_a=max(current_a(setup, t, wire) for t, wire, _ in closed),
        steady_a=current_a(setup, setup.ramp_s, hot),
        steady_k=hot,
        spot_steady_k=spot,
        spot_peak_k=peak[2],
        spot_peak_s=peak[0],
        wire_then_k=peak[1],
        melts_s=run.melts_s,
        lit_s=lit_s(setup, run),
        limit=limit(setup),
        steady_limit=steady_limit(setup.power_w),
        peak_wear=wear(peak[2], hot),
        steady_wear=steady_wear,
        life=(1 - setup.thinner) / steady_wear,
    )
