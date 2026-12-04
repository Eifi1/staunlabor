"""Milk now or later? A mug of coffee to drink in ten minutes, and cold milk to go in it.

The exhibit is two mugs of coffee at 90 °C side by side, each with a
thermometer, and milk from the fridge at 5 °C. You will drink in ten minutes:
pour the milk in now, or just before drinking? Milk now comes out warmer.

**Why.** Each mug gives off heat to the room in proportion to how much warmer
than the room it is: ``hA·(T − T_R)`` watts, ``hA`` the same mug's. The black
coffee waiting for its milk is the hotter of the two all the while, so it gives
off more; the milk brings the same cold whenever it comes, and what the black
coffee lost is not given back. At the end each mug holds the heat its coffee
and milk had at the start, less what it gave off, over its heat capacity.

**The model.** Newton's law of cooling for a mug's contents as one body of one
temperature, ``dT/dt = −k·(T − T_R)``, ``k = hA/C`` (Wikipedia: ``r = hA/C``,
``τ = mc/(hA)``), whose solution is ``T(t) = T_R + (T₀ − T_R)·e^{−kt}``; and the
milk's mixing by heat capacities, ``T = (m₁c₁T₁ + m₂c₂T₂)/(m₁c₁ + m₂c₂)``
(Richmann's rule). The mug's ``hA`` is the same with or without the milk, so
the milk's heat capacity makes the mixture's ``k`` smaller: more liquid, the
slower it cools. That alone keeps milk now ahead even with milk as warm as the
room, which a textbook's one ``k`` for both calls a tie (George, after
Dudzic). Milk left on the table warms toward the room by the same law at a
rate the reader sets (its half-time), and takes up heat while it waits; only
that can turn the answer, and only when it warms fast and the wait is short.
The coffee is taken as water (4184 J/(kg·K), Wikipedia), the milk as whole
milk (3770 J/(kg·K), Engineering ToolBox); the mug's ``hA``, 0.5 W/K, cools
200 g of black coffee at 0.036 per minute, the rate Kurzweg measured for a cup
of black coffee. Every temperature is a closed form: no steps.

**What it leaves out.** Evaporation and radiation, which make a hot coffee
lose heat faster than in proportion to its excess over the room (evaporation
is the largest loss at 90 °C): Israel, Saltzman and Wagon proved that for any
law whose loss per degree grows with the temperature, milk now still comes out
warmer, so they do not turn the answer; the water they take away; the milk
raising the level and wetting more of the mug's wall, which makes ``hA`` a
little larger with the milk in; the mug's own warmth (a cold mug takes heat
from the coffee first, in both mugs alike); stirring, which mixes at once here;
a jug whose rate the milk's own amount would set.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: The coffee, taken as water: Wikipedia's ("Specific heat capacity": liquid
#: water "about 4184 J⋅kg−1⋅K−1 at 20 °C"), J/(kg·K).
COFFEE_HEAT_J_KG_K = 4184.0
#: Whole milk above freezing: Engineering ToolBox's "Milk, cow - whole
#: pasteurized", 3.77 kJ/(kg·°C), J/(kg·K).
MILK_HEAT_J_KG_K = 3770.0

#: The exhibit: a mug of 200 g of coffee at 90 °C, 50 g of milk from a fridge
#: at 5 °C, a room at 20 °C, and ten minutes to wait.
COFFEE_KG = 0.2
MILK_KG = 0.05
COFFEE_C = 90.0
FRIDGE_C = 5.0
ROOM_C = 20.0
WAIT_S = 600.0
#: The mug's heat loss per degree over the room, ``hA``, W/K: 200 g of black
#: coffee in it cool at 0.0359 per minute, Kurzweg's measured 0.036 for a cup.
MUG_W_K = 0.5
#: Milk on the table warms half way to the room in this long, s: the page's
#: start, about as long as the black coffee takes to cool half way (19.3 min).
MILK_HALF_S = 1200.0

#: Where the milk waits until it is poured: in the fridge (as cold as it, until
#: the moment it is poured), on the table (taken out with the coffee, warming
#: toward the room), or out so long it is as warm as the room.
MILKS = ("fridge", "table", "room")


@dataclass(frozen=True)
class Cups:
    """The two mugs as the exhibit pours them: the coffee, the milk, where the
    milk waits, the room, the wait until drinking, the mug, and how fast milk
    on the table warms."""

    coffee_kg: float = COFFEE_KG
    milk_kg: float = MILK_KG
    coffee_c: float = COFFEE_C
    fridge_c: float = FRIDGE_C
    room_c: float = ROOM_C
    wait_s: float = WAIT_S
    mug_w_k: float = MUG_W_K
    milk_half_s: float = MILK_HALF_S
    milk: str = "fridge"

    def __post_init__(self) -> None:
        if not 0.05 <= self.coffee_kg <= 0.5:
            raise ValueError("a mug holds 50 to 500 g of coffee")
        if not 0.005 <= self.milk_kg <= 0.2:
            raise ValueError("a dash of milk is 5 to 200 g")
        if not 10 <= self.room_c <= 35:
            raise ValueError("the room is 10 to 35 °C")
        if not self.room_c + 10 <= self.coffee_c <= 100:
            raise ValueError("the coffee is at most 100 °C and at least 10 °C warmer than the room")
        if not 0 <= self.fridge_c <= self.room_c - 2:
            raise ValueError("the fridge is 0 °C or warmer and colder than the room")
        if not 60 <= self.wait_s <= 3600:
            raise ValueError("the wait is one minute to an hour")
        if not 0.05 <= self.mug_w_k <= 5:
            raise ValueError("a mug loses 0.05 to 5 W per degree")
        if not 30 <= self.milk_half_s <= 7200:
            raise ValueError("milk on the table warms half way in half a minute to two hours")
        if self.milk not in MILKS:
            raise ValueError(f"the milk waits in the fridge, on the table or at room temperature, not {self.milk!r}")


def coffee_j_k(cups: Cups) -> float:
    """The coffee's heat capacity, ``m·c``, J/K."""
    return cups.coffee_kg * COFFEE_HEAT_J_KG_K


def milk_j_k(cups: Cups) -> float:
    """The milk's heat capacity, ``m·c``, J/K."""
    return cups.milk_kg * MILK_HEAT_J_KG_K


def rate_per_s(mug_w_k: float, heat_j_k: float) -> float:
    """Newton's ``k = hA/C``, 1/s: the share of its excess over the room a mug
    of heat capacity ``C`` loses each second."""
    return mug_w_k / heat_j_k


def cooled_c(start_c: float, room_c: float, rate: float, t_s: float) -> float:
    """Newton's law's solution, ``T(t) = T_R + (T₀ − T_R)·e^{−kt}``, °C: a body
    at ``start_c`` after ``t_s`` in a room at ``room_c``; toward the room from
    either side, so the milk on the table warms by it too."""
    if t_s < 0:
        raise ValueError("a time from naught on")
    return room_c + (start_c - room_c) * math.exp(-rate * t_s)


def mixed_c(first_j_k: float, first_c: float, second_j_k: float, second_c: float) -> float:
    """Richmann's rule, °C: two bodies mixed meet at their temperatures weighed
    by their heat capacities ``m·c``."""
    return (first_j_k * first_c + second_j_k * second_c) / (first_j_k + second_j_k)


def _check(cups: Cups, *times_s: float) -> None:
    for t in times_s:
        if not 0 <= t <= cups.wait_s:
            raise ValueError("a time within the wait, from pouring the coffee to drinking it")


def milk_c(cups: Cups, t_s: float) -> float:
    """The milk waiting to be poured, at ``t_s`` after the coffee, °C."""
    _check(cups, t_s)
    if cups.milk == "fridge":
        return cups.fridge_c
    if cups.milk == "room":
        return cups.room_c
    return cooled_c(cups.fridge_c, cups.room_c, math.log(2) / cups.milk_half_s, t_s)


def black_c(cups: Cups, t_s: float) -> float:
    """The coffee before any milk, at ``t_s``, °C."""
    _check(cups, t_s)
    return cooled_c(cups.coffee_c, cups.room_c, rate_per_s(cups.mug_w_k, coffee_j_k(cups)), t_s)


def poured_c(cups: Cups, pour_s: float) -> float:
    """The mug the moment its milk is in, at ``pour_s``, °C: the black coffee
    then and the milk then, mixed."""
    return mixed_c(coffee_j_k(cups), black_c(cups, pour_s), milk_j_k(cups), milk_c(cups, pour_s))


def mug_c(cups: Cups, pour_s: float, t_s: float) -> float:
    """The mug whose milk goes in at ``pour_s``, at ``t_s``, °C: black before,
    the mixture from the pour on (at ``pour_s`` itself the milk is in)."""
    _check(cups, pour_s, t_s)
    if t_s < pour_s:
        return black_c(cups, t_s)
    rate = rate_per_s(cups.mug_w_k, coffee_j_k(cups) + milk_j_k(cups))
    return cooled_c(poured_c(cups, pour_s), cups.room_c, rate, t_s - pour_s)


def lost_j(cups: Cups, pour_s: float, t_s: float) -> float:
    """The heat the mug has given off to the room by ``t_s``, J: what its
    contents' temperatures fell by, times their heat capacities (the mixing
    itself loses none)."""
    _check(cups, pour_s, t_s)
    black = coffee_j_k(cups)
    if t_s < pour_s:
        return black * (cups.coffee_c - black_c(cups, t_s))
    before = black * (cups.coffee_c - black_c(cups, pour_s))
    return before + (black + milk_j_k(cups)) * (poured_c(cups, pour_s) - mug_c(cups, pour_s, t_s))


def gained_j(cups: Cups, pour_s: float, t_s: float) -> float:
    """The heat the milk has taken from the room while it waited, by ``t_s``,
    J: none in the fridge, ``m·c`` times its warming on the table, and none
    for milk already as warm as the room."""
    _check(cups, pour_s, t_s)
    if cups.milk == "room":
        return 0.0
    return milk_j_k(cups) * (milk_c(cups, min(t_s, pour_s)) - cups.fridge_c)


def turning_half_s(cups: Cups) -> float | None:
    """How fast milk on the table must warm for milk at the end to come out as
    warm as milk now, s: its half-time, below which milk later wins; ``None``
    where none does, not even milk at room temperature.

    With ``a`` and ``b`` the mixture's and the black coffee's ``k·t`` over the
    wait and ``θ`` a temperature over the room's, the two ends are equal where
    ``e^{−k_M·t} = e^{−a} − C_K·θ_K·(e^{−a} − e^{−b})/(C_M·|θ_M|)``."""
    black, milk = coffee_j_k(cups), milk_j_k(cups)
    a = rate_per_s(cups.mug_w_k, black + milk) * cups.wait_s
    b = rate_per_s(cups.mug_w_k, black) * cups.wait_s
    coffee, cold = cups.coffee_c - cups.room_c, cups.room_c - cups.fridge_c
    left = math.exp(-a) - black * coffee * (math.exp(-a) - math.exp(-b)) / (milk * cold)
    if left <= 0:
        return None
    return cups.wait_s * math.log(2) / -math.log(left)


@dataclass(frozen=True)
class CoffeeFigures:
    """What the page states of two mugs: milk now right after pouring and at
    the end; the black coffee at the end before its milk, and that mug with it;
    how much warmer milk now is, and the share of that the mass alone makes
    (milk as warm as the room); each mug's heat given off; the rates and the
    black coffee's half-time; and how fast milk on the table must warm to turn
    the answer."""

    mixed_c: float
    now_c: float
    black_end_c: float
    later_c: float
    warmer_k: float
    mass_k: float
    milk_k: float
    now_lost_j: float
    later_lost_j: float
    later_gained_j: float
    black_rate_per_min: float
    mixed_rate_per_min: float
    black_half_s: float
    turning_half_s: float | None


def figures(cups: Cups) -> CoffeeFigures:
    end = cups.wait_s
    now, later = mug_c(cups, 0.0, end), mug_c(cups, end, end)
    # The mass alone: milk as warm as the room, poured now and at the end.
    room = replace(cups, milk="room")
    mass = mug_c(room, 0.0, end) - mug_c(room, end, end)
    black = rate_per_s(cups.mug_w_k, coffee_j_k(cups))
    return CoffeeFigures(
        mixed_c=mug_c(cups, 0.0, 0.0),
        now_c=now,
        black_end_c=black_c(cups, end),
        later_c=later,
        warmer_k=now - later,
        mass_k=mass,
        milk_k=now - later - mass,
        now_lost_j=lost_j(cups, 0.0, end),
        later_lost_j=lost_j(cups, end, end),
        later_gained_j=gained_j(cups, end, end),
        black_rate_per_min=60 * black,
        mixed_rate_per_min=60 * rate_per_s(cups.mug_w_k, coffee_j_k(cups) + milk_j_k(cups)),
        black_half_s=math.log(2) / black,
        turning_half_s=turning_half_s(cups),
    )
