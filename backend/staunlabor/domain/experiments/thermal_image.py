"""The heat picture: cups of the same hot water, as a heat camera sees them.

The exhibit is a heat camera and a table: a black-painted mug, a polished
steel mug, a white-painted mug and a glass, all filled with the same hot
water, and a visitor's hand held beside them. On the camera's screen the
painted mugs and the glass glow hot, the white one as hot as the black; the
steel mug, just as hot, looks hardly warmer than the room, and in it shines a
warm picture of the hand.

**Why.** A camera does not measure a temperature. It counts the light of the
long-wave infrared that reaches it, typically 8 to 14 µm, and shows the
temperature a black body would need to send that much: the apparent
temperature. A surface sends ``ε`` of a black body's light at its own
temperature (Planck's law, whose sum over all wavelengths is Stefan and
Boltzmann's ``σ·T⁴``), and, being opaque, reflects the rest, ``1 − ε``, of
what falls on it from the room, or from the hand in front of it. Paint of
either colour has ``ε`` near 0.9 in this light, polished steel near 0.075: it
is a mirror for the camera, and shows mostly the room and the hand.

**The model.** Each surface is grey within the band (one ``ε`` for every
wavelength of it), opaque and seen straight on; its light is
``ε·L(T) + (1 − ε)·L_U``, ``L(T)`` a black body's radiance summed over the
band and ``L_U`` that of what it mirrors. The room is a black body at its
temperature (a room's walls, everything at one temperature, are what a
cavity is). The hand is skin at its temperature, ``ε`` 0.98, mirroring the
room. ``L(T)`` is Planck's integral over the band, written as the share of
``σ·T⁴/π`` below each end, summed by its exponential series to the last
digit; the apparent temperature is the one whose ``L`` matches, found by
halving a bracket. The cups' walls are at the water's temperature, and so is
the water's surface in their mouths. Wien's peak, ``λ_max = b/T``, is the
root of ``x = 5·(1 − e^(−x))``, ``b = c₂/x``. The constants are the SI's
exact ``h``, ``c`` and ``k``; ``σ`` follows from them.

**The emissivities.** A published table's, Wikipedia's "Emissivity": paint,
"including white", 0.9; glass, smooth, 0.95; pure water 0.96; human skin
0.97 to 0.999, here 0.98. Polished stainless steel from Engineering
ToolBox's table, 0.075. Both tables give total emissivities, not the band's;
the model takes them for the band.

**What it leaves out.** How a real surface's ``ε`` changes with wavelength
and with the angle it is seen at (a cylinder seen at its edges reflects more);
whether a reflection is sharp or blurred (the share reflected is the same; a
painted mug spreads the hand over its face); the air between camera and cup,
which over a metre or two takes almost nothing; the wall of a cup, whose
outer face is a few degrees cooler than the water, the more so the worse it
conducts; the camera's own emissivity setting, here 1, as a camera shows a
scene before anybody tells it what the things in it are made of.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

#: Planck's constant, J·s; the speed of light, m/s; Boltzmann's constant, J/K:
#: the SI's exact values since 2019.
PLANCK_H = 6.62607015e-34
LIGHT_C = 299_792_458.0
BOLTZMANN_K = 1.380649e-23
#: Planck's radiation constants for radiance: ``c₁ = 2hc²`` (W·m²/sr) and
#: ``c₂ = hc/k`` (m·K).
C1 = 2 * PLANCK_H * LIGHT_C**2
C2 = PLANCK_H * LIGHT_C / BOLTZMANN_K
#: Stefan and Boltzmann's constant from Planck's, ``2π⁵k⁴/(15c²h³)``, W/(m²·K⁴).
SIGMA = 2 * math.pi**5 * BOLTZMANN_K**4 / (15 * LIGHT_C**2 * PLANCK_H**3)
#: 0 °C in kelvin.
ZERO_C = 273.15


def _wien_x() -> float:
    """The root of ``x = 5·(1 − e^(−x))`` beside naught, by the fixed point:
    each step shrinks the error some thirty times."""
    x = 5.0
    for _ in range(40):
        x = 5 * (1 - math.exp(-x))
    return x


#: Wien's peak in ``x = c₂/(λT)``, 4.965…, and his displacement constant
#: ``b = c₂/x``, m·K.
WIEN_X = _wien_x()
WIEN_B = C2 / WIEN_X

#: Emissivities: Wikipedia's "Emissivity", table of common surfaces ("Paint,
#: including white" 0.9, "Glass, smooth uncoated" 0.95, "Water, pure" 0.96,
#: "Skin, human" 0.97–0.999), and Engineering ToolBox's "Stainless Steel,
#: polished" 0.075.
PAINT = 0.9
STEEL_POLISHED = 0.075
GLASS = 0.95
WATER = 0.96
SKIN = 0.98

#: The longest page's ``λ·T`` the share's series is summed for: beyond it the
#: series would need ever more terms, and no band of a heat camera at any
#: temperature the page allows reaches there.
_MOST_LAMBDA_T = 0.06
#: The terms of the share's series run until ``e^(−n·x)`` is below ``e^(−42)``,
#: 6 · 10⁻¹⁹ of the first.
_SERIES_REACH = 42.0
#: The bracket the apparent temperature is found in, K, and how often it is halved.
_COLDEST_K = 100.0
_HOTTEST_K = 1000.0
_HALVINGS = 60


@dataclass(frozen=True)
class Band:
    """The wavelengths a camera sees, m: a long-wave camera's 8 to 14 µm."""

    low_m: float = 8e-6
    high_m: float = 14e-6

    def __post_init__(self) -> None:
        if not 1e-6 <= self.low_m < self.high_m <= 30e-6:
            raise ValueError("a camera's band lies between 1 and 30 µm, its short end first")


@dataclass(frozen=True)
class Cup:
    """A cup's face, by its emissivity in the camera's band."""

    emissivity: float

    def __post_init__(self) -> None:
        if not 0 < self.emissivity <= 1:
            raise ValueError("an emissivity lies above 0 and at most 1")


#: The table's cups, left to right: black paint, polished steel, white paint, glass.
CUPS: tuple[tuple[str, Cup], ...] = (
    ("black", Cup(PAINT)),
    ("metal", Cup(STEEL_POLISHED)),
    ("white", Cup(PAINT)),
    ("glass", Cup(GLASS)),
)


@dataclass(frozen=True)
class Scene:
    """The table as the camera finds it: the water's temperature (the cups'),
    the room's, the hand's, the skin's and the water surface's emissivity,
    and the camera's band."""

    water_c: float = 60.0
    room_c: float = 21.0
    hand_c: float = 34.0
    skin: float = SKIN
    water: float = WATER
    band: Band = field(default_factory=Band)

    def __post_init__(self) -> None:
        if not 0 <= self.water_c <= 100:
            raise ValueError("the water is 0 to 100 °C, liquid")
        if not 0 <= self.room_c <= 40:
            raise ValueError("the room is 0 to 40 °C")
        if not 20 <= self.hand_c <= 42:
            raise ValueError("a hand is 20 to 42 °C")
        if not (0 < self.skin <= 1 and 0 < self.water <= 1):
            raise ValueError("an emissivity lies above 0 and at most 1")


def kelvin(c: float) -> float:
    return c + ZERO_C


def spectral_radiance(wavelength_m: float, t_k: float) -> float:
    """Planck's law, a black body's radiance per metre of wavelength,
    W/(m²·sr·m): ``c₁/λ⁵ · 1/(e^(c₂/(λT)) − 1)``."""
    if wavelength_m <= 0 or t_k <= 0:
        raise ValueError("a wavelength and a temperature above naught")
    return C1 / wavelength_m**5 / math.expm1(C2 / (wavelength_m * t_k))


def below_share(wavelength_m: float, t_k: float) -> float:
    """The share of a black body's light at wavelengths shorter than
    ``wavelength_m``: Planck's integral from naught over ``σT⁴/π``, by its
    series ``(15/π⁴)·Σ e^(−nx)·(x³/n + 3x²/n² + 6x/n³ + 6/n⁴)``,
    ``x = c₂/(λT)``."""
    if wavelength_m <= 0 or t_k <= 0:
        raise ValueError("a wavelength and a temperature above naught")
    if wavelength_m * t_k > _MOST_LAMBDA_T:
        raise ValueError("so far in the long waves the series is not summed")
    x = C2 / (wavelength_m * t_k)
    total = 0.0
    for n in range(1, math.ceil(_SERIES_REACH / x) + 1):
        total += math.exp(-n * x) * (x**3 / n + 3 * x**2 / n**2 + 6 * x / n**3 + 6 / n**4)
    return 15 / math.pi**4 * total


def band_share(t_k: float, band: Band) -> float:
    """The share of a black body's light that falls in the camera's band."""
    return below_share(band.high_m, t_k) - below_share(band.low_m, t_k)


def band_radiance(t_k: float, band: Band) -> float:
    """A black body's radiance summed over the band, W/(m²·sr)."""
    return SIGMA * t_k**4 / math.pi * band_share(t_k, band)


def exitance_w_m2(t_k: float, emissivity: float = 1.0) -> float:
    """What a surface sends out over all wavelengths, W/m²: ``ε·σ·T⁴``."""
    if not 0 <= emissivity <= 1:
        raise ValueError("an emissivity lies from 0 to 1")
    return emissivity * SIGMA * t_k**4


def peak_m(t_k: float) -> float:
    """Where a black body's light per wavelength is brightest, m: ``b/T``."""
    if t_k <= 0:
        raise ValueError("a temperature above naught")
    return WIEN_B / t_k


def apparent_k(radiance: float, band: Band) -> float:
    """The temperature a black body would need to send ``radiance`` in the
    band, K: the bracket of 100 to 1000 K halved sixty times."""
    lo, hi = _COLDEST_K, _HOTTEST_K
    if not band_radiance(lo, band) <= radiance <= band_radiance(hi, band):
        raise ValueError("that much light needs a body below 100 K or above 1000 K")
    for _ in range(_HALVINGS):
        mid = (lo + hi) / 2
        if band_radiance(mid, band) < radiance:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def room_radiance(scene: Scene) -> float:
    """The room's light in the band, W/(m²·sr): a black body at its temperature."""
    return band_radiance(kelvin(scene.room_c), scene.band)


def hand_radiance(scene: Scene) -> float:
    """The hand's light in the band, W/(m²·sr): the skin's own, and the room's
    it reflects."""
    own = band_radiance(kelvin(scene.hand_c), scene.band)
    return scene.skin * own + (1 - scene.skin) * room_radiance(scene)


def seen_radiance(scene: Scene, emissivity: float, true_c: float, mirrored: str = "room") -> float:
    """The light a surface at ``true_c`` sends to the camera, W/(m²·sr):
    ``ε·L(T) + (1 − ε)·L_U``, ``L_U`` the room's or the hand's, whichever it
    mirrors there."""
    if not 0 <= emissivity <= 1:
        raise ValueError("an emissivity lies from 0 to 1")
    if mirrored == "room":
        before = room_radiance(scene)
    elif mirrored == "hand":
        before = hand_radiance(scene)
    else:
        raise ValueError("a surface mirrors the room or the hand")
    own = band_radiance(kelvin(true_c), scene.band)
    return emissivity * own + (1 - emissivity) * before


def apparent_c(scene: Scene, emissivity: float, true_c: float, mirrored: str = "room") -> float:
    """The temperature the camera shows for a surface at ``true_c``, °C."""
    return apparent_k(seen_radiance(scene, emissivity, true_c, mirrored), scene.band) - ZERO_C


@dataclass(frozen=True)
class Reading:
    """A cup as the camera reads it: its emissivity, the temperature it has,
    the one the camera shows, and the one where the hand is mirrored in it."""

    emissivity: float
    true_c: float
    apparent_c: float
    mirror_c: float


def reading(scene: Scene, cup: Cup) -> Reading:
    return Reading(
        emissivity=cup.emissivity,
        true_c=scene.water_c,
        apparent_c=apparent_c(scene, cup.emissivity, scene.water_c),
        mirror_c=apparent_c(scene, cup.emissivity, scene.water_c, "hand"),
    )


@dataclass(frozen=True)
class ThermalFigures:
    """What the page states of a scene: every cup (in :data:`CUPS`' order),
    the water's surface and the hand as the camera shows them, where the
    water's, the hand's and the room's light is brightest, the hand's share
    of its light in the band, and what the hand sends out over all
    wavelengths."""

    cups: tuple[Reading, ...]
    surface_seen_c: float
    hand_seen_c: float
    water_peak_m: float
    hand_peak_m: float
    room_peak_m: float
    hand_share: float
    hand_exitance_w_m2: float


def figures(scene: Scene) -> ThermalFigures:
    hand_k = kelvin(scene.hand_c)
    return ThermalFigures(
        cups=tuple(reading(scene, cup) for _, cup in CUPS),
        surface_seen_c=apparent_c(scene, scene.water, scene.water_c),
        hand_seen_c=apparent_c(scene, scene.skin, scene.hand_c),
        water_peak_m=peak_m(kelvin(scene.water_c)),
        hand_peak_m=peak_m(hand_k),
        room_peak_m=peak_m(kelvin(scene.room_c)),
        hand_share=band_share(hand_k, scene.band),
        hand_exitance_w_m2=exitance_w_m2(hand_k, scene.skin),
    )
