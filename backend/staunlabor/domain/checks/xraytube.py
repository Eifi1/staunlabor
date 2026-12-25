"""Where X-rays come from, checked: the shortest wave at 60 kV against Wikipedia's Duane and Hunt; the share of the
electrons' energy that tungsten turns into rays at 100 kV against Sprawls' rule, and at 40 kV against what Nicholas found
at the Bureau of Standards in 1930, which lies a third higher; copper's strongest line against Moseley's formula; the rays
in tungsten's lines at 100 kV, derived from Storm's formula; and the bone's shadow at 60 kV, derived from Kramers'
straight line and NIST's coefficients in steps a hundred times finer than the page's.

Kramers' and Moseley's own papers were not read, only what Wikipedia says of them; of Storm's paper of 1972 only the
abstract, which has the formula. The expected values are worked from the sources' numbers, never from the engine's; what
is measured is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import xray_tube as engine

_URL_NIST = "https://physics.nist.gov/PhysRefData/XrayMassCoef"

_DUANE = Source(
    cite="Wikipedia, “Duane–Hunt law”, §Explanation",
    url="https://en.wikipedia.org/wiki/Duane%E2%80%93Hunt_law",
    quote="A photon with energy of 60 keV or less has a wavelength of 21 pm or more, so the X-ray spectrum has "
    "exactly that cutoff, as seen in the graph.",
)
_DUANE_FORMULA = Source(
    cite="Wikipedia, “Duane–Hunt law”, introduction",
    url="https://en.wikipedia.org/wiki/Duane%E2%80%93Hunt_law",
    quote="This can also be written as: λmin ≈ 1239.8 kV·pm / (V in kV).",
)
_SPRAWLS = Source(
    cite="P. Sprawls, “X-Ray Production”, The Physical Principles of Medical Imaging, 2nd ed., web edition, §Efficiency",
    url="https://www.sprawls.org/ppmi2/XRAYPRO/",
    quote="The two factors that determine production efficiency are the voltage applied to the tube, KV, and the atomic "
    "number of the anode, Z. An approximate relationship is Efficiency = KV x Z x 10 -6 .",
)
_LOS_ALAMOS = Source(
    cite="E. Storm, H. I. Israel, D. W. Lier, “Bremsstrahlung Emission Measurement from Thick Tungsten Targets in the "
    "Energy Range 12 to 300 kV”, Los Alamos report LA-4624 (1971), abstract",
    url="https://www.osti.gov/servlets/purl/4045095",
    quote="The x-ray production efficiency was found to increase from 0.025% at 12 kV to 1% at 300 kV. The constant of "
    "proportionality varied in the range (0.22 to 0.74) × 10⁻⁶ (kV)⁻¹.",
)
_NICHOLAS = Source(
    cite="W. W. Nicholas, “Efficiency of production of X rays”, Bureau of Standards J. Res. 5 (1930) 843, abstract",
    url="https://nvlpubs.nist.gov/nistpubs/jres/5/jresv5n4p843_A2b.pdf",
    quote="Applying these corrections to some data by Rump, Ec for a tungsten anticathode at a voltage V = 40 kv is "
    "found to be 0.0039. It is pointed out that Ec can not yet be accurately estimated for a wide range of voltage.",
)
_MOSELEY = Source(
    cite="Wikipedia, “Moseley's law”, §Derivation",
    url="https://en.wikipedia.org/wiki/Moseley%27s_law",
    quote="Bohr's formula for Kα transitions becomes E = hν = Ei − Ef = … ≈ ¾ (Z − 1)² × 13.6 eV.",
)
_MOSELEY_LIMIT = Source(
    cite="Wikipedia, “Characteristic X-ray”, §Transition energies",
    url="https://en.wikipedia.org/wiki/Characteristic_X-ray",
    quote="The energy of the iron (Z = 26) K-alpha, calculated in this fashion, is 6.375 keV, accurate within 1%.",
)
_STORM = Source(
    cite="E. Storm, “Emission of Characteristic L and K Radiation from Thick Tungsten Targets”, J. Appl. Phys. 43 (1972) "
    "2790, abstract",
    url="https://doi.org/10.1063/1.1661596",
    quote="The Webster-Clark empirical relation Ii=Ci(U0−1)ni agrees with calculation for U0<3, with CK=5.1×10¹¹ "
    "photon/sec mA sr, nK=1.67",
)
_KRAMERS = Source(
    cite="Wikipedia, “Kramers' law”",
    url="https://en.wikipedia.org/wiki/Kramers%27_law",
    quote="It is a linear function that is zero at the maximum energy ħωmax.",
)
_NIST_BONE = Source(
    cite="J. H. Hubbell, S. M. Seltzer, NIST: X-Ray Mass Attenuation Coefficients, table 4, Bone, Cortical (ICRU-44)",
    url=f"{_URL_NIST}/ComTab/bone.html",
    quote="2.00000E-02 4.001E+00 … 3.00000E-02 1.331E+00 … 4.00000E-02 6.655E-01 … 5.00000E-02 4.242E-01 … "
    "6.00000E-02 3.148E-01",
)
_NIST_TISSUE = Source(
    cite="J. H. Hubbell, S. M. Seltzer, NIST: X-Ray Mass Attenuation Coefficients, table 4, Tissue, Soft (ICRU-44)",
    url=f"{_URL_NIST}/ComTab/tissue.html",
    quote="2.00000E-02 8.230E-01 … 3.00000E-02 3.790E-01 … 4.00000E-02 2.688E-01 … 5.00000E-02 2.264E-01 … "
    "6.00000E-02 2.048E-01",
)

#: The sources' numbers, written out again by hand: energies, keV; μ/ρ, cm²/g; densities, g/cm³.
_KEV = (5.0, 6.0, 8.0, 10.0, 15.0, 20.0, 30.0, 40.0, 50.0, 60.0)
_ALUMINIUM = (193.4, 115.3, 50.33, 26.23, 7.955, 3.441, 1.128, 0.5685, 0.3681, 0.2778)
_TISSUE = (42.24, 24.56, 10.42, 5.379, 1.699, 0.823, 0.379, 0.2688, 0.2264, 0.2048)
_BONE = (191.7, 117.1, 53.23, 28.51, 9.032, 4.001, 1.331, 0.6655, 0.4242, 0.3148)
_CHARGE_C = 1.602176634e-19


def _read(table: tuple[float, ...], kev: float) -> float:
    """A coefficient between two of the table's energies, a power law from one to the next."""
    i = max(k for k in range(len(_KEV) - 1) if _KEV[k] <= kev)
    power = math.log(table[i + 1] / table[i]) / math.log(_KEV[i + 1] / _KEV[i])
    return table[i] * (kev / _KEV[i]) ** power


def _shadow_60_kv() -> float:
    """How much less gets behind 4 cm of flesh and 1 cm of bone than behind 5 cm of flesh: Kramers' line ``60 − E`` behind
    2.5 mm of aluminium, summed in steps of 0.01 keV from 5 keV up."""
    flesh = bone = 0.0
    for k in range(5500):
        kev = 5 + (k + 0.5) * 0.01
        beam = (60 - kev) * math.exp(-_read(_ALUMINIUM, kev) * 2.699 * 0.25 - _read(_TISSUE, kev) * 1.06 * 4)
        flesh += beam * math.exp(-_read(_TISSUE, kev) * 1.06)
        bone += beam * math.exp(-_read(_BONE, kev) * 1.92)
    return 1 - bone / flesh


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: tungsten at 100 kV, 2.5 mm of aluminium, 5 cm of limb, and what the case
    changes."""
    return {"metal": "tungsten", "voltage_kv": 100.0, "filter_mm": 2.5, "limb_cm": 5.0} | values


CASES: tuple[Case, ...] = (
    Case(
        key="end",
        unit="pm",
        # 1239.8/60 = 20.663 pm, the source's 21.
        expected=lambda: 1239.8 / 60,
        measured=lambda: engine.figures(engine.Setup(voltage_kv=60.0)).shortest_pm,
        # The source's h·c has five digits.
        tolerance=1e-4,
        sources=(_DUANE_FORMULA, _DUANE),
        setting=_setting(voltage_kv=60.0),
    ),
    Case(
        key="share",
        unit="J",
        # 100 · 74 · 10⁻⁶ of a thousand joules: 7.4 J.
        expected=lambda: 100 * 74 * 1e-6 * 1000,
        measured=lambda: engine.figures(engine.Setup()).brake_j,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_SPRAWLS, _LOS_ALAMOS),
        setting=_setting(),
    ),
    Case(
        key="nicholas",
        unit="J",
        # 0.0039 of a thousand joules: 3.9 J, where the page's rule has 2.96.
        expected=lambda: 0.0039 * 1000,
        measured=lambda: engine.figures(engine.Setup(voltage_kv=40.0)).brake_j,
        # The constant is known roughly: the sources have 0.22 to 1.3 millionths a kilovolt.
        tolerance=0.3,
        sources=(_NICHOLAS,),
        setting=_setting(voltage_kv=40.0),
    ),
    Case(
        key="moseley",
        unit="keV",
        # ¾ · 13.6 eV · 28² = 7.997 keV; measured 8.048.
        expected=lambda: 0.75 * 0.0136 * 28**2,
        measured=lambda: engine.figures(engine.Setup(metal="copper", voltage_kv=40.0, filter_mm=0.0)).moseley_kev,
        # The source's 13.6 eV has three digits, the engine's 13.6057 more.
        tolerance=1e-3,
        sources=(_MOSELEY, _MOSELEY_LIMIT),
        setting=_setting(metal="copper", voltage_kv=40.0, filter_mm=0.0),
    ),
    Case(
        key="lines",
        unit="",
        # 5.1·10¹¹ · 4π · (100/69.525 − 1)^1.67 rays a second for 6.2415·10¹⁵ electrons: 259 a million.
        expected=lambda: 5.1e11 * 4 * math.pi * (100 / 69.525 - 1) ** 1.67 / (1e-3 / _CHARGE_C) * 1e6,
        measured=lambda: engine.figures(engine.Setup()).line_rays,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_STORM,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="shadow",
        unit="",
        expected=_shadow_60_kv,
        measured=lambda: engine.figures(engine.Setup(voltage_kv=60.0)).contrast,
        # The page sums in channels 1 keV wide, the hand in steps of 0.01 keV.
        tolerance=2e-3,
        sources=(_KRAMERS, _NIST_BONE, _NIST_TISSUE),
        derived=True,
        setting=_setting(voltage_kv=60.0),
    ),
)
