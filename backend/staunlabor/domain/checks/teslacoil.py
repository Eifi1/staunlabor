"""The coil that throws sparks, checked: Burnett's worked example, the energy in the capacitor and the voltage it would
give above; the lower of the two frequencies of a coil of his; the coupling at which the higher frequency is twice the
lower, from the 500 kV pulser of the Paul Scherrer Institute; Drude's highest voltage of 1904 with losses in both
circuits, which the page works out by following the swings; and what is left of the voltage out of tune (derived).

Expected values are the sources' own figures or their formulas worked by hand.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tesla_coil as engine

_B_URL = "https://richieburnett.co.uk/operation.html"
_B2_URL = "https://richieburnett.co.uk/operatn2.html"
_W_URL = "https://en.wikipedia.org/wiki/Tesla_coil"

_ENERGY = Source(
    cite="R. Burnett, “Operation of the Tesla coil”",
    url=_B_URL,
    quote="If, for example, the primary capacitor is 47nF and it is charged to 20kV then the stored energy can be "
    "calculated. Ep = 0.5 x 47n x (20000)² = 9.4 Joules",
)
_VOLTS = Source(
    cite="R. Burnett, “Operation of the Tesla coil”",
    url=_B_URL,
    quote="Cs is typically around 25pF. If it contains 9.4 Joules of energy when the energy transfer is complete, we can "
    "calculate the voltage: Es = 0.5 x 25p x Vs² = 9.4 Vs² = 9.4 / (0.5 x 25p) Vs = 867 kV",
)
_GAIN = Source(
    cite="Wikipedia, “Tesla coil”, § Output voltage",
    url=_W_URL,
    quote="V_2 = V_1 √(C_1 / C_2) = V_1 √(L_2 / L_1)",
)
_PEAKS = Source(
    cite="R. Burnett, “Tesla coil operation continued”, Frequency splitting",
    url=_B2_URL,
    quote="In practice the frequency spectrum consists of two resonant peaks, one at 209kHz and one at 230kHz.",
)
_ALONE = Source(
    cite="R. Burnett, “Tesla coil operation continued”, Frequency splitting",
    url=_B2_URL,
    quote="The natural resonant frequency of each of the primary and secondary circuits is 218.7 kHz when they are "
    "physically separated.",
)
_TWICE = Source(
    cite="M. Paraliev, C. Gough, S. Ivkovic, “Tesla transformer based 500 kV pulser for low emittance test stand at Paul "
    "Scherrer Institute” (2011), eqs. (1) and (2)",
    url="https://arxiv.org/abs/1109.3081",
    quote="coupled system resonances should be tuned to the first and second harmonic of the output oscillation, or: "
    "2ω1 = ω2 (2) Solving this equation coupling factor K should be equal to 0.6.",
)
_DRUDE = Source(
    cite="P. Drude, “Of inductive excitation of two electric resonant circuits with application to measurement of "
    "oscillation periods and damping, Tesla coils, and wireless telegraphy”, Annalen der Physik 13 (1904), p. 550, "
    "translated in arXiv:1303.1588",
    url="https://arxiv.org/abs/1303.1588",
    quote="For the coupling of k′ = 0.6 and γ1 + γ2 /2 = 0.15, it is 2ϱ̄ = 1.74, i.e. it is 13 percent less than the "
    "value 2ϱ̄ = 2, which would occur for vanishing damping.",
)
_INCOMPLETE = Source(
    cite="R. Burnett, “Tesla coil operation continued”, The importance of good quenching",
    url=_B2_URL,
    quote="If the primary and secondary circuits are not tuned to exactly the same frequency the energy transfer is "
    "incomplete, and the primary current envelope does not fall to zero.",
)

#: Drude's mean decrement is 0.15 a swing; the second circuit loses 1 %, the first the rest of twice that.
_DRUDE_LOSS_PCT = 100 * (1 - math.exp(-(0.30 + math.log(1 - 0.01))))


def _beat(tuning: float, k: float) -> float:
    """Twice the size of each of the two swings the second circuit is made of, from the roots of the equation for ω²
    (the second circuit's own ω as 1)."""
    a = (1 + tuning) ** 2
    half = (a + 1) / (2 * (1 - k * k))
    apart = 2 * math.sqrt(half * half - a / (1 - k * k))
    return 2 * k * (1 + tuning) / ((1 - k * k) * apart)


_PAGE = engine.Build()
_STRONG = engine.Build(coupling=0.6)
_LOSSY = engine.Build(coupling=0.6, loss_pct=_DRUDE_LOSS_PCT)
_SLOW = engine.Build(tuning_pct=-10.0)


def _twice() -> float:
    f = engine.figures(_STRONG)
    return f.high_khz / f.low_khz


def _setting(build: engine.Build) -> dict[str, float | str]:
    return dict(asdict(build))


CASES: tuple[Case, ...] = (
    Case(
        key="joules",
        unit="J",
        expected=lambda: 9.4,
        measured=lambda: engine.figures(_PAGE).joules,
        tolerance=1e-9,
        sources=(_ENERGY,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="volts",
        unit="kV",
        expected=lambda: 867.0,
        measured=lambda: engine.figures(_PAGE).ideal_kv,
        # The source's three digits.
        tolerance=6e-4,
        sources=(_VOLTS, _GAIN),
        setting=_setting(_PAGE),
    ),
    Case(
        key="split",
        unit="kHz",
        expected=lambda: 209.0,
        measured=lambda: engine.figures(_PAGE).low_khz,
        # The source's three digits.
        tolerance=2.4e-3,
        sources=(_PEAKS, _ALONE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="twice",
        unit="",
        expected=lambda: 2.0,
        measured=_twice,
        tolerance=1e-9,
        sources=(_TWICE,),
        setting=_setting(_STRONG),
    ),
    Case(
        key="drude",
        unit="",
        expected=lambda: 1.74 / 2,
        measured=lambda: engine.run(_LOSSY).peak_kv / engine.figures(_LOSSY).ideal_kv,
        # Drude's three digits, and the losses as he took them: they do not shift the two frequencies.
        tolerance=5e-3,
        sources=(_DRUDE,),
        setting=_setting(_LOSSY),
    ),
    Case(
        key="detuned",
        unit="",
        expected=lambda: _beat(-0.1, 0.1),
        measured=lambda: engine.figures(_SLOW).tuned_share,
        tolerance=1e-9,
        sources=(_INCOMPLETE, _GAIN),
        setting=_setting(_SLOW),
        derived=True,
    ),
)
