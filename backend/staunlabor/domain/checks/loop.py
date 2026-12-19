"""The ball in the loop, checked: the least start of a sliding block and of a
rolling solid ball, against the UCSB lecture demonstration's 2.5 R and 2.7 R;
that demonstration's own ball in its vee, rolling on the shorter radius, against
its 0.455 m; a ball in a right-angled vee against Mamola and Dittrich's 2.9 R (as
Physics Today reported it); the block's push at the loop's foot from its least
start against Pendrill's 6 g; and where a block let go at twice the radius
leaves the track (derived: the push from Newton's law and the energy, set to
naught by halving).

The task's references were written from memory. Halliday and Resnick were not
read: the UCSB page derives 2.5 R and 2.7 R and its ball's rolling radius in
full, measured "with respect to the center of mass of the ball", ``R`` the
radius the ball's centre travels. No paper on a ball on two rails was found
open; Mamola and Dittrich's (*Am. J. Phys.* 89, 583, 2021) is behind a paywall
and is quoted as Physics Today reported it. Pendrill's "Rollercoaster loop
shapes" (*Phys. Educ.* 40, 517, 2005) is read as the author's web version.

What is measured is the engine's :func:`figures`, the numbers the page shows,
and for the leave the stepped run the page draws; the expected values are the
sources' formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import loop_the_loop as engine

_URL_UCSB = "https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/16.33.html"
_CITE_UCSB = "UCSB Physics Lecture Demonstrations, 16.33 “Loop-the-loop”"
_URL_PENDRILL = "https://web.archive.org/web/20070827183113/http://fy.chalmers.se/LISEBERG/eng/loop_pe.html"
_CITE_PENDRILL = (
    "A.-M. Pendrill, “Rollercoaster loop shapes”, Phys. Educ. 40 (2005) 517, doi:10.1088/0031-9120/40/6/001, "
    "§2, the author's web version (archived 2007)"
)
_URL_PT = "https://physicstoday.aip.org/news/jerk-causes-energy-loss-on-the-loop-the-loop"
_CITE_PT = (
    "M. Brewer, “Jerk causes energy loss on the loop-the-loop”, Physics Today online (23 July 2021), "
    "doi:10.1063/PT.6.1.20210723a, on K. Mamola, T. Dittrich, Am. J. Phys. 89, 583 (2021)"
)

_TOP = Source(
    cite=_CITE_UCSB,
    url=_URL_UCSB,
    quote="For the ball to remain on the track at the top of the loop, the acceleration necessary to keep it moving in "
    "a circle must equal or exceed the acceleration of gravity, or v²/R must equal or exceed g, where v is the ball’s "
    "velocity, R is the radius of the loop in which the ball travels, and g is the acceleration of gravity.",
)
_SLIDE = Source(
    cite=_CITE_UCSB,
    url=_URL_UCSB,
    quote="So we must launch the ball from a height that is at least half the radius of the loop above the top of the "
    "loop, or a total height of (5/2)R from the bottom of the loop. (All of this is measured with respect to the "
    "center of mass of the ball.)",
)
_ROLL = Source(
    cite=_CITE_UCSB,
    url=_URL_UCSB,
    quote="The ball, however, does not merely translate, but it rolls. So mgh = (1/2)mv² + (1/2)Iω², where I is the "
    "moment of inertia of the ball (2mr²/5, where m and r are the mass and radius of the ball, respectively) and ω is "
    "the angular velocity of the ball. … If we take the height from the bottom of the loop, this adds 2R to these "
    "values, and we have h = 2.5R without accounting for rotation, and h = 2.7R when we include rotation, for a "
    "difference of 8%.",
)
_SHORTER = Source(
    cite=_CITE_UCSB,
    url=_URL_UCSB,
    quote="The radius about which the ball rolls is about 3 mm shorter than the full radius of the ball, so it is "
    "about 0.022 m. To account for this, we must note that ω = v/r_c, where r_c is this shorter radius. If we do this, "
    "the energy equation above becomes mgh = (1/2)mv² + (mr²/5)(v²/r_c²), and v² = gh/[(1/2) + (1/5)(r²/r_c²)]. Now "
    "setting v² equal to g, we get h = R[(1/2) + (1/5)(r²/r_c²)].",
)
_UCSB_BALL = Source(
    cite=_CITE_UCSB,
    url=_URL_UCSB,
    quote="With the 2″-diameter polyurethane ball, r = 0.025 m, and R = 0.165 m. … Taken from the bottom of the loop, "
    "the height from which we must release the ball is 2R + 0.76R, or 2.76R. For R = 0.165 m, this is 0.455 m.",
)
_VEE = Source(
    cite=_CITE_PT,
    url=_URL_PT,
    quote="His track was made of a long, flat strip of aluminum folded at a right angle to form a V-shaped trough. The "
    "resulting track was then bent into the loop-the-loop shape. “It occurred to me that the effective radius for "
    "rolling is less than the radius of the ball,” he says. With a smaller effective radius, the ball needs a higher "
    "start to traverse the loop.",
)
_TWO_NINE = Source(
    cite=_CITE_PT,
    url=_URL_PT,
    quote="Without accounting for energy loss, students would find that the ball should be released at a height of "
    "2.9 times the radius of the loop; for Dittrich and Mamola’s track, the release height would need to be 58 cm.",
)
_INERTIA = Source(
    cite="Wikipedia, “List of moments of inertia”, solid sphere",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid sphere (ball) of radius r and mass m. I = 2/5 m r²",
)
_SIX = Source(
    cite=_CITE_PENDRILL,
    url=_URL_PENDRILL,
    quote="The centripetal accelerations at the side and at the bottom are immediately obtained from the value at the "
    "top as (a_0 + 2g) and (a_0 +4g), respectively. The limiting case of weightlessness (0g) at the top, where no "
    "force is needed between train and track, nor between riders and train, occurs when h_0=r/2, so that the "
    "centripetal acceleration is given by a_0=g … The centripetal acceleration at the sides and bottom will be 3g and "
    '5g, respectively. (What is the total acceleration of the rider for these cases?) The corresponding "g-forces" '
    "are 3g and 6g.",
)

#: The page's loop: 15 cm where the ball runs, a ball 2 cm across; its centre's circle ρ = 14 cm.
_LOOP_M = 0.15
_BALL_M = 0.02
_RHO = _LOOP_M - _BALL_M / 2
#: The demonstration's 2″ ball: r, its centre's circle R and its rolling radius r_c, m.
_UCSB_R = 0.025
_UCSB_PATH = 0.165
_UCSB_RC = 0.022
#: Its mark on the ramp: 0.175 m above the loop's top, 0.505 m from the bottom.
_UCSB_MARK_M = 0.505
#: The block let go at twice the centre's circle: 28 cm.
_TWICE = 2 * _RHO
#: Halvings of the angle's bracket: far past the last bit of a degree.
_HALVINGS = 80


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's loop, ball and band, and what the case changes."""
    out: dict[str, float | str] = {
        "loop_m": _LOOP_M,
        "ball_m": _BALL_M,
        "gap_m": 0.0,
        "body": "solid",
        "start_m": 0.36,
    }
    out.update(values)
    return out


def _loop(setting: dict[str, float | str]) -> engine.Loop:
    return engine.Loop(
        loop_m=float(setting["loop_m"]),
        ball_m=float(setting["ball_m"]),
        gap_m=float(setting["gap_m"]),
        body=str(setting["body"]),
        start_m=float(setting["start_m"]),
    )


def _block_leaves_deg() -> float:
    """Where the block let go at ``2ρ`` leaves: the push ``m·v²/ρ + m·g·cos φ`` with
    ``v² = 2g·(h − ρ·(1 − cos φ))``, halved to naught between the side and the top."""

    def pushes(phi_deg: float) -> bool:
        c = math.cos(math.radians(phi_deg))
        v2 = 2 * G * (_TWICE - _RHO * (1 - c))
        return v2 / _RHO + G * c > 0

    return bisect(pushes, 90.0, 180.0, _HALVINGS)


def _run_leaves_deg() -> float:
    """Where the page's stepped run leaves the track, the slope of its last point."""
    loop = _loop(_LEAVES)
    course = engine.run(loop)
    return math.degrees(engine.point(engine.pieces(loop), course.s_m[-1])[2])


_BLOCK = _setting(body="block", start_m=0.35)
_SOLID = _setting(start_m=0.378)
_UCSB = _setting(
    loop_m=_UCSB_PATH + _UCSB_RC,
    ball_m=2 * _UCSB_R,
    gap_m=2 * math.sqrt(_UCSB_R**2 - _UCSB_RC**2),
    start_m=_UCSB_MARK_M,
)
#: A right angle's sides touch the ball at 45° either side: the contacts r·√2 apart.
_VEE_SET = _setting(loop_m=0.2, gap_m=_BALL_M / math.sqrt(2), start_m=0.58)
_LEAVES = _setting(body="block", start_m=_TWICE)


CASES: tuple[Case, ...] = (
    Case(
        key="block",
        unit="m",
        # 2ρ to the top and ρ/2 above it, ρ = 15 cm − 1 cm: 0.35 m.
        expected=lambda: 2 * _RHO + _RHO / 2,
        measured=lambda: engine.figures(_loop(_BLOCK)).least_m,
        # The same sum by another hand: only the last bits may differ.
        tolerance=1e-12,
        sources=(_TOP, _SLIDE),
        setting=_BLOCK,
    ),
    Case(
        key="solid",
        unit="m",
        # 2ρ and (7/10)ρ above the top: 0.378 m, 2.7ρ.
        expected=lambda: 2 * _RHO + 0.7 * _RHO,
        measured=lambda: engine.figures(_loop(_SOLID)).least_m,
        tolerance=1e-12,
        sources=(_TOP, _ROLL, _INERTIA),
        setting=_SOLID,
    ),
    Case(
        key="ucsb",
        unit="m",
        # 2R + R·(1/2 + (1/5)·0.025²/0.022²) with R = 0.165 m: 0.4551 m, the source's 0.455 m.
        expected=lambda: 2 * _UCSB_PATH + _UCSB_PATH * (0.5 + 0.2 * _UCSB_R**2 / _UCSB_RC**2),
        measured=lambda: engine.figures(_loop(_UCSB)).least_m,
        # The rails' gap that gives r_c = 22 mm, and back: rounding only.
        tolerance=1e-12,
        sources=(_SHORTER, _UCSB_BALL),
        setting=_UCSB,
    ),
    Case(
        key="vee",
        unit="",
        # In a right angle r_c = r·cos 45°, r²/r_c² = 2: 2 + 1/2 + 2/5 = 2.9 radii.
        expected=lambda: 2.9,
        measured=lambda: engine.figures(_loop(_VEE_SET)).least_ratio,
        tolerance=1e-12,
        sources=(_TWO_NINE, _VEE, _SHORTER),
        setting=_VEE_SET,
    ),
    Case(
        key="six_g",
        unit="",
        # a₀ = g at the top, a₀ + 4g = 5g at the bottom, and the weight: 6 weights.
        expected=lambda: (G + 4 * G) / G + 1,
        measured=lambda: engine.figures(_loop(_BLOCK)).foot_g,
        tolerance=1e-12,
        sources=(_SIX,),
        setting=_BLOCK,
    ),
    Case(
        key="leaves",
        unit="°",
        # cos φ = −2/3: 131.81°, the centre (ρ + 2h)/3 = 23.3 cm up.
        expected=_block_leaves_deg,
        measured=_run_leaves_deg,
        # The run steps a millisecond, split at the track's joints, and halves
        # the step to the leave: 2·10⁻⁷ degrees off.
        tolerance=1e-8,
        sources=(_TOP, _SLIDE),
        derived=True,
        setting=_LEAVES,
    ),
)
