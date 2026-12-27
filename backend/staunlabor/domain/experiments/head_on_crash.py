"""Two cars head on, and the same car against a wall (the page ``headon``): is a crash at 50 each like a wall at 100?

* **Speeds.** The two meet on one line and go on as one wreck (a perfectly inelastic collision). Momentum is kept, so the wreck does
  ``V = (m₁v₁ − m₂v₂)/(m₁ + m₂)`` (L. Evans, *Traffic Safety*, 2004, chapter 4; English Wikipedia, "Inelastic collision"), and each
  car's speed changes by ``Δv₁ = m₂(v₁ + v₂)/(m₁ + m₂)``: the changes go as the other car's mass. Equal cars at equal speeds stand
  still where they met, as against a wall at their own speed, not at twice that.
* **Energy.** What goes into bending metal is ``½·μ·(v₁ + v₂)²`` with ``μ = m₁m₂/(m₁ + m₂)`` (Wikipedia).
* **Fronts.** Each front pushes back in proportion to how far it is crushed, ``F = k·x`` (assumed), with ``k`` in proportion to the
  car's mass (assumed: every car is crushed as far by a wall at the same speed). Then (derived) the place where the two touch moves on
  evenly at the wreck's speed, and seen from there each car runs into a standing wall at its own ``Δv``: its front takes ``½·m·Δv²``
  and is crushed by ``Δv/ω``, ``ω = √(k/m)``. For two equal cars this needs neither assumption, only that they are alike.
* **How stiff.** From one real test against a rigid wall: a 2025 Nissan Murano, 56.66 km/h, 447 mm of crush that stayed (NHTSA
  M20255204, as on the page ``airbag``).

Left out: any bounce, the road's friction (the wreck slides on unbraked), the driver's braking, a crash that is not straight or not over
the whole front, fronts that ride over or into one another, and the end of the crumple zone. Nothing here says what a person withstands.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

KMH = 3.6
#: The bounds: the masses of the reader's car and of what comes the other way, in kg; the two speeds and the one against the wall, km/h.
OWN_KG = (800.0, 3000.0)
OTHER_KG = (800.0, 12000.0)
OWN_KMH = (10.0, 100.0)
OTHER_KMH = (0.0, 100.0)
WALL_KMH = (1.0, 200.0)
#: The real test against a wall: the speed, and by how much the car was shorter afterwards.
TEST_KMH = 56.66
TEST_CRUSH_M = 0.447
#: ω = √(k/m) of every front, 1/s: crushed by TEST_CRUSH_M at TEST_KMH.
RATE_S = TEST_KMH / KMH / TEST_CRUSH_M


@dataclass(frozen=True)
class Setup:
    #: The reader's car, which comes from the left, and what comes the other way.
    own_kg: float = 1400.0
    other_kg: float = 1400.0
    own_kmh: float = 50.0
    #: Naught is a parked car.
    other_kmh: float = 50.0
    #: The second crash, to compare: the reader's car against a rigid wall.
    wall_kmh: float = 100.0

    def __post_init__(self) -> None:
        for value, (low, high), says in (
            (self.own_kg, OWN_KG, "your car weighs 800 to 3000 kg"),
            (self.other_kg, OTHER_KG, "the other one weighs 800 to 12000 kg"),
            (self.own_kmh, OWN_KMH, "your car does 10 to 100 km/h"),
            (self.other_kmh, OTHER_KMH, "the other one does 0 to 100 km/h"),
            (self.wall_kmh, WALL_KMH, "against the wall it is 1 to 200 km/h"),
        ):
            if not low <= value <= high:
                raise ValueError(says)


@dataclass(frozen=True)
class HeadonFigures:
    #: The wreck's speed, to the right above naught, and by how much each car's speed changes, km/h.
    wreck_kmh: float
    own_change_kmh: float
    other_change_kmh: float
    #: What each front takes up, and the reader's car against the wall, kJ.
    own_kj: float
    other_kj: float
    wall_kj: float
    #: How far each front is crushed, m.
    own_crush_m: float
    other_crush_m: float
    wall_crush_m: float
    #: The wall's energy over that of the crash with the other car, for the reader's car alone.
    times: float
    #: From the first touch to the end of the crush, s: the same for all.
    stop_s: float


@dataclass(frozen=True)
class Moment:
    """One instant, ``s`` after the touch (before it, below naught)."""

    #: Where the two touch or will touch, and where each front would end if it were whole, m to the right of the first touch.
    touch_m: float
    own_m: float
    other_m: float
    #: The same for the car against the wall, whose face is at naught.
    wall_m: float
    #: The speeds, to the right above naught, km/h.
    own_kmh: float
    other_kmh: float
    wall_kmh: float


def _energy_kj(kg: float, kmh: float) -> float:
    """``½·m·v²``."""
    return kg * (kmh / KMH) ** 2 / 2000


def figures(setup: Setup) -> HeadonFigures:
    """The page's numbers for both crashes."""
    s = setup
    total, closing = s.own_kg + s.other_kg, s.own_kmh + s.other_kmh
    own, other = s.other_kg * closing / total, s.own_kg * closing / total
    own_kj, wall_kj = _energy_kj(s.own_kg, own), _energy_kj(s.own_kg, s.wall_kmh)
    return HeadonFigures(
        wreck_kmh=(s.own_kg * s.own_kmh - s.other_kg * s.other_kmh) / total,
        own_change_kmh=own,
        other_change_kmh=other,
        own_kj=own_kj,
        other_kj=_energy_kj(s.other_kg, other),
        wall_kj=wall_kj,
        own_crush_m=own / KMH / RATE_S,
        other_crush_m=other / KMH / RATE_S,
        wall_crush_m=s.wall_kmh / KMH / RATE_S,
        times=wall_kj / own_kj,
        stop_s=math.pi / 2 / RATE_S,
    )


def moment(setup: Setup, seconds: float) -> Moment:
    """Where all three cars are ``seconds`` after the touch, and how fast."""
    if not math.isfinite(seconds):
        raise ValueError("a moment is a number of seconds")
    s = setup
    if seconds < 0:
        own, other, wall = (v / KMH * seconds for v in (s.own_kmh, -s.other_kmh, s.wall_kmh))
        return Moment(0.0, own, other, wall, s.own_kmh, -s.other_kmh, s.wall_kmh)
    f = figures(s)
    turn = min(math.pi / 2, RATE_S * seconds)
    crushed, left = math.sin(turn), math.cos(turn) if turn < math.pi / 2 else 0.0
    touch = f.wreck_kmh / KMH * seconds
    return Moment(
        touch_m=touch,
        own_m=touch + f.own_crush_m * crushed,
        other_m=touch - f.other_crush_m * crushed,
        wall_m=f.wall_crush_m * crushed,
        own_kmh=f.wreck_kmh + f.own_change_kmh * left,
        other_kmh=f.wreck_kmh - f.other_change_kmh * left,
        wall_kmh=s.wall_kmh * left,
    )
