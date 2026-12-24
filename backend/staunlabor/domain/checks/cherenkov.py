"""The blue glow in the water, checked: the energy from which an electron outruns
light in water, against Rädel and Wiebusch's 0.26 MeV, and at a refractive index of
1.3, against the 0.29 MeV of Cherenkov's Nobel lecture; the widest angle in water,
against their 41°; the angle at the speed he found for his electrons, against the
PDG's formula for its tangent; the visible photons on a centimetre at an index of 1.5,
against his 200 to 300; and how much more blue than red there is, against Frank and Tamm's rule.

The task's 0.26 MeV and 41° hold. Cherenkov's table also gives 0.2 MeV at an index
of 1.5, where his own condition gives 0.17; no case uses that row. His 200 to 300
photons are for a particle near light's speed at an index of about 1.5: the case is set
so, and is as wide as his range. In water he read 33.5° and 28° for his two groups of
electrons; the speeds he gives, 0.869 and 0.847, make it 30.6° and 28.0° by the formula.
The case ``lecture`` is held to the formula, not to his reading.

There is no route: what is measured is the engine's own functions, which the
browser port (``simulate/cherenkov.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cherenkov_light as engine

_LECTURE = "https://www.nobelprize.org/uploads/2018/06/cerenkov-lecture.pdf"
_LECTURE_CITE = "P. A. Čerenkov, “Radiation of particles moving at a velocity exceeding that of light, and some of the "
_LECTURE_CITE += "possibilities for their use in experimental physics”, Nobel lecture, 11 December 1958"
_CASCADES = "https://arxiv.org/abs/1210.5140"
_CASCADES_CITE = "L. Rädel and C. Wiebusch, “Calculation of the Cherenkov-light yield from electromagnetic cascades in "
_CASCADES_CITE += "ice with Geant4”, Astroparticle Physics 44, 102–113 (2013)"
_PDG = "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-passage-particles-matter.pdf"

_THRESHOLD = Source(
    cite=f"{_CASCADES_CITE}, §1, eq. 1",
    url=_CASCADES,
    quote="In ice and water the refraction index n is typically n ≈ 1.33. Hence, the Cherenkov-threshold is given by "
    "β = 1/n which corresponds to a minimum kinetic energy of E_c = m·(1/√(1 − 1/n²) − 1). For electrons this is "
    "E_c ≈ 0.26 MeV in water and ice.",
)
_WIDEST = Source(
    cite=f"{_CASCADES_CITE}, §1, eq. 3",
    url=_CASCADES,
    quote="The Cherenkov-angle for a relativistic track (β = 1) in ice is θ_c,0 = arccos(1/n) ≈ 41°.",
)
_TABLE = Source(
    cite=f"{_LECTURE_CITE}, Table I",
    url=_LECTURE,
    quote="Threshold energy in MeV … Type of particles … n = 1.3, β = 0.769 … Electrons 0.29",
)
_SPEEDS = Source(
    cite=f"{_LECTURE_CITE}, pp. 433–434, Figs. 3 and 4",
    url=_LECTURE,
    quote="light from water (n = 1.3371). … θ_ThC″ = 33°30′, θ_Ra = 28° … These velocities amounted to 0.869 and 0.847 respectively.",
)
_TANGENT = Source(
    cite="Particle Data Group, S. Navas et al., Phys. Rev. D 110, 030001 (2024), “Passage of Particles Through "
    "Matter”, eq. 34.41",
    url=_PDG,
    quote="The angle θc of Cherenkov radiation, relative to the particle’s direction, for a particle with speed βc in "
    "a medium with index of refraction n is cos θc = (1/nβ) or tan θc = √(β²n² − 1)",
)
_MASS = Source(
    cite="Particle Data Group, “Passage of Particles Through Matter” (2024), table 34.1",
    url=_PDG,
    quote="m_e c² electron mass × c² 0.510 998 950 00(15) MeV",
)
_PHOTONS = Source(
    cite=f"{_LECTURE_CITE}, p. 437",
    url=_LECTURE,
    quote="when β ≃ 1, the number of photons which an electrically charged particle moving in a medium where n ≃ 1.5 "
    "emits, and which fall within the visible part of the spectrum, will amount to 200-300 photons per cm.",
)
_SPECTRUM = Source(
    cite=f"{_LECTURE_CITE}, p. 437",
    url=_LECTURE,
    quote="the energy of the radiation spectrum is proportional 1/λ³, i.e. that it increases powerfully in the "
    "direction of the short wavelengths.",
)
_YIELD = Source(
    cite="Particle Data Group, “Passage of Particles Through Matter” (2024), eq. 34.44",
    url=_PDG,
    quote="d²N/dxdλ = (2παz²/λ²)·(1 − 1/(β²n²(λ))).",
)
_RULE = Source(
    cite="Wikipedia, “Frank–Tamm formula”, §Equation",
    url="https://en.wikipedia.org/wiki/Frank%E2%80%93Tamm_formula",
    quote="The relative intensity of one frequency is approximately proportional to the frequency. That is, higher "
    "frequencies (shorter wavelengths) are more intense in Cherenkov radiation.",
)

#: The lecture's index of water and the faster of his two groups of electrons.
_HIS_WATER = 1.3371
_HIS_BETA = 0.869
#: The energy that gives that speed: m·c²·(γ − 1).
_HIS_MEV = 0.51099895 * (1 / math.sqrt(1 - _HIS_BETA**2) - 1)
_BLUE_NM = 450.0
_RED_NM = 650.0


def _setting(energy_mev: float, index: float) -> dict[str, float | str]:
    """What "Set it up" sets: the energy, the index, the electron at the end of its way."""
    return {"energy_mev": energy_mev, "index": index, "passed": 1.0}


CASES: tuple[Case, ...] = (
    Case(
        key="threshold",
        unit="MeV",
        expected=lambda: 0.26,
        measured=lambda: engine.figures(engine.Setup(0.27, 1.33)).threshold_mev,
        # Two digits: half of the last one is 2 %.
        tolerance=0.02,
        sources=(_THRESHOLD, _MASS),
        setting=_setting(0.27, 1.33),
    ),
    Case(
        key="table",
        unit="MeV",
        expected=lambda: 0.29,
        measured=lambda: engine.figures(engine.Setup(0.3, 1.3)).threshold_mev,
        # Two digits: half of the last one is 1.7 %.
        tolerance=0.018,
        sources=(_TABLE, _MASS),
        setting=_setting(0.3, 1.3),
    ),
    Case(
        key="widest",
        unit="°",
        expected=lambda: 41.0,
        measured=lambda: engine.figures(engine.Setup(5.0, 1.33)).angle_deg or 0.0,
        # Half a degree of 41; the electron's 0.996 of light's speed instead of 1 makes 0.3° of it.
        tolerance=0.0125,
        sources=(_WIDEST,),
        setting=_setting(5.0, 1.33),
    ),
    Case(
        key="lecture",
        unit="°",
        # tan θ = √(0.869² · 1.3371² − 1): θ = 30.6°.
        expected=lambda: math.degrees(math.atan(math.sqrt((_HIS_BETA * _HIS_WATER) ** 2 - 1))),
        measured=lambda: engine.figures(engine.Setup(_HIS_MEV, _HIS_WATER)).angle_deg or 0.0,
        tolerance=1e-9,
        sources=(_SPEEDS, _TANGENT, _MASS),
        derived=True,
        setting=_setting(_HIS_MEV, _HIS_WATER),
    ),
    Case(
        key="photons",
        unit="1/cm",
        expected=lambda: 250.0,
        measured=lambda: engine.figures(engine.Setup(5.0, 1.5)).photons_cm,
        # The middle of 200 to 300, and as far as either end.
        tolerance=0.2,
        sources=(_PHOTONS, _YIELD),
        setting=_setting(5.0, 1.5),
    ),
    Case(
        key="blue",
        unit="",
        # Per frequency the power goes with 1/λ, and a stretch of wavelength holds 1/λ² of frequency: (650/450)³ = 3.01.
        expected=lambda: (_RED_NM / _BLUE_NM) ** 3,
        measured=lambda: engine.power(_BLUE_NM) / engine.power(_RED_NM),
        tolerance=1e-9,
        sources=(_RULE, _SPECTRUM),
        derived=True,
        setting=_setting(1.0, 1.33),
    ),
)
