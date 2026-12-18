"""The mirror's hot spot, checked: the lamp's image by the mirror equation; its
size by the magnification and the lamp's 125 mm face; the light at the image
(derived: the lamp's radiance from Philips' two figures, kept along the rays by
the étendue, a cone's ``π·sin²θ``); the light in the focus (derived: the rays
through the focus, followed to the image); the most a mirror could send with
the sun, against the 48.5 MW/m² of Wikipedia's "Sunlight"; and a black card at
the image (derived: Stefan–Boltzmann on both faces).

The plan's row was written from memory and holds. The task's "lamp's IR share
(assumed or sourced)" is sourced: Philips' brochure on its infrared lamps gives
short-wave lamps a radiant efficiency of 92 %, 6 % of it visible, and an inner
reflector twice a bare lamp's level in front of it. "A skin pain threshold" is
Wikipedia's "Thermal radiation" table (after NFPA 921): pain after 3 s at
10.4 kW/m², burns after prolonged exposure at 2.5. "Compare with the sun
(1000 W/m²)": the page takes the 1050 W/m² of direct sunlight that "Sunlight"
gives for the sun in the zenith (its table's "1.4 kW/m²" for sunlight is the
light above the air). The mirror's reflectance is assumed, 90 %: Wikipedia's
"Mirror" gives aluminium 85 to 90 % in the visible, with a drop near 850 nm.

Sources fetched on 2026-12-17: Wikipedia from the articles' wikitext, the
formulas written out from their markup; Philips' brochure as the PDF that
Wikipedia's "Infrared heater" cites, its text extracted; NIST's CODATA page.

There is no time loop: the page draws the browser port
(``simulate/hotspot.ts``), held to this engine by ``engine-cases.json``; what is
measured here is the engine the port copies, as :func:`figures` gives it to the
page. The expected values are worked here from the sources' formulas and
figures, written out again, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import concave_heat as engine

_URL_MIRROR = "https://en.wikipedia.org/wiki/Curved_mirror"
_URL_PHILIPS = "https://prolight.info/pdf_specs/Philips%20IR%20Technical%20brochure.pdf"
_CITE_PHILIPS = "Philips, “Technical information Philips infrared lamps” (2007)"

_EQUATION = Source(
    cite="Wikipedia, “Curved mirror”, §Mirror equation, magnification, and focal length",
    url=_URL_MIRROR,
    quote="The Gaussian mirror equation, also known as the mirror and lens equation, relates the object distance "
    "d_o and image distance d_i to the focal length f: 1/d_o + 1/d_i = 1/f. The sign convention used here is that "
    "the focal length is positive for concave mirrors and negative for convex ones, and d_o and d_i are positive "
    "when the object and image are in front of the mirror, respectively. (They are positive when the object or "
    "image is real.)",
)
_MAGNIFICATION = Source(
    cite="Wikipedia, “Curved mirror”, §Mirror equation, magnification, and focal length",
    url=_URL_MIRROR,
    quote="The magnification of a mirror is defined as the height of the image divided by the height of the "
    "object: m ≡ h_i/h_o = − d_i/d_o. By convention, if the resulting magnification is positive, the image is "
    "upright. If the magnification is negative, the image is inverted (upside down).",
)
_HEAT_LAMP = Source(
    cite="Wikipedia, “Infrared heater”, §Heat lamps",
    url="https://en.wikipedia.org/wiki/Infrared_heater",
    quote="However, many popular heat lamps for near (short wave) infrared are constructed as flood lamps from "
    "glass and an internal reflector and use filament temperatures around 2000 K and a red filter to minimize the "
    'amount of visible light emitted. Such often 250 watt heat lamps are commonly packaged in the "R40" (5" '
    "reflector lamp) form factor with an intermediate screw base.",
)
_R125 = Source(
    cite=f"{_CITE_PHILIPS}, table “Philips infrared incandescent lamps” (type, wattage W, voltage V, cap, length "
    "mm, diameter mm, bulb, finish, burning position, life h)",
    url=_URL_PHILIPS,
    quote="IR250R R125 250 230-250 E27 181 - 125 Soft Glass Red Universal 5.000",
)
_RADIANT = Source(
    cite=f"{_CITE_PHILIPS}, §Infrared principles, the table of the three wavelength ranges",
    url=_URL_PHILIPS,
    quote="Infrared wave | Short wave … Emiter | Infrared halogen and incandescent lamp … Radiant efficiency | 92% "
    "… Visible | 6%",
)
_REFLECTOR = Source(
    cite=f"{_CITE_PHILIPS}, §Additional information about Philips infrared halogen lamps",
    url=_URL_PHILIPS,
    quote="The reflector directs heat radiation in one direction from 180° towards desired area. … The heat "
    "radiation level obtained in front of an embedded reflector is two times the level of the equivalent clear "
    "lamp.",
)
_RADIANCE = Source(
    cite="Wikipedia, “Radiance”, introduction",
    url="https://en.wikipedia.org/wiki/Radiance",
    quote="In radiometry, radiance is the radiant flux emitted, reflected, transmitted or received by a given "
    "surface, per unit solid angle per unit projected area.",
)
_ETENDUE = Source(
    cite="Wikipedia, “Etendue”, §Conservation of basic radiance and §Maximum concentration",
    url="https://en.wikipedia.org/wiki/Etendue",
    quote="Radiance of a surface is related to etendue by: L_e,Ω = n² ∂Φ_e/∂G … As the light travels through an "
    "ideal optical system, both the etendue and the radiant flux are conserved. … Consider an infinitesimal "
    "surface dS, immersed in a medium of refractive index n crossed by (or emitting) light inside a cone of angle "
    "α. The etendue of this light is given by dG = n² dS ∫ cos θ dΩ = … = π n² dS sin² α.",
)
_COATING = Source(
    cite="Wikipedia, “Mirror”, §Reflectivity",
    url="https://en.wikipedia.org/wiki/Mirror",
    quote="Aluminium is harder and more resistant to tarnishing than silver, and will reflect 85 to 90% of the "
    "light in the visible to near-ultraviolet range, but experiences a drop in its reflectance between 800 and "
    "900 nm.",
)
_SUN_LIMIT = Source(
    cite="Wikipedia, “Sunlight”, §Measurement",
    url="https://en.wikipedia.org/wiki/Sunlight",
    quote="then the direct sunlight at Earth's surface when the Sun is at the zenith is about 1,050 W/m², but the "
    "total amount (direct and indirect from the atmosphere) hitting the ground is around 1,120 W/m². … Dividing "
    "the irradiance of 1,050 W/m² by the size of the Sun's disk in steradians gives an average radiance of "
    "15.4 MW per square metre per steradian. … Multiplying this by π gives an upper limit to the irradiance which "
    "can be focused on a surface using mirrors: 48.5 MW/m².",
)
_SOLAR_RADIUS = Source(
    cite="Wikipedia, “Solar radius”, introduction and §Nominal solar radius",
    url="https://en.wikipedia.org/wiki/Solar_radius",
    quote="A solar radius is a unit of distance, commonly understood as 695,700 km … In 2015, the International "
    "Astronomical Union passed Resolution B3, which defined a set of nominal conversion constants for stellar and "
    "planetary astronomy. Resolution B3 defined the nominal solar radius to be equal to exactly 695700 km.",
)
_AU = Source(
    cite="Wikipedia, “Astronomical unit”, introduction",
    url="https://en.wikipedia.org/wiki/Astronomical_unit",
    quote="The astronomical unit (symbol: au or AU) is a unit of length defined as 149.597.870.700 metres, "
    "approximately the average Earth-Sun distance",
)
_STEFAN = Source(
    cite="Wikipedia, “Stefan–Boltzmann law”, introduction",
    url="https://en.wikipedia.org/wiki/Stefan%E2%80%93Boltzmann_law",
    quote="For an ideal absorber/emitter or black body, the Stefan–Boltzmann law states that the total energy "
    "radiated per unit surface area per unit time (also known as the radiant exitance) is directly proportional "
    "to the fourth power of the black body's temperature, T: M° = σ T⁴.",
)
_SIGMA = Source(
    cite="NIST, CODATA Value: Stefan-Boltzmann constant (2022 CODATA recommended values; the page's superscripts "
    "written here with ^)",
    url="https://physics.nist.gov/cgi-bin/cuu/Value?sigma",
    quote="Stefan-Boltzmann constant … Numerical value 5.670 374 419... x 10^-8 W m^-2 K^-4 … Standard uncertainty "
    "(exact)",
)

#: The page's exhibit, written out again from the page's words, not taken from
#: the engine: a mirror 1.2 m across, focal length 1 m, 90 % reflectance; a
#: 250 W lamp with a 125 mm face, 3 m before it.
_D_M = 1.2
_F_M = 1.0
_R = 0.9
_P_W = 250.0
_S_M = 0.125
_G_M = 3.0
#: Philips: 92 % radiated; twice a bare lamp's level in front.
_ETA = 0.92
_GAIN = 2.0
#: The source's limit with mirrors, W/m²; CODATA's σ; a room at 20 °C.
_LIMIT_W_M2 = 48.5e6
_SIGMA_SI = 5.670374419e-8
_ROOM_K = 293.15
_PAGE = engine.Mirror()
_LAMP = engine.Lamp()


def _image_hand() -> float:
    """``1/b = 1/f − 1/g``: 1/1 − 1/3 = 2/3, so b = 1.5 m."""
    return 1 / (1 / _F_M - 1 / _G_M)


def _spot_hand() -> float:
    """``|m| = b/g`` of the lamp's 125 mm: 0.125 · 1.5/3 = 0.0625 m."""
    return _S_M * _image_hand() / _G_M


def _radiance_hand() -> float:
    """``L = I/A``: ``I = 2 · 0.92 · 250 W/(4π)`` = 36.61 W/sr over the face's
    π·0.125²/4 = 0.01227 m²: 2983 W/(m²·sr)."""
    intensity = _GAIN * _ETA * _P_W / (4 * math.pi)
    return intensity / (math.pi * _S_M**2 / 4)


def _cone_hand(rho: float, z: float) -> float:
    """``E = R·L·π·sin²θ``: a glowing disc ``rho`` in radius seen from ``z`` on its axis."""
    return _R * _radiance_hand() * math.pi * rho * rho / (rho * rho + z * z)


def _image_light_hand() -> float:
    """At the image the whole mirror glows: sin²θ = 0.6²/(0.6² + 1.5²) = 0.1379."""
    return _cone_hand(_D_M / 2, _image_hand())


def _focus_light_hand() -> float:
    """A ray from the mirror at ``ρ`` through the focus reaches the image's
    plane ``ρ·(b − f)/f`` from the axis; it carries the lamp's light within the
    image's radius ``s·b/(2g)`` = 3.125 cm, so a disc ``ρ = 3.125 cm · f/(b − f)``
    = 6.25 cm glows."""
    b = _image_hand()
    return _cone_hand(_S_M * b / (2 * _G_M) * _F_M / (b - _F_M), _F_M)


def _card_hand() -> float:
    """``2σ·(T⁴ − T_room⁴) = E`` at the image, °C."""
    return (_ROOM_K**4 + _image_light_hand() / (2 * _SIGMA_SI)) ** 0.25 - 273.15


def _setting(source: str, hand_m: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the light, the lamp 3 m out, the mirror
    1.2 m across, and the hand."""
    out: dict[str, float | str] = {"source": source, "diameter_m": _D_M, "hand_m": hand_m}
    if source == "lamp":
        out["distance_m"] = _G_M
    return out


def _page(source: str, hand_m: float) -> engine.HotspotFigures:
    return engine.figures(_PAGE, _LAMP, source, hand_m)


CASES: tuple[Case, ...] = (
    Case(
        key="image",
        unit="m",
        expected=_image_hand,
        measured=lambda: _page("lamp", 1.5).image_m or math.nan,
        # The same equation by hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_EQUATION,),
        setting=_setting("lamp", 1.5),
    ),
    Case(
        key="spot",
        unit="m",
        expected=_spot_hand,
        measured=lambda: _page("lamp", 1.5).spot_m or math.nan,
        # As above.
        tolerance=1e-9,
        sources=(_MAGNIFICATION, _EQUATION, _R125, _HEAT_LAMP),
        setting=_setting("lamp", 1.5),
    ),
    Case(
        key="image_light",
        unit="W/m²",
        # 0.9 · 2983 W/(m²·sr) · π · 0.1379 = 1163 W/m².
        expected=_image_light_hand,
        measured=lambda: _page("lamp", 1.5).hand_w_m2,
        # As above.
        tolerance=1e-9,
        sources=(_RADIANT, _REFLECTOR, _R125, _RADIANCE, _ETENDUE, _COATING),
        derived=True,
        setting=_setting("lamp", 1.5),
    ),
    Case(
        key="focus",
        unit="W/m²",
        # 0.9 · 2983 · π · 0.0625²/(0.0625² + 1²) = 32.8 W/m².
        expected=_focus_light_hand,
        measured=lambda: _page("lamp", 1.0).hand_w_m2,
        # As above.
        tolerance=1e-9,
        sources=(_EQUATION, _MAGNIFICATION, _RADIANCE, _ETENDUE),
        derived=True,
        setting=_setting("lamp", 1.0),
    ),
    Case(
        key="sun_limit",
        unit="W/m²",
        # The source's 48.5 MW/m² for a perfect mirror; the page's reflects 90 %.
        expected=lambda: _R * _LIMIT_W_M2,
        measured=lambda: _page("sun", 1.0).ceiling_w_m2,
        # The source rounds to three digits, half a unit there is 0.1 %; the
        # page's sun, the nominal radius at one au, is 0.5329° across, the
        # source's (from its 15.4 MW/(m²·sr)) a hair wider: 0.10 % apart.
        tolerance=2e-3,
        sources=(_SUN_LIMIT, _ETENDUE, _SOLAR_RADIUS, _AU),
        setting=_setting("sun", 1.0),
    ),
    Case(
        key="card",
        unit="°C",
        # (293.15⁴ + 1163/(2σ))^¼ = 364.45 K: 91.3 °C.
        expected=_card_hand,
        measured=lambda: _page("lamp", 1.5).card_c,
        # As above.
        tolerance=1e-9,
        sources=(_STEFAN, _SIGMA),
        derived=True,
        setting=_setting("lamp", 1.5),
    ),
)
