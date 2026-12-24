"""The white ring in the tube, checked: the molecules' speeds against the ratio the Royal Society of
Chemistry's demonstration gives, 1.47; an ammonia molecule's mean speed at 296 K against the formula of
Wikipedia's "Maxwell–Boltzmann distribution"; the first ring against two of S. Thompson's measurements, with
sources almost alike and with ammonia nearly sixty times weaker; the last ring, as the page's scheme reaches
it, against the formula of J. Shinn's thesis; and the first ring of two equal sources against the root of the
diffusivities' ratio (derived).

The two measurements are printed with the *ratio* of the pressures only. The page's cases hold the hydrogen
chloride at the page's 220 hPa and thin the ammonia, an assumption; the place hangs on the pressures only
weakly, through the inverse of ``erfc``.

There is no route: the page asks the port (``simulate/whitering.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers and formulas worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import graham_ring as engine

_THESIS = "https://doi.org/10.25675/3.023010"
_CITE = (
    "J. M. Shinn, “Nucleation and growth: modeling the NH3–HCl reaction”, M.S. thesis, Colorado State University 2012"
)

_RSC = Source(
    cite="D. Fleming, “Demonstrating the diffusion of ammonia and hydrogen chloride”, RSC Education 2021, "
    "Teaching goal",
    url="https://edu.rsc.org/exhibition-chemistry/demonstrating-the-diffusion-of-ammonia-and-hydrogen-chloride/4013696.article",
    quote="where d is the distance travelled by each gas: d NH3 / d HCl = √36.5/17 ≈ 1.47 However, this method "
    "neglects the fact that the assumptions behind Graham’s law cannot apply.",
)
_SPEED = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, §Typical speeds",
    url="https://en.wikipedia.org/wiki/Maxwell%E2%80%93Boltzmann_distribution",
    quote="The mean speed is the expected value of the speed distribution … ⟨v⟩ = √(8k_BT/(πm)) = √(8RT/(πM))",
)
_MASS = Source(
    cite="ATSDR, “Toxicological Profile for Ammonia”, table 4-2",
    url="https://www.atsdr.cdc.gov/ToxProfiles/tp126-c4.pdf",
    quote="Molecular weight 17.03",
)
_TABLES = Source(
    cite=f"{_CITE}, tables 1 and 2 (experimental data of S. Thompson)",
    url=_THESIS,
    quote="PPNH3/PPHCl … Position of Hom. Nuc. (divided by L) … 0.0174 … 0.5725 … 1.3469 … 0.45875",
)
_SIDE = Source(
    cite=f"{_CITE}, §4.1",
    url=_THESIS,
    quote="Experimental data agrees with this conjecture, as shown in the ‘Position of Homogeneous Nucleation’ column "
    "in Tables 1 and 2, where positions have been scaled by L and measured as the distance from the HCl side of the "
    "tube. Therefore, we can say with certainty that the traditional NH3-HCl high school demonstration of Graham’s Law "
    "of Diffusion has its flaws.",
)
_FINAL = Source(
    cite=f"{_CITE}, §4.2",
    url=_THESIS,
    quote="At the reaction front, we know that the fluxes of the two diffusing chemicals must be equal … Solving for f, "
    "we obtain f = Da a0/(Da a0 + Db b0)",
)
_AIR = Source(
    cite="M. J. Tang, R. A. Cox, M. Kalberer, Atmos. Chem. Phys. 14, 9233 (2014), table 2",
    url="https://acp.copernicus.org/articles/14/9233/2014/acp-14-9233-2014.pdf",
    quote="Summary of preferred diffusivities of atmospheric reactive trace gases in air at 296 K … NH3 176 ± 10 … "
    "HCl 118 ± 7",
)
_FICK = Source(
    cite="Wikipedia, “Fick's laws of diffusion”, §Example solutions and generalization",
    url="https://en.wikipedia.org/wiki/Fick%27s_laws_of_diffusion",
    quote="A simple case of diffusion with time t in one dimension (taken as the x-axis) from a boundary located at "
    "position x = 0, where the concentration is maintained at a value n0 is n(x,t) = n0 erfc(x/(2√(Dt)))",
)


def _setting(nh3_hpa: float, hcl_hpa: float) -> dict[str, float | str]:
    return {"nh3_hpa": nh3_hpa, "hcl_hpa": hcl_hpa, "length_cm": 100.0}


def _first(nh3_hpa: float, hcl_hpa: float) -> float:
    return engine.figures(engine.Tube(nh3_hpa, hcl_hpa)).first_share


#: The page's 220 hPa of hydrogen chloride, and ammonia in the ratio of the two measurements.
_ALIKE = 220 * 1.3469
_WEAK = 220 * 0.0174

CASES: tuple[Case, ...] = (
    Case(
        key="speeds",
        unit="",
        # √(36.5/17) = 1.4653; the source rounds up to 1.47.
        expected=lambda: math.sqrt(36.5 / 17),
        measured=lambda: engine.figures(engine.Tube()).speed_ratio,
        # The source's masses are rounded: 36.5 and 17 for 36.46 and 17.03.
        tolerance=0.002,
        sources=(_RSC,),
        setting=_setting(490.0, 220.0),
    ),
    Case(
        key="flight",
        unit="m/s",
        # √(8 · 8.314 · 296/(π · 0.01703)) = 606.6 m/s.
        expected=lambda: math.sqrt(8 * 8.314462618 * 296 / (math.pi * 0.01703)),
        measured=lambda: engine.figures(engine.Tube()).nh3_m_s,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_SPEED, _MASS),
        setting=_setting(490.0, 220.0),
    ),
    Case(
        key="alike",
        unit="",
        # 0.45875 from the hydrogen chloride's end: 0.54125 from the ammonia's.
        expected=lambda: 1 - 0.45875,
        measured=lambda: _first(_ALIKE, 220.0),
        # A measurement against a model without convection or glass: 2.5 % apart.
        tolerance=0.03,
        sources=(_TABLES, _SIDE),
        setting=_setting(_ALIKE, 220.0),
    ),
    Case(
        key="weak",
        unit="",
        # 0.5725 from the hydrogen chloride's end: 0.4275 from the ammonia's, this side of the middle.
        expected=lambda: 1 - 0.5725,
        measured=lambda: _first(_WEAK, 220.0),
        # As above; 5.3 % apart.
        tolerance=0.06,
        sources=(_TABLES, _SIDE),
        setting=_setting(_WEAK, 220.0),
    ),
    Case(
        key="last",
        unit="",
        # f = 118 · 220/(118 · 220 + 176 · 490) = 0.23137 from the hydrogen chloride's end: 0.76863.
        expected=lambda: 1 - 118 * 220 / (118 * 220 + 176 * 490),
        measured=lambda: engine.drift(engine.Tube()).shares[-1],
        # The scheme ends after 7 hours, when the ring still has 0.1 % of its way to go.
        tolerance=0.002,
        sources=(_FINAL, _AIR),
        setting=_setting(490.0, 220.0),
    ),
    Case(
        key="root",
        unit="",
        # √(176/118) = 1.2213 to 1: the same erfc, so the same x/2√(Dt), on both sides.
        expected=lambda: math.sqrt(176 / 118),
        measured=lambda: engine.figures(engine.Tube(300.0, 300.0)).ways,
        # Closed on both sides; the bisections are the same.
        tolerance=1e-9,
        sources=(_FICK, _AIR),
        derived=True,
        setting=_setting(300.0, 300.0),
    ),
)
