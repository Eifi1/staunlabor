"""When the front wheel rises, checked: the push that lifts it, for the measurements of a
published motorcycle model, against Wikipedia's ``a_min = g·b/h``; the load that moves from
wheel to wheel, against its weight transfer equation; the upright bicycle that pitches over
its front wheel, against its half a ``g``; the rear wheel's load as both wheels slide, against
its ``N_r``; the power a wheelie takes at 50 km/h, against its ``P_min``; and the speed of the
turn at the balance point, against the energy the held push and the weight do (derived: no
source read states it).

Read on 2026-12-25: the articles "Wheelie", "Bicycle and motorcycle dynamics" and "Weight
transfer" and arXiv 2406.01726. Not read: Cossalter's *Motorcycle Dynamics*, which the articles
cite, and Massaro and Marconi 2018 (behind a bot challenge). The expected values are the
sources' formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motorbike_wheelie as engine

_WHEELIE = "https://en.wikipedia.org/wiki/Wheelie"
_DYNAMICS = "https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics"

_LEAST = Source(
    cite="Wikipedia, “Wheelie”, §Physics (after Gray, Costanzo, Plesha, Engineering Mechanics: Dynamics, 2010)",
    url=_WHEELIE,
    quote="An equivalent expression, which does not require knowing the load borne by the front wheels nor the total "
    "vehicle mass, is for the minimum longitudinal acceleration required for a wheelie: a_min = g·b/h where g is the "
    "acceleration due to gravity, b is the horizontal distance from the rear axle to the center of mass, and h is the "
    "vertical distance from the ground to the center of mass.",
)
_TRANSFER = Source(
    cite="Wikipedia, “Wheelie”, §Physics",
    url=_WHEELIE,
    quote="The conditions for this can be calculated with the so-called “weight transfer equation”: ΔWeight_front = "
    "a·(h/w)·m where ΔWeight_front is the change in load borne by the front wheels, a is the longitudinal "
    "acceleration, h is the center of mass height, w is the wheelbase, and m is the total vehicle mass.",
)
_POWER = Source(
    cite="Wikipedia, “Wheelie”, §Physics",
    url=_WHEELIE,
    quote="the minimum power required for a wheelie can be expressed as the product of mass, velocity, and the minimum "
    "acceleration required for a wheelie: P_min = m·v·a_min",
)
_TABLE = Source(
    cite="T. Fork, F. Borrelli, “A General 3D Road Model for Motorcycle Racing”, arXiv:2406.01726 (2024), Table I, "
    "Motorcycle Model Parameters",
    url="https://arxiv.org/abs/2406.01726",
    quote="m 240 kg … I22 60 kg m² … lf 0.75 m, lr 0.75 m, h 0.5 m",
)
_UPRIGHT = Source(
    cite="Wikipedia, “Bicycle and motorcycle dynamics”, §Front wheel braking",
    url=_DYNAMICS,
    quote="The combined center of mass of a typical upright bicycle and rider will be about 60 cm (24 in) back from "
    "the front wheel contact patch and 120 cm (47 in) above, allowing a maximum deceleration of 0.5 g (5 m/s² or "
    "16 ft/s²).",
)
_LOADS = Source(
    cite="Wikipedia, “Bicycle and motorcycle dynamics”, §Stability (after Cossalter, Motorcycle Dynamics)",
    url=_DYNAMICS,
    quote="the normal (vertical) ground reaction forces at the wheels for a bike with a wheelbase L and a center of "
    "mass at height h and at a distance b in front of the rear wheel hub, and for simplicity, with both wheels locked, "
    "can be expressed as: N_r = mg((L − b)/L − μ h/L) for the rear wheel and N_f = mg(b/L + μ h/L) for the front wheel.",
)

#: The sources' numbers and the page's bike, written out again by hand.
_G = 9.80665
_PAGE = engine.Machine()
_FORK = engine.Machine(wheelbase_m=1.5, centre_m=0.75, height_m=0.5)
_BICYCLE = engine.Machine(wheelbase_m=1.0, centre_m=0.4, height_m=1.2, mass_kg=90.0, grip=0.8)
#: Both wheels sliding at a grip of 0.8 slow the bike with 0.8 g.
_SLIDE_MS2 = -0.8 * _G
_HELD_MS2 = 11.0


def _turn_at_balance() -> float:
    """``½·(k² + r²)·θ′²`` is what is left of the work: per kilogram, the held push
    works over ``r·(cos φ − cos 90°)`` and the weight over ``r·(1 − sin φ)``, with
    ``r·cos φ = r·sin φ = 0.7 m``."""
    r = math.sqrt(0.7**2 + 0.7**2)
    work = _HELD_MS2 * 0.7 - _G * (r - 0.7)
    return math.sqrt(2 * work / (60 / 240 + r * r))


def _setting(m: engine.Machine, push_ms2: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the bike and the push."""
    return {
        "wheelbase_m": m.wheelbase_m,
        "centre_m": m.centre_m,
        "height_m": m.height_m,
        "mass_kg": m.mass_kg,
        "grip": m.grip,
        "push_ms2": push_ms2,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="liftoff",
        unit="m/s²",
        # 9.80665 · 0.75/0.5 = 14.710.
        expected=lambda: _G * 0.75 / 0.5,
        measured=lambda: engine.figures(_FORK, 0.0).liftoff_ms2,
        # The same product by another hand: only the last bits may differ. So below.
        tolerance=1e-9,
        sources=(_LEAST, _TABLE),
        setting=_setting(_FORK, 0.0),
    ),
    Case(
        key="transfer",
        unit="N",
        # 5 · 0.7/1.4 · 240 = 600 N.
        expected=lambda: 5.0 * 0.7 / 1.4 * 240.0,
        measured=lambda: engine.figures(_PAGE, 0.0).front_n - engine.figures(_PAGE, 5.0).front_n,
        tolerance=1e-9,
        sources=(_TRANSFER,),
        setting=_setting(_PAGE, 5.0),
    ),
    Case(
        key="bicycle",
        unit="m/s²",
        # Half of 9.80665.
        expected=lambda: 0.5 * _G,
        measured=lambda: engine.figures(_BICYCLE, 0.0).tip_ms2,
        tolerance=1e-9,
        sources=(_UPRIGHT,),
        setting=_setting(_BICYCLE, 0.0),
    ),
    Case(
        key="sliding",
        unit="N",
        # 240 · 9.80665 · (0.7/1.4 − 0.8 · 0.7/1.4) = 235.4 N.
        expected=lambda: 240.0 * _G * (0.7 / 1.4 - 0.8 * 0.7 / 1.4),
        measured=lambda: engine.figures(_PAGE, _SLIDE_MS2).rear_n,
        tolerance=1e-9,
        sources=(_LOADS,),
        setting=_setting(_PAGE, _SLIDE_MS2),
    ),
    Case(
        key="power",
        unit="W",
        # 240 kg · 13.889 m/s · 9.80665 m/s² = 32.69 kW.
        expected=lambda: 240.0 * (50_000 / 3600) * _G * 0.7 / 0.7,
        measured=lambda: engine.figures(_PAGE, 0.0).power_w,
        tolerance=1e-9,
        sources=(_POWER, _LEAST),
        setting=_setting(_PAGE, 0.0),
    ),
    Case(
        key="turning",
        unit="rad/s",
        expected=_turn_at_balance,
        measured=lambda: engine.run(_PAGE, _HELD_MS2).samples[-1][2],
        # A Runge-Kutta run in steps of 1 ms against the energy: far below a millionth.
        tolerance=1e-6,
        sources=(_TRANSFER, _TABLE),
        derived=True,
        setting=_setting(_PAGE, _HELD_MS2),
    ),
)
