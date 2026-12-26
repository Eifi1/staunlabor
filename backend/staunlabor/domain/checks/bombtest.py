"""Testing without touching, checked: Elitzur and Vaidman's quarter of dark clicks and half of the photons in the sensor;
their third of the sensors found before they go off; six splitters against Kwiat's formula for a chain; nothing in the way,
where every photon must come to the bright detector; and a chain with a loss against the formula of Kwiat and others
(derived: their rounds are counted otherwise).

Read on 2026-12-26: Elitzur and Vaidman's paper in its arXiv form; Kwiat and others, arXiv:quant-ph/9909083, in full; Kwiat's
page at the University of Illinois; Vaidman, arXiv:quant-ph/0103081; Kwiat, Weinfurter and Zeilinger, "Quantum Seeing in the
Dark", Scientific American, November 1996; Wikipedia's "Elitzur–Vaidman bomb tester" and "Mach–Zehnder interferometer". Not
read: Phys. Rev. Lett. 74, 4763 (1995), which is behind a paywall.

What is measured is what the page shows, :func:`figures`, held to the browser's port by ``simulate/cases``. The engine
steps the photon's two amplitudes from splitter to splitter; the expected values are the sources' closed formulas.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_bomb as engine

_EV = "A. C. Elitzur, L. Vaidman, “Quantum mechanical interaction-free measurements”, Found. Phys. 23, 987 (1993)"
_EV_URL = "https://arxiv.org/abs/hep-th/9305002"
_ZENO = (
    "P. G. Kwiat, A. G. White, J. R. Mitchell, O. Nairz, G. Weihs, H. Weinfurter, A. Zeilinger, “High-efficiency quantum "
    "interrogation measurements via the quantum Zeno effect”, Phys. Rev. Lett. 83, 4725 (1999)"
)
_ZENO_URL = "https://arxiv.org/abs/quant-ph/9909083"

_QUARTERS = Source(
    cite=f"{_EV}, §4",
    url=_EV_URL,
    quote="Thus, if the bomb is good, we have the following probabilities: 1/4 to learn that it is good without destroying "
    "it, 1/2 to explode it, and 1/4 to leave it without getting decisive information.",
)
_THIRD = Source(
    cite=f"{_EV}, §4",
    url=_EV_URL,
    quote="In the latter case we should continue and send the next photon. The probabilities for the next photon are the "
    "same. … The total probability that a good bomb will be found by this method without being destroyed is, then, "
    "Σ 1/4ⁿ = 1/3.",
)
_CHAIN = Source(
    cite="P. G. Kwiat, “Interaction Free Measurements”, University of Illinois, §Other Schemes",
    url="https://physics.illinois.edu/people/Kwiat/interaction-free-measurements",
    quote="As another example, consider a series of connected, perfect Mach-Zehnder interferometers whose beamsplitters' "
    "reflectivities are R=cos²(pi/(2N)) where N is the number of beamsplitters … When an object is placed in the top portion "
    "of the interferometers, however, this inhibits the evolution of the light—it gets “trapped” in the lower half … the "
    "photon will now have a probability P=[cos²(pi/(2N))]^N to emerge at the down port, whereas this probability was 0 "
    "when there was no object.",
)
_EMPTY = Source(
    cite=f"{_EV}, §1",
    url=_EV_URL,
    quote="We can arrange the positions of the beam splitters and the mirrors so that, due to the destructive interference, "
    "no particles are detected by one of the detectors, say D2 (but all are detected by D1).",
)
_LOSS = Source(
    cite=f"{_ZENO}, note 12",
    url=_ZENO_URL,
    quote="As before, η = P(QI)/[P(QI) + P(abs)], where now P(QI) = [T_empty cos²Δθ]^N (T_rec.)^(N−1), "
    "P(abs) = T_obj sin²Δθ [1 − (T_empty T_rec. cos²Δθ)^N]/(1 − T_empty T_rec. cos²Δθ); N is the number of cycles, "
    "Δθ = π/2N, and T_empty, T_obj, and T_rec. are respectively the single-cycle transmission probabilities for the empty "
    "interferometer arm, the arm with the object, and the recycling arm",
)
_MEASURED = Source(
    cite=_ZENO,
    url=_ZENO_URL,
    quote="whereas η → 1 for a large number of lossless cycles, in the presence of loss η reaches a maximum value less than "
    "one before falling again toward zero. … Despite the efficiency reduction due to loss, we were able to observe η’s of up "
    "to 74.4 ± 1.2%. … Our measured η was 72.3 ± 1.1%, implying a raw efficiency of 62.9 ± 1.3%",
)


def _setting(splitters: int, way: str = "sensor", loss_pct: float = 0.0) -> dict[str, float | str]:
    return {"way": way, "splitters": float(splitters), "loss_pct": loss_pct}


def _shown(splitters: int, way: str = "sensor", loss_pct: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Setup(way, splitters, loss_pct))


def _with_loss(splitters: int, kept: float) -> float:
    """The source's ``η`` for a chain of ``splitters``: one round fewer meets the sensor and the loss, and all of them turn."""
    cos2 = math.cos(math.pi / (2 * splitters)) ** 2
    rounds = splitters - 1
    found = (kept * cos2) ** rounds * cos2
    swallowed = (1 - cos2) * (1 - (kept * cos2) ** rounds) / (1 - kept * cos2)
    return found / (found + swallowed)


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="",
        expected=lambda: 1 / 4,
        measured=lambda: _shown(2).dark,
        tolerance=1e-9,
        sources=(_QUARTERS,),
        setting=_setting(2),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 1 / 2,
        measured=lambda: _shown(2).swallowed,
        tolerance=1e-9,
        sources=(_QUARTERS,),
        setting=_setting(2),
    ),
    Case(
        key="third",
        unit="",
        expected=lambda: 1 / 3,
        measured=lambda: _shown(2).efficiency or 0.0,
        tolerance=1e-9,
        sources=(_THIRD,),
        setting=_setting(2),
    ),
    Case(
        key="six",
        unit="",
        # cos¹²(15°) = 0.65967.
        expected=lambda: math.cos(math.radians(15)) ** 12,
        measured=lambda: _shown(6).dark,
        tolerance=1e-9,
        sources=(_CHAIN,),
        setting=_setting(6),
    ),
    Case(
        key="empty",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _shown(6, "empty").bright,
        tolerance=1e-9,
        sources=(_EMPTY, _CHAIN),
        setting=_setting(6, "empty"),
    ),
    Case(
        key="loss",
        unit="",
        # 0.95 kept from splitter to splitter, 32 of them: 0.83488.
        expected=lambda: _with_loss(32, 0.95),
        measured=lambda: _shown(32, loss_pct=5.0).efficiency or 0.0,
        tolerance=1e-9,
        sources=(_LOSS, _MEASURED),
        derived=True,
        setting=_setting(32, loss_pct=5.0),
    ),
)
