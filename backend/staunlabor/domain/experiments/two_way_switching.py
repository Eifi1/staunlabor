"""Two switches, one lamp (the page ``staircaseswitch``): how a lamp is worked from every one of its switches.

**The circuit** (Wikipedia, "Multiway switching", the traveler system). A pair of wires runs from the
first switch to the last. The first switch puts the battery on one of the two, every switch in between
lets them through straight or crossed over, and the last one takes the lamp's wire to one of the two.
The lamp lights if the last switch waits on the wire the battery is on (`wires`, `lit`): the wire is
followed, no rule is asked.

**The rule** that comes out of it. Every switch up or down is one binary digit, and the lamp lights
when an even number of them is down: the exclusive or of all of them, negated. Wired the other way
round at one end, the lamp would light for the odd numbers; either way no switch can move without
changing the lamp (Shannon, 1937, p. 46).

**For comparison** as many plain switches, closed when down: in a row (``series``, all must be
closed) or side by side (``parallel``, one is enough). There most positions have switches that do
nothing.

**The map** (`board`): every position of the switches, laid out so that neighbouring fields differ
in one switch only (Gray's order both ways), which makes the staircase's a chequerboard.

From: C. E. Shannon, "A Symbolic Analysis of Relay and Switching Circuits", thesis, MIT 1937;
Wikipedia, "Multiway switching", "Exclusive or" and "Series and parallel circuits".

Left out: everything electrical (voltage, current, the lamp's own behaviour), the moment a contact
is between two wires, push-buttons with a relay that remembers, and every rule of house wiring.
"""

from __future__ import annotations

from dataclasses import dataclass, replace
from typing import Literal

Wiring = Literal["stairs", "series", "parallel"]

WIRINGS: tuple[Wiring, ...] = ("stairs", "series", "parallel")
#: The fewest and the most switches of the page.
FEWEST = 2
MOST = 6
#: Contacts in a changeover switch (at either end), a crossover switch (in between) and a plain one.
CONTACTS_END = 2
CONTACTS_BETWEEN = 4
CONTACTS_PLAIN = 1


@dataclass(frozen=True)
class Setup:
    """How the switches are wired, how many there are, and which are down: a binary number, the first switch its ones."""

    wiring: Wiring = "stairs"
    count: int = 2
    down: int = 1


@dataclass(frozen=True)
class SwitchFigures:
    """What the page says of a setup: now, and over all its positions."""

    lit: bool
    #: Switches that are down, and switches that would change the lamp now.
    down: int
    working: int
    #: All positions, those with light, and the share of all flips that change the lamp.
    positions: int
    lit_positions: int
    works_share: float
    contacts: int


def _checked(setup: Setup) -> None:
    if setup.wiring not in WIRINGS:
        raise ValueError(f"the wiring one of {', '.join(WIRINGS)}")
    if int(setup.count) != setup.count or not FEWEST <= setup.count <= MOST:
        raise ValueError(f"{FEWEST} to {MOST} switches")
    if int(setup.down) != setup.down or not 0 <= setup.down < 2**setup.count:
        raise ValueError("no switch is down that is not there")


def _is_down(setup: Setup, k: int) -> int:
    return setup.down >> k & 1


def wires(setup: Setup) -> list[int]:
    """The wire of the pair that the battery is on after each switch but the last: 0 the upper, 1 the lower."""
    _checked(setup)
    on = [_is_down(setup, 0)]
    for k in range(1, setup.count - 1):
        on.append(1 - on[-1] if _is_down(setup, k) else on[-1])
    return on


def lit(setup: Setup) -> bool:
    """Whether the lamp's circuit is closed."""
    _checked(setup)
    if setup.wiring == "series":
        return all(_is_down(setup, k) for k in range(setup.count))
    if setup.wiring == "parallel":
        return any(_is_down(setup, k) for k in range(setup.count))
    return wires(setup)[-1] == _is_down(setup, setup.count - 1)


def flipped(setup: Setup, k: int) -> Setup:
    """The same with switch ``k`` (from 0) thrown."""
    if not 0 <= k < setup.count:
        raise ValueError("no such switch")
    return replace(setup, down=setup.down ^ 1 << k)


def _working(setup: Setup) -> int:
    """How many switches would change the lamp if thrown now."""
    now = lit(setup)
    return sum(lit(flipped(setup, k)) != now for k in range(setup.count))


def _contacts(setup: Setup) -> int:
    if setup.wiring != "stairs":
        return CONTACTS_PLAIN * setup.count
    return 2 * CONTACTS_END + CONTACTS_BETWEEN * (setup.count - 2)


def board(wiring: Wiring, count: int) -> list[list[bool]]:
    """The lamp in every position: down the rows the first half of the switches, across the columns the others,
    neighbouring fields one switch apart."""
    _checked(Setup(wiring, count, 0))
    first = count // 2
    return [
        [lit(Setup(wiring, count, (r ^ r >> 1) | (c ^ c >> 1) << first)) for c in range(2 ** (count - first))]
        for r in range(2**first)
    ]


def figures(setup: Setup) -> SwitchFigures:
    """The page's figures, counted over every position rather than taken from a formula."""
    _checked(setup)
    every = [replace(setup, down=down) for down in range(2**setup.count)]
    return SwitchFigures(
        lit=lit(setup),
        down=setup.down.bit_count(),
        working=_working(setup),
        positions=len(every),
        lit_positions=sum(lit(position) for position in every),
        works_share=sum(_working(position) for position in every) / (len(every) * setup.count),
        contacts=_contacts(setup),
    )
