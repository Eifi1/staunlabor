"""The magnet that turns (the page ``einsteindehaas``): an iron rod hangs on a thread in a coil; reverse its magnetism
and the rod turns, because the electrons that make the magnetism carry angular momentum.

**The coupling.** English Wikipedia, "Einstein–de Haas effect": an electron on an orbit has the magnetic moment
``μ = (e/2m)·j``, one that only spins ``μ ≈ 2·(e/2m)·j``. For a body ``λ = ΔJ/ΔM = 2m/(e·g')``, with ``g' = 1`` if all
its magnetism came from orbits, 2.0023 if all came from spin; for iron ``g' = 1.919 ± 0.002`` was measured (G. G. Scott
1959). No torque acts along the rod, so what the electrons gain the rod must lose.

**One reversal.** A. Einstein and W. J. de Haas, "Experimental proof of the existence of Ampère's molecular currents"
(KNAW Proceedings 18 I, 1915, pp. 696–711, read from the academy's scan), § 2: the magnetism ``M`` of the volume ``V``
turned round gives ``Q·ω = 2·λ·M·V``. With ``Q = ½·ρ·V·R²·(1 + x)``, ``x`` the share the mirror and its holder add,
``ω = 4·λ·M/(ρ·R²·(1 + x))``: the length drops out. Electrons are negative, so the rod turns the way a right hand's
fingers point when the thumb points along the *change* of the magnetism (their equation 5 with its sign).

**The swing.** Their equation 6 without its driving term between two reversals: ``a″ + 2κ·a′ + ω₀²·a = 0``, solved in
closed form (:func:`advance`); a reversal is a jump of the speed (:func:`reverse`), as in their § 3's "limiting case".
The page's ``swing_s`` is the period of the damped swing and ``fade_s = 1/κ``.

**In time.** Reversed every ``h = swing_s/(2·beat)``, the swing settles where the state after a reversal is the last
one's with the opposite sign: ``(I + P(h))·s = (0, ω)`` (:func:`settled_rad`; derived, exact, where the paper keeps the
first term of a Fourier series, its equations 15 and 16; in time and with little damping both give ``ω/(π·κ)``).

**The spot.** A mirror turned by ``a`` turns the light by ``2a``; at the distance ``D`` the spot moves ``2·a·D`` along a
scale bent round the rod, and its band is twice that to and fro, ``4·a·D``, the paper's "double deviation".

**What it leaves out.** What makes the real experiment hard: the Earth's field and the coil's pull on a rod that hangs or
is magnetised a little askew (with no compensation the authors saw 3 cm instead of 0.45), a field that is not even, a
magnetism that takes time to turn round, or stays short of full near the ends. The magnetism here is even through the
whole rod and turns round at once.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: CODATA's elementary charge and electron mass, and the electron's g-factor without its sign.
CHARGE_C = 1.602176634e-19
ELECTRON_KG = 9.1093837139e-31
SPIN_G = 2.00231930436092
#: g' of what could carry a magnet's magnetism: orbits alone, iron as measured, spin alone.
G_OF = {"orbit": 1.0, "iron": 1.919, "spin": SPIN_G}
#: Iron's density, kg/m³ (Jones et al., arXiv:2203.11238, table 1).
DENSITY_KG_M3 = 7874.0

#: The bounds of what the page sets.
DIAMETERS_MM = (1.0, 10.0)
#: Up to full magnetism: 218.04 emu/g at 294 K (the same paper) times the density is 1717 kA/m.
MAGNETS_KA_M = (100.0, 1717.0)
EXTRAS_PCT = (0.0, 60.0)
SWINGS_S = (0.02, 8.0)
FADES_S = (0.5, 40.0)
SCALES_M = (0.3, 20.0)
BEATS = (0.5, 1.5)
#: The most seconds one call follows the rod.
MOST_S = 120.0


def _within(value: float, bounds: tuple[float, float], words: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(words)


@dataclass(frozen=True)
class Rod:
    #: 2R: across the rod.
    diameter_mm: float = 2.0
    #: M: its magnetism along its axis, up or down.
    magnet_ka_m: float = 1700.0
    #: What carries the magnetism: a key of ``G_OF``.
    bearer: str = "iron"
    #: x: the moment of inertia the mirror and its holder add to the rod's, per cent.
    extra_pct: float = 20.0
    #: The time of a swing to and fro on its thread.
    swing_s: float = 4.0
    #: 1/κ: the time in which a swing left alone shrinks to 37 %.
    fade_s: float = 10.0
    #: D: from the mirror to the scale.
    scale_m: float = 2.0
    #: How often the magnetism goes up and down again in the time of one swing.
    beat: float = 1.0

    def __post_init__(self) -> None:
        if self.bearer not in G_OF:
            raise ValueError("the magnetism is carried by orbits, by spin, or as in iron")
        _within(self.diameter_mm, DIAMETERS_MM, "the rod is 1 to 10 mm thick")
        _within(self.magnet_ka_m, MAGNETS_KA_M, "the rod is magnetised to 100 to 1717 kA/m")
        _within(self.extra_pct, EXTRAS_PCT, "mirror and holder add 0 to 60 % of the rod's inertia")
        _within(self.swing_s, SWINGS_S, "a swing takes 0.02 to 8 s")
        _within(self.fade_s, FADES_S, "a swing fades in 0.5 to 40 s")
        _within(self.scale_m, SCALES_M, "the scale stands 0.3 to 20 m away")
        _within(self.beat, BEATS, "the reversals come at 0.5 to 1.5 times the swing's beat")


#: The second apparatus of 1915 (§ 7): 1.7 mm across, "1300" for the magnetism (gauss, which is kA/m), a moment of
#: inertia of 0.0126 where the bare rod has 0.0102, resonance at 49.6 a second (read off their figure 2), a damping of
#: 2π·0.124 a second (their table and equation 17), the scale 145 cm away.
BERLIN = Rod(1.7, 1300.0, "iron", 23.5, 1 / 49.6, 1.2835, 1.45, 1.0)


@dataclass(frozen=True)
class Swing:
    """The rod now: the angle from rest and its speed, seen from above against the clock, its north pole up or down,
    how often it was reversed, the seconds gone and those until the next reversal in time."""

    angle: float = 0.0
    rate: float = 0.0
    up: bool = True
    count: int = 0
    t: float = 0.0
    wait_s: float = 0.0


def _omega(rod: Rod) -> float:
    """The damped swing's angular frequency."""
    return 2 * math.pi / rod.swing_s


def ratio_kg_c(rod: Rod) -> float:
    """``λ = 2m/(e·g')``: the angular momentum that goes with a magnetic moment of one A·m²."""
    return 2 * ELECTRON_KG / (CHARGE_C * G_OF[rod.bearer])


def kick_rad_s(rod: Rod) -> float:
    """``ω = 4·λ·M/(ρ·R²·(1 + x))``: the speed one reversal gives the rod."""
    radius = rod.diameter_mm / 2000
    inertia = DENSITY_KG_M3 * radius**2 * (1 + rod.extra_pct / 100)
    return 4 * ratio_kg_c(rod) * rod.magnet_ka_m * 1000 / inertia


def spin_share(rod: Rod) -> float:
    """``(g' − 1)·g/((g − 1)·g')``: the part of the magnetism that is the electrons' spin."""
    g = G_OF[rod.bearer]
    return (g - 1) * SPIN_G / ((SPIN_G - 1) * g)


def _after(rod: Rod, angle: float, rate: float, seconds: float) -> tuple[float, float]:
    """The free damped swing that much later, in closed form."""
    fade, w = 1 / rod.fade_s, _omega(rod)
    c, s = math.cos(w * seconds), math.sin(w * seconds) / w
    left = math.exp(-fade * seconds)
    own = w * w + fade * fade
    return (
        left * (angle * (c + fade * s) + rate * s),
        left * (rate * (c - fade * s) - own * angle * s),
    )


def reverse(rod: Rod, now: Swing) -> Swing:
    """The magnetism turned round at once: from up to down the rod is kicked clockwise, seen from above."""
    kick = kick_rad_s(rod)
    return replace(now, rate=now.rate + (-kick if now.up else kick), up=not now.up, count=now.count + 1)


def advance(rod: Rod, now: Swing, seconds: float, in_time: bool) -> Swing:
    """The rod ``seconds`` later; ``in_time``: its magnetism reversed whenever ``wait_s`` has run out."""
    if not (math.isfinite(seconds) and 0 <= seconds <= MOST_S):
        raise ValueError(f"the rod is followed for naught to {MOST_S:g} s at once")
    left = seconds
    while in_time and now.wait_s <= left:
        angle, rate = _after(rod, now.angle, now.rate, now.wait_s)
        left -= now.wait_s
        now = reverse(rod, replace(now, angle=angle, rate=rate, t=now.t + now.wait_s))
        now = replace(now, wait_s=rod.swing_s / (2 * rod.beat))
    angle, rate = _after(rod, now.angle, now.rate, left)
    return replace(now, angle=angle, rate=rate, t=now.t + left, wait_s=now.wait_s - left if in_time else 0.0)


def _furthest(rod: Rod, angle: float, rate: float, seconds: float) -> float:
    """The largest angle, whichever side, from a state over the next ``seconds``: at an end or at the first turn."""
    fade, w = 1 / rod.fade_s, _omega(rod)
    turn = math.atan2(rate * w, (w * w + fade * fade) * angle + fade * rate) % math.pi / w
    ends = (abs(angle), abs(_after(rod, angle, rate, seconds)[0]))
    return max(*ends, abs(_after(rod, angle, rate, min(turn, seconds))[0]))


def reach_rad(rod: Rod, now: Swing) -> float:
    """How far to either side the rod swings from here if its magnetism is left alone."""
    return _furthest(rod, now.angle, now.rate, rod.swing_s / 2)


def once_rad(rod: Rod) -> float:
    """How far one reversal turns the rod out of rest."""
    return _furthest(rod, 0.0, kick_rad_s(rod), rod.swing_s)


def settled_rad(rod: Rod) -> float:
    """How far the rod swings once reversing in the page's beat has gone on for long."""
    h = rod.swing_s / (2 * rod.beat)
    # The columns of P(h): what the angle alone and the speed alone become.
    aa, ra = _after(rod, 1.0, 0.0, h)
    ar, rr = _after(rod, 0.0, 1.0, h)
    share = kick_rad_s(rod) / ((1 + aa) * (1 + rr) - ar * ra)
    return _furthest(rod, -ar * share, (1 + aa) * share, h)


@dataclass(frozen=True)
class RodFigures:
    #: The speed one reversal gives, and the time a free rod would need for a turn at it.
    kick_rad_s: float
    turn_s: float
    #: How far one reversal moves the spot, m; the settled band from end to end, and with orbits alone.
    once_m: float
    settled_m: float
    orbit_m: float
    #: The part of the magnetism that is spin.
    spin_share: float


def figures(rod: Rod) -> RodFigures:
    """The page's numbers for ``rod``."""
    kick = kick_rad_s(rod)
    return RodFigures(
        kick_rad_s=kick,
        turn_s=2 * math.pi / kick,
        once_m=2 * once_rad(rod) * rod.scale_m,
        settled_m=4 * settled_rad(rod) * rod.scale_m,
        orbit_m=4 * settled_rad(replace(rod, bearer="orbit")) * rod.scale_m,
        spin_share=spin_share(rod),
    )
