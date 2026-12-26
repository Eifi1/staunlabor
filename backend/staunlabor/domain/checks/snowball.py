"""The Earth as a snowball, checked: the frozen Earth's mean, −37.7 °C, and its equator, −31.4 °C; the Sun that would thaw it,
441 W/m²; the greenhouse at which a cap like today's runs away, Walsh and McGehee's A₀ = 211.641; and, derived, the latitude at
which that happens, 37.5°, and the heat a greenhouse must hold back to thaw the Earth under today's Sun, 40.6 W/m².

The task named Wikipedia's "Snowball Earth" and "Ice–albedo feedback": they tell the story and give no numbers for the model. Those
are K. K. Tung's (*Topics in Mathematical Modeling*, 2007, chapter 8, not read), as Walsh and McGehee's preprint and McGehee's
seminar slides print them.

The slides are read from their PDF, whose formulas come out of the text in pieces: the quotes give their lines of words and numbers.
What is measured is the engine's :func:`figures`, which the page draws through its port (``simulate/snowball.ts``). The expected
values are worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ice_albedo as engine

_PAPER_URL = "https://www-users.cse.umn.edu/~mcgehee/publications/Walsh2013/WalshMcGehee2012Preprint.pdf"
_PAPER = "J. Walsh, R. McGehee, “Modeling Climate Dynamically” (preprint, 2012)"
_SLIDES_URL = "https://www-users.cse.umn.edu/~mcgehee/Seminars/ClimateChange/presentations/20080206.pdf"
_SLIDES = "R. McGehee, “Budyko's Ice Cover Model”, Seminar on the Mathematics of Climate Change (5 February 2008)"

_MEAN = Source(
    cite=f"{_PAPER}, § 2, after eq. (1)",
    url=_PAPER_URL,
    quote="We set A = 202 and B = 1.9, and we let αw = 0.32 and αs = 0.62 denote the albedo values for open water and snow covered "
    "ice, respectively [21]. … If the Earth was covered by glaciers (the snowball Earth state), α = αs , and T ∗ is a rather "
    "frosty −37.7◦ C.",
)
_SPREAD = Source(
    cite=f"{_PAPER}, § 2",
    url=_PAPER_URL,
    quote="formly approximated to within 2% by the polynomial s(y) = 1.241 − 0.723y 2 [14].",
)
_EQUATOR = Source(
    cite=f"{_SLIDES}, “Snowball Equilibrium”",
    url=_SLIDES_URL,
    quote="T ( y ) ≤ T ( 0) = … ≈ −31.36",
)
_SNOWBALL = Source(
    cite=f"{_SLIDES}, “Snowball Equilibrium”",
    url=_SLIDES_URL,
    quote="Again thinking of Q as a parameter, the snowball solution will exist as long as … Q < 441Wm −2",
)
_TIP = Source(
    cite=f"{_PAPER}, § 2, after eq. (11)",
    url=_PAPER_URL,
    quote="Note the lack of any equilibrium solutions with h(η) = −10◦ C if A > A0 = 211.641, while two such equilibrium solutions "
    "exist if A is slightly less than A0 . (A0 is determined by maximizing A(η) on (0, 1).)",
)
_QUADRATIC = Source(
    cite="G. H. Roe, M. B. Baker, “Notes on a catastrophe: a feedback analysis of Snowball Earth” (manuscript, 2010), eq. (17)",
    url="https://earthweb.ess.washington.edu/roe/Web/GerardWeb/Publications_files/RoeBaker_snowball.pdf",
    quote="Setting fx = 1 in equation (16) produces a quadratic equation for the sine of the latitude, x∗ , at which the "
    "instability occurs",
)
_GAS = Source(
    cite=f"{_PAPER}, § 2, after eq. (11)",
    url=_PAPER_URL,
    quote="In this scenario OLR is trapped by the atmosphere to a great extent, leading to higher surface temperatures (the "
    "“greenhouse effect” [15, chapter 3]). Similarly, the line drawn at η = 0 corresponds to the snowball Earth state, which "
    "occurs for sufficiently low CO2 values.",
)

#: What the frozen Earth's equator takes in, its own share and the whole Earth's by way of the heat carried, by 1 + C/B = 2.6.
_FROZEN = (1.241 + 1.6) * (1 - 0.62) / 2.6


def _setting(sun_pct: float, gas_w_m2: float, latitude_deg: float) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {"sun_pct": sun_pct, "gas_w_m2": gas_w_m2, "latitude_deg": latitude_deg}


def _figures(sun_pct: float, gas_w_m2: float, latitude_deg: float) -> engine.SnowballFigures:
    return engine.figures(engine.World(sun_pct, gas_w_m2), math.sin(math.radians(latitude_deg)))


def _tip_deg() -> float:
    """0.34704·η² + 0.76638·η − 0.59568 = 0, solved for η and turned into degrees."""
    eta = (math.sqrt(0.76638**2 + 4 * 0.34704 * 0.59568) - 0.76638) / (2 * 0.34704)
    return math.degrees(math.asin(eta))


CASES: tuple[Case, ...] = (
    Case(
        key="mean",
        unit="°C",
        # (343 · 0.38 − 202) / 1.9 = −37.7 °C.
        expected=lambda: (343 * 0.38 - 202) / 1.9,
        measured=lambda: _figures(100.0, 0.0, 0.0).mean_c,
        tolerance=1e-9,
        sources=(_MEAN,),
        setting=_setting(100.0, 0.0, 0.0),
    ),
    Case(
        key="equator",
        unit="°C",
        # (343 · 0.41522 − 202) / 1.9 = −31.4 °C.
        expected=lambda: (343 * _FROZEN - 202) / 1.9,
        measured=lambda: _figures(100.0, 0.0, 0.0).equator_c,
        tolerance=1e-9,
        sources=(_EQUATOR, _SPREAD),
        setting=_setting(100.0, 0.0, 0.0),
    ),
    Case(
        key="thaw",
        unit="W/m²",
        # (202 − 1.9 · 10) / 0.41522 = 440.7 W/m², which the slides round to 441.
        expected=lambda: (202 - 19) / _FROZEN,
        measured=lambda: 343 * _figures(128.0, 0.0, 0.0).thaw_pct / 100,
        tolerance=1e-9,
        sources=(_SNOWBALL, _MEAN),
        setting=_setting(128.0, 0.0, 0.0),
    ),
    Case(
        key="tip",
        unit="W/m²",
        # A₀ = 211.641 is 9.641 more than today's 202: so much less heat is held back. Printed to three places, hence 1e-5.
        expected=lambda: 202 - 211.641,
        measured=lambda: _figures(100.0, -9.6, 40.0).freeze_gas_w_m2,
        tolerance=1e-5,
        sources=(_TIP,),
        setting=_setting(100.0, -9.6, 40.0),
    ),
    Case(
        key="latitude",
        unit="°",
        expected=_tip_deg,
        measured=lambda: _figures(95.0, 0.0, 37.5).tip_deg,
        tolerance=1e-9,
        sources=(_QUADRATIC, _SPREAD),
        derived=True,
        setting=_setting(95.0, 0.0, 37.5),
    ),
    Case(
        key="gas",
        unit="W/m²",
        # 202 − 19 − 343 · 0.41522 = 40.6 W/m².
        expected=lambda: 202 - 19 - 343 * _FROZEN,
        measured=lambda: _figures(100.0, 40.0, 0.0).thaw_gas_w_m2,
        tolerance=1e-9,
        sources=(_SNOWBALL, _GAS),
        derived=True,
        setting=_setting(100.0, 40.0, 0.0),
    ),
)
