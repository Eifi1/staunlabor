"""The egg in the sheet: a raw egg thrown against a wall, into a loosely held sheet, or into two hands drawn back.

The page is ``eggcatch``. Whatever stops the egg takes the same momentum ``m·v`` and the same energy ``½·m·v²`` from it;
what differs is the way over which it does so, and with it the force on the shell.

**The egg** (Sutanto and others, "Challenging common notions on how eggs break and the role of strength versus toughness",
*Communications Physics* 8, 182, 2025). Large hen's eggs, 59 g on average, pressed on their side between two flat plates
broke at 45.2 ± 5.52 N, 0.213 mm flatter than before, and the force grew in a straight line up to there. So the egg is a
spring of ``k = 45.2 N/0.213 mm = 212 N/mm`` that breaks at ``F_B`` and holds at most ``F_B²/(2k) = 4.8 mJ``, the paper's
``E = F²/(2k)``. A stronger or weaker egg keeps the stiffness.

**The catcher** gives by a way ``s`` under this throw:

* the *wall* not at all;
* the *sheet* as a spring, its force growing evenly from naught to the peak ``F``: it takes ``F·s/2``;
* the *hands*, drawn back with an unchanging force: they take ``F·s``.

With the egg's own spring, which takes ``F²/(2k)``, the energy gives ``F²/k + n·F·s = m·v²``, ``n = 1`` for the sheet and
2 for the hands (:func:`force_for`). At ``s = 0`` that is ``v·√(m·k)``, the hard wall. The motion (:func:`at`) follows
from ``m·x″ = −F(x)`` in closed form: a quarter of a sine for the wall and the sheet; for the hands the egg first flattens
until it presses with ``F``, and from then on slows down evenly. The force on the shell is the same between plate, sheet and
hand in this model. Derived; no source fetched gives the sum of the two springs.

**What it leaves out.** The weight (0.6 N, small beside every force that matters here); the mass of the sheet and of the
hands, which the egg has to set moving first; that cloth and hand wrap round the shell and spread the force, where the paper's
plates pressed on two small spots; how fast the load comes on (hen's eggs bear somewhat more when it comes fast); what the
yolk does; the way back, for a sheet that is a pure spring would throw the egg out again. The sheet's and the hands' ways are
assumed, as is that a longer way is there to be had.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G0 = 9.80665
#: The paper's egg: its mean mass, the mean force that broke it on its side, and by how much it was flatter then.
EGG_G = 59.0
EGG_BREAK_N = 45.2
SQUEEZE_M = 0.213e-3
#: k: the egg's stiffness, the force over the flattening.
STIFFNESS_N_M = EGG_BREAK_N / SQUEEZE_M

CATCHERS = ("wall", "sheet", "hands")
#: The bounds of the page's sliders: the speed, the catcher's way, the egg's mass and the force that breaks it.
SPEED_MS = (0.2, 35.0)
GIVE_M = (0.0, 1.0)
MASS_G = (40.0, 80.0)
BREAK_N = (25.0, 70.0)


@dataclass(frozen=True)
class Setup:
    #: What stops the egg.
    catcher: str = "sheet"
    #: v: the egg's speed as it arrives.
    speed_ms: float = 10.0
    #: s: by how much the sheet or the hands give; the wall gives nothing, whatever stands here.
    give_m: float = 0.4
    mass_g: float = EGG_G
    #: F_B: the force that breaks this egg.
    break_n: float = EGG_BREAK_N

    def __post_init__(self) -> None:
        if self.catcher not in CATCHERS:
            raise ValueError("the egg is stopped by the wall, the sheet or the hands")
        for value, (low, high), words in (
            (self.speed_ms, SPEED_MS, "the egg's speed in metres a second"),
            (self.give_m, GIVE_M, "the catcher's way in metres"),
            (self.mass_g, MASS_G, "the egg's mass in grams"),
            (self.break_n, BREAK_N, "the force that breaks the egg in newtons"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{words} is {low:g} to {high:g}")


def way_of(s: Setup) -> float:
    """The way the catcher gives: naught for the wall."""
    return 0.0 if s.catcher == "wall" else s.give_m


def force_for(s: Setup, give_m: float, catcher: str) -> float:
    """``F``: the highest force on the shell if ``catcher`` stops this throw within ``give_m``, from
    ``F²/k + n·F·s = m·v²``. Written as ``2mv²/(n·s + √(…))``, which loses no digits to a long way."""
    twice_energy = s.mass_g / 1000 * s.speed_ms**2
    way = (2 if catcher == "hands" else 1) * give_m
    return 2 * twice_energy / (way + math.sqrt(way * way + 4 * twice_energy / STIFFNESS_N_M))


def least_way(s: Setup, catcher: str) -> float:
    """The shortest way with which this egg stays whole; naught where even the wall does not break it."""
    held = s.break_n**2 / STIFFNESS_N_M
    return max(0.0, (s.mass_g / 1000 * s.speed_ms**2 - held) / ((2 if catcher == "hands" else 1) * s.break_n))


def most_speed(s: Setup) -> float:
    """The fastest throw this catcher stops with the egg whole."""
    way = (2 if s.catcher == "hands" else 1) * way_of(s)
    return math.sqrt((s.break_n**2 / STIFFNESS_N_M + way * s.break_n) / (s.mass_g / 1000))


@dataclass(frozen=True)
class _Stop:
    """The stop in numbers: ω of its first part, the force it would swing up to, when that part ends (the hands begin to
    yield, or all stands still), and the force and the speed left from then on."""

    omega: float
    swing_n: float
    yield_s: float
    force_n: float
    left_ms: float


def _stop(s: Setup) -> _Stop:
    m = s.mass_g / 1000
    force = force_for(s, way_of(s), s.catcher)
    if s.catcher == "hands" and s.give_m > 0:
        omega = math.sqrt(STIFFNESS_N_M / m)
        swing = m * s.speed_ms * omega
        yields = math.asin(force / swing)
        return _Stop(omega, swing, yields / omega, force, s.speed_ms * math.cos(yields))
    # The egg and what stops it as one spring, a quarter of a sine long: F = m·v·ω.
    omega = force / (m * s.speed_ms)
    return _Stop(omega, force, math.pi / 2 / omega, force, 0.0)


def at(s: Setup, t: float) -> tuple[float, float]:
    """The force on the shell, N, and the way since the first touch, m, ``t`` seconds after it, were the egg not to break."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time since the first touch is naught or more")
    stop = _stop(s)
    m = s.mass_g / 1000
    first = min(t, stop.yield_s)
    way = s.speed_ms / stop.omega * math.sin(stop.omega * first)
    if t <= stop.yield_s:
        return stop.swing_n * math.sin(stop.omega * first), way
    on = min(t - stop.yield_s, stop.left_ms * m / stop.force_n)
    return stop.force_n, way + stop.left_ms * on - stop.force_n / m * on * on / 2


@dataclass(frozen=True)
class EggFigures:
    #: m·v and ½·m·v²: what every catcher has to take from the egg.
    momentum_ns: float
    energy_j: float
    #: F_B²/(2k): the most the shell itself can take.
    egg_energy_j: float
    #: The fall on to a hard floor that just breaks the egg.
    hard_drop_m: float
    #: The highest force of the whole stop, whether the egg bears it, and the slowing it means, in g.
    force_n: float
    holds: bool
    decel_g: float
    #: The whole stop's time, and when all ends: then, or when the shell breaks.
    stop_s: float
    end_s: float
    #: The shortest ways that keep the egg whole, and the fastest throw this catcher stops.
    least_sheet_m: float
    least_hands_m: float
    most_speed_ms: float


def figures(s: Setup) -> EggFigures:
    """The page's numbers for one throw."""
    m = s.mass_g / 1000
    stop = _stop(s)
    holds = stop.force_n <= s.break_n
    whole_s = stop.yield_s + stop.left_ms * m / stop.force_n
    egg_energy = s.break_n**2 / (2 * STIFFNESS_N_M)
    return EggFigures(
        momentum_ns=m * s.speed_ms,
        energy_j=m * s.speed_ms**2 / 2,
        egg_energy_j=egg_energy,
        hard_drop_m=egg_energy / (m * G0),
        force_n=stop.force_n,
        holds=holds,
        decel_g=stop.force_n / m / G0,
        stop_s=whole_s,
        end_s=whole_s if holds else math.asin(s.break_n / stop.swing_n) / stop.omega,
        least_sheet_m=least_way(s, "sheet"),
        least_hands_m=least_way(s, "hands"),
        most_speed_ms=most_speed(s),
    )
