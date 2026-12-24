"""The radio's knob: a coil and a capacitor that swing along with one station
and leave the others nearly still (the page ``radio``).

Every wave in the room pushes the charge in the aerial at once. A coil and a
variable capacitor make a circuit with a beat of its own; turned to a station's
beat, its pushes add up and those of the others do not. A diode then keeps one
half of the swing, and its slow rise and fall is the sound.

**The beat** (:func:`capacitor_pf`). ``f₀ = 1/(2π√(LC))`` (Wikipedia, "Crystal
radio"): with a coil of 200 µH the medium wave's 531 to 1602 kHz ask for 449 to
49 pF, inside the 29 to 520 pF of a variable capacitor pictured in Wikipedia's
"Variable capacitor".

**How far it swings** (:func:`response`). Coil, capacitor and everything that
costs energy, one resistance ``R``, side by side: the admittance is
``1/(jωL) + jωC + 1/R`` (Wikipedia, "RLC circuit"). Driven by a current of a
given strength the voltage is, against its most,
``H = 1/(1 + jQ(f/f₀ − f₀/f))`` with ``Q = R√(C/L)`` (derived). It is 1 at ``f₀``
and ``1/√2`` at two frequencies exactly ``f₀/Q`` apart (:func:`edges_khz`), the
bandwidth. Left alone the swing dies to ``1/e`` in ``Q/(πf₀)``.

**The sound** (:func:`tone_share`). Amplitude modulation sends a tone of ``F`` as
two waves beside the carrier, at ``f ± F`` (Wikipedia, "Amplitude modulation").
The circuit weakens them as it does any wave off its beat, so the envelope's
tone is ``|Hc|·|H₊/Hc + (H₋/Hc)*|/2`` of what it would be with a circuit that
weakens nothing (derived, to the first order in the depth of modulation).
:func:`envelope` is the envelope itself, not cut at any order.

**The stations** are invented: five carriers on the medium wave's 9 kHz grid, all
arriving equally strong, two of them neighbours. Each sends one steady note and
the note three octaves above it. The circuit's quality is set by the visitor
from 20 to 500 and starts at 100; that range is assumed.

**What it leaves out.** The aerial's own capacitance and resistance; that a real
circuit's ``Q`` changes along the dial; the diode's threshold and the current it
draws; the way two stations mix in the diode (a whistle at the difference of
their carriers, and the stronger pressing the weaker down): here each station's
sound is worked out as if it alone reached the diode. Later receivers did not
stop at a single circuit: almost all shifted the station to a fixed frequency
and parted it from its neighbours there (Wikipedia, "Superheterodyne receiver").
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The coil, µH: assumed, so that a common variable capacitor covers the medium wave.
COIL_UH = 200.0
#: The invented stations' carriers on the 9 kHz grid, and the note each one sends, Hz.
STATIONS_KHZ = (549.0, 765.0, 972.0, 981.0, 1413.0)
NOTES_HZ = (262.0, 294.0, 330.0, 440.0, 392.0)
#: Each station's second tone: three octaves up. And how deep each of its two tones modulates the carrier.
OVERTONE = 8
DEPTH = 0.3
#: The highest tone a 9 kHz channel has room for, Hz.
TREBLE_HZ = 4500.0
#: What the visitor sets: the circuit's own frequency, kHz, and its quality.
DIAL_KHZ = (520.0, 1620.0)
QUALITY = (20.0, 500.0)
#: The page's words: under this share no station is said to be heard; from this share of the strongest on,
#: the next one is said to be heard as well.
FAINT = 0.2
DISTURBS = 0.25


@dataclass(frozen=True)
class Setup:
    #: f₀: what the knob sets, kHz.
    dial_khz: float = 870.0
    #: Q: how little the circuit loses.
    quality: float = 100.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.dial_khz) and DIAL_KHZ[0] <= self.dial_khz <= DIAL_KHZ[1]):
            raise ValueError("the dial goes from 520 to 1620 kHz")
        if not (math.isfinite(self.quality) and QUALITY[0] <= self.quality <= QUALITY[1]):
            raise ValueError("the circuit's quality is 20 to 500")


def capacitor_pf(dial_khz: float) -> float:
    """``C = 1/((2πf₀)²·L)``: what the variable capacitor has at this place of the dial, pF."""
    return 1e12 / ((2 * math.pi * dial_khz * 1e3) ** 2 * COIL_UH * 1e-6)


def response(s: Setup, khz: float) -> complex:
    """``H = 1/(1 + jQ(f/f₀ − f₀/f))``: the circuit's swing under a wave of ``khz``, against a wave of the
    same strength at its own frequency; its angle is how far it lags or leads."""
    return 1 / complex(1, s.quality * (khz / s.dial_khz - s.dial_khz / khz))


def tone_share(s: Setup, carrier_khz: float, hz: float) -> float:
    """``|Hc|·|H₊/Hc + (H₋/Hc)*|/2``: how much of a tone of ``hz`` the station's envelope keeps."""
    carrier = response(s, carrier_khz)
    above = response(s, carrier_khz + hz / 1000) / carrier
    below = response(s, carrier_khz - hz / 1000) / carrier
    return abs(carrier) * abs(above + below.conjugate()) / 2


def edges_khz(s: Setup) -> tuple[float, float]:
    """Where the swing is down to ``1/√2``, half the power: ``f₀·(√(1 + 1/(4Q²)) ∓ 1/(2Q))``."""
    half = 1 / (2 * s.quality)
    root = math.sqrt(1 + half * half)
    return s.dial_khz * (root - half), s.dial_khz * (root + half)


def envelope(s: Setup, station: int, ms: float) -> tuple[float, float]:
    """The envelope of one station ``ms`` into its notes: as it is sent, and in the circuit."""
    carrier, note = STATIONS_KHZ[station], NOTES_HZ[station]
    sent, swing = 1.0, response(s, carrier)
    for hz in (note, OVERTONE * note):
        turn = cmath.rect(1, 2 * math.pi * hz * ms / 1000)
        sent += DEPTH * turn.real
        above, below = response(s, carrier + hz / 1000), response(s, carrier - hz / 1000)
        swing += DEPTH / 2 * (above * turn + below * turn.conjugate())
    return sent, abs(swing)


@dataclass(frozen=True)
class RadioFigures:
    #: C and R: the capacitor, pF, and all the losses as one resistance beside it, kΩ.
    capacitor_pf: float
    resistance_kohm: float
    #: The half-power edges and the bandwidth between them, kHz.
    low_khz: float
    high_khz: float
    bandwidth_khz: float
    #: How long a swing left alone takes to fall to 1/e: µs, and in swings.
    ring_us: float
    ring_swings: float
    #: Every station's swing, against one the circuit is tuned to exactly.
    shares: tuple[float, ...]
    #: Every station's note and the note three octaves up, as shares of what a circuit without loss of treble gives.
    tones: tuple[tuple[float, float], ...]
    #: The strongest station and the next one, by their place in the list; their shares.
    first: int
    second: int
    first_share: float
    second_share: float
    #: The second's swing against the first's.
    beside: float
    #: What is left of the strongest station's 4.5 kHz.
    treble_share: float
    #: What is heard: "none", "one" or "two".
    heard: str


def figures(s: Setup) -> RadioFigures:
    """The page's numbers for this place of the knob and this circuit."""
    low, high = edges_khz(s)
    farads = capacitor_pf(s.dial_khz) * 1e-12
    shares = tuple(abs(response(s, khz)) for khz in STATIONS_KHZ)
    first, second = sorted(range(len(shares)), key=lambda i: -shares[i])[:2]
    beside = shares[second] / shares[first]
    pairs = zip(STATIONS_KHZ, NOTES_HZ, strict=True)
    return RadioFigures(
        capacitor_pf=farads * 1e12,
        resistance_kohm=s.quality * math.sqrt(COIL_UH * 1e-6 / farads) / 1e3,
        low_khz=low,
        high_khz=high,
        bandwidth_khz=high - low,
        ring_us=1e3 * s.quality / (math.pi * s.dial_khz),
        ring_swings=s.quality / math.pi,
        shares=shares,
        tones=tuple((tone_share(s, khz, hz), tone_share(s, khz, OVERTONE * hz)) for khz, hz in pairs),
        first=first,
        second=second,
        first_share=shares[first],
        second_share=shares[second],
        beside=beside,
        treble_share=tone_share(s, STATIONS_KHZ[first], TREBLE_HZ),
        heard="none" if shares[first] < FAINT else "two" if beside >= DISTURBS else "one",
    )
