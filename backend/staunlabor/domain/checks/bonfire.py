"""Hot in front, cold behind, checked: the radiation of a burning crib of wood as NIST measured it 5 m away; the height of a flame
by EN 1991-1-2; what wind takes from skin by the coefficient measured on a manikin; and, derived, a small fire far away as one
small area of the view factor's definition, the angle at which gain and loss are even, and the average of a body that turns.

NIST's crib gave the page its heat for a square metre, so the case tests the flame's size, the radiated part (NIST's figure for
burning liquids) and the view factor, not the heat. Its flux is this page's own reading of NIST's published data (one value a
second): the mean from 1326 to 1447 s after ignition, one minute to each side of the peak, less the gauge's mean before ignition,
0.387 − (−0.090) = 0.477 kW/m². The heat is the peak's, 396 kW; the mean of those two minutes was 377 kW, with which the model gives
504 W/m² instead of 531. There is no time loop to check: the page draws the browser port (``simulate/bonfire.ts``), held to
this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import stove_radiation as engine

_CRIB = Source(
    cite="NIST, Fire Calorimetry Database, “Test13_woodCrib_r1” (9 December 2019), with its data file and heat flux plot",
    url="https://www.nist.gov/el/fcd/multiple-item-transient-combustion-calorimetry/test13woodcribr1",
    quote='Wood crib 22"x22"x18"tall … Peak Heat Release Rate, PHRR 396 … kW … r = 5 (m), h = 1 (m)',
)
_PART = Source(
    cite="K. B. McGrattan, H. R. Baum, A. Hamins, “Thermal Radiation from Large Pool Fires”, NISTIR 6546 (2000), §3.1",
    url="https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir6546.pdf",
    quote="For fires up to roughly four meters in diameter, the ratio of the rate of energy radiated to the surroundings to the "
    "total HRR of the fire, χr, is between 0.30 and 0.40",
)
_FLAME = Source(
    cite="T. Molkens, “FDS versus EN-models”, Application of Structural Fire Engineering, Prague 2013, eq. (1), after EN 1991-1-2, "
    "Annex C",
    url="https://ojs.cvut.cz/ojs/index.php/asfe/article/view/3100/2906",
    quote="L f = −1,02.Deq + 0,0148.Q 2 / 5 > 0 … Q Rate of heat release in W",
)
_MANIKIN = Source(
    cite="R. J. de Dear, E. Arens, Z. Hui, M. Oguro, “Convective and radiative heat transfer coefficients for individual human body "
    "segments”, International Journal of Biometeorology 40 (1997), abstract",
    url="https://doi.org/10.1007/s004840050035",
    quote="A general-purpose forced convection equation suitable for application to both seated and standing postures indoors was "
    "hc = 10.3v0.6 for the whole-body.",
)
_SKIN = Source(
    cite="Wikipedia, “Thermal radiation”, §Metabolic temperature regulation",
    url="https://en.wikipedia.org/wiki/Thermal_radiation",
    quote="A human, having roughly 2 m2 in surface area, and a temperature of about 307 K, continuously radiates approximately "
    "1000 W.",
)
_VIEW = Source(
    cite="Wikipedia, “View factor”, §View factors of differential areas",
    url="https://en.wikipedia.org/wiki/View_factor",
    quote="the view factor of two differential areas of areas dA1 and dA2 at a distance s is given by: dF1→2 = cos θ1 cos θ2 / (π s²) "
    "dA2",
)

#: A square 22 inches wide, as a circle of the same area.
_CRIB_FIRE = engine.Setup(width_m=0.63, distance_m=4.69, height_m=1.0)
#: A small flame far away: its middle is as high as the spot, 0.5557 m.
_FAR = engine.Setup(width_m=0.3, distance_m=20.0, height_m=0.5557)
#: The page's start.
_PAGE = engine.Setup()


def _setting(setup: engine.Setup) -> dict[str, float]:
    """What the page's "Set it up" sets; it takes the board away."""
    return {
        "width_m": setup.width_m,
        "distance_m": setup.distance_m,
        "height_m": setup.height_m,
        "air_c": setup.air_c,
        "wind_m_s": setup.wind_m_s,
    }


def _far_by_hand() -> float:
    """35 % of the heat, spread over the flame's side and top, times width times height over π·d²."""
    heat_w = 1.27e6 * math.pi * 0.3**2 / 4
    tall = 0.0148 * heat_w**0.4 - 1.02 * 0.3
    emissive = 0.35 * heat_w / (math.pi * 0.3 * tall + math.pi * 0.3**2 / 4)
    return emissive * 0.3 * tall / (math.pi * 20.15**2)


def _angle() -> float:
    shown = engine.figures(_PAGE)
    return shown.warm_to_deg or 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="crib",
        unit="W/m²",
        expected=lambda: 477.0,
        measured=lambda: engine.figures(_CRIB_FIRE).arrives_w_m2,
        # Peak heat against a two-minute mean: about half of the 11 %. And a real fire: it flickers, and the radiated part is NIST's figure for burning liquids, 30 to 40 %.
        tolerance=0.15,
        sources=(_CRIB, _PART),
        setting=_setting(_CRIB_FIRE),
    ),
    Case(
        key="flame",
        unit="m",
        # −1.02 + 0.0148·997 456^0.4 = 2.694 m.
        expected=lambda: -1.02 * 1.0 + 0.0148 * (1.27e6 * math.pi / 4) ** 0.4,
        measured=lambda: engine.figures(_PAGE).fire.flame_m,
        tolerance=1e-9,
        sources=(_FLAME,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="wind",
        unit="W/m²",
        # 10.3 · 2^0.6 · (307 − 278.15) = 450.4 W/m².
        expected=lambda: 10.3 * 2**0.6 * (307 - 278.15),
        measured=lambda: engine.figures(engine.Setup(wind_m_s=2.0)).air_w_m2,
        tolerance=1e-9,
        sources=(_MANIKIN, _SKIN),
        setting=_setting(engine.Setup(wind_m_s=2.0)),
    ),
    Case(
        key="far",
        unit="W/m²",
        expected=_far_by_hand,
        measured=lambda: engine.figures(_FAR).arrives_w_m2,
        # The flame is taken for one flat piece at its middle; the real one bulges towards the spot by 15 cm of the 20 m.
        tolerance=0.01,
        sources=(_VIEW,),
        derived=True,
        setting=_setting(_FAR),
    ),
    Case(
        key="edge",
        unit="°",
        expected=lambda: math.degrees(
            math.acos(engine.figures(_PAGE).loss_w_m2 / engine.figures(_PAGE).taken_w_m2),
        ),
        measured=_angle,
        # Exact while the whole flame stands above the skin's horizon, as here.
        tolerance=1e-6,
        sources=(_VIEW,),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="turning",
        unit="W/m²",
        # 1080.13/π − 259.08 = 84.7 W/m².
        expected=lambda: engine.figures(_PAGE).taken_w_m2 / math.pi - engine.figures(_PAGE).loss_w_m2,
        measured=lambda: engine.figures(_PAGE).turning_w_m2,
        # A narrow flame is assumed; this one is 10° wide, so that a little of it is still seen a little past the side.
        tolerance=0.01,
        sources=(_VIEW,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
