"""The flash that lags, checked against Eagleman and Sejnowski's measurements of 2000 (the bar that stops, the one that
turns, the slower one, the turn that comes 26 ms late), against one monkey's answers of Subramaniyan and others (2013),
whom the scatter is chosen by, and against the way that belongs to a lag (derived, with the lag of Wang and others 2021).

The task's references were written from memory. Nijhawan's letter of 1994 has no abstract and was not read; what he showed
is taken from Hogendoorn's review of 2020. Eagleman and Sejnowski's report was read in full, in the first author's own
copy. Its figure 1B (a ring that only starts with the flash) gives its values in a drawing alone, so no case uses it.

The lag of 15 ms that three cases set is the same report's for the fast ring that goes on: 5.39° at 360° a second.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import flash_lag as engine

_SCIENCE = (
    "D. M. Eagleman, T. J. Sejnowski, “Motion Integration and Postdiction in Visual Awareness”, Science 287 (2000)"
)
_SCIENCE_URL = "https://doi.org/10.1126/science.287.5460.2036"
_ON = Source(
    cite=f"{_SCIENCE} 2036, p. 2036",
    url=_SCIENCE_URL,
    quote="In the case of the uninterrupted trajectory, participants perceived the flash to be in the middle of the ring "
    "when the flash was physically displaced 5.39° ± 0.9° in front of the moving ring",
)
_SLOWER = Source(
    cite=f"{_SCIENCE} 2036, note 7",
    url=_SCIENCE_URL,
    quote="Data was also gathered from several participants at a slower motion speed (rotational ring speed 180° s⁻¹) with "
    "proportionally scaled results (displacement for the continuous case, 3.3° ± 1.3°; for the stopped case, -0.3° ± "
    "0.6°; for the reversed case, -4.5° ± 0.6°; n = 8).",
)
_STOPPED = Source(
    cite=f"{_SCIENCE} 2036, p. 2036",
    url=_SCIENCE_URL,
    quote="in the presentations wherein the moving ring stopped, participants reported the ring and flash co-localized "
    "when there was no displacement (-0.36° ± 0.27°)",
)
_TURNED = Source(
    cite=f"{_SCIENCE} 2036, p. 2036",
    url=_SCIENCE_URL,
    quote="When the ring reversed direction immediately after the flash, participants reported colocalization of the ring "
    "and the flash only when the flash was physically displaced by an average of -6.47° ± 0.8°.",
)
_LATE = Source(
    cite=f"{_SCIENCE} 2036, p. 2037",
    url=_SCIENCE_URL,
    quote="with only 26 ms before reversal, the flash-lag effect is effectively canceled out (as though the ring were "
    "stopped). … These data are consistent with a temporally weighted spatial averaging that takes place during the ~80 "
    "ms after the flash.",
)
_MONKEY = Source(
    cite="M. Subramaniyan et al., “Macaque Monkeys Perceive the Flash Lag Illusion”, PLoS ONE 8 (2013) e58788, figure 2",
    url="https://doi.org/10.1371/journal.pone.0058788",
    quote="when flashed and moving bar were aligned (spatial offset: 0°) the monkey was more likely to report the flashed "
    "bar as lagging behind the moving bar (∼65% of trials) than the opposite … In this session the PSE was −0.31°, "
    "indicating that the flash had to be placed 0.31° ahead of the moving bar to make them perceptually aligned.",
)
_BARS = Source(
    cite="X. Wang et al., “The Flash-lag Effect in Amblyopia”, Investigative Ophthalmology & Visual Science 62(2) (2021) "
    "23, methods and table 2",
    url="https://doi.org/10.1167/iovs.62.2.23",
    quote="The speed of the moving bar was constant at 18 degrees/s.",
)

#: 5.39° at 360° a second, rounded to a millisecond.
_LAG = 15.0
#: The monkey's bar went at 20° a second.
_MONKEY_LAG = 1000 * 0.31 / 20


def _setting(after: str = "on", lag_ms: float = _LAG, change_ms: float = 0.0, speed: float = 40.0) -> engine.Pass:
    return engine.Pass(speed_pct_s=speed, after=after, change_ms=change_ms, lag_ms=lag_ms)


def _named(p: engine.Pass) -> dict[str, float | str]:
    return {
        "speed_pct_s": p.speed_pct_s,
        "after": p.after,
        "change_ms": p.change_ms,
        "lag_ms": p.lag_ms,
        "scatter_ms": p.scatter_ms,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="slower",
        unit="ms",
        expected=lambda: 1000 * 3.3 / 180,
        measured=lambda: engine.figures(_setting(speed=20.0)).expected.averaged,
        # The slower ring's own error: 1.3° of 3.3°.
        tolerance=0.4,
        sources=(_SLOWER, _ON),
        setting=_named(_setting(speed=20.0)),
    ),
    Case(
        key="stopped",
        unit="ms",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_setting("stops")).expected.averaged,
        tolerance=1e-9,
        sources=(_STOPPED,),
        setting=_named(_setting("stops")),
    ),
    Case(
        key="turned",
        unit="ms",
        expected=lambda: -1000 * 6.47 / 360,
        measured=lambda: engine.figures(_setting("turns")).expected.averaged,
        # The two readings' errors, 0.9° of 5.39° and 0.8° of 6.47°, together 21 %.
        tolerance=0.21,
        sources=(_TURNED, _ON),
        setting=_named(_setting("turns")),
    ),
    Case(
        key="cancelled",
        unit="ms",
        expected=lambda: 26.0,
        measured=lambda: engine.figures(_setting("turns", 40.0, 26.0)).level_ms,
        # They turned the ring in steps of a picture, 13 ms: half of one is a quarter of 26.
        tolerance=0.25,
        sources=(_LATE,),
        setting=_named(_setting("turns", 40.0, 26.0)),
    ),
    Case(
        key="aligned",
        unit="",
        expected=lambda: 0.65,
        measured=lambda: engine.figures(_setting(lag_ms=_MONKEY_LAG)).behind_level,
        # The scatter of 40 ms is chosen by this session: 40.2 rounded.
        tolerance=0.01,
        sources=(_MONKEY,),
        setting=_named(_setting(lag_ms=_MONKEY_LAG)),
    ),
    Case(
        key="way",
        unit="%",
        expected=lambda: 18 * 0.0689,
        measured=lambda: engine.figures(_setting(lag_ms=68.9, speed=18.0)).averaged_pct,
        tolerance=1e-9,
        sources=(_BARS,),
        derived=True,
        setting=_named(_setting(lag_ms=68.9, speed=18.0)),
    ),
)
