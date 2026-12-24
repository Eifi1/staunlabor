"""Seeing with the ears (the page ``bat``): a bat flies straight at an insect on a dark
summer night, calls, and hears from the echo that it is there, how far, and how fast it nears.

**The distance** is the echo's delay (:func:`delay_s`): the sound goes out and back at
``c`` = 340 m/s while the bat flies towards it at ``v``, so ``t = 2d/(c + v)``, 5.9 ms a metre.

**Whether it is heard** (:func:`echo_db`) is the sonar equation as A. Surlykke and
E. K. V. Kalko write it for bats (PLoS ONE 3, e2036, 2008): the call's level 10 cm from the
mouth, plus the insect's target strength, less twice the way's loss, against their threshold
of 20 dB. The loss is the spreading, 6 dB for every doubling, and the air's own absorption by
ISO 9613-1 (:func:`air_db_per_m`). ``whisper.py`` has the same formula for a voice and refuses
ultrasound; it is written out again here so that no checked exhibit's engine changes.

**The insect is a hard ball** (:func:`strength_db`). Against waves much shorter than itself a
ball of radius ``a`` reflects as much as its size says, ``a/2`` a metre away; against waves much
longer it reflects hardly at all, ``5/6·(ka)²·a`` (Rayleigh's limit, for a ball that neither
yields nor moves). The passage between is a smooth joint of the two and this module's own; a
real ball wavers round it by some decibels.

**How often it calls** (:func:`pause_s`): ten times a second while it hears nothing; then each
call waits until the last one's echo is back, here three delays long, a factor of this module's
own that gives the 20 to 80 calls a second C. F. Moss and A. Surlykke name for the approach
(Front. Behav. Neurosci. 4, 33, 2010); and never faster than their 170 a second, which the
muscles set and not the echo (C. P. H. Elemans and others, Science 333, 1885, 2011).
:func:`chase` strings the calls together until the insect is within reach.

**The trick** (:func:`pitch_course`): deep tones flow round a small insect and the air swallows
high ones, so for each size one pitch carries furthest.

**What it leaves out.** The insect hangs still and does not flee, though many moths hear the bat
long before it hears them; the bat aims perfectly and needs no time to think; its call is one
tone, not a sweep, and as loud near by as far off (real bats grow quieter and their ears duller as
they close in); the direction, which two ears tell; echoes from leaves and walls; noise. Wings
spread to the sound reflect more than a ball, wings edge-on less.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A summer night, °C and % relative humidity, near sea level.
AIR_C = 15.0
AIR_HUMIDITY = 80.0
#: The speed of sound in it, m/s.
SOUND_MS = 331.3 * math.sqrt(1 + AIR_C / 273.15)

#: Where a call's level and an insect's target strength are given: 10 cm away.
REF_M = 0.1
#: The faintest echo heard, Surlykke and Kalko's, noise included.
THRESHOLD_DB = 20.0

#: Ten calls a second while nothing is heard.
SEARCH_S = 0.1
#: Each call waits so many echo delays (this module's own).
WAIT = 3.0
#: The fastest calling, "up to around 170 calls per second".
MOST_HZ = 170.0
#: The longest call, a pipistrelle's mean, and its share of the delay near by (this module's own),
#: so that the call is over before the echo comes.
LONGEST_CALL_S = 0.0056
CALL_SHARE = 0.5
#: Within reach of the bat's wings and tail.
CATCH_M = 0.1

LEAST_M, MOST_M = 0.1, 6.0
LEAST_SPEED, MOST_SPEED = 1.0, 10.0
LEAST_KHZ, MOST_KHZ = 10.0, 120.0
LEAST_MM, MOST_MM = 2.0, 40.0
LEAST_DB, MOST_DB = 100.0, 140.0

#: The trick's chart: its pitches, evenly spaced in octaves.
COURSE_KHZ = (4.0, 160.0)
COURSE_STEPS = 60
#: No echo or call is looked for beyond this, m.
FARTHEST_M = 1000.0


@dataclass(frozen=True)
class Hunt:
    """A bat on its way to an insect, and how it calls."""

    distance_m: float = 4.0
    #: How fast the two near each other.
    speed_ms: float = 5.0
    pitch_khz: float = 45.0
    #: The diameter of the ball that stands for the insect.
    prey_mm: float = 10.0
    #: The call's sound pressure level 10 cm from the mouth.
    level_db: float = 120.0

    def __post_init__(self) -> None:
        _within(self.distance_m, LEAST_M, MOST_M, "the insect is {} to {} m away")
        _within(self.speed_ms, LEAST_SPEED, MOST_SPEED, "the two near each other at {} to {} m/s")
        _within(self.pitch_khz, LEAST_KHZ, MOST_KHZ, "the call is {} to {} kHz high")
        _within(self.prey_mm, LEAST_MM, MOST_MM, "the insect is {} to {} mm large")
        _within(self.level_db, LEAST_DB, MOST_DB, "the call is {} to {} dB loud")


@dataclass(frozen=True)
class EchoFigures:
    """What the page says of a call and its echo at one distance."""

    delay_ms: float
    wave_mm: float
    #: The insect's target strength, 10 cm from it.
    strength_db: float
    echo_db: float
    heard: bool
    #: How near the insect must be for its echo to be heard.
    range_m: float
    #: How much higher the echo comes back than the call went out.
    shift_khz: float
    rate_hz: float
    #: From how far away an echo is back before the next call.
    clear_m: float


@dataclass(frozen=True)
class Call:
    """One call of a chase."""

    at_s: float
    distance_m: float
    delay_s: float
    length_s: float
    heard: bool


@dataclass(frozen=True)
class Chase:
    """The calls from the start until the bat has reached the insect."""

    calls: tuple[Call, ...]
    end_s: float
    #: Whether one echo at least was heard on the way; without it the bat flies past.
    caught: bool


def _within(value: float, least: float, most: float, words: str) -> None:
    if not least <= value <= most:
        raise ValueError(words.format(f"{least:g}", f"{most:g}"))


def air_db_per_m(khz: float, celsius: float = AIR_C, humidity: float = AIR_HUMIDITY) -> float:
    """The air's absorption of a pure tone, dB a metre, at sea level: ISO 9613-1."""
    t, f2 = celsius + 273.15, (1000 * khz) ** 2
    warm = t / 293.15
    h = humidity * 10 ** (-6.8346 * (273.16 / t) ** 1.261 + 4.6151)
    fr_o = 24 + 4.04e4 * h * (0.02 + h) / (0.391 + h)
    fr_n = warm**-0.5 * (9 + 280 * h * math.exp(-4.170 * (warm ** (-1 / 3) - 1)))
    oxygen = 0.01275 * math.exp(-2239.1 / t) / (fr_o + f2 / fr_o)
    nitrogen = 0.1068 * math.exp(-3352.0 / t) / (fr_n + f2 / fr_n)
    return 8.686 * f2 * (1.84e-11 * warm**0.5 + warm**-2.5 * (oxygen + nitrogen))


def strength_db(khz: float, prey_mm: float) -> float:
    """The target strength of a hard ball, dB, ``REF_M`` from it."""
    a = prey_mm / 2000
    ka2 = (2 * math.pi * 1000 * khz * a / SOUND_MS) ** 2
    back = a / 2 * (5 / 3 * ka2) / math.sqrt(1 + (5 / 3 * ka2) ** 2)
    return 20 * math.log10(back / REF_M)


def loss_db(metres: float, air: float) -> float:
    """What a sound loses on a way from ``REF_M`` to ``metres``, the air taking ``air`` dB a metre."""
    return 20 * math.log10(metres / REF_M) + air * (metres - REF_M)


def reach_m(spare_db: float, ways: int, air: float) -> float:
    """How far a sound comes that may lose ``spare_db``: ``ways`` = 1 one way, 2 there and back."""
    near, far = REF_M, FARTHEST_M
    if spare_db <= 0:
        return near
    for _ in range(60):
        middle = (near + far) / 2
        if ways * loss_db(middle, air) <= spare_db:
            near = middle
        else:
            far = middle
    return near


def range_m(khz: float, prey_mm: float, level_db: float) -> float:
    """How near the insect must be for its echo to be heard."""
    return reach_m(level_db + strength_db(khz, prey_mm) - THRESHOLD_DB, 2, air_db_per_m(khz))


def delay_s(distance_m: float, speed_ms: float) -> float:
    """The time from a call to its echo, for a bat that flies towards the echo."""
    return 2 * distance_m / (SOUND_MS + speed_ms)


def pause_s(distance_m: float, speed_ms: float, heard: bool) -> float:
    """The time from one call to the next."""
    if not heard:
        return SEARCH_S
    return min(SEARCH_S, max(1 / MOST_HZ, WAIT * delay_s(distance_m, speed_ms)))


def figures(hunt: Hunt) -> EchoFigures:
    """The call and its echo with the bat at ``hunt.distance_m``."""
    d, v = hunt.distance_m, hunt.speed_ms
    strength = strength_db(hunt.pitch_khz, hunt.prey_mm)
    reach = range_m(hunt.pitch_khz, hunt.prey_mm, hunt.level_db)
    pause = pause_s(d, v, d <= reach)
    return EchoFigures(
        delay_ms=1000 * delay_s(d, v),
        wave_mm=SOUND_MS / hunt.pitch_khz,
        strength_db=strength,
        echo_db=hunt.level_db + strength - 2 * loss_db(d, air_db_per_m(hunt.pitch_khz)),
        heard=d <= reach,
        range_m=reach,
        shift_khz=hunt.pitch_khz * 2 * v / (SOUND_MS - v),
        rate_hz=1 / pause,
        clear_m=SOUND_MS * pause / 2,
    )


def chase(hunt: Hunt) -> Chase:
    """Every call from ``hunt.distance_m`` until the insect is ``CATCH_M`` away."""
    v, reach = hunt.speed_ms, range_m(hunt.pitch_khz, hunt.prey_mm, hunt.level_db)
    calls: list[Call] = []
    at, d = 0.0, hunt.distance_m
    while d > CATCH_M:
        heard, delay = d <= reach, delay_s(d, v)
        calls.append(Call(at, d, delay, min(LONGEST_CALL_S, CALL_SHARE * delay), heard))
        at += pause_s(d, v, heard)
        d = hunt.distance_m - v * at
    return Chase(tuple(calls), (hunt.distance_m - CATCH_M) / v, any(call.heard for call in calls))


def pitch_course(prey_mm: float, level_db: float) -> tuple[tuple[float, float], ...]:
    """How far away an insect of this size is heard, over the pitch of the call, kHz and m."""
    _within(prey_mm, LEAST_MM, MOST_MM, "the insect is {} to {} mm large")
    _within(level_db, LEAST_DB, MOST_DB, "the call is {} to {} dB loud")
    low, high = COURSE_KHZ
    pitches = [low * (high / low) ** (i / COURSE_STEPS) for i in range(COURSE_STEPS + 1)]
    return tuple((khz, range_m(khz, prey_mm, level_db)) for khz in pitches)
