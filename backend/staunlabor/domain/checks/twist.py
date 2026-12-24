"""The twisting somersault, checked: the tilt of a swing that ends at the quarter twist, the twists that tilt gives a
somersault, and what two such swings cost in somersault, each against the published model's own formulas; the energy
the arms bring (derived, from the energy that model conserves while the arms turn); the tilt after two quick swings
half a twist apart (derived); and the page's tilt against two published figures for a real half armswing.

The task asked for the skater who draws in the arms unless ``platform`` stands for that already. It does (the same
angular momentum, a smaller moment of inertia, the work of the arms), so this is the diver's twist, as the task had it.
Its references are not this model's; read instead: Bharadwaj et al. and Tong and Dullin at the arXiv, Wikipedia's
"Diving (sport)", N. K. Ng's paper for the two tilts. Frohlich's paper of 1979 was read only through those.

The expected values are the sources' formulas worked by hand here; what is measured is the engine's :func:`figures`.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import twisting_somersault as engine

_URL_ROTOR = "https://arxiv.org/abs/1510.02978"
_CITE_ROTOR = "S. Bharadwaj, N. Duignan, H. R. Dullin, K. Leung, W. Tong, “The Diver with a Rotor”, arXiv:1510.02978"

_BODY = Source(
    cite=f"{_CITE_ROTOR}, §2",
    url=_URL_ROTOR,
    quote="Modelling each arm by solid cylinders gives a value of Id ≈ 2, roughly one for each arm. … Both these "
    "numbers are just ballpark figures. … Much of our detailed analysis is done for the symmetric case (20, 20, 1).",
)
_MOST = Source(
    cite=f"{_CITE_ROTOR}, lemma 4",
    url=_URL_ROTOR,
    quote="The maximal θ that can be reached with “rotor on” from L = (l, 0, 0) is given by cos θmax = √(β² + 1) − β, "
    "β = ρ/γ.",
)
_STILL = Source(
    cite=f"{_CITE_ROTOR}, §3",
    url=_URL_ROTOR,
    quote="Therefore, the equations of motion become trivial with φ′ = 1, θ′ = 0, and ψ′ = γ sin θ (a constant).",
)
_COST = Source(
    cite=f"{_CITE_ROTOR}, theorem 8",
    url=_URL_ROTOR,
    quote="T̂tot/2π = m + As + O(s³) where A = (1/(√2 π))(2E(½) − K(½)) ≈ 0.1907.",
)
_ENERGY = Source(
    cite=f"{_CITE_ROTOR}, corollary 2",
    url=_URL_ROTOR,
    quote="The dimensionless energy is a constant of motion and is given by "
    "E = ½ (1 + γ sin²θ + δ cos²θ sin²ψ) + ½ ρ̂(ρ + 2 cos θ sin ψ).",
)
_HALF = Source(
    cite="W. Tong, H. R. Dullin, “A New Twisting Somersault – 513XD”, arXiv:1612.06455, §4",
    url="https://arxiv.org/abs/1612.06455",
    quote="if we perform the kick near the point opposite to the initial point L1 it has the opposite effect: instead "
    "of decreasing Lz it increases Lz. A larger Lz implies a faster twisting motion",
)
_ARMS = Source(
    cite="N. K. Ng, “Biomechanics of late twist initiation in gymnastics”, ISBS conference proceedings, p. 231",
    url="https://ojs.ub.uni-konstanz.de/cpa/article/view/1467/1331",
    quote="The most common arm action method, the half armswing involving the swinging of each arm through 90 degrees, "
    "results in only a small amount of body tilt [5 and 10.8 degrees according to Rackham (1975) and Frohlich (1979), "
    "respectively].",
)

#: The swing that ends, to a third of a degree, at the quarter twist, where the tilt is greatest.
_QUARTER_S = 0.1834
#: The angular momentum of one somersault a second, 2π · 20, kg·m²/s, and the arms' share of it in that swing.
_L = 2 * math.pi * 20
_RHO = 2 * (math.pi / 2) / _QUARTER_S / _L


def _most_rad() -> float:
    """``cos θ = √(β² + 1) − β`` with ``β = ρ/19``."""
    beta = _RHO / 19
    return math.acos(math.sqrt(beta * beta + 1) - beta)


def _setting(swing_s: float, back_twists: float) -> dict[str, float | str]:
    return {"rate_per_s": 1.0, "swing_deg": 90.0, "swing_s": swing_s, "back_twists": back_twists}


def _diver(swing_s: float, back_twists: float) -> engine.Diver:
    return engine.Diver(rate_per_s=1.0, swing_deg=90.0, swing_s=swing_s, back_twists=back_twists)


CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="°",
        # ρ = 0.1363, β = 0.007175: cos θ = 0.99285, θ = 6.855°.
        expected=lambda: math.degrees(_most_rad()),
        measured=lambda: engine.figures(_diver(_QUARTER_S, 2.0)).tilt_deg,
        # The swing ends 0.3° past the quarter twist, where the tilt is flat: a hundred-thousandth less.
        tolerance=5e-5,
        sources=(_MOST, _BODY),
        setting=_setting(_QUARTER_S, 2.0),
    ),
    Case(
        key="turns",
        unit="",
        # 19 · sin 6.855° = 2.268 twists to a somersault.
        expected=lambda: 19 * math.sin(_most_rad()),
        measured=lambda: engine.figures(_diver(_QUARTER_S, 2.0)).per_somersault,
        # As above.
        tolerance=5e-5,
        sources=(_STILL, _MOST),
        setting=_setting(_QUARTER_S, 2.0),
    ),
    Case(
        key="work",
        unit="J",
        # ρ · l²/20 · cos θ = 0.1363 · 789.6 · 0.9929 = 106.9 J.
        expected=lambda: _RHO * _L**2 / 20 * math.cos(_most_rad()),
        measured=lambda: engine.figures(_diver(_QUARTER_S, 2.0)).work_j,
        # The swing's end 0.3° past the quarter twist again.
        tolerance=5e-5,
        sources=(_ENERGY, _BODY),
        derived=True,
        setting=_setting(_QUARTER_S, 2.0),
    ),
    Case(
        key="cost",
        unit="",
        # In 1.5 s one turn a second makes 1.5; the two swings take 0.1907 · sin 6.855° = 0.0228 off: 1.4772.
        expected=lambda: 1.5 - 0.1907 * math.sin(_most_rad()),
        measured=lambda: engine.figures(_diver(_QUARTER_S, 2.0)).somersaults,
        # The source's next term, of the order of s³ = 0.0017.
        tolerance=1e-3,
        sources=(_COST, _MOST),
        setting=_setting(_QUARTER_S, 2.0),
    ),
    Case(
        key="double",
        unit="°",
        # Too quick for the somersault to matter, a swing tilts by 2 · 90°/20 = 9°; two the same way by 18°.
        expected=lambda: 2 * 2 * 90 / 20,
        measured=lambda: engine.figures(_diver(0.05, 1.5)).end_tilt_deg,
        # In the 0.05 s of each swing the body already twists out of the arms' plane: 5.3 % less.
        tolerance=0.06,
        sources=(_HALF, _BODY),
        derived=True,
        setting=_setting(0.05, 1.5),
    ),
    Case(
        key="divers",
        unit="°",
        # The middle of the two published tilts, 5° and 10.8°.
        expected=lambda: (5 + 10.8) / 2,
        measured=lambda: engine.figures(engine.Diver()).tilt_deg,
        # Half their distance.
        tolerance=2.9 / 7.9,
        sources=(_ARMS,),
        setting=_setting(0.15, 2.0),
    ),
)
