"""The singing glass, checked: the page's glass empty against French's
cylinder, its thin ring against the same paper's modes with no nodal circle,
filled to the rim and half-way against French's liquid loading, the rim's
nodes against the four the lowest mode has, and the liquid's share against
Jundt et al.'s three liquids.

French's paper (Am. J. Phys. 51, 688, 1983) was not read; its formulas are
quoted as Terwagne and Bush give them, citing it, and the plan's "α of order
1/5" corrected to their ``α/5`` with ``α ≈ 1.25``.

The page draws the browser port (``simulate/glass.ts``), held to this engine
by ``engine-cases.json``. What is measured here is the engine the port copies:
the tones the page names and plays, :func:`tone_hz`, and the rim's swing it
draws, :func:`swing`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glass as engine

_BOWLS_URL = "https://arxiv.org/abs/1106.6348"
_BOWLS_CITE = "Terwagne and Bush, “Tibetan singing bowls”, arXiv:1106.6348 (2011), §2.1"

_EMPTY = Source(
    cite=f"{_BOWLS_CITE}, Eq. (3), after French, Am. J. Phys. 51, 688 (1983)",
    url=_BOWLS_URL,
    quote="A more complete theoretical analysis of the wine glass acoustics [1] can be applied to our Tibetan bowls. "
    "An ideal cylinder fixed at the bottom is considered (Fig. 2a), its wall vibrating with largest amplitude at its "
    "free edge or rim. … an expression for the frequency of this mode can be deduced: "
    "f₀ = (1/2π) (3Y/5ρs)^1/2 (a/R²) [1 + (4/3)(R/H₀)⁴]^1/2.",
)
_MODES = Source(
    cite=f"{_BOWLS_CITE}, Eq. (5), after French",
    url=_BOWLS_URL,
    quote="Similarly, frequencies of higher modes can be calculated by considering a radial position proportional to "
    "cos nθ and with m nodal parallels [1]: "
    "f(n,m) = (1/12π) (3Y/ρs)^1/2 (a/R²) [((n² − 1)² + (mR/H₀)⁴)/(1 + 1/n²)]^1/2",
)
_LOADED = Source(
    cite=f"{_BOWLS_CITE}, Eq. (4), after French",
    url=_BOWLS_URL,
    quote="When the bowl is partially filled with liquid to a depth H (Fig. 2a), the frequency decreases. French [1] "
    "captured this effect by considering the kinetic energy of the liquid near the rim, and so deduced the frequency "
    "of the fundamental mode: (f₀/f_H)² ∼ 1 + (α/5)(ρl R/ρs a)(H/H₀)⁴, where ρl is the liquid density and α ∼ 1.25 "
    "is a constant indicating the coupling efficiency between the rim and fluid displacements.",
)
_FOUR = Source(
    cite="Terwagne and Bush, “Tibetan singing bowls”, arXiv:1106.6348 (2011), §1, §2.1 and Fig. 2 with its caption",
    url=_BOWLS_URL,
    quote="Apfel [7] demonstrated experimentally that wine glass vibration generates capillary waves near the walls "
    "of a fluid-filled glass. … A leather mallet can excite bowl vibrations via a stick-slip process, as does a finger moving on a "
    "wineglass. … While the mallet is in contact with the bowl, one of the nodes follows the point of contact [11], "
    "imparting angular momentum to the bound liquid. … b) Top view of a vibrating vessel in its fundamental mode "
    "(2,0), characterized by its 4 nodes and 4 antinodes.",
)
_ROSSING = Source(
    cite="Rossing, “Acoustics of Glass Harmonicas”, lay paper of 4pMU11, 147th meeting of the Acoustical Society "
    "of America (2004)",
    url="https://acoustics.org/pressroom/httpdocs/147th/Rossing_Harmonicas1.htm",
    quote="The fundamental mode, designated as the (2,0) mode, has four such regions, with the glass moving in "
    "alternate directions as it vibrates. Rubbing with a wet finger tends to excite only the (2,0) mode and its "
    'harmonics through a "stick-slip" process, while tapping the glass excites the other modes as well. The mode '
    "patterns in the photo rotate around the glass following the player's finger",
)
_ARANE = Source(
    cite="Arane, Musalem and Fridman, “Coupling between two singing wineglasses”, arXiv:0901.0656 (2009)",
    url="https://arxiv.org/abs/0901.0656",
    quote="We found, as expected, that the natural oscillating frequency decreases from 700HZ to 450HZ as the volume "
    "of water inside them increases.",
)
_LIQUIDS = Source(
    cite="Jundt, Radu, Fort, Duda, Vach and Fletcher, “Vibrational modes of partly filled wine glasses”, "
    "J. Acoust. Soc. Am. 119, 3793 (2006), Eq. (8) and §IV",
    url="https://www.phys.unsw.edu.au/music/people/publications/Jundtetal2006.pdf",
    quote="ω² = ω₀²/(1 + αhⁿ), (8) where ω₀ is the mode frequency for the empty glass, α is a constant proportional "
    "to the liquid density and also depending upon glass shape and wall thickness … From a fit according to formula "
    "(8) we obtain the ratios αdichl:αwater:αiso = 1:0.80:0.59, which is in good agreement with the real density "
    "ratios of 1:0.75:0.60.",
)

#: The page's glass: a rim of 3.5 cm radius, a wall of 1.2 mm, a bowl 9 cm
#: tall, soda–lime glass, filled with water.
_GLASS = engine.Glass()
#: The isopropanol Jundt et al. poured, 0.79 kg/l.
_ISOPROPANOL = engine.Glass(liquid_kg_m3=790.0)

#: Soda–lime container glass and the coupling, written out again from their
#: sources rather than taken from the engine.
_YOUNG_PA = 72e9
_GLASS_KG_M3 = 2520.0
_ALPHA = 1.25

#: Jundt et al.'s fitted α for water and isopropanol, against dichloromethane's 1.
_ALPHA_WATER = 0.80
_ALPHA_ISO = 0.59

#: Places round the rim the nodes are counted at, half a step off the finger so
#: none falls on a node itself.
_ROUND = 3600


def _modes_hand_hz(glass: engine.Glass, n: int, m: int) -> float:
    """Eq. (5) as the source prints it: f(n,m) = (1/12π)·√(3Y/ρs)·(a/R²)·
    √(((n² − 1)² + (mR/H₀)⁴)/(1 + 1/n²))."""
    a, r, h0 = glass.wall_m, glass.radius_m, glass.height_m
    shape = ((n * n - 1) ** 2 + (m * r / h0) ** 4) / (1 + 1 / n**2)
    return 1 / (12 * math.pi) * math.sqrt(3 * _YOUNG_PA / _GLASS_KG_M3) * a / r**2 * math.sqrt(shape)


def _empty_hand_hz(glass: engine.Glass) -> float:
    """Eq. (3): f₀ = (1/2π)·√(3Y/(5ρs))·(a/R²)·√(1 + (4/3)(R/H₀)⁴)."""
    a, r, h0 = glass.wall_m, glass.radius_m, glass.height_m
    return (
        1
        / (2 * math.pi)
        * math.sqrt(3 * _YOUNG_PA / (5 * _GLASS_KG_M3))
        * a
        / r**2
        * math.sqrt(1 + 4 / 3 * (r / h0) ** 4)
    )


def _loaded_hand_hz(glass: engine.Glass, fill: float) -> float:
    """Eq. (4) solved for f_H, with f₀ from Eq. (3):
    f_H = f₀/√(1 + (α/5)·(ρl·R/(ρs·a))·(H/H₀)⁴)."""
    term = _ALPHA / 5 * glass.liquid_kg_m3 * glass.radius_m / (_GLASS_KG_M3 * glass.wall_m) * fill**4
    return _empty_hand_hz(glass) / math.sqrt(1 + term)


def _nodes_counted() -> float:
    """The rim's swing as the page draws it, read at :data:`_ROUND` places
    round the rim with the finger at the top: where it changes sign, the
    last place to the first included."""
    finger = math.pi / 2
    swings = [engine.swing(2 * math.pi * (j + 0.5) / _ROUND, finger) for j in range(_ROUND)]
    return float(sum((swings[j] > 0) != (swings[j - 1] > 0) for j in range(_ROUND)))


def _added(glass: engine.Glass) -> float:
    """``(f₀/f)² − 1`` of the page's glass full to the rim: the liquid's share."""
    return (engine.empty_hz(glass) / engine.tone_hz(glass, 1.0)) ** 2 - 1


def _setting(fill: float, liquid_kg_m3: float = engine.WATER_KG_M3) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's glass, the liquid and how
    full; the finger on the rim."""
    return {"fill": fill, "liquid_kg_m3": liquid_kg_m3}


CASES: tuple[Case, ...] = (
    Case(
        key="ring",
        unit="Hz",
        expected=lambda: _modes_hand_hz(_GLASS, 2, 0),
        measured=lambda: engine.ring_hz(_GLASS, 2),
        # The same product in another order: rounding only.
        tolerance=1e-12,
        sources=(_MODES,),
        setting=_setting(0.0),
    ),
    Case(
        key="empty",
        unit="Hz",
        expected=lambda: _empty_hand_hz(_GLASS),
        measured=lambda: engine.tone_hz(_GLASS, 0.0),
        # As above.
        tolerance=1e-12,
        sources=(_EMPTY, _ARANE),
        setting=_setting(0.0),
    ),
    Case(
        key="full",
        unit="Hz",
        expected=lambda: _loaded_hand_hz(_GLASS, 1.0),
        measured=lambda: engine.tone_hz(_GLASS, 1.0),
        # As above.
        tolerance=1e-12,
        sources=(_LOADED, _EMPTY),
        setting=_setting(1.0),
    ),
    Case(
        key="half",
        unit="Hz",
        expected=lambda: _loaded_hand_hz(_GLASS, 0.5),
        measured=lambda: engine.tone_hz(_GLASS, 0.5),
        # As above.
        tolerance=1e-12,
        sources=(_LOADED, _EMPTY),
        setting=_setting(0.5),
    ),
    Case(
        key="nodes",
        unit="",
        # The source's four, for the mode (2,0): 2n.
        expected=lambda: 4.0,
        measured=_nodes_counted,
        # A count: it is four or it is wrong.
        tolerance=0.0,
        sources=(_FOUR, _ROSSING),
        setting=_setting(0.5),
    ),
    Case(
        key="liquids",
        unit="",
        expected=lambda: _ALPHA_ISO / _ALPHA_WATER,
        measured=lambda: _added(_ISOPROPANOL) / _added(_GLASS),
        # A measurement against the model's proportion to the density: the
        # fit's 0.7375 against 0.79, 7.1 % apart; the source's own densities,
        # rounded, stand at 0.60/0.75 = 0.80.
        tolerance=0.1,
        sources=(_LIQUIDS, _LOADED),
        setting=_setting(1.0, _ISOPROPANOL.liquid_kg_m3),
    ),
)
