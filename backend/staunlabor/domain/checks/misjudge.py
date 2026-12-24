"""Equal by eye, checked: the error with Müller-Lyer's arrowheads against Bulatov,
Bertulis, Bulatova and Loginovich's formula for one of their observers, and against
the integrals behind it, summed here, for the mean of the four; the same figure with
its wings turned round (derived); very short and very long wings, where the formula
shrinks to a product (both derived); and how closely the mean of ten settings is
known, with the paper's own Student's t (derived).

The task's list named three Wikipedia articles, which give no formula. The paper's
formulas stand in it as pictures and are written out here by hand; its fits are those
of its first experiment (Table I). The expected values take the error function from
Python's library, not the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import size_illusions as engine

_PAPER = "A. Bulatov, A. Bertulis, N. Bulatova, Y. Loginovich, Acta Neurobiologiae Experimentalis 69 (2009) 504"
_URL = "https://ane.pl/index.php/ane/article/download/1760/1760"

_FORMULA = Source(
    cite=f"{_PAPER}, “Modeling”, eq. 8",
    url=_URL,
    quote="Integrating along x axis gives the resulting centroid position: τ_ml = ∫₀^X x e^(−Bx²) m_ml(x) dx / "
    "∫₀^X m_ml(x) dx = X (1 − e^(−Bw²[1 + cos(0.5α)²])) / ([1 + cos(0.5α)²] w √(πB) erf(w√B)) … B = 0.5σ⁻², where σ "
    "determines the width of the Gaussian profile of the pooling window. … where w is the wing length, α is internal "
    "angle; X = w cos(0.5α)",
)
_FITS = Source(
    cite=f"{_PAPER}, Experiment I, Table I",
    url=_URL,
    quote="The length of the referential part of the stimuli was 64 min of arc. … Subjects UL, NI, GD, VA: … σ 6.25 ± "
    "0.33, 5.62 ± 0.59, 6.02 ± 0.35, 5.51 ± 0.46 … ML wings A 3.66 ± 0.13, 2.54 ± 0.21, 2.22 ± 0.15, 2.91 ± 0.15",
)
_ANGLE = Source(
    cite=f"{_PAPER}, Experiment II, Results",
    url=_URL,
    quote="Illusions as functions of the internal angle of the wings showed near symmetrical curves (similar to a "
    "cosine) with two parts comprising positive and negative values (Fig. 5A). When the internal angle approached 180°, "
    "the strength of illusions decreased to zero.",
)
_STUDENT = Source(
    cite=f"{_PAPER}, “Procedure”",
    url=_URL,
    quote="Ten trials went into each data point analysis, and the Student’s coefficient t0.95,10=2.262 was used to "
    "evaluate confidence intervals for the estimated means.",
)
_TABLE = Source(
    cite="Wikipedia, “Student's t-distribution”, §Table of selected values",
    url="https://en.wikipedia.org/wiki/Student%27s_t-distribution",
    quote="Two-sided … 95% … 9 … 2.262",
)

_LINE = 64.0
_C = math.cos(math.radians(45))


def _paper(w: float, c: float, sigma: float) -> float:
    """Equation (8), in the paper's minutes of arc."""
    b = 0.5 / sigma**2
    top = 1 - math.exp(-b * w * w * (1 + c * c))
    return w * c * top / ((1 + c * c) * w * math.sqrt(math.pi * b) * math.erf(w * math.sqrt(b)))


def _summed() -> float:
    """The same from its integrals, by the midpoint rule, for the four observers' mean window and weight."""
    sigma, weight = (6.25 + 5.62 + 6.02 + 5.51) / 4, (3.66 + 2.54 + 2.22 + 2.91) / 4
    b, reach, steps = 0.5 / sigma**2, 16 * _C, 4000
    above = below = 0.0
    for k in range(steps):
        x = reach * (k + 0.5) / steps
        mass = math.exp(-b * (x / _C) ** 2)
        above += x * math.exp(-b * x * x) * mass
        below += mass
    return 100 * weight * above / below / _LINE


def _percent(**change: float) -> float:
    return 100 * engine.figures(engine.Setup(**change)).error


def _spread() -> float:
    """Ten settings, five too long and five too short, that scatter by exactly 4 %: how far off their mean may lie."""
    off = 0.04 * math.sqrt(9 / 10)
    return 100 * (engine.summary((off, -off) * 5).band or 0.0)


def _setting(**values: float) -> dict[str, float | str]:
    """The page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "wing": 0.25,
        "angle_deg": 90.0,
        "sigma": 0.0914,
        "weight": 2.83,
        "scatter": 0.04,
        "tries": 5.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="observer",
        unit="%",
        # τ = 2.35 of 64 minutes of arc, 3.66 times: 13.5 %.
        expected=lambda: 100 * 3.66 * _paper(20.0, _C, 6.25) / _LINE,
        measured=lambda: _percent(wing=20 / 64, sigma=6.25 / 64, weight=3.66),
        # One formula with two error functions: rounding only.
        tolerance=1e-9,
        sources=(_FORMULA, _FITS),
        setting=_setting(wing=20 / 64, sigma=6.25 / 64, weight=3.66),
    ),
    Case(
        key="four",
        unit="%",
        expected=_summed,
        measured=_percent,
        # The page starts with the means rounded to three digits, 0.0914 for 0.09141 and 2.83 for 2.8325.
        tolerance=2e-3,
        sources=(_FORMULA, _FITS),
        setting=_setting(),
    ),
    Case(
        key="turned",
        unit="%",
        # cos 135° = −cos 45°: the same shift to the other side.
        expected=lambda: -100 * 2.83 * _paper(16.0, _C, 0.0914 * _LINE) / _LINE,
        # The point the page's chart draws at 270°.
        measured=lambda: 100 * dict(engine.by_angle(engine.Setup(), 0.25))[270],
        tolerance=1e-9,
        sources=(_FORMULA, _ANGLE),
        derived=True,
        setting=_setting(angle_deg=270.0),
    ),
    Case(
        key="short",
        unit="%",
        # The window is flat over so short a wing: its middle, 2.83 · 0.01 · cos 45°/2.
        expected=lambda: 100 * 2.83 * 0.01 * _C / 2,
        measured=lambda: _percent(wing=0.01),
        # What is left out goes as (w/σ)², 1.2 % here, times a fifth.
        tolerance=3e-3,
        sources=(_FORMULA,),
        derived=True,
        setting=_setting(wing=0.01),
    ),
    Case(
        key="long",
        unit="%",
        # Beyond the window: 2.83 · 0.0914 · √(2/π) · cos 45°/1.5.
        expected=lambda: 100 * 2.83 * 0.0914 * math.sqrt(2 / math.pi) * _C / 1.5,
        # The last point of the page's chart.
        measured=lambda: 100 * engine.by_wing(engine.Setup())[-1][1],
        # erf(2.71) is 1 to 1.3·10⁻⁴.
        tolerance=2e-4,
        sources=(_FORMULA,),
        derived=True,
        setting=_setting(wing=0.35),
    ),
    Case(
        key="repeats",
        unit="%",
        # 2.262 · 4 %/√10 = 2.86 %.
        expected=lambda: 2.262 * 4 / math.sqrt(10),
        measured=_spread,
        tolerance=1e-9,
        sources=(_STUDENT, _TABLE),
        derived=True,
        setting=_setting(tries=10.0),
    ),
)
