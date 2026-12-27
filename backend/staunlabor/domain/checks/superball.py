"""The ball that turns back, checked: how much of the touching point's speed comes back reversed, against R. Cross's measured
0.76; the spin of a perfectly elastic ball against one that leaves rolling, twice as much by Cross in Physics Today; the
speed along the floor after floor and table, against the collision map of "no-slip billiards" (Cox, Feres and Zhao); the
energy, kept by Garwin's ball; the rebound's height, 92 % by the maker's word; and the three bounces of the page's question,
against angular momentum and energy kept, solved bounce by bounce (derived).

R. L. Garwin's paper itself (American Journal of Physics 37, 88, 1969) was not open: its abstract is quoted from IBM Research,
Cross's of 2002 from its public abstract. That the ball leaves the third bounce with 333/343 of its speed is therefore the
page's own reckoning and marked derived.

There is no time loop: the page draws the browser port (``simulate/superball.ts``), held to this engine by ``simulate/cases``.
The expected values are the sources' rules worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import superball_bounce as engine

_TENNIS = "https://aip.brightspotcdn.com/PTO.v61.i9.84_1.online.pdf"
_TENNIS_CITE = "R. Cross, “Tennis physics, anyone?”, Physics Today, September 2008, pp. 84–85"

_MEASURED = Source(
    cite="R. Cross, “Measurements of the horizontal coefficient of restitution for a superball and a tennis ball”, American "
    "Journal of Physics 70, 482 (2002), abstract",
    url="https://doi.org/10.1119/1.1450571",
    quote="Ideally, the coefficient of restitution (COR) of a superball is 1.0 in both the vertical and horizontal directions. "
    "The COR for the superball studied was found to be 0.76 in the horizontal direction, and the corresponding COR for a "
    "tennis ball was found to vary from −0.51 to +0.24 depending on the incident angle and the coefficient of sliding "
    "friction.",
)
_TANGENTIAL = Source(
    cite=_TENNIS_CITE,
    url=_TENNIS,
    quote="One can also consider a tangential coefficient of restitution, ex, defined in terms of the x component of the "
    "velocity of the ball’s contact point, Vx. One takes ex to be the negative ratio of Vx after the bounce to that before "
    "the bounce.",
)
_TWICE = Source(
    cite=_TENNIS_CITE,
    url=_TENNIS,
    quote="A perfectly elastic ball, if it existed, would have ex = ey = 1, and it would spin twice as fast after bouncing as "
    "a ball with ey = 1 and ex = 0. A SuperBall is impressively, if not perfectly, elastic.",
)
_BILLIARD = Source(
    cite="C. Cox, R. Feres, B. Zhao, “Rolling systems and their billiard limits”, arXiv:2009.05890, §1 and §2.1",
    url="https://arxiv.org/abs/2009.05890",
    quote="the celebrated physicist Richard Garwin uses the no-slip model to explain the odd bouncing behavior of a Wham-O "
    "Super Ball© thrown under a table. … cβ := cos β := (1 − γ²)/(1 + γ²), sβ := sin β := 2γ/(1 + γ²). … The orthogonal "
    "transformation involving ū and W given by (3) is the characteristic exchange of linear and angular velocities of no-slip "
    "collisions.",
)
_SPHERE = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Solid sphere (ball) of radius r and mass m. I = 2/5 m r²",
)
_GARWIN = Source(
    cite="R. L. Garwin, “Kinematics of an Ultraelastic Rough Ball”, American Journal of Physics 37, 88 (1969), abstract at IBM "
    "Research",
    url="https://research.ibm.com/publications/kinematics-of-an-ultraelastic-rough-ball",
    quote="A rough ball which conserves kinetic energy exhibits unexpected behavior after a single bounce and bizarre "
    "behavior after three bounces against parallel surfaces. … The analysis is most strikingly illustrated by the fact that "
    "the ball returns to the hand after three collisions with the floor, the underside of a table, and the floor.",
)
_KNERR = Source(
    cite="Wikipedia, “Super Ball”, §History",
    url="https://en.wikipedia.org/wiki/Super_Ball",
    quote="Wham-O executive vice-president Richard P. Knerr knew that fads are short-lived. “Each Super Ball bounce is 92% as "
    "high as the last,” he once said.",
)

_PAGE = engine.Throw()
_IDEAL = engine.Throw(grip=1.0, lift=1.0)


def _setting(throw: engine.Throw) -> dict[str, float | str]:
    return {
        "speed_m_s": throw.speed_m_s,
        "angle_deg": throw.angle_deg,
        "spin_s": throw.spin_s,
        "grip": throw.grip,
        "lift": throw.lift,
    }


def _turned() -> float:
    """What the first bounce makes of the lowest point's speed, reversed: the floor touches the ball from below."""
    before, after = engine.flight(_PAGE)[0][:2]
    return -(after.v_m_s - after.edge_m_s) / (before.v_m_s - before.edge_m_s)


def _rebound() -> float:
    """How high the first bounce would carry the ball, over the height that gives the speed it came down with."""
    before, after = engine.flight(_PAGE)[0][:2]
    arriving = before.up_m_s - engine.GRAVITY * (after.t_s - before.t_s)
    return (after.up_m_s / arriving) ** 2


def _spin_ratio() -> float:
    """The spin after the first bounce, the perfectly elastic ball's over that of one that leaves rolling."""
    rolling = engine.flight(engine.Throw(grip=0.0, lift=1.0))[0][1]
    return engine.flight(_IDEAL)[0][1].edge_m_s / rolling.edge_m_s


def _mapped() -> float:
    """The source's map twice, floor and table: ``ū′ = cβ·ū + sβ·W``, ``W′ = sβ·ū − cβ·W``, ``γ² = 2/5`` for a solid ball. ``W`` is
    the spin along the normal, which points the other way under the table, so ``W`` changes its sign between the two."""
    c, s = (1 - 2 / 5) / (1 + 2 / 5), 2 * math.sqrt(2 / 5) / (1 + 2 / 5)
    u, w = c, s
    return c * u + s * -w


def _by_the_laws() -> float:
    """Floor, table, floor: at each the ball keeps ``v + side·(2/5)·e`` and ``v² + (2/5)·e²`` (``e`` the edge's speed). A line
    and an ellipse meet in two points, the state before and the one after: Vieta gives the second."""
    share, v, e = 2 / 5, 1.0, 0.0
    for side in (1, -1, 1):
        kept = v + side * share * e
        # v = kept − side·share·e in the energy: (share² + share)·e² − 2·side·kept·share·e + … = 0, the roots' sum:
        e = 2 * side * kept / (1 + share) - e
        v = kept - side * share * e
    return v


CASES: tuple[Case, ...] = (
    Case(
        key="grip",
        unit="",
        # The abstract's 0.76.
        expected=lambda: 0.76,
        measured=_turned,
        tolerance=1e-9,
        sources=(_MEASURED, _TANGENTIAL),
        setting=_setting(_PAGE),
    ),
    Case(
        key="twice",
        unit="",
        # "twice as fast"
        expected=lambda: 2.0,
        measured=_spin_ratio,
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=_setting(_IDEAL),
    ),
    Case(
        key="billiard",
        unit="",
        # cβ = 3/7, sβ² = 40/49: 9/49 − 40/49 = −31/49 = −0.633.
        expected=_mapped,
        measured=lambda: engine.flight(_IDEAL)[0][2].v_m_s / engine.flight(_IDEAL)[0][0].v_m_s,
        tolerance=1e-9,
        sources=(_BILLIARD, _SPHERE),
        setting=_setting(_IDEAL),
    ),
    Case(
        key="energy",
        unit="",
        # All of it.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_IDEAL).kept,
        tolerance=1e-9,
        sources=(_GARWIN,),
        setting=_setting(_IDEAL),
    ),
    Case(
        key="height",
        unit="",
        # 92 %; the height goes with the square of the speed upwards.
        expected=lambda: 0.92,
        measured=_rebound,
        # The page's e_y is √0.92 = 0.9592 rounded to 0.96, whose square is 0.9216.
        tolerance=0.002,
        sources=(_KNERR,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="third",
        unit="",
        # −333/343 = −0.971.
        expected=_by_the_laws,
        measured=lambda: engine.figures(_IDEAL).along,
        tolerance=1e-9,
        sources=(_GARWIN, _SPHERE),
        derived=True,
        setting=_setting(_IDEAL),
    ),
)
