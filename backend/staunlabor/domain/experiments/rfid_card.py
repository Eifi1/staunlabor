"""The card without a battery: a contactless card and its reader, the page ``rfid``.

A reader sends an alternating current of 13.56 MHz through a loop of wire. A card with
a small coil and a chip, but no battery, comes near; from some distance on, the field
in its coil is enough to run the chip, and the chip answers. The visitor moves and
tilts the card, sets the reader's loop and current, and takes the card's capacitor away.

**The field** (:func:`field_a_m`). On the axis of a round loop of radius ``a``, ``x``
from its middle, ``H = N·I·a²/(2·(a² + x²)^(3/2))`` (Microchip's application note
AN710, equation 3; Wikipedia, "Biot–Savart law"). Far out it falls with the cube of the
distance. It is a near field: the border to the waves that travel off is ``λ/2π``, 3.5 m
here (Wikipedia, "Near and far field").

**The voltage** (:func:`figures`). The field changes ``f`` times a second and induces
``u = √2·2π·f·μ₀·N₂·S·H·cos α`` in the card's coil (AN710, equations 4, 5 and 8): ``H`` and
the reader's current are rms values, ``u`` and ``U`` peak values, hence the ``√2``. Coil and
chip are one circuit: ``u = (R₂ + jωL₂)·i + U``, ``i = (1/R + jωC)·U``. With the capacitor
``C`` it is tuned, ``f₀ = 1/(2π√(L₂C))`` (Infineon's *Card Coil Design Guide*, equation 4),
and the chip gets several times ``u``.

**The chip** is a resistance :data:`CHIP_OHM` that starts at :data:`CHIP_V`. In a stronger
field its regulator draws more current, so that the voltage stays at that value
(:func:`held_siemens`, the quadratic for the conductance at which it does, derived).

**The answer** (:func:`answer_share`). The card sends nothing of its own. It connects a
second resistance :data:`ANSWER_OHM` beside the chip and takes it away again (Atmel's
application note 2056B: "Switching a resistor into the circuit increases the current
through the card antenna … the load on the reader antenna changes"). With the reader's
current held, its loop carries the voltage ``jωL₁·I₁ + ω²M²/Z₂·I₁``; the answer is how far
that moves when ``Z₂`` changes, as a share of ``ωL₁·I₁`` (derived). ``M²`` falls with the
sixth power of the distance.

**Chosen here**: the reader's loop of 5 cm radius and 0.4 ampere-turns; the card's four
turns of 76 × 45 mm, 3.5 µH and 3 Ω; a chip of 1 kΩ that starts at 3 V; the 400 Ω of the
answer; the reader's wire, 1 mm thick. Real chips differ widely: Infineon's memory chips
take 4.5 or 17 kΩ at 3 and 2.3 V, a chip that computes takes more power.

**What it leaves out.** The field is taken as that on the axis over the whole card; the
exact flux through a card's coil differs by up to a quarter close to the page's loop
(tested by Neumann's integral). That the card weakens the reader's current. Metal, a
hand, a second card. The rectifier and the store that carries the chip through the gaps.
What reader and card say to each other: no protocol, no key, no secret is modelled.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

MU_0 = 4e-7 * math.pi
#: The carrier, Hz, and its angular frequency.
FREQ_HZ = 13.56e6
OMEGA = 2 * math.pi * FREQ_HZ
#: The strongest field the standard ISO/IEC 14443 has a reader make at a card, A/m.
FIELD_MAX = 7.5
#: The card's coil: its turns, area, inductance and resistance.
CARD_TURNS = 4
CARD_M2 = 0.076 * 0.045
CARD_H = 3.5e-6
CARD_OHM = 3.0
#: The chip: its resistance, and the voltage (peak) it starts at and holds.
CHIP_OHM = 1000.0
CHIP_V = 3.0
#: What the chip connects beside itself to answer.
ANSWER_OHM = 400.0
#: The reader's wire: its radius.
WIRE_M = 0.0005

TUNED = "tuned"
BARE = "bare"


@dataclass(frozen=True)
class Setup:
    #: The card's middle from the loop's, along its axis, cm.
    distance_cm: float = 15.0
    #: Between the card and the plane of the loop.
    tilt_deg: float = 0.0
    #: a: the reader's loop, its radius, cm.
    loop_cm: float = 5.0
    #: N·I: the current times the turns, A.
    amp_turns: float = 0.4
    #: With its capacitor or without.
    circuit: str = TUNED
    #: f₀: what the capacitor tunes the card to, MHz.
    tuned_mhz: float = 15.0

    def __post_init__(self) -> None:
        if self.circuit not in (TUNED, BARE):
            raise ValueError("a card is tuned or bare")
        for name, value, low, high in (
            ("the distance, cm,", self.distance_cm, 0, 100),
            ("the tilt, degrees,", self.tilt_deg, 0, 90),
            ("the loop's radius, cm,", self.loop_cm, 1, 200),
            ("the ampere-turns", self.amp_turns, 0.01, 1000),
            ("the card's tuning, MHz,", self.tuned_mhz, 5, 40),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low} to {high}")


def field_a_m(amp_turns: float, loop_m: float, distance_m: float) -> float:
    """``H = N·I·a²/(2·(a² + x²)^(3/2))``: the field on the loop's axis."""
    return amp_turns * loop_m**2 / (2 * (loop_m**2 + distance_m**2) ** 1.5)


def amp_turns_for(field: float, loop_m: float, distance_m: float) -> float:
    """The same turned round: the ampere-turns that make ``field`` at ``distance_m``."""
    return 2 * field * (loop_m**2 + distance_m**2) ** 1.5 / loop_m**2


def capacitance_f(tuned_mhz: float) -> float:
    """``C = 1/((2πf₀)²·L₂)``: what tunes the card's coil to ``f₀``."""
    return 1 / ((2 * math.pi * tuned_mhz * 1e6) ** 2 * CARD_H)


def _coil() -> complex:
    """``R₂ + jωL₂``: the card's coil."""
    return complex(CARD_OHM, OMEGA * CARD_H)


def _susceptance(s: Setup) -> float:
    """``ωC``, naught without the capacitor."""
    return OMEGA * capacitance_f(s.tuned_mhz) if s.circuit == TUNED else 0.0


def gain(s: Setup, siemens: float) -> float:
    """``|U/u| = 1/|1 + (R₂ + jωL₂)·(G + jωC)|``: how many times the induced voltage the chip gets."""
    return 1 / abs(1 + _coil() * complex(siemens, _susceptance(s)))


def held_siemens(s: Setup, induced_v: float) -> float:
    """The conductance at which the chip keeps :data:`CHIP_V`: with ``A = 1 + Z·jωC`` it solves
    ``|A + Z·G|² = (u/U)²``; never less than the chip's own ``1/R``."""
    if induced_v * gain(s, 1 / CHIP_OHM) <= CHIP_V:
        return 1 / CHIP_OHM
    z = _coil()
    a = 1 + z * complex(0, _susceptance(s))
    zz = abs(z) ** 2
    half = (a * z.conjugate()).real
    return (-half + math.sqrt(half**2 - zz * (abs(a) ** 2 - (induced_v / CHIP_V) ** 2))) / zz


def loop_h(loop_m: float) -> float:
    """``L₁ = μ₀·a·(ln(8a/w) − 2)``: one turn of thin round wire, its current on the skin."""
    return MU_0 * loop_m * (math.log(8 * loop_m / WIRE_M) - 2)


def answer_share(s: Setup, siemens: float) -> float:
    """``ω²M²·|1/Z₂′ − 1/Z₂|/(ωL₁)``: how far the voltage on the reader's loop moves when the
    chip connects :data:`ANSWER_OHM`, as a share of it. Any number of the reader's turns gives
    the same: ``M²`` and ``L₁`` both grow with its square."""
    mutual = MU_0 * CARD_TURNS * CARD_M2 * _facing(s) * field_a_m(1.0, s.loop_cm / 100, s.distance_cm / 100)
    b = _susceptance(s)
    silent = _coil() + 1 / complex(siemens, b)
    answering = _coil() + 1 / complex(siemens + 1 / ANSWER_OHM, b)
    return OMEGA * mutual**2 * abs(1 / answering - 1 / silent) / loop_h(s.loop_cm / 100)


def _facing(s: Setup) -> float:
    """``cos α``, exactly naught for a card edge-on."""
    return 0.0 if s.tilt_deg == 90 else math.cos(math.radians(s.tilt_deg))


@dataclass(frozen=True)
class RfidFigures:
    #: H at the card, and at the middle of the loop, A/m.
    field_a_m: float
    centre_a_m: float
    #: u, the voltage induced in the coil, peak; and how many times that the chip gets.
    induced_v: float
    gain: float
    #: The chip's voltage, peak: at most :data:`CHIP_V`, where the regulator holds it.
    chip_v: float
    awake: bool
    #: The field this card needs, facing the loop as it does; None edge-on.
    need_a_m: float | None
    #: How far off the chip still runs, cm; None where it does not even at the loop's middle.
    reach_cm: float | None
    #: The ampere-turns this loop would need for the card where it is; None edge-on.
    needed_amp_turns: float | None
    #: What the chip and its regulator take, mW.
    power_mw: float
    #: C, pF; None without it.
    capacitance_pf: float | None
    #: The answer: how far the reader's voltage moves, as a share of it; naught while the chip is off.
    answer_share: float


def figures(s: Setup) -> RfidFigures:
    """The page's numbers for one card before one reader."""
    loop, x, facing = s.loop_cm / 100, s.distance_cm / 100, _facing(s)
    field, centre = field_a_m(s.amp_turns, loop, x), field_a_m(s.amp_turns, loop, 0.0)
    per_field = math.sqrt(2) * OMEGA * MU_0 * CARD_TURNS * CARD_M2 * facing
    own = gain(s, 1 / CHIP_OHM)
    need = CHIP_V / (per_field * own) if facing > 0 else None
    awake = need is not None and field >= need
    induced = per_field * field
    siemens = held_siemens(s, induced)
    chip = CHIP_V if awake else induced * own
    reach = None
    if need is not None and centre >= need:
        reach = 100 * math.sqrt(max(0.0, (s.amp_turns * loop**2 / (2 * need)) ** (2 / 3) - loop**2))
    return RfidFigures(
        field_a_m=field,
        centre_a_m=centre,
        induced_v=induced,
        gain=own,
        chip_v=chip,
        awake=awake,
        need_a_m=need,
        reach_cm=reach,
        needed_amp_turns=None if need is None else amp_turns_for(need, loop, x),
        power_mw=1000 * chip**2 * siemens / 2,
        capacitance_pf=1e12 * capacitance_f(s.tuned_mhz) if s.circuit == TUNED else None,
        answer_share=answer_share(s, siemens) if awake else 0.0,
    )
