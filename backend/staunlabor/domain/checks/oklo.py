"""The reactor in the ore, checked: today's best mixture of uranium and water against the 0.838 of the table Lamoreaux and
Torgerson quote; the same mixture two billion years ago against their "≈ 1.3"; uranium-235's share then against the two
half-lives; the neutrons that follow in the page's seam against their formula worked by hand; the least water and the
last possible time against the same formula solved another way (both derived).

The task named only two Wikipedia articles. Wikipedia's "about 3.1%" at 1.7 billion years does not follow from its own
half-lives (2.9 %; 3.1 % belongs to 1.8 billion), so its 2 billion years are taken. Lamoreaux and Torgerson took the
0.838 from a textbook's table (their reference 4), which was not read here.

No time loop: the page draws the browser port (``simulate/oklo.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import natural_reactor as engine

_CITE_LT = (
    "S. K. Lamoreaux, J. R. Torgerson, “Neutron moderation in the Oklo natural reactor and the time variation of α”, "
)
_CITE_LT += "Phys. Rev. D 69, 121701 (2004), arXiv:nucl-th/0309048v3"
_URL_LT = "https://arxiv.org/abs/nucl-th/0309048v3"

_TODAY = Source(
    cite=_CITE_LT + ", §II",
    url=_URL_LT,
    quote="With the present isotopic ratio of 235U/238U, the maximum k that can be obtained in a homogeneous mixture of "
    "water and natural uranium is k = .838, which occurs where there are 2.43 molecules of water per atom of uranium [4] "
    "(see table 18.1, p. 612). The fractional isotopic abundance of 235U in natural U at present is 0.711%.",
)
_ANCIENT = Source(
    cite=_CITE_LT + ", §II",
    url=_URL_LT,
    quote="Two billion years ago, the relative concentration of 235U was about 3.7% (due to the different lifetimes of 235U "
    "and 238U). This implies that two billion years ago, k ≈ 1.3 for a system with 2.4 H2O molecules/U atom.",
)
_FORMULA = Source(
    cite=_CITE_LT + ", equations 1 and 2",
    url=_URL_LT,
    quote="k ≈ νp ρU xσf235 / (ρU [xσa235 + (1 − x)σa238] + ρH σaH + Σi ρi σai) ≈ 2.47 e^(−.7031(1/fH)^.58) × 580x / "
    "(690x + 2.7(1 − x) + 0.33fH + Σi fi σai) where ν = 2.47 is the number of neutrons released per 235U fission, p is the "
    "resonance escape probability … The total impurity absorption can be parameterized by β = Σi fi σai",
)
_HALF_235 = Source(
    cite="Wikipedia, “Uranium-235”, introduction",
    url="https://en.wikipedia.org/wiki/Uranium-235",
    quote="Uranium-235 has a half-life of 704 million years.",
)
_HALF_238 = Source(
    cite="Wikipedia, “Uranium-238”, introduction",
    url="https://en.wikipedia.org/wiki/Uranium-238",
    quote="The isotope has a half-life of 4.463 billion years (1.408×10^17 s).",
)
_SHARE = Source(
    cite="Wikipedia, “Natural nuclear fission reactor”, §Mechanism, caption of the graph",
    url="https://en.wikipedia.org/wiki/Natural_nuclear_fission_reactor",
    quote="Change of content of Uranium-235 in natural uranium; the content was 3.65% 2 billion years ago.",
)
_ABUNDANCE = Source(
    cite="E. D. Davis, C. R. Gould, E. I. Sharapov, “Oklo reactors and implications for nuclear science”, Int. J. Mod. "
    "Phys. E 23, 1430007 (2014), arXiv:1404.4948, §I",
    url="https://arxiv.org/abs/1404.4948",
    quote="Natural uranium is composed of three isotopes with abundances today of 99.2744% for 238U, 0.7202% for 235U, "
    "and 0.0054% for 234U.",
)

#: The sources' numbers, written out by hand. The share: 137.88 atoms of 238 to one of 235 today, decay constants
#: 0.98485 and 0.155125 per 10⁹ years (as the page ``zircon`` has them).
_X_THEN = 1 / (1 + 137.88 * math.exp(-(0.98485 - 0.155125) * 2.0))
_POISON = 2.0


def _rest(x: float) -> float:
    return 690 * x + 2.7 * (1 - x) + _POISON


def _start() -> float:
    """1.5 molecules of water are 3 atoms of hydrogen: 2.47 · 0.6895 · 21.30/30.93."""
    return 2.47 * math.exp(-0.7031 * (1 / 3) ** 0.58) * 580 * _X_THEN / (_rest(_X_THEN) + 0.33 * 3)


def _least() -> float:
    """``k = 1`` solved for the hydrogen in the escape, put in again and again until it stays."""
    f = 2.0
    for _ in range(200):
        f = (0.7031 / math.log(2.47 * 580 * _X_THEN / (_rest(_X_THEN) + 0.33 * f))) ** (1 / 0.58)
    return f / 2


def _latest() -> float:
    """At the peak all that swallows but the water is ``A = 0.33·f^1.58/(0.7031·0.58) − 0.33·f``; that gives ``x``; then the
    ``f`` is sought at which ``k`` is 1."""

    def share(f: float) -> float:
        return (0.33 * f**1.58 / (0.7031 * 0.58) - 0.33 * f - 2.7 - _POISON) / (690 - 2.7)

    def k(f: float) -> float:
        x = share(f)
        return 2.47 * math.exp(-0.7031 * f**-0.58) * 580 * x / (_rest(x) + 0.33 * f)

    low, high = 6.0, 20.0
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (middle, high) if k(middle) < 1 else (low, middle)
    x = share(high)
    return 1000 * math.log(137.88 * x / (1 - x)) / (0.98485 - 0.155125)


def _at(age: float, water: float, poison: float) -> engine.OkloFigures:
    # The middle of the pulse, when the pores are full.
    return engine.figures(engine.Seam(age, water, poison), 15.0)


def _or_nan(value: float | None) -> float:
    return math.nan if value is None else value


def _setting(age: float, water: float, poison: float) -> dict[str, float | str]:
    return {"age_myr": age, "water": water, "poison_b": poison, "minute": 15.0}


CASES: tuple[Case, ...] = (
    Case(
        key="today",
        unit="",
        expected=lambda: 0.838,
        measured=lambda: _at(0.0, 2.43, 0.0).k,
        # The page's 0.720 % of uranium-235 against the source's 0.711 % is 0.6 %, its fitted formula 0.1 % more.
        tolerance=0.01,
        sources=(_TODAY, _FORMULA),
        setting=_setting(0.0, 2.43, 0.0),
    ),
    Case(
        key="ancient",
        unit="",
        expected=lambda: 1.3,
        measured=lambda: _at(2000.0, 2.4, 0.0).k,
        # "≈ 1.3" has two digits: 1.25 to 1.35 is 4 %.
        tolerance=0.04,
        sources=(_ANCIENT, _FORMULA),
        setting=_setting(2000.0, 2.4, 0.0),
    ),
    Case(
        key="share",
        unit="%",
        # Backwards 235 doubles 2000/704 times, 238 2000/4463 times: 0.7202 · 7.165 to 99.2744 · 1.364 = 3.67 %.
        expected=lambda: 100 / (1 + 99.2744 * 2 ** (2000 / 4463) / (0.7202 * 2 ** (2000 / 704))),
        measured=lambda: 100 * _at(2000.0, 1.5, 2.0).share,
        # The half-lives' last digits and today's ratio.
        tolerance=2e-3,
        sources=(_HALF_235, _HALF_238, _ABUNDANCE, _SHARE),
        setting=_setting(2000.0, 1.5, 2.0),
    ),
    Case(
        key="start",
        unit="",
        expected=_start,
        measured=lambda: _at(2000.0, 1.5, 2.0).k,
        tolerance=1e-9,
        sources=(_FORMULA, _ANCIENT),
        setting=_setting(2000.0, 1.5, 2.0),
    ),
    Case(
        key="least",
        unit="",
        expected=_least,
        measured=lambda: _or_nan(_at(2000.0, 1.5, 2.0).least_water),
        tolerance=1e-9,
        sources=(_FORMULA,),
        derived=True,
        setting=_setting(2000.0, 1.5, 2.0),
    ),
    Case(
        key="latest",
        unit="Ma",
        expected=_latest,
        measured=lambda: _at(900.0, 3.48, 2.0).latest_myr,
        tolerance=1e-9,
        sources=(_FORMULA, _ANCIENT),
        derived=True,
        setting=_setting(900.0, 3.48, 2.0),
    ),
)
