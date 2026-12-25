"""The line that never gets straight, checked: the tightrope walker of a textbook; a slackline by a table of its angles; the
fifty times by Conley's formula; the cube root of a line with no pull of its own, by a review's law; the page's line at rest,
by Dranger's steps for a steel cable (derived); and a bare line's sag, by the balance of its own weight (derived).

The first five are set through :func:`taut_line.tightened` or the page's own start, so what is measured is the engine's
:func:`figures`, which the browser port (``simulate/clothesline.ts``) is held to. The textbook's walker comes out 1.3 % higher:
it rounds 3935 N to 3900, and the page adds a quarter of a kilogram, half its line, to the walker.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import taut_line as engine

_OPENSTAX = "https://openstax.org/books/college-physics-2e/pages/4-5-normal-tension-and-other-examples-of-forces"
_BOOK = "OpenStax, “College Physics 2e”, §4.5 “Normal, Tension, and Other Examples of Forces”"

_WALKER = Source(
    cite=f"{_BOOK}, example 4.6 (a walker of 70.0 kg, a sag of 5.0 degrees)",
    url=_OPENSTAX,
    quote="T = w/(2 sin(5.0º)) = mg/(2 sin(5.0º)), so that T = (70.0 kg)(9.80 m/s²)/(2(0.0872)), and the tension is "
    "T = 3900 N.",
)
_NEVER = Source(
    cite=_BOOK,
    url=_OPENSTAX,
    quote="Even the relatively small weight of any flexible connector will cause it to sag, since an infinite tension "
    "would result if it were horizontal",
)
_TABLE = Source(
    cite="Bergfreunde, “Forces in Slacklining: Calculating Anchor Loads”, table “Sag and force on the anchors”, after "
    "“Slackline” by Fritz Miller and Daniel Mauser",
    url="https://www.bergfreunde.eu/slackline-forces-calculator/",
    quote="α β Sag (D) in a 10m Line Multiple of the load on the anchors … 2.5° 175° 0.22 m 11.5",
)
_CONLEY = Source(
    cite="W. Conley, “A Practical Analysis of Slackline Forces” (2006), §2.1, for a load in the middle (D the span, y the sag)",
    url="https://ww3.cad.de/foren/ubb/uploads/Andre+Furter/SlacklineAnalysis.pdf",
    quote="T₁ = T₂ = mg (1/4) √((D/y)² + 4)",
)
_CUBE = Source(
    cite="P. G. Steeneken and others, “Dynamics of 2D Material Membranes” (2021), on a straight string at zero tension that is "
    "deflected in the middle by a distance x",
    url="https://arxiv.org/abs/2105.07489",
    quote="the geometric nonlinear force required to deflect the string is a cubic function of the center deflection x",
)
_DRANGER = Source(
    cite="T. S. Dranger, “Design of Horizontal Life Lines in Personal Fall Arrest Systems”, Engineering Journal 53 (AISC, "
    "2016), pages 73 to 86, equations 4 to 9 (supports that do not move)",
    url="https://ej.aisc.org/index.php/engj/article/download/1098/1097",
    quote="e = L₀T/AE … L = e + L₀ = L₀(1 + T/AE) … F = T·H₀/L … P = 2R = 2√(T² − F²) … S = √(L² − H²)/2",
)

_PAGE = engine.Line()
_LOOSE = replace(_PAGE, tight_n=0.0, load_kg=8.0)
_FIFTY = engine.tightened(_PAGE, 0.025)
_BARE = replace(_PAGE, load_kg=0.0)


def _at(line: engine.Line, degrees: float) -> engine.Line:
    """The line pulled so that it leaves its posts at this slope."""
    return engine.tightened(line, line.span_m / 2 * math.tan(math.radians(degrees)))


_ROPE = _at(replace(engine.SLACKLINE, load_kg=70.0), 5.0)
_WEBBING = _at(engine.SLACKLINE, 2.5)


def _setting(line: engine.Line, kind: str) -> dict[str, float | str]:
    """What "Set it up" sets: the kind of line and all of it."""
    return {"kind": kind, **asdict(line)}


def _dranger_sag_m(line: engine.Line) -> float:
    """The sag by another way than the engine's: guess the pull, stretch the slack line by it, read off the sag and what that
    carries, and halve in on the pull until it carries the load."""
    load = 9.80665 * (line.load_kg + line.own_kg_m * line.span_m / 2)
    slack = line.span_m / (1 + line.tight_n / line.stiff_n)
    low, high = line.tight_n, line.tight_n + line.stiff_n
    for _ in range(100):
        pull = (low + high) / 2
        length = slack * (1 + pull / line.stiff_n)
        level = pull * line.span_m / length
        low, high = (pull, high) if 2 * math.sqrt(pull**2 - level**2) < load else (low, pull)
    return math.sqrt((slack * (1 + high / line.stiff_n)) ** 2 - line.span_m**2) / 2


def _eightfold() -> float:
    """How many times as deep eight times the weight pulls a line that has no pull of its own."""
    one, eight = (engine.rest_sag_m(w, _LOOSE.span_m, 0.0, _LOOSE.stiff_n) for w in (10.0, 80.0))
    return eight / one


CASES: tuple[Case, ...] = (
    Case(
        key="tightrope",
        unit="N",
        expected=lambda: 3900.0,
        measured=lambda: engine.figures(_ROPE).pull_n,
        # The source's two digits (3935 N unrounded) and the page's own line, a quarter of a kilogram.
        tolerance=0.015,
        sources=(_WALKER,),
        setting=_setting(_ROPE, "slack"),
    ),
    Case(
        key="slackline",
        unit="",
        expected=lambda: 11.5,
        measured=lambda: engine.figures(_WEBBING).times,
        # The table's three digits.
        tolerance=0.005,
        sources=(_TABLE,),
        setting=_setting(_WEBBING, "slack"),
    ),
    Case(
        key="fifty",
        unit="",
        expected=lambda: math.sqrt((5.0 / 0.025) ** 2 + 4) / 4,
        measured=lambda: engine.figures(_FIFTY).times,
        tolerance=1e-6,
        sources=(_CONLEY,),
        setting=_setting(_FIFTY, "line"),
    ),
    Case(
        key="eight",
        unit="",
        expected=lambda: 8 ** (1 / 3),
        measured=_eightfold,
        # The law is that of small sags; at 8 % of half the span and double that it is 0.5 % off.
        tolerance=0.006,
        sources=(_CUBE,),
        setting=_setting(_LOOSE, "line"),
    ),
    Case(
        key="rest",
        unit="m",
        expected=lambda: _dranger_sag_m(_PAGE),
        measured=lambda: engine.figures(_PAGE).sag_m,
        tolerance=1e-6,
        sources=(_DRANGER,),
        derived=True,
        setting=_setting(_PAGE, "line"),
    ),
    Case(
        key="bare",
        unit="m",
        expected=lambda: 0.015 * 9.80665 * 5.0**2 / (8 * 100.0),
        measured=lambda: engine.figures(_BARE).sag_m,
        # The line stretches a little as it sags and pulls 0.03 % harder than the 100 N of the hand's reckoning.
        tolerance=0.001,
        sources=(_NEVER,),
        derived=True,
        setting=_setting(_BARE, "line"),
    ),
)
