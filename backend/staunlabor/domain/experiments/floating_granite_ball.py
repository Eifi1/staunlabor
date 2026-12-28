"""A ton of stone on water: a granite ball in a socket that fits it, a film of
water a few tenths of a millimetre thick between them, and a hand that turns it
(the page ``granitefountain``).

**Why it does not float** (:func:`figures`). Granite is 2.75 times as dense as
water. Of the ball only the cap in the socket is in the water, ``(2 + c)(1 −
c)²/4`` of its volume with ``c = cos θ_m``, ``θ_m`` the angle from the lowest
point to the socket's rim; Archimedes' push on it is that share over 2.75.

**The film** (:func:`film_m`, :func:`pressure_pa`). A pump presses ``Q`` through a
hole at the bottom of the socket, and the water creeps up all round to the rim.
Snoeijer and van der Weele, "Physics of the granite sphere fountain" (*Am. J.
Phys.* 82, 1029, 2014), take a film of one thickness ``h``, thin against the
ball's radius ``R``, and creeping flow. The pressure above the air's at the angle
``θ`` is ``6·μ·Q/(π·h³)·ln[(1 − cos θ_m)·sin θ/((1 − cos θ)·sin θ_m)]`` (eq. 26);
its push upward, ``6·μ·Q·R²·(1 − cos θ_m)/h³`` (eq. 27), is the ball's weight, and
that fixes the film, ``h³ = 9·(1 − cos θ_m)·μ·Q/(2π·R·g·ρ)`` (eq. 28).

**The water's inertia, an estimate** (:func:`estimate_m`, :func:`most_flow_l_min`).
The water slows as it spreads, and by Bernoulli's law that sucks the ball down.
Eq. 28 leaves it out; for a flow between two discs they quote Armengol et al.'s
term, ``27·ρ_w·Q²/(140·π²·h²)·(1/r² − 1/r_m²)`` (eq. 31). Taken over the ball with
``r = R·sin θ`` from the inlet to the rim (derived), its pull downward is
``B·Q²/h²``, ``B = 27·ρ_w/(140·π)·(2·ln(s_m/s_0) − 1 + s_0²/s_m²)`` with ``s = sin
θ``; the balance ``W·h³ + B·Q²·h = A·Q`` has one film for each flow, and that film
is thickest at ``Q = A/(2·B·h)``, ``h⁴ = A²/(4·B·W)``: more water then lifts less.
It is rough: the pull hangs on the logarithm of the inlet's size, which no source
has for a real ball (the paper leaves out the first 0.05 rad), and near so small
an inlet the formula's pressure falls below a vacuum's.

**The turning** (:func:`course`). The socket stands, the ball's surface moves, and
the water's speed grows straight across the film (the paper's eq. 32). The paper
sums the shear for a wheel only and for the ball gives a scaling, ``T ~
μ·R⁴·ω/h``. Summed over the cap (derived) it is ``T = c·ω``, ``c = μ·R⁴·k/h``,
``k = ∫(1 − (a·n)²)dΩ`` over the cap, ``a`` the axis: ``k = 2π·(2/3 − c + c³/3)``
about the upright axis and ``k = 2π·(1 − c) − π·(2/3 − c + c³/3)`` about a level
one. Turning a ball in its own shape moves as much water into every place as out
of it, so the pressure stays as it was. With the ball's ``I = (2/5)·M·R²`` and a hand
pushing for :data:`PUSH_S` at the arm ``R``: ``I·dω/dt = F·R − c·ω``.

**What it leaves out**, and it is not little: on a ball of a metre in Patras the
paper measured the turning about a level axis to die away with 220 s
(:data:`MEASURED_TAU_S`), a third of what the film's shear alone gives here. They
timed some 40 turns, about five minutes (:data:`MEASURED_FOR_S`); what comes after
is their exponential carried on, and that the ball comes to rest nobody says. The
water that leaves takes some of the turning with it; an inlet off the middle, which
turns a ball by itself; the socket's own pocket, roughness, splashing, the air. The
film's thickness is taken from eq. 28, not from the estimate. Without water the ball
rests on stone, and the friction named is ``f·W`` with granite's ``f ≈ 0.6``; when
the pump stops the ball is set down at once.

Sources: see :mod:`staunlabor.domain.checks.granitefountain`.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import SOLID_BALL_INERTIA, G

#: Granite's density, kg/m³, water's viscosity, Pa·s, and density, kg/m³, granite on granite's friction, and the angle from the ball's
#: lowest point to the socket's rim, rad (35°): all Snoeijer and van der Weele's.
GRANITE_KG_M3 = 2750.0
WATER_PA_S = 1.0e-3
WATER_KG_M3 = 1000.0
FRICTION = 0.6
RIM_RAD = math.radians(35.0)
#: Where the inlet ends, rad from the lowest point: the region the paper leaves out.
INLET_RAD = 0.05
#: How long the hand pushes, s (the page's assumption), and how long the page watches, s.
PUSH_S = 3.0
WATCH_S = 1800.0
#: The paper's measured film, m, its error, and the time in which the turning fell to 1/e, s: a ball of a metre in Patras.
MEASURED_FILM_M = (0.30e-3, 0.05e-3)
MEASURED_TAU_S = 220.0
#: How long they followed it, s: some 40 turns, the first in 4 s, at that fading (worked out, the paper gives the turns).
MEASURED_FOR_S = 290.0

#: The bounds: the ball's diameter, m; the pump, L/min (naught: off); the hand's push, N; the axes.
DIAMETER_M = (0.6, 2.7)
FLOW_L_MIN = (0.0, 200.0)
PUSH_N = (10.0, 100.0)
AXES = ("level", "upright")

#: What the socket's rim makes of the film's formulas.
_COS = math.cos(RIM_RAD)
_SIN = math.sin(RIM_RAD)
_CAP = 2 / 3 - _COS + _COS**3 / 3


@dataclass(frozen=True)
class Fountain:
    """The ball, its pump and the hand that turns it, as the page starts them."""

    diameter_m: float = 1.0
    #: Naught: the pump is off.
    flow_l_min: float = 90.0
    push_n: float = 50.0
    #: The axis the hand turns the ball about: "level", as a wheel rolls, or "upright", as a top spins.
    axis: str = "level"

    def __post_init__(self) -> None:
        _within(self.diameter_m, DIAMETER_M, "the ball is 0.6 to 2.7 m across")
        _within(self.flow_l_min, FLOW_L_MIN, "the pump presses 0 to 200 L/min")
        _within(self.push_n, PUSH_N, "the hand pushes with 10 to 100 N")
        if self.axis not in AXES:
            raise ValueError("the ball turns about a level or an upright axis")


@dataclass(frozen=True)
class FountainFigures:
    """The page's numbers for one fountain; ``None`` where only the pump's water gives them one."""

    mass_kg: float
    weight_n: float
    #: Archimedes' share of the weight.
    buoyancy_share: float
    #: The mean pressure above the air's under the ball: the weight over the socket's opening.
    mean_pa: float
    film_m: float | None
    #: The film with the water's inertia, and the flow at which that film is thickest: estimates.
    estimate_m: float | None
    most_flow_l_min: float
    #: Stone on stone.
    friction_n: float
    #: After one push from rest: the turning, and the force at the hand's arm with which the film holds it back.
    pushed_rad_s: float
    hold_n: float
    #: How long the turning takes to fall to 1/e, by the film's shear alone.
    tau_s: float | None


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def _mass_kg(ball: Fountain) -> float:
    return 4 / 3 * math.pi * (ball.diameter_m / 2) ** 3 * GRANITE_KG_M3


def _lift(ball: Fountain) -> float:
    """``A = 6·μ·R²·(1 − cos θ_m)``: the film's push upward is ``A·Q/h³``."""
    return 6 * WATER_PA_S * (ball.diameter_m / 2) ** 2 * (1 - _COS)


def _pull() -> float:
    """``B``: the inertia's pull downward is ``B·Q²/h²``."""
    inlet = math.sin(INLET_RAD)
    return 27 * WATER_KG_M3 / (140 * math.pi) * (2 * math.log(_SIN / inlet) - 1 + (inlet / _SIN) ** 2)


def film_m(ball: Fountain) -> float | None:
    """The film that carries the ball in creeping flow; none with the pump off."""
    if ball.flow_l_min == 0:
        return None
    return (_lift(ball) * ball.flow_l_min / 60_000 / (_mass_kg(ball) * G)) ** (1 / 3)


def estimate_m(ball: Fountain) -> float | None:
    """The film with the water's inertia: the one root of ``h³ + p·h = q``."""
    if ball.flow_l_min == 0:
        return None
    flow, weight = ball.flow_l_min / 60_000, _mass_kg(ball) * G
    p, q = _pull() * flow * flow / weight, _lift(ball) * flow / weight
    root = math.sqrt(p / 3)
    return 2 * root * math.sinh(math.asinh(q / (2 * root**3)) / 3)


def most_flow_l_min(ball: Fountain) -> float:
    """The flow at which the estimated film is thickest."""
    lift, pull = _lift(ball), _pull()
    thickest = (lift * lift / (4 * pull * _mass_kg(ball) * G)) ** (1 / 4)
    return 60_000 * lift / (2 * pull * thickest)


def pressure_pa(ball: Fountain, angle_rad: float) -> float:
    """The pressure above the air's at an angle from the lowest point, between the inlet's edge and the rim; naught with the pump off."""
    _within(angle_rad, (INLET_RAD, RIM_RAD), "a place in the socket is from the inlet's edge to the rim")
    film = film_m(ball)
    if film is None:
        return 0.0
    ratio = (1 - _COS) * math.sin(angle_rad) / ((1 - math.cos(angle_rad)) * _SIN)
    return 6 * WATER_PA_S * ball.flow_l_min / 60_000 / (math.pi * film**3) * math.log(ratio)


def _tau_s(ball: Fountain) -> float | None:
    """``I/c``."""
    film = film_m(ball)
    if film is None:
        return None
    radius = ball.diameter_m / 2
    shape = 2 * math.pi * _CAP if ball.axis == "upright" else 2 * math.pi * (1 - _COS) - math.pi * _CAP
    return SOLID_BALL_INERTIA * _mass_kg(ball) * film / (WATER_PA_S * radius**2 * shape)


def course(ball: Fountain, omega_rad_s: float, push_s: float, t_s: float) -> float:
    """How fast the ball turns, rad/s, ``t_s`` after a push of ``push_s`` began at ``omega_rad_s``; it stands with the pump off."""
    if not all(math.isfinite(v) and v >= 0 for v in (omega_rad_s, push_s, t_s)):
        raise ValueError("a turning, a push and a moment are naught or more")
    tau = _tau_s(ball)
    if tau is None:
        return 0.0
    # F·R/c = F·R·τ/I.
    towards = ball.push_n * tau / (SOLID_BALL_INERTIA * _mass_kg(ball) * ball.diameter_m / 2)
    pushed = min(push_s, t_s)
    omega = towards + (omega_rad_s - towards) * math.exp(-pushed / tau)
    return omega * math.exp(-(t_s - pushed) / tau)


def figures(ball: Fountain) -> FountainFigures:
    """The page's numbers for ``ball``."""
    mass, radius, tau = _mass_kg(ball), ball.diameter_m / 2, _tau_s(ball)
    pushed = course(ball, 0.0, PUSH_S, PUSH_S)
    return FountainFigures(
        mass_kg=mass,
        weight_n=mass * G,
        buoyancy_share=(2 + _COS) * (1 - _COS) ** 2 / 4 * WATER_KG_M3 / GRANITE_KG_M3,
        mean_pa=mass * G / (math.pi * (radius * _SIN) ** 2),
        film_m=film_m(ball),
        estimate_m=estimate_m(ball),
        most_flow_l_min=most_flow_l_min(ball),
        friction_n=FRICTION * mass * G,
        pushed_rad_s=pushed,
        hold_n=0.0 if tau is None else SOLID_BALL_INERTIA * mass * radius * pushed / tau,
        tau_s=tau,
    )
