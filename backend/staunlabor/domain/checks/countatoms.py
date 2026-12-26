"""Counting the atoms of a silicon ball, checked: the volume of one sphere from its diameter and the mass of the other, Avogadro's
number from the first, what the diameter's reading leaves open, and the sphere's atoms from its weight (derived).

What is measured is the engine's :func:`avogadro_count.figures`, which the browser port (``simulate/countatoms.ts``) is held to.
The tolerances are the paper's own uncertainties, except for ``reading``, where the paper prints two digits, 16.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import avogadro_count as engine

_PAPER = "Y. Azuma and others, “Improved measurement results for the Avogadro constant using a 28Si-enriched crystal”, "
_PAPER += "Metrologia 52, 360 (2015)"
_URL = "https://arxiv.org/abs/1512.05642"
_FORMULA = Source(
    cite=f"{_PAPER}, equation (1)",
    url=_URL,
    quote="NA = nM/(ρa3), where n is the number of atoms (8) per unit cell of a silicon crystal and ρ, M and a are its density, "
    "molar mass and lattice parameter, respectively.",
)
_DIAMETERS = Source(
    cite=f"{_PAPER}, table 8: weighted mean diameter of the Si core/nm, volume of the Si core/cm3",
    url=_URL,
    quote="AVO28-S5c weighted mean 93 710 811.21(50) 430.891 289(7) … AVO28-S8c weighted mean 93 701 526.26(47) 430.763 223(7)",
)
_RESULTS = Source(
    cite=f"{_PAPER}, table 12, AVO28-S5c and AVO28-S8c",
    url=_URL,
    quote="M g/mol 27.976 970 09(15) … a pm 543.099 6219(10) 543.099 6168(11) … m g 999.698 359(11) 999.401 250(16) … "
    "ρ = m/V kg/m3 2320.070 943(46) 2320.070 976(51) … NA 1023 mol-1 6.022 140 72(13) 6.022 140 80(14)",
)
_BUDGET = Source(
    cite=f"{_PAPER}, table 13: relative uncertainty/10⁻⁹, AVO28-S5c",
    url=_URL,
    quote="Lattice parameter (a) 5 … Sphere volume (V) 16 … Total 21",
)
_FIXED = Source(
    cite="Wikipedia, “Avogadro constant”, §Definition",
    url="https://en.wikipedia.org/wiki/Avogadro_constant",
    quote="The redefinition of the mole in 2019, as being the amount of substance consisting of exactly 6.02214076×10²³ elementary "
    "entities, means that the mass of 1 mole of a substance is now exactly the product of the Avogadro number and the average mass of "
    "one of the entities involved.",
)

_FIRST = engine.Setup(diameter_off_nm=0.5)
_SECOND = engine.Setup(diameter_mm=93.70152626, diameter_off_nm=0.47)


def _setting(s: engine.Setup) -> Mapping[str, float | str]:
    """The ball and its two readings; how far the picture is zoomed in changes no number here."""
    return {key: value for key, value in asdict(s).items() if key != "zoom"}


CASES: tuple[Case, ...] = (
    Case(
        key="volume",
        unit="cm³",
        expected=lambda: 430.891289,
        measured=lambda: engine.figures(_FIRST).volume_cm3,
        # The paper's own uncertainty, 0.000007 cm³.
        tolerance=1.7e-8,
        sources=(_DIAMETERS,),
        setting=_setting(_FIRST),
    ),
    Case(
        key="mass",
        unit="g",
        expected=lambda: 999.401250,
        measured=lambda: engine.figures(_SECOND).mass_g,
        # The page takes the first sphere's density for every ball; the paper's two differ by 1.4 parts in 10⁸, within their uncertainties.
        tolerance=3e-8,
        sources=(_DIAMETERS, _RESULTS),
        setting=_setting(_SECOND),
    ),
    Case(
        key="avogadro",
        unit="1/mol",
        expected=lambda: 6.02214072e23,
        measured=lambda: 1e23 * engine.figures(_FIRST).avogadro_e23,
        # The paper's own uncertainty: 13 in the last two digits.
        tolerance=2.2e-8,
        sources=(_FORMULA, _RESULTS),
        setting=_setting(_FIRST),
    ),
    Case(
        key="reading",
        unit="",
        expected=lambda: 16e-9,
        measured=lambda: engine.figures(_FIRST).diameter_part,
        # The paper rounds to whole parts in 10⁹: half of one is 3 %.
        tolerance=0.03,
        sources=(_BUDGET, _DIAMETERS),
        setting=_setting(_FIRST),
    ),
    Case(
        key="weight",
        unit="",
        expected=lambda: 999.698359 / 27.97697009 * 6.02214076e23,
        measured=lambda: engine.figures(_FIRST).atoms,
        # The count uses no number of 2019; the paper gives its own value of Avogadro's number 21 parts in 10⁹.
        tolerance=2.1e-8,
        sources=(_RESULTS, _FIXED),
        setting=_setting(_FIRST),
        derived=True,
    ),
)
