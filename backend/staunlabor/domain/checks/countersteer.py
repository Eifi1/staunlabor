"""Steering into a bend, checked: the wheels' spin's small share of the torque that leans the motorbike and the
bicycle, against Fajans's equation (4) with his own masses; the lean his bend of 200 m needs, against
Wikipedia's ``arctan(v²/gr)``; the bars' angle in it, against its ``r = w/(δ·cos φ)``; and two derived from
Fajans's equations by hand: how soon the motorbike lies at 30° when the bars are forced into the bend at once,
and the torque that holds the bend, to the side away from it.

J. Fajans's paper was read in the author's own copy, kept by the Internet Archive (the university's server for it
is retired). His figure 3 draws the lean the bend needs as a dotted line at 12° and the holding torque as a line at
about 1 N·m; the page gives 12.0° and 1.04. They are read off a drawing, so no case leans on them.

The expected values are the sources' formulas worked by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motorbike_lean as engine

_URL_F = "https://web.archive.org/web/20070101025538/http://socrates.berkeley.edu/~fajans/pub/pdffiles/SteerBikeAJP.PDF"
_CITE_F = "J. Fajans, “Steering in bicycles and motorcycles”, Am. J. Phys. 68 (7), 654–659 (2000)"
_URL_W = "https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics"

_RATIO = Source(
    cite=f"{_CITE_F}, p. 657, eq. (4)",
    url=_URL_F,
    quote="Dividing the two gyroscopic terms in Eqs. (2) and (3) by the centrifugal term in Eq. (3) gives "
    "(2vωI0σ/L)/(hMv²σ/L) ≈ 2mr/(Mh) … where r is the wheel radius and m is the effective wheel mass, such that "
    "I0 = mr². … (For the parameters of Fig. 2, with r=0.33 m, m=0.87 kg, and τ=1 s, the ratios are 0.0046 and "
    "0.000 33. For Fig. 3, with r=0.29 m, m=9.0 kg, and τ=1 s, the ratios are 0.029 and 0.0011, respectively.)",
)
_MOTORBIKE = Source(
    cite=f"{_CITE_F}, p. 656",
    url=_URL_F,
    quote="For a motorcycle with h=0.60 m, L=1.54 m, Δ=0.117 m, b=0.77 m, I0=0.77 kg m², Is=0.57 kg m², "
    "Iλw=4.0 kg m², Iλ=118 kg m², and Γ=3 Js, ridden by a rider whose mass, with the mass of the bike, totals "
    "M=300 kg, at v=20 m/s, the turn parameters for a sharp right turn (ρ=200 m) are shown in Fig. 3.",
)
_BICYCLE = Source(
    cite=f"{_CITE_F}, p. 655",
    url=_URL_F,
    quote="As an example, take a bicycle with h=1.25 m, L=1.0 m, Δ=0.02 m, b=0.33 m, I0=0.095 kg m², Is=0.079 kg m², "
    "Iλw=0.84 kg m², Iλ=163 kg m², and Γ=0.65 Js. Assume that your mass and the bike mass sum to M=100 kg (Ref. 8) and "
    "that you travel at the brisk speed of v=7 m/s.",
)
_LEANING = Source(
    cite=f"{_CITE_F}, p. 655, on eq. (3)",
    url=_URL_F,
    quote="The second term on the RHS is the centrifugal torque acting on the bike as it travels in a circle of radius "
    "ρ, the third term is the gravitational torque, and the fourth term is the gyroscopic action of the rear wheel. The "
    "last term on the RHS of Eq. (3) is an unusual fictitious torque … called the kink torque later in this paper",
)
_DIRECT = Source(
    cite=f"{_CITE_F}, p. 654",
    url=_URL_F,
    quote="Centrifugal forces will throw your bike over on its side if you steer the handlebars in the direction of a "
    "desired turn without first leaning the bike into the turn.",
)
_NEVER = Source(
    cite=f"{_CITE_F}, p. 655",
    url=_URL_F,
    quote="Other time histories are possible, but for this time history, at least, you would never torque the "
    "handlebars in the direction of the desired right turn until the end of the turn.",
)
_ALIKE = Source(
    cite=f"{_CITE_F}, p. 656",
    url=_URL_F,
    quote="A counter-steered turn on a motorcycle is qualitatively similar.",
)
_LEAN_W = Source(
    cite="Wikipedia, “Bicycle and motorcycle dynamics”, §Leaning",
    url=_URL_W,
    quote="The angle of lean, θ, can easily be calculated using the laws of circular motion: θ = arctan(v²/(gr)) where "
    "v is the forward speed, r is the radius of the turn and g is the acceleration of gravity. This is in the "
    "idealized case.",
)
_STEER_W = Source(
    cite="Wikipedia, “Bicycle and motorcycle dynamics”, §Turning",
    url=_URL_W,
    quote="The radius of the turn of an upright (not leaning) bike can be roughly approximated, for small steering "
    "angles, by: r = w/(δ cos(φ)) where r is the approximate radius, w is the wheelbase, δ is the steer angle, and φ is "
    "the caster angle of the steering axis.",
)

#: Fajans's motorbike and its bend, written out again by hand, not taken from the engine.
_H, _L, _TRAIL, _B, _I0, _M, _R = 0.60, 1.54, 0.117, 0.77, 0.77, 300.0, 0.29
_INERTIA = 118.0 + 4.0
_V, _BEND, _G = 20.0, 200.0, 9.81


def _fall_by_hand() -> float:
    """With the bars fixed at ``δ = L/ρ`` the lean obeys ``I·λ'' = G·λ − A·δ`` from ``λ'(0) = −B·δ/I``, so
    ``−λ = δ·((A/G)·(cosh kt − 1) + B/(k·I)·sinh kt)``, ``k² = G/I``; the time to 30° by halving."""
    steer = _L / _BEND
    gravity = _H * _M * _G
    away = (_H * _M * _V**2 + 2 * _V * _I0 * _V / _R) / _L
    kick = _H * _B * _M * _V / _L + _I0 * _V / _R
    k = math.sqrt(gravity / _INERTIA)
    low, high = 0.0, 5.0
    for _ in range(60):
        t = (low + high) / 2
        lean = steer * (away / gravity * (math.cosh(k * t) - 1) + kick / (k * _INERTIA) * math.sinh(k * t))
        low, high = (t, high) if lean < math.radians(30) else (low, t)
    return low


def _setting(
    machine: str = "motorbike", speed: float = _V, push: float = 12.7, hands: str = "push"
) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the machine, its speed and the push, and what the hands then do."""
    return {"machine": machine, "speed_m_s": speed, "push_n_m": push, "hands": hands}


CASES: tuple[Case, ...] = (
    Case(
        key="spin_motorbike",
        unit="",
        # 2 · 9.0 kg · 0.29 m / (300 kg · 0.60 m) = 0.0290, the source's 0.029.
        expected=lambda: 2 * 9.0 * _R / (_M * _H),
        measured=lambda: engine.figures(engine.Setup()).spin_share,
        # The source rounds the wheel's mass: its I0/r² is 9.16 kg, not 9.0, so the page's 0.0295 is 1.7 % more.
        tolerance=0.02,
        sources=(_RATIO, _MOTORBIKE),
        setting=_setting(),
    ),
    Case(
        key="spin_bicycle",
        unit="",
        # 2 · 0.87 kg · 0.33 m / (100 kg · 1.25 m) = 0.00459, the source's 0.0046.
        expected=lambda: 2 * 0.87 * 0.33 / (100.0 * 1.25),
        measured=lambda: engine.figures(engine.Setup("bicycle", 7.0, 0.44)).spin_share,
        # Its I0/r² is 0.872 kg, not 0.87: 0.3 % more.
        tolerance=0.004,
        sources=(_RATIO, _BICYCLE),
        setting=_setting("bicycle", 7.0, 0.44),
    ),
    Case(
        key="lean",
        unit="°",
        # arctan(20² / (9.81 · 200)) = 11.52°.
        expected=lambda: math.degrees(math.atan(_V**2 / (_G * _BEND))),
        measured=lambda: engine.figures(engine.Setup()).bend_lean_deg,
        # The page's 12.03° is 4.4 % more: 2.9 % is the wheels' spin, which the formula leaves out, 1.4 % the
        # equations' small angles, which take the angle for its tangent.
        tolerance=0.05,
        sources=(_LEAN_W, _MOTORBIKE),
        setting=_setting(),
    ),
    Case(
        key="bars",
        unit="°",
        # 1.54 m / 200 m = 0.0077 rad = 0.441°, the steering axis upright (φ = 0) but for its trail.
        expected=lambda: math.degrees(_L / _BEND),
        measured=lambda: engine.figures(engine.Setup()).bend_steer_deg,
        tolerance=1e-12,
        sources=(_STEER_W, _MOTORBIKE),
        setting=_setting(),
    ),
    Case(
        key="forced",
        unit="s",
        # The hyperbolic cosine and sine above: 0.4697 s.
        expected=_fall_by_hand,
        measured=lambda: engine.figures(engine.Setup()).fall_s,
        # The page goes by steps of a millisecond and draws a straight line over the last one: some 1e-7 of it.
        tolerance=1e-6,
        sources=(_LEANING, _DIRECT, _MOTORBIKE),
        derived=True,
        setting=_setting(hands="force"),
    ),
    Case(
        key="hold",
        unit="N·m",
        # The trail's two terms of eq. (1) at rest, with eq. (3)'s balance put in: 2·I0·b·Δ·v²/(r·h·L·ρ) = 1.036 N·m.
        expected=lambda: 2 * _I0 * _B * _TRAIL * _V**2 / (_R * _H * _L * _BEND),
        measured=lambda: engine.figures(engine.Setup()).hold_n_m,
        # Two terms of 36 N·m taken from one another: rounding only.
        tolerance=1e-9,
        sources=(_LEANING, _NEVER, _ALIKE, _MOTORBIKE),
        derived=True,
        setting=_setting(),
    ),
)
