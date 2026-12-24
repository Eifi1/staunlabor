"""The reel pulled by its thread, checked: how it comes at a flat pull, by the acceleration MIT's 8.01L study guide
works out for a yo-yo of two discs; how it goes at a steep one, by N. Alberding's formula (Simon Fraser
University); the study guide's turning angle for the yo-yo of its problem 10.10, 0.5 cm in 2.5; the pull that
makes the rims slip, found by halving from the same guide's two equations (derived: it says how and writes no
formula); the pull that keeps a reel spinning on the spot on a slick floor at the 53° R. Allain read off his own
film, from his three equations (derived); and the speed after 40 cm, from the hand's work alone (derived).

Read on 2026-12-24. Purdue's demonstration 1J-13 "Large Spool" says the same in words and is quoted once.
Harvard's page on the yo-yo and a report at DTIC refused the request and were not read.

There is no time loop: the page draws the browser port (``simulate/yoyo.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pulled_reel as engine

_CITE_MIT = "MIT 8.01L, study guide, chapter 10 “Motion of a Rigid Body”, solution to problem 10.11"
_URL_MIT = "https://web.mit.edu/8.01L/studyguide/introcm-ch10.pdf"

_MIT_ROLL = Source(
    cite=_CITE_MIT,
    url=_URL_MIT,
    quote="The total mass of the yo-yo is obviously 2M; its moment of inertia about its central axis is MR² (since the "
    "two solid disks each contribute ½MR²). … hence (dividing the second equation by R and adding it to the first) "
    "a = T/(3M) (cos θ − r/R). This is positive for cos θ > r/R (yo-yo will roll to the right) and negative for "
    "cos θ < r/R (yo-yo will roll to the left). If cos θ = r/R, the torque and the horizontal force are both zero and "
    "the yo-yo won't roll at all.",
)
_MIT_SLIP = Source(
    cite=_CITE_MIT,
    url=_URL_MIT,
    quote="We can determine the minimum value of μs needed to ensure that the yo-yo does roll without slipping by "
    "substituting our derived value for a back into the equations to determine F, and then setting this equal to μs N.",
)
_MIT_YOYO = Source(
    cite="MIT 8.01L, study guide, chapter 10 “Motion of a Rigid Body”, problem 10.10",
    url=_URL_MIT,
    quote="A yo-yo consists of two solid disks connected by a central spindle. Each disk has mass M = 20 g and radius "
    "R = 2.5 cm; the central spindle has radius r = 0.5 cm and negligible mass.",
)
_SFU = Source(
    cite="N. Alberding, “Yo-yo Pull”, Physics 120, Simon Fraser University (2013)",
    url="https://sfu.ca/phys/120/1131/Solutions/Yoyo.html",
    quote="a = −F(r₁ − r₂ cos θ)/((c+1) m r₂) … When cos θ is greater than r₁/r₂ then a is positive.",
)
_PURDUE = Source(
    cite="Purdue University, Physics Demos, 1J-13 “Large Spool”",
    url="https://www.physics.purdue.edu/demos/display_page.php?item=1J-13",
    quote="The torque due to T is zero (The direction of T is such that it passes through the contact point). The spool "
    "does not roll. However, with sufficient T, the spool can be made to spin in place.",
)
_ALLAIN = Source(
    cite="R. Allain, “Yo-Yo: Rolling, sliding, pulling”, Dot Physics, ScienceBlogs (27 January 2010)",
    url="https://scienceblogs.com/dotphysics/2010/01/27/yo-yo-rolling-sliding-pulling",
    quote="If you take the video above and analyze it with Tracker Video Analysis, I get that the yo-yo slides at an "
    "angle of about 53 degrees. You should notice that I repeated the experiment with the yo-yo on a different "
    "surface (WebKinz mouse pad) that was much slicker. The angle of the string was still 53 degrees. Since the "
    "coefficient of friction wasn't as much, I didn't have to pull as hard (for constant speed) but it was the same "
    "angle.",
)
_FRICTION = Source(
    cite="Wikipedia, “Friction”, §Dry friction",
    url="https://en.wikipedia.org/wiki/Friction",
    quote="The maximum possible friction force between two surfaces before sliding begins is the product of the "
    "coefficient of static friction and the normal force: F_max = μs Fn.",
)

#: The page's reel, written out again by hand: rims of 10 cm, 1 kg, so two discs of half a kilogram.
_RIM = 0.1
_DISC_KG = 0.5
_WEIGHT_N = 9.81
#: The hub that turns round at Allain's 53°.
_HUB_53 = _RIM * math.cos(math.radians(53))


def _slip_by_halving(angle_deg: float, hub_m: float, grip: float) -> float:
    """The guide's way: ``F = T·cos θ − 2M·a`` with its ``a``, against ``μ·N``; the pull where they are equal."""
    cos, sin = math.cos(math.radians(angle_deg)), math.sin(math.radians(angle_deg))
    low, high = 0.0, _WEIGHT_N
    for _ in range(80):
        pull = (low + high) / 2
        a = pull / (3 * _DISC_KG) * (cos - hub_m / _RIM)
        needed = pull * cos - 2 * _DISC_KG * a
        if needed < grip * (_WEIGHT_N - pull * sin):
            low = pull
        else:
            high = pull
    return low


def _spin_pull() -> float:
    """Allain's three equations on a floor of 0.2: ``T·cos θ = F``, ``N + T·sin θ = m·g``, ``T·r = F·R``."""
    return 0.2 * _WEIGHT_N / (math.cos(math.radians(53)) + 0.2 * math.sin(math.radians(53)))


def _speed_from_work() -> float:
    """The hand draws ``0.4·(1 − ½)`` m of thread with 1 N; the work is the reel's motion, ``½·m·v² + ½·(½·m·R²)·(v/R)²``."""
    work = 1.0 * 0.4 * (1 - 0.5)
    return math.sqrt(work / (0.5 + 0.25))


def _setting(angle_deg: float, hub_m: float = 0.05, pull_n: float = 1.0, grip: float = 0.4) -> dict[str, float | str]:
    return {"angle_deg": angle_deg, "hub_m": hub_m, "pull_n": pull_n, "grip": grip}


def _figures(**setting: float) -> engine.YoyoFigures:
    return engine.figures(engine.Setup(**setting))


CASES: tuple[Case, ...] = (
    Case(
        key="flat",
        unit="m/s²",
        # 2/(3·0.5)·(cos 20° − 0.5) = 0.5863 m/s²: it comes.
        expected=lambda: 2 / (3 * _DISC_KG) * (math.cos(math.radians(20)) - 0.05 / _RIM),
        measured=lambda: _figures(angle_deg=20.0, hub_m=0.05, pull_n=2.0, grip=0.4).accel_m_s2,
        tolerance=1e-9,
        sources=(_MIT_ROLL,),
        setting=_setting(20.0, pull_n=2.0),
    ),
    Case(
        key="steep",
        unit="m/s²",
        # −2·(0.05 − 0.1·cos 80°)/(1.5·1·0.1) = −0.4351 m/s²: it goes.
        expected=lambda: -2 * (0.05 - _RIM * math.cos(math.radians(80))) / ((0.5 + 1) * 1 * _RIM),
        measured=lambda: _figures(angle_deg=80.0, hub_m=0.05, pull_n=2.0, grip=0.4).accel_m_s2,
        tolerance=1e-9,
        sources=(_SFU,),
        setting=_setting(80.0, pull_n=2.0),
    ),
    Case(
        key="turning",
        unit="°",
        # arccos(0.5/2.5) = 78.46°; on the page's 10 cm rims the same shape has a hub of 2 cm.
        expected=lambda: math.degrees(math.acos(0.5 / 2.5)),
        measured=lambda: _figures(angle_deg=78.0, hub_m=0.02, pull_n=1.0, grip=0.4).turning_deg,
        tolerance=1e-9,
        sources=(_MIT_ROLL, _MIT_YOYO, _PURDUE),
        setting=_setting(math.degrees(math.acos(0.2)), hub_m=0.02),
    ),
    Case(
        key="slip",
        unit="N",
        # At 20° and μ = 0.4: 5.01 N.
        expected=lambda: _slip_by_halving(20.0, 0.05, 0.4),
        measured=lambda: _figures(angle_deg=20.0, hub_m=0.05, pull_n=1.0, grip=0.4).slip_pull_n,
        tolerance=1e-9,
        sources=(_MIT_SLIP, _MIT_ROLL, _FRICTION),
        derived=True,
        setting=_setting(20.0),
    ),
    Case(
        key="slick",
        unit="N",
        # 0.2·9.81/(cos 53° + 0.2·sin 53°) = 2.58 N.
        expected=_spin_pull,
        measured=lambda: _figures(angle_deg=53.0, hub_m=_HUB_53, pull_n=1.0, grip=0.2).slip_pull_n,
        tolerance=1e-9,
        sources=(_ALLAIN,),
        derived=True,
        setting=_setting(53.0, hub_m=_HUB_53, grip=0.2),
    ),
    Case(
        key="work",
        unit="m/s",
        # 1 N over 0.2 m is 0.2 J; √(0.2/0.75) = 0.516 m/s.
        expected=_speed_from_work,
        measured=lambda: _figures(angle_deg=0.0, hub_m=0.05, pull_n=1.0, grip=0.4).end_m_s or 0.0,
        tolerance=1e-9,
        sources=(_MIT_ROLL,),
        derived=True,
        setting=_setting(0.0),
    ),
)
