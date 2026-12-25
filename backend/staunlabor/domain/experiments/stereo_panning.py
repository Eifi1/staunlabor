"""The voice between the speakers (the page ``stereo``): two loudspeakers play the same voice, and
a listener hears it from a place between them where nothing stands.

The page asks where that place is, for the difference in loudness and in time the two
loudspeakers are given, and for a seat beside the middle, where the distances add
differences of their own.

**The room** (:func:`_distances`). Two loudspeakers ``b`` apart, the seats on the line at which the
middle one makes an equilateral triangle with them (Wikipedia, "Stereophonic sound"), so
each stands 30° off that seat's front. A seat ``x`` to the right is nearer to the right
loudspeaker: its sound comes ``(d_L - d_R)/c`` earlier and, falling off as one over the distance,
``20·lg(d_L/d_R)`` dB louder. Everything is counted towards the right; negative is the left.

**Where the voice stands** (:func:`_placed`). Wittek and Theile (2002): the shift from the middle,
100 % being a loudspeaker, is 7.5 % for each decibel and 13 % for each tenth of a millisecond,
and the two shifts add. They give this for shifts up to 75 % and for differences towards
the same side. The page runs the straight lines on to 100 %, stops there, and adds shifts that
pull opposite ways too: both are the page's own step; Sengpiel's listeners needed 1.5 ms
for the whole way, the line 0.77. From a lead of more than 1 ms on, the lower
end of what German Wikipedia ("Summenlokalisation") gives, the earlier loudspeaker has the voice
whatever the level. Within the bounds here the later one is never 15 dB louder, from
where on that no longer holds (Wikipedia, "Precedence effect").

**Why a difference in loudness shifts it at all** (:func:`tangent_percent`, :func:`ears`). For
tones below 500 to 600 Hz the head hardly shades, and each ear hears both loudspeakers, the
nearer one first. Two equal tones at different times and strengths add to one tone in
between, nearer in time to the stronger. The ears then hear it equally loud but at different
times, as from one real source to the side. That is the sine law, and for a head that follows
the voice the tangent law (Pulkki 1997, eqs. 2 and 3): ``tan φ/tan 30° = (g_R - g_L)/(g_R + g_L)``.
It gives a smaller shift than the listening tests with speech and strings do.

**What it leaves out.** The walls' echoes, the loudspeakers' own directions, the pitch of the
sound (single tones and clicks move differently), the difference between people, the
voice seeming to rise above the line, and how sharp or blurred it is.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound at 20 °C, as the page ``locate`` takes it.
SOUND_M_S = 343.0
#: The head's radius, as the page ``locate`` takes it: the ears are two of them apart.
HEAD_CM = 8.75
#: A loudspeaker's angle off the middle seat's front.
SPEAKER_DEG = 30.0
#: The shift per decibel and per millisecond (Wittek and Theile 2002: 7.5 % / dB and 13 % / 0.1 ms).
PER_DB = 7.5
PER_MS = 130.0
#: Up to here their straight lines hold.
STRAIGHT_PERCENT = 75.0
#: A longer lead leaves the voice in the earlier loudspeaker (German Wikipedia: "1 ms bis 2 ms").
FIRST_MS = 1.0
#: The trick's tone: below the 500 to 600 Hz up to which the two waves' sum may be reckoned so.
TONE_HZ = 300.0

BASE_LEAST, BASE_MOST = 1.0, 4.0
SEAT_MOST = 100.0
LEVEL_MOST = 10.0
LEAD_MOST = 3.0
#: Halvings of a metre until the edge's place is known to the last bits.
HALVINGS = 60


@dataclass(frozen=True)
class Stereo:
    #: b: from loudspeaker to loudspeaker.
    base_m: float = 2.5
    #: x: how far right of the middle the listener sits.
    seat_cm: float = 0.0
    #: How much louder the right loudspeaker plays, and how much earlier.
    level_db: float = 0.0
    lead_ms: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.base_m) and BASE_LEAST <= self.base_m <= BASE_MOST):
            raise ValueError(f"the loudspeakers stand {BASE_LEAST:g} to {BASE_MOST:g} m apart")
        if not (math.isfinite(self.seat_cm) and -SEAT_MOST <= self.seat_cm <= SEAT_MOST):
            raise ValueError(f"the seat is up to {SEAT_MOST:g} cm off the middle")
        if not (math.isfinite(self.level_db) and -LEVEL_MOST <= self.level_db <= LEVEL_MOST):
            raise ValueError(f"one loudspeaker is up to {LEVEL_MOST:g} dB louder")
        if not (math.isfinite(self.lead_ms) and -LEAD_MOST <= self.lead_ms <= LEAD_MOST):
            raise ValueError(f"one loudspeaker is up to {LEAD_MOST:g} ms earlier")


def _distances(base_m: float, seat_cm: float) -> tuple[float, float]:
    """From the seat to the left and to the right loudspeaker, in metres."""
    x, deep = seat_cm / 100, base_m * math.sqrt(3) / 2
    return math.hypot(x + base_m / 2, deep), math.hypot(x - base_m / 2, deep)


def _nearer(base_m: float, seat_cm: float) -> tuple[float, float]:
    """What the seat itself adds: how much louder (dB) and earlier (ms) the right loudspeaker arrives."""
    left, right = _distances(base_m, seat_cm)
    return 20 * math.log10(left / right), (left - right) / SOUND_M_S * 1000


def _capped(percent: float) -> float:
    return max(-100.0, min(100.0, percent))


def _placed(level_db: float, lead_ms: float) -> float:
    """The voice's shift in percent for the differences at the seat."""
    if abs(lead_ms) > FIRST_MS:
        return math.copysign(100.0, lead_ms)
    return _capped(PER_DB * level_db + PER_MS * lead_ms)


def _edge_cm(base_m: float) -> float:
    """How far off the middle two equal loudspeakers leave the voice wholly in the nearer one."""
    low, high = 0.0, SEAT_MOST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _placed(*_nearer(base_m, middle)) < 100:
            low = middle
        else:
            high = middle
    return high


def tangent_percent(level_db: float) -> float:
    """The tangent law's shift, ``100·(g_R - g_L)/(g_R + g_L)``, the gains' ratio from the level."""
    ratio = 10 ** (level_db / 20)
    return 100 * (ratio - 1) / (ratio + 1)


@dataclass(frozen=True)
class Ears:
    #: How much earlier each loudspeaker reaches the ear on its own side.
    apart_us: float
    #: How much earlier the right ear hears the two waves' sum.
    late_us: float
    #: Where one real source would give the ears the same delay, degrees to the right.
    angle_deg: float


def ears(level_db: float) -> Ears:
    """The trick's low tone at the middle seat, the head to the front, two ears in the open air."""
    span_s = HEAD_CM / 100 / SOUND_M_S
    half_s = span_s * math.sin(math.radians(SPEAKER_DEG))
    omega = 2 * math.pi * TONE_HZ
    late_s = 2 / omega * math.atan(tangent_percent(level_db) / 100 * math.tan(omega * half_s))
    return Ears(
        apart_us=2e6 * half_s,
        late_us=1e6 * late_s,
        angle_deg=math.degrees(math.asin(late_s / (2 * span_s))),
    )


@dataclass(frozen=True)
class StereoFigures:
    #: From the seat to the loudspeakers.
    left_m: float
    right_m: float
    #: At the seat: how much louder and earlier the right loudspeaker arrives, set and seat together.
    level_db: float
    lead_ms: float
    #: What each alone would shift the voice by, percent, uncapped.
    by_level: float
    by_time: float
    #: Where the voice stands: percent of the way from the middle to a loudspeaker, and in centimetres.
    shift: float
    place_cm: float
    #: Whether the lead alone settles it.
    first: bool
    #: What to set for the middle again: the level alone (none if it cannot), or lead and level together.
    balance_db: float | None
    even_db: float
    even_ms: float
    #: The seat from which equal loudspeakers leave the voice in the nearer one.
    edge_cm: float
    #: The tangent law's shift for the differences in level at the seat.
    tangent: float


def figures(s: Stereo) -> StereoFigures:
    """Everything the page writes for one pair of loudspeakers, one seat and one setting."""
    left, right = _distances(s.base_m, s.seat_cm)
    seat_db, seat_ms = _nearer(s.base_m, s.seat_cm)
    level, lead = s.level_db + seat_db, s.lead_ms + seat_ms
    shift = _placed(level, lead)
    first = abs(lead) > FIRST_MS
    # Written from naught, so that the middle seat has no negative naught.
    balance = 0.0 - lead * PER_MS / PER_DB - seat_db
    return StereoFigures(
        left_m=left,
        right_m=right,
        level_db=level,
        lead_ms=lead,
        by_level=PER_DB * level,
        by_time=PER_MS * lead,
        shift=shift,
        place_cm=shift / 100 * s.base_m / 2 * 100,
        first=first,
        balance_db=None if first or abs(balance) > LEVEL_MOST else balance,
        even_db=0.0 - seat_db,
        even_ms=0.0 - seat_ms,
        edge_cm=_edge_cm(s.base_m),
        tangent=tangent_percent(level),
    )
