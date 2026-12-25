"""The vibration that comes back, checked: springs in exact proportion, which leave all the energy where it was (Scholarpedia); the energy of the
first arc, against Pace and Campbell's; the second vibration's highest share, against the report's own figure 1; the first return
stepped as in 1955, against the 157 swings Dauxois, Peyrard and Ruffo tell; the return reckoned finely, against Toda's formula; and
the return of half as long a chain, against Pace and Campbell's calculation (derived: their time turned into swings).

Read on 2026-12-25: the report itself (LA-1940, the scan at OSTI, its formulas and figure 1 by eye), T. Dauxois, M. Peyrard and S.
Ruffo (*Eur. J. Phys.* 26, 2005, on arXiv), Dauxois's "a mysterious lady" (arXiv:0801.1590), Dauxois and Ruffo on Scholarpedia and S.
D. Pace and D. K. Campbell (*Chaos* 29, 2019, on arXiv). Tuck and Menzel's paper of 1972, Toda's own and Izrailev and Chirikov's
were not read; they are quoted from these.
"""

from __future__ import annotations

import math
from functools import lru_cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fermi_pasta_ulam as engine

_REPORT = "https://www.osti.gov/servlets/purl/4376203"
_REPORT_CITE = "E. Fermi, J. Pasta, S. Ulam, Studies of Nonlinear Problems, Los Alamos report LA-1940 (1955)"
_DPR = "https://arxiv.org/abs/nlin/0501053"
_DPR_CITE = "T. Dauxois, M. Peyrard, S. Ruffo, The Fermi-Pasta-Ulam “numerical experiment”, Eur. J. Phys. 26 (2005) S3"
_PACE = "https://arxiv.org/abs/1811.00663"
_PACE_CITE = (
    "S. D. Pace, D. K. Campbell, Behavior and breakdown of higher-order Fermi-Pasta-Ulam-Tsingou recurrences (2018)"
)

_EVEN = Source(
    cite="T. Dauxois, S. Ruffo, “Fermi-Pasta-Ulam nonlinear lattice oscillations”, Scholarpedia 3(8):5538 (2008), §The FPU paradox",
    url="https://doi.org/10.4249/scholarpedia.5538",
    quote="A purely linear law for the springs guarantees that energy given to a single 'normal' mode always remains in that mode",
)
_START = Source(
    cite=f"{_PACE_CITE}, §II, eq. (11), and figure 1's caption",
    url=_PACE,
    quote="The past studies on 2oRs all considered fixed amplitude initial conditions qn(0) = A sin(nπ/(N + 1)) and pn(0) = 0, which "
    "correspond to initial energies Eα = A²(N + 1) sin²(π/(2(N + 1))) … N = 15, E = 0.15372, and α = 0.25",
)
_FIGURE = Source(
    cite=f"{_REPORT_CITE}, figure 1 (the first curve starts at 300, the second's top read off at 265)",
    url=_REPORT,
    quote="The quantity plotted is the energy (kinetic plus potential in each of the first five modes). The units for energy are "
    "arbitrary. N = 32; α = 1/4; δt² = 1/8. The initial form of the string was a single sine wave.",
)
_SECOND = Source(
    cite=f"{_REPORT_CITE}, p. 7",
    url=_REPORT,
    quote="For example, mode 2 decides, as it were, to increase rather rapidly at the cost of all other modes and becomes "
    "predominant. At one time, it has more energy than all the others put together!",
)
_BACK = Source(
    cite=f"{_DPR_CITE}, §1",
    url=_DPR,
    quote="To their great surprise, after 157 periods of the mode k = 1, almost all the energy (all but 3%) was back to the lowest "
    "frequency mode",
)
_STEP = Source(
    cite=f"{_REPORT_CITE}, p. 9",
    url=_REPORT,
    quote="The derivatives in time, of course, were replaced for the purpose of numerical work by difference expressions.",
)
_TODA = Source(
    cite=f"{_DPR_CITE}, §4, eq. (5)",
    url=_DPR,
    quote="Introducing the period T1 = 2N of the first mode and the amplitude a of the initial sine wave, he got "
    "TR = 3/(π^(3/2) √2) · N^(3/2)/√(aα) · T1 ≃ 0.76 N^(5/2)/√(aα), which compares well with the first empirical estimate due to Zabusky.",
)
_HALF = Source(
    cite=f"{_PACE_CITE}, figure 1's caption",
    url=_PACE,
    quote="(a) Recurrences (⟨TR⟩ ∼ 1.66 × 10³) and (b) super-recurrences (⟨TSR⟩ ∼ 2.53 × 10⁴) are shown for the α-FPUT lattice "
    "(N = 15, E = 0.15372, and α = 0.25).",
)
_OMEGA = Source(
    cite=f"{_PACE_CITE}, §II, eq. (6)",
    url=_PACE,
    quote="where the normal mode frequencies are ωk = 2 sin(kπ/(2(N + 1)))",
)

_PAGE = engine.Chain()
_MANIAC = engine.Chain(method="maniac")
_EVENLY = engine.Chain(strength=0.0)
_SHORT = engine.Chain(springs=16)


@lru_cache
def _figures(chain: engine.Chain, swings: int) -> engine.FpuFigures:
    return engine.figures(chain, engine.run(chain, swings))


def _setting(chain: engine.Chain, swings: int) -> dict[str, float | str]:
    return {"springs": chain.springs, "strength": chain.strength, "method": chain.method, "swings": swings}


CASES: tuple[Case, ...] = (
    Case(
        key="even",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _figures(_EVENLY, 100).first,
        # Rounding only.
        tolerance=1e-9,
        sources=(_EVEN,),
        setting=_setting(_EVENLY, 100),
    ),
    Case(
        key="start",
        unit="",
        expected=lambda: 0.15372,
        measured=lambda: _figures(_SHORT, 0).energy,
        # The source gives five digits.
        tolerance=4e-5,
        sources=(_START,),
        setting=_setting(_SHORT, 0),
    ),
    Case(
        key="second",
        unit="",
        expected=lambda: 265 / 300,
        measured=lambda: _figures(_MANIAC, 100).second_most,
        # Read off a printed curve, to about 3 of its 300 units.
        tolerance=0.012,
        sources=(_FIGURE, _SECOND),
        setting=_setting(_MANIAC, 100),
    ),
    Case(
        key="maniac",
        unit="",
        expected=lambda: 157.0,
        measured=lambda: _figures(_MANIAC, 170).return_swing or 0.0,
        # Half a swing: the page looks once a swing, and the source tells whole ones.
        tolerance=0.0032,
        sources=(_BACK, _FIGURE, _STEP),
        setting=_setting(_MANIAC, 157),
    ),
    Case(
        key="toda",
        unit="",
        # 3 · 32^1.5 / (π^1.5 · √2 · √0.25) = 137.9.
        expected=lambda: 3 * 32**1.5 / (math.pi**1.5 * math.sqrt(2) * math.sqrt(0.25)),
        measured=lambda: _figures(_PAGE, 160).return_swing or 0.0,
        # An estimate for long chains and a small α: 5.9 % short of the calculation.
        tolerance=0.07,
        sources=(_TODA,),
        setting=_setting(_PAGE, 146),
    ),
    Case(
        key="short",
        unit="",
        # 1660 / (2π / (2 sin(π/32))) = 51.8.
        expected=lambda: 1660 * 2 * math.sin(math.pi / 32) / (2 * math.pi),
        measured=lambda: _figures(_SHORT, 60).return_swing or 0.0,
        # The source's is the mean of many returns, the page's the first, to a whole swing: one swing in 52.
        tolerance=0.02,
        sources=(_HALF, _OMEGA),
        derived=True,
        setting=_setting(_SHORT, 51),
    ),
)
