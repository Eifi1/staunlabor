"""Springs alone will not do, checked: the body's beat, the wheel's beat and the damping ratio of the "large saloon" of
Mason's lecture notes, by his simple rules; the damper with the least shaking on a rough road, by the closed form of
Gutiérrez Burgos' thesis; the one with the least change of the tyre's load, found on the thesis' second closed form
(derived); and a moment of the drive over the bump, against the thesis' transfer function (derived).

The task's references were Wikipedia's articles alone. "Shock absorber" and "Car suspension" say what the damper is for
but hold no number; "Damping" defines the ratio. Mason's page works the wheel's beat out as "√(180000/30) = 6000 rad/s",
which is the square; the rule is used here, not that slip. No case holds the model against a measured car: none was
found in the open for these numbers.

The run is the engine's own; the browser port (``simulate/shockabsorber.ts``) is held to it by ``simulate/cases``. The
expected values are worked by hand from the sources' formulas, never the engine's functions.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import car_suspension as engine

_NOTES = "B. Mason, Vehicle Dynamics and Simulation (lecture notes), Section 5: Ride Dynamics, "
_NOTES_URL = "https://bamason2.github.io/ttc066-module/notes/Section_5.html"
_THESIS = (
    "H. M. Gutiérrez Burgos, Analytical Solution for Optimal Stiffness and Damping for Comfort and Road-Holding in the "
    "Half Car Model (master's thesis, Universidad de Concepción, 2025), "
)
_THESIS_URL = "https://repositorio.udec.cl/server/api/core/bitstreams/aff99710-113e-41a8-8a9a-7d3c20896b53/content"

_SALOON = Source(
    cite=_NOTES + "“The Quarter Car”",
    url=_NOTES_URL,
    quote="Typical values of parameters for a large saloon; M 300 kg m 30 kg K_s 20000 N/m K_t 160000 N/m C_s 1500 Ns/m",
)
_BOUNCE = Source(
    cite=_NOTES + "“The Quarter Car”, body-bounce only",
    url=_NOTES_URL,
    quote="the unsprung mass is assumed zero, and the tyre and suspension springs are thus in series; K_bb = K_s K_t/"
    "(K_s + K_t) This gives a natural frequency for the body-bounce mode, in [rad/s], of; ω_n = √(K_bb/M) … "
    "ω_n = √(K_bb/M) = √(17777.78/300) = 7.70 rad/s",
)
_RATIO = Source(
    cite=_NOTES + "“The Quarter Car”, body-bounce only",
    url=_NOTES_URL,
    quote="ζ = C_s/√(4 K_bb M) Typically, a damping ratio of between 0.2 and 0.4 is achieved. … "
    "ζ = 1500/√(4×17777.78×300) = 0.32",
)
_HOP = Source(
    cite=_NOTES + "“The Quarter Car”, wheel-hop only",
    url=_NOTES_URL,
    quote="here we assume that the sprung mass, M hardly moves at all, so the unsprung mass, m is governed by suspension "
    "and tyre springs in parallel; K_wh = K_s + K_t and; ω_n = √(K_wh/m) in rad/s. Expected in the range 11 – 13 Hz",
)
_COMFORT = Source(
    cite=_THESIS + "eq. (3.30)",
    url=_THESIS_URL,
    quote="c⋆_s,J1 = k_s √((m_u + m_s)/k_t) Where, c⋆_s,J1 corresponds to the damping coefficient value that minimizes "
    "discomfort when k_s ≠ 0. Notably, the optimal suspension coefficients are independent of road roughness or vehicle "
    "speed",
)
_HOLDING = Source(
    cite=_THESIS + "eq. (3.17)",
    url=_THESIS_URL,
    quote="J2 = √((πG_dd V_x) · ((m_s + m_u)² (k_s² (m_s + m_u) + c_s² k_t) + k_t m_s m_u (k_t m_s − 2k_s (m_s + m_u)))"
    "/(2c_s m_s²))",
)
_TRANSFER = Source(
    cite=_THESIS + "eq. (3.18) and (3.21)",
    url=_THESIS_URL,
    quote="z_s(s) = [c_s(s) + k_s]k_t/D(s) r(s) … D(s) = m_s m_u(s)⁴ + c_s(m_s + m_u)(s)³ + [(k_s + k_t)m_s + k_s m_u](s)² "
    "+ (c_s k_t)(s) + k_t k_s",
)

#: Mason's large saloon, written out again.
_MS, _MU, _KS, _KT = 300.0, 30.0, 20_000.0, 160_000.0
_KBB = _KS * _KT / (_KS + _KT)
_ALL = _MS + _MU
#: When the drive over the slow bump is looked at, s after the foot.
_AT_S = 0.5


def _least_load_nsm() -> float:
    """Where eq. (3.17) has its least, by halving the bracket on its slope's sign."""

    def slope(c: float) -> float:
        # d/dc of (A + B·c²)/c: B − A/c².
        a = _ALL**2 * _KS**2 * _ALL + _KT * _MS * _MU * (_KT * _MS - 2 * _KS * _ALL)
        return _ALL**2 * _KT - a / (c * c)

    low, high = 100.0, 10_000.0
    for _ in range(100):
        middle = (low + high) / 2
        low, high = (low, middle) if slope(middle) > 0 else (middle, high)
    return (low + high) / 2


def _body_m(c: float, height_m: float, speed_kmh: float, t: float) -> float:
    """The body at ``t``, after the bump: over the four roots ``p`` of ``D``, the sum of ``N(p)/D'(p)·R(p)·e^{pt}``,
    with ``R`` the bump's own integral ``∫ r·e^{−pt} dt``."""
    d = [_MS * _MU, c * _ALL, (_KS + _KT) * _MS + _KS * _MU, c * _KT, _KT * _KS]
    roots = [(0.4 + 0.9j) ** n * 50 for n in range(4)]
    for _ in range(500):
        for i, p in enumerate(roots):
            value = (((d[0] * p + d[1]) * p + d[2]) * p + d[3]) * p + d[4]
            others = d[0] * math.prod((p - q for j, q in enumerate(roots) if j != i), start=1 + 0j)
            roots[i] = p - value / others
    lasts = 1.0 / (speed_kmh / 3.6)
    w = 2 * math.pi / lasts
    total = 0j
    for p in roots:
        slope = ((4 * d[0] * p + 3 * d[1]) * p + 2 * d[2]) * p + d[3]
        bump = height_m / 2 * (1 - cmath.exp(-p * lasts)) * w * w / (p * (p * p + w * w))
        total += _KT * (c * p + _KS) / slope * bump * cmath.exp(p * t)
    return total.real


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "damper_nsm": 1_500.0,
        "spring_nm": 20_000.0,
        "height_m": 0.05,
        "speed_kmh": 30.0,
    }
    out.update(values)
    return out


def _seen_m() -> float:
    moments = engine.drive(engine.Ride(damper_nsm=1_500.0, speed_kmh=10.0))
    return moments[round(_AT_S / (engine.KEEP * engine.STEP_S))].body


_GOOD = engine.Ride(damper_nsm=1_500.0)

CASES: tuple[Case, ...] = (
    Case(
        key="body",
        unit="Hz",
        # 7.698 rad/s, 1.225 Hz.
        expected=lambda: math.sqrt(_KBB / _MS) / (2 * math.pi),
        measured=lambda: engine.body_hz(_GOOD),
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_BOUNCE, _SALOON),
        setting=_setting(),
    ),
    Case(
        key="ratio",
        unit="",
        # 1500/√(4 · 17777.78 · 300) = 0.3248.
        expected=lambda: 1_500.0 / math.sqrt(4 * _KBB * _MS),
        measured=lambda: engine.ratio(_GOOD),
        tolerance=1e-9,
        sources=(_RATIO, _SALOON),
        setting=_setting(),
    ),
    Case(
        key="wheel",
        unit="Hz",
        # √(180,000/30) = 77.46 rad/s, 12.33 Hz.
        expected=lambda: math.sqrt((_KS + _KT) / _MU) / (2 * math.pi),
        measured=lambda: engine.wheel_hz(_GOOD),
        tolerance=1e-9,
        sources=(_HOP, _SALOON),
        setting=_setting(),
    ),
    Case(
        key="comfort",
        unit="N·s/m",
        # 20,000 · √(330/160,000) = 908.3 N·s/m.
        expected=lambda: _KS * math.sqrt(_ALL / _KT),
        measured=lambda: engine.comfort_nsm(_GOOD),
        tolerance=1e-9,
        sources=(_COMFORT, _SALOON),
        setting=_setting(damper_nsm=900.0),
    ),
    Case(
        key="grip",
        unit="N·s/m",
        # The slope of (3.17) crosses naught at 1923.8 N·s/m.
        expected=_least_load_nsm,
        measured=lambda: engine.grip_nsm(_GOOD),
        tolerance=1e-9,
        sources=(_HOLDING, _SALOON),
        derived=True,
        setting=_setting(damper_nsm=1_925.0),
    ),
    Case(
        key="after",
        unit="mm",
        expected=lambda: 1000 * _body_m(1_500.0, 0.05, 10.0, _AT_S),
        measured=lambda: 1000 * _seen_m(),
        # Steps of 1 ms against the exact sum.
        tolerance=1e-6,
        sources=(_TRANSFER, _SALOON),
        derived=True,
        setting=_setting(speed_kmh=10.0),
    ),
)
