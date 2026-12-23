"""The washboard road, checked against the paper its model is from (Percier,
Manneville and Taberlet, Phys. Rev. E 87, 012203, 2013, read as arXiv:1209.5560v2):
the critical speeds of a light and of a heavy blade and the ripple that grows
fastest, against its measurements, read off its figures; the growth rate, against
its equation (10) worked by hand; the same rate, against its equation of motion (9)
stepped through a pass (derived); and the height at which the blade takes off,
against free fall (derived).

The sand's density is not in the paper; the engine's is chosen by the critical speed
of a blade of 300 g, so that one is no check and the two others are. The drawn curves
of its Figure 9 did not come out of the printed constants at any density tried; what
is compared here are the measured points.

There is no time loop in the engine: the page draws the browser port
(``simulate/washboard.ts``), held to this engine by ``engine-cases.json``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import washboard_road as engine

_CITE = (
    "B. Percier, S. Manneville, N. Taberlet, “Modeling Washboard Road: from experimental measurements to linear "
    "stability analysis”, Phys. Rev. E 87, 012203 (2013), arXiv:1209.5560v2"
)
_URL = "https://arxiv.org/abs/1209.5560"

_CRITICAL = Source(
    cite=f"{_CITE}, Figure 10",
    url=_URL,
    quote="(Top) Critical velocity vc as a function of the mass of the plow m (◦), the straight line corresponds to "
    "the prediction of the model and follows a power law with an exponent 0.35.",
)
_RIPPLES = Source(
    cite=f"{_CITE}, Figure 8",
    url=_URL,
    quote="hn as a function of the number of rotations for v = 1.1 m s−1 and λ = 195 mm (□) and v = 0.8 m s−1 and "
    "λ = 216 mm (◦). Straight lines are exponential fits of the data over the first ten rotations.",
)
_FASTEST = Source(
    cite=f"{_CITE}, §VII.B and Figure 9",
    url=_URL,
    quote="the theoretical and experimental most unstable wavelengths are in excellent agreement as shown in figure 9. "
    "… (Bottom) Experimental measurements for v = 0.6 m s−1 (×), v = 0.8 m s−1 (•) and v = 1.1 m s−1 (◦).",
)
_RATE = Source(
    cite=f"{_CITE}, §VII.A, equation (10)",
    url=_URL,
    quote="σ = ½ ln [((α − γk²)² + (βk)²) / ((αχ − γk²)² + (βk − k³)²)] + ln χ (10) where α = µgρ/(mv²), "
    "β = B0/(mv) and γ = C0gρχ/(v + v0)².",
)
_CONSTANTS = Source(
    cite=f"{_CITE}, §§V–VI",
    url=_URL,
    quote="χ = 0.9±0.05. … µ = 0.56 for an inclination of 45◦. … b = B0 v, with B0 = 560 kg m−1.s−1. … "
    "c = C0µ⟨M⟩gρχv/(v + v0)², where C0 is a constant C0 = 8.7 10−2 m.kg−1. … v0 = 0.1 ± 0.01 m s−1.",
)
_MOTION = Source(
    cite=f"{_CITE}, equations (1), (3) and (9)",
    url=_URL,
    quote="hn(x) = χ y(x) (1) … Ṁ = ρv (hn−1(x) − hn(x)) (3) … mÿ = −mg + µgM(t) + b(v)(hn−1 − y) + "
    "c(⟨M⟩, v)(ḣn−1 − ẏ) (9)",
)
_FLIGHT = Source(
    cite="A.-F. Bitbol, N. Taberlet, S. W. Morris, J. N. McElwaine, “Scaling and dynamics of washboard road”, "
    "Phys. Rev. E 79, 061308 (2009), arXiv:0903.4586v3, §III",
    url="https://arxiv.org/abs/0903.4586",
    quote="The important non-linearity in the problem is the highly nonlinear nature of the normal force, which "
    "abruptly goes to zero when the plow leaves the surface",
)
_GRAVITY = Source(
    cite="Wikipedia, “Standard gravity”",
    url="https://en.wikipedia.org/wiki/Standard_gravity",
    quote="It is a constant defined by ISO standard 80000 as 9.80665 m/s2 (about 32.17405 ft/s2), denoted typically "
    "by ɡ0",
)

#: The papers' numbers, written out again, not taken from the engine; the sand's
#: density times the width is the exhibit's choice.
_MU, _CHI, _B0, _C0, _V0 = 0.56, 0.9, 560.0, 8.7e-2, 0.1
_RHO = 145.0
_G = 9.80665
#: The speed of the measured ripple, m/s, the page's blade, kg, and twelve ripples on the 2.5 m lap.
_SPEED = 1.1
_MASS = 0.3
_K = 2 * math.pi * 12 / 2.5
#: Read off Figure 10, to about 0.02 m/s: the circles at 0.15 and at 0.9 kg.
_LIGHT_KG, _LIGHT_MS = 0.15, 0.70
_HEAVY_KG, _HEAVY_MS = 0.9, 1.37


def _rate() -> float:
    """Equation (10) at 1.1 m/s, 300 g and twelve ripples to the lap."""
    alpha = _MU * _G * _RHO / (_MASS * _SPEED**2)
    beta = _B0 / (_MASS * _SPEED)
    gamma = _C0 * _G * _RHO * _CHI / (_SPEED + _V0) ** 2
    above = (alpha - gamma * _K**2) ** 2 + (beta * _K) ** 2
    below = (alpha * _CHI - gamma * _K**2) ** 2 + (beta * _K - _K**3) ** 2
    return 0.5 * math.log(above / below) + math.log(_CHI)


def _stepped() -> float:
    """Equations (1), (3) and (9) stepped by Runge–Kutta over a ripple 1 mm high until
    the start is forgotten: the logarithm of what the pass leaves of it."""
    omega, high = _K * _SPEED, 1e-3
    spring = _B0 * _SPEED
    brake = _C0 * _MASS * _G * _RHO * _CHI * _SPEED / (_SPEED + _V0) ** 2

    def rates(t: float, y: float, w: float, heap: float) -> tuple[float, float, float]:
        road, slope = high * math.cos(omega * t), -high * omega * math.sin(omega * t)
        force = _MU * _G * heap + spring * (road - y) + brake * (slope - w)
        return w, force / _MASS, _RHO * _SPEED * (road - _CHI * y)

    round_s = 2 * math.pi / omega
    dt = round_s / 400
    # The heap is counted from the one that carries the weight.
    state = (0.0, 0.0, 0.0)
    crest = 0.0
    for i in range(400 * 40):
        t = i * dt
        a = rates(t, *state)
        b = rates(t + dt / 2, *(s + dt / 2 * r for s, r in zip(state, a, strict=True)))
        c = rates(t + dt / 2, *(s + dt / 2 * r for s, r in zip(state, b, strict=True)))
        d = rates(t + dt, *(s + dt * r for s, r in zip(state, c, strict=True)))
        y, w, heap = (s + dt / 6 * (p + 2 * q + 2 * r + u) for s, p, q, r, u in zip(state, a, b, c, d, strict=True))
        state = (y, w, heap)
        if i >= 400 * 39:
            crest = max(crest, y)
    return math.log(_CHI * crest / high)


def _figures(speed_ms: float, mass_kg: float) -> engine.WashboardFigures:
    return engine.figures(engine.Blade(speed_ms=speed_ms, mass_kg=mass_kg))


def _setting(speed_ms: float, mass_kg: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the speed and the mass, on a road fresh from the grader."""
    return {"speed_ms": speed_ms, "mass_kg": mass_kg}


CASES: tuple[Case, ...] = (
    Case(
        key="light",
        unit="m/s",
        expected=lambda: _LIGHT_MS,
        measured=lambda: _figures(_LIGHT_MS, _LIGHT_KG).critical_ms,
        # Read off a figure whose own constants are good to some 10 %; 0.681 here.
        tolerance=0.05,
        sources=(_CRITICAL,),
        setting=_setting(_LIGHT_MS, _LIGHT_KG),
    ),
    Case(
        key="heavy",
        unit="m/s",
        expected=lambda: _HEAVY_MS,
        measured=lambda: _figures(_HEAVY_MS, _HEAVY_KG).critical_ms,
        # As the light blade's; 1.34 here.
        tolerance=0.05,
        sources=(_CRITICAL,),
        setting=_setting(_HEAVY_MS, _HEAVY_KG),
    ),
    Case(
        key="ripple",
        unit="m",
        # The measured growth at 1.1 m/s is highest at the circle of 195 mm.
        expected=lambda: 0.195,
        measured=lambda: _figures(_SPEED, _MASS).wavelength_m,
        # Twelve ripples to the lap are 208 mm, thirteen 192: the lap allows nothing between.
        tolerance=0.1,
        sources=(_RIPPLES, _FASTEST),
        setting=_setting(_SPEED, _MASS),
    ),
    Case(
        key="rate",
        unit="",
        expected=_rate,
        measured=lambda: _figures(_SPEED, _MASS).growth,
        # The same formula by another hand; the engine takes it from a complex number.
        tolerance=1e-9,
        sources=(_RATE, _CONSTANTS),
        setting=_setting(_SPEED, _MASS),
    ),
    Case(
        key="stepped",
        unit="",
        expected=_stepped,
        measured=lambda: _figures(_SPEED, _MASS).growth,
        # The crest is read at 400 places to a ripple: (π/400)²/2 = 3e-5 of 1, on a rate of 0.058.
        tolerance=1e-3,
        sources=(_MOTION, _CONSTANTS),
        derived=True,
        setting=_setting(_SPEED, _MASS),
    ),
    Case(
        key="takeoff",
        unit="m",
        # Over a wave of the height a the path falls at most with a·(k·v)²/χ: at g the lift is naught.
        expected=lambda: 2 * _CHI * _G / (_K * _SPEED) ** 2,
        measured=lambda: _figures(_SPEED, _MASS).limit_m,
        tolerance=1e-9,
        sources=(_FLIGHT, _GRAVITY),
        derived=True,
        setting=_setting(_SPEED, _MASS),
    ),
)
