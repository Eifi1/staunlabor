"""The stroboscope: a spinning wheel stands still under a flashing lamp, or turns backwards.

The exhibit is a wheel with spokes spinning in the dark, lit only by a lamp
that flashes at a rate the visitor sets. At some rates the wheel stands still,
at others it creeps backwards, though it turns forwards all the time.

**Why.** The eye sees the wheel only at the flashes. From one flash to the
next it turns by ``f/f_s`` of a turn (``f`` its turns a second, ``f_s`` the
flashes a second). With ``k`` spokes alike the picture is the same again after
a ``k``-th of a turn, so a flash cannot tell a step of whole spokes from none,
and the eye takes each spoke for the nearest one of the flash before (what
the psychologists call beta movement). What is seen to move is the step less
the nearest whole number of spokes, ``s = k·f/f_s − n`` of a spoke a flash,
``n`` the whole number nearest ``k·f/f_s``, so that ``s`` lies in
``(−½, ½]``; and so the turn seen a second is ``f′ = s·f_s/k =
(k·f − n·f_s)/k``. That is sampling's alias: the picture's own frequency
``k·f``, moved by whole flash rates into ``(−f_s/2, f_s/2]``, a negative
frequency being a turn backwards, divided by ``k``. The wheel stands still
where ``k·f = n·f_s``, at the flash rates ``k·f/n``, and creeps backwards
where ``k·f`` is a little short of a whole number of flash rates.

**The marked spoke.** One spoke painted breaks the symmetry: its picture is
the same again only after a whole turn, so it moves by the same formula with
``k = 1``. While the spokes stand still at ``f_s = k·f`` the mark jumps a spoke
a flash and goes round at the wheel's own speed; it stands still too only at
``f_s = f/m``, a whole number ``m`` of turns a flash.

**What it leaves out.** The eye beyond the nearest spoke: at exactly half a
spoke a flash there is no nearest, and the direction is undecided (the
interval would take it forwards; the figures say ``undecided`` and give no
speed); where a picture comes back only after two or more flashes and the
flashes are fast, the eye sees those pictures on top of each other, the
spokes doubled and standing, not the turn the nearest spoke gives. A flash
that takes no time (a real one lasts some microseconds, and the wheel blurs by
its turn in it). A wheel at a steady speed; the visitor's dial sets it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Below this share of a spoke a flash a picture is said to stand still: it
#: would take a thousand million flashes to move by one spoke. Floats need it:
#: 100 turns a minute is 1.666… turns a second, and six spokes of it seen at
#: ten flashes a second miss two whole spokes by 2·10⁻¹⁶. The same margin
#: about half a spoke says "undecided".
STILL = 1e-9

#: The lamp's dial on the page, flashes a second: the flash rates a wheel
#: stands still at are listed within it.
LAMP_LOWEST_HZ = 1.0
LAMP_HIGHEST_HZ = 100.0
#: How many of those rates the figures list, the highest first.
STILL_LISTED = 4


@dataclass(frozen=True)
class Strobe:
    #: The wheel's speed, turns a minute, forwards (clockwise).
    rpm: float = 300.0
    #: The lamp's flashes a second.
    flash_hz: float = 30.5
    #: How many spokes alike.
    spokes: int = 6

    def __post_init__(self) -> None:
        if not 0 <= self.rpm <= 6000:
            raise ValueError("the wheel turns at 0 to 6000 turns a minute")
        if not 0.5 <= self.flash_hz <= 1000:
            raise ValueError("the lamp flashes 0.5 to 1000 times a second")
        if isinstance(self.spokes, bool) or not isinstance(self.spokes, int) or not 1 <= self.spokes <= 24:
            raise ValueError("the wheel has 1 to 24 spokes")


def turn_hz(rpm: float) -> float:
    """Turns a second, from turns a minute."""
    return rpm / 60


def nearest(x: float) -> int:
    """The whole number nearest ``x``, a half taken down, so that ``x − n`` lies in ``(−½, ½]``."""
    return math.ceil(x - 0.5)


def seen_step(turn_hz: float, flash_hz: float, symmetry: int) -> float:
    """The step seen from one flash to the next, in spokes (``1/symmetry`` of
    a turn each): ``k·f/f_s − n``, ``n`` the nearest whole number."""
    x = symmetry * turn_hz / flash_hz
    return x - nearest(x)


def seen_hz(turn_hz: float, flash_hz: float, symmetry: int) -> float:
    """The turn seen, turns a second, negative backwards: ``(k·f − n·f_s)/k``,
    ``n`` the whole number nearest ``k·f/f_s``."""
    n = nearest(symmetry * turn_hz / flash_hz)
    return (symmetry * turn_hz - n * flash_hz) / symmetry


def motion(step: float) -> str:
    """How a picture moves at ``step`` spokes a flash: ``still``, ``forwards``,
    ``backwards``, or ``undecided`` at half a spoke."""
    if abs(step) < STILL:
        return "still"
    if abs(abs(step) - 0.5) < STILL:
        return "undecided"
    return "forwards" if step > 0 else "backwards"


def still_flash_hz(
    turn_hz: float,
    symmetry: int,
    lowest_hz: float = LAMP_LOWEST_HZ,
    highest_hz: float = LAMP_HIGHEST_HZ,
    most: int = STILL_LISTED,
) -> tuple[float, ...]:
    """The flash rates the picture stands still at, ``k·f/n`` for ``n = 1, 2, …``,
    within ``[lowest_hz, highest_hz]``, the highest first, at most ``most``. A
    wheel at rest stands still at every rate and lists none."""
    rate = symmetry * turn_hz
    if rate <= 0:
        return ()
    out: list[float] = []
    n = max(1, math.ceil(rate / highest_hz))
    while len(out) < most and rate / n >= lowest_hz:
        if rate / n <= highest_hz:
            out.append(rate / n)
        n += 1
    return tuple(out)


def angle_deg(turn_hz: float, flash_hz: float, flash: int) -> float:
    """The wheel's angle at flash number ``flash`` (0 the first), clockwise from
    where it stood then, within a turn."""
    turns = turn_hz * flash / flash_hz
    return 360 * (turns - math.floor(turns))


@dataclass(frozen=True)
class StrobeFigures:
    #: The wheel's own speed, turns a second.
    turn_hz: float
    #: The wheel's turn from one flash to the next, degrees.
    step_deg: float
    #: The spokes: their step seen from one flash to the next, degrees, between
    #: minus and plus half a spoke; their turn seen, turns a minute (negative
    #: backwards, naught standing still, none where undecided); how they move;
    #: the time the seen wheel takes for a turn (none standing or undecided).
    seen_step_deg: float
    seen_rpm: float | None
    motion: str
    seen_turn_s: float | None
    #: The marked spoke: the same with ``k = 1``.
    mark_step_deg: float
    mark_rpm: float | None
    mark_motion: str
    #: The flash rates on the lamp's dial the spokes, and the mark, stand still at, highest first.
    still_hz: tuple[float, ...]
    mark_still_hz: tuple[float, ...]


def _seen_rpm(step: float, f: float, flash_hz: float, symmetry: int) -> float | None:
    moves = motion(step)
    if moves == "still":
        return 0.0
    if moves == "undecided":
        return None
    return 60 * seen_hz(f, flash_hz, symmetry)


def figures(wheel: Strobe) -> StrobeFigures:
    f = turn_hz(wheel.rpm)
    k = wheel.spokes
    step = seen_step(f, wheel.flash_hz, k)
    mark = seen_step(f, wheel.flash_hz, 1)
    seen = _seen_rpm(step, f, wheel.flash_hz, k)
    return StrobeFigures(
        turn_hz=f,
        step_deg=360 * f / wheel.flash_hz,
        seen_step_deg=360 * step / k,
        seen_rpm=seen,
        motion=motion(step),
        seen_turn_s=60 / abs(seen) if seen else None,
        mark_step_deg=360 * mark,
        mark_rpm=_seen_rpm(mark, f, wheel.flash_hz, 1),
        mark_motion=motion(mark),
        still_hz=still_flash_hz(f, k),
        mark_still_hz=still_flash_hz(f, 1),
    )
