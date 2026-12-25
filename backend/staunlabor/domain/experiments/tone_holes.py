"""The hole that shortens the flute (the page ``fluteholes``): six holes in a tube, the fingers on them,
and the tones they make.

The exhibit is a flute anyone can drill: the side-blown flute in G of the University of Rochester's
physics course (*Physics of Music PHY103 Lab Manual 2011*, "Constructing a PVC Flute"), a plastic pipe
38.3 cm long from the blow hole to the open end with six holes 11/32 inch (8.73 mm) wide, 15.2, 17.8,
20.8, 24.8, 26.7 and 30.5 cm from the blow hole. The manual gives the pipe as "¾ inch, 480 PSI" and not
its bore; taken here as a schedule 40 pipe of that size, 26.67 mm outside and 2.87 mm thick (Wikipedia,
"Nominal Pipe Size"), so 20.93 mm inside.

**The tube** (:func:`_turned`). The air in a tube open at both ends swings with no pressure at the ends;
the wave between them is a sine, ``p″ = −k²·p``, ``k = 2πf/c``. The far end acts ``0.6133·a`` further
out than it is (Levine and Schwinger, in Wikipedia's "End correction"), ``a`` the bore's radius; ``c`` is
350 m/s, UNSW's value "for sound in warm, moist air".

**An open hole** is a short side tube with a plug of air in it that has to be pushed to and fro. Its
impedance over the bore's is ``j·(a/b)²·tan(k·t_e)`` (Wolfe and Smith, J. Acoust. Soc. Am. 114, 2263,
2003, appendix; printed there as ``b²/a²``, but its next lines and the cutoff formula they end in need
``a²/b²``, as a narrower hole's air is the harder to move), ``b`` its radius and ``t_e`` its length with both ends' air, "approximately its
geometric length plus 1.5 b". So the pressure runs on over the hole and its slope jumps by ``p/h``,
``h = (a/b)²·tan(k·t_e)/k``: the same jump Joly derives for a thin tube with a small hole
(arXiv:1106.0655). A closed hole does nothing here.

**The tone** (:func:`resonance_hz`). Going from the far end to the mouth the wave's phase is followed
piece by piece; each open hole sets it back within its half turn. The flute sounds where the phase at the
mouth's end is a whole number of half turns: one for the low register, two when blown harder. The phase
only grows with the frequency, so halving finds it.

**The mouth's end** (:data:`MOUTH_M`). The blow hole, narrower than the tube and half covered by the lip,
makes the tube act longer by an amount no source gives for this pipe. It is chosen so that the flute with
all holes closed plays the G4 the manual intends: 5.7 cm. The other six tones are then the model's own,
and lie within 13 cents of the ones the manual intends.

**A scale to order** (:func:`tuned_mm`). For six given widths, from the lowest hole up, the place at
which the hole gives its tone of the G major scale, those below it open.

**What it leaves out.** Friction and warmth lost at the walls, the closed holes' little hollows, that an
open hole also shortens the bore beside it a little, that neighbouring holes disturb each other, the
air behind the blow hole and the player, who bends each tone with lip and breath.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.organ_pipes import A4_HZ, cents, note

#: The speed of sound in a player's warm, moist breath, m/s (UNSW, "Flute acoustics").
SOUND_M_S = 350.0
#: The pipe: schedule 40, ¾ inch: its bore and its wall, mm; from the blow hole to the open end, mm.
BORE_MM = 20.93
WALL_MM = 2.87
TUBE_MM = 383.0
#: How far an open end's air reaches out, over the bore's radius (Levine and Schwinger).
END = 0.6133
#: The air at both ends of a hole, over its radius (Benade, in Wolfe and Smith).
HOLE_ENDS = 1.5
#: Six holes, the manual's: their places from the blow hole and their widths, mm.
HOLES = 6
PLACES_MM = (152.0, 178.0, 208.0, 248.0, 267.0, 305.0)
WIDTH_MM = 8.73
#: The tones intended, in semitones from A4: G4, A4, B4, C5, D5, E5 and F♯5, from all closed to all open.
STEPS = (-2, 0, 2, 3, 5, 7, 9)
#: How much longer the blow hole makes the tube act, mm: such that all closed plays G4.
MOUTH_MM = 1000 * SOUND_M_S / (2 * A4_HZ * 2 ** (STEPS[0] / 12)) - TUBE_MM - END * BORE_MM / 2
#: The bounds: a hole's width and place, the least way between two holes' middles, mm.
NARROWEST_MM = 5.0
WIDEST_MM = 11.0
NEAREST_MM = 60.0
FURTHEST_MM = 370.0
GAP_MM = 12.0
#: The points of the drawn wave.
POINTS = 80
#: Halvings: from some hundred hertz down to the last bits.
HALVINGS = 60


@dataclass(frozen=True)
class Flute:
    #: The holes from the mouth on: their middles' places from the blow hole and their widths, mm.
    places_mm: Sequence[float] = PLACES_MM
    widths_mm: Sequence[float] = (WIDTH_MM,) * HOLES
    #: Whether a finger lies on each.
    closed: Sequence[bool] = (True,) * HOLES
    #: Blown harder: the second resonance.
    upper: bool = False

    def __post_init__(self) -> None:
        if not len(self.places_mm) == len(self.widths_mm) == len(self.closed) == HOLES:
            raise ValueError(f"the flute has {HOLES} holes")
        if not all(math.isfinite(w) and NARROWEST_MM <= w <= WIDEST_MM for w in self.widths_mm):
            raise ValueError(f"a hole is {NARROWEST_MM:g} to {WIDEST_MM:g} mm wide")
        if not all(math.isfinite(x) and NEAREST_MM <= x <= FURTHEST_MM for x in self.places_mm):
            raise ValueError(f"a hole is {NEAREST_MM:g} to {FURTHEST_MM:g} mm from the blow hole")
        # A hair less than the gap passes: a place put at the bound may be a rounding short of it.
        if any(b - a < GAP_MM - 1e-9 for a, b in zip(self.places_mm, self.places_mm[1:], strict=False)):
            raise ValueError(f"two holes are at least {GAP_MM:g} mm apart, in order from the mouth")


def hole_mm(width_mm: float, k: float) -> float:
    """``h = (a/b)²·tan(k·t_e)/k``: the piece of the flute's own tube, mm, whose air is as hard to push
    as the plug in the hole; ``k`` in 1/mm."""
    t_e = WALL_MM + HOLE_ENDS * width_mm / 2
    return (BORE_MM / width_mm) ** 2 * math.tan(k * t_e) / k


def _turned(flute: Flute, k: float) -> float:
    """The wave's phase at the mouth's end, from naught at the far end's, for the wave number ``k``, 1/mm."""
    phase, at = 0.0, TUBE_MM + END * BORE_MM / 2
    for place, width, shut in reversed(list(zip(flute.places_mm, flute.widths_mm, flute.closed, strict=True))):
        phase += k * (at - place)
        at = place
        if not shut:
            half = math.floor(phase / math.pi) * math.pi
            p, slope = math.sin(phase - half), math.cos(phase - half)
            phase = half + math.atan2(p, slope + p / (k * hole_mm(width, k)))
    return phase + k * (at + MOUTH_MM)


def resonance_hz(flute: Flute, n: int) -> float:
    """The ``n``-th tone the tube takes: where the phase at the mouth's end is ``n`` half turns."""
    # An open hole only sets the phase back, so the bare tube's tone is a lower bound.
    low = n * math.pi / (TUBE_MM + END * BORE_MM / 2 + MOUTH_MM) * (1 - 1e-12)
    high = low
    while _turned(flute, high) < n * math.pi:
        high *= 1.25
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _turned(flute, middle) < n * math.pi:
            low = middle
        else:
            high = middle
    return 1000 * SOUND_M_S * (low + high) / 2 / (2 * math.pi)


def sawn_mm(hz: float, n: int) -> float:
    """Where a plain tube without holes would have to be sawn off to give ``hz`` as its ``n``-th tone, mm
    from the blow hole; its own end acts further out here too."""
    return 1000 * n * SOUND_M_S / (2 * hz) - MOUTH_MM - END * BORE_MM / 2


def fingering(opened: int) -> tuple[bool, ...]:
    """The plain fingering with the ``opened`` furthest holes open."""
    return tuple(hole < HOLES - opened for hole in range(HOLES))


def target_hz(opened: int) -> float:
    """The scale's tone for ``opened`` open holes, equally tempered from A4 = 440 Hz."""
    return A4_HZ * 2 ** (STEPS[opened] / 12)


def tuned_mm(widths_mm: Sequence[float]) -> list[float]:
    """Where holes of these widths belong for the G major scale, from the lowest hole up, those below
    open; a hole whose tone no allowed place gives stands at the nearest allowed one."""
    places = [NEAREST_MM + GAP_MM * hole for hole in range(HOLES)]
    for hole in reversed(range(HOLES)):
        low = NEAREST_MM + GAP_MM * hole
        high = places[hole + 1] - GAP_MM if hole < HOLES - 1 else FURTHEST_MM
        for _ in range(HALVINGS):
            places[hole] = (low + high) / 2
            drilled = Flute(places, widths_mm, fingering(HOLES - hole))
            if resonance_hz(drilled, 1) > target_hz(HOLES - hole):
                low = places[hole]
            else:
                high = places[hole]
    return places


@dataclass(frozen=True)
class ToneHoleFigures:
    #: The tone, its nearest note (0 for C, its octave) and how many cents above it.
    tone_hz: float
    key: int
    octave: int
    note_cents: float
    #: The first open hole from the mouth, counted from 0; None with all closed.
    first_open: int | None
    #: Where a plain tube without holes would have to be sawn off for this tone, mm from the blow hole.
    sawn_mm: float
    #: The tone when all holes below the first open one are open too, and how far the fingers there move it.
    plain_hz: float
    fork_cents: float
    #: How far the second resonance lies from the octave of the first.
    octave_cents: float
    #: The seven tones of the plain fingerings, from all closed to all open, and how far off the scale.
    scale_hz: list[float]
    scale_cents: list[float]
    #: The pressure's swing along the tube from the blow hole to the end, its greatest 1.
    wave: list[float]


def _wave(flute: Flute, hz: float) -> list[float]:
    """The pressure at ``POINTS + 1`` places from the blow hole to the open end, its greatest size 1."""
    k = 2 * math.pi * hz / (1000 * SOUND_M_S)
    places = [TUBE_MM * i / POINTS for i in range(POINTS + 1)]
    at, p, slope = TUBE_MM + END * BORE_MM / 2, 0.0, 1.0
    holes = [
        (place, hole_mm(width, k))
        for place, width, shut in zip(flute.places_mm, flute.widths_mm, flute.closed, strict=True)
        if not shut
    ]
    values = []
    for x in reversed(places):
        while holes and holes[-1][0] >= x:
            place, h = holes.pop()
            step = k * (at - place)
            p, slope = p * math.cos(step) + slope * math.sin(step), slope * math.cos(step) - p * math.sin(step)
            slope += p / (k * h)
            at = place
        step = k * (at - x)
        values.append(p * math.cos(step) + slope * math.sin(step))
    greatest = max(values, key=abs)
    return [value / greatest for value in reversed(values)]


def figures(flute: Flute) -> ToneHoleFigures:
    """The page's numbers for this flute and these fingers."""
    n = 2 if flute.upper else 1
    tone = resonance_hz(flute, n)
    named = note(tone)
    first = next((hole for hole, shut in enumerate(flute.closed) if not shut), None)
    drilled = (flute.places_mm, flute.widths_mm)
    plain = resonance_hz(Flute(*drilled, fingering(0 if first is None else HOLES - first)), n)
    scale = [resonance_hz(Flute(*drilled, fingering(opened)), 1) for opened in range(HOLES + 1)]
    return ToneHoleFigures(
        tone_hz=tone,
        key=named.key,
        octave=named.octave,
        note_cents=named.cents,
        first_open=first,
        sawn_mm=sawn_mm(tone, n),
        plain_hz=plain,
        fork_cents=cents(plain, tone),
        octave_cents=cents(2 * resonance_hz(flute, 1), resonance_hz(flute, 2)),
        scale_hz=scale,
        scale_cents=[cents(target_hz(opened), hz) for opened, hz in enumerate(scale)],
        wave=_wave(flute, tone),
    )
