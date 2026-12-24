"""Heavy goes slowly, checked: the best pull of Hill's usual muscle and of the least
curved one in his table, the speed his printed equation gives for 40 g, one circle of
his figure 12, the "about 0.3" of a review of 2013, and a weight too heavy for the
muscle, lifted with its full power through a gear (derived).

Read: A. V. Hill, "The heat of shortening and the dynamic constants of muscle" (1938),
from a scan, above all pp. 161, 173-178 and 189-190; C. Y. Seow, "Hill's equation of
muscle performance and its hidden insight on molecular mechanisms" (2013). Not read:
Wilkie's measurements on the human arm (1949), behind a browser check.

The expected values are the sources' numbers or their formulas worked by hand, never the
engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import muscle_force as engine

_CITE_HILL = (
    "A. V. Hill, “The heat of shortening and the dynamic constants of muscle”, "
    "Proceedings of the Royal Society of London B 126, 136–195 (1938)"
)
_URL_HILL = "https://doi.org/10.1098/rspb.1938.0050"

_BEST = Source(
    cite=f"{_CITE_HILL}, p. 189",
    url=_URL_HILL,
    quote="The rate of doing work is Pv, which from the characteristic equation becomes bP[(P0 + a)/(P + a) − 1]. "
    "This can be shown to be a maximum when P/a = √(1 + P0/a) − 1. The usual value of a/P0 in the frog's sartorius is "
    "about 0·25: inserting this, P/a = √5 − 1 = 1·24, or since P0/a = 4, P/P0 = 0·31: thus the greatest rate of doing "
    "work should occur with a load equal to about 0·3 of the full isometric tension.",
)
_TABLE = Source(
    cite=f"{_CITE_HILL}, p. 189",
    url=_URL_HILL,
    quote="For different values of a/P0 in the neighbourhood of the mean, the value of P/P0 giving the greatest work "
    "rate varies only slightly: a/P0 0·15 0·20 0·25 0·30 0·35 Optimum P/P0 0·27 0·29 0·31 0·32 0·34",
)
_FIGURE = Source(
    cite=f"{_CITE_HILL}, legend of fig. 12, p. 177",
    url=_URL_HILL,
    quote="Relation between load (g. wt.) and speed of shortening (cm./sec.) in isotonic contraction. Each circle is "
    "the mean of two observations in a series and reverse. Muscle, 165 mg., 38 mm., in Ringer's solution at 0° C. … "
    "5·6 mm. shortening. The curve is calculated from the equation (P + 14·35) (v + 1·03) = 87·6.",
)
_SEOW = Source(
    cite="C. Y. Seow, “Hill's equation of muscle performance and its hidden insight on molecular mechanisms”, "
    "Journal of General Physiology 142, 561–573 (2013), §Practical applications of the Hill equation",
    url="https://doi.org/10.1085/jgp.201311107",
    quote="Because the maximum power output of a muscle occurs at ∼0.3 Fmax, Hill's equation is often used in data "
    "interpolation to obtain the value of maximum power",
)

#: The printed equation's three numbers, written out again; the pull it holds: 87.6/1.03 − 14.35 = 70.70 g.
_A, _B, _PRODUCT = 14.35, 1.03, 87.6
_HOLD = _PRODUCT / _B - _A
_OWN = _A / _HOLD


def _optimum(ratio: float) -> float:
    """Hill's ``P/P0 = (a/P0)·(√(1 + P0/a) − 1)``."""
    return ratio * (math.sqrt(1 + 1 / ratio) - 1)


def _setting(weight_g: float, gear: float = 1.0, ratio: float = _OWN) -> dict[str, float | str]:
    return {"weight_g": weight_g, "gear": gear, "ratio": ratio}


def _shown(setting: dict[str, float | str]) -> engine.MuscleFigures:
    return engine.figures(
        engine.Setup(float(setting["weight_g"]), float(setting["gear"]), float(setting["ratio"])),
    )


_USUAL = _setting(_HOLD * _optimum(0.25), ratio=0.25)
_FLAT = _setting(_HOLD * _optimum(0.35), ratio=0.35)
_FORTY = _setting(40.0)
_CIRCLE = _setting(16.1)
_OWN_BEST = _setting(_HOLD * _optimum(_OWN))
_HEAVY = _setting(150.0, gear=_HOLD * _optimum(_OWN) / 150)

CASES: tuple[Case, ...] = (
    Case(
        key="usual",
        unit="",
        expected=lambda: 0.31,
        measured=lambda: _shown(_USUAL).best_pull_g / engine.HOLD_G,
        # Hill prints two digits: 0.309 rounds to 0.31.
        tolerance=0.02,
        sources=(_BEST,),
        setting=_USUAL,
    ),
    Case(
        key="table",
        unit="",
        expected=lambda: 0.34,
        measured=lambda: _shown(_FLAT).best_pull_g / engine.HOLD_G,
        # Two digits again: 0.3374 rounds to 0.34.
        tolerance=0.02,
        sources=(_TABLE,),
        setting=_FLAT,
    ),
    Case(
        key="forty",
        unit="cm/s",
        # 87.6/(40 + 14.35) − 1.03 = 0.5818 cm/s.
        expected=lambda: _PRODUCT / (40 + _A) - _B,
        measured=lambda: _shown(_FORTY).speed_cm_s,
        # The same equation solved another way.
        tolerance=1e-9,
        sources=(_FIGURE,),
        setting=_FORTY,
    ),
    Case(
        key="circle",
        unit="cm/s",
        # The third circle of figure 12, read off the scan at 16.1 g.
        expected=lambda: 1.82,
        measured=lambda: _shown(_CIRCLE).speed_cm_s,
        # A circle is as wide as 0.1 cm/s in the printed figure.
        tolerance=0.05,
        sources=(_FIGURE,),
        setting=_CIRCLE,
    ),
    Case(
        key="review",
        unit="",
        expected=lambda: 0.3,
        measured=lambda: _shown(_OWN_BEST).best_pull_g / engine.HOLD_G,
        # "∼0.3": one digit.
        tolerance=0.05,
        sources=(_SEOW,),
        setting=_OWN_BEST,
    ),
    Case(
        key="gear",
        unit="mW",
        # b·(√(P0 + a) − √a)² = 30.41 g·cm/s, times 0.0980665 mW: the greatest power, though 150 g is twice what
        # the muscle holds.
        expected=lambda: _B * (math.sqrt(_HOLD + _A) - math.sqrt(_A)) ** 2 * 0.0980665,
        measured=lambda: _shown(_HEAVY).power_mw,
        # The same top by another formula.
        tolerance=1e-9,
        sources=(_BEST, _FIGURE),
        derived=True,
        setting=_HEAVY,
    ),
)
