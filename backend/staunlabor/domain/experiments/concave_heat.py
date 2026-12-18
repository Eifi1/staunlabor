"""The mirror's hot spot: a concave mirror gathers a heat lamp's light into a
spot in front of it, and where that spot lies.

The exhibit is a large concave mirror with heat lamps before it. Somewhere in
front of the mirror a hand feels a hot spot, though the lamps are metres away.
The common guess is the focus, where the sun's light would gather; for a lamp
at a finite distance the spot is the lamp's image, further out.

**The image** (:func:`image_m`, :func:`spot_m`). The Gaussian mirror equation,
``1/g + 1/b = 1/f`` (Wikipedia's "Curved mirror", object distance ``d_o = g``,
image distance ``d_i = b``, both positive in front of the mirror), and the
magnification ``m = −b/g``: the lamp's face, ``s`` across, is imaged ``s·b/g``
across and upside down. Written with the image's vergence ``κ = 1/f − 1/g``:
a real image, ``b = 1/κ``, only while the lamp stands beyond the focus
(``κ > 0``); with the lamp at the focus or inside it, there is none in front of
the mirror. The mirror is ideal and thin, every ray from a point of the lamp
meeting again in its image (paraxial: a sphere's aberration left out).

**The lamp** (:class:`Lamp`, :func:`lamp_radiance`). A heat lamp of the common
kind is an incandescent bulb with an inner reflector, often 250 W in a face of
125 mm (Wikipedia's "Infrared heater"; Philips' IR250R R125). Of its input it
radiates 92 % (Philips' table for short-wave infrared lamps, 6 % of it
visible); its reflector sends the back half forward, so in front it shines
twice as strongly as a bare bulb ("two times the level of the equivalent clear
lamp"): the intensity on its axis ``I = 2·η·P/(4π)``. Its face is taken as
evenly bright, so its radiance is ``L = I/A``, ``A = π·s²/4`` (radiance: the
flux per solid angle per projected area, Wikipedia's "Radiance"). Derived from
the brochure's two figures; the page says so.

**The glow seen from the hand** (:func:`lit_radius_m`, :func:`irradiance_w_m2`).
A point ``z`` in front of the mirror, on the line from the mirror's middle
through the image, sees the mirror; a point of the mirror at ``ρ`` from its
middle shows the lamp if the ray from it through the hand, followed back,
passes through the lamp's image: ``ρ·|1 − κ·z| ≤ β·z``, ``β = s/(2g)`` the
lamp's half-angle seen from the mirror. So a disc of radius
``ρ_lit = min(a, β·z/|1 − κ·z|)`` glows, ``a`` the mirror's radius; the rest
shows the dark room. The radiance is kept along every ray (Wikipedia's
"Etendue": an ideal optical system conserves the étendue and the flux, so the
radiance, ``L = ∂Φ/∂G``), less what the mirror absorbs, ``R`` its
reflectance; and a disc of radiance ``L`` seen under the half-angle ``θ``
gives ``E = L·π·sin²θ`` (the étendue of a cone, ``dG = π·dS·sin²θ``). So at the
hand ``E = R·L·π·ρ_lit²/(ρ_lit² + z²)``. Near the image the whole mirror
glows: from ``z₁ = a/(β + a·κ)`` to ``z₂ = a/(a·κ − β)`` (:func:`hot_zone_m`);
the hottest point is its near end ``z₁``, where the glowing mirror looks
largest. Outside that zone ``E = R·L·π·β²/(β² + (1 − κ·z)²)``; in the focus,
``1 − κ·f = f/g``, which makes it ``R·L·π·(s/2)²/((s/2)² + f²)`` wherever the
lamp stands (while its face is narrower than the mirror): as if the lamp stood
a focal length from the hand. No mirror makes a spot hotter than ``R·π·L`` (:func:`ceiling_w_m2`,
the glow filling half the sky; the brightness theorem of the same article).

**The sun** (:func:`sun_light`). Direct sunlight at the ground, the sun in the
zenith, 1050 W/m² (Wikipedia's "Sunlight"), from a disc of the nominal solar
radius 695 700 km at one astronomical unit, 149 597 870 700 m: its radiance
1050 W/m² over the disc's solid angle ``Ω = 2π·(1 − cos α)``, ``sin α = R☉/au``,
15.45 MW/(m²·sr), and ``π·L`` = 48.55 MW/m² (the article: 15.4 and 48.5).

**The black card** (:func:`card_k`). How hot a thin black card held in the
light would get if only its own glow cooled it, from both faces, in a room at
20 °C: ``2σ·(T⁴ − T_room⁴) = E`` (Stefan–Boltzmann, ``M = σT⁴``; derived). An
upper bound: the air cools a real card more.

**The skin** (:data:`SKIN_W_M2`). The table of radiant heat's effects in
Wikipedia's "Thermal radiation" (from NFPA 921): 2.5 kW/m² burns after
prolonged exposure, 4.5 blisters after 30 s, 6.4 after 18 s, 10.4 pain after
3 s, 16 sudden pain.

**The exhibit's mirror and lamp.** A mirror 1.2 m across with a focal length
of 1 m and 90 % reflectance (assumed: aluminium reflects 85 to 90 % of visible
light, Wikipedia's "Mirror"), a 250 W lamp with a 125 mm face 3 m before it:
the image 1.5 m out, 6.25 cm across; the whole mirror glows from 1.43 to
1.58 m, 1269 W/m² at 1.43 m, a little more than the noon sun; in the focus,
32.8 W/m².

**What it leaves out.** The mirror's sphere (its aberration blurs the image);
the lamp's real beam, uneven over its face, and the red glass's own glow; the
lamp's and the hand's shadows on the mirror (the lamp hangs beside the axis);
what the skin absorbs of near infrared; the air; how fast the hand warms.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: σ, CODATA 2022, W/(m²·K⁴); the room the card stands in, K.
SIGMA = 5.670374419e-8
ROOM_K = 293.15
CELSIUS_K = 273.15

#: Philips' short-wave infrared lamps: the share of the input radiated, the
#: share of that visible, and what the inner reflector does in front.
RADIANT_SHARE = 0.92
VISIBLE_SHARE = 0.06
REFLECTOR_GAIN = 2.0

#: The sun: direct sunlight at the ground, W/m²; the nominal solar radius and
#: the astronomical unit, m.
SUN_W_M2 = 1050.0
SUN_RADIUS_M = 6.957e8
AU_M = 1.495978707e11

#: The table's lines for skin, W/m²: burns after prolonged exposure, blisters
#: after 30 s and 18 s, pain after 3 s, sudden pain.
SKIN_W_M2 = (2500.0, 4500.0, 6400.0, 10400.0, 16000.0)

#: The page's start: the lamp, the hand in the focus; the page's ranges.
START_SOURCE = "lamp"
START_HAND_M = 1.0
NEAREST_HAND_M = 0.1
FARTHEST_HAND_M = 6.0
NEAREST_LAMP_M = 0.3
FARTHEST_LAMP_M = 6.0


@dataclass(frozen=True)
class Mirror:
    #: 2a: across its rim.
    diameter_m: float = 1.2
    #: f: half its radius of curvature.
    focal_m: float = 1.0
    #: R: the share of the light it reflects.
    reflectance: float = 0.9

    def __post_init__(self) -> None:
        if not (math.isfinite(self.focal_m) and 0.2 <= self.focal_m <= 5):
            raise ValueError("the focal length is 0.2 to 5 m")
        if not (math.isfinite(self.diameter_m) and 0.1 <= self.diameter_m <= 2 * self.focal_m):
            raise ValueError("the mirror is 0.1 m across, and at most twice its focal length")
        if not (math.isfinite(self.reflectance) and 0 < self.reflectance <= 1):
            raise ValueError("a mirror reflects more than nothing and at most everything")


@dataclass(frozen=True)
class Lamp:
    #: P: its electric power.
    power_w: float = 250.0
    #: s: across its face.
    face_m: float = 0.125
    #: g: its distance from the mirror.
    distance_m: float = 3.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.power_w) and 10 <= self.power_w <= 2000):
            raise ValueError("a heat lamp takes 10 to 2000 W")
        if not (math.isfinite(self.face_m) and 0.01 <= self.face_m <= 0.5):
            raise ValueError("a lamp's face is 1 to 50 cm across")
        if not (math.isfinite(self.distance_m) and self.face_m <= self.distance_m <= 1000):
            raise ValueError("the lamp stands at least its face's width and at most 1 km from the mirror")


@dataclass(frozen=True)
class Light:
    #: L: the source's radiance, W/(m²·sr).
    radiance_w_m2_sr: float
    #: β: its radius over its distance, the half-angle it is seen under.
    half_angle: float
    #: g: its distance from the mirror.
    distance_m: float


def _hand(z_m: float) -> None:
    if not (math.isfinite(z_m) and 0 < z_m <= 100):
        raise ValueError("the hand is in front of the mirror, at most 100 m")


def _power(e_w_m2: float) -> None:
    if not (math.isfinite(e_w_m2) and e_w_m2 >= 0):
        raise ValueError("an irradiance is naught or more")


def vergence(focal_m: float, distance_m: float) -> float:
    """``κ = 1/f − 1/g``, 1/m: the reflected light's convergence; its image
    ``1/κ`` in front of the mirror while it is positive."""
    return 1 / focal_m - 1 / distance_m


def image_m(focal_m: float, distance_m: float) -> float | None:
    """``b`` from ``1/g + 1/b = 1/f``: the lamp's image in front of the mirror;
    none with the lamp at the focus or inside it."""
    k = vergence(focal_m, distance_m)
    return 1 / k if k > 0 else None


def lamp_intensity_w_sr(lamp: Lamp) -> float:
    """``I = 2·η·P/(4π)``: the lamp's intensity on its axis, its reflector
    doubling a bare bulb's."""
    return REFLECTOR_GAIN * RADIANT_SHARE * lamp.power_w / (4 * math.pi)


def lamp_radiance(lamp: Lamp) -> float:
    """``L = I/A``: the face's radiance, the face taken as evenly bright."""
    return lamp_intensity_w_sr(lamp) / (math.pi * lamp.face_m**2 / 4)


def lamp_light(lamp: Lamp) -> Light:
    return Light(lamp_radiance(lamp), lamp.face_m / 2 / lamp.distance_m, lamp.distance_m)


def sun_solid_angle_sr() -> float:
    """``Ω = 2π·(1 − cos α)``, ``sin α = R☉/au``: the sun's disc."""
    return 2 * math.pi * (1 - math.cos(math.asin(SUN_RADIUS_M / AU_M)))


def sun_light() -> Light:
    """The sun at noon: 1050 W/m² over its disc's solid angle, the disc half a degree across."""
    return Light(SUN_W_M2 / sun_solid_angle_sr(), SUN_RADIUS_M / AU_M, AU_M)


def spot_m(mirror: Mirror, light: Light) -> float | None:
    """``2β·b = s·b/g``: the image's diameter, the hot spot's size."""
    b = image_m(mirror.focal_m, light.distance_m)
    return None if b is None else 2 * light.half_angle * b


def lit_radius_m(mirror: Mirror, light: Light, z_m: float) -> float:
    """``ρ_lit = min(a, β·z/|1 − κ·z|)``: the disc of the mirror that glows with
    the lamp, seen from ``z`` metres in front of it."""
    _hand(z_m)
    a = mirror.diameter_m / 2
    off = abs(1 - vergence(mirror.focal_m, light.distance_m) * z_m)
    return a if light.half_angle * z_m >= a * off else light.half_angle * z_m / off


def irradiance_w_m2(mirror: Mirror, light: Light, z_m: float) -> float:
    """``E = R·L·π·ρ²/(ρ² + z²)``: what the mirror sends onto a hand ``z`` metres
    in front of it, facing it."""
    rho = lit_radius_m(mirror, light, z_m)
    return mirror.reflectance * light.radiance_w_m2_sr * math.pi * rho * rho / (rho * rho + z_m * z_m)


def hot_zone_m(mirror: Mirror, light: Light) -> tuple[float, float | None] | None:
    """``(z₁, z₂)``: where the whole mirror glows, ``z₁ = a/(β + a·κ)``,
    ``z₂ = a/(a·κ − β)``; ``z₂`` none where it glows all the way out, the zone
    none without a real image."""
    a, beta = mirror.diameter_m / 2, light.half_angle
    k = vergence(mirror.focal_m, light.distance_m)
    if k <= 0:
        return None
    return a / (beta + a * k), (a / (a * k - beta) if a * k > beta else None)


def hottest_m(mirror: Mirror, light: Light) -> float | None:
    """``z₁``: the near end of the zone where the whole mirror glows, the
    hottest point in front of the mirror; none without a real image."""
    zone = hot_zone_m(mirror, light)
    return None if zone is None else zone[0]


def ceiling_w_m2(mirror: Mirror, light: Light) -> float:
    """``R·π·L``: the most any mirror of this reflectance can send, its glow
    filling half the sky."""
    return mirror.reflectance * math.pi * light.radiance_w_m2_sr


def equivalent_m(lamp: Lamp, e_w_m2: float) -> float | None:
    """``d = √(I/E)``: how close to the lamp's face, straight in front of it, the
    lamp alone gives ``E``; none in the dark."""
    _power(e_w_m2)
    return math.sqrt(lamp_intensity_w_sr(lamp) / e_w_m2) if e_w_m2 > 0 else None


def card_k(e_w_m2: float) -> float:
    """``T = (T_room⁴ + E/(2σ))^¼``: a thin black card in the light, cooled only by
    its own glow from both faces."""
    _power(e_w_m2)
    return (ROOM_K**4 + e_w_m2 / (2 * SIGMA)) ** 0.25


def skin_level(e_w_m2: float) -> int:
    """How many of the table's lines for skin ``E`` reaches: 0 below 2.5 kW/m², 5 from 16."""
    _power(e_w_m2)
    return sum(1 for line in SKIN_W_M2 if e_w_m2 >= line)


@dataclass(frozen=True)
class HotspotFigures:
    #: b, the image's diameter and b/g; none without a real image.
    image_m: float | None
    spot_m: float | None
    magnification: float | None
    #: The zone where the whole mirror glows, z₁ to z₂, and what z₁ gets.
    hottest_m: float | None
    zone_far_m: float | None
    hottest_w_m2: float | None
    #: E at the image and in the focus.
    image_w_m2: float | None
    focus_w_m2: float
    #: E at the hand, the share of the mirror glowing from there, the table's lines reached.
    hand_w_m2: float
    lit: float
    level: int
    #: E at the hand over the noon sun's.
    suns: float
    #: L and R·π·L.
    radiance_w_m2_sr: float
    ceiling_w_m2: float
    #: The lamp's own distance for the same E (none for the sun, or in the dark).
    equivalent_m: float | None
    #: The black card at the hand and at the hottest point, °C.
    card_c: float
    hottest_card_c: float | None


def figures(mirror: Mirror, lamp: Lamp, source: str, hand_m: float) -> HotspotFigures:
    """The page's numbers: ``lamp`` before ``mirror``, or the sun, the hand ``hand_m`` out."""
    if source not in ("lamp", "sun"):
        raise ValueError("the light is the lamp's or the sun's")
    light = lamp_light(lamp) if source == "lamp" else sun_light()
    b = image_m(mirror.focal_m, light.distance_m)
    zone = hot_zone_m(mirror, light)
    e = irradiance_w_m2(mirror, light, hand_m)
    hot = None if zone is None else irradiance_w_m2(mirror, light, zone[0])
    a = mirror.diameter_m / 2
    return HotspotFigures(
        image_m=b,
        spot_m=spot_m(mirror, light),
        magnification=None if b is None else b / light.distance_m,
        hottest_m=None if zone is None else zone[0],
        zone_far_m=None if zone is None else zone[1],
        hottest_w_m2=hot,
        image_w_m2=None if b is None else irradiance_w_m2(mirror, light, b),
        focus_w_m2=irradiance_w_m2(mirror, light, mirror.focal_m),
        hand_w_m2=e,
        lit=(lit_radius_m(mirror, light, hand_m) / a) ** 2,
        level=skin_level(e),
        suns=e / SUN_W_M2,
        radiance_w_m2_sr=light.radiance_w_m2_sr,
        ceiling_w_m2=ceiling_w_m2(mirror, light),
        equivalent_m=equivalent_m(lamp, e) if source == "lamp" else None,
        card_c=card_k(e) - CELSIUS_K,
        hottest_card_c=None if hot is None else card_k(hot) - CELSIUS_K,
    )
