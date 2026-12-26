"""Egg white turns to snow, checked against a Winnipeg thesis that whisked egg white and weighed and sheared the foam, and a paper on
foams' yield stress; and derived, the protein in the skins, what a drop of yolk can cover and how high a lump of the foam stands.

Read on 2026-12-26: the two Manitoba theses, the Wageningen thesis and the arXiv paper in the parts used; the Wikipedia articles.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import egg_foam as engine

_SPENCER = (
    "J. E. Spencer, “Examining the Time-Dependent Changes in the Bubble Structure of Whole Egg and Egg White Foams and Batters …”, "
    "M.Sc. thesis, University of Manitoba (2006)"
)
_SPENCER_URL = "https://mspace.lib.umanitoba.ca/bitstreams/e4a394a6-012e-4632-8964-c4c54bbc3431/download"
_WEIGHED = Source(
    cite=f"{_SPENCER}, section 4.1",
    url=_SPENCER_URL,
    quote="Egg white foams reached the lowest density of all four systems (235 kg m-3)",
)
_PACKED = Source(
    cite=f"{_SPENCER}, page 102",
    url=_SPENCER_URL,
    quote="Certainly, a transition is expected when the volume fraction reaches 0.64 (Mason, 1999) at a mix time of ~180s",
)
_LIQUID = Source(
    cite="D. Daugelaite, “Time Dependent Studies of Foam Stability Using Image Analysis, Electrical Resistivity and Ultrasound”, Ph.D. "
    "thesis, University of Manitoba (2011), table 6.1",
    url="https://mspace.lib.umanitoba.ca/bitstreams/214c69fe-a32e-4650-aa22-499a518b778e/download",
    quote="Liquid egg white and sugar foam matrix* parameters: Density 1226 kg/m3 … Surface tension 50 mJ/m2",
)
_ROBERTS = "T. G. Roberts, S. J. Cox, A. L. Lewis and S. A. Jones, “Characterisation and optimisation of foams for varicose vein sclerotherapy” (2020)"
_ROBERTS_URL = "https://arxiv.org/abs/2005.01458"
_STRESS = Source(
    cite=f"{_ROBERTS}, eq. (2)",
    url=_ROBERTS_URL,
    quote="τ0 ≈ 0.5 (γ/R)(φc − φl)², where the pre-factor of 0.5 brings this expression into close agreement with experimental data on "
    "foams and compressed emulsions",
)
_TABLE = Source(
    cite=f"{_ROBERTS}, sections 1 and 2 and table 1 (PEM foam: R32 272 µm, τ0 3.04 Pa)",
    url=_ROBERTS_URL,
    quote="Assuming that the surface tension of all three foams are similar, about γ = 30 × 10−3 N/m, allows us to calculate a value for "
    "the yield stress, as shown in Table 1.",
)
_LOAD = Source(
    cite="P. A. Wierenga, “Basics of macroscopic properties of adsorbed protein layers, formed at air-water interfaces, based on "
    "molecular parameters”, thesis, Wageningen University (2005), chapter 2",
    url="https://edepot.wur.nl/121742",
    quote="After approximately 2000 s the surface load has reached its equilibrium value of 1.5 mg/m2",
)
_RADIUS = Source(
    cite=f"{_SPENCER}, table 12 (20.2 µm at aging time 0)",
    url=_SPENCER_URL,
    quote="R32 values for an egg white foam that has been mixed for 1065 s (φ = 0.81) determined from image analysis.",
)
_YOLK = Source(
    cite="Wikipedia, “Yolk”, the table “Chicken egg, yolk, raw, fresh”",
    url="https://en.wikipedia.org/wiki/Yolk",
    quote="fat=26.54 g",
)
_DROP = Source(
    cite="Wikipedia, “Drop (unit)”",
    url="https://en.wikipedia.org/wiki/Drop_(unit)",
    quote="Pharmacists have since moved to metric measurements, with a drop being rounded to exactly 0.05 mL (50 μL, that is, 20 drops "
    "per milliliter).",
)
_FILM = Source(
    cite="Lord Rayleigh, Proc. R. Soc. 47 (1890) 364, in Scientific Papers III, no. 168",
    url="https://archive.org/details/scientificpapers03rayliala",
    quote="The volume of oil in cubic centimetres is deduced by dividing 0·00081 by the sp. gr., viz., 0·9. The surface over which this "
    "volume of oil is spread is ¼π × 84² square centimetres; so that the thickness of the oil film … is … 1·63 micro-millimetres.",
)
_TRESCA = Source(
    cite="Wikipedia, “Yield surface”, section “Tresca yield surface”",
    url="https://en.wikipedia.org/wiki/Yield_surface",
    quote="It is also known as the maximum shear stress theory (MSST) and the Tresca–Guest (TG) criterion.",
)


def _setting(whisk_s: float, drops: float = 0.0) -> dict[str, float | str]:
    return {"whisk_s": whisk_s, "yolk_drops": drops}


def _page(whisk_s: float = 1065.0, drops: float = 0.0) -> engine.Figures:
    return engine.figures(engine.Bowl(whisk_s, drops))


def _first_stiff_s() -> float:
    """The first full second after which the page's foam bears anything."""
    return float(next(s for s in range(1066) if _page(s).stiff_pa > 0))


def _tallest_cm(stress_pa: float, density_g_ml: float) -> float:
    """The lump whose foot is sheared by just this stress, found by trying every slope through it, a tenth of a degree apart."""
    pressure_a_metre = 1000 * density_g_ml * engine.G0
    angles = [math.radians(k / 10) for k in range(901)]
    # On a cut at this angle the pressure p leaves the shear p·sin·cos.
    worst = max(pressure_a_metre * math.sin(a) * math.cos(a) for a in angles)
    return 100 * stress_pa / worst


CASES: tuple[Case, ...] = (
    Case(
        key="density",
        unit="kg/m³",
        expected=lambda: 235.0,
        measured=lambda: 1000 * _page().density_g_ml,
        # The liquid was weighed by another author; 1226·(1 − 0.81) alone would be 233.
        tolerance=0.03,
        sources=(_WEIGHED, _LIQUID),
        setting=_setting(1065),
    ),
    Case(
        key="packed",
        unit="s",
        expected=lambda: 180.0,
        measured=_first_stiff_s,
        # The source says about 180 s, between readings at 120 and 345 s; the page's curve passes 0.64 after 161.
        tolerance=0.12,
        sources=(_PACKED,),
        setting=_setting(161),
    ),
    Case(
        key="stress",
        unit="Pa",
        expected=lambda: 3.04,
        measured=lambda: engine.stiffness_pa(1 - 0.125, 272.0, 0.030),
        # The source prints two decimals and "about" 0.125 of liquid.
        tolerance=0.004,
        sources=(_TABLE, _STRESS),
        setting=_setting(1065),
    ),
    Case(
        key="protein",
        unit="mg",
        # Bubbles counted: the air of 66 g at the page's share, in spheres of 20.2 µm, each with its skin of 1.5 mg/m².
        expected=lambda: (
            (_page().volume_ml - 66 / 1.226) * 1e-6 / (4 / 3 * math.pi * 20.2e-6**3) * (4 * math.pi * 20.2e-6**2) * 1.5
        ),
        measured=lambda: _page().protein_mg,
        tolerance=1e-9,
        sources=(_RADIUS, _LOAD),
        derived=True,
        setting=_setting(1065),
    ),
    Case(
        key="drop",
        unit="m²",
        # 50 mg · 0.2654 = 13.27 mg of fat, 14.74 mm³ at 0.9 mg/mm³, 1.63 nm thick.
        expected=lambda: 50e-6 * 0.2654 / 900 / 1.63e-9,
        measured=lambda: _page(drops=1).fat_m2,
        tolerance=1e-9,
        sources=(_DROP, _YOLK, _FILM),
        derived=True,
        setting=_setting(1065, 1),
    ),
    Case(
        key="lump",
        unit="cm",
        expected=lambda: _tallest_cm(_page().stiff_pa, _page().density_g_ml),
        measured=lambda: _page().lump_cm,
        tolerance=1e-6,
        sources=(_STRESS, _TRESCA),
        derived=True,
        setting=_setting(1065),
    ),
)
