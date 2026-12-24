"""Music through the bone, checked: the motion of the rod's end just heard
through the air at 1 kHz, against the simple source's sound pressure and
ISO 389-7's threshold; the motion just heard through the teeth at 1 kHz,
against ISO 389-3's threshold force and Håkansson et al.'s skull impedance;
what plugged ears add at 500 Hz, against the two points Wang, Stenfelt et al.
quote from Aazh et al. (derived: a straight line between them); the power the
page's rod sends into the air, against a monopole of its own radius; and the
share of a plane wave passing from air into water and from steel into air,
against Moore's transmission and the impedances of Physclips and Wikipedia.

The task's references were written from memory. Stenfelt and Goode's review
(2005) was read as its abstract only; the thresholds of ISO 389-3 and
ISO 389-7 from the standards' free samples (the 1994 edition of ISO 389-3,
replaced in 2016, whose sample was the one found); the teeth's force
threshold from Stenfelt and Håkansson's abstract (1999). Wikipedia's "Middle
ear" gives ``2·Z₁/(Z₁ + Z₂) = 0.05 %`` for air into water, a pressure ratio
read as an energy one, and is not used.

There is no time loop: the page draws the browser port (``simulate/bone.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures` and :func:`transmission`, the numbers the page shows.
The expected values are the sources' formulas worked by hand, never the
engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bone_conduction as engine

_ISO7_URL = "https://cdn.standards.iteh.ai/samples/38976/a4433cb387fd4dcfa10bedde21963364/ISO-389-7-2005.pdf"
_ISO3_URL = "https://cdn.standards.iteh.ai/samples/22495/05180920af114591b1efc97835cedb67/ISO-389-3-1994.pdf"
_MOORE_URL = "https://theorie.ikp.physik.tu-darmstadt.de/qcd/moore/ph224/notes/lecture18.pdf"

_SOURCE = Source(
    cite="Wikibooks, “Engineering Acoustics/Bass Reflex Enclosure Design”, §Development of Low-Frequency "
    "Pressure Response (after W. M. Leach, Introduction to Electroacoustics, 2001)",
    url="https://en.wikibooks.org/wiki/Engineering_Acoustics/Bass_Reflex_Enclosure_Design",
    quote="It can be shown [2] that for ka < 1/2, a loudspeaker behaves as a spherical source. Here, a represents "
    "the radius of the loudspeaker. … Within this limit, the loudspeaker emits a volume velocity U0, as determined "
    "in the previous section. For a simple spherical source with volume velocity U0, the far-field pressure is given "
    "by [1]: p(r) ≃ jωρ0U0 e^(−jkr)/(4πr)",
)
_AIR = Source(
    cite="Wikipedia, “Acoustic impedance”, §Effect of temperature, table “Effect of temperature on properties of air”",
    url="https://en.wikipedia.org/wiki/Acoustic_impedance",
    quote="Celsius temperature θ [°C] | Speed of sound c [m/s] | Density of air ρ [kg/m3] | Characteristic specific "
    "acoustic impedance z0 [Pa⋅s/m] … 20 | 343.21 | 1.2041 | 413.3",
)
_ISO7 = Source(
    cite="ISO 389-7:2005, Acoustics — Reference zero for the calibration of audiometric equipment — Part 7, "
    "Introduction and Table 1 (the standard's free sample at iTeh Standards)",
    url=_ISO7_URL,
    quote="a) pure tones heard under conditions of binaural listening in free progressive plane waves with the "
    "subject directly facing the source of sound (frontal incidence) … Table 1 — Reference thresholds of hearing "
    "for the listening conditions specified in Clause 1 … free-field listening (frontal incidence) Tf (ref. 20 µPa) "
    "… 1 000 2,4",
)
_ISO3 = Source(
    cite="ISO 389-3:1994, Acoustics — Reference zero for the calibration of audiometric equipment — Part 3, "
    "clause 4 and Table 1 (the standard's free sample at iTeh Standards)",
    url=_ISO3_URL,
    quote="Reference equivalent threshold force levels for location of the vibrator on the mastoid bone are given in "
    "table 1. … Table 1 — Reference equivalent threshold force levels (RETFLs) for location of the vibrator on the "
    "mastoid bone … Frequency Hz … RETFL (reference: 1 µN) dB … 1 000 42,5",
)
_SKULL = Source(
    cite="B. Håkansson, F. Woelflin, A. Tjellström, W. Hodgetts, “The Mechanical Impedance of the Human Skull via "
    "Direct Bone Conduction Implants”, Medical Devices: Evidence and Research 13, 293 (2020), Introduction and "
    "Table 2",
    url="https://doi.org/10.2147/MDER.S260732",
    quote="The mechanical point impedance Z is a structure’s resistance to vibrations at a certain point of interest "
    "and is defined by the complex quotient of magnitude and phase between applied force in Newtons and the "
    "resulting velocity in meters per second … Table 2 Magnitude Values of the Mechanical Impedance of the Skull Z "
    "in Ns/m … 1k … Median (N=45) … 340",
)
_TEETH = Source(
    cite="S. Stenfelt, B. Håkansson, “Sensitivity to bone-conducted sound: excitation of the mastoid vs the teeth”, "
    "Scandinavian Audiology 28, 190 (1999), abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/10489868/",
    quote="The sensitivity to bone-conducted sound, for both voltage and force thresholds, conformed fairly well at "
    "the three positions for frequencies below 1 kHz; however, above 1 kHz, bone-conducted sound applied at the "
    "titanium implant becomes more sensitive than at the two other positions investigated.",
)
_AAZH = Source(
    cite="J. Wang, S. Stenfelt, S. Wu, Z. Yan, J. Sang, C. Zheng, X. Li, “The Effect of Stimulation Position and Ear "
    "Canal Occlusion on Perception of Bone Conducted Sound”, Trends in Hearing 26 (2022), Discussion",
    url="https://doi.org/10.1177/23312165221130185",
    quote="Aazh et al. (2005) occluded the ear canal with an impedance audiometer probe and reported an occlusion "
    "effect that decreased from 27.1 dB at 0.25 kHz to 4.7 dB at 2.0 kHz.",
)
_PLUG = Source(
    cite="ISO 389-3:1994, 5.1 (the standard's free sample at iTeh Standards)",
    url=_ISO3_URL,
    quote="If this condition is not met directly at all frequencies, the unwanted sound radiation is excluded by "
    "inserting an earplug into the external canal of the ear under test at the frequencies which are affected. Due "
    "to the occlusion effect, use of the earplug is confined to frequencies above 2 000 Hz.",
)
_OCCLUSION = Source(
    cite="Wikipedia, “Occlusion effect”",
    url="https://en.wikipedia.org/wiki/Occlusion_effect",
    quote="At low frequencies, the outer ear pathway is negligible when the ear canal is open but dominates when the "
    "ear canal is occluded.",
)
_MONOPOLE = Source(
    cite="Wikibooks, “Aeroacoustics/Acoustic Sources”, §Monopole",
    url="https://en.wikibooks.org/wiki/Aeroacoustics/Acoustic_Sources",
    quote="For a single frequency finite monopole, the sound power can be expressed in a simple way "
    "W = Q²k²Z0/(4π(1 + k²a²)) = 4πa²ua²Z0(k²a²/(1 + k²a²)) = A ua² R",
)
_MOORE = Source(
    cite="G. D. Moore, lecture 18, “Reflection and Impedance” (course notes, Physics of Music)",
    url=_MOORE_URL,
    quote="Now rewrite that for an incident (incoming) sound wave going from a medium of impedance Z1 to a medium of "
    "impedance Z2. There is a transmitted wave (the one which makes it into the new medium) and a reflected wave, of "
    "intensities, Itransmitted/Iincident = 4Z1Z2/(Z1+Z2)² … This means, using the formulas above, that when sound "
    "reflects off water, only 4/3500 of the intensity makes it through. That is a reduction of almost 30 dB in the "
    "intensity of the sound.",
)
_WATER = Source(
    cite="J. Wolfe, Physclips, “Acoustic impedance, intensity and power”, §Values for air and water",
    url="https://www.animations.physics.unsw.edu.au/jw/sound-impedance-intensity.htm",
    quote="For (fresh) water, the density is 1000 kg.m−3 and v is 1480 m.s−1, so the specific acoustic impedance for "
    "water is 1.48 MPa.s.m−1. For human soft tissues, the values are comparable with that of water.",
)
_STEEL = Source(
    cite="Wikipedia, “Speed of sound”, §Speed of sound in solids",
    url="https://en.wikipedia.org/wiki/Speed_of_sound",
    quote="For example, for a typical steel alloy, K = 170 GPa, G = 80 GPa and p = 7700 kg/m3, yielding a "
    "compressional speed csolid,p of 6,000 m/s.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_RHO = 1.2041
_C = 343.21
_Z_AIR = 413.3
_Z_WATER = 1000 * 1480
_Z_STEEL = 7700 * 6000
#: The page's rod: 8 mm across, its end moving 100 nm, the ear 30 cm off, at 500 Hz.
_RADIUS_M = 0.004
_DISTANCE_M = 0.3
_START_NM = 100.0


def _just_heard_in_air_nm(frequency: float, threshold_db: float) -> float:
    """The end's motion (nm, either way) whose simple source is at
    ``threshold_db`` re 20 µPa at 30 cm: ``U = 4π·r·p/(ω·ρ₀)``, ``v = U/(π·a²)``,
    the motion ``√2·v/ω``."""
    omega = 2 * math.pi * frequency
    p = 20e-6 * 10 ** (threshold_db / 20)
    u = 4 * math.pi * _DISTANCE_M * p / (omega * _RHO)
    v = u / (math.pi * _RADIUS_M**2)
    return math.sqrt(2) * v / omega * 1e9


def _just_heard_by_teeth_nm(frequency: float, retfl_db: float, impedance: float) -> float:
    """The end's motion (nm, either way) whose force on a head of ``impedance``
    is at ``retfl_db`` re 1 µN: ``v = F/|Z|``, the motion ``√2·v/ω``."""
    omega = 2 * math.pi * frequency
    force = 1e-6 * 10 ** (retfl_db / 20)
    return math.sqrt(2) * force / impedance / omega * 1e9


def _monopole_w() -> float:
    """The page's rod at 500 Hz as a monopole of its own radius: ``Q = π·a²·v``,
    ``W = Q²·k²·Z₀/(4π·(1 + k²·a²))``."""
    omega = 2 * math.pi * 500
    v = omega * _START_NM * 1e-9 / math.sqrt(2)
    q = math.pi * _RADIUS_M**2 * v
    k = omega / _C
    return q * q * k * k * _Z_AIR / (4 * math.pi * (1 + (k * _RADIUS_M) ** 2))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's rod, heard through the air,
    and what the case changes."""
    out: dict[str, float | str] = {
        "frequency_hz": 500.0,
        "amplitude_nm": _START_NM,
        "diameter_mm": 8.0,
        "distance_m": _DISTANCE_M,
        "path": "air",
    }
    out.update(values)
    return out


_AIR_1K_NM = _just_heard_in_air_nm(1000, 2.4)
_TEETH_1K_NM = _just_heard_by_teeth_nm(1000, 42.5, 340.0)

CASES: tuple[Case, ...] = (
    Case(
        key="air_heard",
        unit="nm",
        # 2.4 dB re 20 µPa is 26.4 µPa; at 30 cm that takes U = 1.31·10⁻⁸ m³/s, 0.261 mm/s
        # on the 8 mm end: 58.8 nm either way.
        expected=lambda: _AIR_1K_NM,
        measured=lambda: engine.figures(engine.Rod(frequency_hz=1000.0), "air").air_nm,
        # The same chain of formulas by another hand.
        tolerance=1e-9,
        sources=(_SOURCE, _AIR, _ISO7),
        setting=_setting(frequency_hz=1000.0, amplitude_nm=_AIR_1K_NM),
    ),
    Case(
        key="teeth_heard",
        unit="nm",
        # 42.5 dB re 1 µN is 133 µN; against 340 N·s/m that is 0.392 µm/s: 0.0883 nm either way.
        expected=lambda: _TEETH_1K_NM,
        measured=lambda: engine.figures(engine.Rod(frequency_hz=1000.0), "teeth").teeth_nm,
        # A table's entry is read at the entry itself: rounding only.
        tolerance=1e-9,
        sources=(_ISO3, _SKULL, _TEETH),
        setting=_setting(frequency_hz=1000.0, amplitude_nm=_TEETH_1K_NM, path="teeth"),
    ),
    Case(
        key="occlusion",
        unit="dB",
        # 27.1 dB at 250 Hz, 4.7 dB at 2 kHz, three octaves apart: 22.4/3 = 7.47 dB less each
        # octave, so 19.63 dB at 500 Hz.
        expected=lambda: 27.1 + (4.7 - 27.1) * math.log2(500 / 250) / math.log2(2000 / 250),
        measured=lambda: engine.figures(engine.Rod(), "plugged").occlusion_db,
        tolerance=1e-12,
        sources=(_AAZH, _PLUG, _OCCLUSION),
        derived=True,
        setting=_setting(path="plugged"),
    ),
    Case(
        key="power",
        unit="W",
        # The page's rod at 500 Hz: Q = 1.12·10⁻⁸ m³/s, k·a = 0.0366, W = 3.43·10⁻¹³ W.
        expected=_monopole_w,
        measured=lambda: engine.figures(engine.Rod(), "air").power_w,
        # The engine takes the small source's limit, 1 + k²·a² = 1.0013 left out, and
        # ρ₀·c = 413.26 for the table's 413.3: 0.12 % in all.
        tolerance=0.005,
        sources=(_MONOPOLE, _SOURCE, _AIR),
        setting=_setting(),
    ),
    Case(
        key="air_water",
        unit="",
        # 4 · 413.3 · 1.48·10⁶ / (1.48·10⁶ + 413.3)² = 0.001116: 0.112 %, 29.5 dB less.
        expected=lambda: 4 * _Z_AIR * _Z_WATER / (_Z_AIR + _Z_WATER) ** 2,
        measured=lambda: engine.transmission(engine.Z_AIR, engine.Z_WATER),
        tolerance=1e-12,
        sources=(_MOORE, _WATER, _AIR),
        setting=_setting(),
    ),
    Case(
        key="steel_air",
        unit="",
        # 4 · 46.2·10⁶ · 413.3 / (46.2·10⁶ + 413.3)² = 3.58·10⁻⁵: 0.0036 %, 44.5 dB less.
        expected=lambda: 4 * _Z_STEEL * _Z_AIR / (_Z_STEEL + _Z_AIR) ** 2,
        measured=lambda: engine.transmission(engine.Z_STEEL, engine.Z_AIR),
        tolerance=1e-12,
        sources=(_MOORE, _STEEL, _AIR),
        setting=_setting(),
    ),
)
