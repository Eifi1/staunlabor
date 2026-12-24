"""The card without a battery, checked: the field 38 cm from a reader's loop, against the worked example of
Microchip's application note AN710; the loop that reaches a given distance with the least current, against its
``a = √2·r``; the voltage induced in the card at the middle of the loop, against Faraday's law as the note writes it;
the capacitor, against Infineon's resonance formula; the distance at which the standard's strongest field has fallen to
its weakest (derived from the loop's formula); and the card's answer in the reader's loop, against both circuits solved
as two equations with two unknowns, the regulator's current found by halving (derived).

The task's references were written from memory. Wikipedia's "Radio-frequency identification", "Near-field communication"
and "Load modulation" hold in words; the formulas are the application notes'. AN710's example gives 0.43 ampere-turns as a
rounded figure, so its field is met to a hundredth. Of ISO/IEC 14443-2 itself only what Rohde & Schwarz, Atmel and Infineon
print of it was read.

There is no time loop: the page draws the browser port (``simulate/rfid.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' formulas worked out here, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rfid_card as engine

_AN710 = "Y. Lee, “Antenna Circuit Design for RFID Applications”, Microchip application note AN710 (2003)"
_URL_AN710 = "https://ww1.microchip.com/downloads/en/AppNotes/00710c.pdf"

_LOOP = Source(
    cite=f"{_AN710}, equation 3",
    url=_URL_AN710,
    quote="The magnetic field produced by a circular loop antenna is given by: Bz = µo I N a² / (2 (a² + r²)^(3/2)) = "
    "(µo I N a² / 2) (1/r³) for r² >> a² … I = current, a = radius of loop, r = distance from the center of loop … The "
    "above equation indicates that the magnetic field strength decays with 1/r³.",
)
_EXAMPLE = Source(
    cite=f"{_AN710}, examples 1 and 2",
    url=_URL_AN710,
    quote="Assuming that the reader should provide a read range of 15 inches (38.1 cm) for the tag given in the previous "
    "example, the current and number of turns of a reader antenna coil is calculated from Equation 3: … (NI)rms = "
    "2 (0.0449 × 10⁻⁶) (0.1² + (0.38)²)^(3/2) / ((4π × 10⁻⁷) (0.1²)) = 0.43 (ampere - turns)",
)
_OPTIMUM = Source(
    cite=f"{_AN710}, equation 12",
    url=_URL_AN710,
    quote="The optimum coil diameter is found as: a = √2 r where: a = radius of coil, r = read range. The result "
    "indicates that the optimum loop radius, a, is 1.414 times the demanded read range r.",
)
_INDUCED = Source(
    cite=f"{_AN710}, equations 4 and 8",
    url=_URL_AN710,
    quote="V = – N dΨ/dt where: N = number of turns in the antenna coil, Ψ = magnetic flux through each turn … a "
    "generalized expression for induced voltage Vo in a tuned loop coil is given by: V0 = 2πfNSQBo cos α where: f = "
    "frequency of the arrival signal, N = number of turns of coil in the loop, S = area of the loop in square meters "
    "(m²), Q = quality factor of circuit, Bo = strength of the arrival signal, α = angle of arrival of the signal",
)
_LIMITS = Source(
    cite="Rohde & Schwarz, “Measurements on RFID Components according to 14443”, application note 1MA113, p. 4",
    url="https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/dl_application/application_notes/1ma113/1MA113_3e_meas_on_RFID_components.pdf",
    quote="The PCD generates a magnetic field with a minimum field strength of Hmin 1.5 A/m and a maximum field strength "
    "of Hmax 7.5 A/m.",
)
_RESONANCE = Source(
    cite="Infineon, “Card Coil Design Guide”, application note, revision 4.0 (2026), section 2.2.3",
    url="https://www.infineon.com/assets/row/public/documents/30/42/infineon-sle66rxxx-appnote-ccdg-applicationnotes-en.pdf",
    quote="The entire capacitance together with the inductance of the coil influence the resonance frequency of the card "
    "and its performance: fres = 1 / (2π √(Lcoil × Cres))",
)
_CARD_AT = Source(
    cite="Infineon, “Card Coil Design Guide”, application note, revision 4.0 (2026), section 1.1",
    url="https://www.infineon.com/assets/row/public/documents/30/42/infineon-sle66rxxx-appnote-ccdg-applicationnotes-en.pdf",
    quote="The resonance frequency of a complete card should be in the range of 15 MHz operating at the lower limit of the "
    "field strength.",
)
_ANSWER = Source(
    cite="Atmel, “Understanding the Requirements of ISO/IEC 14443 for Type B Proximity Contactless Identification Cards”, "
    "application note 2056B (2005), p. 7",
    url="https://ww1.microchip.com/downloads/en/devicedoc/doc2056.pdf",
    quote="Switching a resistor into the circuit increases the current through the card antenna. … In both cases, the load "
    "on the reader antenna changes, producing a weak signal to be detected by the PCD demodulator.",
)
_LOOP_H = Source(
    cite="Wikipedia, “Inductance”, §Self-inductance of thin wire shapes, circular loop",
    url="https://en.wikipedia.org/wiki/Inductance",
    quote="L = μ0 r [ln(8r/a) − 2 + ¼Y + O(a²/r²)] … r: loop radius, a: wire radius",
)

#: The numbers written out again by hand, not taken from the engine.
_MU_0 = 4e-7 * math.pi
_OMEGA = 2 * math.pi * 13.56e6
_CARD_M2 = 0.076 * 0.045
#: The distance, in loop radii, at which the field is a fifth of the middle's: (1 + q²)^(3/2) = 5.
_FIFTH = math.sqrt(5 ** (2 / 3) - 1)


#: The example's reader and distance.
_EXAMPLE_LOOP = engine.Setup(distance_cm=38.0, loop_cm=10.0, amp_turns=0.43)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's card 15 cm before its reader, and what the case changes."""
    out: dict[str, float | str] = {
        "distance_cm": 15.0,
        "tilt_deg": 0.0,
        "loop_cm": 5.0,
        "amp_turns": 0.4,
        "circuit": "tuned",
        "tuned_mhz": 15.0,
    }
    out.update(values)
    return out


def _easiest_loop_cm(distance_m: float) -> float:
    """The loop's radius that needs the fewest ampere-turns for a field ``distance_m`` away, by thirds, cm: in the
    logarithm of the radius the engine's need has one lowest point."""
    low, high = math.log(0.01), math.log(1.0)
    for _ in range(200):
        third = (high - low) / 3
        left, right = low + third, high - third
        if engine.amp_turns_for(1.0, math.exp(left), distance_m) < engine.amp_turns_for(
            1.0, math.exp(right), distance_m
        ):
            high = right
        else:
            low = left
    return 100 * math.exp((low + high) / 2)


def _meshes(siemens: float) -> tuple[complex, complex]:
    """The reader's voltage and the chip's (rms) 4 cm from the page's reader, with 0.4 A held in its one turn: the chip's
    ``U`` from ``jωM·I₁ = (R₂ + jωL₂)·i₂ + U``, ``i₂ = (G + jωC)·U``, then ``V₁ = jωL₁·I₁ − jωM·i₂``."""
    mutual = _MU_0 * 4 * _CARD_M2 * 0.05**2 / (2 * (0.05**2 + 0.04**2) ** 1.5)
    loop = _MU_0 * 0.05 * (math.log(8 * 0.05 / 0.0005) - 2)
    # ωC of the capacitor that tunes 3.5 µH to 15 MHz.
    beside = complex(siemens, _OMEGA / ((2 * math.pi * 15e6) ** 2 * 3.5e-6))
    chip = 1j * _OMEGA * mutual * 0.4 / (1 + complex(3.0, _OMEGA * 3.5e-6) * beside)
    return 1j * _OMEGA * loop * 0.4 - 1j * _OMEGA * mutual * beside * chip, chip


def _answer_ppm() -> float:
    """How far the reader's voltage moves, in millionths of ``ωL₁·I₁``: first the regulator's conductance at which the
    chip has 3 V (peak), by halving, then the same with 400 Ω beside it."""
    low, high = 1 / 1000, 1.0
    for _ in range(200):
        middle = (low + high) / 2
        if math.sqrt(2) * abs(_meshes(middle)[1]) > 3.0:
            low = middle
        else:
            high = middle
    loop = _MU_0 * 0.05 * (math.log(8 * 0.05 / 0.0005) - 2)
    return 1e6 * abs(_meshes(low + 1 / 400)[0] - _meshes(low)[0]) / (_OMEGA * loop * 0.4)


CASES: tuple[Case, ...] = (
    Case(
        key="field",
        unit="nT",
        # The example's 0.0449 µT, 38 cm from a loop of 10 cm radius with 0.43 ampere-turns.
        expected=lambda: 44.9,
        measured=lambda: 1e9 * _MU_0 * engine.figures(_EXAMPLE_LOOP).field_a_m,
        # The example rounds 0.4335 to 0.43: 0.8 %.
        tolerance=1e-2,
        sources=(_EXAMPLE, _LOOP),
        setting=_setting(distance_cm=38.0, loop_cm=10.0, amp_turns=0.43),
    ),
    Case(
        key="best_loop",
        unit="cm",
        # √2 · 8 cm = 11.31 cm.
        expected=lambda: math.sqrt(2) * 8,
        measured=lambda: _easiest_loop_cm(0.08),
        # A lowest point is found only to the root of the rounding, some 1e-8.
        tolerance=1e-6,
        sources=(_OPTIMUM,),
        setting=_setting(distance_cm=8.0, loop_cm=11.3),
    ),
    Case(
        key="induced",
        unit="V",
        # √2 · 2π · 13.56 MHz · 4 · 34.2 cm² · μ₀ · 4 A/m = 8.29 V, peak; Q comes with the tuning, below.
        expected=lambda: math.sqrt(2) * _OMEGA * 4 * _CARD_M2 * _MU_0 * 0.4 / (2 * 0.05),
        measured=lambda: engine.figures(engine.Setup(distance_cm=0.0)).induced_v,
        tolerance=1e-9,
        sources=(_INDUCED, _LOOP),
        setting=_setting(distance_cm=0.0),
    ),
    Case(
        key="capacitor",
        unit="pF",
        # 1/((2π · 15 MHz)² · 3.5 µH) = 32.17 pF.
        expected=lambda: 1e12 / ((2 * math.pi * 15e6) ** 2 * 3.5e-6),
        measured=lambda: engine.figures(engine.Setup()).capacitance_pf or math.nan,
        tolerance=1e-9,
        sources=(_RESONANCE, _CARD_AT),
        setting=_setting(),
    ),
    Case(
        key="limits",
        unit="A/m",
        # 0.75 ampere-turns in the page's loop make 7.5 A/m in its middle; 1.387 radii out, 6.94 cm, a fifth is left.
        expected=lambda: 1.5,
        measured=lambda: engine.figures(engine.Setup(distance_cm=5 * _FIFTH, amp_turns=0.75)).field_a_m,
        tolerance=1e-9,
        sources=(_LIMITS, _LOOP),
        derived=True,
        setting=_setting(distance_cm=5 * _FIFTH, amp_turns=0.75),
    ),
    Case(
        key="answer",
        unit="ppm",
        # 1793 millionths, 4 cm off.
        expected=_answer_ppm,
        measured=lambda: 1e6 * engine.figures(engine.Setup(distance_cm=4.0)).answer_share,
        # Two voltages that differ by a five-hundredth are subtracted: some digits go.
        tolerance=1e-9,
        sources=(_ANSWER, _INDUCED, _LOOP, _LOOP_H),
        derived=True,
        setting=_setting(distance_cm=4.0),
    ),
)
