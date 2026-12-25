"""Sound that takes aim (the page ``soundbeam``): a row of equal loudspeakers plays one
tone, each a little later than its neighbour, and the tone goes to the side.

**The row.** ``N`` loudspeakers stand ``d`` apart; each starts ``τ`` after its neighbour
on the left. A listener far away in the direction ``θ``, counted from straight ahead to
the right, is nearer to the right-hand neighbour by ``d·sin θ`` (radartutorial.eu,
"Phased Array Antenna": "x = d · sin Θ_S"). Sent later and yet nearer, the two sounds
meet in step where ``c·τ = d·sin θ``: that direction depends on the delay and on the
spacing, not on the tone.

**Anywhere else** (:func:`share`). From one loudspeaker to the next the sound is
``q = d·sin θ/λ − f·τ`` swings ahead, and the ``N`` equal waves add up to
``|sin(Nπq)/(N·sin(πq))|`` of what they make in step (Wikipedia's "Grating lobes", the
array factor of a uniform linear array). It is 1 at every whole ``q``, so a row whose
loudspeakers stand too far apart for the tone has more than one beam; it is naught
where ``N·q`` is whole and ``q`` is not, and between these silences lie weaker side beams.

**What it leaves out.** The nearness: the figures hold many lengths of the row away, where the
ways to all loudspeakers run side by side. The loudspeakers' own direction: each sends
equally all round, also backwards, where a real box, above some hundred hertz, does not
(Wikipedia's "Line array"). Echoes from floor and walls, which fill the silences of a real
room. The fall of loudness with distance; how a listener hears it. Unequal loudspeakers,
with which engineers weaken the side beams at the price of a wider main one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The speed of sound in air at 20 °C, m/s (Wikipedia, "Speed of sound").
SOUND_M_S = 343.0
#: The bounds: loudspeakers, their spacing, cm, the tone, Hz, the delay from one to the next, µs, and the seat, degrees.
SPEAKERS = (2, 12)
SPACING_CM = (5.0, 30.0)
TONE_HZ = (100.0, 3500.0)
DELAY_US = (-900.0, 900.0)
SEAT_DEG = (-80.0, 80.0)
#: A share of the full pressure below this is silence: what is left of it is the rounding's.
SILENT = 1e-6
#: A direction exactly along the row counts, whatever the rounding.
EDGE = 1e-9
#: The search for the strongest side beam: cuts of the stretch that holds it to two thirds.
CUTS = 80


@dataclass(frozen=True)
class Setup:
    """How many loudspeakers, how far apart, cm, the tone, Hz, how much later each starts than its neighbour on the
    left, µs, and the direction of the listener's seat, degrees to the right of straight ahead."""

    speakers: int = 8
    spacing_cm: float = 17.0
    tone_hz: float = 1000.0
    delay_us: float = 0.0
    seat_deg: float = 30.0

    def __post_init__(self) -> None:
        if not (isinstance(self.speakers, int) and SPEAKERS[0] <= self.speakers <= SPEAKERS[1]):
            raise ValueError("the row has 2 to 12 loudspeakers")
        if not SPACING_CM[0] <= self.spacing_cm <= SPACING_CM[1]:
            raise ValueError("the loudspeakers stand 5 to 30 cm apart")
        if not TONE_HZ[0] <= self.tone_hz <= TONE_HZ[1]:
            raise ValueError("the tone is 100 to 3500 Hz")
        if not DELAY_US[0] <= self.delay_us <= DELAY_US[1]:
            raise ValueError("the delay is at most 900 microseconds either way")
        if not SEAT_DEG[0] <= self.seat_deg <= SEAT_DEG[1]:
            raise ValueError("the seat is at most 80 degrees to either side")


@dataclass(frozen=True)
class BeamFigures:
    """The wave's length, cm; how far the tone turns from one loudspeaker to the next, degrees, and when the last one
    starts after the first, ms; where the delay aims, degrees, ``None`` where the sound would have to outrun itself; all
    directions in which every wave meets in step; how many directions are silent, and the silence on either side of the
    aim; the strongest side beam, dB below a beam; at the seat the share of the full pressure, the same in dB, and dB
    over one loudspeaker alone, both ``None`` in silence."""

    wave_cm: float
    phase_deg: float
    last_ms: float
    aim_deg: float | None
    beams_deg: tuple[float, ...]
    silences: int
    left_deg: float | None
    right_deg: float | None
    side_db: float | None
    seat_share: float
    seat_db: float | None
    gain_db: float | None


def _wave_m(setup: Setup) -> float:
    return SOUND_M_S / setup.tone_hz


def _aim_sine(setup: Setup) -> float:
    """``c·τ/d``: the sine of the direction in which the delay makes up for the shorter way; past 1 there is none."""
    return SOUND_M_S * setup.delay_us * 1e-6 / (setup.spacing_cm / 100)


def _direction(sine: float) -> float | None:
    """The direction of a sine, degrees; ``None`` where there is none."""
    if abs(sine) > 1 + EDGE:
        return None
    return math.degrees(math.asin(max(-1.0, min(1.0, sine))))


def _in_step(speakers: int, swings: float) -> float:
    """``|sin(Nπq)/(N·sin(πq))|``: the share left of ``speakers`` equal waves, each ``q`` swings ahead of the last."""
    q = swings - math.floor(swings + 0.5)
    if abs(q) < EDGE:
        return 1.0
    return abs(math.sin(speakers * math.pi * q) / (speakers * math.sin(math.pi * q)))


def share(setup: Setup, deg: float) -> float:
    """The share of the full pressure that arrives far away in the direction ``deg``: 1 where all waves are in step."""
    if not -90 <= deg <= 90:
        raise ValueError("a direction is at most 90 degrees to either side")
    ahead = (setup.spacing_cm / 100) * math.sin(math.radians(deg)) / _wave_m(setup)
    return _in_step(setup.speakers, ahead - setup.tone_hz * setup.delay_us * 1e-6)


def aimed(setup: Setup) -> Setup:
    """The same row with the delay ``τ = d·sin θ/c`` that sends the tone to the seat."""
    way_m = (setup.spacing_cm / 100) * math.sin(math.radians(setup.seat_deg))
    return replace(setup, delay_us=1e6 * way_m / SOUND_M_S)


def _directions(setup: Setup) -> tuple[tuple[float, ...], int]:
    """Every direction of a beam, from left to right, and how many are silent: the sines ``c·τ/d + k·λ/(N·d)``, a beam
    where ``k`` is a multiple of ``N`` and a silence where it is not."""
    n, first = setup.speakers, _aim_sine(setup)
    step = _wave_m(setup) / (n * setup.spacing_cm / 100)
    beams, silences = [], 0
    for k in range(math.ceil((-1 - EDGE - first) / step), math.floor((1 + EDGE - first) / step) + 1):
        deg = _direction(first + k * step)
        if k % n:
            silences += 1
        elif deg is not None:
            beams.append(deg)
    return tuple(beams), silences


def _side_beam(setup: Setup) -> float | None:
    """The strongest side beam against a beam, dB: the peak between the first two silences, searched for by thirds;
    ``None`` where two loudspeakers have none, or where the tone is too low for one to lie in any direction."""
    n = setup.speakers
    low, high = 1 / n, 2 / n
    if n == 2:
        return None
    for _ in range(CUTS):
        third = (high - low) / 3
        if _in_step(n, low + third) < _in_step(n, high - third):
            low += third
        else:
            high -= third
    peak = (low + high) / 2
    first, turn = _aim_sine(setup), _wave_m(setup) / (setup.spacing_cm / 100)
    reach = math.ceil((1 + abs(first)) / turn) + 1
    sines = (first + (m + side * peak) * turn for m in range(-reach, reach + 1) for side in (-1, 1))
    return 20 * math.log10(_in_step(n, peak)) if any(abs(sine) <= 1 for sine in sines) else None


def figures(setup: Setup) -> BeamFigures:
    """The page's numbers for one row, one tone and one seat."""
    first = _aim_sine(setup)
    aim = _direction(first)
    step = _wave_m(setup) / (setup.speakers * setup.spacing_cm / 100)
    beams, silences = _directions(setup)
    at_seat = share(setup, setup.seat_deg)
    seat_db = 20 * math.log10(at_seat) if at_seat > SILENT else None
    return BeamFigures(
        wave_cm=100 * _wave_m(setup),
        phase_deg=360 * setup.tone_hz * setup.delay_us * 1e-6,
        last_ms=(setup.speakers - 1) * abs(setup.delay_us) / 1000,
        aim_deg=aim,
        beams_deg=beams,
        silences=silences,
        left_deg=None if aim is None else _direction(first - step),
        right_deg=None if aim is None else _direction(first + step),
        side_db=_side_beam(setup),
        seat_share=at_seat,
        seat_db=seat_db,
        gain_db=None if seat_db is None else seat_db + 20 * math.log10(setup.speakers),
    )
