"""A single layer of carbon atoms, and one can see it (the page ``graphene``): what layers of graphene lying on one another let through,
swallow and throw back, and with what grey a screen can show it.

**One layer.** R. R. Nair and others, "Fine Structure Constant Defines Visual Transparency of Graphene", Science 320, 1308 (2008), read as
its preprint arXiv:0803.3718: graphene conducts visible light's fields with ``G = e²/4ħ``, whatever the colour, and so lets
``T = (1 + πα/2)⁻²`` through, with ``α`` the fine-structure constant and nothing of carbon in it. They measured 97.7 % within 0.1 %.
Wikipedia's "Fine-structure constant" spells out the rest: 2.24 % swallowed, and a hundredth of a per cent thrown back.

**Many layers** (:func:`figures`). The paper takes multilayer graphene as "a stack of independent graphene planes" and finds the missing
light proportional to their number, "at least, to a good approximation for N≤4". Here the stack is worked out as such planes in empty
space, 0.335 nm apart (graphite's distance, Wikipedia, "Graphene"): at each the magnetic field jumps by ``πα`` times the electric one,
between two both turn into each other by the phase ``2πd/λ``. That is this site's own step beyond the paper. For five layers it is the
paper's formula with ``5πα``; for a thousand it throws back 30.6 % of green light, where graphite's measured constants give 27 to 32 %.

**The screen** (``grey``, ``screen_missing``). A screen has 256 greys. The nearest one on sRGB's curve is not quite the light worked out:
for one layer 2.7 % darker than white instead of 2.3 %.

**What it leaves out**, and the page says: glass or water under the sheet, dirt (Nair's sheets swallowed more violet light, by
contamination), colours other than green of 550 nm, which matter only from some hundred layers on, light from the side, and the bonds
between the layers, which show in the infrared.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.coloured_shadows import encode

#: Bounds: the number of layers.
LAYERS = (1, 1000)
#: The fine-structure constant, CODATA 2022.
ALPHA = 7.2973525643e-3
#: The distance of two layers in graphite and of two neighbouring atoms in a layer, nm.
LAYER_NM = 0.335
BOND_NM = 0.142
#: The light: green, nm.
LIGHT_NM = 550.0
#: Carbon's atomic mass, g/mol, and Avogadro's number.
CARBON_G_MOL = 12.011
AVOGADRO = 6.02214076e23


@dataclass(frozen=True)
class Setup:
    """How many layers lie on one another."""

    layers: int = 1

    def __post_init__(self) -> None:
        if self.layers != int(self.layers):
            raise ValueError("layers must be a whole number")
        if not LAYERS[0] <= self.layers <= LAYERS[1]:
            raise ValueError(f"layers must be {LAYERS[0]} to {LAYERS[1]}")


@dataclass(frozen=True)
class Figures:
    """The shares of the light, the screen's grey (0 to 255) and what is missing in it beside white, the stack's thickness and mass."""

    through: float
    swallowed: float
    reflected: float
    missing: float
    grey: int
    screen_missing: float
    thickness_nm: float
    mass_mg_m2: float


def _shares(layers: int) -> tuple[float, float]:
    """The shares let through and thrown back. Counted from the far side, where only light going out is left: ``E = H = 1``."""
    turn = 2 * math.pi * LAYER_NM / LIGHT_NM
    c, s = math.cos(turn), math.sin(turn)
    step = math.pi * ALPHA
    # Each field's real and imaginary part.
    er, ei, hr, hi = 1.0, 0.0, 1.0, 0.0
    for layer in range(layers):
        if layer > 0:
            er, ei, hr, hi = c * er + s * hi, c * ei - s * hr, c * hr + s * ei, c * hi - s * er
        hr += step * er
        hi += step * ei
    arriving = (er + hr) ** 2 + (ei + hi) ** 2
    return 4 / arriving, ((er - hr) ** 2 + (ei - hi) ** 2) / arriving


def _light_of(grey: int) -> float:
    """The light of a screen's grey, as a share of white's: sRGB's curve backwards."""
    level = grey / 255
    return level / 12.92 if level <= 0.04045 else ((level + 0.055) / 1.055) ** 2.4


def figures(setup: Setup) -> Figures:
    """What the page says of a stack."""
    through, reflected = _shares(setup.layers)
    grey = math.floor(255 * encode(through) + 0.5)
    # Two atoms to a hexagon of the area 3√3/2 times the bond squared; from g/nm² to mg/m² 10²¹.
    layer_mg_m2 = 2 * CARBON_G_MOL / AVOGADRO / (1.5 * math.sqrt(3) * BOND_NM**2) * 1e21
    return Figures(
        through=through,
        swallowed=1 - through - reflected,
        reflected=reflected,
        missing=1 - through,
        grey=grey,
        screen_missing=1 - _light_of(grey),
        thickness_nm=LAYER_NM * setup.layers,
        mass_mg_m2=layer_mg_m2 * setup.layers,
    )
