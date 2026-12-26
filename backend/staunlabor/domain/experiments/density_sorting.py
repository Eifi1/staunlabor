"""Plastics told apart by floating and sinking (the page ``plasticsort``): one bath after another, each lighter or heavier.

Six flakes of plastic lie in a tub. What is lighter than the bath, volume for volume, comes up, what is heavier goes down. Salt
makes the bath denser, alcohol lighter, so the place where the crowd parts can be chosen.

**The plastics.** One density each, g/cm³: PP 0.910, PE (HDPE) 0.953, PS 1.040 and ABS 1.070 as the makers gave them for the grades
that Meneses Quelal, Velázquez-Martí and Ferrer Gisbert sorted (*Environ. Sci. Pollut. Res.* 29, 1364, 2022, Table 1; it prints
polystyrene as "1040"); PET and PVC the middles of the ranges that paper quotes, 1.33 to 1.37 and 1.32 to 1.37. The other kinds'
ranges: Wikipedia, "Polypropylene" and "High-density polyethylene"; Fiorente et al., *Materials* 17, 3041, 2024, Table 1 (PS, ABS). Other tables go
higher (Wikipedia: PET 1.38, rigid PVC 1.3 to 1.45); the two overlap there too.

**The bath** (:func:`figures`). Printed densities of ethanol in water at 20 °C and of table salt in water, by mass (Wikipedia, "Ethanol
(data page)" and "Saline water"), straight lines in between. Salt ends at 26 %, where water takes up hardly any more.

**Talc in the polypropylene.** Volumes add: ``1/ρ = w/ρ_T + (1 − w)/ρ_PP``, talc in the middle of its 2.58 to 2.83.

**The way.** A flake 3 mm across, as that paper ground them, starts halfway down and moves at once at its final speed
``v = √(4·|ρ_K − ρ_B|·g·d / (3·c·ρ_B))``, a ball's with a drag coefficient of 1. That coefficient is chosen: the speeds are rough.

**The groups** (:func:`groups`). Every density is a point on one line and every bath a cut through it: ``n`` baths make ``n + 1``
groups at most.

**What it leaves out.** Air bubbles, trapped air and wetting, flakes that carry one another along, thin foils, batches that differ, colours and
fillers in the others, the thickness of the liquid, the change of density with temperature.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import pairwise

#: g/cm³: the flake in the tub, then the least and the most its kind has. No bath here tells the last two apart.
PLASTICS = {
    "PP": (0.910, 0.895, 0.93),
    "PE": (0.953, 0.93, 0.97),
    "PS": (1.040, 1.016, 1.06),
    "ABS": (1.070, 1.04, 1.07),
    "PET": (1.35, 1.33, 1.37),
    "PVC": (1.345, 1.32, 1.37),
}
TALC_G_CM3 = 2.705

#: Share by mass, %, and density at 20 °C, g/cm³.
ALCOHOL = (
    (0.0, 0.99823),
    (5.0, 0.98938),
    (10.0, 0.98187),
    (15.0, 0.97514),
    (20.0, 0.96864),
    (25.0, 0.96168),
    (30.0, 0.95382),
    (35.0, 0.94494),
    (40.0, 0.93518),
    (45.0, 0.92472),
    (50.0, 0.91384),
    (60.0, 0.89113),
)
SALT = (
    (0.0, 0.99823),
    (2.0, 1.0125),
    (4.0, 1.0268),
    (6.0, 1.0413),
    (8.0, 1.0559),
    (10.0, 1.0707),
    (12.0, 1.0857),
    (14.0, 1.1008),
    (16.0, 1.1162),
    (18.0, 1.1319),
    (20.0, 1.1478),
    (26.0, 1.193),
)
MOST_TALC_PCT = 40.0

GRAVITY_M_S2 = 9.81
FLAKE_M = 0.003
DRAG = 1.0
#: How deep the bath is; the flakes start halfway down.
DEPTH_M = 0.2
#: Closer than this to the bath, g/cm³, a flake all but hangs in it.
HANGS_G_CM3 = 0.0005


@dataclass(frozen=True)
class Tub:
    #: What is stirred into the water: "alcohol" or "salt".
    additive: str = "salt"
    #: Its share of the bath by mass, %.
    share_pct: float = 0.0
    #: Talc in the polypropylene, % by mass.
    talc_pct: float = 0.0

    def __post_init__(self) -> None:
        if self.additive not in ("alcohol", "salt"):
            raise ValueError("the bath takes alcohol or salt")
        if not (math.isfinite(self.share_pct) and 0 <= self.share_pct <= _table(self.additive)[-1][0]):
            raise ValueError("a bath has up to 60 % alcohol or 26 % salt")
        _check_talc(self.talc_pct)


@dataclass(frozen=True)
class Piece:
    name: str
    density_g_cm3: float
    #: The least and the most its kind has, without filler.
    least_g_cm3: float
    most_g_cm3: float
    #: floats, hangs or sinks.
    fate: str
    speed_cm_s: float
    #: Seconds from halfway down to the top or the floor; none if it hangs.
    arrive_s: float | None


@dataclass(frozen=True)
class PlasticsortFigures:
    bath_g_cm3: float
    pieces: tuple[Piece, ...]
    #: When the last flake has arrived; none if one hangs.
    sorted_s: float | None
    #: The share of talc at which polypropylene hangs in this bath, %; none if the plain one sinks.
    hanging_talc_pct: float | None


def _table(additive: str) -> tuple[tuple[float, float], ...]:
    return SALT if additive == "salt" else ALCOHOL


def _check_talc(talc_pct: float) -> None:
    if not (math.isfinite(talc_pct) and 0 <= talc_pct <= MOST_TALC_PCT):
        raise ValueError("polypropylene here holds 0 to 40 % talc")


def _bath_g_cm3(tub: Tub) -> float:
    rows = _table(tub.additive)
    (x0, y0), (x1, y1) = next(pair for pair in pairwise(rows) if tub.share_pct <= pair[1][0])
    return y0 + (y1 - y0) * (tub.share_pct - x0) / (x1 - x0)


def _densities(talc_pct: float) -> dict[str, float]:
    talc = talc_pct / 100
    filled = 1 / (talc / TALC_G_CM3 + (1 - talc) / PLASTICS["PP"][0])
    return {name: filled if name == "PP" else row[0] for name, row in PLASTICS.items()}


def _piece(name: str, density: float, bath: float) -> Piece:
    apart = density - bath
    kind = PLASTICS[name][1:]
    if abs(apart) < HANGS_G_CM3:
        return Piece(name, density, *kind, "hangs", 0.0, None)
    speed = math.sqrt(4 * abs(apart) * GRAVITY_M_S2 * FLAKE_M / (3 * DRAG * bath))
    return Piece(name, density, *kind, "sinks" if apart > 0 else "floats", 100 * speed, DEPTH_M / 2 / speed)


def figures(tub: Tub) -> PlasticsortFigures:
    bath = _bath_g_cm3(tub)
    pieces = tuple(_piece(name, density, bath) for name, density in _densities(tub.talc_pct).items())
    ways = [piece.arrive_s for piece in pieces if piece.arrive_s is not None]
    light, heavy = 1 / PLASTICS["PP"][0], 1 / TALC_G_CM3
    talc = 100 * (light - 1 / bath) / (light - heavy)
    return PlasticsortFigures(
        bath_g_cm3=bath,
        pieces=pieces,
        sorted_s=max(ways) if len(ways) == len(pieces) else None,
        hanging_talc_pct=talc if talc >= 0 else None,
    )


def groups(talc_pct: float, baths: Sequence[float]) -> list[list[str]]:
    """The plastics that no bath among those of the densities ``baths`` parts, group by group, the lightest first."""
    _check_talc(talc_pct)
    if not all(math.isfinite(bath) and bath > 0 for bath in baths):
        raise ValueError("a bath has a density above naught")
    found: dict[int, list[str]] = {}
    for name, density in _densities(talc_pct).items():
        found.setdefault(sum(density > bath for bath in baths), []).append(name)
    return [found[place] for place in sorted(found)]
