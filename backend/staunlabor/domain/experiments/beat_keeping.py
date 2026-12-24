"""The beat in the head (the page ``tapping``): one taps along with a metronome, it falls silent, and one taps on.

**The model** is Wing and Kristofferson's (*Response delays and the timing of discrete motor responses*, Perception
& Psychophysics 14, 1973, 5–12, read whole): a timekeeper sends a signal every ``C`` ms, and the hand answers each
after a delay ``D``; both scatter, each draw on its own. An interval between two taps is ``I = C + D − D′``, so its
variance is ``σ_C² + 2σ_D²`` (their eq. 3), and since a late tap shortens the next interval as much as it lengthened
its own, neighbouring intervals are related by ``−σ_D²/(σ_C² + 2σ_D²)``, between −1/2 and naught (eq. 4).

**The clock's scatter grows with the beat**: ``σ_C`` is taken as a fixed share of it. Baer, Thibodeau, Gralnick, Li and
Penhune (*The role of musical training in emergent and event-based timing*, Frontiers in Human Neuroscience 7, 2013,
191, read in Europe PMC's text) had 39 young adults tap on after 30 clicks at 400, 550, 700 and 850 ms; the variance of the
intervals over the square of the beat rose with a slope of 0.00236 for 17 without musical training and of 0.00124 for 22 musicians:
shares of 4.86 and 3.52 per cent. Their figures are the taps' mean intervals too: without training and at 700 ms, 675.18 ms.
Wing and Kristofferson themselves laid straight lines through the variance over the beat, from 180 to 400 ms.

**With the click** a share ``α`` of the last tap's offset is taken back at the next one, the linear phase correction of
Vorberg and Wing; van der Steen and Keller (*The ADaptation and Anticipation Model (ADAM) of sensorimotor
synchronization*, Frontiers in Human Neuroscience 7, 2013, 253) give 0.2 to 0.8 as its usual range and take 0.5 in
their examples. The timekeeper's own offset from the click goes ``x′ = (1 − α)·x − α·D + (C − T)``, so it settles at a variance of
``(σ_C² + α²σ_D²)/(1 − (1 − α)²)``. Without the click nothing is taken back, and every beat adds ``σ_C²``. Both are
derived here.

**A tempo kept wrongly** (``tempo_pct``) is a term of this site's: every beat alone is longer or shorter by that share.

**What it leaves out.** That people tap before the click, by a few tens of milliseconds (Repp, *Sensorimotor
synchronization: A review of the tapping literature*, Psychonomic Bulletin & Review 12, 2005, 969–992): the model
taps on it on average. The slow wander of the tempo (Repp: "ITI drift"), the learning, the tiredness. The hand's scatter of 5 ms
is assumed; Wing and Kristofferson's Figures 3 and 4 have variances of some 5 to 35 ms² for two practised people.

:func:`read` works out the visitor's own taps. A delay of the machine that is the same at every tap moves the lead,
not the intervals and not the drift, which is counted from the lead.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: The visitor's run: beats with the click, the first of them not counted, and beats alone.
WITH_CLICK = 16
SETTLE = 4
ALONE = 30
#: Fewer intervals or offsets than this say nothing.
FEWEST = 6

#: Baer et al. 2013: the beat, ms, and the mean interval alone at it, without musical training.
MEASURED_MS = 700.0
UNTRAINED_MS = 675.18

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Tapper:
    #: T: from click to click, ms.
    beat_ms: float = 700.0
    #: The timekeeper's scatter, per cent of the beat.
    clock_pct: float = 4.86
    #: σ_D: the scatter of the hand's delay, ms.
    hand_ms: float = 5.0
    #: α: the share of an offset taken back at the next tap while the click is heard.
    catch: float = 0.5
    #: How much longer (or, below naught, shorter) than the click's a beat alone is, per cent.
    tempo_pct: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.beat_ms) and 400 <= self.beat_ms <= 1500):
            raise ValueError("a beat lasts 400 to 1500 ms")
        if not (math.isfinite(self.clock_pct) and 0 <= self.clock_pct <= 10):
            raise ValueError("the timekeeper scatters by naught to 10 per cent")
        if not (math.isfinite(self.hand_ms) and 0 <= self.hand_ms <= 20):
            raise ValueError("the hand scatters by naught to 20 ms")
        if not (math.isfinite(self.catch) and 0.1 <= self.catch <= 1):
            raise ValueError("a tenth to the whole of an offset is taken back")
        if not (math.isfinite(self.tempo_pct) and -8 <= self.tempo_pct <= 8):
            raise ValueError("the tempo is kept within 8 per cent")


@dataclass(frozen=True)
class TappingFigures:
    #: σ_C, and the scatter of the intervals between taps, ms.
    clock_ms: float
    interval_ms: float
    #: How neighbouring intervals are related, −1/2 to 0; None where nothing scatters.
    related: float | None
    #: The mean interval alone, ms.
    pace_ms: float
    #: The scatter about the click while it is heard, and after :data:`ALONE` beats alone, ms.
    together_ms: float
    alone_ms: float
    #: Where the wrong tempo alone has led after as many beats, ms (below naught: ahead).
    lost_ms: float
    #: Where Baer et al.'s mean interval without training leads in as many beats of 700 ms, ms.
    untrained_ms: float


@dataclass(frozen=True)
class Place:
    """One tap: which beat it belongs to (the first click's is 0), and how long after it it fell, ms."""

    beat: int
    off_ms: float


@dataclass(frozen=True)
class Reading:
    """What a run says; None where there are too few taps for it."""

    places: tuple[Place, ...]
    #: Taps less than half a beat after the last one, and beats without a tap after the first one.
    double: int
    missed: int
    #: With the click: the mean offset (below naught: before the click) and the scatter about it, ms.
    lead_ms: float | None
    together_ms: float | None
    #: Alone: the mean interval and the scatter of the intervals, ms.
    pace_ms: float | None
    interval_ms: float | None
    #: How many beats alone the last tap came after, and its offset less the lead, ms.
    beats: int
    drift_ms: float | None


# ── the model ────────────────────────────────────────────────────────────────


def _clock_ms(t: Tapper) -> float:
    return t.beat_ms * t.clock_pct / 100


def wander_ms(t: Tapper, beats: int) -> float:
    """The scatter of the taps about the click ``beats`` beats after the last one:
    ``√(S₀² + n·σ_C²)``, ``S₀² = (σ_C² + α²σ_D²)/(1 − (1 − α)²) + σ_D²`` while it is still heard."""
    if isinstance(beats, bool) or not isinstance(beats, int) or not 0 <= beats <= 1000:
        raise ValueError("naught to 1000 whole beats alone")
    clock, hand = _clock_ms(t) ** 2, t.hand_ms**2
    kept = (clock + t.catch**2 * hand) / (1 - (1 - t.catch) ** 2)
    return math.sqrt(kept + hand + beats * clock)


def lost_ms(t: Tapper, beats: int) -> float:
    """Where a tempo kept wrongly leads in ``beats`` beats, ms."""
    return beats * t.beat_ms * t.tempo_pct / 100


def figures(t: Tapper) -> TappingFigures:
    """The model's numbers for the page."""
    clock, hand = _clock_ms(t) ** 2, t.hand_ms**2
    interval = clock + 2 * hand
    return TappingFigures(
        clock_ms=_clock_ms(t),
        interval_ms=math.sqrt(interval),
        related=-hand / interval if interval > 0 else None,
        pace_ms=t.beat_ms + lost_ms(t, 1),
        together_ms=wander_ms(t, 0),
        alone_ms=wander_ms(t, ALONE),
        lost_ms=lost_ms(t, ALONE),
        untrained_ms=ALONE * (UNTRAINED_MS - MEASURED_MS),
    )


def _normal(seed: int, index: int) -> float:
    """A draw from the bell curve (Box and Muller) out of two even ones."""
    return math.sqrt(-2 * math.log(1 - draw(seed, 2 * index))) * math.cos(2 * math.pi * draw(seed, 2 * index + 1))


def taps(t: Tapper, seed: int) -> tuple[float, ...]:
    """The model's taps, ms after the first click: :data:`WITH_CLICK` with it, :data:`ALONE` without."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    out: list[float] = []
    own = 0.0
    for i in range(WITH_CLICK + ALONE):
        delay = t.hand_ms * _normal(seed, 2 * i + 1)
        out.append(i * t.beat_ms + own + delay)
        own += _clock_ms(t) * _normal(seed, 2 * i)
        # The next beat is the last with a click at most: what the ear heard is taken back in part.
        own += -t.catch * (out[-1] - i * t.beat_ms) if i + 1 < WITH_CLICK else lost_ms(t, 1)
    return tuple(out)


# ── the visitor's run ────────────────────────────────────────────────────────


def _mean(row: Sequence[float]) -> float:
    return sum(row) / len(row)


def _scatter(row: Sequence[float]) -> float:
    middle = _mean(row)
    return math.sqrt(sum((v - middle) ** 2 for v in row) / (len(row) - 1))


def _place(beat_ms: float, times: Sequence[float]) -> tuple[list[Place], list[float], int, int]:
    """Every tap's beat and offset, the intervals alone, and how many were double or missing."""
    places: list[Place] = []
    alone: list[float] = []
    double = missed = 0
    last: float | None = None
    for time in times:
        if time < -beat_ms / 2:
            continue
        if last is not None and time - last < beat_ms / 2:
            double += 1
            continue
        beat = math.floor(time / beat_ms + 0.5)
        if last is not None:
            before = places[-1].beat
            step = max(1, math.floor((time - last) / beat_ms + 0.5))
            # Alone the beats are counted on from the last tap: a drift may well pass half a beat.
            beat = max(before + 1, beat) if beat < WITH_CLICK else before + step
            missed += beat - before - 1
            if beat >= WITH_CLICK and beat == before + 1:
                alone.append(time - last)
        places.append(Place(beat, time - beat * beat_ms))
        last = time
    return places, alone, double, missed


def read(beat_ms: float, times: Sequence[float]) -> Reading:
    """What the taps at ``times`` (ms after the first click, in order) say of the one who tapped."""
    if not (math.isfinite(beat_ms) and 400 <= beat_ms <= 1500):
        raise ValueError("a beat lasts 400 to 1500 ms")
    if any(not math.isfinite(time) for time in times) or any(b < a for a, b in itertools.pairwise(times)):
        raise ValueError("the taps come one after another")
    places, alone, double, missed = _place(beat_ms, times)
    kept = [p.off_ms for p in places if SETTLE <= p.beat < WITH_CLICK]
    lead = _mean(kept) if len(kept) >= FEWEST else None
    enough = len(alone) >= FEWEST
    beats = max(0, places[-1].beat - WITH_CLICK + 1) if places else 0
    return Reading(
        places=tuple(places),
        double=double,
        missed=missed,
        lead_ms=lead,
        together_ms=_scatter(kept) if lead is not None else None,
        pace_ms=_mean(alone) if enough else None,
        interval_ms=_scatter(alone) if enough else None,
        beats=beats,
        drift_ms=places[-1].off_ms - lead if lead is not None and enough else None,
    )
