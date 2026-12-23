"""The gold leaf and the alphas: why nearly all fly through, why one in many
thousands comes back, and how small the thing inside the atom must be for that.

The exhibit (the page ``goldfoil``) shoots alpha particles, helium nuclei of a few
million electronvolts, at a leaf of gold, silver or copper. Geiger and Marsden found
in 1909 that a few come back; Rutherford explained it in 1911 (Phil. Mag. 21:669) by
a single encounter with a tiny, strongly charged centre; Geiger and Marsden tested his
law angle by angle in 1913 (Phil. Mag. 25:604). The papers were read in transcriptions
at chemteam.info. The page's own question is the converse: how small must the ball be
in which the atom's positive charge sits, so that any shot comes back at all?

**The push.** The alpha (charge 2e) and the atom's positive charge (Ze) repel each
other by Coulomb's law; the charge fills a ball of radius ``S`` evenly. Outside it the
push is that of a point, ``2Ze²/(4πε₀r²)``; inside it falls evenly to naught at the
middle (the shell theorem). ``S`` is the nucleus' radius ``1.25 fm·A^(1/3)`` (Wikipedia,
"Atomic nucleus"), the whole atom's (the metal's radius; Thomson's atom of 1910, its
electrons left out), or the visitor's.

**How near** (:func:`head_on_fm`). Aimed at the middle of a point charge, an alpha of
energy ``E`` stops at ``d = 2Ze²/(4πε₀E)``, Rutherford's ``b``: 29.6 fm for gold at
7.7 MeV. Everything scales with ``d``.

**The angle** (:func:`deflection_deg`). Past a point charge, ``tan(φ/2) = d/(2p)`` for an
aim ``p`` beside the middle (Rutherford's (1), ``cot φ/2 = 2p/b``). Through a ball the
energy and the angular momentum give the swept angle as two integrals, outside and
inside, both arctangents (derived here; :func:`sweep`).

**The hill** (:func:`hill_mev`). The potential energy at an even ball's middle is
``3/2`` of that at its edge, ``3Ze²/(4πε₀S)``. An alpha with more energy climbs over and
flies on, one with less turns round: only a ball smaller than ``3d/2`` sends anything
back by more than 90° (derived; that a larger one never does is searched numerically in
the test). Spread over the gold atom the hill is 2.4 keV high, in the nucleus 47 MeV.

**The path** (:func:`track`). Newton's second law in the plane, by classical
Runge–Kutta in steps of half a femtometre's time, begun 400 fm out on the exact orbit,
and held to :func:`deflection_deg` by the tests.

**The leaf** (:func:`share_beyond`, :func:`burst`). ``n·t`` atoms stand on each unit of
its area. Each shot is charged to the nearest nucleus alone (single scattering), whose
distance ``p`` from its line is random: none nearer than ``p`` with the chance
``exp(−π·n·t·p²)``; for the rare large angles this is Rutherford's ``π·n·t·p²``. The
bursts draw it with Mulberry32.

**What it leaves out.** The many small deflections that add up to a degree or so in a
real leaf (Geiger 1910), so no figure here counts angles under 10°; the alpha's loss of
speed in the leaf; the recoil of the atom (Rutherford: a gold atom takes 2 % of the
speed at 90°); the electrons, which screen the nucleus far out and hardly turn an alpha;
the nuclear force, which these alphas do not reach in gold, silver or copper; quantum
mechanics, whose exact answer for a point charge is the same law.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: ``e²/(4πε₀)`` in MeV·fm, from the exact charge and CODATA 2018's ``ε₀``.
COULOMB_MEV_FM = 1.602176634e-19 / (4 * math.pi * 8.8541878128e-12) * 1e9
#: Avogadro's number, per mole.
AVOGADRO = 6.02214076e23
#: The alpha's mass in MeV (u = 931.49410242 MeV, 4.001506179 u) and light's speed, m/s.
ALPHA_MEV = 4.001506179 * 931.49410242
LIGHT_M_S = 299_792_458.0
#: A nucleus' radius over the cube root of its mass number, fm (Wikipedia, "Atomic nucleus").
NUCLEON_FM = 1.25


@dataclass(frozen=True)
class Element:
    """A metal of the leaf: charge number, mass number of its commonest nucleus,
    atomic weight (g/mol), density (g/cm³) and the metal's atomic radius (pm);
    Wikipedia's "Gold", "Silver" and "Copper"."""

    charge: int
    mass_number: int
    weight: float
    density: float
    radius_pm: float


ELEMENTS: dict[str, Element] = {
    "gold": Element(79, 197, 196.96657, 19.283, 144.0),
    "silver": Element(47, 107, 107.8682, 10.503, 144.0),
    "copper": Element(29, 63, 63.546, 8.935, 128.0),
}
#: Where the positive charge sits: in the nucleus, in a ball of the visitor's, in the whole atom.
CHARGES = ("nucleus", "ball", "atom")

#: Radium C's alphas, Geiger and Marsden's: the decay releases 7.833 MeV (Wikipedia, "Decay
#: chain": its own daughter 214Po), of which the alpha takes 210/214.
RADIUM_C_MEV = 7.833 * 210 / 214

#: Geiger and Marsden 1913, Table II: the angle (degrees), the scintillations counted from
#: silver and gold, the large angles' series.
MEASURED = (
    (150.0, 22.2, 33.1),
    (135.0, 27.4, 43.0),
    (120.0, 33.0, 51.9),
    (105.0, 47.3, 69.5),
    (75.0, 136.0, 211.0),
    (60.0, 320.0, 477.0),
    (45.0, 989.0, 1435.0),
    (37.5, 1760.0, 3300.0),
    (30.0, 5260.0, 7800.0),
    (22.5, 20_300.0, 27_300.0),
    (15.0, 105_400.0, 132_000.0),
)

#: The bounds of a shot.
LEAST_MEV, MOST_MEV = 4.0, 9.0
MOST_AIM_FM = 200.0
LEAST_BALL_FM, MOST_BALL_FM = 10.0, 200.0
LEAST_LEAF_UM, MOST_LEAF_UM = 0.05, 1.0
#: The largest atom's ball a deflection is asked for, fm.
MOST_RADIUS_FM = 1e6
#: How far out a path begins and ends, and its step in the time that light an alpha
#: far away takes for a femtometre.
START_FM = 400.0
STEP = 0.5
MOST_STEPS = 6000
#: Angles from here on are counted: below, a real leaf adds up many small deflections.
COUNTED_DEG = 10.0
BACK_DEG = 90.0
MOST_SHOTS = 1_000_000
#: The page's burst and its first seed.
BURST = 100_000
EXHIBIT_SEED = 1909

_MASK = 0xFFFFFFFF
_STEP32 = 0x6D2B79F5


@dataclass(frozen=True)
class Shot:
    """What the visitor sets: the leaf's metal and thickness, the alphas' energy, how far
    beside the middle the one shot is aimed, and where the positive charge sits."""

    element: str = "gold"
    energy_mev: float = 7.7
    aim_fm: float = 30.0
    charge: str = "nucleus"
    ball_fm: float = 60.0
    leaf_um: float = 0.4

    def __post_init__(self) -> None:
        if self.element not in ELEMENTS:
            raise ValueError("the leaf is of gold, silver or copper")
        if self.charge not in CHARGES:
            raise ValueError("the charge sits in the nucleus, a ball or the whole atom")
        if not LEAST_MEV <= self.energy_mev <= MOST_MEV:
            raise ValueError(f"an alpha has {LEAST_MEV:g} to {MOST_MEV:g} MeV")
        if not abs(self.aim_fm) <= MOST_AIM_FM:
            raise ValueError(f"the aim is up to {MOST_AIM_FM:g} fm beside the middle")
        if not LEAST_BALL_FM <= self.ball_fm <= MOST_BALL_FM:
            raise ValueError(f"the ball has a radius of {LEAST_BALL_FM:g} to {MOST_BALL_FM:g} fm")
        if not LEAST_LEAF_UM <= self.leaf_um <= MOST_LEAF_UM:
            raise ValueError(f"the leaf is {LEAST_LEAF_UM:g} to {MOST_LEAF_UM:g} µm thick")


def nucleus_fm(element: str) -> float:
    """``1.25 fm·A^(1/3)``: the nucleus' radius."""
    return NUCLEON_FM * ELEMENTS[element].mass_number ** (1 / 3)


def atom_fm(element: str) -> float:
    """The atom's radius in femtometres."""
    return ELEMENTS[element].radius_pm * 1000


def radius_fm(s: Shot) -> float:
    """``S``: the radius of the ball in which the positive charge sits."""
    if s.charge == "ball":
        return s.ball_fm
    return nucleus_fm(s.element) if s.charge == "nucleus" else atom_fm(s.element)


def head_on_fm(charge: int, energy_mev: float) -> float:
    """``d = 2Ze²/(4πε₀E)``: where an alpha aimed at the middle of a point charge stops."""
    return 2 * charge * COULOMB_MEV_FM / energy_mev


def hill_mev(charge: int, radius: float) -> float:
    """``3Ze²/(4πε₀S)``: the alpha's potential energy at the middle of the ball, 3/2 of
    that at its edge."""
    return 3 * charge * COULOMB_MEV_FM / radius


def potential_mev(r: float, charge: int, radius: float) -> float:
    """The alpha's potential energy at ``r`` from the middle of the ball, MeV."""
    if not (r >= 0 and radius > 0):
        raise ValueError("a place is naught or more from the middle of a ball with a radius")
    return _potential(r, 2 * charge * COULOMB_MEV_FM, radius)


def speed_m_s(energy_mev: float) -> float:
    """The alpha's speed, ``√(2E/m)``, below 7 % of light's, so without relativity."""
    return LIGHT_M_S * math.sqrt(2 * energy_mev / ALPHA_MEV)


def _potential(r: float, d: float, radius: float) -> float:
    """The potential energy at ``r`` as a share of the alpha's energy, which ``d`` carries."""
    return d / r if r >= radius else d * (3 - r * r / (radius * radius)) / (2 * radius)


def sweep(r: float, p: float, d: float, radius: float) -> float:
    """The angle, radians, the line from the middle to the alpha has turned through
    since far away, as it comes in to ``r`` (not nearer than it gets)."""
    out = max(r, radius)
    u = 1 / out
    left = max(0.0, 1 - d * u - p * p * u * u)
    # ∫ p du/√(1 − du − p²u²) from 0 to u, as arctangents: an arcsine near one loses half its digits.
    turned = math.atan2(2 * p * p * u + d, 2 * p * math.sqrt(left)) - math.atan2(d, 2 * p)
    if r >= radius:
        return turned
    a, b = d / (2 * radius**3), 1 - 3 * d / (2 * radius)
    return turned + (_inside(radius, p, a, b) - _inside(r, p, a, b)) / 2


def _inside(r: float, p: float, a: float, b: float) -> float:
    """The inner integral's arctangent at ``r``, from ``r²ṙ² = a·r⁴ + b·r² − p²``."""
    w = r * r
    return math.atan2(b * w - 2 * p * p, 2 * p * math.sqrt(max(0.0, a * w * w + b * w - p * p)))


def nearest_fm(p: float, d: float, radius: float) -> float:
    """How near the middle the alpha gets: ``(d + √(d² + 4p²))/2`` past a point; inside the
    ball the root of ``a·r⁴ + b·r² = p²``."""
    outside = (d + math.sqrt(d * d + 4 * p * p)) / 2
    if outside >= radius:
        return outside
    a, b = d / (2 * radius**3), 1 - 3 * d / (2 * radius)
    if p == 0:
        # Over the hill or, where it is too high, to the height that the energy reaches.
        return 0.0 if b >= 0 else math.sqrt(-b / a)
    root = math.sqrt(b * b + 4 * a * p * p)
    # The form without a difference of near equals, for either sign of b.
    return math.sqrt(2 * p * p / (b + root) if b > 0 else (root - b) / (2 * a))


def deflection_deg(p: float, d: float, radius: float) -> float:
    """By how many degrees a shot aimed ``p`` beside the middle is turned."""
    if not (p >= 0 and d > 0 and 0 < radius <= MOST_RADIUS_FM):
        raise ValueError("an aim is naught or more, a charge's ball has a radius")
    if nearest_fm(p, d, radius) >= radius:
        return math.degrees(2 * math.atan2(d, 2 * p))
    if p == 0:
        return 0.0 if radius > 1.5 * d else 180.0
    a, b = d / (2 * radius**3), 1 - 3 * d / (2 * radius)
    # At the nearest point the inner arctangent is −π/2.
    swept = sweep(radius, p, d, radius) + (_inside(radius, p, a, b) + math.pi / 2) / 2
    return math.degrees(math.pi - 2 * swept)


def aim_fm(angle_deg: float, d: float) -> float:
    """``p = (d/2)·cot(φ/2)``: the aim that a point charge turns by ``angle_deg``."""
    if not 0 < angle_deg <= 180:
        raise ValueError("an angle is above 0 and up to 180 degrees")
    return d / 2 / math.tan(math.radians(angle_deg) / 2) if angle_deg < 180 else 0.0


def steepest(d: float, radius: float) -> tuple[float, float]:
    """The aim that is turned most and by how much: straight at the middle where the ball
    is smaller than ``3d/2``; else the one highest deflection, by golden section."""
    if radius < 1.5 * d:
        return 0.0, 180.0
    low, high, share = 0.0, radius, (math.sqrt(5) - 1) / 2
    left, right = high - share * (high - low), low + share * (high - low)
    at_left, at_right = deflection_deg(left, d, radius), deflection_deg(right, d, radius)
    for _ in range(80):
        if at_left >= at_right:
            high, right, at_right = right, left, at_left
            left = high - share * (high - low)
            at_left = deflection_deg(left, d, radius)
        else:
            low, left, at_left = left, right, at_right
            right = low + share * (high - low)
            at_right = deflection_deg(right, d, radius)
    p = (low + high) / 2
    return p, deflection_deg(p, d, radius)


def _crossing(angle_deg: float, d: float, radius: float, steep: float, flat: float) -> float:
    """The aim between ``steep`` (turned by more than the angle) and ``flat`` (less), halved 60 times."""
    for _ in range(60):
        mid = (steep + flat) / 2
        if deflection_deg(mid, d, radius) >= angle_deg:
            steep = mid
        else:
            flat = mid
    return (steep + flat) / 2


def atoms_per_fm2(element: str, leaf_um: float) -> float:
    """``n·t``: the atoms on each square femtometre of the leaf."""
    e = ELEMENTS[element]
    return AVOGADRO * e.density / e.weight * 1e6 * leaf_um * 1e-6 * 1e-30


def share_beyond(angle_deg: float, s: Shot) -> float:
    """The share of the shots at the leaf turned by at least ``angle_deg``: those whose
    nearest nucleus lies between the two aims that are turned by just so much."""
    d, radius = head_on_fm(ELEMENTS[s.element].charge, s.energy_mev), radius_fm(s)
    top, most = steepest(d, radius)
    if most < angle_deg:
        return 0.0
    # A ball never turns an alpha more than a point of the same charge would.
    outer = _crossing(angle_deg, d, radius, top, max(aim_fm(angle_deg, d), top) + 1)
    inner = _crossing(angle_deg, d, radius, top, 0.0) if top > 0 else 0.0
    n = math.pi * atoms_per_fm2(s.element, s.leaf_um)
    return -math.expm1(-n * outer * outer) + math.expm1(-n * inner * inner)


def on_screen(s: Shot, angle_deg: float, area_mm2: float, distance_mm: float) -> float:
    """Rutherford's (5), ``n·t·d²/(16r²·sin⁴(φ/2))`` times the area: the share of the shots
    that a small screen at ``angle_deg`` catches, the charge taken as a point."""
    if not (0 < angle_deg <= 180 and area_mm2 > 0 and distance_mm > 0):
        raise ValueError("a screen has an angle, an area and a distance")
    d = head_on_fm(ELEMENTS[s.element].charge, s.energy_mev)
    per_sr = atoms_per_fm2(s.element, s.leaf_um) * d * d / 16 * law(angle_deg)
    return per_sr * area_mm2 / (distance_mm * distance_mm)


def law(angle_deg: float) -> float:
    """``1/sin⁴(φ/2)``: how the count on a small screen goes with the angle."""
    return 1 / math.sin(math.radians(angle_deg) / 2) ** 4


def measured_scale(metal: int) -> float:
    """What Geiger and Marsden's counts for silver (1) or gold (2) are to :func:`law`: the
    geometric mean over their eleven angles, each angle weighing the same."""
    if metal not in (1, 2):
        raise ValueError("they counted for silver (1) and gold (2)")
    logs = [math.log(row[metal] / law(row[0])) for row in MEASURED]
    return math.exp(sum(logs) / len(logs))


@dataclass(frozen=True)
class Track:
    """A shot's path near the nucleus, fm, the alpha coming from the left, and what the
    path itself gives: its nearest point and its whole deflection."""

    points: tuple[tuple[float, float], ...]
    nearest_fm: float
    deflection_deg: float


def track(s: Shot) -> Track:
    """The shot's path by classical Runge–Kutta, in units in which the alpha far away
    flies a femtometre in one unit of time."""
    d, radius = head_on_fm(ELEMENTS[s.element].charge, s.energy_mev), radius_fm(s)
    p = abs(s.aim_fm)
    side = -1.0 if s.aim_fm < 0 else 1.0
    angle = math.pi - sweep(START_FM, p, d, radius)
    fall = -math.sqrt(1 - _potential(START_FM, d, radius) - (p / START_FM) ** 2)
    turn = -p / START_FM
    c, sn = math.cos(angle), math.sin(angle)
    x, y = START_FM * c, START_FM * sn
    state = (x, y, fall * c - turn * sn, fall * sn + turn * c)
    points = [(x, side * y)]
    nearest = START_FM
    for _ in range(MOST_STEPS):
        state = _advance(state, d, radius)
        x, y, vx, vy = state
        r = math.hypot(x, y)
        nearest = min(nearest, r)
        points.append((x, side * y))
        if r >= START_FM and x * vx + y * vy > 0:
            break
    swept = math.atan2(y, x) - sweep(max(START_FM, math.hypot(x, y)), p, d, radius)
    return Track(tuple(points), nearest, math.degrees(swept))


def _slope(state: tuple[float, ...], d: float, radius: float) -> tuple[float, ...]:
    x, y, vx, vy = state
    r = math.hypot(x, y)
    pull = d / (2 * max(r, radius) ** 3)
    return vx, vy, pull * x, pull * y


def _advance(state: tuple[float, ...], d: float, radius: float) -> tuple[float, ...]:
    """One Runge–Kutta step."""
    k1 = _slope(state, d, radius)
    k2 = _slope(tuple(a + STEP / 2 * b for a, b in zip(state, k1, strict=True)), d, radius)
    k3 = _slope(tuple(a + STEP / 2 * b for a, b in zip(state, k2, strict=True)), d, radius)
    k4 = _slope(tuple(a + STEP * b for a, b in zip(state, k3, strict=True)), d, radius)
    return tuple(a + STEP / 6 * (p + 2 * q + 2 * u + v) for a, p, q, u, v in zip(state, k1, k2, k3, k4, strict=True))


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP32) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def burst(s: Shot, shots: int, seed: int) -> tuple[float, ...]:
    """``shots`` alphas at the leaf: the angles, degrees, of those turned by 10° and more,
    below the beam's line as negative ones. Each shot draws the chance that no nucleus
    lies nearer; only one near enough draws its side too."""
    if isinstance(shots, bool) or not isinstance(shots, int) or not 1 <= shots <= MOST_SHOTS:
        raise ValueError(f"a burst has 1 to {MOST_SHOTS} shots")
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    d, radius = head_on_fm(ELEMENTS[s.element].charge, s.energy_mev), radius_fm(s)
    n = math.pi * atoms_per_fm2(s.element, s.leaf_um)
    near = -math.expm1(-n * aim_fm(COUNTED_DEG, d) ** 2)
    draws = _draws(seed)
    turned = []
    for _ in range(shots):
        u = next(draws)
        if u >= near:
            continue
        side = 1 if next(draws) < 0.5 else -1
        angle = deflection_deg(math.sqrt(-math.log1p(-u) / n), d, radius)
        if angle >= COUNTED_DEG:
            turned.append(side * angle)
    return tuple(turned)


@dataclass(frozen=True)
class GoldfoilFigures:
    #: d: how near a head-on alpha gets to a point charge; S; 3d/2, the largest ball that sends any back.
    head_on_fm: float
    radius_fm: float
    largest_fm: float
    #: The one shot: its deflection and its nearest point.
    angle_deg: float
    nearest_fm: float
    #: The hill's height, and the most any aim is turned.
    hill_mev: float
    most_deg: float
    #: The shares of the shots at the leaf turned by 10° and 90° or more.
    turned_share: float
    back_share: float
    #: The atom's radius over the nucleus'.
    emptiness: float
    speed_m_s: float


def figures(s: Shot) -> GoldfoilFigures:
    """The page's numbers for ``s``."""
    z = ELEMENTS[s.element].charge
    d, radius, p = head_on_fm(z, s.energy_mev), radius_fm(s), abs(s.aim_fm)
    return GoldfoilFigures(
        head_on_fm=d,
        radius_fm=radius,
        largest_fm=1.5 * d,
        angle_deg=deflection_deg(p, d, radius),
        nearest_fm=nearest_fm(p, d, radius),
        hill_mev=hill_mev(z, radius),
        most_deg=steepest(d, radius)[1],
        turned_share=share_beyond(COUNTED_DEG, s),
        back_share=share_beyond(BACK_DEG, s),
        emptiness=atom_fm(s.element) / nucleus_fm(s.element),
        speed_m_s=speed_m_s(s.energy_mev),
    )
