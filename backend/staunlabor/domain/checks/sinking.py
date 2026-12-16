"""Sinking with closed eyes, checked: what the inner ear feels while the
platform starts, the smallest acceleration it notices, how fast the felt
speed leaks away, and the felt speed as the start ends and as the platform
stops, by hand from the closed forms of a first-order leak.

What the page shows: the figures and the states of its port
(``simulate/sinking.ts``), the engine's ``figures`` and ``state``. The time
constant is measured for the tilt one feels in a sustained sideways
acceleration; that the felt speed leaks with the same one is the step the
``leak`` case gives (Mayne's high-pass, the complement of that low-pass).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G, bisect
from staunlabor.domain.experiments import vestibular as engine

_SPECIFIC = Source(
    cite="Wikipedia, “Specific force”, §Type of acceleration",
    url="https://en.wikipedia.org/wiki/Specific_force",
    quote="Accelerometers on the surface of the Earth measure a constant 9.8 m/s^2 even when they are not "
    "accelerating (that is, when they do not undergo coordinate acceleration). … Accelerometers measure specific "
    'force (proper acceleration), which is the acceleration relative to free-fall, not the "standard" acceleration '
    "that is relative to a coordinate system.",
)
_NESTI_GRAVITY = Source(
    cite="A. Nesti, M. Barnett-Cowan, P. R. MacNeilage, H. H. Bülthoff, “Human sensitivity to vertical "
    "self-motion”, Exp. Brain Res. 232, 303–314 (2014), Introduction",
    url="https://doi.org/10.1007/s00221-013-3741-8",
    quote="The downward force of gravity is equivalent to an upward acceleration that is detected by the otolith "
    "organs of the vestibular system. At rest, the otoliths indicate an upward acceleration at the rate of 9.8 m/s². "
    "But when at rest we do not feel as though we are moving, suggesting that the brain must compensate for "
    "gravity’s constant influence.",
)
_NESTI_THRESHOLD = Source(
    cite="A. Nesti, M. Barnett-Cowan, P. R. MacNeilage, H. H. Bülthoff, “Human sensitivity to vertical "
    "self-motion”, Exp. Brain Res. 232, 303–314 (2014), Results and Methods",
    url="https://doi.org/10.1007/s00221-013-3741-8",
    quote="The absolute detection thresholds obtained with a pedestal acceleration of 0 m/s² were 0.065 m/s² for "
    "upward movements and 0.067 m/s² for downward movements and not significantly different … Accelerations during "
    "each interval were single-cycle sinusoidal profiles with 1 s duration (i.e. 1 Hz, see Fig. 2) with amplitudes "
    "ranging from 0 to 3.3 m/s². … Participants were seated in a chair with a 5-point harness (Fig. 1). They wore "
    "light-proof goggles to eliminate visual information",
)
_BENSON = Source(
    cite="A. J. Benson, M. B. Spencer, J. R. R. Stott, “Thresholds for the detection of the direction of "
    "whole-body, linear movement in the horizontal plane”, Aviat. Space Environ. Med. 57, 1088–1096 (1986), "
    "abstract, as PubMed holds it",
    url="https://pubmed.ncbi.nlm.nih.gov/3790028/",
    quote="Thresholds in the Z body axis (mean 0.154 m X s-2) were significantly higher than thresholds for movement "
    "in the X (mean 0.063 m X s-2) and Y (mean 0.057 m X s-2) body axes.",
)
_CORREIA = Source(
    cite="B. J. Correia Grácio, K. N. de Winkel, E. L. Groen, M. Wentink, J. E. Bos, “The time constant of the "
    "somatogravic illusion”, Exp. Brain Res. 224, 313–321 (2013), abstract",
    url="https://doi.org/10.1007/s00221-012-3313-3",
    quote="Without visual feedback, humans perceive tilt when experiencing a sustained linear acceleration. … Results "
    "showed that the time constant of the somatogravic illusion was on the order of two seconds, in contrast to the "
    "higher time constant found in fixed-radius centrifugation studies.",
)
_BOS_MAYNE = Source(
    cite="J. E. Bos, B. J. Correia Grácio, “Perceived radial translation during centrifugation”, J. Vestib. Res. 25, "
    "119–124 (2015), Introduction",
    url="https://doi.org/10.3233/VES-150555",
    quote="His basic idea was that gravity is constant, at least in an Earth-fixed frame of reference, and this "
    "perceived tilt may be the result of CNS low-pass filtering of otolith afferents. Because linear acceleration "
    "generally is variable, perceived translation may then be the result of high-pass filtering of otolith "
    "afferents, the two perceptions thus showing opposite behavior.",
)
_BOS_INTEGRATION = Source(
    cite="J. E. Bos, B. J. Correia Grácio, “Perceived radial translation during centrifugation”, J. Vestib. Res. 25, "
    "119–124 (2015), Introduction",
    url="https://doi.org/10.3233/VES-150555",
    quote="Path integration then refers to the process that integrates the estimated inertial acceleration component "
    "over time into velocity and position or distance travelled.",
)
_SEIDMAN = Source(
    cite="S. H. Seidman, “Translational motion perception and vestiboocular responses in the absence of "
    "non-inertial cues”, Exp. Brain Res. 184, 13–29 (2008), abstract",
    url="https://doi.org/10.1007/s00221-007-1072-3",
    quote="In the near absence of such cues, perceptual responses, like the LVOR, showed high-pass characteristics.",
)
_ELEVATOR = Source(
    cite="Wikipedia, “Vestibular system”, §Experience from the vestibular system",
    url="https://en.wikipedia.org/wiki/Vestibular_system",
    quote="When the vestibular system is stimulated without any other inputs, one experiences a sense of self-motion. "
    "… A person in an elevator, with essentially constant visual input, will sense they are descending as the "
    "elevator starts to descend.",
)
_VELOCITY = Source(
    cite="Wikipedia, “Motion simulator”, §Simulator operations, Linear movements",
    url="https://en.wikipedia.org/wiki/Motion_simulator",
    quote="In principle, velocity cannot be directly perceived by relative cues alone, like those from the vestibular "
    "system. For such a system, flying in space with some constant velocity is not different from sitting in a "
    "chair. However, changing the velocity is perceived as acceleration, or force acting on the human body.",
)
_DIRECTION = Source(
    cite="G. Melvill Jones, L. R. Young, “Subjective detection of vertical acceleration: a velocity-dependent "
    "response?”, Acta Oto-Laryngol. 85, 45–53 (1978), abstract",
    url="https://doi.org/10.3109/00016487809121422",
    quote="The results also confirmed a previously reported difficulty in the subjective detection of the direction "
    "of vertical movement.",
)

#: The page's platform, written again here: it sinks 0.6 m, starts and brakes
#: at 0.3 m/s², and sinks at most 0.1 m/s.
_DROP_M = 0.6
_ACCEL_M_S2 = 0.3
_TOP_M_S = 0.1
#: Nesti et al.'s threshold for downward movements, and the time constant of
#: two seconds, written again here.
_THRESHOLD_M_S2 = 0.067
_TAU_S = 2.0
#: The steady sinking's time sampled for the leak: one second into it, and a
#: time constant on.
_LEAK_FROM_S = 1.0


def _setting(**more: float) -> dict[str, float | str]:
    return {"drop_m": _DROP_M, "accel_m_s2": _ACCEL_M_S2, "top_m_s": _TOP_M_S, "eyes_open": 0.0, **more}


def _ramp_s() -> float:
    """The start's time: the top speed over the acceleration."""
    return _TOP_M_S / _ACCEL_M_S2


def _steady_s() -> float:
    """The steady sinking's time: the drop less both ramps' ``v²/(2a)``, at the top speed."""
    return (_DROP_M - _TOP_M_S**2 / _ACCEL_M_S2) / _TOP_M_S


def _felt_start() -> float:
    """``a·τ·(1 − e^(−t_a/τ))``: a constant acceleration through the leak, from rest."""
    return _ACCEL_M_S2 * _TAU_S * (1 - math.exp(-_ramp_s() / _TAU_S))


def _felt_stop() -> float:
    """The start's felt speed leaked through the steady sinking and the braking,
    ``e^(−(t_c + t_a)/τ)``, against the braking's own ``a·τ·(1 − e^(−t_a/τ))``."""
    return _felt_start() * (1 - math.exp(-(_steady_s() + _ramp_s()) / _TAU_S))


def _platform(accel_m_s2: float = _ACCEL_M_S2) -> engine.Platform:
    return engine.Platform(drop_m=_DROP_M, accel_m_s2=accel_m_s2, top_m_s=_TOP_M_S)


def _noticed(accel_m_s2: float) -> bool:
    return engine.figures(_platform(accel_m_s2=accel_m_s2)).noticed


def _measured_leak_s() -> float:
    """The engine's felt speed one second into the steady sinking and two on:
    the time it takes to fall by e, ``Δt/ln(v̂₁/v̂₂)``."""
    p = _platform()
    begin = engine.figures(p).ramp_s + _LEAK_FROM_S
    first = engine.state(p, begin).felt_v_m_s
    later = engine.state(p, begin + _TAU_S).felt_v_m_s
    return _TAU_S / math.log(first / later)


CASES: tuple[Case, ...] = (
    Case(
        key="specific_force",
        unit="m/s²",
        # Relative to free fall, the platform starting down at a is a − (−g) = g − a.
        expected=lambda: G - _ACCEL_M_S2,
        measured=lambda: engine.state(_platform(), _ramp_s() / 2).specific_force_m_s2,
        tolerance=1e-12,
        sources=(_SPECIFIC, _NESTI_GRAVITY),
        setting=_setting(),
    ),
    Case(
        key="threshold",
        unit="m/s²",
        expected=lambda: _THRESHOLD_M_S2,
        # The smallest acceleration whose start the engine notices, halved for
        # between a hundredth and a fifth of a metre per second squared.
        measured=lambda: bisect(lambda a: not _noticed(a), 0.01, 0.2, 60),
        tolerance=1e-9,
        sources=(_NESTI_THRESHOLD, _BENSON),
        setting=_setting(accel_m_s2=0.06),
    ),
    Case(
        key="leak",
        unit="s",
        expected=lambda: _TAU_S,
        measured=_measured_leak_s,
        tolerance=1e-9,
        sources=(_CORREIA, _BOS_MAYNE, _SEIDMAN),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="start",
        unit="m/s",
        expected=_felt_start,
        measured=lambda: -engine.figures(_platform()).felt_start_m_s,
        tolerance=1e-12,
        sources=(_ELEVATOR, _BOS_INTEGRATION),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="stop",
        unit="m/s",
        expected=_felt_stop,
        measured=lambda: engine.figures(_platform()).felt_stop_m_s,
        tolerance=1e-12,
        sources=(_VELOCITY, _DIRECTION),
        derived=True,
        setting=_setting(),
    ),
)
