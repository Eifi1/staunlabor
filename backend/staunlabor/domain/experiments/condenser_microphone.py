"""Sound becomes voltage (the page ``microphone``): a stretched skin in front of a charged plate, half an inch across.

The microphone is the model of Brüel & Kjær's *Microphone Handbook*, vol. 1 (BE 1447-12, 2019), § 2.3: a half-inch measuring
microphone of 50 mV/Pa. Its tables 2.2 and 2.3 give the skin's compliance, the shut-up air's, the moving mass and the air's
drag; the text the gap (typically 20 µm), the 200 V, the 1 to 10 GΩ of the resistor. The radius, 4.5 mm, is that of the
half-inch type 4134 in COMSOL's model of it.

**The skin** (:func:`figures`). Sound of pressure ``p`` moves the volume ``C·p`` out of the skin's way, ``C`` the compliances
of skin and shut-up air one behind the other. A round skin of radius ``a`` under the tension ``T`` has ``C_d = π·a⁴/(8·T)``, the
static bulge of a membrane: the reader's tension takes its place, and the table's value is that of 513 N/m. Over the skin's
area this is the mean travel ``x``. With the moving mass ``L`` and the drag ``R_a`` the skin is one body on a spring:
``x(f) = C·p/(π·a²) / (1 − (f/f₀)² + j·f/(Q·f₀))``.

**The voltage.** The charge on the plates stays, so the voltage goes with the distance: ``e = E₀·x/D``, for large travels too. It
stays only as long as the resistor lets it: below ``1/(2π·R·C_m)`` the charge flows and the voltage is lost.

**The hiss.** The drag of the air shakes the skin as a resistor's heat shakes its voltage: ``p_n = √(4·k·T·R_a·Δf)``, here over
20 kHz, unweighted.

Left out: the pull of the charge on the skin, which bends it inwards at rest by a good micrometre and softens it a little; the
plate's being smaller than the skin (it sees the middle, which goes further) and the capacitance beside it, which take turns to
raise and lower the 44 mV/Pa of this model against the maker's 50; that a narrower gap also brakes the air more; the vent; the
amplifier's own noise; the resistor's, which through the capacitance is quieter than the skin's between 20 Hz and 20 kHz at
10 GΩ and louder at 1 GΩ and less; the skin's higher modes; the sound's bending round the housing.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The handbook's tables 2.2 and 2.3: the shut-up air's compliance, m⁵/N, the moving mass, kg/m⁴, the air's drag, N·s/m⁵, and
#: the capacitance at the typical gap, F.
CAVITY_M5_N = 2.83e-12
MASS_KG_M4 = 896.0
DRAG_NS_M5 = 56.2e6
CAPACITANCE_F = 17e-12
TYPICAL_GAP_UM = 20.0
#: The skin's radius, m (the type 4134's).
RADIUS_M = 4.5e-3
#: 0 dB, Pa; Boltzmann's constant, J/K; a room's temperature, K; the hiss's band, Hz.
REFERENCE_PA = 20e-6
BOLTZMANN_J_K = 1.380649e-23
ROOM_K = 293.15
BAND_HZ = 20_000.0
#: One atom's width in nickel, nm: the distance between neighbours in its lattice, 0.35241 nm over √2.
ATOM_NM = 0.35241 / math.sqrt(2)
#: The bounds: the sound's level, dB, and tone, Hz, the skin's tension, N/m, the gap, µm, the voltage, V, the resistor, GΩ.
LEVEL_DB = (0.0, 140.0)
TONE_HZ = (10.0, 100_000.0)
TENSION_N_M = (500.0, 4000.0)
GAP_UM = (15.0, 30.0)
VOLTS = (0.0, 200.0)
RESISTOR_GOHM = (0.001, 10.0)


@dataclass(frozen=True)
class Setup:
    #: The sound: its level, dB, and its tone, Hz.
    level_db: float = 60.0
    tone_hz: float = 1000.0
    #: The microphone: the skin's tension, the gap to the plate, the voltage between them, the resistor it comes through.
    tension_n_m: float = 513.0
    gap_um: float = 20.0
    volts: float = 200.0
    resistor_gohm: float = 10.0

    def __post_init__(self) -> None:
        _within(self.level_db, LEVEL_DB, "the sound has 0 to 140 dB")
        _within(self.tone_hz, TONE_HZ, "the tone lies between 10 and 100000 Hz")
        _within(self.tension_n_m, TENSION_N_M, "the skin is stretched by 500 to 4000 N/m")
        _within(self.gap_um, GAP_UM, "the gap is 15 to 30 µm")
        _within(self.volts, VOLTS, "the voltage is 0 to 200 V")
        _within(self.resistor_gohm, RESISTOR_GOHM, "the resistor has 0.001 to 10 GΩ")


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


@dataclass(frozen=True)
class Figures:
    #: The sound's pressure, root mean square, Pa.
    pressure_pa: float
    #: How far the skin goes from its middle position, on average over its area, at most, nm; the same in atoms' widths.
    travel_nm: float
    atoms: float
    #: The travel over that of a slow push of the same strength, and how far the skin is behind the sound, radians.
    gain: float
    lag_rad: float
    #: The skin's resonance, Hz, and its quality.
    resonance_hz: float
    quality: float
    #: The charge on the plates, nC; below this tone it flows off, Hz; the part of the voltage that is left, and its lead, rad.
    charge_nc: float
    cutoff_hz: float
    kept: float
    lead_rad: float
    #: The output, root mean square, mV; the same at 1 Pa and a slow push with the charge held, mV/Pa.
    output_mv: float
    sensitivity_mv_pa: float
    #: The skin's hiss over 20 kHz, the air's knocking on it alone, dB.
    hiss_db: float


def figures(setup: Setup) -> Figures:
    """What the skin does under the sound, and the voltage that comes of it."""
    skin = math.pi * RADIUS_M**4 / (8 * setup.tension_n_m)
    compliance = skin * CAVITY_M5_N / (skin + CAVITY_M5_N)
    resonance = 1 / (2 * math.pi * math.sqrt(MASS_KG_M4 * compliance))
    quality = math.sqrt(MASS_KG_M4 / compliance) / DRAG_NS_M5
    ratio = setup.tone_hz / resonance
    spring, drag = 1 - ratio**2, ratio / quality
    gain = 1 / math.hypot(spring, drag)
    pressure = REFERENCE_PA * 10 ** (setup.level_db / 20)
    # The mean travel at 1 Pa, m/Pa: the volume moved over the skin's area.
    give = compliance / (math.pi * RADIUS_M**2)
    travel_nm = math.sqrt(2) * pressure * give * gain * 1e9
    capacitance = CAPACITANCE_F * TYPICAL_GAP_UM / setup.gap_um
    cutoff = 1 / (2 * math.pi * setup.resistor_gohm * 1e9 * capacitance)
    kept = 1 / math.hypot(1, cutoff / setup.tone_hz)
    sensitivity = setup.volts * give / (setup.gap_um * 1e-6) * 1e3
    hiss = math.sqrt(4 * BOLTZMANN_J_K * ROOM_K * DRAG_NS_M5 * BAND_HZ)
    return Figures(
        pressure_pa=pressure,
        travel_nm=travel_nm,
        atoms=travel_nm / ATOM_NM,
        gain=gain,
        lag_rad=math.atan2(drag, spring),
        resonance_hz=resonance,
        quality=quality,
        charge_nc=capacitance * setup.volts * 1e9,
        cutoff_hz=cutoff,
        kept=kept,
        lead_rad=math.atan2(cutoff, setup.tone_hz),
        output_mv=pressure * sensitivity * gain * kept,
        sensitivity_mv_pa=sensitivity,
        hiss_db=20 * math.log10(hiss / REFERENCE_PA),
    )
