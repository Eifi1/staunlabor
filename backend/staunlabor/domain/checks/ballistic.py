"""The ballistic pendulum, checked: the page's box with the ball stuck in its
sand, its rise against English Wikipedia's derivation (momentum in the hit,
energy in the swing); off the hard face, against the coefficient of
restitution's velocities with a tennis ball's restitution; the energy the sand
turns into heat, against the restitution's energy loss; Robins' own pendulum,
its mass at the point struck against his compound ratio, and the speed read
from his ribbon against Hutton's rule; and the period of a swing to 10° on 1 m
rods, against Wikipedia's 2.0102 s.

The task's references were written from memory. Robins' *New Principles of
Gunnery* (1742) was read in the 1805 edition with Hutton's notes, the scan at
the Internet Archive (Prop. VIII, pp. 84–90), its fractions read from the
page images: 62⅔ inches, 42 lb ½ oz, 71⅛ inches, 17¼ inches. Hutton's
corrected rule is in a note there, from his *Tracts* of 1786.

There is no time loop to step: the page draws the browser port
(``simulate/ballistic.ts``), held to this engine by ``engine-cases.json``; what
is measured here is the engine's :func:`figures` and :func:`speed_from_chord`,
the numbers the page shows. The expected values are the sources' formulas
worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, elliptic_k_by_sum
from staunlabor.domain.experiments import ballistic as engine

_URL_EN = "https://en.wikipedia.org/wiki/Ballistic_pendulum"
_URL_COR = "https://en.wikipedia.org/wiki/Coefficient_of_restitution"
_URL_ROBINS = "https://archive.org/details/newprinciplesgu00wilsgoog/page/n140/mode/1up"
_CITE_ROBINS = (
    "B. Robins, New Principles of Gunnery (1742), Prop. VIII, in the edition with C. Hutton's notes "
    "(London: F. Wingrave, 1805), the scan at the Internet Archive"
)

_DERIVATION = Source(
    cite="Wikipedia, “Ballistic pendulum”, §Physical derivations, Simple derivation",
    url=_URL_EN,
    quote="So, by the conservation of mechanical energy, we have: K_initial = U_final; ½(m_b + m_p)·v₁² = "
    "(m_b + m_p)·g·h. Solve for velocity to obtain: v₁ = √(2·g·h). We can now use momentum conservation for the "
    "bullet-pendulum system to get the speed of the bullet, v₀, before it struck the pendulum. … we get: m_b·v₀ = "
    "(m_b + m_p)·√(2·g·h)",
)
_HYPERPHYSICS = Source(
    cite="R. Nave, HyperPhysics, “Ballistic Pendulum”",
    url="https://hyperphysics.gsu.edu/hbase/balpen.html",
    quote="The ballistic pendulum is a classic example of a dissipative collision in which conservation of momentum "
    "can be used for analysis, but conservation of energy during the collision cannot be invoked because the energy "
    "goes into inaccessible forms such as internal energy.",
)
_VELOCITIES = Source(
    cite="Wikipedia, “Coefficient of restitution”, §Velocity and energy after impact, Velocity",
    url=_URL_COR,
    quote="Although e does not vary with the masses of the colliding objects, their final velocities are "
    "mass-dependent due to conservation of momentum: v_a = (m_a·u_a + m_b·u_b + m_b·e·(u_b − u_a))/(m_a + m_b) and "
    "v_b = (m_a·u_a + m_b·u_b + m_a·e·(u_a − u_b))/(m_a + m_b)",
)
_ENERGY = Source(
    cite="Wikipedia, “Coefficient of restitution”, §Velocity and energy after impact, Energy",
    url=_URL_COR,
    quote="Kinetic energy loss in CM frame: ΔT = −(1 − e²)·T_0,CM = −(1 − e²)·½·m_a·m_b/(m_a + m_b)·(u_a − u_b)² "
    "where ΔT is the kinetic energy lost during the collision",
)
_DROP = Source(
    cite="Wikipedia, “Coefficient of restitution”, §Definition",
    url=_URL_COR,
    quote="In a case where frictional forces can be neglected and the object is dropped from rest onto a horizontal "
    "surface, this is equivalent to: e = √(h/H), where H is the drop height, h is the bounce height",
)
_TENNIS = Source(
    cite="Wikipedia, “Tennis ball”, §Specifications",
    url="https://en.wikipedia.org/wiki/Tennis_ball",
    quote="Balls must have masses in the range 56.0–59.4 g (1.98–2.10 ounces). … A ball is tested for bounce by "
    "dropping it from a height of 254 cm (100 inches) onto concrete; a bounce between 135 and 147 cm (53 and 58 "
    "inches) is acceptable",
)
_ROBINS_PENDULUM = Source(
    cite=f"{_CITE_ROBINS}, p. 86",
    url=_URL_ROBINS,
    quote="The weight of the whole pendulum, wood and all, was 56 lb. 3 oz. its centre of gravity was 52 inches "
    "distant from its axis of suspension, and 200 of its small swings were performed in the time of 253 seconds; "
    "whence its centre of oscillation (determined from hence) is 62⅔ inches distant from that axis. The centre of the "
    "piece of wood GKIH is distant from the same axis 66 inches. In the compound ratio of 66 to 62⅔, and 66 to 52, "
    "take the quantity of matter of the pendulum to a 4th quantity, which will be 42 lb. ½ oz. Now geometers will "
    "know, that if the blow be struck in the centre of the piece of wood GKIH, the pendulum will resist to the "
    "stroke in the same manner, as if this last quantity of matter only (42 lb. ½ oz.) was concentrated in that "
    "point",
)
_ROBINS_BALL = Source(
    cite=f"{_CITE_ROBINS}, p. 87",
    url="https://archive.org/details/newprinciplesgu00wilsgoog/page/n141/mode/1up",
    quote="supposing the weight of the bullet impinging in that point to be the 1/12 of a pound, or the 1/504 of "
    "this quantity of matter nearly, the velocity of the point of oscillation after the stroke will, by the laws "
    "observed in the congress of such bodies as rebound not from each other, be the 1/505 of the velocity, the "
    "bullet moved with before the stroke",
)
_HUTTON = Source(
    cite=f"{_CITE_ROBINS}, p. 87, Hutton's note",
    url="https://archive.org/details/newprinciplesgu00wilsgoog/page/n141/mode/1up",
    quote="As to the rule, in an algebraical form, the easiest that I know of, is that given in my volume of Tracts, "
    "printed in 1786, p. 119, viz. v = 614.58 g c × (p + b)/(b i r n) for the velocity of the ball in feet: where b "
    "denotes the weight of the ball, p the weight of the pendulum, g the distance to the centre of gravity, i the "
    "distance to the point of impact or point struck, c the chord of the arch described by the pendulum, to the "
    "radius or distance r, and n the number of small vibrations the pendulum makes in one minute or 60 seconds",
)
_RIBBON = Source(
    cite=f"{_CITE_ROBINS}, p. 88",
    url="https://archive.org/details/newprinciplesgu00wilsgoog/page/n142/mode/1up",
    quote="For instance, the chord of the arch, described by the ascent of the pendulum after the stroke measured on "
    "the ribbon, has been sometimes 17¼ inches; the distance of the ribbon from the axis of suspension is 71⅛ "
    "inches … † Or rather 1624 = 3.216 × 505. But the true velocity, when computed by the correct rule in the last "
    "note, comes out 1669 or near 1700 feet.",
)
_PERIOD = Source(
    cite="Wikipedia, “Pendulum (mechanics)”, §Arbitrary-amplitude period",
    url="https://en.wikipedia.org/wiki/Pendulum_(mechanics)",
    quote="For comparison of the approximation to the full solution, consider the period of a pendulum of length 1 m "
    "on Earth (g = 9.80665 m/s²) at an initial angle of 10 degrees is 4·√(1 m/g)·K(sin(10°/2)) ≈ 2.0102 s.",
)
_DLMF = Source(
    cite="NIST Digital Library of Mathematical Functions, §22.19(i), after eq. 22.19.2",
    url="https://dlmf.nist.gov/22.19",
    quote="The period is 4K(sin(½α))",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_INCH = 0.0254
_POUND = 0.45359237
_FOOT = 0.3048
#: The page's box and ball: 1 kg on 1 m rods, a tennis ball of 57.7 g at 15 m/s;
#: off the hard face e = 0.75, inside the ITF's √(135/254) to √(147/254).
_BOX_KG = 1.0
_ROD_M = 1.0
_BALL_KG = 0.0577
_SPEED = 15.0
_HARD_E = 0.75
#: Robins' pendulum and ball, in his units.
_P_LB = 56 + 3 / 16
_A_IN = 52.0
_O_IN = 62 + 2 / 3
_I_IN = 66.0
_R_IN = 71 + 1 / 8
_B_LB = 1 / 12
_C_IN = 17.25
_SWINGS_A_MINUTE = 200 * 60 / 253
#: The swing of Wikipedia's example, each side of the bottom.
_TEN_DEG = 10.0


def _box_speed_after(e: float) -> float:
    """The source's ``v_b`` for the ball A at ``u_a`` and the box B at rest."""
    u_a, u_b = _SPEED, 0.0
    return (_BALL_KG * u_a + _BOX_KG * u_b + _BALL_KG * e * (u_a - u_b)) / (_BALL_KG + _BOX_KG)


def _loss_share(e: float) -> float:
    """The source's ``−ΔT`` over the ball's energy ``½·m_a·u_a²``, the box at rest."""
    u_a, u_b = _SPEED, 0.0
    lost = (1 - e**2) * 0.5 * _BALL_KG * _BOX_KG / (_BALL_KG + _BOX_KG) * (u_a - u_b) ** 2
    return lost / (0.5 * _BALL_KG * u_a**2)


def _hutton_ft_s() -> float:
    """Hutton's rule with Robins' numbers: inches, pounds, small swings a minute."""
    return 614.58 * _A_IN * _C_IN * (_P_LB + _B_LB) / (_B_LB * _I_IN * _R_IN * _SWINGS_A_MINUTE)


def _ten_degree_speed() -> float:
    """The ball's speed that swings the page's box to 10° with the ball in it:
    the swing's ``½V² = g·L·(1 − cos θ)``, the hit's ``m·v = (m + M)·V``."""
    swing = math.sqrt(2 * G * _ROD_M * (1 - math.cos(math.radians(_TEN_DEG))))
    return swing * (_BALL_KG + _BOX_KG) / _BALL_KG


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's box and tennis ball on the
    sand side, the hard face's e = 0.75, and what the case changes."""
    out: dict[str, float | str] = {
        "pendulum": "box",
        "mass_kg": _BOX_KG,
        "length_m": _ROD_M,
        "ball_kg": _BALL_KG,
        "speed_m_s": _SPEED,
        "face": "soft",
        "restitution": _HARD_E,
    }
    out.update(values)
    return out


_PAGE = engine.box(_BOX_KG, _ROD_M)
_STUCK = engine.Shot(ball_kg=_BALL_KG, speed_m_s=_SPEED)
_ROBINS_SETTING = _setting(pendulum="robins", ball_kg=_POUND / 12, speed_m_s=engine.ROBINS_SPEED_M_S)

CASES: tuple[Case, ...] = (
    Case(
        key="textbook",
        unit="m",
        # m·v/(m + M) = 0.8655/1.0577 = 0.81828 m/s; h = V²/(2g) = 0.034140 m.
        expected=lambda: (_BALL_KG * _SPEED / (_BALL_KG + _BOX_KG)) ** 2 / (2 * G),
        measured=lambda: engine.figures(_PAGE, _STUCK).rise_m or 0.0,
        # The same two steps by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_DERIVATION, _HYPERPHYSICS),
        setting=_setting(),
    ),
    Case(
        key="bounce",
        unit="m",
        # v_b = 1.75·0.8655/1.0577 = 1.43200 m/s, h = v_b²/(2g) = 0.10455 m, (1.75)² = 3.06 times 0.03414 m.
        expected=lambda: _box_speed_after(_HARD_E) ** 2 / (2 * G),
        measured=lambda: (
            engine.figures(_PAGE, engine.Shot(ball_kg=_BALL_KG, speed_m_s=_SPEED, restitution=_HARD_E)).rise_m or 0.0
        ),
        tolerance=1e-12,
        sources=(_VELOCITIES, _DERIVATION, _DROP, _TENNIS),
        setting=_setting(face="hard"),
    ),
    Case(
        key="lost",
        unit="",
        # e = 0: ΔT/(½·m·u²) = M/(m + M) = 1/1.0577 = 0.94545 of the ball's energy into heat.
        expected=lambda: _loss_share(0.0),
        measured=lambda: engine.figures(_PAGE, _STUCK).lost,
        # The page's balance of energies against the source's loss: rounding only.
        tolerance=1e-12,
        sources=(_ENERGY, _HYPERPHYSICS),
        setting=_setting(),
    ),
    Case(
        key="reduced",
        unit="kg",
        # 56 3/16 lb · (62⅔/66) · (52/66) = 42.033 lb, 19.066 kg: Robins' "42 lb. ½ oz." (42.031 lb).
        expected=lambda: _P_LB * (_O_IN / _I_IN) * (_A_IN / _I_IN) * _POUND,
        measured=lambda: engine.figures(engine.ROBINS, engine.Shot(_POUND / 12, engine.ROBINS_SPEED_M_S)).struck_kg,
        tolerance=1e-12,
        sources=(_ROBINS_PENDULUM, _ROBINS_BALL),
        setting=_ROBINS_SETTING,
    ),
    Case(
        key="hutton",
        unit="m/s",
        # 614.58·52·17.25·(56.1875 + 1/12)/((1/12)·66·71.125·47.43) = 1671.9 ft/s = 509.59 m/s.
        expected=lambda: _hutton_ft_s() * _FOOT,
        measured=lambda: engine.speed_from_chord(engine.ROBINS, _POUND / 12, _C_IN * _INCH),
        # The page takes Robins' 62⅔ in, Hutton's rule the 253 s, which with today's
        # gravity give 62.60 in (+0.05 %); the rule counts the ball at the centre of
        # gravity (+0.04 %); its 614.58 is 60/π times his day's 32.18 ft/s² (−0.02 %):
        # the page reads 0.08 % above it.
        tolerance=2e-3,
        sources=(_HUTTON, _RIBBON, _ROBINS_PENDULUM),
        setting=_ROBINS_SETTING,
    ),
    Case(
        key="period",
        unit="s",
        # 4·√(1 m/g)·K(sin 5°) = 2.0102 s, 0.19 % longer than 2π·√(1 m/g) = 2.0064 s.
        expected=lambda: 4 * math.sqrt(_ROD_M / G) * elliptic_k_by_sum(math.sin(math.radians(_TEN_DEG) / 2)),
        measured=lambda: engine.figures(_PAGE, engine.Shot(_BALL_KG, _ten_degree_speed())).period_s or 0.0,
        # The midpoint sum against the engine's AGM: the last digits only.
        tolerance=1e-9,
        sources=(_PERIOD, _DLMF),
        setting=_setting(speed_m_s=_ten_degree_speed()),
    ),
)
