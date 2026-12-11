"""Euler's disk: a heavy disc that rolls ever flatter, whirrs ever faster, and
then lies still all at once (the page ``disk``).

The exhibit is a heavy steel ring or disc spun on a smooth, slightly concave
base. It rolls round and round on its edge, its tilt falling, the whirr of its
contact rising in pitch, until it lies flat with a short clatter.

**The steady motion** (McDonald & McDonald 2000; Moffatt, *Nature* 404, 833
(2000)). A thin uniform disc of mass ``M`` and radius ``a`` rolls without
slipping on a level plane, tilted by ``α`` against it, its centre at rest. Its
contact point runs round a circle at the rate ``Ω``, and the disc turns about
the line from its centre to the contact at ``ω = Ω·sin α``; its angular
momentum there is ``(M·a²/4)·ω``. Gravity's torque about the centre turns that
momentum round the vertical at ``Ω``, which gives ``Ω²·sin α = 4g/a``; Moffatt
works with small tilts, ``Ω² = 4g/(a·α)``, and so does this module throughout.
The face, and a mark on it, turns only at ``Ω·(1 − cos α) ≈ Ω·α²/2``.

**The energy.** The centre stands ``a·α`` above the table, the motion holds
``½·(M·a²/4)·(Ω·α)²``: together ``E = (3/2)·M·g·a·α``, two thirds height and
one third motion. Less energy is a smaller tilt, and a smaller tilt a faster
``Ω``: the disc whirrs faster as it loses energy.

**Where the energy goes** (Moffatt). Into the air in the thin wedge under the
disc, squeezed out and drawn back at every turn: ``Φ = π·μ·g·a²/α²``, ``μ`` the
air's viscosity. ``dE/dt = −Φ`` gives ``d(α³)/dt = −2π·μ·a/M``: the cube of the
tilt falls in a straight line, ``α = A·(t₀ − t)^(1/3)`` with
``A = (2π·μ·a/M)^(1/3)``, ``Ω ∝ (t₀ − t)^(−1/6)``, and the disc lies flat at
``t₀ = α₀³·M/(2π·μ·a)``, a finite time, after a finite number of turns: the
contact has gone round ``φ = (6/5)·Ω₀·t₀·(1 − (1 − t/t₀)^(5/6))`` and the
face ``(Ω₀·α₀²·t₀/3)·(1 − (1 − t/t₀)^(3/2))``. Closed forms: nothing is
stepped.

**Where the model ends** (Moffatt). The centre falls ever faster towards the
end, ``a·|α̈| = (2/9)·a·A·(t₀ − t)^(−5/3)``; once that is more than ``g`` the
table would have to pull the disc down, so it leaves the table. That is
``τ = (2a/(9g))^(3/5)·(2π·μ·a/M)^(1/5)`` before ``t₀``; there the run ends and
the disc lies flat.

**The disc.** The toy's, 3.75 cm in radius and 400 g (Bildsten, after
Moffatt's figure), and the page's other sizes the same disc scaled, its mass
with the cube of its radius. The air at 20 °C: ``η = 2.791·10⁻⁷·T^0.7355``
Pa·s at ``T = 293.15`` K (Wikipedia, "Viscosity", §Air) is 1.821·10⁻⁵.

**What it leaves out, and why.** Everything but Moffatt's air: rolling
friction and slipping at the contact, the boundary layer the air forms when
the gap is wide (Bildsten 2002), the disc's thickness and rounded edge, the
concave base (the plane is flat here), the start from upright and the wobble
about the steady motion. The page computes Moffatt's model as he wrote it,
because it is the one closed form that ends in a finite time; the
measurements since (van den Engh et al. in a vacuum, 2000; Easwar et al.
2002; Caps et al. 2004; Leine 2009; Thorne et al. 2026) found rolling friction
taking most of the energy and other exponents, and the page says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: The air's viscosity at 20 °C, Pa·s: ``2.791·10⁻⁷·293.15^0.7355`` rounded.
AIR_VISCOSITY_PA_S = 1.82e-5

#: The toy, Euler's Disk: its radius (3.75 cm) and mass (400 g), as Bildsten
#: gives them from Moffatt's figure.
TOY_RADIUS_M = 0.0375
TOY_MASS_KG = 0.4

#: ``I/(M·a²)`` of a thin uniform disc about a diameter: the ``k = 1/4`` of
#: ``L = k·M·a²·ω``.
DIAMETER_INERTIA = 0.25


@dataclass(frozen=True)
class Disc:
    #: ``a``: the disc's radius.
    radius_m: float = TOY_RADIUS_M
    #: ``M``.
    mass_kg: float = TOY_MASS_KG
    #: ``α₀``: the tilt between the disc and the table when the clock starts.
    tilt_deg: float = 10.0

    def __post_init__(self) -> None:
        if not 0.005 <= self.radius_m <= 0.2:
            raise ValueError("the disc's radius is between 5 mm and 20 cm")
        if not 0.001 <= self.mass_kg <= 50.0:
            raise ValueError("the disc weighs between 1 g and 50 kg")
        # Moffatt's small tilts: at 20° the steady motion's Ω is 1 % off the exact one.
        if not 1.0 <= self.tilt_deg <= 20.0:
            raise ValueError("the disc starts tilted between 1° and 20°")


def scaled(radius_m: float, tilt_deg: float) -> Disc:
    """The toy's disc made larger or smaller, every length alike: its mass
    goes with the cube of its radius."""
    return Disc(radius_m=radius_m, mass_kg=TOY_MASS_KG * (radius_m / TOY_RADIUS_M) ** 3, tilt_deg=tilt_deg)


def drain_rad3_s(d: Disc) -> float:
    """``A³ = 2π·μ·a/M``: how fast the cube of the tilt falls, rad³/s."""
    return 2 * math.pi * AIR_VISCOSITY_PA_S * d.radius_m / d.mass_kg


def stop_s(d: Disc) -> float:
    """``t₀ = α₀³·M/(2π·μ·a)``: when the disc lies flat."""
    return math.radians(d.tilt_deg) ** 3 / drain_rad3_s(d)


def lift_off_s(d: Disc) -> float:
    """``τ``: how long before ``t₀`` the centre's fall would need more than
    ``g``, where ``(2/9)·a·A·τ^(−5/3) = g``."""
    return (2 * d.radius_m * drain_rad3_s(d) ** (1 / 3) / (9 * G)) ** 0.6


def end_s(d: Disc) -> float:
    """When the run ends: the disc leaves the table and lies flat."""
    return stop_s(d) - lift_off_s(d)


def tilt_rad(d: Disc, t: float) -> float:
    """``α = (A³·(t₀ − t))^(1/3)``, the model's tilt at ``t``, up to ``t₀``,
    where it reaches naught; past the lift-off too, where :func:`state` no
    longer uses it."""
    t0 = stop_s(d)
    if not 0 <= t <= t0:
        raise ValueError("the tilt is the model's from the start until the disc lies flat")
    return (drain_rad3_s(d) * (t0 - t)) ** (1 / 3)


def whirr_rad_s(radius_m: float, tilt: float) -> float:
    """``Ω = √(4g/(a·α))``: how fast the contact runs round, at a small tilt."""
    return math.sqrt(4 * G / (radius_m * tilt))


def potential_j(d: Disc, tilt: float) -> float:
    """The centre ``a·α`` above where it lies flat: ``M·g·a·α``."""
    return d.mass_kg * G * d.radius_m * tilt


def kinetic_j(d: Disc, tilt: float) -> float:
    """``½·(M·a²/4)·ω²``, ``ω = Ω·α`` about the line from the centre to the contact."""
    omega = whirr_rad_s(d.radius_m, tilt) * tilt
    return 0.5 * DIAMETER_INERTIA * d.mass_kg * d.radius_m**2 * omega**2


@dataclass(frozen=True)
class DiscState:
    t_s: float
    #: ``α``; naught once it lies still.
    tilt_rad: float
    #: ``Ω``, the contact's rate round the table; naught once it lies still.
    whirr_rad_s: float
    #: ``Ω·α²/2``, how fast the face (a mark on it) turns round the vertical.
    face_rad_s: float
    #: How far the contact has gone round, and the face, since the start.
    turned_rad: float
    face_turned_rad: float
    potential_j: float
    kinetic_j: float
    #: ``a·|α̈|``, how fast the centre's fall speeds up.
    fall_m_s2: float
    #: Lying flat: the run has passed the lift-off.
    still: bool


def _turned(d: Disc, t: float) -> tuple[float, float]:
    """The contact's turn ``(6/5)·Ω₀·t₀·(1 − x^(5/6))`` and the face's
    ``(Ω₀·α₀²·t₀/3)·(1 − x^(3/2))``, ``x = 1 − t/t₀``: ``Ω`` and ``Ω·α²/2``
    integrated from the start."""
    t0 = stop_s(d)
    a0 = math.radians(d.tilt_deg)
    w0 = whirr_rad_s(d.radius_m, a0)
    x = (t0 - t) / t0
    return 1.2 * w0 * t0 * (1 - x ** (5 / 6)), w0 * a0 * a0 * t0 / 3 * (1 - x**1.5)


def state(d: Disc, t: float) -> DiscState:
    """The disc ``t`` seconds after the start; from the lift-off on, lying
    flat, turned as far as it went."""
    if t < 0:
        raise ValueError("the clock starts at naught")
    end = end_s(d)
    if t >= end:
        turned, face = _turned(d, end)
        return DiscState(t, 0.0, 0.0, 0.0, turned, face, 0.0, 0.0, 0.0, True)
    alpha = tilt_rad(d, t)
    whirr = whirr_rad_s(d.radius_m, alpha)
    turned, face = _turned(d, t)
    left = stop_s(d) - t
    return DiscState(
        t_s=t,
        tilt_rad=alpha,
        whirr_rad_s=whirr,
        face_rad_s=whirr * alpha * alpha / 2,
        turned_rad=turned,
        face_turned_rad=face,
        potential_j=potential_j(d, alpha),
        kinetic_j=kinetic_j(d, alpha),
        fall_m_s2=2 / 9 * d.radius_m * drain_rad3_s(d) ** (1 / 3) * left ** (-5 / 3),
        still=False,
    )


@dataclass(frozen=True)
class DiskFigures:
    mass_kg: float
    #: At the start: the whirr's frequency ``Ω/2π``, the energy, and the
    #: share of it in motion.
    start_hz: float
    energy_j: float
    kinetic_share: float
    #: ``t₀``, and how long before it the disc leaves the table.
    stop_s: float
    lift_off_s: float
    #: At the lift-off: the tilt and the whirr's frequency.
    end_tilt_deg: float
    end_hz: float
    #: One second before ``t₀`` (or at the start, for a run shorter than that).
    second_tilt_deg: float
    second_hz: float
    #: How often the contact has gone round, and the face, by the lift-off.
    turns: float
    face_turns: float


def figures(d: Disc) -> DiskFigures:
    t0, tau = stop_s(d), lift_off_s(d)
    a0 = math.radians(d.tilt_deg)
    end_tilt = tilt_rad(d, t0 - tau)
    second = tilt_rad(d, max(0.0, t0 - 1.0))
    energy = potential_j(d, a0) + kinetic_j(d, a0)
    turned, face = _turned(d, t0 - tau)
    return DiskFigures(
        mass_kg=d.mass_kg,
        start_hz=whirr_rad_s(d.radius_m, a0) / (2 * math.pi),
        energy_j=energy,
        kinetic_share=kinetic_j(d, a0) / energy,
        stop_s=t0,
        lift_off_s=tau,
        end_tilt_deg=math.degrees(end_tilt),
        end_hz=whirr_rad_s(d.radius_m, end_tilt) / (2 * math.pi),
        second_tilt_deg=math.degrees(second),
        second_hz=whirr_rad_s(d.radius_m, second) / (2 * math.pi),
        turns=turned / (2 * math.pi),
        face_turns=face / (2 * math.pi),
    )
