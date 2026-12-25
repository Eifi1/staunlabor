"""A sail in one's own wind (the page ``fanboat``): a cart carries a fan and, before it, a sail. Does it move?

**The balance** counts the air's momentum, a second at a time. The fan takes ``ṁ = ρ·A·v`` of air from rest and throws it
forward, which pushes the cart back with ``F = ṁ·v`` (NASA Glenn, "Propeller Thrust"). The sail catches the share ``c`` of it,
turns it by ``θ`` from its way and lets it go with the share ``e`` of its speed, which pushes the cart forward with
``S = c·ṁ·v·(1 − e·cos θ)``. The two add up to ``S − F = −ṁ·v·(1 − c + c·e·cos θ)``: what leaves forward pushes back, what
leaves backward pushes forward, what leaves sideways does nothing. With all the air caught and nothing lost the push is
``−cos θ`` of the fan's, the "cosine of the supplement of the turn angle" of NACA RM E55E18 on thrust reversers.

**The run.** Moving at ``u``, the cart also has to take the resting air along, ``ṁ·u`` a second. So
``M·u' = |S − F| − R − ṁ·u`` with the wheels' friction ``R``: the speed closes in on ``(|S − F| − R)/ṁ`` with the time constant
``M/ṁ``. Closed form.

**The numbers.** The cart and its sail have the masses of a classroom's (PASCO ME-9485: 580 and 225 g); its fan's wind is in
no source read and assumed. :data:`KEPT` is NACA RM E53L15b's hemisphere: turning the jet by 120° it gave 39 % of the push
where 50 % could be had without loss.

**What it leaves out.** That the jet widens and mixes with the air around, that the sail's pressure reaches back to the fan,
that the air leaves in all directions around one angle, a fan that takes more or less air as it moves, and the wind on the
cart itself.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ρ: the air's density at 20 °C, kg/m³.
AIR_KG_M3 = 1.2041
#: The jet's diameter, m; assumed.
JET_M = 0.2
#: M: the cart with its batteries, and the sail, kg.
MASS_KG = 0.580 + 0.225
#: e: the share of its speed the air keeps at the sail, after the hemisphere's 39 of 50 per cent.
KEPT = 0.39 / 0.5

CAUGHT = (0.0, 1.0)
TURNS_DEG = (90.0, 170.0)
KEPTS = (0.0, 1.0)
JETS_M_S = (1.0, 6.0)
FRICTIONS_N = (0.0, 0.1)

#: Halvings of the search for the first metre's time.
HALVINGS = 60


def _within(name: str, value: float, bounds: tuple[float, float]) -> None:
    low, high = bounds
    if not (math.isfinite(value) and low <= value <= high):
        raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Cart:
    """A fan and its sail; as the page starts, a flat sail that catches it all."""

    #: c: the share of the fan's air the sail catches.
    caught: float = 1.0
    #: θ: by how much the sail turns it, degrees; 90 is a flat sail.
    turn_deg: float = 90.0
    #: e: the share of its speed the air keeps.
    kept: float = KEPT
    #: v: the jet's speed, m/s.
    jet_m_s: float = 3.0
    #: R: the wheels' friction, N.
    friction_n: float = 0.02

    def __post_init__(self) -> None:
        _within("the share of the air caught", self.caught, CAUGHT)
        _within("the turn in degrees", self.turn_deg, TURNS_DEG)
        _within("the share of the speed kept", self.kept, KEPTS)
        _within("the jet in m/s", self.jet_m_s, JETS_M_S)
        _within("the friction in newtons", self.friction_n, FRICTIONS_N)


@dataclass(frozen=True)
class CartFigures:
    #: ṁ: the air the fan moves, kg/s.
    air_kg_s: float
    #: F and S: the push on the fan, backward, and on the sail, forward, N.
    fan_n: float
    sail_n: float
    #: S − F, forward, N, and its share of the fan's push.
    net_n: float
    share: float
    #: forward, back or still.
    kind: str
    #: The share of the air this sail must catch before the push is forward.
    enough: float
    #: The speed the cart closes in on, m/s, forward, and the time constant, s.
    end_m_s: float
    settle_s: float
    #: After how many seconds the first metre is done; ``None`` if it stands.
    metre_s: float | None


def push_share(caught: float, turn_deg: float, kept: float) -> float:
    """``(S − F)/F = c·(1 − e·cos θ) − 1``."""
    return caught * (1 - kept * math.cos(math.radians(turn_deg))) - 1


def way_m(end_m_s: float, settle_s: float, seconds: float) -> float:
    """How far forward the cart has come: ``x = u·(t − τ·(1 − e^(−t/τ)))``, ``u`` its end speed, ``τ`` its time constant."""
    return end_m_s * (seconds + settle_s * math.expm1(-seconds / settle_s))


def _metre_s(end_m_s: float, settle_s: float) -> float:
    """The time for the first metre, by halving; it lies before ``1/u + τ``, since the way is more than ``u·(t − τ)``."""
    low, high = 0.0, 1 / end_m_s + settle_s
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if way_m(end_m_s, settle_s, middle) < 1:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(cart: Cart) -> CartFigures:
    """The page's numbers."""
    air = AIR_KG_M3 * math.pi / 4 * JET_M**2 * cart.jet_m_s
    fan = air * cart.jet_m_s
    share = push_share(cart.caught, cart.turn_deg, cart.kept)
    net = share * fan
    # The cosine of 90° is not quite naught in floating point: a billionth of the fan's push is none.
    left = abs(net) - cart.friction_n
    still = left <= 1e-9 * fan
    end = 0.0 if still else math.copysign(left / air, net)
    settle = MASS_KG / air
    return CartFigures(
        air_kg_s=air,
        fan_n=fan,
        sail_n=net + fan,
        net_n=net,
        share=share,
        kind="still" if still else "forward" if net > 0 else "back",
        enough=1 / (1 - cart.kept * math.cos(math.radians(cart.turn_deg))),
        end_m_s=end,
        settle_s=settle,
        metre_s=None if still else _metre_s(abs(end), settle),
    )
