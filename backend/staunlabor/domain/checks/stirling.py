"""The Stirling engine, checked: the work per turn on hot water against
Schmidt's closed form (Urieli's summary, for the alpha engine the desk
engine's sinusoids amount to), the efficiency against Carnot's, the ideal
Stirling cycle's work beside it, and the flywheel's time loop settling where
the work per turn pays for the friction, forwards on hot water and backwards
on ice.

What the page calls through its port (``simulate/stirling.ts``): ``cycle``
for the loop's work, heats and the ideal cycle, and ``step`` for the
flywheel. The expected values are worked out here from the sources' formulas
and the build's sizes, never from the engine's own functions; only the
measured side runs the engine.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stirling as engine

_SCHMIDT = Source(
    cite="I. Urieli, “Stirling Cycle Machine Analysis”, Ohio University, Chapter 3b, Schmidt Analysis – Equation "
    "Summary (the equations are an image on the page, Schm_equations.gif, written out here)",
    url="https://people.ohio.edu/urieli/stirling/isothermal/Schm_summary.html",
    quote="Vc = Vclc + Vswc (1+cos θ)/2 Ve = Vcle + Vswe [1+cos(θ+α)]/2 Wc = Qc = π Vswc p_mean sin β (√(1−b²) − 1)/b "
    "We = Qe = π Vswe p_mean sin(β − α) (√(1−b²) − 1)/b W = Wc + We η = W / Qe = 1 − Tk / Th where tan β = "
    "(Vswe sin α / Th) / (Vswe cos α / Th + Vswc / Tk) c = ½ √((Vswe/Th)² + 2 (Vswe/Th)(Vswc/Tk) cos α + "
    "(Vswc/Tk)²) s = [Vswc/2 Tk + Vclc/Tk + Vk/Tk + Vr ln(Th/Tk)/(Th − Tk) + Vh/Th + Vswe/2 Th + Vcle/Te] b = c / s "
    "p_mean = M R / (s √(1 − b²))",
)
_EQUIVALENT = Source(
    cite="I. Urieli, “Stirling Cycle Machine Analysis”, Ohio University, Chapter 3b – The Schmidt Analysis",
    url="https://people.ohio.edu/urieli/stirling/isothermal/Schmidt.html",
    quote="Vc = Vclc + Vswc (1 + cos θ) / 2 Ve = Vcle + Vswe (1 + cos (θ + α)) / 2 where Vcl and Vsw represent "
    "respectively clearence and swept volumes, and θ is the cycle angle. Note that the following Schmidt analysis "
    "is done specifically for an Alpha type engine. For Beta or Gamma type engines we examine the equivalent "
    "sinusoidal volume variations to determine the effective Vclc, Vswc, Vcle, Vswe, and α required for this "
    "analysis.",
)
_TRIANGLE = Source(
    cite="I. Urieli, “Stirling Cycle Machine Analysis”, Ohio University, Chapter 3b – The Schmidt Analysis, the "
    "right-angled triangle that defines β and c (an image on the page, Schm_eqn2.gif, written out here)",
    url="https://people.ohio.edu/urieli/stirling/isothermal/Schmidt.html",
    quote="In order to simplify the pressure equation we now consider a trigonometric substitution of β and c as "
    "defined by the following right-angled triangle … c sin β = Vswe sin α / 2 Th … c cos β = Vswe cos α / 2 Th + "
    "Vswc / 2 Tk",
)
_CARNOT = Source(
    cite="Wikipedia, “Carnot cycle”, §Efficiency, Eq. 3",
    url="https://en.wikipedia.org/wiki/Carnot_cycle#Efficiency",
    quote="The efficiency η is defined to be: η = W/Q_H = (Q_H − Q_C)/Q_H = 1 − T_C/T_H (3) where W is the work done "
    "by the engine system (energy exiting the system as work), … Q_H > 0 is the heat put into the engine system "
    "(heat energy entering the system), T_C is the absolute temperature of the cold reservoir, and T_H is the "
    "absolute temperature of the hot reservoir. … Carnot's theorem is a formal statement of this fact: No engine "
    "operating between two heat reservoirs can be more efficient than a Carnot engine operating between those same "
    "reservoirs.",
)
_DESK_CARNOT = Source(
    cite="W. Yeadon and M. Quinn, “Thermodynamics education for energy transformation: a Stirling Engine "
    "experiment”, arXiv:2105.08142 (2021), Appendix A, Eq. A.3",
    url="https://arxiv.org/abs/2105.08142",
    quote="Through combining equations A.1 and A.2 the Carnot efficiency can thus be recovered η = W/QH = "
    "−nR(TH − TC) · ln CR / (−nRTH · ln CR) = 1 − TC/TH (A.3) … However our simplified view does not take into "
    "account the additional terms included in QH such as regenerative heat loss",
)
_IDEAL = Source(
    cite="W. Yeadon and M. Quinn, “Thermodynamics education for energy transformation: a Stirling Engine "
    "experiment”, arXiv:2105.08142 (2021), §2.2, Eq. 8",
    url="https://arxiv.org/abs/2105.08142",
    quote="The ratio of the maximum volume of work fluid, V2, to the minimum volume of the work fluid, V1, is called "
    "the compression ration, CR. … Wgas = W1→2 + W3→4 = nRTH · ln(V2/V1) + nRTC · ln(V1/V2) = nRTH · ln CR + "
    "nRTC · ln(1/CR) = nR (TH − TC) · ln CR (8)",
)
_FLIPPED = Source(
    cite="W. Yeadon and M. Quinn, “Thermodynamics education for energy transformation: a Stirling Engine "
    "experiment”, arXiv:2105.08142 (2021), §5 Discussion and Conclusion",
    url="https://arxiv.org/abs/2105.08142",
    quote="Due to ∆T being a temperature difference, it is possible to drive the Stirling Engine through a colder TC "
    "rather than a hotter TH. This can be achieved though setting the Stirling Engine on a Petri dish full of dry "
    "ice to cool the bottom plate to around −70 °C. … Interestingly, placing the dry ice on the top plate of the "
    "Stirling Engine will cause the wheel to spin in the opposite direction as the TC and TH plates are ”flipped”.",
)
_TORQUE_WORK = Source(
    cite="Wikipedia, “Torque”, §Relationship with power and energy",
    url="https://en.wikipedia.org/wiki/Torque#Relationship_with_power_and_energy",
    quote="Similarly, if torque is allowed to act through an angular displacement, it is doing work. Mathematically, "
    "for rotation about a fixed axis through the center of mass, the work W can be expressed as W = ∫θ₁θ₂ τ dθ, "
    "where τ is torque, and θ₁ and θ₂ represent (respectively) the initial and final angular positions of the body. "
    "It follows from the work–energy principle that W also represents the change in the rotational kinetic energy "
    "Er of the body, given by Er = ½Iω²",
)

#: Kelvin at 0 °C, typed in again rather than read from the engine.
_ZERO_C = 273.15
#: The room's air, the engine's mean pressure: one standard atmosphere.
_P_MEAN = 101_325.0

_HOT_WATER = engine.StirlingEngine(plate_c=80.0)
_ICE = engine.StirlingEngine(plate_c=0.0)

#: How long the flywheel runs before it is timed, and over how many turns:
#: thirty seconds are ten of its spin-up times, I/b = 2.9 s.
_SETTLE_S = 30.0
_TURNS = 20


def _schmidt(e: engine.StirlingEngine) -> dict[str, float]:
    """Urieli's alpha engine for the desk engine. The space below the displacer
    is the expansion space at the plate's temperature: ``V_d + (V_D/2)(1 − cos θ)``.
    The space above it and the power cylinder,
    ``V_d + V_D/2 + V_P/2 + (V_D/2) cos θ − (V_P/2) cos(θ − φ)``, is one sinusoid,
    ``A·cos(θ + δ)`` about its middle, with ``A cos δ = V_D/2 − (V_P/2) cos φ`` and
    ``A sin δ = (V_P/2) sin φ``. With Urieli's angle at ``θ + δ`` that is his
    compression space, ``Vswc = 2A`` and ``Vclc`` its least volume, and the space
    below leads it by ``α = π − δ``."""
    displacer = math.pi / 4 * e.chamber_m**2 * e.displacer_stroke_m
    piston = math.pi / 4 * e.bore_m**2 * e.stroke_m
    dead = math.pi / 4 * e.chamber_m**2 * e.clearance_m
    phi = math.radians(e.phase_deg)
    a_cos = displacer / 2 - piston / 2 * math.cos(phi)
    a_sin = piston / 2 * math.sin(phi)
    amplitude = math.hypot(a_cos, a_sin)
    vswc = 2 * amplitude
    vclc = dead + displacer / 2 + piston / 2 - amplitude
    vswe, vcle = displacer, dead
    alpha = math.pi - math.atan2(a_sin, a_cos)
    th, tk = e.plate_c + _ZERO_C, e.room_c + _ZERO_C
    # β from its triangle: c sin β and c cos β, each times two.
    beta = math.atan2(vswe * math.sin(alpha) / th, vswe * math.cos(alpha) / th + vswc / tk)
    c = 0.5 * math.sqrt((vswe / th) ** 2 + 2 * (vswe / th) * (vswc / tk) * math.cos(alpha) + (vswc / tk) ** 2)
    # No regenerator, heater or cooler: the dead volumes are the clearances.
    s = vswc / (2 * tk) + vclc / tk + vswe / (2 * th) + vcle / th
    b = c / s
    root = math.sqrt(1 - b * b)
    wc = math.pi * vswc * _P_MEAN * math.sin(beta) * (root - 1) / b
    we = math.pi * vswe * _P_MEAN * math.sin(beta - alpha) * (root - 1) / b
    least = 2 * dead + displacer
    return {
        "work": wc + we,
        "expansion": we,
        "gas": _P_MEAN * s * root,
        "v1": least,
        "v2": least + piston,
        "th": th,
        "tk": tk,
    }


def _carnot_hand(e: engine.StirlingEngine) -> float:
    """η = 1 − T_C/T_H, the plate below the hot reservoir and the room the cold."""
    return 1 - (e.room_c + _ZERO_C) / (e.plate_c + _ZERO_C)


def _ideal_hand(e: engine.StirlingEngine) -> float:
    """nR (T_H − T_C) · ln CR, with the engine's air ``nR`` from Urieli's
    ``p_mean = MR/(s√(1 − b²))`` and ``CR`` the build's largest volume over its
    least."""
    sch = _schmidt(e)
    return sch["gas"] * (sch["th"] - sch["tk"]) * math.log(sch["v2"] / sch["v1"])


def _even_hand(e: engine.StirlingEngine) -> float:
    """Over a settled turn the flywheel's energy comes back to where it was, so
    the gas's work per turn pays for the friction's: ``W = 2π·τ_R + 2π·b·ω`` for
    an even turn, ``ω = (|W|/2π − τ_R)/b`` the way the work points."""
    w = _schmidt(e)["work"]
    return math.copysign((abs(w) / (2 * math.pi) - e.friction_n_m) / e.damping_n_m_s, w)


def _settled_rad_s(e: engine.StirlingEngine, start: engine.Flywheel) -> float:
    """The flywheel's mean speed over :data:`_TURNS` whole turns, timed after
    :data:`_SETTLE_S`: from the first time its angle passes a whole turn to the
    last, each passing placed within its step by a straight line."""
    s = engine.advance(e, start, _SETTLE_S)
    passings: list[float] = []
    clock = 0.0
    turn = 2 * math.pi
    while len(passings) <= _TURNS:
        nxt = engine.step(e, s)
        before, after = math.floor(s.angle_rad / turn), math.floor(nxt.angle_rad / turn)
        if before != after:
            mark = max(before, after) * turn
            passings.append(clock + engine.STEP_S * (mark - s.angle_rad) / (nxt.angle_rad - s.angle_rad))
        clock += engine.STEP_S
        s = nxt
    sense = 1.0 if s.speed_rad_s > 0 else -1.0
    return sense * turn * _TURNS / (passings[-1] - passings[0])


CASES: tuple[Case, ...] = (
    Case(
        key="work",
        unit="mJ",
        expected=lambda: _schmidt(_HOT_WATER)["work"] * 1000,
        measured=lambda: engine.cycle(_HOT_WATER).work_j * 1000,
        # The trapezoid rule over a whole turn of a smooth periodic integrand:
        # the last bits.
        tolerance=1e-12,
        sources=(_SCHMIDT, _EQUIVALENT, _TRIANGLE),
        derived=True,
        setting={"plate_c": 80.0, "start": "rest"},
    ),
    Case(
        key="carnot",
        unit="",
        expected=lambda: _carnot_hand(_HOT_WATER),
        measured=lambda: engine.cycle(_HOT_WATER).efficiency,
        tolerance=1e-12,
        sources=(_CARNOT, _SCHMIDT, _DESK_CARNOT),
        setting={"plate_c": 80.0, "start": "rest"},
    ),
    Case(
        key="ideal",
        unit="mJ",
        expected=lambda: _ideal_hand(_HOT_WATER) * 1000,
        measured=lambda: engine.cycle(_HOT_WATER).ideal_work_j * 1000,
        tolerance=1e-12,
        sources=(_IDEAL, _SCHMIDT),
        derived=True,
        setting={"plate_c": 80.0, "start": "rest"},
    ),
    Case(
        key="speed",
        unit="rad/s",
        expected=lambda: _even_hand(_HOT_WATER),
        measured=lambda: _settled_rad_s(_HOT_WATER, engine.Flywheel()),
        # The flywheel does not turn evenly: it quickens and slows twice a
        # turn, and the brake takes a little more from an uneven turn than an
        # even one of the same mean (9 parts in 100 000 here).
        tolerance=1e-3,
        sources=(_TORQUE_WORK, _SCHMIDT),
        derived=True,
        setting={"plate_c": 80.0, "start": "rest"},
    ),
    Case(
        key="ice",
        unit="rad/s",
        expected=lambda: _even_hand(_ICE),
        measured=lambda: _settled_rad_s(_ICE, engine.Flywheel(speed_rad_s=engine.PUSH_RAD_S)),
        # On ice it turns a third as fast as on hot water, so the speed's
        # ripple is larger and costs more: 0.15 % here.
        tolerance=3e-3,
        sources=(_FLIPPED, _SCHMIDT, _TORQUE_WORK),
        derived=True,
        setting={"plate_c": 0.0, "start": "forward"},
    ),
)
