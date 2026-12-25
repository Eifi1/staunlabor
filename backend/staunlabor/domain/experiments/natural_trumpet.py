"""Many notes without a valve (the page ``trumpet``): a natural trumpet, its own tones, and lips that choose among them.

The exhibit is a trumpet without valves: the E.0925 of the Besson collection in the Musée de la musique in Paris, one of its "10
trompettes naturelles". Inria, the museum and others took its bore by tomography, simplified it until its computed impedance met the
measured one, and had a copy built (project SySimpa, 2022). The bore and the measured impedance are public, in the examples of Inria's
Openwind; the bore's numbers here (:data:`BORE_M`, :data:`BELL`) are that file's. Its splines are taken as straight lines
between their points.

**The tones** (:func:`resonances_hz`). Sound of one frequency stands in the tube as a pressure ``p`` and a flow ``U``, a quarter of a swing
apart: ``p' = −(2πfρ/S)·U``, ``U' = (2πfS/ρc²)·p`` (Webster's horn equation as two of the first order), ``S`` the cross-section. The lips shut the
tube: there the flow is naught and the pressure one. The tube is cut into some 160 short pieces, in each of which the exact solution
for an even pipe is used. At the mouth of the bell the air outside swings along as ``0.6133·r`` more of pipe (Levine and Schwinger). A frequency
at which that holds is a peak of the impedance: a tone the tube has of its own. They are sought every 12 Hz and then by halving.

**The wall** drags on the air and takes its warmth, so sound is slower in a narrow tube: ``k = (2πf/c)·(1 + 1.044/r·√(ℓ·c/2πf))``,
``ℓ`` = 4·10⁻⁸ m, the lossy wave number of Szwarcberg et al. (arXiv:2601.01981, after Chaigne and Kergomard) at one frequency, its
damping left out. Without it the lowest tones would lie a few per cent too high.

**The three tubes.** ``pipe``: an even pipe as long as the trumpet, shut at the lips; ``bell``: the same with the trumpet's last 69 cm in place of the pipe's;
``whole``: the trumpet, its mouthpiece and the slightly widening first metre too.

**The lips** (:func:`figures`). They have a pitch of their own, and the tone nearest to it in pitch sounds: a rule in place of a model of the lips.

**The tunes** (:func:`play`). The lips aim at the notes of the equally tempered scale over :data:`HOME_HZ`, and what sounds is again the nearest tone.

**What it leaves out.** How strong the tones are (the high ones are weak), that a player's lips pull a tone up and down and usually sound it a little
above the tube's own, that a loud tone is held by several of the tube's tones at once, the pedal tone that comes of it, the breath's warmth and
moisture (the air is at 20 °C, as in the measurement), and that waves spread out as domes in the bell.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal, get_args

from staunlabor.domain.experiments.organ_pipes import cents, note

Build = Literal["pipe", "bell", "whole"]
Tune = Literal["call", "low", "high"]

#: The speed of sound at 20 °C, ``331.3·√(1 + θ/273.15)`` m/s (Wikipedia, "Speed of sound").
SOUND_M_S = 331.3 * math.sqrt(1 + 20 / 273.15)
#: The wall's drag: the factor, and the length ``ℓ`` in metres.
DRAG = 1.044
DRAG_M = 4e-8
#: How far outside the bell the air swings along, in radii of its mouth.
END = 0.6133

#: The trumpet's bore from the lips on: the place and the radius, m, straight between two points.
BORE_M: tuple[tuple[float, float], ...] = (
    (0.0, 0.0095),
    (0.001875, 0.008747),
    (0.00375, 0.007749),
    (0.005625, 0.006223),
    (0.0075, 0.00335),
    (0.0106, 0.0025),
    (0.02895, 0.0026232),
    (0.0473, 0.0034722),
    (0.06565, 0.0036638),
    (0.082, 0.0046),
    (0.32, 0.0055),
    (0.7, 0.0055),
    (0.8, 0.0057),
    (1.4, 0.0057),
    (1.5, 0.00575),
    (1.55, 0.0059),
    (1.7063, 0.0072),
)
#: The bell, in two pieces: from, to, the radius at both, m; between them ``r = b·(z₀ − x)^(−0.73)``.
BELL: tuple[tuple[float, float, float, float], ...] = ((1.7063, 1.988, 0.0072, 0.0143), (1.988, 2.085, 0.0143, 0.06))
FLARE = 0.73
#: The trumpet's length, where its last even piece ends (a piece of pipe is put in there), and that piece's radius, m.
LONG_M = 2.085
INSERT_M = 1.4
PIPE_M = 0.0057
#: Where the pieces change their length, from the lips, and how long they are at most in each stretch, m.
STRETCHES: tuple[tuple[float, float], ...] = (
    (0.0106, 0.001),
    (0.082, 0.005),
    (INSERT_M, 0.03),
    (1.7063, 0.03),
    (1.988, 0.01),
    (LONG_M, 0.002),
)

#: The tones are sought from here to there, Hz, in these steps, and then halved this often.
SEEK_FROM_HZ = 20.0
SEEK_TO_HZ = 1220.0
SEEK_STEP_HZ = 12.0
HALVINGS = 40
#: The lips' pitch, Hz, and the piece of pipe that can be put in, m.
LOWEST_HZ = 40.0
HIGHEST_HZ = 1050.0
LONGEST_EXTRA_M = 0.6
#: Places along the tube at which the page draws the pressure.
POINTS = 140

#: The tunes' home, Hz: the trumpet's fourth tone, rounded.
HOME_HZ = 310.0
#: A fanfare of our own, and the tune of "Ah! vous dirai-je, maman", in semitones over the home note.
CALL = (-5, 0, 4, 7, 4, 7)
MELODY = (0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 0)


@dataclass(frozen=True)
class Horn:
    """What the reader sets: the tube, the piece of pipe put in, m, and the lips' own pitch, Hz."""

    build: Build = "whole"
    extra_m: float = 0.0
    lips_hz: float = 320.0

    def __post_init__(self) -> None:
        if self.build not in get_args(Build):
            raise ValueError("the tube is a pipe, a pipe with a bell or the whole trumpet")
        if not 0 <= self.extra_m <= LONGEST_EXTRA_M:
            raise ValueError(f"the piece put in is 0 to {LONGEST_EXTRA_M:g} m long")
        if not LOWEST_HZ <= self.lips_hz <= HIGHEST_HZ:
            raise ValueError(f"the lips swing {LOWEST_HZ:g} to {HIGHEST_HZ:g} times a second")


@dataclass(frozen=True)
class TrumpetFigures:
    """What the page shows."""

    #: The tube's own tones, Hz, the lowest first.
    resonances_hz: tuple[float, ...]
    #: The one that sounds, counted from 1, and its frequency.
    number: int
    tone_hz: float
    #: The nearest note, 0 for C, its octave, and the cents above it.
    key: int
    octave: int
    cents: float
    #: The lips' pitches that all give this tone, Hz; the lowest tone has no lower bound.
    from_hz: float | None
    to_hz: float
    #: The row's step, Hz (a quarter of the fourth tone, for the bare pipe its lowest tone), and the tone in steps.
    step_hz: float
    steps: float
    #: The swing of the pressure along the tube, from the lips to the bell's mouth, the greatest one 1.
    wave: tuple[float, ...]


@dataclass(frozen=True)
class Played:
    """One note of a tune: what the lips aim at, Hz, which tone sounds, its frequency, and how far off it is, cents."""

    wanted_hz: float
    number: int
    tone_hz: float
    off_cents: float


def _flared(x: float, piece: tuple[float, float, float, float]) -> float:
    start, end, r0, r1 = piece
    shrink = (r1 / r0) ** (-1 / FLARE)
    pole = (end - shrink * start) / (1 - shrink)
    return r0 * ((pole - start) / (pole - x)) ** FLARE


def radius_m(horn: Horn, x_m: float) -> float:
    """The tube's radius ``x_m`` from the lips."""
    x = min(x_m, max(INSERT_M, x_m - horn.extra_m))
    if horn.build == "pipe" or (horn.build == "bell" and x <= INSERT_M):
        return PIPE_M
    for piece in BELL:
        if piece[0] < x <= piece[1]:
            return _flared(x, piece)
    if x > BELL[-1][1]:
        return BELL[-1][3]
    for (x0, r0), (x1, r1) in itertools.pairwise(BORE_M):
        if x <= x1:
            return r0 + (r1 - r0) * (x - x0) / (x1 - x0)
    raise ValueError("a place is between the lips and the bell's mouth")


def _pieces(horn: Horn) -> list[tuple[float, float]]:
    """The tube cut up: each piece's length and its radius in the middle, m."""
    pieces: list[tuple[float, float]] = []
    start = 0.0
    for until, longest in STRETCHES:
        end = until + (horn.extra_m if until >= INSERT_M else 0.0)
        count = math.ceil((end - start) / longest - 1e-9)
        long = (end - start) / count
        pieces += [(long, radius_m(horn, start + (i + 0.5) * long)) for i in range(count)]
        start = end
    return pieces


def _wave_number(hz: float, radius: float) -> float:
    plain = 2 * math.pi * hz / SOUND_M_S
    return plain * (1 + DRAG / radius * math.sqrt(DRAG_M / plain))


def _step(p: float, flow: float, hz: float, piece: tuple[float, float]) -> tuple[float, float]:
    """The pressure and the flow (in units of ``S/ρc`` for ``S = r²``) at the end of a piece."""
    long, radius = piece
    turn = _wave_number(hz, radius) * long
    area = radius * radius
    cos, sin = math.cos(turn), math.sin(turn)
    return p * cos - flow / area * sin, flow * cos + p * area * sin


def _miss(pieces: list[tuple[float, float]], mouth: float, hz: float) -> float:
    """What is left over at the bell's mouth: naught at the tube's own tones."""
    p, flow = 1.0, 0.0
    for piece in pieces:
        p, flow = _step(p, flow, hz, piece)
    return p - flow / mouth * END * 2 * math.pi * hz / SOUND_M_S


def resonances_hz(horn: Horn) -> tuple[float, ...]:
    """The tube's own tones up to :data:`SEEK_TO_HZ`, the lowest first."""
    pieces = _pieces(horn)
    mouth = radius_m(horn, LONG_M + horn.extra_m)
    tones: list[float] = []
    low, before = SEEK_FROM_HZ, _miss(pieces, mouth, SEEK_FROM_HZ)
    while low < SEEK_TO_HZ:
        high = low + SEEK_STEP_HZ
        after = _miss(pieces, mouth, high)
        if before * after <= 0:
            a, b = low, high
            for _ in range(HALVINGS):
                middle = (a + b) / 2
                if before * _miss(pieces, mouth, middle) <= 0:
                    b = middle
                else:
                    a = middle
            tones.append((a + b) / 2)
        low, before = high, after
    return tuple(tones)


def _nearest(tones: tuple[float, ...], hz: float) -> int:
    """The index of the tone nearest in pitch."""
    return min(range(len(tones)), key=lambda i: abs(math.log(tones[i] / hz)))


def _wave(horn: Horn, hz: float) -> tuple[float, ...]:
    pieces = _pieces(horn)
    whole = LONG_M + horn.extra_m
    values: list[float] = []
    p, flow, at = 1.0, 0.0, 0.0
    for i, (long, radius) in enumerate(pieces):
        last = i == len(pieces) - 1
        while len(values) <= POINTS and (last or whole * len(values) / POINTS < at + long):
            values.append(_step(p, flow, hz, (whole * len(values) / POINTS - at, radius))[0])
        p, flow = _step(p, flow, hz, (long, radius))
        at += long
    greatest = max(map(abs, values))
    return tuple(v / greatest for v in values)


def figures(horn: Horn) -> TrumpetFigures:
    """The page's figures for a tube and the lips' pitch."""
    tones = resonances_hz(horn)
    i = _nearest(tones, horn.lips_hz)
    named = note(tones[i])
    step = tones[0] if horn.build == "pipe" else tones[3] / 4
    return TrumpetFigures(
        resonances_hz=tones,
        number=i + 1,
        tone_hz=tones[i],
        key=named.key,
        octave=named.octave,
        cents=named.cents,
        from_hz=math.sqrt(tones[i - 1] * tones[i]) if i else None,
        to_hz=math.sqrt(tones[i] * tones[i + 1]),
        step_hz=step,
        steps=tones[i] / step,
        wave=_wave(horn, tones[i]),
    )


def play(tones: tuple[float, ...], tune: Tune) -> tuple[Played, ...]:
    """A tune on a tube with these ``tones``: the fanfare, or the melody low or an octave higher."""
    if tune not in get_args(Tune):
        raise ValueError("the tune is the fanfare, or the melody low or high")
    home = HOME_HZ * (2 if tune == "high" else 1)
    notes = []
    for semitones in CALL if tune == "call" else MELODY:
        wanted = home * 2 ** (semitones / 12)
        i = _nearest(tones, wanted)
        notes.append(Played(wanted, i + 1, tones[i], cents(wanted, tones[i])))
    return tuple(notes)
