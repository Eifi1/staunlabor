"""The fish and its bubble of gas (the page ``fishbladder``): how a closed swim bladder holds a fish at one depth, what a quick
change of depth does to it, and how many hours the fish needs until the gas fits again.

**The size that balances.** Flesh is denser than sea water; the bladder makes up for it. The volume that does, for a fish of mass
``M``, is ``Vn = M·(1 − ρw/ρf)/ρw`` (E. Strand, C. Jørgensen, G. Huse, "Modelling buoyancy regulation in fishes with
swimbladders: bioenergetics and behaviour", Ecological Modelling 185, 2005, 309-327, equation 1, with their 1026 and
1081 kg/m³ for the water and a cod's flesh). It does not depend on the depth.

**The size it has.** Boyle's law at the water's pressure ``P = 1 + z/10`` atmospheres (their table 1): the same gas that fills
``Vn`` at the depth ``z₀`` fills ``Vn·P₀/P`` at ``z``. What is too much or too little pushes with ``(V − Vn)·ρw·g`` (their
equation 2). So how much gas a fish has is told by one depth, the one at which it is in balance (:class:`Fish`).

**The gas comes and goes** (their equations 4, 5 and 9). Blood takes gas away through the oval, more of it the deeper the fish is:
``Q·c·(s·(P − 1)/δ + a·h)``; the gas gland brings gas at the same rate at any depth, ``Q·r·a·e/δ``; a little leaks through the
wall, ``G·S·(P − 1)``. All rates are the greatest the fish can do, as volumes at one atmosphere, so the temperature drops out. The
blood ``Q`` a 2 kg cod's heart pumps is not in the paper as a number; it is the one, 26.6 ml a minute, with which the fish's
greatest gas depth comes out as the paper's 533 m. The wall's area ``S`` is taken at the balancing volume, so that at one depth the gas
changes evenly and every time is a closed form. Rising just as fast as the gas goes is one linear equation, solved as such.

**What the fins hold.** Two measured or reckoned bounds, both for other cases than a pulled-up cod: Strand's 2 kg cod swims at its
usual speed at no extra cost between 89 and 106 % of the balancing volume; perch swim freely only up to a sixteen per cent lower
pressure than the one they are used to (F. R. Harden Jones, J. Exp. Biol. 29, 1952, 94-109, abstract). Neither is the height a fish
can reach at all: the same abstract allows excursions up to "a 33 % reduction", and Strand's section 2.6 says that "large cod, by
using their pectoral fins as hydrofoils while swimming freely, can compensate for 70–90% of the lift from the swimbladder (Ona,
1990)". So above the perch's bound the engine says only that a perch would not swim freely, nothing about what this cod can do.

**What it leaves out.** The bladder's wall and the body around it, which resist being stretched, and may tear; the fish's own
swimming up and down; that the gland's blood flow changes; fishes with an open duct, which spit gas out; fat instead of gas.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The paper's 2 kg cod: its mass, its flesh and the sea water round it, and its gravity.
MASS_KG = 2.0
FLESH_KG_M3 = 1081.0
WATER_KG_M3 = 1026.0
G_M_S2 = 9.81
#: Metres of water for one more atmosphere.
METRES_PER_ATM = 10.0
#: The heart's output, ml a minute: from the paper's greatest gas depth, 533 m (see above).
BLOOD_ML_MIN = 26.6
#: Shares of it through the oval, which takes gas away, and to the gas gland.
OVAL_SHARE = 0.25
GLAND_SHARE = 0.10
#: Oxygen in arterial blood, by volume; dissolved in blood per atmosphere; oxygen's share of the gas; the free share of the
#: haemoglobin; the gland's efficiency.
BLOOD_OXYGEN = 0.10
SOLUBILITY_PER_ATM = 0.04
OXYGEN_IN_GAS = 0.63
FREE_HAEMOGLOBIN = 0.15
GLAND_EFFICIENCY = 0.20
#: The wall lets through so much: m³ of oxygen per m², atmosphere and second; the bladder is ten times as long as wide.
WALL_M_ATM_S = 1.5e-9
SLENDER = 10.0
#: At no extra cost for the cod: from this to that share of the balancing volume.
EASY = (0.89, 1.06)
#: The perch's bound: it swims freely up to a pressure lower by this share.
PERCH_DROP = 0.16
#: The page's depths, m.
DEEPEST_M = 100.0


def _depth(name: str, metres: float) -> None:
    if not (math.isfinite(metres) and 0 <= metres <= DEEPEST_M):
        raise ValueError(f"{name} must be 0 to {DEEPEST_M:g}")


@dataclass(frozen=True)
class Fish:
    """A fish: the depth at which its gas balances it, and the depth where it is, both in metres."""

    balance_m: float = 30.0
    depth_m: float = 30.0

    def __post_init__(self) -> None:
        _depth("balance_m", self.balance_m)
        _depth("depth_m", self.depth_m)


@dataclass(frozen=True)
class FishFigures:
    #: The water's pressure, atmospheres; the bladder's volume as a share of the balancing one.
    pressure_atm: float
    ratio: float
    #: The bladder now and as it should be, ml.
    bladder_ml: float
    right_ml: float
    #: The push on the fish, N (upwards positive), and the mass that weighs as much, g.
    lift_n: float
    lift_g: float
    #: Between these depths the cod swims at no extra cost; above the third a perch no longer swims freely.
    easy_top_m: float
    easy_bottom_m: float
    perch_top_m: float
    #: How fast the depth of balance moves, m an hour (downwards positive), and the hours until it is here.
    drift_m_h: float
    hours: float
    #: The hours of a rise from the depth of balance just as fast as the gas goes; none for a fish that is not above it.
    slow_rise_h: float | None
    #: balanced, easy, light (a perch still swims freely), stranded (more than that), heavy.
    zone: str


def _atm(depth_m: float) -> float:
    return 1 + depth_m / METRES_PER_ATM


def _balancing_m3() -> float:
    return MASS_KG * (1 - WATER_KG_M3 / FLESH_KG_M3) / WATER_KG_M3


def _wall_m2() -> float:
    """The surface of a long ellipsoid of the balancing volume."""
    b = (3 * _balancing_m3() / (4 * math.pi * SLENDER)) ** (1 / 3)
    e = math.sqrt(1 - 1 / SLENDER**2)
    return 2 * math.pi * b**2 * (1 + SLENDER * math.asin(e) / e)


def _per_hour(ml_min: float) -> float:
    """Gas, ml a minute at one atmosphere, as atmospheres of balance an hour."""
    return ml_min * 60 / (_balancing_m3() * 1e6)


def _leak() -> float:
    """Through the wall, atmospheres of balance an hour for each atmosphere above the surface's."""
    return _per_hour(WALL_M_ATM_S * _wall_m2() * 6e7)


def _taken() -> tuple[float, float]:
    """What goes when the fish has too much gas: at the surface, and more for each atmosphere of water."""
    through = BLOOD_ML_MIN * OVAL_SHARE
    held = _per_hour(through * BLOOD_OXYGEN * FREE_HAEMOGLOBIN)
    return held, _per_hour(through * SOLUBILITY_PER_ATM / OXYGEN_IN_GAS) + _leak()


def _drift_atm_h(balance: float, here: float) -> float:
    if balance == here:
        return 0.0
    if balance > here:
        held, more = _taken()
        return -(held + more * (here - 1))
    brought = BLOOD_ML_MIN * GLAND_SHARE * BLOOD_OXYGEN * GLAND_EFFICIENCY / OXYGEN_IN_GAS
    return _per_hour(brought) - _leak() * (here - 1)


def _zone(fish: Fish, ratio: float) -> str:
    if fish.balance_m == fish.depth_m:
        return "balanced"
    if ratio < EASY[0]:
        return "heavy"
    if ratio <= EASY[1]:
        return "easy"
    return "light" if ratio * (1 - PERCH_DROP) <= 1 else "stranded"


def after(fish: Fish, hours: float) -> Fish:
    """The fish after so many hours at its depth: its depth of balance has come nearer, or is there."""
    if not (math.isfinite(hours) and hours >= 0):
        raise ValueError("hours must be naught or more")
    shown = figures(fish)
    if hours >= shown.hours:
        return Fish(fish.depth_m, fish.depth_m)
    return Fish(fish.balance_m + shown.drift_m_h * hours, fish.depth_m)


def figures(fish: Fish) -> FishFigures:
    """The page's numbers for ``fish``."""
    balance, here = _atm(fish.balance_m), _atm(fish.depth_m)
    ratio = balance / here
    right = _balancing_m3()
    drift = _drift_atm_h(balance, here)
    lift = (ratio - 1) * right * WATER_KG_M3 * G_M_S2
    slow = None
    if balance > here:
        held, more = _taken()
        slow = math.log((held + more * (balance - 1)) / (held + more * (here - 1))) / more

    def level(pressure: float) -> float:
        return max(0.0, METRES_PER_ATM * (pressure - 1))

    return FishFigures(
        pressure_atm=here,
        ratio=ratio,
        bladder_ml=ratio * right * 1e6,
        right_ml=right * 1e6,
        lift_n=lift,
        lift_g=1000 * lift / G_M_S2,
        easy_top_m=level(balance / EASY[1]),
        easy_bottom_m=level(balance / EASY[0]),
        perch_top_m=level(balance * (1 - PERCH_DROP)),
        drift_m_h=METRES_PER_ATM * drift,
        hours=0.0 if drift == 0 else (here - balance) / drift,
        slow_rise_h=slow,
        zone=_zone(fish, ratio),
    )
