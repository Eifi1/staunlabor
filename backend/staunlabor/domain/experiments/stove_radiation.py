"""Hot in front, cold behind (the page ``bonfire``): what a fire sends to the side of a body that faces it, and what every
side of the body loses to the air at the same time.

**The fire** (:func:`fire`). A round fire ``D`` across burns 1270 kW on a square metre of ground (:data:`BURN_KW_M2`): what a
crib of wood 22 inches square gave at its peak in NIST's fire laboratory, 396 kW. That a wider pile burns as fiercely on each
square metre is this page's assumption. Its flame is a standing cylinder as high as EN 1991-1-2, Annex C, has it,
``L = −1.02·D + 0.0148·Q^(2/5)`` (``Q`` in W), and 35 % of the heat leaves as radiation, evenly from the cylinder's side and top:
NIST's report NISTIR 6546 has 30 to 40 % for fires up to some four metres across (burning liquids and gases, not wood) and the
"solid flame" this page draws. The rest goes up with the hot air.

**What arrives** (:func:`view_factor`). An upright spot of skin sees the flame under a view factor ``F``; it receives ``F·E``, ``E``
the flame's emissive power. ``F`` is the integral of ``cos β/π`` over the solid angle of the flame (Wikipedia, "View factor", the
Nusselt analog), over the elevation in closed form, over the azimuth by Simpson's rule in the angle ``u`` of the cylinder's
round, ``d·sin ψ = R·sin u``, in which the integrand has no edge. A spot turned away by ``φ`` loses the part of the flame behind
its own horizon.

**What leaves** (:func:`loss_w_m2`). Skin of 307 K (Wikipedia, "Thermal radiation") radiates to surroundings as cold as the air
and warms the air along it, by de Dear and others' coefficients for a whole body: 3.4 W/(m²·K) in still air, ``10.3·v^0.6`` in
wind, the larger of the two. The loss is the same all round the body.

**Left out**: clothes, and what the body brings to the skin from inside; that the skin warms up; the embers on the ground; a
flame's flicker, its lean in the wind and that one can see through a thin one; the sky, colder than the air; the ground's and the
neighbours' glow; that the fire's draught blows harder near it. No time in it, no route: the page asks the port
(``simulate/bonfire.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Stefan and Boltzmann's constant, W/(m²·K⁴), and 0 °C in kelvin.
SIGMA = 5.670374419e-8
ZERO_C = 273.15
#: The heat a square metre of burning wood gives, kW (NIST's crib: 396 kW on 22 by 22 inches), and the part that is radiated.
BURN_KW_M2 = 1270.0
RADIATED = 0.35
#: The flame's height, m, from its width in m and its heat in W (EN 1991-1-2, C.1).
FLAME_WIDTH = 1.02
FLAME_HEAT = 0.0148
#: The skin: its temperature, K, and the part of the infrared it takes in and gives off.
SKIN_K = 307.0
SKIN_EMISSIVITY = 0.98
#: From a whole body to still air, W/(m²·K), and in wind of v m/s: 10.3·v^0.6.
STILL_W_M2_K = 3.4
WIND_W_M2_K = 10.3
WIND_POWER = 0.6

#: The sliders' ends: the fire's width, m; the way from its edge, m; the spot's height, m; the air, °C; the wind, m/s.
WIDTH_M = (0.3, 3.0)
DISTANCE_M = (1.0, 20.0)
HEIGHT_M = (0.0, 1.7)
AIR_C = (-20.0, 25.0)
WIND_M_S = (0.0, 5.0)

#: Steps of Simpson's rule over the flame's round and over the half round of the body; halvings of a bracket.
FLAME_STEPS = 64
ROUND_STEPS = 60
HALVINGS = 50
#: The search for the way at which the front only just gains, from far to near, each step this much shorter.
FARTHEST_M = 100.0
STEP_IN = 0.95


@dataclass(frozen=True)
class Setup:
    """A fire, somebody before it, and the air; ``board`` is a board between them that lets no radiation through."""

    width_m: float = 1.0
    distance_m: float = 5.0
    height_m: float = 1.5
    air_c: float = 5.0
    wind_m_s: float = 0.0
    board: bool = False


@dataclass(frozen=True)
class Fire:
    """The fire's heat, kW, its flame's height, m, and what each square metre of the flame radiates, kW."""

    heat_kw: float
    flame_m: float
    emissive_kw_m2: float


@dataclass(frozen=True)
class Figures:
    """What the page shows; every flux is W on a square metre of upright skin."""

    fire: Fire
    #: The flame's share of what the front sees, without a board.
    view: float
    #: What arrives at the front, and what the skin takes in of it.
    arrives_w_m2: float
    taken_w_m2: float
    #: What each side loses, to the air and by its own glow.
    air_w_m2: float
    glow_w_m2: float
    loss_w_m2: float
    #: The front's and the back's balance.
    front_w_m2: float
    back_w_m2: float
    #: Up to this angle from the front the skin gains, degrees; none if even the front loses.
    warm_to_deg: float | None
    #: The balance as an average all round: what each side has that turns steadily.
    turning_w_m2: float
    #: The way from the fire at which the front only just gains, m; none behind a board, or if it never does.
    even_m: float | None


def _check(setup: Setup) -> None:
    for value, (low, high), what in (
        (setup.width_m, WIDTH_M, "a fire 0.3 to 3 m across"),
        (setup.distance_m, DISTANCE_M, "1 to 20 m from the fire"),
        (setup.height_m, HEIGHT_M, "a spot 0 to 1.7 m above the ground"),
        (setup.air_c, AIR_C, "air of -20 to 25 °C"),
        (setup.wind_m_s, WIND_M_S, "a wind of 0 to 5 m/s"),
    ):
        if not low <= value <= high:
            raise ValueError(what)


def fire(width_m: float) -> Fire:
    """The fire of this width: its heat, and the cylinder its flame is taken for."""
    heat_kw = BURN_KW_M2 * math.pi * width_m**2 / 4
    flame_m = FLAME_HEAT * (1000 * heat_kw) ** 0.4 - FLAME_WIDTH * width_m
    shell_m2 = math.pi * width_m * flame_m + math.pi * width_m**2 / 4
    return Fire(heat_kw, flame_m, RADIATED * heat_kw / shell_m2)


def _raised(angle: float) -> float:
    """The integral of cos² over the elevation, from the horizon up to ``angle``."""
    return angle / 2 + math.sin(2 * angle) / 4


def view_factor(width_m: float, flame_m: float, distance_m: float, height_m: float, turned: float = 0.0) -> float:
    """The view factor of an upright cylinder on the ground, from an upright spot ``distance_m`` from its edge that is turned away
    from it by ``turned``, 0 to π."""
    r = width_m / 2
    d = distance_m + r
    # The spot's own horizon, where the flame reaches behind it: the azimuth turned − π/2.
    behind = d * math.sin(turned - math.pi / 2) / r
    if behind >= 1:
        return 0.0
    start = math.asin(behind) if behind > -1 and turned > 0 else -math.pi / 2
    if turned > math.pi / 2 + math.asin(r / d):
        return 0.0
    step = (math.pi / 2 - start) / FLAME_STEPS
    total = 0.0
    for k in range(FLAME_STEPS + 1):
        u = start + k * step
        psi = math.asin(r * math.sin(u) / d)
        near = d * math.cos(psi) - r * math.cos(u)
        far = d * math.cos(psi) + r * math.cos(u)
        # Below the flame's top one sees up to its near edge, above it over the lid to the far one.
        top = math.atan2(flame_m - height_m, near if flame_m > height_m else far)
        strip = _raised(top) + _raised(math.atan2(height_m, near))
        weight = 1 if k in (0, FLAME_STEPS) else 4 if k % 2 else 2
        total += weight * strip * math.cos(psi - turned) * r * math.cos(u) / (d * math.cos(psi))
    return total * step / 3 / math.pi


def losses_w_m2(air_c: float, wind_m_s: float) -> tuple[float, float]:
    """What a square metre of skin gives to the air, and what it radiates beyond what it gets back from surroundings as cold."""
    air_k = air_c + ZERO_C
    stirred = max(STILL_W_M2_K, WIND_W_M2_K * wind_m_s**WIND_POWER)
    return stirred * (SKIN_K - air_k), SKIN_EMISSIVITY * SIGMA * (SKIN_K**4 - air_k**4)


def taken_w_m2(setup: Setup, turned: float = 0.0) -> float:
    """What the skin turned away by ``turned`` takes in of the fire's radiation."""
    if setup.board:
        return 0.0
    f = fire(setup.width_m)
    view = view_factor(setup.width_m, f.flame_m, setup.distance_m, setup.height_m, turned)
    return SKIN_EMISSIVITY * 1000 * f.emissive_kw_m2 * view


def _warm_to(setup: Setup, loss: float) -> float | None:
    """The angle from the front at which gain and loss are even, degrees, by halving."""
    if taken_w_m2(setup) <= loss:
        return None
    low, high = 0.0, math.pi
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if taken_w_m2(setup, middle) > loss:
            low = middle
        else:
            high = middle
    return math.degrees((low + high) / 2)


def _even_m(setup: Setup, loss: float) -> float | None:
    """The farthest way at which the front still gains, m: from far to near until it does, then by halving."""
    if setup.board:
        return None
    high = FARTHEST_M
    while taken_w_m2(replace(setup, distance_m=high)) <= loss:
        high *= STEP_IN
        if high < DISTANCE_M[0]:
            return None
    low, high = high, high / STEP_IN
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if taken_w_m2(replace(setup, distance_m=middle)) > loss:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _all_round(setup: Setup) -> float:
    """What the skin takes in, averaged all round the body, by Simpson's rule over one half."""
    total = 0.0
    for k in range(ROUND_STEPS + 1):
        weight = 1 if k in (0, ROUND_STEPS) else 4 if k % 2 else 2
        total += weight * taken_w_m2(setup, math.pi * k / ROUND_STEPS)
    return total / (3 * ROUND_STEPS)


def figures(setup: Setup) -> Figures:
    """What the page shows for this fire, this place and this air."""
    _check(setup)
    f = fire(setup.width_m)
    taken = taken_w_m2(setup)
    air, glow = losses_w_m2(setup.air_c, setup.wind_m_s)
    loss = air + glow
    return Figures(
        fire=f,
        view=view_factor(setup.width_m, f.flame_m, setup.distance_m, setup.height_m),
        arrives_w_m2=taken / SKIN_EMISSIVITY,
        taken_w_m2=taken,
        air_w_m2=air,
        glow_w_m2=glow,
        loss_w_m2=loss,
        front_w_m2=taken - loss,
        back_w_m2=taken_w_m2(setup, math.pi) - loss,
        warm_to_deg=_warm_to(setup, loss),
        turning_w_m2=_all_round(setup) - loss,
        even_m=_even_m(setup, loss),
    )
