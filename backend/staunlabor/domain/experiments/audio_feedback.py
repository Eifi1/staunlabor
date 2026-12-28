"""The microphone that howls: a loudspeaker, a microphone in front of it, and a sound that goes round between them.

The page is ``feedbackhowl``. What the microphone hears the loudspeaker plays, and the microphone hears it again. One turn takes
as long as the sound is on its way, ``τ = d/c``; what a tone gains or loses in it is the loop's gain ``G``, in decibels.

**Which tones** (:func:`_tones`). A tone helps itself only where a whole number of its swings fits into one turn: ``f = n/τ``
(Wikipedia, "Audio feedback" and "Barkhausen stability criterion": the phase an integer multiple of 360°; D. Troxel, RaneNote 158,
"Understanding Acoustic Feedback & Suppressors", 2005: "frequency spacing = 1 / delay time").

**How fast** (:func:`figures`). A level that gains ``G`` decibels a turn grows by ``G/τ`` decibels a second, and falls so when ``G``
is negative (RaneNote 158: 0.5 dB and 10 ms make 50 dB a second).

**The loop's gain** (:func:`loop_db`) is a sum of four: the amplifier's setting ``V``, given as the gain at 1 m with the microphone
pointing at the loudspeaker; the way through the air, ``-20·lg(d/1 m)`` (the pressure falls as 1/d, Wikipedia, "Inverse-square law");
the microphone's direction, ``(1 + cos θ)/2`` for a cardioid (Wikipedia, "Microphone": a sphere and a figure of eight added in equal
parts; HyperPhysics: -6 dB at 90°), naught for one that hears all round; and the equipment's own liking.

**Chosen here, and the page says so.** The equipment has one favourite frequency and passes others weaker by 6 dB times the square of
their distance in octaves; it delays no tone. A cardioid never falls below -25 dB (reckoned, it would be deaf behind). Every tone
begins at -60 dB below what the loudspeaker can do, as a rustle might. When the strongest tone arrives at that limit the whole loop is
turned down until it just holds (:func:`levels`); a real amplifier clips instead, which adds overtones. The nearest distance, 0.25 m,
and the lowest favourite, 1500 Hz, are such that coming nearer never makes this loop weaker.

**Left out**: the room's echoes, which give a real loop many ways and many peaks; the phase the equipment adds, which moves the tones;
the loudspeaker's own direction; its size beside a near microphone; more than one microphone; the electronics' delay.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The speed of sound in air at 20 °C (Wikipedia, "Speed of sound").
SOUND_M_S = 343.2
#: How the equipment falls off beside its favourite, dB for one octave; with the square of the distance.
FALL_DB = 6.0
#: What a cardioid still hears from behind, dB.
REAR_DB = -25.0
#: Where every tone begins, dB against the most the loudspeaker can do.
START_DB = -60.0
#: Less than this a turn, dB, counts as neither growing nor falling.
EDGE_DB = 0.005
#: Tones are followed up to here, Hz.
TOP_HZ = 8000.0
PATTERNS = ("cardioid", "omni")


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    """The microphone's distance from the loudspeaker, m; the amplifier's setting, dB, as the loop's gain at 1 m head-on; how far the
    microphone is turned away from the loudspeaker, degrees; its pattern; and the equipment's favourite frequency, Hz."""

    distance_m: float = 0.5
    gain_db: float = 0.0
    angle_deg: float = 0.0
    pattern: str = "cardioid"
    favourite_hz: float = 2500.0

    def __post_init__(self) -> None:
        _within("distance_m", self.distance_m, 0.25, 6)
        _within("gain_db", self.gain_db, -12, 12)
        _within("angle_deg", self.angle_deg, 0, 180)
        _within("favourite_hz", self.favourite_hz, 1500, 4000)
        if self.pattern not in PATTERNS:
            raise ValueError("pattern must be cardioid or omni")


@dataclass(frozen=True)
class Figures:
    """The page's numbers. One turn, s, and the distance of the tones that fit, Hz; the strongest of them, how many swings of it fit
    into a turn, Hz, and what it gains in one, dB; that a second, dB/s; what the microphone's direction costs, dB; how many tones
    grow; what becomes of it (``howls``, ``edge``, ``fades``); the turns and seconds to the loudspeaker's limit or, where it
    fades, the seconds for a fall of 60 dB; and the distance from which on nothing can howl, m."""

    turn_s: float
    spacing_hz: float
    swings: int
    tone_hz: float
    loop_db: float
    per_second_db: float
    pattern_db: float
    growing: int
    state: str
    full_turns: int | None
    full_s: float | None
    fade_s: float | None
    silent_m: float


def _turn_s(setup: Setup) -> float:
    """``τ = d/c``: how long the sound is on its way."""
    return setup.distance_m / SOUND_M_S


def _pattern_db(setup: Setup) -> float:
    """``20·lg((1 + cos θ)/2)`` for a cardioid, never below ``REAR_DB``; naught for a microphone that hears all round."""
    if setup.pattern == "omni":
        return 0.0
    heard = (1 + math.cos(math.radians(setup.angle_deg))) / 2
    return max(REAR_DB, 20 * math.log10(heard)) if heard > 0 else REAR_DB


def _tones(setup: Setup) -> list[float]:
    """``f = n/τ`` up to ``TOP_HZ``: the tones of which a whole number of swings fits into one turn."""
    turn = _turn_s(setup)
    return [n / turn for n in range(1, math.floor(TOP_HZ * turn) + 1)]


def loop_db(setup: Setup, hz: float) -> float:
    """What a tone gains in one turn, dB; less than naught: it loses."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("hz must be more than naught")
    beside = FALL_DB * math.log2(hz / setup.favourite_hz) ** 2
    return setup.gain_db - 20 * math.log10(setup.distance_m) + _pattern_db(setup) - beside


def _strongest(setup: Setup) -> tuple[float, int]:
    """What the strongest fitting tone gains in a turn, dB, and its number of swings; of two alike the lower."""
    loops = [loop_db(setup, hz) for hz in _tones(setup)]
    best = max(loops)
    return best, loops.index(best) + 1


def levels(setup: Setup, turns: float) -> list[float]:
    """How strong each fitting tone is after ``turns`` turns, dB against the loudspeaker's limit. All grow or fall by their own gain;
    once the strongest is at the limit, all are turned down alike, so that it stays there and the others fall behind."""
    if not (math.isfinite(turns) and turns >= 0):
        raise ValueError("turns must be naught or more")
    best, _ = _strongest(setup)
    over = max(0.0, START_DB + turns * best)
    return [START_DB + turns * loop_db(setup, hz) - over for hz in _tones(setup)]


def figures(setup: Setup) -> Figures:
    """The page's numbers for ``setup``."""
    turn = _turn_s(setup)
    best, swings = _strongest(setup)
    rate = best / turn
    pattern = _pattern_db(setup)
    howls, fades = best > EDGE_DB, best < -EDGE_DB
    # A whole number of turns up to rounding is that number.
    full = math.ceil(-START_DB / best - 1e-9) if howls else None
    still = "fades" if fades else "edge"
    return Figures(
        turn_s=turn,
        spacing_hz=1 / turn,
        swings=swings,
        tone_hz=swings / turn,
        loop_db=best,
        per_second_db=rate,
        pattern_db=pattern,
        growing=sum(loop_db(setup, hz) > EDGE_DB for hz in _tones(setup)),
        state="howls" if howls else still,
        full_turns=full,
        full_s=None if full is None else full * turn,
        fade_s=START_DB / rate if fades else None,
        silent_m=10 ** ((setup.gain_db + pattern) / 20),
    )
