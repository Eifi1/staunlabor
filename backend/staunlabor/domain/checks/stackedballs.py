"""The small ball on the big one, checked: the limit of nine times the height and the elastic formula in Wikipedia's "Galilean cannon", Bartz's
height with losses, a basketball's own bounce as FIBA asks for it, and, derived, the loss between the balls and the pair of masses that hands
everything to the small ball.

Three of these are the textbook's own model written out by others, so they test the reckoning. Only FIBA's rebound is a real ball's, and it
is where the page's bounce on the floor comes from. R. Cross measured pairs of balls (American Journal of Physics 75, 1009, 2007); his paper
is behind a paywall and was not read.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import galilean_cannon as engine

_CANNON_URL = "https://en.wikipedia.org/wiki/Galilean_cannon"

_LIMIT = Source(
    cite="Wikipedia, “Galilean cannon”, Calculation for two balls",
    url=_CANNON_URL,
    quote="As the rebound height is linearly proportional to the square of the launch speed, the maximum rebound height for a two-ball "
    "cannon is 3² = 9 times the original drop height, when m₁ >> m₂.",
)
_ELASTIC = Source(
    cite="Wikipedia, “Galilean cannon”, Calculation for two balls",
    url=_CANNON_URL,
    quote="|v₂′/v₂| = (3 m₁ − m₂)/(m₁ + m₂) = 3 − 4/(m₁/m₂ + 1)",
)
_BARTZ = Source(
    cite="S. P. Bartz, “Delayed Rebounds in the Two-Ball Bounce Problem”, arXiv:2007.15005v2, eq. (13)",
    url="https://arxiv.org/abs/2007.15005",
    quote="h_max = [h (ε² + 2ε − µ)² + Δh (1 + µ)(µ − ε)]/(1 + µ)² … where µ = m₂/m₁ … We define the drop height h = z₁(0) and the gap "
    "Δh = z₂(0) − z₁(0).",
)
_FIBA = Source(
    cite="FIBA, “Official Basketball Rules 2024 – Basketball Equipment”, 2.4",
    url="https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-official-basketball-rules-and-"
    "basketball-equipment.pdf",
    quote="Be inflated to an air pressure such that, when it is dropped onto the floor from a height of approximately 1,800 mm measured "
    "from the underside of the ball, it shall rebound to a height of between 1,035 and 1,085 mm, measured to the underside of the ball.",
)
_LOSS = Source(
    cite="Wikipedia, “Coefficient of restitution”, Velocity and energy after impact, Energy",
    url="https://en.wikipedia.org/wiki/Coefficient_of_restitution",
    quote="Kinetic energy loss in CM frame: ΔT = −(1 − e²)·T₀,CM = −(1 − e²)·½·m_a·m_b/(m_a + m_b)·(u_a − u_b)²",
)

_PAGE = engine.Setup()
_ELASTIC_PAIR = engine.Setup(floor_e=1.0, ball_e=1.0)
_EIGHTY = engine.Setup(floor_e=0.8, ball_e=0.8)
_FROM_180 = engine.Setup(drop_m=1.8)
_ONE_TO_THREE = engine.Setup(upper_g=200.0, floor_e=1.0, ball_e=1.0)
_MU = 58 / 600


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "drop_m": setup.drop_m,
        "lower_g": setup.lower_g,
        "upper_g": setup.upper_g,
        "floor_e": setup.floor_e,
        "ball_e": setup.ball_e,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="×",
        expected=lambda: 9.0,
        measured=lambda: engine.figures(_ELASTIC_PAIR).limit_times,
        tolerance=1e-9,
        sources=(_LIMIT,),
        setting=_setting(_ELASTIC_PAIR),
    ),
    Case(
        key="elastic",
        unit="m/s",
        # 5.424 m/s · (3 − 4/(600/58 + 1)) = 14.360 m/s.
        expected=lambda: (2 * 9.80665 * 1.5) ** 0.5 * (3 - 4 / (600 / 58 + 1)),
        measured=lambda: engine.figures(_ELASTIC_PAIR).upper_off_m_s,
        tolerance=1e-9,
        sources=(_ELASTIC,),
        setting=_setting(_ELASTIC_PAIR),
    ),
    Case(
        key="losses",
        unit="m",
        # 1.5 m · ((0.64 + 1.6 − 0.0967)/1.0967)² = 5.730 m.
        expected=lambda: 1.5 * ((0.8**2 + 2 * 0.8 - _MU) / (1 + _MU)) ** 2,
        measured=lambda: engine.figures(_EIGHTY).climb_m,
        tolerance=1e-9,
        sources=(_BARTZ,),
        setting=_setting(_EIGHTY),
    ),
    Case(
        key="basketball",
        unit="m",
        # The middle of what the rule allows; the tolerance is the rest of it, 25 mm.
        expected=lambda: 1.060,
        measured=lambda: engine.figures(_FROM_180).alone_m,
        tolerance=25 / 1060,
        sources=(_FIBA,),
        setting=_setting(_FROM_180),
    ),
    Case(
        key="lost",
        unit="%",
        # (1 − 0.75²)·(600·58/658²)·1.77² = 11.02 % of the energy at the floor, (m₁ + m₂)·v²/2.
        expected=lambda: 100 * (1 - 0.75**2) * 600 * 58 / 658**2 * 1.77**2,
        measured=lambda: engine.figures(_PAGE).lost_balls_pct,
        tolerance=1e-9,
        sources=(_LOSS,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="everything",
        unit="m",
        # (600 g + 200 g)·1.5 m = 200 g · 6 m.
        expected=lambda: (600 + 200) * 1.5 / 200,
        measured=lambda: engine.figures(_ONE_TO_THREE).climb_m,
        tolerance=1e-9,
        sources=(_ELASTIC,),
        derived=True,
        setting=_setting(_ONE_TO_THREE),
    ),
)
