"""Why one strikes and does not press, checked: the wood's resistance half way against the measured curve, a textbook's hammer, the
number of blows, the weight of a whole person, a light hammer's loss, and the time of a blow by small steps.

A demonstration at Santa Barbara (a 25 kg weight, a nail 36 mm deep, 2000 N on average) is **not** a case: its nail and its wood are
not given, and this page's nail needs about half as much. The page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hammer_nail as engine

_ARIMA = Source(
    cite="T. Arima, S. Hayamura, N. Maruyama, “Nail Driving Force and Withdrawal Resistance of Wood”, J. Soc. Mater. Sci. Japan 38, "
    "747 (1989), Fig. 1 (CN 65, S.G. = 0.45)",
    url="https://www.jstage.jst.go.jp/article/jsms1963/38/430/38_430_747/_article/-char/en",
    quote="A curve for driving force and moving distance of a nail could be separated into two regions: the I-region as affected by "
    "the nail point inserted into wood and separating fibers and the II-region as affected by the friction between shank and fibers.",
)
_TEXTBOOK = Source(
    cite="P. P. Urone, R. Hinrichs, College Physics 2e (OpenStax, 2022), ch. 8, Problems & Exercises, 18",
    url="https://openstax.org/books/college-physics-2e/pages/8-problems-exercises",
    quote="A 0.450-kg hammer is moving horizontally at 7.00 m/s when it strikes a nail and comes to rest after driving the nail "
    "1.00 cm into a board.",
)
_DRIVER = Source(
    cite="UC Santa Barbara, Physics Lecture Demonstrations, 20.12 “Pile Driver”",
    url="https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/20.12.html",
    quote="The principle behind the pile driver, or any kind of hammer, is that a relatively small force does positive work over a "
    "relatively large distance, to counter a much larger force that does negative work over a much smaller distance.",
)
_COLLISION = Source(
    cite="Wikipedia, “Inelastic collision”, §Perfectly inelastic collision",
    url="https://en.wikipedia.org/wiki/Inelastic_collision",
    quote="In a perfectly inelastic collision, i.e., a zero coefficient of restitution, the colliding particles stick together.",
)

#: The curve half way: read off the figure at 25.5 mm, kgf.
_READ_MM = 25.5
_READ_KGF = 138.0


def _setting(push: float, path: float, hammer: float, after: int) -> dict[str, float | str]:
    return {"push_n": push, "path_m": path, "hammer_kg": hammer, "after": after}


def _blows() -> int:
    """12.5 J a swing, less what the nail's own mass costs, against the triangle, the rectangle and the triangle of the wood."""
    wood = 0.590 * 10 / 2 + 0.590 * 40 + 0.043 * 40**2 / 2
    return math.ceil(wood / (25 * 0.5 * 0.5 / 0.5044))


def _seconds_by_steps() -> float:
    """The second blow in steps of a ten-thousandth of a millisecond: the depth, then the speed, each from the other."""
    each = 25 * 0.5 * 0.5 / 0.5044
    depth = 0.01 + 2 * (each - 2.95) / (590 + math.sqrt(590**2 + 2 * 43_000 * (each - 2.95)))
    speed, clock, dt = math.sqrt(2 * each / 0.5044), 0.0, 1e-7
    while speed > 0:
        speed -= (590 + 43_000 * (depth + speed * dt / 2 - 0.01)) / 0.5044 * dt
        depth += speed * dt
        clock += dt
    return clock


CASES: tuple[Case, ...] = (
    Case(
        key="curve",
        unit="N",
        expected=lambda: _READ_KGF * 9.80665,
        measured=lambda: engine.resistance(_READ_MM),
        # The two straight lines run through the curve's bend and its end; between them the drawn curve lies up to a tenth higher.
        tolerance=0.1,
        sources=(_ARIMA,),
        setting=_setting(25, 0.5, 0.5, 2),
    ),
    Case(
        key="textbook",
        unit="mm",
        expected=lambda: 10.0,
        measured=lambda: (lambda b: b.to_mm - b.from_mm)(engine.strike(engine.Swing(22.5, 0.49, 0.45), 2)),
        # The exercise names neither nail nor wood nor how deep the nail stood before: its centimetre is a round number.
        tolerance=0.12,
        sources=(_TEXTBOOK,),
        setting=_setting(22.5, 0.49, 0.45, 2),
    ),
    Case(
        key="blows",
        unit="",
        expected=lambda: float(_blows()),
        measured=lambda: float(engine.figures(engine.Swing()).blows),
        tolerance=1e-9,
        sources=(_DRIVER, _ARIMA),
        derived=True,
        setting=_setting(25, 0.5, 0.5, 5),
    ),
    Case(
        key="leaned",
        unit="mm",
        # 735.5 N, of which 590 N are met after the first centimetre.
        expected=lambda: 10 + (75 * 9.80665 - 590) / 43,
        measured=lambda: engine.figures(engine.Swing()).leaned_mm,
        tolerance=1e-9,
        sources=(_ARIMA,),
        derived=True,
        setting=_setting(25, 0.5, 0.5, 0),
    ),
    Case(
        key="share",
        unit="%",
        expected=lambda: 100 * 0.1 / 0.1044,
        measured=lambda: 100 * engine.figures(engine.Swing(25.0, 0.5, 0.1)).share,
        tolerance=1e-9,
        sources=(_COLLISION,),
        derived=True,
        setting=_setting(25, 0.5, 0.1, 1),
    ),
    Case(
        key="time",
        unit="ms",
        expected=lambda: 1000 * _seconds_by_steps(),
        measured=lambda: engine.strike(engine.Swing(), 2).lasts_ms,
        # The steps' own error: the last one overshoots by up to 1e-4 ms.
        tolerance=1e-4,
        sources=(_ARIMA, _COLLISION),
        derived=True,
        setting=_setting(25, 0.5, 0.5, 2),
    ),
)
