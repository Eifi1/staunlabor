"""More balls than hands, checked: Tiemann and Magnusson's "tossed 2" that goes up two inches; the ball of a three-ball cascade
that spends up to twice as long in the air as in the hand (Beek and Lewbel); English Wikipedia's worked example of Shannon's
theorem; five balls against three at the hold jugglers often have, by Shannon's theorem and free fall (derived); the row 45141,
which needs three balls, counted; and the row 543, whose three throws land together.

There is no time loop: the page draws the browser port (``simulate/juggling.ts``), held to this engine by ``simulate/cases``. The
expected values are the sources' own numbers or their formulas worked by hand, never the engine's closed forms.

**A word of the sources is not used:** Beek and Lewbel (and Wikipedia after them) give the number of rows of ``n`` digits "using b
(or fewer) balls" as ``b`` to the power ``n``. Counted, that is the number with *fewer* than ``b`` balls, as J. Buhler, D. Eisenbud,
R. Graham and C. Wright have it; the page makes no use of it.
"""

from __future__ import annotations

from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import juggling_theorem as engine

_CITE_TM = "B. Tiemann, B. Magnusson, “A Notation for Juggling Tricks. A LOT of Juggling Tricks”, Juggler's World 43/2 (1991) 31"
_URL_TM = "https://web.archive.org/web/20120612161501/https://www.juggle.org/history/archives/jugmags/43-2/43-2,p31.htm"
_CITE_BL = "P. J. Beek, A. Lewbel, “The Science of Juggling”, Scientific American 273/5 (1995) 92–97"
_URL_BL = "https://web.archive.org/web/20160304104003/https://www2.bc.edu/~lewbel/jugweb/sciamjug.pdf"

_TYPICAL = Source(
    cite=f"{_CITE_TM}",
    url=_URL_TM,
    quote="Figures one and two show the odd throws and the even throws up to 10 on the same scale, which is for a six foot tall "
    "juggler making 2.5 throws per second out of each hand, and assuming that catches in one hand are exactly coincident with "
    "releases made from the other hand. (We feel these are typical or representative values.)",
)
_TWO = Source(
    cite=f"{_CITE_TM}, caption of figure 2",
    url=_URL_TM,
    quote="The even throws land in the same hand that threw them. A tossed 2 would go up only two inches.",
)
_DWELL = Source(
    cite=f"{_CITE_BL}, p. 95",
    url=_URL_BL,
    quote="Measurements by one of us (Beek) demonstrate that the ratio attained in cascade juggling changes roughly between 0.5 and "
    "0.8, with ratios close to 3/4, 2/3 and 5/8 most commonly observed. That is, in a three-ball cascade, the balls may spend up "
    "to twice as much time in the air as they do in the hands.",
)
_SHANNON = Source(
    cite=f"{_CITE_BL}, p. 95",
    url=_URL_BL,
    quote="The exact equation is (F + D)H = (V + D)N, where F is the time a ball spends in the air, D is the time a ball spends in a "
    "hand, V is the time a hand is vacant, N is the number of balls juggled, and H is the number of hands.",
)
_EXAMPLE = Source(
    cite="Wikipedia, “Juggling”, §Mathematics of juggling",
    url="https://en.wikipedia.org/wiki/Juggling",
    quote="For example, a hand's and a ball's perspectives in the two-hand (H) three-ball (N) cascade pattern: … (F+D)H=(V+D)N, "
    "(3+3)2=(1+3)3, 6×2=4×3, 12=12",
)
_ROOT = Source(
    cite=f"{_CITE_BL}, p. 92",
    url=_URL_BL,
    quote="The time that a ball spends in flight is proportional to the square root of the height of the throw.",
)
_MEAN = Source(
    cite=f"{_CITE_BL}, p. 94",
    url=_URL_BL,
    quote="For instance, the number of balls needed for a particular pattern equals the numerical average of the numbers in the "
    "site-swap sequence. Thus, the pattern 45141 requires (4+5+1+4+1)/5, or three balls.",
)
_CRASH = Source(
    cite="Wikipedia, “Siteswap”, §Vanilla",
    url="https://en.wikipedia.org/wiki/Siteswap",
    quote="Not all such sequences describe patterns; for example 543 with integer average 4 but its three throws all land at the same "
    "time, colliding.",
)

_TWO_THIRDS = 2 / 3


def _setting(**changed: float | str) -> dict[str, float | str]:
    return {**asdict(engine.Setup()), **changed}


def _shown(**changed: float | str) -> engine.JugglingFigures:
    return engine.figures(engine.Setup(**changed), 0)  # type: ignore[arg-type]


def _flight_by_shannon(balls: int, held: float) -> float:
    """``F = (V + D)·N/H − D`` in units of a hand's cycle, ``V + D = 1``."""
    return balls / 2 - held


CASES: tuple[Case, ...] = (
    Case(
        key="two_inches",
        unit="m",
        expected=lambda: 2 * 0.0254,
        measured=lambda: _shown(pattern="2").heights_m[2],
        # "Only two inches" is a rounded figure: 1.93 in the model.
        tolerance=0.05,
        sources=(_TWO, _TYPICAL),
        setting=_setting(pattern="2"),
    ),
    Case(
        key="twice",
        unit="",
        # "Up to twice as much time in the air", reached at the least hold, 0.5.
        expected=lambda: 2.0,
        measured=lambda: (f := _shown(pattern="3", dwell=0.5)).flight_s / f.hold_s,
        tolerance=1e-9,
        sources=(_DWELL,),
        setting=_setting(pattern="3", dwell=0.5),
    ),
    Case(
        key="shannon",
        unit="s",
        # The example's F is 3 of the 4 parts of a hand's cycle V + D, here 0.4 s.
        expected=lambda: 3 / 4 * 0.4,
        measured=lambda: _shown(pattern="3", dwell=0.75).flight_s,
        tolerance=1e-9,
        sources=(_EXAMPLE, _SHANNON),
        setting=_setting(pattern="3", dwell=0.75),
    ),
    Case(
        key="higher",
        unit="",
        # F = 11/6 of a cycle for five, 5/6 for three; (11/5)² = 4.84.
        expected=lambda: (_flight_by_shannon(5, _TWO_THIRDS) / _flight_by_shannon(3, _TWO_THIRDS)) ** 2,
        measured=lambda: (f := _shown(pattern="5", dwell=_TWO_THIRDS)).height_m / f.heights_m[3],
        tolerance=1e-9,
        sources=(_SHANNON, _ROOT, _DWELL),
        derived=True,
        setting=_setting(pattern="5", dwell=_TWO_THIRDS),
    ),
    Case(
        key="three_balls",
        unit="",
        expected=lambda: (4 + 5 + 1 + 4 + 1) / 5,
        # Counted: the balls the run has taken up, not the row's mean.
        measured=lambda: float(_shown(pattern="45141").balls or 0),
        tolerance=1e-12,
        sources=(_MEAN,),
        setting=_setting(pattern="45141"),
    ),
    Case(
        key="together",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: float(len(crash.throws) if (crash := _shown(pattern="543").crash) else 0),
        tolerance=1e-12,
        sources=(_CRASH,),
        setting=_setting(pattern="543"),
    ),
)
