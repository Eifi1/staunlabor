"""Why glowing things turn red and then white, and never green (the page ``glow``):
a body that only shines because it is hot, the light it sends, and the colour the
eye makes of it.

**What is measured.** Every body sends light of all wavelengths; how much of each
depends on its temperature alone, if it swallows all light that falls on it (a small
hole in an oven does, nearly). The curve has one hill, which moves to shorter waves
as it gets hotter: Lummer and Pringsheim measured ``λ_max·T = 2940`` µm·K in 1900,
2897.8 today. Almost every solid begins to glow at about 798 K (Draper 1847).

**The old account** (:func:`old_radiance`; Rayleigh 1900, with its constant Rayleigh
and Jeans 1905): every vibration of the light holds the same energy, ``k·T``, and
short waves have room for ever more vibrations: ``2ckT/λ⁴``. It is right for long
waves. In the visible it says that a body at room temperature shines more than the
sun's surface, and in all it shines without end: the "ultraviolet catastrophe", so
named by Ehrenfest in 1911.

**Planck's** (:func:`radiance`; found on 19 October 1900 as a formula that fitted
the measurements, derived that December): a vibration takes energy only in portions
of ``h·f``. Where a portion costs many ``k·T`` it is hardly ever paid: the vibration
holds only the share ``x/(e^x − 1)`` of ``k·T``, ``x = h·c/(λkT)``
(:func:`shared_out`). Blue portions are bigger than red ones, so blue comes last.
Planck had not set out from the catastrophe, and did not yet think that light itself
came in portions; the page says so.

**The colour** (:func:`tristimulus_of`, :mod:`colour`). The spectrum is weighted by the
CIE's standard observer and shown against the screen's white, daylight of some
6500 K. Of light at 650, 550 and 450 nm red leads up to about 4850 K and blue from
about 5840 K; in between green is the strongest of the three, but then the other two
have at least four fifths of it, and the sum is white. That is the page's answer.

**How much of it one sees** (:func:`visible_share`, :func:`figures`). The part between
380 and 750 nm, and the lumens a watt: 683 for the eye's best green light, weighted
by its sensitivity ``ȳ`` over all the light sent.

**What it leaves out.** Real surfaces: polished metal sends less than a black body, at
some wavelengths more so than at others. The eye: it gets used to a light and then
calls it white, so a smith's "white heat" begins near 1315 °C, where the picture is
still orange; very faint light it sees without colour. The stars' own spectra: Sirius'
lines and its hydrogen bend its curve, so a star has the colour of its temperature only
roughly. And the screen, which cannot show a red as pure as a dull glow's.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments.thermal_image import (
    BOLTZMANN_K,
    C2,
    LIGHT_C,
    below_share,
    exitance_w_m2,
    peak_m,
    spectral_radiance,
)

#: The page's three lights: red, green and blue, nm.
RED_NM, GREEN_NM, BLUE_NM = 650.0, 550.0, 450.0
#: What counts as visible (Wikipedia, "Luminous efficacy": some 380 to 750 nm).
VISIBLE_FROM_NM, VISIBLE_TO_NM = 380.0, 750.0
#: Almost all solids glow visibly from here on, K (Draper 1847).
DRAPER_K = 798.0
#: Lumens a watt of green light at 555 nm, the eye's best (the SI's 683, for air).
MOST_LM_W = 683.002

#: The page's bodies, K: the skin at 34 °C, a smith's cherry-red steel (827 °C), a
#: bulb's filament, the sun (its effective temperature) and Sirius A.
BODIES: dict[str, float] = {"you": 307.15, "steel": 1100.0, "bulb": 2700.0, "sun": 5772.0, "sirius": 9845.0}

#: The least and the most the engine takes, K.
LEAST_K, MOST_K = 250.0, 20_000.0

#: Where the page's words change: called white where the weakest of the three lights
#: has at least this share of the strongest; red where red is this many times blue.
WHITE_FROM = 0.8
RED_FROM = 300.0

Stage = Literal["old", "cold", "red", "warm", "white", "blue"]


@dataclass(frozen=True)
class Glow:
    #: T: the body's temperature.
    temperature_k: float = BODIES["steel"]
    #: Planck's account, or the old one without portions.
    law: Literal["planck", "old"] = "planck"

    def __post_init__(self) -> None:
        if not LEAST_K <= self.temperature_k <= MOST_K:
            raise ValueError(f"the body is {LEAST_K:g} to {MOST_K:g} K hot")
        if self.law not in ("planck", "old"):
            raise ValueError("the light follows Planck's law or the old one")


def old_radiance(wavelength_m: float, t_k: float) -> float:
    """``2ckT/λ⁴``: Rayleigh and Jeans' light per metre of wavelength, W/(m²·sr·m)."""
    return 2 * LIGHT_C * BOLTZMANN_K * t_k / wavelength_m**4


def portion(nm: float, t_k: float) -> float:
    """``x = h·c/(λkT)``: one portion of this light, counted in ``k·T``."""
    return C2 / (nm * 1e-9 * t_k)


def shared_out(nm: float, t_k: float) -> float:
    """``x/(e^x − 1)``: the share of the old ``k·T`` a vibration holds if it takes
    energy only in whole portions; Planck's light over the old account's."""
    x = portion(nm, t_k)
    return x / math.expm1(x)


def radiance(glow: Glow, nm: float) -> float:
    """The light at ``nm`` by the law set, W/(m²·sr·m)."""
    account = spectral_radiance if glow.law == "planck" else old_radiance
    return account(nm * 1e-9, glow.temperature_k)


def levels(glow: Glow) -> tuple[float, float, float]:
    """Red, green and blue light, the strongest of the three taken as 1."""
    red, green, blue = (radiance(glow, nm) for nm in (RED_NM, GREEN_NM, BLUE_NM))
    top = max(red, green, blue)
    return red / top, green / top, blue / top


def tristimulus_of(glow: Glow) -> tuple[float, float, float]:
    """``X, Y, Z``: the light weighted by the standard observer and summed over
    380 to 780 nm, W/(m²·sr)."""
    x, y, z = colour.tristimulus([radiance(glow, nm) * 1e-9 for nm in colour.WAVELENGTHS_NM])
    return x, y, z


def screen(glow: Glow) -> tuple[float, float, float]:
    """The colour on the screen, its strongest channel full, 0 to 1 and encoded."""
    rgb = colour.linear_rgb(tristimulus_of(glow))
    top = max(rgb)
    r, g, b = colour.on_screen([c / top for c in rgb])
    return r, g, b


def visible_share(t_k: float) -> float:
    """The share of all the light sent that lies between 380 and 750 nm (Planck)."""
    return below_share(VISIBLE_TO_NM * 1e-9, t_k) - below_share(VISIBLE_FROM_NM * 1e-9, t_k)


def visible_w(glow: Glow) -> float:
    """The visible light a square metre sends straight ahead, W/(m²·sr): Planck's
    share of ``σT⁴/π``, or the old law summed, ``(2ckT/3)·(1/λ₁³ − 1/λ₂³)``."""
    t_k = glow.temperature_k
    if glow.law == "planck":
        return visible_share(t_k) * exitance_w_m2(t_k) / math.pi
    ends = (VISIBLE_FROM_NM * 1e-9) ** -3 - (VISIBLE_TO_NM * 1e-9) ** -3
    return 2 * LIGHT_C * BOLTZMANN_K * t_k / 3 * ends


def stage(glow: Glow) -> Stage:
    """What the page says of the light: which of the three leads, and how far."""
    if glow.law == "old":
        return "old"
    if glow.temperature_k < DRAPER_K:
        return "cold"
    red, green, blue = levels(glow)
    if min(red, green, blue) >= WHITE_FROM:
        return "white"
    if blue > red:
        return "blue"
    return "red" if red / blue >= RED_FROM else "warm"


@dataclass(frozen=True)
class GlowFigures:
    stage: Stage
    #: Where the light per wavelength is strongest; none by the old account, which
    #: rises without end.
    peak_nm: float | None
    #: The three lights, the strongest 1.
    red: float
    green: float
    blue: float
    #: One portion of red and of blue light, in k·T.
    red_portion: float
    blue_portion: float
    #: σT⁴, the visible share of it and the lumens a watt; none by the old account,
    #: whose sum has no end.
    exitance_w_m2: float | None
    visible_share: float | None
    efficacy_lm_w: float | None
    #: The visible light, the sun's surface taken as 1, and how bright it looks, cd/m².
    of_the_sun: float
    luminance_cd_m2: float
    #: The colour in the CIE's chart.
    x: float
    y: float


def figures(glow: Glow) -> GlowFigures:
    """The page's numbers for ``glow``."""
    t_k = glow.temperature_k
    red, green, blue = levels(glow)
    x, y, z = tristimulus_of(glow)
    old = glow.law == "old"
    sent = exitance_w_m2(t_k)
    return GlowFigures(
        stage=stage(glow),
        peak_nm=None if old else peak_m(t_k) * 1e9,
        red=red,
        green=green,
        blue=blue,
        red_portion=portion(RED_NM, t_k),
        blue_portion=portion(BLUE_NM, t_k),
        exitance_w_m2=None if old else sent,
        visible_share=None if old else visible_share(t_k),
        efficacy_lm_w=None if old else MOST_LM_W * y * math.pi / sent,
        of_the_sun=visible_w(glow) / visible_w(Glow(BODIES["sun"])),
        luminance_cd_m2=MOST_LM_W * y,
        x=x / (x + y + z),
        y=y / (x + y + z),
    )
