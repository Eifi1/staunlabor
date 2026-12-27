"""The house of cards (the page ``cardhouse``): how much friction the feet of its leaning pairs need, storey by storey, and
how high a house a table and the cards allow.

**Sources.** Wikibooks, "Building a House of Cards" (how the triangular house is built: pairs side by side, a card laid
across two pairs, the next pair on it); OEIS A005449 (its number of cards); OpenStax, University Physics Volume 1, example
12.5, and R. Fitzpatrick's lecture notes, "Ladders and walls" (a ladder at a smooth wall, empty and with all the weight at
its top); Wikipedia, "Friction" (the angle of friction).

**One pair** (:func:`needed`, derived from the ladder's balance). Two cards of weight ``G`` lean on one another at ``θ`` from
the vertical. By symmetry each stands as at a smooth wall: the other card only pushes, level. With a load ``A`` on the ridge,
half of it on each card, a foot presses down with ``N = G + A/2`` and must be held against ``R = (G + A)/2·tan θ``. The
friction needed, ``R/N = tan θ·(G + A)/(2G + A)``, is half of ``tan θ`` for a bare pair and nears ``tan θ`` under a growing
load. The card's length and ``g`` cancel; all weights here are in weights of one card.

**The house** (:func:`ridge_loads`, derived). ``n`` storeys, ``n`` pairs in the lowest, one in the highest. Each laid card
rests with its ends on two ridges and carries one pair, whose feet stand over those ridges; the pair pushes outwards on that
one card only, which holds it together. So nothing level comes down to the storey below, only weight. A storey above the
lowest needs of the cards what the lowest storey of a smaller house needs of the table.

**What can be built** (:func:`span`). The laid card must reach from ridge to ridge, ``2·sin θ`` card lengths: at most 30°.

**Left out**: the cards' thickness and bending, a crooked or shaken build, draughts, a nudge (so also that a very steep pair
falls over easily), the ridges slipping past one another, feet of neighbouring pairs that touch and brace each other, and how
the house falls once it slips. The two coefficients of friction are the visitor's: assumed, no measured card's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A poker card's length, cm (Piatnik's and others', Wikipedia "Standard 52-card deck"); it stands on its short end.
CARD_CM = 8.8
#: The bounds: a card's lean from the vertical, degrees, the two coefficients of friction.
LEAN_DEG = (5.0, 40.0)
FRICTION = (0.05, 1.0)
#: Up to this lean a laid card reaches from ridge to ridge: two leaning cards and it make a triangle of equal sides.
WIDEST_DEG = 30.0
#: The highest house counted.
MOST_STOREYS = 8


@dataclass(frozen=True)
class Setup:
    #: From the vertical.
    lean_deg: float = 25.0
    #: The greatest friction at the feet over the weight on them: on the table, and on a laid card.
    table: float = 0.35
    card: float = 0.4
    storeys: int = 1

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.lean_deg, LEAN_DEG, "the cards lean 5 to 40 degrees"),
            (self.table, FRICTION, "the friction on the table is 0.05 to 1"),
            (self.card, FRICTION, "the friction on a card is 0.05 to 1"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)
        if self.storeys not in range(1, MOST_STOREYS + 1):
            raise ValueError("the house has 1 to 8 whole storeys")
        if self.storeys > 1 and self.lean_deg > WIDEST_DEG:
            raise ValueError("a laid card reaches from ridge to ridge up to 30 degrees")


@dataclass(frozen=True)
class Figures:
    """What the page says of a house."""

    #: The friction needed on the table, and on the laid cards by the second storey (None if there is none).
    needed: float
    upstairs: float | None
    holds: bool
    #: Where it gives first, from below: "table", "card", or None.
    gives: str | None
    #: What a bare pair needs, and what no load exceeds: half of ``tan θ`` and all of it.
    bare: float
    ceiling: float
    #: The most storeys that hold here, 0 to 8, and whether any number does (in the model).
    tallest: int
    any_height: bool
    #: Up to this lean any height holds, degrees; no more than a laid card reaches across.
    any_deg: float
    cards: int
    height_cm: float
    #: On the busiest ridge of the lowest storey, under a foot there, and that foot's push outwards, in weights of a card.
    load: float
    press: float
    push: float
    #: From ridge to ridge, in card lengths.
    span: float


def slope(lean_deg: float) -> float:
    """``tan θ``: how far out a card's foot stands for one up."""
    return math.tan(math.radians(lean_deg))


def span(lean_deg: float) -> float:
    """``2·sin θ``: from one ridge to the next, in card lengths."""
    return 2 * math.sin(math.radians(lean_deg))


def ridge_loads(storeys: int) -> list[float]:
    """The load on each ridge of the lowest storey, in weights of a card, worked down from the bare pair at the top."""
    loads = [0.0]
    for _ in range(storeys - 1):
        # What one pair and the card it stands on hand to either ridge below: a foot's weight and half the laid card.
        down = [1 + load / 2 + 0.5 for load in loads]
        loads = [left + right for left, right in zip([0.0, *down], [*down, 0.0], strict=True)]
    return loads


def needed(lean_deg: float, load: float) -> float:
    """``tan θ·(1 + A)/(2 + A)``: the least friction with which a pair stands under ``A`` weights of a card."""
    return slope(lean_deg) * (1 + load) / (2 + load)


def base_need(lean_deg: float, storeys: int) -> float:
    """What the busiest pair of a house's lowest storey needs."""
    return needed(lean_deg, max(ridge_loads(storeys)))


def _gives(s: Setup, storeys: int) -> str | None:
    if base_need(s.lean_deg, storeys) > s.table:
        return "table"
    if storeys > 1 and base_need(s.lean_deg, storeys - 1) > s.card:
        return "card"
    return None


def tallest(s: Setup) -> int:
    """The most storeys, up to eight, that hold: a higher house never needs less, so the first that gives ends it."""
    most = MOST_STOREYS if s.lean_deg <= WIDEST_DEG else 1
    return next((n - 1 for n in range(1, most + 1) if _gives(s, n)), most)


def figures(s: Setup) -> Figures:
    n = s.storeys
    load = max(ridge_loads(n))
    gives = _gives(s, n)
    grip = min(s.table, s.card)
    return Figures(
        needed=needed(s.lean_deg, load),
        upstairs=base_need(s.lean_deg, n - 1) if n > 1 else None,
        holds=gives is None,
        gives=gives,
        bare=needed(s.lean_deg, 0.0),
        ceiling=slope(s.lean_deg),
        tallest=tallest(s),
        any_height=s.lean_deg <= WIDEST_DEG and slope(s.lean_deg) <= grip,
        any_deg=min(WIDEST_DEG, math.degrees(math.atan(grip))),
        cards=n * (3 * n + 1) // 2,
        height_cm=n * CARD_CM * math.cos(math.radians(s.lean_deg)),
        load=load,
        press=1 + load / 2,
        push=slope(s.lean_deg) * (1 + load) / 2,
        span=span(s.lean_deg),
    )
