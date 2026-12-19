"""The rope round the bollard: a few turns of rope round a post, and one hand
holds what pulls hundreds of times harder.

A boat pulls at its line; the line is wound round a bollard, and a hand holds
its other end. Without a turn the hand would have to pull as hard as the boat;
with each turn it needs a fixed share less, so three turns of a climbing rope
on steel let 200 N hold 20 kN.

**The capstan equation** (:func:`hold_n`, :func:`haul_n`). Where the rope lies on
the post, a short piece bent through ``dθ`` presses on it with ``T·dθ`` (the two
tensions at its ends meet at that angle), and friction can hold back at most
``μ`` times that press along the rope: ``dT = μ·T·dθ``. So along the wound part
the tension changes at most by a fixed share per radian, and over the whole
angle ``φ`` (``2π`` a turn) by the factor ``e^(μφ)``: the hand holds the load
at rest as long as ``e^(−μφ) ≤ T_hand/T_load ≤ e^(μφ)`` (Wikipedia, "Capstan
equation", its derivation and its "generalized form"; Euler, *Remarques sur
l'effet du frottement dans l'équilibre*, Mémoires de l'académie des sciences de
Berlin 18 for 1762, printed 1769, pp. 265–278, §§ 7–9, read 16 March 1758).
The post's radius drops out: a thicker post spreads the same friction over a
longer rope, and the press ``T/r`` on it is smaller (:func:`figures`'s
``press_n_cm``).

**Holding and hauling.** Below ``T_load·e^(−μφ)`` the load pulls the rope round
the post towards itself; above ``T_load·e^(μφ)`` the hand pulls the load in,
round a post that does not turn (Euler §5, §11: holding takes less, raising
more). Between the two the post holds whatever the hand does, and how the
tension falls along the rope is not fixed by the forces alone (Euler §3,
"indéterminée"). The model draws it as when the load comes on last: from the
load's end the tension falls by ``e^(−μθ)`` until it is the hand's, and the turns
nearer the hand lie idle (:func:`tension_n`).

**Static and sliding friction** (:func:`motion`). A rope at rest holds with the
static coefficient ``μs``; once it runs, the sliding coefficient ``μk`` is
smaller, so a running rope is stopped only by ``T_load·e^(−μk·φ)``, more than it
took to hold it. The motion remembers: at rest it starts out below the holding
force, running out it stops at the catching force; hauling in likewise.

**The pairs** (:data:`PAIRS`). Euler's own ``λ = 1/3``, "comme il arrive
ordinairement" (§13). A climbing rope on steel: Kane (*Arboriculture & Urban
Forestry* 33 (1), 31–42, 2007, Table 2) measured twelve on steel rings at
0.23 to 0.29 static, 0.22 to 0.27 sliding; the page takes 0.25 and 0.23. A
steel wire on a steel bollard: German Wikipedia's "Euler-Eytelwein-Formel",
``μ_H ≈ 0,15``. A mooring line of HMPE fibre on steel: Samson's technical
bulletin "Coefficient of Friction" (2019), 0.07 to 0.13, AmSteel-Blue's 0.10.
Where no sliding value is measured, Kane's "mean kinetic friction coefficient
value was 93% of the mean value for static friction coefficient", for wire
ropes the "90% value reported ... (Nabijou and Hobbs 1995)" he quotes.

**What it leaves out.** The rope's own weight (Euler's §§ 15–24: a heavy rope
on enough turns holds the load by itself); its stretch and its stiffness, which
change the force ratio for a stiff line on a thin post (Grandgeorge, Sano and
Reis, *J. Mech. Phys. Solids* 164, 104885, 2022, after Stuart 1961 and Jung et
al.); the rope crossing itself on the post (riding turns); friction that
changes with the load and the speed; how fast a running rope goes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: One turn of rope round the post, in radians.
TURN_RAD = 2 * math.pi
#: Standard gravity: a force as the weight of a mass.
G0 = 9.80665

#: Sliding over static friction where only the static value is measured: Kane's
#: mean for climbing ropes, and for wire ropes the value he quotes.
FIBRE_KINETIC = 0.93
WIRE_KINETIC = 0.90

Pair = Literal["euler", "climbing", "wire", "hmpe"]
#: Each pair's static and sliding coefficient (see the module's docstring).
PAIRS: dict[str, tuple[float, float]] = {
    "euler": (1 / 3, FIBRE_KINETIC / 3),
    "climbing": (0.25, 0.23),
    "wire": (0.15, 0.15 * WIRE_KINETIC),
    "hmpe": (0.10, 0.10 * FIBRE_KINETIC),
}

#: Whether the rope rests on the post, runs out towards the load, or is hauled in.
Motion = Literal["rest", "out", "in"]
MOTIONS: tuple[str, ...] = ("rest", "out", "in")

#: The most turns the engine winds, and the step the page winds them in.
MOST_TURNS = 10.0
STEP_TURNS = 0.25
#: The page's start: a climbing rope on steel, one turn, a boat pulling 20 kN, a hand 200 N.
START_PAIR: Pair = "climbing"


@dataclass(frozen=True)
class Bollard:
    #: φ/2π: how many turns the rope lies round the post.
    turns: float = 1.0
    #: μs and μk: the static and the sliding coefficient of rope on post.
    mu_static: float = 0.25
    mu_kinetic: float = 0.23
    #: What pulls at the rope's one end (the boat) and at the other (the hand), N.
    load_n: float = 20_000.0
    hand_n: float = 200.0
    #: r: the post's radius; it changes the press on the post, not the hold.
    radius_m: float = 0.15

    def __post_init__(self) -> None:
        if not (math.isfinite(self.turns) and 0 <= self.turns <= MOST_TURNS):
            raise ValueError(f"the rope lies naught to {MOST_TURNS:g} turns round the post")
        if not (math.isfinite(self.mu_static) and 0.01 <= self.mu_static <= 1):
            raise ValueError("the static coefficient is 0.01 to 1")
        if not (math.isfinite(self.mu_kinetic) and 0 < self.mu_kinetic <= self.mu_static):
            raise ValueError("the sliding coefficient is above naught and at most the static one")
        for force in (self.load_n, self.hand_n):
            if not (math.isfinite(force) and 1e-3 <= force <= 1e10):
                raise ValueError("a pull is 1 mN to 10 GN")
        if not (math.isfinite(self.radius_m) and 0.005 <= self.radius_m <= 1):
            raise ValueError("the post's radius is 5 mm to 1 m")


def _motion(moving: str) -> None:
    if moving not in MOTIONS:
        raise ValueError("the rope rests, runs out or is hauled in")


def angle_rad(b: Bollard) -> float:
    """``φ = 2π·n``: the angle the rope lies round the post."""
    return TURN_RAD * b.turns


def per_turn(mu: float) -> float:
    """``e^(2πμ)``: what one more turn multiplies the hold by."""
    return math.exp(TURN_RAD * mu)


def hold_n(b: Bollard) -> float:
    """``T_load·e^(−μs·φ)``: the least pull of the hand that holds the load at rest."""
    return b.load_n * math.exp(-b.mu_static * angle_rad(b))


def catch_n(b: Bollard) -> float:
    """``T_load·e^(−μk·φ)``: the least pull that stops the rope once it runs out."""
    return b.load_n * math.exp(-b.mu_kinetic * angle_rad(b))


def haul_n(b: Bollard) -> float:
    """``T_load·e^(μs·φ)``: the pull that starts hauling the load in round the post."""
    return b.load_n * math.exp(b.mu_static * angle_rad(b))


def keep_n(b: Bollard) -> float:
    """``T_load·e^(μk·φ)``: the pull it takes to keep hauling once the rope moves."""
    return b.load_n * math.exp(b.mu_kinetic * angle_rad(b))


def turns_to(load_n: float, hand_n: float, mu: float) -> float:
    """``n = ln(T_load/T_hand)/(2πμ)``: the turns at which ``hand_n`` just holds
    ``load_n``; naught where the hand pulls as hard as the load or harder."""
    if not (math.isfinite(load_n) and math.isfinite(hand_n) and load_n > 0 and hand_n > 0):
        raise ValueError("both pulls are above naught")
    if not (math.isfinite(mu) and mu > 0):
        raise ValueError("a coefficient is above naught")
    return max(0.0, math.log(load_n / hand_n) / (TURN_RAD * mu))


def motion(b: Bollard, before: str) -> Motion:
    """Where the rope goes now, from where it went: running out it stops only at
    the catching pull, hauled in it stops below the keeping pull; at rest it
    starts out below the holding pull and in above the hauling pull. Equal holds."""
    _motion(before)
    if before == "out" and b.hand_n < catch_n(b):
        return "out"
    if before == "in" and b.hand_n > keep_n(b):
        return "in"
    if b.hand_n < hold_n(b):
        return "out"
    if b.hand_n > haul_n(b):
        return "in"
    return "rest"


def tension_n(b: Bollard, moving: str, theta: float) -> float:
    """The rope's tension ``theta`` radians round the post from the load's end.
    At rest as when the load came on last: from the load's end it falls by
    ``e^(−μs·θ)`` to the hand's pull (or from the hand's end to the load's, where
    the hand pulls harder). Running out it rises from the hand's end by
    ``e^(μk·…)``, hauled in from the load's end."""
    _motion(moving)
    phi = angle_rad(b)
    if not (math.isfinite(theta) and 0 <= theta <= phi):
        raise ValueError("a point on the rope lies between its two ends on the post")
    if moving == "out":
        return b.hand_n * math.exp(b.mu_kinetic * (phi - theta))
    if moving == "in":
        return b.load_n * math.exp(b.mu_kinetic * theta)
    falling = b.load_n * math.exp(-b.mu_static * theta)
    rising = b.hand_n * math.exp(-b.mu_static * (phi - theta))
    return max(min(b.load_n, b.hand_n), falling, rising)


def enough_turns(b: Bollard, moving: str) -> float | None:
    """The fewest turns, in the page's quarter turns, at which the hand holds the
    load: the static coefficient at rest, the sliding one while the rope runs
    out. ``None`` where the hand pulls as hard as the load or harder (no turn is
    needed to hold), or where it takes more than the most turns."""
    _motion(moving)
    if b.load_n <= b.hand_n:
        return None
    mu = b.mu_kinetic if moving == "out" else b.mu_static
    n = math.ceil(turns_to(b.load_n, b.hand_n, mu) / STEP_TURNS) * STEP_TURNS
    return n if n <= MOST_TURNS else None


@dataclass(frozen=True)
class CapstanFigures:
    #: Where the rope goes now (:func:`motion`).
    moving: Motion
    #: φ, what one turn multiplies by, ``e^(μs·φ)`` and its inverse, the hold's share.
    angle_rad: float
    per_turn: float
    factor: float
    share: float
    #: The least pull that holds, the one that stops a running rope, the one that hauls in.
    hold_n: float
    catch_n: float
    haul_n: float
    #: The turns at which the hand just holds at rest, and just stops a running rope.
    turns_hold: float
    turns_catch: float
    #: The quarter turns the page's "just enough" winds; None where none or too many.
    enough_turns: float | None
    #: The rope's tension where it meets the post on the load's side and on the hand's.
    load_end_n: float
    hand_end_n: float
    #: What the post takes along the rope: the difference of the two.
    friction_n: float
    #: ``T/r`` at the more tense end: how hard the rope presses on a centimetre of post.
    press_n_cm: float
    #: The hand's pull as the weight of kilograms, the load's as tonnes.
    hand_kg: float
    load_t: float


def figures(b: Bollard, before: str) -> CapstanFigures:
    """The page's numbers for ``b``, the rope having gone ``before``."""
    moving = motion(b, before)
    phi = angle_rad(b)
    load_end, hand_end = tension_n(b, moving, 0.0), tension_n(b, moving, phi)
    return CapstanFigures(
        moving=moving,
        angle_rad=phi,
        per_turn=per_turn(b.mu_static),
        factor=math.exp(b.mu_static * phi),
        share=math.exp(-b.mu_static * phi),
        hold_n=hold_n(b),
        catch_n=catch_n(b),
        haul_n=haul_n(b),
        turns_hold=turns_to(b.load_n, b.hand_n, b.mu_static),
        turns_catch=turns_to(b.load_n, b.hand_n, b.mu_kinetic),
        enough_turns=enough_turns(b, moving),
        load_end_n=load_end,
        hand_end_n=hand_end,
        friction_n=abs(load_end - hand_end),
        press_n_cm=max(load_end, hand_end) / (b.radius_m * 100),
        hand_kg=b.hand_n / G0,
        load_t=b.load_n / G0 / 1000,
    )
