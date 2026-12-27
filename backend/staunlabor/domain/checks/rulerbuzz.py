"""The ruler on the table's edge, checked: the tone of 15 cm of steel against Wikipedia's cantilever, half the length and
twice the thickness against the same formula, a beech ruler against Selfridge et al.'s equation 9; and, derived from the two,
a finger a little behind the edge: the ruler on the table as if a quarter of the gap longer, and the tone of a whole round.

The task named Wikipedia's "Euler–Bernoulli beam theory" and "Cantilever". The first has the tone; how the table takes part is
Selfridge et al.'s (2022), who describe it and shorten the ruler by guess. No measured pair of a ruler's length and tone was
found that says how the ruler was held.

The page draws the browser port (``simulate/rulerbuzz.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ruler_buzz as engine

_CITE_TWANG = (
    "R. Selfridge et al., Twang! A physically derived synthesis model for the sound of a vibrating bar, "
    "Audio Engineering Society Convention Paper 10553 (2022)"
)
_URL_TWANG = "https://joshreiss.github.io/documents/2022/Selfridge%20AES152.pdf"

_BEAM = Source(
    cite="Wikipedia, “Euler–Bernoulli beam theory”, §Example: Cantilevered beam (the formula written out)",
    url="https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory",
    quote="The corresponding natural frequencies of vibration are: ω₁ = β₁²·√(EI/μ) = 3.5160/L²·√(EI/μ), …",
)
_AREA = Source(
    cite="Wikipedia, “Second moment of area”, §Rectangle with centroid at the origin (the formula written out)",
    url="https://en.wikipedia.org/wiki/Second_moment_of_area",
    quote="Consider a rectangle with base b and height h whose centroid is located at the origin. … I_x = … = bh³/12",
)
_GYRATION = Source(
    cite=f"{_CITE_TWANG}, §3.1 (the formula written out)",
    url=_URL_TWANG,
    quote="The value K is the radius of gyration, for a rectangular cross section of height h, K is given as: K = h/√12",
)
_TONES = Source(
    cite=f"{_CITE_TWANG}, §3.1 and table 1 (the formula written out)",
    url=_URL_TWANG,
    quote="the angular frequency of each node n (ωₙ) is given as: ωₙ = √(EK²λₙ⁴/(ρl⁴)) … Cantilever Bar, n = 1: λₙ = 1.8751",
)
_BEECH = Source(
    cite="The Wood Database, “American Beech”",
    url="https://www.wood-database.com/american-beech/",
    quote="Average Dried Weight: 45.0 lbs/ft3 (720 kg/m3) … Elastic Modulus: 1,720,000 lbf/in2 (11.86 GPa)",
)
_STRIKES = Source(
    cite=f"{_CITE_TWANG}, §3.4",
    url=_URL_TWANG,
    quote="After the ruler reaches the top of its oscillation it starts its return journey down, striking the desk when it "
    "passes the horizontal point. … A second cantilever is formed by the edge hanging over the desk.",
)

#: The page's steel, written out again by hand: 200 GPa, 7900 kg/m³, 1 mm thick.
_STEEL = 1e-3 * math.sqrt(200e9 / (12 * 7900))


def _wikipedia_hz(metres: float) -> float:
    return 3.5160 / (2 * math.pi * metres**2) * _STEEL


def _whole(**change: float | str) -> engine.Motion:
    return engine.figures(engine.Ruler(**change)).whole  # type: ignore[arg-type]


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's ruler, and what the case changes."""
    return {"length_cm": 15.0, "thickness_mm": 1.0, "gap_cm": 0.0, "material": "steel", **values}


CASES: tuple[Case, ...] = (
    Case(
        key="tone",
        unit="Hz",
        # 3.516/(2π · 0.15²) · 1 mm · √(200 GPa/(12 · 7900)) = 36.12.
        expected=lambda: _wikipedia_hz(0.15),
        measured=lambda: _whole().tone_hz,
        # The source's 3.5160 has five digits.
        tolerance=1e-5,
        sources=(_BEAM, _AREA),
        setting=_setting(),
    ),
    Case(
        key="half",
        unit="",
        # 1/L²: 2² = 4.
        expected=lambda: 4.0,
        measured=lambda: engine.figures(engine.Ruler()).ratio,
        tolerance=1e-9,
        sources=(_BEAM,),
        setting=_setting(),
    ),
    Case(
        key="thick",
        unit="",
        # K = h/√12: twice as thick, twice as high.
        expected=lambda: 2.0,
        measured=lambda: _whole(thickness_mm=2.0).tone_hz / _whole().tone_hz,
        tolerance=1e-9,
        sources=(_GYRATION, _TONES),
        setting=_setting(thickness_mm=2.0),
    ),
    Case(
        key="beech",
        unit="Hz",
        # 1.8751²/(2π · 0.15²) · 3 mm/√12 · √(11.86 GPa/720) = 87.42.
        expected=lambda: 1.8751**2 / (2 * math.pi * 0.15**2) * 3e-3 / math.sqrt(12) * math.sqrt(11.86e9 / 720),
        measured=lambda: _whole(thickness_mm=3.0, material="beech").tone_hz,
        # The source's 1.8751 has five digits.
        tolerance=1e-5,
        sources=(_TONES, _GYRATION, _BEECH),
        setting=_setting(thickness_mm=3.0, material="beech"),
    ),
    Case(
        key="edge",
        unit="Hz",
        # A quarter of 5 mm longer: 15.125 cm, 35.53 Hz.
        expected=lambda: _wikipedia_hz(0.15 + 0.005 / 4),
        measured=lambda: _whole(gap_cm=0.5).down_hz,
        # The quarter is the first step for a small gap: the next is of the order of the gap over the length, squared.
        tolerance=1e-3,
        sources=(_STRIKES, _BEAM),
        derived=True,
        setting=_setting(gap_cm=0.5),
    ),
    Case(
        key="round",
        unit="Hz",
        # Half a swing of 16 cm and half a swing of 15.25 cm: 33.27 Hz.
        expected=lambda: 2 / (1 / _wikipedia_hz(0.16) + 1 / _wikipedia_hz(0.15 + 0.01 / 4)),
        measured=lambda: _whole(gap_cm=1.0).tone_hz,
        tolerance=1e-3,
        sources=(_STRIKES, _BEAM),
        derived=True,
        setting=_setting(gap_cm=1.0),
    ),
)
