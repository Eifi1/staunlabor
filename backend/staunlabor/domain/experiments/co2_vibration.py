"""The gas that swallows heat (the page ``carbondioxide``): why a carbon dioxide molecule takes up the Earth's heat rays and
nitrogen and oxygen let them through.

**The molecule** (:func:`modes`). Three balls in a line, O, C and O, and springs: ``k`` for each bond, ``k'`` by which one bond
feels the other's length, ``k_b`` against bending (the valence force approach, as R. Wordsworth, J. T. Seeley and K. P. Shine 2024,
arXiv:2401.15177, eqs. 8 to 10, take it from Herzberg 1945; ``k'`` added here, since without it the two stretches do not fit
together). Three ways to swing come out: both O outwards and inwards together, ``ω² = (k + k')/m_O``; both O one way and the C the
other, ``ω² = (k − k')/m_O·(1 + 2m_O/m_C)``; and the bend, ``ω² = 2k_b/m_O·(1 + 2m_O/m_C)``, which exists twice, upwards and
towards the viewer. The springs are worked out from the measured 1333, 2349 and 667 per centimetre (NIST CCCBDB; 1333 is its
"unperturbed value": in nature that swing mixes with the bend's double and shows at 1285 and 1388). The same springs with a
carbon-13 atom are then a prediction. N₂ and O₂ have one stretch each, 2330 and 1556 per centimetre.

**The charge** (:func:`charge_e`). The light's field takes hold only of a swing that moves the molecule's charge. The bend's and
the stretch's band strengths, 54.2 and 665 km/mol (NIST CCCBDB), give by ``S = (2q)²/(M·12ε₀c²)`` (derived: the classical dipole's
absorption averaged over all directions; the bend twice, for its two directions) the charge that seems to move with each
oxygen atom: 0.25 and 1.2 elementary charges. Two values for one atom, since the electrons shift along as well. The swing in step and those of
N₂ and O₂ move none, by symmetry.

**Swinging** (:func:`swing`). Each swing is a damped oscillator that the light's field drives from rest or that a knock has
pulled out, solved in closed form. **The heat** (:func:`heat_w`): Planck's glow of a black ground filling the lower half of the view,
``P = 2π·S·B(ν̃)``, so a molecule just above the ground with nothing in between.

**Assumed**: the field's strength, so that light on the bend's note swings the oxygen atoms 20 pm against the carbon atom; the
damping, so that a note is 40 per centimetre wide. In air at the ground a band is about that wide because of the
molecule's spinning, which splits it into many fine lines; here one broad line stands for all of them.

**Left out**: the quanta (a real molecule takes up heat rays one portion at a time and no swing grows smoothly), the spinning, the
mixing of the notes (Fermi resonance), anharmonic springs, the hot bands, and the air as a whole: how much heat stays is the page
``greenhouse``'s. Nitrogen and oxygen absorb a trace while they collide; here none.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
BOLTZMANN_J_K = 1.380649e-23
CHARGE_C = 1.602176634e-19
VACUUM_F_M = 8.8541878128e-12
UNIT_KG = 1.6605390666e-27
AVOGADRO = 6.02214076e23
DEBYE_C_M = 3.33564e-30
KELVIN = 273.15

#: The atoms' masses, u.
OXYGEN_U = 15.9949
CARBON_U = {"co2": 12.0, "c13o2": 13.00335}
#: The notes of ordinary carbon dioxide, per centimetre: in step, against each other, the bend; N₂'s and O₂'s one.
IN_STEP_CM = 1333.0
AGAINST_CM = 2349.0
BEND_CM = 667.0
PAIR_CM = {"n2": 2330.0, "o2": 1556.0}
#: The band strengths, km/mol.
BEND_KM_MOL = 54.2
AGAINST_KM_MOL = 665.0

MOLECULES = ("co2", "c13o2", "n2", "o2")
#: What the page lets the reader set: the wavelength, µm, and the glowing ground's temperature, °C.
WAVELENGTH_UM = (3.0, 30.0)
CELSIUS = (-50.0, 300.0)

#: How wide a note is, per centimetre, at half its height, and how far the light swings the bend, and a knock any swing, pm.
WIDTH_CM = 40.0
SWING_PM = 20.0
#: The glow's curve: its points, evenly spaced on the logarithmic axis of :data:`WAVELENGTH_UM`.
CURVE_STEPS = 60
#: The largest ``x⁴/(eˣ − 1)``, where a glowing body gives most on that axis.
GLOW_TOP = 4.779841


def _omega(per_cm: float) -> float:
    """``ω = 2πcν̃``."""
    return 2 * math.pi * LIGHT_M_S * 100 * per_cm


#: ``γ``: the damping that makes a note :data:`WIDTH_CM` wide, 1/s.
DAMPING = _omega(WIDTH_CM)


@dataclass(frozen=True)
class Light:
    """What the page sets: the molecule, the light's wavelength, µm, and the ground's temperature, °C."""

    molecule: str = "co2"
    wavelength_um: float = 14.99
    celsius: float = 15.0

    def __post_init__(self) -> None:
        if self.molecule not in MOLECULES:
            raise ValueError("the molecule is co2, c13o2, n2 or o2")
        low, high = WAVELENGTH_UM
        if not (math.isfinite(self.wavelength_um) and low <= self.wavelength_um <= high):
            raise ValueError("the light's wavelength is 3 to 30 micrometres")
        if not (math.isfinite(self.celsius) and CELSIUS[0] <= self.celsius <= CELSIUS[1]):
            raise ValueError("the ground has -50 to 300 degrees")


@dataclass(frozen=True)
class Mode:
    #: ``bend``, ``against``, ``in_step`` or ``pair``.
    key: str
    wavenumber_cm: float
    wavelength_um: float
    #: The charge that moves with each outer atom, elementary charges.
    charge_e: float
    #: S: the band's strength, cm a molecule.
    strength_cm: float


@dataclass(frozen=True)
class Springs:
    """The springs of carbon dioxide, N/m: a bond's, the one between the bonds, the bend's."""

    bond: float
    between: float
    bend: float


def _lever(carbon_u: float) -> float:
    """``1 + 2m_O/m_C``: how much faster the swings are in which the carbon atom moves against the oxygen atoms."""
    return 1 + 2 * OXYGEN_U / carbon_u


def springs() -> Springs:
    """The springs that give ordinary carbon dioxide its three measured notes."""
    oxygen, lever = OXYGEN_U * UNIT_KG, _lever(CARBON_U["co2"])
    total = oxygen * _omega(IN_STEP_CM) ** 2
    difference = oxygen * _omega(AGAINST_CM) ** 2 / lever
    return Springs((total + difference) / 2, (total - difference) / 2, oxygen * _omega(BEND_CM) ** 2 / (2 * lever))


def _mass_kg(carbon_u: float) -> float:
    """``M = 2m_O/(1 + 2m_O/m_C)``: the mass that swings when the oxygen atoms move against the carbon atom."""
    return 2 * OXYGEN_U * UNIT_KG / _lever(carbon_u)


def charge_e(km_mol: float, directions: int) -> float:
    """``q = √(12ε₀c²·M·S/g)/2``: the charge that moves with each oxygen atom, from a band's strength; ``g`` directions share it."""
    strength_m = km_mol * 1000 / AVOGADRO / directions
    moved = math.sqrt(12 * VACUUM_F_M * LIGHT_M_S**2 * _mass_kg(CARBON_U["co2"]) * strength_m)
    return moved / 2 / CHARGE_C


def _strength_cm(charge: float, directions: int, carbon_u: float) -> float:
    """``S = g·(2q)²/(M·12ε₀c²)``, cm a molecule."""
    moved = (2 * charge * CHARGE_C) ** 2 / _mass_kg(carbon_u)
    return 100 * directions * moved / (12 * VACUUM_F_M * LIGHT_M_S**2)


def modes(molecule: str) -> tuple[Mode, ...]:
    """The molecule's ways to swing, the slowest first."""

    def mode(key: str, wavenumber: float, charge: float = 0.0, directions: int = 1, carbon: float = 12.0) -> Mode:
        strength = _strength_cm(charge, directions, carbon)
        return Mode(key, wavenumber, 1e4 / wavenumber, charge, strength)

    if molecule in PAIR_CM:
        return (mode("pair", PAIR_CM[molecule]),)
    carbon, spring = CARBON_U[molecule], springs()
    oxygen, lever = OXYGEN_U * UNIT_KG, _lever(carbon)
    per_cm = 1 / _omega(1.0)
    return (
        mode(
            "bend",
            per_cm * math.sqrt(2 * spring.bend * lever / oxygen),
            charge_e(BEND_KM_MOL, 2),
            2,
            carbon,
        ),
        mode("in_step", per_cm * math.sqrt((spring.bond + spring.between) / oxygen), carbon=carbon),
        mode(
            "against",
            per_cm * math.sqrt((spring.bond - spring.between) * lever / oxygen),
            charge_e(AGAINST_KM_MOL, 1),
            1,
            carbon,
        ),
    )


def _catch(mode: Mode, wavenumber: float) -> float:
    """``ω²γ²/((ω₀² − ω²)² + ω²γ²)``: how much a swing takes up, one on its note."""
    wide = (wavenumber * WIDTH_CM) ** 2
    return wide / ((mode.wavenumber_cm**2 - wavenumber**2) ** 2 + wide)


def _x(wavenumber: float, celsius: float) -> float:
    """``hcν̃/kT``: a quantum's energy over the glow's."""
    return PLANCK_J_S * LIGHT_M_S * 100 * wavenumber / (BOLTZMANN_J_K * (celsius + KELVIN))


def glow(wavelength_um: float, celsius: float) -> float:
    """What a glowing ground sends out round ``wavelength_um``, over an equal stretch of the logarithmic axis, one at its most."""
    x = _x(1e4 / wavelength_um, celsius)
    return x**4 / math.expm1(x) / GLOW_TOP


def heat_w(mode: Mode, celsius: float) -> float:
    """``P = 2π·S·B``, ``B = 2hc²ν̃³/(eˣ − 1)``: what one swing takes from a glowing ground that fills the lower half of the view, W."""
    per_m = 100 * mode.wavenumber_cm
    radiance = 2 * PLANCK_J_S * LIGHT_M_S**2 * per_m**3 / math.expm1(_x(mode.wavenumber_cm, celsius))
    return 2 * math.pi * mode.strength_cm / 100 * radiance


def _drive(mode: Mode, carbon_u: float) -> float:
    """The push of the light's field on a swing, pm/s²: such that on the bend's note it swings by :data:`SWING_PM`."""
    bend = SWING_PM * DAMPING * _omega(BEND_CM)
    share = mode.charge_e / charge_e(BEND_KM_MOL, 2)
    return bend * share * _mass_kg(CARBON_U["co2"]) / _mass_kg(carbon_u)


@dataclass(frozen=True)
class Swing:
    """How far the molecule is out of shape, pm: the oxygen atoms across and along against the carbon atom, and each bond's
    stretch when both go outwards together (for N₂ and O₂ the one bond's); and the charge's shift, debye."""

    across: float
    along: float
    bond: float
    charge_across: float
    charge_along: float


def _oscillate(mode: Mode, light_cm: float, seconds: float, push: float, pulled: float) -> float:
    """``x'' + γx' + ω₀²x = a·cos ωt`` from rest at ``pulled``: the steady swing and the fading one, in closed form."""
    own, light = _omega(mode.wavenumber_cm), _omega(light_cm)
    size = push / ((own**2 - light**2) ** 2 + (DAMPING * light) ** 2)
    with_field, behind = size * (own**2 - light**2), size * DAMPING * light
    free = math.sqrt(own**2 - DAMPING**2 / 4)
    a = pulled - with_field
    b = (DAMPING / 2 * a - behind * light) / free
    steady = with_field * math.cos(light * seconds) + behind * math.sin(light * seconds)
    return steady + math.exp(-DAMPING * seconds / 2) * (a * math.cos(free * seconds) + b * math.sin(free * seconds))


def swing(light: Light, femtoseconds: float, knocked: bool) -> Swing:
    """The molecule ``femtoseconds`` after the light began, slanting at 45°, or after a knock that pulled out the swing nearest to
    the light's note."""
    if not (math.isfinite(femtoseconds) and femtoseconds >= 0):
        raise ValueError("the time is naught or more")
    own = modes(light.molecule)
    wavenumber = 1e4 / light.wavelength_um
    off = [abs(mode.wavenumber_cm - wavenumber) for mode in own]
    # Midway between two notes, as at 10 µm, the slower one, however the last digits fall.
    nearest = next(mode.key for mode, far in zip(own, off, strict=True) if far <= min(off) + 1e-6)
    out = {}
    for mode in own:
        push = 0.0 if mode.charge_e == 0 else _drive(mode, CARBON_U[light.molecule])
        pulled = SWING_PM if knocked and mode.key == nearest else 0.0
        out[mode.key] = _oscillate(mode, wavenumber, femtoseconds * 1e-15, push, pulled)
    charge = {mode.key: 2 * mode.charge_e * CHARGE_C * 1e-12 / DEBYE_C_M for mode in own}
    across, along = out.get("bend", 0.0), out.get("against", 0.0)
    return Swing(
        across=across,
        along=along,
        bond=out.get("in_step", out.get("pair", 0.0)),
        charge_across=charge.get("bend", 0.0) * across,
        charge_along=charge.get("against", 0.0) * along,
    )


@dataclass(frozen=True)
class LightFigures:
    #: The light's wavenumber, 1/cm, and frequency, THz.
    wavenumber_cm: float
    terahertz: float
    #: The swing whose note the light meets, within half its width; ``None`` beside every note.
    note: str | None
    #: What the molecule takes up of this light, as a share of what the bend takes on its note.
    catch: float
    #: What the ground sends out here, as a share of its most.
    glow: float
    modes: tuple[Mode, ...]
    #: The bend's part of the heat a molecule takes from the ground; how long it waits for a portion, s. ``None``: takes none.
    bend_share: float | None
    wait_s: float | None
    #: How often a second a bent molecule left alone gives its portion back as heat rays; ``None`` without a bend.
    gives_back_s: float | None
    #: The ground's glow on the page's axis: the wavelength, µm, and the share of its most.
    curve: tuple[tuple[float, float], ...]


def figures(light: Light) -> LightFigures:
    """The page's numbers."""
    own = modes(light.molecule)
    wavenumber = 1e4 / light.wavelength_um
    note = next((m.key for m in own if abs(m.wavenumber_cm - wavenumber) <= WIDTH_CM / 2), None)
    full = _strength_cm(charge_e(BEND_KM_MOL, 2), 2, CARBON_U["co2"])
    heat = {m.key: heat_w(m, light.celsius) for m in own}
    portions = sum(heat[m.key] / (PLANCK_J_S * LIGHT_M_S * 100 * m.wavenumber_cm) for m in own)
    taken = sum(heat.values())
    bend = next((m for m in own if m.key == "bend"), None)
    low, high = WAVELENGTH_UM
    axis = [low * (high / low) ** (i / CURVE_STEPS) for i in range(CURVE_STEPS + 1)]
    return LightFigures(
        wavenumber_cm=wavenumber,
        terahertz=LIGHT_M_S * 100 * wavenumber / 1e12,
        note=note,
        catch=sum(m.strength_cm / full * _catch(m, wavenumber) for m in own),
        glow=glow(light.wavelength_um, light.celsius),
        modes=own,
        bend_share=heat["bend"] / taken if taken > 0 else None,
        wait_s=1 / portions if portions > 0 else None,
        # The bend's strength is shared by its two directions; each gives back by itself: A = 8πcν̃²·S/2.
        gives_back_s=None if bend is None else 4 * math.pi * LIGHT_M_S * 100 * bend.wavenumber_cm**2 * bend.strength_cm,
        curve=tuple((um, glow(um, light.celsius)) for um in axis),
    )
