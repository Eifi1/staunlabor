"""Glue needs closeness, checked: a film of water between two plates against a worked example; the pull of bare glass near by
and far off against the two laws its curve runs into; the widest gap at which 100 g hang from bare glass, by Newton's method
instead of the engine's halving; and what the maker's strength of a superglue carries on 1 cm² (the last four derived).

All sources were read on 2026-12-25. Of Rouweler and Overbeek's paper only the abstract, in OpenAlex's record of the DOI: the
publisher refused the page and the authors' institute asks whether a person is reading. The table of Hamaker constants is
Clarkson University's, which prints no unit; its other pages give 1e-19 to 1e-21 J as typical, so it counts in 1e-20 J.

There is no time loop: the page draws the browser port (``simulate/superglue.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glue_contact as engine

_FILM = Source(
    cite="K. Gibbs, schoolphysics, “Force between two plates”, §Example problem",
    url="https://schoolphysics.co.uk/age16-19/Properties%20of%20matter/Surface%20tension/text/"
    "Force_between_two_glass_plates/index.html",
    quote="Calculate the force between two circular plates of radius 5 cm with a 0.01 mm thick film of water between them: "
    "… F = 110 N",
)
_NEAR = Source(
    cite="“Comparison of theory and experiments on Van der Waals forces in media – a survey”, arXiv:2010.03436, eq. 8",
    url="https://arxiv.org/abs/2010.03436",
    quote="the force density on a slab (5) becomes f_A[M](l) = − H_A[M] / (6πl³).",
)
_TABLE = Source(
    cite="G. Ahmadi, ME 637 Particle Transport, Deposition and Removal, Clarkson University, “London-van der Waals Force”, "
    "table 6 (vacuum, water)",
    url="https://webspace.clarkson.edu/projects/crcd/public_html/me637/notes/particle_adhesion/particle_adhesion_page6.html",
    quote="Fused Silica 6.6 0.85",
)
_FAR = Source(
    cite="G. C. J. Rouweler and J. Th. G. Overbeek, “Dispersion forces between fused silica objects at distances between 25 "
    "and 350 nm”, Transactions of the Faraday Society 67, 2117–2121 (1971), abstract",
    url="https://doi.org/10.1039/tf9716702117",
    quote="At separations greater than 50 nm, retarded dispersion forces were observed, while at shorter distances a "
    "transition towards unretarded dispersion forces was detected. The value of the retarded Hamaker constant for fused "
    "silica was 1.05 × 10–19 erg cm, about twice the value predicted by the Lifshitz theory.",
)
_ROUGH = Source(
    cite="B. N. J. Persson et al., “On the nature of surface roughness with application to contact mechanics, sealing, "
    "rubber friction and adhesion”, arXiv:cond-mat/0502419, §8",
    url="https://arxiv.org/abs/cond-mat/0502419",
    quote="Surface roughness has a huge influence on many common phenomena. It is the main reason for why macroscopic "
    "bodies usually do not adhere to each other with any measurable strength.",
)
_OPTICAL = Source(
    cite="Wikipedia, “Optical contact bonding”, §Explanation",
    url="https://en.wikipedia.org/wiki/Optical_contact_bonding",
    quote="if the bodies are conformal to an accuracy of better than 10 angstroms (1 nanometer), then a sufficient surface "
    "area is in close enough contact for the intermolecular interactions to have an observable macroscopic effect—that is, "
    "the two objects stick together.",
)
_LOCTITE = Source(
    cite="Henkel, Technical Data Sheet LOCTITE 401, May 2004, §Adhesive Properties and §Directions for use",
    url="https://www.farnell.com/datasheets/10775.pdf",
    quote="Tensile Strength, ISO 6922: Steel (grit blasted) N/mm² 12 to 25 … This product performs best in thin bond gaps "
    "(0.05 mm).",
)
_GAP = Source(
    cite="Henkel, “LOCTITE Cyanoacrylates – Best Practices”",
    url="https://res.cloudinary.com/iwh/image/upload/q_auto,g_center/assets/1/7/loctite-medical-best-practices-guide.pdf",
    quote="Moisture cure, via diffusion of moisture from surfaces, an anionic reaction. … Bond gap: 0.001 in. minimum, to "
    "typically .008 in. maximum for moisture cure.",
)

#: The sources' constants, written out again by hand.
_A, _B, _G = 6.6e-20, 1.05e-28, 9.80665
#: 100 g and the cube of 2.53 g.
_HUNG_N = 0.10253 * _G


def _setting(filler: str, gap_nm: float, load_kg: float = 0.1) -> dict[str, float | str]:
    return {"filler": filler, "gap_nm": gap_nm, "load_kg": load_kg}


def _held(filler: str, gap_nm: float) -> float:
    return engine.figures(engine.Joint(filler, gap_nm)).held_n


def _by_newton() -> float:
    """The gap in nm at which 1 cm² of bare glass pulls with the weight: D³ + D⁴/D₀ = A·1e-4/(6π·F), solved by Newton."""
    bend = 6 * math.pi * _B / _A
    right = _A * 1e-4 / (6 * math.pi * _HUNG_N)
    gap = right ** (1 / 3)
    for _ in range(30):
        gap -= (gap**3 + gap**4 / bend - right) / (3 * gap**2 + 4 * gap**3 / bend)
    return gap * 1e9


CASES: tuple[Case, ...] = (
    Case(
        key="film",
        unit="N",
        # 110 N on a circle of radius 5 cm, 78.5 cm²: 1.40 N on each.
        expected=lambda: 110 / (math.pi * 5**2),
        measured=lambda: _held("water", 10_000.0),
        # The source rounds: its own figures, multiplied out, make 114 N, 4 % more than the 110 it writes.
        tolerance=0.05,
        sources=(_FILM,),
        setting=_setting("water", 10_000.0),
    ),
    Case(
        key="near",
        unit="N",
        # 6.6e-20/(6π·1e-27) = 3.50e6 Pa on 1e-4 m²: 350 N.
        expected=lambda: _A / (6 * math.pi * 1e-27) * 1e-4,
        measured=lambda: _held("none", 1.0),
        # The curve already bends towards the far law: 1/(1 + 1/30), 3.2 % less.
        tolerance=0.04,
        sources=(_NEAR, _TABLE),
        derived=True,
        setting=_setting("none", 1.0),
    ),
    Case(
        key="far",
        unit="µN",
        # 1.05e-28/(3.5e-7)⁴ = 0.0070 Pa on 1e-4 m²: 0.70 µN.
        expected=lambda: _B / 350e-9**4 * 1e-4 * 1e6,
        measured=lambda: _held("none", 350.0) * 1e6,
        # The curve still feels the near law: 1/(1 + 30/350), 7.9 % less.
        tolerance=0.09,
        sources=(_FAR,),
        derived=True,
        setting=_setting("none", 350.0),
    ),
    Case(
        key="bare",
        unit="nm",
        expected=_by_newton,
        measured=lambda: engine.figures(engine.Joint()).bare_nm or math.nan,
        tolerance=1e-9,
        sources=(_NEAR, _TABLE, _FAR, _OPTICAL, _ROUGH),
        derived=True,
        setting=_setting("none", 6.58),
    ),
    Case(
        key="glue",
        unit="kg",
        # 12 N/mm² · 100 mm² = 1200 N, over 9.80665 m/s²: 122.4 kg.
        expected=lambda: 12 * 100 / _G,
        measured=lambda: engine.figures(engine.Joint("glue", 50_000.0)).carries_kg,
        tolerance=1e-9,
        sources=(_LOCTITE, _GAP),
        derived=True,
        setting=_setting("glue", 50_000.0, 119.0),
    ),
)
