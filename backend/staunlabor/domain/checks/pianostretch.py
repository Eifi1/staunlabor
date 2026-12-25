"""The piano whose octaves are too wide, checked: the width at which the second partial of a
string with ``B`` near 5·10⁻⁴ meets the note above, against the 1.3 cents of English
Wikipedia's "Piano acoustics"; a string of 220 Hz beside one of 442 Hz, against the two beats
a second of its "Piano tuning"; the lowest A of an upright, tuned octave by octave from A4,
against the −30 cents François Rigaud's thesis gives for the low bass; how often A4 and A5
beat when tuned by the numbers, and the width that silences their pair 4:2 (both derived
from the thesis's formulas).

Not read: Railsback (1938), Fletcher (1964), Young (1952) and Giordano (2015), whose papers
the two sources report: sold, or on servers that did not answer.

There is no time loop: the page draws the browser port (``simulate/pianostretch.ts``), held
to this engine by ``simulate/cases``; what is measured here is the engine's :func:`figures`
and :func:`tuned`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stretched_octave as engine

_THESIS = "https://hal.science/tel-01078150"
_RIGAUD = "F. Rigaud, “Models of music signals informed by physics”, thesis, Télécom ParisTech 2013, "

_ACOUSTICS = Source(
    cite="Wikipedia, “Piano acoustics”, §Inharmonicity coefficient and quantitative explanation of the Railsback curve",
    url="https://en.wikipedia.org/wiki/Piano_acoustics",
    quote="If an octave is tuned so that the second partial of the lower note coincides with the fundamental of the "
    "upper note, the ratio of the two fundamentals is 2√((1+4B)/(1+B)) rather than exactly 2. The resulting stretch is "
    "Δ_oct = 600 log₂ (1+4B)/(1+B) ≈ 2600 B cents, about 1.3 cents for B = 5×10⁻⁴.",
)
_TUNING = Source(
    cite="Wikipedia, “Piano tuning”",
    url="https://en.wikipedia.org/wiki/Piano_tuning",
    quote="Likewise, if a string tuned to 220 Hz (with a harmonic at 440 Hz) is played together with a string tuned at "
    "442 Hz, the same 2 Hz beat is heard.",
)
_ENDS = Source(
    cite=_RIGAUD + "§4.1",
    url=_THESIS,
    quote="Usually [Fletcher and Rossing, 1998; Martin and Ward, 1961] the stretching increases gradually from the "
    "mid-range (deviation about ± 5 cents) to the extreme parts of the keyboard, producing "
    "deviations down to −30 cents in the low bass and up to +30 cents in the high "
    "treble.",
)
_PARTIALS = Source(
    cite=_RIGAUD + "equation 2.23",
    url=_THESIS,
    quote="fn = nF0 √(1 + Bn²)",
)
_STIFFNESS = Source(
    cite=_RIGAUD + "§4.3",
    url=_THESIS,
    quote="We find sT ≃ 9.26 · 10⁻², yT ≃ −13.64.",
)
_OCTAVE = Source(
    cite=_RIGAUD + "§4.2.1, equation 4.2",
    url=_THESIS,
    quote="When tuning an “upper” octave interval (for instance A5 from A4), the cancellation of the beatings produced "
    "by the 2ρ-th partial (ρ ∈ N∗) of a reference note, indexed by m (A4), and the ρ-th partial of its octave, indexed "
    "by m + 12 (A5), can be done by tuning F0(m + 12) such as: F0(m + 12) = 2 F0(m) √((1 + B(m) · 4ρ²(m)) / (1 + B(m + 12) · "
    "ρ²(m)))",
)

#: The width at which 442 Hz stand above 220 Hz, cents.
_FORK_CENTS = 1200 * math.log2(442 / 440)


def _b(midi: int) -> float:
    """The grand's stiffness by hand: the treble's line and the bass's of table 4.1 (RWC3)."""
    return math.exp(0.0926 * midi - 13.64) + math.exp(-0.1239 * midi - 6.486)


def _numbers_beats() -> float:
    """A4's second partial less twice A4, Hz."""
    b = _b(69)
    return 2 * 440.0 * (math.sqrt(1 + 4 * b) / math.sqrt(1 + b) - 1)


def _four_two_cents() -> float:
    """The two first partials when 4·F₀·√(1 + 16B) of A4 is 2·F₀′·√(1 + 4B′) of A5, over 2 : 1, cents."""
    low, high = _b(69), _b(81)
    ideal = 2 * math.sqrt(1 + 16 * low) / math.sqrt(1 + 4 * high)
    return 1200 * math.log2(ideal * math.sqrt(1 + high) / math.sqrt(1 + low) / 2)


def _setting(strings: str, key: int, rule: str, stretch_cents: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets; ``stretch_cents`` counts where the rule is ``hand``."""
    return {"strings": strings, "key": key, "rule": rule, "stretch_cents": stretch_cents}


CASES: tuple[Case, ...] = (
    Case(
        key="textbook",
        unit="ct",
        expected=lambda: 1.3,
        measured=lambda: engine.figures(engine.Octave("grand", 45)).rules["first"],
        # F4 of the grand has B = 4.9e-4, not quite 5e-4, and the source rounds.
        tolerance=0.03,
        sources=(_ACOUSTICS,),
        setting=_setting("grand", 45, "first"),
    ),
    Case(
        key="fork",
        unit="Hz",
        expected=lambda: 2.0,
        measured=lambda: engine.figures(engine.Octave("ideal", 37, _FORK_CENTS)).pairs[0].beats_hz,
        tolerance=1e-6,
        sources=(_TUNING,),
        setting=_setting("ideal", 37, "hand", _FORK_CENTS),
    ),
    Case(
        key="bass",
        unit="ct",
        expected=lambda: -30.0,
        measured=lambda: engine.tuned("upright", "tuner")[0][1],
        # The source gives a round, typical value; pianos differ.
        tolerance=0.05,
        sources=(_ENDS,),
        setting=_setting("upright", 1, "tuner"),
    ),
    Case(
        key="numbers",
        unit="Hz",
        expected=_numbers_beats,
        measured=lambda: engine.figures(engine.Octave()).pairs[0].beats_hz,
        tolerance=1e-6,
        sources=(_PARTIALS, _STIFFNESS),
        derived=True,
        setting=_setting("grand", 49, "numbers"),
    ),
    Case(
        key="four_two",
        unit="ct",
        expected=_four_two_cents,
        measured=lambda: engine.figures(engine.Octave()).rules["second"],
        tolerance=1e-6,
        sources=(_OCTAVE, _PARTIALS, _STIFFNESS),
        derived=True,
        setting=_setting("grand", 49, "second"),
    ),
)
