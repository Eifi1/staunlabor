"""Head-on counts for more, checked: the beams on resting protons that first make a pion and an antiproton, by Wikipedia's worked
examples; what the LHC's beam would have free on a resting proton, by the formula Wikipedia gives for a cosmic ray; Fermilab's "nearly 90
times" between the two ways; the LHC's collisions a second, by CERN's count; and derived: the single beam that would match the LHC.

Which fragments fly where is a picture and is held to nothing outside. The page draws the browser port (``simulate/collider.ts``), held to
this engine by ``simulate/cases``. The expected values are worked from the sources' numbers and formulas, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import collision_energy as engine

_WIKI = "https://en.wikipedia.org/wiki/"
_PION = Source(
    cite='Wikipedia, "Threshold energy", Example of pion creation',
    url=_WIKI + "Threshold_energy",
    quote="Therefore, the minimum kinetic energy for the proton must be T = E − m_p c² ≈ 280 MeV.",
)
_ANTIPROTON = Source(
    cite='Wikipedia, "Threshold energy", Example of antiproton creation',
    url=_WIKI + "Threshold_energy",
    quote="If one of the two initial protons is stationary, we find that the impinging proton must be given at least 6m_pc² of "
    "energy, that is, 5.63 GeV. On the other hand, if both protons are accelerated one towards the other (in a collider) with "
    "equal energies, then each needs to be given only m_pc² of energy.",
)
_AVAILABLE = Source(
    cite='Wikipedia, "Oh-My-God particle", Collision energy',
    url=_WIKI + "Oh-My-God_particle",
    quote='If m_t is the mass of the "target" nucleus, the energy available for such a collision is '
    "√(2E_K m_t c² + (m_p + m_t)² c⁴) − (m_p + m_t)c²",
)
_LINCOLN = Source(
    cite='Don Lincoln, "Fixed-target vs. collider", Fermilab Today, 2 August 2013',
    url="https://web.archive.org/web/20220121054434/https://news.fnal.gov/2013/08/fixed-target-vs-collider/",
    quote="However, the “collider” collision is actually nearly 90 times more powerful.",
)
_PARAMETERS = "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-hep-collider-params.pdf"
_FOUR = Source(
    cite="Particle Data Group 2024, High-Energy Collider Parameters, LHC, 2009 (Run 1)",
    url=_PARAMETERS,
    quote="Maximum beam energy (TeV) … 4.0",
)
_PAIRS = Source(
    cite="Particle Data Group 2024, Accelerator Physics of Colliders, 31.1, eq. (31.2)",
    url="https://pdg.lbl.gov/2024/reviews/rpp2024-rev-accel-phys-colliders.pdf",
    quote="The number of events of interest N_exp is given by the product of the cross section of the reaction under study, σ_exp, "
    "and the time integral over the instantaneous luminosity, L",
)
_BRIGHT = Source(
    cite="Particle Data Group 2024, High-Energy Collider Parameters, LHC, 2022 (Run 3)",
    url=_PARAMETERS,
    quote="Luminosity (10³⁰ cm⁻² s⁻¹) … 2 ×10⁴ (leveled)",
)
_ATLAS = Source(
    cite="ATLAS Collaboration, Phys. Rev. Lett. 117, 182002 (2016), abstract",
    url="https://arxiv.org/abs/1606.02625",
    quote="When extrapolated to the full phase space, a cross-section of 78.1 ± 2.9 mb is measured",
)
_CERN = Source(
    cite="CERN, The Large Hadron Collider, What are the key figures of the LHC?",
    url="https://home.cern/science/accelerators/large-hadron-collider/",
    quote="Number of collisions/second in ATLAS and CMS 1.5 billion",
)
_KINEMATICS = "https://pdg.lbl.gov/2024/reviews/rpp2024-rev-kinematics.pdf"
_AT_REST = Source(
    cite="Particle Data Group 2024, Kinematics, eq. (49.3)",
    url=_KINEMATICS,
    quote="In the frame where one particle (of mass m₂) is at rest … E_cm = (m₁² + m₂² + 2E₁lab m₂)^½",
)
_TWICE = Source(
    cite="Particle Data Group 2024, Accelerator Physics of Colliders, 31.1",
    url="https://pdg.lbl.gov/2024/reviews/rpp2024-rev-accel-phys-colliders.pdf",
    quote="used equal masses and energies of colliding particles, with c.m.e. equal to twice the beam energy E_cme = 2E_b",
)

#: A proton's rest energy, GeV, by CODATA 2022.
_M = 0.93827208943


def _setting(way: str, beam_gev: float) -> dict[str, float | str]:
    return {"way": way, "beam_gev": beam_gev}


CASES: tuple[Case, ...] = (
    Case(
        key="pion",
        unit="GeV",
        expected=lambda: 0.280,
        measured=lambda: engine.beam_for("resting", engine.MADE_GEV["pion"]),
        # The article rounds to 10 MeV: 279.7.
        tolerance=2e-3,
        sources=(_PION,),
        setting=_setting("resting", 0.28),
    ),
    Case(
        key="antiproton",
        unit="GeV",
        expected=lambda: 5.63,
        measured=lambda: engine.beam_for("resting", engine.MADE_GEV["antiproton"]),
        # The article gives three digits.
        tolerance=1e-3,
        sources=(_ANTIPROTON,),
        setting=_setting("resting", 5.63),
    ),
    Case(
        key="available",
        unit="GeV",
        expected=lambda: math.sqrt(2 * 6800 * _M + (2 * _M) ** 2) - 2 * _M,
        measured=lambda: engine.figures(engine.Setup("resting", 6800)).free_gev,
        tolerance=1e-9,
        sources=(_AVAILABLE,),
        setting=_setting("resting", 6800),
    ),
    Case(
        key="ninety",
        unit="",
        expected=lambda: 90,
        measured=lambda: engine.free_gev("headon", 4000) / engine.free_gev("resting", 4000),
        # "Nearly 90", for a beam he does not state.
        tolerance=0.06,
        sources=(_LINCOLN, _FOUR),
        setting=_setting("headon", 4000),
    ),
    Case(
        key="billion",
        unit="1/s",
        expected=lambda: 1.5e9,
        measured=lambda: engine.lhc_meetings()[0],
        # CERN gives two digits; the cross-section is measured to 4 %.
        tolerance=0.05,
        sources=(_PAIRS, _BRIGHT, _ATLAS, _CERN),
        # Nothing to set: the page shows one collision at a time.
        setting={},
    ),
    Case(
        key="match",
        unit="GeV",
        expected=lambda: 2 * 6800**2 / _M + 4 * 6800,
        measured=lambda: engine.figures(engine.Setup("headon", 6800)).rival_gev,
        tolerance=1e-9,
        sources=(_AT_REST, _TWICE),
        derived=True,
        setting=_setting("headon", 6800),
    ),
)
