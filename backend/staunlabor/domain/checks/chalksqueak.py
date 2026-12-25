"""The squeaking chalk, checked: the pitch against a recorded squeak; the free end's own pitch against the beam's formula; the
speed at which it falls silent and the pitch at a slow stroke against F.-J. Elmer's formulas for a spring and a block; the
whole line of a dragged chalk; and the angle at which a pushed one wedges, from the friction angle (derived).

Elmer's viscous friction ``γ`` is ``2ζ√(κM)`` here. The recorded chalk's free length is not known: 45 mm of its 80 is the
page's choice, so that case shows the right size, no more. Expected values are the sources' numbers and formulas worked by
hand, never the engine's.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chalk_squeak as engine

_ELMER_CITE = "F.-J. Elmer, “Nonlinear dynamics of dry friction”, Journal of Physics A (1997), arXiv chao-dyn/9707004"
_ELMER_URL = "https://arxiv.org/abs/chao-dyn/9707004"

_RECORDED = Source(
    cite="A. Zlokapa, “What is the pitch of squeaking chalk?”, MIT",
    url="https://www.mit.edu/~azlokapa/questions/chalk.html",
    quote="Spectrogram of a new piece of Crayola chalk squeaking on a blackboard, showing a natural resonance frequency of "
    "2 kHz and higher-order harmonics an octave, an octave-and-a-half, and two octaves higher.",
)
_STIFF = Source(
    cite="S. Cavelier, M. Tanzer, F. Barthelat, “Maximizing the strength of calcium sulfate for structural bone grafts”, "
    "Journal of Biomedical Materials Research A (2019), section 3.1",
    url="https://doi.org/10.1002/jbm.a.36873",
    quote="we estimated at about 54% the relative density of the samples (porosity of 46% vol.). These samples had a "
    "flexural strength of 7 ± 1.8 MPa and a modulus of 12 ± 0.8 GPa",
)
_BEAM = Source(
    cite="Wikipedia, “Euler–Bernoulli beam theory”, Example: Cantilevered beam",
    url="https://en.wikipedia.org/wiki/Euler%E2%80%93Bernoulli_beam_theory",
    quote="The first four roots are β₁L = 0.596864π […] The corresponding natural frequencies of vibration are "
    "ω₁ = β₁²√(EI/μ) = (3.5160/L²)·√(EI/μ)",
)
_LIMIT = Source(
    cite=f"{_ELMER_CITE}, eq. (2)",
    url=_ELMER_URL,
    quote="there will be always a critical velocity vc above which stick-slip motion disappears. This is an everyday "
    "experience: Squeaking of doors can be avoided by moving them faster. […] vc = (FS − FK0)/√(2πγ√(κM)) + O(√γ)",
)
_TIMES = Source(
    cite=_ELMER_CITE,
    url=_ELMER_URL,
    quote="Usually the sticking time t_stick = 2(FS − FK)/(κv0) is much larger than the slipping time "
    "t_slip = 2(π − arctan[(FS − FK)v0⁻¹(κM)^(−1/2)])√(M/κ).",
)
_HOPS = Source(
    cite="A. R. Champneys, P. L. Várkonyi, “The Painlevé paradox in contact mechanics”, arXiv 1601.03545 (2016), section 2.3",
    url="https://arxiv.org/abs/1601.03545",
    quote="if the chalk is dragged […] then a uniform straight line is generally seen. However, if the angle is in the first "
    "quadrant and a large force is applied, then the chalk can undergo a series of hops",
)
_ANGLE = Source(
    cite="Wikipedia, “Friction”, Role of angle",
    url="https://en.wikipedia.org/wiki/Friction",
    quote="This is called the angle of friction or friction angle. It is defined as: tan θ = μs",
)

_PAGE = engine.Chalk()
_SLOW = engine.Chalk(speed_m_s=0.05)
_DRAGGED = engine.Chalk(way="dragged", angle_deg=55.0, press_n=8.0)
_STEEP = engine.Chalk(angle_deg=60.0)

# The free 45 mm as a beam, by hand: its mass per metre, its stiffness in bending, and its tip's spring and mass.
_KG_M = 1250 * math.pi * 0.009**2 / 4
_EI = 12e9 * math.pi * 0.009**4 / 64
_OMEGA = 3.5160 / 0.045**2 * math.sqrt(_EI / _KG_M)
_M = _KG_M * 0.045 / 4
_K = _M * _OMEGA**2
#: ``FS − FK`` for a chalk pushed at 45° with 3 N: the board feels 3/(1 − 0.4) N.
_DROP = 0.2 * 3 / (1 - 0.4)


def _setting(c: engine.Chalk) -> dict[str, float | str]:
    return dict(asdict(c))


def _elmer_limit() -> float:
    gamma = 2 * 0.01 * math.sqrt(_K * _M)
    return _DROP / math.sqrt(2 * math.pi * gamma * math.sqrt(_K * _M))


def _elmer_hz(speed: float) -> float:
    stick = 2 * _DROP / (_K * speed)
    slip = 2 * (math.pi - math.atan(_DROP / speed / math.sqrt(_K * _M))) * math.sqrt(_M / _K)
    return 1 / (stick + slip)


CASES: tuple[Case, ...] = (
    Case(
        key="recorded",
        unit="Hz",
        expected=lambda: 2000.0,
        measured=lambda: engine.figures(_PAGE).hz or 0.0,
        # The free length and the stiffness of the recorded chalk are not known: the right size, no more.
        tolerance=0.1,
        sources=(_RECORDED, _STIFF),
        setting=_setting(_PAGE),
    ),
    Case(
        key="own",
        unit="Hz",
        expected=lambda: _OMEGA / (2 * math.pi),
        measured=lambda: engine.figures(_PAGE).own_hz,
        # The source's five digits.
        tolerance=1e-4,
        sources=(_BEAM, _STIFF),
        setting=_setting(_PAGE),
    ),
    Case(
        key="limit",
        unit="m/s",
        expected=_elmer_limit,
        measured=lambda: engine.figures(_PAGE).limit_m_s or 0.0,
        tolerance=1e-4,
        sources=(_LIMIT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="slow",
        unit="Hz",
        expected=lambda: _elmer_hz(0.05),
        measured=lambda: engine.figures(_SLOW).hz or 0.0,
        tolerance=1e-4,
        sources=(_TIMES,),
        setting=_setting(_SLOW),
    ),
    Case(
        key="line",
        unit="",
        # One piece: the line is whole.
        expected=lambda: 1.0,
        measured=lambda: float(len(engine.write(_DRAGGED).touches)),
        tolerance=1e-9,
        sources=(_HOPS,),
        setting=_setting(_DRAGGED),
    ),
    Case(
        key="wedge",
        unit="°",
        expected=lambda: 90 - math.degrees(math.atan(0.6)),
        measured=lambda: engine.figures(_STEEP).wedge_deg,
        tolerance=1e-9,
        sources=(_ANGLE,),
        setting=_setting(_STEEP),
        derived=True,
    ),
)
