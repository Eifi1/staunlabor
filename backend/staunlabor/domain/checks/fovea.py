"""You see sharply only a thumb's width, checked: how fast the lowest readable letter grows with the
angle, as Anstis put it; the acuity left at 30°; how far out a letter of 3 mm can be read (derived);
how far out letters 20 mm apart leave one another be, by Bouma's rule; the thumb's two degrees on a page;
and the model against a table measured in 2026, which took no part in it.

Read on 2026-12-24: Anstis 1974 whole, at the author's laboratory page (scanned; the quotes read off the
page's image); Strasburger, Rentschler & Jüttner 2011, chapter 5.3, and Yu et al. 2026, methods and Table 1, at PubMed
Central; O'Shea 1991, the abstract alone; English Wikipedia's "Peripheral vision", "Visual acuity" and
"Visual angle". What is measured is what the page shows through its port (``simulate/fovea.ts``).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import peripheral_vision as engine

_ANSTIS = Source(
    cite="S. M. Anstis, “A chart demonstrating variations in acuity with retinal position”, Vision Research 14 (1974) "
    "589–592, p. 589",
    url="https://doi.org/10.1016/0042-6989(74)90049-2",
    quote="Thus for every degree of retinal eccentricity the minimum discriminable size increased by about 2.5 min.",
)
_DECLINE = Source(
    cite="Wikipedia, “Peripheral vision”",
    url="https://en.wikipedia.org/wiki/Peripheral_vision",
    quote="Visual acuity declines systematically up to 30° eccentricity: At 2°, acuity is half the foveal value, at 4° "
    "one-third, at 6° one-fourth etc. At 30°, it is one-sixteenth the foveal value.",
)
_NORMAL = Source(
    cite="Wikipedia, “Visual acuity”",
    url="https://en.wikipedia.org/wiki/Visual_acuity",
    quote="For 6/6 = 1.0 acuity, the size of a letter on the Snellen chart or Landolt C chart is a visual angle of 5 arc "
    "minutes (1 arc min = 1/60 of a degree)",
)
_BOUMA = Source(
    cite="H. Strasburger, I. Rentschler, M. Jüttner, “Peripheral vision and pattern recognition: A review”, Journal of "
    "Vision 11(5):13 (2011), chapter 5.3, eq. 19",
    url="https://doi.org/10.1167/11.5.13",
    quote="Bouma formulated a rule of thumb stating that the critical flanker distance d, below which crowding sets in, "
    "when expressed as free space between the letters, is about 50% of the target's eccentricity.",
)
_THUMB = Source(
    cite="R. P. O'Shea, “Thumb's rule tested: Visual angle of thumb's width is about 2 deg”, Perception 20 (1991) "
    "415–418, abstract",
    url="https://doi.org/10.1068/p200415",
    quote="Visual angle of the width of the thumb held at arm's length is about 2 deg.",
)
_YU = Source(
    cite="B. Yu, L. Liu, N. Yang, L. Xu, H. Wu, “Visual acuity and stereopsis across the parafoveal and perifoveal "
    "retina in young adults: an eccentricity and meridian analysis”, PeerJ (2026), Table 1, meridian 0°",
    url="https://doi.org/10.7717/peerj.21251",
    quote="Median (IQR) of VA (logMAR) across eccentricities and meridians. … 0° 0.4 (0.2) 0.5 (0.1) 0.7 (0.1) 0.8 (0.1) "
    "1.0 (0.1) 1.1 (0.1)",
)

_START = engine.Setup()
_CLOSE = engine.Setup(limit="both")


def _setting(s: engine.Setup, angle: float | None = None) -> dict[str, float | str]:
    setting: dict[str, float | str] = {
        "page": s.page,
        "limit": s.limit,
        "distance_cm": s.distance_cm,
        "letter_mm": s.letter_mm,
        "spacing_mm": s.spacing_mm,
        "gaze_x_mm": s.gaze_x_mm,
        "gaze_y_mm": s.gaze_y_mm,
    }
    if angle is not None:
        setting["angle_deg"] = angle
    return setting


def _reach() -> float:
    """3 mm at 400 mm in arc minutes; what it has above 5′, at 2.5′ a degree."""
    height = 60 * 180 / math.pi * math.atan(3 / 400)
    return (height - 5) / 2.5


CASES: tuple[Case, ...] = (
    Case(
        key="slope",
        unit="′/°",
        expected=lambda: 2.5,
        # From 10° to 20° the page's lowest letter goes from 30′ to 55′.
        measured=lambda: (engine.threshold_arcmin(20) - engine.threshold_arcmin(10)) / 10,
        tolerance=1e-12,
        sources=(_ANSTIS,),
        setting=_setting(_START, 10.0),
    ),
    Case(
        key="far",
        unit="",
        expected=lambda: 1 / 16,
        measured=lambda: engine.acuity(30),
        tolerance=1e-12,
        sources=(_DECLINE,),
        setting=_setting(_START, 30.0),
    ),
    Case(
        key="reach",
        unit="°",
        # (25.78′ − 5′)/2.5′ = 8.31°.
        expected=_reach,
        measured=lambda: engine.figures(_START).size_deg or 0.0,
        tolerance=1e-12,
        sources=(_NORMAL, _ANSTIS),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="crowd",
        unit="°",
        # 17 mm free at 400 mm are 2.43°; half the angle to the gaze, so 4.87°.
        expected=lambda: math.atan(17 / 400) * 180 / math.pi / 0.5,
        measured=lambda: engine.figures(_CLOSE).crowd_deg or 0.0,
        tolerance=1e-12,
        sources=(_BOUMA,),
        setting=_setting(_CLOSE),
    ),
    Case(
        key="thumb",
        unit="mm",
        # Twice 400 mm times the tangent of 1°, sine over cosine.
        expected=lambda: 2 * 400 * math.sin(math.pi / 180) / math.cos(math.pi / 180),
        measured=lambda: engine.figures(_START).thumb_mm,
        tolerance=1e-12,
        sources=(_THUMB,),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="measured",
        unit="′",
        # 5′ · 10^0.8 = 31.5′; the model has 30′.
        expected=lambda: 5 * 10**0.8,
        measured=lambda: engine.threshold_arcmin(10),
        # Another laboratory, letters and people: 4.9 % apart at 10°, 38 to 48 % from 12.5° on, which the page says.
        tolerance=0.06,
        sources=(_YU, _NORMAL),
        setting=_setting(_START, 10.0),
    ),
)
