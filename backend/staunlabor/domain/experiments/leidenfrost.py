"""The dancing drop: water on a hot plate hisses away in a second at 150 °C,
and floats for minutes on its own vapour at 250 °C.

The exhibit is a hot plate whose temperature is set, and water dripping on
it. A little above 100 °C a drop spreads, boils and hisses away within a
second or two. Above the Leidenfrost point, about 193 °C for water on a
smooth metal, it no longer touches: it balls up, skitters about on a cushion
of its own vapour and lives a minute or more. Hotter still, it goes sooner
again, but never as soon as on the cooler plate.

**Why it floats.** Where the drop's underside meets the hot plate it boils at
once; the vapour it makes lifts the rest, and from then on the heat has to
cross a thin layer of vapour, a poor conductor of heat. The drop lives on its
own insulation: the heat flux into its underside falls at the point from
megawatts a square metre to tens of kilowatts, the boiling curve's minimum.

**The model.** The drop is a ball of water at its boiling point, 100 °C, of
radius ``r``. Above the Leidenfrost point it floats on a flat film of vapour
of thickness ``e`` under the whole of its width ``πr²``: the heat conducted
across the film, ``k·ΔT/e`` a square metre, boils water off the drop's
underside, ``J = k·ΔT/(L·e)``, and that vapour escapes sideways through the
film as a viscous flow, ``q = −e³·∇p/(12μ)`` (Sobac, Rednikov, Dorbolo &
Colinet, *Phys. Rev. E* 2014). The film's pressure carries the drop's weight,
which sets its thickness: ``e⁴ = 9·μ·k·ΔT·r/(8·ρ_v·L·ρ_w·g)``, the vapour's
properties at the film's mean temperature. In Sobac et al.'s evaporation
number ``E = k·μ·ΔT/(γ·ρ_v·ℓ_c·L)`` that is ``e⁴ = (9/8)·E·ℓ_c³·r``: the film
grows as ``E^(1/4)``, the exponent Biance, Clanet & Quéré (*Phys. Fluids*
2003) found under a puddle. The vapour round the drop is as hot as the plate
(Sobac et al.'s assumption) and warms its surface as it would a ball in it,
``4π·k·r·ΔT``. The water lost through both, ``ρ_w·4πr²·dr/dt``, gives one
first-order equation for the radius:
``dr/dt = −(k·ΔT/(ρ_w·L))·(1/(4e) + 1/r)``. It is stepped by classical
Runge–Kutta in ``r²``, whose rate stays finite as the drop vanishes
(:data:`STEP_S`), because the hand may turn the plate's knob at any moment;
the lifetime for the chart is the same equation summed by quadrature,
``τ = ∫₀^r₀ dr/|dr/dt|`` (:func:`lifetime_s`).

Below the point the drop touches and boils on the metal. That is modelled
coarsely, and the page says so: the drop spreads into a pool :data:`SPREAD`
times its radius and takes the plate's heat through it at a fixed
heat-transfer coefficient, :data:`CONTACT_HTC`, so its radius falls at a
steady ``s²·h·ΔT/(4·ρ_w·L)``.

The water's density, heat of vaporisation and surface tension at 100 °C and
the vapour's density, viscosity and thermal conductivity at 1 atm are NIST's
(the Chemistry WebBook's fluid tables for water), the vapour's interpolated
linearly between its rows 25 K apart.

**What it leaves out.** The film's real shape: under a drop it is a thin ring,
the neck, round a thicker pocket, and most of the evaporation happens at the
neck, while the model's film is flat and as wide as the drop; a drop's
flattening into a puddle above the capillary length, 2.5 mm (the model keeps
it a ball up to 3 mm); for small drops, Biance et al. find the film growing as
``E^(1/3)`` rather than the model's ``E^(1/4)``; the air in the vapour round
the drop, and the convection that carries heat to its top; the plate's
cooling under the drop; radiation; the transition boiling below the point,
where a real drop touches now and then and its lifetime climbs over the last
tens of degrees towards the peak (the model jumps); and that the Leidenfrost
point itself depends on the surface: rough, scaled or oxidised plates raise it.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: Water boils at 100 °C (1 atm): the drop's temperature in both regimes.
SATURATION_C = 100.0

#: Liquid water at its boiling point, 1 atm (NIST): density, kg/m³; heat of
#: vaporisation, J/kg (the vapour's enthalpy less the liquid's, 2675.5 − 419.06
#: kJ/kg); surface tension, N/m.
WATER_DENSITY = 958.37
LATENT_J_KG = 2_256_440.0
SURFACE_TENSION = 0.058917

#: Water vapour at 1 atm (NIST, isobaric): temperature (K), density (kg/m³),
#: viscosity (Pa·s), thermal conductivity (W/(m·K)), every 25 K from the
#: boiling point; the film's mean temperature lies between 100 and 300 °C.
VAPOUR: tuple[tuple[float, float, float, float], ...] = (
    (373.15, 0.59761, 1.2232e-05, 0.024570),
    (398.15, 0.55766, 1.3204e-05, 0.026672),
    (423.15, 0.52326, 1.4192e-05, 0.028848),
    (448.15, 0.49313, 1.5192e-05, 0.031104),
    (473.15, 0.46645, 1.6204e-05, 0.033439),
    (498.15, 0.44260, 1.7223e-05, 0.035854),
    (523.15, 0.42113, 1.8249e-05, 0.038343),
    (548.15, 0.40169, 1.9279e-05, 0.040903),
    (573.15, 0.38399, 2.0313e-05, 0.043532),
)

#: Kelvin at 0 °C.
KELVIN = 273.15

#: The Leidenfrost point of water, °C: "approximately 193 °C" (Wikipedia,
#: "Leidenfrost effect"); a plate's surface moves it.
LEIDENFROST_C = 193.0

#: The plate the page starts at, °C, and the drop it lets fall, m (a drop from
#: a dropper, some 34 µl).
PLATE_C = 250.0
DROP_RADIUS_M = 0.002

#: The plates the engine takes, °C: just above boiling to the vapour table's end.
PLATE_LOWEST_C = 101.0
PLATE_HIGHEST_C = 500.0

#: Touching the plate below the point (coarse, chosen): the drop spreads into
#: a pool this many times its radius and takes the plate's heat through it at
#: this heat-transfer coefficient, W/(m²·K), of the order of a boiling film's.
#: Together they let a 2 mm drop boil away in a second or two at 120–150 °C.
SPREAD = 3.0
CONTACT_HTC = 40_000.0

#: The step: 10 ms. A floating drop's radius changes by under a micrometre a
#: step, a touching one's by some 20 µm at the hottest plate below the point.
STEP_S = 0.01

#: Samples a run returns per second.
SAMPLES_PER_S = 10

#: The longest run the engine takes.
MAX_DURATION_S = 1200.0

#: Simpson's pieces for the lifetime's quadrature: the integrand is smooth in
#: ``r^(1/4)``, and far fewer would give its last digits.
QUADRATURE_PIECES = 256


@dataclass(frozen=True)
class Hotplate:
    """The exhibit's build: the plate's Leidenfrost point, °C, and the radius of
    the drops it lets fall, m. The plate's temperature is the hand's, apart."""

    leidenfrost_c: float = LEIDENFROST_C
    radius_m: float = DROP_RADIUS_M

    def __post_init__(self) -> None:
        if not 120 <= self.leidenfrost_c <= 350:
            raise ValueError("a plate's Leidenfrost point lies between 120 and 350 °C")
        if not 0.0002 <= self.radius_m <= 0.003:
            raise ValueError("a drop's radius lies between 0.2 and 3 mm")


@dataclass(frozen=True)
class Vapour:
    """Water vapour at the film's mean temperature: density (kg/m³), viscosity
    (Pa·s), thermal conductivity (W/(m·K))."""

    density: float
    viscosity: float
    conductivity: float


def _check_plate(plate_c: float) -> None:
    if not PLATE_LOWEST_C <= plate_c <= PLATE_HIGHEST_C:
        raise ValueError(f"a plate from {PLATE_LOWEST_C:g} to {PLATE_HIGHEST_C:g} °C")


def film_c(plate_c: float) -> float:
    """The film's mean temperature, °C: halfway between the plate and the drop."""
    _check_plate(plate_c)
    return (plate_c + SATURATION_C) / 2


def vapour(plate_c: float) -> Vapour:
    """The vapour's properties at the film's mean temperature, linear between
    NIST's rows."""
    kelvin = film_c(plate_c) + KELVIN
    for lo, hi in itertools.pairwise(VAPOUR):
        if lo[0] <= kelvin <= hi[0]:
            f = (kelvin - lo[0]) / (hi[0] - lo[0])
            return Vapour(
                density=lo[1] + f * (hi[1] - lo[1]),
                viscosity=lo[2] + f * (hi[2] - lo[2]),
                conductivity=lo[3] + f * (hi[3] - lo[3]),
            )
    raise ValueError("the film's temperature lies outside the vapour table")


def capillary_length_m() -> float:
    """``ℓ_c = √(γ/(ρ_w·g))``: below it surface tension keeps a drop round."""
    return math.sqrt(SURFACE_TENSION / (WATER_DENSITY * G))


def evaporation_number(plate_c: float) -> float:
    """Sobac et al.'s ``E = k·μ·ΔT/(γ·ρ_v·ℓ_c·L)``, the vapour's properties at
    the film's mean temperature, the water's at its boiling point."""
    v = vapour(plate_c)
    return (
        v.conductivity
        * v.viscosity
        * (plate_c - SATURATION_C)
        / (SURFACE_TENSION * v.density * capillary_length_m() * LATENT_J_KG)
    )


def _film_scale(plate_c: float) -> float:
    """``β = ((9/8)·E·ℓ_c³)^(1/4)``, m^(3/4): the film is ``β·r^(1/4)``."""
    return (9 / 8 * evaporation_number(plate_c) * capillary_length_m() ** 3) ** 0.25


def film_m(plate_c: float, radius_m: float) -> float:
    """The vapour film's thickness under a floating drop, m:
    ``e = ((9/8)·E·ℓ_c³·r)^(1/4)``, its pressure carrying the drop's weight."""
    if radius_m < 0:
        raise ValueError("a drop's radius is not negative")
    return _film_scale(plate_c) * radius_m**0.25


def floats(hotplate: Hotplate, plate_c: float) -> bool:
    """Whether a drop floats on this plate: at or above its Leidenfrost point."""
    _check_plate(plate_c)
    return plate_c >= hotplate.leidenfrost_c


def contact_speed_m_s(plate_c: float) -> float:
    """How fast a touching drop's radius falls, m/s: ``s²·h·ΔT/(4·ρ_w·L)``."""
    _check_plate(plate_c)
    return SPREAD**2 * CONTACT_HTC * (plate_c - SATURATION_C) / (4 * WATER_DENSITY * LATENT_J_KG)


def _film_rate(plate_c: float) -> float:
    """``k·ΔT/(ρ_w·L)``, m²/s: a floating drop's ``dr/dt`` is minus this times
    ``1/(4e) + 1/r``."""
    return vapour(plate_c).conductivity * (plate_c - SATURATION_C) / (WATER_DENSITY * LATENT_J_KG)


def shrink_m_s(hotplate: Hotplate, plate_c: float, radius_m: float) -> float:
    """How fast the drop's radius falls, m/s (``−dr/dt``): through the film and
    round the drop when it floats, on the metal when it touches."""
    if radius_m <= 0:
        raise ValueError("a drop that is there")
    if not floats(hotplate, plate_c):
        return contact_speed_m_s(plate_c)
    return _film_rate(plate_c) * (1 / (4 * film_m(plate_c, radius_m)) + 1 / radius_m)


def underside_flux_w_m2(hotplate: Hotplate, plate_c: float, radius_m: float) -> float:
    """The heat flux into the drop's underside, W/m²: across the film,
    ``k·ΔT/e``, when it floats; from the metal, ``h·ΔT``, when it touches. Its
    fall at the point is the boiling curve's minimum, which the drop lives on."""
    if radius_m <= 0:
        raise ValueError("a drop that is there")
    if not floats(hotplate, plate_c):
        return CONTACT_HTC * (plate_c - SATURATION_C)
    return vapour(plate_c).conductivity * (plate_c - SATURATION_C) / film_m(plate_c, radius_m)


def film_share(plate_c: float, radius_m: float) -> float:
    """The share of a floating drop's heat that comes through the film:
    ``π·r²/e`` against ``4π·r``, that is ``r/(r + 4e)``."""
    if radius_m <= 0:
        raise ValueError("a drop that is there")
    return radius_m / (radius_m + 4 * film_m(plate_c, radius_m))


def step(hotplate: Hotplate, plate_c: float, radius_m: float, dt_s: float) -> tuple[float, float | None]:
    """The drop ``dt_s`` later: its radius, and the share of the step after
    which it was gone (``None`` while it is there).

    Floating, one classical Runge–Kutta step of ``d(r²)/dt =
    −2·(k·ΔT/(ρ_w·L))·(r/(4e) + 1)``, which stays finite as the drop vanishes
    (``r/e`` goes as ``r^(3/4)``); its end within the step is where ``r²``,
    nearly straight there, crosses naught. Touching, the radius falls at a
    steady speed, exactly."""
    if radius_m <= 0:
        return 0.0, None
    if not floats(hotplate, plate_c):
        speed = contact_speed_m_s(plate_c)
        after = radius_m - speed * dt_s
        if after <= 0:
            return 0.0, radius_m / (speed * dt_s)
        return after, None
    b = 2 * _film_rate(plate_c)
    a = b / (4 * _film_scale(plate_c))

    def rate(area: float) -> float:
        return -(a * max(area, 0.0) ** 0.375 + b)

    area = radius_m * radius_m
    k1 = rate(area)
    k2 = rate(area + dt_s / 2 * k1)
    k3 = rate(area + dt_s / 2 * k2)
    k4 = rate(area + dt_s * k3)
    after = area + dt_s / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    if after <= 0:
        return 0.0, area / (area - after)
    return math.sqrt(after), None


def lifetime_s(hotplate: Hotplate, plate_c: float, radius_m: float | None = None) -> float:
    """How long a drop of ``radius_m`` (the build's, unless said) lives on the
    plate held at ``plate_c``, s: ``τ = ∫₀^r₀ dr/|dr/dt|``. Touching, ``r₀``
    over the steady speed; floating, by Simpson's rule in ``s = r^(1/4)``, where
    the integrand ``(ρ_w·L/(k·ΔT))·16β·s⁷/(s³ + 4β)`` is smooth."""
    r0 = hotplate.radius_m if radius_m is None else radius_m
    if not 0 < r0 <= 0.003:
        raise ValueError("a drop's radius lies above nothing and at most 3 mm")
    if not floats(hotplate, plate_c):
        return r0 / contact_speed_m_s(plate_c)
    beta = _film_scale(plate_c)
    n = QUADRATURE_PIECES
    top = r0**0.25
    h = top / n

    def f(s: float) -> float:
        return 16 * beta * s**7 / (s**3 + 4 * beta)

    total = f(0.0) + f(top) + sum((4 if j % 2 else 2) * f(j * h) for j in range(1, n))
    return total * h / 3 / _film_rate(plate_c)


@dataclass(frozen=True)
class Turn:
    """A hand on the plate's knob: from ``at_s`` on the plate is at ``plate_c``."""

    at_s: float
    plate_c: float


@dataclass(frozen=True)
class DropRun:
    t_s: tuple[float, ...]
    radius_m: tuple[float, ...]
    #: The plate's temperature at each sample, °C.
    plate_c: tuple[float, ...]
    #: When the drop was gone, s; ``None`` if it outlived the run.
    gone_s: float | None


def run(
    hotplate: Hotplate, plate_c: float, turns: tuple[Turn, ...], duration_s: float, step_s: float = STEP_S
) -> DropRun:
    """A drop of the build's radius let fall at naught on the plate at
    ``plate_c``, the hand's ``turns`` acting at the first step that starts at
    or after their moment, stepped for ``duration_s``; a sample each
    ``1/SAMPLES_PER_S``. Step ``n`` starts at ``n·step_s``, counted, never
    summed."""
    if not 0 < duration_s <= MAX_DURATION_S:
        raise ValueError(f"a run lasts more than nothing and at most {MAX_DURATION_S:g} s")
    if not 0 < step_s <= 0.05:
        raise ValueError("the step lies between 0 and 50 ms")
    if any(t.at_s < 0 for t in turns):
        raise ValueError("the hand acts from the start on")
    _check_plate(plate_c)
    for t in turns:
        _check_plate(t.plate_c)
    pending = sorted(turns, key=lambda t: t.at_s)
    plate = plate_c
    radius = hotplate.radius_m
    gone: float | None = None
    steps = math.ceil(duration_s / step_s - 1e-9)
    every = max(1, round(1 / (SAMPLES_PER_S * step_s)))
    times: list[float] = []
    radii: list[float] = []
    plates: list[float] = []
    for n in range(steps + 1):
        t = n * step_s
        while pending and pending[0].at_s <= t:
            plate = pending.pop(0).plate_c
        if n % every == 0 or n == steps:
            times.append(t)
            radii.append(radius)
            plates.append(plate)
        if n < steps and gone is None:
            radius, ended = step(hotplate, plate, radius, step_s)
            if ended is not None:
                gone = t + ended * step_s
    return DropRun(t_s=tuple(times), radius_m=tuple(radii), plate_c=tuple(plates), gone_s=gone)


@dataclass(frozen=True)
class LeidenfrostFigures:
    #: Whether the drop floats on the plate.
    floats: bool
    #: Its lifetime there, s.
    lifetime_s: float
    #: The lifetime at the Leidenfrost point, the longest, s, and just below
    #: it, touching, s.
    peak_s: float
    touching_s: float
    #: How fast its radius falls at first, m/s.
    shrink_m_s: float
    #: The heat flux into its underside at first, W/m².
    flux_w_m2: float
    #: The film under it at first, m, and the share of its heat that comes
    #: through the film; ``None`` where it touches.
    film_m: float | None
    film_share: float | None
    #: Sobac et al.'s evaporation number at the plate.
    evaporation_number: float


def figures(hotplate: Hotplate, plate_c: float) -> LeidenfrostFigures:
    above = floats(hotplate, plate_c)
    r0 = hotplate.radius_m
    point = hotplate.leidenfrost_c
    return LeidenfrostFigures(
        floats=above,
        lifetime_s=lifetime_s(hotplate, plate_c),
        peak_s=lifetime_s(hotplate, point),
        touching_s=r0 / contact_speed_m_s(point),
        shrink_m_s=shrink_m_s(hotplate, plate_c, r0),
        flux_w_m2=underside_flux_w_m2(hotplate, plate_c, r0),
        film_m=film_m(plate_c, r0) if above else None,
        film_share=film_share(plate_c, r0) if above else None,
        evaporation_number=evaporation_number(plate_c),
    )
