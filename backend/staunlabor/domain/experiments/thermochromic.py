"""The mug that changes colour (the page ``magicmug``): how much of a heat-sensitive coating is still coloured while a mug warms up and
cools down again, and why that depends on where it has been before.

**What is in the coating.** Three substances in tiny capsules: a dye that has colour only while a developer, a weak acid, is bound to
it, the developer, and a wax-like solvent. Solid, the solvent leaves the two together; molten, it draws the developer away, and the dye
is colourless (Panák et al. 2016; Bašnec et al. 2018). So the colour goes as the solvent melts and comes back as it sets.

**The loop** (:func:`branches`). Four temperatures say what a coating does (Bašnec et al.: "the loop width and four characteristic
temperatures"): warming, it starts to fade at ``fade_c`` and is clear at ``clear_c``; cooling, colour starts to return at ``back_c`` and
is full at ``full_c``. Between them the coloured share runs straight here, which is this model's own simplification: the measured
curves are bent, steepest at about 30 to 35 °C for ``mixture`` (Panák et al., figure 3c), some degrees below its melting point. That
mixture fades while it is still solid; only the end of the fading goes with the melting. The model is a crowd of capsules, each with a melting point of its own and a lower one at which
it sets again, evenly spread; the last to melt is the first to set. A capsule between its two temperatures stays as it is, so the
share is the last one, held between the two branches (:func:`_held`).

**The mug** (:func:`moment`). Drink and wall are two bodies of one temperature each. The drink warms the wall, the wall gives heat to the
room, and both temperatures are sums of two exponentials, so no step is taken. The wall turns round once: it warms, then it cools (with
an iced drink the other way), and the share after that follows from the furthest point it reached (:func:`_extreme_c`).

**The coatings** (:data:`COATINGS`). ``mixture``: crystal violet lactone, bisphenol A and 1-tetradecanol, 1 to 7 to 100, measured by
Panák et al. in the open, not in capsules. ``capsules``: Bašnec et al.'s mixture in microcapsules, where it sets far later than in bulk. ``pen``: the ink of an erasable pen, by its maker clear above 60 °C,
returning from -10 °C and complete at about -20 °C; where it starts to fade no source says, and 50 °C is assumed.

**Assumed**: 250 g of drink, taken as water, a porcelain wall of 300 g, 0.025 m² of it wetted at 500 W/(m²·K), the low end of what
Wikipedia gives for water, and 0.5 W/K to the room, as on the page ``coffee``.

**What it leaves out.** Which coating a mug in a shop wears: the measured mixture stands in for it. The time
heat takes through the wall and capsules to set; the wall above the drink; evaporation, which cools a hot drink faster at first; the
fading of the dye by light and age.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The drink: grams of water and J/(g·K); the wall: grams of porcelain and J/(g·K); W/K from drink to wall and from the mug to the room.
DRINK_G, WATER_J_GK = 250.0, 4.184
WALL_G, PORCELAIN_J_GK = 300.0, 1.07
INSIDE_W_K = 500.0 * 0.025
ROOM_W_K = 0.5

#: The clock's end, s.
END_S = 14400.0

#: What the sliders reach, °C.
DRINK_C = (5.0, 95.0)
ROOM_C = (0.0, 35.0)

#: Where the mug was before it stood in the room: colder than any coating here sets, or hotter than any melts.
BEFORE = ("cold", "hot")


@dataclass(frozen=True)
class Loop:
    """A coating's four temperatures, °C: it starts to fade, is clear, starts to colour again, is fully coloured."""

    fade_c: float
    clear_c: float
    back_c: float
    full_c: float


COATINGS: dict[str, Loop] = {
    "mixture": Loop(22.0, 38.0, 36.0, 20.0),
    "capsules": Loop(-6.0, 10.0, -6.0, -18.0),
    "pen": Loop(50.0, 60.0, -10.0, -20.0),
}


@dataclass(frozen=True)
class Mug:
    coating: str = "mixture"
    before: str = "cold"
    drink_c: float = 90.0
    room_c: float = 20.0

    def __post_init__(self) -> None:
        if self.coating not in COATINGS:
            raise ValueError("the coating is mixture, capsules or pen")
        if self.before not in BEFORE:
            raise ValueError("the mug was cold or hot before")
        if not DRINK_C[0] <= self.drink_c <= DRINK_C[1]:
            raise ValueError("the drink is at 5 to 95 °C")
        if not ROOM_C[0] <= self.room_c <= ROOM_C[1]:
            raise ValueError("the room is at 0 to 35 °C")


def _share(full_c: float, none_c: float, t_c: float) -> float:
    return min(1.0, max(0.0, (none_c - t_c) / (none_c - full_c)))


def branches(loop: Loop, t_c: float) -> tuple[float, float]:
    """The coloured share at a temperature, coming from the cold and coming from the heat."""
    return _share(loop.fade_c, loop.clear_c, t_c), _share(loop.full_c, loop.back_c, t_c)


def _held(loop: Loop, share: float, t_c: float) -> float:
    """The share once the coating has gone to ``t_c``: as it was, but between the two branches."""
    from_cold, from_hot = branches(loop, t_c)
    return max(from_hot, min(from_cold, share))


def _rates() -> tuple[float, float]:
    """The slow and the fast rate of the two bodies, 1/s: cooling to the room, and drink and wall evening out."""
    drink, wall = DRINK_G * WATER_J_GK, WALL_G * PORCELAIN_J_GK
    total = INSIDE_W_K / drink + (INSIDE_W_K + ROOM_W_K) / wall
    product = INSIDE_W_K * ROOM_W_K / (drink * wall)
    root = math.sqrt(total * total - 4 * product)
    return (total - root) / 2, (total + root) / 2


def _temperatures(mug: Mug, s: float) -> tuple[float, float]:
    """Drink and wall ``s`` seconds after pouring, °C; the wall starts as warm as the room."""
    slow, fast = _rates()
    wall_j_k = WALL_G * PORCELAIN_J_GK
    size = INSIDE_W_K * (mug.drink_c - mug.room_c) / (wall_j_k * (fast - slow))
    a, b = size * math.exp(-slow * s), size * math.exp(-fast * s)
    wall = a - b
    drink = (wall_j_k * (fast * b - slow * a) + (INSIDE_W_K + ROOM_W_K) * wall) / INSIDE_W_K
    return mug.room_c + drink, mug.room_c + wall


def turning_s() -> float:
    """When the wall is furthest from the room's temperature, s: the same for every drink."""
    slow, fast = _rates()
    return math.log(fast / slow) / (fast - slow)


def _extreme_c(mug: Mug) -> float:
    return _temperatures(mug, turning_s())[1]


def _start(mug: Mug) -> float:
    from_cold, from_hot = branches(COATINGS[mug.coating], mug.room_c)
    return from_cold if mug.before == "cold" else from_hot


@dataclass(frozen=True)
class Moment:
    #: The drink and the wall, °C, and the share of the coating that is coloured.
    drink_c: float
    wall_c: float
    share: float


def moment(mug: Mug, s: float) -> Moment:
    """The mug ``s`` seconds after pouring."""
    if not 0 <= s <= END_S:
        raise ValueError("the clock runs from 0 to 14400 s")
    loop = COATINGS[mug.coating]
    drink, wall = _temperatures(mug, s)
    share = _start(mug)
    if s > turning_s():
        share = _held(loop, share, _extreme_c(mug))
    return Moment(drink, wall, _held(loop, share, wall))


@dataclass(frozen=True)
class MagicmugFigures:
    #: The wall at its furthest from the room, °C.
    extreme_c: float
    #: When the last colour goes, and when colour starts to return, s; ``None`` if not within the clock.
    clear_s: float | None
    back_s: float | None
    #: The share that is coloured once the mug is as warm as the room again.
    final: float
    #: How far the two branches lie apart at half the colour, °C.
    width_c: float


def _when(mug: Mug, low: float, high: float, wall_c: float) -> float:
    """When the wall passes ``wall_c`` between two moments, s, by halving."""
    rising = _temperatures(mug, high)[1] > _temperatures(mug, low)[1]
    for _ in range(60):
        middle = (low + high) / 2
        if (_temperatures(mug, middle)[1] < wall_c) == rising:
            low = middle
        else:
            high = middle
    return high


def figures(mug: Mug) -> MagicmugFigures:
    """The page's numbers for one mug."""
    loop = COATINGS[mug.coating]
    start, extreme, turn = _start(mug), _extreme_c(mug), turning_s()
    least = _held(loop, start, extreme)
    clear = back = None
    if mug.drink_c > mug.room_c:
        if start > 0 and least == 0:
            clear = _when(mug, 0.0, turn, loop.clear_c)
        # The capsules still molten set from the warmest on: where the way down meets the share that is left.
        meets = loop.back_c - least * (loop.back_c - loop.full_c)
        if least < 1 and _temperatures(mug, END_S)[1] < meets:
            back = _when(mug, turn, END_S, meets)
    half = (loop.fade_c + loop.clear_c - loop.back_c - loop.full_c) / 2
    return MagicmugFigures(extreme, clear, back, _held(loop, least, mug.room_c), half)
