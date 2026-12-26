"""How a kidney cleans the blood, checked: the 180 litres a day, against OpenStax; the urea in a healthy person's blood, which the page
works out from two rows of a table of flows, against the reference range of Wikipedia's "Urea"; how far one dialysis lowers it, against
the formula and the sample of Wikipedia's "Urea reduction ratio" and "Kt/V"; and three derived ones: one kidney's level, the climb
without kidneys, and the highest level of a week with three dialyses, summed by hand.

Only the second asks nature, and its tolerance is half the reference range. The third is one model against another's fitted correction.

Of Lenihan and others' paper on kidney donors the abstract was read; the full text did not load from Europe PMC on 2026-12-26.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kidney_filter as engine

_FILTRATE = Source(
    cite="OpenStax, 'Anatomy and Physiology 2e', 25.5 Physiology of Urine Formation",
    url="https://openstax.org/books/anatomy-and-physiology-2e/pages/25-5-physiology-of-urine-formation",
    quote="On average, this liter results in the production of about 125 mL/min filtrate produced in males (range of 90 to 140 mL/min) "
    "and 105 mL/min filtrate produced in females (range of 80 to 125 mL/min). This amount equates to a volume of about 180 L/day in "
    "males and 150 L/day in females.",
)
_TABLE = Source(
    cite="OpenStax, 'Anatomy and Physiology 2e', 25.6 Tubular Reabsorption, Table 25.6 (filtered, reabsorbed, in urine)",
    url="https://openstax.org/books/anatomy-and-physiology-2e/pages/25-6-tubular-reabsorption",
    quote="Substances Filtered and Reabsorbed by the Kidney per 24 Hours … Water 180 L 179 L 1 L … Urea 53 28 25",
)
_RANGE = Source(
    cite="Wikipedia, 'Urea'",
    url="https://en.wikipedia.org/wiki/Urea",
    quote="Urea is then dissolved into the blood (in the reference range of 2.5 to 6.7 mmol/L)",
)
_DONORS = Source(
    cite="C. R. Lenihan and others, 'Longitudinal study of living kidney donor glomerular dynamics after nephrectomy', Journal of "
    "Clinical Investigation 125 (2015) 1311, abstract",
    url="https://doi.org/10.1172/JCI78885",
    quote="we calculated that the 40% elevation in the single-kidney GFR observed after donation could be attributed exclusively to an "
    "increase in the Kf.",
)
_SAMPLE = Source(
    cite="Wikipedia, 'Kt/V', sample calculation",
    url="https://en.wikipedia.org/wiki/Kt/V",
    quote="K = 215 mL/min t = 4.0 hours = 240 min V = 70 kg × 0.6 L of water/kg of body mass = 42 L = 42,000 mL Therefore: Kt/V = 1.23",
)
_CORRECTED = Source(
    cite="Wikipedia, 'Urea reduction ratio'",
    url="https://en.wikipedia.org/wiki/Urea_reduction_ratio",
    quote="K⋅t/V=−ln((1−URR)−0.008⋅t)+(4−3.5(1−URR))⋅0.55⋅UF/V The (0.008⋅t) term is a function of the dialysis session duration (t), "
    "and adjusts for the amount of urea generated during the dialysis session.",
)


def _setting(gfr: float, sessions: int, days: float) -> dict[str, float | str]:
    return {
        "gfr_ml_min": gfr,
        "sessions": sessions,
        "hours": 4.0,
        "made_g": 25.0,
        "water_l": 42.0,
        "days": days,
    }


def _figures(gfr: float = 125.0, sessions: int = 0) -> engine.Figures:
    setup = engine.Setup(gfr_ml_min=gfr, sessions=sessions)
    return engine.figures(setup, engine.course(setup))


def _week_by_hand() -> float:
    """The level before Monday's dialysis, mmol/L, with 44, 44 and 68 hours from the end of one to the beginning of the next."""
    kept = math.exp(-0.215 * 240 / 42)
    goal, an_hour = 25 / (0.215 * 1440), 25 / 42 / 24
    gram_l = goal + an_hour * (44 * kept**2 + 44 * kept + 68) / (1 - kept**3)
    return gram_l * 1000 / 60


CASES: tuple[Case, ...] = (
    Case(
        key="filtrate",
        unit="L",
        expected=lambda: 180.0,
        measured=lambda: _figures().filtered_l,
        tolerance=1e-9,
        sources=(_FILTRATE,),
        setting=_setting(125.0, 0, 1),
    ),
    Case(
        key="level",
        unit="mmol/L",
        # The middle of 2.5 to 6.7, and half the range allowed.
        expected=lambda: 4.6,
        measured=lambda: _figures().start_mmol_l,
        tolerance=2.1 / 4.6,
        sources=(_TABLE, _RANGE),
        setting=_setting(125.0, 0, 0),
    ),
    Case(
        key="one_kidney",
        unit="mmol/L",
        # 53 g in 180 L, and seven tenths of the filtering.
        expected=lambda: 53 / 180 * 1000 / 60 / 0.7,
        measured=lambda: _figures(gfr=87.5).high_mmol_l or 0.0,
        tolerance=1e-6,
        sources=(_DONORS, _TABLE),
        derived=True,
        setting=_setting(87.5, 0, 14),
    ),
    Case(
        key="session",
        unit="%",
        # Without water drawn off: 1 − URR = exp(−215·240/42000) + 0.008·4.
        expected=lambda: 100 * (1 - math.exp(-215 * 240 / 42_000) - 0.008 * 4),
        measured=lambda: 100 * (_figures(gfr=0.0, sessions=3).fallen or 0.0),
        # The 0.008 is a round number for many people; here the urea made is this page's 25 g.
        tolerance=0.015,
        sources=(_CORRECTED, _SAMPLE),
        setting=_setting(0.0, 3, 7.5),
    ),
    Case(
        key="climb",
        unit="mmol/L",
        # Three days of 25 g in 42 L on top of 53 g in 180 L.
        expected=lambda: (53 / 180 + 3 * 25 / 42) * 1000 / 60,
        measured=lambda: engine.course(engine.Setup(gfr_ml_min=0.0))[3 * engine.STEPS_A_DAY],
        tolerance=1e-6,
        sources=(_TABLE, _SAMPLE),
        derived=True,
        setting=_setting(0.0, 0, 3),
    ),
    Case(
        key="week",
        unit="mmol/L",
        expected=_week_by_hand,
        measured=lambda: _figures(gfr=0.0, sessions=3).high_mmol_l or 0.0,
        tolerance=1e-6,
        sources=(_SAMPLE, _TABLE),
        derived=True,
        setting=_setting(0.0, 3, 7 + 8 / 24),
    ),
)
