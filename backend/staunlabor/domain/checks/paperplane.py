"""The paper plane and its nose weight, checked against the paper its model comes from (Li, Goodwill, Wang and Ristroph 2022: the best
glide ratio they measured, the centre of mass from which a plate only dives) and against Robert Stengel's reckoning of the folded dart
(the slope of its glide, the time of its wave); derived are the clip that brings the centre of mass to a quarter, and the speed of the
dive.

The first two hold the engine to the experiments, not to the model's own coefficients: 0.3 is what they read off their torque
measurements, 3 to 4 what their plates flew in water. The coefficients were fitted to those torques, so `edge` guards the port of the
formula more than the physics; the text on the page says so.
"""

from __future__ import annotations

import math
from collections.abc import Mapping

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import paper_plane as engine

_PAPER = (
    "H. Li, T. Goodwill, Z. J. Wang and L. Ristroph, “Centre of mass location, flight modes, stability and dynamic modelling of gliders”, "
    "Journal of Fluid Mechanics 937, A6 (2022)"
)
_DOI = "https://doi.org/10.1017/jfm.2022.89"
_BEST = Source(
    cite=f"{_PAPER}, § 6.2",
    url=_DOI,
    quote="This optimum occurs near the quarter-chord point ℓ_CE/ℓ = 0.25, and the maximal glide ratios are between 3 and 4.",
)
_EDGE = Source(
    cite=f"{_PAPER}, figure 6",
    url=_DOI,
    quote="The posture α = 180° is always unstable, whereas α = 0° transitions from unstable to stable at a critical ℓ_p/ℓ ≈ 0.3.",
)
_MODES = Source(
    cite=f"{_PAPER}, figure 1",
    url=_DOI,
    quote="(d) Gliding of a paper plane with ℓ_CM/ℓ = 0.24. (e) Diving for ℓ_CM/ℓ = 0.31.",
)
_SHEET = Source(
    cite=f"{_PAPER}, § 6.3",
    url=_DOI,
    quote="standard copy paper of chord length ℓ = 2 in. = 5.1 cm, span 6 in. = 15 cm, the bare paper itself having mass 0.59 g and with "
    "different amount of weight added to the leading edge",
)
_FRICTION = Source(
    cite=f"{_PAPER}, § 5",
    url=_DOI,
    quote="The value C_D^0 = 0.1 is taken from the experiments of Andersen et al. (2005b)",
)
_DART = "R. F. Stengel, “Paper Airplane Simulation”, supplement for Flight Dynamics, Princeton University"
_DART_URL = "https://stengel.mycpanel.princeton.edu/PaperPlane.html"
_SLOPE = Source(
    cite=_DART,
    url=_DART_URL,
    quote="In all cases, angle of attack is fixed at 9.3 deg, yielding the best L/D (5.2) for the configuration. This angle of attack "
    "produces the most shallow equilibrium glide slope (-11 deg) and a constant speed of 3.7 m/s.",
)
_WAVE = Source(
    cite=_DART,
    url=_DART_URL,
    quote="The period of the oscillation is 1.7 sec, and the wave shape is very nearly sinusoidal.",
)


def _setting(clip_g: float) -> Mapping[str, float | str]:
    return {"clip_g": clip_g, "speed_m_s": 2.0, "launch_deg": 0.0}


CASES = (
    Case(
        key="best",
        unit="",
        # "Between 3 and 4": the middle; the tolerance stays inside those ends.
        expected=lambda: 3.5,
        measured=lambda: engine.balance(0.46).ratio,
        tolerance=0.1,
        sources=(_BEST,),
        setting=_setting(0.46),
    ),
    Case(
        key="edge",
        unit="",
        expected=lambda: 0.3,
        # From this clip on the centre of lift no longer comes as far forward as the centre of mass: 0.2991.
        measured=lambda: engine.air(0.0)[2],
        # The paper gives one digit, "about".
        tolerance=0.01,
        sources=(_EDGE, _MODES),
        setting=_setting(0.88),
    ),
    Case(
        key="quarter",
        unit="",
        # Half a chord away, half of the whole mass: a quarter.
        expected=lambda: 0.25,
        measured=lambda: engine.mass_ahead(0.59),
        tolerance=1e-9,
        sources=(_SHEET, _BEST),
        derived=True,
        setting=_setting(0.59),
    ),
    Case(
        key="dive",
        unit="m/s",
        # Weight equal to drag: √(2 · 1.59 g · 9.81 m/s² / (1.2 kg/m³ · 5.08 cm · 15.24 cm · 0.1)) = 5.795 m/s.
        expected=lambda: math.sqrt(2 * 1.59e-3 * 9.81 / (1.2 * 0.0508 * 0.1524 * 0.1)),
        measured=lambda: engine.balance(1.0).speed_m_s,
        # The engine blends attached and torn flow: at 0° a hundredth of the friction is missing, half a hundredth of the speed.
        tolerance=0.006,
        sources=(_FRICTION, _SHEET),
        derived=True,
        setting=_setting(1.0),
    ),
    Case(
        key="slope",
        unit="°",
        expected=lambda: 11.0,
        measured=lambda: engine.slope_deg(5.2),
        # Two digits in the source.
        tolerance=0.02,
        sources=(_SLOPE,),
        setting=_setting(0.5),
    ),
    Case(
        key="wave",
        unit="s",
        expected=lambda: 1.7,
        # The dart's 3.7 m/s: 1.676 s.
        measured=lambda: engine.wave_s(3.7),
        tolerance=0.02,
        sources=(_WAVE, _SLOPE),
        setting=_setting(0.5),
    ),
)
