"""A leaning coin that rolls (the page ``leaningcoin``): the tilting makes it turn, the turning holds it up, and as it slows its bend
curls up.

The exhibit is a coin set rolling on a table, tilted a little to one side and aimed straight ahead. It neither runs straight on nor
falls over: it runs into a bend towards the side it leans to.

**The model.** A. J. McDonald and K. T. McDonald, "The Rolling Motion of a Disk on a Horizontal Plane" (arXiv physics/0008227, 2000),
equations (23) to (25): a thin disc of radius ``a`` that rolls without slipping on a level table. With the lean ``θ`` from upright
(their ``α = 90° − θ``), the turning ``Ω`` about the vertical, the spin ``ω`` about the disc's axis and ``k = 1/4`` for a full disc:

    (k + 1)·θ̈ = (g/a)·sin θ − (2k + 1)·ω·Ω·cos θ − k·Ω²·sin θ·cos θ
    Ω̇·cos θ  = 2·θ̇·(ω + Ω·sin θ)
    (2k + 1)·ω̇ = θ̇·Ω·cos θ

The second line is the point: while the disc tilts (``θ̇ > 0``) it starts to turn; the first line's second term is what this turning
does against the weight. One term is ours, ``−s·ω`` in the last line: the spin fades by the share ``s`` a second, so that the coin slows
as a real one does; how a real coin loses its speed is more involved. It brakes nothing of the turning about the vertical: past the
page's 6 s the coin ends circling almost on the spot at just under 60° and never lies down, as a real one does. With ``s = 0`` the
energy stays.

**The loop** (:func:`roll`). Runge–Kutta of the fourth order, steps of half a millisecond, a sample every 5 ms, 6 s long or until the
coin leans 80°, where it is taken to be down. The trace is the path of the point of contact, which moves along the disc's edge at
``a·(ω + Ω·sin θ)``. ``rail`` holds ``Ω`` at naught, as a groove would: the coin then falls as if it did not roll.

**In closed form** (:func:`figures`). Upright and straight ahead the disc is stable only above ``v² = g·a/(2(2k + 1))``, their (52):
``g·a/3``. A steady circle of the disc's middle, radius ``b``, needs ``Ω²·(k·a·sin θ + (2k + 1)·b) = g·tan θ``, their (29), and with
``v = Ω·b`` that is a quadratic for ``b``. Whether a small knock leaves the circle is the sign of their (54).

**What it leaves out.** Slipping: ``grip`` is the coefficient of friction the rolling would need, and a real coin slides where the table
does not give it. The coin's thickness and its milled edge, the air, the table's give.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: k: a full thin disc's moment of inertia about a diameter, in m·a² (a ring's would be 1/2).
K = 0.25
#: The time step, the samples' spacing in steps, and how long a run is.
STEP_S = 0.0005
SAMPLE_STEPS = 10
RUN_S = 6.0
#: Leaning this far the coin is taken to be down.
FLAT_DEG = 80.0
#: The bounds: across, how fast it sets off, its lean, and the share of its spin it loses a second.
DIAMETER_MM = (15.0, 100.0)
SPEED_M_S = (0.05, 1.0)
LEAN_DEG = (0.5, 45.0)
SLOWING_1_S = (0.0, 1.0)

#: Lean, its rate, turning, spin, heading, and the point of contact's place.
_State = tuple[float, float, float, float, float, float, float]


@dataclass(frozen=True)
class Setup:
    #: 2a: across; the five-franc coin's 31.45 mm.
    diameter_mm: float = 31.45
    speed_m_s: float = 0.5
    lean_deg: float = 5.0
    #: s: the share of the spin lost a second.
    slowing_1_s: float = 0.3

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("diameter_mm", DIAMETER_MM),
            ("speed_m_s", SPEED_M_S),
            ("lean_deg", LEAN_DEG),
            ("slowing_1_s", SLOWING_1_S),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    t_s: float
    lean_deg: float
    #: Ω: how fast the coin turns about the vertical.
    turn_rad_s: float
    #: How fast the coin's middle moves, and how fast the point of contact runs along its trace.
    speed_m_s: float
    trace_m_s: float
    #: How far it has turned from straight ahead, and where it touches the table.
    heading_rad: float
    x_m: float
    y_m: float
    #: The coefficient of friction the rolling needs just now.
    grip: float


@dataclass(frozen=True)
class Circle:
    """The steady circle at the setup's speed and lean: its radius as the trace has it, the lean the same all round."""

    radius_m: float
    turn_rad_s: float
    grip: float
    #: Whether a small knock leaves the coin on it.
    holds: bool


@dataclass(frozen=True)
class CoinFigures:
    #: The slowest speed at which a coin rolls on upright.
    upright_m_s: float
    #: How long the coin would take to go down if it could not turn.
    rail_s: float
    circle: Circle


def _rates(state: _State, radius: float, slowing: float, rail: bool) -> _State:
    lean, tilt, turn, spin, heading, _, _ = state
    s, c = math.sin(lean), math.cos(lean)
    along = radius * (spin + turn * s)
    return (
        tilt,
        (G / radius * s - (2 * K + 1) * spin * turn * c - K * turn**2 * s * c) / (K + 1),
        0.0 if rail else 2 * tilt * (spin + turn * s) / c,
        tilt * turn * c / (2 * K + 1) - slowing * spin,
        turn,
        along * math.cos(heading),
        along * math.sin(heading),
    )


def _on(state: _State, rates: _State, h: float) -> _State:
    a, b, c, d, e, f, g = (value + h * rate for value, rate in zip(state, rates, strict=True))
    return a, b, c, d, e, f, g


def _step(state: _State, radius: float, slowing: float, rail: bool) -> _State:
    h = STEP_S
    k1 = _rates(state, radius, slowing, rail)
    k2 = _rates(_on(state, k1, h / 2), radius, slowing, rail)
    k3 = _rates(_on(state, k2, h / 2), radius, slowing, rail)
    k4 = _rates(_on(state, k3, h), radius, slowing, rail)
    a, b, c, d, e, f, g = ((p + 2 * q + 2 * r + s) / 6 for p, q, r, s in zip(k1, k2, k3, k4, strict=True))
    return _on(state, (a, b, c, d, e, f, g), h)


def _moment(t: float, state: _State, radius: float, slowing: float, rail: bool) -> Moment:
    lean, tilt, turn, spin, heading, x, y = state
    s, c = math.sin(lean), math.cos(lean)
    _, tilt_rate, _, spin_rate, _, _, _ = _rates(state, radius, slowing, rail)
    # The acceleration of the coin's middle: ahead, away from the bend's inside, and up.
    ahead = radius * (spin_rate - tilt * turn * c)
    outward = radius * (tilt**2 * s - tilt_rate * c - spin * turn)
    up = -radius * (tilt_rate * s + tilt**2 * c)
    return Moment(
        t_s=t,
        lean_deg=math.degrees(lean),
        turn_rad_s=turn,
        speed_m_s=radius * math.sqrt(spin**2 + tilt**2),
        trace_m_s=radius * (spin + turn * s),
        heading_rad=heading,
        x_m=x,
        y_m=y,
        grip=math.sqrt(ahead**2 + outward**2) / (G + up),
    )


def roll(setup: Setup, rail: bool = False) -> list[Moment]:
    """The coin let go leaning, aimed straight ahead: a sample every 5 ms, the last one where the run ends or the coin is down."""
    radius, slowing = setup.diameter_mm / 2000, setup.slowing_1_s
    flat = math.radians(FLAT_DEG)
    state: _State = (math.radians(setup.lean_deg), 0.0, 0.0, setup.speed_m_s / radius, 0.0, 0.0, 0.0)
    moments = [_moment(0.0, state, radius, slowing, rail)]
    for step in range(1, round(RUN_S / STEP_S) + 1):
        after = _step(state, radius, slowing, rail)
        if after[0] >= flat:
            # Down within this step: the moment it passed 80°, between the two states in proportion.
            part = (flat - state[0]) / (after[0] - state[0])
            a, b, c, d, e, f, g = (p + part * (q - p) for p, q in zip(state, after, strict=True))
            moments.append(_moment((step - 1 + part) * STEP_S, (a, b, c, d, e, f, g), radius, slowing, rail))
            return moments
        state = after
        if step % SAMPLE_STEPS == 0:
            moments.append(_moment(step * STEP_S, state, radius, slowing, rail))
    return moments


def circle(setup: Setup) -> Circle:
    """The steady circle at the setup's speed and lean; the slowing does not enter."""
    a, v = setup.diameter_mm / 2000, setup.speed_m_s
    lean = math.radians(setup.lean_deg)
    s, c, t = math.sin(lean), math.cos(lean), math.tan(lean)
    # g·tan θ·b² = v²·((2k + 1)·b + k·a·sin θ), the positive root: the middle's circle.
    half = (2 * K + 1) * v**2 / 2
    b = (half + math.sqrt(half**2 + G * t * v**2 * K * a * s)) / (G * t)
    x = b / a
    swing = 3 * K * s**2 + c**2 + x * ((6 * K + 1) * s - (2 * K + 1) * c**2 / s) + 2 * (2 * K + 1) * x**2
    return Circle(radius_m=b + a * s, turn_rad_s=v / b, grip=v**2 / (b * G), holds=swing > 0)


def figures(setup: Setup) -> CoinFigures:
    """The page's numbers that do not run with the clock."""
    return CoinFigures(
        upright_m_s=math.sqrt(G * setup.diameter_mm / 2000 / (2 * (2 * K + 1))),
        rail_s=roll(setup, rail=True)[-1].t_s,
        circle=circle(setup),
    )
