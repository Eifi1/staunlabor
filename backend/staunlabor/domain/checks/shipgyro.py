"""The gyro against rolling checked: the yacht's own roll by the period formula for ships; the steady roll without the
wheel, with it, and the wheel's tip by the transfer functions of a paper on small ships' gyros, each against a run
of the model step by step; the torque at 150° a second, scaled from a smaller wheel's data sheet (derived); and the
momentum at the speed from which the maker lets its wheel work (derived).

The task's references were Wikipedia's articles alone. "Anti-rolling gyro" holds what the page says of the liner of
1932 but no equation; Perez and Steinmann's paper of 2009, from which the equations come, was not found in the open and
is cited only through Sathit and others (2021), read in full. The yacht itself is assumed, so no case holds the model
against a measured roll: a maker's or a newspaper's word for how much a gyro helps was not taken as one.

The runs are the engine's own; the browser port (``simulate/shipgyro.ts``) is held to it by ``simulate/cases``. The
expected values are worked by hand from the sources' formulas, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ship_gyro as engine

_PAPER = (
    "P. Sathit, C. Chatchapol, I. Phansak, “Non-linearity Analysis of Ship Roll Gyro-stabilizer Control System”, "
    "Sustainable Marine Structures 3(1) (2021), "
)
_PAPER_URL = "https://doi.org/10.36956/sms.v3i1.316"

_PERIOD = Source(
    cite="Wikipedia, “Metacentric height”, §GM and rolling period",
    url="https://en.wikipedia.org/wiki/Metacentric_height",
    quote="The period of roll can be estimated from the following equation: T = 2π √((a₄₄² + k²)/(g GM)) where g is the "
    "gravitational acceleration, a44 is the added radius of gyration and k is the radius of gyration about the "
    "longitudinal axis through the centre of gravity and GM is the stability index.",
)
_OPEN = Source(
    cite=_PAPER + "eq. (22)",
    url=_PAPER_URL,
    quote="the open loop transfer function is H_ol(s) = φ_ol(s)/τ_w(s) = 1/((I₄₄ + I₄₄ₐ)s² + B₄₄s + C₄₄)",
)
_CLOSED = Source(
    cite=_PAPER + "eq. (23)",
    url=_PAPER_URL,
    quote="H_cl(s) = φ_cl(s)/τ_w(s) = (I_g s² + B'_g s + C'_g)/((I₄₄s² + B₄₄s + C₄₄)(I_g s² + B'_g s + C'_g) + nK_g²s²)",
)
_TIP = Source(
    cite=_PAPER + "eq. (27)",
    url=_PAPER_URL,
    quote="The transfer function of precession angle to wave exciting roll moment … H_pw(s) = α(s)/τ_w(s) = "
    "H_pr(s)H_cl(s) = K_g s/((I₄₄s² + B₄₄s + C₄₄)(I_g s² + B'_g s + C'_g) + nK_g²s²)",
)
_DEEP = Source(
    cite="Wikipedia, “Dispersion (water waves)”, §Frequency dispersion",
    url="https://en.wikipedia.org/wiki/Dispersion_(water_waves)",
    quote="wavelength and period (or frequency) are related. For instance in deep water: λ = g/(2π) T² (deep water).",
)
_WHEEL = Source(
    cite="Seakeeper, “Seakeeper 14”, Technical Specifications",
    url="https://www.seakeeper.com/seakeeper-products/seakeeper-14/",
    quote="Max Rated Speed 7,600 RPM Angular Momentum at Max Rated RPM 14,000 N-M-S … Spool-up Time to Stabilization "
    "24 minutes (5,700 RPM)",
)
_SMALLER = Source(
    cite="Seakeeper 4.5 Operation Manual, 7.0 Seakeeper Specifications",
    url="https://manuals.seakeeper.com/seakeeper/seakeeper-4-5-operation-manual/7-0-seakeeper-specifications/",
    quote="Rated RPM 9,300 RPM Angular Momentum at Rated RPM 4,500 N-m-s Anti-Rolling Torque at Rated RPM 11,780 N-m",
)
_RATE = Source(
    cite="Seakeeper 14 Operation Manual (90874-1), 2.1 System Overview Introduction",
    url="https://manuals.seakeeper.com/seakeeper/seakeeper-10-5-operation-manual-90874-1/system-overview-2/",
    quote="At zero degree gimbal angle, the sphere is vertical; it can precess a maximum of +/- 60 degrees about this "
    "position. The amount of torque that the Seakeeper exerts on a boat’s hull to counter the wave induced roll is "
    "directly proportional to the precession rate. The farther the Seakeeper is from vertical (zero degrees) the "
    "lower the anti-roll torque.",
)

#: The yacht and the frame, assumed, written out again; the wheel's 14,000 N·m·s.
_G = 9.80665
_KG, _GM, _K = 40_000.0, 1.2, 2.1
_I, _C = _KG * _K**2, _KG * _G * _GM
_B = 2 * 0.05 * math.sqrt(_C * _I)
_J, _RIGHTS, _WHEEL_NMS = 15.0, 200.0, 14_000.0


def _roll_and_tip(height_m: float, period_s: float, brake: float, wheel: float) -> tuple[float, float]:
    """The steady roll and tip, degrees, by the paper's (23) and (27) with one wheel, ``s = iω``."""
    s = 2j * math.pi / period_s
    slope = math.pi * height_m / (_G * period_s**2 / (2 * math.pi))
    ship, frame = _I * s * s + _B * s + _C, _J * s * s + brake * s + _RIGHTS
    below = ship * frame + (wheel * s) ** 2
    wave = _C * slope
    return math.degrees(abs(frame / below) * wave), math.degrees(abs(wheel * s / below) * wave)


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "height_m": 0.2,
        "period_s": 3.85,
        "brake_nms": 1_000.0,
        "spin_rpm": 7_600.0,
        "wheel": "free",
    }
    out.update(values)
    return out


_START = engine.Sea()

CASES: tuple[Case, ...] = (
    Case(
        key="own_roll",
        unit="s",
        # 2π·2.1 m/√(9.80665 · 1.2 m²/s²) = 3.846 s.
        expected=lambda: 2 * math.pi * math.sqrt(_K**2 / (_G * _GM)),
        measured=lambda: engine.figures(_START).own_s,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_PERIOD,),
        setting=_setting(),
    ),
    Case(
        key="no_wheel",
        unit="°",
        # A slope of 1.56° pushes at the hull's own beat, damped by 0.05: 15.57°.
        expected=lambda: _roll_and_tip(0.2, 3.85, 1_000.0, 0.0)[0],
        measured=lambda: math.degrees(engine.settled(engine.Sea(spin_rpm=0.0)).roll),
        # The largest of samples 5 ms apart lies under the peak by up to 1e-5 of it.
        tolerance=1e-4,
        sources=(_OPEN, _DEEP),
        setting=_setting(spin_rpm=0.0),
    ),
    Case(
        key="small_roll",
        unit="°",
        # 1 cm waves: 0.1003°, where 0.78° would be without the wheel.
        expected=lambda: _roll_and_tip(0.01, 3.85, 1_000.0, _WHEEL_NMS)[0],
        measured=lambda: math.degrees(engine.settled(engine.Sea(height_m=0.01)).roll),
        # The formula takes cos α for 1; at a tip of 1.4° that costs some 1e-4.
        tolerance=1e-3,
        sources=(_CLOSED, _DEEP),
        setting=_setting(height_m=0.01),
    ),
    Case(
        key="small_tip",
        unit="°",
        # 1 cm waves of 5 s: a tip of 0.942° for a roll of 0.068°.
        expected=lambda: _roll_and_tip(0.01, 5.0, 1_000.0, _WHEEL_NMS)[1],
        measured=lambda: math.degrees(engine.settled(engine.Sea(height_m=0.01, period_s=5.0)).tip),
        tolerance=1e-3,
        sources=(_TIP, _DEEP),
        setting=_setting(height_m=0.01, period_s=5.0),
    ),
    Case(
        key="torque",
        unit="N·m",
        # 14,000 · 11,780/4500 = 36,649 N·m.
        expected=lambda: _WHEEL_NMS * 11_780 / 4_500,
        measured=lambda: engine.figures(_START).rated_nm,
        # The engine takes 150° a second; 11,780/4500 is 149.99°, its torque rounded to 10 N·m.
        tolerance=5e-4,
        sources=(_SMALLER, _WHEEL, _RATE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="part_speed",
        unit="N·m·s",
        # 14,000 · 5700/7600 = 10,500.
        expected=lambda: _WHEEL_NMS * 5_700 / 7_600,
        measured=lambda: engine.figures(engine.Sea(spin_rpm=5_700.0)).momentum_nms,
        tolerance=1e-12,
        sources=(_WHEEL,),
        derived=True,
        setting=_setting(spin_rpm=5_700.0),
    ),
)
