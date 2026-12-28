"""The hoop that comes back, checked: a spinning wheel put down on the floor (its speed once it rolls and the time until then, and
the same speed for a full disc), a ball thrown with backspin, and the way until the floor has used the speed up (all sourced); the
speed the thrown hoop comes home at, from the angular momentum about the point of the floor it touches (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import backspin_hoop as engine

_SINGH = "https://arxiv.org/abs/1602.06637"
_WHEEL = Source(
    cite="C. Singh, “When physical intuition fails”, arXiv:1602.06637, appendix A.1",
    url=_SINGH,
    quote="Since the wheel starts to roll (without slipping) at time t, vf = rωf . Plugging the values of vf and ωf from the "
    "above equations and solving, we obtain t = ω0 r/(2µg). Plugging t in the above equations, vf = ω0 r/2 and ωf = ω0 /2, "
    "independent of µ.",
)
_ANY = Source(
    cite="C. Singh, “When physical intuition fails”, arXiv:1602.06637, appendix A.2, equation (7)",
    url=_SINGH,
    quote="Plugging the value of t in vf and ωf , we find that they are independent of µ: […] vf = ω0 r / (1 + mr²/I)",
)
_PIVOT = Source(
    cite="C. Singh, “When physical intuition fails”, arXiv:1602.06637, appendix A.1",
    url=_SINGH,
    quote="We can invoke the conservation of angular momentum principle about the axis through the point where the wheel "
    "initially touches the ground.",
)
_DISC = Source(
    cite="Wikipedia, “List of moments of inertia”",
    url="https://en.wikipedia.org/wiki/List_of_moments_of_inertia",
    quote="Thin, solid disk of radius r and mass m.",
)
_BALL = Source(
    cite="D. G. Alciatore, The Illustrated Principles of Pool and Billiards, technical proof 4.1, “Distance required for stun "
    "and normal roll to develop” (revised 2/26/2014)",
    url="https://billiards.colostate.edu/technical_proofs/TP_4-1.pdf",
    quote="The final ball speed, after sliding stops and rolling begins, is given by: v' = […] = 5/7⋅v + 2/7⋅R⋅ω",
)
_STOPS = Source(
    cite="R. Nave, HyperPhysics (Georgia State University), “Stopping Distance for Auto”",
    url="https://hyperphysics.gsu.edu/hbase/crstp.html",
    quote="Note that this implies a stopping distance independent of vehicle mass. It also implies a quadrupling of stopping "
    "distance with a doubling of vehicle speed.",
)
_THROWN = Source(
    cite="P. J. Emigh, R. Tumblin, K. Hadley and D. Skinner, “Learning Introductory Physics with Activities”, Oregon State "
    "University, Activity 13.9.1, “The Sliding Hoop”",
    url="https://lipa.physics.oregonstate.edu/sec_slide-hoop.html",
    quote="is thrown to the right with initial speed vi and initial angular speed ωi such that the hoop is spinning backwards "
    "(opposite the direction it would need to spin to roll without slipping).",
)

_PAGE = engine.Throw()
_DOWN = engine.Throw(speed_m_s=0.0)
_DISC_DOWN = engine.Throw(speed_m_s=0.0, inertia=0.5)
_BALL_THROWN = engine.Throw(inertia=0.4)
#: The sources' numbers by hand: 40 cm, two turns a second, standard gravity.
_R, _OMEGA, _MU, _G = 0.4, 4 * math.pi, 0.3, 9.80665


def _setting(throw: engine.Throw) -> dict[str, float | str]:
    return dict(asdict(throw))


CASES: tuple[Case, ...] = (
    Case(
        key="wheel",
        unit="m/s",
        expected=lambda: _OMEGA * _R / 2,
        # The source's wheel runs off the way it turns, which is backwards here.
        measured=lambda: -engine.outcome(_DOWN).roll_m_s,
        tolerance=1e-9,
        sources=(_WHEEL,),
        setting=_setting(_DOWN),
    ),
    Case(
        key="grips",
        unit="s",
        expected=lambda: _OMEGA * _R / (2 * _MU * _G),
        measured=lambda: engine.outcome(_DOWN).grips_s,
        tolerance=1e-9,
        sources=(_WHEEL,),
        setting=_setting(_DOWN),
    ),
    Case(
        key="disc",
        unit="m/s",
        expected=lambda: _OMEGA * _R / (1 + 2),
        measured=lambda: -engine.outcome(_DISC_DOWN).roll_m_s,
        tolerance=1e-9,
        sources=(_ANY, _DISC),
        setting=_setting(_DISC_DOWN),
    ),
    Case(
        key="ball",
        unit="m/s",
        # Backspin is negative in the source.
        expected=lambda: 5 / 7 * 3.0 - 2 / 7 * _R * _OMEGA,
        measured=lambda: engine.outcome(_BALL_THROWN).roll_m_s,
        tolerance=1e-9,
        sources=(_BALL,),
        setting=_setting(_BALL_THROWN),
    ),
    Case(
        key="out",
        unit="m",
        expected=lambda: 3.0**2 / (2 * _MU * _G),
        measured=lambda: engine.outcome(_PAGE).out_m or 0.0,
        tolerance=1e-9,
        sources=(_STOPS,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="home",
        unit="m/s",
        # m·R·v₀ − m·R²·ω₀ = 2·m·R·v about the point of the floor.
        expected=lambda: (3.0 - _R * _OMEGA) / 2,
        measured=lambda: engine.outcome(_PAGE).home_m_s or 0.0,
        tolerance=1e-9,
        sources=(_THROWN, _PIVOT),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
