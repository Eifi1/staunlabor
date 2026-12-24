"""The glass that vanishes in oil, checked: what a borosilicate rod's face
throws back head on in air and in water, against Fresnel's ``R₀`` with
Schott's index at the D line and Wikipedia's air and water; the rod in water as
a lens, against the ball lens's focal length with the index ratio in a liquid
(derived); the glass's index in deep blue from two of Cauchy's terms, against
Schott's measured 1.48015; the colour at which vegetable oil and the glass
agree, from both two-term curves (derived); and the rod in a liquid matched to
it, against "neither reflection nor refraction".

The task's references were written from memory. Fresnel's equations, the
index-matching material and Christiansen's effect hold as English Wikipedia
gives them. Pyrex's own index (Corning 7740) was not found in a reachable
datasheet; English Wikipedia lists Pyrex at 1.470, and the page takes Schott's
BOROFLOAT 33, a borosilicate glass whose indices Schott publishes at six
wavelengths. Cargille's liquids were read only as the coefficients
refractiveindex.info copies from their datasheets, for the liquids' Abbe
number; no Cargille liquid matched to borosilicate glass was found, so the
page's matching liquid is any liquid of the glass's index. Edmund Optics' ball
lens page refused automated fetching and was not read; English Wikipedia's
"Ball lens" gives its formula.

There is no time loop: the page draws the browser port (``simulate/cloak.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`figures`, the numbers the page shows. The expected values are
the sources' formulas worked by hand, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import index_matching as engine

_URL_SCHOTT = "https://www.schott.com/en-us/products/borofloat/technical-details"
_URL_LIST = "https://en.wikipedia.org/wiki/List_of_refractive_indices"

_FRESNEL = Source(
    cite="Wikipedia, “Fresnel equations”, §Special cases, Normal incidence",
    url="https://en.wikipedia.org/wiki/Fresnel_equations",
    quote="For the case of normal incidence, θi = θt = 0, and there is no distinction between s and p polarization. "
    "Thus, the reflectance simplifies to R0 = |(n1 − n2)/(n1 + n2)|². For common glass (n2 ≈ 1.5) surrounded by air "
    "(n1 = 1), the power reflectance at normal incidence can be seen to be about 4%, or 8% accounting for both sides "
    "of a glass pane.",
)
_SCHOTT_TABLE = Source(
    cite="SCHOTT AG, BOROFLOAT® technical details, §Optical properties, “Optical index of refraction”",
    url=_URL_SCHOTT,
    quote="Wavelength λ (nm) | Refraction index n … 435.8 | 1.48015 … 589.3 | 1.47133 … Reference values, not "
    "guaranteed values.",
)
_SCHOTT_DATA = Source(
    cite="SCHOTT AG, BOROFLOAT® technical details, §Optical properties, “Optical data”",
    url=_URL_SCHOTT,
    quote="Abbe number (ve = (ne – 1) / (nF‘ – nC‘)) 65.41 … Refraction index (nd (λ587.6 nm)) 1.47140 … Dispersion "
    "(nF – nC) 71.4 x 10-4",
)
_AIR = Source(
    cite="Wikipedia, “List of refractive indices”, table, Gases at 0 °C and 1 atm",
    url=_URL_LIST,
    quote="Air | 589.29 | 1.000293",
)
_WATER = Source(
    cite="Wikipedia, “List of refractive indices”, table, Liquids at 20 °C",
    url=_URL_LIST,
    quote="Water | 589.29 | 1.333",
)
_OIL = Source(
    cite="Wikipedia, “List of refractive indices”, table, Other materials",
    url=_URL_LIST,
    quote="Pyrex (a borosilicate glass) | | 1.470 … Vegetable oil | | 1.47",
)
_BALL = Source(
    cite="Wikipedia, “Ball lens”, §Characteristics",
    url="https://en.wikipedia.org/wiki/Ball_lens",
    quote="Where D = lens diameter and n = refractive index, Effective focal length, EFL = nD/4(n−1) Back focal "
    "length, BFL = EFL − D/2",
)
_LENS = Source(
    cite="Wikipedia, “Lens”, §Construction of simple lenses, Types of simple lenses",
    url="https://en.wikipedia.org/wiki/Lens",
    quote="The behavior reverses when a lens is placed in a medium with higher refractive index than the material of "
    "the lens. In this case a biconvex or plano-convex lens diverges light, and a biconcave or plano-concave one "
    "converges it.",
)
_CAUCHY = Source(
    cite="Wikipedia, “Cauchy's equation”, §Formulation",
    url="https://en.wikipedia.org/wiki/Cauchy%27s_equation",
    quote="Usually, it is sufficient to use a two-term form of the equation: n(λ) = A + B/λ², where the coefficients A "
    "and B are determined specifically for this form of the equation.",
)
_ABBE = Source(
    cite="Wikipedia, “Abbe number”, lead and table of reference wavelengths",
    url="https://en.wikipedia.org/wiki/Abbe_number",
    quote="The Abbe number Vd of a material is defined as: Vd ≡ (nd − 1)/(nF − nC), where nC, nd, and nF are the "
    "refractive indices of the material at the wavelengths of the Fraunhofer's C, d, and F spectral lines … 486.13 | "
    "F | H | blue … 587.56 | d | He | yellow … 589.30 | D | Na | yellow … 656.27 | C | H | red",
)
_CHRISTIANSEN = Source(
    cite="Wikipedia, “Christiansen effect”",
    url="https://en.wikipedia.org/wiki/Christiansen_effect",
    quote="The liquid is chosen according to the substance, so that the dispersion curves coincide at one "
    "wavelength. For this wavelength the filled optical cell behaves like a plane-parallel, homogeneous disk and "
    "allows transmission.",
)
_MATCHING = Source(
    cite="Wikipedia, “Index-matching material”, lead",
    url="https://en.wikipedia.org/wiki/Index-matching_material",
    quote="When two substances with the same index are in contact, light passes from one to the other with neither "
    "reflection nor refraction. As such, they are used for various purposes in science, engineering, and art. For "
    "example, in a popular home experiment, a glass rod is made almost invisible by immersing it in an index-matched "
    "transparent fluid such as mineral spirits.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_GLASS_589 = 1.47133
_GLASS_436 = 1.48015
_GLASS_D = 1.47140
_GLASS_SPREAD = 71.4e-4
_AIR_N = 1.000293
_WATER_N = 1.333
_OIL_N = 1.47
_F, _HE, _NA, _C = 486.13, 587.56, 589.30, 656.27
#: The page's assumptions: every liquid's Abbe number, the rods 10 mm thick.
_LIQUID_V = 56.0
_DIAMETER_MM = 10.0


def _r0(n1: float, n2: float) -> float:
    return ((n1 - n2) / (n1 + n2)) ** 2


def _two_terms(n: float, line_nm: float, spread: float) -> tuple[float, float]:
    """Cauchy's ``A`` and ``B`` through the index ``n`` at ``line_nm`` and ``n_F − n_C``, λ in µm."""
    b = spread / (1 / (_F / 1000) ** 2 - 1 / (_C / 1000) ** 2)
    return n - b / (line_nm / 1000) ** 2, b


def _crossing_nm() -> float:
    """Where the glass's two-term curve meets vegetable oil's: ``A_g + B_g/λ² = A_l + B_l/λ²``."""
    ag, bg = _two_terms(_GLASS_D, _HE, _GLASS_SPREAD)
    al, bl = _two_terms(_OIL_N, _NA, (_OIL_N - 1) / _LIQUID_V)
    return 1000 / math.sqrt((al - ag) / (bg - bl))


def _matched() -> float:
    """The glass's index at the D line by its two terms: a liquid of that index there matches it there."""
    a, b = _two_terms(_GLASS_D, _HE, _GLASS_SPREAD)
    return a + b / (_NA / 1000) ** 2


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's tank of 10 mm rods with the
    stripes 50 mm behind them, an eye half a metre away resolving a minute of
    arc, in white light (its figures in sodium's yellow), and what the case
    changes."""
    out: dict[str, float | str] = {
        "liquid_n": _WATER_N,
        "wavelength_nm": _NA,
        "light": "white",
        "radius_mm": _DIAMETER_MM / 2,
        "wall_mm": 50.0,
        "eye_m": 0.5,
        "acuity_arcmin": 1.0,
    }
    out.update(values)
    return out


def _boro(**values: float) -> engine.RodFigures:
    return engine.figures(engine.Tank(**values)).boro


def _focal_in_water() -> float:
    found = _boro(liquid_n=_WATER_N).focal_mm
    if found is None:
        raise ValueError("glass and water differ")
    return found


def _crossing_found() -> float:
    found = _boro(liquid_n=_OIL_N).crossing_nm
    if found is None:
        raise ValueError("the oil's curve crosses the glass's")
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="air",
        unit="",
        # ((1.47133 − 1.000293)/(1.47133 + 1.000293))² = 0.036320: each face throws back 3.6 %.
        expected=lambda: _r0(_GLASS_589, _AIR_N),
        measured=lambda: _boro(liquid_n=_AIR_N).reflectance,
        # The page's glass is two of Cauchy's terms through n_d, 6·10⁻⁶ above Schott's 1.47133 at 589.3 nm.
        tolerance=1e-4,
        sources=(_FRESNEL, _SCHOTT_TABLE, _AIR),
        setting=_setting(liquid_n=_AIR_N),
    ),
    Case(
        key="water",
        unit="",
        # ((1.47133 − 1.333)/(1.47133 + 1.333))² = 0.0024332: a fifteenth of what it throws back in air.
        expected=lambda: _r0(_GLASS_589, _WATER_N),
        measured=lambda: _boro(liquid_n=_WATER_N).reflectance,
        # The same 6·10⁻⁶ of the glass's index, 4·10⁻⁵ of the step to water, twice that in R₀.
        tolerance=2e-4,
        sources=(_FRESNEL, _SCHOTT_TABLE, _WATER),
        setting=_setting(),
    ),
    Case(
        key="lens",
        unit="mm",
        # n = 1.47133/1.333 = 1.10377: EFL = 1.10377 · 10 mm/(4 · 0.10377) = 26.59 mm from the rod's axis.
        expected=lambda: (_GLASS_589 / _WATER_N) * _DIAMETER_MM / (4 * (_GLASS_589 / _WATER_N - 1)),
        measured=_focal_in_water,
        # The glass's 6·10⁻⁶ is 6·10⁻⁵ of the ratio's step from 1.
        tolerance=2e-4,
        sources=(_BALL, _LENS, _SCHOTT_TABLE, _WATER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="cauchy",
        unit="",
        # Schott's measured index at 435.8 nm, the deepest blue of its table.
        expected=lambda: _GLASS_436,
        measured=lambda: _boro(wavelength_nm=435.8).index,
        # Two terms through n_d and n_F − n_C miss Schott's six indices by up to 1.06·10⁻⁴, here.
        tolerance=1e-4,
        sources=(_SCHOTT_TABLE, _SCHOTT_DATA, _CAUCHY, _ABBE),
        setting=_setting(wavelength_nm=435.8, light="one"),
    ),
    Case(
        key="christiansen",
        unit="nm",
        # A_g = 1.46057, B_g = 0.0037389 µm²; the oil A_l = 1.45734, B_l = 0.0043950 µm²: λ = 451.0 nm.
        expected=_crossing_nm,
        measured=_crossing_found,
        # The same two lines by another hand: rounding only.
        tolerance=1e-9,
        sources=(_CHRISTIANSEN, _CAUCHY, _ABBE, _SCHOTT_DATA, _OIL),
        derived=True,
        setting=_setting(liquid_n=_OIL_N),
    ),
    Case(
        key="vanish",
        unit="",
        # In a liquid of the glass's own index nothing is thrown back and nothing bent: no stripe is shifted.
        expected=lambda: 0.0,
        measured=lambda: _boro(liquid_n=_matched()).share,
        # Exactly naught: the step in the index is naught.
        tolerance=1e-12,
        sources=(_MATCHING, _FRESNEL),
        setting=_setting(liquid_n=_matched()),
    ),
)
