"""Many notes without a valve, checked: three of the trumpet's own tones against the peaks of the impedance the museum's laboratory measured on the
real instrument and Inria published, the first, the fourth and the eighth; the row 4 : 6 against the whole numbers UNSW names; the eleventh tone, too high for the
scale, against the harmonic series; and the third tone of the bare pipe, derived, by one equation instead of piece by piece.

The task named Wikipedia's "Trumpet", "Brass instrument" and "Natural horn": they have the row in words and no numbers to hold a tube to. The
papers on the trumpet itself (hal-04352706, hal-03848341, hal-03842072) stand behind a bot challenge and were **not read**; the data and the
talk's slides were. The bore is the project's simplified one, which was itself fitted to this measurement, so the three measured cases check this engine's
own sums (pieces, drag, bell's mouth) and not the bore. There is no time loop: the page draws the browser port, held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import natural_trumpet as engine

_CITE_DATA = "Openwind (Inria), examples/Besson_simulations"
_URL_DATA = "https://gitlab.inria.fr/openwind/openwind/-/blob/master/examples/Besson_simulations"


def _measured(row: str) -> Source:
    return Source(
        cite=f"{_CITE_DATA}/Impedances/MEAS_E0925_impedance_mean_20degC_11-03-22.txt: frequency (Hz), real and imaginary part of the "
        "impedance; the row with the greatest size of this peak",
        url=f"{_URL_DATA}/Impedances/MEAS_E0925_impedance_mean_20degC_11-03-22.txt",
        quote=row,
    )


_BORE = Source(
    cite=f"{_CITE_DATA}/geometries/optimized_simplified.txt",
    url=f"{_URL_DATA}/geometries/optimized_simplified.txt",
    quote="Internal geometry of the Besson trumpet E0925 from the “Musée de la Musique - Philharmonie de Paris” obtained by acoustic "
    "optimization by Tobias Van Baarsel from tomography, performed by Elsa Lambert for C2RMF lab, and acoustic measurements performed by "
    "Marguerite Jossic.",
)
_UNSW = Source(
    cite="J. Wolfe, “Brass instrument (lip reed) acoustics: an introduction”, University of New South Wales, “Resonances and pedal notes”",
    url="https://newt.phys.unsw.edu.au/jw/brassacoustics.html",
    quote="The shape of the trumpet is so designed so that the second and all higher resonances have risen so that they have frequencies in the "
    "ratios 2:3:4:5 etc. In other words, the resonances are a complete harmonic series, except for the fundamental. The lowest resonance of "
    "the trumpet is not a member of this series.",
)
_ELEVENTH = Source(
    cite="J. Wolfe, “Brass instrument (lip reed) acoustics: an introduction”, University of New South Wales, “Intonation in the natural "
    "harmonic series”",
    url="https://newt.phys.unsw.edu.au/jw/brassacoustics.html",
    quote="Similarly, the eleventh harmonic is approximately a half sharp fourth on the scale. On baroque trumpets and horns, the player adjusts "
    "the intonation to bring these ‘out of tune’ notes into more familiar scales",
)
_CLOSED = Source(
    cite="J. Wolfe, “Brass instrument (lip reed) acoustics: an introduction”, University of New South Wales, “Resonances and harmonics of "
    "pipes with different shapes”",
    url="https://newt.phys.unsw.edu.au/jw/brassacoustics.html",
    quote="At the other end, the pipe is sealed from the atmosphere by the player's lips … These frequencies are in the ratio 1:3:5:7 etc.",
)
_END = Source(
    cite="Wikipedia, “End correction”",
    url="https://en.wikipedia.org/wiki/End_correction",
    quote="The end correction for ideal cylindrical tubes was calculated to be 0.6133⋅r by Levine and Schwinger.",
)
_DRAG = Source(
    cite="N. Szwarcberg, T. Colinot, C. Vergez, M. Jousserand, arXiv:2601.01981, §2.2.2",
    url="https://arxiv.org/abs/2601.01981",
    quote="G_i(s) = e^(−Γ_i(s)L_i) = λ_i e^(−ε_i √s) e^(−τ_i s), with … ε_i = (α₁L_i/R_i)·√(2ℓ_v/c₀), τ_i = L_i/c₀, where α₁ = 1.044, "
    "α₂ = 1.080, and ℓ_v = 4 · 10⁻⁸ m [Chap. 5.5 of Chaigne and Kergomard (2016)]",
)

#: Written out again by hand: the speed of sound at 20 °C, the pipe's length and radius.
_C = 331.3 * math.sqrt(1 + 20 / 273.15)
_LONG, _RADIUS = 2.085, 0.0057


def _pipe_hz(n: int) -> float:
    """The ``n``-th tone of an even pipe: ``kL + arctan(0.6133·r·k₀) = (2n − 1)·π/2``, by halving."""

    def turned(hz: float) -> float:
        k0 = 2 * math.pi * hz / _C
        k = k0 + 1.044 / _RADIUS * math.sqrt(4e-8 * k0)
        return k * _LONG + math.atan(0.6133 * _RADIUS * k0) - (2 * n - 1) * math.pi / 2

    low, high = 1.0, 2000.0
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (low, middle) if turned(middle) > 0 else (middle, high)
    return low


def _tone(n: int, build: engine.Build = "whole") -> float:
    return engine.figures(engine.Horn(build=build)).resonances_hz[n - 1]


def _setting(lips_hz: float, build: str = "whole") -> dict[str, float | str]:
    """What the page's "Set it up" sets: the tube, nothing put in, and the lips."""
    return {"build": build, "extra_m": 0.0, "lips_hz": lips_hz}


CASES: tuple[Case, ...] = (
    Case(
        key="fourth",
        unit="Hz",
        expected=lambda: 310.1,
        measured=lambda: _tone(4),
        # The measurement has a point every 0.8 Hz and the instrument's own temperature; 1 % is a sixth of a semitone.
        tolerance=0.01,
        sources=(_measured("3.101032e+02 3.288635e+01 6.727898e+00"), _BORE),
        setting=_setting(310.0),
    ),
    Case(
        key="eighth",
        unit="Hz",
        expected=lambda: 626.0,
        measured=lambda: _tone(8),
        tolerance=0.01,
        sources=(_measured("6.259749e+02 4.583592e+01 6.141012e+00"), _BORE),
        setting=_setting(626.0),
    ),
    Case(
        key="first",
        unit="Hz",
        expected=lambda: 49.1,
        measured=lambda: _tone(1),
        # Here a step of the measurement, 0.8 Hz, is 1.6 % by itself.
        tolerance=0.016,
        sources=(_measured("4.913117e+01 5.151283e+01 6.208805e+00"), _UNSW),
        setting=_setting(49.0),
    ),
    Case(
        key="row",
        unit="",
        # 6 : 4 = 1.5; the tube has 1.516.
        expected=lambda: 6 / 4,
        measured=lambda: _tone(6) / _tone(4),
        # The whole numbers are what a maker aims at; 2 % is a third of a semitone.
        tolerance=0.02,
        sources=(_UNSW,),
        setting=_setting(470.0),
    ),
    Case(
        key="eleventh",
        unit="cent",
        # A fourth has 500 cents, half a semitone more is 550.
        expected=lambda: 500 + 50,
        measured=lambda: 1200 * math.log2(_tone(11) / _tone(8)),
        # The source says "approximately": 5 % are 28 cents.
        tolerance=0.05,
        sources=(_ELEVENTH,),
        setting=_setting(863.0),
    ),
    Case(
        key="pipe",
        unit="Hz",
        expected=lambda: _pipe_hz(3),
        measured=lambda: _tone(3, "pipe"),
        # The same pipe by one equation instead of in 90 pieces: rounding and forty halvings only.
        tolerance=1e-9,
        sources=(_CLOSED, _END, _DRAG),
        derived=True,
        setting=_setting(202.0, "pipe"),
    ),
)
