"""The boomerang that comes back, checked: the circle's radius, the lift, the spin that flies a perfect
circle, against Hugh Hunt's formulas worked by hand; the circle again from a throw at half the speed and
half as much spin again, where the couple and the turning have to give the same; and one whole flight, with
gravity and drag, against a second calculation that adds up the blades' strips one by one (derived).

The task's references were written from memory. Felix Hess's article (Scientific American, 1968) and thesis
(Groningen, 1975) were not read: neither is open. His averaging over a turn is quoted from Liu and Jones
(2026), who use it. Hunt's page states every formula of the simplest model; the terms for a disc that also
moves across itself are derived, and the last case holds them.

The page draws the browser port (``simulate/boomerang.ts``), held to this engine by ``engine-cases.json``;
what is measured here is the engine's :func:`figures` and :func:`flight`.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import boomerang_flight as engine

_CITE = "H. Hunt, “Boomerang Theory”, Cambridge, July 2001"
_URL = "https://www3.eng.cam.ac.uk/~hemh1/boomerang_theory.pdf"

_RADIUS = Source(
    cite=_CITE,
    url=_URL,
    quote="From equations 2, 3 and 6, we find that the radius R of the circular flight path is independent of spin "
    "speed ω and forward velocity V, and that it is a constant for a given boomerang: R = 4J/(ρ CL π a⁴) … eq. 7",
)
_CROSS = Source(
    cite=_CITE,
    url=_URL,
    quote="For the case of a cross-shaped boomerang, J = ⅓ma² and equations 1, 5 & 7 can be arranged to give "
    "aω = √2 V … eq. 8 which defines the ‘flick-of-the-wrist’ needed to make the boomerang fly properly.",
)
_LIFT = Source(
    cite=_CITE,
    url=_URL,
    quote="It can be shown by integrating the lift force over the area of a cross-shaped boomerang that the net lift "
    "force F and aerodynamic couple C are given by F = ¼ρ(V²+(aω)²) CL As … eq. 5 and C = ¼ρVa²ω CL As … eq. 6 "
    "where As = πa² is the swept area of the boomerang",
)
_GYRO = Source(
    cite=_CITE,
    url=_URL,
    quote="A constant couple C acting on a gyroscope spinning at angular velocity ω causes steady precession at rate "
    "Ω: C = JωΩ … eq. 2",
)
_STRIP = Source(
    cite=_CITE,
    url=_URL,
    quote="The aerodynamic lift force L acting on an airfoil of area A moving at speed v in air with density ρ is "
    "given by L = ½ρv² CL A … eq. 4",
)
_AVERAGE = Source(
    cite="Y. Liu, C. Jones, “Robotic Boomerang Throwing via Model-Based Release Design”, arXiv:2610.10472 (2026), III-A",
    url="https://arxiv.org/abs/2610.10472",
    quote="We use the spin-averaged model of Hess, which approximates the rapidly rotating boomerang as a spinning "
    "disk … Here, spin averaging suppresses the fast variation of the aerodynamic loads with blade azimuth over each "
    "revolution, while retaining the slower evolution of the boomerang velocity, attitude, and spin during flight.",
)
_DRAFT = Source(
    cite="E. Esser, “What Makes Boomerangs Come Back?”, UCLA, slides, “The Drafting Effect”",
    url="https://www.math.uci.edu/~eesser/papers/justboom.pdf",
    quote="The leading arms of boomerangs disturb the air so that the trailing arms generate less lift than they "
    "normally would. There is a resulting torque in the positive y-direction. The drafting effect is the most "
    "significant source of this torque because it affects even radially symmetric boomerangs.",
)

#: The page's boomerang by hand: 70 g, 15 cm from the middle to a tip, C = 0.2; air at 15 °C.
_M, _A, _C, _RHO = 0.07, 0.15, 0.2, 1.225
_START = engine.Throw()
#: Another throw of the same boomerang.
_OTHER = engine.Throw(speed_ms=10.0, spin_rev_s=30.0)
_BALANCED = engine.Throw(speed_ms=15.0)
#: One that lands, so that its whole flight can be compared to its end.
_HEAVY = engine.Throw(mass_g=120.0)


def _setting(throw: engine.Throw) -> dict[str, float | str]:
    return dict(asdict(throw))


def _by_hand() -> float:
    """``4J/(ρ·C·π·a⁴)`` with ``J = m·a²/3``, metres."""
    return 4 * (_M * _A**2 / 3) / (_RHO * _C * math.pi * _A**4)


def _circle(throw: engine.Throw) -> float:
    """The circle from the engine's turning: ``V/Ω``."""
    return throw.speed_ms / engine.figures(throw).turn_rad_s


#: The places a strip is taken at: Gauss's three between the middle and the tip, sixteen round.
_RINGS = tuple(
    (_A * (1 + x) / 2, _A * weight / 2)
    for x, weight in ((-math.sqrt(0.6), 5 / 9), (0.0, 8 / 9), (math.sqrt(0.6), 5 / 9))
)
_ROUND = tuple(2 * math.pi * (k + 0.5) / 16 for k in range(16))

Vector = tuple[float, float, float]


def _add(a: Vector, b: Vector, k: float) -> Vector:
    return (a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2])


def _dot(a: Vector, b: Vector) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _cross(a: Vector, b: Vector) -> Vector:
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _strips(v: Vector, axis: Vector, spin: float) -> tuple[Vector, Vector]:
    """The force and the couple of the whole disc, strip by strip as arrows in space, each strip's lift and
    drag from the air it meets there."""
    w = _dot(v, axis)
    flat = _add(v, axis, -w)
    u = math.sqrt(_dot(flat, flat))
    ahead: Vector = (flat[0] / u, flat[1] / u, flat[2] / u)
    top = _cross(ahead, axis)
    force: Vector = (0.0, 0.0, 0.0)
    couple: Vector = (0.0, 0.0, 0.0)
    for angle in _ROUND:
        out = _add((0.0, 0.0, 0.0), top, math.sin(angle))
        out = _add(out, ahead, -math.cos(angle))
        along = _cross(axis, out)
        for r, width in _RINGS:
            area = r * width * 2 * math.pi / len(_ROUND)
            fast = _dot(flat, along) + spin * r
            lift = 0.5 * _RHO * area * (_C * fast**2 - engine.SLOPE * w * fast)
            back = 0.5 * _RHO * area * (engine.DRAG * fast**2 + _C * w * fast - engine.SLOPE * w**2)
            here = _add(_add((0.0, 0.0, 0.0), axis, lift), along, -back)
            force = _add(force, here, 1.0)
            couple = _add(couple, _cross(_add((0.0, 0.0, 0.0), out, r), here), 1.0)
    # The blades behind lift less: the force across the disc stands a little ahead of the middle.
    push = _add((0.0, 0.0, 0.0), axis, _dot(force, axis))
    couple = _add(couple, _cross(_add((0.0, 0.0, 0.0), ahead, engine.AHEAD * _A), push), 1.0)
    return force, couple


def _farthest(throw: engine.Throw) -> float:
    """How far the throw gets, by the midpoint rule every 5 ms from the strips' sums."""
    mass = throw.mass_g / 1000
    j = mass * _A**2 / 3
    lean, climb = math.radians(throw.lean_deg), math.radians(throw.climb_deg)
    place: Vector = (0.0, 0.0, 1.7)
    v: Vector = (throw.speed_ms * math.cos(climb), 0.0, throw.speed_ms * math.sin(climb))
    # The angular momentum: the axis times J·ω.
    size = j * 2 * math.pi * throw.spin_rev_s
    turning: Vector = (
        -size * math.sin(lean) * math.sin(climb),
        size * math.cos(lean),
        size * math.sin(lean) * math.cos(climb),
    )

    def changes(speed: Vector, momentum: Vector) -> tuple[Vector, Vector]:
        long = math.sqrt(_dot(momentum, momentum))
        axis: Vector = (momentum[0] / long, momentum[1] / long, momentum[2] / long)
        force, couple = _strips(speed, axis, long / j)
        return (force[0] / mass, force[1] / mass, force[2] / mass - 9.80665), couple

    farthest, h = 0.0, 0.005
    while place[2] > 0:
        dv, dl = changes(v, turning)
        half_v = _add(v, dv, h / 2)
        dv, dl = changes(half_v, _add(turning, dl, h / 2))
        place, v, turning = _add(place, half_v, h), _add(v, dv, h), _add(turning, dl, h)
        farthest = max(farthest, math.hypot(place[0], place[1]))
    return farthest


CASES: tuple[Case, ...] = (
    Case(
        key="radius",
        unit="m",
        # J = 0.07 · 0.15²/3 = 5.25·10⁻⁴ kg·m²; 4J/(1.225 · 0.2 · π · 0.15⁴) = 5.389 m.
        expected=_by_hand,
        measured=lambda: engine.figures(_START).radius_m or 0.0,
        tolerance=1e-9,
        sources=(_RADIUS, _CROSS),
        setting=_setting(_START),
    ),
    Case(
        key="any_throw",
        unit="m",
        # Half the speed, half as much spin again: the couple and the turning change, V/Ω stays 5.389 m.
        expected=_by_hand,
        measured=lambda: _circle(_OTHER),
        tolerance=1e-9,
        sources=(_RADIUS, _GYRO),
        setting=_setting(_OTHER),
    ),
    Case(
        key="lift",
        unit="N",
        # ¼ · 1.225 · (20² + (0.15 · 125.66)²) · 0.2 · π · 0.15² = 3.270 N.
        expected=lambda: _RHO * (20**2 + (_A * 40 * math.pi) ** 2) * _C * math.pi * _A**2 / 4,
        measured=lambda: engine.figures(_START).lift_n,
        tolerance=1e-9,
        sources=(_LIFT,),
        setting=_setting(_START),
    ),
    Case(
        key="flick",
        unit="1/s",
        # √2 · 15/(2π · 0.15) = 22.51 turns a second.
        expected=lambda: math.sqrt(2) * 15 / _A / (2 * math.pi),
        measured=lambda: engine.figures(_BALANCED).circle_spin_rev_s,
        tolerance=1e-9,
        sources=(_CROSS,),
        setting=_setting(_BALANCED),
    ),
    Case(
        key="strips",
        unit="m",
        # The heavy one flies 13.06 m away before it lands.
        expected=lambda: _farthest(_HEAVY),
        measured=lambda: engine.flight(_HEAVY).farthest_m,
        # Two rules of different order, both every 5 ms.
        tolerance=2e-3,
        sources=(_STRIP, _AVERAGE, _DRAFT),
        derived=True,
        setting=_setting(_HEAVY),
    ),
)
