"""The bathtub vortex: water turning slowly in a vessel drains through a hole in
its floor, and over the drain a funnel opens whose depth grows with the outflow.

The exhibit is a glass vessel seen from the side, a drain in the middle of its
floor whose outflow a valve sets; a pump feeds the water back along the wall, so
the level far from the axis stays where it is and the water keeps turning
slowly there. Over the drain the surface dips into a narrow funnel, deeper the
more water flows out.

**The swirl** (:func:`circulation_m2_s`). The water turns at ``v_R`` along the
wall, ``R`` = 15 cm from the axis: its circulation ``Γ = 2π·R·v_R``. Drawn
inwards by the outflow it keeps its angular momentum, ``r·v`` the same at every
radius, so outside a narrow core it goes round as a line vortex,
``v = Γ/(2πr)``: faster the closer to the axis (B. Lautrup, *Physics of
Continuous Matter*, draft chapter 23, "Whirls and vortices", 2004, §23.3:
"the vortex acquires the characteristic shape of a line vortex, vφ ≈ C/r, far
from the core").

**The core** (:func:`speed_m_s`). Near the axis friction makes the water turn as
one body; the outflow's pull, which stretches the core along the axis, holds it
against spreading. Burgers' vortex is that balance, an exact solution of the
Navier–Stokes equations (Wikipedia, "Burgers vortex"; Lautrup's (23-13)):
``v_r = −a·r``, ``v_z = 2a·z``, ``v = Γ/(2πr)·(1 − exp(−a·r²/(2ν_t)))``, its
core radius ``c = √(2ν_t/a)``; the fastest water at ``√x*·c``, where
``1 + 2x* = e^(x*)``, 1.121 core radii.

**The pull** (:func:`strain_s`). As Odgaard (*J. Hydraul. Eng.* 112, 610, 1986)
applies Burgers' vortex to a drain, in Clemens and Duinmeijer's account (8th
Int. Conf. on Sewer Processes and Networks, Rotterdam, 2016, eqs. (2), (7),
(8)): the water's downward speed grows from naught at the surface to the
drain's mean speed at the floor, ``2a·H = 4Q/(πD²)``, so ``a = 2Q/(πD²H)``;
the viscosity is the water's and an eddy viscosity from the core's shear,
``ν_t = ν + k·Γ``, ``k ≈ 6·10⁻⁵`` (Odgaard's estimate as they quote it).

**The funnel** (:func:`dip_m`, :func:`funnel_m`). Where the water goes round,
the pressure falls inwards by ``ρv²/r``; the surface, at the air's pressure,
sinks with it, ``dh/dr = v²/(g·r)`` (Lautrup's (23-23)). Summed from the axis
out, the funnel is ``s = ln 2·Γ²/(4π²·g·c²)`` deep (his (23-24) and (23-25),
"k = 0.693147"), so ``s ∝ Γ²·Q``: twice the outflow, twice as deep. At a radius
``r`` the dip is ``Γ²/(8π²·g·c²)·J(r²/c²)``, ``J(x) = (1 − e^(−x))²/x +
2·(E₁(x) − E₁(2x))``, worked out here by parts; far out it is the line
vortex's ``Γ²/(8π²·g·r²)``. The exponential integral ``E₁`` by its series up to
1 and its continued fraction beyond (Numerical Recipes' ``expint``). Where the
funnel reaches the floor, air is drawn down the drain (Andersen et al.: "the
air-filled core extends all the way down through the drain hole").

**The bucket** (:func:`bucket_m`). Turning the water in the vessel as one body
at the same speed along the wall, as the rotating bucket does (the page
``parabola``), dips its middle only ``v_R²/(2g)`` below the wall's level:
``z = ω²r²/(2g)`` (Menker and Herczyński, *Am. J. Phys.* 88, 475, 2020).

**The exhibit's vessel** (:class:`Drain`). 30 cm across, 50 cm of water, a
drain 2 cm across, 4 litres a minute, the water going round at 5 cm/s along the
wall (assumed: no source gives an exhibit's sizes). The funnel is 11.0 cm deep
and reaches the drain at 18.2 litres a minute.

**What it leaves out.** How the drain's water really reaches it: Andersen,
Bohr, Stenum, Juul Rasmussen and Lautrup (*Phys. Rev. Lett.* 91, 104502, 2003)
found most of it flowing in along the floor in a thin boundary layer and rising
round a narrow "drainpipe" of falling water, so the stretching near the surface
is weaker than an even pull from the surface down to the drain; Clemens and
Duinmeijer found Odgaard's model "highly overestimates" the depth of the
funnels they measured. Surface tension at the funnel's tip, the bubbles that
tear off it, waves on the funnel; the water the funnel pushes aside, which
raises the level; that the drain's speed is not quite even across it; how the
swirl itself is made and lost at the walls.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: Water at 20 °C: 1.0016 mPa·s (Wikipedia, "Viscosity", after the CRC
#: Handbook) and 998.2 kg/m³ (Wikipedia, "Properties of water").
WATER_PA_S = 1.0016e-3
WATER_KG_M3 = 998.2
#: Its kinematic viscosity ``ν``, m²/s.
NU = WATER_PA_S / WATER_KG_M3
#: Odgaard's eddy viscosity a unit of circulation, ``k`` in ``ν_t = ν + k·Γ``.
EDDY_K = 6e-5
#: The vessel's radius, m: where the swirl ``v_R`` is set.
VESSEL_M = 0.15
#: Litres a minute in m³/s.
L_MIN = 1e-3 / 60

#: The outflow, the swirl along the wall, the drain across and the water's
#: depth the engine takes.
OUTFLOW_L_MIN = (0.1, 200.0)
SWIRL_M_S = (0.0, 1.0)
DRAIN_M = (0.005, 0.1)
DEPTH_M = (0.05, 2.0)

_EULER = 0.5772156649015329


def _fastest_x() -> float:
    """``x*`` with ``1 + 2x* = e^(x*)``: where ``(1 − e^(−x))/√x`` peaks, so the
    fastest water is ``√x*`` core radii out. Newton's method from 1.25."""
    x = 1.25
    for _ in range(50):
        step = (math.exp(x) - 1 - 2 * x) / (math.exp(x) - 2)
        x -= step
        if abs(step) < 1e-15:
            break
    return x


#: The fastest water's radius in core radii, ``√x*`` = 1.1209.
FASTEST = math.sqrt(_fastest_x())


@dataclass(frozen=True)
class Drain:
    #: Q: what flows out through the drain, litres a minute.
    outflow_l_min: float = 4.0
    #: v_R: the water's speed round the axis along the wall, 15 cm out.
    swirl_m_s: float = 0.05
    #: D: the drain across.
    drain_m: float = 0.02
    #: H: the water's depth far from the axis.
    depth_m: float = 0.5

    def __post_init__(self) -> None:
        low, high = OUTFLOW_L_MIN
        if not (math.isfinite(self.outflow_l_min) and low <= self.outflow_l_min <= high):
            raise ValueError(f"the outflow is {low:g} to {high:g} litres a minute")
        if not (math.isfinite(self.swirl_m_s) and SWIRL_M_S[0] <= self.swirl_m_s <= SWIRL_M_S[1]):
            raise ValueError("the water goes round at naught to 1 m/s along the wall")
        if not (math.isfinite(self.drain_m) and DRAIN_M[0] <= self.drain_m <= DRAIN_M[1]):
            raise ValueError("the drain is 5 mm to 10 cm across")
        if not (math.isfinite(self.depth_m) and DEPTH_M[0] <= self.depth_m <= DEPTH_M[1]):
            raise ValueError("the water is 5 cm to 2 m deep")
        if drain_speed_m_s(self) > free_fall_m_s(self):
            raise ValueError("more flows out than the drain takes in free fall from the surface")


def drain_speed_m_s(d: Drain) -> float:
    """``U = 4Q/(πD²)``: the mean speed through the drain."""
    return 4 * d.outflow_l_min * L_MIN / (math.pi * d.drain_m**2)


def free_fall_m_s(d: Drain) -> float:
    """``√(2gH)``: Torricelli's speed, the most a drain under ``H`` of water lets through."""
    return math.sqrt(2 * G * d.depth_m)


def most_l_min(d: Drain) -> float:
    """The outflow at which the drain's mean speed is free fall's: no more can flow out."""
    return free_fall_m_s(d) * math.pi * d.drain_m**2 / 4 / L_MIN


def circulation_m2_s(d: Drain) -> float:
    """``Γ = 2π·R·v_R``: the swirl along the wall as a circulation."""
    return 2 * math.pi * VESSEL_M * d.swirl_m_s


def eddy_m2_s(d: Drain) -> float:
    """``ν_t = ν + k·Γ``: the water's viscosity and Odgaard's eddy viscosity."""
    return NU + EDDY_K * circulation_m2_s(d)


def strain_s(d: Drain) -> float:
    """``a = 2Q/(πD²H)``: the pull along the axis, from naught at the surface to
    the drain's mean speed at the floor, ``2a·H = U``."""
    return 2 * d.outflow_l_min * L_MIN / (math.pi * d.drain_m**2 * d.depth_m)


def core_m(d: Drain) -> float:
    """``c = √(2ν_t/a)``: the radius inside which the water turns as one body."""
    return math.sqrt(2 * eddy_m2_s(d) / strain_s(d))


def speed_m_s(d: Drain, r_m: float) -> float:
    """``v = Γ/(2πr)·(1 − exp(−r²/c²))``: Burgers' vortex, how fast the water
    goes round ``r_m`` from the axis."""
    if not (math.isfinite(r_m) and r_m >= 0):
        raise ValueError("a radius is naught or more")
    if r_m == 0:
        return 0.0
    c = core_m(d)
    return circulation_m2_s(d) / (2 * math.pi * r_m) * -math.expm1(-((r_m / c) ** 2))


def e1(x: float) -> float:
    """The exponential integral ``E₁(x) = ∫ₓ^∞ e^(−t)/t dt`` for ``x > 0``: its
    series up to 1, its continued fraction beyond (modified Lentz)."""
    if not (math.isfinite(x) and x > 0):
        raise ValueError("E₁ is taken of a positive number")
    if x <= 1:
        total, term = 0.0, 1.0
        for n in range(1, 80):
            term *= -x / n
            total -= term / n
            if abs(term / n) < 1e-17 * abs(total):
                break
        return -_EULER - math.log(x) + total
    b = x + 1
    c, dd = 1e300, 1 / b
    h = dd
    for i in range(1, 1000):
        a = -i * i
        b += 2
        dd = 1 / (a * dd + b)
        c = b + a / c
        step = c * dd
        h *= step
        if abs(step - 1) < 1e-16:
            break
    return h * math.exp(-x)


def tail(x: float) -> float:
    """``J(x) = ∫ₓ^∞ (1 − e^(−t))²/t² dt = (1 − e^(−x))²/x + 2·(E₁(x) − E₁(2x))``:
    the funnel's dip ``x = r²/c²`` out, in units of ``Γ²/(8π²·g·c²)``; ``2 ln 2`` on
    the axis."""
    if not (math.isfinite(x) and x >= 0):
        raise ValueError("the tail is taken from naught or more")
    if x == 0:
        return 2 * math.log(2)
    return math.expm1(-x) ** 2 / x + 2 * (e1(x) - e1(2 * x))


def dip_m(d: Drain, r_m: float) -> float:
    """How far the surface ``r_m`` from the axis lies below the level far out:
    ``dh/dr = v²/(g·r)`` summed from ``r_m`` outwards."""
    if not (math.isfinite(r_m) and r_m >= 0):
        raise ValueError("a radius is naught or more")
    c = core_m(d)
    scale = (circulation_m2_s(d) / (2 * math.pi)) ** 2 / (2 * G * c**2)
    return scale * tail((r_m / c) ** 2)


def funnel_m(d: Drain) -> float:
    """``s = ln 2·Γ²/(4π²·g·c²)``: how deep the funnel reaches below the level."""
    return math.log(2) * (circulation_m2_s(d) / (2 * math.pi)) ** 2 / (G * core_m(d) ** 2)


def critical_l_min(d: Drain) -> float | None:
    """The outflow at which the funnel reaches the floor, at this swirl: the
    funnel's depth grows as the outflow (``c²`` falls as ``1/Q``). None without a
    swirl, where no outflow makes a funnel."""
    deep = funnel_m(d)
    return None if deep == 0 else d.outflow_l_min * d.depth_m / deep


def fastest_r_m(d: Drain) -> float:
    """Where the water goes round fastest: ``√x*·c``."""
    return FASTEST * core_m(d)


def spin_hz(d: Drain) -> float:
    """``Γ/(4π²·c²)``: how many turns a second the core makes as one body."""
    return circulation_m2_s(d) / (4 * math.pi**2 * core_m(d) ** 2)


def bucket_m(d: Drain) -> float:
    """``v_R²/(2g)``: how far the middle would lie below the wall if the water
    turned as one body at the same speed along the wall, as in the rotating bucket."""
    return d.swirl_m_s**2 / (2 * G)


@dataclass(frozen=True)
class DrainFigures:
    #: Γ, ν_t, a and c.
    circulation_m2_s: float
    eddy_m2_s: float
    strain_s: float
    core_m: float
    #: s: the funnel's depth below the level, and whether it reaches the floor.
    funnel_m: float
    reaches_drain: bool
    #: The outflow at which it would; None without a swirl.
    critical_l_min: float | None
    #: The fastest water: where and how fast; the core's turns a second.
    fastest_r_m: float
    fastest_m_s: float
    spin_hz: float
    #: U, and the most the drain lets through.
    drain_speed_m_s: float
    most_l_min: float
    #: The middle's dip if the water turned as one body.
    bucket_m: float


def figures(d: Drain) -> DrainFigures:
    """The page's numbers for ``d``."""
    deep = funnel_m(d)
    fastest = fastest_r_m(d)
    return DrainFigures(
        circulation_m2_s=circulation_m2_s(d),
        eddy_m2_s=eddy_m2_s(d),
        strain_s=strain_s(d),
        core_m=core_m(d),
        funnel_m=deep,
        reaches_drain=deep >= d.depth_m,
        critical_l_min=critical_l_min(d),
        fastest_r_m=fastest,
        fastest_m_s=speed_m_s(d, fastest),
        spin_hz=spin_hz(d),
        drain_speed_m_s=drain_speed_m_s(d),
        most_l_min=most_l_min(d),
        bucket_m=bucket_m(d),
    )
