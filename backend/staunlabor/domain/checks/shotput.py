"""The shot put, checked: three men's best angles and the first one's best with the speed held against the calculation this page repeats;
his speed at his own angle against the one filmed; and the farthest put with the speed held against a formula that knows no angle.

The distances are **not** a case: the model's flights at the men's own angles lie up to 1.4 m beside their measured throws (the fourth man;
the fits run through all fifty throws, not through these ten). The page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import shot_put_angle as engine

_CITE = "N. P. Linthorne, “Optimum release angle in the shot put”, J. Sports Sci. 19, 359–372 (2001), doi:10.1080/02640410152006135"
_URL = "https://lru.praxis.dk/Lru/microsites/hvadermatematik/hem2download/kap2_Projekt_2_8_ekstra_optimal_release_angle.pdf"


def _table_four(quote: str) -> Source:
    return Source(
        cite=f"{_CITE}, table 4 (athlete, preferred angle, optimum by Red and Zogaib, optimum by Lichtenberg and Wills)",
        url=_URL,
        quote=quote,
    )


_FILMED = Source(
    cite=f"{_CITE}, table 1 (athlete, official distance, release speed, angle, height)",
    url=_URL,
    quote="1 15.9 ± 0.8 11.9 ± 0.3 34.1 ± 1.5 2.11 ± 0.05",
)
_FARTHEST = Source(
    cite="A. Lenz, F. Rappl, “The optimal angle of Release in Shot Put”, arXiv:1007.3689 (2010), equation 10",
    url="https://arxiv.org/abs/1007.3689",
    quote="By eliminating different variables from the problem, Lichtenberg and Wills (1976) derived several expressions for the "
    "maximum range at shot put",
)


def _setting(athlete: str, counts: str, angle: float) -> dict[str, float | str]:
    return {"athlete": athlete, "counts": counts, "angle_deg": angle, "force_pct": 100.0}


def _farthest_m() -> float:
    """``v²/g · √(1 + 2gh/v²)`` for the first man, every number put in by hand from the paper's tables."""
    angle, weight = math.radians(34.1), 7.26 * 9.81
    net = math.sqrt((462 - 3.2 * 34.1) ** 2 - (weight * math.cos(angle)) ** 2) - weight * math.sin(angle)
    v2 = 2.5**2 + 2 * net * 1.65 / 7.26
    h = 1.68 + 0.87 * math.sin(angle) - 0.06
    return v2 / 9.81 * math.sqrt(1 + 2 * 9.81 * h / v2)


CASES: tuple[Case, ...] = (
    Case(
        key="best1",
        unit="°",
        expected=lambda: 31.3,
        measured=lambda: engine.best_angle("first", "body", 100.0).angle_deg,
        # Tenths of a degree here, and fits printed to two or three figures there; their own error is 1.2°.
        tolerance=0.01,
        sources=(_table_four("1 34.1 ± 1.5 31.3 ± 1.2 41.3 ± 1.1"),),
        setting=_setting("first", "body", 31.2),
    ),
    Case(
        key="best2",
        unit="°",
        expected=lambda: 33.8,
        measured=lambda: engine.best_angle("second", "body", 100.0).angle_deg,
        # As the first; their own error is 2.0°.
        tolerance=0.01,
        sources=(_table_four("2 31.0 ± 1.9 33.8 ± 2.0 41.4 ± 1.1"),),
        setting=_setting("second", "body", 33.8),
    ),
    Case(
        key="best5",
        unit="°",
        expected=lambda: 27.6,
        measured=lambda: engine.best_angle("fifth", "body", 100.0).angle_deg,
        # As the first; their own error is 1.8°.
        tolerance=0.01,
        sources=(_table_four("5 31.6 ± 1.7 27.6 ± 1.8 40.9 ± 1.5"),),
        setting=_setting("fifth", "body", 27.5),
    ),
    Case(
        key="held",
        unit="°",
        expected=lambda: 41.3,
        measured=lambda: engine.best_angle("first", "shoulder", 100.0).angle_deg,
        # They put in the filmed speed and height, this page the model's; their own error is 1.1°.
        tolerance=0.01,
        sources=(_table_four("1 34.1 ± 1.5 31.3 ± 1.2 41.3 ± 1.1"),),
        setting=_setting("first", "shoulder", 41.4),
    ),
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 11.9,
        measured=lambda: engine.figures(engine.Put("first", "body", 34.1)).speed_m_s,
        # The mean of ten throws that scatter by 0.3 m/s.
        tolerance=0.026,
        sources=(_FILMED,),
        setting=_setting("first", "body", 34.1),
    ),
    Case(
        key="farthest",
        unit="m",
        # 12.09 m/s from 2.11 m above the landing: 16.88 m.
        expected=_farthest_m,
        measured=lambda: engine.best_angle("first", "shoulder", 100.0).range_m,
        # The search stops at a tenth of a degree, and so just short of the farthest.
        tolerance=2e-6,
        sources=(_FARTHEST,),
        derived=True,
        setting=_setting("first", "shoulder", 41.4),
    ),
)
