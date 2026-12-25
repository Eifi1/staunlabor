"""The voice on a thread, checked against Onizuka's measurements of 1986: the echo that came back after 37.4 ms, the plucked
wave's 175 m/s, and the share of the sound's energy a metre of thread takes; the air's 6.02 dB for every doubling and the
parabola of a hanging line against Wikipedia; and, put together from them, what the thread gains over the air at 30 m
(derived).

The task named Wikipedia's "Tin can telephone" and "Longitudinal wave" alone. They say that the wave runs along the string and
give no number; Onizuka's paper, open at J-STAGE, has them for paper cups and cotton thread.

The page draws the browser port (``simulate/cupphone.ts``), held to this engine by ``simulate/cases``. The expected values are
the sources' own or worked by hand from them, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import string_telephone as engine

_CITE = (
    "Shiro Onizuka, “An Experimental Consideration on ‘String Telephone’” (糸電話を実験的に考察する, in "
    "Japanese), 日本理科教育学会研究紀要 27 (1), 1986, pp. 69–74"
)
_URL = "https://doi.org/10.11639/formersjst.27.1_69"

_ECHO = Source(
    cite=_CITE + ", § 7-1", url=_URL, quote="往復時間はどちらも 37.4ms と測定された。糸の長さは 60.4m であったので"
)
_PLUCK = Source(
    cite=_CITE + ", § 7-3 (“0.5⁻⁵” is a misprint for 10⁻⁵, which gives his 175)",
    url=_URL,
    quote="横波の理論式は √(T/ρ)（T：張力、ρ：線密度）で与えられる。これにこの実験で求めた値を代入すると、その速さは次のようになる。"
    " v = √(T/ρ) = √(0.2 × 9.8/(6.4 × 0.5⁻⁵)) = 175 (m/s)",
)
_DECAY = Source(
    cite=_CITE + ", § 3-3", url=_URL, quote="ちなみに減衰率 −0.1 dB/m は減衰定数 2.3 × 10⁻² m⁻¹ に対応する。"
)
_READINGS = Source(
    cite=_CITE + ", fig. 8 (read off the drawn curve: 200 g, −6.5 dB)",
    url=_URL,
    quote="低域（100〜800Hz）ではグラフは 100g 重付近にピークをもつ山型となる。",
)
_DOUBLING = Source(
    cite="Wikipedia, “Inverse-square law”, §Sound in a gas",
    url="https://en.wikipedia.org/wiki/Inverse-square_law",
    quote="In acoustics, the sound pressure of a spherical wavefront radiating from a point source decreases by 50% as the "
    "distance r is doubled; measured in dB, the decrease is still 6.02 dB, since dB represents an intensity ratio.",
)
_PARABOLA = Source(
    cite="Wikipedia, “Catenary”, §Suspension bridge curve (the formula written out)",
    url="https://en.wikipedia.org/wiki/Catenary",
    quote="This is solved by simple integration to get y = w/(2T₀)·x² + β and so the cable follows a parabola.",
)

#: The pull of the paper's length runs: the weight of 200 g, N.
_PULL_200 = 0.2 * 9.80665


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's phone, and what the case changes."""
    return {"level_db": 45.0, "length_m": 30.0, "pull_n": 1.0, "thread": "free", **values}


def _echo_ms() -> float:
    there = engine.figures(engine.Phone(length_m=60.4, pull_n=_PULL_200)).thread_ms
    return 2 * (there or math.nan)


def _decay() -> float:
    """The energy's decay constant between 10 and 60 m of thread, 1/m."""
    lost = engine.carry_db(10.0, _PULL_200) - engine.carry_db(60.0, _PULL_200)
    return lost / 10 * math.log(10) / 50


def _gain_db() -> float:
    shown = engine.figures(engine.Phone(pull_n=_PULL_200))
    return (shown.thread_db or math.nan) - shown.air_db


CASES: tuple[Case, ...] = (
    Case(
        key="echo",
        unit="ms",
        expected=lambda: 37.4,
        measured=_echo_ms,
        # The engine takes the paper's rounded 3230 m/s.
        tolerance=1e-3,
        sources=(_ECHO,),
        setting=_setting(length_m=60.4, pull_n=_PULL_200),
    ),
    Case(
        key="pluck",
        unit="m/s",
        expected=lambda: 175.0,
        measured=lambda: engine.pluck_m_s(0.2 * 9.8, 6.4e-5),
        tolerance=1e-3,
        sources=(_PLUCK,),
        setting=_setting(pull_n=_PULL_200),
    ),
    Case(
        key="decay",
        unit="1/m",
        # The paper rounds ln(10)/100 = 0.02303 to two places.
        expected=lambda: 2.3e-2,
        measured=_decay,
        tolerance=2e-3,
        sources=(_DECAY,),
        setting=_setting(length_m=60.0, pull_n=_PULL_200),
    ),
    Case(
        key="doubling",
        unit="dB",
        expected=lambda: 6.02,
        measured=lambda: (
            engine.figures(engine.Phone(length_m=30.0)).air_db - engine.figures(engine.Phone(length_m=60.0)).air_db
        ),
        # The source rounds 6.0206.
        tolerance=2e-4,
        sources=(_DOUBLING,),
        setting=_setting(length_m=60.0),
    ),
    Case(
        key="sag",
        unit="cm",
        # w/(2T)·(L/2)² with w = 0.066 g/m · 9.80665 m/s², L = 30 m, T = 1 N: 7.28 cm.
        expected=lambda: 100 * 6.6e-5 * 9.80665 / 2 * 15**2,
        measured=lambda: 100 * (engine.figures(engine.Phone()).sag_m or math.nan),
        tolerance=1e-9,
        sources=(_PARABOLA,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="gain",
        unit="dB",
        # From 5 cm to 30 m the air takes 20·log₁₀ 600 = 55.56 dB; the cups and 7.5 m of thread 6.5, the other 22.5 m 2.25.
        expected=lambda: 20 * math.log10(600) - 6.5 - 2.25,
        measured=_gain_db,
        tolerance=1e-9,
        sources=(_READINGS, _DECAY, _DOUBLING),
        derived=True,
        setting=_setting(pull_n=_PULL_200),
    ),
)
