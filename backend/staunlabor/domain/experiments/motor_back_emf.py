"""The blocked motor gets hot (the page ``stallcurrent``): a small direct-current motor that holds its own current back while it turns, and
what happens to its winding when the shaft is held.

**The current** (:func:`figures`). The turning winding is a generator too: it makes a voltage of its own against the supply's, ``E = k·ω``.
Only what is left drives the current, ``I = (V − k·ω)/R`` (Wikipedia, "Brushed DC electric motor": ``I = (V_applied − V_cemf)/R_armature``).
The torque goes with the current, ``M = k·I − M_f``, so the load asks for its current, ``I = (M + M_f)/k``, and the motor turns as fast as
leaves the voltage for it. Held, or loaded with more than it can turn, it makes no voltage: ``I = V/R``.

**The heat.** The winding turns ``I²·R`` into heat, of all the power taken in when it stands. Its copper resists more the warmer it is,
``R = R₂₅·(1 + α·(T − 25 °C))`` (the same handbook; α from the Copper Wire Tables' 0.00393 at 20 °C, Wikipedia, "Electrical resistivity
and conductivity"). The heat goes over ``R₁`` to the housing and over ``R₂`` to the room (maxon motor, "Key information", May
2009, p. 40: ``T_W − T_U = (R_th1 + R_th2)·P_J``). In time, two stores, stepped with Runge and Kutta's fourth-order rule:
``C₁·dT/dt = I²·R − (T − T_H)/R₁`` and ``C₂·dT_H/dt = (T − T_H)/R₁ − (T_H − T_U)/R₂``.

**The motor** is one from a data sheet, maxon's RE 25 with precious metal brushes, 12 volts, order number 118743 (April 2005): ``R``, ``k``,
the current with no load, both thermal resistances, the winding's thermal time constant ``R₁·C₁``, the rotor's highest temperature. The
sheet does not give the housing's heat store: **assumed** is the motor's whole weight, 130 g, at iron's 0.449 J/(g·K), which makes 14
minutes with ``R₂``; the handbook names 1 to 30.

**Where it ends.** At the rotor's highest temperature, 100 °C. What the winding does beyond is not worked out: :func:`run` stops there.

**What it leaves out.** The few milliseconds the motor takes to speed up and the current to rise; the magnets, which weaken with heat (the
handbook: 1 to 10 % at 75 °C); friction that grows with speed or heats the winding; that the terminals' resistance is the brushes' too, not
the copper's alone; hot spots in the winding.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The motor: the winding's resistance at 25 °C, ohms; volts per radian a second, or newton metres an ampere; the current with no load, A.
R25_OHM = 2.18
K_NM_A = 0.0234
NO_LOAD_A = 0.026
#: Winding to housing and housing to room, K/W; the winding's time constant, s.
INNER_K_W = 3.1
OUTER_K_W = 14.0
WINDING_S = 12.0
#: The winding's heat store, J/K, and the housing's, assumed: 130 g of iron.
WINDING_J_K = WINDING_S / INNER_K_W
HOUSING_J_K = 130 * 0.449
#: Copper's resistance, more per kelvin: 0.00393 of what it is at 20 °C, turned into the share of what it is at 25 °C.
ALPHA_PER_K = 0.00393 / (1 + 0.00393 * 5)
#: The room, and the rotor's highest temperature, °C.
ROOM_C = 25.0
LIMIT_C = 100.0

#: The time step, s, at most; how long :func:`figures` looks for the limit; how often a bracket is halved.
STEP_S = 0.05
HORIZON_S = 60.0
HALVINGS = 40

VOLTS = (1.0, 12.0)
LOAD_MNM = (0.0, 60.0)
SECONDS = (0.0, 600.0)


@dataclass(frozen=True)
class Setup:
    """The supply's voltage; the load's torque, mN·m; whether the shaft is held; the time since the cold start, s."""

    volts: float = 12.0
    load_mnm: float = 10.0
    held: bool = False
    seconds: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the voltage", self.volts, VOLTS),
            ("the load, mN·m,", self.load_mnm, LOAD_MNM),
            ("the time, s,", self.seconds, SECONDS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Heat:
    """The time since the cold start, s, and the winding's and the housing's temperatures, °C."""

    seconds: float = 0.0
    winding_c: float = ROOM_C
    housing_c: float = ROOM_C


@dataclass(frozen=True)
class MotorFigures:
    """The motor just now, its winding as warm as it is."""

    current_a: float
    speed_rpm: float
    #: The motor's own voltage, and what is left of the supply's to drive the current.
    back_v: float
    rest_v: float
    #: The power taken in, turned into heat in the winding, given to the load; the last as a share of the first.
    in_w: float
    heat_w: float
    out_w: float
    efficiency: float
    #: V/R: the current if it stood; the load's torque at which it would stop by itself, mN·m.
    stall_a: float
    stall_mnm: float
    #: Whether it stands because the load is too much for it.
    too_heavy: bool


@dataclass(frozen=True)
class Outlook:
    """What becomes of a cold motor left as it is: the temperature it settles at, °C, unless that is above the limit; when it reaches the
    limit, s, if within the horizon; and the current it could carry for good, A."""

    settled_c: float | None
    limit_s: float | None
    lasting_a: float


def _resistance(winding_c: float) -> float:
    return R25_OHM * (1 + ALPHA_PER_K * (winding_c - ROOM_C))


def _current(s: Setup, winding_c: float) -> float:
    """The load's current while it turns, the resistance's alone once it stands: the smaller of the two, or the latter if it is held."""
    stall = s.volts / _resistance(winding_c)
    return stall if s.held else min(stall, s.load_mnm / 1000 / K_NM_A + NO_LOAD_A)


def figures(s: Setup, winding_c: float) -> MotorFigures:
    """The page's numbers with the winding at ``winding_c``."""
    r = _resistance(winding_c)
    stall = s.volts / r
    current = _current(s, winding_c)
    too_heavy = s.load_mnm / 1000 / K_NM_A + NO_LOAD_A >= stall
    stands = s.held or too_heavy
    rest = s.volts if stands else current * r
    omega = (s.volts - rest) / K_NM_A
    out = s.load_mnm / 1000 * omega
    return MotorFigures(
        current_a=current,
        speed_rpm=omega * 30 / math.pi,
        back_v=s.volts - rest,
        rest_v=rest,
        in_w=s.volts * current,
        heat_w=current * rest,
        out_w=out,
        efficiency=out / (s.volts * current),
        stall_a=stall,
        stall_mnm=1000 * K_NM_A * (stall - NO_LOAD_A),
        too_heavy=too_heavy,
    )


def _rates(s: Setup, winding_c: float, housing_c: float) -> tuple[float, float]:
    """How fast the winding and the housing warm, K/s."""
    heat = _current(s, winding_c) ** 2 * _resistance(winding_c)
    inner = (winding_c - housing_c) / INNER_K_W
    return (heat - inner) / WINDING_J_K, (inner - (housing_c - ROOM_C) / OUTER_K_W) / HOUSING_J_K


def run(s: Setup, heat: Heat, seconds: float) -> Heat:
    """``seconds`` later, or at the moment the winding reaches the limit, whichever comes first."""
    if not 0 <= seconds <= SECONDS[1]:
        raise ValueError(f"a run lasts {SECONDS[0]:g} to {SECONDS[1]:g} seconds")
    steps = math.ceil(seconds / STEP_S - 1e-9)
    now, w, g = heat.seconds, heat.winding_c, heat.housing_c
    for _ in range(steps):
        h = seconds / steps
        a1, b1 = _rates(s, w, g)
        a2, b2 = _rates(s, w + h / 2 * a1, g + h / 2 * b1)
        a3, b3 = _rates(s, w + h / 2 * a2, g + h / 2 * b2)
        a4, b4 = _rates(s, w + h * a3, g + h * b3)
        next_w = w + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        next_g = g + h / 6 * (b1 + 2 * b2 + 2 * b3 + b4)
        if next_w >= LIMIT_C:
            part = (LIMIT_C - w) / (next_w - w) if next_w > w else 0.0
            return Heat(now + part * h, LIMIT_C, g + part * (next_g - g))
        now, w, g = now + h, next_w, next_g
    return Heat(now, w, g)


def _surplus_k(s: Setup, winding_c: float) -> float:
    """How much warmer than ``winding_c`` its heat would hold the winding in the end."""
    heat = _current(s, winding_c) ** 2 * _resistance(winding_c)
    return ROOM_C + (INNER_K_W + OUTER_K_W) * heat - winding_c


def outlook(s: Setup) -> Outlook:
    """What becomes of a cold motor under this setup, whatever its time. The surplus of heat falls from 25 °C to the limit in one direction
    (it is a straight line while the motor turns, and falls while it stands), so its sign at the limit says whether it settles before."""
    settled = None
    if _surplus_k(s, LIMIT_C) <= 0:
        low, high = ROOM_C, LIMIT_C
        for _ in range(HALVINGS):
            middle = (low + high) / 2
            if _surplus_k(s, middle) > 0:
                low = middle
            else:
                high = middle
        settled = high
    end = run(s, Heat(), HORIZON_S)
    return Outlook(
        settled_c=settled,
        limit_s=end.seconds if end.winding_c >= LIMIT_C else None,
        lasting_a=math.sqrt((LIMIT_C - ROOM_C) / ((INNER_K_W + OUTER_K_W) * _resistance(LIMIT_C))),
    )
