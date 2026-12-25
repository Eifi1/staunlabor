"""A coat of metal laid on by a current (the page ``electroplating``).

A spoon hangs in a bath that holds a metal's ions; it is the minus pole. Every ion that reaches it takes as many
electrons as it lacks and becomes an atom of metal. Opposite hangs a plate of the same metal, the plus pole, and gives
up as many atoms as the spoon gains, so the bath stays as it was.

**The metal** (:func:`figures`). Faraday's law, ``m = I·t·M/(z·F)``: one electron an atom of silver, two of copper, one
or three of gold, as its ion lacks one or three (Wikipedia, "Faraday's laws of electrolysis", "Vergolden": "Gold(I)- oder
Gold(III)-Ionen"). Atomic weights and densities at 20 °C as Wikipedia has them.

**The layer.** Spread evenly, ``d = m/(ρ·A)``. How many atoms lie on one another is counted as if each filled a cube of
its own, ``(M/(ρ·N_A))^⅓`` across.

**What it is called** (``grade``). Cutlery marked 90 carries 90 g of silver on 24 dm², "ca. 34 bis 37 µm" (German Wikipedia,
"Versilbern"); gold may be called "Gold Electroplate" in the United States from 0.175 µm and "Heavy Gold Electroplate"
from 2.5 µm on (16 CFR § 23.3, which also wants the karats named). The rule means the "minimum thickness throughout", while the
grade here goes by the average: it holds if the coat were that thick everywhere, and the page says so. Copper has no such
word here.

**The edges** (:func:`ring_layer`). On a flat round disc where nothing but the bath's own resistance steers the current,
the primary distribution, the current at ``x`` of the radius is ``1/(2·√(1 − x²))`` times the average (Newman 1966, as
Wang and Weiland review it, arXiv:1908.00051, equation 35): half of it in the middle, without bound at the rim.
Integrated over a ring it is finite. A disc hanging free between two far plates is the same case twice, back to back.
Real baths come out more even, since the reaction at the metal resists too.

**What it leaves out.** Whether a bath bears the current (too much of it, and the deposit does not hold); current that
makes hydrogen instead of metal; that in most baths silver and gold are bound to cyanide; the voltage; the layers put under a
coat; the shape of a real spoon.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Faraday's constant, C/mol, the charge of an electron, C, and Avogadro's number, 1/mol.
FARADAY_C_MOL = 96_485.33212331
ELECTRON_C = 1.602176634e-19
AVOGADRO = 6.02214076e23

#: Of each metal: the electrons its ion lacks, g/mol, g/cm³.
METALS: dict[str, tuple[int, float, float]] = {
    "silver": (1, 107.8682, 10.503),
    "copper": (2, 63.546, 8.935),
    "gold1": (1, 196.96657, 19.283),
    "gold3": (3, 196.96657, 19.283),
}

#: The clock runs an hour.
MOST_MIN = 60.0
#: The layer of cutlery marked 90, µm: from, to.
CUTLERY_UM = (34.0, 37.0)
#: From how many µm on gold is called electroplate, and heavy electroplate.
PLATE_UM = 0.175
HEAVY_UM = 2.5
#: The middle of the disc: the inner tenth of its radius.
MIDDLE = 0.1


@dataclass(frozen=True)
class Bath:
    #: Which metal, and for gold which ion.
    metal: str = "silver"
    #: I: the current, A.
    current_a: float = 1.0
    #: A: the spoon's whole surface, front and back, cm².
    area_cm2: float = 100.0

    def __post_init__(self) -> None:
        if self.metal not in METALS:
            raise ValueError("the metal is silver, copper, gold1 or gold3")
        if not (math.isfinite(self.current_a) and 0.1 <= self.current_a <= 2):
            raise ValueError("the current is 0.1 to 2 A")
        if not (math.isfinite(self.area_cm2) and 20 <= self.area_cm2 <= 300):
            raise ValueError("the surface is 20 to 300 cm²")


@dataclass(frozen=True)
class ElectroplatingFigures:
    #: The electrons that have come through the wire, and the atoms they made.
    electrons: float
    atoms: float
    #: The metal on the spoon, as much as the plate has lost, and the metal a minute.
    mass_mg: float
    mg_per_min: float
    #: The layer, spread evenly, the minutes one micrometre takes, and how many atoms lie on one another.
    layer_um: float
    min_per_um: float
    atoms_deep: float
    #: The same metal on a flat disc in the least even case: the layer in its middle.
    middle_um: float
    #: What such a layer is called: none, thin, cutlery, thick; copper; flash, plate, heavy.
    grade: str


def ring_layer(inner: float, outer: float) -> float:
    """How thick the layer is on a disc's ring from ``inner`` to ``outer``, shares of its radius, over the average of the
    whole disc: the primary distribution's current in the ring over the ring's area."""
    if not (0 <= inner < outer <= 1):
        raise ValueError("a ring lies between the disc's middle and its rim")
    return (math.sqrt(1 - inner * inner) - math.sqrt(1 - outer * outer)) / (outer * outer - inner * inner)


def _grade(metal: str, layer_um: float) -> str:
    if layer_um == 0:
        return "none"
    if metal == "copper":
        return "copper"
    if metal == "silver":
        thinnest, thickest = CUTLERY_UM
        return "thin" if layer_um < thinnest else "cutlery" if layer_um <= thickest else "thick"
    return "flash" if layer_um < PLATE_UM else "plate" if layer_um < HEAVY_UM else "heavy"


def figures(bath: Bath, minutes: float) -> ElectroplatingFigures:
    """The page's figures once the current has run ``minutes`` as it is set."""
    if not (math.isfinite(minutes) and 0 <= minutes <= MOST_MIN):
        raise ValueError("the clock runs from 0 to 60 minutes")
    lacks, g_mol, g_cm3 = METALS[bath.metal]
    charge = bath.current_a * minutes * 60
    mg_per_min = bath.current_a * 60 * g_mol / (lacks * FARADAY_C_MOL) * 1000
    # 1 mg on 1 cm² of a metal of 1 g/cm³ is 10 µm thick.
    um_per_min = mg_per_min / (g_cm3 * bath.area_cm2) * 10
    layer = um_per_min * minutes
    atom_um = (g_mol / (g_cm3 * AVOGADRO)) ** (1 / 3) * 10_000
    return ElectroplatingFigures(
        electrons=charge / ELECTRON_C,
        atoms=charge / ELECTRON_C / lacks,
        mass_mg=mg_per_min * minutes,
        mg_per_min=mg_per_min,
        layer_um=layer,
        min_per_um=1 / um_per_min,
        atoms_deep=layer / atom_um,
        middle_um=layer * ring_layer(0, MIDDLE),
        grade=_grade(bath.metal, layer),
    )
