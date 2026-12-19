"""Bubbles in thick oil: air bubbles rise slowly through silicone oil, each at
a speed that grows with the square of its size, so a larger bubble sent after a
smaller one catches it up and swallows it.

The exhibit is a tall glass column of clear silicone oil with a nozzle at its
foot. The visitor sends up one bubble, then a second; in the thick oil they rise
slowly enough to follow by eye, nearly round, and the second, if larger, catches
the first and the two become one.

**The speed** (:func:`speed_m_s`). In a liquid this viscous the flow round a
bubble a few millimetres across is creeping flow: buoyancy, the oil's weight
the bubble pushes aside less the air's, ``(ρ − ρ_b)·g·(4/3)πR³``, against the
oil's drag, which grows with the speed. A sphere whose surface cannot move
feels Stokes' drag ``6πμRu`` and rises at ``u = (2/9)·(ρ − ρ_b)·g·R²/μ``
(Wikipedia, "Stokes's law"). A bubble's surface slips: the oil drags its skin
along, the air inside circulates, and the drag is less. Hadamard and
Rybczynski (1911) solved the sphere of one fluid in another,
``u = (2/3)·R²·g·(ρ − ρ_b)/μ · (μ + μ_b)/(2μ + 3μ_b)`` (Wikipedia,
"Hadamard–Rybczynski equation"); with the air's viscosity ``μ_b`` fifty
thousand times smaller than the oil's this is ``4πμRu`` for the drag and half
as fast again as the rigid sphere, ``u = g·R²/(3ν)`` (Legendre & Zenit, "Gas
bubble dynamics", arXiv:2501.02988, 2025, eq. 28: "the prefactor is 4π instead
of 6π"). Either way the speed grows with ``R²``: twice the size, four times as
fast.

**Which surface** (:class:`Bubbles` ``surface``). In water a trace of soap or
dirt gathers on a small bubble's skin and stiffens it, and it rises as a rigid
sphere does (Legendre & Zenit, Fig. 5: "a solid sphere used to describe
contaminated bubble"). Silicone oil is non-polar: in Takemura, Magnaudet and
Dimitrakopoulos's experiments (*J. Fluid Mech.* 634, 463, 2009, p. 468) "no
indication of surface contamination was detected", and the drag on bubbles far
from a wall agreed "with values corresponding to clean bubbles subject to a
shear-free boundary condition". Their oils were Shin-Etsu's KF-96, as here.
The page's bubbles are clean; the rigid surface is the comparison.

**The oil** (:func:`density_kg_m3`). Shin-Etsu's KF-96 silicone fluid (the
maker's catalogue, "KF-96 Performance Test Results", §3): its grades from
100 to 1,000,000 mm²/s at 25 °C, their specific gravity at 25 °C, 0.965 to
0.978, taken as kg/m³ by 1000 (the grade at or below the viscosity asked;
between grades a blend, which the catalogue mixes from two); its surface
tension "between 20-21 mN/m" (§14), taken as 21 mN/m. The page's start is
KF-96-1,000cs, 1000 mm²/s and 0.970. Given the kinematic viscosity, the density
enters the speed only through the air's share, ``1 − ρ_b/ρ``.

**The air** inside, at the catalogue's 25 °C and 101,325 Pa: ``ρ_b = p·M/(R·T)``,
1.18 kg/m³ (Wikipedia, "Density of air"), and ``μ_b = 2.791·10⁻⁷·T^0.7355``,
18.4 µPa·s (Wikipedia, "Viscosity", §Air).

**How fast it gets going** (:func:`relaxation_s`). Released, a bubble moves the
oil round it, half its own volume of oil as if carried along (the added mass,
``C_M = 1/2``), and its speed follows ``du/dt = (u∞ − u)/τ``, a first-order
equation, ``u = u∞·(1 − e^(−t/τ))``; for a clean bubble ``τ = d²/(24ν)``, 95 %
of the speed after ``3τ`` (Legendre & Zenit, eqs. 98–100). In this oil that is
under a millisecond: the page lets each bubble start at its full speed. The
history force, which Legendre and Zenit find without noticeable effect on a
rising bubble, is left out.

**How round, how slow** (:func:`inertia_speed_m_s`, :func:`aspect`). Without
inertia a rising bubble stays a sphere whatever its size (Taylor and Acrivos
1964, as Legendre and Zenit state it). With a little, at a Reynolds number
``Re = u·d/ν`` and a Weber number ``We = ρ·u²·d/σ`` below one, it flattens to
``χ = 1 + (5/32)·We`` wide over tall and the drag grows to
``C_D = (16/Re)·(1 + Re/8 + We/12)`` (their eq. 44): figures only, the page's
bubbles rise at the Hadamard–Rybczynski speed. Wikipedia's "Stokes's law": "To
10% error, for instance, velocities need be limited to those giving Re < 1".

**The catch** (:func:`catch`). Both leave the nozzle at the column's foot, the
second ``Δt`` later; each rises at its own speed. The second touches the first
when the distance between their centres has shrunk to the sum of their radii;
then the two are one bubble of both volumes, ``d³ = d₁³ + d₂³``, which rises
faster still from where their volumes' centre was. Derived from the speeds; no
source states it. Equal bubbles never catch each other here. In creeping flow
that holds even with the pull each bubble's flow has on the other: "the two
spheres will sediment with equal velocities and will maintain their initial
distance of separation" (Datt & Elfring, arXiv:1712.03892, 2018, on Stimson and
Jeffery's two spheres, *Proc. R. Soc. Lond. A* 111, 110, 1926). With a little
inertia it does not: of two equal spheres falling one behind the other at
Reynolds numbers of 0.06 to 0.2, "the upper sphere fell faster and accelerated
more than the lower one" (Steinberger, Pruppacher & Neiburger, *J. Fluid
Mech.* 34, 809, 1968). That is how equal bubbles may meet at the exhibit after
all, slowly; the page leaves it out.

**The exhibit's column** (:class:`Bubbles`). 1 m from the nozzle to the
surface (assumed); a bubble of 4 mm and then one of 6 mm, ten seconds apart, in
KF-96-1,000cs. The first rises at 13.1 mm/s, the second at 29.4 mm/s, 2.25 times
as fast; the second touches the first 17.7 s after the first set off, and the
two, now one bubble of 6.5 mm, rise on from 22.7 cm at 34.9 mm/s.

**What it leaves out.** The pull each bubble's flow has on the other (in
creeping flow it falls off only as the distance, and changes nothing for equal
bubbles); the wake's push at a finite Reynolds number (Steinberger et al.); the
oil film between two touching bubbles, which takes a while to drain before they
merge; the column's wall, which slows a bubble near it; the bubbles' growth as
the oil's weight above them lessens (a metre of oil is a tenth of an
atmosphere); the oil's warming and the speed's dependence on it (the catalogue's
viscosities are at 25 °C); the transient and the history force.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: The air in the bubbles at the catalogue's 25 °C and the standard 101,325 Pa:
#: the gas constant, J/(mol·K), and dry air's molar mass, kg/mol (Wikipedia,
#: "Density of air"); its density by the ideal gas law, kg/m³.
AIR_K = 298.15
AIR_PA = 101_325.0
GAS_J_MOL_K = 8.31446261815324
AIR_KG_MOL = 0.0289652
AIR_KG_M3 = AIR_PA * AIR_KG_MOL / (GAS_J_MOL_K * AIR_K)
#: The air's viscosity at 25 °C, Pa·s: 2.791·10⁻⁷·T^0.7355 (Wikipedia, "Viscosity", §Air).
AIR_PA_S = 2.791e-7 * AIR_K**0.7355
#: Shin-Etsu's KF-96: each step's lowest grade, mm²/s at 25 °C, and the
#: specific gravity at 25 °C from there up to the next step (the catalogue's
#: table of general characteristics, 100 to 1,000,000 mm²/s).
GRADES = (
    (100.0, 0.965),
    (200.0, 0.970),
    (5_000.0, 0.975),
    (30_000.0, 0.976),
    (100_000.0, 0.977),
    (500_000.0, 0.978),
)
#: Specific gravity to kg/m³.
WATER_KG_M3 = 1000.0
#: The oil's surface tension against air, N/m: the catalogue's "between 20-21 mN/m".
SURFACE_N_M = 0.021
#: The added mass of a sphere, a share of its volume of liquid (Legendre & Zenit).
ADDED = 0.5
#: From the nozzle to the surface, m (assumed).
COLUMN_M = 1.0
#: The engine's bounds: the oil's viscosity, mm²/s (the catalogue's grades from
#: 100 up); a bubble across, m; the second's delay, s.
VISCOSITY_MM2_S = (100.0, 1_000_000.0)
DIAMETER_M = (2e-4, 0.01)
DELAY_S = (0.0, 600.0)
#: The two surfaces: clean and slipping, or stiffened by dirt as a rigid sphere's.
SURFACES = ("mobile", "rigid")
#: The share of the speed a released bubble reaches after 3τ.
NEARLY = 1 - math.exp(-3)


def _within(x: float, bounds: tuple[float, float]) -> bool:
    return math.isfinite(x) and bounds[0] <= x <= bounds[1]


@dataclass(frozen=True)
class Bubbles:
    #: ν: the oil's kinematic viscosity, mm²/s (1 mm²/s is 1 cSt).
    viscosity_mm2_s: float = 1000.0
    #: d₁ and d₂: the first bubble across and the second, m.
    first_m: float = 0.004
    second_m: float = 0.006
    #: Δt: how long after the first the second leaves the nozzle, s.
    delay_s: float = 10.0
    #: Both bubbles' surface: "mobile" (clean) or "rigid" (contaminated).
    surface: str = "mobile"

    def __post_init__(self) -> None:
        if not _within(self.viscosity_mm2_s, VISCOSITY_MM2_S):
            raise ValueError("the oil's viscosity is 100 to 1,000,000 mm²/s")
        if not (_within(self.first_m, DIAMETER_M) and _within(self.second_m, DIAMETER_M)):
            raise ValueError("a bubble is 0.2 to 10 mm across")
        if not _within(self.delay_s, DELAY_S):
            raise ValueError("the second follows naught to 600 s after the first")
        if self.surface not in SURFACES:
            raise ValueError("a bubble's surface is mobile or rigid")


def _viscosity(viscosity_mm2_s: float) -> None:
    if not _within(viscosity_mm2_s, VISCOSITY_MM2_S):
        raise ValueError("the oil's viscosity is 100 to 1,000,000 mm²/s")


def _diameter(d_m: float) -> None:
    # Any size, not only the bounds of one bubble: two merged ones are up to
    # 2^(1/3) times the largest.
    if not (math.isfinite(d_m) and d_m > 0):
        raise ValueError("a bubble's size is a positive length")


def _surface(surface: str) -> None:
    if surface not in SURFACES:
        raise ValueError("a bubble's surface is mobile or rigid")


def density_kg_m3(viscosity_mm2_s: float) -> float:
    """``ρ``: the catalogue's specific gravity of the grade at or below the
    viscosity, as kg/m³."""
    _viscosity(viscosity_mm2_s)
    gravity = max(sg for grade, sg in GRADES if grade <= viscosity_mm2_s)
    return gravity * WATER_KG_M3


def dynamic_pa_s(viscosity_mm2_s: float) -> float:
    """``μ = ρ·ν``: the oil's dynamic viscosity."""
    return density_kg_m3(viscosity_mm2_s) * viscosity_mm2_s * 1e-6


def speed_m_s(viscosity_mm2_s: float, d_m: float, surface: str) -> float:
    """The rise speed of a bubble ``d_m`` across: Hadamard and Rybczynski's
    ``(2/3)·R²·g·(ρ − ρ_b)/μ · (μ + μ_b)/(2μ + 3μ_b)`` for a clean one, Stokes'
    ``(2/9)·(ρ − ρ_b)·g·R²/μ`` for a rigid one."""
    _diameter(d_m)
    _surface(surface)
    rho, mu, r = density_kg_m3(viscosity_mm2_s), dynamic_pa_s(viscosity_mm2_s), d_m / 2
    if surface == "rigid":
        return 2 / 9 * (rho - AIR_KG_M3) * G * r * r / mu
    return 2 / 3 * r * r * G * (rho - AIR_KG_M3) / mu * (mu + AIR_PA_S) / (2 * mu + 3 * AIR_PA_S)


def drag_n_s_m(viscosity_mm2_s: float, d_m: float, surface: str) -> float:
    """The drag a unit of speed: ``2πμR·(2μ + 3μ_b)/(μ + μ_b)``, ``4πμR`` for a
    clean bubble; ``6πμR`` for a rigid one. Buoyancy over it is the speed."""
    _diameter(d_m)
    _surface(surface)
    mu, r = dynamic_pa_s(viscosity_mm2_s), d_m / 2
    if surface == "rigid":
        return 6 * math.pi * mu * r
    return 2 * math.pi * mu * r * (2 * mu + 3 * AIR_PA_S) / (mu + AIR_PA_S)


def relaxation_s(viscosity_mm2_s: float, d_m: float, surface: str) -> float:
    """``τ``: the air's mass and the oil's added mass over the drag a unit of
    speed, ``(ρ_b + ρ/2)·V/(drag/u)``; ``d²/(24ν)`` for a clean bubble when the
    air's mass is left out."""
    volume = math.pi * d_m**3 / 6
    mass = (AIR_KG_M3 + ADDED * density_kg_m3(viscosity_mm2_s)) * volume
    return mass / drag_n_s_m(viscosity_mm2_s, d_m, surface)


def reynolds(viscosity_mm2_s: float, d_m: float, u_m_s: float) -> float:
    """``Re = u·d/ν``."""
    return u_m_s * d_m / (viscosity_mm2_s * 1e-6)


def weber(viscosity_mm2_s: float, d_m: float, u_m_s: float) -> float:
    """``We = ρ·u²·d/σ``."""
    return density_kg_m3(viscosity_mm2_s) * u_m_s**2 * d_m / SURFACE_N_M


def aspect(viscosity_mm2_s: float, d_m: float, u_m_s: float) -> float:
    """``χ = 1 + (5/32)·We``: Taylor and Acrivos's width over height of a clean
    bubble flattened a little by inertia."""
    return 1 + 5 / 32 * weber(viscosity_mm2_s, d_m, u_m_s)


def inertia_speed_m_s(viscosity_mm2_s: float, d_m: float) -> float:
    """A clean bubble's speed with Taylor and Acrivos's drag,
    ``C_D = (16/Re)·(1 + Re/8 + We/12)``: the drag ``4πμRu`` grows by
    ``1 + Re/8 + We/12``, so ``u·(1 + a·u + b·u²) = u₀`` with ``a = d/(8ν)`` and
    ``b = ρ·d/(12σ)``, ``u₀`` the speed without inertia. Newton's method from
    ``u₀``: the left side is convex and rising, so it comes down monotonically."""
    u0 = speed_m_s(viscosity_mm2_s, d_m, "mobile")
    a = d_m / (8 * viscosity_mm2_s * 1e-6)
    b = density_kg_m3(viscosity_mm2_s) * d_m / (12 * SURFACE_N_M)
    u = u0
    for _ in range(100):
        step = (u * (1 + a * u + b * u * u) - u0) / (1 + 2 * a * u + 3 * b * u * u)
        u -= step
        if abs(step) <= 1e-15 * u:
            break
    return u


def merged_m(b: Bubbles) -> float:
    """``d = (d₁³ + d₂³)^(1/3)``: the one bubble of both volumes."""
    return (b.first_m**3 + b.second_m**3) ** (1 / 3)


def gap_m(b: Bubbles) -> float:
    """How far apart the two bubbles' surfaces are as the second leaves the
    nozzle: the first's centre is ``u₁·Δt`` up; naught or less, they touch."""
    return speed_m_s(b.viscosity_mm2_s, b.first_m, b.surface) * b.delay_s - (b.first_m + b.second_m) / 2


@dataclass(frozen=True)
class Catch:
    #: When the second touches the first, from the first's start, s.
    t_s: float
    #: Where the two bubbles' volumes' centre is then: the merged bubble's start, m.
    height_m: float


def catch(b: Bubbles) -> Catch | None:
    """When and where the second bubble touches the first: at once where they
    touch as it leaves the nozzle; else where the gap closes at ``u₂ − u₁``; none
    where it does not close, or only above the column's surface."""
    u1 = speed_m_s(b.viscosity_mm2_s, b.first_m, b.surface)
    u2 = speed_m_s(b.viscosity_mm2_s, b.second_m, b.surface)
    gap = gap_m(b)
    if gap <= 0:
        t = b.delay_s
    elif u2 > u1:
        t = b.delay_s + gap / (u2 - u1)
    else:
        return None
    z1, z2 = u1 * t, u2 * (t - b.delay_s)
    if z1 > COLUMN_M:
        return None
    v1, v2 = b.first_m**3, b.second_m**3
    return Catch(t_s=t, height_m=(v1 * z1 + v2 * z2) / (v1 + v2))


@dataclass(frozen=True)
class Moment:
    #: The centres' heights above the nozzle, m; None for a bubble not yet
    #: released, already at the surface, or merged into the other.
    first_m: float | None
    second_m: float | None
    merged_m: float | None


def moment(b: Bubbles, t_s: float) -> Moment:
    """Where the bubbles are ``t_s`` after the first leaves the nozzle."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("a moment is naught or more seconds after the start")
    u1 = speed_m_s(b.viscosity_mm2_s, b.first_m, b.surface)
    u2 = speed_m_s(b.viscosity_mm2_s, b.second_m, b.surface)
    met = catch(b)

    def risen(z: float) -> float | None:
        return z if z < COLUMN_M else None

    if met is not None and t_s >= met.t_s:
        u3 = speed_m_s(b.viscosity_mm2_s, merged_m(b), b.surface)
        return Moment(first_m=None, second_m=None, merged_m=risen(met.height_m + u3 * (t_s - met.t_s)))
    second = risen(u2 * (t_s - b.delay_s)) if t_s >= b.delay_s else None
    return Moment(first_m=risen(u1 * t_s), second_m=second, merged_m=None)


@dataclass(frozen=True)
class BubbleFigures:
    #: The oil: ρ and μ.
    density_kg_m3: float
    dynamic_pa_s: float
    #: The two bubbles' speeds, and the second's over the first's.
    first_m_s: float
    second_m_s: float
    ratio: float
    #: Their Reynolds numbers.
    first_re: float
    second_re: float
    #: A clean bubble's flattening (width over height) and its speed with
    #: inertia (Taylor and Acrivos); None for a rigid surface.
    first_aspect: float | None
    second_aspect: float | None
    first_inertia_m_s: float | None
    second_inertia_m_s: float | None
    #: How long each takes to get going, τ.
    first_tau_s: float
    second_tau_s: float
    #: Between the surfaces as the second leaves the nozzle.
    gap_m: float
    #: When and where the second touches the first; None where it does not in the column.
    catch_s: float | None
    catch_m: float | None
    #: The merged bubble across and its speed.
    merged_m: float
    merged_m_s: float
    #: When the first would reach the surface alone, the second alone; when the last one does.
    first_top_s: float
    second_top_s: float
    end_s: float
    #: The gap between the surfaces as the first reaches the top; None where they merged.
    gap_top_m: float | None


def figures(b: Bubbles) -> BubbleFigures:
    """The page's numbers for the two bubbles ``b``."""
    nu = b.viscosity_mm2_s
    u1, u2 = speed_m_s(nu, b.first_m, b.surface), speed_m_s(nu, b.second_m, b.surface)
    clean = b.surface == "mobile"
    d3 = merged_m(b)
    u3 = speed_m_s(nu, d3, b.surface)
    met = catch(b)
    first_top, second_top = COLUMN_M / u1, b.delay_s + COLUMN_M / u2
    end = max(first_top, second_top) if met is None else met.t_s + (COLUMN_M - met.height_m) / u3
    # The second's height as the first reaches the top: naught while it waits at the nozzle.
    below = u2 * max(0.0, first_top - b.delay_s)
    return BubbleFigures(
        density_kg_m3=density_kg_m3(nu),
        dynamic_pa_s=dynamic_pa_s(nu),
        first_m_s=u1,
        second_m_s=u2,
        ratio=u2 / u1,
        first_re=reynolds(nu, b.first_m, u1),
        second_re=reynolds(nu, b.second_m, u2),
        first_aspect=aspect(nu, b.first_m, u1) if clean else None,
        second_aspect=aspect(nu, b.second_m, u2) if clean else None,
        first_inertia_m_s=inertia_speed_m_s(nu, b.first_m) if clean else None,
        second_inertia_m_s=inertia_speed_m_s(nu, b.second_m) if clean else None,
        first_tau_s=relaxation_s(nu, b.first_m, b.surface),
        second_tau_s=relaxation_s(nu, b.second_m, b.surface),
        gap_m=gap_m(b),
        catch_s=None if met is None else met.t_s,
        catch_m=None if met is None else met.height_m,
        merged_m=d3,
        merged_m_s=u3,
        first_top_s=first_top,
        second_top_s=second_top,
        end_s=end,
        gap_top_m=None if met is not None else COLUMN_M - below - (b.first_m + b.second_m) / 2,
    )
