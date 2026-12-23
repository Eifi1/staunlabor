"""Up or down, never between: silver atoms between two magnets, and the chain of magnets.

The exhibit (the page ``spin``) sends silver atoms out of an oven through a slit and along the
knife-edge of a magnet onto a plate, as Walther Gerlach and Otto Stern did in Frankfurt in 1922
(*Der experimentelle Nachweis der Richtungsquantelung im Magnetfeld*, Z. Phys. 9, 349, read in
Martin Bauer's translation, arXiv:2301.11343). An atom of silver is a small magnet. Were it one
that may point anywhere, the plate would show a band, fullest in the middle; it shows two lines.

**The push** (:func:`force_n`). In a field that grows by ``G`` a metre across the beam, a magnet
``μ`` is pushed along the field by ``F = μ_z·G`` (Wikipedia, "Magnetic moment":
``F = ∇(m·B)``). For silver ``μ_z`` is one Bohr magneton one way or the other, and nothing else.
Gerlach and Stern found the magneton "within an accuracy of about 10%" (Friedrich & Herschbach,
Physics Today 56(12), 53, 2003, whose data the page starts with: an oven at 1000 °C, 3.5 cm of
magnet, 10 T/cm). The free electron's own moment is a thousandth larger than the magneton; left
out.

**The way** (:func:`deflection_mm`). Under a constant push for the time ``L/v`` an atom ends
``½·(F/m)·(L/v)²`` aside; the plate stands at the magnet's end, as theirs did. The atoms leave
the oven at many speeds. A beam out of a small hole holds fast atoms more often than the vapour
does: with ``x = m·v²/(2kT)`` their share is ``x·e^(−x)`` (the "modified Maxwell's velocity
distribution for atomic beams" of Mostafaeipour et al., arXiv:2408.14530, whose root-mean-square
speed ``√(4kT/m)`` it has). So a place is ``z = z_c/x``, ``z_c = μ·G·L²/(4kT)``: the mass drops
out. The page's figures are the middle atom's, the one half of the atoms outrun
(:data:`MIDDLE_X`): 574 m/s, 0.096 mm aside, the two halves 0.19 mm apart where Gerlach and
Stern read 0.20 mm. With the beam's root-mean-square speed instead it would be 0.16 mm; that the
choice moves it by a fifth is as good as this model gets.

**The little arrows** (``kind="arrows"``). For comparison a magnet of the same strength that may
point anywhere, all directions alike: ``cos α`` is then even between −1 and 1, and the arrow
keeps its angle to the field while it goes round it. This is what the "classical" expectation of
1921 comes to: "the deflections would only broaden (but not split) the beam".

**The middle** (:func:`middle_share`). The slit's image without a field was 0.06 mm wide at its
narrowest. Of the atoms the share ``e^(−a)``, ``a = z_c/w``, still lands in that strip, the
fastest ones, hardly turned aside; of the arrows ``(1 − e^(−a))/a``. Derived here.

**The chain** (:func:`up_share`). Behind the first and the second magnet the beam against the
magnet's arrow is stopped. What passed magnet ``a`` leaves magnet ``b`` with the arrow with the
probability ``cos²((β − α)/2)`` (Wikipedia, "Bloch sphere"), whatever it had answered before
``a``. The first magnet's atoms are an even mixture: one half each, however it is turned. The
sorting is taken as perfect at any gradient; the page's chain has 1922's gradient and oven.

**What it leaves out.** The gradient is one and the same everywhere; in 1922 it was steepest at
the knife-edge, so the line on that side was drawn out further and at the slit's ends the two
lines ran together. No atom hits a pole; the slowest would. The chain is a textbook's: Gerlach
and Stern had one magnet, and when Stern's co-workers put magnets in a row (Phipps and Stern
1932, Frisch and Segrè 1933) the difficulty was to turn the field between them so abruptly that
the atoms did not simply turn along with it; Frisch and Segrè saw a quarter of them flip at most
(Schmidt-Böcking et al., arXiv:1609.09311). How the one answer comes about at a measurement is
not in the model: it has the probabilities, which the common readings of quantum theory share.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

#: The Bohr magneton (CODATA 2018), J/T, and Boltzmann's constant, J/K, exact since 2019.
BOHR_MAGNETON = 9.2740100783e-24
BOLTZMANN = 1.380649e-23
#: Silver's atomic weight (IUPAC), u, and the atomic mass unit, kg.
SILVER_U = 107.8682
MASS_UNIT_KG = 1.66053906660e-27
SILVER_KG = SILVER_U * MASS_UNIT_KG
#: Naught on the Celsius scale, K, and standard gravity, m/s².
ZERO_C = 273.15
GRAVITY = 9.80665

#: The magnet's length, m, and the image of the slit without a field, mm (its narrowest point).
MAGNET_M = 0.035
STRIP_MM = 0.06
#: Half of what the page draws of the slit's image, mm: its middle, where the lines run apart.
HALF_LENGTH_MM = 0.25
#: The gradient, T/cm, and the oven, °C, of 1922 as Friedrich and Herschbach give them.
GRADIENT_T_CM = 10.0
OVEN_C = 1000.0

#: ``m·v²/(2kT)`` of the atom that half of the beam outruns: ``(1 + x)·e^(−x) = ½``.
MIDDLE_X = 1.6783469900166605

KINDS = ("atoms", "arrows")
MOST_MAGNETS = 3
MOST_GRADIENT_T_CM = 20.0
#: Silver melts at 961.8 °C.
LEAST_OVEN_C = 970.0
MOST_OVEN_C = 1300.0
MOST_ATOMS = 100_000
#: The page's seed.
EXHIBIT_SEED = 1922


@dataclass(frozen=True)
class Setup:
    #: How many magnets stand in the beam's way, one to three.
    magnets: int = 1
    #: Which way each magnet's arrow points, seen along the beam: degrees from upright.
    first_deg: float = 0.0
    second_deg: float = 90.0
    third_deg: float = 0.0
    #: The atoms as they are, or little arrows that may point anywhere (one magnet only).
    kind: Literal["atoms", "arrows"] = "atoms"
    #: By how much the field grows across the beam, T/cm.
    gradient_t_cm: float = GRADIENT_T_CM
    oven_c: float = OVEN_C

    def __post_init__(self) -> None:
        if isinstance(self.magnets, bool) or self.magnets not in (1, 2, MOST_MAGNETS):
            raise ValueError(f"the beam passes 1 to {MOST_MAGNETS} magnets")
        if any(not (0 <= angle <= 180) for angle in (self.first_deg, self.second_deg, self.third_deg)):
            raise ValueError("a magnet is turned by 0 to 180 degrees")
        if self.kind not in KINDS:
            raise ValueError("the beam is of atoms or of arrows")
        if self.kind == "arrows" and self.magnets > 1:
            raise ValueError("the arrows fly past one magnet only")
        if not (0 <= self.gradient_t_cm <= MOST_GRADIENT_T_CM):
            raise ValueError(f"the field grows by 0 to {MOST_GRADIENT_T_CM:g} T/cm")
        if not (LEAST_OVEN_C <= self.oven_c <= MOST_OVEN_C):
            raise ValueError(f"the oven has {LEAST_OVEN_C:g} to {MOST_OVEN_C:g} °C")


@dataclass(frozen=True)
class Flight:
    """One atom's way: the magnet at which it ended or was stopped behind, whether it left that
    magnet with the arrow, its speed, and where it hit the plate along the last magnet's arrow,
    mm (``None`` for one stopped before)."""

    magnet: int
    up: bool
    speed_m_s: float
    place_mm: float | None


def force_n(gradient_t_cm: float) -> float:
    """``F = μ_B·dB/dz``: the push on an atom, one way or the other."""
    return BOHR_MAGNETON * gradient_t_cm * 100


def far_mm(gradient_t_cm: float, oven_c: float) -> float:
    """``z_c = μ_B·G·L²/(4kT)``: how far aside an atom of the energy ``kT`` lands."""
    return force_n(gradient_t_cm) * MAGNET_M**2 / (4 * BOLTZMANN * (oven_c + ZERO_C)) * 1000


def speed_m_s(x: float, oven_c: float) -> float:
    """``v = √(2kT·x/m)``: the speed at ``x = m·v²/(2kT)``."""
    return math.sqrt(2 * BOLTZMANN * (oven_c + ZERO_C) * x / SILVER_KG)


def deflection_mm(gradient_t_cm: float, v: float) -> float:
    """``½·(F/m)·(L/v)²``: how far aside an atom of the speed ``v`` lands at the magnet's end."""
    return force_n(gradient_t_cm) / SILVER_KG * (MAGNET_M / v) ** 2 / 2 * 1000


def up_share(before_deg: float, after_deg: float) -> float:
    """``cos²((β − α)/2)``: how likely an atom that left the magnet at ``before_deg`` with its
    arrow leaves the next one, at ``after_deg``, with its arrow too."""
    return (1 + math.cos(math.radians(after_deg - before_deg))) / 2


def angles(s: Setup) -> tuple[float, ...]:
    """The angles of the magnets that stand in the beam's way."""
    return (s.first_deg, s.second_deg, s.third_deg)[: s.magnets]


def shares(s: Setup) -> tuple[float, ...]:
    """At each magnet the probability to leave it with its arrow, for what reaches it: a half at
    the first, an even mixture, then :func:`up_share` from one magnet to the next."""
    turned = angles(s)
    return (0.5, *(up_share(a, b) for a, b in pairwise(turned)))


def middle_share(kind: str, gradient_t_cm: float, oven_c: float) -> float:
    """The share that lands in the strip where the whole beam lands without a gradient:
    ``e^(−a)`` of the atoms, ``(1 − e^(−a))/a`` of the arrows, ``a = z_c/w``."""
    a = far_mm(gradient_t_cm, oven_c) / STRIP_MM
    if kind == "atoms":
        return math.exp(-a)
    return -math.expm1(-a) / a if a > 0 else 1.0


def _within(kind: str, place_mm: float, far: float) -> float:
    """How likely the push alone sets one less than ``place_mm`` aside, either way: with
    ``y = z_c/z``, ``(1 + y)·e^(−y)`` of the atoms, ``(2 − (2 + y)·e^(−y))/y`` of the arrows."""
    if far == 0:
        return 1.0
    if place_mm == 0:
        return 0.0
    y = far / place_mm
    if kind == "atoms":
        return (1 + y) * math.exp(-y)
    return (2 - (2 + y) * math.exp(-y)) / y


def density(kind: str, place_mm: float, gradient_t_cm: float, oven_c: float) -> float:
    """How thickly the plate is covered at ``place_mm`` along the magnet's arrow, the share of
    all a millimetre: the push's own spread, blurred by the slit's image."""
    if kind not in KINDS:
        raise ValueError("the beam is of atoms or of arrows")
    far = far_mm(gradient_t_cm, oven_c)

    def below(z: float) -> float:
        side = _within(kind, abs(z), far) / 2
        return -side if z < 0 else side

    return (below(place_mm + STRIP_MM / 2) - below(place_mm - STRIP_MM / 2)) / STRIP_MM


def _draws(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: a function that gives the next draw in [0, 1)."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = (((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t) & 0xFFFFFFFF
        return (t ^ (t >> 14)) / 4294967296

    return draw


def burst(s: Setup, atoms: int, seed: int) -> tuple[Flight, ...]:
    """``atoms`` atoms one after the other. Each draws its speed (two draws: ``x`` is the sum of
    two exponential ones), its height in the slit, then an answer at every magnet it reaches; an
    arrow draws its angle once instead."""
    if isinstance(atoms, bool) or not isinstance(atoms, int) or not 1 <= atoms <= MOST_ATOMS:
        raise ValueError(f"a burst has 1 to {MOST_ATOMS} atoms")
    draw = _draws(seed)
    odds = shares(s)
    far = far_mm(s.gradient_t_cm, s.oven_c)
    out: list[Flight] = []
    for _ in range(atoms):
        x = max(-math.log1p(-draw()) - math.log1p(-draw()), 1e-9)
        start = (draw() - 0.5) * STRIP_MM
        speed = speed_m_s(x, s.oven_c)
        if s.kind == "arrows":
            slant = 2 * draw() - 1
            out.append(Flight(1, slant >= 0, speed, start + far * slant / x))
            continue
        magnet = 0
        up = True
        while up and magnet < s.magnets:
            up = draw() < odds[magnet]
            magnet += 1
        reached = magnet == s.magnets
        out.append(Flight(magnet, up, speed, start + (far if up else -far) / x if reached else None))
    return tuple(out)


@dataclass(frozen=True)
class SpinFigures:
    #: The push on an atom, N, and how many times its weight that is.
    force_n: float
    force_weights: float
    #: The middle atom: its speed, how long it flies past the magnet, µs, how far aside it lands, mm.
    speed_m_s: float
    flight_us: float
    deflection_mm: float
    #: How far apart the middle atoms of the two halves land, mm.
    split_mm: float
    #: The share that lands in the strip of the beam without a gradient: of the atoms, of the arrows.
    atoms_middle: float
    arrows_middle: float
    #: The probability to leave each magnet with its arrow, for what reaches it.
    shares: tuple[float, ...]
    #: The share of all atoms that reaches the plate, and the shares with and against the last arrow.
    arrive: float
    plate_up: float
    plate_down: float


def figures(s: Setup) -> SpinFigures:
    """The page's numbers for ``s``."""
    push = force_n(s.gradient_t_cm)
    v = speed_m_s(MIDDLE_X, s.oven_c)
    aside = deflection_mm(s.gradient_t_cm, v)
    odds = shares(s)
    arrive = math.prod(odds[:-1])
    return SpinFigures(
        force_n=push,
        force_weights=push / (SILVER_KG * GRAVITY),
        speed_m_s=v,
        flight_us=MAGNET_M / v * 1e6,
        deflection_mm=aside,
        split_mm=2 * aside,
        atoms_middle=middle_share("atoms", s.gradient_t_cm, s.oven_c),
        arrows_middle=middle_share("arrows", s.gradient_t_cm, s.oven_c),
        shares=odds,
        arrive=arrive,
        plate_up=arrive * odds[-1],
        plate_down=arrive * (1 - odds[-1]),
    )
