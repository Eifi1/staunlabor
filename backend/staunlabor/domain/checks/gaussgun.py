"""One ball in, a much faster one out, checked against the paper its model is from (A. Chemin and others, "Magnetic Cannon: the physics
of the Gauss rifle", American Journal of Physics 85, 495, 2017, read in the authors' copy at HAL): the speed of the blow, 2.27 m/s; the
magnet's pull on a ball that touches it, 25 N; the 44 % a row of seven with a magnet passes on; and, derived from its numbers and its
equations, the last ball's energy, 35.7 mJ, the speed at which many rows settle, 2.29 m/s, and the 70.6 mJ the hand puts back.

The task named Wikipedia's "Gauss rifle", which is now "Gauss gun": it tells the mechanism and gives no numbers. The paper measured the
energies, the force and the share passed on, but prints no exit speed of a single row, so that one is derived. Not read: the "Gaussian
cannon" of Emergent Scientist (2017), refused by its publisher, and a magnet dealer's table behind a bot check.

What is measured is the engine's :func:`figures`, which the page draws through its port (``simulate/gaussgun.ts``). The expected values
are worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gauss_rifle as engine

_URL = "https://hal.science/hal-02408779v1/document"
_PAPER = (
    "A. Chemin, P. Besserve, A. Caussarieu, N. Taberlet, N. Plihon, “Magnetic Cannon: the physics of the Gauss rifle”, "
    "Am. J. Phys. 85, 495 (2017), doi:10.1119/1.4979653"
)

_TABLE = Source(
    cite=f"{_PAPER}, Table I",
    url=_URL,
    quote="From force meas. 72 ± 3 mJ 7.2 ± 1 mJ 1.4 ± 0.2 mJ",
)
_IMPACT = Source(
    cite=f"{_PAPER}, § II B",
    url=_URL,
    quote="At the impact, this expression reads Kimpact = Kinit + Un , i.e. a unity conversion factor.",
)
_BALL = Source(
    cite=f"{_PAPER}, § II B", url=_URL, quote="for M = 28 g balls and a maximum velocity of order of 3 m.s−1"
)
_FORCE = Source(
    cite=f"{_PAPER}, § III A",
    url=_URL,
    quote="the magnetic force experienced by the steel balls (even when in direct contact with the magnet, typically 25 N)",
)
_SEVEN = Source(
    cite=f"{_PAPER}, § III B",
    url=_URL,
    quote="the insertion of the magnet leads to an impressive yield drop from 81% to 44%, leading to η0 ∼ 0.61.",
)
_SHARE = Source(
    cite=f"{_PAPER}, § III B",
    url=_URL,
    quote="The experimental determination of the yield is compatible with an evolution as η = η0 − 0.024(n + m + 1), with η0 = 0.95 "
    "in the case of a chain of steel balls.",
)
_OUT = Source(cite=f"{_PAPER}, eq. (7)", url=_URL, quote="Kfinal = η(n + m + 1) [Kinit + Un ] − Um−1")
_MOST = Source(
    cite=f"{_PAPER}, § IV B, eq. (9)",
    url=_URL,
    quote="there is a maximum achievable kinetic energy … K max = (ηUn − Um−1)/(1 − η)",
)
_HAND = Source(
    cite="Wikipedia, “Gauss gun”, § Mechanism",
    url="https://en.wikipedia.org/wiki/Gauss_gun",
    quote="Once the ball is launched, the trigger ball must be removed from the back of the magnet before it can be used again. This is "
    "where the energy to shoot the gun ultimately comes from.",
)

#: η for a row of four with a magnet in it, worked by hand: 0.61 − 0.024 · 4.
_FOUR = 0.514
#: The energy of a 28 g ball at 0.1 m/s, in mJ.
_PUSH = 0.14


def _setting(front: int, behind: int) -> dict[str, float | str]:
    """What "Set it up" sets: the row, a magnet in it, and the page's gentle push."""
    return {"front": float(front), "behind": float(behind), "push_m_s": 0.1, "middle": "magnet"}


_PAGE = engine.Setup()


CASES: tuple[Case, ...] = (
    Case(
        key="impact",
        unit="m/s",
        # √(2 · 0.07214 J/0.028 kg): 2.270 m/s.
        expected=lambda: math.sqrt(2 * (_PUSH + 72) / 1000 / 0.028),
        measured=lambda: engine.figures(_PAGE).impact_m_s,
        tolerance=1e-6,
        sources=(_TABLE, _IMPACT, _BALL),
        setting=_setting(0, 3),
    ),
    Case(
        key="pull",
        unit="N",
        expected=lambda: 25.0,
        # 6 · 0.072 J/0.019 m = 22.7 N.
        measured=lambda: engine.figures(_PAGE).pull_n,
        # "Typically": a rounded word, and the energy of the seventh power's curve is itself a fit.
        tolerance=0.1,
        sources=(_FORCE,),
        setting=_setting(0, 3),
    ),
    Case(
        key="seven",
        unit="",
        expected=lambda: 0.44,
        # 0.61 − 0.024 · 7 = 0.442.
        measured=lambda: engine.figures(engine.Setup(front=2, behind=4)).share,
        tolerance=0.01,
        sources=(_SEVEN, _SHARE),
        setting=_setting(2, 4),
    ),
    Case(
        key="out",
        unit="mJ",
        # 0.514 · 72.14 − 1.4 = 35.68 mJ.
        expected=lambda: _FOUR * (_PUSH + 72) - 1.4,
        measured=lambda: engine.figures(_PAGE).out_mj,
        tolerance=1e-6,
        sources=(_OUT, _TABLE, _SHARE, _SEVEN),
        derived=True,
        setting=_setting(0, 3),
    ),
    Case(
        key="many",
        unit="m/s",
        # (0.514 · 72 − 1.4)/0.486 = 73.3 mJ, so 2.288 m/s.
        expected=lambda: math.sqrt(2 * (_FOUR * 72 - 1.4) / 0.486 / 1000 / 0.028),
        measured=lambda: engine.figures(_PAGE).settles_m_s,
        tolerance=1e-6,
        sources=(_MOST, _TABLE, _SHARE),
        derived=True,
        setting=_setting(0, 3),
    ),
    Case(
        key="hand",
        unit="mJ",
        expected=lambda: 72 - 1.4,
        measured=lambda: engine.figures(_PAGE).reset_mj,
        tolerance=1e-6,
        sources=(_HAND, _TABLE),
        derived=True,
        setting=_setting(0, 3),
    ),
)
