"""Light knocks electrons out, checked: zinc's edge at 288.3 nm from its work
function (HyperPhysics' table) by Einstein's rule; one quantum of green light
against Wikipedia's 3.58·10⁻¹⁹ J; the steepness of the stopping voltage over the
frequency against Millikan's 4.124·10⁻¹⁵ V/Hz for sodium, measured in 1916; the
voltage that stops the electrons of his line at 2535 Å, 0.52 V read and 2.51 V of
contact voltage, against the page's for the edge he found; the current of the weak
ultraviolet lamp (derived: quanta counted, the page's assumed yield); and the wait
an even wave would mean (derived, after a lecture's estimate).

The task's references were written from memory. Millikan's paper was read whole
from Caltech's scan; its text layer garbles the tables, so the figures quoted were
read from the page pictures. His h, 6.56 to 6.57·10⁻²⁷ erg s, uses his own charge of
the electron, 4.774·10⁻¹⁰ units; what he measured is the slope, so the slope is
checked. The task's work functions are HyperPhysics'; Wikipedia's table has other
values for the same metals (sodium 2.75, zinc 3.63 to 4.9 eV).

There is no time loop to check: the page draws the browser port
(``simulate/photoeffect.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine's :func:`figures`. The expected values are the sources'
numbers and formulas worked by hand, never the engine's own.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import photoelectric as engine

_URL_WP = "https://en.wikipedia.org/wiki/Photoelectric_effect"
_CITE_MILLIKAN = "R. A. Millikan, “A Direct Photoelectric Determination of Planck's ‘h’”, Phys. Rev. 7, 355 (1916)"
_URL_MILLIKAN = "https://authors.library.caltech.edu/records/45t7b-bvc23"
_URL_NPTEL = "https://archive.nptel.ac.in/content/storage2/courses/122101002/Slides/Module-5/Lec-24/Example-8.htm"

_EINSTEIN = Source(
    cite="Wikipedia, “Photoelectric effect”, §Theoretical explanation",
    url=_URL_WP,
    quote="the highest kinetic energy Kmax is Kmax = hν − W. Here, W is the minimum energy required to remove an "
    "electron from the surface of the material. It is called the work function of the surface … If the work function "
    "is written as W = hνo, the formula for the maximum kinetic energy of the ejected electrons becomes "
    "Kmax = h(ν − νo).",
)
_WORK = Source(
    cite="HyperPhysics (Georgia State University), “Work Functions for Photoelectric Effect”",
    url="https://hyperphysics.gsu.edu/hbase/Tables/photoelec.html",
    quote="Element Work Function(eV) … Cesium 2.1 … Copper 4.7 … Sodium 2.28, 2.36** … Zinc 4.3 … Some data from "
    "Handbook of Chemistry and Physics.",
)
_PLANCK = Source(
    cite="NIST, CODATA Value: Planck constant in eV/Hz (2022 CODATA recommended values)",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?hev",
    quote="Numerical value 4.135 667 696... x 10-15 eV Hz-1. Standard uncertainty (exact)",
)
_GREEN = Source(
    cite="Wikipedia, “Planck constant”, §Significance of the value",
    url="https://en.wikipedia.org/wiki/Planck_constant",
    quote="in green light (with a wavelength of 555 nanometres or a frequency of 540 THz) each photon has an energy "
    "E = hf = 3.58×10−19 J.",
)
_SLOPE = Source(
    cite=f"{_CITE_MILLIKAN}, p. 374",
    url=_URL_MILLIKAN,
    quote="Since no potential departs from the line by more than .01 volt and since the range of volts is about 2, it "
    "is a conservative estimate to place the maximum uncertainty in the slope at about 1 in 200 or 0.5 per cent. The "
    "value of this slope in volt-frequencies is 4.124 × 10−15.",
)
_LINE_2535 = Source(
    cite=f"{_CITE_MILLIKAN}, pp. 382–383",
    url=_URL_MILLIKAN,
    quote="With line 2,535 Fig. 5 shows that the observed V0 for sodium was .52 volt … The measured contact E.M.F. at "
    "this time was 2.51 volts",
)
_EDGE_1916 = Source(
    cite=f"{_CITE_MILLIKAN}, Fig. 6, p. 373",
    url=_URL_MILLIKAN,
    quote="ν0 = 43.9 × 1013",
)
_EQE = Source(
    cite="Wikipedia, “Quantum efficiency”, §Types",
    url="https://en.wikipedia.org/wiki/Quantum_efficiency",
    quote="EQE = (electrons/sec)/(photons/sec) = [(current)/(charge of one electron)]/[(total power of "
    "photons)/(energy of one photon)]",
)
_SQUARE = Source(
    cite="T. Rao, D. H. Dowell (eds.), “An Engineering Guide to Photoinjectors” (2013), §5.2.4",
    url="https://arxiv.org/abs/1403.7539",
    quote="Collecting the terms, we obtain QE(ν) ∝ (hν – φ)². Thus, for small values of electron energy in excess of "
    "the threshold, we expect the QE to show quadratic dependence on the excess energy.",
)
_CLASSICAL = Source(
    cite="Wikipedia, “Photoelectric effect”, introduction and §Experimental observation",
    url=_URL_WP,
    quote="The experimental results disagree with classical electromagnetism, which predicts that continuous light "
    "waves transfer energy to electrons, which would then be emitted when they accumulate enough energy. … The time "
    "lag between the incidence of radiation and the emission of a photoelectron is very small, less than 10−9 second.",
)
_LECTURE = Source(
    cite="NPTEL, Module 5: Modern Physics, Lecture 24: Photons, Example 8",
    url=_URL_NPTEL,
    quote="Consider a light source such as a laser with a power output of 1mW spread over a narrow beam of cross "
    "section 0.1 cm2 falling on a surface of a metal. Estimate the time lag of photoelectron emission as per wave "
    "theory. … Taking atomic diameter to be of the order of 10−8 cm, the area exposed to the beam is 10−16 cm2. … The "
    "amount of energy required to ionize an atom by dislodging an electron is typically 10 eV. Thus it takes about "
    "1.6 seconds to absorb the required energy",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_H_EV = 4.135667696e-15
_C = 299_792_458.0
_E = 1.602176634e-19
_ZINC = 4.3
_SODIUM = 2.28
#: Millikan's edge as a work function: 43.9·10¹³ Hz times h, 1.816 eV.
_FRESH_EV = _H_EV * 43.9e13
#: Two of his lines, nm: the violet-blue one and the shortest.
_LONG_NM, _SHORT_NM = 433.9, 253.5


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's tube with zinc and the red
    lamp, unbraked, and what the case changes."""
    out: dict[str, float | str] = {"work_ev": _ZINC, "wavelength_nm": 650.0, "power_mw": 100.0, "brake_v": 0.0}
    out.update(values)
    return out


def _slope() -> float:
    """The page's stopping voltage at two of Millikan's lines, over their
    frequencies' difference, V/Hz."""
    long, short = (engine.figures(engine.Tube(work_ev=_SODIUM, wavelength_nm=nm)) for nm in (_LONG_NM, _SHORT_NM))
    return (short.stop_v - long.stop_v) / ((short.frequency_thz - long.frequency_thz) * 1e12)


CASES: tuple[Case, ...] = (
    Case(
        key="zinc_edge",
        unit="nm",
        # 4.135667696·10⁻¹⁵ · 299792458 / 4.3 = 288.34 nm: ultraviolet.
        expected=lambda: _H_EV * _C / _ZINC * 1e9,
        measured=lambda: engine.figures(engine.Tube(wavelength_nm=288.0)).edge_nm,
        # The table's Planck constant is cut at ten digits.
        tolerance=1e-9,
        sources=(_EINSTEIN, _WORK, _PLANCK),
        setting=_setting(wavelength_nm=288.0),
    ),
    Case(
        key="green",
        unit="J",
        expected=lambda: 3.58e-19,
        measured=lambda: engine.figures(engine.Tube(wavelength_nm=555.0)).quantum_ev * _E,
        # The source gives three digits.
        tolerance=2e-3,
        sources=(_GREEN,),
        setting=_setting(wavelength_nm=555.0),
    ),
    Case(
        key="slope",
        unit="V/Hz",
        # Measured on sodium in 1916; h/e is 4.1357·10⁻¹⁵ today, 0.28 % more.
        expected=lambda: 4.124e-15,
        measured=_slope,
        # Millikan's own "about 1 in 200 or 0.5 per cent".
        tolerance=5e-3,
        sources=(_SLOPE, _EINSTEIN),
        setting=_setting(work_ev=_SODIUM, wavelength_nm=_SHORT_NM, power_mw=0.001),
    ),
    Case(
        key="line_2535",
        unit="V",
        # 0.52 V read and 2.51 V of contact voltage: 3.03 V between the surfaces.
        expected=lambda: 0.52 + 2.51,
        measured=lambda: engine.figures(engine.Tube(work_ev=_FRESH_EV, wavelength_nm=_SHORT_NM)).stop_v,
        # Two readings, each good to about 0.02 V, and an edge read off a line.
        tolerance=2e-2,
        sources=(_LINE_2535, _EDGE_1916, _EINSTEIN),
        setting=_setting(work_ev=_FRESH_EV, wavelength_nm=_SHORT_NM, power_mw=0.001),
    ),
    Case(
        key="current",
        unit="A",
        # 10⁻⁶ W over 4.887 eV a quantum, a thousandth of (4.887 − 4.3)² of them, one charge each: 7.05·10⁻¹¹ A.
        expected=lambda: 1e-6 / (_H_EV * _C / 253.7e-9) * 1e-3 * (_H_EV * _C / 253.7e-9 - _ZINC) ** 2,
        measured=lambda: engine.figures(engine.Tube(wavelength_nm=253.7, power_mw=0.001)).current_a,
        tolerance=1e-8,
        sources=(_EQE, _SQUARE),
        derived=True,
        setting=_setting(wavelength_nm=253.7, power_mw=0.001),
    ),
    Case(
        key="wave_wait",
        unit="s",
        # The lecture's 10⁻²⁰ m² an atom, 0.01 W/m² from the weak lamp, 4.3 eV: 6889 s, nearly two hours.
        expected=lambda: _ZINC * _E / (1e-6 / 1e-4 * 1e-20),
        measured=lambda: engine.figures(engine.Tube(wavelength_nm=253.7, power_mw=0.001)).wave_wait_s,
        tolerance=1e-9,
        sources=(_LECTURE, _CLASSICAL),
        derived=True,
        setting=_setting(wavelength_nm=253.7, power_mw=0.001),
    ),
)
