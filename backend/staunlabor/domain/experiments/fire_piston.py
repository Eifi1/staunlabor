"""Fire from air (the page ``piston``): a piston driven fast into a narrow
cylinder heats the air in it until a tuft of cotton at its tip catches fire.

A classic, not a museum's exhibit: the fire piston, or fire syringe, a tube
closed at one end and a piston with a tight seal. Wikipedia's "Fire piston":
"rapid and adiabatic compression", "a compression ratio of about 25 to 1", a
bore "about 0.25 inch (6–7 mm)" for tubes of 7.5 to 15 cm; "If this
compression is done too slowly the heat will dissipate to the surroundings".
The page shows the physics of the demonstration; it says nothing of how to
build one.

**Squeezed without loss** (:func:`adiabatic_k`, :func:`adiabatic_pa`,
:func:`adiabatic_work_j`). An ideal gas squeezed with no heat crossing its
wall keeps ``T·V^(γ−1)`` and ``p·V^γ`` constant (Wikipedia, "Adiabatic
process"), ``γ = 7/5`` for air's two-atom molecules (the same article; its
"Heat capacity ratio" table gives dry air 1.400 at 20 °C and 1.393 at
400 °C). Squeezed to ``1/r`` of its volume, the air reaches
``T₀·r^(γ−1)`` and ``p₀·r^γ``, and the hand has done
``p₀·V₀·(r^(γ−1) − 1)/(γ−1)`` of work on it (the article's work integral).
Squeezed slowly, with the wall keeping it at the room's temperature, it
would follow Boyle's law, ``p₀·r``, and take ``p₀·V₀·ln r``
(:func:`isothermal_pa`, :func:`isothermal_work_j`).

**The push** (:func:`share`). The piston moves at an even speed and covers
the stroke in ``t_s``: the volume falls from ``V₀`` to ``V₀/r`` along a
straight line in time, then the piston is held there as long again.

**The heat the wall takes** (:func:`time_constant_s`, derived). The air loses
heat to the cylinder, the piston's face and the closed end, all at the room's
temperature, by conduction. The model takes the slowest pattern of the heat
equation ``∂T/∂t = α∇²T`` (Wikipedia, "Thermal diffusivity") in a closed
cylinder of radius ``R`` and length ``ℓ`` with its walls held fixed,
``J₀(j₀₁·ρ/R)·sin(π·z/ℓ)``, which decays at ``j₀₁²/R² + π²/ℓ²`` times the
diffusivity (``j₀₁ ≈ 2.40483``, the first zero of ``J₀``, Wikipedia's
"Bessel function"), and lets all the air's heat drain at that rate: the
air's heat per volume ``ρ·c_v = p/((γ−1)·T)`` over the wall's pull
``k·(j₀₁²/R² + π²/ℓ²)`` is a time constant ``τ``, and the air cools by
``(T − T₀)/τ`` as Newton's law of cooling has it (Wikipedia, "Newton's law
of cooling": ``τ = C/(hA)``, "a simple first-order differential equation").
No source states this ``τ`` for a gas being squeezed; the page says it is
derived. The conductivity ``k`` of air at the air's temperature, read
linearly between the TPRC's values for standard air from 100 to 1500 K
(Wikipedia, "List of thermal conductivities", TPRC vol. 3, pp. 511–512),
does not depend on the density ("thermal conductivity is independent of
density for fixed temperature", Wikipedia, "Thermal conductivity and
resistivity", which adds that this holds "up to about 10 atmospheres"). So
squeezed air holds its heat longer: ``r`` times as much heat in each cubic
centimetre, drained no faster, while the column grows short and its ends
come close.

**The temperature** (:func:`run`). The first law for the air, ``n`` moles
held: ``dT/dt = −(γ−1)·T·(dV/dt)/V − (T − T₀)/τ`` and the work
``dW/dt = −p·dV/dt``, ``p = p₀·(V₀/V)·(T/T₀)``; classical Runge–Kutta in
equal steps, at least 480 over the stroke and none longer than a quarter of
the shortest time constant the push can reach (``τ`` is least where ``k``
is greatest, at the hottest the air can be, and where ``v·a + b/v`` is
greatest, at the stroke's start or end). The heat that went into the wall is
the work less what the air kept, ``W − n·c_v·(T − T₀)``.

**When it catches** (:data:`TINDERS`, :func:`least_ratio`,
:func:`slowest_s`). The page says the air is hot enough once its hottest is
the tinder's ignition temperature: cotton 455 °F (Wikipedia, "Fire piston":
"cotton fibers ignite at 455 °F (235 °C)"), paper 506 K (Oberlin College's
lecture demonstration 4B70.10, "The ignition temperature of paper is 506
K"), char cloth 349 °C (Wikipedia, "Char cloth": charcoal's autoignition
temperature "349–455 °C", the low end). The least squeeze that gets there
in a stroke of ``t_s``, and the slowest stroke that still does at ``r``, by
halving, on the assumption (tested) that the hottest grows with ``r`` and
falls with ``t_s``.

**The exhibit's piston** (:class:`Piston`). A bore of 6.5 mm (the middle of
Wikipedia's 6–7 mm), an air column of 10 cm, the room at 20 °C and
101 325 Pa; the push starts at 3:1 in a tenth of a second.

**What it leaves out.** Air stirred by the moving piston, which carries heat
to the wall faster than still air conducts it, and the first moments when
the air next to the wall cools before the rest (both make the real loss
larger: the page's slowest stroke is an upper bound). The tinder's own
warming: cotton must take up heat before it glows, and the air is that hot
only for a moment; this is why real fire pistons squeeze far more than the
model needs. A leaking seal, the piston slowing as the pressure builds, the
glass or metal warming, ``γ`` falling at the hottest (1.393 at 400 °C),
air above ten atmospheres no longer an ideal gas in its conduction, and the
burning itself.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass, replace

#: Air's ratio of heat capacities, two-atom molecules.
GAMMA = 7 / 5
#: The room's pressure, the standard atmosphere at the sea.
OUTSIDE_PA = 101_325.0
#: Naught degrees Celsius.
ZERO_C_K = 273.15
#: ``j₀₁``, the first zero of the Bessel function ``J₀``.
J01 = 2.404825557695773

#: Standard air's thermal conductivity, K and W/(m·K), TPRC vol. 3 pp. 511–512
#: as Wikipedia's "List of thermal conductivities" gives it.
AIR_W_M_K: tuple[tuple[float, float], ...] = (
    (100.0, 0.00922),
    (150.0, 0.01375),
    (200.0, 0.01810),
    (250.0, 0.02226),
    (300.0, 0.02614),
    (350.0, 0.02970),
    (400.0, 0.03305),
    (450.0, 0.03633),
    (500.0, 0.03951),
    (600.0, 0.0456),
    (700.0, 0.0513),
    (800.0, 0.0569),
    (900.0, 0.0625),
    (1000.0, 0.0672),
    (1100.0, 0.0717),
    (1200.0, 0.0759),
    (1300.0, 0.0797),
    (1400.0, 0.0835),
    (1500.0, 0.0870),
)


def fahrenheit_k(degrees_f: float) -> float:
    """Degrees Fahrenheit as kelvin."""
    return (degrees_f - 32) * 5 / 9 + ZERO_C_K


#: The tinders and their ignition temperatures, K: cotton's 455 °F, paper's
#: 506 K, char cloth's 349 °C.
TINDERS: tuple[tuple[str, float], ...] = (
    ("cotton", fahrenheit_k(455.0)),
    ("paper", 506.0),
    ("charcloth", ZERO_C_K + 349.0),
)
START_TINDER = "cotton"
WALLS = ("cools", "insulates")

#: The engine's bounds: the bore, the air column, the squeeze, the stroke's
#: time and the room's temperature.
LEAST_BORE_M = 0.003
MOST_BORE_M = 0.03
LEAST_LENGTH_M = 0.05
MOST_LENGTH_M = 0.5
MOST_RATIO = 40.0
FASTEST_S = 0.001
SLOWEST_S = 20.0
COLDEST_K = 223.15
WARMEST_K = 333.15
#: Samples kept over the stroke, and as many over the hold.
SAMPLES = 120
#: The fewest steps over a stroke, a multiple of ``SAMPLES``.
LEAST_STEPS = 480
#: The halvings of a search: the squeeze to 40/2⁴⁰, the stroke to 10⁻¹¹ of its logarithm.
HALVINGS = 40


@dataclass(frozen=True)
class Piston:
    #: d: the cylinder's bore.
    bore_m: float = 0.0065
    #: L: the air column before the push.
    length_m: float = 0.10
    #: r: how far the push squeezes it, V₀/V.
    ratio: float = 3.0
    #: t_s: how long the push takes.
    stroke_s: float = 0.1
    #: T₀: the room, the air at the start and the wall.
    room_k: float = 293.15
    #: Whether the wall takes the air's heat or, as an ideal, holds it in.
    wall: str = "cools"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.bore_m) and LEAST_BORE_M <= self.bore_m <= MOST_BORE_M):
            raise ValueError("the bore is 3 to 30 mm")
        if not (math.isfinite(self.length_m) and LEAST_LENGTH_M <= self.length_m <= MOST_LENGTH_M):
            raise ValueError("the air column is 5 to 50 cm long")
        if not (math.isfinite(self.ratio) and 1 <= self.ratio <= MOST_RATIO):
            raise ValueError(f"the push squeezes the air 1 to {MOST_RATIO:g} times")
        if not (math.isfinite(self.stroke_s) and FASTEST_S <= self.stroke_s <= SLOWEST_S):
            raise ValueError(f"a push takes {FASTEST_S:g} to {SLOWEST_S:g} s")
        if not (math.isfinite(self.room_k) and COLDEST_K <= self.room_k <= WARMEST_K):
            raise ValueError("the room is −50 to 60 °C")
        if self.wall not in WALLS:
            raise ValueError("the wall cools or insulates")


def ignition_k(tinder: str) -> float:
    """The tinder's ignition temperature, K."""
    for name, kelvin in TINDERS:
        if name == tinder:
            return kelvin
    raise ValueError(f"no tinder {tinder!r}")


def conductivity(t_k: float) -> float:
    """``k``: standard air's thermal conductivity at ``t_k``, W/(m·K), linear
    between the table's values."""
    if not (math.isfinite(t_k) and AIR_W_M_K[0][0] <= t_k <= AIR_W_M_K[-1][0]):
        raise ValueError("the table runs from 100 to 1500 K")
    for (t1, k1), (t2, k2) in itertools.pairwise(AIR_W_M_K):
        if t_k <= t2:
            return k1 + (k2 - k1) * (t_k - t1) / (t2 - t1)
    return AIR_W_M_K[-1][1]


def area_m2(p: Piston) -> float:
    """``A = π·d²/4``: the bore's cross-section."""
    return math.pi * p.bore_m**2 / 4


def volume_m3(p: Piston) -> float:
    """``V₀ = A·L``: the air before the push."""
    return area_m2(p) * p.length_m


def adiabatic_k(p: Piston) -> float:
    """``T₀·r^(γ−1)``: the air squeezed with no heat lost."""
    return p.room_k * p.ratio ** (GAMMA - 1)


def adiabatic_pa(p: Piston) -> float:
    """``p₀·r^γ``: its pressure."""
    return OUTSIDE_PA * p.ratio**GAMMA


def isothermal_pa(p: Piston) -> float:
    """``p₀·r``: the air squeezed at the room's temperature, Boyle's law."""
    return OUTSIDE_PA * p.ratio


def adiabatic_work_j(p: Piston) -> float:
    """``p₀·V₀·(r^(γ−1) − 1)/(γ−1)``: the work of a squeeze with no heat lost."""
    return OUTSIDE_PA * volume_m3(p) * (p.ratio ** (GAMMA - 1) - 1) / (GAMMA - 1)


def isothermal_work_j(p: Piston) -> float:
    """``p₀·V₀·ln r``: the work of a squeeze at the room's temperature."""
    return OUTSIDE_PA * volume_m3(p) * math.log(p.ratio)


def heat_capacity_j_k(p: Piston) -> float:
    """``n·c_v = p₀·V₀/((γ−1)·T₀)``: the heat the air takes a kelvin."""
    return OUTSIDE_PA * volume_m3(p) / ((GAMMA - 1) * p.room_k)


def share(p: Piston, t_s: float) -> float:
    """``V/V₀``: the volume left at ``t_s`` after the push began, ``1/r`` once
    it has ended."""
    if t_s >= p.stroke_s:
        return 1 / p.ratio
    return 1 - (1 - 1 / p.ratio) * max(0.0, t_s) / p.stroke_s


def _pulls(p: Piston) -> tuple[float, float]:
    """``a = j₀₁²/R²`` and ``b = π²/L²``: the wall's pull at the side and, over
    the share squared, at the ends."""
    return (J01 / (p.bore_m / 2)) ** 2, (math.pi / p.length_m) ** 2


def time_constant_s(p: Piston, v: float, t_k: float) -> float:
    """``τ = p/((γ−1)·T·k(T)·(j₀₁²/R² + π²/ℓ²))``, ``p/T = (p₀/T₀)/v``,
    ``ℓ = v·L``: how fast the wall drains the air's heat at share ``v`` and
    ``t_k`` (derived, as the module says)."""
    if not (math.isfinite(v) and 0 < v <= 1):
        raise ValueError("the share of the volume is more than naught and at most one")
    a, b = _pulls(p)
    return OUTSIDE_PA / p.room_k / (v * (GAMMA - 1) * conductivity(t_k) * (a + b / v**2))


def steps(p: Piston) -> int:
    """The steps over the stroke: at least :data:`LEAST_STEPS`, none longer than
    a quarter of the shortest time constant, a multiple of :data:`SAMPLES`."""
    if p.wall == "insulates":
        return LEAST_STEPS
    a, b = _pulls(p)
    pull = max(a + b, a / p.ratio + b * p.ratio)
    shortest = OUTSIDE_PA / p.room_k / ((GAMMA - 1) * conductivity(adiabatic_k(p)) * pull)
    wanted = max(LEAST_STEPS, math.ceil(p.stroke_s / (shortest / 4)))
    return SAMPLES * math.ceil(wanted / SAMPLES)


def _rates(p: Piston, t_s: float, temp_k: float, pushing: bool) -> tuple[float, float]:
    """``(dT/dt, dW/dt)`` at ``t_s``, the piston moving or held."""
    rate = (1 - 1 / p.ratio) / p.stroke_s if pushing else 0.0
    v = share(p, t_s) if pushing else 1 / p.ratio
    loss = 0.0 if p.wall == "insulates" else (temp_k - p.room_k) / time_constant_s(p, v, temp_k)
    squeeze = (GAMMA - 1) * temp_k * rate / v
    work = OUTSIDE_PA * volume_m3(p) * rate * temp_k / (p.room_k * v)
    return squeeze - loss, work


def _rk4(p: Piston, t_s: float, y: tuple[float, float], h: float, pushing: bool) -> tuple[float, float]:
    k1 = _rates(p, t_s, y[0], pushing)
    k2 = _rates(p, t_s + h / 2, y[0] + h / 2 * k1[0], pushing)
    k3 = _rates(p, t_s + h / 2, y[0] + h / 2 * k2[0], pushing)
    k4 = _rates(p, t_s + h, y[0] + h * k3[0], pushing)
    return (
        y[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
        y[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
    )


@dataclass(frozen=True)
class PistonRun:
    #: The samples: time from the push's start, the air's temperature, the work done so far.
    t_s: list[float]
    temp_k: list[float]
    work_j: list[float]
    #: The air's hottest, and its temperature and the work as the stroke ends.
    peak_k: float
    end_k: float
    end_work_j: float
    #: The steps over the stroke (as many again over the hold).
    steps: int


def _stroke(p: Piston, n: int) -> tuple[float, float, float, list[tuple[float, float, float]]]:
    """The stroke in ``n`` steps: the end's temperature and work, the hottest,
    and a sample every ``n/SAMPLES`` steps."""
    h, every = p.stroke_s / n, n // SAMPLES
    y = (p.room_k, 0.0)
    hottest = y[0]
    kept = [(0.0, y[0], y[1])]
    for i in range(n):
        y = _rk4(p, i * h, y, h, pushing=True)
        hottest = max(hottest, y[0])
        if (i + 1) % every == 0:
            kept.append(((i + 1) * h, y[0], y[1]))
    return y[0], y[1], hottest, kept


def peak_k(p: Piston) -> float:
    """The air's hottest during the push (the hold only cools it)."""
    return _stroke(p, steps(p))[2]


def run(p: Piston) -> PistonRun:
    """The push and the hold after it, as long again, sampled."""
    n = steps(p)
    end_k, end_work, hottest, kept = _stroke(p, n)
    h, every = p.stroke_s / n, n // SAMPLES
    y = (end_k, end_work)
    for i in range(n):
        y = _rk4(p, p.stroke_s + i * h, y, h, pushing=False)
        if (i + 1) % every == 0:
            kept.append((p.stroke_s + (i + 1) * h, y[0], y[1]))
    return PistonRun(
        t_s=[s[0] for s in kept],
        temp_k=[s[1] for s in kept],
        work_j=[s[2] for s in kept],
        peak_k=hottest,
        end_k=end_k,
        end_work_j=end_work,
        steps=n,
    )


def _check_ignition(kelvin: float) -> None:
    if not (math.isfinite(kelvin) and kelvin > 0):
        raise ValueError("an ignition temperature is above naught kelvin")


def least_ratio(p: Piston, ignition: float) -> float | None:
    """The least squeeze whose push of ``p.stroke_s`` makes the air at least
    ``ignition`` K; ``None`` where even :data:`MOST_RATIO` does not."""
    _check_ignition(ignition)
    if p.room_k >= ignition:
        return 1.0
    if peak_k(replace(p, ratio=MOST_RATIO)) < ignition:
        return None
    lo, hi = 1.0, MOST_RATIO
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if peak_k(replace(p, ratio=mid)) >= ignition:
            hi = mid
        else:
            lo = mid
    return hi


def slowest_s(p: Piston, ignition: float) -> float | None:
    """The slowest push that still makes the air at ``p.ratio`` at least
    ``ignition`` K; ``None`` where even the fastest does not, :data:`SLOWEST_S`
    where even the slowest does."""
    _check_ignition(ignition)
    if peak_k(replace(p, stroke_s=FASTEST_S)) < ignition:
        return None
    if peak_k(replace(p, stroke_s=SLOWEST_S)) >= ignition:
        return SLOWEST_S
    lo, hi = math.log(FASTEST_S), math.log(SLOWEST_S)
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if peak_k(replace(p, stroke_s=math.exp(mid))) >= ignition:
            lo = mid
        else:
            hi = mid
    return math.exp(lo)


@dataclass(frozen=True)
class PistonFigures:
    #: The air's hottest and its temperature as the stroke ends; without loss.
    peak_k: float
    end_k: float
    adiabatic_k: float
    #: The tinder's ignition temperature, and whether the air reaches it.
    ignition_k: float
    lights: bool
    #: The pressure as the stroke ends; without loss; at the room's temperature.
    end_pa: float
    adiabatic_pa: float
    isothermal_pa: float
    #: The push on the piston as the stroke ends, over the room's pressure behind it.
    force_n: float
    #: The work done; without loss; at the room's temperature.
    work_j: float
    adiabatic_work_j: float
    isothermal_work_j: float
    #: Of the work: what the air keeps as it ends, and what went into the wall.
    kept_j: float
    lost_j: float
    #: The time constant at the start and as the stroke ends.
    start_tau_s: float
    end_tau_s: float
    #: The least squeeze for the tinder at this stroke, and without loss.
    least_ratio: float | None
    adiabatic_ratio: float
    #: The slowest stroke for the tinder at this squeeze.
    slowest_s: float | None
    #: V₀, the air before the push.
    volume_m3: float


def figures(p: Piston, tinder: str) -> PistonFigures:
    """The page's numbers for the push ``p`` and the tinder ``tinder``."""
    hot = ignition_k(tinder)
    end_k, work, hottest, _ = _stroke(p, steps(p))
    end_pa = OUTSIDE_PA * p.ratio * end_k / p.room_k
    kept = heat_capacity_j_k(p) * (end_k - p.room_k)
    return PistonFigures(
        peak_k=hottest,
        end_k=end_k,
        adiabatic_k=adiabatic_k(p),
        ignition_k=hot,
        lights=hottest >= hot,
        end_pa=end_pa,
        adiabatic_pa=adiabatic_pa(p),
        isothermal_pa=isothermal_pa(p),
        force_n=(end_pa - OUTSIDE_PA) * area_m2(p),
        work_j=work,
        adiabatic_work_j=adiabatic_work_j(p),
        isothermal_work_j=isothermal_work_j(p),
        kept_j=kept,
        lost_j=work - kept,
        start_tau_s=time_constant_s(p, 1.0, p.room_k),
        end_tau_s=time_constant_s(p, 1 / p.ratio, end_k),
        least_ratio=least_ratio(p, hot),
        adiabatic_ratio=(hot / p.room_k) ** (1 / (GAMMA - 1)),
        slowest_s=slowest_s(p, hot),
        volume_m3=volume_m3(p),
    )
