"""The iodine clock, checked: the waits of two beakers of a printed laboratory report, at 40 and at 30 °C; half the iodide
against the whole; the activation energy against a paper of 1979; and, derived, the factor for ten degrees and the page's
start added up from the two reactions in small steps.

The report's times are each the mean of two runs. At 21 °C its three times are 18 to 22 % shorter than its own line through all
four temperatures gives, so no case takes a time from there, only the ratio of two. The paper's rate constants are not
used: their printed unit (1/min) does not fit the report's (l/(mol·s)); its activation energy does not depend on that.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import iodine_clock as engine

_CITE = (
    "A. Deoudes, “A Kinetics Experiment. The Rate of a Chemical Reaction: A Clock Reaction”, Montgomery College (2010)"
)
_URL = "https://info.montgomerycollege.edu/_documents/resources/writing-in-the-disciplines/andrea-deoudes.pdf"

_WARM = Source(
    cite=f"{_CITE}, table 2, experiment 12 (iodide and persulfate after mixing, M; time, s; temperature, K; rate; k)",
    url=_URL,
    quote="12 0.0421 0.0211 52 313 1.21E-05 1.36E-02",
)
_MILD = Source(
    cite=f"{_CITE}, table 2, experiment 9 (iodide and persulfate after mixing, M; time, s; temperature, K; rate; k)",
    url=_URL,
    quote="9 0.0421 0.0211 107.8 303 5.84E-06 6.57E-03",
)
_HELPER = Source(
    cite=f"{_CITE}, introduction",
    url=_URL,
    quote="the mixture turned blue when all of the S2O3-2 had been consumed. Thus, the concentration of the S2O3-2 could "
    "be measured over a period of time, using the initial concentration of S2O3-2 in the mixture, calculated to be "
    "0.00126M, and the final concentration, 0M.",
)
_PAIR = Source(
    cite=f"{_CITE}, table 2, experiments 1 and 3 (iodide and persulfate after mixing, M; time, s; temperature, K; rate; k)",
    url=_URL,
    quote="1 0.0421 0.0421 75.6 294 8.33E-06 4.70E-03 … 3 0.0211 0.0421 153.9 294 4.09E-06 4.60E-03",
)
_ORDER = Source(
    cite=f"{_CITE}, discussion",
    url=_URL,
    quote="The data demonstrate that if the concentration of one of the reactants is doubled while the other reactant "
    "concentration is held constant, the reaction rate doubles. This is true for both reactants. Thus, it was concluded "
    "that each of the reactants have a reaction order of 1.",
)
_KARACHI = Source(
    cite="M. G. Ahmed, F. Uddin, J. A. Jafri, “Influence of ionic strength on the specific rate constant, energy of "
    "activation, and change of enthalpy of activation of persulphate-iodide reaction”, Pakistan J. Sci. Ind. Res. 22 "
    "(1979) 128, table 3 (ionic strength; activation energy, kJ)",
    url="https://pjsir.org/multidisciplinary-archive/Volume%2022%201979/Issue%203/Article%203%20Vol%2022%20Issue%203%201978.pdf",
    quote="In the absence of added salt 0.215 51.39",
)
_LINE = Source(cite=f"{_CITE}, figure A", url=_URL, quote="y = -6218.4x + 15.583")
_ARRHENIUS = Source(
    cite=f"{_CITE}, introduction",
    url=_URL,
    quote="the Arrhenius equation, k = Ae-Ea/RT, can be used. After taking the natural log of both sides of the equation, "
    "the resulting new equation is lnk = -Ea/RT + lnA.",
)
_TEN = Source(
    cite="Wikipedia, “Arrhenius equation”, §Equation",
    url="https://en.wikipedia.org/wiki/Arrhenius_equation",
    quote="With this equation it can be roughly estimated that the rate of reaction increases by a factor of about 2 to 3 "
    "for every 10 °C rise in temperature",
)
_SCHEME = Source(
    cite="H. Cartwright, “Kinetics of the Persulfate-iodide Clock Reaction”, experiment 5.02, Physical Chemistry Practical "
    "Course, Oxford University (2006)",
    url="https://web.archive.org/web/20130512172450/http://cartwright.chem.ox.ac.uk/tlab/experiments/502.pdf",
    quote="This continues until all the thiosulfate has been consumed, whereupon any further iodine formed in reaction "
    "(R1) has nothing to react with, so begins to appear in the solution.",
)
_STARCH = Source(
    cite="Wikipedia, “Iodine–starch test”, §Starch as an indicator",
    url="https://en.wikipedia.org/wiki/Iodine%E2%80%93starch_test",
    quote="The colour of the starch complex is so deep, that it can be detected visually when the concentration of the "
    "iodine is as low as 20 μM at 20 °C.",
)

#: The report's mixtures, mmol/l, and its line, written out again by hand.
_FULL, _HALF, _T = 42.1, 21.1, 1.26
_LN_A, _SLOPE = 15.583, -6218.4


def _summed_s(steps: int = 20_000) -> float:
    """The page's start by hand: iodine made in small steps ``dx``, each taking ``dx/(k·[S₂O₈²⁻]·[I⁻])``; up to half the
    thiosulfate the iodide stands still, then every step takes two from it, until 0.020 mmol/l are left over."""
    k = math.exp(_LN_A + _SLOPE / 294) / 1000
    dx = _T / 2 / steps
    waiting = math.fsum(dx / (k * (_FULL - (i + 0.5) * dx) * _HALF) for i in range(steps))
    dy = 0.020 / steps
    left = _FULL - _T / 2
    turning = math.fsum(dy / (k * (left - y) * (_HALF - 2 * y)) for y in ((i + 0.5) * dy for i in range(steps)))
    return waiting + turning


def _setting(iodide: float, persulfate: float, kelvin: float) -> dict[str, float | str]:
    return {"iodide": iodide, "persulfate": persulfate, "thiosulfate": _T, "celsius": round(kelvin - 273.15, 2)}


def _shown(iodide: float, persulfate: float, kelvin: float) -> engine.IodineclockFigures:
    return engine.figures(engine.Setup(iodide, persulfate, _T, round(kelvin - 273.15, 2)))


CASES: tuple[Case, ...] = (
    Case(
        key="forty_degrees",
        unit="s",
        expected=lambda: 52.0,
        measured=lambda: _shown(_FULL, _HALF, 313).wait_s,
        # The mean of two runs timed by hand against the line through four: 3.7 %.
        tolerance=0.05,
        sources=(_WARM, _HELPER),
        setting=_setting(_FULL, _HALF, 313),
    ),
    Case(
        key="thirty_degrees",
        unit="s",
        expected=lambda: 107.8,
        measured=lambda: _shown(_FULL, _HALF, 303).wait_s,
        # As above: 3.7 %, the other way.
        tolerance=0.05,
        sources=(_MILD, _HELPER),
        setting=_setting(_FULL, _HALF, 303),
    ),
    Case(
        key="half_iodide",
        unit="",
        # 153.9 s / 75.6 s = 2.036.
        expected=lambda: 153.9 / 75.6,
        measured=lambda: _shown(_HALF, _FULL, 294).ratio,
        # Two times, each the mean of two runs timed by hand: 2.0 %.
        tolerance=0.03,
        sources=(_PAIR, _ORDER),
        setting=_setting(_HALF, _FULL, 294),
    ),
    Case(
        key="energy",
        unit="kJ/mol",
        expected=lambda: 51.39,
        measured=lambda: _shown(_HALF, _FULL, 294).energy_kj,
        # Two laboratories, thirty years apart: 0.6 %.
        tolerance=0.01,
        sources=(_KARACHI,),
        setting=_setting(_HALF, _FULL, 294),
    ),
    Case(
        key="ten_degrees",
        unit="",
        # e^(6218.4·(1/294 − 1/304)) = 2.005.
        expected=lambda: math.exp(-_SLOPE * (1 / 294 - 1 / 304)),
        measured=lambda: _shown(_HALF, _FULL, 294).ten_degrees,
        tolerance=1e-9,
        sources=(_LINE, _ARRHENIUS, _TEN),
        derived=True,
        setting=_setting(_HALF, _FULL, 294),
    ),
    Case(
        key="summed",
        unit="s",
        # 187.16 s until the thiosulfate is gone and 5.99 s to the first blue.
        expected=_summed_s,
        measured=lambda: _shown(_HALF, _FULL, 294).wait_s,
        # The sum's steps against the closed form.
        tolerance=1e-6,
        sources=(_SCHEME, _ORDER, _LINE, _STARCH),
        derived=True,
        setting=_setting(_HALF, _FULL, 294),
    ),
)
