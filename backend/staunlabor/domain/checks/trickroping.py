"""The lasso lies flat in the air, checked: Tully and McDonald's radius of a spun loop, the pull in it and their own example of its
tilt; a trick roper's spoke as a share of the loop, and the lasso researchers' share of the rope in it (all sourced); the slowest
hand, from Tully and McDonald's formula and the rope's length (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flat_loop_lasso as engine

_NOTE = "https://web.archive.org/web/20201112004632/http://kirkmcd.princeton.edu/examples/lasso.pdf"
_RADIUS = Source(
    cite="C. G. Tully and K. T. McDonald, “Spinning Lasso”, Princeton University, 2009, eq. (4)",
    url=_NOTE,
    quote="Thus, the size of the noose depends on the angular velocity ω and the angle θ of the spoke.",
)
_PULL = Source(
    cite="C. G. Tully and K. T. McDonald, “Spinning Lasso”, Princeton University, 2009, eq. (1)",
    url=_NOTE,
    quote="Let T be the tension of the rope in the noose, and therefore also in the spoke just on the other side of the honda.",
)
_TILT = Source(
    cite="C. G. Tully and K. T. McDonald, “Spinning Lasso”, Princeton University, 2009, eq. (18)",
    url=_NOTE,
    quote="Example: For θ = 45◦ , α ≈ 7◦ .",
)
_BOOK = "https://web.archive.org/web/20200118171931/http://www.juggling.org/books/lasso/HTML/chap1.html"
_ROPE = Source(
    cite="C. Bunks, “The Lasso”, 1996, § 1.1",
    url=_BOOK,
    quote="An average beginning Flat Loop lasso is about 15 ft (4.6 m) long.",
)
_SPOKE = Source(
    cite="C. Bunks, “The Lasso”, 1996, § 1.3",
    url=_BOOK,
    quote="The spoke length is between a quarter and a fifth of the loop circumference.",
)
_HAND = Source(
    cite="J. Morgan, BBC News, 7 March 2014, quoting P.-T. Brun",
    url="https://www.bbc.com/news/science-environment-26477776",
    quote="Then, move your hands with a slow frequency - about two hertz.",
)
_SHARE = Source(
    cite="S. Pappas, Live Science, 11 March 2014, on the work of P.-T. Brun, B. Audoly and N. Ribe",
    url="https://www.livescience.com/43999-physics-lasso-trick-roping.html",
    quote="The ideal lasso for rope tricks has a large loop, making up 70 to 75 percent of the total rope length, according to new "
    "physics research.",
)

_G = 9.81
_SINE_45 = math.sqrt(0.5)
#: Tully and McDonald's (4) for a spoke at 45°, at two turns a second; and the rope that makes this loop and its spoke.
_R_45 = (math.tau + _SINE_45) * _G / ((4 * math.pi) ** 2 * _SINE_45)
_HALF_RIGHT = engine.Lasso(rope_m=_R_45 * (math.tau + 1 / _SINE_45))
_PAGE = engine.Lasso()
#: 1.9 turns a second: the page's rope shortly above its slowest hand, begun large enough to stay open.
_SLOW = engine.Lasso(hand_hz=1.9, start_share=0.75)


def _open(lasso: engine.Lasso) -> engine.Loop:
    """The loop that stays open."""
    return engine.loop(lasso, engine.balance(lasso).open_share)


def _slowest() -> float:
    """The least hand speed of the page's rope, read off (4) in steps of the spoke's angle: every angle asks for a loop, a rope that
    long and, turned round, a speed for the rope there is."""

    def hertz(degrees: float) -> float:
        sine, cosine = math.sin(math.radians(degrees)), math.cos(math.radians(degrees))
        return math.sqrt((math.tau + sine) * (math.tau + 1 / sine) * _G / (cosine * _PAGE.rope_m)) / math.tau

    return min(hertz(step / 1000) for step in range(20_000, 30_000))


CASES: tuple[Case, ...] = (
    Case(
        key="radius",
        unit="m",
        expected=lambda: _R_45,
        measured=lambda: _open(_HALF_RIGHT).radius_m,
        tolerance=1e-9,
        sources=(_RADIUS,),
        setting=dict(asdict(_HALF_RIGHT)),
    ),
    Case(
        key="pull",
        unit="N",
        # The engine's from the weight the spoke carries, this from the spinning.
        expected=lambda: 0.06 * (4 * math.pi * _R_45) ** 2,
        measured=lambda: _open(_HALF_RIGHT).carry_n,
        tolerance=1e-9,
        sources=(_PULL,),
        setting=dict(asdict(_HALF_RIGHT)),
    ),
    Case(
        key="tilt",
        unit="°",
        expected=lambda: 7.0,
        # The note rounds to whole degrees.
        measured=lambda: _open(_HALF_RIGHT).tilt_deg,
        tolerance=0.5 / 7,
        sources=(_TILT,),
        setting=dict(asdict(_HALF_RIGHT)),
    ),
    Case(
        key="spoke",
        unit="",
        # The middle of a fifth and a quarter; the tolerance reaches to both.
        expected=lambda: 0.225,
        measured=lambda: _open(_PAGE).spoke_m / (math.tau * _open(_PAGE).radius_m),
        tolerance=0.025 / 0.225,
        sources=(_SPOKE, _ROPE, _HAND),
        setting=dict(asdict(_PAGE)),
    ),
    Case(
        key="share",
        unit="",
        # The middle of 70 and 75 per cent; the tolerance reaches to both.
        expected=lambda: 0.725,
        measured=lambda: engine.balance(_SLOW).least_share,
        tolerance=0.025 / 0.725,
        sources=(_SHARE,),
        setting=dict(asdict(_SLOW)),
    ),
    Case(
        key="slowest",
        unit="1/s",
        expected=_slowest,
        measured=lambda: engine.balance(_PAGE).least_hz,
        tolerance=1e-9,
        sources=(_RADIUS, _ROPE),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
