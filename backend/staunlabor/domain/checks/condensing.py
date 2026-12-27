"""When a gas turns liquid, checked: the warm and squeezed gas and the cool and thin one against argon as NIST tabulates it; the
thin gas against the first correction to the gas law, derived from the potential; van der Waals' critical temperature for carbon
dioxide against Andrews' measurement, his critical pressure against the table's; and Maxwell's line against the closed solution.

The pressures of the 216 atoms are read off the two squeezes the page draws behind the visitor's own
(:data:`~staunlabor.domain.experiments.gas_condensation.COOL` and ``WARM``); ``simulate.test.ts`` runs two of their rows again.

The pressure over the model's drop is no check: 17 bar at 120 K where NIST has 12.1 for argon with a flat surface. The page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gas_condensation as engine

_NIST_URL = "https://webbook.nist.gov/cgi/fluid.cgi?ID=C7440371&Action=Page"
_WARM = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, argon, isotherm at 180 K",
    url=_NIST_URL,
    quote="Temperature (K) Pressure (bar) Density (mol/l) Volume (l/mol): 180.00 74.500 7.6692 0.13039; 180.00 75.000 7.7513 0.12901",
)
_COOL = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, argon, isotherm at 120 K",
    url=_NIST_URL,
    quote="Temperature (K) Pressure (bar) Density (mol/l) Volume (l/mol): 120.00 7.5000 0.84356 1.1854; 120.00 8.0000 0.90818 1.1011",
)
_LJ = Source(
    cite="Wikipedia, “Lennard-Jones potential”, §Lennard-Jones truncated & shifted (LJTS) potential",
    url="https://en.wikipedia.org/wiki/Lennard-Jones_potential",
    quote="the LJTS potential is truncated at r_end and shifted by the corresponding energy value V_LJ(r_end).",
)
_VIRIAL = Source(
    cite="Wikipedia, “Van der Waals equation”, §Virial expansion",
    url="https://en.wikipedia.org/wiki/Van_der_Waals_equation",
    quote="The second virial coefficient is the slope of Z(ρ,T) at ρ=0.",
)
_CRITICAL = Source(
    cite="Wikipedia, “Van der Waals equation”, §Critical point and corresponding states",
    url="https://en.wikipedia.org/wiki/Van_der_Waals_equation",
    quote="This produces the critical values v_c=3b and T_c=8a/(27Rb). Finally, using these values in Eq (1a) gives p_c=a/(27b²).",
)
_ANDREWS = Source(
    cite="Wikipedia, “Thomas Andrews (scientist)”, §Work, on his lecture of 1869",
    url="https://en.wikipedia.org/wiki/Thomas_Andrews_(scientist)",
    quote="Andrews estimated that the critical point of carbon dioxide is around 30.92 C (modern value is 30.98 C).",
)
_CONSTANTS = Source(
    cite="Wikipedia (German), “Van-der-Waals-Gleichung”, table “Van-der-Waals-Konstanten in der Gasphase”",
    url="https://de.wikipedia.org/wiki/Van-der-Waals-Gleichung",
    quote="Kohlendioxid (CO2): Kohäsionsdruck a in (kPa·dm⁶)/mol² 363,7; Kovolumen b in cm³/mol 42,7",
)
_TABLE = Source(
    cite="Wikipedia, “Critical point (thermodynamics)”, table of critical temperatures and pressures",
    url="https://en.wikipedia.org/wiki/Critical_point_(thermodynamics)",
    quote="Carbon dioxide (CO2): 31.04 °C; 72.8 atm",
)
_LEKNER = Source(
    cite="Wikipedia, “Maxwell construction”, §Application to the van der Waals equation, after Lekner",
    url="https://en.wikipedia.org/wiki/Maxwell_construction",
    quote="T_s(y)=T* 2f(y)[cosh y+f(y)]/g(y)², p_s(y)=p* f(y)²[1−f(y)²]/g(y)²",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_R_L_BAR = 0.08314462618
_A, _B = 3.637, 0.0427
_ZERO_K = 273.15


def _between(volume: float, low: tuple[float, float], high: tuple[float, float]) -> float:
    """The pressure at ``volume`` on the straight line between two rows (volume, pressure) of a table."""
    return low[1] + (high[1] - low[1]) * (volume - low[0]) / (high[0] - low[0])


def _thin() -> float:
    """``p = RT/v·(1 + B/v)``, with ``B = −2πN∫(e^(−V/kT) − 1)·r² dr`` from the cut potential, Simpson's rule."""
    depth, sigma_nm = 150.687 / 1.0779, 0.34
    shift = 4 * (1 / 2.5**12 - 1 / 2.5**6)

    def inner(r: float) -> float:
        if r < 0.3:
            return -r * r
        v = 4 * (1 / r**12 - 1 / r**6) - shift
        return (math.exp(-v * depth / 180.0) - 1) * r * r

    n, h = 5000, 2.5 / 5000
    total = sum((1 if k in (0, n) else 4 if k % 2 else 2) * inner(k * h) for k in range(n + 1)) * h / 3
    second = -2 * math.pi * total * (sigma_nm * 1e-8) ** 3 * 6.02214076e23
    volume = engine.WARM[0][1]
    return _R_L_BAR * 180.0 / volume * (1 + second / volume)


def _lekner() -> float:
    """The closed solution at 0 °C: ``y`` by halving from ``T_s(y)``, then ``p_s(y)``."""
    want = _ZERO_K * _R_L_BAR * _B / _A

    def both(y: float) -> tuple[float, float]:
        f = (y * math.cosh(y) - math.sinh(y)) / (math.sinh(y) * math.cosh(y) - y)
        g = 1 + 2 * f * math.cosh(y) + f * f
        return 2 * f * (math.cosh(y) + f) / g**2, f * f * (1 - f * f) / g**2

    low, high = 0.1, 5.0
    for _ in range(80):
        middle = (low + high) / 2
        # The larger y, the colder.
        if both(middle)[0] > want:
            low = middle
        else:
            high = middle
    return _A / _B**2 * both(low)[1]


def _box(kelvin: float, width_nm: float) -> dict[str, float | str]:
    return {"kelvin": kelvin, "width_nm": width_nm, "seed": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="squeezed",
        unit="bar",
        # 74.6 bar at 0.1301 L/mol, between two rows of NIST's.
        expected=lambda: _between(engine.WARM[6][1], (0.12901, 75.0), (0.13039, 74.5)),
        measured=lambda: engine.WARM[6][2],
        # 216 atoms, their attraction cut: a run's mean scatters by about 1 %.
        tolerance=0.03,
        sources=(_WARM,),
        setting=_box(180.0, 3.6),
    ),
    Case(
        key="thin",
        unit="bar",
        # 7.55 bar at 1.1762 L/mol.
        expected=lambda: _between(engine.COOL[0][1], (1.1011, 8.0), (1.1854, 7.5)),
        measured=lambda: engine.COOL[0][2],
        tolerance=0.02,
        sources=(_COOL,),
        setting=_box(120.0, 7.5),
    ),
    Case(
        key="virial",
        unit="bar",
        expected=_thin,
        measured=lambda: engine.WARM[0][2],
        # The next term, of three atoms meeting at once, is left out, and the run's mean scatters.
        tolerance=0.01,
        sources=(_LJ, _VIRIAL),
        setting=_box(180.0, 7.5),
        derived=True,
    ),
    Case(
        key="andrews",
        unit="K",
        expected=lambda: _ZERO_K + 30.92,
        measured=lambda: engine.vdw_critical()[0],
        # 303.5 K: the constants have three and four digits.
        tolerance=0.003,
        sources=(_ANDREWS, _CONSTANTS, _CRITICAL),
        setting={},
    ),
    Case(
        key="pressure",
        unit="bar",
        # 72.8 atm = 73.76 bar.
        expected=lambda: 72.8 * 1.01325,
        measured=lambda: engine.vdw_critical()[1],
        tolerance=0.005,
        sources=(_TABLE, _CONSTANTS, _CRITICAL),
        setting={},
    ),
    Case(
        key="line",
        unit="bar",
        expected=_lekner,
        measured=lambda: engine.vdw_saturation(_ZERO_K)[0],
        # Two ways to the same line.
        tolerance=1e-6,
        sources=(_LEKNER, _CONSTANTS),
        setting={},
        derived=True,
    ),
)
