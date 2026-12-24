"""Why the Sun does not go out, checked: a proton's wait, the heat and its rise with the
temperature against S. Woosley's lecture (University of California, Santa Cruz), the
Gamow peak against his rule of thumb, the heat at the core's edge against the solar models
Wikipedia quotes, and the share of pairs that would get over the hill (derived).

Wikipedia's "Nuclear fusion" puts that share at 10⁻²⁹⁰ for 1.4 keV. Its own two numbers give
10⁻⁴³⁴ by ``e^(−E/kT)``; the 10⁻²⁹⁰ come out only with the mean energy ``3/2·kT`` in the
exponent. The case takes the numbers and not the result.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import solar_fusion as engine

_LECTURE = "https://www.ucolick.org/~woosley/ay112-14/lectures/lecture10.4x.pdf"
_WHO = "S. Woosley, Astronomy 112, lecture 10, “Basic Nuclear Physics – 2”"

_LIFETIMES = Source(
    cite=f"{_WHO}, “Lifetimes against various reactions”",
    url=_LECTURE,
    quote="1H(p,e+ν)2H | 7.9 x 10⁹ [years] … For 50% H, 50% He at a density of 100 g cm⁻³ and a temperature of 15 million K",
)
_PEAK = Source(
    cite=f"{_WHO}, “Summary”",
    url=_LECTURE,
    quote="The peak is Eo, the Gamow Energy. This is the center-o-mass energy where most reactions happen. … "
    "Eo = 0.122 (Z_I² Z_j² Â T9²)^(1/3) MeV",
)
_HEAT = Source(
    cite=f"{_WHO}, “Putting it together”",
    url=_LECTURE,
    quote="e.g. ρ = 150 g cm⁻³ T6 = 15 Y_H = 0.35 … = 8.7 erg g⁻¹ s⁻¹",
)
_POWER_LAW = Source(
    cite=f"{_WHO}, “Putting it together”",
    url=_LECTURE,
    quote="this can also be written as a power law of the temperature with n = (τ − 2)/3; "
    "τ = 33.7 / (15)^(1/3) = 13.66 ⇒ n = 3.89",
)
_S_FACTOR = Source(
    cite="E. G. Adelberger et al., “Solar fusion cross sections II: the pp chain and CNO cycles”, "
    "Rev. Mod. Phys. 83 (2011) 195, table I",
    url="https://arxiv.org/abs/1004.2318",
    quote="p(p,e⁺ν_e)d | III | (4.01 ± 0.04) × 10⁻²² | (4.49 ± 0.05) × 10⁻²⁴",
)
_CORE = Source(
    cite="Wikipedia, “Solar core”, §Energy conversion",
    url="https://en.wikipedia.org/wiki/Solar_core",
    quote="At 19% of the solar radius, near the edge of the core, temperatures are about 10 million kelvins and fusion "
    "power density is 6.9 W/m3, which is about 2.5% of the maximum value at the solar center. The density here is about "
    "40 g/cm3",
)
_HYDROGEN = Source(
    cite="Wikipedia, “Solar core”, §Composition",
    url="https://en.wikipedia.org/wiki/Solar_core",
    quote="it is still about 70% at a radius equal to 25% of the Sun's radius",
)
_TOP = Source(
    cite="Wikipedia, “Nuclear fusion”, §Fusion under classical physics",
    url="https://en.wikipedia.org/wiki/Nuclear_fusion",
    quote="Estimating the radius of an atomic nuclei as about one femtometer, the energy needed for fusion of two "
    "hydrogen is: … ≈ 1.4 MeV",
)
_MAXWELL = Source(
    cite="Wikipedia, “Gamow factor”, §Gamow peak",
    url="https://en.wikipedia.org/wiki/Gamow_factor",
    quote="For an ideal gas, the Maxwell–Boltzmann distribution is proportional to … e^(−E/k_B T)",
)

_SUN = engine.Core()
_TABLE = engine.Core(15.0, 100.0, 0.5)
_EXAMPLE = engine.Core(15.0, 150.0, 0.35)
_EDGE = engine.Core(10.0, 40.0, 0.7)


def _setting(core: engine.Core) -> dict[str, float | str]:
    return {"temp_mk": core.temp_mk, "density_g_cm3": core.density_g_cm3, "hydrogen": core.hydrogen}


def _found_peak_kev(core: engine.Core) -> float:
    """The highest of the product's values, every hundredth of a keV up to 20."""
    kt = engine.thermal_kev(core.temp_mk)
    return max((i / 100 for i in range(1, 2001)), key=lambda e: engine.window(e, kt))


def _power_of_t(core: engine.Core) -> float:
    """``d ln P/d ln T``, from half a per cent colder and hotter."""
    hot, cold = (
        engine.figures(engine.Core(core.temp_mk * f, core.density_g_cm3, core.hydrogen)).power_w_m3
        for f in (1.005, 0.995)
    )
    return math.log(hot / cold) / math.log(1.005 / 0.995)


def _over_the_top() -> float:
    """``log₁₀(2/√π·√x·e^(−x))`` with x = 1440 keV over 15.7 million kelvins, 1.353 keV."""
    x = 1440 / 1.353
    return math.log10(2 / math.sqrt(math.pi) * math.sqrt(x)) - x * math.log10(math.e)


CASES: tuple[Case, ...] = (
    Case(
        key="wait",
        unit="10⁹ a",
        expected=lambda: 7.9,
        measured=lambda: engine.figures(_TABLE).wait_gy,
        # The table has two digits.
        tolerance=0.02,
        sources=(_LIFETIMES, _S_FACTOR),
        setting=_setting(_TABLE),
    ),
    Case(
        key="peak",
        unit="keV",
        # Â = 1/2, T9 = 0.015.
        expected=lambda: 1000 * 0.122 * (0.5 * 0.015**2) ** (1 / 3),
        measured=lambda: _found_peak_kev(_TABLE),
        tolerance=0.01,
        sources=(_PEAK,),
        setting=_setting(_TABLE),
    ),
    Case(
        key="heat",
        unit="W/m³",
        # 8.7 erg/(g·s) is 8.7·10⁻⁴ W/kg, on 150,000 kg a cubic metre.
        expected=lambda: 8.7e-4 * 150_000,
        measured=lambda: engine.figures(_EXAMPLE).power_w_m3,
        # The lecture leaves out that S grows with the energy (8 per cent), and rounds.
        tolerance=0.08,
        sources=(_HEAT, _S_FACTOR),
        setting=_setting(_EXAMPLE),
    ),
    Case(
        key="steep",
        unit="",
        expected=lambda: 3.89,
        measured=lambda: _power_of_t(_EXAMPLE),
        tolerance=0.03,
        sources=(_POWER_LAW,),
        setting=_setting(_EXAMPLE),
    ),
    Case(
        key="edge",
        unit="W/m³",
        expected=lambda: 6.9,
        measured=lambda: engine.figures(_EDGE).power_w_m3,
        # "About" stands before the temperature, the density and the hydrogen, which is that of 25 % of the radius.
        tolerance=0.15,
        sources=(_CORE, _HYDROGEN),
        setting=_setting(_EDGE),
    ),
    Case(
        key="top",
        unit="",
        expected=_over_the_top,
        measured=lambda: engine.classic_log10(engine.thermal_kev(_SUN.temp_mk)),
        tolerance=2e-3,
        sources=(_TOP, _MAXWELL),
        derived=True,
        setting=_setting(_SUN),
    ),
)
