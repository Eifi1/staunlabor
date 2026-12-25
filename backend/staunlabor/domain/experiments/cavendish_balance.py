"""Weighing the Earth (the page ``weighearth``): two lead balls draw two small ones on a hanging arm aside by a few
millimetres, and from that follow Newton's constant and the Earth's density and mass.

**The exhibit** is Henry Cavendish's balance as he describes it (*Experiments to determine the Density of the Earth*,
Phil. Trans. R. Soc. 88, 469-526, 1798, doi:10.1098/rstl.1798.0022, read from the scan): an arm on a slender wire, a lead
ball of 11 262 grains (0.73 kg) at each end, their centres 73.3 inches apart; two lead weights of 2 439 000 grains (158 kg)
whose centres come to 8.85 inches from the middle line of the case; ivory scales with twenty divisions an inch, 38.3 inches
from the middle. A ball has at most 0.75 inch to either side before the case.

**The model.** A ball's way aside ``s`` obeys ``s'' = pull(s) + push/m - 2*alpha*s' - (2*pi/T)**2 * s``. The pull is
Newton's: the near lead ball's ``G*M/(r - s)**2``, less the far one's small part the other way, ``G*M*(r + s)/((r + s)**2
+ L**2)**1.5``. ``T`` is the time of a whole swing with the lead balls away; it stands for the wire's stiffness, ``kappa =
(2*pi/T)**2 * m*L**2/2`` (Wikipedia, "Torsion spring", "Cavendish experiment"). ``push`` is a steady draught, the same force
on each ball in the same turning sense. The swings die away as in the example of Cavendish's page 475, where seven swings
in a row shrink from 5.1 to 3.2 divisions: 0.925 from one to the next. Integrated by classical Runge-Kutta, 192 steps in a
swing; a ball that meets the case stops there.

**The reading** (:func:`run`) is his: "the mean between the first and third of these points", and then the mean of that and
the second, of three turning points in a row. **The weighing** (:func:`weigh`) turns the balance's equation round for ``G``;
from both sides the steady push drops out exactly. Then ``rho = 3*g/(4*pi*R*G)`` and ``M = g*R**2/G``.

**His "time of vibration" is half a swing.** He counts from one extreme to the other (six vibrations in 41'59", p. 476) and
compares with the pendulum of 39.14 inches that beats seconds, whose whole swing takes two. His wires' whole swings were so
about 14 and 29 minutes; Wikipedia's "period" of 7.5 and 15 minutes is the half swing, and with it ``G`` would come out four
times too large.

**What it leaves out**, each with his own figure: the arm, which must be swung too (3.5 %) and is pulled too (3.4 %); the
rods that carried the weights (0.8 %); that the weights stood not exactly opposite the balls (2.2 %). Together they make the
pull aside 3.7 % smaller than here. Also the case's own attraction, and that a draught is never quite steady: lead warmer
than the air draws the arm along with it, which no change of sides removes. ``g`` is the standard value and the Earth a ball
of 6371 km, without its turning and its bulge.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Newton's constant (CODATA), standard gravity, the Earth's mean radius.
G_M3_KG_S2 = 6.6743e-11
G0 = 9.80665
EARTH_M = 6_371_000.0

#: Cavendish's small ball, 11 262 grains, and the distance between the two, 73.3 inches.
BALL_KG = 11_262 * 6.479891e-5
ARM_M = 73.3 * 0.0254
#: How far a ball can go to either side before it meets the case, 0.75 inch.
CASE_MM = 19.05
#: What is left of a swing at the next, the other way: (3.2/5.1)^(1/6) in his example.
SWING_LEFT = 0.925

#: The bounds of what is set: lead (kg), its distance (cm), a whole swing (min), the push (nN).
LEADS_KG = (10.0, 160.0)
GAPS_CM = (20.0, 50.0)
SWINGS_MIN = (5.0, 30.0)
PUSHES_NN = (-100.0, 100.0)

#: How long a run is, in swings, its kept moments and its steps in a swing.
RUN_SWINGS = 4
KEPT = 48
STEPS = 192

#: His corrected readings with a corrected or uncorrected time beside them (p. 520, experiments 1 to 4 and 6 to 8): the time
#: of a vibration, half a swing, in seconds, and the way from the midway to a near position in divisions.
READINGS = (
    (895, 13.17),
    (882, 14.14),
    (879, 13.56),
    (894, 13.28),
    (414, 2.95),
    (417, 2.9),
    (417, 3.03),
    (417, 3.0),
)
#: A division, a twentieth of an inch at 38.3 inches from the middle, as a way of the ball at 36.65 inches, in mm.
DIVISION_MM = 25.4 / 20 * 36.65 / 38.3


@dataclass(frozen=True)
class Balance:
    #: The mass of each large lead ball.
    lead_kg: float = 158.0
    #: From its centre to the small ball's place when nothing pulls.
    gap_cm: float = 22.5
    #: A whole swing, there and back, with the lead balls away.
    swing_min: float = 13.9
    #: The steady push of a draught on each small ball, billionths of a newton, turning the arm the way of side 1.
    push_nn: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.lead_kg, LEADS_KG, "a lead ball of 10 to 160 kg"),
            (self.gap_cm, GAPS_CM, "a distance of 20 to 50 cm"),
            (self.swing_min, SWINGS_MIN, "a swing of 5 to 30 minutes"),
            (self.push_nn, PUSHES_NN, "a push of at most 100 nN"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the balance has {what}")


def _side(side: int) -> None:
    if side not in (-1, 0, 1):
        raise ValueError("the lead stands on side -1 or 1, or at 0 crosswise")


def _omega2(balance: Balance) -> float:
    return (2 * math.pi / (60 * balance.swing_min)) ** 2


def _reach(balance: Balance, toward_m: float) -> float:
    """The pull on a ball ``toward_m`` nearer to its lead, for ``G*M = 1``: the near lead less the far one."""
    near = balance.gap_cm / 100 - toward_m
    far = balance.gap_cm / 100 + toward_m
    return 1 / near**2 - far / (far * far + ARM_M * ARM_M) ** 1.5


def _push(balance: Balance, side: int, s: float) -> float:
    """What drives a ball aside, lead and draught, as an acceleration (m/s2)."""
    steady = balance.push_nn * 1e-9 / BALL_KG
    return steady + side * G_M3_KG_S2 * balance.lead_kg * _reach(balance, side * s) if side else steady


def rest_mm(balance: Balance, side: int) -> float | None:
    """Where the arm comes to rest, in mm at a ball; None where it is held only by the case."""
    _side(side)
    w2 = _omega2(balance)
    if side == 0:
        return 1000 * _push(balance, 0, 0.0) / w2
    wall = CASE_MM / 1000

    def left(u: float) -> float:
        return side * _push(balance, side, side * u) - w2 * u

    if left(-wall) <= 0:
        return None
    low, high = -wall, -wall
    for k in range(1, 201):
        high = wall * (k / 100 - 1)
        if left(high) <= 0:
            break
        low = high
    else:
        return None
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if left(middle) > 0 else (low, middle)
    return side * (low + high) * 500


@dataclass(frozen=True)
class Run:
    #: Where the ball is (mm) and how fast it goes (mm/s), ``KEPT`` moments in a swing.
    s_mm: list[float]
    v_mm_s: list[float]
    #: Its turning points since it last met the case: the time (s) and the place (mm).
    turns: list[tuple[float, float]]
    #: The place of rest read from the first three of them; None without three.
    reading_mm: float | None


def run(balance: Balance, side: int, s_mm: float, v_mm_s: float) -> Run:
    """The arm for ``RUN_SWINGS`` swings after the lead was brought to ``side``."""
    _side(side)
    if not (math.isfinite(s_mm) and abs(s_mm) <= CASE_MM and math.isfinite(v_mm_s) and abs(v_mm_s) <= 1):
        raise ValueError("the arm starts inside the case, slower than 1 mm/s")
    period = 60 * balance.swing_min
    w2, h = _omega2(balance), period / STEPS
    drag = -4 * math.log(SWING_LEFT) / period
    wall = CASE_MM / 1000

    def speeding(s: float, v: float) -> float:
        return _push(balance, side, s) - w2 * s - drag * v

    s, v = s_mm / 1000, v_mm_s / 1000
    places, speeds = [s_mm], [v_mm_s]
    turns: list[tuple[float, float]] = []
    for k in range(RUN_SWINGS * STEPS):
        a1 = speeding(s, v)
        a2 = speeding(s + h / 2 * v, v + h / 2 * a1)
        a3 = speeding(s + h / 2 * v + h * h / 4 * a1, v + h / 2 * a2)
        a4 = speeding(s + h * v + h * h / 2 * a2, v + h * a3)
        s1 = s + h * v + h * h / 6 * (a1 + a2 + a3)
        v1 = v + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        if abs(s1) >= wall:
            s1, v1, turns = math.copysign(wall, s1), 0.0, []
        elif v * v1 < 0:
            part = v / (v - v1)
            turns.append(((k + part) * h, 1000 * (s + part * h * v / 2)))
        s, v = s1, v1
        if (k + 1) % (STEPS // KEPT) == 0:
            places.append(1000 * s)
            speeds.append(1000 * v)
    reading = ((turns[0][1] + turns[2][1]) / 2 + turns[1][1]) / 2 if len(turns) >= 3 else None
    return Run(places, speeds, turns, reading)


@dataclass(frozen=True)
class Weighing:
    #: Newton's constant, the Earth's density (g/cm3) and its mass (kg).
    g_m3_kg_s2: float
    density_g_cm3: float
    earth_kg: float


def _earth(constant: float) -> Weighing:
    density = 3 * G0 / (4 * math.pi * EARTH_M * constant)
    return Weighing(constant, density / 1000, G0 * EARTH_M**2 / constant)


def weigh(balance: Balance, below_mm: float | None, above_mm: float | None) -> Weighing | None:
    """The Earth from the places of rest with the lead on side -1 and on side 1, or from one of them alone, which takes the
    arm for one that rests at 0 without the lead. None where the reading goes the wrong way."""
    way = pull = 0.0
    for side, place in ((-1, below_mm), (1, above_mm)):
        if place is None:
            continue
        if not (math.isfinite(place) and abs(place) <= CASE_MM):
            raise ValueError("a reading lies inside the case")
        way += side * place / 1000
        pull += _reach(balance, side * place / 1000)
    return _earth(_omega2(balance) * way / (balance.lead_kg * pull)) if way > 0 else None


@dataclass(frozen=True)
class BalanceFigures:
    #: The lead's pull on a ball at its place, in billionths of a newton, and how many million times its weight is more.
    pull_nn: float
    weight_millions: float
    #: The wire's stiffness, millionths of a newton metre a radian.
    wire_unm_rad: float
    #: How far the lead draws the ball aside if the pull did not grow on the way (mm).
    aside_mm: float
    #: The share of the pull the far lead ball takes away.
    far_share: float
    #: The Earth as G gives it.
    earth: Weighing


def aside_mm(balance: Balance) -> float:
    """``G*M/r**2 * (T/(2*pi))**2``, less the far lead's part: the way aside for a pull that does not grow, in mm."""
    return 1000 * G_M3_KG_S2 * balance.lead_kg * _reach(balance, 0.0) / _omega2(balance)


def his_points() -> list[tuple[float, float]]:
    """Cavendish's corrected readings: a whole swing (min) and the way aside (mm)."""
    return [(2 * half / 60, divisions * DIVISION_MM) for half, divisions in READINGS]


def figures(balance: Balance) -> BalanceFigures:
    reach = _reach(balance, 0.0)
    pull = G_M3_KG_S2 * balance.lead_kg * BALL_KG * reach
    return BalanceFigures(
        pull_nn=pull * 1e9,
        weight_millions=BALL_KG * G0 / pull / 1e6,
        wire_unm_rad=_omega2(balance) * BALL_KG * ARM_M**2 / 2 * 1e6,
        aside_mm=aside_mm(balance),
        far_share=1 - reach * (balance.gap_cm / 100) ** 2,
        earth=_earth(G_M3_KG_S2),
    )
