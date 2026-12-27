"""One flash, two beeps, checked: the number seen when eye and ear read rightly, against Zhu et al.'s equation 11
worked by hand; the model without any belief in one event and with full belief, each against a closed form (derived);
and the start's illusion and the one half a second later, against what the same study measured.

The model is the study's own, fitted to these very measurements person by person; the page takes one person with the
mean of everybody's numbers. So the two measured cases show that this shortcut still meets the mean, no more. The
same shortcut misses the opposite illusion (two flashes, one beep: 60 % against 29 % measured), which the page says
and draws, and which is no check case. Nor is the quantity quite the same: people answered "0, 1, or 2", so a wrong
answer may be a nought, which the model does not have; the tiles say so.

Read on 2026-12-25: Zhu et al. (2026) whole, in Europe PMC's open-access copy; Shams, Kamitani and Shimojo (2002),
the authors' own copy; Shams, Ma and Beierholm (2005), the lab's own copy.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sound_induced_flash as engine

_ZHU = (
    "H. Zhu, Y. Zhang, U. Beierholm, L. Shams, “Crossmodal interaction of flashes and beeps across time and number "
    "follows Bayesian causal inference”, Psychonomic Bulletin & Review 33 (2026), "
)
_ZHU_URL = "https://doi.org/10.3758/s13423-026-02857-z"
_COMMON = Source(
    cite=_ZHU + "eq. 11",
    url=_ZHU_URL,
    quote="If the sensations are produced by a common cause, the estimate of s is computed as follows: "
    "ŝ(A,C=1) = ŝ(V,C=1) = (x_A/σ_A² + x_V/σ_V² + μ_p/σ_p²)/(1/σ_A² + 1/σ_V² + 1/σ_p²)",
)
_SEPARATE = Source(
    cite=_ZHU + "eq. 10",
    url=_ZHU_URL,
    quote="if the sensations arise from independent causes, the estimate of each source is computed as follows: "
    "ŝ(V,C=2) = (x_V/σ_V² + μ_p/σ_p²)/(1/σ_V² + 1/σ_p²)",
)
_TABLE = Source(
    cite=_ZHU + "Table 1",
    url=_ZHU_URL,
    quote="0.63 ± 0.07 0.33 ± 0.003 0.62 ± 0.06 1.33 ± 0.24 1.43 ± 0.12",
)
_ACCURACY = Source(
    cite=_ZHU + "Results",
    url=_ZHU_URL,
    quote="in the 1F2B condition, visual accuracy increased substantially from 0.43 at SOA 0 ms to 0.78 at SOA 500 ms.",
)

_START = engine.Trial()
_NEVER = engine.Trial(common=0.0)
_CERTAIN = engine.Trial(common=1.0)
_APART = engine.Trial(delay_ms=500.0)
#: One over the variance: what eye, ear and expectation are worth.
_EYE, _EAR, _EXPECTED = 1 / 0.63**2, 1 / 0.33**2, 1 / 1.33**2


def _setting(t: engine.Trial) -> dict[str, float | str]:
    return {
        "flashes": t.flashes,
        "beeps": t.beeps,
        "delay_ms": t.delay_ms,
        "eye": t.eye,
        "ear": t.ear,
        "common": t.common,
    }


def _beyond(z: float) -> float:
    """The share of a normal distribution more than ``z`` deviations above its middle."""
    return math.erfc(z / math.sqrt(2)) / 2


def _fused() -> float:
    return (_EYE * 1 + _EAR * 2 + _EXPECTED * 1.43) / (_EYE + _EAR + _EXPECTED)


def _by_eye() -> float:
    """The eye's number must be above 1.5 + (1.5 − 1.43)·σ_V²/σ_p² to count as two."""
    return _beyond((1.5 + 0.07 * 0.63**2 / 1.33**2 - 1) / 0.63)


def _surely_one() -> float:
    """The mean of three blurred numbers is itself normal: about the fused number, as wide as eye and ear make it."""
    spread = math.sqrt(_EYE + _EAR) / (_EYE + _EAR + _EXPECTED)
    return _beyond((1.5 - _fused()) / spread)


CASES: tuple[Case, ...] = (
    Case(
        key="fused",
        unit="",
        expected=_fused,
        measured=lambda: engine.figures(_START).fused,
        tolerance=1e-12,
        sources=(_COMMON, _TABLE),
        setting=_setting(_START),
    ),
    Case(
        key="never",
        unit="",
        expected=_by_eye,
        measured=lambda: engine.figures(_NEVER).two,
        # The integral over the eye's number ends six deviations out.
        tolerance=1e-6,
        sources=(_SEPARATE, _TABLE),
        derived=True,
        setting=_setting(_NEVER),
    ),
    Case(
        key="certain",
        unit="",
        expected=_surely_one,
        measured=lambda: engine.figures(_CERTAIN).two,
        # The sum over 17 places is 2.8e-5 off the closed form; over 21 it is 3e-7, over 25 it is 2e-9.
        tolerance=1e-4,
        sources=(_COMMON, _TABLE),
        derived=True,
        setting=_setting(_CERTAIN),
    ),
    Case(
        key="together",
        unit="",
        expected=lambda: engine.MEASURED[1][0],
        measured=lambda: engine.figures(_START).two,
        # 24 people, ten trials each: counting alone leaves √(0.57·0.43/240) = 0.032; twice that is 11 % of 0.57.
        tolerance=0.11,
        sources=(_ACCURACY, _TABLE),
        setting=_setting(_START),
    ),
    Case(
        key="apart",
        unit="",
        expected=lambda: engine.MEASURED[1][1],
        measured=lambda: engine.figures(_APART).two,
        # As above: √(0.22·0.78/240) = 0.027; twice that is 24 % of 0.22.
        tolerance=0.24,
        sources=(_ACCURACY, _TABLE),
        setting=_setting(_APART),
    ),
)
