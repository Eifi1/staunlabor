"""The balloon on the wall (the page ``clingballoon``): a rubbed balloon holds itself up by the charge it draws forth in the wall.

**The charge in the wall.** A charge ``q`` in front of a flat wall acts on itself as if an image of it stood as far behind the wall,
``K·q`` of the other sign, with ``K = 1`` for metal and ``K = (ε − 1)/(ε + 1)`` for a thick insulator (Wikipedia, "Method of image
charges", "Reflection in a dielectric planar interface"). ``EPSILON`` is that article's sister table ("Relative permittivity").

**The pull.** The rubbed spot is a disc of radius ``a`` with an even charge ``σ`` on each square metre, its image one as well. A wide
sheet's field is ``σ/2ε₀`` (Wikipedia, "Electric field"), so close to the wall each square metre is pulled with ``K·σ²/2ε₀``. The
balloon is round and leaves the wall: the spot stands off it by ``d`` in the mean, and only the share ``S(2d/a)`` of that pull
is left. ``S`` is the exact force between two even discs one behind the other, a sum over all pairs (derived, :func:`disc_share`);
that the bent spot is as good as a flat one at its mean distance is assumed.

**What holds the balloon up** (derived). It touches the wall at one place; its weight ``W`` pulls it down at a distance ``R`` from
there. So it rolls down a little, by the angle ``θ``, and its spot climbs ``R·θ`` above the place it touches. The pull
``F`` then turns it back: ``F·R·θ = W·R``, hence ``θ = W/F``. Rolling on, the spot also leaves the wall,
``d = (a²/2 + (Rθ)²)/2R``, and ``F`` falls: ``F·θ`` grows up to one angle and no further (:func:`tipping_angle`). A weight that asks
for more rolls the balloon off. Friction carries the weight as long as ``W ≤ μ·F``, that is ``θ ≤ μ``; past that it slides.

**The leak.** The charge is halved every ``half_life_min`` minutes. How long that is, no formula here says: Méndez Harper and others
(arXiv 2206.06848) saw charge stay for days on grains floating in dry air, for a day or less in damp air, and cite seconds to
hours for things that were clamped or tied. It is the visitor's to choose.

**What it leaves out.** The balloon's neck and its egg shape, rubber that clings to the wall by itself, a wall that conducts a
little (damp concrete comes close to metal), the charge outside the spot, draughts, air pressed denser inside the balloon, and the
patch where a real balloon is pressed flat on the wall, which hinders the rolling as well.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The electric constant, F/m (CODATA 2022), and standard gravity, m/s².
EPSILON_0 = 8.8541878188e-12
GRAVITY = 9.80665
#: The balloon's radius, m (assumed: a party balloon 28 cm across).
RADIUS_M = 0.14
#: The walls that are no metal, and their relative permittivity (Wikipedia, "Relative permittivity"; polystyrene is given as 2.4 to 2.7).
EPSILON = {"concrete": 4.5, "plastic": 2.55, "paper": 1.4}
WALLS = ("metal", *EPSILON)
#: The field at which air lets a spark through, V/m (Wikipedia, "Dielectric strength": 3 MV/m).
SPARK_V_M = 3e6

#: The bounds: the charge on a square metre, µC, the spot's radius, cm, the rubber's mass, g, the friction coefficient, the time
#: in which the charge is halved, min, and how many of those the page looks ahead.
DENSITY_UC = (1.0, 25.0)
SPOT_CM = (3.0, 8.0)
MASS_G = (1.5, 8.0)
FRICTION = (0.1, 1.0)
HALF_LIFE_MIN = (2.0, 120.0)
AHEAD = 2.0

#: Steps of the sum over the discs (even, Simpson), of the halvings down to the angle of rest, and of the golden sections down to
#: the tipping angle (to 1e-5 rad: further, rounding would decide).
DISC_STEPS = 120
SEARCH_STEPS = 50
TIP_STEPS = 24


@dataclass(frozen=True)
class Balloon:
    #: σ at the start, µC/m²; a, cm; the rubber's mass, g; μ; the half-life and the time since rubbing, min; the wall.
    density_uc: float = 20.0
    spot_cm: float = 7.0
    mass_g: float = 2.0
    friction: float = 0.6
    half_life_min: float = 30.0
    time_min: float = 0.0
    wall: str = "concrete"

    def __post_init__(self) -> None:
        if not DENSITY_UC[0] <= self.density_uc <= DENSITY_UC[1]:
            raise ValueError("the spot carries 1 to 25 microcoulombs on a square metre")
        if not SPOT_CM[0] <= self.spot_cm <= SPOT_CM[1]:
            raise ValueError("the spot's radius is 3 to 8 cm")
        if not MASS_G[0] <= self.mass_g <= MASS_G[1]:
            raise ValueError("the balloon weighs 1.5 to 8 g")
        if not FRICTION[0] <= self.friction <= FRICTION[1]:
            raise ValueError("the friction coefficient is 0.1 to 1")
        if not HALF_LIFE_MIN[0] <= self.half_life_min <= HALF_LIFE_MIN[1]:
            raise ValueError("the charge is halved in 2 to 120 minutes")
        if not 0 <= self.time_min <= AHEAD * self.half_life_min:
            raise ValueError("the page looks two half-lives ahead")
        if self.wall not in WALLS:
            raise ValueError("the wall is metal, concrete, plastic or paper")


def image_share(wall: str) -> float:
    """``K``: how much of the balloon's charge its image in the wall carries."""
    return 1.0 if wall == "metal" else (EPSILON[wall] - 1) / (EPSILON[wall] + 1)


def disc_share(apart: float) -> float:
    """``S``: the force between two even discs ``apart`` radii behind one another, as a share of what wide sheets would give.

    All pairs of points a sideways distance ``s = 2 sin β`` apart, as many as the two discs overlap when shifted by ``s``;
    ``β = (π/2)·v²`` crowds the steps where the discs are close.
    """
    total = 0.0
    for k in range(1, DISC_STEPS):
        v = k / DISC_STEPS
        beta = math.pi / 2 * v * v
        overlap = 1 - 2 / math.pi * (beta + math.sin(beta) * math.cos(beta))
        pairs = overlap * 2 * math.sin(2 * beta) / (4 * math.sin(beta) ** 2 + apart * apart) ** 1.5
        total += (4 if k % 2 else 2) * pairs * math.pi * v
    return apart * total / (3 * DISC_STEPS)


def pull_n(density_c: float, spot_m: float, gap_m: float, share: float) -> float:
    """``F = K·σ²/2ε₀·πa²·S(2d/a)``: the wall's pull on a spot ``gap_m`` away, N."""
    return share * density_c**2 / (2 * EPSILON_0) * math.pi * spot_m**2 * disc_share(2 * gap_m / spot_m)


def gap_m(spot_m: float, angle: float) -> float:
    """``d``: how far the round balloon's spot is off the wall in the mean, once it has rolled by ``angle`` (rad)."""
    return (spot_m**2 / 2 + (RADIUS_M * angle) ** 2) / (2 * RADIUS_M)


def righting(spot_m: float, angle: float) -> float:
    """``θ·S``: how strongly the pull turns the balloon back, up to a factor that no angle changes."""
    return angle * disc_share(2 * gap_m(spot_m, angle) / spot_m)


def tipping_angle(spot_m: float) -> float:
    """The angle, rad, at which the pull turns the balloon back most strongly; only the spot's size and the balloon's decide it."""
    golden = (math.sqrt(5) - 1) / 2
    low, high = 0.0, 1.0
    left, right = high - golden, low + golden
    at_left, at_right = righting(spot_m, left), righting(spot_m, right)
    for _ in range(TIP_STEPS):
        if at_left < at_right:
            low, left, at_left = left, right, at_right
            right = low + golden * (high - low)
            at_right = righting(spot_m, right)
        else:
            high, right, at_right = right, left, at_left
            left = high - golden * (high - low)
            at_left = righting(spot_m, left)
    return (low + high) / 2


def lasts_min(balloon: Balloon, angle: float) -> float:
    """When the leaking charge has let the balloon roll to ``angle`` (rad), min after rubbing; below naught: never held so little."""
    spot = balloon.spot_cm / 100
    pull = pull_n(balloon.density_uc * 1e-6, spot, gap_m(spot, angle), image_share(balloon.wall))
    # F goes with σ², and σ is halved every half-life: F(t) = F(0)·4^(−t/T) at the same angle.
    return balloon.half_life_min * math.log(pull * angle / (balloon.mass_g / 1000 * GRAVITY), 4)


def rest_angle(balloon: Balloon, last: float) -> float:
    """The angle at which pull and weight balance at the balloon's time, rad, halved down to; ``last`` if none does."""
    low, high = 0.0, last
    for _ in range(SEARCH_STEPS):
        middle = (low + high) / 2
        if lasts_min(balloon, middle) < balloon.time_min:
            low = middle
        else:
            high = middle
    return high


@dataclass(frozen=True)
class ClingFigures:
    #: K, and the charge left: on a square metre, µC, and in all, nC.
    image_share: float
    density_uc: float
    charge_nc: float
    #: K·σ²/2ε₀, Pa, the share of it left by the gap, and the pull and the weight, mN.
    pressure_pa: float
    gap_share: float
    pull_mn: float
    weight_mn: float
    #: How far it has rolled and at what angle it falls, degrees.
    angle_deg: float
    last_deg: float
    #: Whether it hangs, how long it does from the rubbing on, min, whether it ends by sliding, and the weakest pull that holds, mN.
    holds: bool
    lasts_min: float
    slides: bool
    least_mn: float
    #: The charge on a square metre at which the air before this wall would spark, µC.
    spark_uc: float


def figures(balloon: Balloon) -> ClingFigures:
    """The page's numbers for one balloon at one time."""
    share = image_share(balloon.wall)
    spot = balloon.spot_cm / 100
    density = balloon.density_uc * 0.5 ** (balloon.time_min / balloon.half_life_min)
    tip = tipping_angle(spot)
    last = min(balloon.friction, tip)
    lasts = max(0.0, lasts_min(balloon, last))
    angle = rest_angle(balloon, last)
    gap = gap_m(spot, angle)
    weight = balloon.mass_g * GRAVITY
    return ClingFigures(
        image_share=share,
        density_uc=density,
        charge_nc=density * math.pi * spot**2 * 1000,
        pressure_pa=share * (density * 1e-6) ** 2 / (2 * EPSILON_0),
        gap_share=disc_share(2 * gap / spot),
        pull_mn=1000 * pull_n(density * 1e-6, spot, gap, share),
        weight_mn=weight,
        angle_deg=math.degrees(angle),
        last_deg=math.degrees(last),
        holds=balloon.time_min < lasts,
        lasts_min=lasts,
        slides=balloon.friction < tip,
        least_mn=weight / last,
        # Between balloon and wall the fields of the charge and of its image add up: (1 + K)·σ/2ε₀.
        spark_uc=2 * EPSILON_0 * SPARK_V_M / (1 + share) * 1e6,
    )
