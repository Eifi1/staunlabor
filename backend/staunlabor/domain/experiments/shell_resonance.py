"""The sea in the shell (the page ``seashell``): a hollow vessel held to the ear, the noise of the room round it, and what of
that noise is left at the ear.

**The vessel** is a tube with one end closed and the other at the head. A coiled shell "effectively behaves as a straight
conical horn" (S. K. Rath and P. C. Naik, "A study on acoustics of conch shell", *Current Science* 97 (2009), 521-528), so it is
a cone up to its tip here; the cup is a cylinder. Between its rim and the head an opening is left, through which the room's
sound comes in. With ``Y`` the admittance of the air in the vessel and ``Z`` the impedance of the opening, the pressure at
the ear is ``1/(1 + Y·Z)`` times the one in the room (:func:`_passes`; derived: the opening and the vessel in series). For a small
opening and a low tone that is Helmholtz's resonator (:mod:`helmholtz`, the page ``bottles``).

**The losses.** The tube's walls by N. H. Fletcher and others, "Vocal tract resonances and the sound of the Australian
didjeridu (yidaki) II. Theory", *J. Acoust. Soc. Am.* 119 (2006), 1205-1213, eq. 4, and the opening's two ends by their eq. 6
(its two limits joined as a resistance beside an inertance, as :mod:`didgeridoo_tube` does). The skin in front of the vessel
takes a small share of the energy that falls on it.

**The noise** is equally strong in every third of an octave (**the page's own choice**; a room's noise is not so even), and it is
heard where a third's level lies above the threshold in quiet (:func:`auditory_masking.quiet_db`).

The page's own choices, no source's: the cone's exact shape and its width, the opening as one round hole of the same area,
its depth, how much the skin takes (a slider), the shell's walls as rough as the paper's wooden tube, the cup's as smooth as can be.

Left out: the ear canal's own resonance, which is there without a shell too, how the ear canal and the drum load the
vessel, the head's shadow, the bend of the tube, waves across it (hence nothing above 2.5 kHz), sounds of the body, and that a
band above the threshold may be hidden by its neighbours.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.auditory_masking import quiet_db

#: Air: density, kg/m³, and speed of sound, m/s, at some 20 °C.
AIR_KG_M3 = 1.2
SOUND_M_S = 343.0
#: How much the walls take, Fletcher's β: rough as his wooden tube (the shell), and "perfectly smooth" (the cup).
WALL_LOSS = {"shell": 12.0, "cup": 2.4}
#: One end of an opening of diameter d, in SI units (Fletcher's eq. 6): inertance 0.5/d, resistance at high pitch 500/d².
END_INERTANCE = 0.5
END_RESISTANCE = 500.0
#: How deep the opening is, m: the rim's thickness.
RIM_M = 0.003
#: The tones looked for, Hz: above, the air in the widest vessel would also swing across.
LOW_HZ = 60.0
TOP_HZ = 2500.0
#: Steps an octave in the search for tones.
STEPS = 200
#: The slope at a frequency is read this share below and above it.
SLOPE = 1e-4
#: A tone counts as lifted out from here on, dB: twice the power.
RAISED_DB = 3.0
#: The thirds of an octave, as steps from 1 kHz: 100 Hz to 2 kHz; how many places in each are averaged.
BANDS = range(-10, 4)
PLACES = 40
#: The room's level is spread evenly over the ten octaves of hearing, so over thirty thirds.
THIRDS = 30


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Held:
    """What is held to the ear, ``shell`` or ``cup``; how long it is, the shell uncoiled, and how wide at its mouth, cm; the
    opening left between rim and head, cm²; the share of the sound's energy the skin takes, %; and the room's noise, dB."""

    vessel: str = "shell"
    length_cm: float = 45.0
    mouth_cm: float = 4.5
    opening_cm2: float = 3.0
    skin_percent: float = 10.0
    room_db: float = 40.0

    def __post_init__(self) -> None:
        if self.vessel not in WALL_LOSS:
            raise ValueError("vessel must be shell or cup")
        _within("length_cm", self.length_cm, 5, 60)
        _within("mouth_cm", self.mouth_cm, 3, 8)
        _within("opening_cm2", self.opening_cm2, 0.5, 6)
        _within("skin_percent", self.skin_percent, 2, 50)
        _within("room_db", self.room_db, -20, 70)


@dataclass(frozen=True)
class Tone:
    """A place where the vessel lifts the noise out: its frequency, Hz, and by how much, dB."""

    hz: float
    db: float


@dataclass(frozen=True)
class Band:
    """A third of an octave: its middle, Hz, the room's level in it, the level at the ear and the threshold there, dB."""

    hz: float
    room_db: float
    ear_db: float
    quiet_db: float


@dataclass(frozen=True)
class Figures:
    """The page's numbers: the air in the vessel, cm³; how many tones it lifts out, the strongest, Hz and dB, and the lowest,
    Hz; whether this room is loud enough for the strongest to be heard; how many of the thirds are heard."""

    volume_cm3: float
    raised: int
    strongest_hz: float
    strongest_db: float
    lowest_hz: float
    strongest_heard: bool
    heard: int


def _passes(held: Held, hz: float) -> complex:
    """The pressure at the ear over the pressure in the room: ``1/(1 + Y·Z)``."""
    omega = math.tau * hz
    length, mouth = held.length_cm / 100, held.mouth_cm / 100
    area = math.pi * mouth**2 / 4
    wave = area / (AIR_KG_M3 * SOUND_M_S)
    # The cone's losses are reckoned with its mean width.
    width = mouth / 2 if held.vessel == "shell" else mouth
    k = complex(omega / SOUND_M_S, -1e-5 * WALL_LOSS[held.vessel] * math.sqrt(omega) / width)
    if held.vessel == "shell":
        vessel = area / (1j * AIR_KG_M3 * omega * length) * (k * length / cmath.tan(k * length) - 1)
    else:
        vessel = 1j * wave * cmath.tan(k * length)
    skin = wave * held.skin_percent / 100 / 4
    gap = held.opening_cm2 / 1e4
    across = 2 * math.sqrt(gap / math.pi)
    end = 1j * omega * END_INERTANCE / across
    resistance = END_RESISTANCE / across**2
    opening = 1j * omega * AIR_KG_M3 * RIM_M / gap + end + end * resistance / (end + resistance)
    return 1 / (1 + (vessel + skin) * opening)


def boost_db(held: Held, hz: float) -> float:
    """How much louder (below naught: softer) ``hz`` is at the ear than in the room, dB."""
    if not (math.isfinite(hz) and hz > 0):
        raise ValueError("hz must be more than naught")
    return 20 * math.log10(abs(_passes(held, hz)))


def tones(held: Held) -> list[Tone]:
    """The tops of :func:`boost_db` between ``LOW_HZ`` and ``TOP_HZ``, from the lowest up."""
    count = math.floor(STEPS * math.log2(TOP_HZ / LOW_HZ))
    grid = [LOW_HZ * 2 ** (i / STEPS) for i in range(count + 1)]
    levels = [boost_db(held, hz) for hz in grid]
    found = []
    for i in range(1, count):
        if levels[i - 1] < levels[i] >= levels[i + 1]:
            low, high = grid[i - 1], grid[i + 1]
            # Halved by the slope: a top is flat, and its height alone would place it to eight digits only.
            for _ in range(40):
                middle = (low + high) / 2
                if boost_db(held, middle * (1 - SLOPE)) < boost_db(held, middle * (1 + SLOPE)):
                    low = middle
                else:
                    high = middle
            top = (low + high) / 2
            found.append(Tone(top, boost_db(held, top)))
    return found


def _third_db(held: Held, hz: float) -> float:
    """The level at the ear of the third of an octave round ``hz``: the room's, and the mean of what passes, as power."""
    places = (hz * 2 ** (((i + 0.5) / PLACES - 0.5) / 3) for i in range(PLACES))
    mean = sum(abs(_passes(held, place)) ** 2 for place in places) / PLACES
    return room_third_db(held) + 10 * math.log10(mean)


def room_third_db(held: Held) -> float:
    """The room's noise in each third of an octave, dB."""
    return held.room_db - 10 * math.log10(THIRDS)


def bands(held: Held) -> list[Band]:
    """The thirds from 100 Hz to 2 kHz: in the room, at the ear, and what it takes to be heard."""
    middles = [1000 * 2 ** (n / 3) for n in BANDS]
    return [Band(hz, room_third_db(held), _third_db(held, hz), quiet_db(hz)) for hz in middles]


def pressure_share(held: Held, hz: float, share: float) -> float:
    """How strongly the air's pressure swings ``share`` of the way from the closed end to the mouth, against the closed end:
    ``|sin(kx)/(kx)|`` in the cone, ``|cos kx|`` in the cylinder, the losses left aside."""
    if not (math.isfinite(share) and 0 <= share <= 1):
        raise ValueError("share must be 0 to 1")
    turned = math.tau * hz / SOUND_M_S * share * held.length_cm / 100
    if held.vessel == "cup":
        return abs(math.cos(turned))
    return abs(math.sin(turned) / turned) if turned > 0 else 1.0


def figures(held: Held) -> Figures:
    """What the page shows of ``held``."""
    found = tones(held)
    strongest = max(found, key=lambda tone: tone.db)
    # The third the strongest tone lies in: one of those the page draws, wherever it draws one there.
    nearest = 1000 * 2 ** (round(3 * math.log2(strongest.hz / 1000)) / 3)
    filled = math.pi * held.mouth_cm**2 / 4 * held.length_cm
    return Figures(
        volume_cm3=filled / 3 if held.vessel == "shell" else filled,
        raised=sum(tone.db >= RAISED_DB for tone in found),
        strongest_hz=strongest.hz,
        strongest_db=strongest.db,
        lowest_hz=found[0].hz,
        strongest_heard=_third_db(held, nearest) >= quiet_db(nearest),
        heard=sum(band.ear_db >= band.quiet_db for band in bands(held)),
    )
