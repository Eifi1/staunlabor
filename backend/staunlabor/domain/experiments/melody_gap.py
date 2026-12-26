"""The missing piece one hears anyway (the page ``missingpiece``): one note is cut out of a tune, a noise covers the hole,
and the notes around it say which one it must have been.

**Two things are needed.** Nothing may prove that the hole is empty: only a noise that would have hidden the note leaves that
open, silence does not. Whether it would have is :func:`continuity_illusion.limit_db`, the ear's filter as on the page of the
tone behind the noise. And something has to say what belongs there: the surroundings. In Warren's sentence of 1970 that was a
word with a cough in it; here it is a tune, since notes can be counted and need no language.

**What the surroundings say** (:func:`chances`), Temperley's probabilistic model of melody (*Cognitive Science* 32, 418,
2008), its numbers counted in 6,149 European folk melodies. A tune has a key ``k`` (major with 0.88, minor with 0.12, each of
the twelve alike) and a central pitch ``c`` (normal, mean 68, variance 13.2, whole semitones). Every note is drawn by the
product of three profiles, scaled to the sum 1: close to the centre (variance 29), close to the note before (variance 7.2; the
first note goes without), and by its place in the key (:data:`MAJOR`, :data:`MINOR`). The chance of a run of notes is the
product over its notes, summed over all keys and centres.

**The hole** (this module's own step). Temperley asks for the next note from those before it. Here every pitch is put into the hole
by turns, the chance of the whole run worked out, notes after the hole included, and divided by the sum over all pitches: Bayes'
rule. ``before`` and ``after`` say how many notes are heard on either side.

**What it leaves out.** The model knows no particular tune, no rhythm, no harmony and no direction: that a scale goes on upwards
is news to it. It says which note is likely, not how surely one is taken in: in DeWitt and Samuel's experiments (1990) familiar and
predictable tunes made the exchange easier to notice, and only in scales and chords did the key strengthen the effect.
No time loop and no random number: the browser port (``simulate/missingpiece.ts``) gives the same figures.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache
from typing import Literal

from staunlabor.domain.experiments import continuity_illusion

Tune = Literal["ode", "twinkle", "scale", "pair", "dice"]
Fill = Literal["silence", "noise"]
FILLS: tuple[Fill, ...] = ("silence", "noise")

#: The tunes in semitones, middle C being 60: the beginnings of the Ode to Joy and of "Ah ! vous dirai-je, maman" (the star's
#: tune) and the scale up and down, in C major; Temperley's two notes and a third; and fifteen of thirteen pitches drawn by lot.
TUNES: dict[Tune, tuple[int, ...]] = {
    "ode": (64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62),
    "twinkle": (60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60),
    "scale": (60, 62, 64, 65, 67, 69, 71, 72, 71, 69, 67, 65, 64, 62, 60),
    "pair": (58, 60, 62),
    "dice": (62, 64, 69, 63, 68, 66, 63, 71, 60, 69, 60, 60, 66, 68, 70),
}

#: How often each step of the key occurs, from its keynote up in semitones (Temperley 2008, figure 4).
MAJOR = (0.184, 0.001, 0.155, 0.003, 0.191, 0.109, 0.005, 0.214, 0.001, 0.078, 0.004, 0.055)
MINOR = (0.192, 0.005, 0.149, 0.179, 0.002, 0.144, 0.002, 0.201, 0.038, 0.012, 0.053, 0.022)
#: The share of tunes in a major key, and the central pitch's mean and variance (his table 1).
MAJOR_SHARE = 0.88
CENTRE_MEAN = 68
CENTRE_VAR = 13.2
#: The variances of the range and of the step from one note to the next, semitones squared (his table 1).
RANGE_VAR = 29.0
STEP_VAR = 7.2

#: The central pitches summed over: 24 semitones about the mean, more than six standard deviations.
CENTRES = range(CENTRE_MEAN - 24, CENTRE_MEAN + 25)
#: How far from its middle a profile is summed, semitones.
REACH = 30
#: The pitches put into the hole: two octaves, F below middle C to F an octave and a half above it.
PITCHES = range(53, 78)

#: The page's sound: the tune's level and the noise's, dB, and the noise's band about its middle.
TONE_DB = 55.0
NOISE_DB = 75.0
NOISE_HZ = 370.0
NOISE_OCT = 1.5


@dataclass(frozen=True)
class Setup:
    """A tune, the note cut out of it (counted from 1), how many notes are heard on either side, and what fills the hole."""

    tune: Tune = "ode"
    cut: int = 7
    before: int = 14
    after: int = 14
    fill: Fill = "noise"

    def __post_init__(self) -> None:
        if self.tune not in TUNES:
            raise ValueError("the tune is one of the page's five")
        if self.fill not in FILLS:
            raise ValueError("the hole is filled with silence, noise ")
        if not 1 <= self.cut <= len(TUNES[self.tune]):
            raise ValueError("the note cut out is one of the tune's")
        if min(self.before, self.after) < 0:
            raise ValueError("the notes heard on either side are none or more")


def _bell(away: float, variance: float) -> float:
    return math.exp(-away * away / (2 * variance))


@cache
def _all_steps(to_centre: int, place: int, minor: bool) -> float:
    """The three profiles' product summed over every next note: ``to_centre`` semitones up from the note before to the centre,
    ``place`` the note before in the key."""
    profile = MINOR if minor else MAJOR
    return sum(
        _bell(step, STEP_VAR) * _bell(step - to_centre, RANGE_VAR) * profile[(place + step) % 12]
        for step in range(-REACH, REACH + 1)
    )


@cache
def _all_starts(place: int, minor: bool) -> float:
    """The same for a first note, which has none before it; ``place`` is the centre in the key."""
    profile = MINOR if minor else MAJOR
    return sum(_bell(away, RANGE_VAR) * profile[(place + away) % 12] for away in range(-REACH, REACH + 1))


def note_chance(pitch: int, last: int | None, centre: int, tonic: int, minor: bool) -> float:
    """The chance of ``pitch`` after ``last`` in one key about one central pitch."""
    share = _bell(pitch - centre, RANGE_VAR) * (MINOR if minor else MAJOR)[(pitch - tonic) % 12]
    if last is None:
        return share / _all_starts((centre - tonic) % 12, minor)
    return share * _bell(pitch - last, STEP_VAR) / _all_steps(centre - last, (last - tonic) % 12, minor)


def _run(notes: Sequence[int], last: int | None, centre: int, tonic: int, minor: bool) -> float:
    chance = 1.0
    for pitch in notes:
        chance *= note_chance(pitch, last, centre, tonic, minor)
        last = pitch
    return chance


def weights(before: Sequence[int], after: Sequence[int]) -> list[float]:
    """The chance of ``before``, each of :data:`PITCHES` in turn, and ``after``, summed over all keys and centres."""
    total = [0.0] * len(PITCHES)
    all_centres = sum(_bell(c - CENTRE_MEAN, CENTRE_VAR) for c in CENTRES)
    last = before[-1] if before else None
    for minor in (False, True):
        key = (1 - MAJOR_SHARE if minor else MAJOR_SHARE) / 12
        for tonic in range(12):
            for centre in CENTRES:
                rest = key * _bell(centre - CENTRE_MEAN, CENTRE_VAR) / all_centres
                rest *= _run(before, None, centre, tonic, minor)
                # From the second note after the hole on, what stands in the hole no longer matters.
                rest *= _run(after[1:], after[0], centre, tonic, minor) if after else 1
                for i, pitch in enumerate(PITCHES):
                    total[i] += rest * _run((pitch, *after[:1]), last, centre, tonic, minor)
    return total


def chances(s: Setup) -> list[float]:
    """How likely each of :data:`PITCHES` is in the hole, given the notes heard on both sides."""
    notes = TUNES[s.tune]
    at = s.cut - 1
    found = weights(notes[max(0, at - s.before) : at], notes[at + 1 : at + 1 + s.after])
    whole = sum(found)
    return [w / whole for w in found]


def choices(tune: Tune) -> tuple[float, float, float]:
    """Among how many equally likely notes one would have to choose, over all notes of ``tune`` cut out in turn: with none
    heard, with those before the hole, and with those on both sides. Two to the power of the mean surprise in bits."""
    many = len(TUNES[tune])

    def mean(before: int, after: int) -> float:
        cuts = (figures(Setup(tune, cut, before, after)).bits for cut in range(1, many + 1))
        return float(2 ** (sum(cuts) / many))

    return mean(0, 0), mean(many, 0), mean(many, many)


def spare_db(s: Setup) -> float:
    """How far below the loudest tone that the filling would hide the missing note lies, dB; under naught it would be heard."""
    hz = 440 * 2 ** ((TUNES[s.tune][s.cut - 1] - 69) / 12)
    filled = continuity_illusion.Setup(
        fill=s.fill,
        tone_db=TONE_DB,
        noise_db=NOISE_DB,
        noise_hz=NOISE_HZ,
        wide_oct=NOISE_OCT,
    )
    return continuity_illusion.limit_db(filled, hz) - TONE_DB


@dataclass(frozen=True)
class GapFigures:
    #: How likely each of the pitches from 53 to 77 is in the hole.
    chances: list[float]
    #: The likeliest pitch and its chance.
    guess: int
    guess_chance: float
    #: The note cut out, its chance, its place among the pitches (1 is the likeliest) and its surprise, bits.
    missing: int
    missing_chance: float
    place: int
    bits: float
    #: How far the missing note lies below what the filling hides, dB.
    spare_db: float


def figures(s: Setup) -> GapFigures:
    """The page's numbers for ``s``."""
    found = chances(s)
    missing = TUNES[s.tune][s.cut - 1]
    chance = found[missing - PITCHES[0]]
    best = max(found)
    return GapFigures(
        chances=found,
        guess=PITCHES[found.index(best)],
        guess_chance=best,
        missing=missing,
        missing_chance=chance,
        place=1 + sum(other > chance for other in found),
        bits=-math.log2(chance),
        spare_db=spare_db(s),
    )
