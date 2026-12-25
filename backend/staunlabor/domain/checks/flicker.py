"""When a light holds still, checked: the model's rise of the limit with the light and the light on the retina, by the
papers' own figures; the limit of ten people before a projector's even light; and three sums by hand: the hard swing against the
soft one, a lamp's ripple at 100 Hz, and the images a jumping gaze lays side by side.

Read on 2026-12-25: the three papers from Europe PMC's full texts, the square wave from Wikipedia's wikitext.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flicker_fusion as engine

_MODEL = "https://doi.org/10.1371/journal.pone.0220358"
_CITE = (
    "A. T. Rider, G. B. Henning, A. Stockman, “Light adaptation controls visual sensitivity by adjusting the speed and "
)
_RIDER = f"{_CITE}gain of the response to light”, PLOS ONE 14 (2019) e0220358"

_SLOPE = Source(
    cite=f"{_RIDER}, Discussion, on Fig. 11B",
    url=_MODEL,
    quote="The dashed white line in Panel [B] shows the straight line that best fits the standard observer between 1 and "
    "3 log10 trolands. It has a slope of 15 Hz per decade.",
)
_CORNER = Source(
    cite=f"{_RIDER}, eq. (3)",
    url=_MODEL,
    quote="fc=min(aIb,d) … The best-fitting values for the function fitted to the fc parameters for all observers … are "
    "a = 4.48±0.35, b = 0.181±0.01 and d = 18.49±0.42.",
)
_GAIN = Source(
    cite=f"{_RIDER}, eq. (4) and below",
    url=_MODEL,
    quote="Eqs (3) and (4), with fcL = 30.9 and k = 0.80, can be used with Eq (2) to calculate the expected amplitude "
    "sensitivity as a function of frequency for any mean retinal illuminance between 0.4 and 5.7 log10.",
)
_SCREENS = Source(
    cite="M. Fernandez-Alonso, W. Innes, J. C. A. Read, “Peripheral Flicker Fusion at High Luminance: Beyond the "
    "Ferry–Porter Law”, Vision 7 (2023) 26, §1",
    url="https://doi.org/10.3390/vision7010026",
    quote="peak luminance values between 2000 and 5000 cd/m2 [9]. This would correspond with retinal illuminance values "
    "between log10 4.1 and log10 4.5 Trolands—assuming a pupil diameter of 3 mm and after correcting for the "
    "Stiles–Crawford effect",
)
_DAVIS = Source(
    cite="J. Davis, Y.-H. Hsieh, H.-C. Lee, “Humans perceive flicker artifacts at 500 Hz”, Scientific Reports 5 (2015) "
    "7861, Results and Methods",
    url="https://doi.org/10.1038/srep07861",
    quote="When the modulated light source is spatially uniform, we obtain a contrast sensitivity curve that matches that "
    "reported in most textbooks and articles. Sensitivity drops to zero near 65 Hz. However, when the modulated "
    "light source contains a spatial high frequency edge, all viewers saw flicker artifacts over 200 Hz … For the median "
    "viewer, flicker artifacts disappear only over 500 Hz … The modulated light has a "
    "measured luminance of 2 cd/m2 in the “black” state and 470 cd/m2 in the “bright” state. The average luminance is "
    "thus 236 cd/m2, similar to many commercial displays.",
)
_SQUARE = Source(
    cite="Wikipedia, “Square wave (waveform)”, § Fourier analysis",
    url="https://en.wikipedia.org/wiki/Square_wave_(waveform)",
    quote="an ideal square wave with an amplitude of 1 can be represented as an infinite sum of sinusoidal waves: "
    "x(t) = 4/π (sin(ωt) + 1/3 sin(3ωt) + 1/5 sin(5ωt) + …), where ω = 2πf.",
)
_JUMP = Source(
    cite="H. Kang, C.-S. Lee, J.-G. Kim, H. Pak, “Saccadic eye movement speed is related to variations in phantom array "
    "effect visibility”, Scientific Reports 13 (2023) 11576, Results",
    url="https://doi.org/10.1038/s41598-023-38477-z",
    quote="The average speeds of saccadic eye movement for the narrow and wide viewing angles are as follows: "
    "349.31 ± 97.90°/s and 448.95 ± 143.94°/s, respectively.",
)

_SOFT = engine.Lamp(rate_hz=40.0, luminance=20.0, hard=False)
_PROJECTOR = engine.Lamp(rate_hz=65.0, luminance=236.0, swing=(470 - 2) / (470 + 2))
_MAINS = engine.Lamp(rate_hz=100.0)
_JUMP_DEG_S = 448.95


def _setting(lamp: engine.Lamp, gaze_deg_s: float = 450.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the lamp, and how fast the gaze jumps."""
    return {
        "rate_hz": lamp.rate_hz,
        "luminance": lamp.luminance,
        "swing": lamp.swing,
        "shape": "hard" if lamp.hard else "soft",
        "gaze_deg_s": gaze_deg_s,
    }


def _slope() -> float:
    """The best straight line through the soft lamp's limits from 10 to 1000 trolands, Hz for ten times the light."""
    decades = [1 + k / 20 for k in range(41)]
    limits = [engine.limit_hz(10**x / engine.trolands(1.0), 1.0) or 0.0 for x in decades]
    middle, mean = sum(decades) / len(decades), sum(limits) / len(limits)
    rise = sum((x - middle) * (y - mean) for x, y in zip(decades, limits, strict=True))
    return rise / sum((x - middle) ** 2 for x in decades)


def _mains_by_hand() -> float:
    """200 cd/m² at 100 Hz, stage by stage, as the paper's equations read."""
    retina = math.pi * 9 / 4 * 200 * (1 - (3 / 9.7) ** 2 + (3 / 12.4) ** 4)
    corner = 4.48 * retina**0.181
    moving = (1 / math.sqrt(100**2 + corner**2)) ** 4
    fixed = (1 / math.sqrt(100**2 + 30.9**2)) ** 2
    braking = (math.sqrt(100**2 + (0.2 * corner) ** 2) / math.sqrt(100**2 + corner**2)) ** 2
    gain = 10 ** (11.03 - math.log10(retina + 10**3.13))
    return 4 / math.pi * retina * gain * moving * fixed * braking


CASES: tuple[Case, ...] = (
    Case(
        key="slope",
        unit="Hz",
        expected=lambda: 15.0,
        measured=_slope,
        # The paper rounds to whole hertz: half a hertz in 15.
        tolerance=0.5 / 15,
        sources=(_SLOPE,),
        setting=_setting(_SOFT),
    ),
    Case(
        key="retina",
        unit="",
        # log₁₀ of the trolands of a screen of 5000 cd/m².
        expected=lambda: 4.5,
        measured=lambda: math.log10(engine.trolands(5000.0)),
        # The paper gives one decimal: 0.05 in 4.5.
        tolerance=0.05 / 4.5,
        sources=(_SCREENS,),
        setting=_setting(engine.Lamp(rate_hz=60.0, luminance=5000.0)),
    ),
    Case(
        key="projector",
        unit="Hz",
        expected=lambda: 65.0,
        measured=lambda: engine.figures(_PROJECTOR).limit_hz or 0.0,
        # Ten people's median, read off a curve ("near 65 Hz"), against the mean of other people: 8 % apart.
        tolerance=0.12,
        sources=(_DAVIS,),
        setting=_setting(_PROJECTOR),
    ),
    Case(
        key="hard",
        unit="",
        expected=lambda: 4 / math.pi,
        measured=lambda: (
            engine.figures(engine.Lamp()).ripple / engine.figures(replace(engine.Lamp(), hard=False)).ripple
        ),
        tolerance=1e-12,
        sources=(_SQUARE,),
        derived=True,
        setting=_setting(engine.Lamp()),
    ),
    Case(
        key="mains",
        unit="",
        expected=_mains_by_hand,
        measured=lambda: engine.figures(_MAINS).ripple,
        tolerance=1e-9,
        sources=(_CORNER, _GAIN),
        derived=True,
        setting=_setting(_MAINS),
    ),
    Case(
        key="jump",
        unit="°",
        # 448.95 °/s over 1000 flashes a second.
        expected=lambda: 0.44895,
        measured=lambda: engine.spacing_deg(_JUMP_DEG_S, 1000.0),
        tolerance=1e-12,
        sources=(_JUMP,),
        derived=True,
        setting=_setting(engine.Lamp(rate_hz=1000.0), _JUMP_DEG_S),
    ),
)
