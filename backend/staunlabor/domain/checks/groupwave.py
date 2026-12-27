"""The waves that overtake their group, checked: on deep water the group runs half as fast as a crest, on ripples of
2 mm half as fast again; the one wavelength at which both are alike, and that speed, against Wikipedia's 1.7 cm and
0.23 m/s; the group's speed against the crest's by Rayleigh's rule, worked by differences; and, derived, the marked crest
followed through the drawn group, twice as far as the group gets.

There is no time loop: the page draws the browser port (``simulate/groupwave.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers and formulas, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import group_velocity as engine

_URL_RIPPLE = "https://en.wikipedia.org/wiki/Capillary_wave"

_LAW = Source(
    cite="Wikipedia, “Dispersion (water waves)”, §Surface tension effects",
    url="https://en.wikipedia.org/wiki/Dispersion_(water_waves)",
    quote="In case of gravity–capillary waves, where surface tension affects the waves, the dispersion relation becomes: "
    "ω² = (gk + σ/ρ k³) tanh(kh), with σ the surface tension (in N/m).",
)
_HALF = Source(
    cite="Wikipedia, “Capillary wave”, §Gravity wave regime",
    url=_URL_RIPPLE,
    quote="In this limit, the waves have a group velocity half the phase velocity: following a single wave's crest in a "
    "group one can see the wave appearing at the back of the group, growing and finally disappearing at the front of the "
    "group.",
)
_PHASE = Source(
    cite="Wikipedia, “Dispersion (water waves)”, the table, deep water",
    url="https://en.wikipedia.org/wiki/Dispersion_(water_waves)",
    quote="c_p = λ/T = ω/k … √(g/k) = g/ω = g/(2π) T",
)
_RIPPLES = Source(
    cite="Wikipedia, “Capillary wave”, §Capillary wave regime",
    url=_URL_RIPPLE,
    quote="Shorter (large k) waves (e.g. 2 mm for the water–air interface), which are proper capillary waves, do the "
    "opposite: an individual wave appears at the front of the group, grows when moving towards the group center and "
    "finally disappears at the back of the group. Phase velocity is two thirds of group velocity in this limit.",
)
_ALIKE = Source(
    cite="Wikipedia, “Capillary wave”, §Phase velocity minimum",
    url=_URL_RIPPLE,
    quote="At a certain wavelength, the group velocity equals the phase velocity, and there is no dispersion. … For the "
    "air–water interface, λ_m is found to be 1.7 cm (0.67 in), and c_m is 0.23 m/s (0.75 ft/s).",
)
_RULE = Source(
    cite="Wikipedia, “Group velocity”, §Other expressions",
    url="https://en.wikipedia.org/wiki/Group_velocity",
    quote="v_g = … = v_p − λ ∂v_p/∂λ = v_p + k ∂v_p/∂k.",
)

_LONG = engine.Setup(wave_cm=1000.0)
_SHORT = engine.Setup(wave_cm=0.2)
_BETWEEN = engine.Setup(wave_cm=3.0)
#: The marked crest near the back and near the front of its group, as shares of the run.
_FROM, _TO = 0.36, 0.64


def _phase_cm_s(wave_cm: float) -> float:
    """``c = √(g/k + (σ/ρ)·k)`` for deep water, cm/s: 9.81 m/s², 0.0728 N/m, 998 kg/m³."""
    k = 200 * math.pi / wave_cm
    return 100 * math.sqrt(9.81 / k + 0.0728 / 998 * k)


def _by_rule(wave_cm: float) -> float:
    """``c − λ·dc/dλ``, the slope by a central difference."""
    step = 1e-4 * wave_cm
    slope = (_phase_cm_s(wave_cm + step) - _phase_cm_s(wave_cm - step)) / (2 * step)
    return _phase_cm_s(wave_cm) - wave_cm * slope


def _middle_m(setup: engine.Setup, now_s: float) -> float:
    """Where the drawn group is: the mean place of its outline, looked up over twice the run's way."""
    rows, reach = engine.parts(setup), engine.PATH * engine.figures(setup).group_m
    places = [reach * i / 600 for i in range(-600, 601)]
    heights = [engine.water(setup, rows, x, now_s)[1] for x in places]
    return sum(x * h for x, h in zip(places, heights, strict=True)) / sum(heights)


def _further(setup: engine.Setup) -> float:
    """How many times as far as the drawn group its marked crest gets, from near the back to near the front."""
    run, rows = engine.figures(setup).run_s, engine.parts(setup)
    crest = engine.crest_m(setup, rows, _TO * run) - engine.crest_m(setup, rows, _FROM * run)
    return crest / (_middle_m(setup, _TO * run) - _middle_m(setup, _FROM * run))


def _setting(setup: engine.Setup, share: float = 0.5) -> dict[str, float | str]:
    """What "Set it up" sets: the waves, how many, and the moment as a share of the run."""
    return {"wave_cm": setup.wave_cm, "waves": setup.waves, "share": share}


CASES: tuple[Case, ...] = (
    Case(
        key="half",
        unit="cm/s",
        # Half of √(g·λ/2π) for 10 m: 197.6 cm/s.
        expected=lambda: 100 * math.sqrt(9.81 * 10 / (2 * math.pi)) / 2,
        measured=lambda: engine.figures(_LONG).group_cm_s,
        # The engine has the surface's tension too, six millionths of the speed at this length.
        tolerance=1e-4,
        sources=(_HALF, _PHASE),
        setting=_setting(_LONG),
    ),
    Case(
        key="ripples",
        unit="",
        # The source's two thirds.
        expected=lambda: 2 / 3,
        measured=lambda: engine.figures(_SHORT).ratio,
        # The limit of ever shorter waves; at 2 mm the weight still adds 0.9 %.
        tolerance=0.01,
        sources=(_RIPPLES,),
        setting=_setting(_SHORT),
    ),
    Case(
        key="alike",
        unit="cm",
        # The source's 1.7 cm.
        expected=lambda: 1.7,
        measured=lambda: engine.figures(engine.Setup(wave_cm=1.7)).alike_cm,
        # The source rounds to a tenth of a centimetre.
        tolerance=0.01,
        sources=(_ALIKE,),
        setting=_setting(engine.Setup(wave_cm=1.7)),
    ),
    Case(
        key="slowest",
        unit="cm/s",
        # The source's 0.23 m/s.
        expected=lambda: 23.0,
        measured=lambda: engine.figures(engine.Setup(wave_cm=1.7)).alike_cm_s,
        # The source rounds to a centimetre a second.
        tolerance=0.01,
        sources=(_ALIKE,),
        setting=_setting(engine.Setup(wave_cm=1.7)),
    ),
    Case(
        key="rule",
        unit="cm/s",
        # c − λ·dc/dλ at 3 cm, where weight and tension both count.
        expected=lambda: _by_rule(3.0),
        measured=lambda: engine.figures(_BETWEEN).group_cm_s,
        # The slope is a difference over a ten-thousandth of the wavelength.
        tolerance=1e-6,
        sources=(_RULE, _LAW),
        setting=_setting(_BETWEEN),
    ),
    Case(
        key="through",
        unit="",
        # Twice the speed is twice the way.
        expected=lambda: 2.0,
        measured=lambda: _further(_LONG),
        # Followed in the drawn water: the group's waves are not all equally long, which shifts a crest by a few hundredths of a wave.
        tolerance=0.02,
        sources=(_HALF,),
        derived=True,
        setting=_setting(_LONG, _TO),
    ),
)
