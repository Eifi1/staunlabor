"""Music through the bone: a loudspeaker shakes a steel rod, which is all but
silent in the air; bitten, it fills the head with the music.

The rod's free end moves back and forth along the rod by ``d`` (the
amplitude) at the tone's frequency ``f``; the loudspeaker is taken to hold
that motion whatever presses on the rod. The page compares three ways from the
rod to the inner ear, each as a level above the threshold of hearing (the
sensation level, dB): through the air to an ear ``r`` away, through the teeth
biting the rod, and through the teeth with the ears plugged.

**Through the air** (:func:`pressure_pa`). The rod's end, a disc of radius
``a``, pushes the volume velocity ``U = π·a²·v``; small against the wavelength
(``k·a`` below ½: Wikibooks, "Engineering Acoustics/Bass Reflex Enclosure
Design", "for ka < 1/2, a loudspeaker behaves as a spherical source") it is
a simple source, ``p = ω·ρ₀·U/(4π·r)`` (the same page, after Leach 2001). The
air at 20 °C, 1.2041 kg/m³ and 343.21 m/s, ``z₀ = 413.3`` Pa·s/m (Wikipedia,
"Acoustic impedance", its table of air by temperature). The level
``L_p = 20·log₁₀(p/20 µPa)`` against ISO 389-7:2005's reference threshold
for pure tones heard with both ears in a free field from the front (its
Table 1, read from the standard's free sample). The power the end sends
out, ``W = ρ₀·c·k²·U²/(4π)``, is the small-source limit of Wikibooks'
"Aeroacoustics/Acoustic Sources" ``W = Q²·k²·Z₀/(4π·(1 + k²·a²))``.

**Through the teeth** (:func:`force_n`). Bitten, the rod moves the head with
it, and the head pushes back with ``F = |Z|·v``, ``Z`` the mechanical point
impedance (force over velocity). The skull's is Håkansson, Woelflin,
Tjellström and Hodgetts' (*Medical Devices: Evidence and Research* 13, 2020,
Table 2): the median of 45 patients measured through bone-anchored implants,
3937 N·s/m at 125 Hz falling to 119 at 4 kHz, mass-like below some 150 Hz and
spring-like above. The teeth are taken as the skull itself (assumed: no source
read gives the teeth's impedance in numbers). The force level
``L_F = 20·log₁₀(F/1 µN)`` against ISO 389-3:1994's reference equivalent
threshold force levels for the mastoid (its Table 1, read from the free
sample): Stenfelt and Håkansson (*Scand. Audiol.* 28, 1999) found the force
thresholds at the teeth and the mastoid to conform "fairly well" below 1 kHz.

**Ears plugged** (:func:`occlusion_db`). A plug in the ear canal keeps in the
sound the canal's vibrating walls make, and bone-conducted sound grows louder
at low frequencies (Wikipedia, "Occlusion effect"). Wang, Stenfelt et al.
(*Trends in Hearing* 26, 2022) quote Aazh et al. (2005): an occlusion effect
"that decreased from 27.1 dB at 0.25 kHz to 4.7 dB at 2.0 kHz". The page draws
a straight line through these two in the logarithm of the frequency, on to
naught (at 3.09 kHz) and none above (derived; ISO 389-3 plugs the ear only
above 2000 Hz "due to the occlusion effect").

**Between two media** (:func:`transmission`). Where a plane wave meets a
second medium, ``T = 4·Z₁·Z₂/(Z₁ + Z₂)²`` of its intensity passes (G. D. Moore,
lecture 18, "Reflection and Impedance"): from air into water, 1.48 MPa·s/m
(Physclips, "Acoustic impedance, intensity and power"), 0.112 %; from steel,
7700 kg/m³ at 6000 m/s (Wikipedia, "Speed of sound"), into air, 0.0036 %.

**The exhibit's rod** (:class:`Rod`): 8 mm across, its end moving 100 nm
(assumed), the ear 30 cm off, the tone 500 Hz (assumed). The air brings
−5.0 dB, 9.4 dB below the threshold: not heard. The teeth take 0.165 N,
104.4 dB re 1 µN, 46.4 dB above theirs; plugged, 66.0 dB.

**What it leaves out.** The loudspeaker giving way as the head presses on the
rod (it holds the motion); the rod's own resonances and the sound its sides
and the box send out; the teeth's own give, and the jaw's static bite; the
room's echoes and its noise, which hides a faint sound (a museum is never
quiet); the plug's damping of the air path (plugged, the page shows the bone
alone); the few dB between hearing with one ear and with two; a voice's
own sound by both ways, which is why a recording of it sounds strange
(Wikipedia, "Bone conduction"). The elbow on the rod with a finger in the ear
is not modelled: no source was found for it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The air at 20 °C: its density (kg/m³), its speed of sound (m/s).
AIR_RHO = 1.2041
AIR_C = 343.21
#: The characteristic impedances (Pa·s/m): air at 20 °C, fresh water, steel.
Z_AIR = 413.3
Z_WATER = 1000.0 * 1480.0
Z_STEEL = 7700.0 * 6000.0
#: The references of the levels: 20 µPa for a sound pressure, 1 µN for a force.
P_REF = 20e-6
F_REF = 1e-6

#: The tones in the two ISO tables, Hz; ISO 389-3:1994's reference equivalent
#: threshold force levels for the mastoid (dB re 1 µN) and ISO 389-7:2005's
#: free-field reference thresholds of hearing (dB re 20 µPa) at them.
TONES = (250, 315, 400, 500, 630, 750, 800, 1000, 1250, 1500, 1600, 2000, 2500, 3000, 3150, 4000)
RETFL_DB = (67.0, 64.0, 61.0, 58.0, 52.5, 48.5, 47.0, 42.5, 39.0, 36.5, 35.5, 31.0, 29.5, 30.0, 31.0, 35.5)
AIR_THRESHOLD_DB = (11.4, 8.6, 6.2, 4.4, 3.0, 2.4, 2.2, 2.4, 3.5, 2.4, 1.7, -1.3, -4.2, -5.8, -6.0, -5.4)
#: The skull's mechanical point impedance, the median magnitude (N·s/m).
SKULL_HZ = (125, 250, 500, 750, 1000, 1500, 2000, 3000, 4000)
SKULL_NS_M = (3937.0, 1931.0, 743.0, 456.0, 340.0, 244.0, 206.0, 151.0, 119.0)
#: The occlusion effect's two points (Hz, dB): Aazh et al. via Wang et al.
OCCLUSION_LOW = (250.0, 27.1)
OCCLUSION_HIGH = (2000.0, 4.7)

#: The page's ways from the rod to the inner ear, and its start.
Path = Literal["air", "teeth", "plugged"]
PATHS: tuple[Path, ...] = ("air", "teeth", "plugged")
START_PATH: Path = "air"
#: The bounds: the tones the two tables cover, the end's motion, the rod, the ear.
LOWEST_HZ, HIGHEST_HZ = 250.0, 4000.0
LEAST_NM, MOST_NM = 0.001, 10_000.0
THINNEST_MM, THICKEST_MM = 2.0, 12.0
NEAREST_M, FARTHEST_M = 0.05, 1.0


@dataclass(frozen=True)
class Rod:
    #: f: the tone.
    frequency_hz: float = 500.0
    #: d: how far the rod's end moves either way, nanometres.
    amplitude_nm: float = 100.0
    #: 2a: the rod across.
    diameter_mm: float = 8.0
    #: r: from the rod's end to the ear.
    distance_m: float = 0.3

    def __post_init__(self) -> None:
        if not (math.isfinite(self.frequency_hz) and LOWEST_HZ <= self.frequency_hz <= HIGHEST_HZ):
            raise ValueError(f"the tone is {LOWEST_HZ:g} to {HIGHEST_HZ:g} Hz")
        if not (math.isfinite(self.amplitude_nm) and LEAST_NM <= self.amplitude_nm <= MOST_NM):
            raise ValueError(f"the rod's end moves {LEAST_NM:g} to {MOST_NM:g} nm")
        if not (math.isfinite(self.diameter_mm) and THINNEST_MM <= self.diameter_mm <= THICKEST_MM):
            raise ValueError(f"the rod is {THINNEST_MM:g} to {THICKEST_MM:g} mm across")
        if not (math.isfinite(self.distance_m) and NEAREST_M <= self.distance_m <= FARTHEST_M):
            raise ValueError(f"the ear is {NEAREST_M:g} to {FARTHEST_M:g} m from the rod")


def _tone(frequency_hz: float) -> None:
    if not (math.isfinite(frequency_hz) and LOWEST_HZ <= frequency_hz <= HIGHEST_HZ):
        raise ValueError(f"the tables are read from {LOWEST_HZ:g} to {HIGHEST_HZ:g} Hz")


def _between(xs: tuple[float, ...], ys: tuple[float, ...], f: float, log_y: bool) -> float:
    """``ys`` at ``f``, straight between the neighbouring entries in the
    logarithm of the frequency (and of the value, with ``log_y``)."""
    for k in range(1, len(xs)):
        if f <= xs[k]:
            share = math.log(f / xs[k - 1]) / math.log(xs[k] / xs[k - 1])
            if log_y:
                return math.exp(math.log(ys[k - 1]) + share * math.log(ys[k] / ys[k - 1]))
            return ys[k - 1] + share * (ys[k] - ys[k - 1])
    return ys[-1]


def retfl_db(frequency_hz: float) -> float:
    """ISO 389-3's threshold force level for the mastoid, taken for the teeth."""
    _tone(frequency_hz)
    return _between(TONES, RETFL_DB, frequency_hz, log_y=False)


def air_threshold_db(frequency_hz: float) -> float:
    """ISO 389-7's free-field threshold of hearing, both ears, from the front."""
    _tone(frequency_hz)
    return _between(TONES, AIR_THRESHOLD_DB, frequency_hz, log_y=False)


def skull_ns_m(frequency_hz: float) -> float:
    """``|Z|``: the skull's mechanical point impedance, Håkansson et al.'s median."""
    _tone(frequency_hz)
    return _between(SKULL_HZ, SKULL_NS_M, frequency_hz, log_y=True)


def occlusion_db(frequency_hz: float) -> float:
    """What plugged ears add to bone-conducted sound: Aazh et al.'s two points
    joined straight in the logarithm of the frequency, never below naught."""
    _tone(frequency_hz)
    (f1, low), (f2, high) = OCCLUSION_LOW, OCCLUSION_HIGH
    return max(0.0, low + (high - low) * math.log(frequency_hz / f1) / math.log(f2 / f1))


def transmission(z1: float, z2: float) -> float:
    """``T = 4·Z₁·Z₂/(Z₁ + Z₂)²``: the share of a plane wave's intensity that
    passes from a medium of impedance ``z1`` into one of ``z2``."""
    if not (math.isfinite(z1) and math.isfinite(z2) and z1 > 0 and z2 > 0):
        raise ValueError("an impedance is more than naught")
    return 4 * z1 * z2 / (z1 + z2) ** 2


def velocity_m_s(rod: Rod) -> float:
    """``v = ω·d/√2``: the end's speed, root mean square."""
    return 2 * math.pi * rod.frequency_hz * rod.amplitude_nm * 1e-9 / math.sqrt(2)


def wavenumber_ka(rod: Rod) -> float:
    """``k·a``: the end's radius against the wavelength over 2π."""
    return 2 * math.pi * rod.frequency_hz / AIR_C * rod.diameter_mm / 2000


def volume_velocity_m3_s(rod: Rod) -> float:
    """``U = π·a²·v``: the air the end pushes each second, rms."""
    return math.pi * (rod.diameter_mm / 2000) ** 2 * velocity_m_s(rod)


def pressure_pa(rod: Rod) -> float:
    """``p = ω·ρ₀·U/(4π·r)``: the simple source's sound pressure at the ear, rms."""
    omega = 2 * math.pi * rod.frequency_hz
    return omega * AIR_RHO * volume_velocity_m3_s(rod) / (4 * math.pi * rod.distance_m)


def power_w(rod: Rod) -> float:
    """``W = ρ₀·c·k²·U²/(4π)``: what the end sends into the air."""
    k = 2 * math.pi * rod.frequency_hz / AIR_C
    return AIR_RHO * AIR_C * k * k * volume_velocity_m3_s(rod) ** 2 / (4 * math.pi)


def force_n(rod: Rod) -> float:
    """``F = |Z|·v``: how hard the bitten rod pushes the head, rms."""
    return skull_ns_m(rod.frequency_hz) * velocity_m_s(rod)


@dataclass(frozen=True)
class BoneFigures:
    #: k·a, the end against the wavelength; its speed, rms.
    ka: float
    velocity_m_s: float
    #: Through the air: the pressure at the ear and its level, the threshold, the level above it.
    pressure_pa: float
    spl_db: float
    air_threshold_db: float
    air_db: float
    #: The power the end sends into the air.
    power_w: float
    #: Through the teeth: the skull's impedance, the force and its level, the threshold, above it.
    impedance_ns_m: float
    force_n: float
    force_db: float
    retfl_db: float
    teeth_db: float
    #: Ears plugged: what the occlusion adds, and the level above the threshold.
    occlusion_db: float
    plugged_db: float
    #: The chosen path's level above its threshold, and whether it is heard.
    level_db: float
    heard: bool
    #: How far the end must move to be just heard by each path, nanometres.
    air_nm: float
    teeth_nm: float
    plugged_nm: float
    #: The teeth's lead over the air, dB, and as a ratio of the motions.
    gap_db: float
    ratio: float


def figures(rod: Rod, path: Path) -> BoneFigures:
    """The page's numbers for ``rod`` heard by ``path``."""
    if path not in PATHS:
        raise ValueError(f"a path is one of {', '.join(PATHS)}")
    f = rod.frequency_hz
    p, force = pressure_pa(rod), force_n(rod)
    spl, force_db = 20 * math.log10(p / P_REF), 20 * math.log10(force / F_REF)
    air = spl - air_threshold_db(f)
    teeth = force_db - retfl_db(f)
    plugged = teeth + occlusion_db(f)
    level = {"air": air, "teeth": teeth, "plugged": plugged}[path]
    # Levels grow with the motion's logarithm: 20 dB for each tenfold, so the
    # motion just heard is the present one scaled by the level it is above.
    just = {
        name: rod.amplitude_nm * 10 ** (-db / 20) for name, db in (("air", air), ("teeth", teeth), ("plugged", plugged))
    }
    return BoneFigures(
        ka=wavenumber_ka(rod),
        velocity_m_s=velocity_m_s(rod),
        pressure_pa=p,
        spl_db=spl,
        air_threshold_db=air_threshold_db(f),
        air_db=air,
        power_w=power_w(rod),
        impedance_ns_m=skull_ns_m(f),
        force_n=force,
        force_db=force_db,
        retfl_db=retfl_db(f),
        teeth_db=teeth,
        occlusion_db=occlusion_db(f),
        plugged_db=plugged,
        level_db=level,
        heard=level > 0,
        air_nm=just["air"],
        teeth_nm=just["teeth"],
        plugged_nm=just["plugged"],
        gap_db=teeth - air,
        ratio=just["air"] / just["teeth"],
    )
