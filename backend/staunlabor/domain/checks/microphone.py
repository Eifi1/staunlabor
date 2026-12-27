"""Sound becomes voltage, checked: the resonance, the quality and the output of the half-inch microphone whose model Brüel &
Kjær's *Microphone Handbook* prints (the page's formulas against the maker's own 10 kHz, 1 and 50 mV/Pa); the rule that the
voltage follows the skin's travel; the travel itself at the level of a conversation, and the microphone's own hiss, both worked
by hand from the handbook's tables and formulas (derived).

The 44 mV/Pa of the page's model lie 11 % under the maker's 50: the case says so, and its tolerance is that wide.

There is no time loop: the page draws the browser port (``simulate/microphone.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' numbers and rules worked by hand, never the engine's.
"""

from __future__ import annotations

import math
from dataclasses import replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import condenser_microphone as engine

_URL = "https://www.bksv.com/media/doc/be1447.pdf"
_CITE = "Brüel & Kjær, “Microphone Handbook, Vol. 1: Theory”, BE 1447-12 (2019)"

_TABLE = Source(
    cite=f"{_CITE}, table 2.2",
    url=_URL,
    quote="Values of the microphone model elements which are shown in Fig.2.13. The model corresponds to a microphone (50 mV/Pa) "
    "having a critically damped diaphragm with resonance at 10 kHz",
)
_SIMPLE = Source(
    cite=f"{_CITE}, table 2.3",
    url=_URL,
    quote="Cds Diaphragm System Compliance 2.83 × 10–13 m5/N; Lds Diaphragm System Mass 896 kg/m4; Rds Diaphragm System "
    "Resistance 56.2 × 106 Ns/m5",
)
_DAMPED = Source(
    cite=f"{_CITE}, § 2.3.10",
    url=_URL,
    quote="The example shown corresponds to a microphone with a diaphragm system resonance of 10 kHz which is critically damped "
    "(Quality factor, Q = 1) like the diaphragm of a pressure (pressure-field) microphone.",
)
_LINEAR = Source(
    cite=f"{_CITE}, § 2.3.3",
    url=_URL,
    quote="Note that the output voltage of the system is proportional to the displacement of the moveable plate. This is also "
    "the case for large displacements.",
)
_GAP = Source(
    cite=f"{_CITE}, § 2.3",
    url=_URL,
    quote="As the distance across the gap is 20 µm and the voltage is typically 200 V",
)
_RADIUS = Source(
    cite="COMSOL, “The Brüel & Kjær 4134 Condenser Microphone”, model documentation 6.0, p. 4",
    url="https://doc.comsol.com/6.0/doc/com.comsol.help.models.aco.bk_4134_microphone/models.aco.bk_4134_microphone.pdf",
    quote="The radius of the membrane Rmic is 4.5 mm",
)
_NOISE = Source(
    cite=f"{_CITE}, § 2.4.3",
    url=_URL,
    quote="Acoustic resistances, which produce noise like electrical resistances, make the sources of the microphone while the "
    "reactive circuit elements do not produce any noise. … The noise pressure produced by an acoustic resistance is defined by "
    "the formula below. pn = √(4 ⋅ k ⋅ T ⋅ Ra ⋅ ∆f)",
)

_PAGE = engine.Setup()
#: A tone slow enough for the skin to follow and quick enough for the charge to stay.
_SLOW = replace(_PAGE, tone_hz=100.0)
_LOUD = replace(_SLOW, level_db=140.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "level_db": setup.level_db,
        "tone_hz": setup.tone_hz,
        "tension_n_m": setup.tension_n_m,
        "gap_um": setup.gap_um,
        "volts": setup.volts,
        "resistor_gohm": setup.resistor_gohm,
    }


def _volts_per_travel() -> float:
    shown = engine.figures(_LOUD)
    return math.sqrt(2) * shown.output_mv / shown.travel_nm


CASES: tuple[Case, ...] = (
    Case(
        key="resonance",
        unit="Hz",
        # "resonance at 10 kHz"
        expected=lambda: 10_000.0,
        measured=lambda: engine.figures(_PAGE).resonance_hz,
        tolerance=0.001,
        sources=(_TABLE, _SIMPLE),
        setting=_setting(replace(_PAGE, tone_hz=10_000.0)),
    ),
    Case(
        key="quality",
        unit="",
        # The handbook calls the page's microphone critically damped, a quality of one.
        expected=lambda: 1.0,
        measured=lambda: engine.figures(_PAGE).quality,
        tolerance=0.005,
        sources=(_DAMPED, _SIMPLE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="sensitivity",
        unit="mV/Pa",
        # The maker's round figure for this type.
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_PAGE).sensitivity_mv_pa,
        # The model takes the mean travel of the whole skin and no capacitance beside the plate's: 44.4.
        tolerance=0.12,
        sources=(_TABLE, _GAP, _RADIUS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="gap",
        unit="mV/nm",
        # 200 V over 20 µm: 10 V for each µm, 10 mV for each nm.
        expected=lambda: 10.0,
        measured=_volts_per_travel,
        # The resistor lets 0.004 % of the voltage go at 100 Hz.
        tolerance=1e-4,
        sources=(_LINEAR, _GAP),
        setting=_setting(_LOUD),
    ),
    Case(
        key="travel",
        unit="nm",
        # √2 · 0.02 Pa · 2.83e-13 m⁵/N / (π · (4.5 mm)²) = 0.1258 nm.
        expected=lambda: math.sqrt(2) * 0.02 * 2.83e-13 / (math.pi * 4.5e-3**2) * 1e9,
        measured=lambda: engine.figures(_SLOW).travel_nm,
        # The table rounds the compliance to three figures: 2.83 for 0.314 and 2.83 one behind the other, 2.826.
        tolerance=0.002,
        sources=(_SIMPLE, _RADIUS),
        derived=True,
        setting=_setting(_SLOW),
    ),
    Case(
        key="hiss",
        unit="dB",
        # 4 · 1.380649e-23 · 293.15 · 56.2e6 · 20 000 = 1.82e-8 Pa²; over (20 µPa)²: 16.6 dB.
        expected=lambda: 10 * math.log10(4 * 1.380649e-23 * 293.15 * 56.2e6 * 20_000 / 20e-6**2),
        measured=lambda: engine.figures(_PAGE).hiss_db,
        tolerance=1e-6,
        sources=(_NOISE, _SIMPLE),
        derived=True,
        setting=_setting(replace(_PAGE, level_db=17.0)),
    ),
)
