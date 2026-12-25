"""Getting up from a chair, checked: the hip's and knee's moments together against a study that searched five million
ways of getting up; how far inside the feet young adults' swing carries them, against the study that measured them; the
height of a standing body's centre of mass; and by hand the lean that is enough, the speed that is enough, and that the
two joints' sum does not ask where a load sits.

Read on 2026-12-25 in Europe PMC's full texts and as Wikipedia's source text; Hof and others as the abstract alone. There
is no route: the page draws the browser port (``simulate/standup.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rising_from_chair as engine

_BODY = Source(
    cite="N. Sultan, A. M. Mughal, M. N. U. Islam, F. M. Malik, “High-gain observer-based nonlinear control scheme for "
    "biomechanical sit to stand movement in the presence of sensory feedback delays”, PLOS ONE 16 (2021), Table 1",
    url="https://doi.org/10.1371/journal.pone.0256049",
    quote="Segment length l1, l2, l3 [0.433,0.431,0827]m … Segment distance from center of mass (COM) k1, k2, k3 "
    "[0.246,0.246,0.309]m … Foot mass and length mf, lf 1.91kg,0.27m … Ankle heel, height, ankle-foot COM a, b, c "
    "[0.05,0.07,0.08]m",
)
_MOMENTS = Source(
    cite="S. Yoshioka, A. Nagano, R. Himeno, S. Fukashiro, “Computation of the kinematics and the minimum peak joint "
    "moments of sit-to-stand movements”, BioMedical Engineering OnLine 6:26 (2007)",
    url="https://doi.org/10.1186/1475-925X-6-26",
    quote="However, the sum of the peak hip joint moment and peak knee joint moment was always approximately 1.53 N.m/kg "
    "regardless of which minimized joint moment index was selected.",
)
_SLOW = Source(
    cite=_MOMENTS.cite,
    url=_MOMENTS.url,
    quote="When the horizontal speed of STS movement is zero and there is no external force (except for the gravity "
    "force and the ground reaction force), if the location of the COP does not stay within the foot support range at the "
    "moment of rising from the seat, the STS movement cannot be completed.",
)
_YOUNG = Source(
    cite="L. H. Sloot, M. Millard, C. Werner, K. Mombaur, “Slow but Steady: Similar Sit-to-Stand Balance at Seat-Off in "
    "Older vs. Younger Adults”, Frontiers in Sports and Active Living 2 (2020)",
    url="https://doi.org/10.3389/fspor.2020.548174",
    quote="We define the functional BOS as the convex polygon that contains the area in which a participant can place "
    "at least half their body weight while keeping their feet flat on the ground … nearly all of the younger "
    "participants began seat-off with their COMGP outside of their BOS (−4.0 [3.2] cm … with 32.1 [5.2] compared "
    "to 39.9 [9.6] cm/s at seat-off … Both young and older adults kept the FPE well within the BOS between seat-"
    "off and standing, with the older adults maintaining larger dynamic balance margins than younger adults (7.9 "
    "[1.8] vs. 5.7 [1.4] cm p = 0.006) at seat-off",
)
_SWING = Source(
    cite="A. L. Hof, M. G. J. Gazendam, W. E. Sinke, “The condition for dynamic stability”, Journal of Biomechanics 38 "
    "(2005), abstract",
    url="https://doi.org/10.1016/j.jbiomech.2004.03.025",
    quote="the position of (the vertical projection of) the CoM plus its velocity times a factor (square root l/g) should "
    "be within the BoS, l being leg length and g the acceleration of gravity.",
)
_STANDING = Source(
    cite="Wikipedia, “Center of mass”, after C. E. Palmer (1944)",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="The center of mass of the adult human body vertically is 10 cm above the trochanter (where the femur joins the "
    "hip)",
)

#: Yoshioka's movements began with the shins 19 to 39 degrees forward, on a chair of 40 cm.
_SEARCHED = engine.Setup(shin_deg=29.0)
_START = engine.Setup()
#: Leaning enough to get up, for the case about the standing body.
_UP = engine.Setup(lean_deg=46.0)
_HALF = engine.Setup(lean_deg=30.0)
_CARRY = engine.Setup(lean_deg=20.0, load_kg=10.0, load_at="hands")


def _young() -> engine.Setup:
    """The page's person leaning so far that the centre lies 4.0 cm behind the heels, moving on at 39.9 cm/s: the study
    does not give its people's lean. It measures from the rear edge of a functional base of support, the area flat feet can
    bear on, inside the sole; the heels are put at that edge, since the study's text gives no distance between the two."""
    behind = engine.figures(_START).ahead_m
    return engine.Setup(lean_deg=math.degrees(math.asin((-0.040 - behind) / (44.75 * 0.309 / 66))), speed_m_s=0.399)


def _hip_and_knee(s: engine.Setup) -> tuple[float, float]:
    """By hand: the knee's place and the thighs' share of the level, from the lengths alone."""
    shin = math.radians(s.shin_deg)
    sine = (s.seat_cm / 100 + 0.11 - 0.07 - 0.433 * math.cos(shin)) / 0.431
    return 0.05 + 0.433 * math.sin(shin), math.sqrt(1 - sine * sine)


def _enough() -> float:
    """Turning about the heels, kg·m: feet, shanks, thighs and the upright trunk against the trunk's lean."""
    knee, level = _hip_and_knee(_START)
    upright = 1.91 * 0.13 + 6.14 * (0.05 + 0.246 * math.sin(math.radians(20)))
    upright += 13.2 * (knee - 0.246 * level) + 44.75 * (knee - 0.431 * level)
    return math.degrees(math.asin(-upright / (44.75 * 0.309)))


def _swing() -> float:
    """The way to the heels over the time ``√(l/g)``."""
    f = engine.figures(_HALF)
    return -f.ahead_m / math.sqrt(f.height_m / 9.80665)


def _sum() -> float:
    """Half the weight of the thighs at their centre and of trunk and load at the whole thigh."""
    _, level = _hip_and_knee(_CARRY)
    return 9.80665 / 2 * (13.2 * 0.246 + (44.75 + 10) * 0.431) * level


def _setting(s: engine.Setup, risen: float = 0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "lean_deg": s.lean_deg,
        "shin_deg": s.shin_deg,
        "seat_cm": s.seat_cm,
        "speed_m_s": s.speed_m_s,
        "load_kg": s.load_kg,
        "load_at": s.load_at,
        "risen": risen,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="joints",
        unit="N·m/kg",
        expected=lambda: 1.53,
        measured=lambda: engine.figures(_SEARCHED).sum_nm / engine.BODY_KG,
        # Another body (1.74 m, 73.8 kg) and the least of many movements, not one posture: 8 % apart.
        tolerance=0.09,
        sources=(_MOMENTS,),
        setting=_setting(_SEARCHED),
    ),
    Case(
        key="young",
        unit="cm",
        expected=lambda: 5.7,
        measured=lambda: 100 * engine.figures(_young()).reach_m,
        # The study's own reckoning lets the body turn over like a falling stick, and its people differ by 1.4 cm.
        tolerance=0.15,
        sources=(_YOUNG, _SWING),
        setting=_setting(_young()),
    ),
    Case(
        key="standing",
        unit="cm",
        expected=lambda: 10.0,
        measured=lambda: 100 * (engine.posture(_UP, 1).centre[1] - engine.posture(_UP, 1).hip[1]),
        # The source gives a round figure over the trochanter, the model over the hip joint near it.
        tolerance=0.12,
        sources=(_STANDING,),
        setting=_setting(_UP, 1),
    ),
    Case(
        key="enough",
        unit="°",
        expected=_enough,
        measured=lambda: engine.figures(_START).needed_deg or 0.0,
        tolerance=1e-6,
        sources=(_BODY, _SLOW),
        derived=True,
        setting=_setting(_START),
    ),
    Case(
        key="swing",
        unit="m/s",
        expected=_swing,
        measured=lambda: engine.figures(_HALF).needed_m_s,
        tolerance=1e-6,
        sources=(_SWING,),
        derived=True,
        setting=_setting(_HALF),
    ),
    Case(
        key="anywhere",
        unit="N·m",
        expected=_sum,
        measured=lambda: engine.figures(_CARRY).sum_nm,
        tolerance=1e-6,
        sources=(_BODY,),
        derived=True,
        setting=_setting(_CARRY),
    ),
)
