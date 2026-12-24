"""The colour comes from the size, checked: the measured curve's colours at the sizes of
a maker's blue and red vials (from a patent's table) and at the size another group saw
under its own electron microscope; and, derived by hand, the electron's lowest level in a
grain of 2.2 nm, the whole box at 5 nm and the atoms of a grain of 5 nm.

The task's references were written from memory. The curve's own paper (Yu, Qu, Guo and
Peng, Chem. Mater. 15, 2854, 2003) could not be read; its formula was taken from two
universities' laboratory instructions, which agree digit by digit. So the curve is not
checked against itself: the vials' sizes are a maker's, though he probably used the same
curve (his ranges are what it gives for his wavelengths ± 10 nm), and the sample of 2007
is another group's own measurement, its wavelength read off a figure to about 5 nm.

There is no time loop to check: the page draws the browser port
(``simulate/quantumdot.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`. The expected values are the sources'
numbers and formulas worked by hand, never the engine's own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import quantum_dots as engine

_VIALS = Source(
    cite="H. Tsuchiya, M. Mizusaki (Sharp Corp.), US patent 10,831,066 B2 (2020), table 1",
    url="https://patents.google.com/patent/US10831066B2/en",
    quote="Emission wavelength peak (±10 nm) … Particle size (nm) … CdSe 480 480 2.1 to 2.3 … CdSe 640 640 6.2 to "
    "7.7 … As shown in Table 1, the CdSe quantum dots with different particle sizes of 2.1 nm to 7.7 nm have "
    "different emission peak wavelengths of 480 nm to 640 nm.",
)
_CURVE = Source(
    cite="MRSEC Education Group, University of Wisconsin–Madison, “Synthesis of Cadmium Selenide Quantum Dot "
    "Nanoparticles”, Calculations and Graphs",
    url="https://education.mrsec.wisc.edu/preparation-of-cdse-quantum-dot-nanoparticles/",
    quote="An alternative method of finding the nanoparticle diameter (W. William Yu, Lianhua Qu, Wenzhuo Guo, and "
    "Xiaogang Peng, Chem. Mater., 2003, 15 (14), pp 2854-2860) is based on an empirical fit of the observed wavelength "
    "of the peak, λ, for CdSe particles with known sizes measured by TEM. diameter = 1.6122×10-9 λ4 − 2.6575×10-6 λ3 + "
    "1.6242×10-3 λ2 − 0.4277 λ + 41.57",
)
_SAMPLE = Source(
    cite="A. S. Masadeh and others, “Quantitative size-dependent structure and strain determination of CdSe "
    "nanoparticles using atomic pair distribution function analysis”, Phys. Rev. B 76, 115413 (2007), table I and fig. 2",
    url="https://arxiv.org/abs/0704.1288",
    quote="Diameter (nm) TEM 3.5(2) 2.7(2) 2.0(2) … FIG. 2: (a) Room temperature UV-vis absorption and (b) "
    "photoluminescence spectra from the sample of CdSe nanocrystals.",
)
_LEVEL = Source(
    cite="Wikipedia, “Particle in a box”, §Energy levels",
    url="https://en.wikipedia.org/wiki/Particle_in_a_box",
    quote="The lowest possible energy for the particle (its zero-point energy) is found in state 1, which is given by "
    "E_1 = \\frac{\\hbar^2\\pi^2}{2mL^2} = \\frac{h^2}{8mL^2}.",
)
_MASSES = Source(
    cite="Wikipedia, “Brus equation”",
    url="https://en.wikipedia.org/wiki/Brus_equation",
    quote="For example, with cadmium selenide (CdSe) nanocrystals: Egap (CdSe) = 1.74 eV = 2.8e−19 J, me* (CdSe) = 0.13 "
    "me = 1.18e−31 kg, mh* (CdSe) = 0.45 me = 4.10e−31 kg.",
)
_FORMULA = Source(
    cite="MRSEC Education Group, University of Wisconsin–Madison, “Synthesis of Cadmium Selenide Quantum Dot "
    "Nanoparticles”, Calculations and Graphs",
    url="https://education.mrsec.wisc.edu/preparation-of-cdse-quantum-dot-nanoparticles/",
    quote="CdSe λbulk = 709 nm ε = 10.6 me* = 0.13 mh* = 0.45 … The second term is the particle-in-a-box confinement "
    "energy for an electron-hole pair in a spherical quantum dot and the third term is the Coulomb attraction between "
    "an electron and hole modified by the screening of charges by the crystal.",
)
_DENSITY = Source(
    cite="Wikipedia, “Cadmium selenide”, table of properties",
    url="https://en.wikipedia.org/wiki/Cadmium_selenide",
    quote="Density 5.81 g cm−3 … Band gap 1.74 eV, both for hex. and sphalerite",
)
_THOUSANDS = Source(
    cite="The Nobel Prize in Chemistry 2023, popular information, figure 2",
    url="https://www.nobelprize.org/prizes/chemistry/2023/popular-information/",
    quote="A quantum dot is a crystal that often consists of just a few thousand atoms.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_H = 6.62607015e-34
_E = 1.602176634e-19
_KG = 9.1093837139e-31
_EPS0 = 8.8541878188e-12


def _setting(size_nm: float) -> dict[str, float | str]:
    return {"size_nm": size_nm}


def _at(size_nm: float) -> engine.QuantumdotFigures:
    return engine.figures(engine.Grain(size_nm))


def _box_by_hand(radius_m: float) -> float:
    shut_in = (1 / 0.13 + 1 / 0.45) * _H**2 / (8 * _KG * radius_m**2)
    return 1.74 + shut_in / _E - 1.8 * _E / (4 * math.pi * _EPS0 * 10.6 * radius_m)


CASES: tuple[Case, ...] = (
    Case(
        key="vial_blue",
        unit="nm",
        expected=lambda: 480.0,
        measured=lambda: _at(2.2).wavelength_nm,
        # The table's own ± 10 nm.
        tolerance=10 / 480,
        sources=(_VIALS, _CURVE),
        setting=_setting(2.2),
    ),
    Case(
        key="vial_red",
        unit="nm",
        expected=lambda: 640.0,
        measured=lambda: _at(6.95).wavelength_nm,
        tolerance=10 / 640,
        sources=(_VIALS, _CURVE),
        setting=_setting(6.95),
    ),
    Case(
        key="sample_2007",
        unit="nm",
        expected=lambda: 563.0,
        measured=lambda: _at(3.5).wavelength_nm,
        # ± 0.2 nm across is ± 8 nm of light here, the reading another 5: 2 % for both.
        tolerance=2e-2,
        sources=(_SAMPLE, _CURVE),
        setting=_setting(3.5),
    ),
    Case(
        key="electron_level",
        unit="eV",
        expected=lambda: _H**2 / (8 * 0.13 * _KG * 1.1e-9**2) / _E,
        measured=lambda: _at(2.2).electron_ev,
        tolerance=1e-9,
        sources=(_LEVEL, _MASSES),
        derived=True,
        setting=_setting(2.2),
    ),
    Case(
        key="box_sum",
        unit="eV",
        expected=lambda: _box_by_hand(2.5e-9),
        measured=lambda: _at(5.0).box_ev,
        tolerance=1e-9,
        sources=(_FORMULA, _MASSES),
        derived=True,
        setting=_setting(5.0),
    ),
    Case(
        key="atoms",
        unit="",
        expected=lambda: 2 * math.pi / 6 * 5e-7**3 * 5.81 / (112.414 + 78.971) * 6.02214076e23,
        measured=lambda: _at(5.0).atoms,
        tolerance=1e-9,
        sources=(_DENSITY, _THOUSANDS),
        derived=True,
        setting=_setting(5.0),
    ),
)
