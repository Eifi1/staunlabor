"""The squeaking chalk (the page ``chalksqueak``): friction that feeds a spring, once the chalk's own and once the arm's.

A stick of chalk is held at an angle to the board, pressed with a steady force and moved at a steady speed. It is either
**dragged** (its upper end leads) or **pushed** (its tip leads).

**The angle** (:func:`_board_n`). The hand gives a steady force ``N0`` towards the board and whatever force along the
chalk the movement needs. Along the board that force meets the friction, so the board feels ``N = N0/(1 − μ·tan α)`` under
a pushed chalk and ``N0/(1 + μ·tan α)`` under a dragged one, ``α`` between chalk and board. This is the strut of the
sprag-slip models of squealing brakes. From ``tan α = 1/μ_s`` on, the friction angle from the vertical, a pushed chalk
does not come loose however hard one pushes.

**The squeak** (:func:`figures`). The part of the chalk that sticks out of the fingers is a clamped beam; its tip is a mass
of a quarter of that part on a spring, ``f = β²·(d/4)·√(E/ρ)/(2π·L²)``. Dragged over the board by a friction that is
greater at rest than in sliding, it sticks and slips as long as the speed is under ``v_c = Δμ·N/√(4π·ζ·k·m)``. That is
F.-J. Elmer's critical speed for a spring and a block ("Nonlinear dynamics of dry friction", chao-dyn/9707004, eq. 2) with
his viscous ``γ`` written as ``2ζ√(km)``. His times of sticking and slipping give the pitch.

**The dots** (:func:`write`). The hand and arm are a much softer spring along the chalk. A steep pushed chalk sticks,
tightens that spring, comes loose, runs ahead, and the spring, now stretched, lifts it off the board against ``N0``. This is
followed step by step: two speeds of a point mass, friction on contact, a landing without rebound. It is not told when to
hop. A. R. Champneys and P. L. Várkonyi ("The Painlevé paradox in contact mechanics", arXiv 1601.03545) describe just
this of real chalk: a uniform line when dragged, hops when pushed with a large force.

**Assumed**, since no measurement was found: the friction ``μ_s = 0.6`` and ``μ_k = 0.4``, the damping of the chalk (1 %) and
of the arm (10 %), the arm's stiffness (8 N/mm) and the mass that moves with the chalk (40 g), and that a hand gives up at 60
N. Also that the force on the board stays that of sliding all through the squeak: pushed, a sticking chalk presses harder,
and with that the page's squeak would be lower (1642 Hz) and its limit higher (0.65 m/s). The chalk's stiffness is that of
porous gypsum, 12 GPa at 46 % pores (Cavelier, Tanzer, Barthelat 2019).

**What it leaves out**: friction that falls gradually with speed, the chalk's other ways of swinging, the tilt of that swing to
the board, the crumbling tip, the board's own sound, the squeak within a dot, a judder of the arm that does not lift the chalk
(the line stays whole, so the page says nothing of it), and the turning of the stick, which the Painlevé paradox is about.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from itertools import pairwise
from typing import Literal

#: The friction between chalk and board, at rest and in sliding: assumed.
STICK_MU = 0.6
SLIDE_MU = 0.4
#: Classroom chalk's thickness, m (madehow.com), its stiffness, Pa, and density, kg/m³: porous gypsum's.
THICK_M = 0.009
YOUNG_PA = 12e9
DENSITY_KG_M3 = 1250.0
#: ``β₁·L`` of a beam clamped at one end.
CLAMPED = 0.596864 * math.pi
#: The damping of the chalk's swing, as a share of the critical: assumed.
CHALK_ZETA = 0.01
#: The arm along the chalk: its stiffness, N/m, the mass that moves, kg, its damping, and when a hand gives up, N: assumed.
ARM_N_M = 8000.0
ARM_KG = 0.04
ARM_ZETA = 0.1
GIVE_UP_N = 60.0

#: The line is written for a while before it is kept, and kept as long again: at least so far, m, and so long, s.
KEPT_M = 0.15
KEPT_S = 1.0
#: The simulation's step, s.
STEP_S = 5e-5
#: A gap shorter than this does not show in a chalk line, m: assumed.
GAP_M = 0.0005
#: How many places of the tip are kept for the drawing.
PLACES = 300

ANGLES_DEG = (20.0, 70.0)
PRESSES_N = (1.0, 8.0)
SPEEDS_M_S = (0.05, 0.5)
FREES_MM = (15.0, 60.0)

Way = Literal["pushed", "dragged"]
State = Literal["quiet", "squeak", "dots", "stuck"]


@dataclass(frozen=True)
class Chalk:
    #: Pushed, the tip leads; dragged, the upper end.
    way: Way = "pushed"
    #: α: between the chalk and the board.
    angle_deg: float = 45.0
    #: N0: how hard the hand presses towards the board.
    press_n: float = 3.0
    #: v: how fast the hand moves.
    speed_m_s: float = 0.15
    #: L: how much of the chalk sticks out of the fingers.
    free_mm: float = 45.0

    def __post_init__(self) -> None:
        if self.way not in ("pushed", "dragged"):
            raise ValueError("the chalk is pushed or dragged")
        for name, value, (low, high) in (
            ("the angle, degrees,", self.angle_deg, ANGLES_DEG),
            ("the pressing force, N,", self.press_n, PRESSES_N),
            ("the speed, m/s,", self.speed_m_s, SPEEDS_M_S),
            ("the free length, mm,", self.free_mm, FREES_MM),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Line:
    """What is left on the board, and how the tip went: metres along the board, from where the kept part begins."""

    #: From where to where the chalk touched.
    touches: tuple[tuple[float, float], ...]
    #: Where the chalk stood still, once a stop.
    stops: tuple[float, ...]
    #: The tip's place and its height over the board, evenly in time.
    tip: tuple[tuple[float, float], ...]


def _tilt(c: Chalk) -> tuple[float, float]:
    """The chalk's direction from hand to tip: along the board, positive with the movement, and towards it."""
    a = math.radians(c.angle_deg)
    return (math.cos(a) if c.way == "pushed" else -math.cos(a)), math.sin(a)


def _board_n(c: Chalk, mu: float) -> float | None:
    """``N0/(1 ∓ μ·tan α)``: the force on the board while friction ``μ`` acts; ``None`` where the chalk wedges."""
    along, down = _tilt(c)
    share = 1 - mu * down / along
    return c.press_n / share if share > 1e-9 else None


def _arm_n(c: Chalk) -> float | None:
    """The force along the chalk that just gets it loose; ``None`` where none does."""
    board = _board_n(c, STICK_MU)
    return None if board is None else STICK_MU * board / abs(_tilt(c)[0])


@lru_cache(maxsize=64)
def write(c: Chalk) -> Line:
    """The line of a chalk that does not wedge, the arm being the spring."""
    along, down = _tilt(c)
    damping = 2 * ARM_ZETA * math.sqrt(ARM_N_M * ARM_KG)
    first = round(max(KEPT_M / c.speed_m_s, KEPT_S) / STEP_S)
    every = first / PLACES
    # The tip: its place and speed along the board, its height and speed away from it.
    x, u, y, w = 0.0, 0.0, 0.0, 0.0
    origin, since = 0.0, 0.0
    touching, still = True, False
    touches: list[tuple[float, float]] = []
    stops: list[float] = []
    tip: list[tuple[float, float]] = []
    for i in range(2 * first):
        if i == first:
            origin, since = x, x
        if i >= first and len(tip) < (i - first) / every + 1:
            tip.append((x - origin, y))
        ahead = c.speed_m_s * STEP_S * i - x
        squeezed = ARM_N_M * (ahead * along + y * down) + damping * ((c.speed_m_s - u) * along + w * down)
        push = squeezed * along
        board = c.press_n + squeezed * down
        if touching and board <= 0:
            touching = False
            if i >= first:
                touches.append((since - origin, x - origin))
        if not touching:
            u += STEP_S * push / ARM_KG
            w -= STEP_S * board / ARM_KG
            y += STEP_S * w
            if y <= 0 and w < 0:
                # The board stops the fall at once and rubs meanwhile; without rebound.
                u = math.copysign(max(0.0, abs(u) + SLIDE_MU * w), u)
                y, w, touching, since = 0.0, 0.0, True, x + STEP_S * u
        elif u != 0 or abs(push) > STICK_MU * board:
            way = math.copysign(1.0, u if u != 0 else push)
            nxt = u + STEP_S * (push - way * SLIDE_MU * board) / ARM_KG
            u = 0.0 if u != 0 and nxt * u <= 0 else nxt
        now_still = touching and u == 0
        if now_still and not still and i >= first:
            stops.append(x - origin)
        still = now_still
        x += STEP_S * u
    if touching:
        touches.append((since - origin, x - origin))
    return Line(touches=tuple(touches), stops=tuple(stops), tip=tuple(tip))


@dataclass(frozen=True)
class ChalkFigures:
    state: State
    #: What the board feels while the chalk slides evenly, N, and what the arm needs to get it loose, N.
    board_n: float | None
    arm_n: float | None
    #: From this angle on, a pushed chalk wedges however hard one pushes.
    wedge_deg: float
    #: The free end's own pitch, and the speed under which it squeaks.
    own_hz: float
    limit_m_s: float | None
    #: The squeak: its pitch, how long the tip sticks and slips, s, and how far it swings to each side, m.
    hz: float | None
    stick_s: float | None
    slip_s: float | None
    swing_m: float | None
    #: The dots: from one to the next and the gap between two, mm, and how many a second.
    pitch_mm: float | None
    gap_mm: float | None
    dots_hz: float | None


def _dots(c: Chalk) -> tuple[float, float] | None:
    """The mean distance from gap to gap and the mean gap, m, where at least two gaps can be seen."""
    pieces = write(c).touches
    gaps = [(a[1], b[0]) for a, b in pairwise(pieces) if b[0] - a[1] >= GAP_M]
    if len(gaps) < 2:
        return None
    pitch = (gaps[-1][0] - gaps[0][0]) / (len(gaps) - 1)
    return pitch, math.fsum(b - a for a, b in gaps) / len(gaps)


def figures(c: Chalk) -> ChalkFigures:
    """The page's numbers for one way of holding the chalk."""
    free = c.free_mm / 1000
    omega = CLAMPED**2 * (THICK_M / 4) * math.sqrt(YOUNG_PA / DENSITY_KG_M3) / free**2
    # The clamped beam's lowest swing, seen at its tip, has a quarter of its mass.
    mass = DENSITY_KG_M3 * math.pi * THICK_M**2 / 4 * free / 4
    arm = _arm_n(c)
    board = _board_n(c, SLIDE_MU)
    stuck = arm is None or arm > GIVE_UP_N
    dots = None if stuck else _dots(c)
    drop = 0.0 if board is None else (STICK_MU - SLIDE_MU) * board
    limit = drop / (math.sqrt(4 * math.pi * CHALK_ZETA) * mass * omega)
    squeaks = not stuck and dots is None and c.speed_m_s < limit
    stick = 2 * drop / (mass * omega**2 * c.speed_m_s)
    slip = 2 * (math.pi - math.atan(drop / (c.speed_m_s * mass * omega))) / omega
    state: State = "stuck" if stuck else "dots" if dots else "squeak" if squeaks else "quiet"
    return ChalkFigures(
        state=state,
        board_n=None if stuck or dots else board,
        arm_n=arm,
        wedge_deg=90 - math.degrees(math.atan(STICK_MU)),
        own_hz=omega / (2 * math.pi),
        limit_m_s=None if stuck or dots else limit,
        hz=1 / (stick + slip) if squeaks else None,
        stick_s=stick if squeaks else None,
        slip_s=slip if squeaks else None,
        swing_m=math.hypot(drop / (mass * omega**2), c.speed_m_s / omega) if squeaks else None,
        pitch_mm=1000 * dots[0] if dots else None,
        gap_mm=1000 * dots[1] if dots else None,
        dots_hz=c.speed_m_s / dots[0] if dots else None,
    )
