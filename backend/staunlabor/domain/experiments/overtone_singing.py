"""Two notes from one mouth (the page ``overtonesing``): a singer holds one low note, and two resonances of the mouth and throat,
drawn together, lift a single partial of it out so far that it is heard as a second note.

**The voice** is one source with partials at ``n·f₀``. It leaves the vocal folds falling by 12 dB an octave, the lips give 6 back
(as on the page ``vowels``, after Klatt 1980), so the ``n``-th partial starts out ``1/n`` as strong as the first.

**The mouth and throat** are a filter with five resonances: Klatt's product with his default widths, :func:`vowel_tubes.transfer`.
Where they stand is taken from C. Bergevin et al., "Overtone focusing in biphonic Tuvan throat singing", *eLife* 9, e50476 (2020):
:data:`SPOKEN_HZ` are their model's in ordinary singing, and for the second note the second and third meet at one frequency. They
found that a narrow place behind the upper teeth brings the two together and that one at the uvula sets where they meet.

**The page's own step** is the way from one to the other: with the tongue ``tight`` per cent of the way up both resonances have gone
that share of a straight way to the ``target``. The first, fourth and fifth stay where they were. The mouth's shape itself is not
computed.

**When there are two notes** (:data:`CLEAR_DB`): in the three singers measured the partials beside the melody's were 15 to 35 dB
weaker. The page asks for the 15, and for the two resonances to be nearer to each other than two partials are.

**Left out**: why hearing takes the partial for a voice of its own, which the paper calls an open question; what the narrow places do
to the other resonances and to the widths; the throat's own pressed voice and the second vibration in the styles with a very low
drone; the second focus near 3 kHz of one of the singers; vibrato and breath.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.vowel_tubes import transfer

Kind = Literal["two", "miss", "vowel"]

#: The five resonances in ordinary singing, Hz (Bergevin et al., "Computational modeling").
SPOKEN_HZ = (529.0, 1544.0, 2438.0, 3094.0, 4236.0)
#: By how much the melody's partial has to stand above its louder neighbour, dB: the least of the singers' 15 to 35.
CLEAR_DB = 15.0
#: From here on a partial can be the melody, and up to here partials are reckoned, Hz.
MELODY_HZ = 700.0
TOP_HZ = 3500.0
#: The page's ends: the drone, where the two resonances meet, and how far the tongue's tip is up, per cent.
PITCH_HZ = (100.0, 200.0)
TARGET_HZ = (800.0, 2600.0)
TIGHT = (0.0, 100.0)


@dataclass(frozen=True)
class Song:
    """The drone, the frequency at which the second and third resonance meet, and how far they have come, per cent."""

    pitch_hz: float = 150.0
    target_hz: float = 1200.0
    tight: float = 100.0

    def __post_init__(self) -> None:
        for name, (low, high) in {"pitch_hz": PITCH_HZ, "target_hz": TARGET_HZ, "tight": TIGHT}.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class SongFigures:
    """The strongest partial from :data:`MELODY_HZ` on and its frequency; how far it stands above its louder neighbour and above
    the drone's first partial, dB; how far apart the two resonances are; the nearest piano key, in semitones above the drone, and
    how far the partial is off it, in hundredths of a semitone."""

    kind: Kind
    partial: int
    melody_hz: float
    lead_db: float
    over_drone_db: float
    gap_hz: float
    key: int
    off_cents: float


def resonances_hz(song: Song) -> tuple[float, ...]:
    """The five resonances, the second and third on their way to the target."""
    first, second, third, fourth, fifth = SPOKEN_HZ
    share = song.tight / 100
    # Once there they stand on the target itself, not a rounding beside it.
    return (
        first,
        share * song.target_hz + (1 - share) * second,
        share * song.target_hz + (1 - share) * third,
        fourth,
        fifth,
    )


def envelope_db(song: Song, hz: float) -> float:
    """How strong a partial at ``hz`` leaves the lips, dB against the drone's first partial at the vocal folds."""
    return 20 * math.log10(transfer(hz, resonances_hz(song)) * song.pitch_hz / hz)


def partials_db(song: Song) -> tuple[float, ...]:
    """The strength of every partial up to :data:`TOP_HZ`, dB, the drone's first partial first."""
    return tuple(envelope_db(song, n * song.pitch_hz) for n in range(1, int(TOP_HZ / song.pitch_hz) + 1))


def figures(song: Song) -> SongFigures:
    """Which partial stands out, by how much, and which note it is."""
    levels = partials_db(song)
    # The last one has no upper neighbour to stand out from.
    candidates = [n for n in range(2, len(levels)) if n * song.pitch_hz >= MELODY_HZ]
    n = max(candidates, key=lambda m: levels[m - 1])
    lead = levels[n - 1] - max(levels[n - 2], levels[n])
    _, second, third, *_ = resonances_hz(song)
    gap = third - second
    semitones = 12 * math.log2(n)
    key = round(semitones)
    kind: Kind = "vowel" if gap >= song.pitch_hz else "two" if lead >= CLEAR_DB else "miss"
    return SongFigures(
        kind=kind,
        partial=n,
        melody_hz=n * song.pitch_hz,
        lead_db=lead,
        over_drone_db=levels[n - 1] - levels[0],
        gap_hz=gap,
        key=key,
        off_cents=100 * (semitones - key),
    )
