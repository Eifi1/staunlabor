"""The spikes in the ferrofluid: a black magnetic liquid lies flat in its dish;
past one field its surface breaks, all at once, into a field of spikes about a
centimetre apart, standing in hexagons.

The exhibit is a dish of ferrofluid (magnetite grains some 10 nm across in an
oil) over a coil or a magnet. Below one field nothing happens; past it the
surface stands up in spikes, and they stand in a hexagonal pattern.

**Why** (the normal-field or Rosensweig instability; Cowley and Rosensweig,
*J. Fluid Mech.* 30, 1967). A ripple of wavenumber ``k`` on the surface of a
magnetic fluid in a vertical field gathers the field in its crests, and the
fluid is pulled into them: the magnetic pull grows a ripple, gravity and
surface tension flatten it. For a deep layer (Lange, Reimann and Richter, *Phys.
Rev. E* 2000, their eqs. 2.12–2.17 for ``h → ∞``, the viscosity set aside)
``ρω² = ρgk + σk³ − C·k²`` with the pull ``C = μ₀M²·r₀/(1 + r₀)``: a ripple
grows (``ω² < 0``) where ``C·k`` outweighs ``ρg + σk²``. The least pull that
does it is ``C_c = 2√(ρgσ)``, at ``k_c = √(ρg/σ)``, so the critical
magnetisation is ``M_c² = (2/μ₀)(1 + 1/r₀)√(ρgσ)`` and the first spikes come at
the wavelength ``λ_c = 2π√(σ/(ρg))``, 2π times the capillary length, whatever
the magnet (Gollwitzer, Matthies, Richter, Rehberg and Tobiska, *J. Fluid
Mech.* 2007, eqs. 2.5 and 2.7). It is the wavelength of the slowest
ripple on water too (Wikipedia, "Capillary wave"), there 1.7 cm.

**The fluid's magnetisation** (:func:`magnetisation_a_m`). A ferrofluid's
magnetisation bends over as its grains line up: the Langevin law,
``M = M_S·(coth(γH) − 1/(γH))``, ``γ = 3χ₀/M_S``, the initial susceptibility
``χ₀`` its first slope (Gollwitzer et al., eq. 2.4; ``M_S`` is the fit's, not
the true saturation). For a field that bends, ``r₀ = √(μ_c·μ_t)/μ₀`` with
``μ_c = B/H`` and ``μ_t = dB/dH`` (their eq. 2.5b); on a straight line
``M = χ₀H`` it is ``μ_r = 1 + χ₀``, and the onset is Lange, Reimann and
Richter's ``B_c² = 2μ₀μ_r(μ_r + 1)√(ρσg)/(μ_r − 1)²`` (:func:`onset_t` with
``law="line"``). The applied induction ``B`` (the coil's, in the air) passes
into the flat layer unchanged, ``B = μ₀(H + M)`` there: the fluid's ``H`` is
found by halving, and the onset by halving ``H`` until the pull is ``C_c``.

**How fast** (:func:`growth_per_s`). The deep layer's dispersion relation with
the viscosity ``ν = η/ρ`` (Lange, *Europhys. Lett.* 2001, eq. 2):
``(1 − iω/(2νk²))² + (ρgk + σk³ − C·k²)/(4ρν²k⁴) = √(1 − iω/(νk²))``. A
ripple that grows has ``ω = i·s``, and with ``x = s/(νk²)`` it reads
``(1 + x/2)² − √(1 + x) = d``, ``d = −(ρgk + σk³ − C·k²)/(4ρν²k⁴)``: the left
side rises from naught with ``x``, so ``x`` is found by halving, between naught
and ``2√d``. Without viscosity it is ``s = √(−ω²)``; viscosity slows the growth
but moves neither the onset nor its wavelength ("the critical values apply to
both viscous and inviscid magnetic fluids due to the static character of the
instability", Lange, Reimann and Richter). The ripple that grows fastest
(:func:`fastest`) is where ``ds/dk = 0``: without viscosity at
``k = (C + √(C² − 3ρgσ))/(3σ)``, with it by halving the band on the sign of the
derivative ``2x·∂_x + k·dd/dk`` (a sign, not a comparison of two growth rates
at a flat top, so the port finds the same digits).

**The hexagons.** Three ripples of wavenumber ``k`` at 120° to each other add up
to spikes on a triangular lattice, each with six neighbours ``2λ/√3`` away
(:func:`spike_distance_m`): 11.5 mm for the page's fluid, 9.98 mm the
wavelength. "The fundamental Fourier mode approximates the shape to within
10% accuracy for a range of up to 40% of the bifurcation parameter"
(Gollwitzer et al.), so the page draws the spikes as that mode, the three
ripples added.

**The fluids** (:data:`FLUIDS`). Three oil-based ferrofluids whose density,
surface tension, viscosity and Langevin fit were measured with their onset:
the thick one Gollwitzer et al.'s (1236 kg/m³, 30.57 mN/m, 120 mPa·s,
``χ₀`` = 1.172, ``M_S`` = 14.59 kA/m; onset 17.22 mT by the formulas, 16.747 mT
measured), the medium and the thin one Knieling, Richter, Rehberg, Matthies and
Lange's (*Phys. Rev. E* 76, 066301, 2007: 1097 and 1005 kg/m³, 28.9 and
24 mN/m, 51.9 and 4.2 mPa·s, ``χ₀`` 0.91 and 0.65, ``M_S`` 12.12 and
10.92 kA/m; measured 21.7 and 25.7 mT in a layer 5 mm deep). Water at 25 °C
(Wikipedia, "Properties of water": 0.99704702 g/mL and 71.99 mN/m) for the
slowest ripple.

**The spikes rising** (:func:`rise`). The linear model says whether a ripple
grows and how fast, not how tall the spikes stand. The page lets a ripple of
:data:`SEED` grow at the fastest rate and stop at the height it draws, by the
logistic law ``dA/dt = s·A·(1 − A)``, solved exactly for each frame; below the
onset it sinks back at :data:`SINK_PER_S`, a rate drawn, not computed.

**What it leaves out.** That the onset is subcritical: the spikes jump to a
finite height at the onset and stay when the field is lowered a little below
it, a hysteresis of 0.17 mT in Gollwitzer et al.'s experiment; the spikes'
height and pointed shape far past the onset, where the surface is no longer a
small ripple; a layer of finite depth (the page's is deep; Gollwitzer et al.
filled 10 mm, about a wavelength, Knieling et al. 5 mm); a magnet's field,
which is stronger near it, where the page's field is uniform as between two
coils; the dish's wall, which bends the pattern at the edge.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: The magnetic constant, N/A² (CODATA 2022).
MU0 = 1.25663706127e-6

Law = Literal["curve", "line"]
#: The magnetisation law: the Langevin curve, or the straight line of its
#: first slope (the initial susceptibility).
LAWS: tuple[Law, ...] = ("curve", "line")


@dataclass(frozen=True)
class Fluid:
    """A ferrofluid as measured: density, surface tension, viscosity, the
    Langevin fit's initial susceptibility and saturation, and the onset
    measured in the source's dish."""

    density_kg_m3: float
    tension_n_m: float
    viscosity_pa_s: float
    susceptibility: float
    saturation_a_m: float
    measured_mt: float

    def __post_init__(self) -> None:
        if min(self.density_kg_m3, self.tension_n_m, self.viscosity_pa_s) <= 0:
            raise ValueError("a fluid of some density, surface tension and viscosity")
        if self.susceptibility <= 0 or self.saturation_a_m <= 0:
            raise ValueError("a magnetic fluid: some susceptibility and saturation")
        # Saturated, the pull is μ₀M_S²/2 at most: a weaker fluid never spikes.
        if MU0 * self.saturation_a_m**2 / 2 <= 2 * math.sqrt(self.density_kg_m3 * G * self.tension_n_m):
            raise ValueError("a fluid magnetic enough to form spikes at all")


#: The three fluids, as their sources measured them (see the module's text).
FLUIDS: dict[str, Fluid] = {
    "thick": Fluid(1236.0, 0.03057, 0.120, 1.172, 14590.0, 16.747),
    "medium": Fluid(1097.0, 0.0289, 0.0519, 0.91, 12120.0, 21.7),
    "thin": Fluid(1005.0, 0.024, 0.0042, 0.65, 10920.0, 25.7),
}
FLUID_NAMES: tuple[str, ...] = ("thick", "medium", "thin")

#: Water at 25 °C: density kg/m³, surface tension N/m.
WATER_DENSITY_KG_M3 = 997.04702
WATER_TENSION_N_M = 0.07199

#: The page's field: none to 40 mT, the applied induction.
FIELD_MAX_MT = 40.0

#: The ripple always there, as a share of the height the page draws: the
#: spikes grow from it, and a flat surface never falls below it.
SEED = 1e-3
#: How fast the spikes sink back below the onset, 1/s: drawn, not computed.
SINK_PER_S = 4.0

#: Halvings of a bracket: past a double's last bit from any the page asks.
HALVINGS = 64
#: Below this ``x = γH`` the Langevin functions are summed as their series:
#: the closed forms lose digits to a difference there.
SERIES_BELOW = 0.1


@dataclass(frozen=True)
class Dish:
    """The page's dish: which fluid, and the applied field in mT."""

    fluid: str = "thick"
    field_mt: float = 10.0

    def __post_init__(self) -> None:
        if self.fluid not in FLUIDS:
            raise ValueError(f"the fluid is one of {', '.join(FLUID_NAMES)}")
        if not 0 <= self.field_mt <= FIELD_MAX_MT:
            raise ValueError("a field of naught to 40 mT")


def _checked_law(law: str) -> None:
    if law not in LAWS:
        raise ValueError("the law is the curve or the line")


def chord(x: float) -> float:
    """``3L(x)/x``, ``L(x) = coth x − 1/x``: ``M/(χ₀H)``, 1 at ``x = 0``.
    Below :data:`SERIES_BELOW` its series ``1 − x²/15 + 2x⁴/315 − x⁶/1575``."""
    if x < 0:
        raise ValueError("x of naught or more")
    if x < SERIES_BELOW:
        y = x * x
        return 1 - y / 15 + 2 * y * y / 315 - y * y * y / 1575
    e = math.exp(-2 * x)
    return 3 * ((1 + e) / -math.expm1(-2 * x) - 1 / x) / x


def tangent(x: float) -> float:
    """``3L′(x) = 3(1/x² − 1/sinh²x)``: ``(dM/dH)/χ₀``, 1 at ``x = 0``.
    Below :data:`SERIES_BELOW` its series ``1 − x²/5 + 2x⁴/63 − x⁶/225``."""
    if x < 0:
        raise ValueError("x of naught or more")
    if x < SERIES_BELOW:
        y = x * x
        return 1 - y / 5 + 2 * y * y / 63 - y * y * y / 225
    e = math.exp(-2 * x)
    return 3 * (1 / (x * x) - 4 * e / math.expm1(-2 * x) ** 2)


def _shares(fluid: Fluid, h_a_m: float, law: str) -> tuple[float, float]:
    """``M/(χ₀H)`` and ``(dM/dH)/χ₀`` at ``H``: the curve's, or 1 and 1 on the line."""
    _checked_law(law)
    if h_a_m < 0:
        raise ValueError("a field of naught or more")
    if law == "line":
        return 1.0, 1.0
    x = 3 * fluid.susceptibility * h_a_m / fluid.saturation_a_m
    return chord(x), tangent(x)


def magnetisation_a_m(fluid: Fluid, h_a_m: float, law: str = "curve") -> float:
    """``M(H)``, A/m: ``M_S·L(γH)`` on the curve, ``χ₀H`` on the line."""
    return fluid.susceptibility * h_a_m * _shares(fluid, h_a_m, law)[0]


def permeability_ratio(fluid: Fluid, h_a_m: float, law: str = "curve") -> float:
    """``r₀ = √(μ_c·μ_t)/μ₀``: ``μ_c = B/H`` and ``μ_t = dB/dH`` at ``H``."""
    share, slope = _shares(fluid, h_a_m, law)
    return math.sqrt((1 + fluid.susceptibility * share) * (1 + fluid.susceptibility * slope))


def inside_a_m(fluid: Fluid, b_t: float, law: str = "curve") -> float:
    """The fluid's ``H`` under the applied induction ``B``: ``μ₀(H + M(H)) = B``,
    halved between ``B/(μ₀(1 + χ₀))`` and ``B/μ₀`` (``M`` lies between naught and ``χ₀H``)."""
    if b_t < 0:
        raise ValueError("a field of naught or more")
    low, high = b_t / (MU0 * (1 + fluid.susceptibility)), b_t / MU0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if MU0 * (mid + magnetisation_a_m(fluid, mid, law)) < b_t:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def pull_at_h(fluid: Fluid, h_a_m: float, law: str = "curve") -> float:
    """The pull ``C = μ₀M²·r₀/(1 + r₀)`` at the fluid's ``H``, Pa."""
    m = magnetisation_a_m(fluid, h_a_m, law)
    r0 = permeability_ratio(fluid, h_a_m, law)
    return MU0 * m * m * r0 / (1 + r0)


def pull_pa(fluid: Fluid, b_t: float, law: str = "curve") -> float:
    """The pull under the applied induction ``B``, Pa."""
    return pull_at_h(fluid, inside_a_m(fluid, b_t, law), law)


def critical_pull_pa(fluid: Fluid) -> float:
    """``C_c = 2√(ρgσ)``: the least pull that grows a ripple, Pa."""
    return 2 * math.sqrt(fluid.density_kg_m3 * G * fluid.tension_n_m)


def slowest_ripple_m(density_kg_m3: float, tension_n_m: float) -> float:
    """``λ = 2π√(σ/(ρg))``, m: the onset's wavelength on a ferrofluid, the
    slowest ripple's on any liquid."""
    if density_kg_m3 <= 0 or tension_n_m <= 0:
        raise ValueError("a liquid of some density and surface tension")
    return 2 * math.pi * math.sqrt(tension_n_m / (density_kg_m3 * G))


def capillary_length_m(density_kg_m3: float, tension_n_m: float) -> float:
    """``√(σ/(ρg))``, m."""
    return slowest_ripple_m(density_kg_m3, tension_n_m) / (2 * math.pi)


def spike_distance_m(wavelength_m: float) -> float:
    """Neighbouring spikes of a hexagonal pattern of wavelength ``λ``: ``2λ/√3``, m."""
    if wavelength_m <= 0:
        raise ValueError("a wavelength above naught")
    return 2 * wavelength_m / math.sqrt(3)


def onset_t(fluid: Fluid, law: str = "curve") -> float:
    """The applied induction at which the first ripple grows, T: ``H`` halved
    until the pull is ``2√(ρgσ)`` (its bracket's end doubled from 1 kA/m until
    past it; the pull grows with ``H``), then ``B = μ₀(H + M)``."""
    _checked_law(law)
    target = critical_pull_pa(fluid)
    high = 1000.0
    while pull_at_h(fluid, high, law) < target:
        high *= 2
    low = 0.0
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if pull_at_h(fluid, mid, law) < target:
            low = mid
        else:
            high = mid
    h = (low + high) / 2
    return MU0 * (h + magnetisation_a_m(fluid, h, law))


def restoring(fluid: Fluid, pull: float, k: float) -> float:
    """``ρgk + σk³ − C·k²``, N/m³·m: positive where a ripple of ``k`` is flattened."""
    if k <= 0:
        raise ValueError("a wavenumber above naught")
    return fluid.density_kg_m3 * G * k + fluid.tension_n_m * k**3 - pull * k * k


def _spread(fluid: Fluid, k: float) -> float:
    """``4ρν²k⁴``: what ``d`` is counted in."""
    nu = fluid.viscosity_pa_s / fluid.density_kg_m3
    return 4 * fluid.density_kg_m3 * nu * nu * k**4


def _viscous_x(d: float) -> float:
    """The ``x ≥ 0`` with ``(1 + x/2)² − √(1 + x) = d`` (``d`` above naught),
    halved between naught and ``2√d``."""
    low, high = 0.0, 2 * math.sqrt(d)
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if (1 + mid / 2) ** 2 - math.sqrt(1 + mid) < d:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def growth_per_s(fluid: Fluid, pull: float, k: float, viscous: bool = True) -> float:
    """How fast a ripple of ``k`` grows, 1/s (naught where it is flattened):
    with the fluid's viscosity, Lange's ``s = x·νk²``; without, ``√(−ω²)``."""
    flat = restoring(fluid, pull, k)
    if flat >= 0:
        return 0.0
    if not viscous:
        return math.sqrt(-flat / fluid.density_kg_m3)
    nu = fluid.viscosity_pa_s / fluid.density_kg_m3
    return _viscous_x(-flat / _spread(fluid, k)) * nu * k * k


def band(fluid: Fluid, pull: float) -> tuple[float, float] | None:
    """The wavenumbers that grow, the roots of ``σk² − Ck + ρg = 0``, 1/m;
    none below the critical pull."""
    rho_g, sigma = fluid.density_kg_m3 * G, fluid.tension_n_m
    disc = pull * pull - 4 * rho_g * sigma
    if disc <= 0:
        return None
    q = (pull + math.sqrt(disc)) / 2
    return rho_g / q, q / sigma


def _rising(fluid: Fluid, pull: float, k: float) -> bool:
    """Whether the viscous growth rate still rises at ``k``: the sign of
    ``2x·(1 + x/2 − 1/(2√(1 + x))) + k·dd/dk``."""
    flat = restoring(fluid, pull, k)
    x = _viscous_x(-flat / _spread(fluid, k))
    slope = fluid.density_kg_m3 * G + 3 * fluid.tension_n_m * k * k - 2 * pull * k
    k_dd = -(slope * k - 4 * flat) / _spread(fluid, k)
    return 2 * x * (1 + x / 2 - 1 / (2 * math.sqrt(1 + x))) + k_dd > 0


def fastest(fluid: Fluid, pull: float, viscous: bool = True) -> tuple[float, float] | None:
    """The ripple that grows fastest and its rate: ``(k, s)``, 1/m and 1/s;
    none below the critical pull."""
    edges = band(fluid, pull)
    if edges is None:
        return None
    if not viscous:
        sigma = fluid.tension_n_m
        k = (pull + math.sqrt(pull * pull - 3 * fluid.density_kg_m3 * G * sigma)) / (3 * sigma)
        return k, growth_per_s(fluid, pull, k, viscous=False)
    low, high = edges
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _rising(fluid, pull, mid):
            low = mid
        else:
            high = mid
    k = (low + high) / 2
    return k, growth_per_s(fluid, pull, k)


def rise(amplitude: float, rate_per_s: float, dt_s: float) -> float:
    """The spikes' drawn height after ``dt_s``, as a share of the height the
    page draws: ``dA/dt = s·A·(1 − A)`` solved exactly, never below :data:`SEED`."""
    if not 0 < amplitude <= 1:
        raise ValueError("an amplitude between naught and the full height")
    if dt_s < 0:
        raise ValueError("a time from naught on")
    # A long frame (a tab come back) saturates rather than overflows.
    e = math.exp(min(rate_per_s * dt_s, 700.0))
    return max(SEED, amplitude * e / (1 + amplitude * (e - 1)))


@dataclass(frozen=True)
class FerrofluidFigures:
    """What the page states of a dish: the onset by the curve and by the
    line and as measured, the critical magnetisation, the wavelength, the
    spikes' distance and the capillary length; at the dish's field the
    fluid's ``H``, ``M`` and ``r₀``, the pull against the critical one, the
    band of growing wavelengths, and the fastest ripple and its rate with and
    without viscosity."""

    onset_mt: float
    line_onset_mt: float
    measured_mt: float
    critical_ka_m: float
    wavelength_mm: float
    spike_mm: float
    capillary_mm: float
    inside_ka_m: float
    magnetisation_ka_m: float
    ratio: float
    pull_share: float
    band_mm: tuple[float, float] | None
    fastest_mm: float | None
    rate_per_s: float
    ideal_fastest_mm: float | None
    ideal_rate_per_s: float


def _mm(k: float) -> float:
    return 2 * math.pi / k * 1000


def figures(dish: Dish) -> FerrofluidFigures:
    fluid = FLUIDS[dish.fluid]
    b = dish.field_mt / 1000
    onset = onset_t(fluid)
    h = inside_a_m(fluid, b)
    pull = pull_at_h(fluid, h)
    edges = band(fluid, pull)
    viscous, ideal = fastest(fluid, pull), fastest(fluid, pull, viscous=False)
    wavelength = slowest_ripple_m(fluid.density_kg_m3, fluid.tension_n_m)
    h_c = inside_a_m(fluid, onset)
    return FerrofluidFigures(
        onset_mt=onset * 1000,
        line_onset_mt=onset_t(fluid, "line") * 1000,
        measured_mt=fluid.measured_mt,
        critical_ka_m=magnetisation_a_m(fluid, h_c) / 1000,
        wavelength_mm=wavelength * 1000,
        spike_mm=spike_distance_m(wavelength) * 1000,
        capillary_mm=capillary_length_m(fluid.density_kg_m3, fluid.tension_n_m) * 1000,
        inside_ka_m=h / 1000,
        magnetisation_ka_m=magnetisation_a_m(fluid, h) / 1000,
        ratio=permeability_ratio(fluid, h),
        pull_share=pull / critical_pull_pa(fluid),
        band_mm=None if edges is None else (_mm(edges[1]), _mm(edges[0])),
        fastest_mm=None if viscous is None else _mm(viscous[0]),
        rate_per_s=0.0 if viscous is None else viscous[1],
        ideal_fastest_mm=None if ideal is None else _mm(ideal[0]),
        ideal_rate_per_s=0.0 if ideal is None else ideal[1],
    )
