"""Pictures made of dust (the page ``copier``): how a photocopier turns light into a pattern of charge and the
charge into a layer of toner.

A drum with a thin photoconducting layer is charged in the dark. The picture is thrown on it as light: under the
white paper the light lets the charge drain away, under the black lines it stays. Charged grains of toner go where
charge is left, and paper takes them over.

**The light** (:func:`potential_v`, :func:`light_to`). A photon absorbed frees a charge that takes one off the
surface, with a chance that grows with the field in the layer as ``(V/d)^0.4``: measured by US patent 5,173,384
(Mitsubishi Chemical) on one organic photoconductor in layers of 10 to 40 µm. The patent states the exponent, that the
yield does not hang on the thickness, and the light that halves 700 V, for five thicknesses. From the first two
follows ``dV/dX = −k·d·(V/d)^n``, whose solution is ``V^(1−n) = V0^(1−n) − (1−n)·k·d^(1−n)·X`` (derived here). ``k`` is
set by one of the five, the 25 µm layer's 2.6 erg/cm²; the other four are predictions, off by 0.1 to 9 %
(``MEASURED``, compared in the tests). An erg/cm² is a mJ/m².

**The dust** (:func:`toner_g_m2`). Toner is taken up until its own charge has made up the voltage between the drum
and the developer's bias. What a layer of toner on the photoconductor adds is Expression 2 of US patent 7,471,909
(Canon); its table 1 is worked out again by hand with that formula in the notes on this exhibit
(``docs/experiments.md``). No more than the patent's thickest layer is laid down, since a developer has only so much
toner to give. The grain is that of a Xerox lecture (Fan 2004): 20,000 elementary charges, 2·10⁻¹⁰ g; its 7 µm are
the Canon patent's.

**The black** (:func:`patch`). Grains fall where they like, so a share ``1 − e^(−N·πr²)`` of the paper is covered
(the chance that a Poisson process leaves a spot free, taken from one).

**Assumed, not read:** that the black of the original throws back a twentieth of the white paper's light and the two
greys 40 and 70 hundredths; a constant packing of the toner; the developer's supply as a sharp limit.

**The grain's pull** (:func:`grain`) is that on a conducting surface. On the drum's insulating layer the image charge is
``(ε_d − 1)/(ε_d + 1)`` of the grain's, 0.53, so the pull is about half; the page says so, and the tests work it out.

**The machine** is the classic, analogue copier. Laser printers and digital copiers put toner where light fell.

**Left out:** the few volts that stay however much light falls, the dark decay, wavelengths other than 550 nm, the
field at the edges of lines (which makes real copies' edges darker), toner of the wrong sign, incomplete transfer, and
the melting, which spreads the grains and closes gaps.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

EPS0_F_M = 8.8541878128e-12
CHARGE_C = 1.602176634e-19
PLANCK_J_S = 6.62607015e-34
LIGHT_M_S = 299_792_458.0
GRAVITY_M_S2 = 9.81

#: US 5,173,384, table 1: the layer (µm) and the light at 550 nm that takes 700 V to half (erg/cm², or mJ/m²).
MEASURED = ((10.0, 4.5), (17.0, 3.6), (25.0, 2.6), (30.0, 2.3), (40.0, 2.0))
#: The one of them the model is set by, its voltage, its light, and the yield's power of the field.
SET_UM, SET_MJ = MEASURED[2]
SET_V = 700.0
FIELD_POWER = 0.4
WAVE_NM = 550.0

#: US 7,471,909: relative permittivities, the toner's height (8.04 µm for 5 g/m²), the thickest layer.
DRUM_PERMITTIVITY = 3.3
TONER_PERMITTIVITY = 2.5
TONER_UM_M2_G = 8.04 / 5.0
MOST_TONER_G_M2 = 8.0

#: A grain: charge in elementary charges and mass (Fan 2004), its width (US 7,471,909).
GRAIN_CHARGES = 20_000
GRAIN_KG = 2e-13
GRAIN_UM = 7.0

#: What the parts of an original throw back, of the white paper's light: assumed.
BLACK = 0.05
DARK_GREY = 0.4
LIGHT_GREY = 0.7

MOST_CHARGE_V = 900.0
MOST_LIGHT_MJ = 20.0
MOST_BIAS_V = 400.0
THINNEST_UM = 10.0
THICKEST_UM = 40.0

#: The page's start.
START_CHARGE_V = 700.0
START_LIGHT_MJ = 8.0
START_BIAS_V = 150.0
START_LAYER_UM = 25.0


@dataclass(frozen=True)
class Machine:
    """What the visitor sets: the drum's charge (its voltage in the dark), the light under white paper (mJ/m²), the
    developer's bias (V) and the photoconductor's thickness (µm)."""

    charge_v: float = START_CHARGE_V
    light_mj: float = START_LIGHT_MJ
    bias_v: float = START_BIAS_V
    layer_um: float = START_LAYER_UM

    def __post_init__(self) -> None:
        for value, low, high, words in (
            (self.charge_v, 0.0, MOST_CHARGE_V, "the drum is charged to 0 to 900 V"),
            (self.light_mj, 0.0, MOST_LIGHT_MJ, "the light is 0 to 20 mJ/m²"),
            (self.bias_v, 0.0, MOST_BIAS_V, "the bias is 0 to 400 V"),
            (self.layer_um, THINNEST_UM, THICKEST_UM, "the layer is 10 to 40 µm thick"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(words)


@dataclass(frozen=True)
class Patch:
    """One tone of the original on its way: its light on the drum, the voltage left, the part of it that draws toner,
    the toner, its grains and the share of the paper they cover."""

    light_mj: float
    potential_v: float
    contrast_v: float
    toner_g_m2: float
    grains_mm2: float
    covered: float


@dataclass(frozen=True)
class CopierFigures:
    """The page's figures: black, dark grey, light grey and white; the light at which white stays clean and at which the
    drum is empty; the field and the yield in the dark drum; the voltage that a full layer of toner makes up."""

    black: Patch
    dark: Patch
    pale: Patch
    white: Patch
    clean_mj: float
    clear_mj: float
    field_v_um: float
    yield_share: float
    full_v: float


@dataclass(frozen=True)
class Grain:
    """A grain on the drum: the pull of its image charge and its weight (N), and how many times the one is the other."""

    pull_n: float
    weight_n: float
    times: float


def fall_rate(layer_um: float) -> float:
    """By how much ``V^(1−n)`` falls with each mJ/m²."""
    left = 1 - FIELD_POWER
    return SET_V**left * (1 - 0.5**left) / SET_MJ * (layer_um / SET_UM) ** left


def potential_v(machine: Machine, light_mj: float) -> float:
    """The drum's voltage after this much light."""
    left = 1 - FIELD_POWER
    rest = machine.charge_v**left - fall_rate(machine.layer_um) * light_mj
    return rest ** (1 / left) if rest > 0 else 0.0


def light_to(machine: Machine, volts: float) -> float:
    """The light that takes the drum down to ``volts``; none if it is there already."""
    left = 1 - FIELD_POWER
    return max(0.0, machine.charge_v**left - volts**left) / fall_rate(machine.layer_um)


def yield_share(machine: Machine) -> float:
    """Charges taken off the surface for each photon at the start: the layer's charge lost over the photons."""
    if machine.charge_v == 0:
        return 0.0
    left = 1 - FIELD_POWER
    volts_per_j = 1000 * fall_rate(machine.layer_um) * machine.charge_v**FIELD_POWER / left
    capacity = EPS0_F_M * DRUM_PERMITTIVITY / (machine.layer_um * 1e-6)
    photon_j = PLANCK_J_S * LIGHT_M_S / (WAVE_NM * 1e-9)
    return capacity * volts_per_j * photon_j / CHARGE_C


def layer_terms(layer_um: float) -> tuple[float, float]:
    """The voltage ``a·m² + b·m`` that ``m`` g/m² of toner makes up on this layer: ``a`` from the toner's own height,
    ``b`` from the photoconductor under it."""
    charge_c_g = GRAIN_CHARGES * CHARGE_C / (GRAIN_KG * 1000)
    a = charge_c_g * TONER_UM_M2_G * 1e-6 / (2 * EPS0_F_M * TONER_PERMITTIVITY)
    b = charge_c_g * layer_um * 1e-6 / (EPS0_F_M * DRUM_PERMITTIVITY)
    return a, b


def toner_g_m2(contrast_v: float, layer_um: float) -> float:
    """The toner taken up against this voltage: as much as makes it up, and no more than there is."""
    if contrast_v <= 0:
        return 0.0
    a, b = layer_terms(layer_um)
    return min(MOST_TONER_G_M2, 2 * contrast_v / (b + math.sqrt(b * b + 4 * a * contrast_v)))


def patch(machine: Machine, reflects: float) -> Patch:
    """A tone that throws back ``reflects`` of the white paper's light."""
    if not (math.isfinite(reflects) and 0 <= reflects <= 1):
        raise ValueError("a tone throws back 0 to 1 of the light")
    light = machine.light_mj * reflects
    volts = potential_v(machine, light)
    contrast = max(0.0, volts - machine.bias_v)
    toner = toner_g_m2(contrast, machine.layer_um)
    grains = toner / (GRAIN_KG * 1000)
    return Patch(
        light_mj=light,
        potential_v=volts,
        contrast_v=contrast,
        toner_g_m2=toner,
        grains_mm2=grains * 1e-6,
        covered=1 - math.exp(-grains * math.pi * (GRAIN_UM * 1e-6 / 2) ** 2),
    )


def grain() -> Grain:
    """The grain on a conducting surface: its charge, taken at its middle, and the image of it as far below."""
    pull = (GRAIN_CHARGES * CHARGE_C) ** 2 / (4 * math.pi * EPS0_F_M * (GRAIN_UM * 1e-6) ** 2)
    weight = GRAIN_KG * GRAVITY_M_S2
    return Grain(pull_n=pull, weight_n=weight, times=pull / weight)


def figures(machine: Machine) -> CopierFigures:
    a, b = layer_terms(machine.layer_um)
    return CopierFigures(
        black=patch(machine, BLACK),
        dark=patch(machine, DARK_GREY),
        pale=patch(machine, LIGHT_GREY),
        white=patch(machine, 1.0),
        clean_mj=light_to(machine, machine.bias_v),
        clear_mj=light_to(machine, 0.0),
        field_v_um=machine.charge_v / machine.layer_um,
        yield_share=yield_share(machine),
        full_v=a * MOST_TONER_G_M2**2 + b * MOST_TONER_G_M2,
    )
