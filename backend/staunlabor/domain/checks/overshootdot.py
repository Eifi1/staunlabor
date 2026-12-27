"""The dot that runs on, checked against S. Merz's study of 2022: the angle its screen spans and the dot's speed there
(which hold the page's angles to the study's), how long the dot is seen, and, derived, the time its shifts come to at the
slowest and the fastest speed. The rule of a fixed time has no case: no source states it, and the page says it does not hold.

The study was read in full at Europe PMC. That a shift divided by the speed is a time, no sentence of it says; the two cases
that use it are marked derived.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import representational_momentum as engine

_STUDY = (
    "S. Merz, “Motion Perception Investigated Inside and Outside of the Laboratory”, "
    "Experimental Psychology 69 (2022) 61, experiment 1"
)
_URL = "https://doi.org/10.1027/1618-3169/a000545"
_SCREEN = Source(
    cite=f"{_STUDY}, apparatus and stimuli",
    url=_URL,
    quote="The visual stimuli were presented on a 22″ screen (47.3 × 29.8 cm; 1680 × 1050 pixels; frame rate: 60 Hz) "
    "controlled by a standard PC. A chin rest was positioned at approximately 45 cm in front of the screen (so screen size "
    "corresponded to 55.45°).",
)
_SPEEDS = Source(
    cite=f"{_STUDY}, design",
    url=_URL,
    quote="the within-participants factor of stimulus speed (horizontal change of location in pixels per frame refresh: 1 "
    "vs. 3 vs. 6 vs. 10 vs. 15 vs. 20 vs. 25 vs. 30 vs. 35 pixels). In visual angle, these speeds correspond to 1.98, "
    "5.94, 11.88, 19.80, 29.70, 39.61, 49.51, 59.41, and 69.31 °/s, respectively.",
)
_WAY = Source(
    cite=f"{_STUDY}, procedure",
    url=_URL,
    quote="The first presentation of the target stimulus was 450 pixels to the left (left-to-right motion direction) or "
    "right (right-to-left motion direction) of the final location … The stimulus was presented for 450, 150, 75, 45, 30, "
    "23, 18, 15, or 13 screen frames, respectively, and given the 60 Hz refresh rate, this corresponded to 7,500, 2,500, "
    "1,250, 750, 500, 383, 300, 250, or 217 ms.",
)
_SHIFTS = Source(
    cite=f"{_STUDY}, table 2",
    url=_URL,
    quote="Continuous motion trials: mean shift scores (SDs in brackets) as a function of stimulus speed … Experiment 1 "
    "(laboratory) 5.94 (34.43) 17.34 (19.68) 30.25 (31.55) 30.89 (37.07) 36.30 (45.79) 43.49 (51.89) 53.73 (49.91) 58.48 "
    "(52.68) 62.22 (46.80)",
)

#: The study's seat, in widths of its screen, and what a pixel a frame is there, percent of the width a second.
_SEAT = 45 / 47.3
_PIXEL = 100 * 60 / 1680


def _setting(speed_pct_s: float, run_on_ms: float = 30.0, widths_away: float = _SEAT) -> engine.Setup:
    return engine.Setup(widths_away=widths_away, speed_pct_s=speed_pct_s, run_on_ms=run_on_ms)


def _named(s: engine.Setup) -> dict[str, float | str]:
    return {
        "widths_away": s.widths_away,
        "speed_pct_s": s.speed_pct_s,
        "run_on_ms": s.run_on_ms,
        "scatter_pct": s.scatter_pct,
    }


_TEN = _setting(10 * _PIXEL)
_SLOW = _setting(_PIXEL, 50.0)
#: A hair under 35 pixels a frame: the study's rounded speeds end at 69.31° a second.
_FAST = _setting(124.99, 15.0)


def _found_ms(s: engine.Setup) -> float:
    found = engine.figures(s).laboratory_ms
    if found is None:
        raise ValueError("the laboratory did not measure at this speed")
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="screen",
        unit="°",
        expected=lambda: 55.45,
        measured=lambda: engine.figures(_TEN).width_deg,
        # They give two decimals.
        tolerance=1e-4,
        sources=(_SCREEN,),
        setting=_named(_TEN),
    ),
    Case(
        key="speed",
        unit="°/s",
        expected=lambda: 19.80,
        measured=lambda: engine.figures(_TEN).speed_deg_s,
        # Two decimals again: 19.803.
        tolerance=3e-4,
        sources=(_SPEEDS, _SCREEN),
        setting=_named(_TEN),
    ),
    Case(
        key="seen",
        unit="ms",
        expected=lambda: 750.0,
        measured=lambda: engine.way_ms(100 * 450 / 1680, _TEN.speed_pct_s),
        tolerance=1e-9,
        sources=(_WAY, _SCREEN),
        setting=_named(_TEN),
    ),
    Case(
        key="slow",
        unit="ms",
        expected=lambda: 1000 * 5.94 / 60 / 1.98,
        measured=lambda: _found_ms(_SLOW),
        # The study's speeds are rounded to a hundredth of a degree.
        tolerance=1e-3,
        sources=(_SHIFTS, _SPEEDS),
        derived=True,
        setting=_named(_SLOW),
    ),
    Case(
        key="fast",
        unit="ms",
        expected=lambda: 1000 * 62.22 / 60 / 69.31,
        measured=lambda: _found_ms(_FAST),
        tolerance=1e-3,
        sources=(_SHIFTS, _SPEEDS),
        derived=True,
        setting=_named(_FAST),
    ),
)
