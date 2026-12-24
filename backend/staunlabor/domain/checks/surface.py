"""Flour that goes up in a flash, checked: a litre of flour as one ball and as grains of 50 µm, against the 0.048 m² and
120 m² of Wikipedia's "Dust explosion"; how many times as fast the grains burn, from the d²-law (derived); a grain's
burning time against cellulose's flame in a hot gas and against flakes of maize straw of the same mass; and a ball of charcoal
against the time balls of 8 mm took.

The flour's constant, one second for a grain a millimetre across, was rounded from the cellulose, so that case tests the
rounding and the square over a factor of thirty in size; the straw was not used for it. Both are read off figures, and the
grains there are no balls, so they are allowed as much as they scatter or miss. The charcoal has no constant of its own:
everything in it is a property of the gas and of the coal. No route: what is measured is the engine's :func:`figures`,
which the browser port (``simulate/surface.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dust_surface as engine

_LITRE = Source(
    cite="Wikipedia, “Dust explosion”, §Mechanism",
    url="https://en.wikipedia.org/wiki/Dust_explosion",
    quote="For example, a 1 kg (2.2 lb) sphere of a combustible material with a density of 1 g/cm3 would be about 12.4 cm "
    "(4.9 in) in diameter, and have a surface area of 0.048 m2 (0.52 sq ft). However, if it were broken up into spherical "
    "dust particles 50 μm in diametre (about the size of flour particles) it would have a surface area of 120 m2 "
    "(1,300 sq ft).",
)
_DENSITY = Source(
    cite="Z. Salamonowicz, M. Kotowski, M. Półka and W. Barnat, “Numerical simulation of dust explosion in the spherical "
    "20l vessel”, Bull. Pol. Acad. Sci. Tech. Sci. 63 (2015), table 1 (dust, density in g/cm³)",
    url="https://doi.org/10.1515/bpasts-2015-0033",
    quote="Flour 1.51",
)
_SQUARE = Source(
    cite="S. Dasappa, H. V. Sridhar, P. J. Paul, H. S. Mukunda and U. Shrinivasa, “On the combustion of wood-char spheres "
    "in O2/N2 mixtures — experiments and analysis”, 25th Symp. (Int.) on Combustion (1994) 569–576, Results and Discussion "
    "(in air of 1000 K)",
    url="https://cgpl.iisc.ac.in/dasappa/img/pdf/journals/"
    "On%20the%20combustion%20of%20wood%20char%20spheres%20in%20O2%20N2%20mixtures%20%20Experiments%20and%20Analysis.pdf",
    quote="The results follow the d² law up to a particle size of about 1 mm.",
)
_CHAR = Source(
    cite="S. Dasappa et al. (1994), fig. 1, balls of 8 mm and 240 ± 20 kg/m³ in air of 300 K, read off: at 240 s the first "
    "ones are burnt, at 270 s others not quite",
    url=_SQUARE.url,
    quote="The conversion with time—experiments and predictions for particle diameter of 8 mm; ambient temperature = 300 K.",
)
_CELLULOSE = Source(
    cite="P. Motiei, M. Pecchi, J. L. Adair, J. L. Goldfarb and J. O’Connor, “Pairing Combustion Experiments and "
    "Thermogravimetric Analysis to Uncover Timescales Controlling Cellulose Ignition and Burnout in a Hencken Burner”, "
    "§2.1; the times of the volatile gases' flame, without the char, read off fig. 5b: 1.63, 0.98, 0.88 and 0.85 ms",
    url="https://par.nsf.gov/servlets/purl/10536011",
    quote="particles with a diameter of 25-37 μm were selected for testing. … Figure 5. (a) Ignition delay time and (b) "
    "volatile burning time of microcrystalline cellulose particles vs. H2/air flame equivalence ratio.",
)
_STRAW = Source(
    cite="A. Panahi, N. Vorobiev, M. Schiemann, M. Tarakcioglu, M. Delichatsios and Y. A. Levendis, “Combustion details of "
    "raw and torrefied biomass fuel particles with individually-observed size, shape and mass”, Combustion and Flame 207 "
    "(2019) 327–341, fig. 2, corn straw: 75, 67 and 122 µg, the temperature curves read off to end at 190, 190 and 235 ms",
    url="https://par.nsf.gov/servlets/purl/10169676",
    quote="Optical microscopy photographs of three individual particles of raw biomass along with their weights and "
    "selected snapshots of the combustion of three individual biomass particles captured with high-speed cinematography. "
    "Pyrometric temperature-time profiles are shown for each case.",
)
_DROPLET = Source(
    cite="Wikipedia, “Droplet vaporization”, §Single spherically symmetric droplet",
    url="https://en.wikipedia.org/wiki/Droplet_vaporization",
    quote="ṁ_F = 4πρ_g 𝒟 r_d ln(1 + B_M)",
)
_OXYGEN = Source(
    cite="T. R. Marrero and E. A. Mason, “Gaseous Diffusion Coefficients”, J. Phys. Chem. Ref. Data 1 (1972) 3, table 13 "
    "(10⁵A in atm·cm²/(s·K^s), s, range in K)",
    url="https://srd.nist.gov/jpcrdreprint/1.3253094.pdf",
    quote="N2-O2 1.13 1.724 285-10⁴",
)

#: A litre of flour, kg, and a flour grain, mm.
_LITRE_KG = 1.51
_FLOUR_MM = 0.05
#: The middle of the sieves the cellulose was sorted with, mm, and its four burning times, s.
_CELLULOSE_MM = 0.031
_CELLULOSE_S = (0.00163, 0.00098, 0.00088, 0.00085)
#: The straw: milligrams and seconds.
_STRAW_MG = (0.075, 0.067, 0.122)
_STRAW_S = (0.190, 0.190, 0.235)


def _straw_mm() -> float:
    """The grain whose square is the mean of the three pieces', each taken as a ball of flour: 0.479 mm."""
    squares = [(6 * mg / (math.pi * 1.51)) ** (2 / 3) for mg in _STRAW_MG]
    return math.sqrt(sum(squares) / len(squares))


def _figures(grain_mm: float, mass_kg: float = 1.0) -> engine.SurfaceFigures:
    return engine.figures(engine.Setup(grain_mm, mass_kg))


def _setting(grain_mm: float, mass_kg: float = 1.0) -> dict[str, float | str]:
    """What "Set it up" sets: the grain and the flour."""
    return {"grain_mm": grain_mm, "mass_kg": mass_kg}


CASES: tuple[Case, ...] = (
    Case(
        key="grains",
        unit="m²",
        # 6 · 0.001 m³ / 50 µm.
        expected=lambda: 120.0,
        measured=lambda: _figures(_FLOUR_MM, _LITRE_KG).area_m2,
        tolerance=1e-9,
        sources=(_LITRE, _DENSITY),
        setting=_setting(_FLOUR_MM, _LITRE_KG),
    ),
    Case(
        key="ball",
        unit="m²",
        expected=lambda: 0.048,
        measured=lambda: _figures(_FLOUR_MM, _LITRE_KG).lump_area_m2,
        # Two digits: half of the last one is 1 %.
        tolerance=0.011,
        sources=(_LITRE, _DENSITY),
        setting=_setting(_FLOUR_MM, _LITRE_KG),
    ),
    Case(
        key="square",
        unit="",
        # The litre's ball, (6/π)^(1/3) dm = 124.07 mm, over 0.05 mm, squared: 6.16 million.
        expected=lambda: (100 * (6 / math.pi) ** (1 / 3) / _FLOUR_MM) ** 2,
        measured=lambda: _figures(_FLOUR_MM, _LITRE_KG).faster,
        tolerance=1e-9,
        sources=(_LITRE, _SQUARE),
        derived=True,
        setting=_setting(_FLOUR_MM, _LITRE_KG),
    ),
    Case(
        key="cellulose",
        unit="s",
        expected=lambda: sum(_CELLULOSE_S) / len(_CELLULOSE_S),
        measured=lambda: _figures(_CELLULOSE_MM).burn_s,
        # The four times scatter by half; the source gives a quarter to 30 % for each.
        tolerance=0.3,
        sources=(_CELLULOSE,),
        setting=_setting(_CELLULOSE_MM),
    ),
    Case(
        key="straw",
        unit="s",
        expected=lambda: sum(_STRAW_S) / len(_STRAW_S),
        measured=lambda: _figures(_straw_mm()).burn_s,
        # Three flakes, no balls, one curve each and read off to some 5 ms: their times over the law's scatter by a quarter.
        tolerance=0.25,
        sources=(_STRAW,),
        setting=_setting(_straw_mm()),
    ),
    Case(
        key="charcoal",
        unit="s",
        expected=lambda: 240.0,
        measured=lambda: _figures(8.0).coal_s or 0.0,
        # The law is for hot air; the balls burned in cold air.
        tolerance=0.2,
        sources=(_CHAR, _DROPLET, _OXYGEN),
        setting=_setting(8.0),
    ),
)
