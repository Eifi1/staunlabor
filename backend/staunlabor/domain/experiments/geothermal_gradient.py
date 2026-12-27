"""Three degrees warmer every hundred metres (the page ``warmrock``): how warm the rock is around a tunnel deep in a mountain.

Heat from the earth's inside seeps up through the rock. How much warmer it gets on the way down is the heat flow over what the rock
conducts, ``G = q/K``; how warm it is at the top is the weather's doing. Between valleys a mountain loses heat to its sides too, so
beneath a summit it is cooler than at the same depth under flat land, and beneath a valley floor warmer.

**The model** (:func:`rock_c`). Steady conduction in two dimensions in even rock without heat of its own: ``T_xx + T_zz = 0``, with the heat flow
``q`` from far below and, at the ground, the mean air of the standard atmosphere, ``15 °C − β·altitude``. One wave of the solution is enough:
``T = T₀ − G·z + (G − β)·C·e^(kz)·cos kx``, ``k = 2π/λ``, as in Turcotte and Schubert's equation 4-66 (here as R. A. Ketcham quotes it, *Geochronology* 7,
2025). They hold it to the ground's temperature only for low hills. Turned round it holds exactly: the ground is taken to be the curve on which that
temperature is the air's, ``z = C·e^(kz)·cos kx``: a mountain with a sharper summit and a wider valley than a cosine's. That curve does not
depend on ``G``, and of the height ``H`` between valley floor and summit, ``H/(1 + e^(−kH))`` lies above ``z = 0``. This step is the page's own.

**The numbers.** 60 mW/m² from below and 3.0 W/(m·K) for the rock are what L. Rybach gives for a cut along the Gotthard Base Tunnel
("Vorausschauende Geothermik für tiefliegende Tunnelbauten"), dry and in two dimensions as here, but with the real heights
and ground temperatures based on measured data: 38 °C at most. The summit always stands at
3000 m; Piz Vatgira over that tunnel has 2983. The rule of thumb is 30 K a kilometre.

**What it leaves out.** Water seeping through the rock, which carries heat away and can bring it up; heat the rock makes itself; that mountains rise and are worn down, which
brings warm rock up; ice ages, whose cold still sits in the rock; rocks that conduct differently; valleys that also cut in from in front and behind; that the ground is
often warmer than the air. Rybach's full model has most of those
in three dimensions and forecast 43 °C; its mean error is about 4 °C.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The summit's height above the sea, m.
SUMMIT_M = 3000.0
#: The standard atmosphere: the air at sea level, °C, and what it loses a kilometre up, K.
SEA_C = 15.0
LAPSE_K_KM = 6.5
#: The rule of thumb: three degrees every hundred metres, K/km.
RULE_K_KM = 30.0
#: With less rock than this over it the tunnel counts as out of the mountain, m.
LEAST_COVER_M = 1.0
_HALVINGS = 60

DEPTH_M = (100.0, 3500.0)
RELIEF_M = (0.0, 2000.0)
WIDTH_KM = (10.0, 40.0)
FLOW_MW_M2 = (40.0, 120.0)
CONDUCTS_W_MK = (2.0, 4.0)
PLACE = (0.0, 1.0)


@dataclass(frozen=True)
class Setup:
    #: How deep the level tunnel lies under the summit, m.
    depth_m: float = 2450.0
    #: From the valley floor up to the summit, m, and from valley to valley, km.
    relief_m: float = 1600.0
    width_km: float = 20.0
    #: The heat from below, mW/m², and what the rock conducts, W/(m·K).
    flow_mw_m2: float = 60.0
    conducts_w_mk: float = 3.0
    #: Where in the tunnel: 0 under the one valley, 0.5 under the summit, 1 under the next valley.
    place: float = 0.5

    def __post_init__(self) -> None:
        for value, (low, high), message in (
            (self.depth_m, DEPTH_M, "the tunnel lies 100 to 3500 m under the summit"),
            (self.relief_m, RELIEF_M, "the summit stands 0 to 2000 m over the valley"),
            (self.width_km, WIDTH_KM, "it is 10 to 40 km from valley to valley"),
            (self.flow_mw_m2, FLOW_MW_M2, "the heat from below is 40 to 120 mW/m²"),
            (self.conducts_w_mk, CONDUCTS_W_MK, "the rock conducts 2 to 4 W/(m·K)"),
            (self.place, PLACE, "the place is a share of the way, 0 to 1"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def _wave(setup: Setup) -> tuple[float, float, float]:
    """The mountain's wave number, 1/m, how high its summit stands over the level z = 0, in 1/k, and the wave's ``k·C``."""
    k = 2 * math.pi / (setup.width_km * 1000)
    whole = k * setup.relief_m
    # Summit and valley floor lie on one curve, u·e^(−u) = w·e^w with u + w = whole: that has a closed form.
    up = whole / (1 + math.exp(-whole))
    return k, up, up * math.exp(-up)


def ground_m(setup: Setup, place: float) -> float:
    """How high above the sea the ground lies over a place in the tunnel, m."""
    k, up, wave = _wave(setup)
    here = wave * math.cos(2 * math.pi * (place - 0.5))
    low, high = -1.0, 1.0
    for _ in range(_HALVINGS):
        z = (low + high) / 2
        if z * math.exp(-z) < here:
            low = z
        else:
            high = z
    return SUMMIT_M + ((low + high) / 2 - up) / k


def _air_c(altitude_m: float) -> float:
    return SEA_C - LAPSE_K_KM * altitude_m / 1000


def rock_c(setup: Setup, place: float, altitude_m: float) -> float:
    """How warm the rock is at a place and a height above the sea, °C; only below the ground is it the rock's."""
    k, up, wave = _wave(setup)
    level_m = SUMMIT_M - up / k
    z_m = altitude_m - level_m
    gradient = setup.flow_mw_m2 / setup.conducts_w_mk / 1000
    ripple = wave / k * math.exp(k * z_m) * math.cos(2 * math.pi * (place - 0.5))
    return _air_c(level_m) - gradient * z_m + (gradient - LAPSE_K_KM / 1000) * ripple


@dataclass(frozen=True)
class WarmrockFigures:
    #: How much warmer it gets deep down, K a kilometre: the heat flow over what the rock conducts.
    gradient_k_km: float
    #: The tunnel's height above the sea and the ground's over this place, m.
    tunnel_m: float
    ground_m: float
    #: How much rock lies over this place, m; 0 where the tunnel is out of the mountain.
    cover_m: float
    #: The ground over this place, °C; where the tunnel is out in the open, the air at the tunnel.
    top_c: float
    #: The rock at this place, °C, and how much warmer it got every 100 m of the cover, K; none out in the open.
    rock_c: float | None
    per_100_m_k: float | None
    #: As much rock under flat land that lies as high: by the rule of thumb, and with this heat flow and this rock, °C.
    rule_c: float | None
    flat_c: float | None
    #: The heat that comes up through a hectare, W.
    hectare_w: float


def figures(setup: Setup) -> WarmrockFigures:
    """The page's numbers for one mountain and one place in its tunnel."""
    gradient = setup.flow_mw_m2 / setup.conducts_w_mk
    tunnel = SUMMIT_M - setup.depth_m
    ground = ground_m(setup, setup.place)
    cover = ground - tunnel
    inside = cover >= LEAST_COVER_M
    top = _air_c(ground if inside else tunnel)
    rock = rock_c(setup, setup.place, tunnel) if inside else None
    return WarmrockFigures(
        gradient_k_km=gradient,
        tunnel_m=tunnel,
        ground_m=ground,
        cover_m=cover if inside else 0.0,
        top_c=top,
        rock_c=rock,
        per_100_m_k=None if rock is None else (rock - top) / cover * 100,
        rule_c=top + RULE_K_KM * cover / 1000 if inside else None,
        flat_c=top + gradient * cover / 1000 if inside else None,
        hectare_w=setup.flow_mw_m2 / 1000 * 10_000,
    )
