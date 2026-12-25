"""Why the flag flaps, checked: the paper sheet's threshold wind against Shelley and others' formula; a plastic film's threshold and its
beat against Eloy and others' wind tunnel, the paper's beat against Raynaud and Mulleners'; and, derived from the equation, the
least push of any running bulge and a bulge's growth stepped in time.

The task named Wikipedia's "Flag" and "Aeroelasticity": neither says why a flag flaps, nor from which wind on. The page's paper sheet
starts in the wind tunnel only at 6.7 m/s, where the model says 3.9: no case, as no honest tolerance spans it; the page says it, and the
unit test holds the figure. The film's agreement below is one length of one film.

The page draws the browser port (``simulate/flag.ts``), held to this engine by ``simulate/cases``. The expected values are the
sources' formulas and readings worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flapping_flag as engine

_CITE_SHELLEY = (
    "M. Shelley, N. Vandenberghe and J. Zhang, Heavy Flags Undergo Spontaneous Oscillations in Flowing Water, "
    "Phys. Rev. Lett. 94, 094302 (2005)"
)
_URL_SHELLEY = "https://math.nyu.edu/faculty/shelley/papers/SVZ2005.pdf"
_CITE_ELOY = (
    "C. Eloy, R. Lagrange, C. Souilliez and L. Schouveiler, Aeroelastic instability of cantilevered flexible plates in uniform "
    "flow, J. Fluid Mech. 611, 97 (2008)"
)
_URL_ELOY = "https://arxiv.org/abs/0804.0774"
_CITE_PAPER = "G. Raynaud and K. Mulleners, On the wake and flapping dynamics of different aspect ratio flags (2026)"
_URL_PAPER = "https://arxiv.org/abs/2602.06237"

_THRESHOLD = Source(
    cite=f"{_CITE_SHELLEY}, eq. 1 and 5 (the formulas written out)",
    url=_URL_SHELLEY,
    quote="S = m_L/ρdL, Û = U√(ρdL³/B) … A critical dimensionless velocity Û_c is predicted by asking when the fundamental mode "
    "k = 2π becomes unstable … Û_c = √((4π² + 4π³S)/S)",
)
_DISPERSION = Source(
    cite=f"{_CITE_SHELLEY}, eq. 3 (the formula written out)",
    url=_URL_SHELLEY,
    quote="Coupling this model to the fluid dynamics yields the dispersion relation linking the frequency ω and the wave number k "
    "of a perturbation … (ω + k)² + 1/2·S|k|ω² − 1/2·Û⁻²|k|⁵ = 0",
)
_SHEET = Source(
    cite=f"{_CITE_PAPER}, §2.1",
    url=_URL_PAPER,
    quote="The rigidity of the A4 paper sheets in the long direction was measured using an elasto-gravity bending procedure, "
    "resulting in D = … = (3.4 ± 0.4) × 10⁻⁴ N m",
)
_PAPER_BEAT = Source(
    cite=f"{_CITE_PAPER}, §3.1 (a flag 16 cm long and 14.5 cm high)",
    url=_URL_PAPER,
    quote="In this post-critical region, the dimensionless tip frequency is also approximately constant f L/U∞ = 0.53 ± 0.01 "
    "when varying the reduced velocity U*.",
)
_FILM = Source(
    cite=f"{_CITE_ELOY}, §3",
    url=_URL_ELOY,
    quote="Plates were cut in Mylar sheets of mass per unit area m = 0.14 kg m⁻² and flexural rigidity D = 0.48 × 10⁻³ N m.",
)
_FILM_MODES = Source(
    cite=f"{_CITE_ELOY}, figure 4; U* = LU√(m/D), M* = ρL/m, ω* = ωL/U",
    url=_URL_ELOY,
    quote="M* = 1.94 for (c) and (d) … the measured frequencies are ω* = 1.82 for Uc* = 8.1 (a) and ω* = 2.5 for Uc* = 10.9 (c).",
)

#: The film's length for M* = 1.94 in air of 1.2 kg/m³, 22.6 cm, as the page's slider takes it.
_FILM_M = round(1.94 * 0.14 / 1.2, 3)


def _shelley_ms(mass: float, stiff: float, metres: float) -> float:
    s = mass / (1.2 * metres)
    return math.sqrt((4 * math.pi**2 + 4 * math.pi**3 * s) / s) * math.sqrt(stiff / (1.2 * metres**3))


def _least(wind: float) -> float:
    """The least of the two pushes over the bulge's speed, by closing in on it from both sides."""
    k = 2 * math.pi / 0.16

    def out(speed: float) -> float:
        return (2 * 1.2 * k * (wind - speed) ** 2 + 0.08 * (k * speed) ** 2) / (3.4e-4 * k**4)

    low, high = 0.0, wind
    for _ in range(200):
        a, b = low + (high - low) / 3, high - (high - low) / 3
        low, high = (low, b) if out(a) < out(b) else (a, high)
    return out((low + high) / 2)


def _stepped(wind: float, seconds: float, steps: int = 2000) -> float:
    """The bulge's height, % of the length, by Runge and Kutta: ``m·η″ + (2ρ/k)·(d/dt + iUk)²·η + B·k⁴·η = 0``."""
    k = 2 * math.pi / 0.16
    air = 2 * 1.2 / k

    def rate(y: tuple[complex, complex]) -> tuple[complex, complex]:
        push = -air * (2j * wind * k * y[1] - (wind * k) ** 2 * y[0]) - 3.4e-4 * k**4 * y[0]
        return y[1], push / (0.08 + air)

    def moved(y: tuple[complex, complex], d: tuple[complex, complex], h: float) -> tuple[complex, complex]:
        return y[0] + h * d[0], y[1] + h * d[1]

    h = seconds / steps
    y: tuple[complex, complex] = (1.0, -1j * wind * k * air / (0.08 + air))
    for _ in range(steps):
        a = rate(y)
        b = rate(moved(y, a, h / 2))
        c = rate(moved(y, b, h / 2))
        d = rate(moved(y, c, h))
        y = moved(y, (a[0] + 2 * b[0] + 2 * c[0] + d[0], a[1] + 2 * b[1] + 2 * c[1] + d[1]), h / 6)
    return abs(y[0])


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's paper flag, and what the case changes."""
    return {"wind_ms": 5.0, "length_cm": 16.0, "mass_g": 80.0, "sheet": "paper", **values}


def _figures(**change: float | str) -> engine.FlagFigures:
    return engine.figures(engine.Flag(**_setting(**change)))  # type: ignore[arg-type]


_FILM_SET: dict[str, float | str] = {"length_cm": 100 * _FILM_M, "mass_g": 140.0, "sheet": "film"}

CASES: tuple[Case, ...] = (
    Case(
        key="threshold",
        unit="m/s",
        # S = 0.08/(1.2 · 0.16) = 0.417; √((4π² + 4π³S)/S) = 14.79; · √(3.4e-4/(1.2 · 0.16³)) = 3.89.
        expected=lambda: _shelley_ms(0.08, 3.4e-4, 0.16),
        measured=lambda: _figures().threshold_ms,
        tolerance=1e-9,
        sources=(_THRESHOLD, _SHEET),
        setting=_setting(wind_ms=3.9),
    ),
    Case(
        key="film",
        unit="m/s",
        # 10.9 · √(0.48e-3/0.14)/0.226 = 2.82.
        expected=lambda: 10.9 * math.sqrt(0.48e-3 / 0.14) / _FILM_M,
        measured=lambda: _figures(**_FILM_SET).threshold_ms,
        # A measured plate with two ends and four edges against an endless sheet.
        tolerance=0.1,
        sources=(_FILM_MODES, _FILM),
        setting=_setting(wind_ms=2.8, **_FILM_SET),
    ),
    Case(
        key="film_beat",
        unit="Hz",
        # 2.5 · 2.8/0.226/2π = 4.93.
        expected=lambda: 2.5 * 2.8 / _FILM_M / (2 * math.pi),
        measured=lambda: _figures(wind_ms=2.8, **_FILM_SET).beat_hz,
        tolerance=0.1,
        sources=(_FILM_MODES, _FILM),
        setting=_setting(wind_ms=2.8, **_FILM_SET),
    ),
    Case(
        key="paper_beat",
        unit="Hz",
        # 0.53 · 7.5/0.16 = 24.8.
        expected=lambda: 0.53 * 7.5 / 0.16,
        measured=lambda: _figures(wind_ms=7.5).beat_hz,
        # Full flapping against the first small bulge: 18 % too slow.
        tolerance=0.2,
        sources=(_PAPER_BEAT, _SHEET),
        setting=_setting(wind_ms=7.5),
    ),
    Case(
        key="least",
        unit="",
        # The least of 2ρk(U − V)² + mk²V² over V, for 1 of Bk⁴: 0.595 at 3 m/s.
        expected=lambda: _least(3.0),
        measured=lambda: _figures(wind_ms=3.0).least,
        tolerance=1e-9,
        sources=(_DISPERSION, _SHEET),
        derived=True,
        setting=_setting(wind_ms=3.0),
    ),
    Case(
        key="grown",
        unit="%",
        # 1 % of the length after 30 ms at 5 m/s: 3.21 %.
        expected=lambda: _stepped(5.0, 0.03),
        measured=lambda: 100 * engine.bulge(_figures(), 0.03),
        tolerance=1e-6,
        sources=(_DISPERSION, _SHEET),
        derived=True,
        setting=_setting(),
    ),
)
