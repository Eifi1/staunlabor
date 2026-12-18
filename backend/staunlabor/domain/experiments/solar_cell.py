"""Solar cells in a row: a lamp shines on four silicon cells in series, and
their current turns a little motor. Cover one cell, and the whole row stops.

The exhibit hangs elements on a mobile, each with a solar cell and a motor; a
lamp on a cell turns its element. Here four cells stand in a row on one
element, wired in series to its motor, and the visitor moves the lamp, covers
cells with a card and switches bypass diodes in.

**The cell** (:func:`cell_v`, :func:`cell_i`): the single-diode model with a
series and a shunt resistance (PVEducation, "Impact of Both Series and Shunt
Resistance"; Wikipedia, "Theory of solar cells"),
``I = I_L − I_0·(exp((V + I·R_s)/(n·V_T)) − 1) − (V + I·R_s)/R_sh``, solved
in closed form with Lambert's ``W`` both ways round, the voltage at a current
and the current at a voltage, as "Theory of solar cells" writes them. ``W`` of
a number too large for a float (``e^1337`` in the sun) is found from
its logarithm, ``w + ln w = L``, by Newton's method (:func:`lambert_w_exp`).
A commercial silicon cell per square centimetre, from PVEducation: 35 mA at one
sun (commercial cells "between about 28 mA/cm2 and 35 mA/cm2"), ``J_0`` =
10⁻¹² A/cm² (its shunt page's example), 1.3 Ω·cm² in series ("up to 1.3
Ωcm2 for commercial solar cells") and 1000 Ω·cm² in parallel ("1000 Ωcm2 for
commercial solar cells"), ideality 1, ``kT/q`` = 25.85 mV ("At 300K"). Each cell
is 10 cm² (assumed, 2.5 × 4 cm). Its light current grows with the light
("Isc from a solar cell is directly dependant on the light intensity") and with
the share of it left uncovered; a covered part gets nothing (assumed: the card
lets no light through).

**The row** (:func:`row_v`): in series every cell carries the same current and
the voltages add (PVEducation, "Mismatch for Cells Connected in series": "the
current through the two cells is the same. The total voltage produced is the
sum of the individual cell voltages."). A covered cell asked for more than its
light current is driven backwards, its voltage set by its shunt, and takes in
power: "the extra current-generating capability of the good cells is ...
dissipated in the poor cell", the hot spot ("Hot Spot Heating"). **A bypass
diode** across a cell caps that at "about a single diode
drop" ("Bypass Diodes"): taken as an ideal diode behind a fixed forward voltage
(Wikipedia, "Diode modelling": "Ideal diode in series with voltage source"),
0.4 V, a Schottky diode's (assumed, within Wikipedia's "150–450 mV").

**The light** (:func:`irradiance_w_m2`). The sun's 1000 W/m², one sun
("1 sun corresponds to standard illumination at AM1.5, or 1 kW/m2",
"Effect of Light Intensity"); or a 50 W halogen spot whose beam is 36° wide,
of whose power 30 % reaches the cells in the beam as light they use as they use
sunlight (all three assumed): ``E = η·P/(Ω·d²)``, the beam's solid angle
``Ω = 2π(1 − cos θ)`` (Wikipedia, "Solid angle"), falling with the square of the
distance ("Inverse-square law"). One sun at 22.1 cm.

**The motor** (:data:`MOTOR`, ``dc_machine.py``): ``k`` = 4 mV·s, a 4 Ω winding,
0.2 mN·m of friction; its load, the element's air and gear, a torque ``b·ω`` with
``b`` = 4 µN·m·s (all assumed for a small motor; air would grow with the square of
the speed). Turning steadily, ``k·I − τ_f = b·ω``, and ``V = k·ω + I·R``: the
motor's line in the current–voltage plane, a resistance ``R`` while it stands,
``R + k²/b`` once it turns. The row and the motor meet where the line crosses the
row's curve (:func:`operating_point`), found by halving. The motor starts once
``k·I`` beats the friction: 50 mA, which the uncovered row gives above
144 W/m² (:func:`start_w_m2`), the lamp within 58.1 cm.

**What it shows** (the lamp at 30 cm, 542 W/m²). A lit cell gives 0.611 V open
and 189 mA short-circuited; the row drives the motor with 186 mA at 1.29 V, at
1301 rpm. A quarter of one cell covered, 942 rpm; half of it, 530 rpm; nine
tenths, the motor stands; covered whole, the row gives 17.5 mA, and the covered
cell is driven to −1.75 V. With bypass diodes the motor never drops below
1152 rpm however much of one cell is covered, the diode carrying what the cell
cannot. In the sun 2334 rpm. A cell
at one sun: 0.627 V, 350 mA, a fill factor of 0.757, 16.6 % efficient, about half
of silicon's ceiling of about 32 % (Wikipedia, "Shockley–Queisser limit").

**What it leaves out.** The cells' temperature (``V_oc`` falls as they warm,
about 2 mV a kelvin); the lamp's spectrum beyond its assumed share, and light
falling unevenly over a cell; the second diode of a two-diode model; a cell's
breakdown in reverse, far past the row's few volts; a real diode's knee; the
motor's inductance, its inertia (it is drawn at its steady speed) and a
starting friction above the running one.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.dc_machine import DcMachine, motor_current_a, motor_shaft_nm, motor_v

#: kT/q at 300 K, V, and the cells' ideality factor.
THERMAL_V = 0.02585
IDEALITY = 1.0
#: One sun, W/m².
SUN_W_M2 = 1000.0
#: A commercial silicon cell per cm²: its current at one sun and its dark
#: saturation current, A/cm²; its series and shunt resistance, Ω·cm².
JSC_A_CM2 = 0.035
J0_A_CM2 = 1e-12
RS_OHM_CM2 = 1.3
RSH_OHM_CM2 = 1000.0
#: Each cell's area, cm², and the cells in the row.
CELL_CM2 = 10.0
CELLS = 4
#: A bypass diode's forward voltage, V.
BYPASS_V = 0.4
#: The lamp: its power, W; its beam's full angle, degrees; the share of its
#: power that reaches the cells as light they use as sunlight.
LAMP_W = 50.0
BEAM_DEG = 36.0
USABLE = 0.3
#: The lamp's distances on the page, m.
NEAREST_M = 0.25
FARTHEST_M = 1.0
#: The motor and its load's drag, N·m·s.
MOTOR = DcMachine(k_v_s=0.004, resistance_ohm=4.0, friction_nm=2e-4)
DRAG_NM_S = 4e-6
#: Silicon's efficiency ceiling, the Shockley–Queisser limit at its band gap.
SILICON_LIMIT = 0.32
#: The points sampled along the row's curve for its best power.
BEST_SAMPLES = 200
#: The page's start: the lamp at 30 cm, nothing covered, no bypass diodes.
START_SOURCE = "lamp"
START_DISTANCE_M = 0.3

#: Each cell's light current at one sun, its dark saturation current, A; its
#: series and shunt resistance, Ω.
FULL_A = JSC_A_CM2 * CELL_CM2
DARK_A = J0_A_CM2 * CELL_CM2
SERIES_OHM = RS_OHM_CM2 / CELL_CM2
SHUNT_OHM = RSH_OHM_CM2 / CELL_CM2


def _knee_v() -> float:
    """``n·V_T``: the voltage that multiplies the diode's current by e."""
    return IDEALITY * THERMAL_V


def lambert_w_exp(log_x: float) -> float:
    """``W(e^L)``, the principal branch of Lambert's W at ``e^L``, for any finite
    ``L``: ``w`` with ``w + ln w = L``. Newton's method in ``u = ln w`` on
    ``e^u + u − L``, increasing and convex, from a start right of the root, so
    every step goes left and none overshoots; it stops where a step no longer
    moves ``u`` left."""
    if not math.isfinite(log_x):
        raise ValueError("W's argument is a finite logarithm")
    u = log_x if log_x < 1 else math.log(log_x)
    for _ in range(100):
        eu = math.exp(u)
        nxt = u - (eu + u - log_x) / (eu + 1)
        if not nxt < u:
            break
        u = nxt
    return math.exp(u)


def _light(light_a: float) -> None:
    if not (math.isfinite(light_a) and light_a >= 0):
        raise ValueError("a cell's light current is naught or more")


def _current(current_a: float) -> None:
    if not (math.isfinite(current_a) and current_a >= 0):
        raise ValueError("the row's current flows forwards, naught or more")


def _cell(light_a: float, current_a: float) -> tuple[float, float]:
    """The voltage of a cell carrying ``current_a`` and its slope ``dV/dI``:
    ``V = (I_L + I_0)·R_sh − I·(R_s + R_sh) − n·V_T·W((I_0·R_sh/n·V_T)·
    exp((I_L + I_0 − I)·R_sh/n·V_T))``, and ``dV/dI = −R_sh/(1 + W) − R_s``. A
    dark cell carrying nothing has no voltage; the formula's two large terms
    would leave a rounding's worth."""
    _light(light_a)
    _current(current_a)
    a = _knee_v()
    w = lambert_w_exp(math.log(DARK_A * SHUNT_OHM / a) + (light_a + DARK_A - current_a) * SHUNT_OHM / a)
    if light_a == 0 and current_a == 0:
        volts = 0.0
    else:
        volts = (light_a + DARK_A) * SHUNT_OHM - current_a * (SERIES_OHM + SHUNT_OHM) - a * w
    return volts, -SHUNT_OHM / (1 + w) - SERIES_OHM


def cell_v(light_a: float, current_a: float) -> float:
    """The voltage of a cell with light current ``light_a`` carrying
    ``current_a``: below naught where the current is more than its light gives."""
    return _cell(light_a, current_a)[0]


def cell_i(light_a: float, volts: float) -> float:
    """The current a cell gives at ``volts``: ``I = ((I_L + I_0) − V/R_sh)/r −
    (n·V_T/R_s)·W((I_0·R_s/(n·V_T·r))·exp(V/(n·V_T)·(1 − R_s/(R_s + R_sh)) +
    (I_L + I_0)·R_s/(n·V_T·r)))``, ``r = 1 + R_s/R_sh``. A dark cell at naught
    volts gives nothing."""
    _light(light_a)
    if not math.isfinite(volts):
        raise ValueError("a voltage is a finite number")
    if light_a == 0 and volts == 0:
        return 0.0
    a = _knee_v()
    r = 1 + SERIES_OHM / SHUNT_OHM
    log_x = (
        math.log(DARK_A * SERIES_OHM / (a * r))
        + volts / a * (1 - SERIES_OHM / (SERIES_OHM + SHUNT_OHM))
        + (light_a + DARK_A) * SERIES_OHM / (a * r)
    )
    return ((light_a + DARK_A) - volts / SHUNT_OHM) / r - a / SERIES_OHM * lambert_w_exp(log_x)


def _pair(light_a: float, current_a: float, bypass: bool) -> tuple[float, float]:
    volts, slope = _cell(light_a, current_a)
    return (-BYPASS_V, 0.0) if bypass and volts < -BYPASS_V else (volts, slope)


def _lights(lights: Sequence[float]) -> None:
    if not lights:
        raise ValueError("a row has a cell or more")
    for light in lights:
        _light(light)


def _row(lights: Sequence[float], current_a: float, bypass: bool) -> tuple[float, float]:
    pairs = [_pair(light, current_a, bypass) for light in lights]
    return sum(v for v, _ in pairs), sum(s for _, s in pairs)


def row_v(lights: Sequence[float], current_a: float, bypass: bool) -> float:
    """The row's voltage at ``current_a``: its cells' (and diodes') voltages added."""
    _lights(lights)
    return _row(lights, current_a, bypass)[0]


def _ceiling(lights: Sequence[float]) -> float:
    """A current at which every cell is driven backwards, so the row's voltage is
    below naught: a milliampere past the brightest cell's light current."""
    return max(lights) + DARK_A + 1e-3


def _halve(falling: Callable[[float], float], lo: float, hi: float) -> float:
    """The root of a falling function between ``lo``, where it is above naught,
    and ``hi``, where it is not: halving until the bracket cannot shrink."""
    for _ in range(200):
        mid = 0.5 * (lo + hi)
        if mid <= lo or mid >= hi:
            break
        if falling(mid) > 0:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def row_short_a(lights: Sequence[float], bypass: bool) -> float:
    """The row's current short-circuited, where its voltages add to naught."""
    _lights(lights)
    if _row(lights, 0.0, bypass)[0] <= 0:
        return 0.0
    return _halve(lambda i: _row(lights, i, bypass)[0], 0.0, _ceiling(lights))


@dataclass(frozen=True)
class Best:
    """The most power the row gives, and where on its curve."""

    power_w: float
    current_a: float
    volts: float


def best_point(lights: Sequence[float], bypass: bool) -> Best:
    """The row's maximum power point: the best of :data:`BEST_SAMPLES` points
    along its curve, then the root of ``d(I·V)/dI = V + I·dV/dI`` beside it,
    halved. A row with bypass diodes and a covered cell can have two humps; the
    samples find the higher."""
    short = row_short_a(lights, bypass)
    if short == 0:
        return Best(power_w=0.0, current_a=0.0, volts=0.0)
    samples = [short * k / BEST_SAMPLES for k in range(BEST_SAMPLES + 1)]
    powers = [i * _row(lights, i, bypass)[0] for i in samples]
    top = max(range(len(powers)), key=powers.__getitem__)
    lo, hi = samples[max(0, top - 1)], samples[min(BEST_SAMPLES, top + 1)]

    def rising(i: float) -> float:
        volts, slope = _row(lights, i, bypass)
        return volts + i * slope

    current = hi if rising(hi) > 0 else _halve(rising, lo, hi)
    volts = _row(lights, current, bypass)[0]
    return Best(power_w=current * volts, current_a=current, volts=volts)


def beam_sr() -> float:
    """The lamp's beam as a solid angle: ``Ω = 2π(1 − cos θ)``, θ half its width."""
    return 2 * math.pi * (1 - math.cos(math.radians(BEAM_DEG / 2)))


def lamp_w_m2(distance_m: float) -> float:
    """``E = η·P/(Ω·d²)``: the lamp's usable light on the cells at ``distance_m``."""
    if not (math.isfinite(distance_m) and NEAREST_M <= distance_m <= FARTHEST_M):
        raise ValueError(f"the lamp stands {NEAREST_M * 100:g} to {FARTHEST_M * 100:g} cm from the cells")
    return USABLE * LAMP_W / (beam_sr() * distance_m**2)


def irradiance_w_m2(source: str, distance_m: float) -> float:
    """The light on the row: the sun's one sun, or the lamp's at ``distance_m``."""
    if source == "sun":
        return SUN_W_M2
    if source == "lamp":
        return lamp_w_m2(distance_m)
    raise ValueError("the light is the lamp's or the sun's")


def light_a(irradiance: float, cover: float) -> float:
    """``I_L = J_sc·A·E/(1000 W/m²)·(1 − c)``: a cell's light current under
    ``irradiance`` W/m² with the share ``cover`` of it covered."""
    if not (math.isfinite(irradiance) and irradiance >= 0):
        raise ValueError("the light is naught or more")
    if not (math.isfinite(cover) and 0 <= cover <= 1):
        raise ValueError("a cover takes 0 to 100 % of a cell")
    return FULL_A * irradiance / SUN_W_M2 * (1 - cover)


def need_a() -> float:
    """``I = τ_f/k``: the current at which the motor's torque beats its friction."""
    return MOTOR.friction_nm / MOTOR.k_v_s


def motor_speed_rad_s(current_a: float) -> float:
    """``ω = (k·I − τ_f)/b``: the motor's steady speed against its load's drag;
    naught while the friction holds it."""
    torque = motor_shaft_nm(MOTOR, current_a)
    return torque / DRAG_NM_S if torque > 0 else 0.0


def motor_line_v(current_a: float) -> float:
    """``V = k·ω + I·R`` at the steady speed for ``current_a``: the motor's line,
    ``I·R`` while it stands."""
    _current(current_a)
    return motor_v(MOTOR, motor_speed_rad_s(current_a), current_a)


@dataclass(frozen=True)
class CellState:
    #: Its light current, its voltage, the current through the cell itself and
    #: through its bypass diode, and the power it takes in (naught while it gives).
    light_a: float
    volts: float
    current_a: float
    bypass_a: float
    heat_w: float


def _state(light: float, current: float, bypass: bool) -> CellState:
    volts = cell_v(light, current)
    if bypass and volts < -BYPASS_V:
        through = cell_i(light, -BYPASS_V)
        return CellState(light, -BYPASS_V, through, current - through, BYPASS_V * through)
    return CellState(light, volts, current, 0.0, max(0.0, -volts * current))


@dataclass(frozen=True)
class MotorPoint:
    #: Where the row and the motor meet: the current through the motor
    #: (``(V − k·ω)/R``), the voltage, the motor's speed, whether it turns, the
    #: power into it.
    current_a: float
    volts: float
    speed_rpm: float
    turns: bool
    power_w: float
    cells: tuple[CellState, ...]


def operating_point(lights: Sequence[float], bypass: bool) -> MotorPoint:
    """The row on the motor: the current where the row's voltage meets the
    motor's line, halved; each cell's state there."""
    _lights(lights)
    if _row(lights, 0.0, bypass)[0] <= 0:
        current = 0.0
    else:
        current = _halve(lambda i: _row(lights, i, bypass)[0] - motor_line_v(i), 0.0, _ceiling(lights))
    speed = motor_speed_rad_s(current)
    volts = _row(lights, current, bypass)[0]
    drawn = motor_current_a(MOTOR, volts, speed)
    return MotorPoint(
        current_a=drawn,
        volts=volts,
        speed_rpm=speed * 60 / (2 * math.pi),
        turns=speed > 0,
        power_w=drawn * volts,
        cells=tuple(_state(light, current, bypass) for light in lights),
    )


def start_w_m2() -> float:
    """The least light on the uncovered row at which the motor starts: standing
    still it is a resistance, the row's current crosses ``V = I·R`` at
    ``I = τ_f/k``, each cell at ``I·R/N``; the cell's equation then gives the
    light current, ``I_L = I + I_0·(exp(U/n·V_T) − 1) + U/R_sh``,
    ``U = V + I·R_s``."""
    need = need_a()
    junction = need * MOTOR.resistance_ohm / CELLS + need * SERIES_OHM
    light = need + DARK_A * (math.exp(junction / _knee_v()) - 1) + junction / SHUNT_OHM
    return light / FULL_A * SUN_W_M2


def start_distance_m() -> float:
    """How near the lamp must come for the motor to start: ``d = √(η·P/(Ω·E))``."""
    return math.sqrt(USABLE * LAMP_W / (beam_sr() * start_w_m2()))


@dataclass(frozen=True)
class SolarFigures:
    #: The light on the row, W/m², and the cells' light currents.
    irradiance_w_m2: float
    lights_a: tuple[float, ...]
    point: MotorPoint
    #: The row open and short-circuited, its best power and the motor's share of it.
    row_open_v: float
    row_short_a: float
    best: Best
    motor_share: float
    #: A lit, uncovered cell under this light: open, short-circuited, its best,
    #: its fill factor and its efficiency.
    cell_open_v: float
    cell_short_a: float
    cell_best_w: float
    fill_factor: float
    efficiency: float
    #: The current the motor needs to start; the least light and the farthest
    #: lamp at which the uncovered row starts it.
    need_a: float
    start_w_m2: float
    start_distance_m: float
    #: The cell with the least light (0 to 3) where it has less than the
    #: brightest, else None; the most power any cell takes in.
    weakest: int | None
    heat_w: float


def figures(source: str, distance_m: float, covers: Sequence[float], bypass: bool) -> SolarFigures:
    """The page's numbers: the light, ``covers`` (each cell's covered share),
    with or without bypass diodes."""
    if len(covers) != CELLS:
        raise ValueError(f"the row has {CELLS} cells")
    irradiance = irradiance_w_m2(source, distance_m)
    lights = tuple(light_a(irradiance, c) for c in covers)
    point = operating_point(lights, bypass)
    best = best_point(lights, bypass)
    lit = light_a(irradiance, 0.0)
    one = best_point([lit], False)
    open_v, short = cell_v(lit, 0.0), cell_i(lit, 0.0)
    least = min(lights)
    return SolarFigures(
        irradiance_w_m2=irradiance,
        lights_a=lights,
        point=point,
        row_open_v=row_v(lights, 0.0, bypass),
        row_short_a=row_short_a(lights, bypass),
        best=best,
        motor_share=point.power_w / best.power_w if best.power_w > 0 else 0.0,
        cell_open_v=open_v,
        cell_short_a=short,
        cell_best_w=one.power_w,
        fill_factor=one.power_w / (open_v * short) if short > 0 else 0.0,
        efficiency=one.power_w / (irradiance * CELL_CM2 * 1e-4) if irradiance > 0 else 0.0,
        need_a=need_a(),
        start_w_m2=start_w_m2(),
        start_distance_m=start_distance_m(),
        weakest=lights.index(least) if least < max(lights) else None,
        heat_w=max(c.heat_w for c in point.cells),
    )
