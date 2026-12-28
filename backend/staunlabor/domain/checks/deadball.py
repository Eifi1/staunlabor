"""The two equal balls, checked: twice the push for a ball that comes back, a rocking block's own formula for tipping, the centre of
percussion of a slender beam, what a maker and a demonstration say about the real balls, and, derived, the speed after the hit and the energy
lost in it.

Only ``rebound`` is held to real balls; the others test the reckoning. No source was found that measured the push of both balls on a block.
R. Cross, "The coefficient of restitution for collisions of happy balls, unhappy balls, and tennis balls" (American Journal of Physics 68,
1025, 2000), was not read: no open copy was found.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import happy_sad_ball as engine

_RESTITUTION_URL = "https://en.wikipedia.org/wiki/Coefficient_of_restitution"

_TWICE = Source(
    cite="Virginia Tech, Physics Lecture Demonstrations, M46: Happy/Sad Balls",
    url="https://www1.phys.vt.edu/~demo/demos/m46.html",
    quote='Repeat the demo with the "Happy" ball to show that it will knock over the block because it has transferred twice the momentum to '
    "the block to allow it to bounce backwards.",
)
_TIPS = Source(
    cite="“Rocking of rigid blocks: Analytical solution and exact energy-based overturning criteria”, arXiv:2106.11741, eq. (8)",
    url="https://arxiv.org/abs/2106.11741",
    quote="To identify the maximum initial angular velocity that can be applied to an upright resting block (θ₀ = 0), so that it will not "
    "overturn, the conservation of energy … gives: θ̇max = 2p sin(α/2) … the frequency parameter p = √(3g/4R)",
)
_BEAM = Source(
    cite="Wikipedia, “Center of percussion”, Uniform beam",
    url="https://en.wikipedia.org/wiki/Center_of_percussion",
    quote="It follows that the CP is 2/3 of the length of the uniform beam L from the pivoted end.",
)
_BALLS = Source(
    cite="British Columbia Institute of Technology, Physics Department Demonstration Manual, DMP06, as archived",
    url="https://web.archive.org/web/2015/https://physics.commons.bcit.ca/DMP/DMP06.html",
    quote="The two balls look alike but when dropped onto a hard surface the neoprene ball rebounds to almost 70 % of its initial height "
    "whereas the norsolex ball hardly bounces at all. The properties of the two materials (as stated on the manufacturer's specification "
    "sheet) are as follows: … Restitution elasticity (%) 53 3",
)
_AFTER = Source(
    cite="Wikipedia, “Coefficient of restitution”, Velocity after impact",
    url=_RESTITUTION_URL,
    quote="v_a = (m_a·u_a + m_b·u_b + m_b·e·(u_b − u_a))/(m_a + m_b)",
)
_LOSS = Source(
    cite="Wikipedia, “Coefficient of restitution”, Energy",
    url=_RESTITUTION_URL,
    quote="Kinetic energy loss in CM frame: ΔT = −(1 − e²)·T₀,CM = −(1 − e²)·½·m_a·m_b/(m_a + m_b)·(u_a − u_b)²",
)

_PAGE = engine.Setup()
_IDEAL = engine.Setup(live=1.0, dead=0.0)
_SLENDER = engine.Setup(width_cm=2.0)
#: The page's block as a free mass at the height of the hit, g: ¾·300 g·20²/(20² + 4²).
_ANSWERS_G = 0.75 * 300 * 400 / 416


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "drop_cm": setup.drop_cm,
        "ball_g": setup.ball_g,
        "width_cm": setup.width_cm,
        "block_g": setup.block_g,
        "live": setup.live,
        "dead": setup.dead,
    }


def _ideal_ratio() -> float:
    f = engine.figures(_IDEAL)
    return f.live.push_mns / f.dead.push_mns


CASES: tuple[Case, ...] = (
    Case(
        key="twice",
        unit="×",
        expected=lambda: 2.0,
        measured=_ideal_ratio,
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=_setting(_IDEAL),
    ),
    Case(
        key="tips",
        unit="rad/s",
        # R = √(0.2² + 0.04²)/2 = 0.10198 m, α = arctan 0.2, p = 8.492 /s: 2p·sin(α/2) = 1.674 rad/s.
        expected=lambda: 2 * (3 * 9.80665 / (4 * 0.0104**0.5)) ** 0.5 * ((1 - 0.2 / 0.0416**0.5) / 2) ** 0.5,
        measured=lambda: engine.figures(_PAGE).tip_rate,
        tolerance=1e-9,
        sources=(_TIPS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="beam",
        unit="cm",
        # Two thirds of 20 cm; the beam of the source has no width, the block is a tenth as wide as it is high: 1 % more.
        expected=lambda: 20 * 2 / 3,
        measured=lambda: engine.figures(_SLENDER).strike_cm,
        tolerance=0.011,
        sources=(_BEAM,),
        setting=_setting(_SLENDER),
    ),
    Case(
        key="rebound",
        unit="%",
        # The middle between the maker's 53 % and the demonstration's "almost 70 %"; the tolerance is the rest of it.
        expected=lambda: 61.5,
        measured=lambda: 100 * _PAGE.live**2,
        tolerance=8.5 / 61.5,
        sources=(_BALLS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="after",
        unit="m/s",
        # 1.400 m/s · (30 − 0.8·216.3)/(30 + 216.3) = −0.813 m/s: back the way it came.
        expected=lambda: (2 * 9.80665 * 0.1) ** 0.5 * (30 - 0.8 * _ANSWERS_G) / (30 + _ANSWERS_G),
        measured=lambda: engine.figures(_PAGE).live.after_m_s,
        tolerance=1e-9,
        sources=(_AFTER, _BEAM),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="lost",
        unit="%",
        # (1 − 0.17²)·216.3/(30 + 216.3) = 85.3 % of the ball's energy, m·u²/2.
        expected=lambda: 100 * (1 - 0.17**2) * _ANSWERS_G / (30 + _ANSWERS_G),
        measured=lambda: engine.figures(_PAGE).dead.lost_pct,
        tolerance=1e-9,
        sources=(_LOSS, _BEAM),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
