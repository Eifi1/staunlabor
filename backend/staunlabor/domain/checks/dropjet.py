"""The drop that jumps back, checked: the fall from which jets form and the fastest of them as Michon, Josserand and Séon state them, the crater's
opening time by Lherm and Deguen's formula, and, derived, the crater and the jet's speed read off a photo series in the first paper, and
how much slower ethanol's jet is by the rule.

The jet's speed on the page is itself read off a figure of that paper, so ``onset`` and ``fastest`` ask whether it was read rightly. The
photo series is a measurement apart from that figure: scale bar, pool level and drop were measured on it for this page.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import worthington_jet as engine

_MICHON = "G.-J. Michon, C. Josserand and T. Séon, “Jet dynamics post drop impact on a deep pool”, Physical Review Fluids 2, 023601 (2017)"
_MICHON_URL = "https://doi.org/10.1103/PhysRevFluids.2.023601"

_ONSET = Source(
    cite=f"{_MICHON}, section IV",
    url=_MICHON_URL,
    quote="When the drop of water is released below 80 millimeter height (Fr ≲ 60) in a water tank, no jet is generated from the cavity "
    "collapse.",
)
_FASTEST = Source(
    cite=f"{_MICHON}, section IV",
    url=_MICHON_URL,
    quote="Suddenly, for higher Froude number (Fr ≳ 90), the jet velocity starts to take on much higher values together with a high "
    "variability, reaching velocities 3.5 to 4 times faster than that of the impacting drop.",
)
_PHOTO = Source(
    cite=f"{_MICHON}, figure 3(d)",
    url=_MICHON_URL,
    quote="From the top sequence to the bottom one, the impact velocity increases (Fr = 93.5, 127.5, 145, 348, 926) … In each case, the "
    "time t = 0 is taken right before the cavity reverses, and relative times are written on every other images. All the sequences have "
    "the same spatial scale, shown on the first sequence.",
)
_RULE = Source(
    cite=f"{_MICHON}, section VII",
    url=_MICHON_URL,
    quote="We observe a clear collapse of the two curves (see the insets for a zoom in the zone of interest), which, in addition, exhibit a "
    "plateau regime in this high Froude regime showing that V_j ∝ V_c.",
)
_OPENING = Source(
    cite="V. Lherm and R. Deguen, “Velocity field and cavity dynamics in drop impact experiments”, arXiv:2305.03709, eqs. (3.1) and (3.2)",
    url="https://arxiv.org/abs/2305.03709",
    quote="t̃_max = ½ (8/3)^{1/8} B(1/2, 5/8) Φ^{1/8} ξ^{1/2} Fr^{5/8} … R̃_max = (8/3)^{1/4} Φ^{1/4} Fr^{1/4} … With our experimental range "
    "of Froude number, we use Φ = Fr^{−0.156} and ξ = 0.34",
)

_PAGE = engine.Setup()
_ONSET_AT = engine.Setup(height_cm=8.0)
_FASTEST_AT = engine.Setup(height_cm=18.0)
_ETHANOL = engine.Setup(liquid="ethanol")
#: On the photo series, mm and ms: the drop's upper edge above the level at 5.9 ms, and how far it is up 7.8 ms later.
_FIRST_MM, _WAY_MM, _APART_MS = 4.5, 9.9, 7.8


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {"height_cm": setup.height_cm, "liquid": setup.liquid}


def _opening_ms() -> float:
    """The source's formula with its own numbers, in units of the drop's radius over its speed."""
    radius, speed = 1.35e-3, engine.impact_ms(_PAGE)
    froude = speed**2 / (9.81 * radius)
    beta = math.gamma(1 / 2) * math.gamma(5 / 8) / math.gamma(9 / 8)
    phi = froude**-0.156
    return 1000 * radius / speed * 0.5 * (8 / 3) ** (1 / 8) * beta * phi ** (1 / 8) * 0.34**0.5 * froude ** (5 / 8)


def _photo_ms() -> float:
    """The tip's mean speed over the photos' 7.8 ms, from the moment it stands as high as on the first of them."""
    shown = engine.figures(_PAGE)
    v = shown.jet_ms
    level = shown.jet_from_ms + shown.crater_mm * engine.crater_share(engine.JET_FROM) / v
    first = level + 1000 * (v - math.sqrt(v**2 - 2 * 9.81 * _FIRST_MM / 1000)) / 9.81
    low, high = engine.moment(shown, first).tip_mm, engine.moment(shown, first + _APART_MS).tip_mm
    return ((high or 0) - (low or 0)) / _APART_MS


CASES: tuple[Case, ...] = (
    Case(
        key="onset",
        unit="",
        # The source rounds: "Fr ≲ 60" at 80 mm. Without the air's drag it would be 59.3.
        expected=lambda: 60.0,
        measured=lambda: engine.figures(_ONSET_AT).froude,
        tolerance=0.03,
        sources=(_ONSET,),
        setting=_setting(_ONSET_AT),
    ),
    Case(
        key="fastest",
        unit="×",
        # The lower end of "3.5 to 4": the highest point of the figure stands at 3.55.
        expected=lambda: 3.5,
        measured=lambda: engine.figures(_FASTEST_AT).jet_high_ms / engine.figures(_FASTEST_AT).impact_ms,
        tolerance=0.02,
        sources=(_FASTEST,),
        setting=_setting(_FASTEST_AT),
    ),
    Case(
        key="opening",
        unit="ms",
        expected=_opening_ms,
        measured=lambda: engine.figures(_PAGE).opening_ms,
        # The engine adds up the beta function in 400 steps, 4 parts in 100,000 off.
        tolerance=1e-4,
        sources=(_OPENING,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="crater",
        unit="mm",
        # 108 of the scan's points from the middle of the level's dark band, 166 to the centimetre; the band is 1.3 mm thick.
        expected=lambda: 6.5,
        measured=lambda: engine.figures(_PAGE).crater_mm,
        tolerance=0.65 / 6.5,
        sources=(_PHOTO,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="photo",
        unit="m/s",
        # 9.9 mm in 13.7 − 5.9 = 7.8 ms: 1.27 m/s. The drop hangs on its thread at first, and the page's does not.
        expected=lambda: _WAY_MM / _APART_MS,
        measured=_photo_ms,
        tolerance=0.08,
        sources=(_PHOTO,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="ethanol",
        unit="",
        # √((0.022/780)/(0.072/1000)) = 0.626.
        expected=lambda: math.sqrt((0.022 / 780) / (0.072 / 1000)),
        measured=lambda: engine.figures(_ETHANOL).rule_ms / engine.figures(_PAGE).rule_ms,
        tolerance=1e-9,
        sources=(_RULE,),
        derived=True,
        setting=_setting(_ETHANOL),
    ),
)
