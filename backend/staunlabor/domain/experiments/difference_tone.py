"""The third tone (the page ``thirdtone``): two flutes play, and one hears a third, lower tone that nobody plays.

Sound waves of ordinary loudness add up and leave no new tone behind. A new one needs something that answers out of proportion: a
bend in the line from what goes in to what comes out. The ear is such a thing ("they are thought to be caused sometimes by the
non-linearity of the inner ear", Wikipedia, "Combination tone"; J. Wolfe, UNSW, "Tartini tones and temperament"). This module
puts two equally loud pure tones, ``x = cos 2πf₁t + cos 2πf₂t``, through three lines.

**Straight.** ``y = x``: the two tones and nothing else.

**Bent to one side.** ``y = x + q·x²``. The square of the sum holds a tone at ``f₂ − f₁`` of the strength ``q`` (Wikipedia,
"Second-order intercept point", two-tone analysis), Tartini's third tone. Seen in time (:func:`moment`): the added ``x²`` never goes below naught,
and its mean over a swing is ``1 + cos 2π(f₂ − f₁)t``: it rises and falls with the beats, and that rise and fall is the tone.

**Bent on both sides alike.** ``y = x − k·x³``. The added part goes up as far as down, its mean stays naught and there is no tone at
``f₂ − f₁``; there is one at ``2f₁ − f₂``, of the strength ``¾k`` (the ``¾`` of ``3·cos²·cos``; derived).

**How strong** (:func:`share`, :func:`third_level_db`). ``q`` grows as the tones' amplitude, ``k`` as its square: 1 dB more on both
flutes gives 2 dB more third tone with the first bend and 3 dB with the second. The first is set by one measured value:
J. L. Goldstein, "Auditory nonlinearity" (J. Acoust. Soc. Am. 41, 1967, 676; the abstract): the difference tone "grew to 15%
relative distortion only for estimated stimulus levels exceeding 100 dB SL". So 15 % at 100 dB. The second's 5 % at 100 dB is
**assumed**, about the most a line of this shape can have before it turns back. Levels are above the threshold of hearing
(sensation level, SL), of each tone for itself.

**Where the ear is more than the model.** With 15 % at 100 dB the curve lets the difference tone begin at 58 dB; Goldstein's
listeners heard it from 50 dB on. For ``2f₁ − f₂`` the curve is plainly wrong: measured, its relative strength is "nearly
unaffected by stimulus level", 15 to 20 % at ``f₂/f₁ = 1.10``, and drops sharply for wider intervals. That is no gentle bend of
a line that is straight for faint sounds. Zwicker (Hearing Research 1, 1979, the abstract) concludes that the two tones arise in different
nonlinearities.

**What it leaves out.** The overtones of real flutes, each pair of which makes tones of its own and which also suggest a common
fundamental (the page ``missingtone``). Masking: the faint tone beside the loud ones. That a low tone needs more sound
to be heard at all. Bends outside the ear: a loudspeaker's, or the violin's, whose own third tone can be measured in the air
(Caselli, Cecchi and Masetti 2022).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Bend = Literal["straight", "one_side", "both_sides"]
State = Literal["straight", "unison", "vanishes", "slow", "low", "quiet", "heard"]

#: The bounds: the two flutes, Hz (all within a concert flute's C4 to C7), and how loud each plays, dB above the threshold.
FIRST_HZ = (400.0, 1040.0)
SECOND_HZ = (400.0, 2080.0)
LEVEL_DB = (40.0, 100.0)

#: The level the strengths are given for, dB, and what the bend adds there, against one of the played tones.
FULL_DB = 100.0
ONE_SIDE_SHARE = 0.15
BOTH_SIDES_SHARE = 0.05
#: Goldstein's measured share of 2f₁ − f₂ at an interval of 1.10, nearly the same at every level.
MEASURED_SHARE = (0.15, 0.2)
#: Two tones closer than this, Hz, are heard as beats or roughness, and a tone lower than it hardly as a tone.
SLOW_HZ = 50.0


@dataclass(frozen=True)
class Setup:
    #: The two flutes' tones, Hz, and how loud each is, dB above the threshold of hearing.
    first_hz: float = 880.0
    second_hz: float = 1100.0
    level_db: float = 80.0
    #: The line the sound goes through.
    bend: Bend = "one_side"

    def __post_init__(self) -> None:
        if not FIRST_HZ[0] <= self.first_hz <= FIRST_HZ[1]:
            raise ValueError("the first flute plays 400 to 1040 Hz")
        if not SECOND_HZ[0] <= self.second_hz <= SECOND_HZ[1]:
            raise ValueError("the second flute plays 400 to 2080 Hz")
        if not LEVEL_DB[0] <= self.level_db <= LEVEL_DB[1]:
            raise ValueError("the flutes are 40 to 100 dB above the threshold")
        if self.bend not in ("straight", "one_side", "both_sides"):
            raise ValueError("the line is straight, bent to one side or on both sides")


@dataclass(frozen=True)
class Moment:
    #: The two tones together, each of amplitude 1.
    both: float
    #: What the bend adds, for a strength of 1, and the mean of that over a swing.
    added: float
    mean: float


@dataclass(frozen=True)
class ThirdFigures:
    #: f₂ − f₁ and |2f₁ − f₂|, f₁ being the lower tone.
    difference_hz: float
    cubic_hz: float
    #: The third tone this line makes, or None.
    third_hz: float | None
    #: Its strength against one played tone, and its level, dB above the threshold.
    share: float | None
    third_db: float | None
    #: How loud each flute must be for the third tone to reach the threshold.
    from_db: float | None
    #: How far it is from the nearest octave of a played tone, cents.
    off_cents: float | None
    state: State


def extra(bend: Bend, x: float) -> float:
    """What the bend adds to ``x``, for a strength of 1: ``x²`` or ``−x³``."""
    return 0.0 if bend == "straight" else x * x if bend == "one_side" else -x * x * x


def moment(setup: Setup, ms: float) -> Moment:
    """The sound ``ms`` milliseconds after both flutes were at their crest together."""
    if not math.isfinite(ms):
        raise ValueError("a moment is a finite time")
    turn = 2 * math.pi * ms / 1000
    both = math.cos(turn * setup.first_hz) + math.cos(turn * setup.second_hz)
    slow = 1 + math.cos(turn * (setup.second_hz - setup.first_hz)) if setup.bend == "one_side" else 0.0
    return Moment(both=both, added=extra(setup.bend, both), mean=slow)


def share(bend: Bend, level_db: float) -> float:
    """The third tone's strength against one played tone: as the amplitude for the first bend, as its square for the second."""
    louder = 10 ** ((level_db - FULL_DB) / 20)
    if bend == "straight":
        return 0.0
    return ONE_SIDE_SHARE * louder if bend == "one_side" else BOTH_SIDES_SHARE * louder * louder


def third_level_db(bend: Bend, level_db: float) -> float | None:
    """How loud the third tone is, dB above the threshold: 2 or 3 dB more for each on both flutes."""
    part = share(bend, level_db)
    return None if part == 0 else level_db + 20 * math.log10(part)


def _from_db(bend: Bend) -> float:
    """Where :func:`third_level_db` is naught."""
    order = 2 if bend == "one_side" else 3
    full = ONE_SIDE_SHARE if bend == "one_side" else BOTH_SIDES_SHARE
    return ((order - 1) * FULL_DB - 20 * math.log10(full)) / order


def _off_cents(third_hz: float, setup: Setup) -> float:
    """From the nearest octave of either played tone to the third tone, cents."""
    away = []
    for played in (setup.first_hz, setup.second_hz):
        cents = 1200 * math.log2(third_hz / played)
        away.append(cents - 1200 * math.floor(cents / 1200 + 0.5))
    return away[0] if abs(away[0]) <= abs(away[1]) else away[1]


def _state(setup: Setup, difference_hz: float, third_hz: float, third_db: float | None) -> State:
    if setup.bend == "straight" or third_db is None:
        return "straight"
    if difference_hz == 0:
        return "unison"
    if third_hz == 0:
        return "vanishes"
    if difference_hz < SLOW_HZ:
        return "slow"
    if third_hz < SLOW_HZ:
        return "low"
    return "heard" if third_db > 0 else "quiet"


def figures(setup: Setup) -> ThirdFigures:
    """The page's figures."""
    lower, upper = sorted((setup.first_hz, setup.second_hz))
    difference, cubic = upper - lower, abs(2 * lower - upper)
    third = difference if setup.bend == "one_side" else cubic
    level = third_level_db(setup.bend, setup.level_db)
    state = _state(setup, difference, third, level)
    there = state not in ("straight", "unison", "vanishes")
    return ThirdFigures(
        difference_hz=difference,
        cubic_hz=cubic,
        third_hz=third if there else None,
        share=share(setup.bend, setup.level_db) if there else None,
        third_db=level if there else None,
        from_db=_from_db(setup.bend) if there else None,
        off_cents=_off_cents(third, setup) if there else None,
        state=state,
    )
