"""The frets, checked: the page's engine against the luthiers' numbers.

``part`` is the number that took the place of 18, ``eighteen`` a fret worked out by the old rule in a luthier's article,
``third`` the fret that leaves a third of the string. ``thin`` and ``thick`` hold the saddle's shift to R. M. Mottola's
calculator, which reckons after a model of its own (S. Elmendorp's), asked on 2026-12-25 for its "Guitar, acoustic steel
string" as it fills the form in: a second model, not a measurement. ``flat`` is what the old rule loses in an octave: derived.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import guitar_frets as engine

_MM = 25.4

_PART = Source(
    cite="R. M. Mottola, “Calculating Fret Positions”, Liutaio Mottola Lutherie Information Website",
    url="https://liutaiomottola.com/formulae/fret.htm",
    quote="The result is a number, the approximate value of which is 17.817, which can be used in exactly the same way as the "
    "value 18 was used when sequentially calculating fret placement using the Rule of 18.",
)
_BUCKLAND = Source(
    cite="J. Buckland, “Rule of 18 vs Rule of 17.817”, Guild of American Luthiers, May 2021",
    url="https://luth.org/2021_0351300-buckland-ro18-direct/",
    quote="I began by calculating a fret scale for a 565MM string length … using the “Rule of 18”. … Then, I took the resulting "
    "value for the distance between the nut and 12th fret (280.446MM) and multiplied it by two.",
)
_VARIESCHI = (
    "G. U. Varieschi, C. M. Gower, “Intonation and Compensation of Fretted String Instruments”, arXiv:0906.0127v2, "
)
_THIRD = Source(
    cite=_VARIESCHI + "p. 6, footnote 2",
    url="https://arxiv.org/abs/0906.0127",
    quote="Following Eq. (4), frets number 5, 7, 12, and 19, are particularly important since they (approximately) correspond to "
    "vibrating string lengths which are respectively 3/4, 2/3, 1/2, and 1/3 of the full length",
)
_RULE = Source(
    cite=_VARIESCHI + "p. 6",
    url="https://arxiv.org/abs/0906.0127",
    quote="This is usually called the “rule of 18,” which requires placing the first fret at a distance from the nut corresponding "
    "to 1/18 of the string length (or 17/18 from the saddle); then place the second fret at a distance from the first fret "
    "corresponding to 1/18 of the remaining length between the first fret and the saddle, and so on.",
)
_CENT = Source(
    cite=_VARIESCHI + "p. 16, footnote 7",
    url="https://arxiv.org/abs/0906.0127",
    quote="Given two frequencies a and b of two different notes, the number n of cents between the notes is n = 1200 log₂ (a/b)",
)


def _calculator(string: int, action: str, shift: str) -> Source:
    return Source(
        cite="R. M. Mottola, “Fretted Instrument Bridge Saddle Compensation Calculator”, filled in with “Guitar, acoustic steel "
        f"string” (scale length 25.5, string {string}, action {action}): compensation {shift}, all in inches",
        url="https://liutaiomottola.com/formulae/compensation.htm",
        quote="Each of these values is an offset from the nominal bridge saddle location to the compensated bridge saddle "
        "location for that string.",
    )


def _setting(rule: str, scale: float, string: int, action: float, fret: int) -> dict[str, float | str]:
    return {
        "rule": rule,
        "scale_mm": scale,
        "string": float(string),
        "action_mm": action,
        "setback_mm": 0.0,
        "fret": float(fret),
    }


def _figures(rule: str, scale: float, string: int, action: float, fret: int) -> engine.Figures:
    return engine.figures(engine.Setup(rule, scale, string, action, 0.0, fret))


CASES: tuple[Case, ...] = (
    Case(
        key="part",
        unit="",
        expected=lambda: 17.817,
        measured=lambda: _figures("root", 648.0, 6, 3.2, 1).part,
        # The source's three decimals.
        tolerance=5e-5,
        sources=(_PART,),
        setting=_setting("root", 648.0, 6, 3.2, 1),
    ),
    Case(
        key="eighteen",
        unit="mm",
        expected=lambda: 280.446,
        measured=lambda: _figures("eighteen", 565.0, 6, 3.2, 12).place_mm,
        tolerance=5e-6,
        sources=(_BUCKLAND,),
        setting=_setting("eighteen", 565.0, 6, 3.2, 12),
    ),
    Case(
        key="third",
        unit="mm",
        expected=lambda: 648.0 / 3,
        measured=lambda: _figures("root", 648.0, 6, 3.2, 19).left_mm,
        # "Approximately": equal temperament's twelfth is 2 cents narrow of 3 : 1.
        tolerance=2e-3,
        sources=(_THIRD,),
        setting=_setting("root", 648.0, 6, 3.2, 19),
    ),
    Case(
        key="thin",
        unit="mm",
        expected=lambda: 0.0843 * _MM,
        measured=lambda: _figures("root", 25.5 * _MM, 1, 0.094 * _MM, 12).needed_mm,
        # Another model of the same string; the two differ by 4 to 5 % for all six.
        tolerance=0.06,
        sources=(_calculator(1, "0.094", "0.0843"),),
        setting=_setting("root", 647.7, 1, 2.3876, 12),
    ),
    Case(
        key="thick",
        unit="mm",
        expected=lambda: 0.2225 * _MM,
        measured=lambda: _figures("root", 25.5 * _MM, 6, 0.125 * _MM, 12).needed_mm,
        tolerance=0.06,
        sources=(_calculator(6, "0.125", "0.2225"),),
        setting=_setting("root", 647.7, 6, 3.175, 12),
    ),
    Case(
        key="flat",
        unit="ct",
        expected=lambda: 12 * 1200 * math.log2(18 / 17) - 1200,
        # The string flat on the frets: the lengths alone.
        measured=lambda: _figures("eighteen", 648.0, 6, 0.0, 12).by_length,
        tolerance=1e-9,
        sources=(_RULE, _CENT),
        derived=True,
        setting=_setting("eighteen", 648.0, 6, 0.0, 12),
    ),
)
