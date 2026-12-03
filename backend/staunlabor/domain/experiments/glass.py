"""The singing glass: a wine glass rubbed on its rim sings; with water in it, lower.

The exhibit is a row of wine glasses on a table, some empty, some with water
to different heights. A wet finger drawn round the rim makes a glass sing, a
clear, steady tone; a glass with water in it sings lower. The question it
asks: which sounds higher, the empty glass or the full one?

**The rim's swing** (:func:`swing`). Rubbed, the glass sings in its lowest
bending mode, ``n = 2``: seen from above, the rim swings from a circle to an
ellipse lying one way and on to one lying across, ``w(θ, t) = A·sin(n(θ − φ))
·cos(ωt)``. Four places on the rim swing in and out; four between them stay
put, the nodes, ``π/n`` apart. The pattern turns round the glass with the
finger (Rossing), the finger at a node (Terwagne and Bush). Where the rim
swings, the water against it is pushed to and fro and ripples (Apfel's
capillary waves, as Terwagne and Bush report them).

**The empty glass** (:func:`ring_hz`, :func:`empty_hz`). A thin ring of radius
``R`` bent in its ``n``-th mode sings at
``ωₙ = n(n² − 1)/√(n² + 1)·√(EI/(ρAR⁴))``; for a wall of thickness ``a``,
``I/A = a²/12``, so ``f = (1/2π)·(n² − 1)/√(1 + 1/n²)·√(E/(12ρ))·a/R²``, at
``n = 2`` the factor ``6/√5``. This is Terwagne and Bush's Eq. (5) with no
nodal circles (``m = 0``), after French. A glass is a shell, not a ring: French
takes its bowl as a cylinder of height ``H`` clamped at its base, which stiffens
it a little, ``f₀ = (1/2π)·√(3E/(5ρ))·(a/R²)·√(1 + (4/3)·(R/H)⁴)`` (his result
as Terwagne and Bush give it, their Eq. (3)). The engine takes ``f₀`` from that
estimate, not from a measured glass, and the glass is an assumed one: soda–lime
container glass (72 GPa, 2520 kg/m³, Wikipedia's "Soda–lime glass"), a rim
of 3.5 cm radius, a wall of 1.2 mm, a bowl 9 cm tall.

**With water** (:func:`tone_hz`). The water does not stiffen the rim; it is
moved with it, so the same spring carries more mass, ``ω² = E/(K + W(h))``
(Jundt et al.'s Eq. (6)): the tone falls. The wall swings most at the rim, its
swing growing as the square of the height up the bowl, so water near the rim
counts far more than water at the bottom. French's result, as Terwagne and Bush
give it (their Eq. (4)), ``(f₀/f)² = 1 + (α/5)·(ρ_l/ρ_g)·(R/a)·(h/H)⁴`` with
``α ≈ 1.25``: half full, the glass has only ``(1/2)⁴ = 1/16`` of the full glass's
added term. (The plan wrote ``α`` "of order 1/5"; the source's coefficient is
``α/5`` = 0.25 with ``α`` = 1.25.)

**What it leaves out.** The bowl's real shape and its wall, thicker at the
foot (French's cylinder of one thickness); Jundt et al. found an exponent nearer
5.5 than 4 fitting their glass, the exponent depending on the shape; the
liquid's own pull on the mode's shape, which a very dense liquid would make
count (Jundt et al.); the stem; the finger, whose stick and slip feed the swing
(Rossing's "stick-slip"): how fast and how hard it rubs sets how loud the glass
sings, never its pitch, and the engine models it no further; the two halves of
the split tone of a glass not quite round; the air.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Soda–lime container glass at 20 °C: Young's modulus and density (Wikipedia,
#: "Soda–lime glass", its table of properties).
GLASS_YOUNG_PA = 72e9
GLASS_DENSITY_KG_M3 = 2520.0

#: Water, the liquid the exhibit pours.
WATER_KG_M3 = 1000.0

#: French's coupling of the rim to the liquid, ``α ≈ 1.25`` (Terwagne and Bush,
#: after French): the full glass's added term is ``(α/5)·(ρ_l/ρ_g)·(R/a)``.
ALPHA = 1.25

#: French's stiffening of the cylinder by its clamped base: ``f₀`` carries
#: ``√(1 + (4/3)·(R/H)⁴)``.
BASE = 4 / 3

#: The lowest bending mode, the one a finger rubs: two whole waves round the rim.
MODE = 2

#: The highest mode :func:`ring_hz` and :func:`swing` take.
HIGHEST_MODE = 8

#: The thinnest ring the formula is asked about: the wall at most this share of
#: the radius.
THINNEST = 1 / 8


@dataclass(frozen=True)
class Glass:
    #: R: the rim's radius.
    radius_m: float = 0.035
    #: a: the wall's thickness near the rim.
    wall_m: float = 0.0012
    #: H: the bowl's height, from its bottom to the rim.
    height_m: float = 0.09
    #: ρ_l: the liquid poured in.
    liquid_kg_m3: float = WATER_KG_M3

    def __post_init__(self) -> None:
        if not 0.02 <= self.radius_m <= 0.06:
            raise ValueError("a wine glass's rim has a radius of 2 to 6 cm")
        if not 0.0005 <= self.wall_m <= 0.004:
            raise ValueError("a wine glass's wall is 0.5 to 4 mm thick")
        if self.wall_m > THINNEST * self.radius_m:
            raise ValueError("the wall must be thin against the rim: at most an eighth of its radius")
        if not 0.04 <= self.height_m <= 0.16:
            raise ValueError("a wine glass's bowl is 4 to 16 cm tall")
        if self.height_m < self.radius_m:
            raise ValueError("the bowl is at least as tall as the rim's radius")
        if not 600 <= self.liquid_kg_m3 <= 1600:
            raise ValueError("the liquid weighs 600 to 1600 kg a cubic metre")


def _mode(n: int) -> None:
    if not isinstance(n, int) or not MODE <= n <= HIGHEST_MODE:
        raise ValueError(f"a bending mode of the rim has {MODE} to {HIGHEST_MODE} waves round it")


def ring_hz(glass: Glass, n: int = MODE) -> float:
    """A thin ring of the rim's radius and the wall's thickness, bent in its
    ``n``-th mode: ``ωₙ = n(n² − 1)/√(n² + 1)·√(EI/(ρAR⁴))``, ``I/A = a²/12``."""
    _mode(n)
    stiffness = GLASS_YOUNG_PA * glass.wall_m**2 / 12
    omega = n * (n * n - 1) / math.sqrt(n * n + 1) * math.sqrt(stiffness / (GLASS_DENSITY_KG_M3 * glass.radius_m**4))
    return omega / (2 * math.pi)


def empty_hz(glass: Glass) -> float:
    """The empty glass, French's cylinder clamped at its base: the ring's
    ``n = 2`` tone times ``√(1 + (4/3)·(R/H)⁴)``."""
    return ring_hz(glass) * math.sqrt(1 + BASE * (glass.radius_m / glass.height_m) ** 4)


def load(glass: Glass) -> float:
    """The full glass's added term, ``(α/5)·(ρ_l/ρ_g)·(R/a)``: ``(f₀/f)² − 1``
    with the liquid up to the rim."""
    return ALPHA / 5 * glass.liquid_kg_m3 / GLASS_DENSITY_KG_M3 * glass.radius_m / glass.wall_m


def _fill(fill: float) -> None:
    if not 0 <= fill <= 1:
        raise ValueError("the glass is filled from empty (0) to the rim (1)")


def tone_hz(glass: Glass, fill: float) -> float:
    """The glass's tone filled to ``fill = h/H``:
    ``f₀/√(1 + (α/5)·(ρ_l/ρ_g)·(R/a)·(h/H)⁴)``."""
    _fill(fill)
    return empty_hz(glass) / math.sqrt(1 + load(glass) * fill**4)


def cents_below(upper_hz: float, lower_hz: float) -> float:
    """How far ``lower_hz`` lies below ``upper_hz``, in cents (an octave is 1200)."""
    if upper_hz <= 0 or lower_hz <= 0:
        raise ValueError("a tone is above nothing")
    return 1200 * math.log2(upper_hz / lower_hz)


def swing(angle_rad: float, finger_rad: float, n: int = MODE) -> float:
    """The rim's swing in and out at ``angle_rad``, as a share of its widest,
    the pattern turned with the finger at ``finger_rad``: ``sin(n(θ − φ))``,
    nought at the finger."""
    _mode(n)
    return math.sin(n * (angle_rad - finger_rad))


def nodes_rad(finger_rad: float, n: int = MODE) -> tuple[float, ...]:
    """Where the rim stays put: the finger's place and every ``π/n`` round from
    it, ``2n`` places, in ``[0, 2π)``."""
    _mode(n)
    return tuple((finger_rad + k * math.pi / n) % (2 * math.pi) for k in range(2 * n))


@dataclass(frozen=True)
class GlassFigures:
    #: The thin ring's ``n = 2`` tone, and the empty glass's with its base.
    ring_hz: float
    empty_hz: float
    #: The glass filled to the asked share, and how far below the empty one.
    tone_hz: float
    cents: float
    #: Half full and full, and how far below the empty glass each sings.
    half_hz: float
    half_cents: float
    full_hz: float
    full_cents: float
    #: The full glass's added term, ``(f₀/f)² − 1`` at the rim.
    load: float


def figures(glass: Glass, fill: float) -> GlassFigures:
    """The page's numbers for ``glass`` filled to ``fill``."""
    empty = empty_hz(glass)
    now, half, full = tone_hz(glass, fill), tone_hz(glass, 0.5), tone_hz(glass, 1.0)
    return GlassFigures(
        ring_hz=ring_hz(glass),
        empty_hz=empty,
        tone_hz=now,
        cents=cents_below(empty, now),
        half_hz=half,
        half_cents=cents_below(empty, half),
        full_hz=full,
        full_cents=cents_below(empty, full),
        load=load(glass),
    )
