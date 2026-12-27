"""The tone behind the noise (the page ``tonethroughnoise``): a tone is cut out for a moment, a noise fills the gap, and
one hears the tone go on although it is not there.

**When it works.** Warren, Obusek and Ackroff (*Science* 176, 1149, 1972) had listeners turn up a tone that took turns with
a louder sound until it no longer seemed to go on, and laid beside it how loud a tone that sound could have hidden. Both
curves run alike over the pitches: what is replaced is heard as present if the louder sound excites what it would have
excited. So the page asks the masking question: had the tone gone on, would this noise have covered it?

**What a noise covers** (:func:`limit_db`), the power spectrum model. The listener attends to one filter of the ear, centred
on the tone; only the noise that passes it counts; the tone is just hidden at a fixed ratio ``K`` of its power to that noise's.
``K`` is 0.4 (Scharf's revision of Fletcher's 1, as a course at New York University gives it), minus 4 dB. The filter is
``W(g) = (1 + p·g)·e^(−p·g)`` with ``g`` the distance from the tone as a share of its pitch (Patterson and Rice 1987) and
``p = 4f/ERB``, its width Glasberg and Moore's (:func:`cochlea_map.erb_hz`). The noise is flat between two pitches, so what
passes is a closed form (:func:`passed_hz`, derived). The threshold in quiet (:func:`auditory_masking.quiet_db`) is added as
power (this module's own step), so that a gap without noise, or with a noise far off, hides nothing one could hear.

**Three answers** (``State``). Above the limit the noise cannot stand for the tone: a gap is heard. Under it, but by less than
``BELOW_DB``, it depends. In Warren's experiment with a third of an octave of noise at 1000 Hz, tones there
counted as going on only about 10 dB below what the noise hid (read off his figure 2: 35 against 45 dB). From there on the page
says: it goes on.

**How little the ear could tell** (``louder_db``). While the noise sounds, the tone would raise the level in the ear's filter by
``10·lg(1 + K·10^((L − limit)/10))``: 1.5 dB at the limit, less below it.

**What it leaves out.** The filter is the same on both sides and at every loudness; real ears let a loud low noise reach further
up. Gaps: the formula knows no time. Verschuure (1978) found the effect clear when tone and noise last 50 to 250 ms each, and less
so beyond (the page's tone lasts 250 ms between two gaps); Warren used 300 ms, and tens of seconds with a noise behind a
noise. With one noise at three loudnesses by turns, the faintest seeming to go on, 50 ms of silence between them undid it.
**Warren's levels are not the page's**: his count from a threshold measured while the tone alternated with the louder sound,
so only the 10 dB between his two curves are taken over. Listeners differ, and what the brain does there is not modelled. No random number, no time loop: the browser port
(``simulate/tonethroughnoise.ts``) gives the same figures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.auditory_masking import quiet_db
from staunlabor.domain.experiments.cochlea_map import erb_hz

Fill = Literal["silence", "noise"]
FILLS: tuple[Fill, ...] = ("silence", "noise")
State = Literal["gap", "edge", "on"]

#: The page's tone, Hz.
TONE_HZ = 1000.0
#: The tone's power over the noise's in the ear's filter when it is just hidden (Scharf 1970).
RATIO = 0.4
#: How far below that limit a tone counted as going on, dB (Warren et al. 1972, figure 2, at 1000 Hz).
BELOW_DB = 10.0
#: The lengths of tone and noise, each, with which the effect is clear, ms (Verschuure 1978).
CLEAR_MS = (50.0, 250.0)

#: The bounds of a setup.
TONE_DB = (20.0, 75.0)
NOISE_DB = (30.0, 80.0)
NOISE_HZ = (250.0, 4000.0)
WIDE_OCT = (0.3, 3.0)
GAP_MS = (50.0, 400.0)


@dataclass(frozen=True)
class Setup:
    """A tone of 1000 Hz with a gap, and what fills it."""

    fill: Fill = "noise"
    tone_db: float = 45.0
    #: The noise: its level as a whole, the middle of its band and the band's width in octaves.
    noise_db: float = 70.0
    noise_hz: float = 1000.0
    wide_oct: float = 1.0
    gap_ms: float = 200.0

    def __post_init__(self) -> None:
        if self.fill not in FILLS:
            raise ValueError("the gap is filled with silence or noise")
        _within("the tone's level in dB", self.tone_db, TONE_DB)
        _within("the noise's level in dB", self.noise_db, NOISE_DB)
        _within("the noise's pitch in Hz", self.noise_hz, NOISE_HZ)
        _within("the noise's width in octaves", self.wide_oct, WIDE_OCT)
        _within("the gap in ms", self.gap_ms, GAP_MS)


def _within(what: str, value: float, bounds: tuple[float, float]) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(f"{what} is {bounds[0]:g} to {bounds[1]:g}")


def band_hz(s: Setup) -> tuple[float, float]:
    """The lowest and the highest pitch in the noise, Hz."""
    half = 2 ** (s.wide_oct / 2)
    return s.noise_hz / half, s.noise_hz * half


def passed_hz(hz: float, low: float, high: float) -> float:
    """``∫ W df`` from ``low`` to ``high``: as if the filter at ``hz`` let through so many hertz whole, and the rest not at all."""
    p = 4 * hz / erb_hz(hz)

    def beyond(pitch: float) -> float:
        """The filter's share from ``pitch`` outwards, on that side of the tone."""
        x = p * abs(pitch - hz) / hz
        return hz / p * (2 + x) * math.exp(-x)

    if low >= hz:
        return beyond(low) - beyond(high)
    if high <= hz:
        return beyond(high) - beyond(low)
    return 2 * beyond(hz) - beyond(low) - beyond(high)


def limit_db(s: Setup, hz: float) -> float:
    """The loudest tone at ``hz`` that what fills the gap would hide, dB."""
    power = 10 ** (quiet_db(hz) / 10)
    if s.fill == "noise":
        low, high = band_hz(s)
        power += RATIO * 10 ** (s.noise_db / 10) * passed_hz(hz, low, high) / (high - low)
    return 10 * math.log10(power)


@dataclass(frozen=True)
class ToneFigures:
    #: The loudest tone the gap's filling would hide at 1000 Hz, and how far below it the page's tone lies, dB.
    limit_db: float
    spare_db: float
    #: The level in the ear's filter during the gap, with the tone cut out and had it gone on, and their difference, dB.
    without_db: float
    with_db: float
    louder_db: float
    state: State
    #: Whether the gap is as long as those with which the effect is clear.
    clear: bool


def figures(s: Setup) -> ToneFigures:
    """The page's numbers for ``s``."""
    limit = limit_db(s, TONE_HZ)
    spare = limit - s.tone_db
    without = limit - 10 * math.log10(RATIO)
    louder = 10 * math.log10(1 + 10 ** ((s.tone_db - without) / 10))
    state: State = "gap" if spare < 0 else "on" if spare >= BELOW_DB else "edge"
    return ToneFigures(
        limit_db=limit,
        spare_db=spare,
        without_db=without,
        with_db=without + louder,
        louder_db=louder,
        state=state,
        clear=CLEAR_MS[0] <= s.gap_ms <= CLEAR_MS[1],
    )
