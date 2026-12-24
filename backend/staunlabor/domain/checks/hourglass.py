"""Does falling sand weigh, checked: Sack and Pöschel's fall to the floor and their
apparatus's measured surplus, Becker and Pöschel's formula for it, Kassandrov and
Silagadze's mass in the air, and the lowest and the highest reading by the centre of
mass's acceleration.

The glass "from Erlangen" is Sack and Pöschel's in this page's shape (their upper tube
ends in a funnel). What is measured is the engine's :func:`figures`; what is expected is
written out by hand here. The two centre-of-mass cases use none of the engine's formulas
for the forces or the lower surface: they add up where the sand is, three times.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hourglass_weight as engine

_SACK = "A. Sack, T. Pöschel, “Weight of an hourglass — Theory and experiment in quantitative comparison”, "
_SACK_URL = "https://doi.org/10.1119/1.4973527"
_BECKER = Source(
    cite="V. Becker, T. Pöschel, “Hourglass of constant weight”, Granular Matter 10, 231 (2008), eq. 6",
    url="https://arxiv.org/abs/cond-mat/0701776",
    quote="For the case of constant cross-section, as sketched in Fig. 1, A₁(y₁) = A₂(y₂) = A and with m₁(t) = j t, "
    "the change of weight of the hourglass as measured by the balance is M ÿcm = [jt + m̃₁] ü + 2j u̇ + 2j²/(ρA).",
)
_FALL = Source(
    cite=_SACK + "Am. J. Phys. 85, 98 (2017), eqs. 35 and 41",
    url=_SACK_URL,
    quote="its velocity is given by v* = −F/(ρπR₂²). … Sub-volume VI becomes active when the first grain arrives at "
    "the floor at position z₃ at time t⁰VI = (1/g)(√((v*)² + 2gz₃) − v*).",
)
_RIG = Source(
    cite=_SACK + "Am. J. Phys. 85, 98 (2017), §III A",
    url=_SACK_URL,
    quote="For the quantitative plots, we take the parameter values: g = 9.81 m/s²; ρ = 5,230 kg/m³; R₁ = 2.75 cm; "
    "R₂ = 1.0 cm; z₁ = 8.2 cm; z₂ = 3.5 cm, α = 28.3°, and F = 0.69 kg/s, in agreement with the experiment described "
    "in Sec. II.",
)
_PLATEAU = Source(
    cite=_SACK + "Am. J. Phys. 85, 98 (2017), fig. 3",
    url=_SACK_URL,
    quote="[In the graph, between the dashed line and the weight at rest:] ΔFw = 0.087 N. [Under it:] The dashed line "
    "shows the increase in weight due to the accelerated motion of the center of mass",
)
_FORCE = Source(
    cite=_SACK + "Am. J. Phys. 85, 98 (2017), eq. 2",
    url=_SACK_URL,
    quote="Knowing Z(t) as an analytic function, we can compute the time-dependent force acting on the balance as "
    "Fw = M (g + d²Z(t)/dt²).",
)
_AIR = Source(
    cite="V. V. Kassandrov, Z. K. Silagadze, “Hourglass of constant weight as an illustrative example of a system "
    "with a variable mass”, arXiv:2302.07830, eq. 18",
    url="https://arxiv.org/abs/2302.07830",
    quote="Note that we can rewrite this result in the following intuitively transparent way ∆m = (µ/g)(V − V₀), "
    "where … is the velocity at the end of the free-fall cascade and (V − V₀)/g is the free-fall time.",
)

#: The source's numbers, written out again: kg/s, kg/m³, metres, kg.
_F, _RHO, _HOLE, _TUBE, _DROP, _SAND = 0.69, 5230.0, 0.01, 0.0275, 0.215, 0.8
_G = 9.80665
_LEAVE = _F / (_RHO * math.pi * _HOLE**2)
_ERLANGEN = engine.Glass(
    radius_m=_TUBE,
    height_m=_DROP,
    fill=_SAND / (_RHO * math.pi * _TUBE**2 * _DROP),
    density=_RHO,
    run_s=_SAND / _F,
)
#: How far apart the three moments are whose centres of mass give an acceleration, seconds.
_TICK = 1e-5


def _setting(glass: engine.Glass, at: str) -> dict[str, float | str]:
    """What "Set it up" sets: the glass, and the moment the case is about."""
    return {
        "radius_m": glass.radius_m,
        "height_m": glass.height_m,
        "fill": glass.fill,
        "density": glass.density,
        "run_s": glass.run_s,
        "at": at,
    }


def _moment_of_mass(glass: engine.Glass, time_s: float) -> float:
    """``M·Z``, the hole at height naught: the sand above, each bit in the air where its own fall has
    brought it, and the sand on the floor, whose height is found by halving until nothing is missing."""
    area = math.pi * glass.radius_m**2
    depth = glass.fill * glass.height_m
    whole = glass.density * area * depth
    flow = whole / glass.run_s
    leave = flow / (glass.density * engine.hole_m2(glass))
    above = max(0.0, whole - flow * time_s)

    def landed(level: float) -> float:
        """The sand that has left the hole and had time to fall down to ``level``."""
        fall = (math.sqrt(leave**2 + 2 * _G * (glass.height_m - level)) - leave) / _G
        return flow * min(max(time_s - fall, 0.0), glass.run_s)

    low, high = 0.0, depth
    for _ in range(80):
        middle = (low + high) / 2
        low, high = (middle, high) if landed(middle) > glass.density * area * middle else (low, middle)
    lying = glass.density * area * low
    oldest = min(time_s, (math.sqrt(leave**2 + 2 * _G * (glass.height_m - low)) - leave) / _G)
    youngest = max(0.0, time_s - glass.run_s)
    air = -flow * sum(
        sign * (leave * since**2 / 2 + _G * since**3 / 6) for sign, since in ((1, oldest), (-1, youngest))
    )
    return above * above / (glass.density * area) / 2 + air + lying * (low / 2 - glass.height_m)


def _by_centre_of_mass(glass: engine.Glass, before_s: float) -> float:
    """``M·d²Z/dt²`` over the last two ticks before ``before_s``."""
    late, mid, early = (_moment_of_mass(glass, before_s - k * _TICK) for k in range(3))
    return (late - 2 * mid + early) / _TICK**2


CASES: tuple[Case, ...] = (
    Case(
        key="landing",
        unit="s",
        # v* without its minus, as the source's own 0.17 s in its fig. 11 needs: 0.69/(5230·π·0.01²) = 0.41995 m/s,
        # then (√(0.41995² + 2·9.81·0.215) − 0.41995)/9.81.
        expected=lambda: (math.sqrt(_LEAVE**2 + 2 * 9.81 * _DROP) - _LEAVE) / 9.81,
        measured=lambda: engine.figures(_ERLANGEN).first_s,
        # The source's g is 9.81, the page's 9.80665.
        tolerance=1e-3,
        sources=(_FALL, _RIG),
        setting=_setting(_ERLANGEN, "landing"),
    ),
    Case(
        key="steady",
        unit="N",
        # 2·0.69²/(5230·π·0.0275²) = 0.0766.
        expected=lambda: 2 * _F**2 / (_RHO * math.pi * _TUBE**2),
        measured=lambda: engine.figures(_ERLANGEN).flow_n,
        # The source lets the lower surface rise as if no sand were in the air: 1.5 % less.
        tolerance=2e-2,
        sources=(_BECKER, _RIG),
        setting=_setting(_ERLANGEN, "flow"),
    ),
    Case(
        key="airborne",
        unit="kg",
        # 0.69·(2.096 − 0.420)/9.80665 = 0.118.
        expected=lambda: _F * (math.sqrt(_LEAVE**2 + 2 * _G * _DROP) - _LEAVE) / _G,
        measured=lambda: engine.figures(_ERLANGEN).air_kg,
        tolerance=1e-9,
        sources=(_AIR, _RIG),
        setting=_setting(_ERLANGEN, "landing"),
    ),
    Case(
        key="measured",
        unit="N",
        expected=lambda: 0.087,
        measured=lambda: engine.figures(_ERLANGEN).flow_n,
        # The source's own theory is 10 % off its measurement; the page has 0.0777.
        tolerance=0.15,
        sources=(_PLATEAU, _RIG),
        setting=_setting(_ERLANGEN, "flow"),
    ),
    Case(
        key="lightest",
        unit="N",
        expected=lambda: _by_centre_of_mass(engine.LAB, engine.figures(engine.LAB).first_s),
        measured=lambda: engine.figures(engine.LAB).dip_n,
        # The acceleration is that of a tick earlier, 7·10⁻⁵ N of 1.41.
        tolerance=1e-3,
        sources=(_FORCE,),
        derived=True,
        setting=_setting(engine.LAB, "landing"),
    ),
    Case(
        key="bump",
        unit="N",
        expected=lambda: _by_centre_of_mass(engine.TIMER, engine.figures(engine.TIMER).over_s),
        measured=lambda: engine.figures(engine.TIMER).peak_n,
        # As above; a second difference of so small a force carries some rounding too.
        tolerance=1e-3,
        sources=(_FORCE,),
        derived=True,
        setting=_setting(engine.TIMER, "end"),
    ),
)
