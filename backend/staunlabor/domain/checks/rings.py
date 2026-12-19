"""The rings under the lens, checked: the squares of the dark rings' radii in
Newton's arithmetical progression, measured on the page's own picture; Newton's
fifth dark ring under his 182-inch sphere, against the page's ring in Young's
yellow; water drawing the rings in, against Newton's "three to four"; the bright
middle with Young's oil between crown and flint, against Fresnel's reflection
of the two glasses touching (derived); the sodium lamp's rings from one wash-out
to the next, against Fizeau's count; and a hollow's depth in fringes, against
the optical flat's half a wavelength a fringe.

The task's references were written from memory. Newton's *Opticks* was read in
the fourth edition (1730) at Project Gutenberg: observations 5, 6 and 10 of
book II, part I hold the progression, the 182-inch glass and the water. Young's
1804 lecture with the oil of sassafras could not be fetched; the experiment is
quoted as Whittaker (1910) tells it, and Young's own prediction from his 1802
lecture. Fizeau's 1862 paper was not read; his count is quoted as D'Anna and
Corridoni (2018) give it. Hecht was not read.

There is no time loop: the page draws the browser port (``simulate/rings.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, :func:`ring_radius_m` and the light it draws, the
numbers the page shows. The expected values are the sources' numbers and
formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import newton_rings as engine

_URL_OPTICKS = "https://www.gutenberg.org/ebooks/33504"
_CITE_OPTICKS = "I. Newton, Opticks (4th ed., 1730), book II, part I"
_URL_RINGS = "https://en.wikipedia.org/wiki/Newton%27s_rings"
_URL_INDICES = "https://en.wikipedia.org/wiki/List_of_refractive_indices"

_SQUARES = Source(
    cite=f"{_CITE_OPTICKS}, observation 5 (Project Gutenberg)",
    url=_URL_OPTICKS,
    quote="I measured the Diameters of the first six Rings at the most lucid part of their Orbits, and squaring them, "
    "I found their Squares to be in the arithmetical Progression of the odd Numbers, 1, 3, 5, 7, 9, 11. And since one "
    "of these Glasses was plane, and the other spherical, their Intervals at those Rings must be in the same "
    "Progression. I measured also the Diameters of the dark or faint Rings between the more lucid Colours, and found "
    "their Squares to be in the arithmetical Progression of the even Numbers, 2, 4, 6, 8, 10, 12.",
)
_RADII = Source(
    cite="Wikipedia, “Newton's rings”, §Quantitative Relationships",
    url=_URL_RINGS,
    quote="For illumination from above, with a dark center, the radius of the Nth bright ring is given by "
    "r_N = [λR(N − 1/2)]^(1/2), where N is the bright-ring number, R is the radius of curvature of the glass lens the "
    "light is passing through, and λ is the wavelength of the light. … Given the radial distance of a bright ring, r, "
    "and a radius of curvature of the lens, R, the air gap between the glass surfaces, t, is given to a good "
    "approximation by t = r²/(2R)",
)
_DARK = Source(
    cite="Wikipedia, “Newton's rings”, §Interference",
    url=_URL_RINGS,
    quote="At other locations, where the path length difference is equal to an even multiple of a half-wavelength, "
    'the reflected waves will be 180° out of phase, so a "trough" of one wave coincides with a "peak" of the other '
    "wave. This is destructive interference: the waves will cancel (subtract) and the resulting light intensity will "
    "be weaker or zero. As a result, a dark area will be observed there. Because of the 180° phase reversal due to "
    "reflection of the bottom ray, the center where the two pieces touch is dark.",
)
_NEWTON = Source(
    cite=f"{_CITE_OPTICKS}, observation 6 (Project Gutenberg)",
    url=_URL_OPTICKS,
    quote="This Glass I laid upon a flat one, so that the black Spot appeared in the middle of the Rings of Colours "
    "without any other Pressure than that of the weight of the Glass. And now measuring the Diameter of the fifth dark "
    "Circle as accurately as I could, I found it the fifth part of an Inch precisely. … the true Diameter of the Ring "
    "between the Glasses was greater than its measur'd Diameter above the Glasses in the Proportion of 80 to 79, or "
    "thereabouts, and by consequence equal to 16/79 parts of an Inch, and its true Semi-diameter equal to 8/79 parts. "
    "Now as the Diameter of the Sphere (182 Inches) is to the Semi-diameter of this fifth dark Ring (8/79 parts of an "
    "Inch) so is this Semi-diameter to the thickness of the Air at this fifth dark Ring",
)
_YOUNG_YELLOW = Source(
    cite="T. Young, “On the theory of light and colours”, Phil. Trans. R. Soc. 92 (1802), Corollary II and its table "
    "(Project Gutenberg)",
    url="https://www.gutenberg.org/ebooks/79490",
    quote="From NEWTON’s measures of the thicknesses reflecting the different colours, the breadth and duration of "
    "their respective undulations may be very accurately determined … Colours. | Length of an Undulation in parts of "
    "an Inch, in Air. … Yellow - - - | .0000227",
)
_WATER = Source(
    cite=f"{_CITE_OPTICKS}, observation 10 (Project Gutenberg)",
    url=_URL_OPTICKS,
    quote="By measuring them I found the Proportions of their Diameters to the Diameters of the like Circles made by "
    "Air to be about seven to eight, and consequently the Intervals of the Glasses at like Circles, caused by those two "
    "Mediums Water and Air, are as about three to four. Perhaps it may be a general Rule, That if any other Medium "
    "more or less dense than Water be compress'd between the Glasses, their Intervals at the Rings caused thereby "
    "will be to their Intervals caused by interjacent Air, as the Sines are which measure the Refraction made out of "
    "that Medium into Air.",
)
_FILM = Source(
    cite="Wikipedia, “Thin-film interference”, §Soap bubble",
    url="https://en.wikipedia.org/wiki/Thin-film_interference",
    quote="2n_film d cos(θ2) = mλ for destructive interference of reflected light … Where d is the film thickness, "
    "n_film is the refractive index of the film, θ2 is the angle of incidence of the wave on the lower boundary, m is "
    "an integer, and λ is the wavelength of light.",
)
_WATER_INDEX = Source(
    cite="Wikipedia, “List of refractive indices”, liquids at 20 °C",
    url=_URL_INDICES,
    quote="Water | 589.29 | 1.333",
)
_WHITTAKER = Source(
    cite="E. T. Whittaker, A History of the Theories of Aether and Electricity (1910), ch. IV (Wikisource)",
    url="https://en.wikisource.org/wiki/A_History_of_the_Theories_of_Aether_and_Electricity/Chapter_4",
    quote="One difficulty encountered in reconciling this theory with observation arose from the fact that the "
    "central spot in Newton's rings (where the thickness of the thin film of air is zero) is black and not white, as "
    "it would be if the interfering beams were similar to each other in all respects. … The correctness of this "
    "assumption he verified by substituting essence of sassafras (whose refractive index is intermediate between "
    "those of crown and flint glass) for air in the space between the lenses; as he anticipated, the centre of the "
    "ring-system was now white.",
)
_YOUNG_PLACES = Source(
    cite="T. Young, “On the theory of light and colours”, Phil. Trans. R. Soc. 92 (1802), Corollary II "
    "(Project Gutenberg)",
    url="https://www.gutenberg.org/ebooks/79490",
    quote="but, at any rate, if a thin plate be interposed between a rarer and a denser medium, the colours by "
    "reflection and transmission may be expected to change places.",
)
_FRESNEL = Source(
    cite="Wikipedia, “Fresnel equations”, §Normal incidence",
    url="https://en.wikipedia.org/wiki/Fresnel_equations",
    quote="For the case of normal incidence, θi = θt = 0, and there is no distinction between s and p polarization. "
    "Thus, the reflectance simplifies to R0 = |(n1 − n2)/(n1 + n2)|².",
)
_GLASSES = Source(
    cite="Wikipedia, “List of refractive indices”, solids at room temperature",
    url=_URL_INDICES,
    quote="Crown glass (pure) | | 1.50–1.54 … Flint glass (pure) | | 1.60–1.62",
)
_SAFROLE = Source(
    cite="PubChem, Safrole (CID 5144), §Refractive Index (HSDB, from the CRC Handbook of Chemistry and Physics, "
    "95th ed.)",
    url="https://pubchem.ncbi.nlm.nih.gov/compound/5144",
    quote="Index of refraction: 1.5381 at 20 °C/D",
)
_FIZEAU = Source(
    cite="M. D'Anna, T. Corridoni, “Measuring the separation of the sodium D-doublet with a Michelson "
    "interferometer”, Eur. J. Phys. 39, 015704 (2018), §1 and §2",
    url="https://doi.org/10.1088/1361-6404/aa8e76",
    quote="To our knowledge, the separation Δλ was determined for the first time in 1862 by Fizeau [3], using the "
    "Newton’s rings method. His high experimental skill and persistence allowed him to observe a light contrast "
    "modulation over about 50 beat periods each averaging 983 fringes, determining the value Δλ = 0.60 nm, a result "
    "of astonishing precision for the time. … From the slope we get (2.885 ± 0.003) turns of the MS per beat, and "
    "therefore (986 ± 12) fringes per beat, in accordance with both the direct counting result and Fizeau’s "
    "historical value",
)
_NIST = Source(
    cite="NIST, Handbook of Basic Atomic Spectroscopic Data, “Strong Lines of Sodium (Na)”",
    url="https://physics.nist.gov/PhysRefData/Handbook/Tables/sodiumtable2.htm",
    quote="Intensity | Air Wavelength (Å) | Spectrum … 1000 P | 5889.950 | Na I … 500 P | 5895.924 | Na I",
)
_FLAT = Source(
    cite="Wikipedia, “Optical flat”, §How interference fringes form",
    url="https://en.wikipedia.org/wiki/Optical_flat",
    quote="The gap between the surfaces is constant along a fringe. The path length difference between two adjacent "
    "bright or dark fringes is one wavelength of the light, so the difference in the gap between the surfaces is "
    "one-half wavelength. Since the wavelength of light is so small, this technique can measure very small departures "
    "from flatness. For example, the wavelength of red light is about 700 nm, so the difference in height between two "
    "fringes is half that, or 350 nm, about 1/100 the diameter of a human hair.",
)
_HOLLOWS = Source(
    cite="Wikipedia, “Optical flat”, §Determining surface shape",
    url="https://en.wikipedia.org/wiki/Optical_flat",
    quote="Small, round circles may indicate bumps or depressions, while concentric circles indicate a conical shape.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_INCH_M = 0.0254
#: Newton's second glass: a sphere 182 inches across, its fifth dark ring 16/79 inch across.
_NEWTON_R_M = 182 / 2 * _INCH_M
_NEWTON_RING_M = 16 / 79 * _INCH_M
#: Young's yellow, a wavelength of .0000227 inch.
_YELLOW_NM = 0.0000227 * _INCH_M * 1e9
#: Crown and flint glass, the middles of the list's ranges.
_CROWN = (1.50 + 1.54) / 2
_FLINT = (1.60 + 1.62) / 2
#: The sodium lines, nm, for the page's picture.
_D2_NM = 588.995
_D1_NM = 589.592
#: The optical flat's red light, nm, and the hollow three of its fringes deep, µm.
_RED_NM = 700.0
_HOLLOW_UM = 3 * _RED_NM / 2 / 1000
_PAGE = engine.Rings()


def _brightness(rings: engine.Rings, r_m: float) -> float:
    """The page's picture at ``r_m`` from the middle under its lamp: the two
    sodium lines weighted 2 to 1, each the engine's share of its light."""
    gap = engine.gap_m(rings, r_m, 0.0)
    return 2 * engine.share(rings, gap, _D2_NM) + engine.share(rings, gap, _D1_NM)


def _darkest_m(rings: engine.Rings, m: int) -> float:
    """The radius of the picture's ``m``-th dark ring, found where it is
    darkest: golden-section search between the orders ``m ± 0.4``."""
    unit = (_D2_NM + _D1_NM) / 2 * 1e-9 * rings.radius_m
    lo, hi = math.sqrt((m - 0.4) * unit), math.sqrt((m + 0.4) * unit)
    gold = (math.sqrt(5) - 1) / 2
    for _ in range(80):
        a, b = hi - gold * (hi - lo), lo + gold * (hi - lo)
        if _brightness(rings, a) < _brightness(rings, b):
            hi = b
        else:
            lo = a
    return (lo + hi) / 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's lens of 1 m on a flat crown
    plate in the sodium lamp, air in the gap, seen from above, and what the case
    changes."""
    out: dict[str, float | str] = {
        "light": "sodium",
        "mono_nm": 632.8,
        "glass": "lens",
        "radius_m": 1.0,
        "wedge_um_cm": 2.0,
        "gap": "air",
        "plate": "crown",
        "hollow_um": 0.0,
        "seen": "above",
        "field_mm": 3.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="squares",
        unit="",
        # Newton's dark rings' squares 2, 4, …, 12: the sixth's over the first's, 12/2 = 6.
        expected=lambda: 12 / 2,
        measured=lambda: (_darkest_m(_PAGE, 6) / _darkest_m(_PAGE, 1)) ** 2,
        # The minima found to 10⁻¹⁰; the two lines move both alike.
        tolerance=1e-6,
        sources=(_SQUARES, _RADII, _DARK),
        setting=_setting(),
    ),
    Case(
        key="newton",
        unit="mm",
        # 16/79 inch = 5.144 mm; the page in Young's yellow, 576.6 nm: 2·√(5·λ·R) = 5.163 mm, 0.36 % more.
        expected=lambda: _NEWTON_RING_M * 1000,
        measured=lambda: (
            2 * engine.ring_radius_m(engine.Rings(light="mono", mono_nm=_YELLOW_NM, radius_m=_NEWTON_R_M), 5) * 1000
        ),
        # Newton's own step from above the glass to between them, 80 to 79, is 1.3 %.
        tolerance=0.02,
        sources=(_NEWTON, _YOUNG_YELLOW, _RADII),
        setting=_setting(light="mono", mono_nm=_YELLOW_NM, radius_m=_NEWTON_R_M, field_mm=4.0),
    ),
    Case(
        key="water",
        unit="",
        # Newton's intervals in water to those in air, "about three to four"; the page's 1/1.333 = 0.7502.
        expected=lambda: 3 / 4,
        measured=lambda: (
            (engine.figures(engine.Rings(gap="water")).step_nm or 0.0) / (engine.figures(_PAGE).step_nm or 1.0)
        ),
        # Newton's "about".
        tolerance=0.01,
        sources=(_WATER, _FILM, _WATER_INDEX),
        setting=_setting(gap="water"),
    ),
    Case(
        key="young",
        unit="%",
        # Crown 1.52 on flint 1.61, nothing between: ((1.52 − 1.61)/(1.52 + 1.61))² = 0.0827 %.
        expected=lambda: 100 * ((_CROWN - _FLINT) / (_CROWN + _FLINT)) ** 2,
        measured=lambda: engine.figures(engine.Rings(gap="oil", plate="flint")).centre_pct,
        # The same reflection by another way: only the last bits may differ.
        tolerance=1e-9,
        sources=(_WHITTAKER, _YOUNG_PLACES, _FRESNEL, _GLASSES, _SAFROLE),
        derived=True,
        setting=_setting(gap="oil", plate="flint"),
    ),
    Case(
        key="fizeau",
        unit="",
        # Fizeau's 983 fringes a beat; the page's (589.592 + 588.995)/2 / 0.597 = 987.1.
        expected=lambda: 983.0,
        measured=lambda: engine.figures(_PAGE).beat_rings or 0.0,
        # D'Anna and Corridoni's own count, 986 ± 12, is uncertain by 1.2 %.
        tolerance=0.012,
        sources=(_FIZEAU, _NIST),
        setting=_setting(),
    ),
    Case(
        key="contour",
        unit="",
        # A hollow 1.05 µm deep under red light of 700 nm, 350 nm a fringe: 1050/350 = 3 fringes.
        expected=lambda: _HOLLOW_UM * 1000 / (_RED_NM / 2),
        measured=lambda: (
            engine.figures(
                engine.Rings(light="mono", mono_nm=_RED_NM, glass="flat", wedge_um_cm=0.0, hollow_um=_HOLLOW_UM)
            ).hollow_rings
            or 0.0
        ),
        # The same quotient by another hand.
        tolerance=1e-12,
        sources=(_FLAT, _HOLLOWS),
        setting=_setting(light="mono", mono_nm=_RED_NM, glass="flat", wedge_um_cm=0.0, hollow_um=_HOLLOW_UM),
    ),
)
