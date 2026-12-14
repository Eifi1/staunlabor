"""The bicycle that steers itself, checked: the benchmark's weave and capsize
speeds and one of its eigenvalues against the paper's fourteen-digit table,
one entry of its matrices worked out by hand from the paper's parameters and
formula, the benchmark without its wheels' spin against Kooijman et al.'s
finding that it is then unstable at every speed, and their two-mass-skate
bicycle's least self-stable speed.

The page asks the browser port (``simulate/bicycle.ts``: ``stableBand``,
``modes``, ``matrices``), held to this engine by ``engine-cases.json``; what is
measured here is the engine the port copies. The benchmark paper is quoted
from its authors' preprint with the supplementary material, the 2011 paper
from its authors' version and its supplement, all three as the authors posted
them at TU Delft and as the Internet Archive keeps them (the site's own https
certificate is not for its name); the archived files are byte for byte the
ones the site serves over http.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bicycle as engine

_BENCHMARK_CITE = (
    "J. P. Meijaard, J. M. Papadopoulos, A. Ruina & A. L. Schwab, “Linearized dynamics equations for the balance "
    "and steer of a bicycle: a benchmark and review”, Proc. R. Soc. A 463, 1955–1982 (2007), authors' preprint"
)
_BENCHMARK_URL = "https://web.archive.org/web/20260820045200/http://bicycle.tudelft.nl/schwab/Publications/06PA0459BicyclePaperv45.pdf"
_SCIENCE_CITE = (
    "J. D. G. Kooijman, J. P. Meijaard, J. M. Papadopoulos, A. Ruina & A. L. Schwab, “A bicycle can be self-stable "
    "without gyroscopic or caster effects”, Science 332, 339–342 (2011)"
)

_SPEEDS = Source(
    cite=f"{_BENCHMARK_CITE}, §6(b) and Table 2(a)",
    url=_BENCHMARK_URL,
    quote="At first this motion is unstable but at vw ≈ 4.3 m/s, the weave speed, these eigenvalues cross the "
    "imaginary axis in a Hopf bifurcation (Strogatz, 1994) and this mode becomes stable. At a higher speed the "
    "capsize eigenvalue crosses the origin in a pitchfork bifurcation at vc ≈ 6.0 m/s, the capsize speed, and the "
    "bicycle becomes mildly unstable … Fourteen digit results are presented for benchmark comparisons. … "
    "vw = 4.292 382 536 341 11 … vc = 6.024 262 015 388 37",
)
_TABLE = Source(
    cite=f"{_BENCHMARK_CITE}, Table 2(c)",
    url=_BENCHMARK_URL,
    quote="(c) Real eigenvalues λ. … v [m/s] λcapsize [1/s] λcastering [1/s] … 5 −0.322 866 429 004 09 "
    "−14.078 389 692 798 22",
)
_PARAMETERS = Source(
    cite=f"{_BENCHMARK_CITE}, Table 1",
    url=_BENCHMARK_URL,
    quote="Wheel base w 1.02 m … Steer axis tilt λ π/10 rad … Rear wheel R Radius rR 0.3 m Mass mR 2 kg Mass moments "
    "of inertia (IRxx , IRyy ) (0.0603, 0.12) kg m2 Rear Body and frame assembly B Position centre of mass (xB , zB ) "
    "(0.3, −0.9) m Mass mB 85 kg … Front Handlebar and fork assembly H Position centre of mass (xH , zH ) "
    "(0.9, −0.7) m Mass mH 4 kg … Front wheel F Radius rF 0.35 m Mass mF 3 kg Mass moments of inertia "
    "(IFxx , IFyy ) (0.1405, 0.28) kg m2",
)
_APPENDIX = Source(
    cite=f"{_BENCHMARK_CITE}, Appendix A, Eqs. (A 1), (A 3), (A 18), (A 24) and (6.3)",
    url=_BENCHMARK_URL,
    quote="mT = mR + mB + mH + mF , … zT = (−rR mR + zB mB + zH mH − rF mF )/mT . … SR = IRyy /rR , SF = IFyy /rF , "
    "ST = SR + SF . … K2φφ = 0 , K2φδ = ((ST − mT zT )/w) cos λ, … K2 = 0 76.597 345 895 732 22 0 2.654 315 237 946 04",
)
_NO_GYRO = Source(
    cite=f"{_SCIENCE_CITE}, authors' version",
    url="https://web.archive.org/web/20261204085026/http://bicycle.tudelft.nl/stablebicycle/StableBicyclev34Revised.pdf",
    quote="Using the numerical values from the benchmark example in (6)) and setting the gyroscopic terms to zero we "
    "find here that self-stability is lost (Ch. S6.1, similar to the result of K&S for the Whipple parameters).",
)
_SOM = "https://web.archive.org/web/20260104160657/http://bicycle.tudelft.nl/stablebicycle/1201959SOMtext.pdf"
_NO_GYRO_SOM = Source(
    cite=f"Supporting Online Material for {_SCIENCE_CITE}, Ch. 6 (JBike6's axes) and 6.1, Figure 6.1",
    url=_SOM,
    quote="In JBike6 the x-axis is forward, the y-axis is up, and the z-axis is to the right (looking forward). … "
    "In this first example we just eliminate the gyroscopic term by setting the Izz of the wheels to zero. … "
    "This bicycle is unstable at all forward speeds.",
)
_SKATE = Source(
    cite=f"Supporting Online Material for {_SCIENCE_CITE}, Ch. 7 and Table 7.1",
    url=_SOM,
    quote="The theoretical two-mass-skate (TMS) bicycle has zero trail. It has massless wheels so its dynamics are "
    "equivalent to that of a bicycle with ice skates instead of wheels … Wheel base w 1m Steer axis tilt λs 5◦ "
    "Rear frame assembly B mass mB 10 kg Rear frame assembly B center of mass (xB , zB ) (1.2, −0.4) m Front fork "
    "and handlebar assembly H mass mH 1 kg Front fork and handlebar assembly H center of mass (xH , zH ) "
    "(1.02, −0.2) m … The real parts of all eigenvalues are below zero for the shaded region, for forward speeds "
    "of 2.8 m/s < v < ∞ (Figure 7.2a).",
)

#: The paper's Table 2(a), (c): the weave and capsize speeds, m/s, and the
#: capsize eigenvalue at 5 m/s, 1/s.
_WEAVE_M_S = 4.29238253634111
_CAPSIZE_M_S = 6.02426201538837
_CAPSIZE_AT_5 = -0.32286642900409

#: The supplement's least speed of the skate bicycle, to the tenth it gives.
_SKATE_FROM_M_S = 2.8


def _k2_lean_steer_by_hand() -> float:
    """``K2φδ = ((S_T − m_T·z_T)/w)·cos λ`` from Table 1's numbers, written
    out here rather than taken from the engine's bicycle."""
    s_t = 0.12 / 0.3 + 0.28 / 0.35
    m_t = 2 + 85 + 4 + 3
    z_t = (-0.3 * 2 + -0.9 * 85 + -0.7 * 4 - 0.35 * 3) / m_t
    return (s_t - m_t * z_t) / 1.02 * math.cos(math.pi / 10)


def _band(b: engine.Bicycle) -> engine.Pair:
    band = engine.stable_band(b)
    assert band, "no band of self-stable speeds"
    return band[0]


def _stable_width(b: engine.Bicycle) -> float:
    """How many m/s of the speeds up to 10 m/s the bicycle steers itself at."""
    return sum((hi - lo for lo, hi in engine.stable_band(b)), 0.0)


def _setting(bike: str, speed_m_s: float, spin: float = 1.0, trail_m: float = 0.08) -> dict[str, float | str]:
    """What the page's "Set it up" sets: which bicycle, its speed, whether its
    wheels spin (1) or not (0), its trail."""
    return {"bike": bike, "speed_m_s": speed_m_s, "spin": spin, "trail_m": trail_m}


CASES: tuple[Case, ...] = (
    Case(
        key="weave",
        unit="m/s",
        expected=lambda: _WEAVE_M_S,
        measured=lambda: _band(engine.BENCHMARK)[0],
        # The table's fourteen decimals; the halving's bracket is 10⁻¹⁷ m/s.
        tolerance=1e-12,
        sources=(_SPEEDS, _PARAMETERS),
        setting=_setting("benchmark", 4.4),
    ),
    Case(
        key="capsize",
        unit="m/s",
        expected=lambda: _CAPSIZE_M_S,
        measured=lambda: _band(engine.BENCHMARK)[1],
        tolerance=1e-12,
        sources=(_SPEEDS, _PARAMETERS),
        setting=_setting("benchmark", 6.5),
    ),
    Case(
        key="slowest",
        unit="1/s",
        expected=lambda: _CAPSIZE_AT_5,
        measured=lambda: engine.modes(engine.BENCHMARK, 5.0).capsize,
        tolerance=1e-12,
        sources=(_TABLE, _PARAMETERS),
        setting=_setting("benchmark", 5.0),
    ),
    Case(
        key="matrix",
        unit="kg",
        expected=_k2_lean_steer_by_hand,
        measured=lambda: engine.matrices(engine.BENCHMARK).k2[0][1],
        tolerance=1e-13,
        sources=(_APPENDIX, _PARAMETERS),
        setting=_setting("benchmark", 5.0),
    ),
    Case(
        key="no_spin",
        unit="m/s",
        expected=lambda: 0.0,
        measured=lambda: _stable_width(engine.without_spin(engine.BENCHMARK)),
        # Not one speed: the width must be naught exactly.
        tolerance=0.0,
        sources=(_NO_GYRO, _NO_GYRO_SOM, _PARAMETERS),
        setting=_setting("benchmark", 5.0, spin=0.0),
    ),
    Case(
        key="skate",
        unit="m/s",
        expected=lambda: _SKATE_FROM_M_S,
        measured=lambda: _band(engine.SKATE)[0],
        # The supplement gives a tenth: half of it over 2.8 is 1.8 %.
        tolerance=0.018,
        sources=(_SKATE,),
        setting=_setting("skate", 3.5, trail_m=0.0),
    ),
)
