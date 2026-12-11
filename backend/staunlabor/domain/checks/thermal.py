"""The heat picture, checked: Stefan and Boltzmann's σ from Planck's constants
against CODATA's, Wien's peak for skin against CODATA's displacement constant,
the median of a black body's light against the published percentile, the
share of skin's light in the camera's band against Planck's law summed by
hand, and the polished steel mug and the hand mirrored in it against
emission plus reflection, summed and inverted by hand.

The functions the page calls through its port (``simulate/thermal.ts``):
``exitance_w_m2``, ``peak_m``, ``below_share``, ``band_share`` and
``apparent_c``. The expected values are worked out here from the sources'
formulas and numbers, with Planck's law summed by the midpoint rule and the
apparent temperature found by halving, never from the engine's series.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import bisect
from staunlabor.domain.experiments import thermal_image as engine

_SIGMA = Source(
    cite="NIST, CODATA Value: Stefan-Boltzmann constant (2022 CODATA recommended values; the page's superscripts "
    "written here with ^)",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?sigma",
    quote="Stefan-Boltzmann constant … Numerical value 5.670 374 419... x 10^-8 W m^-2 K^-4 … Standard uncertainty "
    "(exact)",
)
_STEFAN = Source(
    cite="Wikipedia, “Stefan–Boltzmann law”, introduction and §Derivation from Planck's law",
    url="https://en.wikipedia.org/wiki/Stefan%E2%80%93Boltzmann_law",
    quote="For an ideal absorber/emitter or black body, the Stefan–Boltzmann law states that the total energy "
    "radiated per unit surface area per unit time (also known as the radiant exitance) is directly proportional "
    "to the fourth power of the black body's temperature, T: M° = σ T⁴. … M° = σ T⁴, σ = 2π⁵k⁴/(15c²h³)",
)
_WIEN_B = Source(
    cite="NIST, CODATA Value: Wien wavelength displacement law constant (2022 CODATA recommended values; the "
    "page's superscripts written here with ^)",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?bwien",
    quote="Wien wavelength displacement law constant … Numerical value 2.897 771 955... x 10^-3 m K … Standard "
    "uncertainty (exact)",
)
_WIEN = Source(
    cite="Wikipedia, “Wien's displacement law”, introduction",
    url="https://en.wikipedia.org/wiki/Wien%27s_displacement_law",
    quote="Formally, the wavelength version of Wien's displacement law states that the spectral radiance of "
    "black-body radiation per unit wavelength, peaks at the wavelength λ_peak given by: λ_peak = b/T where T is "
    "the absolute temperature and b is a constant of proportionality called Wien's displacement constant",
)
_PERCENTILES = Source(
    cite="Wikipedia, “Planck's law”, §Percentiles (table: percentile, λT in μm·K, λk_BT/hc)",
    url="https://en.wikipedia.org/wiki/Planck%27s_law#Percentiles",
    quote="50% | 4107 | 0.2855 … That is, 0.01% of the radiation is at a wavelength below 910/T μm, 20% below "
    "2676/T μm, etc.",
)
_PLANCK = Source(
    cite="Wikipedia, “Planck's law”, §Definition",
    url="https://en.wikipedia.org/wiki/Planck%27s_law",
    quote="The spectral radiance can also be expressed per unit wavelength λ instead of per unit frequency: "
    "B_λ(λ, T) = (2hc²/λ⁵) · 1/(exp(hc/(λk_BT)) − 1)",
)
_THERMOGRAPHY = Source(
    cite="Wikipedia, “Thermography”, introduction",
    url="https://en.wikipedia.org/wiki/Thermography",
    quote="a thermal camera detects infrared radiation originating from the surface of objects. This radiation has "
    "two main components: thermal emission from the object's surface, which depends on its temperature and "
    "emissivity, and reflected radiation from surrounding sources.",
)
_KIRCHHOFF = Source(
    cite="Wikipedia, “Emissivity”, §Emissivities of common surfaces (the caption of Leslie's cube) and §Absorptivity",
    url="https://en.wikipedia.org/wiki/Emissivity",
    quote="All faces of the cube are at the same temperature of about 55 °C. The face of the cube that has been "
    "painted (black vs. white paint has negligible effect) has a large emissivity, which is indicated by the "
    "reddish color in the thermograph. The polished face of the cube has a low emissivity, indicated by the blue "
    "color, and the reflected image of the warm hand is clear. … Mirror-like, metallic surfaces that reflect light "
    "will thus have low emissivities, since the reflected light isn't absorbed.",
)
_STEEL = Source(
    cite="Engineering ToolBox, “Emissivity Coefficients Materials” (values for 300 K)",
    url="https://www.engineeringtoolbox.com/emissivity-coefficients-d_447.html",
    quote="Surface Material | Emissivity Coefficient - ε - … Stainless Steel, polished | 0.075",
)
_TABLE = Source(
    cite="Wikipedia, “Emissivity”, §Emissivities of common surfaces (table)",
    url="https://en.wikipedia.org/wiki/Emissivity#Emissivities_of_common_surfaces",
    quote="Material | Emissivity … Glass, smooth uncoated | 0.95 … Paint, including white | 0.9 … Skin, human | "
    "0.97–0.999 … Water, pure | 0.96",
)

#: Planck's constant, the speed of light and Boltzmann's constant, the SI's
#: exact values, typed in here rather than read from the engine.
_H = 6.62607015e-34
_C = 299_792_458.0
_K = 1.380649e-23
#: CODATA's σ, W/(m²·K⁴), and b, m·K.
_SIGMA_CODATA = 5.670374419e-8
_B_CODATA = 2.897771955e-3
#: The table's percentile: half a black body's light lies below 4107 µm·K / T.
_MEDIAN_LAMBDA_T = 4107e-6
#: Engineering ToolBox's polished stainless steel; skin at 0.98, inside
#: Wikipedia's 0.97–0.999, as the engine takes it.
_STEEL_E = 0.075
_SKIN_E = 0.98

_ZERO_C = 273.15
_HAND_C = 34.0
_WATER_C = 60.0
_ROOM_C = 21.0
_BAND_M = (8e-6, 14e-6)
#: Midpoint steps over the band: Planck's curve is smooth across it, and its
#: second derivative leaves the sum some 10⁻⁸ of the integral at this count.
_STEPS = 2000


def _planck(wavelength_m: float, t_k: float) -> float:
    """B_λ = (2hc²/λ⁵)·1/(e^(hc/(λkT)) − 1), from the constants typed in here."""
    return 2 * _H * _C**2 / wavelength_m**5 / math.expm1(_H * _C / (wavelength_m * _K * t_k))


def _band_sum(t_k: float) -> float:
    """Planck's law summed over 8 to 14 µm by the midpoint rule, W/(m²·sr)."""
    low, high = _BAND_M
    step = (high - low) / _STEPS
    return step * sum(_planck(low + (j + 0.5) * step, t_k) for j in range(_STEPS))


def _sigma_t4(t_k: float) -> float:
    """σT⁴ with σ = 2π⁵k⁴/(15c²h³), Stefan and Boltzmann's from Planck's law."""
    return 2 * math.pi**5 * _K**4 / (15 * _C**2 * _H**3) * t_k**4


def _share_hand() -> float:
    """The share of a black body's light at 34 °C in the band: the band's sum
    over all the light per steradian, σT⁴/π."""
    t_k = _HAND_C + _ZERO_C
    return _band_sum(t_k) / (_sigma_t4(t_k) / math.pi)


def _apparent_hand(radiance: float) -> float:
    """The black body's temperature whose band sum is ``radiance``, °C: the
    bracket 250 to 400 K halved forty times."""
    return bisect(lambda t_k: _band_sum(t_k) < radiance, 250.0, 400.0, 40) - _ZERO_C


def _polished_hand() -> float:
    """The steel mug at 60 °C in a room at 21 °C: ε·L(T) + (1 − ε)·L(T_room)."""
    water = _band_sum(_WATER_C + _ZERO_C)
    room = _band_sum(_ROOM_C + _ZERO_C)
    return _apparent_hand(_STEEL_E * water + (1 - _STEEL_E) * room)


def _mirror_hand() -> float:
    """Where the hand is mirrored in the steel mug: the mug's own light and
    (1 − ε) of the hand's, which is skin's own and the room's it reflects."""
    water = _band_sum(_WATER_C + _ZERO_C)
    room = _band_sum(_ROOM_C + _ZERO_C)
    hand = _SKIN_E * _band_sum(_HAND_C + _ZERO_C) + (1 - _SKIN_E) * room
    return _apparent_hand(_STEEL_E * water + (1 - _STEEL_E) * hand)


def _metal() -> engine.Cup:
    return dict(engine.CUPS)["metal"]


CASES: tuple[Case, ...] = (
    Case(
        key="sigma",
        unit="W/m²",
        expected=lambda: _SIGMA_CODATA * (_HAND_C + _ZERO_C) ** 4,
        measured=lambda: engine.exitance_w_m2(engine.kelvin(_HAND_C)),
        # CODATA's σ is exact but printed to ten digits and cut: at most one
        # unit in the last, 2 · 10⁻¹⁰ of it.
        tolerance=1e-9,
        sources=(_SIGMA, _STEFAN),
        setting={"hand_c": _HAND_C},
    ),
    Case(
        key="wien",
        unit="m",
        expected=lambda: _B_CODATA / (_HAND_C + _ZERO_C),
        measured=lambda: engine.peak_m(engine.kelvin(_HAND_C)),
        # b, too, is printed to ten digits and cut.
        tolerance=1e-9,
        sources=(_WIEN_B, _WIEN),
        setting={"hand_c": _HAND_C},
    ),
    Case(
        key="median",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.below_share(_MEDIAN_LAMBDA_T / (_HAND_C + _ZERO_C), engine.kelvin(_HAND_C)),
        # The table gives λT to four digits, 4107: half a unit is 1.2 · 10⁻⁴ of
        # it, and the share there grows by 0.72 for a whole λ, so by 9 · 10⁻⁵,
        # 1.8 · 10⁻⁴ of a half.
        tolerance=2e-4,
        sources=(_PERCENTILES, _PLANCK),
        setting={"hand_c": _HAND_C},
    ),
    Case(
        key="band",
        unit="",
        expected=_share_hand,
        measured=lambda: engine.band_share(engine.kelvin(_HAND_C), engine.Band()),
        # The midpoint sum over 2000 steps against the series: some 10⁻⁸.
        tolerance=1e-7,
        sources=(_PLANCK, _STEFAN),
        derived=True,
        setting={"hand_c": _HAND_C},
    ),
    Case(
        key="polished",
        unit="°C",
        expected=_polished_hand,
        measured=lambda: engine.apparent_c(engine.Scene(), _metal().emissivity, _WATER_C),
        # The sums' 10⁻⁸ in the light, alike at every temperature here, are
        # some 10⁻⁶ K at most; the halving's bracket, 150 K over 2⁴⁰, 10⁻¹⁰ K.
        tolerance=1e-6,
        sources=(_THERMOGRAPHY, _KIRCHHOFF, _STEEL, _PLANCK),
        derived=True,
        setting={"cup": "metal", "water_c": _WATER_C, "room_c": _ROOM_C},
    ),
    Case(
        key="mirror",
        unit="°C",
        expected=_mirror_hand,
        measured=lambda: engine.apparent_c(engine.Scene(), _metal().emissivity, _WATER_C, "hand"),
        tolerance=1e-6,
        sources=(_THERMOGRAPHY, _KIRCHHOFF, _STEEL, _TABLE, _PLANCK),
        derived=True,
        setting={"cup": "metal", "water_c": _WATER_C, "room_c": _ROOM_C},
    ),
)
