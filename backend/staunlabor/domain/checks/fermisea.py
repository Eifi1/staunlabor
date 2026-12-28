"""The Fermi sea in a metal, checked: copper's edge and the speed there, beryllium's speed and aluminium's edge as a temperature, all
against Ashcroft and Mermin's table as HyperPhysics prints it; the electrons' mean energy at absolute zero against three fifths of the
edge; the heat copper's electrons take up against Kittel's free-electron value (all sourced); the share of them above the edge at 300 K
(derived).

The table's values are rounded to three digits, and copper's energy, 7.00 eV, is not quite what its density of 8.47·10²⁸ and today's
constants give, 7.03 eV: that is what the first case allows. The last case takes the first order in ``T/T_F`` only.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fermi_sea as engine

_HYPER = "HyperPhysics (Georgia State University), “Fermi Energies, Fermi Temperatures, and Fermi Velocities”"
_TABLE_URL = "https://hyperphysics.gsu.edu/hbase/Tables/fermi.html"
_FROM = "Numerical data from N. W. Ashcroft and N. D. Mermin, derived for a free electron gas with the free electron density of the metal"
_COPPER = Source(
    cite=_HYPER,
    url=_TABLE_URL,
    quote=f"{_FROM} … Element Fermi Energy eV Fermi Temperature x 10⁴ K Fermi Velocity x 10⁶ m/s … Cu 7.00 8.16 1.57 … "
    "Free Electron Number Densities Element N/V x10²⁸/m³ Cu 8.47",
)
_OTHERS = Source(
    cite=_HYPER,
    url=_TABLE_URL,
    quote=f"{_FROM} … Element Fermi Energy eV Fermi Temperature x 10⁴ K Fermi Velocity x 10⁶ m/s … Be 14.3 16.6 2.25 … "
    "Al 11.7 13.6 2.03 … Free Electron Number Densities Element N/V x10²⁸/m³ … Be 24.7 … Al 18.1",
)
_ENERGY = Source(
    cite="Wikipedia, “Fermi energy”, section “Formula and typical values”",
    url="https://en.wikipedia.org/wiki/Fermi_energy",
    quote=r"E_\text{F} = \frac{\hbar^2}{2m_0} \left( \frac{3 \pi^2 N}{V} \right)^{2/3}",
)
_SPEED = Source(
    cite="Wikipedia, “Fermi energy”, section “Related quantities”",
    url="https://en.wikipedia.org/wiki/Fermi_energy",
    quote=r"T_\text{F} = \frac{E_\text{F}}{k_\text{B}} … p_\text{F} = \sqrt{2 m_0 E_\text{F}} … v_\text{F} = \frac{p_\text{F}}{m_0}",
)
_MEAN = Source(
    cite="Wikipedia, “Fermi gas”, section “Three-dimensional uniform gas”",
    url="https://en.wikipedia.org/wiki/Fermi_gas",
    quote=r"Therefore, the average energy per particle is given by: E_\mathrm{av} = E_0 + \frac{3}{5} E_{\mathrm{F}}",
)
_HEAT = Source(
    cite="Wikipedia, “Electronic specific heat”, table after C. Kittel, Introduction to Solid State Physics (2005)",
    url="https://en.wikipedia.org/wiki/Electronic_specific_heat",
    quote="Species | Free electron value for γ in mJ mol⁻¹ K⁻² | Experimental value for γ in mJ mol⁻¹ K⁻² … Be | 0.500 | 0.17 … "
    "Cu | 0.505 | 0.695",
)
_CHANCE = Source(
    cite="Wikipedia, “Fermi–Dirac statistics”",
    url="https://en.wikipedia.org/wiki/Fermi%E2%80%93Dirac_statistics",
    quote=r"\bar{n}_i = \frac{1}{e^{(\varepsilon_i - \mu) / k_\text{B} T} + 1}",
)

#: The gas constant, J/(mol K): a mole of copper has a mole of free electrons.
_GAS = 8.314462618
_START = engine.Setup()
_COLD = engine.Setup(temperature_k=0.0)
_BERYLLIUM = engine.Setup("beryllium", 0.0)
_ALUMINIUM = engine.Setup("aluminium", 0.0)


def _mean_share() -> float:
    """The drawn levels' mean energy as a share of the edge."""
    levels = engine.levels_ev(_COLD)
    return sum(levels) / len(levels) / engine.figures(_COLD).edge_ev


CASES: tuple[Case, ...] = (
    Case(
        key="edge",
        unit="eV",
        expected=lambda: 7.00,
        measured=lambda: engine.figures(_COLD).edge_ev,
        # The table's own density gives 7.03 eV with today's constants.
        tolerance=0.006,
        sources=(_COPPER, _ENERGY),
        setting=dict(asdict(_COLD)),
    ),
    Case(
        key="speed",
        unit="km/s",
        expected=lambda: 2250.0,
        measured=lambda: engine.figures(_BERYLLIUM).top_km_s,
        # Three digits are given.
        tolerance=0.0025,
        sources=(_OTHERS, _SPEED),
        setting=dict(asdict(_BERYLLIUM)),
    ),
    Case(
        key="kelvin",
        unit="K",
        expected=lambda: 136_000.0,
        measured=lambda: engine.figures(_ALUMINIUM).edge_k,
        tolerance=0.005,
        sources=(_OTHERS, _SPEED),
        setting=dict(asdict(_ALUMINIUM)),
    ),
    Case(
        key="average",
        unit="",
        expected=lambda: 3 / 5,
        measured=_mean_share,
        # Thirty levels stand for all of them.
        tolerance=0.001,
        sources=(_MEAN,),
        setting=dict(asdict(_COLD)),
    ),
    Case(
        key="heat",
        unit="mJ/(mol·K²)",
        expected=lambda: 0.505,
        measured=lambda: 1000 * engine.figures(_START).heat_share * 1.5 * _GAS / _START.temperature_k,
        # Kittel's density is not quite the page's.
        tolerance=0.006,
        sources=(_HEAT,),
        setting=dict(asdict(_START)),
    ),
    Case(
        key="above",
        unit="",
        expected=lambda: 1.5 * math.log(2) * 300 / 81_600,
        measured=lambda: engine.figures(_START).above,
        # The first order in T/T_F, and the table's three digits.
        tolerance=0.001,
        sources=(_CHANCE, _COPPER),
        setting=dict(asdict(_START)),
        derived=True,
    ),
)
