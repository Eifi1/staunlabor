"""The tone that carries a drop (the page ``soundlift``): a drop hung in the
standing wave of an ultrasonic levitator is squeezed flat by the same sound that
carries it, so there is a softest level, below which it falls, and a loudest,
above which it has no shape to rest in and is torn.

How a standing wave carries a *bead*, and where, is the page ``acoustic``
(:mod:`acoustic_levitation`), whose air and levels are used here. A bead keeps
its shape; a drop does not. "The acoustic field has to be strong enough to
counteract the gravitational force but cannot exceed a certain limit that would
cause the disintegration of the drops" (Andrade and Marzo, "Numerical and
experimental investigation of the stability of a drop in a single-axis acoustic
levitator", *Phys. Fluids* 31, 117101, 2019, the accepted manuscript).

**The wind.** The drop hangs at a node of the pressure, where the air rushes to
and fro with the amplitude ``v₀ = p₀/(ρ₀c)``. It must go round the drop's waist,
is fastest there, and by Bernoulli's law sucks: averaged over a swing the
pressure on a round drop is lower by ``(9/16)·ρ₀v₀²·sin²θ`` (derived from the flow
round a sphere). Andrade and Marzo: "the second term produces a suction force at
the equator, causing a flattening effect on the drop".

**The measure** (:func:`bond`). ``Ba = a·p₀²/(σρ₀c²)``, the sound's suction over
the surface tension's hold: the acoustic Bond number (Anilkumar, Lee and Wang,
"Stability of an acoustically levitated and flattened drop: An experimental
study", *Phys. Fluids A* 5, 2763, 1993, the abstract).

**The shape** (:func:`added_mass`, :func:`bond_at`). Derived: the
drop is a flattened spheroid of fixed volume, ``χ`` times as wide as high. Its
surface costs ``4πa²σ·s(χ)`` (Wikipedia, "Spheroid"); in the wind it gains
``½ρ₀⟨v²⟩·V·(1 + κ(χ))``, ``κ`` the air it carries along, as a share of its own
volume, from the classical flow round a spheroid (the sphere's half: Wikipedia,
"Added mass"; the thin disc's ``8/3·ρ₀R³``: arXiv:2005.04620; between them the
test integrates it). For the sphere ``κ = ½`` and this is Gor'kov's own dipole term, the
one that carries a dense bead. The two together, over ``4πa²σ``:
``s(χ) − (Ba/12)·(1 + κ(χ))``; the drop rests where that is lowest,
``Ba = 12·s′/κ′``. This rises from naught to :data:`BOND_BURST`, 3.27, at
``χ = 3.72``, and falls again: louder than that no spheroid is at rest.
Anilkumar, Lee and Wang measured 2.6 to 3.6, and there drops 1.5 to 1.4 times as
wide as the round one (here 1.55).

**The carrying** (:func:`carry`, :func:`least_bond`). The flat drop is carried a
little better than the round one: the contrast factor is ``Φ = (2 + κ)/3``, 5/6
for the sphere, and the strongest push over the weight
``Φ·(3kσ/(4ρ_l·g·a))·Ba``. It hangs ``arcsin(W/F_max)/(2k)`` under its node.

**What it leaves out.** That a drop low under its node stands in a weaker wind
(at the softest level half of ``v₀²``), so there the drop is really rounder; the
drop's size against the wavelength (the measured 2.6 belongs to larger drops,
3.6 to small ones); that a drop changes the wave that holds it, which in a
resonant levitator decides whether it bursts or goes on flattening (Andrade and
Marzo: a water drop of 1 mm radius burst at an aspect ratio of 2.1); any shape
but a spheroid (Anilkumar, Lee and Wang see a disc from 1.3 times the round
drop's radius on); the drop's own weight bending it, its swinging and spinning,
its drying up, the air's streaming; how it breaks. S. K. Saroj and R. M. Thaokar
("Atomisation of an acoustically levitated droplet", arXiv:2307.00400) find the
same measure, there the Weber number, at 1.36 when their drops burst.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.acoustic_levitation import G0, air_kg_m3, amplitude_pa, level_db, speed_m_s

#: The tone, Hz, and the air, °C: TinyLev's 40 kHz, a room's 20 °C.
TONE_HZ = 40_000.0
AIR_C = 20.0
#: The liquids at 20 °C: density, kg/m³, and surface tension, N/m (Wikipedia).
LIQUIDS: dict[str, tuple[float, float]] = {
    "water": (1000.0, 0.0728),
    "ethanol": (789.45, 0.02227),
    "mercury": (13_546.0, 0.4865),
}
#: Where drops burst in Anilkumar, Lee and Wang's levitator: the measure, and the drops' radius times ``k``.
MEASURED_BONDS = (2.6, 3.6)
MEASURED_SIZES = (0.25, 0.74)
#: Gor'kov's sum holds for a radius up to a tenth of the wavelength.
SMALL_SHARE = 0.1
#: ``w = 1 − 1/χ²`` where ``Ba`` is largest (the test finds it there again).
W_BURST = 0.9277416558378634
#: The engine's bounds: the drop across when round, m; the level, dB.
SMALLEST_M = 1e-4
LARGEST_M = 0.004
QUIETEST_DB = 140.0
LOUDEST_DB = 190.0
#: Below this ``w`` the closed forms lose digits and their series are summed.
SERIES_W = 0.2
TERMS = 26
#: Halvings that pin a shape down to a double's last digits.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    #: What drips: a key of :data:`LIQUIDS`.
    liquid: str = "water"
    #: d = 2a: the drop across when round.
    diameter_m: float = 0.0015
    #: L: the level at the wave's loud places, dB re 20 µPa.
    level_db: float = 165.0

    def __post_init__(self) -> None:
        if self.liquid not in LIQUIDS:
            raise ValueError("a drop is water, ethanol or mercury")
        if not (math.isfinite(self.diameter_m) and SMALLEST_M <= self.diameter_m <= LARGEST_M):
            raise ValueError("a drop is 0.1 mm to 4 mm across")
        if not (math.isfinite(self.level_db) and QUIETEST_DB <= self.level_db <= LOUDEST_DB):
            raise ValueError("the level is 140 dB to 190 dB")


def _arcs(w: float) -> tuple[float, float, float, float]:
    """``α = 2(1 − q·S)/w`` with ``S = arcsin(e)/e``, ``q = 1/χ``, ``e² = w``, and
    ``T = artanh(e)/e``, each with its slope in ``w``."""
    if w < SERIES_W:
        alpha = slope = area = area_slope = 0.0
        coefficient, power, before = 2 / 3, 1.0, 0.0
        for n in range(TERMS):
            alpha += coefficient * power
            slope += n * coefficient * before
            area += power / (2 * n + 1)
            area_slope += n * before / (2 * n + 1)
            coefficient *= (2 * n + 2) / (2 * n + 5)
            before, power = power, power * w
        return alpha, slope, area, area_slope
    e, q = math.sqrt(w), math.sqrt(1 - w)
    arc = math.asin(e) / e
    alpha = 2 * (1 - q * arc) / w
    area = math.atanh(e) / e
    return alpha, (arc / q - 1.5 * alpha) / w, area, (1 / (1 - w) - area) / (2 * w)


def aspect(w: float) -> float:
    """``χ = 1/√(1 − w)``: how many times as wide as high."""
    return 1 / math.sqrt(1 - w)


def added_mass(w: float) -> float:
    """``κ = α/(2 − α)``: the air the spheroid carries along, moving along its short axis, over its own volume's."""
    alpha = _arcs(w)[0]
    return alpha / (2 - alpha)


def bond_at(w: float) -> float:
    """``Ba = 12·s′/κ′``: the measure of sound in which a spheroid of this flatness is at rest, with its skin
    ``s = ½(χ^(2/3) + χ^(−4/3)·artanh(e)/e)`` over the round drop's."""
    if w == 0:
        return 0.0
    q2 = 1 - w
    alpha, slope, t, t_slope = _arcs(w)
    grows = (q2 ** (-4 / 3) / 3 - 2 * q2 ** (-1 / 3) * t / 3 + q2 ** (2 / 3) * t_slope) / 2
    return 12 * grows * (2 - alpha) ** 2 / (2 * slope)


#: The largest measure any spheroid is at rest in.
BOND_BURST = bond_at(W_BURST)


def contrast(w: float) -> float:
    """``Φ = (2 + κ)/3``: how well the flattened drop is carried; 5/6 for the round one."""
    return (2 + added_mass(w)) / 3


def _halve(rises: Callable[[float], float], goal: float) -> float:
    """The flatness at which ``rises`` reaches ``goal``, between the sphere and the burst."""
    low, high = 0.0, W_BURST
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if rises(middle) < goal:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def flatness(bond_number: float) -> float | None:
    """``w`` of the drop at rest in the sound of measure ``Ba``; None where it bursts."""
    if not (math.isfinite(bond_number) and bond_number >= 0):
        raise ValueError("the measure of the sound is naught or more")
    return None if bond_number > BOND_BURST else _halve(bond_at, bond_number)


def _scale(s: Setup) -> float:
    """``p₀²/Ba = σρ₀c²/a``, Pa²."""
    stiff = air_kg_m3(AIR_C) * speed_m_s(AIR_C) ** 2
    return LIQUIDS[s.liquid][1] * stiff / (s.diameter_m / 2)


def bond(s: Setup) -> float:
    """``Ba = a·p₀²/(σρ₀c²)``."""
    return amplitude_pa(s.level_db) ** 2 / _scale(s)


def level_at(s: Setup, bond_number: float) -> float:
    """The level, dB, at which the drop stands in the measure ``Ba``."""
    return level_db(math.sqrt(bond_number * _scale(s)))


def wavenumber() -> float:
    """``k = 2πf/c``, 1/m."""
    return 2 * math.pi * TONE_HZ / speed_m_s(AIR_C)


def carry(s: Setup, w: float, bond_number: float) -> float:
    """``F_max/W = Φ·Ba·3kσ/(4ρ_l·g·a)``: how many times its weight the sound can carry."""
    density, tension = LIQUIDS[s.liquid]
    return contrast(w) * bond_number * 3 * wavenumber() * tension / (4 * density * G0 * s.diameter_m / 2)


def least_bond(s: Setup) -> float:
    """The smallest measure that carries the drop, flattened as it then is."""
    return bond_at(_halve(lambda w: carry(s, w, bond_at(w)), 1.0))


@dataclass(frozen=True)
class SoundDropFigures:
    #: The wave: p₀ at the loud places, v₀ at the nodes, the acoustic Bond number.
    amplitude_pa: float
    wind_m_s: float
    bond: float
    #: "falls", "floats" or "bursts".
    state: str
    #: The drop at rest: width over height, width and height; None where it bursts.
    aspect: float | None
    width_m: float | None
    height_m: float | None
    #: How many times its weight the sound can carry; None where it bursts.
    carry: float | None
    #: How far under its node it hangs; None where it does not.
    sag_m: float | None
    #: The softest level that carries it and the loudest it keeps a shape in, dB.
    least_db: float
    most_db: float
    #: Between which levels water drops of this size burst in Anilkumar, Lee and Wang's levitator, by their two
    #: measures; None for a size they do not name and for the other liquids.
    measured_db: tuple[float, float] | None
    #: Whether its radius is at most a tenth of the wavelength.
    small: bool


def measured_db(s: Setup) -> tuple[float, float] | None:
    """The levels at which water drops of this size were seen to burst."""
    least, most = MEASURED_SIZES
    if s.liquid != "water" or not least <= wavenumber() * s.diameter_m / 2 <= most:
        return None
    return level_at(s, MEASURED_BONDS[0]), level_at(s, MEASURED_BONDS[1])


def figures(s: Setup) -> SoundDropFigures:
    """The page's numbers for ``s``."""
    amplitude = amplitude_pa(s.level_db)
    measure = bond(s)
    w = flatness(measure)
    carried = None if w is None else carry(s, w, measure)
    state = "bursts" if carried is None else "floats" if carried >= 1 else "falls"
    ratio = None if w is None else aspect(w)
    k = wavenumber()
    return SoundDropFigures(
        amplitude_pa=amplitude,
        wind_m_s=amplitude / (air_kg_m3(AIR_C) * speed_m_s(AIR_C)),
        bond=measure,
        state=state,
        aspect=ratio,
        width_m=None if ratio is None else s.diameter_m * ratio ** (1 / 3),
        height_m=None if ratio is None else s.diameter_m * ratio ** (-2 / 3),
        carry=carried,
        sag_m=math.asin(1 / carried) / (2 * k) if carried is not None and carried >= 1 else None,
        least_db=level_at(s, least_bond(s)),
        most_db=level_at(s, BOND_BURST),
        measured_db=measured_db(s),
        small=s.diameter_m / 2 <= SMALL_SHARE * 2 * math.pi / k,
    )
