"""The high throw into the basket, checked: the flattest throw that scores and the room for error at 7.59 m/s as Barzykina's paper has them, the
slowest throw halfway between the target and the zenith, the limit of a hand that errs in its angle alone, and, derived, how high the ring
looks to the ball and the share of a shaky hand's throws that count.

The first two were found in the paper by stepping the speed down until the ball hits the ring; the page looks for the grazing path
directly, so they test one way of reckoning against another, on the same model. Nothing here tests the model against real throws: the paper's
one series is a single student's 25, and the page only tells of it. The paper was read as text, its Table I included, its figures not; the
older papers it names (Brancazio 1981; Gablonsky and Lang 2005) were not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import basketball_arc as engine

_PAPER_URL = "https://arxiv.org/abs/1702.07234"
_PAPER = "I. Barzykina, “The physics of an optimal basketball free throw”, arXiv:1702.07234"
_MOTION_URL = "https://en.wikipedia.org/wiki/Projectile_motion"

_SMILE = Source(
    cite=f"{_PAPER}, section II C",
    url=_PAPER_URL,
    quote="Eq. 8 predicts θ_min = 39.8°, which is close but still somewhat underestimates the numerically obtained value of 40.9°.",
)
_ROOM = Source(
    cite=f"{_PAPER}, section II C",
    url=_PAPER_URL,
    quote="For example, if a player throws at 7.59 m/s, he can throw at angles from 47 to 57.5°, nearly 20% range.",
)
_SIZES = Source(
    cite=f"{_PAPER}, section II B",
    url=_PAPER_URL,
    quote="These parameters will be used throughout the rest of the paper, namely: r=0.12 m, R=0.23 m, H=3.05 m, d=4.6 m.",
)
_HALFWAY = Source(
    cite="Wikipedia, “Projectile motion”, Angle θ required to hit coordinate (x, y)",
    url=_MOTION_URL,
    quote="In other words, the launch should be at the angle (π/2 + α)/2 halfway between the target and zenith (vector opposite to gravity).",
)
_DESCENT = Source(
    cite=f"{_PAPER}, eq. (7)",
    url=_PAPER_URL,
    quote="tan θ_min = tan α + 2(H − h)/d",
)
_NORMAL = Source(
    cite=f"{_PAPER}, section III",
    url=_PAPER_URL,
    quote="It is assumed for simplicity that errors in angle and velocity are independent and Gaussian, and characterized by standard "
    "deviations σ_θ and σ_v, respectively.",
)
_CLEARS = Source(
    cite=f"{_PAPER}, eq. (9)",
    url=_PAPER_URL,
    quote="the condition for not hitting the front of the rim is given by (x − (d − R))² + (y − H)² > r²",
)
_TOWARDS = Source(
    cite=f"{_PAPER}, section III",
    url=_PAPER_URL,
    quote="as the relative error in throwing angle increases, the optimal throwing angle decreases and the optimal release point moves "
    "towards the minimum velocity area.",
)

_HERS = engine.Place(2.0, 4.6)
_PAGE = engine.Place()
#: At 45° through the ring's middle: v² = g·d²/(2·cos²θ·(d·tan θ − (H − h))).
_MIDDLE = engine.Aim(45.0, math.sqrt(9.81 * 4.2**2 / (4.2 - 1.05)))
_STEEP = engine.Aim(58.0, 7.4)
_STEADY_ANGLE = engine.Hand(0.1, 1.0)
_STEADY_SPEED = engine.Hand(5.0, 0.1)


def _setting(
    place: engine.Place, aim: engine.Aim | None = None, hand: engine.Hand | None = None
) -> dict[str, float | str]:
    out: dict[str, float | str] = {"height_m": place.height_m, "distance_m": place.distance_m}
    if aim:
        out |= {"angle_deg": aim.angle_deg, "speed_m_s": aim.speed_m_s}
    if hand:
        out |= {"angle_error_deg": hand.angle_error_deg, "speed_error_pct": hand.speed_error_pct}
    return out


def _slowest_by_steps(angle_deg: float, fastest: float) -> float:
    """The paper's own way: the speed lowered by 0.001 m/s until the ball comes nearer than its radius to the front edge."""
    tan, cos = math.tan(math.radians(angle_deg)), math.cos(math.radians(angle_deg))
    xs = [3.97 + 0.12 * i / 500 for i in range(-500, 501)]
    speed = fastest
    while all(
        (x - 3.97) ** 2 + (2 + x * tan - 9.81 * x * x / (2 * speed**2 * cos**2) - 3.05) ** 2 > 0.12**2 for x in xs
    ):
        speed -= 0.001
    return speed


def _share_by_hand() -> float:
    """Both ends of the window at 58°, in standard deviations of 1 % of 7.4 m/s, and what lies between them under the bell curve, %."""
    tan, cos = math.tan(math.radians(58)), math.cos(math.radians(58))
    x = 4.2 + 0.23 - 0.12
    fastest = x / cos * math.sqrt(9.81 / 2 / (x * tan + 2 - 3.05))
    ends = [(v - 7.4) / 0.074 for v in (_slowest_by_steps(58, fastest), fastest)]
    low, high = ((1 + math.erf(z / math.sqrt(2))) / 2 for z in ends)
    return 100 * (high - low)


CASES: tuple[Case, ...] = (
    Case(
        key="flattest",
        unit="°",
        expected=lambda: 40.9,
        measured=lambda: engine.figures(_HERS, engine.Aim()).flattest_deg,
        # She steps the angle; the page has 40.82°.
        tolerance=0.1 / 40.9,
        sources=(_SMILE, _SIZES),
        setting=_setting(_HERS),
    ),
    Case(
        key="room",
        unit="m/s",
        expected=lambda: 7.59,
        # The slowest speed that scores at 57.5°, the upper end; at 47° it is the same but for 1.4 mm/s.
        measured=lambda: engine.figures(_HERS, engine.Aim(57.5, 7.6)).slow_m_s or 0.0,
        # The paper's figure has two decimals.
        tolerance=0.005 / 7.59,
        sources=(_ROOM, _SIZES),
        setting=_setting(_HERS, engine.Aim(57.5, 7.6)),
    ),
    Case(
        key="halfway",
        unit="°",
        # (90° + atan(1.05/4.2))/2 = (90° + 14.036°)/2 = 52.018°.
        expected=lambda: (90 + math.degrees(math.atan(1.05 / 4.2))) / 2,
        measured=lambda: engine.figures(_PAGE, engine.Aim()).slowest_deg,
        tolerance=1e-9,
        sources=(_HALFWAY,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="slit",
        unit="cm",
        # tan α = tan 45° − 2·1.05/4.2 = 0.5; 46 cm·sin α = 46 cm/√5 = 20.57 cm.
        expected=lambda: 46 / math.sqrt(5),
        measured=lambda: 100 * (engine.figures(_PAGE, _MIDDLE).slit_m or 0.0),
        tolerance=1e-9,
        sources=(_DESCENT,),
        derived=True,
        setting=_setting(_PAGE, _MIDDLE),
    ),
    Case(
        key="share",
        unit="%",
        expected=_share_by_hand,
        measured=lambda: 100 * engine.chance(engine.basket(_PAGE), _STEEP, _STEADY_ANGLE),
        # The steps of 0.001 m/s, and the angle's error of 0.1° left out by hand.
        tolerance=0.01,
        sources=(_CLEARS, _NORMAL),
        derived=True,
        setting=_setting(_PAGE, _STEEP, _STEADY_ANGLE),
    ),
    Case(
        key="steady",
        unit="°",
        # The slowest throw's angle, 52.018°: where the paper's best throw moves as the angle's error grows.
        expected=lambda: (90 + math.degrees(math.atan(1.05 / 4.2))) / 2,
        measured=lambda: engine.best_aim(engine.basket(_PAGE), _STEADY_SPEED).angle_deg,
        # Moves towards it, no further: 5° and 0.1 % are not the limit itself.
        tolerance=0.02,
        sources=(_TOWARDS, _HALFWAY),
        setting=_setting(_PAGE, None, _STEADY_SPEED),
    ),
)
