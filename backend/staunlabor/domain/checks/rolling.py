"""The wave from ahead checked: the time from crest to crest by IMO's formula, and by ABS' worked example; the two
crests a roll of the storm of 1998; the wave at which rolling starts without damping, by the series ABS prints for
the edge of Mathieu's first tongue; and how fast a small roll grows (derived).

The task's references were written from memory. "Container ships 1998" held: it is one ship, of the C11 class, and it
did not capsize. France and others' paper was read as presented to SNAME in 2001; the version of 2003 (Marine
Technology 40, 1) was not.

There is no time loop in the cases: the page draws the browser port (``simulate/rolling.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, or worked by hand from their formulas, never the
engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import roll_resonance as engine

_ABS_URL = (
    "https://ww2.eagle.org/content/dam/eagle/rules-and-guides/current/design_and_analysis/"
    "133-guide-for-the-assessment-of-parametric-roll-resonance-in-the-design-of-container-carriers-2024/"
    "133-parametric-roll-guide-aug24.pdf"
)
_FRANCE = "https://www.steamshipmutual.com/sites/default/files/ParametricRoll.pdf"

_IMO = Source(
    cite="IMO, MSC.1/Circ.1228, “Revised guidance to the master for avoiding dangerous situations in adverse weather "
    "and sea conditions” (2007), 1.6, as reprinted in the UK's MIN 357",
    url="https://assets.publishing.service.gov.uk/media/5a7c77b040f0b626628ac45b/min357.pdf",
    quote="T_E = 3T_W²/(3T_W + V cos(α)) [s] where V = ship’s speed [knots]; and α = angle between keel direction and "
    "wave direction (α = 0° means head sea)",
)
_ABS_SHIP = Source(
    cite="ABS, “Guide for the Assessment of Parametric Roll Resonance in the Design of Container Carriers” (2024), "
    "Appendix 1, Table 2, and Appendix 3, Table 6",
    url=_ABS_URL,
    quote="Wave period, s 12.95 … Accepted ship speed, kn 22.14 … Encounter frequency, rad/s 0.758 … "
    "Encounter period, s 8.29",
)
_ABS_EDGE = Source(
    cite="ABS, “Guide for the Assessment of Parametric Roll Resonance in the Design of Container Carriers” (2024), "
    "Section 2, 2.4, inequality (1)",
    url=_ABS_URL,
    quote="The ship may be susceptible to parametric roll if the following inequality is satisfied: "
    "0.25 − 0.5·q − 0.125·q² + 0.03125·q³ − q⁴/384 ≤ p ≤ 0.25 + 0.5·q",
)
_ABS_SWING = Source(
    cite="ABS, “Guide for the Assessment of Parametric Roll Resonance in the Design of Container Carriers” (2024), "
    "Appendix 1, Tables 2 and 4",
    url=_ABS_URL,
    quote="Wave height (linear interpolation from Table 1), m 15.06 … Amplitude of parametric excitation, m … 3.77 … "
    "Mean value of GM … 4.52",
)
_STORM = Source(
    cite="W. N. France and others, “An Investigation of Head-Sea Parametric Rolling and its Influence on Container "
    "Lashing Systems”, SNAME annual meeting (2001), p. 7",
    url=_FRANCE,
    quote="The ship’s natural roll period is estimated at 25.7 seconds. In head and quartering head seas, the ratio of "
    "the wave encounter period to the natural roll period (Te/Tr) was close to 0.5 for speeds between 5 and 10 knots.",
)
_HINDCAST = Source(
    cite="W. N. France and others, “An Investigation of Head-Sea Parametric Rolling and its Influence on Container "
    "Lashing Systems”, SNAME annual meeting (2001), p. 4",
    url=_FRANCE,
    quote="13.4 m and 15.4 s at the time of the most severe motions between hours 4 and 5.5 of the analyzed period",
)
_GROWTH = Source(
    cite="Wikipedia, “Parametric oscillator”, §Solution of the transformed equation",
    url="https://en.wikipedia.org/wiki/Parametric_oscillator",
    quote="This is the condition for parametric resonance, with the growth rate for q(t) given by the positive "
    "eigenvalue λ₁ = +√((¼ f₀ ω_n)² − (Δω)²).",
)


def _setting(speed: float, heading: float, period: float, height: float, damping: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets; the ship is the C11 with its roll of 25.7 s."""
    return {
        "speed_kn": speed,
        "heading_deg": heading,
        "wave_s": period,
        "wave_m": height,
        "roll_s": 25.7,
        "damping": damping,
    }


def _voyage(speed: float, heading: float, period: float, height: float, damping: float) -> engine.Voyage:
    return engine.Voyage(speed, heading, period, height, 25.7, damping)


def _edge_m() -> float:
    """The wave at which the inequality's left side reaches ``p``, 16 knots into waves of 15.1 s, by hand: ``ωₑ`` with
    ABS' own 0.0524 a knot, ``p = ω₀²/ωₑ²``, ``q = C·p``, and ``C = 3.77/4.52`` in waves of 15.06 m."""
    wave = 2 * math.pi / 15.1
    p = (2 * math.pi / 25.7 / (wave + 0.0524 * 16 * wave**2)) ** 2
    low, high = 0.0, 1.0
    for _ in range(60):
        q = (low + high) / 2
        if 0.25 - 0.5 * q - 0.125 * q**2 + 0.03125 * q**3 - q**4 / 384 > p:
            low = q
        else:
            high = q
    return low / p / (3.77 / 4.52) * 15.06


CASES: tuple[Case, ...] = (
    Case(
        key="oblique",
        unit="s",
        # 3 · 15.1² / (3 · 15.1 + 16 · cos 60°).
        expected=lambda: 3 * 15.1**2 / (3 * 15.1 + 16 * 0.5),
        measured=lambda: engine.figures(_voyage(16, 60, 15.1, 8, 0.03)).encounter_s,
        # IMO rounds g/2π in knots, 3.03, to 3.
        tolerance=0.005,
        sources=(_IMO,),
        setting=_setting(16, 60, 15.1, 8, 0.03),
    ),
    Case(
        key="sample",
        unit="s",
        # The guide's 8.29.
        expected=lambda: 8.29,
        measured=lambda: engine.figures(_voyage(22.14, 0, 12.95, 15, 0.03)).encounter_s,
        # The table is rounded to its third figure.
        tolerance=0.002,
        sources=(_ABS_SHIP,),
        setting=_setting(22.14, 0, 12.95, 15, 0.03),
    ),
    Case(
        key="storm",
        unit="",
        # One over the paper's 0.5.
        expected=lambda: 1 / 0.5,
        measured=lambda: engine.figures(_voyage(7.5, 0, 15.4, 13.4, 0.03)).beats,
        # The paper says "close to 0.5"; 7.5 knots is the middle of its 5 to 10.
        tolerance=0.05,
        sources=(_STORM, _HINDCAST),
        setting=_setting(7.5, 0, 15.4, 13.4, 0.03),
    ),
    Case(
        key="edge",
        unit="m",
        expected=_edge_m,
        measured=lambda: engine.needed_m(_voyage(16, 0, 15.1, 8, 0)) or math.nan,
        # ABS rounds its factor to 0.0524 and cuts the series after q⁴.
        tolerance=0.005,
        sources=(_ABS_EDGE, _ABS_SWING),
        setting=_setting(16, 0, 15.1, 8, 0),
    ),
    Case(
        key="growth",
        unit="",
        # e^{2π(C/4 − ζ)} with C = 0.443 in waves of 8 m and ζ = 0.03.
        expected=lambda: math.exp(2 * math.pi * (3.77 / 4.52 * 8 / 15.06 / 4 - 0.03)),
        measured=lambda: engine.figures(_voyage(8, 0, 15.1, 8, 0.03)).growth,
        # The source's rate is the first term for a small swing; here the stability swings by 44 %.
        tolerance=0.01,
        sources=(_GROWTH, _ABS_SWING),
        derived=True,
        setting=_setting(8, 0, 15.1, 8, 0.03),
    ),
)
