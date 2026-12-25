"""The piano whose octaves are too wide (the page ``pianostretch``): two strings an octave
apart, tuned by the numbers or by ear, and what that adds up to over the keyboard.

**The strings.** A steel string is a little stiff, so its partials lie above the whole
multiples: ``f_n = n·F₀·√(1 + B·n²)`` (Rigaud's thesis, hal tel-01078150, equation 2.23, after
Fletcher). ``B`` along the keyboard is the thesis's sum of two exponentials, one for each
bridge (4.3, 4.4), with the treble's numbers of §4.3 and the bass's of tables 4.1 and 4.2:
``grand`` is the grand piano RWC3, ``upright`` the upright ENSTDkCl. ``ideal`` has no stiffness.

**The octave.** The partial ``2ρ`` of the lower string lies beside the partial ``ρ`` of the
upper one; the two beat as often as their frequencies differ. That pair falls silent when the
octave is wider than 2 : 1 by :func:`needed` (the thesis's 4.2, here for the first partials,
which is what a tuning device reads): more for every higher pair, so no width silences all.

**The tuner.** Which pair a tuner listens to falls from the bass to the treble; the thesis fits
a smooth curve to the octaves of tuned pianos (4.5), values between two pairs being a
compromise. For the grand the curve of that piano itself, for the upright the mean of three
grands with which the thesis proposes its tuning. From A4 = 440 Hz the A's are tuned octave by
octave (:func:`tuned`); the thesis's shift of the whole curve (its ``d_g``) is left out.

**What it leaves out.** That the strings move their bridge, which shifts low partials; three
strings to a note; how loud each partial is and how it dies away; every interval but the
octave, on which a tuner listens as well; the ear, which likes octaves wide even without stiff
strings when the two tones sound one after the other, though hardly when they sound together (Jaatinen and
Pätynen, J. Acoust. Soc. Am. 152, 1146, 2022). The strings are the
thesis's smooth curves, not the measured single ones.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The strings the visitor may take, and the rules an octave may be tuned by: by the numbers, the first common pair of
#: partials silent, the second one silent, as the tuner does.
STRINGS = ("grand", "upright", "ideal")
RULES = ("numbers", "first", "second", "tuner")
#: The lower key, counted from the keyboard's left end; the upper one is an octave higher. Key 49 is A4.
KEYS = (1, 76)
#: How much wider than 2 : 1 the octave may be made, cents.
STRETCH_CENTS = (-10.0, 45.0)
A4_KEY = 49
A4_HZ = 440.0
OCTAVE = 12
#: The thesis counts keys as MIDI does: A4 is 69.
MIDI = 20
#: ln B of the treble bridge, a key's slope and the start (§4.3).
TREBLE = (0.0926, -13.64)
#: The same of the bass bridge: table 4.1, RWC3, and table 4.2, ENSTDkCl.
BASS = {"grand": (-0.1239, -6.486), "upright": (-0.0864, -6.336)}
#: The tuner's curve, κ, m₀ and α: table 4.1, RWC3, and table 4.2's mean of three grands.
TUNER = {"grand": (3.470, 58.03, 15.93), "upright": (3.715, 56.59, 25.15)}
#: The pairs of partials shown: 2:1, 4:2 … 10:5.
PAIRS = 5
#: A pair beating less often than this, a second, counts as silent: one beat in twenty seconds.
SILENT_HZ = 0.05
#: A pair above this, Hz, is not heard.
AUDIBLE_HZ = 20000.0


@dataclass(frozen=True)
class Octave:
    """The strings, the lower key and how much wider than 2 : 1 the octave is tuned, cents."""

    strings: str = "grand"
    key: int = A4_KEY
    stretch_cents: float = 0.0

    def __post_init__(self) -> None:
        if self.strings not in STRINGS:
            raise ValueError("the strings are grand, upright or ideal")
        if self.key not in range(KEYS[0], KEYS[1] + 1):
            raise ValueError("the lower key is a whole number from 1 to 76")
        if not STRETCH_CENTS[0] <= self.stretch_cents <= STRETCH_CENTS[1]:
            raise ValueError("the octave is -10 to 45 cents wider than 2 : 1")


@dataclass(frozen=True)
class Pair:
    """The upper string's partial ``number`` and the lower's of twice that number: their frequencies, Hz, how far the
    upper's lies above the lower's, cents, how often the two beat a second, and whether they can be heard."""

    number: int
    lower_hz: float
    upper_hz: float
    offset_cents: float
    beats_hz: float
    audible: bool


@dataclass(frozen=True)
class OctaveFigures:
    """What the page shows: the two first partials, Hz, the two strings' stiffness ``B``, the pairs, the widths, cents,
    each rule asks for, and the numbers of the pairs that are heard and silent."""

    lower_hz: float
    upper_hz: float
    lower_b: float
    upper_b: float
    pairs: tuple[Pair, ...]
    rules: dict[str, float]
    silent: tuple[int, ...]


def stiffness(strings: str, key: float) -> float:
    """The inharmonicity coefficient ``B`` of a key's string."""
    if strings == "ideal":
        return 0.0
    m = key + MIDI
    slope, start = BASS[strings]
    return math.exp(slope * m + start) + math.exp(TREBLE[0] * m + TREBLE[1])


def listened(strings: str, key: float) -> float:
    """The pair the tuner listens to in the octave above ``key``: 1 is 2:1, 2 is 4:2, between them a compromise."""
    if strings == "ideal":
        return 1.0
    kappa, middle, width = TUNER[strings]
    return kappa / 2 * (1 - math.erf((key + MIDI - middle) / width)) + 1


def equal_hz(key: float) -> float:
    """A key's frequency by the numbers: equal steps from A4 = 440 Hz, twelve to a doubling."""
    return A4_HZ * 2 ** ((key - A4_KEY) / OCTAVE)


def partial_hz(first_hz: float, b: float, n: int) -> float:
    """Partial ``n`` of a string whose first partial is ``first_hz``."""
    return n * first_hz * math.sqrt((1 + b * n * n) / (1 + b))


def needed(strings: str, key: float, pair: float) -> float:
    """How much wider than 2 : 1, cents, the octave above ``key`` must be for its pair 2ρ : ρ to fall silent."""
    low, high = stiffness(strings, key), stiffness(strings, key + OCTAVE)
    squared = pair * pair
    return 600 * math.log2((1 + 4 * squared * low) * (1 + high) / ((1 + squared * high) * (1 + low)))


def stretch(strings: str, key: float, rule: str) -> float:
    """How much wider than 2 : 1, cents, a rule tunes the octave above ``key``."""
    if rule not in RULES:
        raise ValueError("an octave is tuned by the numbers, by the first or second pair, or as the tuner does")
    if rule == "numbers":
        return 0.0
    return needed(strings, key, {"first": 1.0, "second": 2.0}.get(rule) or listened(strings, key))


def tuned(strings: str, rule: str) -> tuple[tuple[int, float], ...]:
    """Every A of the keyboard and how far, cents, it ends above its frequency by the numbers, tuned from A4 octave by
    octave."""
    off = {A4_KEY: 0.0}
    for key in range(A4_KEY, KEYS[1], OCTAVE):
        off[key + OCTAVE] = off[key] + stretch(strings, key, rule)
    for key in range(A4_KEY - OCTAVE, 0, -OCTAVE):
        off[key] = off[key + OCTAVE] - stretch(strings, key, rule)
    return tuple(sorted(off.items()))


def figures(octave: Octave) -> OctaveFigures:
    """The octave as it stands: the lower string at its frequency by the numbers, the upper one wider by the stretch."""
    low, high = stiffness(octave.strings, octave.key), stiffness(octave.strings, octave.key + OCTAVE)
    lower = equal_hz(octave.key)
    upper = 2 * lower * 2 ** (octave.stretch_cents / 1200)
    pairs = []
    for number in range(1, PAIRS + 1):
        below, above = partial_hz(lower, low, 2 * number), partial_hz(upper, high, number)
        offset = 1200 * math.log2(above / below)
        pairs.append(Pair(number, below, above, offset, abs(above - below), max(below, above) <= AUDIBLE_HZ))
    return OctaveFigures(
        lower_hz=lower,
        upper_hz=upper,
        lower_b=low,
        upper_b=high,
        pairs=tuple(pairs),
        rules={rule: stretch(octave.strings, octave.key, rule) for rule in RULES},
        silent=tuple(p.number for p in pairs if p.audible and p.beats_hz < SILENT_HZ),
    )
