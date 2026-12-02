"""Brownian motion, checked: water's viscosity at 20 °C against the table of
measured values, the exhibit's droplet's diffusion coefficient by Stokes,
Einstein and Sutherland with that table's viscosity, warm water's against cold
by the same formula and table, a small droplet's against a big one's, and the
exhibit's seeded run's ``⟨x²⟩`` after 20 s against ``2·D·t`` within three
standard errors.

The viscosities here are the table's, measured, never the engine's formula;
the Boltzmann constant is the SI's, written out again; the page's own functions
are measured.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import brownian as engine

_VISCOSITY = Source(
    cite="Wikipedia, “Viscosity”, §Water (citing Viswanath and Natarajan 1989, pp. 714–715)",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="The dynamic viscosity \\mu of water is about 0.89 mPa·s at room temperature (25 °C). As a function of "
    "temperature in kelvins, the viscosity can be estimated using the semi-empirical Vogel-Fulcher-Tammann "
    "equation: \\mu = A e^\\frac{B}{T - C} where A = 0.02939 mPa·s, B = 507.88 K, and C = 149.3 K.",
)
_TABLE = Source(
    cite="Wikipedia, “Viscosity”, §Water, the table “Viscosity of water at various temperatures” (citing Rumble 2018)",
    url="https://en.wikipedia.org/wiki/Viscosity",
    quote="Viscosity of water at various temperatures. Temperature (°C) | Viscosity (mPa·s or cP) … 10 | 1.305 9 "
    "… 20 | 1.001 6 … 30 | 0.797 22 … 50 | 0.546 52 … 70 | 0.403 55 … 90 | 0.314 17",
)
_STOKES_EINSTEIN = Source(
    cite="Wikipedia, “Einstein relation (kinetic theory)”, §Stokes–Einstein–Sutherland equation",
    url="https://en.wikipedia.org/wiki/Einstein_relation_(kinetic_theory)",
    quote="For spherical particles of radius r, Stokes' law gives \\zeta = 6 \\pi \\, \\eta \\, r, where \\eta is "
    "the viscosity of the medium. Thus the Einstein–Smoluchowski relation results into the "
    "Stokes–Einstein–Sutherland relation D = \\frac{k_\\text{B} T}{6\\pi\\,\\eta\\,r}.",
)
_BOLTZMANN = Source(
    cite="Wikipedia, “Boltzmann constant”",
    url="https://en.wikipedia.org/wiki/Boltzmann_constant",
    quote="The Boltzmann constant is defined to be exactly 1.380649×10−23 joules per kelvin, with the effect of "
    "defining the SI unit kelvin.",
)
_SQUARED = Source(
    cite="Wikipedia, “Brownian motion”, §Einstein's theory",
    url="https://en.wikipedia.org/wiki/Brownian_motion",
    quote="This expression (which is a normal distribution with the mean \\mu = 0 and variance \\sigma^2 = 2Dt "
    "usually called Brownian motion B_t) allowed Einstein to calculate the moments directly. […] The second moment "
    "is, however, non-vanishing, being given by \\mathbb{E}{\\left[x^2\\right]} = 2 D t. This equation expresses "
    "the mean squared displacement in terms of the time elapsed and the diffusivity.",
)
_CHI_SQUARED = Source(
    cite="Wikipedia, “Chi-squared distribution”, §Sample mean",
    url="https://en.wikipedia.org/wiki/Chi-squared_distribution",
    quote="Note that we would have obtained the same result invoking instead the central limit theorem, noting that "
    "for each chi-squared variable of degree k the expectation is k, and its variance 2k (and hence the variance "
    "of the sample mean \\overline{X} being \\sigma^2 = \\tfrac{2k}{n}).",
)
_STANDARD_ERROR = Source(
    cite="Wikipedia, “Standard error”, §Standard error of the sample mean, Exact value",
    url="https://en.wikipedia.org/wiki/Standard_error",
    quote="The mean value calculated from the sample, \\bar{x}, will have an associated standard error on the mean, "
    "{\\sigma}_\\bar{x}, given by: {\\sigma}_\\bar{x} = \\frac{\\sigma}{\\sqrt{n}}.",
)

#: The SI's Boltzmann constant, J/K, and 0 °C in kelvins: written here again,
#: so a slip in the engine's copy shows.
_K_B = 1.380649e-23
_ZERO_K = 273.15
#: The table's measured viscosities, mPa·s, by °C.
_MEASURED = {10: 1.3059, 20: 1.0016, 30: 0.79722, 50: 0.54652, 70: 0.40355, 90: 0.31417}
#: How far the formula may stray from the table: its largest distance from any
#: of the six rows, 0.57 % at 90 °C, rounded up.
_FIT = 0.006
#: The warm water of the third case, a row of the table.
_WARM_C = 70
#: The smallest and the largest droplet the page offers.
_SMALL_UM = engine.SMALLEST_UM
_LARGE_UM = engine.LARGEST_UM


def _diffusion_um2_s(radius_um: float, celsius: int) -> float:
    """``k_B·T/(6π·η·r)`` with the table's viscosity at ``celsius``, in µm²/s."""
    eta_pa_s = _MEASURED[celsius] * 1e-3
    return _K_B * (celsius + _ZERO_K) / (6 * math.pi * eta_pa_s * radius_um * 1e-6) * 1e12


def _run_seconds() -> float:
    return engine.STEPS * engine.STEP_S


def _measured_run() -> float:
    """The exhibit's run's ``⟨x²⟩`` at its last picture, in µm²."""
    w = engine.walk(engine.DROPLETS, engine.STEPS, engine.EXHIBIT_SEED)
    return engine.measured_um2(engine.EXHIBIT_RADIUS_UM, engine.EXHIBIT_CELSIUS, w)[-1]


def _run_tolerance() -> float:
    """Three standard errors of the run's ``⟨x²⟩`` over ``2·D·t``: each of the
    ``2N`` squares ``x²`` and ``y²`` of ``N`` droplets is ``2·D·t`` times a
    chi-squared variable of one degree (mean 1, variance 2), so their mean has
    the variance ``2/(2N)`` and the standard error ``1/√N`` of the line, and a
    run strays further about three times in a thousand."""
    return 3 / math.sqrt(engine.DROPLETS)


def _setting(radius_um: float, celsius: float, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the droplet's radius and the water's
    temperature, and for a run its seed."""
    return {"radius_um": radius_um, "celsius": celsius, **more}


CASES: tuple[Case, ...] = (
    Case(
        key="viscosity",
        unit="mPa·s",
        expected=lambda: _MEASURED[20],
        measured=lambda: engine.viscosity_mpa_s(20.0),
        tolerance=_FIT,
        sources=(_TABLE, _VISCOSITY),
        setting=_setting(engine.EXHIBIT_RADIUS_UM, 20.0),
    ),
    Case(
        key="stokes_einstein",
        unit="µm²/s",
        expected=lambda: _diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, 20),
        measured=lambda: engine.diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, 20.0),
        # The page's viscosity is the formula's, the case's the table's.
        tolerance=_FIT,
        sources=(_STOKES_EINSTEIN, _BOLTZMANN, _TABLE),
        setting=_setting(engine.EXHIBIT_RADIUS_UM, 20.0),
    ),
    Case(
        key="warm",
        unit="",
        expected=lambda: (
            _diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, _WARM_C) / _diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, 20)
        ),
        measured=lambda: (
            engine.diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, float(_WARM_C))
            / engine.diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, 20.0)
        ),
        # Two viscosities, each within the fit's 0.6 %.
        tolerance=2 * _FIT,
        sources=(_STOKES_EINSTEIN, _TABLE),
        setting=_setting(engine.EXHIBIT_RADIUS_UM, float(_WARM_C)),
    ),
    Case(
        key="small",
        unit="",
        expected=lambda: _LARGE_UM / _SMALL_UM,
        measured=lambda: engine.diffusion_um2_s(_SMALL_UM, 20.0) / engine.diffusion_um2_s(_LARGE_UM, 20.0),
        # The same water: only the radius differs, so rounding alone.
        tolerance=1e-12,
        sources=(_STOKES_EINSTEIN,),
        setting=_setting(_SMALL_UM, 20.0),
    ),
    Case(
        key="run",
        unit="µm²",
        expected=lambda: 2 * _diffusion_um2_s(engine.EXHIBIT_RADIUS_UM, 20) * _run_seconds(),
        measured=_measured_run,
        tolerance=_run_tolerance(),
        sources=(_SQUARED, _CHI_SQUARED, _STANDARD_ERROR),
        derived=True,
        setting=_setting(engine.EXHIBIT_RADIUS_UM, engine.EXHIBIT_CELSIUS, seed=engine.EXHIBIT_SEED),
    ),
)
