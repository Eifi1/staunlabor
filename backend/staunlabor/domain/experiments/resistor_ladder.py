"""Steps that turn into music (the page ``numbersound``): a ladder of two kinds of resistor turns a binary number into a voltage, and
numbers that follow one another fast enough into a tone.

**The ladder.** Wikipedia, "Resistor ladder", §Voltage Mode: every binary digit is a switch, to ground for a 0, to the reference voltage
``U`` for a 1. Each switch reaches its node through ``2R``, neighbouring nodes are ``R`` apart, and the far end goes to ground through
``2R``. The voltage at the near end is ``U·D/2ⁿ`` for the number ``D`` of ``n`` digits.

**How it is worked out** (:func:`_output_v`). Not by that formula: from the far end on, everything behind a node is replaced by one
voltage behind one resistance (Thévenin's), the node's own switch joined to it, the next ``R`` added. So any resistor may be wrong; here
it is the one at the highest digit's switch, ``2R·(1 + ε)`` (:attr:`Setup.off_pct`), whose digit counts for half the number. Nothing is
drawn from the output: an amplifier with an ample input resistance follows.

**The tone** (:func:`tone_number`). A full sine of 440 Hz read 11,025 times a second, a quarter of the compact disc's rate; each
value is the step of ``2ⁿ`` it falls in. The readings repeat after 2205, 88 cycles, no two at the same place of the wave.

**The rest** (:func:`_tone_db`). Wikipedia, "Signal-to-noise and distortion ratio": the power of a sine wave against that of all that is
left once it is taken out, the constant part not counted. The sine taken out is the 440 Hz the readings hold, by their own sums over the
2205, so a tone a little louder or softer than meant is not counted as an error. For many digits and right resistors this is the rule
``1.761 + 6.02·n`` dB ("Quantization (signal processing)").

**What it leaves out.** The spikes while the switches turn, the switches' own resistance, the amplifier and the loudspeaker, errors in
the other resistors, and what holding each value until the next adds to the sound beyond the readings themselves (a tone at 10,585 Hz
above all, which a filter behind the converter takes out). How often one must read is the page ``sampling``'s.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The tone and how many numbers a second it is read in, Hz.
TONE_HZ = 440
RATE_HZ = 11_025
#: After how many numbers the tone begins anew.
REPEAT = 2205
#: The page's bounds: the binary digits, a 1's voltage, V, and how far off the top resistor is, per cent.
BITS = (1, 8)
REFERENCE_V = (1.0, 5.0)
OFF_PCT = (-5.0, 5.0)
#: A value within this share of a step under an edge counts as on it: the two languages' sines differ in the last bit.
SLACK = 1e-9


@dataclass(frozen=True)
class Setup:
    """The number set and the ladder it is set on; 5 V for a 1 is the page's own choice."""

    #: D: the number on the switches.
    number: int = 200
    #: n: how many binary digits, so how many switches.
    bits: int = 8
    #: U: the voltage of a 1, V.
    reference_v: float = 5.0
    #: 100·ε: how far the resistor at the highest digit's switch is off, per cent.
    off_pct: float = 0.0

    def __post_init__(self) -> None:
        for name, value in (("bits", self.bits), ("number", self.number)):
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"{name} must be a whole number")
        if not BITS[0] <= self.bits <= BITS[1]:
            raise ValueError("bits must be 1 to 8")
        if not 0 <= self.number < 2**self.bits:
            raise ValueError("number must be 0 or more and below 2 to the power of bits")
        if not (math.isfinite(self.reference_v) and REFERENCE_V[0] <= self.reference_v <= REFERENCE_V[1]):
            raise ValueError("reference_v must be 1 to 5")
        if not (math.isfinite(self.off_pct) and OFF_PCT[0] <= self.off_pct <= OFF_PCT[1]):
            raise ValueError("off_pct must be -5 to 5")


def _output_v(s: Setup, number: int) -> float:
    """The ladder's voltage for ``number``, folded up from the far end, resistances in units of ``R``."""
    volts, behind = 0.0, 2.0
    for digit in range(s.bits):
        top = digit == s.bits - 1
        rung = 2 * (1 + s.off_pct / 100) if top else 2.0
        switch = s.reference_v if number >> digit & 1 else 0.0
        volts = (volts * rung + switch * behind) / (behind + rung)
        behind = behind * rung / (behind + rung)
        if not top:
            behind += 1
    return volts


def levels_v(s: Setup) -> tuple[float, ...]:
    """The voltage of every number the switches can show, from 0 on."""
    return tuple(_output_v(s, number) for number in range(2**s.bits))


def _turn(k: int) -> float:
    """How far round the tone's cycle its ``k``-th number is, radians; whole cycles are taken off exactly."""
    return 2 * math.pi * ((TONE_HZ * k % RATE_HZ) / RATE_HZ)


def _number_at(bits: int, angle: float) -> int:
    """The number for a sine wave at ``angle``: which of the ``2ⁿ`` steps from trough to crest it is in."""
    height = (1 + math.sin(angle)) / 2
    return min(2**bits - 1, math.floor(height * 2**bits + SLACK))


def tone_number(bits: int, k: int) -> int:
    """The tone's ``k``-th number."""
    return _number_at(bits, _turn(k))


def _tone_db(bits: int, levels: tuple[float, ...]) -> float:
    """How far the tone stands above everything else in its numbers' voltages, dB."""
    turns = [_turn(k) for k in range(REPEAT)]
    volts = [levels[tone_number(bits, k)] for k in range(REPEAT)]
    mean = sum(volts) / REPEAT
    sine = 2 * sum(v * math.sin(a) for v, a in zip(volts, turns, strict=True)) / REPEAT
    cosine = 2 * sum(v * math.cos(a) for v, a in zip(volts, turns, strict=True)) / REPEAT
    rest = sum((v - mean - sine * math.sin(a) - cosine * math.cos(a)) ** 2 for v, a in zip(volts, turns, strict=True))
    return 10 * math.log10((sine**2 + cosine**2) / 2 / (rest / REPEAT))


@dataclass(frozen=True)
class LadderFigures:
    #: The voltage of the number set, V.
    voltage_v: float
    #: 2ⁿ: how many different voltages there are.
    levels: int
    #: U/2ⁿ: one step, every resistor right, V.
    step_v: float
    #: From the number with all but the highest digit to the one with the highest alone, V; below naught it falls.
    jump_v: float
    #: How far the tone stands above everything else in it, dB.
    tone_db: float


def figures(s: Setup) -> LadderFigures:
    """The page's numbers for ``s``."""
    levels = levels_v(s)
    half = 2 ** (s.bits - 1)
    return LadderFigures(
        voltage_v=levels[s.number],
        levels=len(levels),
        step_v=s.reference_v / len(levels),
        jump_v=levels[half] - levels[half - 1],
        tone_db=_tone_db(s.bits, levels),
    )
