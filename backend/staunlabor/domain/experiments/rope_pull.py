"""Two on the ice and a rope (the page ``tugofwar``): two people hold one rope, one
of them hauls it in, and which of the two slides, how fast, and where they meet.

**The one idea.** A rope that weighs next to nothing pulls on both its ends equally
hard, whoever hauls ("the forces exerted ... are always equal in magnitude but
opposite in direction", OpenStax, *University Physics* 1, §5.5). So on smooth ice
nobody can pull the other without being pulled: with ``F`` on both, ``m₁·a₁ = m₂·a₂ =
F``, the ways gone are inverse to the masses, and the two meet in their common centre
of mass, which no force between them can move (English Wikipedia, "Center of mass":
"for any system not subjected to external forces ... the center of mass will move with
constant velocity"; here that velocity is naught).

**Who pays.** Only a hand that draws rope in does work, ``F`` times the rope drawn
(:func:`figures`, ``work_*``). On smooth ice all of it becomes motion, and the lighter
gets the larger share, ``E₁/E₂ = m₂/m₁``, also when the heavier one does all the hauling.

**The feet.** The ground is what can hold somebody back. Up to ``μ_s·m·g`` it holds a
person altogether; beyond, he slides and it still brakes with ``μ_k·m·g`` (OpenStax,
§6.2, whose table 6.1 the :data:`FLOORS` are, "approximate" values). These forces come
from outside, so they do move the centre of mass, and a tug of war is won by them:
"Wer auf den Erdboden die größere Kraft ausübt ..., wird gewinnen" (German Wikipedia,
"Actio und Reactio").

Each is a point where the hands hold the rope, the pull is the same from first to last
and level, and both start from rest: so each gathers speed evenly, and all is in closed
form until they meet.

**What it leaves out.** The rope's weight and stretch, the air, a pull in jerks, a pull
aslant (which would press the feet harder or lighter to the ground), falling over, and
steps: in a real tug of war the winners walk backwards, and to make the others lose
their balance is "a key factor" (DeStefano et al., *European Journal of Physics*, 2020).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: What the feet stand on: how firmly it holds (μ_s) and how much it still brakes one who slides (μ_k).
FLOORS: dict[str, tuple[float, float]] = {
    "smooth": (0.0, 0.0),
    "skates": (0.04, 0.02),
    "shoes_ice": (0.1, 0.05),
    "wood": (0.9, 0.7),
}
#: The share of the rope each hauls in: the left person's and the right one's.
HAULERS: dict[str, tuple[float, float]] = {"left": (1.0, 0.0), "both": (0.5, 0.5), "right": (0.0, 1.0)}
#: The bounds: a person's mass, kg; the rope between the two, m; the pull, N.
MASSES_KG = (30.0, 120.0)
GAPS_M = (2.0, 20.0)
PULLS_N = (1.0, 1100.0)


@dataclass(frozen=True)
class Setup:
    left_kg: float = 40.0
    right_kg: float = 80.0
    #: The rope between the two at the start, m, and the pull in it, N.
    gap_m: float = 9.0
    pull_n: float = 40.0
    #: Who draws rope in; whoever does not only holds on.
    hauler: str = "left"
    floor_left: str = "smooth"
    floor_right: str = "smooth"

    def __post_init__(self) -> None:
        for mass in (self.left_kg, self.right_kg):
            if not (math.isfinite(mass) and MASSES_KG[0] <= mass <= MASSES_KG[1]):
                raise ValueError("a person weighs 30 to 120 kg")
        if not (math.isfinite(self.gap_m) and GAPS_M[0] <= self.gap_m <= GAPS_M[1]):
            raise ValueError("the rope between the two is 2 to 20 m long")
        if not (math.isfinite(self.pull_n) and PULLS_N[0] <= self.pull_n <= PULLS_N[1]):
            raise ValueError("the pull is 1 to 1100 newtons")
        if self.hauler not in HAULERS:
            raise ValueError(f"the rope is hauled in by one of {', '.join(HAULERS)}")
        for floor in (self.floor_left, self.floor_right):
            if floor not in FLOORS:
                raise ValueError(f"the ground is one of {', '.join(FLOORS)}")


def hold_n(mass_kg: float, floor: str) -> float:
    """``μ_s·m·g``: the strongest pull the ground can hold this person against."""
    return FLOORS[floor][0] * mass_kg * G


def acceleration(mass_kg: float, floor: str, pull_n: float) -> float:
    """``(F − μ_k·m·g)/m``: how fast the pull makes this person gather speed; naught while the feet hold."""
    if pull_n <= hold_n(mass_kg, floor):
        return 0.0
    return pull_n / mass_kg - FLOORS[floor][1] * G


@dataclass(frozen=True)
class PullFigures:
    #: How fast each gathers speed towards the other, m/s²; naught: the feet hold.
    accel_left: float
    accel_right: float
    #: The strongest pull each one's feet hold against, N, and the lesser of the two.
    hold_left_n: float
    hold_right_n: float
    slips_n: float
    #: The common centre of mass at the start, m from the left person.
    center_m: float
    #: When they meet and where, m from the left person's start; None: neither slides.
    meet_s: float | None
    meet_m: float | None
    #: As they meet: the ways gone, the speeds, the energies of motion, J.
    path_left_m: float
    path_right_m: float
    speed_left: float
    speed_right: float
    energy_left_j: float
    energy_right_j: float
    #: The work of each one's hands, and what of it rubbing has turned into heat, J.
    work_left_j: float
    work_right_j: float
    heat_j: float


def figures(s: Setup) -> PullFigures:
    """The page's numbers for one pull, from the start until the two meet."""
    left = acceleration(s.left_kg, s.floor_left, s.pull_n)
    right = acceleration(s.right_kg, s.floor_right, s.pull_n)
    closing = left + right
    meet_s = math.sqrt(2 * s.gap_m / closing) if closing > 0 else None
    t = meet_s or 0.0
    path_left, path_right = left * t**2 / 2, right * t**2 / 2
    work = s.pull_n * (path_left + path_right)
    energy_left = s.left_kg * (left * t) ** 2 / 2
    energy_right = s.right_kg * (right * t) ** 2 / 2
    share_left, share_right = HAULERS[s.hauler]
    hold_left, hold_right = hold_n(s.left_kg, s.floor_left), hold_n(s.right_kg, s.floor_right)
    rubbing = FLOORS[s.floor_left][1] * s.left_kg * path_left + FLOORS[s.floor_right][1] * s.right_kg * path_right
    return PullFigures(
        accel_left=left,
        accel_right=right,
        hold_left_n=hold_left,
        hold_right_n=hold_right,
        slips_n=min(hold_left, hold_right),
        center_m=s.gap_m * s.right_kg / (s.left_kg + s.right_kg),
        meet_s=meet_s,
        meet_m=None if meet_s is None else path_left,
        path_left_m=path_left,
        path_right_m=path_right,
        speed_left=left * t,
        speed_right=right * t,
        energy_left_j=energy_left,
        energy_right_j=energy_right,
        work_left_j=share_left * work,
        work_right_j=share_right * work,
        heat_j=rubbing * G,
    )


def places(s: Setup, seconds: float) -> tuple[float, float, float]:
    """Where the left person, the right one and their common centre of mass are after ``seconds``,
    m from the left person's start; once they have met, they stay."""
    if not (math.isfinite(seconds) and seconds >= 0):
        raise ValueError("the time since the start is naught or more")
    shown = figures(s)
    t = min(seconds, shown.meet_s or 0.0)
    left = shown.accel_left * t**2 / 2
    right = s.gap_m - shown.accel_right * t**2 / 2
    return left, right, (s.left_kg * left + s.right_kg * right) / (s.left_kg + s.right_kg)
