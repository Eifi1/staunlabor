"""Why bones show in an X-ray, checked: what 1 cm of cortical bone stops at 60 keV, put together from its atoms, against NIST's table for
the whole bone; how steeply swallowing grows with the atomic number between oxygen and calcium, against Wikipedia's power of 4 to 5; the
energy up to which flesh swallows more than it throws aside, against Wikipedia's 26 keV; the share missing behind the bone and behind the
bone without calcium, derived from NIST's tables and the exponential law; and how far the bone stands out from the grain, derived from
the square root of a count.

The page reckons with XCOM, NIST's tables 3 and 4 are a separate evaluation with nearly the same cross sections, so the first case holds
the sum over the atoms, not the physics. The books Wikipedia names for the power and the 26 keV (Davisson; Bushberg) were not read. What
is measured is the engine's :func:`figures`, the numbers the page shows; the expected values are worked from the sources' numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import xray_contrast as engine

_NIST = "https://physics.nist.gov/PhysRefData/XrayMassCoef"
_CITE = "J. H. Hubbell, S. M. Seltzer, “Tables of X-Ray Mass Attenuation Coefficients”, NIST Standard Reference Database 126"
_XRAY = "https://en.wikipedia.org/wiki/X-ray"

_LAW = Source(
    cite=f"{_CITE}, section 2",
    url=f"{_NIST}/chap2.html",
    quote="A narrow beam of monoenergetic photons with an incident intensity Io, penetrating a layer of material with mass thickness x "
    "and density ρ, emerges with intensity I given by the exponential attenuation law",
)
_BONE = Source(
    cite=f"{_CITE}, table 4, “Bone, Cortical (ICRU-44)” (energy in MeV, μ/ρ and μen/ρ in cm²/g)",
    url=f"{_NIST}/ComTab/bone.html",
    quote="3.00000E-02 1.331E+00 1.070E+00 … 4.00000E-02 6.655E-01 4.507E-01 … 6.00000E-02 3.148E-01 1.400E-01",
)
_FLESH = Source(
    cite=f"{_CITE}, table 4, “Tissue, Soft (ICRU-44)” (energy in MeV, μ/ρ and μen/ρ in cm²/g)",
    url=f"{_NIST}/ComTab/tissue.html",
    quote="3.00000E-02 3.790E-01 1.616E-01 … 4.00000E-02 2.688E-01 7.216E-02",
)
_MADE_OF = Source(
    cite=f"{_CITE}, table 2 (density in g/cm³, then atomic number: fraction by weight)",
    url=f"{_NIST}/tab2.html",
    quote="Bone, Cortical (ICRU-44) 0.51478 112.0 1.920E+00 1: 0.034000 6: 0.155000 7: 0.042000 8: 0.435000 11: 0.001000 12: 0.002000 "
    "15: 0.103000 16: 0.003000 20: 0.225000 … Tissue, Soft (ICRU-44) 0.54996 74.7 1.060E+00",
)
_CALCIUM = Source(
    cite=f"{_CITE}, table 3, “Calcium, Z = 20” (energy in MeV, μ/ρ and μen/ρ in cm²/g)",
    url=f"{_NIST}/ElemTab/z20.html",
    quote="4.00000E-02 1.830E+00 1.538E+00",
)
_OXYGEN = Source(
    cite=f"{_CITE}, table 3, “Oxygen, Z = 8” (energy in MeV, μ/ρ and μen/ρ in cm²/g)",
    url=f"{_NIST}/ElemTab/z08.html",
    quote="4.00000E-02 2.585E-01 7.530E-02",
)
_SUM = Source(
    cite="M. J. Berger et al., “XCOM: Photon Cross Sections Database”, NIST Standard Reference Database 8, section 3",
    url="https://physics.nist.gov/PhysRefData/Xcom/Text/chap3.html",
    quote="The interaction coefficients and total attenuation coefficients for compounds are obtained as weighted sums over the "
    "corresponding coefficients for elements.",
)
_POWER = Source(
    cite="Wikipedia, “Photoelectric effect”, §Cross section and competing processes",
    url="https://en.wikipedia.org/wiki/Photoelectric_effect",
    quote="Here Z is the atomic number and n is a number which varies between 4 and 5.",
)
_CROSSING = Source(
    cite="Wikipedia, “X-ray”, §Photoelectric absorption",
    url=_XRAY,
    quote="For soft tissue, photoabsorption dominates up to about 26 keV photon energy where Compton scattering takes over. For higher "
    "atomic number substances, this limit is higher. The high amount of calcium (Z = 20) in bones, together with their high density, is "
    "what makes them show up so clearly on medical radiographs.",
)
_SCATTER = Source(
    cite="Wikipedia, “Shot noise”, §Signal-to-Noise",
    url="https://en.wikipedia.org/wiki/Shot_noise",
    quote="Since the standard deviation of shot noise is equal to the square root of the average number of events N",
)
_RATIO = Source(
    cite="Wikipedia, “Contrast-to-noise ratio”",
    url="https://en.wikipedia.org/wiki/Contrast-to-noise_ratio",
    quote="where SA and SB are signal intensities for signal producing structures A and B in the region of interest and σo is the "
    "standard deviation of the pure image noise.",
)

#: The sources' densities, g/cm³, and calcium's share of the bone's weight.
_BONE_G, _FLESH_G, _SHARE = 1.92, 1.06, 0.225


def _lost(bone: float, flesh: float) -> float:
    """The share missing behind 1 cm of a bar beside 1 cm of flesh, from their μ/ρ."""
    return 1 - math.exp(-(bone * _BONE_G - flesh * _FLESH_G))


def _stands_out(sent: float, limb_cm: float, bone: float, flesh: float) -> float:
    """The difference of two counts over the root of the sum of their squared scatters, each its own root of the count."""
    beside = sent * math.exp(-flesh * _FLESH_G * limb_cm)
    behind = sent * math.exp(-flesh * _FLESH_G * (limb_cm - 1) - bone * _BONE_G)
    return (beside - behind) / math.hypot(math.sqrt(beside), math.sqrt(behind))


def _at(energy_kev: float, limb_cm: float = 5.0, rays: int = 300) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"energy_kev": energy_kev, "limb_cm": limb_cm, "rays": float(rays)}


CASES: tuple[Case, ...] = (
    Case(
        key="bone",
        unit="",
        # 1 − exp(−0.3148 · 1.92) = 0.4536.
        expected=lambda: 1 - math.exp(-0.3148 * _BONE_G),
        measured=lambda: engine.figures(engine.Setup(energy_kev=60.0)).bone_stops,
        # Both tables are rounded to four digits, and NIST evaluated them apart.
        tolerance=1e-3,
        sources=(_LAW, _BONE, _MADE_OF, _SUM),
        setting=_at(60.0),
    ),
    Case(
        key="power",
        unit="",
        # The middle of the source's 4 to 5; the tolerance is its half width.
        expected=lambda: 4.5,
        measured=lambda: engine.figures(engine.Setup(energy_kev=30.0)).power,
        tolerance=0.5 / 4.5,
        sources=(_POWER,),
        setting=_at(30.0),
    ),
    Case(
        key="crossing",
        unit="",
        # Where scattering takes over, half of the rays stopped are swallowed.
        expected=lambda: 0.5,
        measured=lambda: engine.figures(engine.Setup(energy_kev=26.0)).flesh_swallowed,
        # The source says "about 26 keV"; half a keV more or less moves the share by about 3 %. It names Compton scattering alone, the page
        # counts coherent scattering too: against Compton scattering alone XCOM's balance lies between 28 and 29 keV.
        tolerance=0.03,
        sources=(_CROSSING,),
        setting=_at(26.0),
    ),
    Case(
        key="missing",
        unit="",
        # 1 − exp(−(1.331 · 1.92 − 0.379 · 1.06)) = 0.8840.
        expected=lambda: _lost(1.331, 0.379),
        measured=lambda: engine.figures(engine.Setup(energy_kev=30.0)).missing,
        # The tables' four digits.
        tolerance=1e-3,
        sources=(_LAW, _BONE, _FLESH, _MADE_OF),
        derived=True,
        setting=_at(30.0),
    ),
    Case(
        key="swapped",
        unit="",
        # μ/ρ = 0.6655 − 0.225 · (1.830 − 0.2585) = 0.3119, so 1 − exp(−(0.3119 · 1.92 − 0.2688 · 1.06)) = 0.2694.
        expected=lambda: _lost(0.6655 - _SHARE * (1.830 - 0.2585), 0.2688),
        measured=lambda: engine.figures(engine.Setup(energy_kev=40.0)).missing_swapped,
        # The tables' four digits, of which the subtraction eats one.
        tolerance=2e-3,
        sources=(_LAW, _BONE, _CALCIUM, _OXYGEN, _FLESH, _MADE_OF, _SUM),
        derived=True,
        setting=_at(40.0),
    ),
    Case(
        key="grain",
        unit="",
        # 72.2 rays beside the bone and 26.7 behind it: 45.4 / √98.9 = 4.57.
        expected=lambda: _stands_out(300, 5.0, 0.6655, 0.2688),
        measured=lambda: engine.figures(engine.Setup(energy_kev=40.0)).clarity,
        # The tables' four digits.
        tolerance=1e-3,
        sources=(_SCATTER, _RATIO, _LAW, _BONE, _FLESH, _MADE_OF),
        derived=True,
        setting=_at(40.0),
    ),
)
