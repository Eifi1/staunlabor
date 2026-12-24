"""The train that floats on current: magnets that run over a track of shorted
coils, and from a certain speed on are carried by the currents they start there.

The exhibit ``maglev``: one car of a train with a Halbach array of magnets under
it, on wheels, over coils that no supply feeds. The visitor sets the speed, the
car's mass, how long a current lives on in a coil, and how long a wave of the
magnets is.

**The source.** R. F. Post and D. D. Ryutov, "The Inductrack Approach to Magnetic
Levitation", MAGLEV 2000 (LLNL report UCRL-JC-138593), and their longer report
UCRL-ID-124115 (1996). The numbers in brackets are the first paper's equations.

**The current** (:func:`current_share`). A coil has an inductance ``L`` and a
resistance ``R``; the magnets passing over it drive ``L·dI/dt + R·I = ω·φ0·cos ωt``
(1), ``ω = k·v``, ``k = 2π/λ``. The solution (2) has one part in step with the field
that lifts and one a quarter wave earlier that only brakes; the second is ``R/(ωL)``
of the first. ``R/(ωL) = v_t/v`` with the **transition speed** ``v_t = R/(k·L)``, at
which the lift is half its limit. ``L/R`` is the time in which a current left to
itself falls to 37 %: the reader's ``decay_ms``.

**The forces** (:func:`limit_n`, :func:`figures`). Lift ``F∞·v²/(v² + v_t²)`` and drag
``F∞·v·v_t/(v² + v_t²)`` (10, 11), so lift over drag is ``v/v_t`` (12). For the flat
track ``F∞ = A·B0²/μ0·e^(−2ky)`` (16, whose ``w/P_c`` is "nearly equal to 1.0" there and
is 1 here), ``y`` the distance from the magnets to the middle of the conductors.

**The height** (derived). On its wheels the car is at 3 cm. Once the lift there is
more than the weight it rises until both are equal:
``y = ln(A·B0²/(μ0·m·g)·v²/(v² + v_t²))/(2k)``. It lifts off at ``v_t/√(F∞/(m·g) − 1)``;
floating, the drag is ``m·g·v_t/v`` and the power ``m·g·v_t``, whatever the speed.
Pushed down or lifted a little it comes back ``√(2·k·g)/2π`` times a second.

**This car.** 40 tonnes and 8 MW against the air at 500 km/h are the paper's example,
1 tesla its field for magnets a quarter wave thick, 3 cm its example's height, a wave
of 0.5 m the 1996 report's. The two square metres of magnets are chosen here.

**What it leaves out.** The run is steady at every speed: the car takes its height at
once and does not bounce, although nothing here would damp it. The motor is as strong
as it has to be; wheels roll without friction. The array has no ends. The wires are
thin against the wave, so the rise of their resistance at high frequency is missing.
Nothing says whether the car stays in the middle of its track.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MU0 = 4e-7 * math.pi
G = 9.80665
#: The field at the magnets' lower face, tesla, and their area under the car, m².
FIELD_T = 1.0
AREA_M2 = 2.0
#: From the magnets to the middle of the conductors while the car stands on its wheels, m.
WHEEL_M = 0.03
MOST_KMH = 500.0
#: What the air takes at :data:`MOST_KMH`, watts.
AIR_W = 8e6


@dataclass(frozen=True)
class Setup:
    """The car's mass, t, the time in which a coil's current falls to 37 %, ms, and a wave of the magnets, m."""

    mass_t: float = 40.0
    decay_ms: float = 80.0
    wave_m: float = 0.5

    def __post_init__(self) -> None:
        for value, low, high, what in (
            (self.mass_t, 10.0, 100.0, "the car's mass, t"),
            (self.decay_ms, 10.0, 200.0, "the current's decay, ms"),
            (self.wave_m, 0.2, 0.8, "the magnets' wave, m"),
        ):
            if not low <= value <= high:
                raise ValueError(f"{what}, is {low:g} to {high:g}")


@dataclass(frozen=True)
class MaglevFigures:
    """What the page shows at one speed."""

    transition_kmh: float
    #: Where the car leaves its wheels; ``None`` if it is too heavy at any speed.
    liftoff_kmh: float | None
    #: The most the magnets could carry at the wheels' height, at any speed, t.
    most_t: float
    #: The lift as a share of its limit at the same height.
    lift_share: float
    lift_n: float
    #: The share of the weight the magnets carry.
    carried: float
    floats: bool
    gap_cm: float
    #: The height it would come near if it went faster and faster; ``None`` if it never floats.
    top_cm: float | None
    drag_n: float
    air_n: float
    #: What the magnets' drag costs, kW.
    power_kw: float
    #: The magnets' strongest drag on the way up from rest, and where.
    hump_n: float
    hump_kmh: float
    #: How often the floating car would bob, 1/s.
    bounce_hz: float | None


def _wavenumber(s: Setup) -> float:
    return 2 * math.pi / s.wave_m


def _transition_m_s(s: Setup) -> float:
    return 1000 / (_wavenumber(s) * s.decay_ms)


def _check_speed(speed_kmh: float) -> None:
    if not 0 <= speed_kmh <= MOST_KMH:
        raise ValueError(f"the train runs at naught to {MOST_KMH:g} km/h")


def limit_n(s: Setup, gap_m: float) -> float:
    """The lift the magnets come near at high speed, ``gap_m`` above the conductors, N."""
    return AREA_M2 * FIELD_T**2 / MU0 * math.exp(-2 * _wavenumber(s) * gap_m)


def current_share(s: Setup, speed_kmh: float, x_m: float) -> float:
    """The current in the coil that is just ``x_m`` along the array (0: under a magnet that points down; the train
    runs towards more ``x``), as a share of the strongest at high speed; positive out of the page."""
    _check_speed(speed_kmh)
    if speed_kmh == 0:
        return 0.0
    behind = _transition_m_s(s) / (speed_kmh / 3.6)
    phase = _wavenumber(s) * x_m
    return (behind * math.cos(phase) - math.sin(phase)) / (1 + behind**2)


def _hump(s: Setup, liftoff: float | None, transition: float) -> tuple[float, float]:
    """The strongest drag from rest to the top speed, N, and its speed: on the wheels it grows up to the transition
    speed; a car that lifts off sooner feels it most as it leaves them."""
    at = transition if liftoff is None else min(liftoff, transition)
    return limit_n(s, WHEEL_M) * at * transition / (at**2 + transition**2), at


def figures(s: Setup, speed_kmh: float) -> MaglevFigures:
    _check_speed(speed_kmh)
    v = speed_kmh / 3.6
    k, transition = _wavenumber(s), _transition_m_s(s)
    weight = 1000 * s.mass_t * G
    most = limit_n(s, WHEEL_M)
    share = v**2 / (v**2 + transition**2)
    can = most > weight
    liftoff = transition / math.sqrt(most / weight - 1) if can else None
    floats = most * share > weight
    lift = weight if floats else most * share
    gap = WHEEL_M + (math.log(most * share / weight) / (2 * k) if floats else 0.0)
    drag = lift * transition / v if v > 0 else 0.0
    hump, hump_at = _hump(s, liftoff, transition)
    return MaglevFigures(
        transition_kmh=3.6 * transition,
        liftoff_kmh=None if liftoff is None else 3.6 * liftoff,
        most_t=most / G / 1000,
        lift_share=share,
        lift_n=lift,
        carried=lift / weight,
        floats=floats,
        gap_cm=100 * gap,
        top_cm=100 * (WHEEL_M + math.log(most / weight) / (2 * k)) if can else None,
        drag_n=drag,
        air_n=AIR_W * (speed_kmh / MOST_KMH) ** 2 / (MOST_KMH / 3.6),
        power_kw=drag * v / 1000,
        hump_n=hump,
        hump_kmh=3.6 * hump_at,
        bounce_hz=math.sqrt(2 * k * G) / (2 * math.pi) if floats else None,
    )
