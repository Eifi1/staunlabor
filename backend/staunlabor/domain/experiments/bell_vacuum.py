"""The bell under the glass: an electric bell rings under a glass jar, the air
is pumped out, and the bell grows faint though its hammer still strikes.

Robert Boyle hung a watch in his receiver on a pack-thread and heard its
balance "fainter and fainter" as the pump worked, until with their ears "to the
very sides" no one could hear it, while its second hand still moved; letting
the air back in, they heard it at two feet (*New Experiments
Physico-Mechanicall*, experiment XXVII; read in the second edition, 1662).
The same experiment's bell, held by a bent stick pressed against the glass,
hardly changed. Francis Hauksbee (*Phil. Trans.* 24, 1705) heard the
"Diminution of the Sound at every Stop", and with air forced into a brass
vessel heard his bell 30, 60 and 90 yards off at one, two and three
atmospheres.

**Why it grows faint** (:func:`air_db`). Pumping thins the air without
changing its speed of sound: ``ρ = p/(R_s·T)``, ``c = √(γ·R_s·T)`` (Wikipedia,
"Speed of sound": "At a constant temperature, the gas pressure has no effect on
the speed of sound"), so its impedance ``z = ρ·c`` (Wikipedia, "Acoustic
impedance") falls with the pressure. That costs twice, as the UCLA lecture
demonstration's note says ("the impedance match between the air and the bell
and the air and the glass"):

* the bell, its metal moving as the hammer makes it (Boyle's watch "neither
  stood stil, nor remarkably varied"), pushes the air with ``p = z·v`` and
  sends ``P = A·p²/z = A·z·v²`` into it (Wikipedia, "Sound power"): a share
  ``z/z₀`` of what it sends into full air;
* the glass, a thin wall between the thin air inside and the full air outside,
  passes ``τ = 4·z·z₀/((z + z₀)² + (ω·M)²)`` of what meets it, derived from the
  three-media transmission of Tiwari's lecture 35 (NPTEL, eq. 35.6) with the
  wall thin against its wavelength; with ``z = z₀`` it is the lecture's limp
  mass law (eq. 35.9). As ``ω·M`` is some 230 times ``2·z₀``, ``τ`` is ``z``'s
  share of its value in full air.

Together ``(z/z₀)²``: 20 dB less for each tenfold drop in pressure, 10 dB at
each of the two steps. Hauksbee's 30, 60 and 90 yards at one, two and three
atmospheres are that law read the other way: the sound pressure outside as
the air inside, heard as far again for twice the air (``p ∝ 1/r``).

**The air's own loss** (:func:`absorption_np_m`). The classical and rotational
term of ISO 9613-1 (1993), eq. (5): ``α = 1.84·10⁻¹¹·(p_r/p)·√(T/T₀)·f²``
nepers a metre, growing as the air thins; taken over the 10 cm from the bell
to the glass. The standard's vibrational terms are left out: their relaxation
frequencies (eqs. 3, 4) fall with the pressure, so in thinner air they take
less still (at 2 kHz in full air, 0.001 dB over the 10 cm). The standard
vouches for its formula only to 10 Hz/Pa (200 Pa for the bell's 2 kHz);
below that it is the Navier–Stokes absorption continued, which Fischer and
Marques (arXiv:1304.2480) find agrees with Greenspan's measurements while the
rarefaction parameter ``R = p/(μ·ω)`` is large, about 23 % too high for
``1 < R < 10``, and only qualitatively right below.

**Where the air stops carrying sound** (:func:`rarefaction`,
:func:`free_path_m`). ``R = 10`` is the page's line: below it (2.3 Pa for the
bell's 2 kHz) the formulas of a continuous gas no longer hold, and the page
draws the air's part dashed. The molecules' mean free path
``ℓ = (μ/p)·√(π·R_s·T/2)`` (Wikipedia, "Mean free path", after Vincenti and
Kruger) is then a tenth of ``λ/2π``; in full air 65 nm (the article's table:
64 to 68 nm). ``μ = 2.791·10⁻⁷·T^0.7355`` Pa·s (Wikipedia, "Viscosity", §Air).

**The mount** (:func:`mount_share`). What the bell's holder passes to the
jar, the base and the air outside does not care about the air inside. On a
stiff stick, as Boyle's bell, it passes everything: the page takes it to
carry as much as the full air did (assumed from Boyle's "we could not discerne
any considerable change (for some said they observ'd a small one)"), so
pumping costs 3 dB. On a soft pad the bell is a mass on a spring and passes
``α₄ = √((1 + 4D²η²)/((1 − η²)² + 4D²η²))`` of it, ``η = f/f_n`` (German
Wikipedia, "Schwingungsisolierung"), squared for the power: with the pad's
25 Hz and ``D = 0.1`` (assumed; elastomer pads 3 to 40 Hz in English
Wikipedia's "Vibration isolation", isolation mostly below 25 Hz in the German)
a 2 kHz ring passes 0.0025 in amplitude, a floor 52 dB down. The two paths add
as powers (assumed: they reach the ear by different ways).

**How far it is heard** (:func:`heard_m`). Hauksbee's bell before any air was
forced in was "but just audible at 30 yards"; the page's bell is taken to be
as loud, heard 27.4 m off in full air, and the distance falls with the sound
pressure, ``p ∝ 1/r`` (Wikipedia, "Sound pressure", §Inverse-proportional
law).

**The exhibit's jar** (:class:`BellJar`): air at 20 °C, a bell ringing at
2 kHz (assumed), 10 cm from 6 mm of soda-lime glass (2.52 g/cm³, Wikipedia,
"Soda–lime glass"; the jar's size assumed), on the soft pad. Pumped to a
tenth of the air it is 20.0 dB quieter, heard 2.7 m off; below some 250 Pa
the pad carries more than the air, and it stays 52 dB down, heard 6.9 cm off.

**What it leaves out.** The jar's echoes: the sound inside is taken as the
bell's own meeting the glass once, so absorption at the walls, which grows as
the air thins, is left out. The glass as a flat wall met at right angles: its
resonances, a curved jar, the base plate's own share. The bell's tone as one
frequency (its partials, the hammer's rattle). The air's cooling as it is
pumped out. The microphone inside the jar (Han 2003, which shows the loss is
not the glass's alone) was not modelled. Hauksbee's "small shrill Sound" of
the last remains is not explained by this model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Full air in the jar: the standard atmosphere's pressure; the room's 20 °C.
FULL_PA = 101_325.0
AIR_K = 293.15
#: Dry air's specific gas constant, J/(kg·K) (Wikipedia, "Density of air"),
#: and its ratio of heat capacities, two-atom molecules.
GAS_J_KG_K = 287.0500676
GAMMA = 7 / 5
#: The air's viscosity, ``μ = A·T^B`` Pa·s (Wikipedia, "Viscosity", §Air).
VISCOSITY_A = 2.791e-7
VISCOSITY_B = 0.7355
#: ISO 9613-1's classical and rotational absorption, nepers a metre and Hz²
#: at its reference pressure and temperature; and nepers in decibels.
CLASSICAL = 1.84e-11
REFERENCE_K = 293.15
NEPER_DB = 20 / math.log(10)

#: The bell's ring (assumed), its distance from the glass, the glass's
#: thickness and density (soda-lime).
BELL_HZ = 2000.0
GAP_M = 0.10
GLASS_M = 0.006
GLASS_KG_M3 = 2520.0
#: The soft pad: the bell's natural frequency on it and its damping ratio (assumed).
PAD_HZ = 25.0
PAD_DAMPING = 0.1
#: What the stick passes on, as a share of what the full air did (from Boyle's words).
STICK_SHARE = 1.0
#: Hauksbee's 30 yards, where his bell in full air was just heard.
HEARD_FULL_M = 30 * 0.9144
#: The top of Fischer and Marques' transition region: below it, no continuum.
CONTINUUM_R = 10.0
#: The engine's range of pressures, Pa.
LOWEST_PA = 1e-3

Mount = Literal["stick", "foam"]
MOUNTS: tuple[Mount, ...] = ("stick", "foam")


@dataclass(frozen=True)
class BellJar:
    #: p: the air left in the jar.
    pressure_pa: float = FULL_PA
    #: What holds the bell: a stick against the glass, or a soft pad.
    mount: Mount = "foam"

    def __post_init__(self) -> None:
        _pressure(self.pressure_pa)
        if self.mount not in MOUNTS:
            raise ValueError("the bell stands on a stick or on foam")


def _pressure(p: float) -> None:
    if not (math.isfinite(p) and LOWEST_PA <= p <= FULL_PA):
        raise ValueError(f"the jar holds {LOWEST_PA:g} Pa to {FULL_PA:g} Pa of air")


def omega() -> float:
    """``ω = 2π·f``: the bell's ring, rad/s."""
    return 2 * math.pi * BELL_HZ


def viscosity_pa_s() -> float:
    """``μ = 2.791·10⁻⁷·T^0.7355``: the air's viscosity, whatever its pressure."""
    return VISCOSITY_A * AIR_K**VISCOSITY_B


def density_kg_m3(p: float) -> float:
    """``ρ = p/(R_s·T)``: the air left in the jar."""
    _pressure(p)
    return p / (GAS_J_KG_K * AIR_K)


def speed_m_s() -> float:
    """``c = √(γ·R_s·T)``: the speed of sound, the same at every pressure."""
    return math.sqrt(GAMMA * GAS_J_KG_K * AIR_K)


def impedance(p: float) -> float:
    """``z = ρ·c``: the air's characteristic impedance, Pa·s/m."""
    return density_kg_m3(p) * speed_m_s()


def surface_kg_m2() -> float:
    """``M``: the glass's mass a square metre."""
    return GLASS_KG_M3 * GLASS_M


def glass_share(p: float) -> float:
    """``τ = 4·z·z₀/((z + z₀)² + (ω·M)²)``: the share of the sound meeting the
    glass from inside that it passes to the full air outside."""
    z, z0 = impedance(p), impedance(FULL_PA)
    return 4 * z * z0 / ((z + z0) ** 2 + (omega() * surface_kg_m2()) ** 2)


def absorption_np_m(p: float) -> float:
    """``α = 1.84·10⁻¹¹·(p_r/p)·√(T/T₀)·f²``: the air's own loss, nepers a metre."""
    _pressure(p)
    return CLASSICAL * (FULL_PA / p) * math.sqrt(AIR_K / REFERENCE_K) * BELL_HZ**2


def radiated_db(p: float) -> float:
    """``10·lg(z/z₀)``: what the bell sends into the air, against full air."""
    return 10 * math.log10(impedance(p) / impedance(FULL_PA))


def glass_db(p: float) -> float:
    """``10·lg(τ/τ₀)``: what the glass passes on, against full air."""
    return 10 * math.log10(glass_share(p) / glass_share(FULL_PA))


def loss_db(p: float) -> float:
    """``8.686·α·d``: the air's own loss between the bell and the glass, dB."""
    return NEPER_DB * absorption_np_m(p) * GAP_M


def air_db(p: float) -> float:
    """The sound by the air outside the jar, against full air: the bell's
    share, the glass's share and the air's own loss over and above full air's.
    In decibels, as at the lowest pressures the air's loss leaves less than a
    double can hold."""
    return radiated_db(p) + glass_db(p) - (loss_db(p) - loss_db(FULL_PA))


def pad_transmission() -> float:
    """``α₄``: the soft pad's share of the bell's shaking, in amplitude."""
    eta, d = BELL_HZ / PAD_HZ, PAD_DAMPING
    return math.sqrt((1 + 4 * d * d * eta * eta) / ((1 - eta * eta) ** 2 + 4 * d * d * eta * eta))


def mount_share(mount: Mount) -> float:
    """What the mount passes on, as a power and a share of the full air's sound."""
    if mount not in MOUNTS:
        raise ValueError("the bell stands on a stick or on foam")
    return STICK_SHARE if mount == "stick" else pad_transmission() ** 2


def level_db(p: float, mount: Mount) -> float:
    """The sound outside against full air: the air's path and the mount's added
    as powers, ``10·lg((P_air + P_m)/(1 + P_m))``."""
    share = mount_share(mount)
    air = 10 ** (air_db(p) / 10)
    return 10 * math.log10((air + share) / (1 + share))


def mount_db(mount: Mount) -> float:
    """The floor the mount leaves once the air carries nothing: ``10·lg(P_m/(1 + P_m))``."""
    share = mount_share(mount)
    return 10 * math.log10(share / (1 + share))


def heard_m(level: float) -> float:
    """``r = r₀·10^(L/20)``: how far off the bell is heard, Hauksbee's 30 yards in full air."""
    if not math.isfinite(level):
        raise ValueError("a level is a finite number of decibels")
    return HEARD_FULL_M * 10 ** (level / 20)


def rarefaction(p: float) -> float:
    """``R = p/(μ·ω)``: the rarefaction parameter for the bell's ring."""
    _pressure(p)
    return p / (viscosity_pa_s() * omega())


def continuum_pa() -> float:
    """``p = 10·μ·ω``: where ``R`` falls to 10, the page's line for a continuous gas."""
    return CONTINUUM_R * viscosity_pa_s() * omega()


def free_path_m(p: float) -> float:
    """``ℓ = (μ/p)·√(π·R_s·T/2)``: the molecules' mean free path."""
    _pressure(p)
    return viscosity_pa_s() / p * math.sqrt(math.pi * GAS_J_KG_K * AIR_K / 2)


def crossing_pa(mount: Mount) -> float:
    """The pressure below which the mount carries more than the air: where the
    air's path is the mount's share; full air where it does from the start. By
    halving in the pressure's logarithm; at the engine's lowest pressure the
    air's own loss leaves it nothing, so every mount crosses."""
    share = mount_share(mount)
    target = 10 * math.log10(share)
    if air_db(FULL_PA) <= target:
        return FULL_PA
    lo, hi = math.log(LOWEST_PA), math.log(FULL_PA)
    for _ in range(200):
        mid = (lo + hi) / 2
        if air_db(math.exp(mid)) > target:
            hi = mid
        else:
            lo = mid
    return math.exp(hi)


@dataclass(frozen=True)
class VacuumFigures:
    #: p, its share of full air, ρ, c and the bell's wavelength.
    pressure_pa: float
    share: float
    density_kg_m3: float
    speed_m_s: float
    wavelength_m: float
    #: Against full air: the bell's share, the glass's, the air's own loss now,
    #: the air's path in all, the mount's floor and the sound outside, dB.
    radiated_db: float
    glass_db: float
    absorption_db: float
    air_db: float
    mount_db: float
    level_db: float
    #: How far off it is heard; what the glass holds back now, dB.
    heard_m: float
    glass_loss_db: float
    #: ℓ, R and where ``R`` falls to 10: below it the air is no continuum for the ring.
    free_path_m: float
    rarefaction: float
    continuum_pa: float
    #: Where the mount starts to carry more than the air.
    crossing_pa: float


def figures(jar: BellJar) -> VacuumFigures:
    """The page's numbers for the bell in ``jar``."""
    p = jar.pressure_pa
    level = level_db(p, jar.mount)
    return VacuumFigures(
        pressure_pa=p,
        share=p / FULL_PA,
        density_kg_m3=density_kg_m3(p),
        speed_m_s=speed_m_s(),
        wavelength_m=speed_m_s() / BELL_HZ,
        radiated_db=radiated_db(p),
        glass_db=glass_db(p),
        absorption_db=loss_db(p),
        air_db=air_db(p),
        mount_db=mount_db(jar.mount),
        level_db=level,
        heard_m=heard_m(level),
        glass_loss_db=-10 * math.log10(glass_share(p)),
        free_path_m=free_path_m(p),
        rarefaction=rarefaction(p),
        continuum_pa=continuum_pa(),
        crossing_pa=crossing_pa(jar.mount),
    )
