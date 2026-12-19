"""The strip of two metals: a bimetallic strip, clamped at one end, warmed or
cooled; how it bends and to which side, where its tip goes, when it touches a
thermostat's contact, and how far the same strip wound into a coil turns a
pointer.

Two metals rolled together, each expanding by its own ``α·ΔT``, cannot both
keep their length: bonded along the whole strip, they share one strain that
runs straight across the thickness, ``ε(z) = c − κ·z``, and the only way a
straight line can come near a step (one layer's expansion above, the other's
below) is to tilt: the strip bends, the metal that expands more on the outside
of the curve (English Wikipedia, "Bimetallic strip": "The metal with the
higher coefficient of thermal expansion is on the outer side of the curve when
the strip is heated and on the inner side when cooled"; German Wikipedia,
"Bimetall": brass and steel bend "in die Richtung, in der sich der Stahl
befindet").

**The bend** (:func:`bend`). Nothing pushes or turns the strip from outside,
so the stresses ``E_i·(ε(z) − α_i·ΔT)`` in its section add up to no force and
no moment: two linear equations in the strain at the bond ``c`` and the
curvature ``κ``, solved by Cramer's rule. Their solution is Timoshenko's
formula ("Analysis of bi-metal thermostats", *J. Opt. Soc. Am.* 11, 233,
1925, as Pezzulla et al. quote it, arXiv:1504.03010, Appendix B),
``κ·h = 6·Δε·(1 + m)²/(3·(1 + m)² + (1 + m·n)·(m² + 1/(m·n)))``, ``m`` the
thicknesses' ratio, ``n`` the moduli's, and Villarceau's (1863, as English
Wikipedia gives it), ``κ = 3·Δε/(2·a·h)``,
``a = 1 + (E₁h₁² − E₂h₂²)²/(4·E₁h₁·E₂h₂·h²)``. Timoshenko's paper itself
could not be read (the publisher's page answers with a challenge), so it is
named only through that quotation.

**The best thicknesses** (:func:`best_ratio`). ``a`` is one, and the strip as
curved as its total thickness allows, ``3·Δε/(2h)``, where ``E₁h₁² = E₂h₂²``
(Blonder, arXiv:1702.03243, eq. 6: "The radius is minimized (e.g. most
curled) when" that ratio "= 1"); equal layers where the moduli are equal.

**The tip** (:func:`tip`). The curvature is the same all along, so the strip
is an arc of a circle from the clamp, level there: its free end at
``(sin(κL)/κ, (1 − cos(κL))/κ)``, ``≈ κ·L²/2`` up while the slope is small,
turned by ``κ·L``. Wound into a coil the same strip turns its free end, and a
pointer on it, by the same ``κ·L``: the change of a curve's direction is its
curvature summed along it.

**The thermostat** (:func:`switch_c`). A contact a gap ``g`` above the tip of
the flat strip, wide enough to meet it however far it has come in: the strip
touches it at the curvature where the tip's height ``(1 − cos(κL))/κ`` is
``g``, found by halving, and so at ``T₀ + κ_s/κ₁``, ``κ₁`` the curvature a
kelvin. The tip rises highest at ``κ·L = 2.3311``, where ``tan(κL/2) = κL``,
0.7246 of the strip's length up; a contact further away is never reached. A
strip that bends away from the contact as it warms reaches it as it cools.

**The metals** (:data:`MATERIALS`): the expansion at 20 °C from English
Wikipedia's "Thermal expansion" table (brass 19, carbon steel 10.8, copper 17,
aluminium 23.1, invar 1.2 millionths a kelvin), Young's moduli from its
"Young's modulus" table (brass 106, steel A36 200, annealed copper 110,
aluminium 68 GPa), invar's from German Wikipedia's "Invar", 140–150 GPa, the
middle taken. The strip is flat at 20 °C.

**The page's strip** (:class:`Strip`). Steel on brass, half a millimetre
each, 100 mm long, the contact 3 mm above the tip (all assumed).

**What it leaves out.** The expansions and moduli changing with temperature
(invar's grows fast above some 100 °C); the strip's own lengthening, a
thousandth; the stresses' local peaks at the strip's ends (Timoshenko's
"local" shearing stresses); the width's own bending (the strip as a plate);
a metal yielding; the contact's push back on the tip, and the snap a real
thermostat adds; how the coil's turns press on one another.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The metals: the linear expansion at 20 °C, a kelvin, and Young's modulus, Pa.
MATERIALS: dict[str, tuple[float, float]] = {
    "brass": (19.0e-6, 106e9),
    "steel": (10.8e-6, 200e9),
    "copper": (17.0e-6, 110e9),
    "aluminium": (23.1e-6, 68e9),
    "invar": (1.2e-6, 145e9),
}
METALS = tuple(MATERIALS)

#: The temperature at which the strip is flat.
REF_C = 20.0
#: What the engine holds a strip to: each layer's thickness, its length, the
#: temperature and the contact's gap.
THINNEST_M = 1e-5
THICKEST_M = 0.01
SHORTEST_M = 0.001
LONGEST_M = 2.0
COLDEST_C = -100.0
HOTTEST_C = 400.0
#: κ·L where the tip rises highest, ``tan(κL/2) = κL``; the halvings that find
#: the contact's curvature.
TOP_TURN = 2.3311223704144224
HALVINGS = 60


@dataclass(frozen=True)
class Strip:
    #: The metal of the upper layer and of the lower one.
    top: str = "steel"
    bottom: str = "brass"
    #: Their thicknesses.
    top_m: float = 0.0005
    bottom_m: float = 0.0005
    #: L: from the clamp to the tip.
    length_m: float = 0.1
    #: T: the strip's temperature.
    temp_c: float = 20.0
    #: g: how far above the flat strip's tip the contact stands.
    gap_m: float = 0.003

    def __post_init__(self) -> None:
        if self.top not in MATERIALS or self.bottom not in MATERIALS:
            raise ValueError("each layer is brass, steel, copper, aluminium or invar")
        for h in (self.top_m, self.bottom_m):
            if not (math.isfinite(h) and THINNEST_M <= h <= THICKEST_M):
                raise ValueError("each layer is 0.01 mm to 10 mm thick")
        if not (math.isfinite(self.length_m) and SHORTEST_M <= self.length_m <= LONGEST_M):
            raise ValueError("the strip is 1 mm to 2 m long")
        if not (math.isfinite(self.temp_c) and COLDEST_C <= self.temp_c <= HOTTEST_C):
            raise ValueError("the strip is between −100 °C and 400 °C")
        if not (math.isfinite(self.gap_m) and 0 < self.gap_m <= self.length_m):
            raise ValueError("the contact stands above the tip, no further than the strip is long")


def _solve(s: Strip, delta_k: float) -> tuple[float, float]:
    """The strain at the bond and the curvature for a change ``delta_k``: no
    force and no moment in the section, the top layer above the bond (``z``
    from 0 to ``h_t``), the bottom one below it, by Cramer's rule."""
    a_t, e_t = MATERIALS[s.top]
    a_b, e_b = MATERIALS[s.bottom]
    ht, hb = s.top_m, s.bottom_m
    # ∫E·(c − κz − αΔT) dz = 0 and ∫E·(c − κz − αΔT)·z dz = 0, layer by layer,
    # with the strain counted from the top layer's own expansion: two equal
    # metals then have no right-hand side and come out exactly straight.
    f_c, f_k = e_t * ht + e_b * hb, (e_b * hb**2 - e_t * ht**2) / 2
    m_c, m_k = (e_t * ht**2 - e_b * hb**2) / 2, -(e_t * ht**3 + e_b * hb**3) / 3
    misfit = (a_b - a_t) * delta_k
    f_rhs, m_rhs = e_b * hb * misfit, -e_b * hb**2 / 2 * misfit
    det = f_c * m_k - f_k * m_c
    return a_t * delta_k + (f_rhs * m_k - f_k * m_rhs) / det, (f_c * m_rhs - m_c * f_rhs) / det


def bend(s: Strip) -> tuple[float, float]:
    """``(c, κ)``: the strain at the bond and the curvature, 1/m, positive
    where the strip bends up, its lower layer on the outside."""
    return _solve(s, s.temp_c - REF_C)


def per_kelvin(s: Strip) -> float:
    """``κ₁``: the curvature a kelvin of warming, 1/m."""
    return _solve(s, 1.0)[1]


def share_of_best(s: Strip) -> float:
    """``1/a``, Villarceau's ``a = 1 + (E₁h₁² − E₂h₂²)²/(4·E₁h₁·E₂h₂·h²)``:
    how curved the strip is against the best of its total thickness."""
    e_t, e_b = MATERIALS[s.top][1], MATERIALS[s.bottom][1]
    ht, hb = s.top_m, s.bottom_m
    h = ht + hb
    return 1 / (1 + (e_t * ht**2 - e_b * hb**2) ** 2 / (4 * e_t * ht * e_b * hb * h**2))


def best_ratio(s: Strip) -> float:
    """``h_top/h_bottom = √(E_bottom/E_top)``: the thicknesses that bend most."""
    return math.sqrt(MATERIALS[s.bottom][1] / MATERIALS[s.top][1])


def point(s: Strip, along_m: float) -> tuple[float, float]:
    """Where the strip is ``along_m`` from the clamp: on its arc, level at the clamp."""
    if not (math.isfinite(along_m) and 0 <= along_m <= s.length_m):
        raise ValueError("a point lies between the clamp and the tip")
    k = bend(s)[1]
    if k == 0:
        return along_m, 0.0
    turn = k * along_m
    return math.sin(turn) / k, 2 * math.sin(turn / 2) ** 2 / k


def tip(s: Strip) -> tuple[float, float, float]:
    """``(x, y, φ)``: the free end and how far it has turned, rad (``κ·L``)."""
    x, y = point(s, s.length_m)
    return x, y, bend(s)[1] * s.length_m


def _lift(turn: float) -> float:
    """``(1 − cos u)/u``: the tip's height over the length at ``u = κ·L``."""
    return 2 * math.sin(turn / 2) ** 2 / turn


def switch_c(s: Strip) -> float | None:
    """The temperature at which the tip reaches the contact ``g`` above it:
    the turn ``κ·L`` whose height is ``g``, by halving, over the curvature a
    kelvin; below 20 °C for a strip that bends away as it warms. ``None`` for
    a strip that does not bend, a contact out of reach, or a temperature the
    engine does not hold."""
    k1 = per_kelvin(s)
    want = s.gap_m / s.length_m
    if k1 == 0 or want > _lift(TOP_TURN):
        return None
    lo, hi = 0.0, TOP_TURN
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if _lift(mid) < want:
            lo = mid
        else:
            hi = mid
    # The contact is above: the strip must bend up, by warming where κ₁ is
    # positive, by cooling where it is negative.
    at = REF_C + hi / s.length_m / k1
    return at if COLDEST_C <= at <= HOTTEST_C else None


@dataclass(frozen=True)
class BimetalFigures:
    #: ΔT from the flat strip's 20 °C.
    delta_k: float
    #: α·ΔT: how much each layer would lengthen on its own, and their difference Δε.
    free_top: float
    free_bottom: float
    misfit: float
    #: c and κ: the strain at the bond, the curvature (1/m) and its radius (None when flat).
    bond_strain: float
    curvature_per_m: float
    radius_m: float | None
    #: κ₁: the curvature a kelvin.
    per_kelvin: float
    #: 1/a against the best thicknesses, and their ratio h_top/h_bottom.
    share_of_best: float
    best_ratio: float
    #: The tip: where it is, how far it has turned (degrees), how far it rises a kelvin.
    tip_x_m: float
    tip_y_m: float
    tip_deg: float
    travel_per_k_m: float
    #: When the contact closes, and whether it is closed now.
    switch_c: float | None
    closed: bool


def figures(s: Strip) -> BimetalFigures:
    """The page's numbers for the strip ``s``."""
    delta = s.temp_c - REF_C
    c, k = bend(s)
    k1 = per_kelvin(s)
    x, y, turn = tip(s)
    free_top = MATERIALS[s.top][0] * delta
    free_bottom = MATERIALS[s.bottom][0] * delta
    return BimetalFigures(
        delta_k=delta,
        free_top=free_top,
        free_bottom=free_bottom,
        misfit=free_bottom - free_top,
        bond_strain=c,
        curvature_per_m=k,
        radius_m=None if k == 0 else 1 / abs(k),
        per_kelvin=k1,
        share_of_best=share_of_best(s),
        best_ratio=best_ratio(s),
        tip_x_m=x,
        tip_y_m=y,
        tip_deg=math.degrees(turn),
        travel_per_k_m=k1 * s.length_m**2 / 2,
        switch_c=switch_c(s),
        closed=y >= s.gap_m,
    )
