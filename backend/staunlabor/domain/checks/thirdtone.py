"""The third tone, checked: the 229 Hz J. Wolfe (UNSW) gives for the piano's third on 880 Hz, and the two thirds of a semitone it is
out of tune by; the 800 Hz of the auditory demonstrations' 1000 and 1200 Hz; the level from which Goldstein's listeners heard the
difference tone, which the page's curve, set at 100 dB, misses by 8 dB; the two decibels for one of a second-order bend (derived);
and its strength at 80 dB, against the squared wave multiplied out and summed over whole periods (derived).

Goldstein's 15 % at 100 dB is where the curve is set, so it is no check. His paper was read as the abstract the publisher
deposits with Crossref. The measured values are :func:`figures`', the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import difference_tone as engine

_WOLFE = "https://www.phys.unsw.edu.au/jw/tartini-temperament.html"
_WOLFE_CITE = "J. Wolfe, “Tartini tones and temperament: an introduction for musicians”, UNSW Sydney"

_THIRD = Source(
    cite=_WOLFE_CITE,
    url=_WOLFE,
    quote="You have the third above (C#6), and let's say you are playing that as an equal tempered third, at 1109 Hz. Both of "
    "you hear an annoying, buzzy low note, whose frequency turns out to be the difference between those of your notes: 229 Hz in "
    "this case. This is the Tartini tone or terzo suono",
)
_SHARP = Source(
    cite=_WOLFE_CITE,
    url=_WOLFE,
    quote="In the example above, it's an ugly surprise, because 229 Hz is not in your chord: it's 66 cents or two thirds of a "
    "semitone sharper than A3 (220 Hz)",
)
_ET = Source(
    cite=_WOLFE_CITE,
    url=_WOLFE,
    quote="it uses equal thirds and equal semitones (whose ratios are respectively 2 1/3 (major), 2 1/4 (minor) and 2 1/12 ).",
)
_ASA = Source(
    cite="“ASA 34 – Aural Combination Tones”, the Acoustical Society's auditory demonstrations, at CCRMA, Stanford",
    url="https://ccrma.stanford.edu/%7Emalcolm/correlograms/text/68%20Aural%20Combination%20Tones.html",
    quote="In this demonstration two tones of 1000 and 1200 Hz are presented. When an 804-Hz probe tone is added, it beats with "
    "the 800-Hz aural combination tone.",
)
_ORDERS = Source(
    cite="“ASA 34 – Aural Combination Tones”, the Acoustical Society's auditory demonstrations, at CCRMA, Stanford",
    url="https://ccrma.stanford.edu/%7Emalcolm/correlograms/text/68%20Aural%20Combination%20Tones.html",
    quote="Two prominent difference tones are the quadratic difference tone f2 - f1, (sometimes referred to simply as “the "
    "difference tone”) and the cubic difference tone 2f1 - f2.",
)
_GOLDSTEIN = Source(
    cite="J. L. Goldstein, “Auditory Nonlinearity”, J. Acoust. Soc. Am. 41 (1967), 676–699, abstract",
    url="https://doi.org/10.1121/1.1910396",
    quote="In contrast, the difference tone was audible only for stimulus levels above 50 dB sensation level (SL), grew to 15% "
    "relative distortion only for estimated stimulus levels exceeding 100 dB SL, and was relatively insensitive to frequency "
    "interval.",
)
_SLOPE = Source(
    cite="Wikipedia, “Second-order intercept point”, §Definition",
    url="https://en.wikipedia.org/wiki/Second-order_intercept_point",
    quote="At low power levels, the fundamental output power rises in a one-to-one ratio (in terms of dB) of the input power, "
    "while the second-order output power rises in a two-to-one ratio.",
)
_SQUARE = Source(
    cite="Wikipedia, “Second-order intercept point”, §Two-tone analysis",
    url="https://en.wikipedia.org/wiki/Second-order_intercept_point",
    quote="There will be output at the fundamental frequencies, and the output due to second-order effects will be at DC, twice "
    "the input frequencies, and the sum and difference of the input frequencies.",
)

#: 880 Hz with the piano's third above it, 1108.73 Hz; the source rounds it to 1109.
_PIANO_HZ = 880 * 2 ** (1 / 3)


def _figures(**change: float | str) -> engine.ThirdFigures:
    return engine.figures(engine.Setup(**change))  # type: ignore[arg-type]


def _setting(**change: float | str) -> dict[str, float | str]:
    return {"first_hz": 880.0, "second_hz": 1100.0, "level_db": 80.0, "bend": "one_side", **change}


def _summed_share() -> float:
    """The part at 220 Hz of the added ``a·(cos + cos)²``, summed over 1/220 s, against one tone; ``a·A`` is 15 % at 100 dB."""
    amplitude, steps = 10 ** (-20 / 20), 1000
    total = 0.0
    for i in range(steps):
        turn = 2 * math.pi * i / steps
        x = amplitude * (math.cos(4 * turn) + math.cos(5 * turn))
        total += 0.15 * x * x * math.cos(turn)
    return 100 * 2 * total / steps / amplitude


CASES: tuple[Case, ...] = (
    Case(
        key="piano_third",
        unit="Hz",
        # 1109 − 880.
        expected=lambda: 229.0,
        measured=lambda: _figures(second_hz=1109.0).third_hz or 0.0,
        tolerance=1e-9,
        sources=(_THIRD,),
        setting=_setting(second_hz=1109.0),
    ),
    Case(
        key="out_of_tune",
        unit="ct",
        expected=lambda: 66.0,
        # 67.4 cents from the unrounded third; the source's rounded 229 Hz would be 69.
        measured=lambda: _figures(second_hz=_PIANO_HZ).off_cents or 0.0,
        tolerance=0.03,
        sources=(_SHARP, _ET),
        setting=_setting(second_hz=_PIANO_HZ),
    ),
    Case(
        key="cubic",
        unit="Hz",
        # 2 · 1000 − 1200.
        expected=lambda: 800.0,
        measured=lambda: _figures(first_hz=1000.0, second_hz=1200.0, bend="both_sides").third_hz or 0.0,
        tolerance=1e-9,
        sources=(_ASA, _ORDERS),
        setting=_setting(first_hz=1000.0, second_hz=1200.0, bend="both_sides"),
    ),
    Case(
        key="heard_from",
        unit="dB",
        expected=lambda: 50.0,
        # 58.2 dB: the curve is set at the source's other end, 15 % at 100 dB, and grows faster than the ear's tone did.
        measured=lambda: _figures().from_db or 0.0,
        tolerance=0.2,
        sources=(_GOLDSTEIN,),
        setting=_setting(level_db=59.0),
    ),
    Case(
        key="two_for_one",
        unit="dB",
        # Both flutes 10 dB louder, two to one: 20 dB.
        expected=lambda: 2 * 10.0,
        measured=lambda: (_figures(level_db=90.0).third_db or 0.0) - (_figures(level_db=80.0).third_db or 0.0),
        tolerance=1e-9,
        sources=(_SLOPE,),
        derived=True,
        setting=_setting(level_db=90.0),
    ),
    Case(
        key="squared",
        unit="%",
        expected=_summed_share,
        measured=lambda: 100 * (_figures().share or 0.0),
        tolerance=1e-9,
        sources=(_SQUARE, _GOLDSTEIN),
        derived=True,
        setting=_setting(),
    ),
)
