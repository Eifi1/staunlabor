"""The long jump, checked: each of the three men's best angle and the first one's best with the speed held against the calculation
this page repeats; his distance at his competition angle against the one measured; the flight worked out again from the paper's own
formula.

The second man's distance is **not** a case: at his competition angle the model gives 8.60 m, his measured jumps 7.80 m. His was the
coarsest film and the least certain fit; the page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import long_jump_angle as engine

_CITE = "N. P. Linthorne, M. S. Guzman, L. A. Bridgett, “Optimum take-off angle in the long jump”, J. Sports Sci. 23, 703–712 (2005)"
_URL = "https://bura.brunel.ac.uk/handle/2438/544"
_EARLIER = "N. P. Linthorne, M. S. Guzman, L. A. Bridgett, “The optimum takeoff angle in the long jump”, ISBS Symposium (2002), results"
_EARLIER_URL = "https://ojs.ub.uni-konstanz.de/cpa/article/view/653/578"


def _table_six(quote: str) -> Source:
    return Source(
        cite=f"{_CITE}, table VI (athlete, competition and calculated optimum take-off angle)", url=_URL, quote=quote
    )


_HELD = Source(
    cite=_EARLIER,
    url=_EARLIER_URL,
    quote="The optimum takeoff angle was not 42°, as would be expected if the takeoff speed were constant for all takeoff angles",
)
_USUAL = Source(
    cite=f"{_CITE}, table II (athlete, jumps, official distance, take-off speed, angle, height, distance)",
    url=_URL,
    quote="1 23 7.89 ± 0.16 9.56 ± 0.43 21.4 ± 1.6 1.20 ± 0.04 0.44 ± 0.06",
)
_FLIGHT = Source(
    cite=f"{_CITE}, equation 2",
    url=_URL,
    quote="where v is the take-off speed, θ is the take-off angle and g is the acceleration due to gravity.",
)


def _setting(athlete: str, angle: float) -> dict[str, float | str]:
    return {"athlete": athlete, "angle_deg": angle, "pace": 100.0}


def _flight_m() -> float:
    """The first man at 45 degrees by the paper's equation 2, every number put in by hand from its tables."""
    angle = math.radians(45)
    v = 3.9 + (9.9 - 3.9) / (1 + (45 / 30.2) ** 6.8)
    h = 1.34 * math.exp(-0.37 * math.exp(-0.058 * 45)) - 1.88 * (0.27 + 0.0038 * 45)
    return v**2 * math.sin(2 * angle) / (2 * 9.81) * (1 + math.sqrt(1 + 2 * 9.81 * h / (v**2 * math.sin(angle) ** 2)))


CASES: tuple[Case, ...] = (
    Case(
        key="best1",
        unit="°",
        expected=lambda: 20.9,
        measured=lambda: engine.best_angle("first", 100.0).angle_deg,
        # Tenths of a degree here, and fits printed to two figures there; their own error is 0.7°.
        tolerance=0.01,
        sources=(_table_six("1 21.4 ± 0.3 20.9 ± 0.7"),),
        setting=_setting("first", 20.8),
    ),
    Case(
        key="best2",
        unit="°",
        expected=lambda: 21.6,
        measured=lambda: engine.best_angle("second", 100.0).angle_deg,
        # As the first; their own error is 2.1°.
        tolerance=0.01,
        sources=(_table_six("2 23.5 ± 0.5 21.6 ± 2.1"),),
        setting=_setting("second", 21.5),
    ),
    Case(
        key="best3",
        unit="°",
        expected=lambda: 25.4,
        measured=lambda: engine.best_angle("third", 100.0).angle_deg,
        # As the first; their own error is 1.6°.
        tolerance=0.01,
        sources=(_table_six("3 22.7 ± 0.1 25.4 ± 1.6"),),
        setting=_setting("third", 25.4),
    ),
    Case(
        key="held",
        unit="°",
        expected=lambda: 42.0,
        measured=lambda: engine.best_angle("first", 100.0, held=True).angle_deg,
        # The source prints whole degrees.
        tolerance=0.012,
        sources=(_HELD,),
        setting=_setting("first", 41.9),
    ),
    Case(
        key="usual",
        unit="m",
        expected=lambda: 7.89,
        measured=lambda: engine.figures(engine.Jump("first", 21.4)).reach_m,
        # The mean of 23 jumps that scatter by 0.16 m.
        tolerance=0.02,
        sources=(_USUAL,),
        setting=_setting("first", 21.4),
    ),
    Case(
        key="flight",
        unit="m",
        # 4.27 m/s at 45°, landing 0.47 m lower: 2.25 m.
        expected=_flight_m,
        measured=lambda: engine.figures(engine.Jump()).flight_m,
        # The same flight by another formula.
        tolerance=1e-9,
        sources=(_FLIGHT,),
        derived=True,
        setting=_setting("first", 45),
    ),
)
