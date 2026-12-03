"""The hot-air organ: a tube open at both ends howls while a hot grid sits in
its lower half, loudest near a quarter of the way up; at the middle or above
it, it stays silent.

The exhibit is a row of vertical tubes open at both ends, each with a wire grid
inside that is heated. With the grid a quarter of the tube's length from the
bottom, the tube howls at its organ-pipe tone for as long as the grid is hot;
with the grid at the middle or in the upper half it stays silent. The tube is
Rijke's (1859): his own was a glass tube about 0.8 m long and 3.5 cm across,
the gauze about 20 cm from its lower end, heated electrically with about 1 kW
(Wikipedia, "Rijke tube"); the page's tube is his.

**The tone** (:func:`tone_hz`). The tube sounds in its lowest mode, half a
wave between its open ends, where the pressure cannot swing:
``f = c/(2L′)`` (Wikipedia, "Acoustic resonance", the open tube's ``nv/(2L)``
at ``n = 1``). The node sits a little outside each end, ``0.6133·r`` for an
unflanged pipe (Levine and Schwinger, as Wikipedia's "End correction" gives
it), so ``L′ = L + 2·0.6133·r``. The speed of sound in the tube's air,
``c = 331.3·√(1 + θ/273.15)`` m/s (Wikipedia, "Speed of sound"), rises with
the square root of the absolute temperature, and the tone with it. Along the
tube the pressure swings as ``sin(π(x + Δ)/L′)``, most in the middle, and the
air as ``cos(π(x + Δ)/L′)``, most at the ends (Sarpotdar, Ananthkrishnan and
Sharma, *Resonance* 2003, Box 1).

**The draft** (:func:`draft_m_s`, :func:`power_w`). The grid heats the air
passing through it by ``ΔT``, the visitor's knob; the warm column above it,
``h = L − x`` tall, draws air in at the bottom as a chimney does,
``ū = C·√(2gh·ΔT/(T₀ + ΔT))`` with the discharge coefficient ``C`` = 0.65
(Wikipedia, "Stack effect": "usually taken to be from 0.65 to 0.70"), and the
heater gives that air its warmth, ``P = ρ₀·c_p·S·ū·ΔT``. A grid low in the
tube draws more air and needs more power for the same warmth.

**The drive** (:func:`drive_per_s`). Rayleigh's criterion: heat given to the
air when it is most compressed feeds the swing, given when it is most
rarefied, damps it (Rayleigh, *The Theory of Sound*, as Sarpotdar et al.
quote him). The grid's heat goes with the speed of the air past it, and as the
square root of that speed for a heated wire (King's law, as Sayadi et al.,
arXiv:1312.3101, give it), so a swing of the speed by a share ``s`` swings the
heat by ``s/2``, ``KING`` = 1/2; it follows the air's swing a little late,
``τ = 0.2·d/ū`` for a wire of diameter ``d`` (Lighthill 1954, as the same
paper quotes him). Without the draft the grid would only heat the same air to
and fro and its heat would not swing at all; the draft brings fresh cool air
past it. Projected on the tube's lowest mode, the heat's swing makes the swing
grow at

    drive = (1/2)·sin(ωτ)·f·(ΔT/T₀)·sin(2π(x + Δ)/L′)

per second, the pressure's swing ``sin`` times the air's ``cos`` at the grid:
positive in the lower half, none at the middle, where the air does not swing,
and negative above it. It is the first-order growth of the root ``s = iω`` of
``s² + ω² + K·e^(−sτ) = 0``, the mode fed by the heat with its lag
(``tests/unit/test_experiment_rijke.py`` holds it to that root). The tube sounds
where the drive beats its losses, ``growth = drive − δ > 0`` (Wikipedia,
"Combustion instability": "the driving of the instability from the above
coupling must be larger than the sum of the acoustic losses").

**The drawn swing** (:func:`swell`). The model is linear: it says how fast a
whisper of sound grows or dies, not how loud the tube gets. The page's swing
grows at ``growth`` from the noise floor ``HUSH`` and is held at full size by
the drawing, ``ȧ = g·a·(1 − a²)`` (the normal form of a swing that starts by
itself), and dies at the same rate, ``ȧ = g·a``, where ``g < 0``: both exactly,
so a frame of any length adds no error.

**What it leaves out.** The warm air above the grid, which raises a real tube's
tone and shifts its best place: the whole tube is taken at the room's
temperature (Matveev and Culick studied a tube warmer above its heater, *J.
Sound Vib.* 2003); the heat's part in step with the air's swing, which shifts
the tone as well; the walls cooling the warm air; the losses as one rate ``δ``
(the walls' friction and the sound the open ends send out, a narrow tube
losing more), the page's choice; the grid's own resistance to the draft and
its heat by conduction and radiation (all of it is taken to go into the air,
by King's square root); the wire's diameter, 0.5 mm, the page's choice; how
loud the tube gets, which the drawing does not compute (the heat's response
turns nonlinear once the air's swing is about a third of the draft, Heckl 1990
as Sayadi et al. report); the tube's higher modes. The grid stays in the lower
three quarters: higher up the warm column is so short that the draft nearly
stops and Lighthill's lag no longer holds.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The speed of sound in dry air at 0 °C, m/s, and the absolute zero's offset
#: (Wikipedia, "Speed of sound": ``331.3·√(1 + θ/273.15)``).
SOUND_0C_M_S = 331.3
KELVIN = 273.15
#: Dry air: its heat capacity ratio and its gas constant, J/(kg·K) (the same
#: article's ``γ = 1.4000`` and ``R* ≈ 287.055``); ``c_p = γR/(γ − 1)``.
GAMMA = 1.4
GAS_J_KG_K = 287.05
HEAT_J_KG_K = GAMMA * GAS_J_KG_K / (GAMMA - 1)
#: The room's pressure, the standard atmosphere, Pa.
ATMOSPHERE_PA = 101325.0
#: The stack effect: gravity and the discharge coefficient (Wikipedia, "Stack
#: effect": "usually taken to be from 0.65 to 0.70"; the lower).
G = 9.81
DISCHARGE = 0.65
#: The end correction of an unflanged pipe, per end, in radii (Levine and
#: Schwinger 1948, as Wikipedia's "End correction" gives it).
END = 0.6133
#: Lighthill's lag of a heated wire's heat behind the speed of the air past it,
#: ``τ = 0.2·d/ū`` (as Sayadi et al. quote him), and the grid's wire, d: the
#: page's choice.
LIGHTHILL = 0.2
WIRE_M = 0.0005
#: The heat's swing per swing of the air's speed, as shares: King's law puts a
#: wire's heat as the square root of the speed past it.
KING = 0.5
#: How much the grid warms the air: off, or between these, K. Below the least
#: the draft is too slow for Lighthill's lag; the most leaves the air at some
#: 800 °C, a grid glowing red.
LEAST_K = 20.0
MOST_K = 800.0
#: The grid stays in the lower three quarters of the tube.
HIGHEST = 0.75
#: The page's start: the grid 60 cm up its 80 cm tube, three quarters, where the
#: tube is silent, warming the air by 500 K, which with the grid a quarter up
#: takes about the kilowatt Rijke used.
START_GRID_M = 0.6
START_K = 500.0
#: The noise floor of the drawn swing, as a share of its full size: a tube is
#: never quite still, and a swing that grows starts from here.
HUSH = 1e-3

#: Bisection steps: enough to reach the last bits.
_HALVINGS = 100


@dataclass(frozen=True)
class Tube:
    #: L: the tube's length, end to end.
    length_m: float = 0.8
    #: The tube's inside diameter, 2r.
    diameter_m: float = 0.035
    #: θ: the air in the room and in the tube, °C.
    air_c: float = 20.0
    #: δ: the losses, the rate a swing dies at without heat, 1/s.
    losses_per_s: float = 10.0

    def __post_init__(self) -> None:
        if not 0.5 <= self.length_m <= 3.0:
            raise ValueError("an organ tube is 0.5 to 3 m long")
        if not 0.01 <= self.diameter_m <= 0.15:
            raise ValueError("an organ tube is 1 to 15 cm across")
        if self.diameter_m > self.length_m / 5:
            raise ValueError("the tube is at least five times as long as it is wide, so its sound runs along it")
        if not -30 <= self.air_c <= 50:
            raise ValueError("the room is between -30 and 50 °C")
        if not 1 <= self.losses_per_s <= 100:
            raise ValueError("the losses are 1 to 100 per second")


def _place(tube: Tube, x_m: float) -> None:
    if not 0 <= x_m <= HIGHEST * tube.length_m:
        raise ValueError("the grid sits in the lower three quarters of the tube")


def _warmth(warming_k: float) -> None:
    if not (warming_k == 0 or LEAST_K <= warming_k <= MOST_K):
        raise ValueError(f"the grid is cold or warms the air by {LEAST_K:.0f} to {MOST_K:.0f} K")


def sound_m_s(celsius: float) -> float:
    """The speed of sound in dry air at ``celsius``: ``331.3·√(1 + θ/273.15)``."""
    if celsius <= -KELVIN:
        raise ValueError("no air is colder than absolute zero")
    return SOUND_0C_M_S * math.sqrt(1 + celsius / KELVIN)


def end_m(tube: Tube) -> float:
    """How far past each end the pressure's node sits: ``0.6133·r``."""
    return END * tube.diameter_m / 2


def acoustic_m(tube: Tube) -> float:
    """The length the sound feels, ``L′ = L + 2·0.6133·r``."""
    return tube.length_m + 2 * end_m(tube)


def tone_hz(tube: Tube) -> float:
    """The tube's lowest tone, half a wave between its ends: ``c/(2L′)``."""
    return sound_m_s(tube.air_c) / (2 * acoustic_m(tube))


def _angle(tube: Tube, x_m: float) -> float:
    return math.pi * (x_m + end_m(tube)) / acoustic_m(tube)


def pressure_share(tube: Tube, x_m: float) -> float:
    """How far the pressure swings at ``x_m`` (up from the lower end), as a
    share of its swing in the middle: ``sin(π(x + Δ)/L′)``."""
    return math.sin(_angle(tube, x_m))


def motion_share(tube: Tube, x_m: float) -> float:
    """How far the air swings at ``x_m``, as a share of its swing at the ends'
    nodes: ``cos(π(x + Δ)/L′)``, negative where it moves against the air at the
    lower end."""
    return math.cos(_angle(tube, x_m))


def rayleigh(tube: Tube, x_m: float) -> float:
    """The pressure's swing times the air's at ``x_m``, doubled:
    ``sin(2π(x + Δ)/L′)``, the place's share in Rayleigh's integral."""
    return math.sin(2 * _angle(tube, x_m))


def _room_k(tube: Tube) -> float:
    return KELVIN + tube.air_c


def draft_m_s(tube: Tube, x_m: float, warming_k: float) -> float:
    """The speed of the cool air coming up to the grid, drawn by the warm
    column above it: ``ū = C·√(2gh·ΔT/(T₀ + ΔT))``, ``h = L − x``."""
    _place(tube, x_m)
    _warmth(warming_k)
    column = tube.length_m - x_m
    return DISCHARGE * math.sqrt(2 * G * column * warming_k / (_room_k(tube) + warming_k))


def power_w(tube: Tube, x_m: float, warming_k: float) -> float:
    """What the heater gives the air: ``P = ρ₀·c_p·S·ū·ΔT``, ``ρ₀ = p/(R·T₀)``."""
    rho = ATMOSPHERE_PA / (GAS_J_KG_K * _room_k(tube))
    area = math.pi * (tube.diameter_m / 2) ** 2
    return rho * HEAT_J_KG_K * area * draft_m_s(tube, x_m, warming_k) * warming_k


def lag_rad(tube: Tube, x_m: float, warming_k: float) -> float:
    """How late the grid's heat follows the air's swing, as a phase:
    ``ωτ = 2πf·0.2·d/ū``. Infinite with the grid cold: no draft."""
    speed = draft_m_s(tube, x_m, warming_k)
    if speed == 0:
        return math.inf
    return 2 * math.pi * tone_hz(tube) * LIGHTHILL * WIRE_M / speed


def drive_per_s(tube: Tube, x_m: float, warming_k: float) -> float:
    """How fast the heat makes a swing grow, 1/s:
    ``(1/2)·sin(ωτ)·f·(ΔT/T₀)·sin(2π(x + Δ)/L′)``; nought with the grid cold."""
    if draft_m_s(tube, x_m, warming_k) == 0:
        return 0.0
    lag = lag_rad(tube, x_m, warming_k)
    return KING * math.sin(lag) * tone_hz(tube) * warming_k / _room_k(tube) * rayleigh(tube, x_m)


def growth_per_s(tube: Tube, x_m: float, warming_k: float) -> float:
    """The drive less the losses: the tube sounds where it is positive."""
    return drive_per_s(tube, x_m, warming_k) - tube.losses_per_s


def swell(share: float, growth: float, dt_s: float) -> float:
    """The drawn swing ``dt_s`` later, as a share of its full size: grown at
    ``growth`` by ``ȧ = g·a·(1 − a²)`` from at least :data:`HUSH`, or died
    away by ``ȧ = g·a``, both exactly; never below :data:`HUSH`."""
    if not 0 <= share <= 1:
        raise ValueError("the swing is a share of its full size, 0 to 1")
    if dt_s < 0:
        raise ValueError("time runs forwards")
    a = max(share, HUSH)
    if growth <= 0:
        return max(HUSH, a * math.exp(growth * dt_s))
    # y = a² obeys ẏ = 2g·y(1 − y): y(t) = 1/(1 + (1/y₀ − 1)·e^(−2gt)).
    return 1 / math.sqrt(1 + (1 / (a * a) - 1) * math.exp(-2 * growth * dt_s))


def _slope(tube: Tube, x_m: float, warming_k: float) -> float:
    """The drive's slope along the tube at ``x_m``, but for a positive factor:
    ``d/dx [sin φ·sin 2θ]``, the lag ``φ = ωτ`` growing as ``1/√(L − x)`` and
    ``θ = π(x + Δ)/L′``. Written out, a search for its nought is as sharp as the
    arithmetic; one for the drive's top would only be as sharp as its square
    root, and the browser's last bits would move it further than its cases allow."""
    lag = lag_rad(tube, x_m, warming_k)
    angle = 2 * _angle(tube, x_m)
    lag_slope = lag / (2 * (tube.length_m - x_m))
    return math.cos(lag) * lag_slope * math.sin(angle) + math.sin(lag) * 2 * math.pi / acoustic_m(tube) * math.cos(
        angle
    )


def best_m(tube: Tube, warming_k: float) -> float:
    """Where in the lower half the drive is greatest: where its slope, rising
    from the lower end and falling at the middle, turns, by bisection."""
    _warmth(warming_k)
    if warming_k == 0:
        raise ValueError("with the grid cold no place drives the tube")
    return _crossing(lambda x: -_slope(tube, x, warming_k), 0.0, tube.length_m / 2)


def _crossing(f: Callable[[float], float], below: float, above: float) -> float:
    """Where ``f`` turns positive between ``below`` (``f ≤ 0``) and ``above``
    (``f > 0``), either way round, by bisection."""
    for _ in range(_HALVINGS):
        mid = (below + above) / 2
        if f(mid) > 0:
            above = mid
        else:
            below = mid
    return (below + above) / 2


def zone_m(tube: Tube, warming_k: float) -> tuple[float, float] | None:
    """Where the grid makes the tube sound at ``warming_k``, from its lowest
    place to its highest: none if the drive nowhere beats the losses."""
    _warmth(warming_k)
    if warming_k == 0:
        return None
    peak = best_m(tube, warming_k)

    def growth(x: float) -> float:
        return growth_per_s(tube, x, warming_k)

    if growth(peak) <= 0:
        return None
    lowest = 0.0 if growth(0.0) > 0 else _crossing(growth, 0.0, peak)
    return lowest, _crossing(growth, tube.length_m / 2, peak)


def onset_k(tube: Tube, x_m: float) -> float | None:
    """The least warming that makes the tube sound with the grid at ``x_m``:
    none where even :data:`MOST_K` does not (the upper half, the lowest end)."""
    _place(tube, x_m)

    def growth(warming: float) -> float:
        return growth_per_s(tube, x_m, warming)

    if growth(MOST_K) <= 0:
        return None
    if growth(LEAST_K) > 0:
        return LEAST_K
    return _crossing(growth, LEAST_K, MOST_K)


@dataclass(frozen=True)
class RijkeFigures:
    #: The tone, the speed of sound, and how far past each end the node sits.
    tone_hz: float
    sound_m_s: float
    end_m: float
    #: The draft, the heater's power and the heat's lag, in degrees.
    draft_m_s: float
    power_w: float
    lag_deg: float
    #: The drive, and the growth after the losses, 1/s.
    drive_per_s: float
    growth_per_s: float
    #: How long a whisper takes to grow tenfold, where the tube sounds.
    tenfold_s: float | None
    #: The least warming for the grid's place, and the heater's power then;
    #: none where none suffices.
    onset_k: float | None
    onset_w: float | None
    #: Where the grid makes the tube sound at this warming, and its best place.
    zone_m: tuple[float, float] | None
    best_m: float | None


def figures(tube: Tube, x_m: float, warming_k: float) -> RijkeFigures:
    """The page's numbers for the grid at ``x_m`` warming the air by ``warming_k``."""
    growth = growth_per_s(tube, x_m, warming_k)
    onset = onset_k(tube, x_m)
    return RijkeFigures(
        tone_hz=tone_hz(tube),
        sound_m_s=sound_m_s(tube.air_c),
        end_m=end_m(tube),
        draft_m_s=draft_m_s(tube, x_m, warming_k),
        power_w=power_w(tube, x_m, warming_k),
        lag_deg=math.degrees(lag_rad(tube, x_m, warming_k)) if warming_k > 0 else 0.0,
        drive_per_s=drive_per_s(tube, x_m, warming_k),
        growth_per_s=growth,
        tenfold_s=math.log(10) / growth if growth > 0 else None,
        onset_k=onset,
        onset_w=power_w(tube, x_m, onset) if onset is not None else None,
        zone_m=zone_m(tube, warming_k),
        best_m=best_m(tube, warming_k) if warming_k > 0 else None,
    )
