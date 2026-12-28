"""The ruby and its red, checked: where ruby takes the most yellow-green light, against the crystals that Dubinsky, Stone-Sundberg
and Emmett measured; where an emerald's two bands stand, against a stone from Afghanistan in Caltech's collection of spectra; both
bands half way between the two gems, by the published formula worked by hand; and how many chromium ions stand in the light's way in
corundum and in beryl when one place in a hundred holds one (both derived, from the crystals' densities).

The field in ruby and emerald comes from another source (webexhibits.org) than the spectra it is held to. Racah's number is this
page's own, chosen at ruby's second band, so that band is no check; emerald's second band is one.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import crystal_colour as engine
from staunlabor.domain.experiments.crystal_colour import Stone

_URL_EMMETT = "https://www.gia.edu/dam/migrated-assets/docs/doc1/sp20-corundum-chromophores.pdf"
_CITE_EMMETT = (
    "E. V. Dubinsky, J. Stone-Sundberg, J. L. Emmett, “A Quantitative Description of the Causes of Color in Corundum”, "
    "Gems & Gemology 56 (2020), 2"
)
_FIELD = Source(
    cite="“Emeralds, alexandrite and self-colored gemstones”, Causes of Color, webexhibits.org",
    url="https://www.webexhibits.org/causesofcolor/6AB.html",
    quote="In an emerald, the symmetry is distorted octahedral, but the ligand field is a little weaker: 2.05 eV compared to the "
    "2.23 eV of ruby. This relatively small change produces a significant shift in the absorption bands",
)
_BETWEEN = Source(
    cite="“Emeralds, alexandrite and self-colored gemstones”, Causes of Color, webexhibits.org",
    url="https://www.webexhibits.org/causesofcolor/6AB.html",
    quote="With such a drastic change in color in going from ruby to emerald resulting from a relatively small change in the ligand "
    "field, what might result from half a change in the ligand field? The extremely rare and precious gemstone alexandrite.",
)
_PEAK = Source(
    cite=f"{_CITE_EMMETT}, §The Cr3+ chromophore",
    url=_URL_EMMETT,
    quote="Note that the E⊥c peak cross section of 1.62 × 10–19 cm2 ± 7.6% we determined for the 560 nm U band represents a "
    "moderately strong absorber … The broad bands near 560 nm are termed the U bands, while the two near 400 nm are designated the "
    "Y bands.",
)
_LAW = Source(
    cite=f"{_CITE_EMMETT}, box A",
    url=_URL_EMMETT,
    quote="I/I0 = T = 10–A = e–αt = e–σct … c = chromophore concentration in ions/cm3 … σ = true absorption cross section in cm2 "
    "… 1 ppma = 5Ar/M = 1.178 × 1017 ions/cm3",
)
_SWAPPED = Source(
    cite="“Why are rubies red?”, Causes of Color, webexhibits.org",
    url="https://www.webexhibits.org/causesofcolor/6AA.html",
    quote="In pure corundum, all electrons are paired and there is no absorption of light. Once one out of every hundred aluminum "
    "atoms is replaced by chromium atoms",
)
_EMERALD = Source(
    cite="G. R. Rossman, Mineral Spectroscopy Server, Caltech: beryl, variety emerald, GRR 3570 (the data file, wavelength in nm "
    "and absorbance; the Internet Archive's copy)",
    url="https://web.archive.org/web/20240818024720/http://minerals.gps.caltech.edu/FILES/Visible/Beryl/Emerald_3570_a.asc",
    quote="Emerald, GRR 3570, Afghanistan 0.859 mm, E perp c … 434.33, 0.6847 … 604.63, 0.6220 …",
)
_FORMULA = Source(
    cite="W. B. Euler, CHM 501, lecture 15, “Spectroscopy of Transition Metal Complexes”, University of Rhode Island",
    url="https://www.chm.uri.edu/weuler/chm501/lectures/lecture15.html",
    quote="for d3 and d8 Oh complexes three spin allowed transitions are predicted at energies given by ν1 = 10Dq … "
    "ν2 = 7.5B + 15Dq – 0.5(225B2 + 100Dq2 – 180BDq)½",
)
_BERYL = Source(
    cite="Wikipedia, “Emerald”, the table of properties",
    url="https://en.wikipedia.org/wiki/Emerald",
    quote="Formula mass 537.50 … Specific gravity Average 2.76",
)

#: The sources' numbers, written out again by hand.
_HC = 6.62607015e-34 * 299_792_458 / 1.602176634e-19 * 1e9
_SIGMA = 1.62e-19
_PPMA = 1.178e17
_AVOGADRO = 6.02214076e23
_B = 0.080


def _setting(stone: Stone) -> dict[str, float | str]:
    return {
        "host": stone.host,
        "field_ev": stone.field_ev,
        "per_thousand": stone.per_thousand,
        "thick_mm": stone.thick_mm,
        "light": stone.light,
    }


_RUBY = Stone()
_GREEN = Stone(host="beryl", field_ev=2.05)
_HALF = Stone(field_ev=2.14, per_thousand=2.0)


def _second_by_hand(field_ev: float) -> float:
    """The source's ν₂ with ``10Dq = Δ``, as a wavelength, nm."""
    dq = field_ev / 10
    return _HC / (7.5 * _B + 15 * dq - 0.5 * math.sqrt(225 * _B**2 + 100 * dq**2 - 180 * _B * dq))


CASES: tuple[Case, ...] = (
    Case(
        key="ruby_first",
        unit="nm",
        expected=lambda: 560.0,
        measured=lambda: engine.figures(_RUBY).first_nm,
        # 1239.84/2.23 = 556.0 nm: 0.7 % off the source's rounded band.
        tolerance=0.01,
        sources=(_FIELD, _PEAK),
        setting=_setting(_RUBY),
    ),
    Case(
        key="emerald_first",
        unit="nm",
        # The top of the measured curve, each point the mean over 13 nm.
        expected=lambda: 605.0,
        measured=lambda: engine.figures(_GREEN).first_nm,
        # 1239.84/2.05 = 604.8 nm; the top of a broad band is read to a few nm.
        tolerance=0.01,
        sources=(_FIELD, _EMERALD),
        setting=_setting(_GREEN),
    ),
    Case(
        key="emerald_second",
        unit="nm",
        # The measured curve's second top, read the same way.
        expected=lambda: 434.0,
        measured=lambda: engine.figures(_GREEN).second_nm,
        # 434.3 nm with ruby's B; other emeralds in the collection have it up to 437 nm.
        tolerance=0.01,
        sources=(_FORMULA, _EMERALD),
        setting=_setting(_GREEN),
    ),
    Case(
        key="half_way",
        unit="nm",
        # 7.5·0.08 + 1.5·2.14 − ½·√(225·0.08² + 2.14² − 18·0.08·2.14) = 2.953 eV: 419.9 nm.
        expected=lambda: _second_by_hand(2.14),
        measured=lambda: engine.figures(_HALF).second_nm,
        # The same formula by another hand; Planck's constant to ten digits.
        tolerance=1e-8,
        sources=(_FORMULA, _BETWEEN),
        setting=_setting(_HALF),
    ),
    Case(
        key="ruby_depth",
        unit="",
        # One of a hundred aluminium atoms, two of five atoms: 4000 ppma; 4000 · 1.178·10¹⁷ · 0.5 cm · 1.62·10⁻¹⁹ cm² = 38.2.
        expected=lambda: 0.01 * 2 / 5 * 1e6 * _PPMA * 0.5 * _SIGMA,
        measured=lambda: engine.figures(_RUBY).depth,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_LAW, _PEAK, _SWAPPED),
        derived=True,
        setting=_setting(_RUBY),
    ),
    Case(
        key="emerald_depth",
        unit="",
        # Two aluminium atoms in 537.5 g/mol at 2.76 g/cm³: 6.18·10²¹ places a cm³, a hundredth of them over 0.5 cm: 5.01.
        expected=lambda: 0.01 * 2 * 2.76 * _AVOGADRO / 537.5 * 0.5 * _SIGMA,
        measured=lambda: engine.figures(_GREEN).depth,
        # The page's places are rounded to three digits: 0.07 %.
        tolerance=1e-3,
        sources=(_BERYL, _LAW),
        derived=True,
        setting=_setting(_GREEN),
    ),
)
