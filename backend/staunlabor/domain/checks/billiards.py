"""Coriolis at the billiard table, checked: the stun shot's right angle, the
rolling cue ball's angle after a half-ball hit and its widest, a draw shot's
angle from the 5/7 and 2/7 of the velocity and the spin, the distance a ball
sliding without spin needs to roll, and how long the rolling cue ball's path
bends before it runs straight.

What is measured is what the page shows through its port
(``simulate/billiards.ts``): the figures of a shot, and the cue ball's path,
whose bend is read off the engine's positions alone. The expected values are
worked here from the sources' formulas with the shot's own inputs, never from
the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import billiards as engine

_ALCIATORE = "D. G. Alciatore, technical proof"
_TP_31 = "https://billiards.colostate.edu/technical_proofs/TP_3-1.pdf"
_TP_33 = "https://billiards.colostate.edu/technical_proofs/TP_3-3.pdf"
_TP_41 = "https://billiards.colostate.edu/technical_proofs/TP_4-1.pdf"
_TP_A4 = "https://billiards.colostate.edu/technical_proofs/new/TP_A-4.pdf"
_GLOSSARY = "https://en.wikipedia.org/wiki/Glossary_of_cue_sports_terms"
_CORIOLIS_CITE = (
    "G.-G. Coriolis, Théorie mathématique des effets du jeu de billard (Paris, Carilian-Gœury, 1835), "
    "transcribed on Wikisource"
)
_CORIOLIS_PAGE = (
    "https://fr.wikisource.org/wiki/Page:Coriolis_-_Th%C3%A9orie_math%C3%A9matique_des_effets_du_jeu_de_billard,"
    "_1835.djvu/"
)

_NINETY = Source(
    cite=f"{_ALCIATORE} TP 3.1, “90° rule” (revised 9/22/20)",
    url=_TP_31,
    quote="Assumptions: - the coefficient of friction between the balls is negligible - the collision is perfectly "
    "elastic (the coefficient of restitution is 1) - both balls have the same mass - ball 2 is stationary initially "
    "[…] After impact, ball 1 has a t component only and ball 2 has an n component only. Therefore, v'1 and v'2 are "
    "perpendicular θ = 90 deg",
)
_TANGENT = Source(
    cite="Wikipedia, “Glossary of cue sports terms”, tangent line",
    url=_GLOSSARY,
    quote="The imaginary line drawn perpendicular to the impact line between the cue ball and an object ball. The cue "
    "ball will travel along this line after impact with an object ball if it has no vertical spin on it (is "
    "sliding) at the moment of impact on a non-center-to-center collision.",
)
_ELASTIC = Source(
    cite="Wikipedia, “Elastic collision”, §Two-dimensional",
    url="https://en.wikipedia.org/wiki/Elastic_collision",
    quote="Since the collision only imparts force along the line of collision, the velocities that are tangent to the "
    "point of collision do not change. The velocities along the line of collision can then be used in the same "
    "equations as a one-dimensional collision.",
)
_THIRTY = Source(
    cite=f"{_ALCIATORE} TP 3.3, “30° rule” (revised 10/2/2010)",
    url=_TP_33,
    quote="Ball-hit fraction: f […] Cut angle: φ(f) = asin(1 − f) Cue ball final deflected angle: "
    "θ(φ) = atan(sin(φ)·cos(φ)/(sin(φ)² + 2/5)) For a half-ball hit: φ(1/2) = 30 deg θ(φ(1/2)) = 33.67 deg",
)
_WALLACE = Source(
    cite=f"{_ALCIATORE} TP A.4, “Post-impact cue ball trajectory for any cut angle, speed, and spin”, Eq. (38)",
    url=_TP_A4,
    quote="If the cue ball is rolling without slipping at object ball impact, then: ω = −v/R and Equation 33 reduces "
    "to: θc = tan⁻¹(sin(φ)cos(φ)/(sin²(φ) + 2/5)) This agrees with the famous result from the 1987 Wallace and "
    "Schroeder paper, which formed the basis for the 30 degree rule (see TP 3.3).",
)
_HALF_BALL = Source(
    cite="Wikipedia, “Glossary of cue sports terms”, half-ball hit",
    url=_GLOSSARY,
    quote="A shot aimed so that the center of the cue ball is in line with the edge of the object ball, eclipsing "
    "half of the ball. […] the shot will impart post-contact momentum on the object ball in a direction 30° (which "
    "is arcsin(1−x), where x is the fraction of object ball eclipsed: 1/2 in this case) off the direction of the "
    "cue-ball's pre-contact momentum. Also notable because the carom angle the cue ball takes is more consistent "
    "than at other contact points.",
)
_WIDEST = Source(
    cite=f"{_ALCIATORE} TP 3.3, “30° rule”, maximum cue ball deflected angle",
    url=_TP_33,
    quote="At the maximum, the numerator of this expression must be 0, so: sin(φ) = √(10/45) = √2/3 Therefore, the "
    "maximum cue ball deflection occurs at a cut angle of: φ := asin(√2/3) = 28.126 deg which corresponds to a "
    "ball-hit fraction of: f(φ) := 1 − sin(φ) f(φ) = 0.529 and the maximum deflected angle is: θ(φ) = 33.749 deg",
)
_FINAL = Source(
    cite=f"{_ALCIATORE} TP A.4, Eq. (24)",
    url=_TP_A4,
    quote="The final ball velocity vf (Equations 21 and 22) can also be expressed in the following vector form: "
    "vf = (5/7)vo + (2/7)ωo × r where vo is the initial post-impact velocity, and ωo is the initial angular velocity. "
    "Interestingly, the final velocity does not depend on friction µ. 5/7 (71.4%) of the final velocity comes from "
    "the initial velocity vector (vo) in the tangent-line direction, and 2/7 (28.6%) comes from the initial spin "
    "velocity vector (ωo x r).",
)
_DRAW_ANGLE = Source(
    cite=f"{_ALCIATORE} TP A.4, Eq. (33)",
    url=_TP_A4,
    quote="where ω is the initial spin of the cue ball about the x axis. […] θc = tan⁻¹(5vxo/(5vyo − 2Rω)) = "
    "tan⁻¹(5v sin(φ)cos(φ)/(5v sin²(φ) − 2Rω))",
)
_CORIOLIS_FINAL = Source(
    cite=f"{_CORIOLIS_CITE}, page 14 of the scan",
    url=f"{_CORIOLIS_PAGE}14",
    quote="De quelque nature que soient les frottemens, la résultante de la vitesse du centre de la bille et de la "
    "vitesse du centre de percussion supérieure est toujours constante en grandeur et en direction pendant le "
    "mouvement. Cette direction est celle que nous avons appelée finale, c’est-à-dire celle que prend le centre de "
    "la bille quand elle cesse de frotter au point d’appui et qu’elle roule simplement sur le tapis.",
)
_ROLL = Source(
    cite=f"{_ALCIATORE} TP 4.1, “Distance required for stun and normal roll to develop” (revised 2/26/2014)",
    url=_TP_41,
    quote="for a stun-drag shot (ω=0): d = 12·v²/(49·μ·g) […] For a stun shot (ω=0): v' = (5/7)·v Therefore, the "
    "final ball speed, for an initially sliding ball, is always 5/7 of the initial speed!",
)
_CORIOLIS_ROLL = Source(
    cite=f"{_CORIOLIS_CITE}, page 26 of the scan",
    url=f"{_CORIOLIS_PAGE}26",
    quote="y₂ = (24/49)·W₀²/(2fg), […] Ainsi la distance MQ (Fig. 6) parcourue par la bille avant qu’elle arrive à "
    "l’état final quand elle a été frappée à la hauteur du centre, est égale à moitié de la longueur MK de la "
    "parabole.",
)
_CLOTH = Source(
    cite="D. G. Alciatore, “Pool Physics Property Constants”, Dr. Dave Pool Info",
    url="https://billiards.colostate.edu/faq/physics/physical-properties/",
    quote="ball diameter: 2.25 in […] ball-cloth coefficient of sliding friction (μ): 0.15-0.4 (typical value: 0.2)",
)
_PARABOLA = Source(
    cite=f"{_ALCIATORE} TP A.4, after Eq. (10)",
    url=_TP_A4,
    quote="The relative velocity vector, and therefore the friction force vector (see Equation 4), does not change "
    "direction!!! The relative slip speed slows to 0 and remains 0 thereafter (i.e., the cue ball starts rolling "
    "without slipping at a certain point and continues to roll in a straight line). Also, from Equations 4 and 7, "
    "the friction force vector and the cue ball acceleration are constant (in magnitude and direction). Therefore, "
    "the cue ball trajectory will be parabolic, just as with any constant acceleration motion (e.g., projectile "
    "motion).",
)
_DURATION = Source(
    cite=f"{_ALCIATORE} TP A.4, Eqs. (20) and (36)",
    url=_TP_A4,
    quote="So the cue ball path will be curved only for the following duration (after object ball impact) "
    "∆t = 2vCo/(7µg) […] From Equation 20 and 30, we see that Equations 34 and 35 apply only from time 0 to time: "
    "∆t = (2v sin(φ)/(7µg))·√(cos²(φ) + (sin(φ) + Rω/(v sin(φ)))²)",
)
_CORIOLIS_PARABOLA = Source(
    cite=f"{_CORIOLIS_CITE}, page 14 of the scan",
    url=f"{_CORIOLIS_PAGE}14",
    quote="Quand on néglige le frottement de roulement qui est insensible, la direction de la vitesse au point "
    "d’appui, et conséquemment la direction du frottement de glissement, est toujours constante pendant le "
    "mouvement, en sorte que, comme d’une autre part son intensité est indépendante de la vitesse, la courbe décrite "
    "par la bille est une parabole.",
)

#: The shots: stun at 40°, rolling at a half-ball hit and where it bends
#: widest, drawn at a half-ball hit, a full stun hit, all at 2 m/s on a cloth of 0.2.
_STUN = engine.Shot(cut_deg=40.0, tip=0.0)
_HALF = engine.Shot(cut_deg=30.0, tip=engine.ROLLING_TIP)
_WIDEST_CUT = round(math.degrees(math.asin(math.sqrt(2) / 3)), 2)
_WIDE = engine.Shot(cut_deg=_WIDEST_CUT, tip=engine.ROLLING_TIP)
_DRAW = engine.Shot(cut_deg=30.0, tip=-engine.ROLLING_TIP)
_FULL = engine.Shot(cut_deg=0.0, tip=0.0)

#: The step of the second differences that find the end of the bend, s.
_BEND_STEP_S = 1e-6


def _setting(shot: engine.Shot) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the cut, the cue's height, the speed and the cloth."""
    return {"cut_deg": shot.cut_deg, "tip": shot.tip, "speed_m_s": shot.speed_m_s, "friction": shot.friction}


def _rolling_hand(cut_deg: float) -> float:
    """Wallace and Schroeder's ``tan θ_c = sin φ·cos φ/(sin² φ + 2/5)``, degrees."""
    phi = cut_deg * math.pi / 180
    return math.atan(math.sin(phi) * math.cos(phi) / (math.sin(phi) ** 2 + 2 / 5)) * 180 / math.pi


def _widest_hand() -> float:
    """TP 3.3's maximum: the formula at ``φ = asin(√2/3)``."""
    return _rolling_hand(math.asin(math.sqrt(2) / 3) * 180 / math.pi)


def _widest_page() -> float:
    """The largest angle the page's rolling cue ball leaves at: the cut where
    the engine's angle stops rising, halved 50 times between 10° and 50°."""

    def rising(cut: float) -> bool:
        ahead = engine.figures(engine.Shot(cut_deg=cut + 1e-4, tip=engine.ROLLING_TIP)).cue_deg
        behind = engine.figures(engine.Shot(cut_deg=cut - 1e-4, tip=engine.ROLLING_TIP)).cue_deg
        return ahead > behind

    top = bisect(rising, 10.0, 50.0, 50)
    return engine.figures(engine.Shot(cut_deg=top, tip=engine.ROLLING_TIP)).cue_deg


def _draw_hand(shot: engine.Shot) -> float:
    """TP A.4's Eq. (33), ``θ_c = tan⁻¹(5v·sin φ·cos φ/(5v·sin² φ − 2Rω))``, in
    the quadrant its two parts give; ``R·ω = −(5/2)·(h/R)·v`` about TP A.4's
    x axis, where rolling is ``ω = −v/R``."""
    phi = shot.cut_deg * math.pi / 180
    v = shot.speed_m_s
    r_omega = -5 / 2 * shot.tip * v
    return math.atan2(5 * v * math.sin(phi) * math.cos(phi), 5 * v * math.sin(phi) ** 2 - 2 * r_omega) * 180 / math.pi


def _roll_hand(shot: engine.Shot) -> float:
    """TP 4.1's ``d = 12·v²/(49·μ·g)`` for the object ball, which a full hit
    leaves at the cue ball's speed and without spin."""
    return 12 * shot.speed_m_s**2 / (49 * shot.friction * G)


def _bend_hand(shot: engine.Shot) -> float:
    """TP A.4's Eq. (36) for a rolling cue ball, ``R·ω = −v``:
    ``Δt = (2v·sin φ/(7μg))·√(cos² φ + (sin φ − 1/sin φ)²)``."""
    phi = shot.cut_deg * math.pi / 180
    s = math.sin(phi)
    return 2 * shot.speed_m_s * s / (7 * shot.friction * G) * math.sqrt(math.cos(phi) ** 2 + (s - 1 / s) ** 2)


def _bend_page(shot: engine.Shot) -> float:
    """How long the page's cue ball path bends: where the second difference
    of the engine's positions, its acceleration, falls below half the cloth's
    ``μ·g``, halved 60 times between the hit and a second after it."""
    cue = engine.hit(shot).cue
    h = _BEND_STEP_S

    def bending(t: float) -> bool:
        (x0, y0), (x1, y1), (x2, y2) = (engine.position(cue, t + k * h) for k in (0, 1, 2))
        return math.hypot(x2 - 2 * x1 + x0, y2 - 2 * y1 + y0) / h**2 > shot.friction * G / 2

    return bisect(bending, 0.0, 1.0, 60) + h


CASES: tuple[Case, ...] = (
    Case(
        key="stun",
        unit="°",
        expected=lambda: 90.0,
        measured=lambda: engine.figures(_STUN).between_deg,
        # Two arctangents added: rounding.
        tolerance=1e-12,
        sources=(_NINETY, _TANGENT, _ELASTIC),
        setting=_setting(_STUN),
    ),
    Case(
        key="half_ball",
        unit="°",
        expected=lambda: _rolling_hand(math.asin(1 - 1 / 2) * 180 / math.pi),
        measured=lambda: engine.figures(_HALF).cue_deg,
        tolerance=1e-12,
        sources=(_THIRTY, _WALLACE, _HALF_BALL),
        setting=_setting(_HALF),
    ),
    Case(
        key="widest",
        unit="°",
        expected=_widest_hand,
        measured=_widest_page,
        # The top found to 10⁻⁴° of the cut, where the angle is flat: its own
        # error is a few 10⁻⁹ of a degree, below the comparison's.
        tolerance=1e-9,
        sources=(_WIDEST, _THIRTY),
        setting=_setting(_WIDE),
    ),
    Case(
        key="draw",
        unit="°",
        expected=lambda: _draw_hand(_DRAW),
        measured=lambda: engine.figures(_DRAW).cue_deg,
        tolerance=1e-12,
        sources=(_DRAW_ANGLE, _FINAL, _CORIOLIS_FINAL),
        setting=_setting(_DRAW),
    ),
    Case(
        key="roll",
        unit="m",
        expected=lambda: _roll_hand(_FULL),
        measured=lambda: engine.figures(_FULL).target_roll_m,
        tolerance=1e-12,
        sources=(_ROLL, _CORIOLIS_ROLL, _CLOTH),
        setting=_setting(_FULL),
    ),
    Case(
        key="bend",
        unit="s",
        expected=lambda: _bend_hand(_HALF),
        measured=lambda: _bend_page(_HALF),
        # Found to within the step of the second differences, a microsecond,
        # of a quarter second: 4·10⁻⁶.
        tolerance=1e-5,
        sources=(_PARABOLA, _DURATION, _CORIOLIS_PARABOLA, _CLOTH),
        setting=_setting(_HALF),
    ),
)
