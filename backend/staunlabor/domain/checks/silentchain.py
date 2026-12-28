"""The chain that will not pass some tones, checked: the lower band's end, the upper band's start and its top against the
special modes of Allen, Aubin and Doak; what one pair leaves to the next in the middle of the gap, against their mode of
decoupled pairs; the highest frequency of equal balls, against the single-mass chain; and the lag from pair to pair at
1 Hz, read backwards out of Wikipedia's dispersion relation.

Their chain has springs between the masses. The page's has a taut cord, whose pieces pull a ball back like springs of
``k = T/d`` as long as the slopes are small: 2 N over 0.1 m, 20 N/m. Their chain has no friction and the page's has a
little, so the two cases that look at the swing itself, not at an edge, are allowed a small difference and say so.

There is no time loop: the page draws the browser port (``simulate/silentchain.ts``), held to this engine by
``simulate/cases``. The expected values are worked from the sources' formulas, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import phonon_gap as engine

_CITE_ALLEN = "P. B. Allen, S. Aubin, R. B. Doak, “Surface Phonons and Other Localized Excitations” (1999)"
_URL_ALLEN = "https://arxiv.org/abs/cond-mat/9908199"

_HEAVY = Source(
    cite=f"{_CITE_ALLEN}, IV, mode c",
    url=_URL_ALLEN,
    quote="This has light atoms stationary and heavy atoms moving in an alternating pattern. … This pattern also "
    "oscillates in time, with squared frequency ω² = 2K/M_H.",
)
_LIGHT = Source(
    cite=f"{_CITE_ALLEN}, IV, mode d",
    url=_URL_ALLEN,
    quote="This is the same as mode c except heavy and light atoms are interchanged, making the squared frequency equal "
    "to 2K/M_L.",
)
_TOP = Source(
    cite=f"{_CITE_ALLEN}, II and IV, mode b",
    url=_URL_ALLEN,
    quote="M_red is the “reduced mass” M_L M_H/(M_L + M_H). … ω² = 2K/M_red. This is the highest frequency normal mode "
    "in the spectrum.",
)
_MIDDLE = Source(
    cite=f"{_CITE_ALLEN}, V",
    url=_URL_ALLEN,
    quote="The frequency lies exactly in the middle of the gap of the squared frequency spectrum "
    "(K/M_red = (1/2)(2K/M_L + 2K/M_H)). … Since adjacent pairs have displacement ratios −M_L/M_H, the n-th pair has "
    "amplitude proportional to (−M_L/M_H)ⁿ",
)
_EQUAL = Source(
    cite=f"{_CITE_ALLEN}, III",
    url=_URL_ALLEN,
    quote="For the case of all masses equal to M₀ … the spectrum is continuous between the minimum squared frequency of "
    "zero and the maximum of ω²_MAX = 4K/M₀.",
)
_DISPERSION = Source(
    cite="Wikipedia, “Phonon”, §Dispersion relation",
    url="https://en.wikipedia.org/wiki/Phonon#Dispersion_relation",
    quote="ω±² = K(1/m₁ + 1/m₂) ± K√((1/m₁ + 1/m₂)² − 4 sin²(ka/2)/(m₁m₂)) … The plus sign results in the so-called "
    "optical mode, and the minus sign to the acoustic mode.",
)

#: The page's cord as a spring, N/m, and its two balls, kg.
_K = 2.0 / 0.1
_LIGHT_KG, _HEAVY_KG = 0.05, 0.15


def _hz(omega_squared: float) -> float:
    return math.sqrt(omega_squared) / (2 * math.pi)


def _middle_hz() -> float:
    """``ω² = K/M_red``."""
    return _hz(_K * (_LIGHT_KG + _HEAVY_KG) / (_LIGHT_KG * _HEAVY_KG))


def _lag_at(beat_hz: float) -> float:
    """The ``ka``, degrees, at which Wikipedia's lower branch has this frequency, by halving."""
    both = 1 / _LIGHT_KG + 1 / _HEAVY_KG
    low, high = 0.0, math.pi
    for _ in range(60):
        ka = (low + high) / 2
        root = math.sqrt(both**2 - 4 * math.sin(ka / 2) ** 2 / (_LIGHT_KG * _HEAVY_KG))
        low, high = (ka, high) if _hz(_K * (both - root)) < beat_hz else (low, ka)
    return math.degrees(low)


def _setting(**values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's balls and what the case changes."""
    return {"light_g": 50.0, "heavy_g": 150.0, "beat_hz": 1.5, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="low_end",
        unit="Hz",
        # √(2 · 20 / 0.15) / 2π = 2.599 Hz.
        expected=lambda: _hz(2 * _K / _HEAVY_KG),
        measured=lambda: engine.figures(engine.Setup()).low_end_hz,
        tolerance=1e-9,
        sources=(_HEAVY,),
        setting=_setting(beat_hz=2.5),
    ),
    Case(
        key="high_start",
        unit="Hz",
        # √(2 · 20 / 0.05) / 2π = 4.502 Hz.
        expected=lambda: _hz(2 * _K / _LIGHT_KG),
        measured=lambda: engine.figures(engine.Setup()).high_start_hz,
        tolerance=1e-9,
        sources=(_LIGHT,),
        setting=_setting(beat_hz=4.6),
    ),
    Case(
        key="top",
        unit="Hz",
        # M_red = 0.05 · 0.15 / 0.2 = 0.0375 kg: √(2 · 20 / 0.0375) / 2π = 5.198 Hz.
        expected=lambda: _hz(2 * _K * (_LIGHT_KG + _HEAVY_KG) / (_LIGHT_KG * _HEAVY_KG)),
        measured=lambda: engine.figures(engine.Setup()).top_hz,
        tolerance=1e-9,
        sources=(_TOP,),
        setting=_setting(beat_hz=5.1),
    ),
    Case(
        key="middle",
        unit="",
        # 50 g / 150 g = 1/3, at √(20 / 0.0375) / 2π = 3.676 Hz.
        expected=lambda: _LIGHT_KG / _HEAVY_KG,
        measured=lambda: engine.figures(engine.Setup(beat_hz=_middle_hz())).per_pair,
        # The source's chain has no friction; the page's changes the share by some 4 in 100 000.
        tolerance=1e-4,
        sources=(_MIDDLE,),
        setting=_setting(beat_hz=_middle_hz()),
    ),
    Case(
        key="equal",
        unit="Hz",
        # √(4 · 20 / 0.1) / 2π = 4.502 Hz.
        expected=lambda: _hz(4 * _K / 0.1),
        measured=lambda: engine.figures(engine.Setup(light_g=100.0, heavy_g=100.0)).top_hz,
        tolerance=1e-9,
        sources=(_EQUAL,),
        setting=_setting(light_g=100.0, heavy_g=100.0, beat_hz=4.4),
    ),
    Case(
        key="lag",
        unit="°",
        # The ka at which the lower branch is at 1 Hz: 51.70°.
        expected=lambda: _lag_at(1.0),
        measured=lambda: engine.figures(engine.Setup(beat_hz=1.0)).lag_deg,
        # The source's chain has no friction; the page's changes the lag by some hundred-thousandths.
        tolerance=1e-4,
        sources=(_DISPERSION,),
        derived=True,
        setting=_setting(beat_hz=1.0),
    ),
)
