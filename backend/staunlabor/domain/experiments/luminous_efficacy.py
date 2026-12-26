"""Bright on little power (the page ``lumens``): how much light the eye gets out of a watt.

**Lumens.** The eye does not count watts. A watt of green light at 555 nm is worth 683 lumens to it, a watt of blue at
450 nm 26, a watt of infrared none (BIPM, "Principles governing photometry"; the CIE's eye of 1931, :mod:`colour`). So the
lumens a lamp gives for a watt are

    683 · (the lamp's light, each wavelength weighted by the eye) / (the power it takes).

**Three lamps.** A *glowing wire* turns all its power into radiation, but Planck's law spreads that over a broad hill most
of which lies in the infrared (:mod:`blackbody_glow`, the page ``glow``). A *light-emitting diode* sends nearly nothing the
eye does not see; its spectrum is the CIE's typical warm white one, LED-B1 (CIE 015:2018), and what does not become light
stays in the lamp as heat: that share is the reader's to set. *One single colour* with nothing lost shows the eye alone,
and at 555 nm the most there is.

**What it leaves out.** The wire is a black body here. Real tungsten sends more of its radiation in the visible: Murphy
(arXiv:1309.7039) has it at 15 lm/W already near 2500 K, where a black body needs 2800. Against that, the gas in the bulb
carries some heat off. A real 60 W bulb with light of 2700 K gives 14.3 lm/W, the wire here 12.4. The eye is the average
one in bright light; the glass, a lampshade and the ageing of a lamp are not here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import blackbody_glow, colour
from staunlabor.domain.experiments.thermal_image import below_share, exitance_w_m2, peak_m, spectral_radiance

Kind = Literal["wire", "led", "line"]

#: How hot the wire may be set, K; how much of the power a diode may turn into light; the single colour's wavelengths, nm.
WIRE_K = (1500.0, 8000.0)
LIGHT_SHARE = (0.05, 1.0)
LINE_NM = (420.0, 680.0)
#: Tungsten, the metal with the highest melting point, melts here, K (Wikipedia, "Incandescent light bulb").
MELTS_K = 3695.0
#: As much light as a 60 W bulb gives, lm: the page's yardstick (the lamps compared in Wikipedia's "LED lamp").
WANTED_LM = 800.0

#: The CIE's typical warm white diode, LED-B1, 380 to 780 nm every 5 nm (CIE 015:2018, table 12, as the colour-science
#: library carries it); only the shape counts.
LED_B1: tuple[float, ...] = (
    *(0.00, 0.01, 0.01, 0.02, 0.04, 0.07, 0.15, 0.28, 0.53, 0.92, 1.54, 2.52, 4.16, 6.39, 7.89, 7.57, 6.25, 5.16),
    *(4.37, 3.84, 3.70, 3.88, 4.26, 4.79, 5.41, 6.05, 6.70, 7.34, 7.98, 8.64, 9.31, 10.02, 10.76, 11.53, 12.38),
    *(13.28, 14.23, 15.20, 16.20, 17.19, 18.14, 19.02, 19.78, 20.38, 20.80, 21.00, 20.97, 20.71, 20.23, 19.56),
    *(18.76, 17.82, 16.78, 15.66, 14.49, 13.31, 12.15, 11.02, 9.95, 8.93, 7.98, 7.10, 6.30, 5.57, 4.89, 4.26, 3.72),
    *(3.25, 2.83, 2.47, 2.15, 1.87, 1.63, 1.42, 1.25, 1.10, 0.97, 0.86, 0.76, 0.68, 0.61),
)
#: Its samples up to 750 nm, where the page lets the visible end, as ``glow`` does.
_SEEN = colour.WAVELENGTHS_NM.index(int(blackbody_glow.VISIBLE_TO_NM)) + 1


@dataclass(frozen=True)
class Lamp:
    #: A glowing wire, a light-emitting diode, or one single colour.
    kind: Kind = "wire"
    #: How hot the wire is.
    temperature_k: float = 2700.0
    #: The share of its power the diode turns into light.
    light_share: float = 0.4
    #: The single colour's wavelength.
    wavelength_nm: float = 555.0

    def __post_init__(self) -> None:
        if self.kind not in ("wire", "led", "line"):
            raise ValueError("the lamp is a wire, a diode or one colour")
        if not WIRE_K[0] <= self.temperature_k <= WIRE_K[1]:
            raise ValueError("the wire is 1500 to 8000 K hot")
        if not LIGHT_SHARE[0] <= self.light_share <= LIGHT_SHARE[1]:
            raise ValueError("the diode turns 0.05 to 1 of its power into light")
        if not LINE_NM[0] <= self.wavelength_nm <= LINE_NM[1]:
            raise ValueError("the colour is 420 to 680 nm")


@dataclass(frozen=True)
class LampFigures:
    #: Lumens for a watt of electricity, and as a share of the most there is.
    lm_w: float
    of_most: float
    #: Lumens for a watt of what the lamp sends out, seen or not.
    lm_sent_w: float
    #: Where the power goes, together 1: infrared, visible, ultraviolet, and what never leaves the lamp as radiation.
    infrared: float
    visible: float
    ultraviolet: float
    kept: float
    #: The power that 800 lumens take, W.
    watts: float
    #: Where the wire sends most, nm; none for the others.
    peak_nm: float | None
    #: Whether a tungsten wire would have melted.
    melts: bool
    #: The light's colour on the screen, its strongest channel full.
    red: float
    green: float
    blue: float


def spectrum(lamp: Lamp, nm: float) -> float:
    """What the lamp sends at ``nm`` for each watt it takes, W per nm. A single colour has no width, so none is given."""
    if lamp.kind == "wire":
        t_k = lamp.temperature_k
        return math.pi * spectral_radiance(nm * 1e-9, t_k) * 1e-9 / exitance_w_m2(t_k)
    if lamp.kind == "led":
        at = (nm - colour.WAVELENGTHS_NM[0]) / colour.STEP_NM
        if not 0 <= at <= len(LED_B1) - 1:
            return 0.0
        low = min(int(at), len(LED_B1) - 2)
        value = LED_B1[low] + (at - low) * (LED_B1[low + 1] - LED_B1[low])
        return lamp.light_share * value / (sum(LED_B1) * colour.STEP_NM)
    return 0.0


def _eye_and_colour(lamp: Lamp) -> tuple[float, tuple[float, float, float]]:
    """The lumens for a watt the lamp takes, and its light's colour, the strongest channel full."""
    if lamp.kind == "line":
        xyz = colour.matching(lamp.wavelength_nm)
    else:
        xyz = colour.tristimulus([spectrum(lamp, nm) for nm in colour.WAVELENGTHS_NM])
    rgb = colour.linear_rgb(xyz)
    top = max(rgb)
    return blackbody_glow.MOST_LM_W * xyz[1], colour.on_screen([c / top for c in rgb])


def _split(lamp: Lamp) -> tuple[float, float, float]:
    """What the lamp sends out for a watt it takes: infrared, visible, ultraviolet."""
    if lamp.kind == "line":
        return 0.0, 1.0, 0.0
    if lamp.kind == "led":
        seen = lamp.light_share * sum(LED_B1[:_SEEN]) / sum(LED_B1)
        return lamp.light_share - seen, seen, 0.0
    visible = blackbody_glow.visible_share(lamp.temperature_k)
    ultraviolet = below_share(blackbody_glow.VISIBLE_FROM_NM * 1e-9, lamp.temperature_k)
    return 1 - visible - ultraviolet, visible, ultraviolet


def figures(lamp: Lamp) -> LampFigures:
    """The page's numbers for ``lamp``."""
    lm_w, (red, green, blue) = _eye_and_colour(lamp)
    infrared, visible, ultraviolet = _split(lamp)
    sent = lamp.light_share if lamp.kind == "led" else 1.0
    wire = lamp.kind == "wire"
    return LampFigures(
        lm_w=lm_w,
        of_most=lm_w / blackbody_glow.MOST_LM_W,
        lm_sent_w=lm_w / sent,
        infrared=infrared,
        visible=visible,
        ultraviolet=ultraviolet,
        kept=1 - sent,
        watts=WANTED_LM / lm_w,
        peak_nm=peak_m(lamp.temperature_k) * 1e9 if wire else None,
        melts=wire and lamp.temperature_k >= MELTS_K,
        red=red,
        green=green,
        blue=blue,
    )
