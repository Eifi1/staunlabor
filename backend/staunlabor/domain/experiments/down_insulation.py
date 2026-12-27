"""The jacket does not warm (the page ``downjacket``): one layer of down round a person and round a lump of ice.

The jacket makes no heat. It holds up whatever heat wants through, and heat goes from warm to cold: out of a person in cold
air, into ice in a warm room. Where nothing makes heat and nothing is colder, as round a thermometer, nothing flows.

**The layer** (:func:`layer`). ``R = d/k`` (Wikipedia, "Clothing insulation"). Down holds air still and does little else: still
air alone conducts 0.025 W/(m·K), down's keratin 0.192 (M. E. Fuller, *The structure and properties of down feathers and
their use in the outdoor industry*, thesis, University of Leeds, 2015, table 1-2). For the whole filling the thesis reports,
after Gibson (1990), 0.055 W/(m·K) wet, "an increase … of 16.8 %", hence 0.0471 dry (derived). The air at the outside holds
back 0.12 m²·K/W more (Wikipedia, "R-value (insulation)", a wall, heat flowing sideways).

**Wet.** Wet down conducts hardly better, by that measurement, but it falls together: it "lost 80 % of its thickness" (the
same thesis, after Farnworth and Osczevski, 1985). So wet, the layer is a fifth as thick and conducts 0.055. The thesis doubts
that Gibson's down was wet through; and what drying costs in heat, much by the same source, is left out here.

**The person** sits still: 58.2 W for each of 1.8 m² (Wikipedia, "Metabolic equivalent of task"), of which 8 % leave with the
breath; skin feels comfortable from 31.5 to 35.5 °C (Kingma, Frijns, Schellen and van Marken Lichtenbelt, *Temperature* 1,
142, 2014). The page asks what goes out with the skin at 31.5 °C, and in which air that is just what has to go out. In warmer
air the skin settles warmer and stays comfortable up to 35.5 °C, over 4 K of air; only above that is the person too warm.
The layer is flat and covers everything, face and hands too.

**The ice** is a ball of half a kilogram in a thin bag that keeps its shape, all of it at 0 °C until the last is melted; its
layer is a spherical shell (Wikipedia, "Thermal conduction"). In air of 0 °C or less it does not melt.

**Left out**: what evaporates from the skin, wind, sun, the jacket's own fabric and heat, leaks at neck and hem, air that
moves in the filling, that wet ice wrappings dry, water that condenses on the bag. A real tub of ice cream holds less ice and
starts to melt below 0 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Filling = Literal["dry", "wet"]

#: The filling's conductivity, W/(m·K), wet and dry, and what is left of its thickness when wet.
WET_W_MK = 0.055
DRY_W_MK = WET_W_MK / 1.168
WET_LEFT = 0.2
#: What the still air at the outside holds back, m²·K/W, and how much a clo is.
AIR_M2K_W = 0.12
CLO_M2K_W = 0.155
#: A person sitting still: heat for each square metre, W, skin, m², the share that leaves with the breath, and the coolest
#: and the warmest skin that is still comfortable, °C.
REST_W_M2 = 58.2
SKIN_M2 = 1.8
BREATH = 0.08
SKIN_C = 31.5
WARM_SKIN_C = 35.5
#: The ice, kg, its density, kg/m³, and what melts a kilogram, J.
ICE_KG = 0.5
ICE_KG_M3 = 916.7
MELT_J_KG = 333_550.0
#: The ball's radius, m.
ICE_M = (3 * ICE_KG / (4 * math.pi * ICE_KG_M3)) ** (1 / 3)
#: The bounds: the air, °C, and the filling's thickness when dry, cm.
AIR_C = (-30.0, 30.0)
THICKNESS_CM = (0.0, 6.0)


@dataclass(frozen=True)
class Setup:
    #: The air around all of them, °C.
    air_c: float = 20.0
    #: How thick the filling is when dry, cm.
    thickness_cm: float = 3.0
    filling: Filling = "dry"

    def __post_init__(self) -> None:
        if self.filling not in ("dry", "wet"):
            raise ValueError("the filling is dry or wet")
        for value, (low, high), message in (
            (self.air_c, AIR_C, "the air is -30 to 30 °C"),
            (self.thickness_cm, THICKNESS_CM, "the filling is 0 to 6 cm thick"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class Layer:
    #: How thick the filling is now, cm, and what it holds back, m²·K/W.
    thick_cm: float
    resistance: float
    #: Of the heat that would pass without the jacket, the share that still passes: out of the person, and into the ice.
    person: float
    ice: float


def layer(thickness_cm: float, filling: Filling) -> Layer:
    """The jacket, whatever the air: the same for heat going out and for heat coming in."""
    wet = filling == "wet"
    thick = thickness_cm / 100 * (WET_LEFT if wet else 1.0)
    conductivity = WET_W_MK if wet else DRY_W_MK
    resistance = thick / conductivity
    outer = ICE_M + thick
    # A shell's resistance over that of the bare ball's air, both K/W times 4π.
    shell = thick / (conductivity * ICE_M * outer) + AIR_M2K_W / (outer * outer)
    return Layer(
        thick_cm=100 * thick,
        resistance=resistance,
        person=AIR_M2K_W / (resistance + AIR_M2K_W),
        ice=AIR_M2K_W / (ICE_M * ICE_M) / shell,
    )


@dataclass(frozen=True)
class JacketFigures:
    thick_cm: float
    clo: float
    #: What leaves the person through the jacket and without it, and what has to leave that way, W.
    loss_w: float
    bare_loss_w: float
    spare_w: float
    #: The coldest air in which the person's skin stays at 31.5 °C, °C.
    holds_c: float
    #: The warmest air in which it does not get above 35.5 °C, °C.
    warm_c: float
    #: What gets into the ice, W, and how long it lasts, h, in the jacket and without; none where it does not melt.
    ice_w: float
    bare_ice_w: float
    melt_h: float | None
    bare_melt_h: float | None


def figures(setup: Setup) -> JacketFigures:
    """The page's numbers for one jacket in one air."""
    jacket = layer(setup.thickness_cm, setup.filling)
    bare_loss = SKIN_M2 * (SKIN_C - setup.air_c) / AIR_M2K_W
    spare = (1 - BREATH) * REST_W_M2 * SKIN_M2
    bare_ice = 4 * math.pi * ICE_M * ICE_M * max(0.0, setup.air_c) / AIR_M2K_W
    ice = bare_ice * jacket.ice
    # What the skin must be warmer than the air by, for all the spare heat to get out.
    ahead = spare / SKIN_M2 * (jacket.resistance + AIR_M2K_W)
    hours = ICE_KG * MELT_J_KG / 3600
    return JacketFigures(
        thick_cm=jacket.thick_cm,
        clo=jacket.resistance / CLO_M2K_W,
        loss_w=bare_loss * jacket.person,
        bare_loss_w=bare_loss,
        spare_w=spare,
        holds_c=SKIN_C - ahead,
        warm_c=WARM_SKIN_C - ahead,
        ice_w=ice,
        bare_ice_w=bare_ice,
        melt_h=hours / ice if ice > 0 else None,
        bare_melt_h=hours / bare_ice if bare_ice > 0 else None,
    )
