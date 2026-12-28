"""Why the Moon always shows us the same face (the page ``moonface``): a moon that turns faster than it goes round is braked by
its planet, until one turn takes as long as one round.

The planet's pull draws the moon out into two bulges. The rock takes time to give way, so a moon that turns faster than it goes round
carries them ahead of the line to the planet; the planet pulls them back, and that brakes the turning (English Wikipedia, "Tidal
locking"). A moon that turns too slowly is driven the same way. Only at one turn per round do the bulges stand still in the rock.

**The brake** (:func:`_brake`). With a tidal quality ``Q`` that does not depend on how fast the bulges run through the rock, the "classic"
model of Goldreich and Peale, the spin changes evenly: ``ω̇ = −sign(ω − n)·(3/2)·(k₂/Q)·(1/C)·(M/m)·(R/a)³·GM/a³`` (Hastings et al. 2016,
equation 5; Levison et al. 2011, equation 1, both after Murray and Dermott). ``M/a³`` stands in it twice, once for how high the bulges
are and once for how hard they are pulled: the time to the lock grows as ``a⁶``. ``n = √(G(M + m)/a³)`` is Kepler's third law.

**How far the rock gives way** (:func:`_give`). For the Moon ``k₂/Q = 0.0011`` (Wikipedia, "Tidal locking"). For the other moons
nobody has measured it, and the page takes the usual rule: ``k₂ = 1.5/(1 + 19·μ/(2·ρ·g·R))`` with ``μ = 3·10¹⁰ N/m²`` for rock and
``4·10⁹`` for ice, and ``Q = 100``. The same article says that times worked out so "are expected to be inaccurate, even to factors of
ten", and its own formula for the time has 3 where the two papers have 3/2: it gives half of what this module gives.

**What it leaves out.** The planet's own tides, which moved the Moon outwards (the page ``moonbrake``): the distance is held while
the moon is braked; what the braking itself adds to it is a figure (``lift_km``). The path's ellipse and the axis's tilt, and so the
swaying (``libration``) and locks other than one to one (``mercury``). The moon's lasting shape, which catches the last of the turning
and lets it swing out. That ``Q`` depends on the pace and on how warm the moon is. How fast any moon turned at first: nobody knows.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The gravitational constant, m³/(kg·s²) (CODATA); a Julian year, s.
G = 6.6743e-11
YEAR_S = 365.25 * 86400
#: A round ball's moment of inertia as a share of ``m·R²``, as Wikipedia takes it for a satellite.
INERTIA = 0.4
#: The Moon's ``k₂/Q``; the ``Q`` taken for moons where nobody has measured it.
MOON_GIVE = 0.0011
QUALITY = 100.0
#: The rigidity of rock and of ice, N/m².
ROCK = 3e10
ICE = 4e9
#: How long the page lets a moon turn at most, years: about the age of the solar system.
AGE_A = 4.5e9
#: The page's distances, as shares of the moon's real one, and first turns, h.
DISTANCE = (0.1, 3.0)
TURN_H = (4.0, 48.0)


@dataclass(frozen=True)
class Body:
    #: The moon's mass, kg, and radius, m; its distance, m, and the planet's mass, kg; its rigidity, N/m².
    mass_kg: float
    radius_m: float
    distance_m: float
    planet_kg: float
    rigidity: float


#: The page's moons (Wikipedia's pages on each and on the planets, 2026-12-28). Himalia's mass is known as 1.95 to 4.2·10¹⁸ kg: the larger, which
#: locks sooner; its size "around 140 km" across.
BODIES: dict[str, Body] = {
    "moon": Body(7.346e22, 1.7371513e6, 3.84399e8, 5.97217e24, ROCK),
    "titan": Body(1.345180354e23, 2.574765e6, 1.22187e9, 5.68317e26, ICE),
    "iapetus": Body(1.8056591e21, 7.343e5, 3.5617e9, 5.68317e26, ICE),
    "himalia": Body(4.2e18, 7.0e4, 1.138869e10, 1.898125e27, ROCK),
}


@dataclass(frozen=True)
class Setup:
    moon: str = "moon"
    #: Its distance from the planet, as a share of the real one.
    distance: float = 1.0
    #: How long one turn takes at first, h: nobody knows it; 12 h is Wikipedia's guess.
    turn_h: float = 12.0
    #: How much of the time shown has gone: 0 at the start, 1 at the lock, or after 4.5 billion years if that is sooner.
    gone: float = 0.0

    def __post_init__(self) -> None:
        if self.moon not in BODIES:
            raise ValueError(f"no such moon: {self.moon!r}")
        if not (math.isfinite(self.distance) and DISTANCE[0] <= self.distance <= DISTANCE[1]):
            raise ValueError(f"the distance is {DISTANCE[0]:g} to {DISTANCE[1]:g} times the real one")
        if not (math.isfinite(self.turn_h) and TURN_H[0] <= self.turn_h <= TURN_H[1]):
            raise ValueError(f"the first turn takes {TURN_H[0]:g} to {TURN_H[1]:g} hours")
        if not (math.isfinite(self.gone) and 0 <= self.gone <= 1):
            raise ValueError("the time gone is 0 to 1")


@dataclass(frozen=True)
class Figures:
    #: ``fast`` and ``slow``: on the way, turning more or less than once a round; ``locked``; ``unlocked``: 4.5 billion years were not enough.
    state: str
    #: The time gone and the time to the lock, years.
    time_a: float
    lock_a: float
    #: One turn now, h; one round, days; turns a round now and at the start.
    turn_h: float
    round_d: float
    ratio: float
    first_ratio: float
    #: After how long the planet sees the same side again, h; None once locked.
    again_h: float | None
    distance_km: float
    #: How much wider the braking has made the path, km; below naught where the turning was driven.
    lift_km: float
    #: ``k₂/Q``: how far the moon gives way, and how much of that is lost to friction.
    give: float


def _give(name: str) -> float:
    """``k₂/Q``: the Moon's as measured, any other's by the rule for a ball of rock or ice."""
    if name == "moon":
        return MOON_GIVE
    b = BODIES[name]
    # ρ·g·R of an even ball.
    weight = 3 * G * b.mass_kg**2 / (4 * math.pi * b.radius_m**4)
    return 1.5 / (1 + 19 * b.rigidity / (2 * weight)) / QUALITY


def _round_rate(b: Body, a: float) -> float:
    """``n = √(G(M + m)/a³)``, rad/s."""
    return math.sqrt(G * (b.planet_kg + b.mass_kg) / a**3)


def _brake(b: Body, a: float, give: float) -> float:
    """``(3/2)·(k₂/Q)·(1/C)·(M/m)·(R/a)³·GM/a³``, rad/s²: how fast the turning changes."""
    pull = G * b.planet_kg / a**3
    return 1.5 * give / INERTIA * b.planet_kg / b.mass_kg * (b.radius_m / a) ** 3 * pull


def figures(s: Setup) -> Figures:
    """The page's numbers at ``s``."""
    b = BODIES[s.moon]
    a = s.distance * b.distance_m
    give = _give(s.moon)
    n = _round_rate(b, a)
    first = 2 * math.pi / (s.turn_h * 3600)
    lock_a = abs(first - n) / _brake(b, a, give) / YEAR_S
    # The share of the way to the lock that is done; the spin runs down evenly.
    done = s.gone * min(1.0, AGE_A / lock_a) if lock_a > 0 else 1.0
    spin = n if done >= 1 else first + (n - first) * done
    state = "locked" if done >= 1 else "unlocked" if s.gone >= 1 else "fast" if first > n else "slow"
    # What the turning loses the path gains: L ∝ √a, so a grows by twice its share.
    both = b.planet_kg + b.mass_kg
    path_l = b.planet_kg * b.mass_kg / both * math.sqrt(G * both * a)
    lost = INERTIA * b.mass_kg * b.radius_m**2 * (first - n) * done
    return Figures(
        state=state,
        time_a=lock_a * done,
        lock_a=lock_a,
        turn_h=2 * math.pi / spin / 3600,
        round_d=2 * math.pi / n / 86400,
        ratio=spin / n,
        first_ratio=first / n,
        again_h=None if state == "locked" else 2 * math.pi / abs(spin - n) / 3600,
        distance_km=a / 1000,
        # Not −0 before anything has happened to a moon that turns too slowly.
        lift_km=2 * lost / path_l * a / 1000 + 0.0,
        give=give,
    )
