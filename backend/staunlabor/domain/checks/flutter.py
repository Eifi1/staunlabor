"""The bridge that twisted, checked: the critical wind at two dampings against the table of Billah and Scanlan; the same
wind against what a model of the whole bridge showed in a wind tunnel; the beat of the vortices in that morning's wind
against Green and Unruh; the twist after a hundred seconds against the equation of motion stepped by another hand (derived);
and the critical wind of a deck four times as stiff (derived).

The curve ``A₂*`` is the engine's input and the table's; what the table checks is the way from the damping to the wind. The
wind tunnel's 15.91 mph is a measurement of its own: the page's section model lies 17 % above it, as the paper's does.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bridge_flutter as engine

_BILLAH = (
    "K. Y. Billah, R. H. Scanlan, “Resonance, Tacoma Narrows bridge failure, and undergraduate physics textbooks”, "
    "Am. J. Phys. 59, 118 (1991)"
)
_URL_BILLAH = "https://www.ketchum.org/billah/Billah-Scanlan.pdf"

_TABLE = Source(
    cite=f"{_BILLAH}, table I, p. 123",
    url=_URL_BILLAH,
    quote="Table I. OTN flutter conditions as a function of mechanical damping. ζα, (A2*)crit, (U/nB)crit, prototype "
    "velocity Ucrit (mph): 0.003, 0.043, 3.20, 17.0; 0.005, 0.072, 3.50, 18.6; 0.010, 0.145, 4.30, 22.9; "
    "0.015, 0.217, 5.15, 27.4; 0.020, 0.290, 5.75, 30.6",
)
_CONDITION = Source(
    cite=f"{_BILLAH}, eq. (6), p. 122",
    url=_URL_BILLAH,
    quote="The condition for flutter, i.e., zero damping in a torsional mode (in this case, the fundamental mode at "
    "0.2 Hz) from Eqs. (3) and (5) is (A2*)crit = 2Iζα/ρB⁴",
)
_DATA = Source(
    cite=f"{_BILLAH}, section VI, p. 123",
    url=_URL_BILLAH,
    quote="I = 2(ω/g)r² = 39829 slugs ft²/ft = 177 730 (kg)m²/m. Using ρ = 0.002 378 slugs/ft³ = 1.23 kg/m³; "
    "B = 39 ft = 11.89 m",
)
_MOTION = Source(
    cite=f"{_BILLAH}, eq. (3) and (5), p. 121",
    url=_URL_BILLAH,
    quote="The torsional oscillator (bridge deck section) may be described by I[α̈ + 2ζαωαα̇ + ωα²α] = F(α, α̇), (3) … "
    "F(α, α̇) = ½ρU²(2B²)[KA2*(Bα̇/U) + K²A3*α], (5) where ρ is air density, U is wind velocity, B is deck width, ω is "
    "the circular frequency of oscillation, K = Bω/U, and A2*, A3* are dimensionless aerodynamic (“flutter”) "
    "coefficients, functions of K.",
)
_TUNNEL = Source(
    cite=f"{_BILLAH}, section VI, p. 123",
    url=_URL_BILLAH,
    quote="Flutter in this mode, designated 1-NT, was incipient at 3.3 ft/s in the model. This corresponds to a "
    "prototype flutter speed of Ucrit = 3.3(15/22)√50 = 15.91 mph.",
)
_LIKELY = Source(
    cite=f"{_BILLAH}, section VI, p. 123",
    url=_URL_BILLAH,
    quote="The logarithmic decrement of the mode in question was not known, but probably near to δ = 0.03 (i.e., ζα ≅ 0.005).",
)
_SHED = Source(
    cite="D. Green, W. G. Unruh, “The failure of the Tacoma Bridge: A physical model”, Am. J. Phys. 74, 706 (2006), p. 708",
    url="https://doi.org/10.1119/1.2201854",
    quote="However, the Strouhal frequency of the bridge under a 42 mph wind is known to be about 1 Hz, far from the "
    "observed 0.2 Hz natural frequency of the bridge.",
)
_BEAT = Source(
    cite="Wikipedia, “Torsion spring”, §Torsional harmonic oscillators",
    url="https://en.wikipedia.org/wiki/Torsion_spring",
    quote="the frequency of vibration is very near the natural resonant frequency of the system: "
    "fn = ωn/2π = (1/2π)√(κ/I)",
)

#: A mile an hour in km/h and in m/s.
_MPH_KMH = 1.609344
_MPH_M_S = 0.44704
_MORNING_M_S = 42 * _MPH_M_S
#: The paper's data again, by hand.
_I, _RHO, _B, _N = 177_730.0, 1.23, 11.89, 0.2


def _kmh(damping: float, stiffness: float = 1.0) -> float:
    """The page's critical wind, km/h."""
    return engine.figures(engine.Deck(damping=damping, stiffness=stiffness)).critical_m_s * 3.6


def _stepped() -> float:
    """The paper's equation of motion at 42 mph and a damping of 0.005, the air's coefficient at the table's last value,
    0.290, stepped by Runge and Kutta for 100 s from a twist of 2°; the angle then, degrees."""
    omega = 2 * math.pi * _N
    wind, k = _MORNING_M_S, _B * omega / _MORNING_M_S

    def turning(angle: float, rate: float) -> float:
        air = 0.5 * _RHO * wind**2 * 2 * _B**2 * k * 0.290 * _B * rate / wind
        return air / _I - 2 * 0.005 * omega * rate - omega**2 * angle

    h, steps = 0.005, 20_000
    net = 0.005 - 0.290 * _RHO * _B**4 / (2 * _I)
    a, v = math.radians(2), -net * omega * math.radians(2)
    for _ in range(steps):
        a1, v1 = v, turning(a, v)
        a2, v2 = v + h / 2 * v1, turning(a + h / 2 * a1, v + h / 2 * v1)
        a3, v3 = v + h / 2 * v2, turning(a + h / 2 * a2, v + h / 2 * v2)
        a4, v4 = v + h * v3, turning(a + h * a3, v + h * v3)
        a, v = a + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4), v + h / 6 * (v1 + 2 * v2 + 2 * v3 + v4)
    return math.degrees(a)


def _swung() -> float:
    """The page's twist after the same 100 s, degrees."""
    twist = engine.advance(engine.Deck(), engine.Twist(engine.START_RAD, 0.0), 100.0)
    return math.degrees(twist.size * math.cos(twist.phase))


def _four_times() -> float:
    """By hand: the coefficient the damping asks for, its reduced wind on the line between the table's rows, and a beat
    twice as fast; km/h."""
    wanted = 2 * _I * 0.005 / (_RHO * _B**4)
    reduced = 3.50 + (4.30 - 3.50) * (wanted - 0.072) / (0.145 - 0.072)
    return reduced * 2 * _N * _B * 3.6


def _setting(wind_m_s: float, damping: float = 0.005, stiffness: float = 1.0) -> dict[str, float | str]:
    return {"wind_m_s": wind_m_s, "damping": damping, "stiffness": stiffness}


CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="km/h",
        # 18.6 mph; the table rounds its coefficient and its wind to three digits.
        expected=lambda: 18.6 * _MPH_KMH,
        measured=lambda: _kmh(0.005),
        tolerance=4e-3,
        sources=(_TABLE, _CONDITION, _DATA, _LIKELY),
        setting=_setting(18.6 * _MPH_M_S),
    ),
    Case(
        key="damped",
        unit="km/h",
        # 30.6 mph, the last row: four times the damping.
        expected=lambda: 30.6 * _MPH_KMH,
        measured=lambda: _kmh(0.02),
        tolerance=4e-3,
        sources=(_TABLE, _CONDITION, _DATA),
        setting=_setting(30.6 * _MPH_M_S, damping=0.02),
    ),
    Case(
        key="tunnel",
        unit="km/h",
        # Another model, the whole bridge at 1:50; the damping of the real one is itself only "probably" 0.005.
        expected=lambda: 15.91 * _MPH_KMH,
        measured=lambda: _kmh(0.005),
        tolerance=0.2,
        sources=(_TUNNEL, _LIKELY),
        setting=_setting(15.91 * _MPH_M_S),
    ),
    Case(
        key="vortices",
        unit="1/s",
        # "about 1 Hz": the source rounds, and the Strouhal number is "about 0.11".
        expected=lambda: 1.0,
        measured=lambda: engine.figures(engine.Deck()).shed_hz,
        tolerance=0.2,
        sources=(_SHED,),
        setting=_setting(_MORNING_M_S),
    ),
    Case(
        key="grown",
        unit="°",
        expected=_stepped,
        measured=_swung,
        tolerance=1e-6,
        sources=(_MOTION, _DATA, _TABLE),
        derived=True,
        setting=_setting(_MORNING_M_S),
    ),
    Case(
        key="stiffer",
        unit="km/h",
        expected=_four_times,
        measured=lambda: _kmh(0.005, 4.0),
        tolerance=1e-9,
        sources=(_CONDITION, _TABLE, _DATA, _BEAT),
        derived=True,
        setting=_setting(60 / 3.6, stiffness=4.0),
    ),
)
