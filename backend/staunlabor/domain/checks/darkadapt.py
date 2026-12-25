"""Half an hour in the dark, checked: how fast the rods' threshold falls once they see, against the 0.24 powers of ten a
minute that Lamb and Pugh read off a person's curves; the minute the rods take over, against Webvision's five to eight;
the minute the dimmest cat appears, against the 20 to 30 minutes English Wikipedia gives; when a fifth of the opsin is
left, worked out from Lamb and Pugh's equation (derived); what a flash of 10^4.7 scotopic troland seconds bleaches,
against their Figure 6; and what a red lamp gives the rods, from the CIE's two curves (derived).

The threshold's scale (a fifth of the opsin, 3.5 powers of ten), the cones' floor and their height after a total bleach
are read from the same paper and are the model's input, so no case checks them. The rods' ``Q`` was chosen from
Figure 6 too, so `flash` checks the reckoning more than the number. For the take-over the two sources differ:
Webvision has 5 to 8 minutes, Lamb and Pugh "approximately 10 min" for their person. Pugh (1975), Mahroo and Lamb (2004,
but for its abstract), Rushton and Henry (1968) and Hecht, Haig and Chase (1937, but for its abstract) were not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dark_adaptation as engine

_CITE = (
    "T. D. Lamb, E. N. Pugh, “Phototransduction, Dark Adaptation, and Rhodopsin Regeneration: The Proctor Lecture”, "
)
_CITE += "Invest. Ophthalmol. Vis. Sci. 47 (2006) 5138"
_URL = "https://doi.org/10.1167/iovs.06-0849"

_SLOPE = Source(
    cite=f"{_CITE}, “The S2 Component of Recovery”",
    url=_URL,
    quote="The slope of the red lines is Ψ_S2 = 0.24 log₁₀ unit min⁻¹, and from analysis of these and other results, it "
    "appears that this value is a universal characteristic of dark adaptation recovery in normal (young adult) human "
    "eyes.",
)
_FLASH = Source(
    cite=f"{_CITE}, Figure 6",
    url=_URL,
    quote="Symbols, from bottom left to top right, correspond to exposures ranging from 4.7 to 7.6 log scotopic Td s, "
    "which were estimated to bleach: 0.5%; 2%; 4%; 8%; 22%; 39%; 63%; 86%; 98% of the rhodopsin.",
)
_LAW = Source(
    cite=f"{_CITE}, eq. (5)",
    url=_URL,
    quote="Ops(t) = K_m W{(B/K_m) exp(B/K_m) exp(−((1 + K_m)/K_m) ν t)}, where Ops(t) denotes the proportion of opsin "
    "remaining unregenerated at time t. The parameters in this equation are: B, the fractional bleach; ν, the initial "
    "rate of regeneration after a total bleach; and K_m, the semisaturation constant",
)
_RATE = Source(
    cite=f"{_CITE}, Figure 7",
    url=_URL,
    quote="Curve plots MLP rate-limited kinetics predicted by equation 5, with ν = 0.094 min⁻¹, K_m = 0.17, and B = 1 "
    "(i.e., for full bleaching).",
)
_TAKEOVER = Source(
    cite="M. Kalloniatis, C. Luu, “Light and Dark Adaptation”, Webvision, §Dark Adaptation",
    url="https://www.webvision.pitt.edu/book/part-viii-psychophysics-of-vision/light-and-dark-adaptation/",
    quote="After 5 to 8 minutes, a second mechanism of vision comes into play, where there is another rapid decrease in "
    "threshold, then an even slower decline.",
)
_WHOLE = Source(
    cite="Wikipedia, “Adaptation (eye)”",
    url="https://en.wikipedia.org/wiki/Adaptation_(eye)",
    quote="The eye takes approximately 20–30 minutes to fully adapt from bright sunlight to complete darkness and "
    "becomes 10,000 to 1,000,000 times more sensitive than at full daylight.",
)
_CURVES = Source(
    cite="R. Nave, HyperPhysics, “Luminous Efficacy Tables”, the row for 650 nm (after Williamson and Cummins, 1983)",
    url="https://hyperphysics.gsu.edu/hbase/vision/efficacy.html",
    quote="Photopic Conversion lm/W 73.081 … Scotopic Conversion lm/W 1.151",
)
_TROLAND = Source(
    cite="Wikipedia, “Troland”",
    url="https://en.wikipedia.org/wiki/Troland",
    quote="Multiplying by the pupil area: Trolands [cd/m²·mm²] = L·π·p²/4",
)

_DARK = engine.Night(lamp="none")
_TOTAL = engine.Night(bleached=1.0, lamp="none")
#: (0.8 + 0.17·ln 5)/(1.17·0.094): from a total bleach to a fifth of the opsin.
_FIFTH_MIN = (0.8 + 0.17 * math.log(5)) / (1.17 * 0.094)
#: 10^4.7 scotopic troland seconds in five seconds of white light through the page's pupil.
_FLASHED = engine.Night(lamp_cd_m2=round(10**4.7 / 5 / (1.41 * math.pi * 9 / 4), 1), lamp_s=5.0)
_RED = engine.Night(lamp="red")


def _setting(n: engine.Night, minute: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the night and the minute shown."""
    return {
        "bleached": n.bleached,
        "lamp": n.lamp,
        "lamp_cd_m2": n.lamp_cd_m2,
        "lamp_s": n.lamp_s,
        "lamp_min": n.lamp_min,
        "minute": minute,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="slope",
        unit="1/min",
        expected=lambda: 0.24,
        # From minute 14 to minute 20, where the page's curve is straightest.
        measured=lambda: (engine.moment(_DARK, 14).level - engine.moment(_DARK, 20).level) / 6,
        # The source gives two digits: half a unit of the last is 2 %.
        tolerance=0.02,
        sources=(_SLOPE,),
        setting=_setting(_DARK, 17.0),
    ),
    Case(
        key="takeover",
        unit="min",
        # The middle of the source's five to eight minutes.
        expected=lambda: 6.5,
        measured=lambda: engine.figures(_DARK).takeover_min,
        # The source's own span, 1.5 minutes either way.
        tolerance=1.5 / 6.5,
        sources=(_TAKEOVER,),
        setting=_setting(_DARK, 7.5),
    ),
    Case(
        key="all_six",
        unit="min",
        # The middle of the source's 20 to 30 minutes.
        expected=lambda: 25.0,
        measured=lambda: engine.figures(_DARK).cats_min[-1],
        # The source's own span, five minutes either way.
        tolerance=0.2,
        sources=(_WHOLE,),
        setting=_setting(_DARK, 24.0),
    ),
    Case(
        key="fifth",
        unit="",
        expected=lambda: 0.2,
        measured=lambda: engine.moment(_TOTAL, _FIFTH_MIN).rods,
        tolerance=1e-9,
        sources=(_LAW, _RATE),
        derived=True,
        setting=_setting(_TOTAL, round(_FIFTH_MIN, 2)),
    ),
    Case(
        key="flash",
        unit="",
        expected=lambda: 0.005,
        measured=lambda: engine.figures(_FLASHED).bleached_after,
        # In five seconds a few hundredths of it have come back already.
        tolerance=0.05,
        sources=(_FLASH,),
        setting=_setting(_FLASHED, 30.1),
    ),
    Case(
        key="red_lamp",
        unit="Td",
        # 100 cd/m² · π·(3 mm)²/4 · 1.151/73.081 = 11.13 scotopic trolands.
        expected=lambda: 100 * math.pi * 9 / 4 * 1.151 / 73.081,
        measured=lambda: engine.figures(_RED).rod_td,
        tolerance=1e-9,
        sources=(_CURVES, _TROLAND),
        derived=True,
        setting=_setting(_RED, 31.0),
    ),
)
