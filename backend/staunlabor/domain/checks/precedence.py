"""The first sound wins, checked: the critical delay, the detour, the loudness of both together and the share disturbed,
against what Helmut Haas's paper states in words; and derived, the detour by way of a living room's wall.

Read on 2026-12-25, in a scan of the English translation (*JAES* 20, 146, 1972), all fourteen pages. The critical delay at equal
loudness is his own number put into the engine, so ``critical`` checks only that it comes out again; ``double`` and ``crowd`` hold the page's
own steps, the lines between his levels and the width of the rise, against sentences of his that were not put in.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import precedence_effect as engine

_HAAS = (
    "H. Haas, “The Influence of a Single Echo on the Audibility of Speech”, Journal of the Audio Engineering Society 20, 146 "
    "(1972), translated from his dissertation of 1949"
)
_URL = (
    "https://www.effectrode.com/wp-content/uploads/2025/07/"
    "The_Influence_of_a_Single_Echo_on_the_Audibility_of_Speech_Helmut_Haas_1949.pdf"
)

_CRITICAL = Source(
    cite=f"{_HAAS}, “Influence of the Speed of Speaking”",
    url=_URL,
    quote="The critical ratio of the delay differences is where 50% of the observers feel disturbed, that is, for curve II, 68 ms.",
)
_DOUBLE = Source(
    cite=f"{_HAAS}, conclusion 2b",
    url=_URL,
    quote="An attenuation of the echo intensity by only 5 dB doubles the critical difference.",
)
_DETOUR = Source(
    cite=f"{_HAAS}, introduction, after Petzold",
    url=_URL,
    quote="He gave as the value for speech t = 0.05 ± 0.01 second corresponding to a path difference in air s = 17 ± 3 m.",
)
_LOUDER = Source(
    cite=f"{_HAAS}, “Experiments with small differences”",
    url=_URL,
    quote="If we apply the law of the addition of energies to the echo with a short time difference, we obtain for double sound "
    "intensity a loudness increase of 3 phon, taking into account the nearly logarithmic sensitivity of the ear.",
)
_CROWD = Source(
    cite=f"{_HAAS}, “Influence of the Speed of Speaking”",
    url=_URL,
    quote="Differences above 80 ms to 90 ms cause 80 to 90% of the hearers to indicate disturbance",
)
_TEN = Source(
    cite=f"{_HAAS}, “Experiments with small differences”",
    url=_URL,
    quote="Now let the speech from the echo loudspeaker be delayed by 10 ms, corresponding to a path difference in air of "
    "approximately 3.4 m.",
)

#: Two people 3 m apart, a wall 2 m beside both: the wall's way for the sound, and by how much it is longer, m.
_APART, _ASIDE = 3.0, 2.0


def _setting(delay: float, level: float = 0.0) -> dict[str, float | str]:
    return {"delay_ms": delay, "level_db": level, "speed": 5.3}


def _page(delay: float, level: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Echo(delay, level))


def _critical(level: float) -> float:
    found = _page(100.0, level).critical_ms
    assert found is not None, "the case's level has a critical delay within the page"
    return found


def _wall_way() -> float:
    """By way of the wall: as far as to the speaker's mirror image behind it."""
    return 2 * math.hypot(_APART / 2, _ASIDE)


#: 2 m at 343 m/s, and the level the longer way leaves: one over the distance.
_WALL_MS = 1000 * 2 / 343
_WALL_DB = -20 * math.log10(5 / 3)

CASES: tuple[Case, ...] = (
    Case(
        key="critical",
        unit="ms",
        expected=lambda: 68.0,
        measured=lambda: _critical(0.0),
        tolerance=1e-9,
        sources=(_CRITICAL,),
        setting=_setting(68.0),
    ),
    Case(
        key="double",
        unit="ms",
        # The page's line between his −3 and −6 dB gives 145 ms, 7 % more than twice 68 ms; he speaks of doubling in round terms.
        expected=lambda: 2 * 68.0,
        measured=lambda: _critical(-5.0),
        tolerance=0.1,
        sources=(_DOUBLE, _CRITICAL),
        setting=_setting(136.0, -5.0),
    ),
    Case(
        key="detour",
        unit="m",
        # 343 m/s · 0.05 s = 17.15 m; the source rounds to whole metres.
        expected=lambda: 17.0,
        measured=lambda: _page(50.0).detour_m,
        tolerance=0.03,
        sources=(_DETOUR,),
        setting=_setting(50.0),
    ),
    Case(
        key="louder",
        unit="dB",
        # 10·lg 2 = 3.01.
        expected=lambda: 3.0,
        measured=lambda: _page(10.0).louder_db,
        tolerance=0.005,
        sources=(_LOUDER,),
        setting=_setting(10.0),
    ),
    Case(
        key="crowd",
        unit="%",
        # The middle of his 80 to 90 %, the tolerance reaching both ends.
        expected=lambda: 85.0,
        measured=lambda: 100 * _page(90.0).disturbed,
        tolerance=0.06,
        sources=(_CROWD,),
        setting=_setting(90.0),
    ),
    Case(
        key="wall",
        unit="m",
        # 2·√(1.5² + 2²) − 3 = 5 − 3 = 2.
        expected=lambda: _wall_way() - _APART,
        measured=lambda: _page(_WALL_MS, _WALL_DB).detour_m,
        tolerance=1e-9,
        sources=(_TEN,),
        derived=True,
        setting=_setting(_WALL_MS, _WALL_DB),
    ),
)
