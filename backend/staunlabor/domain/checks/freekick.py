"""The free kick round the wall, checked: the drag of the page's kick against the one Bray and Kerwin found in
videos of real free kicks; its lift coefficient against a wind tunnel's; the sideways force against a magazine's
estimate; how long a straight kick flies, against the wind tunnel authors' own simulation; how steep a kick may
be before it meets the bar, against Bray and Kerwin's window (derived); and the circle the force bends the ball
on (derived).

The task's references were written from memory: "Magnus effect" and "Drag crisis" at Wikipedia hold but give no
number for a football, so the coefficients come from Kiratidis and Leinweber (arXiv:1710.02784) and from Carré,
Goodwill and Haake (2005, the authors' version at White Rose). Of Bray and Kerwin's paper only the abstract was
read, at Europe PMC. Carré and others' curved "Kick b" is no case: with their tunnel's drag, which spin hardly
changes, the model needs their 1.4 s; with the drag used here, which grows with spin, that slow kick drops to the
ground before the line.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import curved_kick as engine

_URL_CARRE = "https://eprints.whiterose.ac.uk/11156/1/paper_2.pdf"
_CITE_CARRE = (
    "M. J. Carré, S. R. Goodwill, S. J. Haake, “Understanding the effect of seams on the aerodynamics of an "
    "association football”, Proc. IMechE Part C 219 (2005) 657–666, doi:10.1243/095440605X31463 (authors' version)"
)
_URL_KIRATIDIS = "https://arxiv.org/abs/1710.02784"
_CITE_KIRATIDIS = (
    "A. L. Kiratidis, D. B. Leinweber, “An Aerodynamic Analysis of Recent FIFA World Cup Balls”, arXiv:1710.02784"
)
_CITE_BRAY = (
    "K. Bray, D. G. Kerwin, “Modelling the flight of a soccer ball in a direct free kick”, J. Sports Sci. 21 (2003) "
    "75–85, abstract"
)
_URL_BRAY = "https://doi.org/10.1080/0264041031000070994"

_FILMED = Source(
    cite=_CITE_BRAY,
    url=_URL_BRAY,
    quote="Trajectories derived from the model have been compared with those obtained from detailed video analysis of "
    "experimental kicks. … The drag coefficient varied from 0.25 to 0.30 and the lift coefficient from 0.23 to 0.29.",
)
_WINDOW = Source(
    cite=_CITE_BRAY,
    url=_URL_BRAY,
    quote="For a central free kick some 18.3 m (20 yards) from goal with a conventional wall, and initial speed of "
    "25 m x s(-1), the ball's initial elevation must be constrained between 16.5 degrees and 17.5 degrees and the ball "
    "kicked with almost perfect sidespin.",
)
_GOAL = Source(
    cite="Wikipedia, “Football pitch”, §Goals",
    url="https://en.wikipedia.org/wiki/Football_pitch",
    quote="The inner edges of the posts are regulated to be 8 yards (7.32 m) (wide) apart, and the lower edge of the "
    "crossbar is elevated to 8 feet (2.44 m) above the pitch.",
)
_LIFT = Source(
    cite=f"{_CITE_CARRE}, §7",
    url=_URL_CARRE,
    quote="If the foot impact location was off-set by 80 mm to the right (see Table 1), this would give a launch "
    "velocity of 18.5 m/s and a spin of 10.2 rev/s (64 rad/s), anti-clockwise from above. The initial drag and Magnus "
    "coefficients for this type of kick were calculated to be 0.22 and 0.32 respectively",
)
_STRAIGHT = Source(
    cite=f"{_CITE_CARRE}, §7",
    url=_URL_CARRE,
    quote="a football struck in its centre would have a launch velocity of 26 m/s and a spin of 1.9 rev/s … For "
    "simplicity, the Magnus coefficient here was taken as 0.0 … The three-dimensional trajectory model was used to "
    "simulate this kick if it was taken 18 m away from the goal, 6 m off-set to the right of the centre of the goal, "
    "with a goal being scored in the top left-hand corner … The total time required to score is 0.9 s for Kick a",
)
_FORCE = Source(
    cite="T. Asai, T. Akatsuka, S. Haake, “The physics of football”, Physics World (1998)",
    url="https://physicsworld.com/a/the-physics-of-football/",
    quote="Assuming that the velocity of the ball is 25–30 ms–1 (about 70 mph) and that the spin is about 8–10 "
    "revolutions per second, then the lift force turns out to be about 3.5 N.",
)
_MODEL = Source(
    cite=f"{_CITE_KIRATIDIS}, §2",
    url=_URL_KIRATIDIS,
    quote="For a given ball the drag force is in a direction opposite to the ball's velocity and has magnitude FD = "
    "½ CD(Re, Sp) ρ A v², while the lift force, or Magnus force, is in the direction ω × v and has magnitude FL = "
    "½ CL(Re, Sp) ρ A v².",
)
_FIT = Source(
    cite=f"{_CITE_CARRE}, §4 and Table 2",
    url=_URL_CARRE,
    quote="Mathematical fits were applied to the data to allow a Magnus coefficient for a generic football to be "
    "predicted for any Reynolds number and spin parameter. … Coefficient a: 0.35, b: Re * 0.0000239 … some care should "
    "be taken if extrapolating these fits into regions far away from the values of Reynolds number and spin parameter "
    "tested (i.e., outside the ranges of 90,000 < Re < 290,000 and 0.0 < Sp < 0.5).",
)

_START = engine.Kick()
_HARD_SPUN = engine.Kick(speed_m_s=18.5, spin_rev_s=10.2)
#: Kick a in the place of the page's: from the ball to the corner as their Fig. 8 draws it, 8.9 m across and 18 m on.
_KICK_A = engine.Kick(speed_m_s=26.0, spin_rev_s=0.0, direction_deg=0.0, elevation_deg=16.0, distance_m=20.1, players=0)
#: The steepest of Bray and Kerwin's window, aimed so that it comes down inside the posts.
_STEEPEST = engine.Kick(direction_deg=4.0, elevation_deg=17.5, distance_m=18.3)


def _setting(kick: engine.Kick) -> dict[str, float | str]:
    return dict(asdict(kick))


def _circle_m() -> float:
    """``R = 2·m/(ρ·A·C_L)``, every number written out: force equals mass times ``v²/R``. The Reynolds number of
    25 m/s is above the 290 000 the fit is held at."""
    spin_factor = 0.11 * 2 * math.pi * 8 / 25
    coefficient = 0.35 * (1 - math.exp(-0.0000239 * 290_000 * spin_factor))
    return 2 * 0.43 / (1.225 * math.pi * 0.11**2 * coefficient)


CASES: tuple[Case, ...] = (
    Case(
        key="filmed",
        unit="",
        # The middle of 0.25 to 0.30, and to either end.
        expected=lambda: 0.275,
        measured=lambda: engine.drag_coefficient(_START.speed_m_s, _START.spin_rev_s),
        tolerance=0.1,
        sources=(_FILMED, _MODEL),
        setting=_setting(_START),
    ),
    Case(
        key="tunnel",
        unit="",
        # Two digits are given.
        expected=lambda: 0.32,
        measured=lambda: engine.lift_coefficient(_HARD_SPUN.speed_m_s, _HARD_SPUN.spin_rev_s),
        tolerance=0.02,
        sources=(_LIFT, _FIT),
        setting=_setting(_HARD_SPUN),
    ),
    Case(
        key="force",
        unit="N",
        # "About", for a range of speeds and spins; the page's kick is at its lower end.
        expected=lambda: 3.5,
        measured=lambda: engine.push_n(_START.speed_m_s) * engine.lift_coefficient(_START.speed_m_s, _START.spin_rev_s),
        tolerance=0.2,
        sources=(_FORCE,),
        setting=_setting(_START),
    ),
    Case(
        key="straight",
        unit="s",
        # One digit is given.
        expected=lambda: 0.9,
        measured=lambda: engine.fly(_KICK_A, 0.0).moments[-1].t_s,
        tolerance=0.055,
        sources=(_STRAIGHT,),
        setting=_setting(_KICK_A),
    ),
    Case(
        key="bar",
        unit="m",
        # The window is given to half a degree, which is 15 cm at the goal, 7 % of the height.
        expected=lambda: 2.44 - 0.11,
        measured=lambda: engine.fly(_STEEPEST, _STEEPEST.spin_rev_s).moments[-1].z_m,
        tolerance=0.07,
        sources=(_WINDOW, _GOAL),
        setting=_setting(_STEEPEST),
        derived=True,
    ),
    Case(
        key="circle",
        unit="m",
        expected=_circle_m,
        measured=lambda: (
            engine.BALL_KG
            * _START.speed_m_s**2
            / (engine.push_n(_START.speed_m_s) * engine.lift_coefficient(_START.speed_m_s, _START.spin_rev_s))
        ),
        tolerance=1e-6,
        sources=(_MODEL, _FIT),
        setting=_setting(_START),
        derived=True,
    ),
)
