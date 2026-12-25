"""Noise one does not hear (the page ``fmradio``): the same tune sent twice, once in the height of a radio
wave (amplitude modulation) and once in its beat (frequency modulation), the same disturbance laid on both,
and what a receiver reads out of each.

**The wave as a hand.** A station's wave is a clock hand of length 1 that turns with the station's frequency; the page
turns along with it. In the height the tune ``x(t)`` (−1 to 1) makes the hand longer and shorter, ``1 + x``: as deep as it
goes, the best case for the height. In the beat the hand keeps its length and turns faster and slower, by up to the swing
``Δf = D·W``, with ``W`` = 15 kHz the highest tone sent. A disturbance is a second, small hand ``z`` at the first one's tip.

**The receiver.** It lets through just the width the wave needs, ``2·W`` for the height and ``2·(Δf + W)`` for the beat
(Carson's rule, :func:`width_khz`), and is sampled once per hertz of it, so a noise as strong in every hertz is a fresh
chance number in every sample. A beat's swing that turns the hand by more than half a circle between two samples cannot be told
from the smaller turn the other way: so a strong noise breaks the beat's reading. The height is the received hand's length; the beat is its turn from one sample to the next,
which then goes through a low-pass of 15 kHz (a sinc under a Hann window, eight output samples to either side).

**The disturbances** (``KINDS``). ``hiss``: even noise, its strength the noise's root mean square in the 30 kHz of the
height's receiver against the station's hand; the wider receiver takes in ``D + 1`` times the power. ``crackle``: the same noise in
bursts, twenty a second at chance moments, the strength that of a burst's start, dying to 1/e in 1.5 ms: a drawn
lightning crackle, not a measured one. ``station``: a second station of the same kind with a tune of its own, 1000 Hz beside
the first, the strength its hand's length.

**The result** (:class:`Read`) is the tune's mean square over that of the difference between what is read and what was
sent, in decibels, added up over the 0.6 s of one piece of the tune.

**The formula.** For a weak even hiss the beat wins by ``3·D²`` in power over a height modulated to the full, on the same carrier
(:func:`gain_db`): the MIT lecture notes 6.661, lecture 17, have ``3β*²`` and "≅ 19 dB!" for radio; Armstrong (Proc. IRE 24,
689, 1936) had 1.7 times the voltage at ``D = 1``. A disturbance weaker than the station turns the hand by at most
``arcsin r`` (:func:`turn_deg`), Armstrong's "less than a thirty-degree phase shift" at half the strength.

**What it leaves out.** The raising of the high tones before sending and the lowering after (pre-emphasis), which helps the
beat further; stereo; echoes of the wave; that radio in the beat lies on far higher frequencies, where lightning disturbs
less to begin with; the filters' own shapes; that medium-wave stations send far fewer high tones than 15 kHz.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

KINDS = ("crackle", "hiss", "station")
#: W: the highest tone sent, kHz; the read tune has twice as many samples.
AUDIO_KHZ = 15.0
#: D = Δf/W, whole numbers, and the disturbance's strength against the station's hand.
SPREAD = (1, 5)
STRENGTH = (0.0, 1.5)
#: A piece of the tune, two notes, s; the tune has four.
PIECE_S = 0.6
PIECES = 4
NOTE_S = 0.3
#: Our own tunes: the station's and the other one's notes, Hz.
TUNE_HZ = (392.0, 494.0, 587.0, 523.0, 494.0, 440.0, 494.0, 392.0)
OTHER_HZ = (262.0, 262.0, 330.0, 294.0, 220.0, 220.0, 247.0, 262.0)
#: A note's partials, as large as this together at most 1; its rise and its fall, s.
PARTIALS = (1.0, 0.5, 0.25)
RISE_S = 0.02
FALL_S = 0.1
#: A burst of the crackle in every so many seconds, and how fast it dies, s.
BURST_EVERY_S = 0.05
BURST_S = 0.0015
#: How far beside the station the other one sends, Hz.
BESIDE_HZ = 1000.0
#: The low-pass reaches so many of the read samples to either side.
REACH = 8

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5
_BURST_SEED = 100


@dataclass(frozen=True)
class Broadcast:
    kind: str = "crackle"
    #: r: the disturbance against the station's hand.
    strength: float = 0.2
    #: D: the swing of the beat over the highest tone; 5 is 75 kHz, as radio has it.
    spread: int = 5

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the disturbance is a crackle, a hiss or another station")
        if not (math.isfinite(self.strength) and STRENGTH[0] <= self.strength <= STRENGTH[1]):
            raise ValueError("the disturbance is 0 to 1.5 times as strong as the station")
        if not (SPREAD[0] <= self.spread <= SPREAD[1] and self.spread == int(self.spread)):
            raise ValueError("the swing is 1 to 5 times the highest tone, a whole number")


@dataclass(frozen=True)
class Read:
    """One receiver's piece of the tune."""

    #: The received hand, the station's own turning taken out: along the station's hand and across it.
    along: list[float]
    across: list[float]
    #: What is read, against 1 for the tune's most, 30,000 values a second.
    out: list[float]
    #: The tune over the disturbance; None where nothing disturbs.
    clear_db: float | None


@dataclass(frozen=True)
class RadioFigures:
    height_db: float | None
    beat_db: float | None
    #: Each receiver's width.
    height_khz: float
    beat_khz: float
    #: 3·D²: how far ahead the beat is in a weak hiss, by the formula.
    gain_db: float
    #: How far another station turns the hand at most, degrees; None once it is as strong as this one.
    turn_deg: float | None
    #: How many whole turns a tone as deep as the tune's first note, at its fullest, swings the hand to either side.
    tune_turns: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def tune(notes: tuple[float, ...], t: float) -> float:
    """What the tune is at second ``t``, −1 to 1."""
    k = int(t // NOTE_S)
    into = t - k * NOTE_S
    loud = max(0.0, min(1.0, into / RISE_S, (NOTE_S - into) / FALL_S))
    angle = 2 * math.pi * notes[k % len(notes)] * into
    return loud * sum(a * math.sin((n + 1) * angle) for n, a in enumerate(PARTIALS)) / sum(PARTIALS)


def width_khz(swing_khz: float) -> float:
    """The width a wave needs that swings so far, by Carson's rule."""
    return 2 * (swing_khz + AUDIO_KHZ)


def gain_db(spread: float) -> float:
    """How much clearer the beat is than the height in a weak, even hiss."""
    return 10 * math.log10(3 * spread**2)


def turn_deg(strength: float) -> float | None:
    """The most a small hand at the tip turns the long one."""
    return math.degrees(math.asin(strength)) if strength < 1 else None


def _noise(b: Broadcast, piece: int, seed: int, share: float) -> Callable[[int, float], tuple[float, float]]:
    """The noise's hand at sample ``i``, second ``t`` of the piece, in a receiver ``share`` times as wide as the height's."""
    bursts = [(k + _draw(_BURST_SEED + piece, k)) * BURST_EVERY_S for k in range(round(PIECE_S / BURST_EVERY_S))]
    rms = b.strength * math.sqrt(share)

    def at(i: int, t: float) -> tuple[float, float]:
        loud = rms
        if b.kind == "crackle":
            since = [t - start for start in bursts if start <= t]
            loud = rms * math.exp(-min(since) / BURST_S) if since else 0.0
        size = loud * math.sqrt(-math.log(1 - _draw(seed, 2 * i)))
        angle = 2 * math.pi * _draw(seed, 2 * i + 1)
        return size * math.cos(angle), size * math.sin(angle)

    return at


def _clear_db(sent: list[float], out: list[float]) -> float | None:
    off = math.fsum((o - s) ** 2 for o, s in zip(out, sent, strict=True))
    return 10 * math.log10(math.fsum(s * s for s in sent) / off) if off > 0 else None


def sent(piece: int) -> list[float]:
    """The tune as it was sent, at the moments the receivers read."""
    if piece not in range(PIECES):
        raise ValueError("the tune has four pieces")
    rate = 2000 * AUDIO_KHZ
    return [tune(TUNE_HZ, piece * PIECE_S + (m + 0.5) / rate) for m in range(round(PIECE_S * rate))]


def height(b: Broadcast, piece: int) -> Read:
    """The piece sent in the wave's height, disturbed and read as the received hand's length."""
    rate = 2000 * AUDIO_KHZ
    noise = _noise(b, piece, 2 * piece + 1, 1.0)
    clean = sent(piece)
    along, across, out = [], [], []
    for m, x in enumerate(clean):
        t = (m + 0.5) / rate
        if b.kind == "station":
            size = b.strength * (1 + tune(OTHER_HZ, piece * PIECE_S + t))
            angle = 2 * math.pi * BESIDE_HZ * t
            re, im = size * math.cos(angle), size * math.sin(angle)
        else:
            re, im = noise(m, t)
        along.append(1 + x + re)
        across.append(im)
        out.append(math.hypot(1 + x + re, im) - 1 if b.strength else x)
    return Read(along, across, out, _clear_db(clean, out))


def _low_pass(errors: list[float], count: int, each: int) -> list[float]:
    """Every ``each``-th value of the errors behind a low-pass of 15 kHz."""
    reach = REACH * each
    # An even ``each`` has the read moment between two values.
    first = math.ceil(0.5 * each - 0.5 - reach)
    places = [first + j - (0.5 * each - 0.5) for j in range(2 * reach + 1)]
    weights = [
        (math.sin(math.pi * p / each) / (math.pi * p / each) if p else 1.0) * (1 + math.cos(math.pi * p / reach)) / 2
        if abs(p) < reach
        else 0.0
        for p in places
    ]
    total = sum(weights)
    out = []
    for m in range(count):
        at = m * each + first
        value = 0.0
        for j, weight in enumerate(weights):
            if 0 <= at + j < len(errors):
                value += weight * errors[at + j]
        out.append(value / total)
    return out


def beat(b: Broadcast, piece: int) -> Read:
    """The piece sent in the wave's beat, disturbed and read as the received hand's turning."""
    each = int(b.spread) + 1
    rate = 2000 * AUDIO_KHZ * each
    swing = 1000 * AUDIO_KHZ * b.spread
    per_turn = rate / (2 * math.pi * swing)
    noise = _noise(b, piece, 2 * piece + 2, float(each))
    count = round(PIECE_S * rate)
    along, across, errors = [], [], []
    ahead = turned = before = 0.0
    for i in range(count + 1):
        t = i / rate
        if b.kind == "station":
            angle = ahead + 2 * math.pi * BESIDE_HZ * t
            re, im = b.strength * math.cos(angle), b.strength * math.sin(angle)
        else:
            re, im = noise(i, t)
        along.append(1 + re)
        across.append(im)
        off = math.atan2(im, 1 + re)
        if i:
            # The receiver sees the whole turn since the last sample, and only to within half a circle.
            seen = turned + off - before
            errors.append((seen - 2 * math.pi * math.floor(seen / (2 * math.pi) + 0.5) - turned) * per_turn)
        before = off
        middle = piece * PIECE_S + (i + 0.5) / rate
        turned = tune(TUNE_HZ, middle) / per_turn
        if b.kind == "station":
            ahead += tune(OTHER_HZ, middle) / per_turn - turned
    clean = sent(piece)
    off_by = _low_pass(errors, len(clean), each)
    # A row of errors of 1e-16 is rounding, not a disturbance.
    out = [x + e for x, e in zip(clean, off_by, strict=True)] if b.strength else clean
    return Read(along, across, out, _clear_db(clean, out))


def figures(b: Broadcast, in_height: Read, in_beat: Read) -> RadioFigures:
    """Everything the page writes, from both receivers' readings."""
    swing = AUDIO_KHZ * b.spread
    return RadioFigures(
        height_db=in_height.clear_db,
        beat_db=in_beat.clear_db,
        height_khz=width_khz(0.0),
        beat_khz=width_khz(swing),
        gain_db=gain_db(b.spread),
        turn_deg=turn_deg(b.strength),
        tune_turns=1000 * swing / TUNE_HZ[0] / (2 * math.pi),
    )
