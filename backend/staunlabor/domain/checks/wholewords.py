"""The word that helps its letter, checked: the model against the simulations McClelland and Rumelhart published with it,
and against its own rule worked out by hand.

``in_words`` and ``by_itself`` are the averages over the 48 words of the page's English pairs; the paper's list had other words, 40
pairs of them, and its vocabulary 1,179 words where ours has 766. Three and four per cent are allowed for that. ``near`` sets one
near-word of ours against the paper's average over its own; four per cent again. ``settles`` is the height a letter in a word
climbs to without a mask: "toward a .8", a one-digit figure the paper gives for WORK, held to two per cent. That the model
agrees with its authors' own runs says it is built as theirs; whether people read so is another question, and the page's.

``by_hand`` and ``no_way_back`` are derived: a letter that gets nothing from any word follows one line of arithmetic, a geometric series,
which the paper's equations 1 to 4 give but do not state.
"""

from __future__ import annotations

from functools import cache

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import word_superiority as engine

_PAPER = (
    "J. L. McClelland, D. E. Rumelhart, “An interactive activation model of context effects in letter perception: Part 1. An account "
    "of basic findings”, Psychological Review 88 (1981) 375, "
)
_URL = "https://stanford.edu/~jlmcc/papers/McClellandRumelhart81.pdf"

_SIMULATED = Source(
    cite=_PAPER + "p. 391",
    url=_URL,
    quote="The value used for the run reported below was 15 cycles. … The simulation replicated the experimental data shown in Table 2 "
    "quite closely. Accuracy on the forced choice was 81% correct for the letters embedded in words and 66% correct for letters in "
    "an unrelated (#) context.",
)
_PEOPLE = Source(
    cite=_PAPER + "Table 2 (after Johnston and McClelland 1973)",
    url=_URL,
    quote="Effect of Display Conditions on Proportion of Correct Forced Choices in Word and Letter Perception … Bright target/patterned "
    "mask [Word] .80 [Letter with number signs] .65; Dim target/blank mask .78 .73",
)
_NEAR = Source(
    cite=_PAPER + "Table 3 (simulation of McClelland and Johnston 1977)",
    url=_URL,
    quote="[Word, Pseudoword, Single letter] Actual data … Average .80 .78 .66; Simulation … Average .80 .78 .67",
)
_SETTLES = Source(
    cite=_PAPER + "p. 385",
    url=_URL,
    quote="Ultimately, the r reaches a level well below that of k where it remains, and the k pushes toward a .8 activation level.",
)
_CHANGE = Source(
    cite=_PAPER + "pp. 380–381, equations 1 to 4",
    url=_URL,
    quote="as the activation of the unit approaches the maximum, the effect of the input is reduced to zero. M can be thought of as a "
    "basic scale factor of the model, and we have set its value to 1.0. … The new value of the activation of a node at time t + Δt is "
    "equal to the value at time t, minus the decay, plus the influence of its neighbors at time t",
)
_VALUES = Source(
    cite=_PAPER + "p. 386 and Table 1",
    url=_URL,
    quote="The decay rate of all nodes was set to the value of .07. … Feature-letter excitation .005; Feature-letter inhibition .15; "
    "Letter-word excitation .07; Letter-word inhibition .04; Word-word inhibition .21; Letter-letter inhibition 0; Word-letter "
    "excitation .30",
)
_ALONE = Source(
    cite=_PAPER + "p. 392",
    url=_URL,
    quote="Because they were presented in nonletter contexts, we assumed that these letters did not engage the word processing system "
    "at all.",
)
_FEEDBACK = Source(
    cite=_PAPER + "p. 389",
    url=_URL,
    quote="In the interactive activation model, the reason letters in words fare better than letters in nonwords is that they benefit "
    "from feedback that can drive them to higher activation levels.",
)


@cache
def _averages() -> tuple[float, float]:
    return engine.over_pairs()


def _flash(kind: str, mask_at: int = 15, feedback: float = 0.3) -> engine.Flash:
    return engine.flash(engine.Setup(kind=kind, mask_at=mask_at, feedback=feedback))


def _setting(kind: str, mask_at: int = 15, feedback: float = 0.3) -> dict[str, float | str]:
    return {"kind": kind, "mask_at": float(mask_at), "feedback": feedback}


def _by_hand() -> float:
    """All 14 strokes fit: 14 × 0.005 = 0.07 a cycle, and 0.07 is lost: a' = a + 0.07 (1 − a) − 0.07 a = 0.07 + 0.86 a, 15 times from 0."""
    return 0.5 * (1 - 0.86**15)


CASES: tuple[Case, ...] = (
    Case(
        key="in_words",
        unit="",
        expected=lambda: 0.81,
        measured=lambda: _averages()[0],
        # Other words and a smaller vocabulary than the paper's.
        tolerance=0.03,
        sources=(_SIMULATED, _PEOPLE),
        setting=_setting("word"),
    ),
    Case(
        key="by_itself",
        unit="",
        expected=lambda: 0.66,
        measured=lambda: _averages()[1],
        # Other letters than the paper's, and a mask that wipes at once.
        tolerance=0.04,
        sources=(_SIMULATED, _PEOPLE, _ALONE),
        setting=_setting("alone"),
    ),
    Case(
        key="near",
        unit="",
        expected=lambda: 0.78,
        measured=lambda: _flash("near").right,
        # One near-word against the average of many.
        tolerance=0.04,
        sources=(_NEAR,),
        setting=_setting("near"),
    ),
    Case(
        key="settles",
        unit="",
        expected=lambda: 0.8,
        measured=lambda: _flash("word", mask_at=40).active,
        # One digit, for another word.
        tolerance=0.02,
        sources=(_SETTLES,),
        setting=_setting("word", mask_at=40),
    ),
    Case(
        key="by_hand",
        unit="",
        expected=_by_hand,
        measured=lambda: _flash("alone").active,
        # The same arithmetic by another way: rounding only.
        tolerance=1e-9,
        sources=(_CHANGE, _VALUES, _ALONE),
        derived=True,
        setting=_setting("alone"),
    ),
    Case(
        key="no_way_back",
        unit="",
        expected=_by_hand,
        measured=lambda: _flash("word", feedback=0.0).active,
        tolerance=1e-9,
        sources=(_FEEDBACK, _CHANGE, _VALUES),
        derived=True,
        setting=_setting("word", feedback=0.0),
    ),
)
