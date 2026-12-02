"""Cold or warm? Blocks at room temperature: the metal feels cold, the foam warm, and ice melts fastest on the metal.

The exhibit is a table of blocks, aluminium, steel, glass, plastic, wood and
foam, all at the room's 21 °C. A hand laid on them finds the metal cold and the
foam warm. An ice cube on the aluminium melts far sooner than one on the
plastic, though the aluminium "feels colder".

**Why.** The hand does not feel the block's temperature but its own skin's,
where it touches, and that is set by how readily each side gives up or takes
in heat: the thermal effusivity ``e = √(k·ρ·c)``. Two bodies that touch meet
at once at ``T_c = (e₁T₁ + e₂T₂)/(e₁ + e₂)``, nearer the temperature of the
one with the larger ``e``. Aluminium's is twenty-four times skin's, so the
fingertip falls to nearly the block's 21 °C; foam's is a twenty-seventh of
skin's, so the fingertip stays near its own. The same ``e`` makes the aluminium hand
the ice its heat: a surface held at 0 °C draws ``q = e·ΔT/√(π·t)`` from a
block ``ΔT`` warmer, and the heat that has come through, ``2·e·ΔT·√(t/π)``,
melts ice at 333.55 kJ a kilogram.

**The model.** Each side is a half-space, a body so thick and wide that the
heat drawn from it in the time looked at changes nothing far from the surface:
the closed form of the heat equation (the error function) for a surface held
at a fixed temperature. Two half-spaces touching meet at the contact
temperature above, and it stays there for as long as both are half-spaces.
The ice sits at its melting point, 0 °C, so its side takes no heat into
itself, and all that comes through the surface melts it from below; the cube
loses its bottom layer, ``s(t) = 2·e·ΔT·√(t/π)/(ρ_ice·L)``, and sinks onto the
block. To melt the same layer, a block of a smaller ``e`` needs
``(e₁/e₂)²`` times as long. How far into the block the heat comes from is the
penetration depth ``δ ≈ 2·√(α·t)``, ``α = k/(ρ·c)``: the block must be that
thick for the model to hold. The materials' ``k``, ``ρ`` and ``c`` are a
thermal-properties database's (Thermtest's, "Materials Thermal Properties
Database"), skin's from Lasance's table (Electronics Cooling, November 2007),
which make ``e`` 1000 W·s½/(m²·K), Wikipedia's figure.

**What it leaves out.** The block's size: a real block is a few centimetres
thick, and after the first seconds the aluminium's heat comes from deeper than
that (and, under a small cube, from the sides too), so the model holds only
while ``δ`` is shorter than the block; the skin's own life, the blood that
warms the fingertip from inside, and the skin's layers; a rough contact, which
puts a resistance between hand and block; the water that melts between ice and
block; the air, which warms the cube from its other five sides and, over long
times, melts more of it than a plastic block does; an ice cube colder than
0 °C, which takes heat to warm before it melts.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The room the blocks lie in, and a hand, in °C.
ROOM_C = 21.0
HAND_C = 33.0
#: The ice's melting point, °C.
ICE_C = 0.0
#: Ice: its density (Thermtest's "water (H2O) (solid - ice)", 917 kg/m³) and the
#: heat that melts a kilogram (Wikipedia's "Enthalpy of fusion", 333.55 kJ).
ICE_DENSITY = 917.0
ICE_FUSION_J_KG = 333_550.0
#: An ice cube's edge.
CUBE_M = 0.03
#: The longest the page's ice runs, s: ten minutes.
ICE_SPAN_S = 600.0


@dataclass(frozen=True)
class Material:
    """What a block is made of: thermal conductivity ``k`` (W/(m·K)), density
    ``ρ`` (kg/m³) and specific heat capacity ``c`` (J/(kg·K))."""

    conductivity: float
    density: float
    heat_capacity: float

    def __post_init__(self) -> None:
        if not 0.01 <= self.conductivity <= 500:
            raise ValueError("a block conducts heat at 0.01 to 500 W/(m·K)")
        if not 10 <= self.density <= 25_000:
            raise ValueError("a block weighs 10 to 25 000 kg/m³")
        if not 100 <= self.heat_capacity <= 5000:
            raise ValueError("a block takes 100 to 5000 J/(kg·K)")


#: The exhibit's blocks, in Thermtest's rows: "aluminum"; "steel stainless 304";
#: "glass (avg prop)"; "polyvinyl chloride rigid"; "norway pine wood (across
#: grain)"; "expanded polystyrene foam (NIST 1453)". Coldest to the hand first.
ALUMINIUM = Material(conductivity=225.94, density=2698.0, heat_capacity=921.0)
STEEL = Material(conductivity=14.644, density=7920.0, heat_capacity=502.0)
GLASS = Material(conductivity=1.046, density=2300.0, heat_capacity=837.0)
PLASTIC = Material(conductivity=0.251, density=1400.0, heat_capacity=1004.0)
WOOD = Material(conductivity=0.151, density=550.0, heat_capacity=2301.0)
FOAM = Material(conductivity=0.033, density=38.0, heat_capacity=1130.0)
MATERIALS: tuple[tuple[str, Material], ...] = (
    ("aluminium", ALUMINIUM),
    ("steel", STEEL),
    ("glass", GLASS),
    ("plastic", PLASTIC),
    ("wood", WOOD),
    ("foam", FOAM),
)
#: Skin, as Lasance's table gives it: k 0.40, ρ 1000, c 2500, so e = 1000.
SKIN = Material(conductivity=0.40, density=1000.0, heat_capacity=2500.0)


def material(name: str) -> Material:
    """One of the exhibit's blocks by its name."""
    for key, m in MATERIALS:
        if key == name:
            return m
    raise ValueError(f"no block of {name!r}")


@dataclass(frozen=True)
class Table:
    """The exhibit as a visitor finds it: the room's temperature (the blocks'),
    the hand's, the skin it touches with, and the ice cube's edge."""

    room_c: float = ROOM_C
    hand_c: float = HAND_C
    cube_m: float = CUBE_M
    skin: Material = SKIN

    def __post_init__(self) -> None:
        if not 5 <= self.room_c <= 40:
            raise ValueError("the room is 5 to 40 °C, warm enough to melt ice")
        if not 20 <= self.hand_c <= 42:
            raise ValueError("a hand is 20 to 42 °C")
        if not 0.01 <= self.cube_m <= 0.06:
            raise ValueError("an ice cube is 1 to 6 cm across")


def effusivity(m: Material) -> float:
    """``e = √(k·ρ·c)``, W·s½/(m²·K): how readily a body gives up or takes in
    heat at its surface."""
    return math.sqrt(m.conductivity * m.density * m.heat_capacity)


def diffusivity(m: Material) -> float:
    """``α = k/(ρ·c)``, m²/s: how fast a change of temperature spreads into it."""
    return m.conductivity / (m.density * m.heat_capacity)


def contact_c(first: Material, first_c: float, second: Material, second_c: float) -> float:
    """The temperature two half-spaces meet at where they touch, °C: their
    temperatures weighed by their effusivities."""
    e1, e2 = effusivity(first), effusivity(second)
    return (e1 * first_c + e2 * second_c) / (e1 + e2)


def _check_time(t_s: float) -> None:
    if not 0 <= t_s <= 86_400:
        raise ValueError("a time from 0 to a day")


def flux_w_m2(m: Material, block_c: float, surface_c: float, t_s: float) -> float:
    """The heat a half-space at ``block_c`` gives up through a surface held at
    ``surface_c`` from time naught, at ``t_s``, W/m²: ``e·ΔT/√(π·t)``."""
    _check_time(t_s)
    if t_s == 0:
        raise ValueError("at the first instant the flux is without bound")
    return effusivity(m) * (block_c - surface_c) / math.sqrt(math.pi * t_s)


def heat_j_m2(m: Material, block_c: float, surface_c: float, t_s: float) -> float:
    """The heat come through that surface by ``t_s``, J/m²: the flux summed
    from naught, ``2·e·ΔT·√(t/π)``."""
    _check_time(t_s)
    return 2 * effusivity(m) * (block_c - surface_c) * math.sqrt(t_s / math.pi)


def depth_m(m: Material, t_s: float) -> float:
    """How far into the block the heat has come from by ``t_s``, m: the
    penetration depth ``δ ≈ 2·√(α·t)``. The block must be thicker for the
    half-space to hold."""
    _check_time(t_s)
    return 2 * math.sqrt(diffusivity(m) * t_s)


def finger_c(m: Material, table: Table) -> float:
    """The fingertip's skin on a block of ``m`` at the room's temperature, °C."""
    return contact_c(table.skin, table.hand_c, m, table.room_c)


def finger_heat_j_m2(m: Material, table: Table, t_s: float) -> float:
    """The heat the fingertip has lost into the block by ``t_s``, J/m²: the
    skin, a half-space at the hand's temperature, through a surface held at
    the contact temperature."""
    return heat_j_m2(table.skin, table.hand_c, finger_c(m, table), t_s)


def melted_m(m: Material, table: Table, t_s: float) -> float:
    """The layer of the ice cube melted from below by ``t_s``, m: the heat
    come through a surface at 0 °C, over the heat a cubic metre of ice takes;
    the whole cube at most."""
    layer = heat_j_m2(m, table.room_c, ICE_C, t_s) / (ICE_DENSITY * ICE_FUSION_J_KG)
    return min(table.cube_m, layer)


def melted_share(m: Material, table: Table, t_s: float) -> float:
    """How much of the cube has melted by ``t_s``, 0 to 1."""
    return melted_m(m, table, t_s) / table.cube_m


def melt_time_s(m: Material, table: Table, layer_m: float | None = None) -> float:
    """How long the block takes to melt ``layer_m`` of the cube (all of it,
    unless said), s: ``s = 2·e·ΔT·√(t/π)/(ρ_ice·L)`` solved for ``t``."""
    layer = table.cube_m if layer_m is None else layer_m
    if not 0 <= layer <= table.cube_m:
        raise ValueError("a layer of the cube, from none to all of it")
    per_root = 2 * effusivity(m) * (table.room_c - ICE_C) / (ICE_DENSITY * ICE_FUSION_J_KG)
    return math.pi * (layer / per_root) ** 2


@dataclass(frozen=True)
class Touch:
    """One block under the hand: its effusivity, the fingertip's temperature,
    and the heat the fingertip loses into it in the first second."""

    effusivity: float
    finger_c: float
    first_second_j_m2: float


def touch(m: Material, table: Table) -> Touch:
    return Touch(
        effusivity=effusivity(m),
        finger_c=finger_c(m, table),
        first_second_j_m2=finger_heat_j_m2(m, table, 1.0),
    )


@dataclass(frozen=True)
class ContactFigures:
    """What the page states of a table: the fingertip on every block (in
    :data:`MATERIALS`' order), the time each takes to melt the cube, the
    aluminium and the plastic after a minute, and how much longer the plastic
    takes for any layer the aluminium melts."""

    touches: tuple[Touch, ...]
    melt_s: tuple[float, ...]
    aluminium_minute_m: float
    plastic_minute_m: float
    plastic_over_aluminium: float
    aluminium_depth_minute_m: float
    plastic_depth_minute_m: float


def figures(table: Table) -> ContactFigures:
    return ContactFigures(
        touches=tuple(touch(m, table) for _, m in MATERIALS),
        melt_s=tuple(melt_time_s(m, table) for _, m in MATERIALS),
        aluminium_minute_m=melted_m(ALUMINIUM, table, 60.0),
        plastic_minute_m=melted_m(PLASTIC, table, 60.0),
        plastic_over_aluminium=melt_time_s(PLASTIC, table) / melt_time_s(ALUMINIUM, table),
        aluminium_depth_minute_m=depth_m(ALUMINIUM, 60.0),
        plastic_depth_minute_m=depth_m(PLASTIC, 60.0),
    )
