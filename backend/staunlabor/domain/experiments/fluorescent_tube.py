"""The tube that shines unseen (the page ``tubelight``): what becomes of the electricity in a fluorescent tube, from the
mercury's ultraviolet to the light its coat gives.

**The gas** (:data:`UV`, :data:`OWN_SHARE`). A. M. Srivastava and T. J. Sommerer, "Fluorescent Lamp Phosphors" (The Electrochemical
Society Interface, Summer 1998): about two thirds of the electric power leave the mercury as light of 254 nm, another 10 to 20 %
(here the middle, 15) as light of 185 nm; the visible mercury lines bring only a few percent of the lamp's light. For those the
page takes 1 % of the power, half at 435.8 and half at 546.1 nm: that share is chosen, so that the few percent come out. The
rest warms gas, electrodes and glass.

**The coat** (:func:`caught`, :func:`passed`). ``n`` layers of grains, laid at random, leave the share ``e^(-n)`` of the wall
uncovered: that much ultraviolet hits the glass and is lost there. Every layer keeps back a little of the visible light too, so
the light has a best thickness; the review puts it at about four grains (:data:`BEST_LAYERS`), and the loss per layer
(:data:`BACK_PER_LAYER`) is the one that puts it there.

**One quantum for one** (:data:`YIELD`). A caught quantum gives at most one visible one, whatever energy it brought; what is
left over stays in the coat as heat. The yield is 0.87 for all powders: in the review that is one green
powder's (Sr3Gd2Si6O18 with lead and manganese), comparable to the terbium greens'; it calls the red one's close to 1 and gives no
number for the blue one. That the 185 nm quanta do as well as the others is assumed, and does not hold for every powder: the same
green one loses 25 % "when exposed to the full mercury spectrum", which rules it out for lamps.

**The powders** (:data:`WHITE`, :data:`ALONE_NM`). The white coats send out what the CIE measured of typical fluorescent lamps with
three narrow bands (illuminants FL12, FL11 and FL10, CIE 015:2018, table 10.1, CC BY-SA 4.0): warm, neutral and cool. Those
tables have the mercury's visible lines in them, which are thus counted twice, some 3 % of the lumens. A powder alone is one line, at
the strongest line the review names. Lumens by the eye's sensitivity, :func:`staunlabor.domain.experiments.colour.matching`.

**What it leaves out.** Ultraviolet thrown back by the coat, light swallowed at the tube's ends, ageing, how the mercury's
pressure hangs on the tube's temperature, the ballast's loss, the flicker of the mains, and how the tube is started; the
page tells the last in words.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, get_args

from staunlabor.domain.experiments import colour

Coat = Literal["warm", "neutral", "cool", "red", "green", "blue"]
COATS: tuple[Coat, ...] = get_args(Coat)

#: ``h·c/e`` from the SI's exact values, eV·nm.
EV_NM = 6.62607015e-34 * 299_792_458.0 / 1.602176634e-19 * 1e9
#: Lumens a watt of light at the eye's best wavelength (the SI's 683, for air).
MOST_LM_W = 683.002

#: Mercury's two ultraviolet lines: the wavelength, nm, and the share of the electric power.
UV: tuple[tuple[float, float], ...] = ((253.7, 2 / 3), (184.45, 0.15))
#: Mercury's own visible light: its lines, nm, equally strong, and their share of the electric power together.
OWN_NM: tuple[float, ...] = (435.8, 546.1)
OWN_SHARE = 0.01
#: One powder alone: its strongest line, nm.
ALONE_NM: dict[str, float] = {"red": 611.0, "green": 543.0, "blue": 450.0}
#: Where the page draws the line between a blue and a green, and between a green and a red quantum, nm.
GREEN_FROM_NM, RED_FROM_NM = 500.0, 590.0


def _table(text: str) -> tuple[float, ...]:
    return tuple(float(word) for word in text.split())


#: The white lamps' light, power at :data:`colour.WAVELENGTHS_NM`: the CIE's FL12 (some 3000 K), FL11 (4000 K) and FL10 (5000 K).
WHITE: dict[str, tuple[float, ...]] = {
    "warm": _table(
        """
        0.96 0.64 0.4 0.33 1.19 12.48 1.12 0.94 1.08 1.37 1.78 29.05 7.9 2.65 2.71 2.65 2.49 2.33 2.1 1.91 3.01
        10.83 11.88 6.88 3.43 1.49 0.92 0.71 0.6 0.63 1.1 4.56 34.4 65.4 29.48 7.16 3.08 2.47 2.27 5.09 11.96
        15.32 14.27 11.86 9.28 12.31 68.53 53.02 14.67 14.38 14.71 6.46 2.57 2.75 4.18 3.44 2.81 2.42 1.64 1.36
        1.49 2.14 2.34 1.42 1.61 5.04 6.98 3.19 0.71 0.3 0.26 0.23 0.28 0.28 0.21 0.17 0.21 0.19 0.15 0.1 0.05
        """
    ),
    "neutral": _table(
        """
        0.91 0.63 0.46 0.37 1.29 12.68 1.59 1.79 2.46 3.33 4.49 33.94 12.13 6.95 7.19 7.12 6.72 6.13 5.46 4.79
        5.66 14.29 14.96 8.97 4.72 2.33 1.47 1.1 0.89 0.83 1.18 4.9 39.59 72.84 32.61 7.52 2.83 1.96 1.67 4.43
        11.28 14.76 12.73 9.74 7.33 9.72 55.27 42.58 13.18 13.16 12.26 5.11 2.07 2.34 3.58 3.01 2.48 2.14 1.54
        1.33 1.46 1.94 2 1.2 1.35 4.1 5.58 2.51 0.57 0.27 0.23 0.21 0.24 0.24 0.2 0.24 0.32 0.26 0.16 0.12 0.09
        """
    ),
    "cool": _table(
        """
        1.11 0.8 0.62 0.57 1.48 12.16 2.12 2.7 3.74 5.14 6.75 34.39 14.86 10.4 10.76 10.67 10.11 9.27 8.29 7.29
        7.91 16.64 16.73 10.44 5.94 3.34 2.35 1.88 1.59 1.47 1.8 5.71 40.98 73.69 33.61 8.24 3.38 2.47 2.14 4.86
        11.45 14.79 12.16 8.97 6.52 8.31 44.12 34.55 12.09 12.15 10.52 4.43 1.95 2.19 3.19 2.77 2.29 2 1.52 1.35
        1.47 1.79 1.74 1.02 1.14 3.32 4.49 2.05 0.49 0.24 0.21 0.21 0.24 0.24 0.21 0.17 0.21 0.22 0.17 0.12 0.09
        """
    ),
}
#: Visible quanta for a caught ultraviolet one.
YIELD = 0.87
#: The thickness that gives the most light, in layers of grains, and the visible light a layer keeps back for it:
#: ``(1 - e^(-n))·e^(-b·n)`` is greatest at ``n = ln(1 + 1/b)``.
BEST_LAYERS = 4.0
BACK_PER_LAYER = 1 / math.expm1(BEST_LAYERS)
#: Lumens a watt of a light bulb, by the same review.
BULB_LM_W = 15.0

#: What the page lets one set: the electric power, W, and the coat's layers.
POWER_W = (10.0, 60.0)
LAYERS = (0.0, 12.0)


@dataclass(frozen=True)
class Tube:
    """A tube that burns: its coat's colour and thickness, layers of grains, and the electric power, W."""

    coat: Coat = "neutral"
    layers: float = 4.0
    power_w: float = 40.0

    def __post_init__(self) -> None:
        if self.coat not in COATS:
            raise ValueError(f"the coat is one of {', '.join(COATS)}")
        for value, (low, high), says in (
            (self.layers, LAYERS, "the coat has 0 to 12 layers"),
            (self.power_w, POWER_W, "the tube takes 10 to 60 W"),
        ):
            if not low <= value <= high:
                raise ValueError(says)


def quantum_ev(nm: float) -> float:
    """The energy of one quantum of light, eV."""
    return EV_NM / nm


def caught(layers: float) -> float:
    """The share of the ultraviolet that meets a grain."""
    return 1 - math.exp(-layers)


def passed(layers: float) -> float:
    """The share of the visible light that gets out through the coat."""
    return math.exp(-BACK_PER_LAYER * layers)


def spectrum(coat: Coat) -> list[tuple[float, float]]:
    """The visible quanta a coat sends out: each wavelength, nm, with its share of them. The CIE's tables give powers; quanta go
    as power times wavelength."""
    if coat in ALONE_NM:
        return [(ALONE_NM[coat], 1.0)]
    quanta = [(float(nm), power * nm) for nm, power in zip(colour.WAVELENGTHS_NM, WHITE[coat], strict=True)]
    whole = sum(part for _, part in quanta)
    return [(nm, part / whole) for nm, part in quanta]


def lines(tube: Tube) -> list[tuple[float, float]]:
    """The light that leaves the tube: the coat's, then mercury's own two lines; each wavelength, nm, with its share of the
    electric power."""
    out = passed(tube.layers)
    quanta = sum(share / quantum_ev(nm) for nm, share in UV) * caught(tube.layers) * YIELD * out
    coat = [(nm, quanta * part * quantum_ev(nm)) for nm, part in spectrum(tube.coat)]
    return coat + [(nm, OWN_SHARE / len(OWN_NM) * out) for nm in OWN_NM]


@dataclass(frozen=True)
class TubeFigures:
    #: The light, lm, and what each electric watt gives, lm/W.
    lumens: float
    lumens_w: float
    #: The electric power of a light bulb as bright, W.
    bulb_w: float
    #: Of the ultraviolet quanta: the share that leaves the tube as visible ones.
    quanta_out: float
    #: The mean energy of the ultraviolet quanta and of the coat's visible ones, eV.
    uv_ev: float
    visible_ev: float
    #: Where the electric power ends, shares that add up to 1: visible light, heat in the coat, ultraviolet lost in the glass,
    #: heat in gas and electrodes.
    light: float
    coat_heat: float
    glass: float
    gas_heat: float
    #: The tube's colour on the screen, 0 to 1 and encoded, its strongest channel full.
    rgb: tuple[float, float, float]


def figures(tube: Tube) -> TubeFigures:
    """The page's numbers for ``tube``."""
    leaves = lines(tube)
    light = sum(share for _, share in leaves)
    x, y, z = (sum(share * colour.matching(nm)[k] for nm, share in leaves) for k in range(3))
    uv = sum(share for _, share in UV)
    glass = uv * (1 - caught(tube.layers))
    channels = [max(0.0, channel) for channel in colour.linear_rgb((x, y, z))]
    return TubeFigures(
        lumens=MOST_LM_W * y * tube.power_w,
        lumens_w=MOST_LM_W * y,
        bulb_w=MOST_LM_W * y * tube.power_w / BULB_LM_W,
        quanta_out=caught(tube.layers) * YIELD * passed(tube.layers),
        uv_ev=uv / sum(share / quantum_ev(nm) for nm, share in UV),
        visible_ev=sum(part * quantum_ev(nm) for nm, part in spectrum(tube.coat)),
        light=light,
        coat_heat=uv - glass + OWN_SHARE - light,
        glass=glass,
        gas_heat=1 - uv - OWN_SHARE,
        rgb=colour.on_screen([channel / max(channels) for channel in channels]),
    )


#: What becomes of one ultraviolet quantum: past the grains into the glass; caught, but nothing comes of it; its visible quantum
#: kept back by the coat; or out of the tube, by its colour.
Fate = Literal["glass", "none", "kept", "red", "green", "blue"]


def fate(tube: Tube, draws: tuple[float, float]) -> Fate:
    """The way of one quantum, by two numbers from 0 to 1: how far it comes, and with which colour it leaves."""
    way, hue = draws
    if not (0 <= way < 1 and 0 <= hue < 1):
        raise ValueError("a draw is from 0 to under 1")
    stopped = caught(tube.layers)
    if way >= stopped:
        return "glass"
    if way >= stopped * YIELD:
        return "none"
    if way >= stopped * YIELD * passed(tube.layers):
        return "kept"
    parts = spectrum(tube.coat)
    blue = sum(part for nm, part in parts if nm < GREEN_FROM_NM)
    red = sum(part for nm, part in parts if nm >= RED_FROM_NM)
    return "blue" if hue < blue else "red" if hue >= 1 - red else "green"
