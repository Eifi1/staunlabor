"""The flea that draws a spring, checked: how long the rabbit flea's shortest push lasts, against the first energetics of the
flea's jump (1967); the hedgehog flea's average range, against the 169 mm of the 2011 measurements; how much of a jump's height
the air leaves, against the spring-gun experiments of 1979; the top of a jump straight up in air, against the closed formula;
what muscles alone can do, against the reckoning for the smallest mantises, which jump without a spring; and the power a flea's push would ask of its
muscles, from the measured speed and time (derived).

The task's references were Wikipedia's; the numbers come from the papers behind them. Of the papers of 1967 and 1979 only the
abstracts were read, the texts are behind a paywall. No source gives the flea's share of jumping muscle: 15 % is the mantis paper's
estimate for mantises. ``mantis`` tests the arithmetic, not the model: the paper worked its power out of the same measured speed and
time, and the push is the model's own two thirds of speed times time.

The page draws the browser port (``simulate/fleajump.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flea_jump as engine

_URL_1967 = (
    "https://journals.biologists.com/jeb/article/47/1/59/21175/The-Jump-of-the-Flea-A-Study-of-the-Energetics-and"
)
_CITE_1967 = "H. C. Bennet-Clark and E. C. A. Lucey, “The Jump of the Flea”, J. Exp. Biol. 47 (1967), 59–76, summary"
_URL_2011 = "https://journals.biologists.com/jeb/article/214/5/836/33598/Biomechanics-of-jumping-in-the-flea"
_CITE_2011 = "G. P. Sutton and M. Burrows, “Biomechanics of jumping in the flea”, J. Exp. Biol. 214 (2011), 836–847"
_URL_1979 = "https://journals.biologists.com/jeb/article/82/1/105/22819/The-Effect-of-Air-Resistance-On-the-Jumping"
_CITE_1979 = (
    "H. C. Bennet-Clark and G. M. Alder, “The Effect of Air Resistance on the Jumping Performance of Insects”, "
    "J. Exp. Biol. 82 (1979), 105–121, summary"
)
_URL_MANTIS = "https://pmc.ncbi.nlm.nih.gov/articles/PMC4958293/"
_CITE_MANTIS = (
    "G. P. Sutton, M. Doroshenko, D. A. Cullen and M. Burrows, “Take-off speed in jumping mantises depends on body size "
    "and a power-limited mechanism”, J. Exp. Biol. 219 (2016), 2127–2136"
)

_PUSH = Source(
    cite=_CITE_1967,
    url=_URL_1967,
    quote="This must be delivered in 0·75−1·0 msec, over a distance of 0·37−0·5 mm.",
)
_RANGE = Source(
    cite=_CITE_2011,
    url=_URL_2011,
    quote="The average jumping range from this take-off velocity, 169 mm (from Eqn 1, at an elevation of 39 deg)",
)
_TIME = Source(
    cite=f"{_CITE_2011}, Results",
    url=_URL_2011,
    quote="The acceleration time was 1.4±0.20 ms for jumps starting with the hind trochantera off the ground",
)
_LEFT = Source(
    cite=_CITE_1979,
    url=_URL_1979,
    quote="Most fleas jump to a height of about 0·1 m with an efficiency of 0·8",
)
_FOUR_TENTHS = Source(
    cite=_CITE_1979,
    url=_URL_1979,
    quote="At a velocity which would propel a larger animal to a height of 1 m, fleas weighing 0·4 mg only reach about 0·4 m.",
)
_PEAK = Source(
    cite="Wikipedia, “Projectile motion”, §Trajectory of a projectile with Newton drag",
    url="https://en.wikipedia.org/wiki/Projectile_motion",
    quote="y_peak ≡ −(1/μ) ln(cos(t_peak/t_f)) = (1/(2μ)) ln(1 + (μ/g) v_y,0²) where v_y,0 is the initial upward velocity at "
    "t=0 and the initial position is y(0)=0.",
)
_MANTIS = Source(
    cite=f"{_CITE_MANTIS}, Discussion",
    url=_URL_MANTIS,
    quote="Second, the acceleration time to take-off increased more than three times from 20.7 ms in first instars to 65.9 ms "
    "in adults. Third, the take-off velocity increased from 0.66 m s−1 in first instars to 1.08 m s−1 in adults.",
)
_MANTIS_POWER = Source(
    cite=f"{_CITE_MANTIS}, Results",
    url=_URL_MANTIS,
    quote="Power density (measured from the kinematics of jumping and based on an estimate that muscles powering jumping make "
    "up 15% of body mass) was not significantly different for larger and smaller mantises (R2=0.05, P=0.12, F=2.4, N=50; Fig. "
    "4B). For example, the mean power density was 68.0 W kg−1 in first instars (N=6)",
)
_POWER = Source(
    cite="Wikipedia, “Power (physics)”, §Average power and instantaneous power",
    url="https://en.wikipedia.org/wiki/Power_(physics)",
    quote="If ΔW is the amount of work performed during a time interval of duration Δt, the average power Pavg over that "
    "period is given by the formula Pavg=ΔW/Δt.",
)

_PAGE = engine.Setup()
#: 0.5 mm in 1 ms, the longer of the source's two pushes, is an even push to 1 m/s; the shorter is set here.
_SHORT = replace(_PAGE, speed_m_s=1.0, push_mm=0.37)
_NO_AIR = replace(_PAGE, air=False)
#: Straight up to 0.1 m in air, 0.4 mg: 0.122 m without air.
_UP = replace(_PAGE, speed_m_s=1.55, angle_deg=90.0, mass_mg=0.4)
_STRAIGHT = replace(_PAGE, angle_deg=90.0)
#: 0.66 m/s at even power over 20.7 ms: a push of two thirds of speed times time, 9.1 mm.
_YOUNG = replace(_PAGE, push_mm=2 / 3 * 0.66 * 20.7, muscle_w_kg=68.0, share=0.15)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "speed_m_s": setup.speed_m_s,
        "push_mm": setup.push_mm,
        "load_ms": setup.load_ms,
        "muscle_w_kg": setup.muscle_w_kg,
        "share": setup.share,
        "angle_deg": setup.angle_deg,
        "mass_mg": setup.mass_mg,
        "air": "on" if setup.air else "off",
    }


def _peak() -> float:
    """The source's formula for the page's flea of 0.7 mg, straight up at 1.3 m/s; ``μ`` from the 0.4 mg flea's."""
    mu = 2.0235 * (0.4 / 0.7) ** (1 / 3)
    return math.log(1 + mu / 9.80665 * 1.3**2) / (2 * mu)


CASES: tuple[Case, ...] = (
    Case(
        key="push_time",
        unit="ms",
        expected=lambda: 0.75,
        measured=lambda: engine.figures(_SHORT).push_ms,
        # The source rounds its lengths and times to two digits: 0.74 against 0.75.
        tolerance=0.02,
        sources=(_PUSH,),
        setting=_setting(_SHORT),
    ),
    Case(
        key="range",
        unit="mm",
        expected=lambda: 169.0,
        measured=lambda: engine.figures(_NO_AIR).spring.range_m * 1000,
        # The source gives whole millimetres.
        tolerance=0.005,
        sources=(_RANGE,),
        setting=_setting(_NO_AIR),
    ),
    Case(
        key="air_left",
        unit="",
        expected=lambda: 0.8,
        measured=lambda: engine.figures(_UP).height_left,
        # "about 0·1 m", "0·8": one digit each. The drag itself is set by the source's other sentence.
        tolerance=0.03,
        sources=(_LEFT, _FOUR_TENTHS),
        setting=_setting(_UP),
    ),
    Case(
        key="straight_up",
        unit="m",
        # ln(1 + 1.679·1.69/9.80665)/(2·1.679) = 0.0757 m.
        expected=_peak,
        measured=lambda: engine.figures(_STRAIGHT).spring.height_m,
        tolerance=1e-6,
        sources=(_PEAK,),
        setting=_setting(_STRAIGHT),
    ),
    Case(
        key="mantis",
        unit="m/s",
        expected=lambda: 0.66,
        measured=lambda: engine.figures(_YOUNG).muscle_m_s,
        # Speed, time and power are each a mean over animals, so they do not fit exactly: 0.653 against 0.66.
        tolerance=0.02,
        sources=(_MANTIS, _MANTIS_POWER),
        setting=_setting(_YOUNG),
    ),
    Case(
        key="power",
        unit="W/kg",
        # 1.3²/2 = 0.845 J/kg of flea in 1.4 ms, on 15 % of its mass: 4024 W for each kilogram of muscle.
        expected=lambda: 1.3**2 / 2 / 1.4e-3 / 0.15,
        measured=lambda: engine.figures(_PAGE).direct_w_kg,
        tolerance=1e-9,
        sources=(_TIME, _POWER, _MANTIS_POWER),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
