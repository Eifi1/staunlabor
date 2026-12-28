"""Counting fish by their marks, checked by hand: the hares and the turtles of the textbooks, a pond whose salamanders were counted, 500
nets drawn from an artificial thousand, and where the estimate goes when marks fall off or the marked fish shun the net.

What is measured is the engine's (``capture_recapture.py``), which the browser port (``simulate/capturefish.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import capture_recapture as engine

_BOOK = "C. J. Krebs, “Ecological Methodology”, chapter 2, “Estimating Abundance and Density: Mark-Recapture Techniques” (2021)"
_BOOK_URL = "https://www.zoology.ubc.ca/~krebs/downloads/krebs_chapter_02_2021.pdf"
_WIKI = "https://en.wikipedia.org/wiki/Mark_and_recapture"

#: Krebs's artificial population: 1000 animals, 400 marked, 400 in the second sample, 22 of 500 estimates outside these bounds.
_MARKED = _CAUGHT = 400
_OUTSIDE, _SAMPLES, _LOW, _HIGH = 22, 500, 910, 1105


def _outside_pct() -> float:
    """Of a hundred nets, how many give a corrected estimate outside Krebs's bounds."""
    odds = engine.chances(engine.Setup(marked=_MARKED, caught=_CAUGHT))
    return 100 * sum(p for k, p in enumerate(odds) if not _LOW <= engine.corrected(_MARKED, _CAUGHT, k) <= _HIGH)


CASES: tuple[Case, ...] = (
    Case(
        key="hares",
        unit="",
        # 949 · 422/168 − 1; the source gives whole hares.
        expected=lambda: 2383.0,
        measured=lambda: engine.corrected(948, 421, 167),
        tolerance=0.0003,
        sources=(
            Source(
                cite=_BOOK,
                url=_BOOK_URL,
                quote="M = 948 hares caught and tagged in first sample; C = 421 total caught in second sample; R = 167 marked hares in "
                "second sample … (421 + 1)(948 + 1)/(167 + 1) − 1 = 2383 hares",
            ),
        ),
        setting={"own_marked": 948, "own_caught": 421, "own_found": 167},
    ),
    Case(
        key="turtles",
        unit="",
        # The upper end of the range; the source gives whole turtles.
        expected=lambda: 65.0,
        measured=lambda: engine.limits(10, 15, 5)[1],
        tolerance=0.008,
        sources=(
            Source(
                cite="Wikipedia, “Mark and recapture”",
                url=_WIKI,
                quote="The example (n, K, k) = (10, 15, 5) gives the estimate N ≈ 30 with a 95% confidence interval of 22 to 65.",
            ),
        ),
        setting={"own_marked": 10, "own_caught": 15, "own_found": 5},
    ),
    Case(
        key="salamanders",
        unit="",
        # Counted animals against the estimate: chance alone scatters it by 3.5 %, twice that is allowed.
        expected=lambda: 875.0,
        measured=lambda: engine.estimate(552, 312, 200) or 0.0,
        tolerance=0.07,
        sources=(
            Source(
                cite=_BOOK + ", problem 2.7, after Rose and Armentrout 1974",
                url=_BOOK_URL,
                quote="No. Tagged on days 1-3 = 552; No. Captured on day 4 = 312; No. Tagged Individuals on day 4 = 200. Calculate the "
                "population estimate for these data, and compare with the known value of 875 salamanders for this pond.",
            ),
        ),
        setting={"own_marked": 552, "own_caught": 312, "own_found": 200},
    ),
    Case(
        key="thousand",
        unit="%",
        expected=lambda: 100 * _OUTSIDE / _SAMPLES,
        measured=_outside_pct,
        # 500 samples drawn scatter by 0.9 of 4.4; twice that is allowed.
        tolerance=0.4,
        sources=(
            Source(
                cite=_BOOK,
                url=_BOOK_URL,
                quote="Petersen population estimates for an artificial population of N = 1000. Five hundred replicate samples were drawn. In "
                "both cases M = 400 individuals were marked in the first sample. … Samples of C = 400 were taken for the second sample. A "
                "total of 22 estimates out of 500 did not include the known population size (estimates below 910 or above 1105).",
            ),
        ),
        setting={"fish": 1000, "marked": _MARKED, "caught": _CAUGHT, "ready": 1.0, "lost_pct": 0.0},
    ),
    Case(
        key="lost",
        unit="",
        # 1000/(1 − 0.2).
        expected=lambda: 1000 / (1 - 0.2),
        measured=lambda: engine.figures(engine.Setup(lost_pct=20.0)).centre,
        tolerance=1e-6,
        sources=(
            Source(
                cite="Wikipedia, “Mark and recapture”",
                url=_WIKI,
                quote="The model also assumes that no marks fall off animals between visits to the field site by the researcher, and that the "
                "researcher correctly records all marks.",
            ),
        ),
        setting={"fish": 1000, "marked": 100, "caught": 100, "ready": 1.0, "lost_pct": 20.0},
        derived=True,
    ),
    Case(
        key="shy",
        unit="",
        # 100 + 900/0.5: a net so small that the lake stays as it was; 20 fish are not quite that, hence 1 %.
        expected=lambda: 100 + 900 / 0.5,
        measured=lambda: engine.figures(engine.Setup(caught=20, ready=0.5)).centre,
        tolerance=0.01,
        sources=(
            Source(
                cite=_BOOK,
                url=_BOOK_URL,
                quote="One of the crucial assumptions of mark-recapture work is that marked and unmarked animals are equally catchable.",
            ),
        ),
        setting={"fish": 1000, "marked": 100, "caught": 20, "ready": 0.5, "lost_pct": 0.0},
        derived=True,
    ),
)
