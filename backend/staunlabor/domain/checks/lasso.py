"""The lasso chain, checked: the page's chain run round its wheel without
gravity and drag, where the pull in a free strand is ``λv²`` and the two kinks
a tap makes run at ``v ± √(T/λ)`` in the room, one at twice the chain's speed
and one standing; then the page's loop thrown off the wheel, which keeps its
shape in flight and whose centre of mass flies as a body under linear drag.

The formulas are Biggins and Warner's (J. S. Biggins, M. Warner, *Proc. R.
Soc. A* 470 (2014) 20130689, read in their arXiv text, 1310.4056v2), the
lariat chain's own (Wikipedia, "Lariat chain") and the projectile's under
Stokes drag (Wikipedia, "Projectile motion"); the expected values are worked
out here from them, not by the engine's closed forms. Three steps are this
module's own and the cases that use them say so: that a kink running with the
chain runs at the chain's speed plus the wave's, and one running against it at
the difference; that in free fall gravity leaves the shape alone; and that the
pulls of the links cancel in pairs, so the centre of mass flies as one body.

Where the kinks are is read off the chain: each bead's distance from the
chain as it ran just before the tap, measured across it, along the strand
that runs down; a kink is where that distance crosses half the step the tap
left.
"""

from __future__ import annotations

import itertools
import math
from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lasso as engine
from staunlabor.domain.experiments import numerics

_CITE = (
    "J. S. Biggins, M. Warner, “Understanding the chain fountain”, Proc. R. Soc. A 470 (2014) 20130689, "
    "arXiv:1310.4056v2"
)
_URL = "https://arxiv.org/abs/1310.4056"

_PULL = Source(
    cite=f"{_CITE}, Eq. (0.1)",
    url=_URL,
    quote="The centripetal acceleration is then provided by the tension in the chain. If the (local) radius of "
    "curvature is r and the tension in the curved region is TC, then TC/r = λv²/r ⟹ TC = λv². (0.1) The "
    "cancellation of the radius of curvature from the above equation is quite remarkable. It indicates that a chain "
    "flowing along its own length can turn an arbitrarily sharp corner or trace any other shape provided the "
    "tension T = λv².",
)
_SHAPE = Source(
    cite=f"{_CITE}, after Eq. (0.1)",
    url=_URL,
    quote="The cancelation of r also means that a chain flowing along its own length can (in the absence of forces "
    "other than tension) form a steady state tracing any shape. This fact has been known since at least the 1850s: "
    "it features in Routh’s dynamics textbook (Routh, 1860)",
)
_WAVE = Source(
    cite=f"{_CITE}, the paragraph before the conclusions",
    url=_URL,
    quote="the wave speed on a chain is given by √(T/λ) where T is the tension. At the apex of the fountain we have "
    "TC = λv² and hence the wave speed and the actual speed of the chain are the same. Backward propagating waves "
    "will appear frozen at the apex.",
)
_LARIAT = Source(
    cite="Wikipedia, “Lariat chain”",
    url="https://en.wikipedia.org/wiki/Lariat_chain",
    quote="The speed of the chain is arranged to equal the wave speed of transverse waves, so that waves moving "
    "against the motion of the chain appear to be standing still.",
)
_STOKES = Source(
    cite="Wikipedia, “Projectile motion”, §Trajectory of a projectile with Stokes drag, Eq. (1b)",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="the linear dependence of F_air on v causes a very simple differential equation of motion d/dt (v_x, v_y) "
    "= (−μ v_x, −g − μ v_y) in which the 2 cartesian components become completely independent … The mass of the "
    "projectile will be denoted by m, and μ := k/m. … x(t) = (v_x0/μ)(1 − e^(−μt)) (1b)",
)

#: The page's chain at its speed, without gravity or drag: the shape it hangs
#: in is then one a running chain keeps as it is.
_FREE = engine.Lasso(gravity_m_s2=0.0, drag_per_s=0.0)
#: The page's loop, as it starts: Earth's gravity, the page's drag.
_PAGE = engine.Lasso()
#: When the tap and the throw come: the chain has run round its wheel once
#: by then, and settled from its start.
_TAP_S = 0.2
_THROW_S = 0.2
#: When the kink running with the chain is read: once the tap's step has
#: formed and before it reaches the bottom's turn, 12 and 28 ms after the tap.
_RUNNING_S = (0.012, 0.028)
#: When the kink running against it is read: 50 and 250 ms after.
_STANDING_S = (0.05, 0.25)
#: When the thrown loop's shape is compared (once the wheel's last push has
#: run round it), and how long after the throw its flight is read: before it
#: lands, 0.8 s after.
_SHAPE_S = (0.1, 0.5)
_FLIGHT_S = 0.5


def _steps(time_s: float) -> int:
    return round(time_s / engine.STEP_S)


def _stepped(
    lasso: engine.Lasso, x: list[float], u: list[float], time_s: float, on_wheel: bool
) -> tuple[list[float], list[float]]:
    a = engine.accelerations(lasso, on_wheel)
    for _ in range(_steps(time_s)):
        x, u = numerics.rk4_second_order(a, x, u, engine.STEP_S)
    return x, u


@cache
def _before_tap() -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The chain without gravity, run round its wheel up to the tap."""
    x, u = engine.start(_FREE)
    x, u = _stepped(_FREE, x, u, _TAP_S, True)
    return tuple(x), tuple(u)


@cache
def _reference() -> tuple[float, ...]:
    """The chain as it ran just before the tap, from its highest bead on, so
    that the strand running down lies in one stretch of it."""
    x = _before_tap()[0]
    top = max(range(engine.BEADS), key=lambda i: x[2 * i + 1])
    return x[2 * top :] + x[: 2 * top]


def _across(reference: tuple[float, ...], px: float, py: float) -> tuple[float, float]:
    """Where the point lies against the chain as it ran: how far along it from
    its bead 0, and how far across, positive into the loop (to the right of the
    running chain)."""
    best, along, across = math.inf, 0.0, 0.0
    start = 0.0
    n = engine.BEADS
    for i in range(n):
        j = (i + 1) % n
        ax, ay = reference[2 * i], reference[2 * i + 1]
        dx, dy = reference[2 * j] - ax, reference[2 * j + 1] - ay
        length = math.hypot(dx, dy)
        q = min(1.0, max(0.0, ((px - ax) * dx + (py - ay) * dy) / (length * length)))
        cx, cy = ax + q * dx, ay + q * dy
        far = math.hypot(px - cx, py - cy)
        if far < best:
            best = far
            along = start + q * length
            across = ((px - cx) * dy - (py - cy) * dx) / length
        start += length
    return along, across


def _kinks(reference: tuple[float, ...], x: list[float], half: float) -> tuple[float, float]:
    """Along the strand that runs down (right of the axle, below it), where
    the beads' distance across first and last crosses ``half``: the kink
    running against the chain and the one running with it, m along."""
    points = sorted(
        _across(reference, x[2 * i], x[2 * i + 1]) for i in range(engine.BEADS) if x[2 * i] > 0 and x[2 * i + 1] < -0.02
    )
    crossings = [
        s1 + (half - o1) * (s2 - s1) / (o2 - o1)
        for (s1, o1), (s2, o2) in itertools.pairwise(points)
        if (o1 - half) * (o2 - half) < 0
    ]
    if not crossings:
        raise ValueError("no kink on the strand")
    return crossings[0], crossings[-1]


def _step(x: list[float]) -> float:
    """The step the tap has left on the strand: the largest distance across."""
    reference = _reference()
    return max(
        _across(reference, x[2 * i], x[2 * i + 1])[1]
        for i in range(engine.BEADS)
        if x[2 * i] > 0 and x[2 * i + 1] < -0.02
    )


@cache
def _after_tap(times: tuple[float, ...]) -> tuple[tuple[float, ...], ...]:
    """The chain at ``times`` after the tap."""
    x, u = (list(v) for v in _before_tap())
    u = engine.tap(x, u, engine.TAP_X_M, engine.TAP_Y_M)
    out, done = [], 0.0
    for time in times:
        x, u = _stepped(_FREE, x, u, time - done, True)
        done = time
        out.append(tuple(x))
    return tuple(out)


def _kink_speed(which: int, times: tuple[float, float]) -> float:
    """How fast a kink moves along the strand in the room, m/s: ``which`` 0 the
    one against the chain, 1 the one with it. Read against the step as it
    stands at the later time."""
    first, last = (list(x) for x in _after_tap(times))
    half = _step(last) / 2
    reference = _reference()
    return (_kinks(reference, last, half)[which] - _kinks(reference, first, half)[which]) / (times[1] - times[0])


def _pull_hand() -> float:
    """Eq. (0.1): T = λv²."""
    return _FREE.density_kg_m * _FREE.speed_m_s**2


def _pull_measured() -> float:
    """The pull in the link at the page's tap point, on the strand running
    down, just before the tap."""
    x = list(_before_tap()[0])
    return engine.link_n(_FREE, x, engine.nearest(x, engine.TAP_X_M, engine.TAP_Y_M)[0])


@cache
def _flight() -> tuple[float, tuple[tuple[float, ...], ...]]:
    """The page's loop thrown off its wheel: its centre's x at the throw, and
    the chain at the two times of :data:`_SHAPE_S` and at :data:`_FLIGHT_S`
    after it."""
    x, u = engine.start(_PAGE)
    x, u = _stepped(_PAGE, x, u, _THROW_S, True)
    thrown_x = engine.centre_m(x)[0]
    u = engine.throw(u)
    out, done = [], 0.0
    for time in (*_SHAPE_S, _FLIGHT_S):
        x, u = _stepped(_PAGE, x, u, time - done, False)
        done = time
        out.append(tuple(x))
    return thrown_x, tuple(out)


def _shape_change_mm() -> float:
    """How far the thrown loop's shape has moved between the two times: each
    bead's distance, its centre of mass on the earlier one's, from the earlier
    loop, the largest of them."""
    first, second = _flight()[1][:2]

    def centred(x: tuple[float, ...]) -> tuple[float, ...]:
        cx, cy = engine.centre_m(list(x))
        return tuple(c - (cx if k % 2 == 0 else cy) for k, c in enumerate(x))

    before, after = centred(first), centred(second)
    return 1000 * max(abs(_across(before, after[2 * i], after[2 * i + 1])[1]) for i in range(engine.BEADS))


def _travel_measured() -> float:
    thrown_x, states = _flight()
    return engine.centre_m(list(states[2]))[0] - thrown_x


def _travel_hand() -> float:
    """Eq. (1b): x(t) = (v_x0/μ)·(1 − e^(−μt)), the throw's forward speed, the
    page's drag as μ."""
    mu = _PAGE.drag_per_s
    return engine.THROW_X_M_S / mu * (1 - math.exp(-mu * _FLIGHT_S))


def _setting(
    lasso: engine.Lasso, *, tap_s: float | None = None, throw_s: float | None = None, time_s: float
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the wheel's speed, gravity and drag,
    when it taps and throws, and where it stops the clock."""
    out: dict[str, float | str] = {
        "speed_m_s": lasso.speed_m_s,
        "gravity_m_s2": lasso.gravity_m_s2,
        "drag_per_s": lasso.drag_per_s,
        "time_s": time_s,
    }
    if tap_s is not None:
        out["tap_s"] = tap_s
    if throw_s is not None:
        out["throw_s"] = throw_s
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="pull",
        unit="N",
        expected=_pull_hand,
        measured=_pull_measured,
        # The links stretch by 1.4 % under the pull, so the chain weighs that
        # much less a metre: 1.3 % here.
        tolerance=0.02,
        sources=(_PULL,),
        setting=_setting(_FREE, time_s=_TAP_S),
    ),
    Case(
        key="running",
        unit="m/s",
        # With the chain at v, a wave at √(T/λ) along it, T = λv².
        expected=lambda: _FREE.speed_m_s + math.sqrt(_pull_hand() / _FREE.density_kg_m),
        measured=lambda: _kink_speed(1, _RUNNING_S),
        # A chain of 3 cm links carries a short kink not quite as it does a
        # long wave: 0.12 % here.
        tolerance=0.03,
        sources=(_WAVE, _PULL),
        derived=True,
        setting=_setting(_FREE, tap_s=_TAP_S, time_s=_TAP_S + _RUNNING_S[1]),
    ),
    Case(
        key="standing",
        unit="m/s",
        # Against the chain: v − √(T/λ) with T = λv², nought.
        expected=lambda: 0.0,
        measured=lambda: _kink_speed(0, _STANDING_S),
        # Absolute, m/s: the beads pass through the kink 3 cm apart, and a
        # short kink slips a little; 0.014 m/s here, a four-hundredth of v.
        tolerance=0.1,
        sources=(_WAVE, _LARIAT, _PULL),
        derived=True,
        setting=_setting(_FREE, tap_s=_TAP_S, time_s=_TAP_S + _STANDING_S[1]),
    ),
    Case(
        key="shape",
        unit="mm",
        expected=lambda: 0.0,
        measured=_shape_change_mm,
        # Absolute, mm: 80 beads draw the curve to a few millimetres; 4.9 mm
        # here, on a loop 0.9 m tall.
        tolerance=10.0,
        sources=(_SHAPE,),
        derived=True,
        setting=_setting(_PAGE, throw_s=_THROW_S, time_s=_THROW_S + _SHAPE_S[1]),
    ),
    Case(
        key="travel",
        unit="m",
        expected=_travel_hand,
        measured=_travel_measured,
        # The loop's own sway on the wheel before the throw, 1.2 mm/s against
        # the throw's 2 m/s: 6 · 10⁻⁴ here.
        tolerance=1e-3,
        sources=(_STOKES,),
        derived=True,
        setting=_setting(_PAGE, throw_s=_THROW_S, time_s=_THROW_S + _FLIGHT_S),
    ),
)
