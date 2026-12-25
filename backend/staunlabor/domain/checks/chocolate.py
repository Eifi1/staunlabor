"""Chocolate that snaps, checked: how many of cocoa butter's six forms can last at the working temperature, against the
six melting points printed; the seeds tempering leaves, against the encyclopaedia's 1 to 3 %; what became of melted
chocolate set in the cold and kept four days, against X-ray measurements of just that; and two stretches of the model
where only form V is at work, growing on stirred-in seeds and melting, each against its equation solved by hand
(derived).

The model's rates are chosen, not measured, and the two derived cases check its stepping, not nature. The seeds' share
came out of rates chosen with that range in mind: the case holds the page's start to it, it is no proof. No time in the
mould is held to a source, since none read gives one.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import chocolate_crystals as engine

_CHEN = "https://doi.org/10.1038/s41467-021-25206-1"
_CITE = (
    "J. Chen, S. M. Ghazani, J. A. Stobbs, A. G. Marangoni, “Tempering of cocoa butter and chocolate using minor "
    "lipidic components”, Nature Communications 12, 5018 (2021)"
)
_MELTS = Source(
    cite=f"{_CITE}, Results",
    url=_CHEN,
    quote="Wille and Lutton reported the melting temperatures for Forms I through VI as 17.3, 23.3. 25.5, 27.5, 33.9, "
    "and 36.3 °C, while Lovegren et al. reported lower melting temperatures for the same six polymorphs as 13, 20, 23, "
    "25, 30, and 33.5 °C.",
)
_REHEAT = Source(
    cite="J. A. Stobbs, S. M. Ghazani, M.-E. Donnelly, A. G. Marangoni, “Chocolate Tempering: A Perspective”, "
    "Crystal Growth & Design 25, 2764–2783 (2025), Introduction",
    url="https://doi.org/10.1021/acs.cgd.5c00269",
    quote="Next, the chocolate is gently reheated to just below the melting point of Form V crystals, around 31–32 °C, "
    "to remove any remaining unstable forms primarily Form IV without dissolving/melting the desired form V crystals.",
)
_SEEDS = Source(
    cite="Wikipedia, “Tempered chocolate”, §Outline",
    url="https://en.wikipedia.org/wiki/Tempered_chocolate",
    quote="In tempering, a small amount of fat is crystallized (1–3%) to a specific structure, creating nuclei which "
    "help the rest of the fat crystallize in the correct form.",
)
_TOO_HOT = Source(
    cite="Wikipedia, “Tempered chocolate”, §Outline",
    url="https://en.wikipedia.org/wiki/Tempered_chocolate",
    quote="If there is too much heat however, all the crystals will melt.",
)
_LOGISTIC = Source(
    cite="Wikipedia, “Logistic function”, §In ecology: modeling population growth",
    url="https://en.wikipedia.org/wiki/Logistic_function",
    quote="Letting P represent population size (N is often used in ecology instead) and t represent time, this model "
    "is formalized by the differential equation: dP/dt = rP(1 − P/K), where the constant r defines the growth rate "
    "and K is the carrying capacity.",
)
_DECAY = Source(
    cite="Wikipedia, “Exponential decay”, introduction",
    url="https://en.wikipedia.org/wiki/Exponential_decay",
    quote="A quantity is subject to exponential decay if it decreases at a rate proportional to its current value.",
)
_KEPT = Source(
    cite=f"{_CITE}, caption of Fig. 5",
    url=_CHEN,
    quote="Chocolate samples were molten, blended with the minor components and crystallized at 5 °C for 1 h, followed "
    "by 20 °C for 4 days. The a commercial chocolate, b molten and recrystallized commercial chocolate, … all display "
    "powder X-ray diffraction patterns characteristic of well-tempered β2, triclinic, Form V cocoa butter crystals.",
)

#: Written out again by hand: the melting points, then the model's chosen numbers as the page prints them.
_MELTING_POINTS = (17.3, 23.3, 25.5, 27.5, 33.9, 36.3)
_FIVE = 33.9
_POT_TAU = 2.0
_SETTLE = 20.0


def _degrees_after(start_c: float, bath_c: float, begin: float, end: float) -> float:
    """``∫(33.9 − T) dt`` from minute ``begin`` to ``end``, with ``T = B + (T₀ − B)·e^(−t/2)``."""
    gap = start_c - bath_c
    return (_FIVE - bath_c) * (end - begin) - gap * _POT_TAU * (math.exp(-begin / _POT_TAU) - math.exp(-end / _POT_TAU))


def _grown(share: float, degrees: float) -> float:
    """``dV/dX = (n + V)(1 − V)`` solved, with ``g`` = 0.05 stirred and ``n`` = 10⁻⁶."""
    n = 1e-6
    left = (1 - share) * math.exp(-(1 + n) * 0.05 * degrees)
    return (share + n - n * left) / (share + n + left)


def _seeded_31() -> float:
    """Form V's own start from the moment 33.9 °C is passed, one part in a hundred stirred in after 20 minutes, ten
    minutes more."""
    passed = _POT_TAU * math.log((45 - 31) / (_FIVE - 31))
    own = _grown(0.0, _degrees_after(45, 31, passed, _SETTLE))
    return _grown(own + 0.01 * (1 - own), _degrees_after(45, 31, _SETTLE, _SETTLE + 10))


def _melted_34() -> float:
    """One part in a hundred, ten minutes at just over 34 °C, 2 a minute and degree."""
    return 0.01 * math.exp(2 * _degrees_after(45, 34, _SETTLE, _SETTLE + 10))


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "method": "temper",
        "low_c": 27.0,
        "low_min": 27.0,
        "work_c": 31.0,
        "work_min": 10.0,
        "seed": 0.01,
        "set_c": 18.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="gap",
        unit="",
        # Above 31 °C lie 33.9 and 36.3: two forms can last, and none of the four quick ones.
        expected=lambda: float(sum(melts > 31 for melts in _MELTING_POINTS)),
        measured=lambda: float(engine.figures(engine.Recipe("temper")).lasting),
        # A count.
        tolerance=1e-12,
        sources=(_MELTS, _REHEAT),
        setting=_setting(),
    ),
    Case(
        key="seeds",
        unit="%",
        # The middle of the source's 1 to 3 %.
        expected=lambda: 2.0,
        measured=lambda: 100 * engine.figures(engine.Recipe("temper")).seeds,
        # The source's range: half of its middle either way.
        tolerance=0.5,
        sources=(_SEEDS,),
        setting=_setting(),
    ),
    Case(
        key="grown",
        unit="%",
        expected=lambda: 100 * _seeded_31(),
        measured=lambda: 100 * engine.figures(engine.Recipe("seed")).seeds,
        # Steps of 0.1 minute against the solved equation.
        tolerance=1e-6,
        sources=(_MELTS, _LOGISTIC),
        derived=True,
        setting=_setting(method="seed"),
    ),
    Case(
        key="melted",
        unit="%",
        expected=lambda: 100 * _melted_34(),
        measured=lambda: 100 * engine.figures(engine.Recipe("seed", work_c=34.0)).seeds,
        # Steps of 0.1 minute against the solved equation.
        tolerance=1e-6,
        sources=(_TOO_HOT, _DECAY),
        derived=True,
        setting=_setting(method="seed", work_c=34.0),
    ),
    Case(
        key="four_days",
        unit="%",
        # Every sample showed form V alone.
        expected=lambda: 100.0,
        measured=lambda: 100 * engine.figures(engine.Recipe("none", set_c=5.0)).five_kept,
        # What turns within a day is not all through after four: e⁻⁴ is 1.8 %.
        tolerance=0.02,
        sources=(_KEPT,),
        setting=_setting(method="none", set_c=5.0),
    ),
)
