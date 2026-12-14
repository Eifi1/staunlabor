"""The spikes in the ferrofluid checked: the wavelength and the critical
induction of a measured fluid against the paper's numbers, the measured onset
within the paper's own 3 %, the straight line's onset against the closed form
for a linearly magnetised fluid, the fastest growth with viscosity against the
deep layer's dispersion relation, and water's slowest ripple.

The functions the page calls through its port (``simulate/ferrofluid.ts``):
``slowest_ripple_m``, ``onset_t`` (on the curve and on the line) and
``fastest``. The expected values are the sources' numbers or worked out here
from their formulas, the fluids' data typed in again from the papers' text;
the Langevin function from the standard library's ``tanh`` and ``sinh``, the
halving and the golden section the case's own, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import ferrofluid as engine

_GOLLWITZER = (
    "C. Gollwitzer, G. Matthies, R. Richter, I. Rehberg and L. Tobiska, “The surface topography of a magnetic "
    "fluid: a quantitative comparison between experiment and numerical simulation”, Journal of Fluid Mechanics "
    "(2007)"
)
_GOLLWITZER_URL = "https://arxiv.org/abs/nlin/0604009"
_FLUID = Source(
    cite=f"{_GOLLWITZER}, §3 and table 1 (arXiv:nlin/0604009)",
    url=_GOLLWITZER_URL,
    quote="We have selected the commercial magnetic fluid APG512a (Lot F083094CX) from Ferrotec Co. … The magnetic "
    "fluid is based on magnetite. … Surface tension σ 30.57 mN m−1 … Density ρ 1236 kg m−3 … Viscosity η 120 mPa s "
    "… Saturation magnetization M_S* 14590 A m−1 … Initial susceptibility χ0 1.172 … The container is filled 10 mm "
    "deep with magnetic fluid.",
)
_WAVELENGTH = Source(
    cite=f"{_GOLLWITZER}, §2, eq. 2.7 (arXiv:nlin/0604009, the formula written out)",
    url=_GOLLWITZER_URL,
    quote="The critical wavenumber k_c from this analysis is given by k_c = √(ρg/σ). (2.7) With our parameters, this "
    "yields k_c = 0.629 mm−1, which corresponds to a wavelength λ_c = 9.98 mm.",
)
_ONSET = Source(
    cite=f"{_GOLLWITZER}, §2, eqs. 2.4–2.6 (arXiv:nlin/0604009, the formulas written out as printed)",
    url=_GOLLWITZER_URL,
    quote="The magnetization law reads therefore M(H) = M_S*(coth(γ|H|) − 1/(γ|H|)) H/|H|, γ = 3χ0/M_S* (2.4) … "
    "The critical magnetization M_c of the fluid layer is given by M_c² = (2/μ0)(1 + 1/r0)(gρσ)^(1/2), (2.5a) "
    "r0 = √(μ_c μ_t)/μ0, μ_c = B/H, μ_t = ∂B/∂H. (2.5b) Together with M(H) and the jump condition of the magnetic "
    "field at the ground of the dish, B_c = H + M(H) (2.6) … For the values from table 1, we get B_c = 17.22 mT.",
)
_MEASURED = Source(
    cite=f"{_GOLLWITZER}, the abstract and §4 (arXiv:nlin/0604009)",
    url=_GOLLWITZER_URL,
    quote="The fundamental Fourier mode approximates the shape to within 10% accuracy for a range of up to 40% of "
    "the bifurcation parameter of this subcritical bifurcation. … one can observe a hysteretic transition between the "
    "flat surface and a hexagonal pattern of liquid crests. … which yields B_c = 16.747 mT. It deviates only by 3% "
    "from the theoretical value. … In the experiment, the width of the hysteresis loop is 0.17 mT",
)
_LINE = Source(
    cite="A. Lange, B. Reimann and R. Richter, “Wave number of maximal growth in viscous magnetic fluids of "
    "arbitrary depth”, Physical Review E (2000), §II, eqs. 2.15 and 2.17 (arXiv:patt-sol/9909008, the "
    "formulas written out)",
    url="https://arxiv.org/abs/patt-sol/9909008",
    quote="M(2) = (μr − 1)H(2), where μr is the relative permeability of the fluid. … M, H, and B denote the "
    "absolute value of the magnetization, the magnetic field and the induction B in the fluid. … In the limit of an "
    "infinitely thick (h → ∞) or an infinitely thin (h → 0) layer, respectively, the critical inductions are "
    "B²_c,∞ = 2μ0μr(μr + 1)√(ρσg)/(μr − 1)² (2.15) … whereas in both limits the critical wave number is equal to "
    "q_c = q_c,∞ = q_c,0 = √(ρg/σ) (2.17) The critical values apply to both viscous and inviscid magnetic fluids "
    "due to the static character of the instability.",
)
_DISPERSION = Source(
    cite="A. Lange, “Scaling behaviour of the maximal growth rate in the Rosensweig instability”, Europhysics "
    "Letters (2001), eq. 2 (arXiv:nlin/0107033, the formula written out)",
    url="https://arxiv.org/abs/nlin/0107033",
    quote="For not too thin layers the approximation with an infinitely thick layer is applicable. Therefore the "
    "starting point is the dispersion relation (1) for h → ∞ (1 − iω/(2νq²))² + 1/(4ρν²q⁴)[ρgq + σq³ − "
    "(μr − 1)²/((μr + 1)μ0μr) B²q²] = √(1 − iω/(νq²)) (2)",
)
_KNIELING = Source(
    cite="T. Knieling, R. Richter, I. Rehberg, G. Matthies and A. Lange, “Growth of surface undulations at the "
    "Rosensweig instability”, Phys. Rev. E 76, 066301 (2007), §II (arXiv:0801.0140)",
    url="https://arxiv.org/abs/0801.0140",
    quote="The experiments are performed with the magnetic fluids EMG 909 (Lot No. F050903B) and APG J12 (Lot No. "
    "F112795C) from Ferrotec Co. … a density of ρ=1005 (1097) kg m−3 … a surface tension of σ=2.4×10−2 "
    "(2.89×10−2) N m−1 … a dynamic viscosity of η=4.2×10−3 (51.9×10−3) Pa s. … The best fit for EMG 909 (APG J12) "
    "yields a saturation magnetization of Ms⋆=10.92 (12.12) kA m−1 … and an initial susceptibility of χ0 = 0.65 "
    "(0.91) … The experimental values were measured as Bc,exp = 25.7 (21.7) mT for EMG 909 (APG J12) … A cylindrical "
    "vessel with an edge made of Teflon with a radius of 60 mm and a depth of 5 mm",
)
_RIPPLE = Source(
    cite="Wikipedia, “Capillary wave”, §Gravity–capillary waves (the formulas written out from their markup)",
    url="https://en.wikipedia.org/wiki/Capillary_wave",
    quote="When capillary waves are also affected substantially by gravity, they are called gravity–capillary waves. "
    "Their dispersion relation reads, for waves on the interface between two fluids of infinite depth: "
    "ω² = |k|((ρ − ρ′)/(ρ + ρ′) g + σ/(ρ + ρ′) k²), … At precisely this same wavelength, the phase velocity of "
    "gravity–capillary waves … λ_m = 2π√(σ/((ρ − ρ′)g)), c_m = √(2√((ρ − ρ′)gσ)/(ρ + ρ′)). For the air–water "
    "interface, λ_m is found to be 1.7 cm …, and c_m is 0.23 m/s",
)
_WATER = Source(
    cite="Wikipedia, “Properties of water”, the infobox (density) and §Surface tension",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="Density … Liquid (1 atm, VSMOW) … 0.99704702(83) g/mL at 25 °C … Water has an unusually high surface "
    "tension of 71.99 mN/m at 25 °C",
)

#: The magnetic constant, N/A² (CODATA 2022), written out again.
_MU0 = 1.25663706127e-6
#: Gollwitzer et al.'s APG512a, typed in from their table 1: density kg/m³,
#: surface tension N/m, initial susceptibility, the fit's M_S* A/m.
_THICK = (1236.0, 0.03057, 1.172, 14590.0)
#: Knieling et al.'s EMG 909: density, surface tension, susceptibility, M_S*,
#: and its dynamic viscosity, Pa·s.
_THIN = (1005.0, 0.024, 0.65, 10920.0)
_THIN_ETA = 4.2e-3
#: The printed numbers, mm and mT.
_LAMBDA_MM, _ONSET_MT, _MEASURED_MT, _SHARE = 9.98, 17.22, 16.747, 0.03
#: The air–water slowest ripple, 1.7 cm, in mm.
_RIPPLE_MM = 17.0
#: The growth case: the thin fluid under 27 mT.
_GROWTH_MT = 27.0


def _langevin(x: float) -> tuple[float, float]:
    """``L(x) = coth x − 1/x`` and ``L′(x) = 1/x² − 1/sinh²x`` from the library."""
    return 1 / math.tanh(x) - 1 / x, 1 / (x * x) - 1 / math.sinh(x) ** 2


def _pull(fluid: tuple[float, float, float, float], b_t: float) -> float:
    """``μ0·M²/(1 + 1/r0)`` under the induction ``B``: ``H`` halved until
    ``μ0(H + M) = B``, ``M = M_S·L(γH)``, ``r0 = √((1 + M/H)(1 + dM/dH))``."""
    _, _, chi, sat = fluid
    gamma = 3 * chi / sat
    low, high = 0.0, b_t / _MU0
    for _ in range(200):
        mid = (low + high) / 2
        if _MU0 * (mid + sat * _langevin(gamma * mid)[0]) < b_t:
            low = mid
        else:
            high = mid
    h = (low + high) / 2
    curve, slope = _langevin(gamma * h)
    m = sat * curve
    r0 = math.sqrt((1 + m / h) * (1 + sat * gamma * slope))
    return _MU0 * m * m / (1 + 1 / r0)


def _line_mt() -> float:
    """Lange, Reimann and Richter's ``B_c,∞`` for the thick fluid on the line
    ``μr = 1 + χ0``, mT."""
    rho, sigma, chi, _ = _THICK
    mur = 1 + chi
    return 1000 * math.sqrt(2 * _MU0 * mur * (mur + 1) * math.sqrt(rho * sigma * G) / (mur - 1) ** 2)


def _rate(k: float, pull: float) -> float:
    """Lange's eq. 2 with ``ω = i·s``: ``y = √(1 + s/(νk²))`` solves
    ``y⁴ + 2y² − 4y + 1 − 4d = 0`` (the left side rises from ``−4d`` at
    ``y = 1``), ``d = −(ρgk + σk³ − C·k²)/(4ρν²k⁴)``; halved, 1/s."""
    rho, sigma, _, _ = _THIN
    nu = _THIN_ETA / rho
    d = -(rho * G * k + sigma * k**3 - pull * k * k) / (4 * rho * nu * nu * k**4)
    if d <= 0:
        return 0.0

    def quartic(y: float) -> float:
        return y**4 + 2 * y * y - 4 * y + 1 - 4 * d

    low, high = 1.0, 2.0
    while quartic(high) < 0:
        high *= 2
    for _ in range(200):
        mid = (low + high) / 2
        if quartic(mid) < 0:
            low = mid
        else:
            high = mid
    y = (low + high) / 2
    return (y * y - 1) * nu * k * k


def _fastest_rate() -> float:
    """The largest ``s`` over the band ``σk² − Ck + ρg < 0``, by the golden
    section: the thin fluid under :data:`_GROWTH_MT`, 1/s."""
    rho, sigma, _, _ = _THIN
    pull = _pull(_THIN, _GROWTH_MT / 1000)
    root = math.sqrt(pull * pull - 4 * rho * G * sigma)
    a, b = (pull - root) / (2 * sigma), (pull + root) / (2 * sigma)
    ratio = (math.sqrt(5) - 1) / 2
    for _ in range(200):
        c, d = b - ratio * (b - a), a + ratio * (b - a)
        if _rate(c, pull) < _rate(d, pull):
            a = c
        else:
            b = d
    return _rate((a + b) / 2, pull)


def _setting(fluid: str, field_mt: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the fluid and the field, mT."""
    return {"fluid": fluid, "field_mt": field_mt}


_THICK_FLUID = engine.FLUIDS["thick"]
_THIN_FLUID = engine.FLUIDS["thin"]


def _engine_fastest_rate() -> float:
    """The page's figure: the fastest rate under the thin fluid's field."""
    found = engine.fastest(_THIN_FLUID, engine.pull_pa(_THIN_FLUID, _GROWTH_MT / 1000))
    if found is None:
        raise ValueError("the thin fluid under 27 mT grows ripples")
    return found[1]


CASES: tuple[Case, ...] = (
    Case(
        key="wavelength",
        unit="mm",
        expected=lambda: _LAMBDA_MM,
        measured=lambda: 1000 * engine.slowest_ripple_m(_THICK_FLUID.density_kg_m3, _THICK_FLUID.tension_n_m),
        # The paper prints 9.98: half a unit of its last digit allowed.
        tolerance=5.1e-4,
        sources=(_WAVELENGTH, _FLUID),
        setting=_setting("thick", 17.5),
    ),
    Case(
        key="onset",
        unit="mT",
        expected=lambda: _ONSET_MT,
        measured=lambda: 1000 * engine.onset_t(_THICK_FLUID),
        # The paper prints 17.22: half a unit of its last digit allowed.
        tolerance=2.95e-4,
        sources=(_ONSET, _FLUID),
        setting=_setting("thick", 17.3),
    ),
    Case(
        key="measured",
        unit="mT",
        expected=lambda: _MEASURED_MT,
        measured=lambda: 1000 * engine.onset_t(_THICK_FLUID),
        # The paper's own words: the theory 3 % from the measurement.
        tolerance=_SHARE,
        sources=(_MEASURED, _ONSET),
        setting=_setting("thick", _MEASURED_MT),
    ),
    Case(
        key="line",
        unit="mT",
        expected=_line_mt,
        measured=lambda: 1000 * engine.onset_t(_THICK_FLUID, "line"),
        tolerance=1e-12,
        sources=(_LINE, _FLUID),
        setting=_setting("thick", 15.6),
    ),
    Case(
        key="growth",
        unit="1/s",
        expected=_fastest_rate,
        measured=_engine_fastest_rate,
        tolerance=1e-9,
        sources=(_DISPERSION, _ONSET, _KNIELING),
        derived=True,
        setting=_setting("thin", _GROWTH_MT),
    ),
    Case(
        key="water",
        unit="mm",
        expected=lambda: _RIPPLE_MM,
        measured=lambda: 1000 * engine.slowest_ripple_m(engine.WATER_DENSITY_KG_M3, engine.WATER_TENSION_N_M),
        # Wikipedia prints 1.7 cm: half a unit of its last digit allowed.
        tolerance=0.0295,
        sources=(_RIPPLE, _WATER),
        setting=_setting("thick", 17.5),
    ),
)
