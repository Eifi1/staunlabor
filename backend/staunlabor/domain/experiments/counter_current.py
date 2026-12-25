"""Warm feet would be costly: the blood on its way to a duck's foot meets the blood coming back.

The exhibit (the page ``countercurrent``) is the leg of a duck on cold ground. An artery brings blood of 40 °C down, the
foot cools it, a vein takes it back. Where the two vessels lie against each other the warm blood warms the cold, and what
crosses over never reaches the foot. The visitor lets the two run apart, side by side the same way, or side by side against
each other, and sees what the feet cost.

**Along the vessels.** Both streams carry the same ``C = ρ·c·V̇`` (W/K), and the vessels hand over ``k`` watts a kelvin over
their whole common length. With ``x`` from the body (0) to the foot (1) the steady balance of a slice is
``C·dT_a/dx = −k·(T_a − T_v)`` for the artery and ``±C·dT_v/dx = k·(T_a − T_v)`` for the vein, plus where it runs along with
the artery, minus where it runs against it (the balance of Mitchell and Myers, Biophys. J. 8, 897, 1968, as M. Fermigier's
lecture notes of 2017 write it, without their loss on the way). With ``N = k/C`` the colder stream gains, of the
difference between the two as they enter, the share

* ``ε = (1 − e^{−2N})/2`` the same way: half at most, however long the vessels,
* ``ε = N/(1 + N)`` against each other: all of it in the end,

Wikipedia's "NTU method" for two equal streams.

**The foot** (:func:`figures`). It gives warmth to the ground through ``G`` W/K, so the blood loses there the share
``φ = 1 − e^{−G/C}`` of what it is warmer than the ground. The vein's cold end feeds the exchanger whose warm end feeds the
foot, and the loop closes: ``θ_a = (1 − ε)/(1 − ε·(1 − φ))``, the blood's warmth over the ground as it reaches the foot, the
body's being one, and ``θ_v = (1 − φ)·θ_a`` as it leaves. The loss is ``C·(T_a − T_v)``.

**What is known and what assumed.** 40 °C in the body (104 °F, Ehrlich and others, "Temperature Regulation and Behavior",
Stanford), 1.06 g/ml of blood (Wikipedia, "Blood") and 3.5 J/(g K), animal tissue's, taken for blood. **Assumed**: 5 ml of blood a minute
for both feet together, 3 W/K between the vessels and 0.4 W/K between feet and ground; no source read gives them for a duck.
Mallards' feet were measured to lose 0.42 kcal an hour in water of 0 to 20 °C (Kilgore and Schmidt-Nielsen, Condor 77, 475,
1975, its abstract); the model at its start loses about twice that, and meets it with 7.4 W/K or 3.2 ml a minute.

**What it leaves out.** What the leg loses on the way, the surface veins that go round the exchanger, the pulse and the
sudden flushes of warm blood, the web's own shape (one temperature stands for all blood at one place), the warmth foot
tissue makes, blood growing thick in the cold, and freezing: below 0 °C the model goes on with liquid blood.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The duck's body, °C.
BODY_C = 40.0
#: Blood: grams a millilitre, joules a gram and kelvin.
BLOOD_G_ML = 1.06
BLOOD_J_G_K = 3.5
#: G: what both feet pass on to the ground, W/K. Assumed.
FOOT_W_K = 0.4
#: What a mallard's feet lost in water of 0 to 20 °C, watts: 0.42 kcal an hour.
MEASURED_W = 0.42 * 4184 / 3600

#: How the two vessels lie: apart, side by side with the blood running the same way, or against each other.
ARRANGEMENTS = ("apart", "same", "opposite")
#: What the page takes: W/K between the vessels, ml of blood a minute, the ground in °C.
CONTACT_W_K = (0.0, 10.0)
FLOW_ML_MIN = (1.0, 50.0)
GROUND_C = (-10.0, 20.0)
#: The steps the temperatures are drawn in, along the vessels.
STEPS = 60


@dataclass(frozen=True)
class Leg:
    #: One of ``ARRANGEMENTS``.
    arrangement: str = "apart"
    #: k: what the vessels hand over for a kelvin between them, W/K; without effect where they run apart.
    contact_w_k: float = 3.0
    #: The blood through both feet together, ml a minute.
    flow_ml_min: float = 5.0
    #: The ground's temperature.
    ground_c: float = 0.0

    def __post_init__(self) -> None:
        if self.arrangement not in ARRANGEMENTS:
            raise ValueError(f"the vessels lie one of {', '.join(ARRANGEMENTS)}")
        for value, (least, most), what in (
            (self.contact_w_k, CONTACT_W_K, "W/K between the vessels"),
            (self.flow_ml_min, FLOW_ML_MIN, "ml of blood a minute"),
            (self.ground_c, GROUND_C, "°C under the feet"),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"the leg has {least:g} to {most:g} {what}")


def exchanged(arrangement: str, units: float) -> float:
    """``ε``: the share of the difference at the entrances that crosses over, for ``units = k/C`` and equal streams."""
    if arrangement == "same":
        return -math.expm1(-2 * units) / 2
    return units / (1 + units) if arrangement == "opposite" else 0.0


@dataclass(frozen=True)
class LegFigures:
    #: C: the warmth the blood carries, W/K.
    stream_w_k: float
    #: ε: the share handed over between the vessels, and φ: the share the foot gives to the ground.
    exchanged: float
    given: float
    #: The blood as it reaches the foot, leaves it, and comes back into the body, °C.
    arrives_c: float
    leaves_c: float
    returns_c: float
    #: What the feet cost, W, and what they would with the vessels apart.
    loss_w: float
    apart_w: float
    #: The share spared.
    saved: float


def figures(leg: Leg) -> LegFigures:
    """The page's numbers for ``leg``."""
    stream = BLOOD_G_ML * BLOOD_J_G_K * leg.flow_ml_min / 60
    share = exchanged(leg.arrangement, leg.contact_w_k / stream)
    given = -math.expm1(-FOOT_W_K / stream)
    above = BODY_C - leg.ground_c
    arrives = (1 - share) / (1 - share * (1 - given))
    leaves = (1 - given) * arrives
    apart = stream * above * given
    return LegFigures(
        stream_w_k=stream,
        exchanged=share,
        given=given,
        arrives_c=leg.ground_c + above * arrives,
        leaves_c=leg.ground_c + above * leaves,
        returns_c=leg.ground_c + above * (leaves + share * (1 - leaves)),
        loss_w=apart * arrives,
        apart_w=apart,
        saved=1 - arrives,
    )


def profile(leg: Leg) -> list[tuple[float, float, float]]:
    """The blood along the vessels: the place from the body (0) to the foot (1), the artery's and the vein's °C there."""
    f = figures(leg)
    units = leg.contact_w_k / f.stream_w_k
    points = []
    for i in range(STEPS + 1):
        x = i / STEPS
        if leg.arrangement == "same":
            # The vein starts at the body's end, as cold as it left the foot.
            crossed = (BODY_C - f.leaves_c) * exchanged("same", units * x)
            points.append((x, BODY_C - crossed, f.leaves_c + crossed))
        else:
            # Against each other both fall evenly, always as far apart; apart, neither changes.
            points.append((x, BODY_C + (f.arrives_c - BODY_C) * x, f.returns_c + (f.leaves_c - f.returns_c) * x))
    return points
