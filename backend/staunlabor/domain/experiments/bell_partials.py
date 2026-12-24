"""The note the bell does not have: a church bell's partials, and the note that is not
among them.

A struck bell sounds with many sine tones at once, its partials: hum, prime,
tierce, quint, nominal, and above them a row the clapper excites most, the
"rim" partials, which start with the nominal. The note everybody names, the
strike note, is mostly none of them. W. A. Hibbert (*The Quantification of
Strike Pitch and Pitch Shifts in Church Bells*, thesis, The Open University,
2008) shows it on the old 9th bell of St Mary-le-Tower, Ipswich (1866): it
strikes at about 362 Hz, and its partials have nothing there.

**The model** (:func:`series`, :func:`figures`). Where three rim partials stand
nearly as 2 : 3 : 4, the ear takes them for overtones and hears the missing 1:
the strike note is half the lowest of the three. "Nearly" is here three
quarters of a semitone for each interval (:data:`ALLOWED_CENTS`), **chosen for
this page** so that the rule finds the rows Hibbert found: from the nominal,
and once more from the partial I-7. Which row wins is decided by his listening
tests with one bell played at twelve heights: its lowest partial between about
500 and 1600 Hz (:data:`REGION_HZ`). A deep bell can so have two strike notes; above
the region no row is left and a real partial, the prime, is heard.

**The bells** (:data:`BELLS`). Twelve partials each (Freiburg eleven, its table
names no quint), measured from recordings (Hibbert, tables 1-1, 5-6 and 4-4): Ipswich 1866; Berlin's Freedom Bell, 1950,
tuned towards octaves; Freiburg's Hosanna, 1258, whose rim partials stand so
that the octave rule fails (half the nominal is 183 Hz, people hear 307) and
the 2 : 3 : 4 rule does not. A shift plays the whole bell higher or lower, as a
recording run faster or slower; his tests did that with the Ipswich bell alone.

**The fading** (:func:`level_db`). Strengths at the stroke are the mean of 15
bells (Hibbert, table 6-5), the same for all three here. Each partial falls to
60 % in a time: the hum in 1 s, the others in 0.2 s, the values Hibbert chose
for his test sounds after recordings. A great bell rings far longer.

**What it leaves out.** The strike note's fine shift: the partials above bend
it by up to a considerable part of a semitone from the half nominal. That all
rim partials take part, not three (his tests: the note stays with the second
and third silenced). The many weaker partials, the doublets that beat, the
clapper, the room, and that listeners differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The partials' names, from the lowest; from the nominal on, the row at the rim.
PARTIALS = (
    "hum",
    "prime",
    "tierce",
    "quint",
    "nominal",
    "superquint",
    "octave",
    "i7",
    "i8",
    "i9",
    "i10",
    "i11",
)
NOMINAL = 4
PRIME = 1
#: The measured partials, Hz (Hibbert 2008, tables 1-1, 5-6 "Measured" and 4-4); his table has no quint for Freiburg.
BELLS: dict[str, tuple[float | None, ...]] = {
    "ipswich": (201.9, 323.7, 424.2, 562.8, 723.4, 1091.4, 1507.3, 1959.3, 2443.2, 2948.3, 3467.6, 4000.8),
    "berlin": (81.3, 163.9, 198.9, 248.7, 335.5, 504.6, 699.1, 914.5, 1144.1, 1389.9, 1641.6, 1897.0),
    "freiburg": (135.4, 267.4, 346.4, None, 365.8, 615.8, 912.0, 1231.6, 1582.4, 1961.8, 2356.0, 2758.0),
}
#: How strong each is at the stroke, the mean of 15 bells, in arbitrary units (table 6-5).
STRENGTHS = (2.79, 5.09, 8.35, 1.00, 10.60, 8.79, 7.10, 4.94, 4.03, 3.30, 2.05, 1.52)
#: In this time a partial falls to ``FADE``: the hum, and every other one (section 6.9.1).
FADE = 0.6
HUM_FADE_S = 1.0
FADE_S = 0.2
#: How far each interval of a row may be off 2 : 3 : 4, cents; chosen for this page.
ALLOWED_CENTS = 75.0
#: Where a row's lowest partial has to lie to win, Hz (section 4.3.2).
REGION_HZ = (500.0, 1600.0)
#: The page's ends: an octave down to two up, and ten seconds.
SHIFTS = (-12.0, 24.0)
LONGEST_S = 10.0


@dataclass(frozen=True)
class Setup:
    #: The bell, a key of ``BELLS``.
    bell: str = "ipswich"
    #: The whole bell higher or lower, semitones.
    shift: float = 0.0
    #: Whether only the three partials that make the strike note sound.
    only_three: bool = False
    #: The time since the stroke, s.
    time_s: float = 0.0

    def __post_init__(self) -> None:
        if self.bell not in BELLS:
            raise ValueError(f"the bell is one of {', '.join(BELLS)}")
        if not (math.isfinite(self.shift) and SHIFTS[0] <= self.shift <= SHIFTS[1]):
            raise ValueError("a bell is shifted by -12 to 24 semitones")
        if not (math.isfinite(self.time_s) and 0 <= self.time_s <= LONGEST_S):
            raise ValueError("the time is 0 to 10 s after the stroke")


def cents(low: float, high: float) -> float:
    """``1200·log₂(f₂/f₁)``: the interval between two frequencies, a semitone being 100."""
    return 1200 * math.log2(high / low)


def partials_hz(setup: Setup) -> list[float | None]:
    """The bell's partials as it is played, every one higher or lower by the same interval."""
    factor = 2 ** (setup.shift / 12)
    return [None if hz is None else hz * factor for hz in BELLS[setup.bell]]


def series(bell: str) -> list[tuple[int, int, int]]:
    """The rows of three rim partials that stand nearly as 2 : 3 : 4, each interval within
    ``ALLOWED_CENTS``. The same whatever the shift, which leaves every interval alone."""
    rim = [(i, hz) for i, hz in enumerate(BELLS[bell]) if i >= NOMINAL and hz is not None]
    return [
        (i, j, k)
        for a, (i, low) in enumerate(rim)
        for b, (j, mid) in enumerate(rim[a + 1 :], a + 1)
        for k, high in rim[b + 1 :]
        if abs(cents(low, mid) - cents(2, 3)) <= ALLOWED_CENTS and abs(cents(low, high) - cents(2, 4)) <= ALLOWED_CENTS
    ]


def level_db(index: int, time_s: float) -> float:
    """``L(t) = 20·lg(a/a_nominal) + 20·lg(0.6)·t/τ``: a partial's level, 0 dB being the nominal at the stroke."""
    fade_s = HUM_FADE_S if index == 0 else FADE_S
    at_first = 20 * math.log10(STRENGTHS[index] / STRENGTHS[NOMINAL])
    return at_first + 20 * math.log10(FADE) * time_s / fade_s


def hum_loudest_s() -> float:
    """When the hum is as strong as the strongest other partial, the nominal; louder from then on."""
    lead = math.log(STRENGTHS[NOMINAL] / STRENGTHS[0])
    return lead / (math.log(1 / FADE) * (1 / FADE_S - 1 / HUM_FADE_S))


@dataclass(frozen=True)
class BellFigures:
    #: The partials as played, Hz; None where the bell's table names none.
    partials_hz: list[float | None]
    #: Their levels now, dB under the nominal at the stroke; None where silent.
    levels_db: list[float | None]
    #: What is heard: "one" strike note, "two", or a real "partial".
    kind: str
    heard_hz: float
    #: The second strike note a deep bell may have.
    other_hz: float | None
    #: The three partials that make the strike note; empty where a partial is heard.
    makers: list[int]
    #: The real partial nearest to the note heard, and how far it lies from it, cents.
    nearest: int
    nearest_cents: float
    #: An octave under the nominal: the founders' rule.
    half_nominal_hz: float
    #: The strongest partial at this moment.
    loudest: int


def _heard(setup: Setup, hz: list[float | None]) -> tuple[list[int], float | None]:
    """The row that makes the strike note, empty if there is none, and a deep bell's second note."""
    low, high = REGION_HZ
    rows = [(row, hz[row[0]] or 0.0) for row in series(setup.bell)]
    inside = [row for row in rows if low <= row[1] <= high]
    under = [row for row in rows if row[1] < low]
    if not inside and not under:
        return [], None
    # The lowest row in the region; if all lie under it, the one that comes nearest.
    winner = inside[0] if inside else under[-1]
    # The rows stand from low to high: what is left under the winner is a second note.
    others = [base for row, base in under if row != winner[0]]
    return list(winner[0]), others[-1] / 2 if others and not setup.only_three else None


def figures(setup: Setup) -> BellFigures:
    """What sounds and what is heard, for one bell at one moment."""
    hz = partials_hz(setup)
    makers, other = _heard(setup, hz)
    # Where no row makes a note there are no three to leave alone: the whole bell sounds.
    alone = setup.only_three and bool(makers)
    sounding = [i for i, f in enumerate(hz) if f is not None and (not alone or i in makers)]
    levels = {i: level_db(i, setup.time_s) for i in sounding}
    heard = (hz[makers[0]] or 0.0) / 2 if makers else hz[PRIME] or 0.0
    away = {i: cents(heard, hz[i] or 0.0) for i in sounding}
    nearest = min(sounding, key=lambda i: abs(away[i]))
    return BellFigures(
        partials_hz=hz,
        levels_db=[levels.get(i) for i in range(len(PARTIALS))],
        kind="partial" if not makers else "one" if other is None else "two",
        heard_hz=heard,
        other_hz=other,
        makers=makers,
        nearest=nearest,
        nearest_cents=away[nearest],
        half_nominal_hz=(hz[NOMINAL] or 0.0) / 2,
        loudest=max(sounding, key=lambda i: levels[i]),
    )
