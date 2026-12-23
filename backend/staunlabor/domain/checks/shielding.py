"""Paper, sheet metal or lead, checked: lead's half thickness for caesium's gammas against
one measured with a counter; how far americium's alphas get in air against a laboratory's
4.051 cm, and in aluminium by Bragg and Kleeman's rule from the same figure (derived: the
mean atomic mass of air is worked out here); the range of yttrium's fastest betas in
aluminium by a second formula, NASA's; how fast those betas thin out against the mean of four
measurements; and ten half thicknesses against 1/1024.

The sources' numbers are written out here again, never taken from the engine; what is
measured is the engine, whose own data are NIST's tables, Katz and Penfold's range and
Thümmel's coefficient. All were read on 2026-12-23.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import radiation_shield as engine

_LEAD = Source(
    cite="O. Adedoyin and A. Ayodeji, “Measurement of Shielding Effectiveness of Building Blocks against 662 KeV "
    "Photons”, J. Phys. Sci. 27(2) (2016) 55–65, abstract",
    url="https://doi.org/10.21315/jps2016.27.2.5",
    quote="The results obtained using a gamma spectrometer with a NaI(Tl) detector showed that the Half Value "
    "Thickness (HVT) of building block, concrete, iron and lead were 5.1420 cm, 3.8043 cm, 1.1908 cm, and 0.5581 cm "
    "respectively.",
)
_AIR = Source(
    cite="University of Wisconsin–Madison, Physics 407, “Range of Alphas”",
    url="https://www.physics.wisc.edu/courses/home/spring2020/407/experiments/alpha/newalpha.pdf",
    quote="The range for a 5486 keV alpha in dry air at 15◦ and 760 Torr is 4.051 cm.",
)
_AIR_DENSITY = Source(
    cite="Wikipedia, “Density of air”",
    url="https://en.wikipedia.org/wiki/Density_of_air",
    quote="According to the ISO International Standard Atmosphere (ISA), the standard sea level density of air at "
    "101.325 kPa (abs) and 15 °C (59 °F) is 1.2250 kg/m3 (0.07647 lb/cu ft).",
)
_NIST_AIR = Source(
    cite="J. H. Hubbell and S. M. Seltzer, X-Ray Mass Attenuation Coefficients, NIST, Table 2",
    url="https://physics.nist.gov/PhysRefData/XrayMassCoef/tab2.html",
    quote="Air, Dry (near sea level) 0.49919 85.7 1.205E-03 6: 0.000124 7: 0.755268 8: 0.231781 18: 0.012827",
)
_NIST_ALUMINIUM = Source(
    cite="J. H. Hubbell and S. M. Seltzer, X-Ray Mass Attenuation Coefficients, NIST, Table 1",
    url="https://physics.nist.gov/PhysRefData/XrayMassCoef/tab1.html",
    quote="13 Al Aluminum 0.48181 166.0 2.699E+00",
)
_KLEEMAN = Source(
    cite="G. Kube, “Beam Diagnostic Requirements: an Overview”, CERN Accelerator School 2018, arXiv:2005.08389",
    url="https://arxiv.org/abs/2005.08389",
    quote="The Bragg–Kleeman rule for example allows us to compute the range of a particle in a medium if its range in "
    "another medium is known [60], r1/r2 = (ρ2/ρ1)·√(A1/A2) with ρi the density and Ai the atomic mass number in both "
    "media.",
)
_NASA = Source(
    cite="NASA Tech Brief B72-10144, “An Empirical Relationship for the Penetration of 1 to 3 MeV Electrons” (1972)",
    url="https://ntrs.nasa.gov/api/citations/19720000144/downloads/19720000144.pdf",
    quote="R (gm/cm2) = E [2.096 (Z/A) - 0.471] + 0.700 (Z/A) - 0.453 … where E is the electron energy in MeV, Z is the "
    "atomic number, and A is the atomic weight. … The mean deviation of the predicted values for all the elemental data "
    "is 4.4%.",
)
_BETA = Source(
    cite="S. S. Ameen, A. K. Ahmed and R. H. Abdullah, “Influence Of The Experiment-Geometry On The Attenuation Of "
    "Beta-Particles”, J. Zankoy Sulaimani A 16(4) (2014), Table 1, aluminium at 2.28 MeV",
    url="https://sjpas.univsul.edu.iq/SmartJournal_Uploads_sjpas/1/articles/369/"
    "Paper-JZS-386-Final%20Version_P1250308081611.pdf",
    quote="Comparison of measured elemental mass attenuation coefficient (cm2/gm) of various beta particle energies "
    "with some calculated and measured values. … 2.28 MeV … Aluminum … Measured 5.4062, 5.0000, 5.5700, 3.5000",
)
_TEN = Source(
    cite="Wikipedia, “Radiation protection”, §Shielding",
    url="https://en.wikipedia.org/wiki/Radiation_protection",
    quote="a practical shield in a fallout shelter with ten layers of packed dirt, each as thick as the material's "
    "half-value layer for that radiation, will reduce the dose to 1/1024 of its original intensity (i.e. 2−10).",
)

#: The sources' numbers, written out again.
_AIR_CM = 4.051
_AIR_15C, _AIR_20C = 1.2250e-3, 1.205e-3
_ALUMINIUM = 2.699
#: Air's mean atomic mass by weight: 75.5 % nitrogen, 23.2 % oxygen, 1.3 % argon.
_AIR_MASS = 0.755268 * 14.007 + 0.231781 * 15.999 + 0.012827 * 39.948 + 0.000124 * 12.011
_NASA_G = 2.28 * (2.096 * 0.48181 - 0.471) + 0.700 * 0.48181 - 0.453
_MEASURED_BETA = (5.4062, 5.0000, 5.5700, 3.5000)

#: Ten of the page's half thicknesses of lead, mm.
_TEN_MM = 10 * (engine.half_mm("gamma", "lead") or 0.0)


def _setting(material: str, thickness_mm: float) -> dict[str, float | str]:
    return {"material": material, "thickness_mm": thickness_mm}


CASES: tuple[Case, ...] = (
    Case(
        key="lead",
        unit="mm",
        expected=lambda: 5.581,
        measured=lambda: engine.figures(engine.Plate("lead", 5.581)).gamma_half_mm,
        # A counter's straight line through a few plates: their concrete and NIST's differ by a percent too.
        tolerance=0.03,
        sources=(_LEAD,),
        setting=_setting("lead", 5.581),
    ),
    Case(
        key="air",
        unit="mm",
        # 40.51 mm · 1.2250/1.205: the page's air is at 20 °C.
        expected=lambda: 10 * _AIR_CM * _AIR_15C / _AIR_20C,
        measured=lambda: engine.figures(engine.Plate("air", 41.0)).alpha_end_mm,
        # Alphas of one energy scatter by about a percent in range.
        tolerance=0.02,
        sources=(_AIR, _AIR_DENSITY, _NIST_AIR),
        setting=_setting("air", 41.0),
    ),
    Case(
        key="foil",
        unit="µm",
        # 40,510 µm · 1.2250e-3/2.699 · √(26.98/14.80) = 24.8 µm.
        expected=lambda: 1e4 * _AIR_CM * _AIR_15C / _ALUMINIUM * math.sqrt(26.98 / _AIR_MASS),
        measured=lambda: 1000 * engine.figures(engine.Plate("aluminium", 0.025)).alpha_end_mm,
        # A rule of thumb from 1905, good to a few percent for light elements.
        tolerance=0.05,
        sources=(_KLEEMAN, _AIR, _NIST_AIR, _NIST_ALUMINIUM),
        setting=_setting("aluminium", 0.025),
        derived=True,
    ),
    Case(
        key="metal",
        unit="mm",
        # 2.28·(2.096·0.48181 − 0.471) + 0.7·0.48181 − 0.453 = 1.113 g/cm², over 2.699: 4.12 mm.
        expected=lambda: 10 * _NASA_G / _ALUMINIUM,
        measured=lambda: engine.figures(engine.Plate("aluminium", 4.1)).beta_end_mm,
        # The formula's own mean deviation is 4.4 %.
        tolerance=0.05,
        sources=(_NASA, _NIST_ALUMINIUM),
        setting=_setting("aluminium", 4.1),
    ),
    Case(
        key="thin",
        unit="mm",
        # ln 2 over the mean of the four measurements, 4.87 cm²/g, over 2.699: 0.53 mm.
        expected=lambda: 10 * math.log(2) / (sum(_MEASURED_BETA) / 4) / _ALUMINIUM,
        measured=lambda: engine.figures(engine.Plate("aluminium", 0.53)).beta_half_mm,
        # The four lie up to 28 % from their mean: how source, plate and counter stand counts.
        tolerance=0.28,
        sources=(_BETA, _NIST_ALUMINIUM),
        setting=_setting("aluminium", 0.53),
    ),
    Case(
        key="ten",
        unit="",
        expected=lambda: 1 / 1024,
        measured=lambda: engine.figures(engine.Plate("lead", _TEN_MM)).gamma_share,
        # The law itself: digits only.
        tolerance=1e-9,
        sources=(_TEN,),
        setting=_setting("lead", _TEN_MM),
    ),
)
