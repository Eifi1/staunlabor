"""Looking keeps it still, checked: the share that changes with 8 and with 64 looks against the
simplified column of Itano and others' table; with looks as long as theirs, 16 of them against the
column they worked out and 8 against what they observed; the share never once found changed, and
the full turn, both against the formula in another shape (derived).

Read on 2026-12-25: Itano, Heinzen, Bollinger and Wineland, Phys. Rev. A 41, 2295 (1990), in full,
and Itano's own look back, arXiv:quant-ph/0612187. Not read: Misra and Sudarshan's paper of 1977 and
Cook's of 1988, which both name.

What is measured is what the page shows, :func:`figures`, held to the browser's port by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_zeno as engine

_CITE = (
    "W. M. Itano, D. J. Heinzen, J. J. Bollinger, D. J. Wineland, “Quantum Zeno effect”, Phys. Rev. A 41, 2295 (1990)"
)
_URL = "https://doi.org/10.1103/PhysRevA.41.2295"

_TABLE_CAPTION = (
    "Predicted and observed values of the 1 → 2 and 2 → 1 transition probabilities for different values of the number of "
    "measurement pulses n. The uncertainties of the observed transition probabilities are about 0.02. The second column "
    "shows the transition probabilities that result from a simplified calculation, in which the measurement pulses are "
    "assumed to have zero duration and in which optical pumping is neglected."
)
_TABLE = Source(cite=f"{_CITE}, table I", url=_URL, quote=_TABLE_CAPTION)
_PULSES = Source(
    cite=f"{_CITE}, §III",
    url=_URL,
    quote="During the rf pulse, n pulses of length τp = 2.4 ms and wavelength 313 nm were applied, where n was 1, 2, 4, "
    "8, 16, 32, or 64. … The delay from the beginning of the rf pulse to the beginning of the first 313-nm pulse was "
    "(T/n − 1.3) ms. The time between the beginning of one 313-nm pulse and the beginning of the next one was T/n.",
)
_FORMULA = Source(
    cite="W. M. Itano, “Perspectives on the quantum Zeno paradox” (2006), arXiv:quant-ph/0612187, §4",
    url="https://arxiv.org/abs/quant-ph/0612187",
    quote="If n equally-spaced laser pulses of negligible duration are applied during the RF pi-pulse, the population of "
    "level 2 at time T is P2(T) = ½ [1 − cosⁿ(π/n)], which approaches 0 as n goes to infinity.",
)
_ANGLE = Source(
    cite=f"{_CITE}, §II",
    url=_URL,
    quote="Let P1 and P2 be the probabilities for the ion to be in levels 1 and 2. Then P2(τ) = sin²(Ωτ/2) and "
    "P1(τ) = cos²(Ωτ/2), where Ω, the Rabi frequency, is proportional to the amplitude of the applied field.",
)


def _setting(looks: int, kind: str = "instant", turn_deg: float = 180.0) -> dict[str, float | str]:
    return {"looks": float(looks), "turn_deg": turn_deg, "kind": kind}


def _turned(looks: int, kind: str = "instant", turn_deg: float = 180.0) -> float:
    return engine.figures(engine.Setup(looks, turn_deg, kind)).turned


CASES: tuple[Case, ...] = (
    Case(
        key="eight",
        unit="",
        expected=lambda: 0.2346,
        measured=lambda: _turned(8),
        # The table's fourth decimal.
        tolerance=3e-4,
        sources=(_TABLE, _FORMULA),
        setting=_setting(8),
    ),
    Case(
        key="sixty_four",
        unit="",
        expected=lambda: 0.0371,
        measured=lambda: _turned(64),
        # The table's fourth decimal.
        tolerance=1.4e-3,
        sources=(_TABLE, _FORMULA),
        setting=_setting(64),
    ),
    Case(
        key="pulses",
        unit="",
        expected=lambda: 0.095,
        measured=lambda: _turned(16, "pulse"),
        # They put in the field's measured strength, up to 3 % off the ideal one: up to 6 % of a small share.
        tolerance=0.06,
        sources=(_TABLE, _PULSES),
        setting=_setting(16, "pulse"),
    ),
    Case(
        key="observed",
        unit="",
        expected=lambda: 0.194,
        measured=lambda: _turned(8, "pulse"),
        # The measurement's own 0.02.
        tolerance=engine.UNCERTAINTY / 0.194,
        sources=(_TABLE, _PULSES),
        setting=_setting(8, "pulse"),
    ),
    Case(
        key="never",
        unit="",
        # Sixty-four looks, each finding level 1 with the chance cos²(θ/2), θ = π/64.
        expected=lambda: math.cos(math.pi / 128) ** 128,
        measured=lambda: engine.figures(engine.Setup(64)).never,
        tolerance=1e-9,
        sources=(_ANGLE,),
        derived=True,
        setting=_setting(64),
    ),
    Case(
        key="full_turn",
        unit="",
        # ½·[1 − cos⁴(90°)] = ½.
        expected=lambda: 0.5,
        measured=lambda: _turned(4, turn_deg=360.0),
        tolerance=1e-9,
        sources=(_FORMULA, _ANGLE),
        derived=True,
        setting=_setting(4, turn_deg=360.0),
    ),
)
