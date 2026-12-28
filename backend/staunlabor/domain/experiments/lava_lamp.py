"""The lamp in which wax rises and sinks (the page ``lavalamp``): three balls of heavy wax in water that is hot at the foot and cooler at the top.

**Two densities.** Water's is Kell's formula (1975, as F. E. Jones and G. L. Harris print it, *J. Res. NIST* 97 (1992) 335; 0 to 150 °C;
:func:`water_kg_m3`). The wax is liquid octadecane, a paraffin whose properties are known (M. Faden and others, *Materials* 12 (2019) 2974:
``979.826 − 0.674·T``, T in kelvin), with a share ``h`` of its weight of carbon tetrachloride, the heavy liquid of the lamp's patent (US 3 387 396,
1968): relative density 1.59 at 20 °C (International Chemical Safety Card 0024), expanding by 0.00122 a kelvin (The Engineering ToolBox).
The two volumes add (:func:`wax_kg_m3`). Wax expands about twice as much as water, so there is one temperature at which both weigh the same
(:func:`even_c`): cooler wax sinks, warmer wax floats.

**A ball of wax** of radius ``R`` keeps its shape and has one temperature ``T``, its mean. The water around it at height ``z`` is
``T_w = T_f − D·z/H``. Heat passes the water's film, ``Nu = 2 + 0.6·√Re·∛Pr`` (Ranz and Marshall, Wikipedia, "Sherwood number"), and the wax,
whose mean lags its surface by ``q·R/(5k)``, as in any ball that warms steadily: ``dT/dt = (T_w − T)/τ``, ``τ = ρ·c·R/3·(1/h + R/(5k))``.
It is driven by its weight against the displaced water's, ``g·(ρ_w(T_w) − ρ(T))``, and held back by the drag of Schiller and Naumann (Wikipedia,
"Settling"); half the displaced water's mass moves along (Wikipedia, "Added mass").

**The run** (:func:`step`) goes in steps of a twentieth of a second: the temperature by its exponential towards the water's, then the speed with
the drag taken at the step's end, so no step overshoots. :func:`cycle_of` starts where a ball leaves the foot: at that moment its temperature is
fixed (it weighs as much as the water at the foot), so one round is all rounds; the rests, in water of one temperature, are taken in closed form.

Ranz and Marshall's formula is given for ``Re < 200``; the middle ball, on its way, comes to about 2000. It matters little: with ``Re`` capped at 200
in it, a round is longer by less than a second.

**Assumed here:** that the water beside a resting ball is still (``Nu = 2``): in a real lamp it begins to flow, and by Churchill's formula for a sphere
the waits would be a good 40 % shorter; the water's even fall of temperature from foot to top, the three balls' sizes, 20 cm of way; that the balls take no notice of
one another and are balls; the liquids' other properties at 50 °C; that mixed volumes, heats and conductivities add up.

**What it leaves out.** The wax that hangs together at the foot, draws out into columns and pinches off; the surface tension, which decides how
large a blob is, and the wire coil that lets blobs merge again; the water's own circulation; the bulb and the time the lamp takes to warm up (the wax of
the lamp is solid when cold; octadecane melts at 28 °C, its mixture with the heavy liquid lower). What the wax of today's lamps is made of is the makers' secret.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
KELVIN = 273.15
#: Kell's formula: the numerator's six coefficients and the denominator's one.
#: Jones and Harris print the last as 16.897850e-3, two digits changed over: only 16.87985e-3 gives their own table and NIST's WebBook.
KELL = (999.83952, 16.945176, -7.9870401e-3, -46.170461e-6, 105.56302e-9, -280.54253e-12)
KELL_UNDER = 16.87985e-3
#: Liquid octadecane: density kg/m³ at 0 K of the straight line, and its fall a kelvin.
WAX_KG_M3 = 979.826
WAX_FALL = 0.674
#: Carbon tetrachloride: density kg/m³ at 20 °C, its expansion 1/K.
HEAVY_KG_M3 = 1590.0
HEAVY_PER_K = 0.00122
HEAVY_AT_C = 20.0
#: Octadecane and carbon tetrachloride near 50 °C: heat capacity J/(kg·K), conductivity W/(m·K).
WAX_J_KG_K = 2285.0
WAX_W_M_K = 0.145
HEAVY_J_KG_K = 862.0
HEAVY_W_M_K = 0.0997
#: Water at 50 °C: density kg/m³, viscosity Pa·s, conductivity W/(m·K), Prandtl's number.
WATER_KG_M3 = 988.0
WATER_PA_S = 0.547e-3
WATER_W_M_K = 0.641
WATER_PRANDTL = 3.55

#: The way from the foot to the top, m, and the three balls' radii, m.
WAY_M = 0.2
RADII_M = (0.007, 0.010, 0.014)
#: A step, s; the longest way up or down followed, s; how often a bracket is halved.
DT_S = 0.05
LONGEST_S = 1200.0
HALVINGS = 60
#: Schiller and Naumann's drag up to this Reynolds number, a steady coefficient above.
RE_STEADY = 1000.0

#: From what melted octadecane was measured at, 28 to 68 °C.
FOOT_C = (48.0, 68.0)
DROP_K = (0.0, 20.0)
HEAVY_PCT = (43.0, 47.0)


@dataclass(frozen=True)
class Setup:
    """The water at the foot, °C, how much cooler it is at the top, K, and the heavy liquid's share of the wax's weight, %."""

    foot_c: float = 56.0
    drop_k: float = 15.0
    heavy_pct: float = 45.4

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the water at the foot, °C,", self.foot_c, FOOT_C),
            ("the drop to the top, K,", self.drop_k, DROP_K),
            ("the heavy liquid, %,", self.heavy_pct, HEAVY_PCT),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Ball:
    """A ball of wax: its height above the foot, m, its speed upwards, m/s, its temperature, °C."""

    z_m: float
    v_m_s: float
    wax_c: float


@dataclass(frozen=True)
class Cycle:
    """One round of a ball, s: warming at the foot, on the way up, cooling at the top, on the way down; the temperatures, °C, at which it
    leaves the foot and the top."""

    warm_s: float
    rise_s: float
    cool_s: float
    sink_s: float
    leaves_foot_c: float
    leaves_top_c: float


@dataclass(frozen=True)
class LampFigures:
    """The temperature at which wax and water weigh the same, °C; what the wax weighs more than the water at the
    foot and at the top once it is as warm as the water there, kg/m³; what the wax does (it ``lies`` at the foot, ``goes`` up and down, ``floats`` at the top); each ball's round,
    if it has one."""

    even_c: float
    foot_excess: float
    top_excess: float
    state: str
    cycles: tuple[Cycle | None, ...]


def water_kg_m3(temp_c: float) -> float:
    """Water's density, Kell's formula."""
    over = 0.0
    for a in reversed(KELL):
        over = over * temp_c + a
    return over / (1 + KELL_UNDER * temp_c)


def wax_kg_m3(heavy_pct: float, temp_c: float) -> float:
    """The mixture's density: the volumes of its two liquids add."""
    share = heavy_pct / 100
    light = WAX_KG_M3 - WAX_FALL * (temp_c + KELVIN)
    heavy = HEAVY_KG_M3 / (1 + HEAVY_PER_K * (temp_c - HEAVY_AT_C))
    return 1 / ((1 - share) / light + share / heavy)


def _halved(heavy_pct: float, water: float | None, low: float, high: float) -> float:
    """Where the wax, heavier at ``low`` and lighter at ``high``, weighs as much as the water: ``water`` kg/m³, or water as warm as itself."""
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if wax_kg_m3(heavy_pct, mid) > (water_kg_m3(mid) if water is None else water):
            low = mid
        else:
            high = mid
    return (low + high) / 2


#: Where the balance is looked for, °C: for every share the page allows it lies between.
LOOKED_C = (20.0, 80.0)


def even_c(heavy_pct: float) -> float:
    """The temperature at which wax and water, equally warm, weigh the same, °C."""
    return _halved(heavy_pct, None, *LOOKED_C)


def lag_s(heavy_pct: float, radius_m: float, speed_m_s: float) -> float:
    """``τ``: how long a ball takes to come within 1/e of the water's temperature, moving at ``speed_m_s``."""
    share = heavy_pct / 100
    heat = (1 - share) * WAX_J_KG_K + share * HEAVY_J_KG_K
    conducts = (1 - share) * WAX_W_M_K + share * HEAVY_W_M_K
    re = 2 * radius_m * abs(speed_m_s) * WATER_KG_M3 / WATER_PA_S
    nusselt = 2 + 0.6 * math.sqrt(re) * WATER_PRANDTL ** (1 / 3)
    film = 2 * radius_m / (nusselt * WATER_W_M_K)
    return WATER_KG_M3 * heat * radius_m / 3 * (film + radius_m / (5 * conducts))


def water_at_c(s: Setup, z_m: float) -> float:
    """The water's temperature at a height."""
    return s.foot_c - s.drop_k * z_m / WAY_M


def step(s: Setup, radius_m: float, ball: Ball) -> Ball:
    """The ball a twentieth of a second later."""
    around = water_at_c(s, ball.z_m)
    wax_c = around + (ball.wax_c - around) * math.exp(-DT_S / lag_s(s.heavy_pct, radius_m, ball.v_m_s))
    water = water_kg_m3(around)
    wax = wax_kg_m3(s.heavy_pct, wax_c)
    moved = wax + water / 2
    re = 2 * radius_m * abs(ball.v_m_s) * WATER_KG_M3 / WATER_PA_S
    over_stokes = 1 + 0.15 * min(re, RE_STEADY) ** 0.687
    if re > RE_STEADY:
        over_stokes *= re / RE_STEADY
    held = 4.5 * WATER_PA_S * over_stokes / (radius_m * radius_m * moved)
    v = (ball.v_m_s + DT_S * G_M_S2 * (water - wax) / moved) / (1 + DT_S * held)
    z = ball.z_m + DT_S * v
    if z <= 0:
        return Ball(0.0, 0.0, wax_c)
    if z >= WAY_M:
        return Ball(WAY_M, 0.0, wax_c)
    return Ball(z, v, wax_c)


def _way(s: Setup, radius_m: float, ball: Ball, to_m: float) -> tuple[Ball, float]:
    """The ball from where it lets go to the lamp's other end, and the time, s. A ball that turns round on the way
    (the smallest, where the lamp is almost too cool or too warm) waits and starts again within that time."""
    steps = 0
    while steps * DT_S < LONGEST_S:
        ball = step(s, radius_m, ball)
        steps += 1
        if ball.z_m == to_m:
            break
    return ball, steps * DT_S


def cycle_of(s: Setup, radius_m: float) -> Cycle | None:
    """One round, from the foot to the foot; ``None`` for a ball that keeps turning round on the way. Asked only where the balance lies between
    top and foot."""
    top_c = s.foot_c - s.drop_k
    lets_go = _halved(s.heavy_pct, water_kg_m3(s.foot_c), top_c, s.foot_c)
    turns = _halved(s.heavy_pct, water_kg_m3(top_c), top_c, s.foot_c)
    rests = lag_s(s.heavy_pct, radius_m, 0.0)
    up, rise_s = _way(s, radius_m, Ball(0.0, 0.0, lets_go), WAY_M)
    if up.z_m < WAY_M:
        return None
    cool_s = max(0.0, rests * math.log((up.wax_c - top_c) / (turns - top_c)))
    down, sink_s = _way(s, radius_m, Ball(WAY_M, 0.0, min(turns, up.wax_c)), 0.0)
    if down.z_m > 0:
        return None
    warm_s = max(0.0, rests * math.log((s.foot_c - down.wax_c) / (s.foot_c - lets_go)))
    return Cycle(warm_s, rise_s, cool_s, sink_s, lets_go, turns)


def figures(s: Setup) -> LampFigures:
    """All the page states about a lamp."""
    even = even_c(s.heavy_pct)
    top_c = s.foot_c - s.drop_k
    foot = wax_kg_m3(s.heavy_pct, s.foot_c) - water_kg_m3(s.foot_c)
    top = wax_kg_m3(s.heavy_pct, top_c) - water_kg_m3(top_c)
    state = "lies" if foot >= 0 else "floats" if top <= 0 else "goes"
    cycles = tuple(cycle_of(s, radius) if state == "goes" else None for radius in RADII_M)
    return LampFigures(even, foot, top, state, cycles)
