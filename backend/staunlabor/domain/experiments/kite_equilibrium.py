"""A kite on its line (the page ``kitefly``): where the wind's push, the kite's weight and the line's pull balance, and how it gets there.

**The forces** are those of NASA Glenn's pages on kites ("Forces on a Kite", "Kite Lift Equations", "Kite Drag Equations"): lift across
the wind the kite feels and drag along it, each ``½ρV²A`` times a coefficient, the weight, and the pull of the line.

* **Lift.** ``C_L = 2π·α/(√(1 + (2/Λ)²) + 2/Λ)``, Helmbold's formula for short, wide plates, as P. Gutierrez-Castillo and others give it
  ("On the lift curve slope for rectangular flat plate wings at moderate Reynolds number", 2020, equation 4). NASA's own correction,
  ``C/(1 + C/(πΛ))``, puts the lift coefficient where Prandtl's theory has the slope ``2π`` (their equation 2) and gives far too much:
  1.30 at 15°, where they measured about 0.63 on a plate twice as wide as deep and this formula gives 0.68.
* **Drag.** NASA's ``C_D = 1.28·sin α + C_L²/(0.7·π·Λ)``: 0.44 at 15°, where the smooth plate in the wind tunnel had about 0.19. Here the
  rest stands for frame, cloth and tail, which is assumed. With less drag the line would stand steeper.
* **At rest** ``tan β = (L − W)/D`` and the pull is ``√((L − W)² + D²)``. With a lift no greater than the weight the kite lies on the ground.
* **On its way** the kite is a point of mass ``m`` in the plane of the wind. The wind it feels is the wind less its own motion, and it
  keeps its tilt to that wind, as the bridle sets it (NASA: "the trim angle which is a constant"). The line is a light, straight spring
  with some friction that only pulls; reeling changes its length. Fourth-order Runge-Kutta in steps of :data:`STEP_S`.

This page's own: a diamond 1 m by 1 m, the line's stiffness and friction, the reel's bounds. Left out: the line's weight and the wind's
push on it (which hold a long line down), gusts, wind that grows with height, how the bridle and the tail find the tilt, stall, and
swinging to the side.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GRAVITY = 9.80665
#: NASA's air at sea level.
AIR_KG_M3 = 1.229
#: A diamond 1 m wide and 1 m long: its area, and the width squared over the area.
AREA_M2 = 0.5
ASPECT = 2.0
#: NASA's flat plate: the drag's factor of the sine, and the share for a wing whose lift is not spread ideally.
PLATE_DRAG = 1.28
SPREAD = 0.7
#: The line: newtons for a metre of stretch, and for a metre a second of it.
LINE_N_M = 200.0
LINE_N_S_M = 4.0
#: What the reel holds, in metres.
LINE_M = (10.0, 60.0)
STEP_S = 0.005
#: The sliders' ends.
WIND_M_S = (1.0, 12.0)
TILT_DEG = (5.0, 20.0)
MASS_KG = (0.05, 0.5)
REEL_M_S = (0.5, 2.0)


@dataclass(frozen=True)
class Setup:
    wind_m_s: float = 5.0
    #: How steeply the kite's surface stands to the wind it feels; the bridle sets it.
    tilt_deg: float = 15.0
    mass_kg: float = 0.15
    #: How fast the hand pulls the line in or lets it out.
    reel_m_s: float = 2.0

    def __post_init__(self) -> None:
        if not WIND_M_S[0] <= self.wind_m_s <= WIND_M_S[1]:
            raise ValueError("a wind of 1 to 12 m/s")
        if not TILT_DEG[0] <= self.tilt_deg <= TILT_DEG[1]:
            raise ValueError("a tilt of 5 to 20 degrees")
        if not MASS_KG[0] <= self.mass_kg <= MASS_KG[1]:
            raise ValueError("a kite of 50 to 500 g")
        if not REEL_M_S[0] <= self.reel_m_s <= REEL_M_S[1]:
            raise ValueError("a reel of 0.5 to 2 m/s")


@dataclass(frozen=True)
class KiteflyFigures:
    """The kite at rest in this wind."""

    lift_n: float
    drag_n: float
    weight_n: float
    #: Whether it stays up; if not, angle and pull are those of a kite that lies at the end of its line.
    flies: bool
    angle_deg: float
    pull_n: float
    #: The angle no wind takes the line beyond, and the wind below which the kite lies.
    limit_deg: float
    least_wind_m_s: float


@dataclass(frozen=True)
class State:
    """Where the kite is, seen from the hand, how it moves, and the length of line that is out."""

    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    line_m: float


@dataclass(frozen=True)
class Moment:
    """One moment on the way: the wind the kite feels and where that comes from (above naught: from below), the forces, the line."""

    felt_m_s: float
    felt_deg: float
    lift_n: float
    drag_n: float
    pull_n: float
    angle_deg: float


def _coefficients(tilt_deg: float) -> tuple[float, float]:
    """Lift and drag of the plate at ``tilt_deg``."""
    tilt = math.radians(tilt_deg)
    short = 2 / ASPECT
    lift = 2 * math.pi * tilt / (math.sqrt(1 + short**2) + short)
    return lift, PLATE_DRAG * math.sin(tilt) + lift**2 / (SPREAD * math.pi * ASPECT)


def figures(setup: Setup) -> KiteflyFigures:
    """The balance: ``tan β = (L − W)/D``."""
    lift_c, drag_c = _coefficients(setup.tilt_deg)
    push = AIR_KG_M3 / 2 * setup.wind_m_s**2 * AREA_M2
    lift, drag, weight = push * lift_c, push * drag_c, setup.mass_kg * GRAVITY
    spare = max(0.0, lift - weight)
    return KiteflyFigures(
        lift_n=lift,
        drag_n=drag,
        weight_n=weight,
        flies=lift > weight,
        angle_deg=math.degrees(math.atan2(spare, drag)),
        pull_n=math.hypot(spare, drag),
        limit_deg=math.degrees(math.atan2(lift_c, drag_c)),
        least_wind_m_s=math.sqrt(2 * weight / (AIR_KG_M3 * AREA_M2 * lift_c)),
    )


def at_rest(setup: Setup, line_m: float) -> State:
    """The kite where it stays, the line stretched by its own pull."""
    f = figures(setup)
    far = line_m + f.pull_n / LINE_N_M
    angle = math.radians(f.angle_deg)
    return State(far * math.cos(angle), far * math.sin(angle), 0.0, 0.0, line_m)


def let_go(line_m: float, angle_deg: float) -> State:
    """The kite let go at the end of a line just taut."""
    angle = math.radians(angle_deg)
    return State(line_m * math.cos(angle), line_m * math.sin(angle), 0.0, 0.0, line_m)


def moment(setup: Setup, state: State, reel_m_s: float) -> Moment:
    """The forces at ``state`` while the line grows by ``reel_m_s`` (below naught: is pulled in)."""
    lift_c, drag_c = _coefficients(setup.tilt_deg)
    along, up = setup.wind_m_s - state.vx_m_s, -state.vy_m_s
    felt = math.hypot(along, up)
    push = AIR_KG_M3 / 2 * felt**2 * AREA_M2
    far = max(1e-9, math.hypot(state.x_m, state.y_m))
    away = (state.x_m * state.vx_m_s + state.y_m * state.vy_m_s) / far
    stretch = far - state.line_m
    pull = max(0.0, LINE_N_M * stretch + LINE_N_S_M * (away - reel_m_s)) if stretch > 0 else 0.0
    return Moment(
        felt_m_s=felt,
        felt_deg=math.degrees(math.atan2(up, along)),
        lift_n=push * lift_c,
        drag_n=push * drag_c,
        pull_n=pull,
        angle_deg=math.degrees(math.atan2(state.y_m, state.x_m)),
    )


def _rates(setup: Setup, state: State, reel_m_s: float) -> tuple[float, float, float, float]:
    """How fast place and speed change: Newton's law with the four forces."""
    now = moment(setup, state, reel_m_s)
    felt, line = math.radians(now.felt_deg), math.radians(now.angle_deg)
    fx = now.drag_n * math.cos(felt) - now.lift_n * math.sin(felt) - now.pull_n * math.cos(line)
    fy = now.drag_n * math.sin(felt) + now.lift_n * math.cos(felt) - now.pull_n * math.sin(line)
    return state.vx_m_s, state.vy_m_s, fx / setup.mass_kg, fy / setup.mass_kg - GRAVITY


def _step(setup: Setup, state: State, reel_m_s: float) -> State:
    """One Runge-Kutta step; the reel stops at its ends, and the ground stops the kite."""
    line = min(LINE_M[1], max(LINE_M[0], state.line_m + reel_m_s * STEP_S))
    reel = (line - state.line_m) / STEP_S

    def shifted(rates: tuple[float, float, float, float], by: float) -> State:
        return State(
            state.x_m + by * rates[0],
            state.y_m + by * rates[1],
            state.vx_m_s + by * rates[2],
            state.vy_m_s + by * rates[3],
            state.line_m + by * reel,
        )

    a = _rates(setup, state, reel)
    b = _rates(setup, shifted(a, STEP_S / 2), reel)
    c = _rates(setup, shifted(b, STEP_S / 2), reel)
    d = _rates(setup, shifted(c, STEP_S), reel)
    mean = tuple((p + 2 * q + 2 * r + s) / 6 for p, q, r, s in zip(a, b, c, d, strict=True))
    x, y = state.x_m + STEP_S * mean[0], state.y_m + STEP_S * mean[1]
    vx, vy = state.vx_m_s + STEP_S * mean[2], state.vy_m_s + STEP_S * mean[3]
    return State(x, y, vx, vy, line) if y > 0 else State(x, 0.0, vx, max(0.0, vy), line)


def advance(setup: Setup, state: State, reel_m_s: float, steps: int) -> State:
    """``steps`` steps on, the line growing by ``reel_m_s`` all the while."""
    if abs(reel_m_s) > REEL_M_S[1] or steps < 0:
        raise ValueError("the reel turns at 2 m/s at most, and time runs forward")
    for _ in range(steps):
        state = _step(setup, state, reel_m_s)
    return state
