"""Floating in sound: small beads held in a standing sound wave between two
arrays of ultrasonic loudspeakers, half a wavelength apart, by a sound too high
to hear; how loud it must be for a bead of a given size and stuff, where it
hangs, and when it falls.

Two arrays face each other, one above, one below, and send the same tone of
40 kHz towards each other; the two waves add up to a standing wave, which has
quiet places, the pressure's nodes, half a wavelength apart, and loud places
between them. A small bead is pushed towards the nearest quiet place and sinks
a little below it under its weight; if the sound cannot carry it, it falls.
TinyLev (Marzo, Barnes and Drinkwater, "TinyLev: A multi-emitter single-axis
acoustic levitator", *Rev. Sci. Instrum.* 88, 085105, 2017) is such a
levitator: 36 small transducers a side, 40 kHz, "a wavelength of 8.65 mm at
25 °C which allows the levitation of samples of up to ≈4 mm (half-wavelength)",
and it "can trap objects above 2.2 g/cm3 density".

**The air** (:func:`speed_m_s`, :func:`air_kg_m3`). Dry air as an ideal gas at
101 325 Pa: the speed of sound ``c = √(γ·R·T/M)``, ``γ = 1.4``,
``R = 8.31446261815324`` J/(mol·K), ``M = 0.0289647`` kg/mol (Wikipedia, "Speed
of sound", 343.2 m/s at 20 °C), and its density ``ρ₀ = p·M/(R·T)`` (Wikipedia,
"Density of air"). Their product ``ρ₀·c² = γ·p`` does not depend on the
temperature; the wavelength ``λ = c/f`` does.

**The wave** (:func:`pressure_pa`). A plane standing wave between the arrays,
``p₁ = p₀·cos(k·z)·cos(ω·t)``, ``k = 2π/λ``, its loud place in the middle (two
equal arrays in step); the nodes at ``z = λ/4 + n·λ/2``. ``p₀`` is the
amplitude at the loud places; the page sets it by its level,
``L = 20·log₁₀(p_rms/20 µPa)``, ``p_rms = p₀/√2`` (Wikipedia, "Sound pressure").

**The push** (:func:`potential_j`, :func:`push_n`). Gor'kov's potential for a
sphere much smaller than the wavelength ("Forces acting on a small particle in
an acoustic field within an ideal fluid", *Soviet Physics Doklady* 6, 773,
1962, as Bruus derives it, "Acoustofluidics 7: The acoustic radiation force on
small particles", *Lab Chip* 12, 1014, 2012, eq. 27, and Andrade, Pérez and
Adamowski give it, "Review of Progress in Acoustic Levitation", *Braz. J. Phys.*
48, 190, 2018, eq. 26): ``U = (4π/3)·a³·(f₁·⟨p₁²⟩/(2ρ₀c²) − (3/4)·f₂·ρ₀·⟨v₁²⟩)``,
``f₁ = 1 − κ_p/κ₀``, ``f₂ = 2(ρ̃ − 1)/(2ρ̃ + 1)``, ``ρ̃ = ρ_p/ρ₀``; the force
``F = −dU/dz``. In the standing wave (Bruus, eq. 29–30)
``U = π·a³·p₀²/(ρ₀c²)·(f₁/3·cos²(kz) − f₂/2·sin²(kz))`` and
``F = 4π·Φ·k·a³·E_ac·sin(2kz)``, ``E_ac = p₀²/(4ρ₀c²)``,
``Φ = f₁/3 + f₂/2``: towards the nodes, strongest an eighth of a wavelength
from them. The bead is taken as stiff, ``f₁ = 1``, as Andrade et al. do for
solids in air ("leading to f1 = f2 = 1"); ``f₂`` keeps the air's density, which
for the foam's 21.5 kg/m³ makes the push 5 % weaker.

**The weight** (:func:`weight_n`). The bead's weight less the air it pushes
aside, ``(ρ_p − ρ₀)·V·g``, ``g = 9.80665`` m/s².

**Where it hangs** (:func:`sag_m`). Below a node the push rises as
``sin(2kδ)``; the bead hangs where it is as strong as the weight,
``δ = arcsin(W/F_max)/(2k)``: just under the node when the sound is strong, an
eighth of a wavelength under it when it is just strong enough, and below that
it falls (Andrade et al.'s eq. 40, ``Δz = m·g/K``, is the same for a small
sag). Push and weight both grow as the bead's volume, so the pressure it takes
does not depend on its size (:func:`threshold_pa`,
``p_min = √(4(ρ_p − ρ₀)·g·ρ₀c²/(3Φk))``, Andrade et al.'s eq. 37 for ``Φ = 5/6``).

**Its trembling** (:func:`trap_hz`). Pushed off its place, the bead swings
about it like a mass on a spring of stiffness ``K = 2k·F_max·cos(2kδ)``, at
``Ω = √(K/m)`` (Andrade et al., eq. 39 and 41, at the node).

**The beads** (:func:`beads_m`). One at every node where the whole bead stays
between the arrays, 40 mm apart (assumed), and none if it is larger than half
a wavelength (TinyLev's "up to ≈4 mm (half-wavelength)"): then it does not fit
between two loud places.

**The beads to choose** (:data:`MATERIALS`). Expanded polystyrene at
21.5 kg/m³, the middle of Wikipedia's "normal density range of 11 to 32
kg/m3" ("Polystyrene"); water, sugar and fused silica at TinyLev's 1, 1.5 and
2.2 g/cm³; iridium at 22.56 g/cm³ (Wikipedia, "Iridium").

**What it leaves out.** A real levitator's wave is focused, strongest on its
axis and in the middle, not plane; the push across the axis that holds the
beads in the row. Beads larger than a tenth of the wavelength in radius, where
Gor'kov's sum is only rough (Wikipedia, "Acoustic levitation": "the typical
limit is considered to be one-tenth of the wavelength"). The bead's own give
(``f₁ = 1``); the air's viscosity and its boundary layer round the bead; the
air carried along with a trembling bead and its damping; the steady streaming
a strong wave drives; the wave's own distortion at high levels; the air's
absorption over the few centimetres; the beads' effect on the wave and on one
another.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

#: Dry air as an ideal gas (Wikipedia, "Speed of sound"): the gas constant, J/(mol·K),
#: the air's molar mass, kg/mol, and the ratio of its heat capacities.
GAS_J_MOL_K = 8.31446261815324
MOLAR_KG_MOL = 0.0289647
GAMMA = 1.4
#: The air's pressure, Pa, and 0 °C in kelvin.
AIR_PA = 101_325.0
KELVIN = 273.15
#: Standard gravity, m/s².
G0 = 9.80665
#: The reference sound pressure in air, Pa (20 µPa).
REF_PA = 20e-6

#: The beads, kg/m³: expanded polystyrene (the middle of Wikipedia's 11 to 32),
#: TinyLev's water, sugar and fused silica, and iridium.
MATERIALS: dict[str, float] = {
    "eps": 21.5,
    "water": 1000.0,
    "sugar": 1500.0,
    "silica": 2200.0,
    "iridium": 22_560.0,
}

#: The gap between the two arrays, m (assumed); the wave is plane across it.
GAP_M = 0.04
#: Gor'kov's sum holds for a radius up to a tenth of the wavelength.
GORKOV_SHARE = 0.1

#: The engine's bounds: the tone, Hz; the level, dB; the bead across, m; the air, °C.
LOWEST_HZ = 15_000.0
HIGHEST_HZ = 200_000.0
QUIETEST_DB = 60.0
LOUDEST_DB = 190.0
SMALLEST_M = 1e-4
LARGEST_M = 0.02
COLDEST_C = -40.0
HOTTEST_C = 60.0


@dataclass(frozen=True)
class Levitator:
    #: f: the tone both arrays send.
    frequency_hz: float = 40_000.0
    #: L: the level at the loud places, dB re 20 µPa.
    level_db: float = 150.0
    #: d: the bead across.
    diameter_m: float = 0.001
    #: What the bead is made of, a key of :data:`MATERIALS`.
    material: str = "eps"
    #: The air's temperature.
    temp_c: float = 20.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.frequency_hz) and LOWEST_HZ <= self.frequency_hz <= HIGHEST_HZ):
            raise ValueError("the tone is 15 kHz to 200 kHz")
        if not (math.isfinite(self.level_db) and QUIETEST_DB <= self.level_db <= LOUDEST_DB):
            raise ValueError("the level is 60 dB to 190 dB")
        if not (math.isfinite(self.diameter_m) and SMALLEST_M <= self.diameter_m <= LARGEST_M):
            raise ValueError("a bead is 0.1 mm to 20 mm across")
        if self.material not in MATERIALS:
            raise ValueError("a bead is foam, water, sugar, silica or iridium")
        if not (math.isfinite(self.temp_c) and COLDEST_C <= self.temp_c <= HOTTEST_C):
            raise ValueError("the air is between −40 °C and 60 °C")


def speed_m_s(temp_c: float) -> float:
    """``c = √(γ·R·T/M)``: the speed of sound in dry air at ``temp_c``."""
    if not (math.isfinite(temp_c) and COLDEST_C <= temp_c <= HOTTEST_C):
        raise ValueError("the air is between −40 °C and 60 °C")
    return math.sqrt(GAMMA * GAS_J_MOL_K * (temp_c + KELVIN) / MOLAR_KG_MOL)


def air_kg_m3(temp_c: float) -> float:
    """``ρ₀ = p·M/(R·T)``: the density of dry air at ``temp_c``."""
    if not (math.isfinite(temp_c) and COLDEST_C <= temp_c <= HOTTEST_C):
        raise ValueError("the air is between −40 °C and 60 °C")
    return AIR_PA * MOLAR_KG_MOL / (GAS_J_MOL_K * (temp_c + KELVIN))


def wavelength_m(lev: Levitator) -> float:
    """``λ = c/f``."""
    return speed_m_s(lev.temp_c) / lev.frequency_hz


def wavenumber(lev: Levitator) -> float:
    """``k = 2π/λ``, 1/m."""
    return 2 * math.pi / wavelength_m(lev)


def amplitude_pa(level_db: float) -> float:
    """``p₀ = √2·20 µPa·10^(L/20)``: the amplitude at the loud places for the level ``L``."""
    if not math.isfinite(level_db):
        raise ValueError("a level is a finite number")
    return math.sqrt(2) * REF_PA * 10 ** (level_db / 20)


def level_db(amplitude: float) -> float:
    """``L = 20·log₁₀(p₀/(√2·20 µPa))``: the level of the amplitude ``p₀``."""
    if not (math.isfinite(amplitude) and amplitude > 0):
        raise ValueError("an amplitude is more than naught")
    return 20 * math.log10(amplitude / (math.sqrt(2) * REF_PA))


def dipole(lev: Levitator) -> float:
    """``f₂ = 2(ρ̃ − 1)/(2ρ̃ + 1)``, ``ρ̃ = ρ_p/ρ₀``: how much the bead's density counts."""
    ratio = MATERIALS[lev.material] / air_kg_m3(lev.temp_c)
    return 2 * (ratio - 1) / (2 * ratio + 1)


def contrast(lev: Levitator) -> float:
    """``Φ = f₁/3 + f₂/2``, the bead stiff (``f₁ = 1``)."""
    return 1 / 3 + dipole(lev) / 2


def volume_m3(lev: Levitator) -> float:
    """``V = π·d³/6``."""
    return math.pi * lev.diameter_m**3 / 6


def weight_n(lev: Levitator) -> float:
    """``W = (ρ_p − ρ₀)·V·g``: the bead's weight less the air it pushes aside."""
    return (MATERIALS[lev.material] - air_kg_m3(lev.temp_c)) * volume_m3(lev) * G0


def most_push_n(lev: Levitator) -> float:
    """``F_max = 4π·Φ·k·a³·E_ac``, ``E_ac = p₀²/(4ρ₀c²)``: the sound's strongest
    push, an eighth of a wavelength from a node."""
    stiff = air_kg_m3(lev.temp_c) * speed_m_s(lev.temp_c) ** 2
    energy = amplitude_pa(lev.level_db) ** 2 / (4 * stiff)
    return 4 * math.pi * contrast(lev) * wavenumber(lev) * (lev.diameter_m / 2) ** 3 * energy


def pressure_pa(lev: Levitator, z_m: float) -> float:
    """``p₀·cos(k·z)``: the wave's amplitude ``z_m`` above the middle (negative where
    the air presses while the middle draws)."""
    if not math.isfinite(z_m):
        raise ValueError("a height is a finite number")
    return amplitude_pa(lev.level_db) * math.cos(wavenumber(lev) * z_m)


def push_n(lev: Levitator, z_m: float) -> float:
    """``F = F_max·sin(2kz)``: the sound's push on the bead ``z_m`` above the
    middle, upwards where positive."""
    if not math.isfinite(z_m):
        raise ValueError("a height is a finite number")
    return most_push_n(lev) * math.sin(2 * wavenumber(lev) * z_m)


def potential_j(lev: Levitator, z_m: float) -> float:
    """``U + W·z``: Gor'kov's potential, ``π·a³·p₀²/(ρ₀c²)·(f₁/3·cos²(kz) −
    f₂/2·sin²(kz))``, and the weight's, ``z_m`` above the middle."""
    if not math.isfinite(z_m):
        raise ValueError("a height is a finite number")
    stiff = air_kg_m3(lev.temp_c) * speed_m_s(lev.temp_c) ** 2
    kz = wavenumber(lev) * z_m
    scale = math.pi * (lev.diameter_m / 2) ** 3 * amplitude_pa(lev.level_db) ** 2 / stiff
    sound = scale * (math.cos(kz) ** 2 / 3 - dipole(lev) / 2 * math.sin(kz) ** 2)
    return sound + weight_n(lev) * z_m


def fits(lev: Levitator) -> bool:
    """Whether the bead is at most half a wavelength across, so fits between two loud places."""
    return lev.diameter_m <= wavelength_m(lev) / 2


def floats(lev: Levitator) -> bool:
    """Whether the bead fits and the sound can carry it (an equal push holds)."""
    return fits(lev) and weight_n(lev) <= most_push_n(lev)


def sag_m(lev: Levitator) -> float | None:
    """``δ = arcsin(W/F_max)/(2k)``: how far under its node the bead hangs; None
    where it falls."""
    if not floats(lev):
        return None
    return math.asin(weight_n(lev) / most_push_n(lev)) / (2 * wavenumber(lev))


def trap_hz(lev: Levitator) -> float | None:
    """``Ω/2π``, ``Ω = √(K/m)``, ``K = 2k·F_max·cos(2kδ)``: how fast the bead
    trembles about its place; None where it falls."""
    sag = sag_m(lev)
    if sag is None:
        return None
    k = wavenumber(lev)
    spring = 2 * k * most_push_n(lev) * math.cos(2 * k * sag)
    mass = MATERIALS[lev.material] * volume_m3(lev)
    return math.sqrt(spring / mass) / (2 * math.pi)


def threshold_pa(lev: Levitator) -> float:
    """``p_min = √(4(ρ_p − ρ₀)·g·ρ₀c²/(3Φk))``: the least amplitude that carries
    the bead, whatever its size."""
    stiff = air_kg_m3(lev.temp_c) * speed_m_s(lev.temp_c) ** 2
    heavier = MATERIALS[lev.material] - air_kg_m3(lev.temp_c)
    return math.sqrt(4 * heavier * G0 * stiff / (3 * contrast(lev) * wavenumber(lev)))


def nodes_m(lev: Levitator) -> list[float]:
    """The nodes between the arrays, ``λ/4 + n·λ/2`` from the middle, from the bottom up."""
    half = wavelength_m(lev) / 2
    most = math.floor(GAP_M / 2 / half - 0.5)
    return [(n + 0.5) * half for n in range(-most - 1, most + 1)]


def beads_m(lev: Levitator) -> list[float]:
    """Where the beads hang, from the bottom up: under every node where the whole
    bead stays between the arrays; none where they fall."""
    sag = sag_m(lev)
    if sag is None:
        return []
    radius = lev.diameter_m / 2
    return [z - sag for z in nodes_m(lev) if abs(z - sag) + radius <= GAP_M / 2]


@dataclass(frozen=True)
class AcousticFigures:
    #: The air: c, ρ₀; the wave: λ, the beads' spacing λ/2, p₀.
    speed_m_s: float
    air_kg_m3: float
    wavelength_m: float
    spacing_m: float
    amplitude_pa: float
    #: The bead: its mass, its weight less the air's, f₂ and Φ.
    mass_kg: float
    weight_n: float
    dipole: float
    contrast: float
    #: The sound's strongest push and how many times the weight that is.
    most_push_n: float
    carry: float
    #: Whether it fits between two loud places and whether it floats.
    fits: bool
    floats: bool
    #: How far under its node it hangs and how fast it trembles; None where it falls.
    sag_m: float | None
    trap_hz: float | None
    #: The least amplitude and level that carry it.
    threshold_pa: float
    threshold_db: float
    #: The bead's radius over the wavelength; whether Gor'kov's sum holds (a tenth at most).
    size_share: float
    gorkov: bool
    #: The beads' heights from the middle, from the bottom up.
    beads_m: list[float] = field(default_factory=list)


def figures(lev: Levitator) -> AcousticFigures:
    """The page's numbers for ``lev``."""
    lam = wavelength_m(lev)
    weight, push, low = weight_n(lev), most_push_n(lev), threshold_pa(lev)
    share = lev.diameter_m / 2 / lam
    return AcousticFigures(
        speed_m_s=speed_m_s(lev.temp_c),
        air_kg_m3=air_kg_m3(lev.temp_c),
        wavelength_m=lam,
        spacing_m=lam / 2,
        amplitude_pa=amplitude_pa(lev.level_db),
        mass_kg=MATERIALS[lev.material] * volume_m3(lev),
        weight_n=weight,
        dipole=dipole(lev),
        contrast=contrast(lev),
        most_push_n=push,
        carry=push / weight,
        fits=fits(lev),
        floats=floats(lev),
        sag_m=sag_m(lev),
        trap_hz=trap_hz(lev),
        threshold_pa=low,
        threshold_db=level_db(low),
        size_share=share,
        gorkov=share <= GORKOV_SHARE,
        beads_m=beads_m(lev),
    )
