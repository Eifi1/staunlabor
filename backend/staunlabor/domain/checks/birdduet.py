"""The bird that sings with two voices, checked: how often a magpie's and a mockingbird's two tones swell together, as measured from
recordings; and, derived, how wide the magpie's interval is and how a cardinal's glide is shared between the sides.

What is measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bird_syrinx as engine

_MAGPIE = "R. A. Suthers, J. M. Wild, G. Kaplan, “Mechanisms of song production in the Australian magpie”, J. Comp. Physiol. A 197 (2011)"
_MAGPIE_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3187623/"

_TONES = Source(
    cite=f"{_MAGPIE}, Fig. 8",
    url=_MAGPIE_URL,
    quote="on the left (f0 = 1,538 Hz) and right (g0 = 1,775 Hz) sides of the syrinx during a two-voice syllable.",
)
_MODULATION = Source(
    cite=f"{_MAGPIE}, Fig. 8b",
    url=_MAGPIE_URL,
    quote="Modulation frequency during segment b is about 237 Hz (period = 4.2 ms), which is equal to the difference",
)
_MOCKINGBIRD = Source(
    cite="S. A. Zollinger, T. Riede, R. A. Suthers, “Two-voice complexity from a single side of the syrinx in northern mockingbird "
    "Mimus polyglottos vocalizations”, J. Exp. Biol. 211 (2008)",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC2569999/",
    quote="The observed frequency of 550 Hz amplitude modulation is equal to the difference in frequency of g0 - f0 … "
    "(2695-2145 Hz in Fig 7)",
)
_CARDINAL = Source(
    cite="Wikipedia, “Lateralization of bird song”, §Northern cardinal",
    url="https://en.wikipedia.org/wiki/Lateralization_of_bird_song",
    quote="Northern cardinals contain FM sweep syllables as part of their repertoire that begin around 6 or 7 kHz and sweep "
    "downward continuously to 2 kHz. … This switch usually occurs when the sweep reaches the 3.5 to 4.0 kHz range.",
)


def _setting(**changed: float | str) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "way": "duet",
        "open": "both",
        "left_hz": 1500.0,
        "left_glide": 0.0,
        "right_hz": 3000.0,
        "right_glide": 0.0,
        "high_hz": 7000.0,
        "low_hz": 2000.0,
        "switch_hz": 3750.0,
    }
    return {**page, **changed}


_MAGPIE_SET = _setting(left_hz=1538.0, right_hz=1775.0)
_MOCKINGBIRD_SET = _setting(left_hz=2145.0, right_hz=2695.0)


def _shown(setting: dict[str, float | str]) -> engine.SongFigures:
    return engine.figures(engine.Setup(**setting), 0.0)  # type: ignore[arg-type]


def _interval() -> float:
    """The exponent of two that gives 1775/1538, closed in on by halving, in twelfths."""
    low, high = 0.0, 1.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if 2**middle < 1775 / 1538 else (low, middle)
    return 12 * low


def _share() -> float:
    """The glide taken in small equal steps down: the steps to 3750 Hz over the steps to 2000 Hz, the last of each in part."""

    def steps(to_hz: float) -> float:
        pitch, count = 7000.0, 0
        while pitch * 0.9999 > to_hz:
            pitch *= 0.9999
            count += 1
        return count + (pitch - to_hz) / (pitch * 0.0001)

    return steps(3750.0) / steps(2000.0)


CASES: tuple[Case, ...] = (
    Case(
        key="magpie",
        unit="Hz",
        expected=lambda: 237.0,
        measured=lambda: _shown(_MAGPIE_SET).difference_hz or 0.0,
        # The two pitches are whole hertz, their difference is the source's own.
        tolerance=1e-9,
        sources=(_TONES, _MODULATION),
        setting=_MAGPIE_SET,
    ),
    Case(
        key="period",
        unit="ms",
        expected=lambda: 4.2,
        measured=lambda: _shown(_MAGPIE_SET).swell_ms or 0.0,
        # The source gives one decimal: 4.15 to 4.25 ms.
        tolerance=0.012,
        sources=(_MODULATION,),
        setting=_MAGPIE_SET,
    ),
    Case(
        key="mockingbird",
        unit="Hz",
        expected=lambda: 550.0,
        measured=lambda: _shown(_MOCKINGBIRD_SET).difference_hz or 0.0,
        tolerance=1e-9,
        sources=(_MOCKINGBIRD,),
        setting=_MOCKINGBIRD_SET,
    ),
    Case(
        key="interval",
        unit="",
        expected=_interval,
        measured=lambda: _shown(_MAGPIE_SET).interval_start,
        tolerance=1e-9,
        sources=(_TONES,),
        setting=_MAGPIE_SET,
        derived=True,
    ),
    Case(
        key="relay",
        unit="",
        expected=_share,
        measured=lambda: _shown(_setting(way="relay")).change_share,
        # The last step is taken as straight, not bent: some hundred-millionths.
        tolerance=1e-6,
        sources=(_CARDINAL,),
        setting=_setting(way="relay"),
        derived=True,
    ),
)
