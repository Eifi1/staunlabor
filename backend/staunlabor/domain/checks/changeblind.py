"""The missing window, checked: Rensink, O'Regan and Clark's alternations against the seconds
they give for them (twice); the time a held window costs, against Rensink's rule for the search
rate; the model's mean for 24 windows, against the list of every place the missing one may have in
the row (derived); a searcher who forgets, against the geometric distribution summed out
(derived); and the page's blinks a second, under the three WCAG allows (derived).

Read on 2026-12-24: Rensink, O'Regan and Clark 1997 whole, in a course's scanned copy (its text
recognition garbles letters, so the quotes were set right by hand against it); Rensink 2001 (§9.1, §9.2.1 and
§9.2.2 to the capacity for orientation) at the author's own page; of Rensink 2000 the abstract alone
(the full text's copy stands behind a bot challenge); English Wikipedia's "Geometric
distribution"; WCAG 2.1, 2.3.1. What is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import change_blindness as engine

_CITE_97 = (
    "R. A. Rensink, J. K. O'Regan, J. J. Clark, “To see or not to see: The need for attention to perceive changes in "
    "scenes”, Psychological Science 8 (1997) 368–373, "
)
_URL_97 = "https://doi.org/10.1111/j.1467-9280.1997.tb00427.x"
_MARGINAL = Source(
    cite=_CITE_97 + "Experiment 1",
    url=_URL_97,
    quote="Under flicker conditions, changes in MIs were extremely difficult to see, requiring an average of 17.1 "
    "alternations (10.9 s) before being identified; indeed, for some images, observers required more than 80 "
    "alternations (50 s) to identify a change that was obvious once noticed.",
)
_CENTRAL = Source(
    cite=_CITE_97 + "Experiment 1",
    url=_URL_97,
    quote="Changes in CIs were noticed much more quickly, after an average of 7.3 alternations (4.7 s).",
)
_PACE = Source(
    cite=_CITE_97 + "Fig. 2",
    url=_URL_97,
    quote="Original and modified images alternated every 640 ms.",
)
_RATE = Source(
    cite="R. A. Rensink, “Change blindness: Implications for the nature of visual attention”, in M. Jenkin, L. Harris "
    "(eds.), Vision and Attention (Springer 2001) 169–188, §9.2.2",
    url="https://www.cs.ubc.ca/~rensink/publications/download/Vision&Attention-RR.pdf",
    quote="More generally, if h items can be held, search and alternation rates will be related by "
    "search rate = (alternation rate) / h .",
)
_SEARCH = Source(
    cite="R. A. Rensink, “Visual search for change: A probe into the nature of attentional processing”, Visual "
    "Cognition 7 (2000) 345–376, abstract",
    url="https://www2.psych.ubc.ca/~rensink/flicker/abs.00.2a.html",
    quote="Detection of change was found to be a self-terminating process requiring a time that increased linearly with "
    "the number of items in the display. Capacity for orientation was found to be about 5 items, a value comparable to "
    "estimates of attentional capacity. … Analysis also indicated a memory for previously-attended locations.",
)
_GEOMETRIC = Source(
    cite="Wikipedia, “Geometric distribution”",
    url="https://en.wikipedia.org/wiki/Geometric_distribution",
    quote="The probability distribution of the number X of Bernoulli trials needed to get one success, supported on "
    "ℕ = {1, 2, 3, …}",
)
_FLASHES = Source(
    cite="Web Content Accessibility Guidelines (WCAG) 2.1, Success Criterion 2.3.1",
    url="https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html",
    quote="Web pages do not contain anything that flashes more than three times in any one second period, or the flash "
    "is below the general flash and red flash thresholds.",
)

_START = engine.Search()
_HALF = engine.Search(things=24)
_FOUR = engine.Search(held=4)


def _setting(s: engine.Search) -> dict[str, float | str]:
    return {"things": s.things, "held": s.held, "shown_ms": s.shown_ms}


def _listed() -> float:
    """24 windows in fives: the first five are looked at in the first alternation, the next in the second …"""
    row = [1] * 5 + [2] * 5 + [3] * 5 + [4] * 5 + [5] * 4
    return sum(row) / 24


def _summed() -> float:
    """``Σ k·p·q^(k − 1)`` for four windows of 48 at random, till the rest is naught to the last bit."""
    p = 4 / 48
    return math.fsum(k * p * (1 - p) ** (k - 1) for k in range(1, 1000))


CASES: tuple[Case, ...] = (
    Case(
        key="marginal",
        unit="s",
        # 17.1 · 0.64 s = 10.944 s; the source rounds to 10.9.
        expected=lambda: 10.9,
        measured=lambda: engine.figures(_START).marginal_s,
        # Both the source's figures are rounded: 0.4 % apart.
        tolerance=0.005,
        sources=(_MARGINAL, _PACE),
        setting=_setting(_START),
    ),
    Case(
        key="central",
        unit="s",
        # 7.3 · 0.64 s = 4.672 s; the source rounds to 4.7.
        expected=lambda: 4.7,
        measured=lambda: engine.figures(_START).central_s,
        # 0.6 % apart, by the same rounding.
        tolerance=0.007,
        sources=(_CENTRAL, _PACE),
        setting=_setting(_START),
    ),
    Case(
        key="rate",
        unit="ms",
        # 640 ms over five windows: 128 ms each.
        expected=lambda: 640 / 5,
        measured=lambda: engine.figures(_START).per_thing_ms,
        tolerance=1e-12,
        sources=(_RATE, _PACE),
        setting=_setting(_START),
    ),
    Case(
        key="mean",
        unit="",
        # (5·1 + 5·2 + 5·3 + 5·4 + 4·5)/24 = 70/24 = 2.9167 alternations.
        expected=_listed,
        measured=lambda: engine.figures(_HALF).mean,
        tolerance=1e-12,
        sources=(_SEARCH,),
        derived=True,
        setting=_setting(_HALF),
    ),
    Case(
        key="forgets",
        unit="",
        # Summed out, the series gives 12 = 48/4.
        expected=_summed,
        measured=lambda: engine.figures(_FOUR).forgetful,
        # The series is cut after 999 terms: (11/12)^999 of it is left out, 10⁻³⁸.
        tolerance=1e-9,
        sources=(_GEOMETRIC,),
        derived=True,
        setting=_setting(_FOUR),
    ),
    Case(
        key="blinks",
        unit="1/s",
        # One blink every 0.64 s: 1.5625 a second.
        expected=lambda: 1 / 0.64,
        measured=lambda: engine.figures(_START).blinks_per_s,
        tolerance=1e-12,
        sources=(_FLASHES, _PACE),
        derived=True,
        setting=_setting(_START),
    ),
)
